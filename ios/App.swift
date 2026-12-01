// iOS shell: a WKWebView around app/src/main/assets, with the same bridges as MainActivity.java.
import AVFoundation
import UIKit
import WebKit

@main
final class AppDelegate: UIResponder, UIApplicationDelegate {
    func application(_ app: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
        try? AVAudioSession.sharedInstance().setCategory(.playback, options: .mixWithOthers)
        return true
    }
    func application(_ app: UIApplication, configurationForConnecting s: UISceneSession, options: UIScene.ConnectionOptions) -> UISceneConfiguration {
        let c = UISceneConfiguration(name: nil, sessionRole: s.role)
        c.delegateClass = SceneDelegate.self
        return c
    }
}

final class SceneDelegate: UIResponder, UIWindowSceneDelegate {
    var window: UIWindow?
    func scene(_ scene: UIScene, willConnectTo s: UISceneSession, options: UIScene.ConnectionOptions) {
        guard let ws = scene as? UIWindowScene else { return }
        window = UIWindow(windowScene: ws)
        window?.rootViewController = WebController()
        window?.makeKeyAndVisible()
    }
}

/// Serves the bundled files from saturn://app/ so localStorage and IndexedDB have a stable origin.
final class AssetHandler: NSObject, WKURLSchemeHandler {
    private let root = Bundle.main.resourceURL!.appendingPathComponent("assets").standardizedFileURL
    private let types = ["html": "text/html", "js": "text/javascript", "css": "text/css", "png": "image/png", "woff": "font/woff"]

    func webView(_ w: WKWebView, start task: WKURLSchemeTask) {
        guard let url = task.request.url else { return task.didFailWithError(URLError(.badURL)) }
        let file = root.appendingPathComponent(url.path).standardizedFileURL
        guard file.path.hasPrefix(root.path + "/"), let data = try? Data(contentsOf: file) else {
            return task.didFailWithError(URLError(.fileDoesNotExist))
        }
        let head = ["Content-Type": types[file.pathExtension] ?? "application/octet-stream",
                    "Content-Length": String(data.count), "Access-Control-Allow-Origin": "*"]
        task.didReceive(HTTPURLResponse(url: url, statusCode: 200, httpVersion: "HTTP/1.1", headerFields: head)!)
        task.didReceive(data)
        task.didFinish()
    }
    func webView(_ w: WKWebView, stop task: WKURLSchemeTask) {}
}

final class WebController: UIViewController, WKScriptMessageHandler, WKUIDelegate {
    private var web: WKWebView!
    private let voice = AVSpeechSynthesizer()
    private var dark = true

    override var preferredStatusBarStyle: UIStatusBarStyle { dark ? .lightContent : .darkContent }
    override var supportedInterfaceOrientations: UIInterfaceOrientationMask { .portrait }

    override func viewDidLoad() {
        super.viewDidLoad()
        let c = WKWebViewConfiguration()
        c.setURLSchemeHandler(AssetHandler(), forURLScheme: "saturn")
        c.allowsInlineMediaPlayback = true
        c.mediaTypesRequiringUserActionForPlayback = []
        c.userContentController.add(self, name: "saturn")
        c.userContentController.addUserScript(WKUserScript(source: bridge(), injectionTime: .atDocumentStart, forMainFrameOnly: true))
        web = WKWebView(frame: .zero, configuration: c)
        web.uiDelegate = self
        web.isOpaque = false
        web.scrollView.bounces = false
        web.scrollView.contentInsetAdjustmentBehavior = .never
        web.translatesAutoresizingMaskIntoConstraints = false
        view.addSubview(web)
        let g = view.safeAreaLayoutGuide
        NSLayoutConstraint.activate([
            web.topAnchor.constraint(equalTo: g.topAnchor), web.bottomAnchor.constraint(equalTo: g.bottomAnchor),
            web.leadingAnchor.constraint(equalTo: g.leadingAnchor), web.trailingAnchor.constraint(equalTo: g.trailingAnchor),
        ])
        applyTheme(true)
        web.load(URLRequest(url: URL(string: "saturn://app/index.html")!))
    }

    /// WebKit may under-report cores, which would wrongly switch the web app to lite mode, so pass the real count.
    private func bridge() -> String {
        let p = ProcessInfo.processInfo
        let lite = p.physicalMemory < 2_800_000_000 || p.processorCount <= 4
        return """
        (()=>{const send=(f,v)=>webkit.messageHandlers.saturn.postMessage([f,v]);
        Object.defineProperty(navigator,'hardwareConcurrency',{get:()=>\(p.processorCount)});
        window.SaturnNative={lite:()=>\(lite),keepOn:v=>send('keepOn',!!v),copy:t=>send('copy',String(t)),theme:d=>send('theme',!!d)};
        window.AndroidTTS={speak:t=>send('speak',String(t))};})();
        """
    }

    func userContentController(_ u: WKUserContentController, didReceive m: WKScriptMessage) {
        guard let a = m.body as? [Any], a.count == 2, let f = a[0] as? String else { return }
        switch f {
        case "keepOn": UIApplication.shared.isIdleTimerDisabled = a[1] as? Bool ?? false
        case "copy": UIPasteboard.general.string = a[1] as? String
        case "theme": applyTheme(a[1] as? Bool ?? true)
        case "speak":
            voice.stopSpeaking(at: .immediate)
            voice.speak(AVSpeechUtterance(string: a[1] as? String ?? ""))
        default: break
        }
    }

    private func applyTheme(_ d: Bool) {
        dark = d
        let c = d ? UIColor(red: 11/255, green: 18/255, blue: 32/255, alpha: 1)
                  : UIColor(red: 230/255, green: 238/255, blue: 247/255, alpha: 1)
        view.backgroundColor = c
        web.backgroundColor = c
        setNeedsStatusBarAppearanceUpdate()
    }

    // window.alert / confirm / prompt (prompt is used by Rename session)
    private func dialog(_ msg: String, input: String?, cancel: Bool, done: @escaping (Bool, String?) -> Void) {
        let a = UIAlertController(title: nil, message: msg, preferredStyle: .alert)
        if let t = input { a.addTextField { $0.text = t } }
        if cancel { a.addAction(UIAlertAction(title: "Cancel", style: .cancel) { _ in done(false, nil) }) }
        a.addAction(UIAlertAction(title: "OK", style: .default) { [weak a] _ in done(true, a?.textFields?.first?.text) })
        present(a, animated: true)
    }
    func webView(_ w: WKWebView, runJavaScriptAlertPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping () -> Void) {
        dialog(m, input: nil, cancel: false) { _, _ in h() }
    }
    func webView(_ w: WKWebView, runJavaScriptConfirmPanelWithMessage m: String, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping (Bool) -> Void) {
        dialog(m, input: nil, cancel: true) { ok, _ in h(ok) }
    }
    func webView(_ w: WKWebView, runJavaScriptTextInputPanelWithPrompt m: String, defaultText t: String?, initiatedByFrame f: WKFrameInfo, completionHandler h: @escaping (String?) -> Void) {
        dialog(m, input: t ?? "", cancel: true) { ok, s in h(ok ? s : nil) }
    }
}
