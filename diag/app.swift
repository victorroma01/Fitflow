// Temporal: la página a pantalla completa, como la app de la pantalla de inicio, para tocarla de verdad (XCUITest). La dirección, en el último argumento.
import UIKit
import WebKit
final class VC: UIViewController {
  override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    /* los vídeos sin sonido, en su sitio y solos, como en Safari y en la app de la pantalla de inicio (aquí, de serie, no) */
    let c = WKWebViewConfiguration()
    c.allowsInlineMediaPlayback = true
    c.mediaTypesRequiringUserActionForPlayback = .audio
    let w = WKWebView(frame: .zero, configuration: c)
    w.isOpaque = false
    w.backgroundColor = .black
    w.scrollView.contentInsetAdjustmentBehavior = .never
    w.translatesAutoresizingMaskIntoConstraints = false
    view.addSubview(w)
    NSLayoutConstraint.activate([w.topAnchor.constraint(equalTo: view.safeAreaLayoutGuide.topAnchor), w.bottomAnchor.constraint(equalTo: view.bottomAnchor), w.leadingAnchor.constraint(equalTo: view.leadingAnchor), w.trailingAnchor.constraint(equalTo: view.trailingAnchor)])
    if let u = URL(string: CommandLine.arguments.last ?? "") { w.load(URLRequest(url: u)) }
  }
}
@main final class AppDelegate: UIResponder, UIApplicationDelegate {
  var window: UIWindow?
  func application(_ a: UIApplication, didFinishLaunchingWithOptions o: [UIApplication.LaunchOptionsKey: Any]?) -> Bool {
    window = UIWindow(frame: UIScreen.main.bounds)
    window?.rootViewController = VC()
    window?.makeKeyAndVisible()
    return true
  }
}
