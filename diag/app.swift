// Temporal: la página a pantalla completa, como la app instalada en la pantalla de inicio (empieza bajo la barra de estado).
import UIKit
import WebKit
final class VC: UIViewController {
  override var preferredStatusBarStyle: UIStatusBarStyle { .lightContent }
  override func viewDidLoad() {
    super.viewDidLoad()
    view.backgroundColor = .black
    let c = WKWebViewConfiguration()
    if (CommandLine.arguments.last ?? "").contains("e=cuenta") {
      typealias F = @convention(c) (AnyObject, Selector, Bool) -> Void
      for n in ["_setCompositingRepaintCountersVisible:", "_setCompositingBordersVisible:"] {
        let s = NSSelectorFromString(n)
        if c.preferences.responds(to: s) { unsafeBitCast(c.preferences.method(for: s), to: F.self)(c.preferences, s, true); NSLog("SFDIAG si %@", n) } else { NSLog("SFDIAG no %@", n) }
      }
    }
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
