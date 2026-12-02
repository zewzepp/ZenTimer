package com.zewzepp.saturntimer;

import android.Manifest;
import android.annotation.SuppressLint;
import android.app.Activity;
import android.app.ActivityManager;
import android.app.AlertDialog;
import android.content.ClipData;
import android.content.ClipboardManager;
import android.content.Context;
import android.content.DialogInterface;
import android.content.Intent;
import android.content.pm.ActivityInfo;
import android.content.pm.PackageManager;
import android.graphics.Color;
import android.net.Uri;
import android.os.Build;
import android.os.Bundle;
import android.os.CancellationSignal;
import android.os.Handler;
import android.os.Looper;
import android.speech.tts.TextToSpeech;
import android.view.View;
import android.view.WindowManager;
import android.webkit.JavascriptInterface;
import android.webkit.JsPromptResult;
import android.webkit.JsResult;
import android.widget.EditText;
import android.webkit.PermissionRequest;
import android.webkit.ValueCallback;
import android.webkit.WebChromeClient;
import android.webkit.WebResourceRequest;
import android.webkit.WebResourceResponse;
import android.webkit.WebSettings;
import android.webkit.WebView;
import android.webkit.WebViewClient;

import androidx.credentials.Credential;
import androidx.credentials.CredentialManager;
import androidx.credentials.CredentialManagerCallback;
import androidx.credentials.CustomCredential;
import androidx.credentials.GetCredentialRequest;
import androidx.credentials.GetCredentialResponse;
import androidx.credentials.exceptions.GetCredentialException;
import androidx.webkit.WebViewAssetLoader;

import com.google.android.libraries.identity.googleid.GetSignInWithGoogleOption;
import com.google.android.libraries.identity.googleid.GoogleIdTokenCredential;
import com.google.firebase.auth.FirebaseAuth;
import com.google.firebase.auth.FirebaseUser;
import com.google.firebase.auth.GoogleAuthProvider;
import com.google.firebase.firestore.Blob;
import com.google.firebase.firestore.DocumentSnapshot;
import com.google.firebase.firestore.FirebaseFirestore;

import org.json.JSONObject;

import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.HashMap;
import java.util.Map;
import java.util.zip.GZIPInputStream;
import java.util.zip.GZIPOutputStream;

import java.util.Locale;

public class MainActivity extends Activity {
    private static final int PICK = 41;
    private WebView web;
    private ValueCallback<Uri[]> picker;
    private TextToSpeech tts;
    private boolean ttsReady = false;
    private PermissionRequest pendingPerm;

    /** Exposed to the web app as window.SaturnNative */
    public class Native {
        @JavascriptInterface
        public void keepOn(final boolean on) {
            runOnUiThread(() -> {
                if (on) getWindow().addFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
                else getWindow().clearFlags(WindowManager.LayoutParams.FLAG_KEEP_SCREEN_ON);
            });
        }

        @JavascriptInterface
        public void copy(final String text) {
            runOnUiThread(() -> {
                ClipboardManager cm = (ClipboardManager) getSystemService(Context.CLIPBOARD_SERVICE);
                if (cm != null) cm.setPrimaryClip(ClipData.newPlainText("Saturn Timer", text));
            });
        }


        /** Keeps the status/navigation bars the same colour as the app theme. */
        @JavascriptInterface
        public void theme(final boolean dark) {
            runOnUiThread(() -> applyTheme(dark));
        }

        @JavascriptInterface
        public void timerOrientation(final boolean onePhone) {
            runOnUiThread(() -> setRequestedOrientation(onePhone
                    ? ActivityInfo.SCREEN_ORIENTATION_SENSOR_LANDSCAPE
                    : ActivityInfo.SCREEN_ORIENTATION_PORTRAIT));
        }

        @JavascriptInterface
        public boolean lite() {
            try {
                ActivityManager am = (ActivityManager) getSystemService(Context.ACTIVITY_SERVICE);
                ActivityManager.MemoryInfo mi = new ActivityManager.MemoryInfo();
                am.getMemoryInfo(mi);
                boolean lowRam = am.isLowRamDevice();
                boolean smallMem = mi.totalMem > 0 && mi.totalMem < 4L * 1024 * 1024 * 1024;
                boolean fewCores = Runtime.getRuntime().availableProcessors() <= 4;
                boolean old = Build.VERSION.SDK_INT <= 28;
                return lowRam || smallMem || fewCores || old;
            } catch (Throwable t) {
                return false;
            }
        }
    }

    /** Exposed to the web app as window.SaturnCloud: Google sign-in and one cloud copy of the solves (Firestore users/{uid}). */
    public class Cloud {
        @JavascriptInterface
        public boolean ready() { return auth() != null; }

        @JavascriptInterface
        public String user() {
            FirebaseAuth a = auth();
            FirebaseUser u = a == null ? null : a.getCurrentUser();
            return u == null || u.getEmail() == null ? "" : u.getEmail();
        }

        @JavascriptInterface
        public String uid() {
            FirebaseAuth a = auth();
            FirebaseUser u = a == null ? null : a.getCurrentUser();
            return u == null ? "" : u.getUid();
        }

        /** Display name for Community; falls back to the part of the email before the @. */
        @JavascriptInterface
        public String name() {
            FirebaseAuth a = auth();
            FirebaseUser u = a == null ? null : a.getCurrentUser();
            if (u == null) return "";
            String n = u.getDisplayName();
            if (n != null && !n.trim().isEmpty()) return n.trim();
            String e = u.getEmail();
            return e == null ? "" : e.split("@")[0];
        }

        /** Fresh Firebase ID token for the Community REST calls; answers through SaturnCom.tok (empty when signed out). */
        @JavascriptInterface
        public void token() {
            FirebaseAuth a = auth();
            FirebaseUser u = a == null ? null : a.getCurrentUser();
            if (u == null) { tok(""); return; }
            u.getIdToken(false).addOnCompleteListener(t -> tok(t.isSuccessful() && t.getResult() != null && t.getResult().getToken() != null ? t.getResult().getToken() : ""));
        }

        @JavascriptInterface
        public void signIn() { runOnUiThread(MainActivity.this::startSignIn); }

        @JavascriptInterface
        public void signOut() {
            FirebaseAuth a = auth();
            if (a != null) a.signOut();
            cb("out", "");
        }

        @JavascriptInterface
        public void pull() {
            FirebaseUser u = auth() == null ? null : auth().getCurrentUser();
            if (u == null) { cb("err", "Not signed in."); return; }
            FirebaseFirestore.getInstance().collection("users").document(u.getUid()).get().addOnCompleteListener(t -> {
                if (!t.isSuccessful()) { cb("err", "Couldn't reach the cloud: " + t.getException().getMessage()); return; }
                try {
                    DocumentSnapshot d = t.getResult();
                    Blob b = d.exists() ? d.getBlob("data") : null;
                    cb("pulled", b == null ? "" : gunzip(b.toBytes()));
                } catch (IOException e) {
                    cb("err", "Cloud data is unreadable.");
                }
            });
        }

        @JavascriptInterface
        public void push(String json) {
            FirebaseUser u = auth() == null ? null : auth().getCurrentUser();
            if (u == null) { cb("err", "Not signed in."); return; }
            try {
                byte[] z = gzip(json);
                if (z.length > 900_000) { cb("err", "Too much data to sync."); return; }
                Map<String, Object> m = new HashMap<>();
                m.put("data", Blob.fromBytes(z));
                m.put("ts", System.currentTimeMillis());
                FirebaseFirestore.getInstance().collection("users").document(u.getUid()).set(m).addOnCompleteListener(t -> {
                    if (t.isSuccessful()) cb("pushed", ""); else cb("err", "Upload failed: " + t.getException().getMessage());
                });
            } catch (IOException e) {
                cb("err", "Couldn't prepare the data.");
            }
        }
    }

    private FirebaseAuth auth() {
        try { return FirebaseAuth.getInstance(); } catch (Throwable t) { return null; }
    }

    /** Sends a result back to sync.js (SaturnSync.cb). */
    private void cb(String type, String data) {
        final String js = "window.SaturnSync&&SaturnSync.cb(" + JSONObject.quote(type) + "," + JSONObject.quote(data == null ? "" : data) + ")";
        web.post(() -> web.evaluateJavascript(js, null));
    }

    private void tok(String t) {
        final String js = "window.SaturnCom&&SaturnCom.tok(" + JSONObject.quote(t) + ")";
        web.post(() -> web.evaluateJavascript(js, null));
    }

    private static byte[] gzip(String s) throws IOException {
        ByteArrayOutputStream o = new ByteArrayOutputStream();
        try (GZIPOutputStream g = new GZIPOutputStream(o)) { g.write(s.getBytes("UTF-8")); }
        return o.toByteArray();
    }

    private static String gunzip(byte[] b) throws IOException {
        try (GZIPInputStream g = new GZIPInputStream(new ByteArrayInputStream(b)); ByteArrayOutputStream o = new ByteArrayOutputStream()) {
            byte[] buf = new byte[8192];
            int n;
            while ((n = g.read(buf)) > 0) o.write(buf, 0, n);
            return o.toString("UTF-8");
        }
    }

    private void startSignIn() {
        // default_web_client_id is generated from google-services.json; looked up by name so the app still builds without that file
        int id = getResources().getIdentifier("default_web_client_id", "string", getPackageName());
        if (id == 0 || auth() == null) { cb("err", "Sync isn't set up in this build."); return; }
        GetCredentialRequest req = new GetCredentialRequest.Builder()
                .addCredentialOption(new GetSignInWithGoogleOption.Builder(getString(id)).build())
                .build();
        CredentialManager.create(this).getCredentialAsync(this, req, new CancellationSignal(),
                r -> new Handler(Looper.getMainLooper()).post(r),
                new CredentialManagerCallback<GetCredentialResponse, GetCredentialException>() {
                    @Override
                    public void onResult(GetCredentialResponse res) {
                        Credential c = res.getCredential();
                        try {
                            if (!(c instanceof CustomCredential) || !GoogleIdTokenCredential.TYPE_GOOGLE_ID_TOKEN_CREDENTIAL.equals(c.getType())) {
                                cb("err", "Unsupported sign-in type.");
                                return;
                            }
                            String token = GoogleIdTokenCredential.createFrom(((CustomCredential) c).getData()).getIdToken();
                            auth().signInWithCredential(GoogleAuthProvider.getCredential(token, null)).addOnCompleteListener(t -> {
                                if (t.isSuccessful()) cb("in", ""); else cb("err", "Sign-in failed: " + t.getException().getMessage());
                            });
                        } catch (Exception e) {
                            cb("err", "Sign-in failed: " + e.getMessage());
                        }
                    }

                    @Override
                    public void onError(GetCredentialException e) { cb("err", "Sign-in failed: " + e.getType() + " - " + e.getMessage()); }
                });
    }

    /** Exposed to the web app as window.AndroidTTS (inspection voice alert) */
    public class Voice {
        @JavascriptInterface
        public void speak(String text) {
            if (tts != null && ttsReady) tts.speak(text, TextToSpeech.QUEUE_FLUSH, null, "saturn");
        }
    }


    private void applyTheme(boolean dark) {
        int c = dark ? 0xFF0B1220 : 0xFFE6EEF7;
        getWindow().setStatusBarColor(c);
        getWindow().setNavigationBarColor(c);
        if (web != null) web.setBackgroundColor(c);
        View d = getWindow().getDecorView();
        int f = d.getSystemUiVisibility();
        int light = View.SYSTEM_UI_FLAG_LIGHT_STATUS_BAR | (Build.VERSION.SDK_INT >= 26 ? View.SYSTEM_UI_FLAG_LIGHT_NAVIGATION_BAR : 0);
        d.setSystemUiVisibility(dark ? (f & ~light) : (f | light));
    }

    @SuppressLint({"SetJavaScriptEnabled", "AddJavascriptInterface"})
    @Override
    protected void onCreate(Bundle b) {
        super.onCreate(b);
        setRequestedOrientation(ActivityInfo.SCREEN_ORIENTATION_PORTRAIT);
        setVolumeControlStream(android.media.AudioManager.STREAM_MUSIC);

        tts = new TextToSpeech(getApplicationContext(), status -> {
            if (status == TextToSpeech.SUCCESS) {
                tts.setLanguage(Locale.getDefault());
                ttsReady = true;
            }
        });

        web = new WebView(this);
        web.setBackgroundColor(0xFF0B1220);
        setContentView(web);

        // serves bundled files from https://appassets.androidplatform.net/ (secure origin: localStorage, IndexedDB, WebRTC work)
        final WebViewAssetLoader loader = new WebViewAssetLoader.Builder()
                .addPathHandler("/", new WebViewAssetLoader.AssetsPathHandler(this))
                .build();

        WebSettings s = web.getSettings();
        s.setJavaScriptEnabled(true);
        s.setDomStorageEnabled(true);
        s.setDatabaseEnabled(true);
        s.setMediaPlaybackRequiresUserGesture(false);
        s.setAllowFileAccess(false);
        s.setBuiltInZoomControls(false);
        s.setSupportZoom(false);
        web.setOverScrollMode(View.OVER_SCROLL_NEVER);
        web.addJavascriptInterface(new Native(), "SaturnNative");
        web.addJavascriptInterface(new Voice(), "AndroidTTS");
        web.addJavascriptInterface(new Cloud(), "SaturnCloud");

        web.setWebViewClient(new WebViewClient() {
            @Override
            public WebResourceResponse shouldInterceptRequest(WebView v, WebResourceRequest r) {
                return loader.shouldInterceptRequest(r.getUrl());
            }

            // links in Community messages open in the browser, never inside the app
            @Override
            public boolean shouldOverrideUrlLoading(WebView v, WebResourceRequest r) {
                Uri u = r.getUrl();
                if ("appassets.androidplatform.net".equals(u.getHost())) return false;
                try { startActivity(new Intent(Intent.ACTION_VIEW, u)); } catch (Exception e) { }
                return true;
            }
        });
        web.setWebChromeClient(new WebChromeClient() {
            @Override
            public void onPermissionRequest(PermissionRequest r) {
                // only the microphone (Community voice clips), only for the app's own pages
                boolean mic = false;
                for (String p : r.getResources()) if (PermissionRequest.RESOURCE_AUDIO_CAPTURE.equals(p)) mic = true;
                if (!mic || !"appassets.androidplatform.net".equals(r.getOrigin().getHost())) { r.deny(); return; }
                if (checkSelfPermission(Manifest.permission.RECORD_AUDIO) == PackageManager.PERMISSION_GRANTED) {
                    r.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
                } else {
                    if (pendingPerm != null) pendingPerm.deny();
                    pendingPerm = r;
                    requestPermissions(new String[]{Manifest.permission.RECORD_AUDIO}, 7);
                }
            }

            // window.prompt / confirm / alert do nothing in a bare WebView, so show real dialogs (used by Rename session)
            @Override
            public boolean onJsPrompt(WebView v, String url, String msg, String def, final JsPromptResult r) {
                final EditText et = new EditText(MainActivity.this);
                et.setText(def == null ? "" : def);
                et.setSingleLine(true);
                new AlertDialog.Builder(MainActivity.this)
                        .setTitle(msg)
                        .setView(et)
                        .setPositiveButton("OK", (d, w) -> r.confirm(et.getText().toString()))
                        .setNegativeButton("Cancel", (d, w) -> r.cancel())
                        .setOnCancelListener(d -> r.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsConfirm(WebView v, String url, String msg, final JsResult r) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(msg)
                        .setPositiveButton("OK", (d, w) -> r.confirm())
                        .setNegativeButton("Cancel", (d, w) -> r.cancel())
                        .setOnCancelListener(d -> r.cancel())
                        .show();
                return true;
            }

            @Override
            public boolean onJsAlert(WebView v, String url, String msg, final JsResult r) {
                new AlertDialog.Builder(MainActivity.this)
                        .setMessage(msg)
                        .setPositiveButton("OK", (d, w) -> r.confirm())
                        .setOnCancelListener(d -> r.confirm())
                        .show();
                return true;
            }

            // makes <input type="file"> work (custom background image / video)
            @Override
            public boolean onShowFileChooser(WebView v, ValueCallback<Uri[]> cb, FileChooserParams p) {
                if (picker != null) picker.onReceiveValue(null);
                picker = cb;
                Intent i = new Intent(Intent.ACTION_GET_CONTENT);
                i.addCategory(Intent.CATEGORY_OPENABLE);
                i.setType("*/*");
                i.putExtra(Intent.EXTRA_MIME_TYPES, new String[]{"image/*", "video/*"});
                try {
                    startActivityForResult(Intent.createChooser(i, "Choose file"), PICK);
                } catch (Exception e) {
                    picker = null;
                    return false;
                }
                return true;
            }
        });

        if (b != null) web.restoreState(b);
        else web.loadUrl("https://appassets.androidplatform.net/index.html");
    }

    @Override
    protected void onActivityResult(int req, int res, Intent data) {
        super.onActivityResult(req, res, data);
        if (req == PICK && picker != null) {
            Uri[] r = null;
            if (res == RESULT_OK && data != null) r = WebChromeClient.FileChooserParams.parseResult(res, data);
            picker.onReceiveValue(r);
            picker = null;
        }
    }

    @Override
    public void onRequestPermissionsResult(int code, String[] perms, int[] res) {
        super.onRequestPermissionsResult(code, perms, res);
        if (code == 7 && pendingPerm != null) {
            if (res.length > 0 && res[0] == PackageManager.PERMISSION_GRANTED) pendingPerm.grant(new String[]{PermissionRequest.RESOURCE_AUDIO_CAPTURE});
            else pendingPerm.deny();
            pendingPerm = null;
        }
    }

    @Override
    protected void onSaveInstanceState(Bundle o) {
        super.onSaveInstanceState(o);
        web.saveState(o);
    }

    @Override
    public void onBackPressed() {
        if (web.canGoBack()) web.goBack(); else super.onBackPressed();
    }

    @Override protected void onPause() { super.onPause(); web.onPause(); }
    @Override protected void onResume() { super.onResume(); web.onResume(); }

    @Override
    protected void onDestroy() {
        if (tts != null) { tts.stop(); tts.shutdown(); }
        super.onDestroy();
    }
}

