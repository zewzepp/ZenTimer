/* Web-only stand-in for the Android ZenCloud bridge: Google sign-in (Google Identity Services) -> Firebase Auth REST,
   then Firestore REST for the solve backup. Same methods and callbacks as MainActivity.Cloud, so sync.js and community.js are unchanged.
   build_web.py fills in the two placeholders from app/google-services.json. */
(() => {
  if (window.ZenCloud) return;
  const KEY = '__API_KEY__', CID = '__CLIENT_ID__', PRJ = '__PROJECT__', SK = 'zen-web-auth';
  const DOC = 'https://firestore.googleapis.com/v1/projects/' + PRJ + '/databases/(default)/documents/users/';
  let s = null, idTok = '', exp = 0, gis = null;
  try { s = JSON.parse(localStorage.getItem(SK)); } catch (e) {}

  const cb = (t, d) => window.ZenSync && ZenSync.cb(t, d || '');
  const save = () => s ? localStorage.setItem(SK, JSON.stringify(s)) : localStorage.removeItem(SK);
  const post = (url, body, form) => fetch(url, {
    method: 'POST',
    headers: { 'Content-Type': form ? 'application/x-www-form-urlencoded' : 'application/json' },
    body: form ? new URLSearchParams(body) : JSON.stringify(body)
  }).then(async r => { const j = await r.json().catch(() => ({})); if (!r.ok) throw new Error((j.error && (j.error.message || j.error)) || 'Error ' + r.status); return j; });

  const setTok = j => { idTok = j.idToken || j.id_token; exp = Date.now() + (+(j.expiresIn || j.expires_in) || 3600) * 1000; };
  async function fresh() {
    if (!s) throw new Error('Not signed in.');
    if (idTok && Date.now() < exp - 3e5) return idTok;
    const j = await post('https://securetoken.googleapis.com/v1/token?key=' + KEY, { grant_type: 'refresh_token', refresh_token: s.rt }, true);
    s.rt = j.refresh_token || s.rt; save(); setTok(j); return idTok;
  }
  const loadGis = () => gis || (gis = new Promise((ok, no) => {
    if (window.google && google.accounts) return ok();
    const e = document.createElement('script');
    e.src = 'https://accounts.google.com/gsi/client'; e.async = true;
    e.onload = ok; e.onerror = () => { gis = null; no(new Error('Couldn\u2019t load Google sign-in. Check your connection.')); };
    document.head.appendChild(e);
  }));
  // load the sign-in script when Community is opened, so the Sign in tap can open the popup straight away
  document.addEventListener('click', e => { if (!s && e.target.closest('[data-go="com"]')) loadGis().catch(() => {}); }, true);

  const gz = async (buf, Stream) => new Uint8Array(await new Response(new Blob([buf]).stream().pipeThrough(new Stream('gzip'))).arrayBuffer());
  const b64 = u8 => { let t = ''; for (let i = 0; i < u8.length; i += 8192) t += String.fromCharCode.apply(null, u8.subarray(i, i + 8192)); return btoa(t); };

  window.ZenCloud = {
    ready: () => !!KEY && !!CID && !KEY.startsWith('__'),
    user: () => s ? s.email : '',
    uid: () => s ? s.uid : '',
    name: () => s ? (s.name || s.email.split('@')[0]) : '',
    token() { fresh().then(t => window.ZenCom && ZenCom.tok(t), () => window.ZenCom && ZenCom.tok('')); },
    signIn() {
      loadGis().then(() => {
        google.accounts.oauth2.initTokenClient({
          client_id: CID, scope: 'openid email profile',
          callback: r => {
            if (r.error || !r.access_token) return cb('err', r.error === 'access_denied' ? 'Sign-in was cancelled.' : 'Sign-in failed: ' + (r.error_description || r.error || 'unknown error'));
            post('https://identitytoolkit.googleapis.com/v1/accounts:signInWithIdp?key=' + KEY, {
              postBody: 'access_token=' + r.access_token + '&providerId=google.com', requestUri: location.origin, returnSecureToken: true
            }).then(j => {
              s = { uid: j.localId, email: j.email || '', name: j.displayName || '', rt: j.refreshToken };
              save(); setTok(j); cb('in');
            }).catch(e => cb('err', 'Sign-in failed: ' + e.message));
          },
          error_callback: e => cb('err', e && e.type === 'popup_closed' ? 'Sign-in was cancelled.' : 'Sign-in failed: ' + (e && e.type || 'popup blocked'))
        }).requestAccessToken({ prompt: 'select_account' });
      }).catch(e => cb('err', e.message));
    },
    signOut() { s = null; idTok = ''; save(); cb('out'); },
    pull() {
      fresh().then(t => fetch(DOC + s.uid, { headers: { Authorization: 'Bearer ' + t } })).then(async r => {
        if (r.status == 404) return cb('pulled', '');
        const j = await r.json();
        if (!r.ok) throw new Error(j.error && j.error.message || 'Error ' + r.status);
        const v = j.fields && j.fields.data && j.fields.data.bytesValue;
        if (!v) return cb('pulled', '');
        const u8 = Uint8Array.from(atob(v), c => c.charCodeAt(0));
        cb('pulled', await new Response(new Blob([u8]).stream().pipeThrough(new DecompressionStream('gzip'))).text());
      }).catch(e => cb('err', 'Couldn\u2019t reach the cloud: ' + e.message));
    },
    push(json) {
      fresh().then(async t => {
        const z = await gz(new TextEncoder().encode(json), CompressionStream);
        if (z.length > 900000) return cb('err', 'Too much data to sync.');
        const r = await fetch(DOC + s.uid, {
          method: 'PATCH', headers: { Authorization: 'Bearer ' + t, 'Content-Type': 'application/json' },
          body: JSON.stringify({ fields: { data: { bytesValue: b64(z) }, ts: { integerValue: String(Date.now()) } } })
        });
        if (!r.ok) throw new Error(((await r.json().catch(() => ({}))).error || {}).message || 'Error ' + r.status);
        cb('pushed');
      }).catch(e => cb('err', 'Upload failed: ' + e.message));
    }
  };
})();
