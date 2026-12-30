import XCTest
final class Toques: XCTestCase {
  static var port = 8123
  override func setUp() { continueAfterFailure = true }
  func say(_ s: String) { for l in s.split(separator: "\n") { print("SFTOQUE " + l) } }
  func shot(_ name: String) { try? XCUIScreen.main.screenshot().pngRepresentation.write(to: URL(fileURLWithPath: "/tmp/cap/\(name).png")) }
  func at(_ a: XCUIApplication, _ x: CGFloat, _ y: CGFloat) -> XCUICoordinate { a.coordinate(withNormalizedOffset: .zero).withOffset(CGVector(dx: x, dy: y)) }
  func f(_ r: CGRect) -> String { "[\(Int(r.minX)),\(Int(r.minY)),\(Int(r.maxX)),\(Int(r.maxY))]" }
  /* estas máquinas van despacio: se toca hasta que sale el teclado, y se mira que se haya escrito todo */
  func abre(_ a: XCUIApplication, _ t: XCUIElement, _ k: XCUIElement, _ n: String) {
    for i in 0..<4 {
      at(a, t.frame.midX, t.frame.midY).tap()
      if k.waitForExistence(timeout: 9) { say("\(n) teclado al toque \(i + 1)"); sleep(2); return }
      say("\(n) toque \(i + 1) sin teclado; campo \(f(t.frame))"); shot(n + "x\(i)")
    }
  }
  func escribe(_ a: XCUIApplication, _ t: XCUIElement, _ s: String, _ n: String) {
    for i in 0..<3 {
      a.typeText(s)
      for _ in 0..<12 { if (t.value as? String ?? "").hasSuffix(String(s.suffix(6))) { sleep(1); return }; sleep(1) }
      say("\(n) escrito a medias (\(i + 1)): «\(t.value as? String ?? "")»")
    }
  }
  /* lo mismo en la app de una página, en Safari y en la app de la pantalla de inicio */
  func pasos(_ a: XCUIApplication, _ n: String) {
    let t = a.webViews.textViews.firstMatch, k = a.keyboards.firstMatch
    let back = a.webViews.buttons["Volver"].firstMatch, send = a.webViews.buttons["Enviar"].firstMatch
    say("\(n) campo \(t.waitForExistence(timeout: 40)) \(f(t.frame)) ventana \(f(a.windows.firstMatch.frame)) volver \(f(back.frame))")
    shot(n + "1")
    abre(a, t, k, n)
    say("\(n) tocado: teclado \(k.exists) \(k.exists ? f(k.frame) : "") campo \(f(t.frame)) volver \(f(back.frame))")
    shot(n + "2")
    if !k.exists { return }
    escribe(a, t, "Una cosa mas: puedo cambiar mi nombre de usuario sin perder los entrenos que ya tengo guardados?", n)
    say("\(n) escrito: campo \(f(t.frame)) enviar \(f(send.frame)) encendido \(send.isEnabled)")
    shot(n + "3")
    at(a, send.frame.midX, send.frame.midY).tap()
    sleep(4)
    say("\(n) enviado: teclado \(k.exists) \(k.exists ? f(k.frame) : "") campo \(f(t.frame)) texto «\(t.value as? String ?? "")»")
    shot(n + "4")
    if k.exists { escribe(a, t, "Otra cosa", n) }
    shot(n + "5")
    at(a, 120, back.frame.maxY + 150).tap()
    sleep(4)
    say("\(n) tras tocar la conversación: teclado \(k.exists) campo \(f(t.frame)) volver \(f(back.frame))")
    shot(n + "6")
    if !k.exists { abre(a, t, k, n) }
    /* deslizar la conversación con el teclado abierto */
    at(a, 200, 330).press(forDuration: 0.05, thenDragTo: at(a, 200, 460), withVelocity: .default, thenHoldForDuration: 0.1)
    sleep(4)
    say("\(n) tras deslizar: teclado \(k.exists) \(k.exists ? f(k.frame) : "") campo \(f(t.frame)) volver \(f(back.frame))")
    shot(n + "7")
    at(a, back.frame.midX, back.frame.midY).tap()
    sleep(4)
    say("\(n) tras volver: teclado \(k.exists) campo \(t.exists)")
    shot(n + "8")
  }
  func test1Pagina() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8130/pruebas/index.html?e=chat"]
    a.launch()
    sleep(9)
    pasos(a, "w")
  }
  func test4Corto() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8133/pruebas/index.html?e=corto"]
    a.launch()
    sleep(9)
    pasos(a, "c")
  }
  func safari(_ port: Int, _ scene: String) -> XCUIApplication {
    let s = XCUIApplication(bundleIdentifier: "com.apple.mobilesafari")
    s.launch()
    sleep(5)
    for b in ["Continue", "Not Now", "Close"] where s.buttons[b].exists { s.buttons[b].tap(); sleep(1) }
    XCUIDevice.shared.system.open(URL(string: "http://127.0.0.1:\(port)/pruebas/index.html?e=\(scene)")!)
    _ = s.wait(for: .runningForeground, timeout: 30)
    sleep(12)
    let tip = s.staticTexts.matching(NSPredicate(format: "label CONTAINS[c] 'Bookmarks'")).firstMatch
    for _ in 0..<4 where tip.exists {
      let x = s.buttons.matching(NSPredicate(format: "label CONTAINS[c] 'close' OR label CONTAINS[c] 'dismiss'")).firstMatch
      say("safari: aviso; cerrar \(x.exists) \(x.exists ? f(x.frame) : "")")
      if x.exists && x.isHittable { x.tap() } else { at(s, 353, 620).tap() }
      sleep(4)
    }
    say("safari: aviso a la vista \(tip.exists)")
    return s
  }
  /* una ventana que sube desde abajo: se cierra bajándola con el dedo; y la pestaña y una página se desplazan */
  func test5Hoja() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8144/pruebas/index.html?e=hoja"]
    a.launch()
    sleep(10)
    let t = a.webViews.staticTexts["Prueba"].firstMatch
    say("k ventana \(t.waitForExistence(timeout: 40)) \(f(t.frame))")
    shot("k1")
    let y = t.frame.midY
    at(a, 200, y).press(forDuration: 0.05, thenDragTo: at(a, 200, y + 60), withVelocity: .slow, thenHoldForDuration: 0.6)
    sleep(3)
    say("k bajada solo un poco: sigue \(t.exists) \(t.exists ? f(t.frame) : "")")
    shot("k2")
    at(a, 200, y).press(forDuration: 0.05, thenDragTo: at(a, 200, y + 260), withVelocity: .fast, thenHoldForDuration: 0)
    sleep(3)
    say("k bajada del todo: sigue \(t.exists)")
    shot("k3")
    at(a, 200, 620).press(forDuration: 0.05, thenDragTo: at(a, 200, 220), withVelocity: .fast, thenHoldForDuration: 0)
    sleep(3)
    shot("k4")
  }
  func boton(_ a: XCUIApplication, _ s: String) -> XCUIElement { a.webViews.buttons.matching(NSPredicate(format: "label BEGINSWITH %@", s)).firstMatch }
  /* Compartir App: el «Compartir» del iPhone y el código */
  func test6Compartir() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8145/pruebas/index.html?e=perfil"]
    a.launch()
    sleep(10)
    let link = boton(a, "Compartir enlace")
    say("q enlace \(link.waitForExistence(timeout: 40)) \(f(link.frame))")
    sleep(2)
    shot("q1")
    at(a, link.frame.midX, link.frame.midY).tap()
    sleep(9)
    shot("q2")
    let list = a.otherElements["ActivityListView"].firstMatch
    say("q ventana de compartir \(list.exists)")
    for l in a.debugDescription.split(separator: "\n") where l.lowercased().contains("stratafit") || l.contains("github") || l.contains("LPLinkView") { say("q " + String(l.trimmingCharacters(in: .whitespaces).prefix(190))) }
    let close = a.buttons.matching(NSPredicate(format: "label ==[c] 'Close' OR identifier == 'header.closeButton'")).firstMatch
    if close.exists { close.tap() } else { at(a, 200, 70).tap() }
    sleep(4)
    say("q cerrada \(!list.exists)")
    let code = boton(a, "Código QR")
    at(a, code.frame.midX, code.frame.midY).tap()
    sleep(5)
    shot("q3")
    let img = a.webViews.images.matching(NSPredicate(format: "label BEGINSWITH 'Código QR con'")).firstMatch
    say("q código \(img.exists) \(img.exists ? img.label + f(img.frame) : "")")
    let back = a.webViews.buttons["Volver"].firstMatch
    at(a, back.frame.midX, back.frame.midY).tap()
    sleep(3)
    say("q de vuelta en Perfil \(boton(a, "Compartir enlace").exists)")
  }
  /* Fallos y sugerencias, en una página: elegir el tipo, escribir y enviar */
  func test7Avisos() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8146/pruebas/index.html?e=avisos"]
    a.launch()
    sleep(10)
    let kind = a.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Sugerencia'")).firstMatch
    say("r tipo \(kind.waitForExistence(timeout: 40)) \(f(kind.frame))")
    shot("r1")
    at(a, kind.frame.midX, kind.frame.midY).tap()
    sleep(3)
    let t = a.webViews.textViews.firstMatch, k = a.keyboards.firstMatch
    for i in 0..<3 {
      if t.waitForExistence(timeout: 25) { break }
      say("r el toque \(i + 1) en el tipo no ha llegado")
      at(a, kind.frame.midX, kind.frame.midY).tap()
    }
    sleep(3)
    shot("r2")
    abre(a, t, k, "r")
    escribe(a, t, "Poner una nota a cada serie", "r")
    say("r escrito: campo \(f(t.frame)) teclado \(k.exists ? f(k.frame) : "")")
    shot("r3")
    let send = a.webViews.buttons["Enviar"].firstMatch
    /* arrastrando fuera del campo, con el teclado abierto: se llega a «Enviar»? */
    for (n, y) in [("desde los datos técnicos", 400), ("desde el campo", 260)] {
      at(a, 120, CGFloat(y)).press(forDuration: 0.05, thenDragTo: at(a, 120, CGFloat(y - 180)), withVelocity: .default, thenHoldForDuration: 0.1)
      sleep(3)
      say("r arrastrar \(n): enviar \(f(send.frame)) campo \(f(t.frame)) teclado \(k.exists ? f(k.frame) : "no")")
    }
    shot("r4")
    if k.exists && send.frame.maxY > k.frame.minY - 46 {
      let ok = a.buttons.matching(NSPredicate(format: "label ==[c] 'Done' OR identifier ==[c] 'Done' OR label ==[c] 'Hecho'")).firstMatch
      say("r cerrar el teclado: botón \(ok.exists) \(ok.exists ? f(ok.frame) : "")")
      if ok.exists { at(a, ok.frame.midX, ok.frame.midY).tap() } else { at(a, 366, k.frame.minY - 24).tap() }
      sleep(4)
      shot("r4b")
    }
    say("r enviar \(f(send.frame)) teclado \(k.exists)")
    at(a, send.frame.midX, send.frame.midY).tap()
    sleep(5)
    shot("r5")
    say("r enviado: campo \(t.exists)")
  }
  func campo(_ a: XCUIApplication, _ s: String) -> XCUIElement { a.webViews.textFields.matching(NSPredicate(format: "label BEGINSWITH %@", s)).firstMatch }
  func toca(_ a: XCUIApplication, _ e: XCUIElement) { at(a, e.frame.midX, e.frame.midY).tap(); sleep(4) }
  func cierra(_ a: XCUIApplication, _ k: XCUIElement, _ n: String) {
    let ok = a.buttons.matching(NSPredicate(format: "label ==[c] 'Done' OR identifier ==[c] 'Done' OR label ==[c] 'Hecho'")).firstMatch
    say("\(n) cerrar el teclado: botón \(ok.exists) \(ok.exists ? f(ok.frame) : "")")
    if ok.exists { toca(a, ok) } else if k.exists { at(a, 366, k.frame.minY - 24).tap(); sleep(4) }
  }
  /* Registrar cardio: los tres campos del tiempo y la distancia, con el teclado de números; escribir encima; otro día; y guardar */
  func test8Cardio() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8147/pruebas/index.html?e=cardio"]
    a.launch()
    sleep(10)
    let k = a.keyboards.firstMatch
    let h = campo(a, "Horas"), m = campo(a, "Minutos"), s = campo(a, "Segundos"), d = campo(a, "Distancia")
    say("d campos \(m.waitForExistence(timeout: 40)) \(f(h.frame)) \(f(m.frame)) \(f(s.frame)) \(f(d.frame))")
    shot("d1")
    abre(a, m, k, "d")
    shot("d2")
    a.typeText("33"); sleep(3)
    toca(a, s); a.typeText("30"); sleep(3)
    toca(a, d); a.typeText("6.2"); sleep(3)
    say("d escrito: \(h.value ?? "") \(m.value ?? "") \(s.value ?? "") \(d.value ?? "") teclado \(k.exists ? f(k.frame) : "no")")
    shot("d3")
    toca(a, m)
    shot("d4")
    a.typeText("45"); sleep(3)
    say("d minutos, encima: \(m.value ?? "")")
    toca(a, h); a.typeText("1"); sleep(3)
    cierra(a, k, "d")
    say("d al cerrar: \(h.value ?? "") \(m.value ?? "") \(s.value ?? "") \(d.value ?? "")")
    shot("d5")
    toca(a, boton(a, "Otro día"))
    shot("d6")
    say("d calendario al tocar «Otro día»: \(a.datePickers.firstMatch.exists)")
    if a.datePickers.firstMatch.exists { at(a, 200, 90).tap(); sleep(4) }
    shot("d6b")
    let day = a.webViews.descendants(matching: .any).matching(NSPredicate(format: "label BEGINSWITH 'Fecha'")).allElementsBoundByIndex.last
    if let day { say("d fecha \(f(day.frame)) \(day.value ?? "")"); toca(a, day); shot("d7"); at(a, 200, 90).tap(); sleep(4) }
    shot("d8")
    let save = a.webViews.buttons["Guardar"].firstMatch
    say("d guardar \(save.exists) \(f(save.frame))")
    toca(a, save)
    shot("d9")
    say("d guardado: sigue la página \(m.exists)")
  }
  /* Borrar todos los datos: la palabra, con el teclado abierto */
  func test9Borrar() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8148/pruebas/index.html?e=borrar"]
    a.launch()
    sleep(10)
    let row = boton(a, "Borrar todos los datos"), k = a.keyboards.firstMatch
    say("e fila \(row.waitForExistence(timeout: 40)) \(f(row.frame))")
    sleep(3)
    shot("e1")
    toca(a, row)
    shot("e2")
    let t = a.webViews.textFields.firstMatch, go = a.webViews.buttons["Borrar todo"].firstMatch
    say("e campo \(t.exists) \(f(t.frame)) botón \(go.exists) \(go.isEnabled) \(f(go.frame))")
    abre(a, t, k, "e")
    shot("e3")
    a.typeText("BORRA"); sleep(3)
    say("e a medias: \(t.value ?? "") botón \(go.isEnabled)")
    a.typeText("R"); sleep(3)
    say("e escrito: \(t.value ?? "") botón \(go.isEnabled) \(f(go.frame)) teclado \(k.exists ? f(k.frame) : "no")")
    shot("e4")
    toca(a, go)
    shot("e5")
  }
  /* Corregir un producto: lo que no cuadra, debajo de su campo, con el teclado abierto. El valor ya está escrito; se toca «Guardar» */
  func mal(_ port: Int, _ v: String, _ n: String) {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:\(port)/pruebas/index.html?e=mal&v=\(v)"]
    a.launch()
    sleep(14)
    let k = a.keyboards.firstMatch, save = a.webViews.buttons["Guardar"].firstMatch
    say("\(n) guardar \(save.waitForExistence(timeout: 40)) \(f(save.frame))")
    sleep(3)
    shot(n + "1")
    toca(a, save)
    sleep(3)
    if !k.exists { say("\(n) otra vez"); toca(a, save); sleep(3) }
    say("\(n) teclado \(k.exists ? f(k.frame) : "no")")
    shot(n + "2")
  }
  /* Registrar cardio, con una distancia imposible: el aviso de arriba, con el teclado abierto */
  func test13Aviso() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8152/pruebas/index.html?e=aviso"]
    a.launch()
    sleep(14)
    let save = a.webViews.buttons["Guardar"].firstMatch
    say("l guardar \(save.waitForExistence(timeout: 40)) \(f(save.frame))")
    sleep(3)
    at(a, save.frame.midX, save.frame.midY).tap()
    shot("l1")
    sleep(1)
    shot("l2")
  }
  func test10Kcal() { mal(8149, "kcal:690", "g") }
  /* las animaciones de los lotes 11 a 20: lo hace la página (driver.js); aquí se espera y se mira */
  func test14Lotes() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8152/pruebas/index.html?e=lotes"]
    a.launch()
    sleep(14); shot("o1")
    let fin = a.webViews.staticTexts["Lotes 11 a 20"].firstMatch
    var t = 0
    while !fin.exists && t < 120 { sleep(5); t += 1 }
    say("lotes: fin \(fin.exists) tras \(t * 5) s"); shot("o2")
    sleep(16); shot("o3"); sleep(8); shot("o4")
  }
  /* el remo alto en máquina: su fila y su ficha, con el vídeo (lo mide driver.js) */
  func test17Remo() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8152/pruebas/index.html?e=remo"]
    a.launch()
    let t = a.webViews.staticTexts["Remo alto en máquina"].firstMatch
    say("remo: en la lista \(t.waitForExistence(timeout: 60))"); sleep(2); shot("r1")
    sleep(6); shot("r9")
    sleep(6); for i in 2..<8 { shot("r\(i)"); usleep(450000) }
    sleep(16); shot("r8")
  }
  /* Administración → Productos por revisar: la lista, un producto y unas kcal que no pueden ser */
  func test15Verificar() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8153/pruebas/index.html?e=fvmal"]
    a.launch()
    sleep(14)
    let row = boton(a, "Atún claro")
    say("p fila \(row.waitForExistence(timeout: 40)) \(f(row.frame))"); shot("p1")
    at(a, row.frame.midX, row.frame.midY).tap()
    sleep(5); shot("p2")
    let save = boton(a, "Verificar"), k = a.keyboards.firstMatch
    say("p verificar \(save.exists) \(f(save.frame))")
    at(a, save.frame.midX, save.frame.midY).tap()
    sleep(6)
    say("p teclado \(k.exists ? f(k.frame) : "no")"); shot("p3")
    let hecho = a.toolbars.buttons.matching(NSPredicate(format: "label IN {'Done','OK','Listo','Hecho'}")).firstMatch
    if hecho.exists { hecho.tap(); sleep(3) }
    shot("p4")
  }
  /* rechazar una propuesta: lo que se escribe y el botón de enviarlo, con el teclado abierto */
  func test16Rechazar() {
    let a = XCUIApplication()
    a.launchArguments = ["http://127.0.0.1:8147/pruebas/index.html?e=fv"]
    a.launch()
    sleep(14)
    let row = boton(a, "Atún claro"), k = a.keyboards.firstMatch
    _ = row.waitForExistence(timeout: 40)
    at(a, row.frame.midX, row.frame.midY).tap()
    sleep(4); a.swipeUp(); sleep(3)
    let no = boton(a, "Rechazar")
    say("w rechazar \(no.exists) \(f(no.frame))")
    at(a, no.frame.midX, no.frame.midY).tap()
    _ = k.waitForExistence(timeout: 12); sleep(3)
    let send = boton(a, "Rechazar y avisar"), t = a.webViews.textViews.firstMatch
    say("w teclado \(k.exists ? f(k.frame) : "no") texto \(t.exists ? f(t.frame) : "no") botón \(f(send.frame))"); shot("w1")
    if k.exists { a.typeText("No se lee la etiqueta"); sleep(4) }
    say("w escrito «\(t.value as? String ?? "")» botón \(f(send.frame))"); shot("w2")
    at(a, send.frame.midX, send.frame.midY).tap()
    sleep(5)
    say("w de vuelta en la lista: \(boton(a, "Galletas").exists)"); shot("w3")
  }
  func test11Sal() { mal(8150, "salt:101", "i") }
  func test12Sat() { mal(8151, "sat:18", "j") }
  func test2Safari() { pasos(safari(8131, "chat"), "s") }
  func test3Inicio() {
    let s = safari(8132, "chat"), home = XCUIApplication(bundleIdentifier: "com.apple.springboard")
    func press(_ names: [String], _ kinds: [XCUIElementQuery]) -> Bool {
      for n in names {
        for q in kinds {
          let e = q.matching(NSPredicate(format: "label ==[c] %@ OR identifier == %@", n, n)).firstMatch
          if e.exists && e.isHittable { say("inicio: toco «\(n)» \(f(e.frame))"); e.tap(); sleep(3); return true }
        }
      }
      return false
    }
    shot("h0")
    _ = press(["More", "MoreMenuButton"], [s.buttons])
    _ = press(["Share", "ShareButton"], [s.buttons, s.cells, s.staticTexts])
    sleep(2)
    shot("h0b")
    let add = NSPredicate(format: "label CONTAINS[c] 'Home Screen'")
    let list = s.collectionViews["activityCollectionView"].firstMatch
    var hit = false
    for k in 0..<6 {
      let e = s.descendants(matching: .any).matching(add).firstMatch
      if e.exists && e.isHittable { say("inicio: añadir en \(f(e.frame)) tras \(k)"); e.tap(); hit = true; break }
      if k == 0 && press(["View More"], [s.buttons, s.cells, s.staticTexts]) { continue }
      if list.exists { list.swipeUp() } else { s.swipeUp() }
      sleep(1)
    }
    if !hit {
      for l in s.debugDescription.split(separator: "\n") where l.contains("ctionGroupCell") || l.contains("Home") { say(String(l.trimmingCharacters(in: .whitespaces).prefix(170))) }
    }
    /* la ventana tarda en cargar en estas máquinas: hasta entonces, «Add» no hace nada */
    say("inicio: nombre \(s.textFields.firstMatch.waitForExistence(timeout: 40))")
    sleep(4)
    shot("h0c")
    _ = press(["Add"], [s.buttons])
    sleep(8)
    XCUIDevice.shared.press(.home)
    sleep(4)
    let ic = home.icons.matching(NSPredicate(format: "label CONTAINS[c] 'strata' OR label CONTAINS[c] 'prueba' OR label CONTAINS[c] '127'")).firstMatch
    _ = ic.waitForExistence(timeout: 15)
    for _ in 0..<2 where !(ic.exists && ic.isHittable) { home.swipeLeft(); sleep(2) }
    shot("h0d")
    say("inicio: icono \(ic.exists) \(ic.exists ? ic.label : "")")
    if !ic.exists { return }
    ic.tap()
    sleep(14)
    shot("h0e")
    for id in ["com.apple.webapp", "com.apple.WebApp", "com.apple.WebSheet"] {
      let w = XCUIApplication(bundleIdentifier: id)
      say("inicio: \(id) \(w.state.rawValue)")
      if w.state == .runningForeground { pasos(w, "h"); return }
    }
    let win = home.windows.firstMatch.frame
    at(home, win.midX - 30, win.maxY - 62).tap()
    sleep(3)
    shot("h2")
    at(home, 200, 330).press(forDuration: 0.05, thenDragTo: at(home, 200, 460), withVelocity: .default, thenHoldForDuration: 0.1)
    sleep(2)
    shot("h7")
    say("inicio: por coordenadas, ventana \(f(win))")
  }
}
