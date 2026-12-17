// =====================================================================
//  TRACTIVE KM · Paseos de Choco y Moa
//  App para Scriptable (iPhone). Se conecta a Tractive, descarga el GPS
//  de cada collar y muestra un panel con mapa, gráficas y paseos.
//
//  · Ejecutar en Scriptable  → panel completo (mapa, gráficas, lista)
//  · Widget de Scriptable    → km de hoy y de 7 días por perro
//  · Atajos ("Run Script")   → parámetro: hoy, 7 o 30 → resumen en texto
//                              parámetro: salir → cierra la sesión
// =====================================================================

// ------------------------- VERSIÓN -------------------------
// Sale en Más (abajo del todo), en el informe de errores y en el registro de arranque
const VERSION_APP = "66"

// ------------------------- AJUSTES -------------------------
const AJUSTES = {
  maxKmPorPaseo: 10,        // solo cuentan los paseos de 10 km o menos
  velPerroMax: 25,          // km/h que pueden alcanzar corriendo (La Roda)
  velSostenida: 14,         // ir seguido por encima de 14 km/h...
  minutosSostenida: 2,      // ...más de 2 min...
  kmMinCoche: 0.5,          // ...o más de 500 m = coche (las paradas cortas en cruces no lo cortan)
  velPaso: 10,              // al subir o bajar del coche, lo que vaya a más de 10 km/h el primer minuto no cuenta
  velMediaMaxPaseo: 9,      // un «paseo» con media de más de 9 km/h es coche
  // Atascos y semáforos (tramos lentos pegados a un viaje en coche)
  vueltaInicioKm: 0.25,     // un paseo desde el coche aparcado suele volver cerca de donde empezó
  rectitudAtasco: 0.6,      // entre dos tramos en coche: si va casi recto y no vuelve, es atasco
  paradoAtasco: 0.15,       // ...y para y arranca (15 % del tiempo casi parado)...
  velMediaAtasco: 7,        // ...o va de media a menos de 7 km/h
  rectitudEntrada: 0.85,    // al llegar o salir en coche: tramo lento muy recto...
  anguloEntrada: 45,        // ...que sigue la dirección de la carretera (grados)...
  paradoEntrada: 0.25,      // ...y con parones (25 % del tiempo parado) = atasco
  minKmEntrada: 0.15,       // si ese tramo mide menos de 150 m se deja como estaba
  minMetrosTramo: 15,       // quita el temblor del GPS con el perro parado
  minMetrosVivo: 8,         // con el modo en vivo (un punto cada pocos segundos y buena precisión) se afina a 8 m
  maxIncertidumbreM: 150,   // ignora solo los puntos con precisión muy mala
  saltoMinM: 80,            // un punto que se va más de 80 m y vuelve enseguida es un salto del GPS
  pausaNuevoPaseoMin: 20,   // si pasan 20 min sin puntos, empieza otro paseo
  historialDesde: "2024-01-01", // no se busca nada anterior a esta fecha
  semanasVaciasParaParar: 8,    // al ir hacia atrás, para tras 8 semanas seguidas sin datos
  solapeM: 40,              // un «paseo» que va por encima de un trayecto en coche (a menos de 40 m)...
  solapeCoche: 0.6,         // ...en el 60 % de su recorrido...
  solapeHoras: 2,           // ...con ese coche 2 h antes o después, y sin volver al inicio = coche
  paradaMin: 10,            // si el perro está quieto más de 10 min, el paseo se corta ahí (ese rato no cuenta)
  kmRectoCoche: 1.5,        // un «paseo» de más de 1,5 km que va casi recto de A a B...
  rectitudCoche: 0.75,      // ...(75 % en línea recta, sin volver)...
  velMediaRecto: 7,         // ...y a más de 7 km/h de media en marcha = coche
  velCocheSeguro: 30,       // ningún perro corre a más de 30 km/h: los tirones por encima son el coche...
  rachasCoche: 2,           // ...si hay 2 o más tirones así...
  kmRachasCoche: 0.3,
  // Coche con pocas posiciones (el collar manda un punto cada varios minutos):
  saltoLargoKm: 0.6,        // entre dos puntos seguidos más de 600 m...
  velSaltoLargo: 7,         // ...a más de 7 km/h = coche (un perro no hace eso en línea recta entre dos posiciones)
  velRachaRecta: 8,         // varios puntos seguidos a 8 km/h o más...
  kmRachaRecta: 1.0,        // ...que suman 1 km o más casi en línea recta = coche       // ...que sumen 300 m o más (o un solo tirón de más de 800 m) = coche, aunque entre medias vaya despacio
  descargasALaVez: 1,           // semanas que se piden a Tractive a la vez (1 = sin agobiar al servidor)
  pausaPeticionesMs: 400,       // espera mínima entre peticiones a Tractive
  minutosEntreSync: 5,          // al abrir, no vuelve a preguntar a Tractive si se actualizó hace menos de esto
  puntosRutaReciente: 300,      // detalle del mapa en los últimos 30 días
  puntosRutaAntigua: 40,        // detalle del mapa en paseos más antiguos (para que el historial no pese)
  semanasRapidas: 1,            // al abrir solo se baja desde la última actualización (esta semana, y la anterior si hace falta); el resto ya está guardado
  saludCadaMin: 15,             // sueño y descanso: no se pide a Tractive más de una vez cada 15 min
  // En bici (Mondraker) con ellos por el monte: corren detrás un buen rato a 14–28 km/h y la ruta es más larga
  velBiciMax: 28,               // ir seguido deprisa sin pasar nunca de 28 km/h es correr detrás de la bici, no el coche...
  minutosBici: 3,               // ...si dura 3 min o más (lo más corto ya lo trata el análisis normal)...
  rectitudBici: 0.9,            // ...y no va en línea recta como por una carretera (en tramos de más de 1 km)
  velMediaMaxBici: 25,          // de media, como mucho 25 km/h
  maxKmBici: 40,                // en bici cuentan las salidas de hasta 40 km (andando siguen siendo 10)
  horasModoBici: 8,             // el «Modo bici» se apaga solo a las 8 h por si se te olvida
}

const COLORES = { choco: "#E5484D", moa: "#3B82F6" } // Choco rojo, Moa azul
const COLORES_EXTRA = ["#8BD17C", "#F2B33D", "#B48CF2"]

// ------------------------- TRACTIVE -------------------------
const API = "https://graph.tractive.com/4"
const CLIENTE = "625e533dc3c3b41c28a669f0"
const KC = "tractive_km_"
const APS = "https://aps-api.tractive.com/api/1"

let SIN_UI = false
const sinPantalla = () => config.runsInWidget || SIN_UI
async function pedirCredenciales() {
  if (sinPantalla()) throw new Error("Abre el script en Scriptable para iniciar sesión en Tractive.")
  const a = new Alert()
  a.title = "Tractive"
  a.message = "Inicia sesión con tu cuenta de Tractive. Se guarda en el llavero del iPhone."
  a.addTextField("Correo", Keychain.contains(KC + "email") ? Keychain.get(KC + "email") : "")
  a.addSecureTextField("Contraseña", "")
  a.addAction("Entrar")
  a.addCancelAction("Cancelar")
  if ((await a.presentAlert()) === -1) throw new Error("Inicio de sesión cancelado.")
  const email = a.textFieldValue(0).trim()
  const clave = a.textFieldValue(1)
  Keychain.set(KC + "email", email)
  Keychain.set(KC + "clave", clave)
  return { email, clave }
}

async function credenciales() {
  if (Keychain.contains(KC + "email") && Keychain.contains(KC + "clave")) {
    return { email: Keychain.get(KC + "email"), clave: Keychain.get(KC + "clave") }
  }
  return pedirCredenciales()
}

async function pedirToken(c) {
  const req = new Request(API + "/auth/token")
  req.method = "POST"
  req.headers = { "X-Tractive-Client": CLIENTE, "Content-Type": "application/json" }
  req.body = JSON.stringify({ platform_email: c.email, platform_token: c.clave, grant_type: "tractive" })
  req.timeoutInterval = 30
  await turno(true) // el carril rápido: si no, al empezar el directo el login esperaba detrás de la actualización
  let res = null
  try { res = await req.loadJSON() } catch (e) { res = null }
  const st = req.response ? req.response.statusCode : 0
  if (st === 429) throw errorLimite(req)
  if (st === 0 || st >= 500) throw new Error("Sin conexión con Tractive. Prueba en un momento.")
  if (!res || !res.access_token || st >= 400) return null
  return { user_id: res.user_id, access_token: res.access_token, expires_at: res.expires_at || Date.now() / 1000 + 3600 }
}

let loginEnCurso = null
async function login() {
  if (Keychain.contains(KC + "token")) {
    try {
      const t = JSON.parse(Keychain.get(KC + "token"))
      if (t.expires_at * 1000 > Date.now() + 60000) return t
    } catch (e) {}
  }
  if (loginEnCurso) return loginEnCurso
  loginEnCurso = loginNuevo()
  try { return await loginEnCurso } finally { loginEnCurso = null }
}
async function loginNuevo() {
  let t = await pedirToken(await credenciales())
  if (!t && !sinPantalla()) t = await pedirToken(await pedirCredenciales())
  if (!t) throw new Error("No se pudo entrar en Tractive. Revisa el correo y la contraseña.")
  Keychain.set(KC + "token", JSON.stringify(t))
  return t
}

function cerrarSesion() {
  for (const k of ["email", "clave", "token"]) if (Keychain.contains(KC + k)) Keychain.remove(KC + k)
}

// Las peticiones a Tractive van en fila y separadas, para que no nos corte con el error 429
const esperar = ms => new Promise(r => Timer.schedule(Math.max(1, ms), false, r))
let proximoTurno = 0
// Al cerrar el panel se cancela lo pendiente: así el script termina de verdad y la próxima vez abre a la primera
let CANCELADO = false
// Deja hueco al panel entre cálculos largos. Si ya cerraste el panel, corta el cálculo: si seguía por detrás
// (por ejemplo recalculando el historial), la siguiente vez que abrías la app se quedaba en negro
let PANEL_CERRADO = false
// Mientras hay paseo en directo, la actualización de fondo se para del todo (antes seguía muy despacio,
// ocupaba el carril del directo y además gastaba el iPhone calculando: por eso tardaba en empezar a contar)
let EN_SYNC = false
function pausaSiDirecto() { if (VIVO_ON && EN_SYNC) { const e = new Error("En pausa durante el paseo en directo"); e.pausaDirecto = true; throw e } }
// VIGIA: mira cada segundo y medio si en la pantalla has pulsado «empezar paseo». Antes, si la app estaba
// actualizando (calculando), el aviso de empezar no se leía hasta que terminaba: por eso tardaba en arrancar.
let VIGIA = null, ultVigia = 0
const respirar = async () => {
  if (PANEL_CERRADO) throw new Error("cancelado")
  if (VIGIA && !VIVO_ON && Date.now() - ultVigia > 1500) { ultVigia = Date.now(); try { await VIGIA() } catch (e) {} }
  pausaSiDirecto(); await esperar(1)
}
const HIST_PET = [], HIST_PRIO = []
let VIVO_ON = false
async function turno(prio) {
  if (CANCELADO) throw new Error("cancelado")
  if (!prio) pausaSiDirecto()
  // Dos carriles con su propio límite por minuto: el directo y los botones (luz, sonido…) no esperan a que
  // termine la actualización de fondo (antes contaban juntos y al empezar el paseo había que esperar casi un minuto)
  const H = prio ? HIST_PRIO : HIST_PET, lim = prio ? 30 : (VIVO_ON ? 4 : 50)
  for (let k = 0; k < 60; k++) {
    const ahora = Date.now()
    while (H.length && H[0] < ahora - 60000) H.shift()
    if (H.length < lim) break
    await esperar(Math.min(5000, H[0] + 60000 - ahora + 50))
    if (CANCELADO) throw new Error("cancelado")
  }
  H.push(Date.now())
  if (prio) return // el directo y los botones van por su carril, sin esperar a la fila general
  // Con el directo puesto, lo demás va más despacio para dejarle sitio
  const pausa = VIVO_ON ? Math.max(AJUSTES.pausaPeticionesMs, 10000) : AJUSTES.pausaPeticionesMs
  const t = Math.max(Date.now(), proximoTurno)
  proximoTurno = t + pausa
  if (t > Date.now()) await esperar(t - Date.now())
}
function errorLimite(req) {
  const e = new Error("Tractive pide esperar (demasiadas peticiones)")
  e.limite = true
  try {
    const h = req.response.headers || {}
    e.espera = parseInt(h["Retry-After"] || h["retry-after"] || "0", 10) || 0
  } catch (x) { e.espera = 0 }
  return e
}

async function get(ruta, tok, prio) {
  // Solo va por el carril rápido lo que lo pide (directo, botones, login). Antes, con el directo puesto, también se colaba
  // la descarga del historial (todas las «positions») y le quitaba los turnos al directo
  await turno(prio || /\/command\//.test(ruta))
  const req = new Request(API + ruta)
  req.headers = { "X-Tractive-Client": CLIENTE, "Authorization": "Bearer " + tok.access_token }
  req.timeoutInterval = 30 // si Tractive no contesta en 30 s, se corta en vez de quedarse colgado
  let data = null
  try { data = await req.loadJSON() } catch (e) { data = null }
  const st = req.response ? req.response.statusCode : 0
  if (st === 429) throw errorLimite(req)
  if (st === 401 || st === 403) { const e = new Error("Sesión caducada"); e.auth = true; throw e }
  if (st >= 400) throw new Error("Tractive respondió con error " + st)
  return data
}

async function perros(tok) {
  const trackers = (await get("/user/" + tok.user_id + "/trackers", tok, true)) || []
  const nombres = {}, mascotas = {}
  try {
    const objs = (await get("/user/" + tok.user_id + "/trackable_objects", tok, true)) || []
    const ds = await Promise.all(objs.map(o => get("/trackable_object/" + o._id, tok, true).catch(e => { if (e.auth) throw e; return null })))
    for (const d of ds) if (d && d.device_id) {
      if (d.details && d.details.name) nombres[d.device_id] = d.details.name
      if (d._id) mascotas[d.device_id] = d._id
    }
  } catch (e) { if (e.auth) throw e }
  let extra = 0
  return trackers
    .map(t => ({ id: t._id, nombre: nombres[t._id] || t._id, petId: mascotas[t._id] || null }))
    .sort((a, b) => a.nombre.localeCompare(b.nombre))
    .map(p => ({ ...p, color: COLORES[p.nombre.toLowerCase()] || COLORES_EXTRA[extra++ % COLORES_EXTRA.length] }))
}

async function posiciones(tok, trackerId, desde, hasta, prio) {
  const ruta = "/tracker/" + trackerId + "/positions?time_from=" + Math.floor(desde / 1000) +
    "&time_to=" + Math.floor(hasta / 1000) + "&format=json_segments"
  const segs = await get(ruta, tok, prio)
  if (!Array.isArray(segs)) return []
  const puntos = []
  for (const s of segs) { if (Array.isArray(s)) puntos.push(...s); else if (s) puntos.push(s) }
  return puntos
}

// ------------------------- CACHÉ -------------------------
// Los días ya cerrados se guardan en el iPhone: solo se descargan una vez.
const fm = FileManager.local()
const DIR = fm.joinPath(fm.documentsDirectory(), "tractive_km")
if (!fm.fileExists(DIR)) fm.createDirectory(DIR, true)

const F_ULTIMO = fm.joinPath(DIR, "ultimo.json")
const F_SYNC = fm.joinPath(DIR, "sync.json")
const F_CORR = fm.joinPath(DIR, "correcciones.json")
const F_EDIC = fm.joinPath(DIR, "ediciones.json")
const F_PREV = fm.joinPath(DIR, "script_anterior.js")    // la versión anterior del script, por si la nueva fallara
const F_ACT = fm.joinPath(DIR, "actualizacion.json")     // de qué versión a cuál se actualizó sola
const F_USR = fm.joinPath(DIR, "usuario.json")       // tus ajustes: objetivos, avisos, cartilla, tus km…
const F_TIEMPO = fm.joinPath(DIR, "tiempo.json")     // previsión del tiempo donde están los perros
const F_BAT = fm.joinPath(DIR, "bateria.json")       // historial de batería de cada collar (para saber cuánto le queda)
const F_ESTADO = fm.joinPath(DIR, "estado.json")     // última batería y posición de cada collar (para el widget y Siri)
const F_SITIOS = fm.joinPath(DIR, "sitios.json")     // nombres de los sitios donde se han parado (se buscan una vez)
const F_PERROS = fm.joinPath(DIR, "perros.json")
const F_LUGARES = fm.joinPath(DIR, "lugares.json")
const F_SALUD = fm.joinPath(DIR, "salud.json")
const F_VIVO = fm.joinPath(DIR, "vivo.json")
const F_WIDGET = fm.joinPath(DIR, "widget.json")       // resumen pequeño para el widget
const F_PANEL = fm.joinPath(DIR, "panel.html")
const F_PDATOS = fm.joinPath(DIR, "panel_datos.js")
// Solo una apertura de la app a la vez: si sales sin cerrar con la X, la anterior seguía viva por detrás
// y al volver a abrir se juntaban dos pantallas (pantalla en negro). La nueva le pide a la vieja que se cierre.
const F_INST = fm.joinPath(DIR, "instancia.json")
const INSTANCIA = Date.now() + "-" + Math.floor(Math.random() * 1e6)
const altDe = q => q ? (q.altitude != null ? q.altitude : (q.alt != null ? q.alt : null)) : null
// v66: desnivel de un paseo (metros que sube y baja). La altura del GPS baila: se suaviza (mediana de 5)
// y solo cuenta un cambio cuando pasa de 4 m, para no sumar ruido estando parado
function desnivelDe(pts) {
  const a = []
  for (const q of pts || []) { const v = altDe(q); if (v != null && isFinite(v) && (q.pos_uncertainty == null || q.pos_uncertainty <= 60) && (!q.sensor_used || /GPS|KNOWN/i.test(q.sensor_used))) a.push(v) }
  if (a.length < 5) return {}
  const m = a.map((_, i) => { const w = a.slice(Math.max(0, i - 2), i + 3).sort((x, y) => x - y); return w[w.length >> 1] })
  let ref = m[0], sube = 0, baja = 0, min = m[0], max = m[0]
  for (const v of m) { const d = v - ref; if (d >= 4) { sube += d; ref = v } else if (d <= -4) { baja -= d; ref = v } min = Math.min(min, v); max = Math.max(max, v) }
  return { sube: Math.round(sube), baja: Math.round(baja), altMin: Math.round(min), altMax: Math.round(max) }
}

function leerJSON(f, defecto) { try { if (fm.fileExists(f)) return JSON.parse(fm.readString(f)) } catch (e) {} return defecto }
function guardarJSON(f, v) { try { fm.writeString(f, JSON.stringify(v)) } catch (e) {} }

// Lugares de paseo: sitios marcados en el mapa donde los perros corren (aparcamiento de Valdecilla, prao de Castro…)
let LUGARES = leerJSON(F_LUGARES, [])
// Un lugar puede ser un círculo (centro y radio) o una zona dibujada a mano (polígono)
function enPoli(ll, poly) {
  let dentro = false
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const yi = poly[i][0], xi = poly[i][1], yj = poly[j][0], xj = poly[j][1]
    if (((yi > ll[0]) !== (yj > ll[0])) && (ll[1] < (xj - xi) * (ll[0] - yi) / (yj - yi) + xi)) dentro = !dentro
  }
  return dentro
}
function dentroLugar(l, ll) { return l.poly && l.poly.length >= 3 ? enPoli(ll, l.poly) : distanciaKm([l.lat, l.lon], ll) * 1000 <= l.r }
function lugarDe(ll) {
  for (const l of LUGARES) if (l.tipo !== "no" && l.tipo !== "casa" && dentroLugar(l, ll)) return l
  return null
}
// Zonas donde nunca pasean (autovía, puente de la ría del Eo…): todo lo que pase ahí es coche
function zonaNo(ll) {
  for (const l of LUGARES) if (l.tipo === "no" && dentroLugar(l, ll)) return l
  return null
}

function leerGuardado() {
  const g = leerJSON(F_ULTIMO, null)
  return g && g.dias && g.dias.length ? aligerar(g) : null
}

// Lo que se manda al panel tiene que pesar poco: si no, el iPhone tarda mucho en abrirlo.
// Los últimos 30 días van con todo el detalle; lo anterior, con la ruta simplificada,
// y lo descartado (coche) antiguo, solo con un trazo aproximado.
function aligerar(datos) {
  if (!datos || !datos.paseos || !datos.dias) return datos
  // 30 días: todo el detalle · hasta 1 año: ruta simplificada · más de 1 año: solo el trazo general (pesa mucho menos al abrir)
  const reciente = datos.dias[Math.max(0, datos.dias.length - 30)]
  const viejo = datos.dias[Math.max(0, datos.dias.length - 365)]
  for (const p of datos.paseos) {
    if (p.dia >= reciente || !p.ruta) continue
    const n = p.dia < viejo ? (p.estado === "ok" ? 20 : 6) : (p.estado === "ok" ? AJUSTES.puntosRutaAntigua : 12)
    if (p.lig === n) continue // ya aligerado: no se repasa en cada apertura
    p.ruta = reducirCoords(p.ruta, n); p.lig = n
    delete p.vr
  }
  return datos
}

// Bloqueo tras un 429: espera 1, 2, 5 y como mucho 10 min (antes llegaba a 30 min y la app se quedaba sin actualizar media hora).
// Si Tractive dice cuánto esperar (Retry-After), se le hace caso. Los fallos de hace más de 1 h no cuentan.
const MAX_BLOQUEO_MS = 10 * 60000
function bloqueado() {
  const s = leerJSON(F_SYNC, {})
  if (!s.bloqueadoHasta) return 0
  const b = Math.min(s.bloqueadoHasta, (s.tFallo || 0) + Math.max(MAX_BLOQUEO_MS, (s.retryAfter || 0) * 1000)) // borra los bloqueos largos de la versión anterior
  return b > Date.now() ? b : 0
}
function anotarLimite(e) {
  const s = leerJSON(F_SYNC, {})
  if (!s.tFallo || Date.now() - s.tFallo > 3600000) s.fallos = 0
  s.fallos = (s.fallos || 0) + 1
  const min = [1, 2, 5, 10][Math.min(s.fallos, 4) - 1]
  s.tFallo = Date.now(); s.retryAfter = e.espera || 0
  s.bloqueadoHasta = Date.now() + Math.max(min * 60000, (e.espera || 0) * 1000)
  guardarJSON(F_SYNC, s)
  return s.bloqueadoHasta
}
function anotarExito() { const s = leerJSON(F_SYNC, {}); s.fallos = 0; s.bloqueadoHasta = 0; s.tFallo = 0; s.retryAfter = 0; s.ultimoOk = Date.now(); guardarJSON(F_SYNC, s) }
function horaCorta(t) { const df = new DateFormatter(); df.dateFormat = "HH:mm"; return df.string(new Date(t)) }

// Correcciones a mano («Fue en coche» / «Fue un paseo»). Se aplican por tiempo, así sobreviven a recalcular.
function leerCorr() { return leerJSON(F_CORR, []) }
function aplicarCorr(datos, lista) {
  for (const x of datos.paseos) {
    if (x.estado0 == null) x.estado0 = x.estado
    x.estado = x.estado0; x.manual = 0
    const m = (x.inicio + x.fin) / 2
    for (const c of lista) if (c.perro === x.perro && m >= c.inicio && m <= c.fin) { x.estado = c.estado; x.manual = 1 }
  }
  datos.correcciones = lista
  return datos
}

// Trayectos retocados a mano: se guarda tu dibujo y se aplica siempre (también después de recalcular).
// El original se conserva para poder volver a él.
function leerEdic() { return leerJSON(F_EDIC, []) }
function aplicarEdic(datos, lista) {
  lista = lista || leerEdic()
  for (const x of datos.paseos) {
    const m = (x.inicio + x.fin) / 2
    const e = lista.find(e => e.perro === x.perro && ((m >= e.inicio && m <= e.fin) || ((e.inicio + e.fin) / 2 >= x.inicio && (e.inicio + e.fin) / 2 <= x.fin)))
    if (e) {
      if (!x.rutaOrig) { x.rutaOrig = x.ruta; x.kmOrig = x.km }
      x.ruta = e.ruta; x.km = e.km; x.editado = 1
      x.velMedia = x.mov > 0 ? +(x.km / (x.mov / 3600)).toFixed(1) : x.velMedia
    } else if (x.rutaOrig) {
      x.ruta = x.rutaOrig; x.km = x.kmOrig; delete x.rutaOrig; delete x.kmOrig; delete x.editado
      x.velMedia = x.mov > 0 ? +(x.km / (x.mov / 3600)).toFixed(1) : x.velMedia
    }
  }
  return datos
}

// ------------------------- TUS AJUSTES Y AVISOS -------------------------
function leerUsr() {
  const u = leerJSON(F_USR, {}) || {}
  u.objetivo = u.objetivo || {}; u.cartilla = u.cartilla || {}; u.notif = u.notif || {}; u.yo = u.yo || {}
  u.avisos = Object.assign({ objetivo: true, horaObjetivo: 19, bateria: 20, zonas: true, cartilla: true, semanal: true, calor: true, lluvia: true, umbralCalor: 27, tendencias: true, voz: true, actividad: true, mensual: true, tareas: true, familia: true, raro: true, cargar: true, domingo: true, distancia: 150, objAuto: false, luzAuto: true, calendario: false }, u.avisos || {})
  return u
}
function guardarUsr(u) { guardarJSON(F_USR, u) }

// ------------------------- FAMILIA: datos en común por una carpeta compartida de iCloud -------------------------
// Se crea una carpeta en iCloud Drive, se comparte con la otra persona y cada uno la añade en
// Scriptable › Ajustes › Marcadores de archivo con el nombre «Perros». Lo que apunte uno lo ve el otro.
const CLAVES_COMP = ["cartilla", "notas", "gastos", "fotos", "marcas", "rutas", "tareas", "paseador", "sesiones", "familia", "alias", "zonas", "tramos"]
function carpetaComp() {
  try { const fi = FileManager.iCloud(); if (fi.bookmarkExists("Perros")) return fi.bookmarkedPath("Perros") } catch (e) {}
  return null
}
async function sincCompartido(eventosNuevos) {
  const dir = carpetaComp()
  if (!dir) return { ok: false }
  const fi = FileManager.iCloud(), f = fi.joinPath(dir, "paseos_perros_compartido.json")
  let C = {}
  try { if (fi.fileExists(f)) { await fi.downloadFileFromiCloud(f); C = JSON.parse(fi.readString(f)) || {} } } catch (e) { anotarError("Carpeta compartida (leer)", e); C = {} }
  C.datos = C.datos || {}; C.eventos = C.eventos || []
  const u = leerUsr(); u._t = u._t || {}
  let cambioLocal = false, cambioComp = false
  for (const k of CLAVES_COMP) {
    const r = C.datos[k], tl = u._t[k] || 0
    if (r && r.t > tl) { u[k] = r.v; u._t[k] = r.t; cambioLocal = true }
    else if (u[k] !== undefined && (!r || tl > r.t)) { const t = tl || Date.now(); u._t[k] = t; C.datos[k] = { v: u[k], t, por: u.yoNombre || "" }; cambioComp = true; if (!tl) cambioLocal = true }
  }
  if (eventosNuevos && eventosNuevos.length) { C.eventos = C.eventos.concat(eventosNuevos).slice(-60); cambioComp = true }
  // Avisos de lo que ha hecho el otro (empezar o terminar un paseo…)
  const visto = u.eventoVisto || 0, yo = u.yoNombre || ""
  const nuevos = C.eventos.filter(e => e.t > visto && e.por !== yo && Date.now() - e.t < 6 * 3600000)
  if (C.eventos.length) { const mx = Math.max(...C.eventos.map(e => e.t)); if (mx > visto) { u.eventoVisto = mx; cambioLocal = true } }
  if (nuevos.length && u.avisos.familia !== false) for (const e of nuevos.slice(-3)) await avisar("ev_" + e.t, "🐾 " + e.txt, e.det || "Abre la app para verlo")
  if (cambioLocal) guardarUsr(u)
  if (cambioComp) { try { fi.writeString(f, JSON.stringify(C)) } catch (e) { anotarError("Carpeta compartida (guardar)", e); return { ok: false, error: e.message } } }
  return { ok: true, cambioLocal, t: Date.now() }
}
// Recordatorios de las tareas del día (comida, pastilla…) si a su hora nadie las ha marcado
const TAREAS_DEF_S = [
  { id: "cm", t: "🍖 Comida de la mañana", hora: 10 }, { id: "cn", t: "🍖 Comida de la noche", hora: 21 },
  { id: "pm", t: "🚶 Paseo de la mañana", tipo: "paseo", h0: 5, h1: 13, hora: 12 }, { id: "pn", t: "🌙 Paseo de la noche", tipo: "paseo", h0: 18, h1: 24, hora: 22.5 }
]
function normTxt(t) { return String(t || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9ñ ]/g, " ").replace(/\s+/g, " ").trim() }
function hechaDe(t) { return /^(paseo|bano|cepillado|pienso|jarabe)/.test(normTxt(t).replace(/^[^a-z]+/, "")) ? "hecho" : "hecha" }
function estadoTareas(u, datos) {
  const T = u.tareas || {}, defs = T.defs || TAREAS_DEF_S, hoy = isoDia(new Date()), hechas = (T.hechas || {})[hoy] || {}
  return defs.map(d => {
    const h = hechas[d.id]
    let auto = null
    if (!h && d.tipo === "paseo" && datos && datos.paseos) auto = datos.paseos.find(x => x.dia === hoy && x.estado === "ok" && x.km >= 0.3 && new Date(x.inicio * 1000).getHours() >= (d.h0 || 0) && new Date(x.inicio * 1000).getHours() < (d.h1 || 24))
    return { d, hecha: !!(h || auto), por: h ? h.por : null, t: h ? h.t : (auto ? auto.inicio * 1000 : null), auto: !!auto }
  })
}
// Siri: «comida hecha», «hecho pastilla», «¿han comido?», «tareas»
async function siriTareas(param) {
  const p = normTxt(param).replace(/\bcomer\b/g, "comida").replace(/\bpaseado\b/g, "paseo")
  const pregunta = /^(han comido|ha comido|tareas|que falta|pendiente|pendientes|que queda)/.test(p) || /\?$/.test(String(param).trim())
  const marcar = !pregunta && /(hecho|hecha|hechas|ya |he dado|dado|listo|lista)/.test(p)
  if (!pregunta && !marcar) return false
  try { await sincCompartido() } catch (e) {}
  const u = leerUsr(), datos = leerGuardado(), est = estadoTareas(u, datos)
  if (pregunta) {
    const filtro = /comid|comer/.test(p) ? est.filter(e => /comid/i.test(normTxt(e.d.t))) : est
    const txt = (filtro.length ? filtro : est).map(e => e.d.t.replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, "") + ": " + (e.hecha ? (e.auto ? "hecho (paseo detectado)" : hechaDe(e.d.t) + (e.por ? " por " + e.por : "") + (e.t ? " a las " + horaCorta(e.t) : "")) : "pendiente")).join(". ")
    Script.setShortcutOutput(txt + ".")
    return true
  }
  // ¿Qué tarea? La que más palabras comparta; si dice solo «comida», la de la mañana o la de la noche según la hora
  const palabras = p.replace(/(hecho|hecha|hechas|ya|he dado|dado|listo|lista|la|el|de|del|a|los|las)\b/g, " ").split(" ").filter(w => w.length > 2)
  let mejor = null, pm = 0
  for (const e of est) { const n = normTxt(e.d.t); const pts = palabras.filter(w => n.indexOf(w.slice(0, 5)) >= 0).length; if (pts > pm) { pm = pts; mejor = e } }
  if (pm && /comid/.test(normTxt(mejor.d.t)) && !/manana|noche/.test(p)) { const deHora = est.find(e => /comid/.test(normTxt(e.d.t)) && (new Date().getHours() < 15 ? /manana/ : /noche/).test(normTxt(e.d.t))); if (deHora) mejor = deHora }
  if (!mejor) { Script.setShortcutOutput("No sé qué tarea es. Tus tareas son: " + est.map(e => e.d.t.replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, "")).join(", ") + "."); return true }
  const hoy = isoDia(new Date()); u.tareas = u.tareas || {}; u.tareas.defs = u.tareas.defs || TAREAS_DEF_S; u.tareas.hechas = u.tareas.hechas || {}
  const dd = u.tareas.hechas[hoy] = u.tareas.hechas[hoy] || {}
  dd[mejor.d.id] = { por: u.yoNombre || "", t: Date.now() }
  u._t = u._t || {}; u._t.tareas = Date.now(); guardarUsr(u)
  try { await sincCompartido() } catch (e) {}
  try { await programarTareas(datos) } catch (e) {}
  Script.setShortcutOutput("Apuntado: " + mejor.d.t.replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, "") + " " + hechaDe(mejor.d.t) + ".")
  return true
}
// Widget de tareas (pantalla de inicio o de bloqueo). Parámetro del widget: tareas
function widgetTareas(fam) {
  const u = leerUsr(), est = estadoTareas(u, leerGuardado()), pend = est.filter(e => !e.hecha)
  const w = new ListWidget()
  w.url = URLScheme.forRunningScript()
  w.refreshAfterDate = new Date(Date.now() + 15 * 60000)
  if (fam.indexOf("accessory") === 0) {
    if (fam === "accessoryCircular") { const t = w.addText(pend.length ? String(pend.length) : "✓"); t.font = Font.boldSystemFont(22); t.centerAlignText(); const s = w.addText("tareas"); s.font = Font.systemFont(9); s.centerAlignText(); return w }
    const t = w.addText(pend.length ? "🐾 Falta: " + pend.map(e => e.d.t.replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, "").replace(/ de la /, " ")).join(" · ") : "🐾 Todo hecho hoy")
    t.font = Font.semiboldSystemFont(13); t.lineLimit = 3; t.minimumScaleFactor = 0.7
    return w
  }
  const grad = new LinearGradient(); grad.colors = [new Color("#17211B"), new Color("#0C120E")]; grad.locations = [0, 1]; w.backgroundGradient = grad
  w.setPadding(12, 14, 12, 14)
  const tit = w.addText("Tareas de hoy · " + (est.length - pend.length) + "/" + est.length); tit.font = Font.boldSystemFont(13); tit.textColor = new Color("#5BE596")
  w.addSpacer(6)
  const max = fam === "small" ? 4 : 6
  for (const e of est.slice(0, max)) {
    const r = w.addStack(); r.centerAlignContent()
    const c = r.addText(e.hecha ? "✓ " : "○ "); c.font = Font.boldSystemFont(13); c.textColor = e.hecha ? new Color("#46D483") : new Color("#F2B33D")
    const t = r.addText(e.d.t.replace(/^[^\wÁÉÍÓÚáéíóúÑñ]+/, "") + (e.hecha && e.por && fam !== "small" ? " · " + e.por : ""))
    t.font = Font.systemFont(12); t.textColor = e.hecha ? new Color("#8B969E") : Color.white(); t.lineLimit = 1; t.minimumScaleFactor = 0.75
    w.addSpacer(3)
  }
  w.addSpacer()
  return w
}
async function programarTareas(datos) {
  try {
    const u = leerUsr(), T = u.tareas || {}, defs = T.defs || [], hoy = isoDia(new Date()), hechas = (T.hechas || {})[hoy] || {}
    const pend = (await Notification.allPending()).filter(n => /^pp_tarea_/.test(n.identifier)).map(n => n.identifier)
    if (pend.length) Notification.removePending(pend)
    try {
      const NAC = { choco: "2024-02-02", moa: "2025-11-19" }, lista = ((leerJSON(F_PERROS, {}) || {}).lista) || []
      for (const p of lista) {
        const nac = ((u.cartilla || {})[p.id] || {}).nac || NAC[String(p.nombre).toLowerCase()]
        if (!nac) continue
        const n0 = new Date(nac + "T00:00:00"), hoy0 = new Date(); hoy0.setHours(0, 0, 0, 0)
        let prox = new Date(hoy0.getFullYear(), n0.getMonth(), n0.getDate(), 9, 0, 0)
        if (prox < new Date()) prox = new Date(hoy0.getFullYear() + 1, n0.getMonth(), n0.getDate(), 9, 0, 0)
        const anios = prox.getFullYear() - n0.getFullYear(), nom = p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase()
        const n = new Notification(); n.identifier = "pp_cumple_" + p.id; n.title = "🎂 ¡Hoy " + nom + " cumple " + anios + (anios === 1 ? " año" : " años") + "!"; n.body = "Un paseo especial y un premio, ¿no?"; n.setTriggerDate(prox)
        try { await n.schedule() } catch (e) {}
      }
    } catch (e) {}
    if (u.avisos.tareas === false) return
    for (const d of defs) {
      if (d.hora == null) continue
      let hecha = !!hechas[d.id]
      if (!hecha && d.tipo === "paseo" && datos && datos.paseos) hecha = datos.paseos.some(x => x.dia === hoy && x.estado === "ok" && x.km >= 0.3 && new Date(x.inicio * 1000).getHours() >= (d.h0 || 0) && new Date(x.inicio * 1000).getHours() < (d.h1 || 24))
      const cuando = new Date(); cuando.setHours(Math.floor(d.hora), Math.round((d.hora % 1) * 60), 0, 0)
      if (hecha || cuando <= new Date()) cuando.setDate(cuando.getDate() + 1)
      const n = new Notification(); n.identifier = "pp_tarea_" + d.id; n.title = "⏰ " + d.t; n.body = "Todavía nadie la ha marcado como hecha."; n.setTriggerDate(cuando)
      try { await n.schedule() } catch (e) {}
    }
  } catch (e) {}
}
// Revisión a fondo: qué collares tiene tu cuenta, qué manda cada uno y qué hay guardado
async function revisarPerros() {
  const tok = await login(), out = { t: Date.now(), perros: [], avisos: [] }
  const trackers = (await get("/user/" + tok.user_id + "/trackers", tok)) || []
  const cache = (leerJSON(F_PERROS, {}) || {}).lista || []
  const nuevos = await perros(tok)
  const idsT = trackers.map(t => t._id)
  for (const c of cache) if (idsT.indexOf(c.id) < 0) out.avisos.push("El collar " + c.id + " (" + c.nombre + ") ya no está en tu cuenta de Tractive: puede que lo hayas cambiado por otro.")
  for (const n of nuevos) if (!cache.find(c => c.id === n.id)) out.avisos.push("Hay un collar nuevo en tu cuenta: " + n.nombre + " (" + n.id + ").")
  if (out.avisos.length) { guardarJSON(F_PERROS, { t: Date.now(), lista: nuevos }); out.recargar = true }
  const ahora = Date.now()
  for (const p of (out.recargar ? await perrosCache(tok) : await perrosCache(tok))) {
    const r = { id: p.id, nombre: p.nombre, petId: p.petId || null }
    try { const d = await get("/tracker/" + p.id, tok); r.estado = d && d.state; r.modelo = d && (d.model_number || d.hw_edition || null) } catch (e) { r.errTracker = e.message }
    try { const h = await get("/device_hw_report/" + p.id, tok); if (h) { r.bateria = h.battery_level; r.tHw = h.time; r.ahorro = !!h.power_saving_zone_id } } catch (e) { r.errHw = e.message }
    try { const q = await get("/device_pos_report/" + p.id, tok); if (q && q.time) r.tPos = q.time } catch (e) { r.errPos = e.message }
    try { const pts = (await posiciones(tok, p.id, ahora - 48 * 3600000, ahora)).filter(puntoValido); r.pts48 = pts.length } catch (e) { r.errPts = e.message; r.pts48 = null }
    try { r.semanas = fm.listContents(DIR).filter(f => f.indexOf(p.id + "_s_") === 0).length } catch (e) { r.semanas = null }
    out.perros.push(r)
  }
  return out
}
async function compartirApp() {
  const tmp = fm.joinPath(fm.temporaryDirectory(), "PASEOS PERROS.js")
  try { if (fm.fileExists(tmp)) fm.remove(tmp) } catch (e) {}
  try { fm.writeString(tmp, FileManager.local().readString(module.filename)) } catch (e) { try { fm.copy(module.filename, tmp) } catch (e2) {} }
  const txt = "🐾 PASEOS PERROS (la app de Choco y Moa)\n\n" +
    "1. Instala «Scriptable» (gratis) del App Store.\n" +
    "2. Guarda el archivo PASEOS PERROS.js en Archivos › iCloud Drive › Scriptable.\n" +
    "3. Acepta la invitación de Tractive que te mando (dura 24 h).\n" +
    "4. Abre PASEOS PERROS en Scriptable y entra con TU usuario de Tractive.\n" +
    "5. En Más › Familia escribe tu nombre. Si los perros salen con un código, ponles el nombre en Más › Ajustes.\n" +
    "6. Para compartir la cartilla, notas y tareas: añade la carpeta compartida en Scriptable › Ajustes › Marcadores de archivo con el nombre «Perros»."
  try { Pasteboard.copy(txt) } catch (e) {}
  try { if (fm.fileExists(tmp)) QuickLook.present(tmp, false).catch(() => {}); else await ShareSheet.present([txt]) } catch (e) { try { await ShareSheet.present([txt]) } catch (e2) {} }
}
// Notificaciones del iPhone (las manda Scriptable). Todas llevan «pp_» delante para poder quitarlas.
const F_AVISOS = fm.joinPath(DIR, "avisos_hist.json")
const F_ERRORES = fm.joinPath(DIR, "errores.json")
function anotarError(donde, e) {
  try {
    const msg = e && e.message ? e.message : String(e)
    if (/cancelado/.test(msg)) return
    const l = leerJSON(F_ERRORES, []) || [], ult = l[l.length - 1]
    if (ult && ult.donde === donde && ult.msg === msg && Date.now() - ult.t < 600000) { ult.n = (ult.n || 1) + 1; ult.t = Date.now() }
    else l.push({ t: Date.now(), donde, msg: msg.slice(0, 300), n: 1 })
    guardarJSON(F_ERRORES, l.slice(-80))
  } catch (er) {}
}
function chequeo() {
  const r = { errores24: 0, bat: [] }
  try { r.errores24 = (leerJSON(F_ERRORES, []) || []).filter(x => Date.now() - x.t < 86400000 && !/límite/.test(x.donde)).length } catch (e) {}
  try { const est = leerJSON(F_ESTADO, {}) || {}, lista = ((leerJSON(F_PERROS, {}) || {}).lista) || []; for (const p of lista) { const b = (est.bat || {})[p.id]; if (b != null && b <= 15) r.bat.push(nomBonito(p.nombre) + " tiene el collar al " + b + " %") } } catch (e) {}
  try { const g = leerGuardado(); if (g && g.generado && Date.now() - g.generado > 12 * 3600000) r.viejo = Math.round((Date.now() - g.generado) / 3600000) + " h" } catch (e) {}
  return r
}
function informeErrores() {
  const l = leerJSON(F_ERRORES, []) || [], u = leerUsr()
  const cab = "PASEOS PERROS v" + VERSION_APP + " · informe de errores\n" + new Date().toLocaleString("es-ES") + " · iOS " + Device.systemVersion() + " · " + Device.model() +
    "\nAnálisis " + VERSION_ANALISIS.split("|")[0] + " · avisos activos: " + Object.keys(u.avisos || {}).filter(k => u.avisos[k] === true).length + "\n"
  let arr = ""
  try {
    const fi = FileManager.iCloud(), d = fi.documentsDirectory()
    const ant = fi.joinPath(d, "PASEOS diagnostico anterior.txt")
    if (TRAZA.length) arr += "\n--- Arranque de ahora ---\n" + TRAZA.join("\n") + "\n"
    if (fi.fileExists(ant)) arr += "\n--- Arranque anterior ---\n" + fi.readString(ant) + "\n"
  } catch (e) {}
  if (!l.length) return cab + arr + "\nSin errores registrados. ✅"
  return cab + arr + "\n" + l.slice().reverse().map(x => new Date(x.t).toLocaleString("es-ES") + " · " + x.donde + (x.n > 1 ? " (×" + x.n + ")" : "") + "\n   " + x.msg).join("\n")
}
function anotarAviso(titulo, cuerpo) {
  try { const l = leerJSON(F_AVISOS, []) || []; l.push({ t: Date.now(), titulo, cuerpo }); guardarJSON(F_AVISOS, l.slice(-60)) } catch (e) {}
}
async function avisar(id, titulo, cuerpo, cuando) {
  if (!cuando) anotarAviso(titulo, cuerpo)
  try {
    const n = new Notification()
    n.identifier = "pp_" + id; n.title = titulo; n.body = cuerpo; n.threadIdentifier = "paseos"
    n.openURL = URLScheme.forRunningScript()
    if (cuando) n.setTriggerDate(cuando)
    await n.schedule()
  } catch (e) {}
}
async function quitarAvisos(ids) { try { await Notification.removePending(ids.map(i => "pp_" + i)) } catch (e) {} }
const kmTxt = n => (+n).toFixed(1).replace(".", ",") + " km"
const nomBonito = n => String(n || "").charAt(0).toUpperCase() + String(n || "").slice(1).toLowerCase()
// Objetivo diario: aviso por la tarde si aún falta, y una felicitación al cumplirlo
// ---------- Resumen del domingo: un aviso a las 21:00 con su semana (al tocarlo, la app lo lee en voz alta) ----------
function textoSemana(datos) {
  if (!datos || !datos.paseos || !datos.perros) return ""
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
  const lunes = new Date(hoy); lunes.setDate(hoy.getDate() - ((hoy.getDay() + 6) % 7))
  const d0 = isoDia(lunes), d1 = isoDia(hoy)
  const l0 = new Date(lunes); l0.setDate(l0.getDate() - 7); const h0 = new Date(hoy); h0.setDate(h0.getDate() - 7)
  const a0 = isoDia(l0), a1 = isoDia(h0)
  const nom = p => p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase()
  const f = v => v.toFixed(1).replace(".", ",")
  const partes = []
  for (const p of datos.perros) {
    const esta = datos.paseos.filter(x => x.perro === p.id && x.estado === "ok" && x.dia >= d0 && x.dia <= d1)
    const antes = datos.paseos.filter(x => x.perro === p.id && x.estado === "ok" && x.dia >= a0 && x.dia <= a1)
    const km = esta.reduce((a, x) => a + x.km, 0), kmA = antes.reduce((a, x) => a + x.km, 0)
    const largo = esta.reduce((m, x) => !m || x.km > m.km ? x : m, null)
    let t = nom(p) + ": " + f(km) + " kilómetros en " + esta.length + (esta.length === 1 ? " paseo" : " paseos")
    if (kmA > 0.5) { const dif = Math.round((km - kmA) / kmA * 100); t += Math.abs(dif) < 5 ? ", igual que la semana pasada" : (dif > 0 ? ", un " + dif + " % más que la semana pasada" : ", un " + (-dif) + " % menos que la semana pasada") }
    if (largo && largo.km >= 2) t += ". El más largo, de " + f(largo.km) + " kilómetros"
    const sd = (datos.salud || {})[p.id] || {}, noches = Object.keys(sd).filter(d => d >= d0 && d <= d1 && sd[d] && sd[d].noche != null).map(d => sd[d].noche)
    if (noches.length >= 2) { const m = Math.round(noches.reduce((a, b) => a + b, 0) / noches.length); t += ". Ha dormido de media " + Math.floor(m / 60) + " horas y " + (m % 60) + " minutos por noche" }
    partes.push(t + ".")
  }
  // Quién los ha sacado esta semana (si apuntáis quién pasea)
  try {
    const u = leerUsr(), por = {}, vistos = {}
    for (const x of datos.paseos.filter(x => x.estado === "ok" && x.dia >= d0 && x.dia <= d1)) {
      const k = Math.round(x.inicio / 600); if (vistos[k]) continue; vistos[k] = 1
      let q = (u.paseador || {})[x.perro + "|" + x.inicio]
      if (!q) { const s = (u.sesiones || []).find(s => x.inicio < s.fin + 300 && x.fin > s.ini - 300); if (s) q = s.por }
      if (q) por[q] = (por[q] || 0) + 1
    }
    const l = Object.keys(por).sort((a, b) => por[b] - por[a])
    if (l.length) partes.push("Paseos de cada uno: " + l.map(n => n + " " + por[n]).join(", ") + ".")
  } catch (e) {}
  try { const r = textoRutasSemana(datos, d0, d1); if (r) partes.push(r) } catch (e) {}
  return "La semana de " + datos.perros.map(nom).join(" y ") + ". " + partes.join(" ")
}
async function programarDomingo(datos) {
  try {
    const u = leerUsr()
    if (u.avisos.domingo === false) { Notification.removePending(["pp_domingo"]); return }
    const txt = textoSemana(datos); if (!txt) return
    const ahora = new Date(), cuando = new Date(ahora); cuando.setHours(21, 0, 0, 0)
    cuando.setDate(cuando.getDate() + ((7 - cuando.getDay()) % 7))
    if (cuando <= ahora) cuando.setDate(cuando.getDate() + 7)
    // Solo vale con los datos de esa semana: si el domingo queda en la semana siguiente, se programa más tarde
    if (cuando - ahora > 7 * 86400000) return
    const n = new Notification(); n.identifier = "pp_domingo"; n.title = "🐾 La semana de " + datos.perros.map(p => p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase()).join(" y ")
    n.body = txt.replace(/^La semana de [^.]*\. /, "").replace(/ kilómetros/g, " km") + "\nToca para escucharlo."
    n.openURL = URLScheme.forRunningScript() + "?resumen=1"; n.setTriggerDate(cuando); await n.schedule()
  } catch (e) {}
}
async function revisarObjetivos(kmHoy, perros) {
  const u = leerUsr(), hoy = isoDia(new Date()), ahora = new Date()
  const hora = new Date(); hora.setHours(u.avisos.horaObjetivo || 19, 30, 0, 0)
  for (const p of perros || []) {
    const obj = +u.objetivo[p.id] || 0, k = kmHoy[p.id] || 0
    if (!obj || !u.avisos.objetivo) { await quitarAvisos(["obj_" + p.id]); continue }
    if (k >= obj) {
      await quitarAvisos(["obj_" + p.id])
      if (u.notif["cumplido_" + p.id] !== hoy) { u.notif["cumplido_" + p.id] = hoy; await avisar("cumplido_" + p.id, "🎯 " + nomBonito(p.nombre) + " ha cumplido su objetivo", kmTxt(k) + " de " + kmTxt(obj) + " hoy. ¡Buen paseo!") }
    } else if (ahora < hora) {
      await avisar("obj_" + p.id, "🐾 A " + nomBonito(p.nombre) + " le falta paseo", "Lleva " + kmTxt(k) + " de " + kmTxt(obj) + " hoy: le faltan " + kmTxt(obj - k) + ".", hora)
    } else if (u.notif["falta_" + p.id] !== hoy && ahora.getHours() < 22) {
      u.notif["falta_" + p.id] = hoy
      await avisar("falta_" + p.id, "🐾 A " + nomBonito(p.nombre) + " le falta paseo", "Lleva " + kmTxt(k) + " de " + kmTxt(obj) + " hoy: le faltan " + kmTxt(obj - k) + ".")
    }
  }
  guardarUsr(u)
}
function kmHoyDe(datos) {
  const hoy = isoDia(new Date()), r = {}
  for (const x of (datos && datos.paseos) || []) if (x.dia === hoy && x.estado === "ok") r[x.perro] = (r[x.perro] || 0) + x.km
  return r
}
// Batería baja y salida de casa (las zonas «🏠 Casa» del mapa)
function esDeNoche() {
  const T = leerJSON(F_TIEMPO, null), s = T && T.sol && T.sol.find(x => x.d === isoDia(new Date())), ahora = Date.now()
  if (s) { const pone = new Date(s.pone).getTime(), sale = new Date(s.sale).getTime(); return !(ahora > sale + 30 * 60000 && ahora < pone - 10 * 60000) }
  const d = new Date(), m = d.getMonth(), h = d.getHours() + d.getMinutes() / 60
  const [sal, pon] = [[9, 18], [8.5, 18.7], [8, 19.5], [8.3, 21], [7.6, 21.6], [7.3, 22], [7.5, 22], [8, 21.4], [8.5, 20.5], [8.9, 19.5], [8.6, 18.2], [9, 17.9]][m]
  return h < sal + 0.5 || h > pon - 0.2
}
async function revisarCollares(collares, perros) {
  const u = leerUsr(), ahora = Date.now(), casas = LUGARES.filter(l => l.tipo === "casa")
  // Se guarda la última batería y posición: el widget de la pantalla bloqueada y Siri la usan sin preguntar a Tractive
  const est = { t: ahora, bat: {}, pos: {}, ahorro: {}, mov: {} }
  const prev = leerJSON(F_ESTADO, {}) || {}
  for (const c of collares || []) { if (c.bateria != null) est.bat[c.id] = c.bateria; if (c.pos) est.pos[c.id] = [c.pos.lat, c.pos.lon, c.pos.t]; est.ahorro[c.id] = !!c.ahorro }
  try {
    const BH = leerJSON(F_BAT, {}) || {}
    for (const c of collares || []) {
      if (c.bateria == null) continue
      const l = BH[c.id] = BH[c.id] || [], u0 = l[l.length - 1]
      if (!u0 || u0[1] !== c.bateria || ahora - u0[0] > 30 * 60000) l.push([ahora, c.bateria, c.cargando ? 1 : 0])
      if (l.length > 800) l.splice(0, l.length - 800)
      c.queda = prediccionBateria(l)
      if (c.queda != null) est.queda = Object.assign(est.queda || {}, { [c.id]: c.queda })
    }
    guardarJSON(F_BAT, BH)
  } catch (e) {}
  // ¿Se han puesto en marcha? Se compara con la última posición conocida: entre 1,5 y 14 km/h y al menos 150 m
  const empiezan = []
  for (const c of collares || []) {
    const a = (prev.pos || {})[c.id]
    if (!c.pos || !a) { est.mov[c.id] = !!(prev.mov || {})[c.id]; continue }
    const dt = c.pos.t - a[2], d = distanciaKm([a[0], a[1]], [c.pos.lat, c.pos.lon]), v = dt > 0 ? d / (dt / 3600) : 0
    const mueve = dt >= 60 && dt <= 1800 && d >= 0.15 && v >= 1.5 && v <= 14
    const salioAhorro = (prev.ahorro || {})[c.id] && !c.ahorro
    if (dt > 0) est.mov[c.id] = mueve; else est.mov[c.id] = !!(prev.mov || {})[c.id]
    if ((mueve || salioAhorro) && !(prev.mov || {})[c.id] && (!u.notif["act_" + c.id] || ahora - u.notif["act_" + c.id] > 90 * 60000)) {
      u.notif["act_" + c.id] = ahora
      const p = (perros || []).find(q => q.id === c.id); if (p) empiezan.push(p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase())
    }
  }
  guardarJSON(F_ESTADO, est)
  if (empiezan.length && u.avisos.actividad !== false) {
    const quien = empiezan.length > 1 ? empiezan.slice(0, -1).join(", ") + " y " + empiezan[empiezan.length - 1] : empiezan[0]
    let txt = quien + (empiezan.length > 1 ? " se han puesto en marcha" : " se ha puesto en marcha")
    try {
      const n = new Notification(); n.identifier = "pp_act_" + ahora; n.title = "🐾 " + txt; n.body = "Toca para seguir el paseo en directo"
      n.sound = "default"; n.openURL = URLScheme.forRunningScript() + "?paseo=1"; await n.schedule(); anotarAviso(n.title, n.body)
    } catch (e) {}
    if (config.runsInApp && u.avisos.voz !== false) { try { Speech.speak(txt) } catch (e) {} }
  }
  for (const c of collares || []) {
    const p = (perros || []).find(q => q.id === c.id), nombre = p ? p.nombre : "el collar"
    if (u.avisos.cargar !== false && c.bateria != null && !c.cargando) {
      const enCasa = c.ahorro || (c.pos && ahora / 1000 - c.pos.t < 1800 && casas.some(z => distanciaKm([z.lat, z.lon], [c.pos.lat, c.pos.lon]) * 1000 <= z.r))
      const estabaFuera = ((prev.ahorro || {})[c.id] === false && c.ahorro) || u.notif["zona_" + c.id] === "fuera"
      const poca = c.bateria <= 35 || (c.queda != null && c.queda < 30)
      if (enCasa && estabaFuera && poca && (!u.notif["carga_" + c.id] || ahora - u.notif["carga_" + c.id] > 6 * 3600000)) {
        u.notif["carga_" + c.id] = ahora
        await avisar("carga_" + c.id, "🔌 Pon a cargar el collar de " + nomBonito(nombre), "Le queda un " + c.bateria + " %" + (c.queda != null ? " (unas " + c.queda + " h)" : "") + ". Así estará listo para el próximo paseo.")
      }
    }
    if (u.avisos.bateria && c.bateria != null && !c.cargando && c.bateria <= u.avisos.bateria) {
      if (!u.notif["bat_" + c.id] || ahora - u.notif["bat_" + c.id] > 12 * 3600000) {
        u.notif["bat_" + c.id] = ahora
        await avisar("bat_" + c.id, "🔋 Batería baja: " + nomBonito(nombre), "El collar está al " + c.bateria + " %. Cárgalo antes del próximo paseo.")
      }
    }
    if (u.avisos.zonas && casas.length && (c.ahorro || (c.pos && ahora / 1000 - c.pos.t < 1800))) {
      const zona = c.ahorro ? casas[0] : casas.find(z => distanciaKm([z.lat, z.lon], [c.pos.lat, c.pos.lon]) * 1000 <= z.r)
      const antes = u.notif["zona_" + c.id]
      if (antes && antes !== "fuera" && !zona) await avisar("zona_" + c.id, "⚠️ " + nomBonito(nombre) + " ha salido de «" + antes + "»", "Última posición a las " + horaCorta(c.pos.t * 1000) + ". Abre la app para verla en el mapa.")
      u.notif["zona_" + c.id] = zona ? zona.nombre : "fuera"
    }
  }
  guardarUsr(u)
  // Previsión del tiempo donde están (o en casa)
  try {
    const c = (collares || []).find(x => x.pos)
    const ll = c ? [c.pos.lat, c.pos.lon] : (casas[0] ? [casas[0].lat, casas[0].lon] : null)
    if (ll) { await tiempoEn(ll[0], ll[1]); await revisarCalor(); try { await revisarLluvia() } catch (e) {} }
  } catch (e) {}
  return empiezan
}

// Horas que le quedan a la batería, según cómo ha ido bajando desde la última carga (hasta el 5 %)
function prediccionBateria(l) {
  if (!l || l.length < 2) return null
  let i0 = 0
  for (let i = 1; i < l.length; i++) if (l[i][2] || l[i][1] > l[i - 1][1] + 3) i0 = i
  const tramo = l.slice(i0).filter(x => !x[2] && x[0] > Date.now() - 4 * 86400000)
  if (tramo.length < 2) return null
  const a = tramo[0], b = tramo[tramo.length - 1], horas = (b[0] - a[0]) / 3600000, baja = a[1] - b[1]
  if (horas < 3 || baja < 2) return null
  return Math.max(0, Math.round((b[1] - 5) / (baja / horas)))
}

// ------------------------- TIEMPO Y CALOR (Open-Meteo, gratis y sin clave) -------------------------
async function tiempoEn(lat, lon) {
  const T = leerJSON(F_TIEMPO, null)
  if (T && Date.now() - T.t < 3600000 && distanciaKm([T.lat, T.lon], [lat, lon]) < 10) return T
  const url = "https://api.open-meteo.com/v1/forecast?latitude=" + lat.toFixed(3) + "&longitude=" + lon.toFixed(3) +
    "&hourly=temperature_2m,apparent_temperature,uv_index,precipitation_probability,relative_humidity_2m,wind_speed_10m,wind_direction_10m,wind_gusts_10m&daily=sunrise,sunset&forecast_days=7&timezone=auto"
  const req = new Request(url); req.timeoutInterval = 12
  const r = await req.loadJSON()
  if (!r || !r.hourly || !r.hourly.time) return T
  const h = r.hourly, horas = h.time.map((t, i) => ({ h: t, temp: h.temperature_2m[i], sens: h.apparent_temperature[i], uv: h.uv_index ? h.uv_index[i] : null, lluvia: h.precipitation_probability ? h.precipitation_probability[i] : null, hum: h.relative_humidity_2m ? h.relative_humidity_2m[i] : null, viento: h.wind_speed_10m ? h.wind_speed_10m[i] : null, vDir: h.wind_direction_10m ? h.wind_direction_10m[i] : null, racha: h.wind_gusts_10m ? h.wind_gusts_10m[i] : null }))
  const sol = r.daily && r.daily.time ? r.daily.time.map((d, i) => ({ d, sale: r.daily.sunrise[i], pone: r.daily.sunset[i] })) : []
  const nuevo = { t: Date.now(), lat, lon, horas, sol }
  guardarJSON(F_TIEMPO, nuevo)
  return nuevo
}
// Horas buenas y malas de hoy para pasear (de 7 a 22 h)
function resumenCalor(T, umbral) {
  if (!T || !T.horas) return null
  const hoy = isoDia(new Date()), ahoraH = new Date().getHours()
  const l = T.horas.filter(x => x.h.slice(0, 10) === hoy && +x.h.slice(11, 13) >= 7 && +x.h.slice(11, 13) <= 22)
  if (!l.length) return null
  const max = l.reduce((m, x) => x.sens > m.sens ? x : m, l[0])
  const calor = l.filter(x => x.sens >= umbral)
  if (!calor.length) return { max, calor: false }
  const primeraMala = +calor[0].h.slice(11, 13), ultimaMala = +calor[calor.length - 1].h.slice(11, 13)
  return { max, calor: true, antes: primeraMala, despues: ultimaMala + 1, ahoraH }
}

// v66: aviso de lluvia antes del paseo de siempre. Se miran las horas a las que soléis salir (últimas 4 semanas)
// y, si la previsión da lluvia a esa hora (dentro de las próximas 3 h), se avisa con tiempo y se propone otra hora seca
function horasHabituales(u) {
  if (u.horasHab && Date.now() - u.horasHab.t < 3 * 86400000) return u.horasHab.h
  const g = leerGuardado(); if (!g || !g.paseos) return []
  const desde = isoDia(new Date(Date.now() - 28 * 86400000)), dias = {}
  for (const x of g.paseos) { if (x.estado !== "ok" || x.dia < desde) continue; const h = new Date(x.inicio * 1000).getHours(); (dias[h] = dias[h] || {})[x.dia] = 1 }
  const h = Object.keys(dias).map(Number).filter(k => Object.keys(dias[k]).length >= 8).sort((a, b) => a - b)
  // horas seguidas cuentan como una sola salida (la primera)
  const res = h.filter((k, i) => i === 0 || h[i - 1] !== k - 1)
  u.horasHab = { t: Date.now(), h: res }; guardarUsr(u)
  return res
}
async function revisarLluvia() {
  const u = leerUsr(); if (u.avisos.lluvia === false) return
  const T = leerJSON(F_TIEMPO, null); if (!T || !T.horas || Date.now() - T.t > 3 * 3600000) return
  const ahora = new Date(), hoy = isoDia(ahora), hab = horasHabituales(u)
  for (const h of hab) {
    const t = new Date(ahora); t.setHours(h, 0, 0, 0)
    const falta = (t - ahora) / 60000
    if (falta < 30 || falta > 180) continue
    const clave = "lluvia_" + hoy + "_" + h; if (u.notif[clave]) continue
    const hh = hoy + "T" + String(h).padStart(2, "0") + ":00"
    const a = T.horas.find(x => x.h === hh), b = T.horas.find(x => x.h === hoy + "T" + String(h + 1).padStart(2, "0") + ":00")
    const p = Math.max(a && a.lluvia != null ? a.lluvia : 0, b && b.lluvia != null ? b.lluvia : 0)
    if (p < 60) continue
    // la hora seca más cercana (antes o después, entre las 7 y las 22)
    let seca = null
    for (let d = 1; d <= 6 && !seca; d++) for (const k of [h - d, h + d]) {
      if (k < 7 || k > 22 || seca) continue
      const kk = T.horas.find(x => x.h === hoy + "T" + String(k).padStart(2, "0") + ":00")
      if (kk && kk.lluvia != null && kk.lluvia < 30 && (k > ahora.getHours())) seca = k
    }
    u.notif[clave] = Date.now(); guardarUsr(u)
    await avisar("lluvia_" + h, "🌧 Va a llover hacia las " + h + ":00", "Es cuando soléis sacar a Choco y Moa (" + p + " % de probabilidad). " + (seca != null ? "A las " + seca + ":00 se espera seco: " + (seca < h ? "mejor salir antes." : "mejor esperar un poco.") : "No hay un hueco seco cerca: chubasquero."))
  }
}
async function revisarCalor() {
  const u = leerUsr(), hoy = isoDia(new Date()), hh = new Date().getHours()
  if (!u.avisos.calor || u.notif.calor === hoy || hh < 7 || hh > 15) return
  const r = resumenCalor(leerJSON(F_TIEMPO, null), u.avisos.umbralCalor || 27)
  if (!r || !r.calor) return
  u.notif.calor = hoy; guardarUsr(u)
  await avisar("calor", "🌡️ Hoy hace calor para Choco y Moa", "Llegará a " + Math.round(r.max.sens) + " °C de sensación a las " + r.max.h.slice(11, 16) + ". Mejor pasear antes de las " + r.antes + ":00 o después de las " + r.despues + ":00, y llevar agua.")
}

// ------------------------- CERCA DE TI (OpenStreetMap) -------------------------
async function buscarCerca(que, lat, lon) {
  const r = que === "vet" ? 15000 : 2500, a = "(around:" + r + "," + lat.toFixed(5) + "," + lon.toFixed(5) + ")"
  const q = que === "vet"
    ? '[out:json][timeout:20];(node["amenity"="veterinary"]' + a + ';way["amenity"="veterinary"]' + a + ';);out center 40;'
    : '[out:json][timeout:20];(node["amenity"="drinking_water"]' + a + ';node["leisure"="dog_park"]' + a + ';way["leisure"="dog_park"]' + a + ';way["leisure"="park"]["name"]' + a + ';);out center 80;'
  const req = new Request("https://overpass-api.de/api/interpreter")
  req.method = "POST"; req.headers = { "Content-Type": "application/x-www-form-urlencoded" }; req.body = "data=" + encodeURIComponent(q); req.timeoutInterval = 25
  const res = await req.loadJSON()
  const out = []
  for (const e of (res && res.elements) || []) {
    const la = e.lat != null ? e.lat : (e.center || {}).lat, lo = e.lon != null ? e.lon : (e.center || {}).lon
    if (la == null) continue
    const t = e.tags || {}
    const tipo = t.amenity === "veterinary" ? "vet" : (t.amenity === "drinking_water" ? "agua" : (t.leisure === "dog_park" ? "perros" : "parque"))
    out.push({ tipo, nombre: t.name || (tipo === "agua" ? "Fuente de agua" : tipo === "perros" ? "Zona para perros" : tipo === "vet" ? "Clínica veterinaria" : "Parque"),
      lat: la, lon: lo, tel: t.phone || t["contact:phone"] || "", horario: t.opening_hours || "", urg: /24\/7|emergenc|urgenc/i.test((t.opening_hours || "") + " " + (t.name || "") + " " + (t.emergency || "")),
      dist: Math.round(distanciaKm([lat, lon], [la, lo]) * 1000) })
  }
  return out.sort((x, y) => (y.urg - x.urg) || (x.dist - y.dist)).slice(0, que === "vet" ? 15 : 40)
}

// ------------------------- CALENDARIO -------------------------
async function sincronizarCalendario(datos) {
  const u = leerUsr()
  if (!u.avisos.calendario || !datos) return
  u.cal = u.cal || {}
  let cal = null
  try { cal = await Calendar.forEventsByTitle("Paseos perros") } catch (e) { try { cal = await Calendar.createForEvents("Paseos perros") } catch (x) { return } }
  const desde = isoDia(new Date(Date.now() - 30 * 86400000))
  let n = 0
  for (const x of datos.paseos || []) {
    if (x.estado !== "ok" || x.dia < desde || Date.now() / 1000 - x.fin < 1800) continue
    const k = x.perro + "|" + x.inicio
    if (u.cal[k]) continue
    const p = (datos.perros || []).find(q => q.id === x.perro) || { nombre: "" }
    const ev = new CalendarEvent()
    ev.title = "🐾 " + p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase() + " · " + x.km.toFixed(1).replace(".", ",") + " km"
    ev.startDate = new Date(x.inicio * 1000); ev.endDate = new Date(Math.max(x.fin, x.inicio + 60) * 1000); ev.calendar = cal
    ev.notes = "Media " + (x.velMedia || 0).toFixed(1).replace(".", ",") + " km/h · máx " + Math.round(x.velMax || 0) + " km/h"
    try { await ev.save(); u.cal[k] = 1; n++ } catch (e) {}
    if (n >= 40) break
  }
  guardarUsr(u)
}

// ------------------------- TENDENCIAS -------------------------
// Cambios claros respecto a lo normal en cada perro. No son diagnósticos: solo para que te fijes.
function tendencias(datos) {
  const out = [], hoy = new Date(); hoy.setHours(12, 0, 0, 0)
  const dia = n => { const d = new Date(hoy); d.setDate(d.getDate() - n); return isoDia(d) }
  const media = l => l.length ? l.reduce((a, b) => a + b, 0) / l.length : null
  const primer = (datos.dias || [])[0] || "9999"
  for (const p of datos.perros || []) {
    const km = {}
    for (const x of datos.paseos || []) if (x.perro === p.id && x.estado === "ok") km[x.dia] = (km[x.dia] || 0) + x.km
    const k7 = [], k30 = []
    for (let i = 1; i <= 7; i++) if (dia(i) >= primer) k7.push(km[dia(i)] || 0)
    for (let i = 8; i <= 37; i++) if (dia(i) >= primer) k30.push(km[dia(i)] || 0)
    const m7 = media(k7), m30 = media(k30)
    if (k7.length >= 7 && k30.length >= 20 && m30 >= 1.5) {
      if (m7 < 0.5 * m30) out.push({ perro: p.id, clave: "km_bajo", nivel: "aviso", texto: p.nombre + " esta semana anda bastante menos de lo habitual: " + m7.toFixed(1).replace(".", ",") + " km al día frente a " + m30.toFixed(1).replace(".", ",") + "." })
      else if (m7 > 1.7 * m30 && m7 > 3) out.push({ perro: p.id, clave: "km_alto", nivel: "info", texto: p.nombre + " esta semana anda mucho más de lo habitual: " + m7.toFixed(1).replace(".", ",") + " km al día frente a " + m30.toFixed(1).replace(".", ",") + "." })
    }
    const SD = (datos.salud || {})[p.id] || {}, sue = n => { const v = SD[dia(n)]; return v && (v.noche != null || v.dia != null) ? (v.noche || 0) + (v.dia || 0) : null }
    const ult = [1, 2, 3].map(sue), base = []
    for (let i = 4; i <= 33; i++) { const v = sue(i); if (v != null) base.push(v) }
    const mb = media(base)
    if (ult.every(v => v != null) && base.length >= 7) {
      if (ult.every(v => v < mb - 90)) out.push({ perro: p.id, clave: "sueno_bajo", nivel: "aviso", texto: p.nombre + " lleva 3 días durmiendo bastante menos de lo normal (unas " + String(Math.round((mb - media(ult)) / 60 * 10) / 10).replace(".", ",") + " h menos)." })
      else if (ult.every(v => v > mb + 120)) out.push({ perro: p.id, clave: "sueno_alto", nivel: "aviso", texto: p.nombre + " lleva 3 días durmiendo bastante más de lo normal (unas " + String(Math.round((media(ult) - mb) / 60 * 10) / 10).replace(".", ",") + " h más)." })
    }
    const act = n => { const v = SD[dia(n)]; return v && v.activo != null ? v.activo : null }
    const ua = [1, 2, 3].map(act), ba = []
    for (let i = 4; i <= 33; i++) { const v = act(i); if (v != null) ba.push(v) }
    if (ua.every(v => v != null) && ba.length >= 7 && media(ba) > 30 && ua.every(v => v < 0.6 * media(ba))) out.push({ perro: p.id, clave: "activo_bajo", nivel: "aviso", texto: p.nombre + " lleva 3 días mucho menos activo de lo normal." })
    const HR = (((datos.saludMed || {})[p.id] || {}).restingHeartRate) || {}, fechas = Object.keys(HR).sort()
    if (fechas.length >= 4) {
      const u = HR[fechas[fechas.length - 1]].v, prev = media(fechas.slice(-31, -1).map(f => HR[f].v))
      if (u > prev * 1.15) out.push({ perro: p.id, clave: "pulso_alto", nivel: "aviso", texto: "Las pulsaciones en reposo de " + p.nombre + " están más altas de lo normal (" + Math.round(u) + " frente a unas " + Math.round(prev) + ")." })
    }
  }
  return out
}
async function avisarTendencias(lista) {
  const u = leerUsr(), ahora = Date.now()
  if (!u.avisos.tendencias) return
  for (const t of lista || []) {
    if (t.nivel !== "aviso") continue
    const k = "tend_" + t.perro + "_" + t.clave
    if (u.notif[k] && ahora - u.notif[k] < 3 * 86400000) continue
    u.notif[k] = ahora
    await avisar(k, "📈 Fíjate en esto", t.texto + " No es un diagnóstico; si te preocupa, coméntalo con el veterinario.")
  }
  guardarUsr(u)
}

// ------------------------- COPIA DE SEGURIDAD (iCloud Drive › Scriptable › Copia paseos) -------------------------
function carpetaCopia() { const fi = FileManager.iCloud(); return { fi, d: fi.joinPath(fi.documentsDirectory(), "Copia paseos") } }
function hacerCopia() {
  const { fi, d } = carpetaCopia()
  if (!fi.fileExists(d)) fi.createDirectory(d, true)
  const u = leerUsr(); u.copia = Date.now(); guardarUsr(u)
  let n = 0
  for (const a of fm.listContents(DIR)) {
    if (!/\.json$/.test(a)) continue
    try { fi.writeString(fi.joinPath(d, a), fm.readString(fm.joinPath(DIR, a))); n++ } catch (e) {}
  }
  try {
    const df = fm.joinPath(DIR, "fotos"), cf = fi.joinPath(d, "fotos")
    if (fm.fileExists(df)) {
      if (!fi.fileExists(cf)) fi.createDirectory(cf, true)
      for (const a of fm.listContents(df)) if (!fi.fileExists(fi.joinPath(cf, a))) { fi.write(fi.joinPath(cf, a), fm.read(fm.joinPath(df, a))); n++ }
    }
  } catch (e) {}
  fi.writeString(fi.joinPath(d, "copia_info.json"), JSON.stringify({ fecha: Date.now(), archivos: n }))
  return n
}
async function restaurarCopia() {
  const { fi, d } = carpetaCopia()
  if (!fi.fileExists(d)) throw new Error("No hay ninguna copia en iCloud Drive")
  let n = 0
  for (const a of fi.listContents(d)) {
    if (!/\.json$/.test(a) || a === "copia_info.json") continue
    const ruta = fi.joinPath(d, a)
    try { if (!fi.isFileDownloaded(ruta)) await fi.downloadFileFromiCloud(ruta); fm.writeString(fm.joinPath(DIR, a), fi.readString(ruta)); n++ } catch (e) {}
  }
  try {
    const cf = fi.joinPath(d, "fotos"), df = fm.joinPath(DIR, "fotos")
    if (fi.fileExists(cf)) {
      if (!fm.fileExists(df)) fm.createDirectory(df, true)
      for (const a of fi.listContents(cf)) { const r = fi.joinPath(cf, a); if (!fi.isFileDownloaded(r)) await fi.downloadFileFromiCloud(r); fm.write(fm.joinPath(df, a), fi.read(r)) }
    }
  } catch (e) {}
  if (!n) throw new Error("La copia está vacía")
  return n
}
// Comprueba que la última copia se puede leer entera, sin tocar nada
async function probarCopia() {
  const { fi, d } = carpetaCopia()
  if (!fi.fileExists(d)) throw new Error("No hay ninguna copia en iCloud Drive todavía")
  let ok = 0, mal = [], fotos = 0
  for (const a of fi.listContents(d)) {
    if (!/\.json$/.test(a)) continue
    const ruta = fi.joinPath(d, a)
    try { if (!fi.isFileDownloaded(ruta)) await fi.downloadFileFromiCloud(ruta); JSON.parse(fi.readString(ruta)); ok++ } catch (e) { mal.push(a) }
  }
  try { const cf = fi.joinPath(d, "fotos"); if (fi.fileExists(cf)) fotos = fi.listContents(cf).length } catch (e) {}
  const info = (() => { try { return JSON.parse(fi.readString(fi.joinPath(d, "copia_info.json"))) } catch (e) { return null } })()
  // Lo importante: que estén tus datos y la cartilla
  let u = null; try { u = JSON.parse(fi.readString(fi.joinPath(d, "usuario.json"))) } catch (e) {}
  const cart = u && u.cartilla ? Object.keys(u.cartilla).length : 0
  if (!ok) throw new Error("La copia no tiene ningún archivo legible")
  return (mal.length ? "⚠️ " : "✅ ") + "Copia del " + (info ? new Date(info.fecha).toLocaleDateString("es-ES") : "¿?") + ": " + ok + " archivos bien" + (mal.length ? ", " + mal.length + " dañados (" + mal.slice(0, 3).join(", ") + ")" : "") + " · " + fotos + " fotos · cartilla de " + cart + (cart === 1 ? " perro" : " perros") + (u ? "" : " · ⚠️ falta usuario.json")
}
function copiaVieja() { const u = leerUsr(); return !u.copia || Date.now() - u.copia > 15 * 60000 }

// Historial en iCloud: tras cada actualización se copia a iCloud Drive › Scriptable › Copia paseos.
// Las semanas ya cerradas no cambian nunca: se suben una sola vez. Lo demás (historial calculado, ajustes,
// cartilla…) se sobrescribe. Así, si el iPhone pierde los archivos, se recupera de iCloud y no de Tractive.
// Va por tandas y dejando respirar al panel: la primera vez hay cientos de archivos y, de golpe, la app se quedaba en negro
let ESPEJO_EN_CURSO = false
async function espejoICloud() {
  if (ESPEJO_EN_CURSO) return 0
  ESPEJO_EN_CURSO = true
  try {
  const { fi, d } = carpetaCopia()
  if (!fi.fileExists(d)) fi.createDirectory(d, true)
  const hay = {}; try { for (const a of fi.listContents(d)) hay[a] = 1 } catch (e) {}
  let n = 0, completo = true
  for (const a of fm.listContents(DIR)) {
    if (!/\.json$/.test(a)) continue
    const semanaCerrada = /_(s|a)_\d{4}-\d{2}-\d{2}\.json$/.test(a)
    if (semanaCerrada && hay[a]) continue // una semana cerrada ya subida no cambia: no se vuelve a subir
    if (CANCELADO || n >= 80) { completo = false; break } // como mucho 80 archivos por vez; el resto, en la siguiente
    try { fi.writeString(fi.joinPath(d, a), fm.readString(fm.joinPath(DIR, a))); n++ } catch (e) {}
    if (n % 5 === 0) await respirar()
  }
  const u = leerUsr(); u.copia = completo ? Date.now() : 0; guardarUsr(u)
  try { fi.writeString(fi.joinPath(d, "usuario.json"), fm.readString(F_USR)) } catch (e) {}
  fi.writeString(fi.joinPath(d, "copia_info.json"), JSON.stringify({ fecha: Date.now(), archivos: n }))
  return n
  } finally { ESPEJO_EN_CURSO = false }
}
// Si falta en el iPhone un archivo que está en iCloud, se trae de ahí (sin preguntar a Tractive)
async function traerDeICloud(nombre) {
  try {
    const { fi, d } = carpetaCopia(), r = fi.joinPath(d, nombre)
    if (!fi.fileExists(r)) return false
    if (!fi.isFileDownloaded(r)) await fi.downloadFileFromiCloud(r)
    fm.writeString(fm.joinPath(DIR, nombre), fi.readString(r))
    return true
  } catch (e) { return false }
}

// Cartilla: lo próximo que toca (la última vacuna de cada tipo y el último tratamiento de cada tipo)
function proximosCartilla(c) {
  const out = [], ult = {}
  for (const v of (c && c.vac) || []) if (v.prox && (!ult["v" + v.nombre] || v.fecha > ult["v" + v.nombre].fecha)) ult["v" + v.nombre] = v
  for (const t of (c && c.trat) || []) if (t.fecha && +t.cada > 0 && (!ult["t" + t.tipo] || t.fecha > ult["t" + t.tipo].fecha)) ult["t" + t.tipo] = t
  for (const k of Object.keys(ult)) {
    const x = ult[k]
    if (k[0] === "v") out.push({ id: k.replace(/\W/g, ""), fecha: x.prox, que: "vacuna " + x.nombre })
    else { const d = new Date(x.fecha + "T12:00:00"); d.setDate(d.getDate() + +x.cada); out.push({ id: k.replace(/\W/g, ""), fecha: isoDia(d), que: x.tipo.toLowerCase() + (x.producto ? " (" + x.producto + ")" : "") }) }
  }
  return out.sort((a, b) => a.fecha < b.fecha ? -1 : 1)
}
async function programarCartilla() {
  const u = leerUsr()
  try {
    const ids = (await Notification.allPending()).map(n => n.identifier).filter(i => i && i.indexOf("pp_cart_") === 0)
    if (ids.length) await Notification.removePending(ids)
  } catch (e) {}
  if (!u.avisos.cartilla) return
  const perros = (leerJSON(F_PERROS, {}) || {}).lista || [], ahora = Date.now()
  for (const pid of Object.keys(u.cartilla || {})) {
    const nombre = (perros.find(p => p.id === pid) || {}).nombre || "tu perro"
    for (const x of proximosCartilla(u.cartilla[pid])) {
      for (const antes of [3, 0]) {
        const t = new Date(x.fecha + "T10:00:00"); t.setDate(t.getDate() - antes)
        if (t.getTime() <= ahora || t.getTime() - ahora > 400 * 86400000) continue
        await avisar("cart_" + pid + "_" + x.id + "_" + antes, (antes ? "📅 En " + antes + " días a " : "💊 Hoy le toca a ") + nomBonito(nombre) + ": " + x.que, "Cuando se lo des, apúntalo en la Cartilla y el siguiente aviso se programa solo.", t)
      }
    }
    const co = (u.cartilla[pid] || {}).comida
    if (co && +co.gramos > 0 && +co.saco > 0 && co.abierto) {
      const fin = new Date(co.abierto + "T10:00:00"); fin.setDate(fin.getDate() + Math.floor(co.saco * 1000 / co.gramos) - 5)
      if (fin.getTime() > ahora) await avisar("cart_" + pid + "_comida", "🛒 Queda poco pienso de " + nomBonito(nombre), "Al saco le quedan unos 5 días. Buen momento para comprar otro.", fin)
    }
  }
}

// La lista de perros cambia poco: se guarda una semana
// Nombre que tú le pones a cada collar (para collares compartidos por la familia, que Tractive a veces da sin nombre)
async function perrosCache(tok) {
  const al = (leerUsr().alias) || {}
  return (await perrosCache0(tok)).map(p => { const n = al[p.id] || p.nombre; return { ...p, nombre: n, color: COLORES[String(n).toLowerCase()] || p.color } })
}
async function perrosCache0(tok) {
  const c = leerJSON(F_PERROS, null)
  // Si a algún perro le falta su ficha de Tractive (sin ella no hay datos de salud), se vuelve a preguntar cada hora, no cada semana
  const completa = c && c.lista && c.lista.length && c.lista.every(p => p.petId)
  if (c && c.lista && c.lista.length && c.t > Date.now() - (completa ? 86400000 : 3600000)) return c.lista
  let lista = []
  try { lista = await perros(tok) } catch (e) { if (e.auth || !(c && c.lista && c.lista.length)) throw e; return c.lista }
  // Si esta vez tampoco llega la ficha de alguno, se conserva la que hubiera de antes
  if (c && c.lista) for (const p of lista) if (!p.petId) { const v = c.lista.find(q => q.id === p.id); if (v && v.petId) p.petId = v.petId }
  if (lista.length) guardarJSON(F_PERROS, { t: Date.now(), lista })
  return lista.length ? lista : ((c && c.lista) || [])
}

function isoDia(d) {
  return d.getFullYear() + "-" + String(d.getMonth() + 1).padStart(2, "0") + "-" + String(d.getDate()).padStart(2, "0")
}

function puntoValido(p) {
  return p && Array.isArray(p.latlong) && p.latlong.length >= 2 && p.time
}

function lunes(d) {
  const r = new Date(d); r.setHours(0, 0, 0, 0)
  r.setDate(r.getDate() - ((r.getDay() + 6) % 7))
  return r
}

// Descarga una semana de un collar. Las semanas ya cerradas se guardan y no se vuelven a pedir.
async function puntosSemana(tok, perro, inicio) {
  const fin = new Date(inicio); fin.setDate(inicio.getDate() + 7)
  const hasta = Math.min(fin.getTime() - 1, Date.now())
  const cerrada = fin.getTime() < Date.now() - 2 * 86400000
  const f = fm.joinPath(DIR, perro.id + "_s_" + isoDia(inicio) + ".json")
  if (cerrada && !fm.fileExists(f)) await traerDeICloud(perro.id + "_s_" + isoDia(inicio) + ".json")
  if (cerrada && fm.fileExists(f)) {
    try {
      return JSON.parse(fm.readString(f)).map(a => ({ time: a[0], latlong: [a[1], a[2]], pos_uncertainty: a[3], sensor_used: a[4] || null }))
    } catch (e) {}
  }
  const pts = (await posiciones(tok, perro.id, inicio.getTime(), hasta)).filter(puntoValido)
  if (cerrada) {
    fm.writeString(f, JSON.stringify(pts.map(p => { const a = [p.time, p.latlong[0], p.latlong[1], p.pos_uncertainty == null ? null : p.pos_uncertainty]; if (p.sensor_used && !/^GPS$/i.test(p.sensor_used)) a.push(p.sensor_used); return a })))
  }
  return pts
}

// Los paseos ya calculados de cada semana cerrada también se guardan: al abrir no se recalcula todo.
// Si cambias algún ajuste del análisis, se recalculan solos (sin volver a descargar).
const CLAVES_ANALISIS = ["maxKmPorPaseo", "velPerroMax", "velSostenida", "minutosSostenida", "kmMinCoche",
  "velPaso", "velMediaMaxPaseo", "minMetrosTramo", "minMetrosVivo", "maxIncertidumbreM", "saltoMinM", "pausaNuevoPaseoMin", "puntosRutaReciente",
  "vueltaInicioKm", "rectitudAtasco", "paradoAtasco", "velMediaAtasco", "rectitudEntrada", "anguloEntrada", "paradoEntrada", "minKmEntrada",
  "paradaMin", "kmRectoCoche", "rectitudCoche", "velMediaRecto", "solapeM", "solapeCoche", "solapeHoras",
  "velCocheSeguro", "rachasCoche", "kmRachasCoche", "saltoLargoKm", "velSaltoLargo", "velRachaRecta", "kmRachaRecta"]
// Los ajustes de bici NO obligan a recalcular el historial entero (eso dejaba la pantalla en negro con 400 días):
// se aplican a las semanas nuevas y a las que tengan el Modo bici puesto
const CLAVES_BICI = ["velBiciMax", "minutosBici", "rectitudBici", "velMediaMaxBici", "maxKmBici"]
let VERSION_ANALISIS = "", VERSION_ANALISIS_43 = ""
function calcVersion() {
  const lug = LUGARES.filter(l => l.tipo !== "casa").map(l => [l.lat, l.lon, l.r, (l.poly ? l.poly.length : 0), l.tipo || "si"].join(",")).join(";")
  VERSION_ANALISIS = "15|" + CLAVES_ANALISIS.map(k => AJUSTES[k]).join("|") + "|" + lug
  // Lo que ya se recalculó con la versión 43–45 también vale (no se vuelve a hacer)
  VERSION_ANALISIS_43 = "16|" + CLAVES_ANALISIS.concat(CLAVES_BICI).map(k => AJUSTES[k]).join("|") + "|" + lug
}
calcVersion()

// ------------------------- MODO BICI -------------------------
// Ratos en los que saliste en bici con ellos (lo enciendes en Collares › Ajustes). Se guardan en ms: [inicio, fin]
// Si se te olvida apagarlo, termina solo a las horasModoBici horas.
function rangosBici() {
  const u = leerUsr(), ahora = Date.now(), maxMs = AJUSTES.horasModoBici * 3600000
  return (Array.isArray(u.bici) ? u.bici : []).filter(r => Array.isArray(r) && r[0] > 0)
    .map(r => [r[0], Math.min(r[1] || ahora, r[0] + maxMs)]).filter(r => r[1] > r[0])
}
function biciActiva(u) {
  const l = Array.isArray(u.bici) ? u.bici : [], r = l[l.length - 1]
  return !!(r && !r[1] && Date.now() - r[0] < AJUSTES.horasModoBici * 3600000)
}
let RANGOS_BICI = []
function enBici(t) { const ms = t * 1000; for (const r of RANGOS_BICI) if (ms >= r[0] && ms <= r[1]) return true; return false }
// Los rangos de bici que tocan esta semana entran en la versión: si cambian, esa semana se recalcula sola
let CACHE_BICI = null
function rangosBiciCache() { if (!CACHE_BICI || Date.now() - CACHE_BICI.t > 30000) CACHE_BICI = { t: Date.now(), r: rangosBici() }; return CACHE_BICI.r }
function sufijoBici(inicio, fin) {
  const a = inicio.getTime(), b = fin.getTime()
  const r = rangosBiciCache().filter(x => x[1] >= a && x[0] <= b).map(x => Math.round(x[0] / 60000) + "-" + Math.round(x[1] / 60000))
  return r.length ? "|bici:" + r.join(",") : ""
}
function versionSemana(inicio, fin) { return VERSION_ANALISIS + sufijoBici(inicio, fin) }
function versionValida(v, inicio, fin) { const suf = sufijoBici(inicio, fin); return v === VERSION_ANALISIS + suf || v === VERSION_ANALISIS_43 + suf }

async function semanaAnalizada(tok, perro, inicio) {
  const fin = new Date(inicio); fin.setDate(inicio.getDate() + 7)
  const cerrada = fin.getTime() < Date.now() - 2 * 86400000
  const f = fm.joinPath(DIR, perro.id + "_a_" + isoDia(inicio) + ".json")
  const vSem = versionSemana(inicio, fin)
  if (cerrada && fm.fileExists(f)) {
    try { const c = JSON.parse(fm.readString(f)); if (versionValida(c.v, inicio, fin)) return c } catch (e) {}
  }
  const pts = await puntosSemana(tok, perro, inicio)
  // Se analiza la semana de una vez: un paseo que pasa de medianoche no se parte en dos
  // y cuenta entero en el día en que empezó
  let t0 = null
  for (const p of pts) if (t0 == null || p.time < t0) t0 = p.time
  const paseos = analizar(pts, AJUSTES.puntosRutaReciente)
    .map(t => ({ perro: perro.id, dia: isoDia(new Date(t.inicio * 1000)), ...t }))
  const r = { v: vSem, n: pts.length, t0, paseos }
  if (cerrada) { try { fm.writeString(f, JSON.stringify(r)) } catch (e) {} }
  return r
}

// Va hacia atrás semana a semana hasta que deja de haber datos (o hasta "historialDesde")
async function historialPerro(tok, perro, maxSemanas, avisar) {
  const limite = new Date(AJUSTES.historialDesde + "T00:00:00").getTime()
  let semana = lunes(new Date())
  let vacias = 0, n = 0, t0 = null
  const paseos = []
  while (semana.getTime() >= limite && vacias < AJUSTES.semanasVaciasParaParar && (!maxSemanas || n < maxSemanas)) {
    const lote = []
    for (let i = 0; i < AJUSTES.descargasALaVez && semana.getTime() >= limite && (!maxSemanas || n + i < maxSemanas); i++) {
      lote.push(new Date(semana))
      semana.setDate(semana.getDate() - 7)
    }
    const res = await Promise.all(lote.map(s => semanaAnalizada(tok, perro, s)))
    for (const r of res) {
      n++
      if (r.n) {
        vacias = 0
        paseos.push(...r.paseos)
        if (r.t0 != null && (t0 == null || r.t0 < t0)) t0 = r.t0
      } else vacias++
    }
    if (avisar) await avisar(perro, lote[lote.length - 1], limite)
    await respirar()
  }
  return { paseos, t0 }
}
// ------------------------- ANÁLISIS -------------------------
function distanciaKm(a, b) {
  const R = 6371, rad = x => x * Math.PI / 180
  const dLat = rad(b[0] - a[0]), dLon = rad(b[1] - a[1])
  const h = Math.sin(dLat / 2) ** 2 + Math.cos(rad(a[0])) * Math.cos(rad(b[0])) * Math.sin(dLon / 2) ** 2
  return 2 * R * Math.asin(Math.sqrt(h))
}

function rumbo(a, b) {
  const rad = x => x * Math.PI / 180
  const y = Math.sin(rad(b[1] - a[1])) * Math.cos(rad(b[0]))
  const x = Math.cos(rad(a[0])) * Math.sin(rad(b[0])) - Math.sin(rad(a[0])) * Math.cos(rad(b[0])) * Math.cos(rad(b[1] - a[1]))
  return (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
}
function difAngulo(a, b) { const d = Math.abs(a - b) % 360; return d > 180 ? 360 - d : d }

// Datos de un trozo de recorrido (puntos[i..j], saltos[i..j-1])
function medirTrozo(puntos, saltos) {
  let km = 0, t = 0, parado = 0, rapido = 0
  for (const s of saltos) { km += s.d; t += s.dt; if (s.v < 4) parado += s.dt; if (s.v > 9) rapido += s.dt }
  const recto = distanciaKm(puntos[0].latlong, puntos[puntos.length - 1].latlong)
  return { km, t, recto, rectitud: km > 0 ? recto / km : 1, parado: t > 0 ? parado / t : 0, rapido: t > 0 ? rapido / t : 0, velMedia: t > 0 ? km / (t / 3600) : 0 }
}

// Dirección del coche en su extremo: últimos (o primeros) ~300 m del tramo en coche
function rumboCoche(pieza, alFinal) {
  const p = pieza.puntos
  if (alFinal) {
    const b = p[p.length - 1]
    for (let i = p.length - 2; i >= 0; i--) if (distanciaKm(p[i].latlong, b.latlong) >= 0.3 || i === 0) return rumbo(p[i].latlong, b.latlong)
  } else {
    const a = p[0]
    for (let i = 1; i < p.length; i++) if (distanciaKm(a.latlong, p[i].latlong) >= 0.3 || i === p.length - 1) return rumbo(a.latlong, p[i].latlong)
  }
  return null
}

function trocear(k, saltos) {
  const piezas = []
  let actual = null
  saltos.forEach((s, idx) => {
    const tipo = s.coche ? "coche" : "paseo"
    if (!actual || actual.tipo !== tipo) {
      actual = { tipo, puntos: [k[idx]], saltos: [] }
      piezas.push(actual)
    }
    actual.puntos.push(k[idx + 1])
    actual.saltos.push(s)
  })
  return piezas
}

// Tramos lentos que en realidad son coche: semáforos, cruces y atascos.
function detectarAtascos(piezas) {
  const A = AJUSTES
  for (let n = 0; n < piezas.length; n++) {
    const p = piezas[n]
    if (p.tipo !== "paseo") continue
    const ant = piezas[n - 1], sig = piezas[n + 1]
    const cocheAnt = ant && ant.tipo === "coche", cocheSig = sig && sig.tipo === "coche"
    if (!cocheAnt && !cocheSig) continue
    const m = medirTrozo(p.puntos, p.saltos)
    const vuelve = m.recto <= Math.max(A.vueltaInicioKm, 0.25 * m.km)

    // a) Entre dos tramos en coche
    if (cocheAnt && cocheSig) {
      const corto = m.km < 0.3 || m.t < 300                       // semáforo, stop, cruce
      const atasco = !vuelve && m.rectitud >= A.rectitudAtasco &&
        (m.parado >= A.paradoAtasco || m.velMedia < A.velMediaAtasco) // avanza por la carretera parando y arrancando
      // Un paseo de verdad entre dos viajes en coche sale del coche y vuelve a él.
      // Si no vuelve y es corto, es el coche moviéndose despacio (aparcando, atasco, calle con badenes…)
      const noVuelve = !vuelve && m.km < 1.5
      if (corto || atasco || noVuelve) { p.saltos.forEach(s => { s.coche = true; s.atasco = !corto }); continue }
    }

    // b) Llegando o saliendo en coche: el trozo lento que sigue recto por la carretera es atasco
    const lados = []
    if (cocheAnt) lados.push({ desdeInicio: true, rumbo: rumboCoche(ant, true) })
    if (cocheSig) lados.push({ desdeInicio: false, rumbo: rumboCoche(sig, false) })
    for (const lado of lados) {
      if (lado.rumbo == null) continue
      const N = p.saltos.length
      const idxP = i => lado.desdeInicio ? i : N - i          // índice de punto contando desde el lado del coche
      const idxS = i => lado.desdeInicio ? i : N - 1 - i      // índice de tramo contando desde el lado del coche
      const origen = p.puntos[idxP(0)].latlong
      let corte = 0, distAnt = 0
      for (let i = 1; i <= N; i++) {
        const q = p.puntos[idxP(i)].latlong
        const dist = distanciaKm(origen, q)
        if (dist + 0.02 < distAnt) break                        // se da la vuelta: ya no es carretera
        let recorrido = 0; for (let x = 0; x < i; x++) recorrido += p.saltos[idxS(x)].d
        if (recorrido > 0 && dist / recorrido < A.rectitudEntrada) break
        if (dist >= 0.05) {
          const r = lado.desdeInicio ? rumbo(origen, q) : rumbo(q, origen)
          if (difAngulo(r, lado.rumbo) > A.anguloEntrada) break
        }
        distAnt = Math.max(distAnt, dist)
        corte = i
      }
      if (!corte) continue
      const tramo = []; for (let x = 0; x < corte; x++) tramo.push(p.saltos[idxS(x)])
      const pts = []; for (let x = 0; x <= corte; x++) pts.push(p.puntos[idxP(x)])
      const mt = medirTrozo(pts, tramo)
      if (mt.km >= A.minKmEntrada && mt.parado >= A.paradoEntrada && mt.rapido >= 0.1 && !vuelve) tramo.forEach(s => { s.coche = true; s.atasco = true })
    }
  }
}

// Velocidad (km/h) en cada punto de la ruta guardada, para pintar el mapa por colores
function velRuta(pts, max) {
  const idx = []
  if (pts.length <= max) for (let i = 0; i < pts.length; i++) idx.push(i)
  else { const paso = Math.ceil(pts.length / max); for (let i = 0; i < pts.length; i += paso) idx.push(i); if (idx[idx.length - 1] !== pts.length - 1) idx.push(pts.length - 1) }
  return idx.map(i => {
    const q = pts[i]
    if (q.parado) return 0
    if (typeof q.velKF === "number") return Math.min(60, Math.round(q.velKF))
    const a = pts[Math.max(0, i - 1)], b = pts[Math.min(pts.length - 1, i + 1)], dt = b.time - a.time
    return dt > 0 ? Math.min(60, Math.round(distanciaKm(a.latlong, b.latlong) / (dt / 3600))) : 0
  })
}
// Ratos parados de 2 min o más dentro del paseo: [lat, lon, segundos, hora]
function paradasDe(pts) {
  const r = []
  for (let i = 0; i < pts.length - 1; i++) {
    if (!pts[i].parado) continue
    const dur = pts[i + 1].time - pts[i].time
    if (dur >= 120 && dur <= 3 * 3600) r.push([+pts[i].latlong[0].toFixed(5), +pts[i].latlong[1].toFixed(5), Math.round(dur), pts[i].time])
  }
  return r.sort((a, b) => b[2] - a[2]).slice(0, 8).sort((a, b) => a[3] - b[3])
}
function reducirRuta(pts, max) {
  if (pts.length <= max) return pts.map(p => [+p.latlong[0].toFixed(5), +p.latlong[1].toFixed(5)])
  const paso = Math.ceil(pts.length / max)
  const r = []
  for (let i = 0; i < pts.length; i += paso) r.push(pts[i])
  if (r[r.length - 1] !== pts[pts.length - 1]) r.push(pts[pts.length - 1])
  return r.map(p => [+p.latlong[0].toFixed(5), +p.latlong[1].toFixed(5)])
}

// ---- Filtro de Kalman + suavizado RTS (hacia delante y hacia atrás) ----
// Cada posición pesa según su precisión: las de GPS mandan, las de wifi o red móvil cuentan pero corrigen menos.
// El modelo sabe cómo se mueve un perro (acelera y frena, pero no se teletransporta), así que el temblor
// se anula y los saltos imposibles se descartan sin perder las curvas de verdad.
function sigmaMedida(p) {
  const s = String(p.sensor_used || "").toUpperCase()
  let u = p.pos_uncertainty == null ? 20 : p.pos_uncertainty
  if (/WIFI/.test(s)) u = Math.max(u, 15)
  else if (/GSM|LTE|CELL|NB|CAT|NET/.test(s)) u = Math.max(u, 60)
  return Math.max(3, u) / 1.6            // la «precisión» de Tractive es un radio (~1,6 σ)
}
function kalmanTramo(seg, x0, y0, kx, ky) {
  const n = seg.length, ACC = 0.3         // m/s²: cuánto cambia el ritmo «de fondo» del perro (afinado con recorridos de prueba)
  const zx = seg.map(p => (p.latlong[1] - y0) * kx), zy = seg.map(p => (p.latlong[0] - x0) * ky)
  const R = seg.map(p => { const s = sigmaMedida(p); return s * s })
  // Estado por eje: [posición, velocidad]. P es igual en los dos ejes.
  const F = [], Fp = []
  let px = zx[0], vx = 0, py = zy[0], vy = 0, P = [R[0], 0, 0, 9]
  const usar = new Array(n).fill(true)
  let fallos = 0
  F[0] = { px, vx, py, vy, P: P.slice() }; Fp[0] = { px, vx, py, vy, P: P.slice() }
  for (let i = 1; i < n; i++) {
    const dt = Math.max(0.5, seg[i].time - seg[i - 1].time), q = ACC * ACC
    // Predicción
    const ppx = px + vx * dt, ppy = py + vy * dt
    const a = P[0] + dt * (P[1] + P[2]) + dt * dt * P[3] + q * dt * dt * dt * dt / 4
    const b = P[1] + dt * P[3] + q * dt * dt * dt / 2
    const d = P[3] + q * dt * dt
    const Pp = [a, b, b, Math.min(d, 400)]
    Fp[i] = { px: ppx, vx, py: ppy, vy, P: Pp.slice() }
    // ¿Encaja la medida? (distancia de Mahalanobis; > 5 σ es un salto del GPS)
    const S = Pp[0] + R[i], ex = zx[i] - ppx, ey = zy[i] - ppy, m2 = (ex * ex + ey * ey) / S
    if (m2 > 30 && fallos < 2) {
      usar[i] = false; fallos++
      px = ppx; py = ppy; P = Pp
    } else {
      if (m2 > 30) {
        // Tres seguidas que no encajan: el perro se ha movido de verdad (o cambió de golpe). Se reinicia ahí
        for (let j = i - fallos; j <= i; j++) usar[j] = true
        px = zx[i]; py = zy[i]; vx = 0; vy = 0; P = [R[i], 0, 0, 25]
      } else {
        const k0 = Pp[0] / S, k1 = Pp[1] / S
        px = ppx + k0 * ex; vx = vx + k1 * ex
        py = ppy + k0 * ey; vy = vy + k1 * ey
        P = [(1 - k0) * Pp[0], (1 - k0) * Pp[1], (1 - k0) * Pp[1], Pp[3] - k1 * Pp[1]]
      }
      fallos = 0
    }
    F[i] = { px, vx, py, vy, P: P.slice() }
  }
  // Suavizado RTS: cada punto se corrige también con lo que pasó después
  const S = new Array(n); S[n - 1] = F[n - 1]
  for (let i = n - 2; i >= 0; i--) {
    const f = F[i], pn = Fp[i + 1], sn = S[i + 1], dt = Math.max(0.5, seg[i + 1].time - seg[i].time)
    // C = Pf · Fᵀ · Pp⁻¹
    const fa = f.P[0] + dt * f.P[1], fb = f.P[1], fc = f.P[2] + dt * f.P[3], fd = f.P[3]
    const det = pn.P[0] * pn.P[3] - pn.P[1] * pn.P[2]
    if (!(det > 1e-9)) { S[i] = f; continue }
    const i0 = pn.P[3] / det, i1 = -pn.P[1] / det, i3 = pn.P[0] / det
    const c00 = fa * i0 + fb * i1, c01 = fa * i1 + fb * i3, c10 = fc * i0 + fd * i1, c11 = fc * i1 + fd * i3
    const dx = sn.px - pn.px, dvx = sn.vx - pn.vx, dy = sn.py - pn.py, dvy = sn.vy - pn.vy
    const dP0 = sn.P[0] - pn.P[0], dP1 = sn.P[1] - pn.P[1], dP3 = sn.P[3] - pn.P[3]
    const P0 = f.P[0] + c00 * c00 * dP0 + 2 * c00 * c01 * dP1 + c01 * c01 * dP3
    const P1 = f.P[1] + c00 * c10 * dP0 + (c00 * c11 + c01 * c10) * dP1 + c01 * c11 * dP3
    const P3 = f.P[3] + c10 * c10 * dP0 + 2 * c10 * c11 * dP1 + c11 * c11 * dP3
    S[i] = { px: f.px + c00 * dx + c01 * dvx, vx: f.vx + c10 * dx + c11 * dvx, py: f.py + c00 * dy + c01 * dvy, vy: f.vy + c10 * dy + c11 * dvy, P: [Math.max(1, P0), P1, P1, Math.max(0.01, P3)] }
  }
  const out = []
  for (let i = 0; i < n; i++) {
    if (!usar[i]) continue
    const s = S[i]
    out.push(Object.assign({}, seg[i], {
      latlong: [x0 + s.py / ky, y0 + s.px / kx],
      precSuav: Math.sqrt(s.P[0]) * 1.6,
      velKF: Math.hypot(s.vx, s.vy) * 3.6
    }))
  }
  return out
}
function filtroGPS(pts) {
  if (pts.length < 3) return pts
  const x0 = pts[0].latlong[0], y0 = pts[0].latlong[1]
  const ky = 110540, kx = 111320 * Math.cos(x0 * Math.PI / 180)
  // Tramos separados por huecos largos: después de 3 min sin puntos no se sabe a qué velocidad iba
  const out = []
  let seg = [pts[0]]
  const cerrar = () => { if (seg.length >= 3) out.push(...kalmanTramo(seg, x0, y0, kx, ky)); else out.push(...seg) }
  for (let i = 1; i < pts.length; i++) {
    if (pts[i].time - pts[i - 1].time > 180) { cerrar(); seg = [] }
    seg.push(pts[i])
  }
  cerrar()
  return anclarParadas(pts, out)
}
// Perro quieto (terraza, en casa, esperando): las posiciones bailan alrededor y sumarían metros.
// Se compara dónde estaba el último minuto con dónde está el minuto siguiente: si la diferencia cabe en el
// error esperado del GPS, está parado, y todo ese rato se queda en un único punto (el centro ponderado por precisión).
function anclarParadas(raw, pts) {
  const n = raw.length
  if (n < 4) return pts
  const quieto = new Array(n).fill(false)
  const ky = 110540, kx = 111320 * Math.cos(raw[0].latlong[0] * Math.PI / 180)
  const media = (a, b) => {
    let sx = 0, sy = 0, sw = 0, ss = 0, k = 0
    for (let x = a; x <= b; x++) { const q = raw[x], sg = sigmaMedida(q), w = 1 / (sg * sg); sx += q.latlong[0] * w; sy += q.latlong[1] * w; sw += w; ss += sg; k++ }
    return { la: sx / sw, lo: sy / sw, sg: ss / k / Math.sqrt(k), k }
  }
  let a = 0, b = 0
  for (let i = 0; i < n; i++) {
    const t = raw[i].time
    while (raw[a].time < t - 60) a++
    while (b + 1 < n && raw[b + 1].time <= t + 60) b++
    if (i - a < 1 || b - i < 1) continue
    const A = media(a, i), B = media(i, b)
    const d = Math.hypot((A.la - B.la) * ky, (A.lo - B.lo) * kx)
    if (d <= Math.max(8, 2.5 * Math.hypot(A.sg, B.sg))) quieto[i] = true
  }
  // Rachas de «quieto» de al menos 1 minuto
  const zonas = []
  for (let i = 0; i < n;) {
    if (!quieto[i]) { i++; continue }
    let j = i; while (j + 1 < n && quieto[j + 1]) j++
    if (raw[j].time - raw[i].time >= 60 && j - i >= 3) { const m = media(i, j); zonas.push({ t0: raw[i].time, t1: raw[j].time, c: [m.la, m.lo] }) }
    i = j + 1
  }
  if (!zonas.length) return pts
  const out = []
  let z = 0
  for (const p of pts) {
    while (z < zonas.length && zonas[z].t1 < p.time) z++
    const Z = zonas[z]
    if (Z && p.time >= Z.t0 && p.time <= Z.t1) {
      // Solo el primero y el último del rato parado, los dos en el centro: se conserva cuánto tiempo estuvo
      if (p.time === Z.t0 || p.time === Z.t1 || !out.length || !out[out.length - 1].parado || out[out.length - 1].zona !== z) out.push(Object.assign({}, p, { latlong: Z.c, parado: true, zona: z }))
      else out[out.length - 1] = Object.assign({}, p, { latlong: Z.c, parado: true, zona: z, t0z: true })
      continue
    }
    out.push(p)
  }
  return out
}
// Devuelve los tramos del día: paseos válidos, tramos en coche y paseos de más de 10 km
function analizar(puntos, maxRuta) {
  const A = AJUSTES
  try { RANGOS_BICI = rangosBiciCache() } catch (e) { RANGOS_BICI = [] }
  const pts = puntos
    .filter(puntoValido)
    .filter(p => p.pos_uncertainty == null || p.pos_uncertainty <= A.maxIncertidumbreM)
    .sort((a, b) => a.time - b.time)

  // 1) Separar en grupos cuando hay pausas largas sin puntos
  const grupos = []
  let g = []
  for (const p of pts) {
    if (g.length && p.time === g[g.length - 1].time) continue
    if (g.length && p.time - g[g.length - 1].time > A.pausaNuevoPaseoMin * 60) { grupos.push(g); g = [] }
    g.push(p)
  }
  if (g.length) grupos.push(g)

  const tramos = []
  for (const grupo of grupos) {
    // 2a) Quitar saltos del GPS: puntos que se van lejos y vuelven más rápido de lo que corre un perro
    let q = grupo
    for (let pasada = 0; pasada < 3; pasada++) {
      const limpio = [q[0]]
      for (let i = 1; i < q.length; i++) {
        const a = limpio[limpio.length - 1], p = q[i]
        const dap = distanciaKm(a.latlong, p.latlong) * 1000
        let salto = false
        if (dap > A.saltoMinM) {
          for (const c of [q[i + 1], q[i + 2]]) {
            if (!c) continue
            const dac = distanciaKm(a.latlong, c.latlong) * 1000, dpc = distanciaKm(p.latlong, c.latlong) * 1000, dt = c.time - a.time
            if (dac < 0.5 * Math.min(dap, dpc) && (dt <= 0 || (dap + dpc) / 1000 / (dt / 3600) > A.velPerroMax)) { salto = true; break }
          }
        }
        if (!salto) limpio.push(p)
      }
      if (limpio.length === q.length) break
      q = limpio
    }

    // 2b) Quitar temblor del GPS (más margen cuando el punto es poco preciso)
    q = filtroGPS(q)
    const k = [q[0]]
    for (const p of q.slice(1)) {
      // Tras el filtro cada punto sabe cuánto se puede fiar de él (precSuav): el margen anti-temblor se ajusta a eso
      const precBase = p.pos_uncertainty == null ? 0 : Math.min(p.pos_uncertainty, 100)
      const prec = (p.precSuav != null ? Math.min(precBase, p.precSuav * 1.5) : precBase) / 2
      // Puntos muy seguidos y precisos (modo en vivo): se aprovechan las curvas en vez de recortarlas
      const denso = p.time - k[k.length - 1].time <= 10 && p.pos_uncertainty != null && p.pos_uncertainty <= 20
      if (distanciaKm(k[k.length - 1].latlong, p.latlong) * 1000 >= Math.max(denso ? A.minMetrosVivo : A.minMetrosTramo, prec)) k.push(p)
      // Empieza un rato parado muy cerca del último punto: ese punto se queda marcado como parada
      else if (p.parado && !k[k.length - 1].parado) k[k.length - 1] = Object.assign({}, k[k.length - 1], { parado: true })
    }
    if (k.length < 2) continue

    // 2c) Si se queda quieto mucho rato (en casa, en la furgo aparcada…), el paseo se corta ahí
    const cadenas = []
    let cad = [k[0]]
    for (let i = 1; i < k.length; i++) {
      const quieto = k[i].time - k[i - 1].time > A.paradaMin * 60 && distanciaKm(k[i - 1].latlong, k[i].latlong) < 0.2
      if (quieto) { cadenas.push(cad); cad = [] }
      cad.push(k[i])
    }
    cadenas.push(cad)
    for (const kk of cadenas) if (kk.length >= 2) procesarCadena(kk, tramos, maxRuta)
  }
  marcarSolapeCoche(tramos)
  return tramos
}

// Distancia en metros de un punto a una ruta (lista de [lat, lon])
function distARuta(p, ruta) {
  const kx = 111320 * Math.cos(p[0] * Math.PI / 180), ky = 110540
  let min = Infinity
  for (let i = 1; i < ruta.length; i++) {
    const ax = (ruta[i - 1][1] - p[1]) * kx, ay = (ruta[i - 1][0] - p[0]) * ky
    const bx = (ruta[i][1] - p[1]) * kx, by = (ruta[i][0] - p[0]) * ky
    const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy
    const t = l2 > 0 ? Math.max(0, Math.min(1, -(ax * dx + ay * dy) / l2)) : 0
    const d = Math.hypot(ax + t * dx, ay + t * dy)
    if (d < min) min = d
  }
  return min
}

// Un «paseo» que va por la misma carretera que un viaje en coche de ese rato y no vuelve
// a donde empezó es el coche en el tráfico (p. ej. la N-634 entrando en Castro)
function marcarSolapeCoche(tramos) {
  const A = AJUSTES
  const coches = tramos.filter(t => t.estado === "coche" && t.ruta.length >= 2).map(t => {
    let la0 = 90, la1 = -90, lo0 = 180, lo1 = -180
    for (const q of t.ruta) { la0 = Math.min(la0, q[0]); la1 = Math.max(la1, q[0]); lo0 = Math.min(lo0, q[1]); lo1 = Math.max(lo1, q[1]) }
    const m = A.solapeM / 111000 * 1.5
    return { t, la0: la0 - m, la1: la1 + m, lo0: lo0 - m * 1.4, lo1: lo1 + m * 1.4 }
  })
  if (!coches.length) return
  for (const x of tramos) {
    if (x.estado === "coche" || x.enLugar || x.bici === 2 || x.ruta.length < 2) continue
    const r = x.ruta
    if (distanciaKm(r[0], r[r.length - 1]) <= Math.max(A.vueltaInicioKm, 0.25 * x.km)) continue // vuelve: paseo de verdad
    const cerca = coches.filter(c => c.t.fin >= x.inicio - A.solapeHoras * 3600 && c.t.inicio <= x.fin + A.solapeHoras * 3600)
    if (!cerca.length) continue
    const paso = Math.max(1, Math.ceil(r.length / 60))
    let n = 0, encima = 0
    for (let i = 0; i < r.length; i += paso) {
      const p = r[i]; n++
      for (const c of cerca) {
        if (p[0] < c.la0 || p[0] > c.la1 || p[1] < c.lo0 || p[1] > c.lo1) continue
        if (distARuta(p, c.t.ruta) <= A.solapeM) { encima++; break }
      }
    }
    if (n && encima / n >= A.solapeCoche) { x.estado = "coche"; x.atasco = 1; x.motivo = "Por la misma carretera que el coche" }
  }
}

function procesarCadena(k, tramos, maxRuta) {
  const A = AJUSTES
  {
    // 3) Velocidad de cada tramo entre puntos
    const saltos = []
    for (let i = 1; i < k.length; i++) {
      const d = distanciaKm(k[i - 1].latlong, k[i].latlong)
      const dt = k[i].time - k[i - 1].time
      saltos.push({ d, dt, v: dt > 0 ? d / (dt / 3600) : 999, coche: false })
    }

    // 4) Coche: ir seguido a más de velSostenida durante más de X min o más de kmMinCoche.
    //    Las paradas cortas (cruces, stops) no cortan el trayecto en coche.
    //    Un tramo corto y rapidísimo es un salto del GPS: no suma, pero no parte el paseo.
    const tramosR = []
    for (let i = 0; i < saltos.length; i++) {
      if (saltos[i].v <= A.velSostenida) continue
      let j = i; while (j + 1 < saltos.length && saltos[j + 1].v > A.velSostenida) j++
      const ult = tramosR[tramosR.length - 1]
      let hueco = 0; if (ult) for (let x = ult[1] + 1; x < i; x++) hueco += saltos[x].dt
      if (ult && hueco <= 90) ult[1] = j; else tramosR.push([i, j])
      i = j
    }
    for (const [i, j] of tramosR) {
      let dur = 0, dist = 0
      for (let x = i; x <= j; x++) { dur += saltos[x].dt; dist += saltos[x].d }
      const coche = dur > A.minutosSostenida * 60 || dist >= A.kmMinCoche
      // ¿Corriendo detrás de la bici? Rato largo y deprisa pero sin pasar nunca de velBiciMax, y sin ir recto como por carretera
      let vTope = 0; for (let x = i; x <= j; x++) if (saltos[x].dt >= 10) vTope = Math.max(vTope, saltos[x].v)
      const rect = dist > 0 ? distanciaKm(k[i].latlong, k[j + 1].latlong) / dist : 1
      const bici = coche && dur >= A.minutosBici * 60 && vTope > 0 && vTope <= A.velBiciMax &&
        dist / (dur / 3600) <= A.velMediaMaxBici && (dist < 1 || rect <= A.rectitudBici)
      for (let x = i; x <= j; x++) {
        if (bici) { saltos[x].bici = true; if (saltos[x].v > A.velBiciMax) saltos[x].falso = true }
        else if (coche) saltos[x].coche = true
        else if (saltos[x].v > A.velPerroMax) saltos[x].falso = true // más rápido de lo que corre un perro: no suma
      }
    }

    // 4b) Coche con pocas posiciones: un salto largo entre dos puntos, o varios seguidos rápidos y en línea recta
    for (const s of saltos) if (!s.coche && !s.bici && s.d >= A.saltoLargoKm && s.v >= A.velSaltoLargo && s.v < 200) { s.coche = true; s.pocos = true }
    for (let i = 0; i < saltos.length; i++) {
      if (saltos[i].v < A.velRachaRecta) continue
      let j = i, kmR = 0
      while (j < saltos.length && saltos[j].v >= A.velRachaRecta) { kmR += saltos[j].d; j++ }
      if (saltos.slice(i, j).some(s => s.bici)) { i = j; continue }
      if (kmR >= A.kmRachaRecta && distanciaKm(k[i].latlong, k[j].latlong) / kmR >= 0.8) for (let x = i; x < j; x++) { saltos[x].coche = true; saltos[x].pocos = true }
      i = j
    }

    // 5) Trocear en tramos de paseo / coche, buscar atascos y semáforos, y volver a trocear
    let piezas = trocear(k, saltos)
    detectarAtascos(piezas)
    piezas = trocear(k, saltos)

    // 5a) Lugares de paseo: dentro, lo lento es paseo aunque esté pegado al coche;
    //     lo que va desde el coche hasta entrar en el lugar (rotondas, accesos) es coche.
    if (LUGARES.length) {
      const no = k.map(p => !!zonaNo(p.latlong))
      saltos.forEach((s, i) => { if (no[i] || no[i + 1]) { s.coche = true; s.zonaNo = true } })
      const dentro = k.map(p => !!lugarDe(p.latlong))
      // Dentro de un lugar de paseo, todo lo que vaya a velocidad de perro (hasta 30 km/h) es paseo, aunque vaya seguido y deprisa
      saltos.forEach((s, i) => { if (dentro[i] && dentro[i + 1] && s.coche && !s.zonaNo && s.v <= A.velCocheSeguro) { s.coche = false; s.atasco = false; s.pocos = false } })
      piezas = trocear(k, saltos)
      for (let n = 0; n < piezas.length; n++) {
        const p = piezas[n]
        if (p.tipo !== "paseo") continue
        const pin = p.puntos.map(q => !!lugarDe(q.latlong))
        if (!pin.some(Boolean)) continue
        const ant = piezas[n - 1], sig = piezas[n + 1]
        if (ant && ant.tipo === "coche") for (let i = 0; i < p.saltos.length && !pin[i]; i++) { p.saltos[i].coche = true; p.saltos[i].atasco = true }
        if (sig && sig.tipo === "coche") for (let i = p.saltos.length - 1; i >= 0 && !pin[i + 1]; i--) { p.saltos[i].coche = true; p.saltos[i].atasco = true }
      }
      piezas = trocear(k, saltos)
    }

    // 5ab) Bici: con el «Modo bici» encendido, todo lo que vaya a velocidad de perro (hasta 30 km/h) es paseo.
    //      Y lo que se reconoció solo como bici no lo puede volver a convertir en coche lo de los atascos.
    const manualBici = RANGOS_BICI.length ? k.map(p => enBici(p.time)) : null
    let tocaBici = false
    saltos.forEach((s, i) => {
      if (s.zonaNo) return
      if (manualBici && manualBici[i] && manualBici[i + 1]) {
        s.biciM = true
        if (s.coche && s.v <= A.velCocheSeguro) { s.coche = false; s.atasco = false; s.pocos = false; s.bici = true; tocaBici = true }
      } else if (s.bici && s.coche) { s.coche = false; s.atasco = false; tocaBici = true }
    })
    if (tocaBici) piezas = trocear(k, saltos)

    // 5b) El rato de subir o bajar del coche: lo rápido no cuenta como paseo
    for (let n = 0; n < piezas.length; n++) {
      const p = piezas[n]
      if (p.tipo !== "paseo") continue
      const ant = piezas[n - 1], sig = piezas[n + 1]
      let tt = 0
      if (ant && ant.tipo === "coche") for (const s of p.saltos) { tt += s.dt; if (s.v > A.velPaso && tt <= 60) s.falso = true; else break }
      tt = 0
      if (sig && sig.tipo === "coche") for (let x = p.saltos.length - 1; x >= 0; x--) { tt += p.saltos[x].dt; if (p.saltos[x].v > A.velPaso && tt <= 60) p.saltos[x].falso = true; else break }
    }

    // 6) Un salto suelto rápido y corto entre dos paseos es un fallo del GPS: se une sin contar esos metros
    const unidas = []
    for (let n = 0; n < piezas.length; n++) {
      const p = piezas[n]
      const kmP = p.saltos.reduce((a, s) => a + s.d, 0)
      const ant = unidas[unidas.length - 1], sig = piezas[n + 1]
      if (p.tipo === "coche" && kmP < 0.3 && ant && ant.tipo === "paseo" && sig && sig.tipo === "paseo") {
        ant.ignorado = (ant.ignorado || 0) + kmP
        ant.saltos.push(...p.saltos.map(s => ({ ...s, falso: true })))
        ant.puntos.push(...p.puntos.slice(1))
        continue
      }
      if (ant && ant.tipo === p.tipo) {
        ant.saltos.push(...p.saltos)
        ant.puntos.push(...p.puntos.slice(1))
        continue
      }
      unidas.push(p)
    }

    for (const p of unidas) {
      const validos = p.saltos.filter(s => !s.falso)
      const km = validos.reduce((a, s) => a + s.d, 0)
      if (km < 0.05) continue
      const inicio = p.puntos[0].time, fin = p.puntos[p.puntos.length - 1].time
      // Tiempo en marcha: los ratos casi parado solo suman 2 min como mucho
      const mov = validos.reduce((a, s) => a + (s.v >= 1.5 ? s.dt : Math.min(s.dt, 120)), 0)
      const horasMov = mov / 3600
      const velMax = validos.filter(s => s.dt >= 15).reduce((m, s) => Math.max(m, s.v), 0)
      // Carreras en libertad: ratos seguidos a 15–40 km/h (más rápido sería el coche, y eso ya se descarta antes)
      let carr = 0, nCarr = 0, carrMax = 0, carrKm = 0, run = 0
      for (const s of validos.concat([{ v: 0, dt: 0, d: 0 }])) {
        if (s.v >= 15 && s.v <= 40 && s.dt >= 3 && s.dt <= 120) { run += s.dt; carr += s.dt; carrKm += s.d; continue }
        if (run >= 8) { nCarr++; carrMax = Math.max(carrMax, run) }
        run = 0
      }
      const recto = distanciaKm(p.puntos[0].latlong, p.puntos[p.puntos.length - 1].latlong)
      const enLugar = LUGARES.length ? p.puntos.filter(q => lugarDe(q.latlong)).length / p.puntos.length >= 0.5 : false
      // En bici: con el modo bici encendido la mayor parte del rato (2), o reconocido solo por un buen trozo corriendo detrás (1)
      const kmBiciAuto = validos.filter(s => s.bici).reduce((a, s) => a + s.d, 0)
      const enRangoBici = p.tipo !== "coche" && p.saltos.filter(s => s.biciM).length / p.saltos.length >= 0.5
      const vmB = horasMov > 0 ? km / horasMov : 0
      // Con el modo bici, un rato tranquilo andando sigue siendo un paseo normal (sin la etiqueta de bici)
      const biciTipo = p.tipo === "coche" ? 0 : (enRangoBici && (kmBiciAuto > 0 || vmB > A.velMediaMaxPaseo || km > A.maxKmPorPaseo) ? 2 : (km > 0 && kmBiciAuto / km >= 0.3 ? 1 : 0))
      // Tirones a velocidad de coche dentro del «paseo» (conduciendo por el pueblo: arranca, frena en la rotonda, vuelve a arrancar…)
      let rachas = 0, kmRachas = 0, kmRacha = 0, maxRacha = 0
      for (const s of p.saltos.concat([{ v: 0, d: 0 }])) {
        if (s.v > A.velCocheSeguro && s.v < 200) { kmRacha += s.d; continue }
        if (kmRacha >= 0.05) { rachas++; kmRachas += kmRacha; maxRacha = Math.max(maxRacha, kmRacha) }
        kmRacha = 0
      }
      const tirones = (rachas >= A.rachasCoche && kmRachas >= A.kmRachasCoche) || maxRacha >= 0.8
      let estado = "ok", motivo = "", fuerte = 0
      const vm = horasMov > 0 ? km / horasMov : 0
      if (p.tipo === "coche") {
        estado = "coche"
        if (p.saltos.some(s => s.zonaNo)) motivo = "Zona sin paseos"
        else if (p.saltos.some(s => s.pocos)) motivo = "Pocas posiciones y saltos largos"
        else if (p.saltos.some(s => s.atasco)) motivo = "Atasco o semáforos junto al coche"
        else { motivo = "Más de " + A.velSostenida + " km/h seguidos"; fuerte = 1 }
      }
      else if (biciTipo === 2) estado = km > A.maxKmBici ? "largo" : "ok"
      else if (enLugar) estado = km > A.maxKmPorPaseo ? "largo" : "ok"
      else if (tirones) { estado = "coche"; motivo = "Tirones a más de " + A.velCocheSeguro + " km/h"; fuerte = 1 }
      else if (biciTipo === 1) estado = km > A.maxKmBici ? "largo" : "ok"
      else if (vm > A.velMediaMaxPaseo) { estado = "coche"; motivo = "Media de " + vm.toFixed(1).replace(".", ",") + " km/h" }
      else if (km >= A.kmRectoCoche && recto / km >= A.rectitudCoche && vm >= A.velMediaRecto) { estado = "coche"; motivo = "Recto de un sitio a otro a " + vm.toFixed(1).replace(".", ",") + " km/h" }
      else if (km > A.maxKmPorPaseo) estado = "largo"
      tramos.push({
        inicio, fin,
        mov: Math.round(mov),
        km: +km.toFixed(3),
        velMax: +velMax.toFixed(1),
        velMedia: horasMov > 0 ? +(km / horasMov).toFixed(1) : 0,
        estado,
        atasco: estado === "coche" && (p.saltos.some(s => s.atasco) || (p.tipo !== "coche" && tirones)) ? 1 : 0,
        enLugar: enLugar ? 1 : 0,
        bici: biciTipo,
        zonaNo: p.saltos.some(s => s.zonaNo) ? 1 : 0,
        motivo, fuerte, n: p.puntos.length,
        carr: Math.round(carr), nCarr, carrMax: Math.round(carrMax), carrKm: +carrKm.toFixed(3),
        ruta: reducirRuta(p.puntos, maxRuta || 300),
        ...desnivelDe(p.puntos),
        vr: velRuta(p.puntos, maxRuta || 300),
        par: paradasDe(p.puntos),
      })
    }
  }
  return tramos
}

// ------------------------- AUTOVÍAS Y NACIONALES -------------------------
// Un «paseo» que va por encima de una autovía o una nacional es el coche (atascos, puente de la ría del Eo…).
// Las carreteras se piden a OpenStreetMap por cuadros de ~5 km y se guardan para siempre en el iPhone.
const DIR_CAR = fm.joinPath(DIR, "carreteras")
if (!fm.fileExists(DIR_CAR)) fm.createDirectory(DIR_CAR, true)
const TILE = 0.05
const memoTiles = {}
function claveTile(lat, lon) { return Math.floor(lat / TILE) + "_" + Math.floor(lon / TILE) }
function tileGuardado(k) {
  if (k in memoTiles) return memoTiles[k]
  const f = fm.joinPath(DIR_CAR, k + ".json")
  const lineas = fm.fileExists(f) ? leerJSON(f, null) : null
  if (!lineas) { memoTiles[k] = null; return null }
  memoTiles[k] = lineas.map(r => {
    let a = 90, b = -90, c = 180, d = -180
    for (const q of r) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]) }
    return { r, a: a - 0.0003, b: b + 0.0003, c: c - 0.0004, d: d + 0.0004 }
  })
  return memoTiles[k]
}
async function bajarTile(k) {
  const [y, x] = k.split("_").map(Number)
  const bb = [y * TILE, x * TILE, (y + 1) * TILE, (x + 1) * TILE].map(v => v.toFixed(4)).join(",")
  const q = '[out:json][timeout:25];(way["highway"~"^(motorway|motorway_link|trunk|trunk_link)$"](' + bb + ');way["highway"~"^(primary|primary_link)$"]["ref"~"^N-"](' + bb + '););out geom;'
  const req = new Request("https://overpass-api.de/api/interpreter")
  req.method = "POST"
  req.headers = { "Content-Type": "application/x-www-form-urlencoded" }
  req.body = "data=" + encodeURIComponent(q)
  req.timeoutInterval = 12  // si OpenStreetMap va lento, se deja para la próxima vez
  const r = await req.loadJSON()
  if (!r || !Array.isArray(r.elements)) throw new Error("OpenStreetMap no respondió")
  const lineas = r.elements.filter(e => Array.isArray(e.geometry)).map(e => e.geometry.map(g => [+g.lat.toFixed(5), +g.lon.toFixed(5)]))
  guardarJSON(fm.joinPath(DIR_CAR, k + ".json"), lineas)
  delete memoTiles[k]
  tileGuardado(k)
}
// Un perro no pasea por una autovía ni por una nacional: lo que vaya por encima de una (a menos de 25 m) es el coche.
// Si es casi todo el recorrido, el «paseo» entero pasa a coche; si es solo un trozo (más de 250 m seguidos), se corta
// ese trozo y el resto sigue contando. Cruzar una carretera no cuenta (son pocos metros). Dentro de un «Lugar de paseo» no se mira.
async function marcarCarreteras(paseos, maxNuevos, progreso) {
  const base = x => x.estado0 != null ? x.estado0 : x.estado
  // x.cc2 = ya comprobado contra autovías y nacionales: no se repasa todo el historial en cada apertura
  // Solo los paseos de las 3 últimas semanas: antes repasaba los de hace años y bajaba mapas de carreteras en cada apertura
  const desdeCar = isoDia(new Date(Date.now() - 21 * 86400000))
  const cand = paseos.filter(x => !x.cc2 && x.dia >= desdeCar && base(x) === "ok" && !x.enLugar && x.ruta && x.ruta.length >= 2)
  if (!cand.length) return
  const claves = {}
  for (const x of cand) {
    x._k = x.ruta.map(q => claveTile(q[0], q[1]))
    for (const k of x._k) claves[k] = 1
  }
  const falta = {}
  for (const k of Object.keys(claves)) if (!tileGuardado(k)) falta[k] = 1
  const lista = Object.keys(falta).slice(0, maxNuevos)
  let n = 0
  const t0 = Date.now()
  for (const k of lista) {
    if (CANCELADO || Date.now() - t0 > 8000) break // como mucho 8 s por actualización; lo que falte, la próxima vez
    if (progreso) await progreso("Comprobando autovías y nacionales…", n++ / lista.length)
    try { await bajarTile(k); await esperar(1200) } catch (e) { break }
  }
  const quitar = new Set(), nuevos = []
  let nc = 0
  for (const x of cand) {
    if (++nc % 40 === 0) await respirar()
    const r = x.ruta, kk = x._k
    delete x._k
    if (!kk.every(k => memoTiles[k])) continue // falta bajar esa zona: se mira la próxima vez
    x.cc2 = 1
    const en = r.map((q, i) => {
      if (lugarDe(q)) return false
      for (const l of memoTiles[kk[i]]) {
        if (q[0] < l.a || q[0] > l.b || q[1] < l.c || q[1] > l.d) continue
        if (distARuta(q, l.r) <= 25) return true
      }
      return false
    })
    const seg = []
    let tot = 0
    for (let i = 1; i < r.length; i++) { const d = distanciaKm(r[i - 1], r[i]); seg.push({ d, en: en[i - 1] && en[i] }); tot += d }
    if (tot <= 0) continue
    for (let i = 0; i < seg.length; i++) {
      if (!seg[i].en) continue
      let j = i, L = 0
      while (j < seg.length && seg[j].en) { L += seg[j].d; j++ }
      if (L < 0.25) for (let m = i; m < j; m++) seg[m].en = false // solo la cruza
      i = j
    }
    const kmEn = seg.reduce((acc, z) => acc + (z.en ? z.d : 0), 0)
    if (!kmEn) continue
    if (kmEn / tot >= 0.6) { if (x.estado0 != null) x.estado0 = "coche"; x.estado = "coche"; x.carretera = 1; x.motivo = "Autovía / nacional"; x.fuerte = 1; continue }
    // Se corta en trozos: lo de la carretera, coche; lo demás sigue como estaba
    const piezas = []
    let act = null, acum = 0
    seg.forEach((z, i) => {
      if (!act || act.en !== z.en) { act = { en: z.en, i0: i, d: 0, a0: acum }; piezas.push(act) }
      act.d += z.d; act.i1 = i + 1; acum += z.d
    })
    const dur = x.fin - x.inicio
    for (const p of piezas) {
      const f = p.d / tot
      if (!p.en && x.km * f < 0.05) continue
      const y = Object.assign({}, x, {
        inicio: Math.round(x.inicio + dur * p.a0 / tot), fin: Math.round(x.inicio + dur * (p.a0 + p.d) / tot),
        km: +(x.km * f).toFixed(3), mov: Math.round((x.mov || 0) * f), ruta: r.slice(p.i0, p.i1 + 1), cc2: 1
      })
      if (p.en) { y.estado = "coche"; y.estado0 = "coche"; y.carretera = 1; y.motivo = "Autovía / nacional"; y.fuerte = 1 }
      nuevos.push(y)
    }
    quitar.add(x)
  }
  if (quitar.size) {
    const resto = paseos.filter(x => !quitar.has(x)).concat(nuevos).sort((p, q) => p.inicio - q.inicio)
    paseos.splice(0, paseos.length, ...resto)
  }
}

// ------------------------- CEREBRO -------------------------
// Repasa cada paseo dudoso de los últimos 30 días y suma pistas a favor y en contra del coche.
// Pesa más lo que está claro (rutas que tú has corregido, perros pegados a la misma velocidad) y aprende de tus correcciones:
// las rutas que marcas «Fue en coche» se vuelven rutas de coche conocidas, y las que marcas «Fue un paseo», paseos de confianza.
const CEREBRO = {
  dias: 30,            // se repasan los últimos 30 días (con todo el detalle del recorrido)
  umbral: 3,           // con 3 puntos o más a favor del coche, es coche
  metrosRuta: 30,      // a menos de 30 m de una ruta conocida = va por ella
}
function cajaRuta(r, m) {
  let a = 90, b = -90, c = 180, d = -180
  for (const q of r) { a = Math.min(a, q[0]); b = Math.max(b, q[0]); c = Math.min(c, q[1]); d = Math.max(d, q[1]) }
  return { r, a: a - m, b: b + m, c: c - m * 1.4, d: d + m * 1.4 }
}
function kmRuta(r) { let t = 0; for (let i = 1; i < r.length; i++) t += distanciaKm(r[i - 1], r[i]); return t }
// Qué parte de la ruta va por encima de alguna de las rutas de la memoria
function parteSobre(r, memoria, metros) {
  if (!memoria.length || r.length < 2) return 0
  const paso = Math.max(1, Math.ceil(r.length / 30))
  let n = 0, si = 0
  for (let i = 0; i < r.length; i += paso) {
    const q = r[i]; n++
    for (const m of memoria) {
      if (q[0] < m.a || q[0] > m.b || q[1] < m.c || q[1] > m.d) continue
      if (distARuta(q, m.r) <= metros) { si++; break }
    }
  }
  return n ? si / n : 0
}
// Giro medio (grados) entre tramos de más de 8 m: un perro zigzaguea; un coche sigue la carretera
function giroMedio(r) {
  const pts = [r[0]]
  for (const q of r) if (distanciaKm(pts[pts.length - 1], q) >= 0.008) pts.push(q)
  if (pts.length < 4) return null
  let t = 0, n = 0
  for (let i = 2; i < pts.length; i++) { t += difAngulo(rumbo(pts[i - 2], pts[i - 1]), rumbo(pts[i - 1], pts[i])); n++ }
  return n ? t / n : null
}
// ¿Van los dos perros pegados? Distancia media entre sus recorridos y si han hecho los mismos km
function compania(x, otros) {
  let mejor = null
  for (const y of otros) {
    const solape = Math.min(x.fin, y.fin) - Math.max(x.inicio, y.inicio)
    if (solape < 0.7 * Math.max(60, x.fin - x.inicio) || !y.ruta || y.ruta.length < 2) continue
    const paso = Math.max(1, Math.ceil(x.ruta.length / 30))
    let t = 0, n = 0
    for (let i = 0; i < x.ruta.length; i += paso) { t += distARuta(x.ruta[i], y.ruta); n++ }
    const d = n ? t / n : 999, ratio = y.km > 0 ? x.km / y.km : 0
    if (!mejor || d < mejor.d) mejor = { d, ratio }
  }
  return mejor
}
function cerebro(paseos) {
  const C = CEREBRO, desde = isoDia(new Date(Date.now() - C.dias * 86400000))
  const desdeMem = isoDia(new Date(Date.now() - 180 * 86400000))
  // Memoria: tus correcciones (las de verdad) y los coches clarísimos de los últimos 6 meses
  const corr = leerCorr(), memCoche = [], memPaseo = []
  const corregido = x => { const m = (x.inicio + x.fin) / 2; for (const c of corr) if (c.perro === x.perro && m >= c.inicio && m <= c.fin) return c.estado; return null }
  for (const x of paseos) {
    if (!x.ruta || x.ruta.length < 2) continue
    const c = corregido(x)
    if (c === "coche" || c === "borrado") memCoche.push(cajaRuta(reducirCoords(x.ruta, 80), 0.0005))
    else if (c === "ok") memPaseo.push(cajaRuta(reducirCoords(x.ruta, 80), 0.0005))
    else if (x.fuerte && x.dia >= desdeMem && (x.estadoA || x.estado) === "coche" && x.km >= 0.5) memCoche.push(cajaRuta(reducirCoords(x.ruta, 80), 0.0005))
  }
  memCoche.splice(0, Math.max(0, memCoche.length - 400))
  // Solo lo que has corregido tú (para aprender sin dudar)
  const memCocheTuyo = []
  for (const x of paseos) { if (!x.ruta || x.ruta.length < 2) continue; const c = corregido(x); if (c === "coche" || c === "borrado") memCocheTuyo.push(cajaRuta(reducirCoords(x.ruta, 80), 0.0005)) }
  const porPerro = {}
  for (const x of paseos) (porPerro[x.perro] = porPerro[x.perro] || []).push(x)
  for (const x of paseos) {
    if (x.estadoA == null) x.estadoA = x.estado0 != null ? x.estado0 : x.estado // lo que dijo el análisis por velocidades
    // APRENDIDO: si el trayecto va por una ruta que ya le dijiste (paseo o coche), se decide eso y no se vuelve a preguntar.
    // Antes solo restaba puntos y, si el análisis por velocidad lo veía como coche (p. ej. corriendo detrás de la furgoneta
    // en La Roda), ni lo miraba: por eso preguntaba lo mismo todos los días.
    if (x.aprendido) { delete x.aprendido; if (x.estadoA === "ok" || x.estadoA === "coche") { x.estado = x.estadoA; x.estado0 = x.estadoA } }
    if (x.dia >= desde && !x.carretera && !x.enLugar && x.bici !== 2 && x.ruta && x.ruta.length >= 2 && x.km >= 0.3 && (x.estadoA === "ok" || x.estadoA === "coche") && corregido(x) == null) {
      const spA = parteSobre(x.ruta, memPaseo, C.metrosRuta), scA = parteSobre(x.ruta, memCocheTuyo, C.metrosRuta)
      if (spA >= 0.7 && spA >= scA && (x.velMedia || 0) <= AJUSTES.velPerroMax && x.km <= AJUSTES.maxKmPorPaseo) { x.estado = "ok"; x.estado0 = "ok"; x.aprendido = "paseo"; x.cerebro = null; x.motivo = "Aprendido: va por un paseo que confirmaste"; continue }
      if (scA >= 0.7 && scA > spA) { x.estado = "coche"; x.estado0 = "coche"; x.aprendido = "coche"; x.cerebro = null; x.motivo = "Aprendido: va por una ruta que marcaste en coche"; continue }
    }
    if (x.dia < desde || x.estadoA !== "ok" || x.carretera || x.enLugar || x.bici || !x.ruta || x.ruta.length < 2) continue
    const pistas = []
    let puntos = 0
    const pon = (p, txt) => { puntos += p; pistas.push([p, txt]) }
    const km = Math.max(0.01, x.km), vm = x.velMedia || 0
    const r = x.ruta, recto = distanciaKm(r[0], r[r.length - 1]), vuelve = recto <= Math.max(0.25, 0.25 * km)
    // a) Pocas posiciones por km: en el coche el collar apenas manda puntos para tanta distancia
    if (x.n) {
      const ppk = x.n / km
      if (ppk < 1.5 && vm >= 4) pon(3, "muy pocas posiciones para " + km.toFixed(1).replace(".", ",") + " km")
      else if (ppk < 3 && vm >= 5) pon(2, "pocas posiciones para la distancia")
    }
    // b) Los dos perros pegados y a velocidad alta: van en el mismo coche
    const otros = Object.keys(porPerro).filter(k => k !== x.perro).reduce((a, k) => a.concat(porPerro[k]), [])
    const co = compania(x, otros)
    if (co && co.d < 15 && co.ratio > 0.9 && co.ratio < 1.1 && vm >= 6.5) pon(2, "los dos perros pegados todo el rato")
    // c) Recto de un sitio a otro sin volver
    if (!vuelve && km >= 0.8 && recto / km >= 0.7) pon(1, "va recto de un sitio a otro y no vuelve")
    // d) Forma del recorrido
    const g = giroMedio(r)
    if (g != null && g < 12 && km >= 0.5) pon(1, "sigue la carretera sin zigzag")
    else if (g != null && g > 40) pon(-2, "zigzag de perro")
    // e) Vuelve al punto de salida (paseo desde el coche o desde casa)
    if (vuelve && km >= 0.5) pon(-1, "vuelve a donde empezó")
    // f) Memoria: rutas de coche conocidas y paseos que tú confirmaste
    if (!vuelve && km >= 0.5) {
      const sc = parteSobre(r, memCoche, C.metrosRuta)
      if (sc >= 0.7) pon(vm >= 5 ? 3 : 2, "va por una ruta que ya conoces en coche")
    }
    const sp = parteSobre(r, memPaseo, C.metrosRuta)
    if (sp >= 0.7) pon(-3, "es como un paseo que confirmaste")
    const dec = puntos >= C.umbral ? "coche" : "ok"
    x.estado = dec; x.estado0 = dec; x.cerebro = puntos
    if (dec === "coche") {
      x.motivo = "Cerebro: " + pistas.filter(p => p[0] > 0).sort((a, b) => b[0] - a[0]).map(p => p[1]).join(" · ")
    } else if (x.motivo && x.motivo.indexOf("Cerebro") === 0) x.motivo = ""
  }
}

// ------------------------- AHORA: estado de los collares -------------------------
async function estadoCollares(tok, lista) {
  const out = []
  const seguro = async ruta => { try { return await get(ruta, tok) } catch (e) { if (e.auth || e.limite) throw e; return null } }
  for (const p of lista) {
    const o = { id: p.id }
    const d = await seguro("/tracker/" + p.id)
    if (d) o.estado = d.state || null
    const h = await seguro("/device_hw_report/" + p.id)
    if (h) { o.bateria = h.battery_level; o.cargando = /CHARG/i.test(h.battery_state || ""); o.tHw = h.time; o.ahorro = !!h.power_saving_zone_id }
    const q = await seguro("/device_pos_report/" + p.id)
    if (q && Array.isArray(q.latlong)) o.pos = { lat: q.latlong[0], lon: q.latlong[1], t: q.time, prec: q.pos_uncertainty, sensor: q.sensor_used || null }
    out.push(o)
  }
  return out
}

// ------------------------- EN DIRECTO -------------------------
async function vivoComando(tok, lista, on) {
  const est = {}
  // Los dos collares a la vez: el modo en vivo se enciende antes
  await Promise.all(lista.map(async p => {
    const e = { live: false, ahorro: false }
    try { await get("/tracker/" + p.id + "/command/live_tracking/" + (on ? "on" : "off"), tok, true); e.live = true } catch (er) { if (er.auth || er.limite) throw er; e.error = er.message }
    if (on) { try { const h = await get("/device_hw_report/" + p.id, tok, true); e.ahorro = !!(h && h.power_saving_zone_id); if (h) { e.bateria = h.battery_level } } catch (er) {} }
    est[p.id] = e
  }))
  return est
}
async function vivoDatos(tok, lista, inicio, rastro, sinPedir) {
  const res = []
  // Se piden las posiciones de los dos collares a la vez
  // v54: con «sinPedir» no se pregunta a Tractive: se cuenta con lo ya recogido (así se puede recalcular cada pocos segundos sin gastar peticiones)
  const todasPts = sinPedir ? lista.map(() => []) : await Promise.all(lista.map(p => posiciones(tok, p.id, inicio - 60000, Date.now(), true).then(l => l.filter(puntoValido)).catch(e => { if (e.auth || e.limite) throw e; return [] })))
  for (let ip = 0; ip < lista.length; ip++) {
    const p = lista[ip]
    let pts = todasPts[ip]
    pts = pts.filter(q => q.time * 1000 >= inicio - 30000).sort((a, b) => a.time - b.time)
    // Se juntan con las posiciones al momento que se han ido recogiendo cada pocos segundos
    const r = (rastro && rastro[p.id]) || []
    const vistos = {}; for (const q of pts) vistos[q.time] = 1
    for (const q of r) if (!vistos[q.time]) pts.push(q)
    pts.sort((a, b) => a.time - b.time)
    // v54: lo bajado del historial se guarda en el rastro, para que los recálculos rápidos lo sigan contando
    if (rastro && !sinPedir && pts.length) rastro[p.id] = pts.slice()
    const actual = r.length ? r[r.length - 1] : null
    const todos = pts.length >= 2 ? analizar(pts, 800) : [], ok = todos.filter(t => t.estado === "ok")
    let km = ok.reduce((a, t) => a + t.km, 0), mov = ok.reduce((a, t) => a + t.mov, 0), maxO = 0
    // Cuentakilómetros directo: puntos con buena precisión, pasos de al menos 6 m y a menos de 30 km/h
    let kmO = 0, movO = 0, ref = null
    for (const q of filtroGPS(pts.filter(puntoValido).sort((a, b) => a.time - b.time))) {
      if (q.pos_uncertainty != null && q.pos_uncertainty > 60) continue
      if (!ref) { ref = q; continue }
      const dkm = distanciaKm(ref.latlong, q.latlong), dt = q.time - ref.time
      if (dt <= 0) continue
      if (dkm * 1000 < Math.max(5, Math.min(25, (q.precSuav != null ? Math.min(q.precSuav, q.pos_uncertainty || 99) : (q.pos_uncertainty || 0)) * 0.6))) { if (dt > 180) ref = q; continue }
      const v = dkm / (dt / 3600)
      if (v <= 30) { kmO += dkm; movO += Math.min(dt, 120); if (dt >= 5) maxO = Math.max(maxO, v) }
      ref = q
    }
    const hayCoche = todos.some(t => t.estado === "coche")
    if (!hayCoche && kmO > km) { km = kmO; mov = movO }
    let velAct = null
    if (pts.length >= 2) {
      const a = pts[pts.length - 2], b = pts[pts.length - 1], dt = b.time - a.time
      if (dt > 0 && Date.now() / 1000 - b.time < 120) velAct = distanciaKm(a.latlong, b.latlong) / (dt / 3600)
    }
    const u = pts.length ? pts[pts.length - 1] : actual
    res.push({
      id: p.id, km, mov, velMedia: mov > 0 ? km / (mov / 3600) : 0,
      velMax: Math.max(ok.reduce((m, t) => Math.max(m, t.velMax), 0), hayCoche ? 0 : maxO), velAct,
      ruta: pts.length ? reducirRuta(pts, 800) : [], ultimo: u ? { lat: u.latlong[0], lon: u.latlong[1], t: u.time, alt: altDe(u) } : null, n: pts.length
    })
  }
  return res
}

// ------------------------- SUEÑO Y DESCANSO -------------------------
// Tractive solo da el resumen del día de hoy: la app lo guarda cada vez que se abre y así hace el historial.
function buscarNum(o, claves, prof) {
  if (!o || typeof o !== "object" || prof > 5) return null
  for (const k of Object.keys(o)) if (claves.indexOf(k.toLowerCase()) >= 0 && typeof o[k] === "number") return o[k]
  for (const k of Object.keys(o)) { const v = buscarNum(o[k], claves, (prof || 0) + 1); if (v != null) return v }
  return null
}
function leerSaludResp(o) {
  const v = {
    noche: buscarNum(o, ["minutesnightsleep", "nightsleepminutes", "night_sleep_minutes", "minutes_night_sleep"]),
    dia: buscarNum(o, ["minutesdaysleep", "daysleepminutes", "day_sleep_minutes", "minutes_day_sleep"]),
    calma: buscarNum(o, ["minutescalm", "calmminutes", "minutes_calm", "minutesrest", "restminutes"]),
    activo: buscarNum(o, ["minutesactive", "activeminutes", "minutes_active"]),
    objetivo: buscarNum(o, ["minutesgoal", "dailygoal", "minutes_goal", "goal"]),
  }
  return (v.noche != null || v.dia != null || v.calma != null || v.activo != null) ? v : null
}
// Pulso, respiración, ladridos, rascado… Tractive solo da el último valor de cada uno (y de qué día es):
// se guarda cada vez que se pide, y así se va formando el histórico del año.
const NO_MEDIDA = { petId: 1, associatedData: 1, separationPhaseStatus: 1, healthAlerts: 1, activityDataSyncedAt: 1 }
function valorMedida(m) {
  for (const q of ["value", "average", "avg", "current", "bpm", "count", "minutes", "duration", "score", "total"]) if (typeof m[q] === "number") return m[q]
  for (const q of Object.keys(m)) if (typeof m[q] === "number" && !/offset|time|date|at$/i.test(q)) return m[q]
  return null
}
function guardarMedidas(s, pid, o) {
  if (!o || typeof o !== "object") return
  s.med = s.med || {}
  const base = new Date(); base.setHours(12, 0, 0, 0)
  for (const k of Object.keys(o)) {
    const m = o[k]
    if (NO_MEDIDA[k] || !m || typeof m !== "object" || Array.isArray(m)) continue
    const v = valorMedida(m)
    if (v == null) continue
    const d = new Date(base); d.setDate(d.getDate() - (typeof m.dayOffset === "number" ? m.dayOffset : 0))
    const porPerro = s.med[pid] = s.med[pid] || {}
    ;(porPerro[k] = porPerro[k] || {})[isoDia(d)] = { v: +v.toFixed(2), st: m.status || "" }
  }
}
async function saludPerros(tok, lista) {
  const s = leerJSON(F_SALUD, { t: 0, dias: {} })
  s.dias = s.dias || {}
  const faltaAlguno = (lista || []).some(p => p.petId && !((s.dias[p.id] || {})[isoDia(new Date())]))
  if (Date.now() - (s.t || 0) < (faltaAlguno ? 2 : AJUSTES.saludCadaMin) * 60000) return s
  const hoy = isoDia(new Date()), crudo = {}
  for (const p of lista) {
    if (!p.petId) continue
    try {
      await turno()
      const req = new Request(APS + "/pet/" + p.petId + "/health/overview")
      req.headers = { "X-Tractive-Client": CLIENTE, "Authorization": "Bearer " + tok.access_token }
      req.timeoutInterval = 20
      let o = null
      try { o = await req.loadJSON() } catch (e) { o = null }
      const st = req.response ? req.response.statusCode : 0
      crudo[p.id] = { st, o }
      if (st === 429) break
      if (!o || st >= 400) continue
      const v = leerSaludResp(o)
      if (v) (s.dias[p.id] = s.dias[p.id] || {})[hoy] = v
      guardarMedidas(s, p.id, o)
    } catch (e) {}
  }
  s.t = Date.now()
  guardarJSON(F_SALUD, s)
  guardarJSON(fm.joinPath(DIR, "salud_crudo.json"), crudo) // por si hay que ajustar cómo se leen los datos
  return s
}

// Todo lo que manda Tractive en el resumen de salud, aplanado (para verlo en la pestaña Collares)
function aplanar(o, pre, out) {
  if (out.length >= 80 || o == null) return out
  if (typeof o !== "object") { out.push([pre, String(o).slice(0, 60)]); return out }
  for (const k of Object.keys(o)) aplanar(o[k], pre ? pre + "." + k : k, out)
  return out
}
function saludCrudo(lista) {
  const c = leerJSON(fm.joinPath(DIR, "salud_crudo.json"), {}), r = {}
  for (const p of lista) { const x = c[p.id]; if (x) r[p.id] = { st: x.st, campos: x.o ? aplanar(x.o, "", []) : [] } }
  return r
}

// ------------------------- DATOS -------------------------
function reducirCoords(r, max) {
  if (!r || r.length <= max) return r
  const paso = Math.ceil(r.length / max), o = []
  for (let i = 0; i < r.length; i += paso) o.push(r[i])
  if (o[o.length - 1] !== r[r.length - 1]) o.push(r[r.length - 1])
  return o
}

// El widget tiene poca memoria: en vez de leer todo el historial lee este resumen (km por día de los últimos 10 días)
function guardarResumenWidget(datos) {
  if (!datos || !datos.paseos) return
  const desde = isoDia(new Date(Date.now() - 10 * 86400000)), km = {}
  for (const x of datos.paseos) {
    if (x.estado !== "ok" || x.dia < desde) continue
    const k = km[x.perro] = km[x.perro] || {}
    k[x.dia] = (k[x.dia] || 0) + x.km
  }
  guardarJSON(F_WIDGET, { generado: datos.generado, perros: datos.perros.map(p => ({ id: p.id, nombre: p.nombre, color: p.color })), km })
}

async function recopilar(tok, maxSemanas, progreso) {
  let lista = await perrosCache(tok)
  // Sin collares (por ejemplo, si te han invitado y aún no has aceptado): se mira otra vez sin la memoria, por si acaso
  if (!lista.length) { try { if (fm.fileExists(F_PERROS)) fm.remove(F_PERROS) } catch (e) {} lista = await perrosCache(tok) }
  if (!lista.length) throw new Error("En tu cuenta de Tractive no hay ningún collar todavía. Si alguien te ha invitado a ver a sus perros, acepta la invitación en la app de Tractive (Miembros de la familia) y vuelve a abrir esta app.")
  const avance = {}
  const df = new DateFormatter(); df.locale = "es_ES"; df.dateFormat = "MMMM yyyy"
  const avisar = progreso ? async (p, semana, limite) => {
    avance[p.id] = Math.min(1, (Date.now() - semana.getTime()) / Math.max(1, Date.now() - limite))
    const f = lista.reduce((a, x) => a + (avance[x.id] || 0), 0) / lista.length
    await progreso("Descargando " + p.nombre + ": " + df.string(semana) + "…", f)
  } : null
  // Choco y Moa a la vez
  const res = await Promise.all(lista.map(perro => historialPerro(tok, perro, maxSemanas, avisar)))
  if (progreso) await progreso("Calculando paseos…", 1)

  let primero = Date.now()
  const paseos = []
  for (const r of res) {
    paseos.push(...r.paseos)
    if (r.t0 != null && r.t0 * 1000 < primero) primero = r.t0 * 1000
  }
  paseos.sort((a, b) => a.inicio - b.inicio)

  // Lista de días desde el primer dato hasta hoy
  const dias = []
  const d = new Date(primero); d.setHours(0, 0, 0, 0)
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
  while (d <= hoy) { dias.push(isoDia(d)); d.setDate(d.getDate() + 1) }
  const reciente = dias[Math.max(0, dias.length - 30)]
  pausaSiDirecto()
  try { await marcarCarreteras(paseos, sinPantalla() ? 2 : (maxSemanas ? 4 : 25), progreso) } catch (e) {}
  pausaSiDirecto()
  try { aplicarEdic({ paseos }) } catch (e) {}
  try { cerebro(paseos) } catch (e) {}
  let salud = { dias: {} }
  try { salud = await saludPerros(tok, lista) } catch (e) { salud = leerJSON(F_SALUD, { dias: {} }) }
  const datos0 = aligerar(aplicarCorr({ generado: Date.now(), version: VERSION_ANALISIS, ajustes: AJUSTES, perros: lista, dias, paseos, salud: salud.dias || {}, saludMed: salud.med || {}, saludCrudo: saludCrudo(lista), lugares: LUGARES }, leerCorr()))
  const datos = datos0
  try { datos.tendencias = tendencias(datos) } catch (e) { datos.tendencias = [] }
  if (!maxSemanas) { guardarJSON(F_ULTIMO, datos); guardarResumenWidget(datos) }
  return datos
}

// Cuántas semanas hay que repasar: las que faltan desde la última vez (como mínimo las 3 últimas, que pueden haber cambiado)
function semanasPendientes(g) {
  if (!g || !g.generado) return 0
  const desde = lunes(new Date(g.generado)).getTime()
  return Math.max(AJUSTES.semanasRapidas, Math.ceil((lunes(new Date()).getTime() - desde) / (7 * 86400000)) + 1)
}
// Actualización rápida: baja solo las últimas semanas y las junta con el historial ya guardado
async function fusionar(viejo, nuevo, progreso, maxCar, semanas) {
  const l = lunes(new Date()); l.setDate(l.getDate() - 7 * ((semanas || AJUSTES.semanasRapidas) - 1))
  const corte = isoDia(l)
  const paseos = viejo.paseos.filter(p => p.dia < corte).concat(nuevo.paseos.filter(p => p.dia >= corte))
  paseos.sort((a, b) => a.inicio - b.inicio)
  const dias = []
  const d = new Date(viejo.dias[0] + "T00:00:00")
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0)
  while (d <= hoy) { dias.push(isoDia(d)); d.setDate(d.getDate() + 1) }
  // Lo que quedó sin comprobar contra autovías y nacionales (faltaba bajar esa zona) se mira ahora
  pausaSiDirecto()
  try { await marcarCarreteras(paseos, maxCar == null ? 4 : maxCar, progreso) } catch (e) {}
  pausaSiDirecto()
  try { aplicarEdic({ paseos }) } catch (e) {}
  try { cerebro(paseos) } catch (e) {}
  const datos = aligerar(aplicarCorr({ ...nuevo, perros: nuevo.perros.length ? nuevo.perros : viejo.perros, dias, paseos }, leerCorr()))
  try { datos.tendencias = tendencias(datos) } catch (e) { datos.tendencias = [] }
  guardarJSON(F_ULTIMO, datos)
  guardarResumenWidget(datos)
  return datos
}

async function recopilarConReintento(maxSemanas, progreso, forzar) {
  const b = forzar ? 0 : bloqueado()
  if (b) { const e = new Error("Tractive pide esperar"); e.limite = true; e.hasta = b; throw e }
  try {
    let tok = await login()
    let datos
    try {
      datos = await recopilar(tok, maxSemanas, progreso)
    } catch (e) {
      if (!e.auth) throw e
      Keychain.remove(KC + "token")
      tok = await login()
      datos = await recopilar(tok, maxSemanas, progreso)
    }
    anotarExito()
    return datos
  } catch (e) {
    if (e.limite) e.hasta = anotarLimite(e)
    throw e
  }
}

// ------------------------- MAPAS SIN COBERTURA -------------------------
// Se bajan al iPhone los trozos de mapa (teselas) de una zona: mapa normal, satélite y oscuro, del zoom 13 al 17.
// El panel los busca primero aquí (carpeta tractive_km/teselas) y, si no están, en internet.
const F_ZONAS = fm.joinPath(DIR, "zonas_mapa.json")
const CAPAS_OFF = [["World_Street_Map", 17], ["World_Imagery", 17], ["Canvas/World_Dark_Gray_Base", 16]]
function teselasDe(b, zMin, zMax) {
  const t = [], lon2x = (lon, z) => Math.floor((lon + 180) / 360 * Math.pow(2, z))
  const lat2y = (lat, z) => { const r = lat * Math.PI / 180; return Math.floor((1 - Math.log(Math.tan(r) + 1 / Math.cos(r)) / Math.PI) / 2 * Math.pow(2, z)) }
  for (let z = zMin; z <= zMax; z++) {
    const x0 = lon2x(b[1], z), x1 = lon2x(b[3], z), y0 = lat2y(b[2], z), y1 = lat2y(b[0], z)
    for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) t.push([z, x, y])
  }
  return t
}
async function bajarZona(m, js) {
  const dir0 = fm.joinPath(DIR, "teselas"); if (!fm.fileExists(dir0)) fm.createDirectory(dir0, true)
  const lista = []
  for (const [capa, zMax] of CAPAS_OFF) {
    const clave = capa.replace(/[^A-Za-z0-9]/g, "_"), d = fm.joinPath(dir0, clave)
    if (!fm.fileExists(d)) fm.createDirectory(d, true)
    for (const [z, x, y] of teselasDe(m.b, 13, zMax)) lista.push({ url: "https://server.arcgisonline.com/ArcGIS/rest/services/" + capa + "/MapServer/tile/" + z + "/" + y + "/" + x, f: fm.joinPath(d, z + "_" + x + "_" + y + ".jpg") })
  }
  if (lista.length > 6000) { await js("progZona(" + JSON.stringify("Zona demasiado grande (" + lista.length + " trozos). Acerca más el mapa.") + ")"); return }
  let n = 0, kb = 0, fallos = 0
  for (const it of lista) {
    if (CANCELADO) return
    n++
    if (fm.fileExists(it.f)) { kb += fm.fileSize(it.f); continue }
    try {
      const r = new Request(it.url); r.timeoutInterval = 20
      const d = await r.load()
      if (d && r.response && r.response.statusCode === 200) { fm.write(it.f, d); kb += fm.fileSize(it.f) } else fallos++
    } catch (e) { fallos++ }
    if (n % 15 === 0) { await js("progZona(" + JSON.stringify("Bajando «" + m.nombre + "»: " + Math.round(n / lista.length * 100) + " % (" + n + " de " + lista.length + ")") + ")"); await esperar(150) }
  }
  const Z = (leerJSON(F_ZONAS, []) || []).filter(z => z.nombre !== m.nombre)
  Z.push({ nombre: m.nombre, b: m.b, n: lista.length, kb: Math.round(kb), t: Date.now() })
  guardarJSON(F_ZONAS, Z)
  await js("progZona(" + JSON.stringify("✅ «" + m.nombre + "» lista para usar sin cobertura" + (fallos ? " (" + fallos + " trozos no se pudieron bajar: vuelve a pulsar para completarla)" : "")) + ")")
  await js("ponerZonas(" + JSON.stringify(Z) + ")")
}
function quitarZona(i) {
  const Z = leerJSON(F_ZONAS, []) || [], z = Z[i]; if (!z) return Z
  Z.splice(i, 1)
  // Se borran los trozos que no usa ninguna otra zona
  const usados = new Set()
  for (const o of Z) for (const [capa, zMax] of CAPAS_OFF) for (const [zz, x, y] of teselasDe(o.b, 13, zMax)) usados.add(capa.replace(/[^A-Za-z0-9]/g, "_") + "/" + zz + "_" + x + "_" + y)
  for (const [capa, zMax] of CAPAS_OFF) { const clave = capa.replace(/[^A-Za-z0-9]/g, "_"); for (const [zz, x, y] of teselasDe(z.b, 13, zMax)) { const k = clave + "/" + zz + "_" + x + "_" + y; if (!usados.has(k)) { const f = fm.joinPath(fm.joinPath(fm.joinPath(DIR, "teselas"), clave), zz + "_" + x + "_" + y + ".jpg"); try { if (fm.fileExists(f)) fm.remove(f) } catch (e) {} } } }
  guardarJSON(F_ZONAS, Z)
  return Z
}

// ------------------------- PASEO EN DIRECTO COMPARTIDO CON LA FAMILIA -------------------------
// Durante el paseo se deja en la carpeta compartida de iCloud (la de Más › Familia) dónde vais y cuánto lleváis.
// En el móvil de la otra persona, la app lo lee y lo enseña («David está paseando con Choco y Moa…»).
function archivoDirecto() { const d = carpetaComp(); return d ? FileManager.iCloud().joinPath(d, "paseo_en_directo.json") : null }
function escribirDirecto(o) { try { const f = archivoDirecto(); if (f) FileManager.iCloud().writeString(f, JSON.stringify(o)) } catch (e) {} }
async function leerDirectoOtro() {
  try {
    const f = archivoDirecto(); if (!f) return null
    const fi = FileManager.iCloud(); if (!fi.fileExists(f)) return null
    await Promise.race([fi.downloadFileFromiCloud(f), esperar(5000)])
    const o = JSON.parse(fi.readString(f)), u = leerUsr()
    if (!o || o.fin || !o.t || Date.now() - o.t > 4 * 60000) return null
    if (u.yoNombre && o.por === u.yoNombre) return null
    return o
  } catch (e) { return null }
}

// ------------------------- SIRI: «¿DÓNDE ESTÁN LOS PERROS?» -------------------------
function rumboTxt(a, b) {
  const y = Math.sin((b[1] - a[1]) * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180), x = Math.cos(a[0] * Math.PI / 180) * Math.sin(b[0] * Math.PI / 180) - Math.sin(a[0] * Math.PI / 180) * Math.cos(b[0] * Math.PI / 180) * Math.cos((b[1] - a[1]) * Math.PI / 180)
  const g = (Math.atan2(y, x) * 180 / Math.PI + 360) % 360
  return ["al norte", "al noreste", "al este", "al sureste", "al sur", "al suroeste", "al oeste", "al noroeste"][Math.round(g / 45) % 8]
}
async function siriDonde() {
  const tk = await login(), lista = await perrosCache(tk), col = await estadoCollares(tk, lista)
  let yo = null
  try { Location.setAccuracyToHundredMeters(); const l = await Promise.race([Location.current(), esperar(6000).then(() => null)]); if (l) yo = [l.latitude, l.longitude] } catch (e) {}
  const nom = p => p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase(), frases = []
  for (const p of lista) {
    const c = col.find(x => x.id === p.id) || {}
    if (c.ahorro) { frases.push(nom(p) + " está en casa"); continue }
    if (!c.pos) { frases.push("No sé dónde está " + nom(p)); continue }
    const min = Math.round((Date.now() / 1000 - c.pos.t) / 60), hace = min < 2 ? "ahora mismo" : "hace " + (min < 60 ? min + " minutos" : Math.round(min / 60) + " horas")
    if (yo) { const d = distanciaKm(yo, [c.pos.lat, c.pos.lon]) * 1000; frases.push(nom(p) + (d < 30 ? " está contigo" : " está a " + (d < 1000 ? Math.round(d / 10) * 10 + " metros" : (d / 1000).toFixed(1).replace(".", ",") + " kilómetros") + " " + rumboTxt(yo, [c.pos.lat, c.pos.lon])) + ", " + hace) }
    else frases.push(nom(p) + " tiene posición de " + hace)
    if (c.bateria != null && c.bateria <= 20) frases[frases.length - 1] += ". Le queda poca batería, un " + c.bateria + " por ciento"
  }
  return frases.join(". ") + "."
}

// ------------------------- ZONA DIBUJADA: SOLO LO QUE PASA DENTRO -------------------------
// Para cada registro se cogen sus puntos reales (con su hora) y se suma solo lo que va por dentro del polígono:
// distancia, tiempo, rato en marcha y velocidad punta. Un tramo que entra o sale cuenta a medias.
async function statsZona(poly, claves, paseos, tok) {
  const porClave = {}; for (const x of paseos || []) porClave[x.perro + "|" + x.inicio] = x
  const memo = {}, res = {}; let red = 0
  const leerSemana = async (perro, ini) => {
    const nombre = perro + "_s_" + isoDia(lunes(new Date(ini * 1000))) + ".json"
    if (nombre in memo) return memo[nombre]
    const f = fm.joinPath(DIR, nombre)
    if (!fm.fileExists(f)) await traerDeICloud(nombre)
    try { memo[nombre] = fm.fileExists(f) ? JSON.parse(fm.readString(f)) : null } catch (e) { memo[nombre] = null }
    return memo[nombre]
  }
  let n = 0
  for (const k of claves) {
    const x = porClave[k]; if (!x) continue
    let pts = null
    const sem = await leerSemana(x.perro, x.inicio)
    if (sem) pts = sem.filter(q => q[0] >= x.inicio - 30 && q[0] <= x.fin + 30).map(q => [q[0], q[1], q[2]])
    else if (tok && red < 8 && !bloqueado()) { try { red++; pts = (await posiciones(tok, x.perro, (x.inicio - 30) * 1000, (x.fin + 30) * 1000)).filter(puntoValido).sort((a, b) => a.time - b.time).map(q => [q.time, q.latlong[0], q.latlong[1]]) } catch (e) { if (e.limite) break } }
    if (!pts || pts.length < 2) { res[k] = { sin: 1 }; continue }
    let km = 0, t = 0, mov = 0, vmax = 0, dentro = 0
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i], ia = enPoli([a[1], a[2]], poly), ib = enPoli([b[1], b[2]], poly)
      if (!ia && !ib) continue
      const f = ia && ib ? 1 : 0.5, d = distanciaKm([a[1], a[2]], [b[1], b[2]]), dt = b[0] - a[0]
      if (dt <= 0 || dt > 900) continue
      const v = d / (dt / 3600)
      if (v > 45) continue // salto del GPS
      t += dt * f; dentro++
      if (d * 1000 >= 6) { km += d * f; if (v >= 1.5) mov += Math.min(dt, 300) * f }
      if (dt >= 5 && f === 1) vmax = Math.max(vmax, v)
    }
    res[k] = { km: +km.toFixed(3), t: Math.round(t), mov: Math.round(mov), vmax: +vmax.toFixed(1), n: dentro }
    if (++n % 10 === 0) await respirar()
  }
  return res
}

// ------------------------- PUNTOS DE UN PASEO (con su hora real) -------------------------
// Primero de lo guardado en el iPhone (o en iCloud); si es de esta semana, se pide a Tractive (si se puede)
async function puntosPaseo(x, tok, permitirRed) {
  const l0 = lunes(new Date(x.inicio * 1000)), nombre = x.perro + "_s_" + isoDia(l0) + ".json", f = fm.joinPath(DIR, nombre)
  if (!fm.fileExists(f)) await traerDeICloud(nombre)
  const de = x.inicio - 60, a = x.fin + 60
  if (fm.fileExists(f)) {
    try { return { red: false, l: JSON.parse(fm.readString(f)).filter(q => q[0] >= de && q[0] <= a).map(q => [q[0], q[1], q[2]]) } } catch (e) {}
  }
  if (!permitirRed || !tok || bloqueado()) return null
  const pts = (await posiciones(tok, x.perro, de * 1000, a * 1000)).filter(puntoValido).sort((p, q) => p.time - q.time)
  return { red: true, l: pts.map(q => [q.time, q.latlong[0], q.latlong[1]]) }
}

// ------------------------- TRAMOS (como los segmentos de Strava) -------------------------
// Un tramo es un trozo entre dos puntos (A y B) que tú marcas en el mapa. Cada vez que un perro pasa por A y luego por B
// se apunta su tiempo. Si A y B están juntos (una vuelta entera), tiene que alejarse antes de volver.
const F_TRAMOS = fm.joinPath(DIR, "tramos.json")
function cruzarTramo(pts, tr) {
  const R = 0.03, dAB = distanciaKm(tr.a, tr.b), circular = dAB < 0.05, out = []
  const dA = q => distanciaKm([q[1], q[2]], tr.a), dB = q => distanciaKm([q[1], q[2]], tr.b)
  let i = 0
  while (i < pts.length) {
    let ia = -1
    for (; i < pts.length; i++) if (dA(pts[i]) <= R) { ia = i; break }
    if (ia < 0) break
    while (ia + 1 < pts.length && dA(pts[ia + 1]) < dA(pts[ia])) ia++
    let ib = -1, salio = false
    for (let j = ia + 1; j < pts.length; j++) {
      if (pts[j][0] - pts[ia][0] > 3 * 3600) break
      if (dA(pts[j]) > 0.1) salio = true
      if (!circular && dA(pts[j]) <= R && dB(pts[j]) > R) ia = j // si vuelve a pasar por A antes de llegar a B, cuenta desde la última vez
      if (dB(pts[j]) <= R && (!circular || salio)) { ib = j; break }
    }
    if (ib < 0) { i = ia + 1; continue }
    while (ib + 1 < pts.length && dB(pts[ib + 1]) < dB(pts[ib]) && (!circular || dA(pts[ib + 1]) <= R)) ib++
    let km = 0, vmax = 0
    for (let k = ia + 1; k <= ib; k++) {
      const d = distanciaKm([pts[k - 1][1], pts[k - 1][2]], [pts[k][1], pts[k][2]]), dt = pts[k][0] - pts[k - 1][0]
      km += d; if (dt >= 5) vmax = Math.max(vmax, d / (dt / 3600))
    }
    const t = pts[ib][0] - pts[ia][0], ref = circular ? 0.2 : dAB
    if (t > 0 && km >= ref * 0.8 && km <= Math.max(ref * 4, ref + 2) && km / (t / 3600) <= 40) out.push({ ini: pts[ia][0], t, km: +km.toFixed(3), vmax: +Math.min(vmax, 40).toFixed(1) })
    i = ib + 1
  }
  return out
}
async function calcTramos(datos, tok, maxRed) {
  const tramos = (leerUsr().tramos || []).filter(t => t && t.a && t.b)
  const R = leerJSON(F_TRAMOS, {}) || {}
  for (const k of Object.keys(R)) if (!tramos.some(t => t.id === k)) delete R[k]
  if (!tramos.length || !datos || !datos.paseos) { guardarJSON(F_TRAMOS, R); return false }
  let red = 0, cambio = false, n = 0
  const cerca = (q, p) => Math.abs(q[0] - p[0]) < 0.0012 && Math.abs(q[1] - p[1]) < 0.0016
  for (const tr of tramos) {
    const firma = tr.a.join(",") + "|" + tr.b.join(",")
    let c = R[tr.id]
    if (!c || c.firma !== firma) { c = R[tr.id] = { firma, hechos: {}, l: [] }; cambio = true }
    for (const x of datos.paseos) {
      if (x.estado !== "ok" || !x.ruta || x.ruta.length < 2) continue
      const k = x.perro + "|" + x.inicio
      if (c.hechos[k]) continue
      const acabado = x.fin * 1000 < Date.now() - 30 * 60000
      let nA = false, nB = false
      for (const q of x.ruta) { if (!nA && cerca(q, tr.a)) nA = true; if (!nB && cerca(q, tr.b)) nB = true; if (nA && nB) break }
      if (!nA || !nB) { if (acabado) c.hechos[k] = 1; continue }
      const r = await puntosPaseo(x, tok, red < (maxRed || 0))
      if (!r) continue // ahora no se puede: se intenta la próxima vez
      if (r.red) red++
      c.l = c.l.filter(v => !(v.perro === x.perro && v.ini >= x.inicio - 60 && v.ini <= x.fin + 60))
      for (const v of cruzarTramo(r.l, tr)) c.l.push(Object.assign({ perro: x.perro, dia: x.dia }, v))
      if (acabado) c.hechos[k] = 1
      cambio = true
      if (++n % 10 === 0) await respirar()
    }
    c.l.sort((a, b) => a.ini - b.ini)
  }
  guardarJSON(F_TRAMOS, R)
  return cambio
}
function tramosParaPanel() { const R = leerJSON(F_TRAMOS, {}) || {}, o = {}; for (const k of Object.keys(R)) o[k] = R[k].l || []; return o }

// ------------------------- RUTAS FAVORITAS (para el resumen del domingo) -------------------------
function xyMain(q, lat0) { return [q[1] * 111320 * Math.cos(lat0 * Math.PI / 180), q[0] * 110540] }
function distSegMain(p, a, b) {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy
  let t = l2 ? ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l2 : 0; t = Math.max(0, Math.min(1, t))
  const x = a[0] + t * dx - p[0], y = a[1] + t * dy - p[1]; return Math.sqrt(x * x + y * y)
}
function esRutaMain(x, f) {
  if (!x.ruta || x.ruta.length < 2 || !f.ruta || f.ruta.length < 2 || x.km < f.km * 0.6 || x.km > f.km * 1.6) return false
  const lat0 = f.ruta[0][0], P = f.ruta.map(q => xyMain(q, lat0)), paso = Math.max(1, Math.ceil(x.ruta.length / 25))
  let n = 0, si = 0
  for (let i = 0; i < x.ruta.length; i += paso) {
    const p = xyMain(x.ruta[i], lat0); let mn = Infinity; n++
    for (let j = 1; j < P.length && mn > 40; j++) mn = Math.min(mn, distSegMain(p, P[j - 1], P[j]))
    if (mn <= 40) si++
  }
  return n > 0 && si / n >= 0.7
}
function durTxt(s) { s = Math.round(s); const m = Math.floor(s / 60), x = s % 60; return m + ":" + ("0" + x).slice(-2) }
// «En La Roda, Moa: 3 vueltas, la mejor en 12:30, 40 s mejor que su media»
function textoRutasSemana(datos, d0, d1) {
  const favs = (leerUsr().rutas || []), partes = [], nom = p => p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase()
  const tDe = x => x.mov != null ? x.mov : (x.fin - x.inicio)
  for (const f of favs) {
    const todas = datos.paseos.filter(x => x.estado === "ok" && x.dia <= d1 && esRutaMain(x, f))
    const trozos = []
    for (const p of datos.perros) {
      const esta = todas.filter(x => x.perro === p.id && x.dia >= d0), antes = todas.filter(x => x.perro === p.id && x.dia < d0).sort((a, b) => a.inicio - b.inicio).slice(-5)
      if (!esta.length) continue
      const mejor = Math.min(...esta.map(tDe))
      let t = nom(p) + " " + esta.length + (esta.length === 1 ? " vuelta" : " vueltas") + ", la mejor en " + durTxt(mejor)
      const recordAntes = todas.filter(x => x.perro === p.id && x.dia < d0).map(tDe)
      if (recordAntes.length && mejor < Math.min(...recordAntes)) t += " (¡récord!)"
      else if (antes.length >= 2) { const m = antes.map(tDe).reduce((a, b) => a + b, 0) / antes.length, d = Math.round(m - mejor); if (Math.abs(d) >= 10) t += d > 0 ? ", " + d + " s mejor que su media" : ", " + (-d) + " s peor que su media" }
      trozos.push(t)
    }
    if (trozos.length) partes.push("En " + f.nombre + ": " + trozos.join("; ") + ".")
  }
  return partes.join(" ")
}

// ------------------------- RESÚMENES -------------------------
const fmtKm = n => n.toFixed(1).replace(".", ",") + " km"

function totales(datos, nDias) {
  const dias = datos.dias.slice(-nDias)
  const hoy = isoDia(new Date())
  return datos.perros.map(p => {
    const ok = datos.paseos.filter(x => x.perro === p.id && x.estado === "ok" && dias.includes(x.dia))
    return {
      nombre: p.nombre,
      total: ok.reduce((a, x) => a + x.km, 0),
      hoy: ok.filter(x => x.dia === hoy).reduce((a, x) => a + x.km, 0),
      paseos: ok.length,
    }
  })
}

function resumenTexto(datos, nDias) {
  const titulo = nDias === 1 ? "Hoy" : "Últimos " + nDias + " días"
  return titulo + "\n" + totales(datos, nDias).map(t => t.nombre + ": " + fmtKm(t.total) + " (" + t.paseos + " paseos)").join("\n")
}

// ------------------------- WIDGET -------------------------
// Hoy y últimos 7 días de cada perro a partir del resumen del widget
function totalesWidget(res) {
  const dias = []
  for (let i = 0; i < 7; i++) dias.push(isoDia(new Date(Date.now() - i * 86400000)))
  return res.perros.map(p => {
    const k = (res.km || {})[p.id] || {}
    return { id: p.id, nombre: p.nombre, color: p.color, hoy: k[dias[0]] || 0, total: dias.reduce((a, d) => a + (k[d] || 0), 0) }
  })
}

// Widgets de la pantalla bloqueada (en línea, rectangular y redondo): km de hoy y batería de los collares
function widgetAccesorio(res, error, fam) {
  const w = new ListWidget()
  const nom = n => n.charAt(0) + n.slice(1).toLowerCase(), km = n => n.toFixed(1).replace(".", ",")
  if (error || !res) { const t = w.addText(error ? "Paseos: abre la app" : "Paseos"); t.font = Font.systemFont(12); return w }
  const tot = totalesWidget(res), bat = (leerJSON(F_ESTADO, {}) || {}).bat || {}
  if (fam === "accessoryInline") { w.addText("🐾 " + tot.map(r => nom(r.nombre) + " " + km(r.hoy)).join(" · ") + " km"); return w }
  if (fam === "accessoryCircular") {
    w.addAccessoryWidgetBackground = true
    w.addSpacer()
    const t = w.addText(km(tot.reduce((a, r) => a + r.hoy, 0))); t.font = Font.boldRoundedSystemFont(17); t.centerAlignText(); t.minimumScaleFactor = 0.6
    const k = w.addText("km 🐾"); k.font = Font.systemFont(9); k.centerAlignText()
    w.addSpacer()
    return w
  }
  const cab = w.addText("🐾 PASEOS DE HOY"); cab.font = Font.boldSystemFont(10)
  for (const r of tot) {
    const t = w.addText(nom(r.nombre) + "  " + km(r.hoy) + " km" + (bat[r.id] != null ? "   🔋" + bat[r.id] + "%" : ""))
    t.font = Font.semiboldSystemFont(13); t.minimumScaleFactor = 0.7; t.lineLimit = 1
  }
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000)
  return w
}
// Widget con la última foto que les hayas hecho y los km de hoy encima (parámetro del widget: foto)
function widgetFoto(res) {
  try {
    const u = leerUsr(); let ult = null
    for (const k of Object.keys(u.fotos || {})) for (const f of u.fotos[k]) if (!ult || f.t > ult.t) ult = f
    const ruta = ult ? fm.joinPath(fm.joinPath(DIR, "fotos"), ult.id + ".jpg") : null
    if (!ruta || !fm.fileExists(ruta)) return null
    const w = new ListWidget()
    w.backgroundImage = fm.readImage(ruta)
    w.setPadding(10, 12, 10, 12)
    w.addSpacer()
    const caja = w.addStack(); caja.layoutVertically(); caja.backgroundColor = new Color("#000000", 0.45); caja.cornerRadius = 10; caja.setPadding(6, 8, 6, 8)
    const tot = res ? totalesWidget(res) : []
    for (const r of tot) { const t = caja.addText("🐾 " + r.nombre.charAt(0) + r.nombre.slice(1).toLowerCase() + "  " + r.hoy.toFixed(1).replace(".", ",") + " km"); t.font = Font.boldSystemFont(12); t.textColor = Color.white(); t.lineLimit = 1; t.minimumScaleFactor = 0.7 }
    if (!tot.length) { const t = caja.addText("🐾 Choco y Moa"); t.font = Font.boldSystemFont(12); t.textColor = Color.white() }
    w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000)
    return w
  } catch (e) { return null }
}
function widget(res, error) {
  const fam = config.widgetFamily || ""
  if (fam.indexOf("accessory") === 0) return widgetAccesorio(res, error, fam)
  if (String(args.widgetParameter || "").toLowerCase() === "foto") { const wf = widgetFoto(res); if (wf) return wf }
  const w = new ListWidget()
  const grad = new LinearGradient()
  grad.colors = [new Color("#17211B"), new Color("#0C120E")]
  grad.locations = [0, 1]
  w.backgroundGradient = grad
  w.setPadding(14, 14, 12, 14)
  const t = w.addText("PASEOS")
  t.font = Font.heavySystemFont(11)
  t.textColor = new Color("#7FA88A")
  w.addSpacer(8)
  if (error) {
    const e = w.addText(error)
    e.font = Font.systemFont(11)
    e.textColor = new Color("#FFB3A7")
    return w
  }
  for (const r of totalesWidget(res)) {
    const fila = w.addStack()
    fila.centerAlignContent()
    const punto = fila.addText("●")
    punto.font = Font.systemFont(10)
    punto.textColor = new Color(r.color || "#FFFFFF")
    fila.addSpacer(5)
    const n = fila.addText(r.nombre)
    n.font = Font.semiboldSystemFont(13)
    n.textColor = Color.white()
    fila.addSpacer()
    const v = fila.addText(fmtKm(r.hoy))
    v.font = Font.boldRoundedSystemFont(15)
    v.textColor = Color.white()
    const s = w.addText("7 días: " + fmtKm(r.total))
    s.font = Font.systemFont(10)
    s.textColor = new Color("#9DB8A4")
    w.addSpacer(6)
  }
  w.addSpacer()
  const df = new DateFormatter(); df.dateFormat = "HH:mm"
  const pie = w.addText("Hoy · act. " + df.string(new Date(res.generado)))
  pie.font = Font.systemFont(9)
  pie.textColor = new Color("#5F7A66")
  w.refreshAfterDate = new Date(Date.now() + 30 * 60 * 1000)
  return w
}

// ------------------------- PANEL (HTML) -------------------------
const CSS_CLARO = `
.kdRes{display:flex;gap:8px;margin:2px 0 10px}.kdRes div{flex:1;background:var(--card2);border-radius:12px;padding:8px 10px}.kdRes b{display:block;font-size:18px}.kdRes span{font-size:11.5px;color:var(--sub)}
.kdF{border-top:1px solid var(--line);padding:10px 0}.kdF:first-of-type{border-top:0}
.kdT{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px}.kdT .kdE{margin-left:auto;font-size:12px;font-weight:700;padding:3px 8px;border-radius:20px}
.kdE.si{background:#E3F5F4;color:#3D724D}.kdE.no{background:#2A2F33;color:#5A5F65}
.kdP{display:flex;flex-wrap:wrap;gap:4px 12px;margin:5px 0 0 2px;font-size:13.5px}.kdP i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
.kdD{font-size:12.5px;color:var(--sub);margin:4px 0 0 2px;line-height:1.4}.kdW{color:#856222}
.kdB{display:flex;gap:8px;margin-top:8px}.kdB button{flex:1;border:1px solid var(--line);background:var(--card2);border-radius:10px;padding:8px 4px;font-size:13px;font-weight:600}
.kdB button.r{color:#8C4C3F}.kdB button.g{color:#3D724D}
:root{--bg:#090D0B;--card:#FFFFFF;--card2:#F1F3F5;--line:#212C25;--txt:#EEF4F0;--sub:#8CA394;--dim:#5C7064;--acc:#6FD08C;--up:#6FD08C;--down:#FF8A73}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
html,body{margin:0;background:var(--bg);color:var(--txt);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",sans-serif;-webkit-font-smoothing:antialiased}
body{padding:0 16px calc(env(safe-area-inset-bottom) + 92px)}
input,textarea{-webkit-user-select:text;user-select:text;font:inherit}
.cab{position:sticky;top:0;z-index:1200;margin:0 -16px 6px;padding:calc(env(safe-area-inset-top) + 8px) 16px 4px;background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);border-bottom:1px solid var(--line)}
.cab .top{margin:0 0 10px}.cab h1{font-size:28px}
.cab .nav{margin:2px 0 6px}
button{font:inherit;color:inherit;cursor:pointer}
.top{display:flex;justify-content:space-between;align-items:flex-end;margin:4px 0 14px}
h1{font-size:32px;font-weight:800;letter-spacing:-.8px;margin:0}
.sub{color:var(--sub);font-size:13px}
.dim{color:var(--dim);font-size:12px}
.seg{display:flex;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:3px;margin-bottom:10px}
.seg button{flex:1;border:0;background:none;color:var(--sub);font-weight:600;font-size:13.5px;padding:8px 0;border-radius:9px;transition:background .2s,color .2s}
.seg button.on{background:#E3F5F4;color:var(--txt);box-shadow:0 1px 3px rgba(16,24,40,0.10)}
.nav{display:flex;align-items:center;justify-content:space-between;margin:4px 0 12px}
.nav button{width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:20px;line-height:1;color:var(--txt)}
.nav button:disabled{opacity:.25}
.nav .lbl{text-align:center;flex:1}
.nav .lbl b{display:block;font-size:17px;font-weight:700}
.nav .lbl b::first-letter{text-transform:uppercase}
.chips{display:flex;gap:8px;margin-bottom:14px;overflow-x:auto;scrollbar-width:none}
.chip{border:1px solid var(--line);background:var(--card);padding:8px 15px;border-radius:22px;font-size:14px;font-weight:600;white-space:nowrap;transition:all .2s}
.chip.on{border-color:var(--c,var(--acc));background:color-mix(in srgb,var(--c,var(--acc)) 14%,var(--card))}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:0}
.hero{background:linear-gradient(145deg,#FFFFFF,#FFFFFF);border:1px solid var(--line);border-radius:22px;padding:18px;margin-bottom:12px}
.hero .l{color:var(--sub);font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
.hero .big{font-size:52px;font-weight:800;letter-spacing:-2px;line-height:1.05;margin-top:6px}
.hero .big small{font-size:20px;color:var(--sub);font-weight:700;letter-spacing:0;margin-left:4px}
.delta{display:inline-block;font-size:12.5px;font-weight:700;padding:3px 8px;border-radius:8px;margin-top:8px}
.delta.up{background:rgba(111,208,140,.14);color:var(--up)}.delta.down{background:rgba(255,138,115,.14);color:var(--down)}.delta.eq{background:#E9EDF0;color:var(--sub)}
.reparto{margin-top:16px}
.reparto .barra{display:flex;height:10px;border-radius:5px;overflow:hidden;background:#E9EDF0}
.reparto .barra div{height:100%;transition:width .4s}
.reparto .ley{display:flex;justify-content:space-between;margin-top:8px;font-size:13px;font-weight:600}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px}
.kpi .l{color:var(--sub);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px}
.kpi .v{font-size:21px;font-weight:800;margin-top:5px;letter-spacing:-.4px;white-space:nowrap}
.kpi .v small{font-size:12px;color:var(--sub);font-weight:700;margin-left:2px}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:15px;margin-bottom:12px}
.card h2{font-size:17px;font-weight:700;margin:0 0 12px;display:flex;justify-content:space-between;align-items:center}
.card h2 .sub{font-size:12px;font-weight:600}
.chartbox{position:relative;height:210px}
.hint{color:var(--dim);font-size:11.5px;margin-top:8px;text-align:center}
#mapa{height:360px;border-radius:14px;overflow:hidden;background:#E4E9EC}
.capas{display:flex;background:var(--card2);border:1px solid var(--line);border-radius:9px;padding:2px}
.capas button{border:0;background:none;color:var(--sub);font-size:12px;font-weight:600;padding:5px 10px;border-radius:7px}
.capas button.on{background:#E3F5F4;color:var(--txt)}
.recs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.rec{background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:11px 10px;text-align:left}
.rec .i{font-size:20px}
.rec .v{font-size:17px;font-weight:800;margin-top:4px}
.rec .l{font-size:11px;color:var(--sub);font-weight:600;margin-top:2px;line-height:1.3}
.p{display:flex;align-items:center;gap:12px;padding:12px 6px;border-top:1px solid var(--line);border-radius:10px;transition:background .2s}
.p:first-child{border-top:0}
.p .av{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}
.p .m{flex:1;min-width:0}
.p .t{font-weight:700;font-size:15px}
.p .d{color:var(--sub);font-size:12px;margin-top:2px}
.p .k{font-weight:800;font-size:18px;text-align:right;white-space:nowrap}
.p .k small{display:block;color:var(--sub);font-size:11px;font-weight:600}
.p.sel{background:#F4FFF9}
.refresh{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:21px;color:var(--txt);display:flex;align-items:center;justify-content:center}
.refresh.gira{animation:g 1s linear infinite;color:var(--acc)}@keyframes g{to{transform:rotate(360deg)}}
#cuerpo{display:flex;flex-direction:column}
.volver{border:0;background:none;color:var(--acc);font-weight:700;font-size:15px;padding:2px 0 8px}
body.dia #mapa{height:52vh}
.perros{margin-bottom:12px}
.hoyHero{background:radial-gradient(420px 200px at 100% 0%,rgba(111,208,140,.18),transparent 70%),linear-gradient(145deg,#FFFFFF,#FFFFFF);border:1px solid var(--line);border-radius:22px;padding:16px 18px;margin-bottom:10px}
.hoyHero .l{color:var(--sub);font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
.hoyHero .big{font-size:56px;font-weight:800;letter-spacing:-2px;line-height:1.02;margin-top:4px}
.hoyHero .big small{font-size:20px;color:var(--sub);font-weight:700;letter-spacing:0;margin-left:4px}
.hoyHero .sub{margin-top:4px}
.pdg{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.pd .z{color:var(--sub);font-size:11.5px;margin-top:6px;font-weight:600}
.sl{margin-top:10px}.sl:first-child{margin-top:0}
.sl .n{display:flex;justify-content:space-between;align-items:baseline;font-weight:700;font-size:14px;margin-bottom:7px}
.sl .n small{color:var(--sub);font-weight:600;font-size:11.5px}
.sbar{display:flex;height:14px;border-radius:7px;overflow:hidden;background:#E9EDF0}
.sbar div{height:100%}
.sk{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}
.sk div{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:8px 8px 7px}
.sk span{display:block;font-size:10px;color:var(--sub);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sk b{display:block;font-size:15px;font-weight:800;margin-top:2px;white-space:nowrap}
.sk i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:0}
.lugBtn{border:1px solid var(--line);background:var(--card2);color:var(--txt);font-size:12px;font-weight:700;padding:6px 10px;border-radius:9px;margin-right:6px}
.lugBtn.on{background:#E3F5F4;border-color:var(--acc);color:var(--acc)}
.lugForm{background:var(--card2);border:1px solid var(--acc);border-radius:14px;padding:12px;margin-top:10px}
.lugForm input{width:100%;background:var(--bg);border:1px solid var(--line);color:var(--txt);border-radius:10px;padding:10px;font-size:15px;margin:6px 0 10px;outline:0}
.lugForm .rr{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap}.lugForm .rr button{flex:1 0 28%}
.lugForm .rr button{flex:1;border:1px solid var(--line);background:var(--bg);border-radius:9px;padding:7px 0;font-size:13px;font-weight:700;color:var(--sub)}
.lugForm .rr button.on{border-color:var(--acc);color:var(--acc)}
.lugForm .bb{display:flex;gap:8px}.lugForm .bb button{flex:1;border:0;border-radius:11px;padding:11px;font-weight:700;font-size:14px}
.ok1{background:var(--acc);color:#08130C}.no1{background:var(--card);color:var(--sub);border:1px solid var(--line)!important}
.lg{display:flex;align-items:center;gap:10px;padding:11px 2px;border-top:1px solid var(--line)}.lg:first-child{border-top:0}
.lg .m{flex:1;min-width:0}.lg .m b{display:block;font-size:14.5px}.lg .m span{font-size:12px;color:var(--sub)}
.lg button{border:1px solid var(--line);background:var(--card2);color:var(--sub);font-size:12px;font-weight:700;padding:6px 10px;border-radius:9px}
.pd{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--c);border-radius:16px;padding:12px;text-align:left;transition:background .2s}
.pd.on{background:color-mix(in srgb,var(--c) 16%,var(--card));border-color:var(--c)}
.pd .n{font-weight:700;font-size:14px}.pd .v{font-size:26px;font-weight:800;margin-top:4px;letter-spacing:-.5px}.pd .v small{font-size:13px;color:var(--sub);margin-left:3px}
.pd .d{color:var(--sub);font-size:12px;margin-top:2px}
.dl{display:flex;align-items:center;gap:10px;padding:12px 4px;border:0;border-top:1px solid var(--line);width:100%;background:none;text-align:left}
.dl:first-child{border-top:0}
.dl .f{width:70px;flex:none}.dl .f b{display:block;font-size:14px}.dl .f b::first-letter{text-transform:uppercase}.dl .f span{font-size:12px;color:var(--sub)}
.dl .bar{flex:1;height:9px;border-radius:5px;background:#F6FFFA;display:flex;overflow:hidden}
.dl .bar div{height:100%}
.dl .km{width:66px;text-align:right;font-weight:800;font-size:15px;white-space:nowrap}
.dl .km.cero{color:var(--dim);font-weight:600}
.dl .fl{color:var(--dim);font-size:18px;width:10px}
.fix{border:1px solid var(--line);background:var(--card2);color:var(--sub);font-size:12px;font-weight:600;padding:6px 10px;border-radius:9px;margin-top:7px}
.fix.undo{color:var(--acc)}
.popPaseo .leaflet-popup-content-wrapper{background:#FFFFFF;color:#15202B;border-radius:16px;border:1px solid rgba(16,24,32,.12);box-shadow:0 10px 30px rgba(16,24,40,0.16)}
.popPaseo .leaflet-popup-tip{background:#FFFFFF}
.popPaseo .leaflet-popup-content{margin:12px 14px;font-size:12.5px;line-height:1.5;color:#6F7376}
.popPaseo a.leaflet-popup-close-button{color:#4C5257;font-size:20px;padding:6px 8px 0 0}
.popP b{display:flex;align-items:center;font-size:15px;color:#15202B;margin-bottom:3px;padding-right:18px}
.popE{margin-left:8px;font-size:10.5px;font-weight:800;color:#4C5257;background:rgba(16,24,32,.07);border-radius:999px;padding:2px 8px}
.popM{color:#856222;font-size:11.5px;margin-top:5px;line-height:1.35}
.popB{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
.popB button{flex:1 1 40%;border:1px solid rgba(16,24,32,.14);background:rgba(16,24,32,.06);color:#15202B;border-radius:10px;padding:9px 6px;font-size:12px;font-weight:700;white-space:nowrap}
.popB .popDel{color:#8C4338}
.popB .popDel.seguro{background:#FF5B4D;border-color:#FF5B4D;color:#fff}
.hEd{width:22px;height:22px;border-radius:50%;background:#fff;border:4px solid;box-shadow:0 1px 6px rgba(16,24,40,0.16);transition:transform .15s}
.hEd.on{background:#F2B33D;transform:scale(1.3)}
.edKm{font-size:24px;font-weight:800;letter-spacing:-.5px;margin:8px 0 6px}.edKm small{font-size:12px;color:var(--sub);font-weight:600;margin-left:6px}
.edBtns{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}.edBtns button{flex:1 1 30%;border:1px solid var(--line2);background:var(--bg);border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;color:var(--txt);white-space:nowrap}
.pdfOv{position:fixed;inset:0;z-index:3500;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:20px}
.pdfOv.on{display:flex}
.pdfCaja{width:100%;max-width:380px;background:var(--card2);border:1px solid var(--line2);border-radius:22px;padding:20px 18px;text-align:center}
.pdfCaja b{display:block;font-size:18px;margin:6px 0 12px}
#pdfPasos{text-align:left;font-size:13px;line-height:1.5;color:var(--sub);max-height:45vh;overflow:auto}
#pdfPasos div{padding:3px 0}#pdfPasos .bien{color:#267548;font-weight:700}#pdfPasos .mal{color:#8C4338;font-weight:700}
#pdfCerrar{margin-top:14px;width:100%;border:0;border-radius:12px;padding:12px;font-weight:800;font-size:15px;background:var(--acc);color:#FFFFFF}
.slh{display:flex;align-items:center;font-weight:800;font-size:15px;margin:4px 0 10px}
.hgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.hc{position:relative;overflow:hidden;background:rgba(16,24,32,.03);border:1px solid var(--line);border-radius:14px;padding:11px 11px 10px}
.hc:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--c)}
.hc span{display:block;font-size:10.5px;font-weight:800;color:var(--dim);text-transform:uppercase;letter-spacing:.4px}
.hc b{display:block;font-size:22px;font-weight:800;letter-spacing:-.6px;margin-top:3px}
.hc b small{font-size:11px;color:var(--sub);font-weight:700;margin-left:3px;letter-spacing:0}
.hc em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:1px;line-height:1.3}
.hc.vacia b{color:var(--dim)}.hc.vacia:before{opacity:.35}
.hpie{font-size:11.5px;color:var(--sub);margin:10px 0 16px;line-height:1.45}
.tecnico{margin-top:6px;border-top:1px solid var(--line);padding-top:12px}
.tecnico summary{font-size:13px!important;color:var(--sub)}
.tl{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid var(--line);font-size:11px}
.tl span{color:var(--sub);word-break:break-all}.tl b{font-weight:700;text-align:right;word-break:break-all}
.hrow{padding:10px 0;border-top:1px solid var(--line)}.slh+.hrow{border-top:0}
.htop{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.htop span{display:flex;align-items:center;gap:7px;font-weight:700;font-size:13.5px}.htop span i{width:8px;height:8px;border-radius:2px}
.htop b{font-size:16px;font-weight:800;white-space:nowrap}.htop b small{font-size:11px;color:var(--sub);font-weight:600}
.hsvg{width:100%;height:58px;display:block;margin-top:6px}
.hmeta{font-size:11px;color:var(--dim);margin-top:2px}
.ajObj{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.ajObj label{display:block;background:rgba(16,24,32,.03);border:1px solid var(--line);border-top:3px solid var(--c);border-radius:14px;padding:10px}
.ajObj label>span{display:flex;align-items:center;font-weight:800;font-size:13.5px}
.ajObj input{width:100%;margin-top:6px;background:var(--bg);border:1px solid var(--line2);color:var(--txt);border-radius:10px;padding:9px;font-size:18px;font-weight:800;outline:0}
.ajObj small{display:block;font-size:11px;color:var(--sub);margin-top:4px}
.ajSw,.ajFila{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;border:0;border-top:1px solid var(--line);background:none;padding:12px 2px;text-align:left;color:var(--txt)}
.ajSw span,.ajFila>span{flex:1}.ajSw b,.ajFila b{display:block;font-size:14px}.ajSw em,.ajFila em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:2px}
.ajSw i{width:46px;height:28px;border-radius:999px;background:rgba(16,24,32,.12);position:relative;flex:none;transition:background .2s}
.ajSw i:after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}
.ajSw.on i{background:var(--acc)}.ajSw.on i:after{transform:translateX(18px)}
.ajHoras{display:flex;gap:6px;margin:-4px 0 6px}.ajHoras button{flex:1;border:1px solid var(--line2);background:var(--bg);color:var(--sub);border-radius:9px;padding:7px 6px;font-size:12px;font-weight:700}
.ajHoras button.on{border-color:var(--acc);color:var(--acc)}
.ajGuardar{width:100%;border:0;border-radius:12px;padding:13px;font-weight:800;font-size:15px;background:var(--acc);color:#FFFFFF}
.cpx{display:flex;align-items:center;gap:10px;padding:10px 2px;border-top:1px solid var(--line)}.cpx:first-of-type{border-top:0}
.cpx>span{font-size:22px}.cpx div{flex:1;min-width:0}.cpx b{display:block;font-size:14px}.cpx em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
.cpx i{font-style:normal;font-size:12px;font-weight:800;color:var(--sub);white-space:nowrap}.cpx.pronto i{color:#856222}.cpx.mal i{color:#8C4338}
.cf2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px}
.cf2 label{display:block;background:rgba(16,24,32,.03);border:1px solid var(--line);border-radius:14px;padding:10px;font-size:10.5px;font-weight:800;color:var(--dim);text-transform:uppercase;letter-spacing:.4px}
.cf2 b{display:block;font-size:20px;color:var(--txt);text-transform:none;letter-spacing:-.4px;margin-top:4px}.cf2 em{display:block;font-style:normal;font-size:11px;color:var(--sub);text-transform:none;letter-spacing:0;font-weight:600}
.cf2 input,.cAdd input,.cNotas{width:100%;background:var(--bg);border:1px solid var(--line2);color:var(--txt);border-radius:10px;padding:9px;font-size:15px;outline:0;color-scheme:dark;min-height:40px;-webkit-appearance:none}
.cf2 input{margin-top:4px;font-size:14px;text-transform:none}
.cAdd{display:flex;gap:6px;align-items:center;margin-top:8px}.cAdd input{flex:1;min-width:0}
.cAdd button{flex:none;border:0;border-radius:10px;padding:10px 12px;font-weight:800;font-size:13px;background:var(--acc);color:#FFFFFF;white-space:nowrap}
.cLbl{font-size:12px;color:var(--sub);font-weight:700;white-space:nowrap}
.cChips{display:flex;gap:6px;flex-wrap:wrap}.cChips button{border:1px solid var(--line2);background:rgba(16,24,32,.04);color:var(--sub);border-radius:999px;padding:6px 11px;font-size:12px;font-weight:700}
.cList{margin-top:10px}.cList>div{display:flex;align-items:center;gap:8px;padding:8px 2px;border-top:1px solid var(--line);font-size:13px}
.cList span{flex:1;min-width:0;color:var(--sub)}.cList span b{color:var(--txt)}.cList em{display:block;font-style:normal;font-size:11.5px;color:var(--dim)}
.cList>div>b{font-weight:800}.cList button{border:1px solid var(--line2);background:none;color:var(--dim);border-radius:8px;padding:4px 9px;font-size:12px;font-weight:700}
.cList button.seguro{background:#FF5B4D;border-color:#FF5B4D;color:#fff}
.cTel{flex:none;text-decoration:none;border-radius:10px;padding:10px 12px;font-weight:800;font-size:13px;background:#5AB0FF;color:#FFFFFF}
.cNotas{margin-top:8px;resize:vertical;font-size:14px;line-height:1.4}
.fix.bien{margin-left:6px;color:var(--acc)}
.cmp{font-size:13.5px}.cmpH,.cmpR{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px;align-items:center;padding:8px 2px;border-top:1px solid var(--line)}
.cmpH{border-top:0;padding-top:0}.cmpH b{text-align:right;font-size:14px}.cmpR>span{color:var(--sub);font-weight:600;display:flex;align-items:center}
.cmpR b{text-align:right;font-weight:800;white-space:nowrap}.cmpR b.gana{color:var(--c)}
#yo .cmpR{grid-template-columns:1fr auto}
.lst{position:relative;padding:10px 2px;border-top:1px solid var(--line)}.lst:first-child{border-top:0}
.lst div{display:flex;justify-content:space-between;gap:8px;position:relative;z-index:1}.lst b{font-size:14px}.lst span{font-size:12.5px;color:var(--sub);white-space:nowrap}
.lst i{display:block;height:4px;border-radius:2px;background:var(--acc);margin-top:6px;opacity:.8}
.dbar{position:relative;height:14px;border-radius:7px;background:rgba(16,24,32,.05);overflow:hidden}.dbar i{position:absolute;top:0;bottom:0}
.dtot{display:flex;flex-wrap:wrap;gap:6px 12px;margin:8px 0 6px;font-size:12px;color:var(--sub)}.dtot span{display:flex;align-items:center;gap:5px}.dtot i{width:8px;height:8px;border-radius:2px}.dtot b{color:var(--txt)}
.dlist{margin-bottom:14px}
.dmom{display:flex;align-items:center;gap:10px;width:100%;border:0;border-top:1px solid var(--line);background:none;padding:9px 2px;text-align:left;color:var(--txt)}
.dico{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:16px;flex:none}
.dmom div{flex:1;min-width:0}.dmom b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dmom span{display:block;font-size:12px;color:var(--sub);margin-top:1px}
.dnow{font-style:normal;font-size:10px;font-weight:800;color:#FFFFFF;background:var(--acc);border-radius:999px;padding:1px 7px;margin-left:4px;vertical-align:1px}
.tbars{display:flex;gap:3px;height:120px;align-items:stretch}
.tbars>div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0}
.tbars b{font-size:10.5px;font-weight:800}.tbars i{width:100%;max-width:18px;border-radius:4px 4px 2px 2px;margin:3px 0}
.tbars span{font-size:9.5px;color:var(--dim);font-weight:700}.tbars em{font-style:normal;font-size:8px;color:#32618C;height:11px;white-space:nowrap}
.tnd{display:flex;gap:9px;align-items:flex-start;padding:9px 2px;border-top:1px solid var(--line);font-size:13.5px;line-height:1.4}.tnd:first-child{border-top:0}
.tnd .dot{margin-top:6px;flex:none}.tnd.aviso div{color:#856222;font-weight:700}
.fMinis{display:flex;gap:4px;margin-top:5px;flex-wrap:wrap}.fMinis img{width:40px;height:40px;object-fit:cover;border-radius:8px;border:1px solid var(--line2)}
.fAdd{flex:none;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:rgba(16,24,32,.05);font-size:15px}
.fotoOv{position:fixed;inset:0;z-index:3600;background:rgba(0,0,0,.92);display:none;flex-direction:column;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top) + 10px) 10px calc(env(safe-area-inset-bottom) + 10px)}
.fotoOv.on{display:flex}.fotoOv img{max-width:100%;max-height:78vh;border-radius:12px;object-fit:contain}
.fotoBtns{display:flex;gap:10px;margin-top:14px;width:100%;max-width:400px}.fotoBtns button{flex:1;border:0;border-radius:12px;padding:12px;font-weight:800;font-size:15px;background:rgba(255,255,255,.12);color:#fff}
#fotoDel{color:#FF7A66}#fotoDel.seguro{background:#FF5B4D;color:#fff}
.popP .fMinis img{width:52px;height:52px}
.emBtns{display:grid;grid-template-columns:1fr 1fr;gap:8px}.emBtns button{border:1px solid var(--line2);background:rgba(16,24,32,.05);color:var(--txt);border-radius:14px;padding:13px 8px;font-weight:800;font-size:13.5px}
.emBtns .emRojo{grid-column:1 / -1;background:#FF5B4D;border-color:#FF5B4D;color:#fff;font-size:15px}
.emItem{display:flex;align-items:center;gap:10px;padding:10px 2px;border-top:1px solid var(--line)}.emItem>span{font-size:20px}
.emItem div{flex:1;min-width:0}.emItem b{display:block;font-size:14px}.emItem em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:2px}
.emItem button{flex:none;width:40px;height:40px;border-radius:12px;border:1px solid var(--line2);background:rgba(16,24,32,.06);color:var(--txt);font-size:16px;font-weight:800}
.emMapa{width:100%;margin:12px 0 4px;border:0;border-radius:12px;padding:11px;font-weight:800;background:var(--card2);color:var(--acc);border:1px solid var(--line2)}
.cPerfil{display:flex;gap:12px;align-items:center;margin-bottom:6px}.cPerfil img,.cSinFoto{width:72px;height:72px;border-radius:18px;object-fit:cover;border:1px solid var(--line2);flex:none}
.cSinFoto{display:grid;place-items:center;font-size:30px;background:rgba(16,24,32,.04)}
.cBtn2{border:1px solid var(--line2);background:rgba(16,24,32,.06);color:var(--txt);border-radius:10px;padding:9px 12px;font-weight:800;font-size:13px}
.fv{padding:10px 2px;border-top:1px solid var(--line)}.fv:first-child{border-top:0}
.fvN{width:100%;background:none;border:0;border-bottom:1px dashed var(--line2);color:var(--txt);font-weight:800;font-size:15px;padding:2px 0 4px;outline:0}
.fvD{font-size:12px;color:var(--sub);margin-top:4px}.fvB{display:flex;gap:6px;margin-top:8px}
.fvB button{flex:1;border:1px solid var(--line2);background:rgba(16,24,32,.04);color:var(--txt);border-radius:10px;padding:8px 4px;font-size:12.5px;font-weight:700}
.fvB .fvQ{color:var(--dim)}.fvB .fvQ.seguro{background:#FF5B4D;color:#fff;border-color:#FF5B4D}
.reto{display:flex;flex-direction:column;gap:6px;background:rgba(16,24,32,.03);border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:10px}
.reto b{display:block;font-size:14px}.reto span{font-size:12px;color:var(--sub)}
.reto i{display:block;height:8px;border-radius:4px;background:rgba(16,24,32,.07);overflow:hidden}.reto i em{display:block;height:100%;border-radius:4px}
.meds{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px}
.md{background:rgba(16,24,32,.04);border:1px solid var(--line);border-radius:12px;padding:8px 6px;text-align:center}
.md span{display:block;font-size:24px}.md b{display:block;font-size:11.5px;margin-top:2px}.md em{display:block;font-style:normal;font-size:10px;color:var(--sub);margin-top:1px;line-height:1.25}
.md.no{opacity:.35;filter:grayscale(1)}
body:not(.tab-directo) #vivo{display:none!important}
body.tab-directo #vivo{display:block!important;bottom:calc(env(safe-area-inset-bottom) + 62px);z-index:1300}
body.tab-directo{overflow:hidden}
body.tab-directo #vivo:not(.on) .vTop,body.tab-directo #vivo:not(.on) .vAbajo{display:none}
body.tab-directo .vAbajo{bottom:8px}
.dirInicio{position:absolute;left:8px;right:8px;bottom:8px;z-index:1001;background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--line2);border-radius:22px;padding:14px 14px 12px;display:none}
body.tab-directo #vivo:not(.on) .dirInicio{display:block}
.diTit{font-size:19px;font-weight:800;margin-bottom:6px}
.diP{display:flex;align-items:center;gap:2px;padding:5px 0;font-size:14px}.diP em{font-style:normal;color:var(--sub);font-size:12.5px;margin-left:8px}
.diInfo{font-size:12.5px;color:var(--sub);margin-top:6px}
.diAviso{font-size:13px;color:#8C653B;margin-top:8px;line-height:1.45}
.diGo{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:12px;border:0;border-radius:16px;padding:15px;font-weight:800;font-size:17px;color:#FFFFFF;background:linear-gradient(135deg,#5BE596,#2FBF6E)}
.diGo .i{width:18px;height:18px}
.diPie{font-size:11.5px;color:var(--dim);margin-top:8px;text-align:center}
.vmini{pointer-events:auto;border:1px solid var(--line2);background:rgba(255,255,255,.85);color:var(--txt);border-radius:999px;width:42px;height:42px;font-size:18px;box-shadow:0 4px 14px rgba(16,24,40,0.16)}
.vMarcas{display:none;gap:6px;pointer-events:auto;flex-wrap:wrap}.vMarcas.on{display:flex}
.vMarcas button{border:1px solid var(--line2);background:rgba(255,255,255,.9);color:var(--txt);border-radius:999px;padding:9px 12px;font-weight:700;font-size:13px}
.marcaIco{font-size:20px;line-height:28px;text-align:center;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.mkQuitar{margin-top:6px;border:0;background:#FF5A5A;color:#fff;border-radius:8px;padding:4px 10px;font-weight:700}
.tipPerro{font-weight:800}
.leaflet-tooltip.pillP{background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(16,24,32,.14);border-radius:999px;box-shadow:0 3px 10px rgba(16,24,40,0.16);color:var(--txt);padding:3px 9px 3px 7px;font-size:12px;line-height:1.25;white-space:nowrap;display:flex;align-items:center;gap:5px}
.leaflet-tooltip.pillP:before{display:none}
.pillP i{width:8px;height:8px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(16,24,32,.25)}
.pillP b{font-weight:800}.pillP span{color:#656B6E;font-weight:600}.pillP span.v{color:#457C5C;font-weight:800}.pillP span.k{color:var(--txt);font-weight:700;padding-left:6px;border-left:1px solid rgba(16,24,32,.2)}
.tabbar button.vivoOn{color:#FF5A5A}.tabbar button.vivoOn .i{animation:latido 1.4s infinite}
@keyframes latido{50%{transform:scale(1.18)}}
.vCompacto{display:none;flex-direction:column;gap:2px;margin:2px 0 4px}
#vivo:not(.det) .vCompacto{display:flex}
#vivo:not(.det) .vgrid,#vivo:not(.det) .gps,#vivo:not(.det) .vtx,#vivo:not(.det) #vYo{display:none}
.vcYo{opacity:.85}.vcYo .vcKm,.vcYo .vcV{font-size:16px}
.vcP{display:grid;grid-template-columns:14px 1fr auto auto auto;align-items:center;gap:8px;padding:6px 2px;border-bottom:1px solid var(--line)}
.vcP:last-child{border-bottom:0}
.vcDot{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.85)}
.vcN{font-size:14px;min-width:0}.vcN b{display:block}.vcN em{display:block;font-style:normal;font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vcBs{display:flex;gap:5px}.vcB{width:36px;height:36px;border-radius:50%;border:1px solid var(--line2);background:rgba(16,24,32,.06);font-size:16px;padding:0}
.vcB.on{background:#F2B33D;border-color:#F2B33D;box-shadow:0 0 12px rgba(242,179,61,.6)}.vcKm,.vcV{font-size:19px;font-weight:800;letter-spacing:-.4px;text-align:right}
.vcKm small,.vcV small{font-size:11px;font-weight:700;color:var(--sub)}
.vcA{font-size:11.5px;color:var(--sub);text-align:right;white-space:nowrap}
.vDet{display:block;width:100%;border:0;background:none;color:var(--acc,#5BE596);font-weight:700;font-size:13px;padding:6px 0 2px}
.vHoja .vp .km{display:flex;align-items:baseline;gap:4px}
.vEst{margin-left:auto;align-self:center;font-size:10.5px;font-weight:800;color:#FFFFFF;border-radius:999px;padding:2px 8px;letter-spacing:.2px}
.vs{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:6px}
.vc{background:rgba(16,24,32,.045);border-radius:10px;padding:5px 7px}
.vc span{display:block;font-size:9.5px;color:var(--sub);font-weight:700;text-transform:uppercase;letter-spacing:.3px}
.vc b{font-size:17px;font-weight:800;letter-spacing:-.3px}.vc.big b{font-size:20px;color:var(--txt)}
.vc small{display:block;font-size:9.5px;color:var(--dim)}
.vRumbo{font-size:12px;color:var(--sub);margin-top:6px;display:flex;align-items:center;gap:6px}
.vFle{display:inline-block;font-size:11px;line-height:1;color:var(--txt);font-style:normal;margin-right:3px}
.vSpark{margin-top:6px}.vSpark span{display:block;font-size:9.5px;color:var(--sub);font-weight:700;text-transform:uppercase;letter-spacing:.3px}
.vSpark em{font-style:normal;font-size:11px;color:var(--dim)}.vSpark svg{width:100%;height:30px;display:block}
.vTiempo{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--sub);padding:2px 2px 6px}.vTiempo b{color:var(--txt);font-size:15px}
.vTiempo span{display:inline-flex;align-items:center;gap:3px}
#vivo.mini .vsx,#vivo.mini .vtx{display:none}
#vivo.mini .vs{grid-template-columns:1fr 1fr}
.pinF{position:absolute;inset:-11px;pointer-events:none}
.pinF:before{content:"";position:absolute;left:50%;top:0;margin-left:-5px;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:8px solid #fff;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}
.velTip{font-weight:800;font-size:12px;padding:2px 7px}
.leaflet-control-scale{margin-top:calc(env(safe-area-inset-top) + 92px)!important}
.vDiag{display:none;font-size:11px;line-height:1.5;color:var(--sub);background:rgba(16,24,32,.04);border-radius:10px;padding:8px 10px;margin-top:8px}
#vivo.det .vDiag{display:block}
.hEd.ini{background:#FF5A5A!important;border-color:#fff!important;transform:scale(1.25)}
.edElegir{display:flex;align-items:center;gap:6px;width:100%;text-align:left;border:1px solid var(--line2);background:rgba(16,24,32,.04);color:var(--txt);border-radius:12px;padding:10px 12px;margin-bottom:6px;font-size:14px}
.edElegir em{font-style:normal;color:#5A5F65}
.edCoche{background:#FF5A5A!important;color:#fff!important;border-color:#FF5A5A!important}
body:not(.tab-llamar) #tabLuz{display:none!important}
body:not(.tab-descanso):not(.tab-cartilla) #saludSeg{display:none!important}
.seg{display:flex;background:rgba(16,24,32,.05);border:1px solid var(--line);border-radius:12px;padding:3px;margin:8px 0 4px}
.seg button{flex:1;border:0;background:none;color:var(--sub);font-weight:800;font-size:14px;padding:9px 0;border-radius:9px}
.seg button.on{background:var(--card2);color:var(--txt);box-shadow:0 1px 6px rgba(16,24,40,0.12)}
#tabLuz{padding-top:12px}
.lzTodos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 14px}
.lzFila3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.lzFila3 .lzB{min-height:84px;padding:12px 4px;font-size:14px}.lzFila3 .lzB span{font-size:26px}
.lzB[disabled]{opacity:.35}
.llEsc{display:block;width:100%;border:0;border-radius:18px;padding:16px;margin-bottom:14px;background:linear-gradient(135deg,#FF5A5A,#D93636);color:#fff;font-weight:900;font-size:19px;text-align:center;box-shadow:0 10px 30px -10px rgba(255,90,90,.7)}
.llEsc small{display:block;font-size:12px;font-weight:600;opacity:.9;margin-top:3px}
div.llEsc b{display:block;margin-bottom:10px}.llEscB{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.llEscB button{border:0;border-radius:12px;padding:12px 16px;font-weight:800;font-size:15px;background:#fff;color:#7A1010;display:flex;align-items:center}
.llEscNo{margin-top:10px;border:0;background:none;color:var(--txt);font-weight:700;text-decoration:underline}
.llDir{display:flex;align-items:center;gap:14px;margin:2px 0 12px}
.llFle{width:56px;height:56px;border-radius:50%;background:rgba(16,24,32,.06);border:2px solid var(--c);display:grid;place-items:center;font-size:26px;color:var(--c);flex:none;transition:transform .3s ease-out}
.llDir b{display:block;font-size:24px;letter-spacing:-.5px}.llDir b.llSin{font-size:16px;letter-spacing:0}.llDir em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
.lzFila{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.lzB{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line2);background:rgba(16,24,32,.05);color:var(--txt);border-radius:18px;padding:18px 8px;font-weight:800;font-size:15px;min-height:96px}
.lzB span{font-size:30px;line-height:1}
.lzBig{min-height:120px;font-size:16px;background:rgba(16,24,32,.07)}
.lzB.on{background:#F2B33D;border-color:#F2B33D;color:#1A1200;box-shadow:0 0 24px rgba(242,179,61,.55)}
.lzB.pit.on{background:#FF7A66;border-color:#FF7A66;color:#1F0703;box-shadow:0 0 24px rgba(255,122,102,.55)}
.lzP h2 .sub{font-size:12px}
.tabbar button{font-size:9.5px!important;min-width:0}.tabbar button .i{width:21px!important;height:21px!important}
.card > h2{cursor:pointer;-webkit-user-select:none;user-select:none}
.card[id] > h2:after{content:"▾";margin-left:8px;font-size:12px;color:var(--dim);transition:transform .2s}
#mapaCard > h2:after{content:none}
.card.pleg > *:not(h2){display:none!important}
.card.pleg > h2{margin-bottom:0}
.card.pleg > h2:after{transform:rotate(-90deg)}
.tarea{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line)}.tarea:first-child{border-top:0}
.tarea b{display:block;font-size:15px}.tarea em{display:block;font-style:normal;font-size:11.5px;color:var(--sub)}.tarea>div{flex:1}
.tarea.ok b{color:var(--sub);text-decoration:line-through}
.tCheck{width:34px;height:34px;border-radius:50%;border:2px solid var(--line2);background:none;color:#FFFFFF;font-weight:900;font-size:17px;flex:none}
.tarea.ok .tCheck{background:#46D483;border-color:#46D483}.tCheck[disabled]{opacity:1}
.tQuitar{border:0;background:none;color:#8C4338;font-size:18px}
.tNueva{display:grid;grid-template-columns:1fr 70px auto;gap:6px;margin-top:8px}.tNueva input{background:rgba(16,24,32,.05);border:1px solid var(--line2);border-radius:10px;color:var(--txt);padding:8px;font-size:14px}
.tNueva button,.tEditar{border:1px solid var(--line2);background:rgba(16,24,32,.05);color:var(--txt);border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px}
.tEditar{display:block;margin:10px auto 0;background:none;border:0;color:var(--sub)}
.qn{margin-bottom:10px}.qnT{display:flex;justify-content:space-between;gap:8px;font-size:14px}.qnT span{color:var(--sub);font-size:12px}
.qnB{height:8px;border-radius:4px;background:rgba(16,24,32,.06);margin-top:4px;overflow:hidden}.qnB i{display:block;height:100%;background:var(--acc,#5BE596);border-radius:4px}
.popQ{margin-top:8px;font-size:12px;color:var(--sub);display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.popQ button{border:1px solid rgba(16,24,32,.2);background:rgba(16,24,32,.06);color:var(--txt);border-radius:8px;padding:4px 9px;font-weight:700;font-size:12px}.popQ button.on{background:#46D483;color:#FFFFFF;border-color:#46D483}
.famF{display:block!important}.famF label{display:block;margin-bottom:10px}.famF label span{display:block;font-size:13px;font-weight:700;color:var(--sub);margin-bottom:4px}
.famF input[type=text]{width:100%;font-size:16px!important;font-weight:600!important;padding:11px 12px!important;border-radius:12px;border:1px solid var(--line2);background:rgba(16,24,32,.05);color:var(--txt)}
.famF small{display:block;font-size:11px;color:var(--dim);margin-top:3px}
.cSen{display:block;margin-top:2px}
.sg,.m .sg,.vcN .sg,em .sg{display:inline-flex!important;align-items:center;white-space:nowrap}
.sg span,.m .sg span,.m .sgB{display:inline-flex!important}
.sg b{display:inline!important}
.famPasos b,.famPasos li b{display:inline!important;margin:0!important}
.famBloque{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}.famBloque b{display:block;margin-bottom:4px}.famBloque .emMapa{margin-top:8px}
.famPasos{margin:8px 0 0;padding-left:20px;font-size:12.5px;color:var(--sub);line-height:1.5}
#saludoCard{background:linear-gradient(135deg,rgba(91,229,150,.12),rgba(59,130,246,.10))}
.saludoT{font-size:15px;line-height:1.55}
.tpL{font-size:13.5px;line-height:1.5;margin-bottom:8px}.tpP{font-size:13px;padding:5px 0;border-top:1px solid var(--line)}
.smF{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:13.5px}.smF:first-child{border-top:0}.smF b{min-width:64px}
.wrapGo{display:block;width:100%;border:0;border-radius:16px;padding:16px;font-weight:900;font-size:17px;color:#fff;background:linear-gradient(135deg,#E5484D,#7C3AED 55%,#3B82F6)}
.llEnv{display:block;width:100%;margin-top:8px;border:1px solid var(--line2);background:rgba(16,24,32,.04);color:var(--txt);border-radius:12px;padding:10px;font-weight:700;font-size:13.5px}
.wrap{position:fixed;inset:0;z-index:4000;display:none;background:#0B0B12}.wrap.on{display:block}
.wrapBar{position:absolute;top:calc(env(safe-area-inset-top) + 10px);left:12px;right:12px;display:flex;gap:4px;z-index:2}.wrapBar i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.25)}.wrapBar i.on{background:#fff}
.wrapX{position:absolute;top:calc(env(safe-area-inset-top) + 22px);right:12px;z-index:3;border:0;background:rgba(255,255,255,.12);color:#fff;width:36px;height:36px;border-radius:50%;font-size:16px}
.wrapS{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:70px 26px;text-align:center;color:#fff}
.wrapS.c0{background:linear-gradient(160deg,#3B1D60,#E5484D)}.wrapS.c1{background:linear-gradient(160deg,#0E3B5C,#3B82F6)}.wrapS.c2{background:linear-gradient(160deg,#103B2A,#2FBF6E)}.wrapS.c3{background:linear-gradient(160deg,#4A2A05,#F2A65A)}
.wsIn{width:100%;max-width:420px;animation:wsEnt .45s ease-out}@keyframes wsEnt{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.wsBig{font-size:64px;font-weight:900;letter-spacing:-2px;line-height:1.05;margin:10px 0}
.wsDot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:7px;border:2px solid #fff;vertical-align:-1px}
.wsT{font-size:20px;font-weight:800;opacity:.92}.wsL{font-size:17px;font-weight:700;margin-top:8px}.wsS{font-size:14px;opacity:.8;margin-top:16px}
.wsC{background:rgba(0,0,0,.22);border-left:4px solid;border-radius:14px;padding:12px 14px;margin-top:12px;text-align:left}.wsC b{display:block;font-size:18px;margin-bottom:4px}.wsC span{display:block;font-size:14px;margin-top:3px}
.wsBars{display:flex;align-items:flex-end;gap:4px;height:90px;margin-top:16px}.wsBars i{flex:1;background:rgba(255,255,255,.35);border-radius:3px 3px 0 0}.wsBars i.on{background:#fff}
.wrapComp{margin-top:22px;border:0;border-radius:14px;padding:14px 18px;font-weight:800;font-size:16px;background:#fff;color:#111}
.wrapNav{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 14px);left:0;right:0;display:flex;justify-content:space-between;padding:0 16px;z-index:2}.wrapNav button{border:0;background:rgba(255,255,255,.15);color:#fff;width:44px;height:44px;border-radius:50%;font-size:24px}
.ajSec{font-size:12px;font-weight:800;color:var(--sub);text-transform:uppercase;letter-spacing:.5px;margin:18px 0 6px;padding-top:12px;border-top:1px solid var(--line)}
.hA{padding:8px 0;border-top:1px solid var(--line)}.hA:first-child{border-top:0}.hA em{display:block;font-style:normal;font-size:11px;color:var(--dim)}.hA b{display:block;font-size:14px}.hA span{display:block;font-size:12.5px;color:var(--sub)}
.vsDif{font-style:normal;font-weight:800;text-align:right;min-width:72px}.vsDif small{display:block;font-weight:600;font-size:10.5px;color:var(--dim)}.vsDif.up{color:#267548}.vsDif.down{color:#8C4338}
.vsBar{display:flex;gap:4px;height:110px;align-items:flex-end;margin-top:12px}.vsBar>div{flex:1;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;position:relative}
.vsBar i{position:absolute;bottom:14px;width:70%;border-radius:3px 3px 0 0}.vsBar i.v0{background:rgba(16,24,32,.18);left:0}.vsBar i.v1{background:var(--acc,#5BE596);right:0;width:55%}
.vsBar span{font-size:9.5px;color:var(--dim)}.vsLeg{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 4px 0 8px;vertical-align:-1px}.vsLeg.v1{background:var(--acc,#5BE596)}.vsLeg.v0{background:rgba(16,24,32,.25)}
.rtSeg{margin:0 0 10px}
.pesoAct{position:relative;height:200px}
.guia{position:fixed;inset:0;z-index:4500;display:none;flex-direction:column;align-items:center;justify-content:center;padding:40px 28px;background:linear-gradient(170deg,#F0FFF7,#EFF6FF 60%);text-align:center}.guia.on{display:flex}
.guiaS{max-width:420px;animation:wsEnt .4s ease-out}.gIco{font-size:64px}.gTit{font-size:24px;font-weight:900;margin:14px 0 10px}.gTxt{font-size:15.5px;line-height:1.55;color:var(--sub)}.gTxt b{color:var(--txt)}
.guiaIn{display:block;width:100%;margin-top:16px;padding:14px;border-radius:14px;border:1px solid var(--line2);background:rgba(16,24,32,.06);color:var(--txt);font-size:17px;text-align:center}
.guiaPts{display:flex;gap:6px;margin:26px 0 18px}.guiaPts i{width:8px;height:8px;border-radius:50%;background:rgba(16,24,32,.2)}.guiaPts i.on{background:#5BE596;width:22px;border-radius:4px}
.guiaSig{border:0;border-radius:16px;padding:15px 40px;font-weight:900;font-size:17px;color:#FFFFFF;background:linear-gradient(135deg,#5BE596,#2FBF6E)}
.guiaSaltar{position:absolute;top:calc(env(safe-area-inset-top) + 14px);right:16px;border:0;background:none;color:var(--sub);font-weight:700;font-size:15px}
body.letraG .card:not(#mapaCard){zoom:1.1}body.letraMG .card:not(#mapaCard){zoom:1.22}
body.letraG .vHoja{zoom:1.08}body.letraMG .vHoja{zoom:1.16}
.vmini{width:50px!important;height:50px!important;font-size:21px!important}
.vcB{width:44px!important;height:44px!important;font-size:19px!important}
#vStop{min-height:56px;font-size:17px}
.repN{position:absolute;top:calc(env(safe-area-inset-top) + 18px);left:18px;font-weight:800;color:var(--sub)}
.repT{font-size:15px;margin-bottom:10px;display:flex;align-items:center;justify-content:center;gap:4px}
#repMapa{width:100%;max-width:460px;height:40vh;min-height:220px;border-radius:18px;overflow:hidden;border:1px solid var(--line2);margin:4px 0 4px;background:#F5FAFF}
#repaso{justify-content:flex-start;padding-top:calc(env(safe-area-inset-top) + 56px);overflow-y:auto}
#repaso .repT{margin-bottom:8px}
.repSvg{width:240px;height:240px;background:rgba(255,255,255,.04);border-radius:20px;border:1px solid var(--line)}
.repD{display:flex;justify-content:center;gap:16px;margin:12px 0 6px;font-size:13px;color:var(--sub)}.repD b{font-size:20px;color:var(--txt)}
.repM{font-size:13.5px;color:var(--sub);margin-top:4px}
.repB{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px;width:100%}.repB button{border:0;border-radius:16px;padding:18px 8px;font-weight:900;font-size:16px}
.repOk{background:#46D483;color:#FFFFFF}.repCoche{background:#3A434C;color:#fff}
.repSalta{margin-top:12px;border:0;background:none;color:var(--sub);font-weight:700;text-decoration:underline}
.repGo{margin-bottom:10px;font-size:15px;padding:13px}
.acBar{height:10px;border-radius:5px;background:rgba(16,24,32,.07);margin:6px 0;overflow:hidden}.acBar i{display:block;height:100%;background:linear-gradient(90deg,#F2B33D,#46D483);border-radius:5px}
.toastUndo{margin-left:10px;border:0;background:#5BE596;color:#FFFFFF;font-weight:800;border-radius:10px;padding:5px 10px;font-size:13px}
.toast{pointer-events:auto}
.cheq{margin-top:8px;padding:8px 10px;border-radius:12px;background:rgba(242,179,61,.12);border:1px solid rgba(242,179,61,.3);font-size:12.5px;line-height:1.5}
.sg{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:var(--sub);vertical-align:middle;font-weight:600}.sg b{font-size:11.5px}
.sgB{display:inline-flex;align-items:flex-end;gap:1.5px;height:15px}.sgB i{display:block;width:3px;border-radius:1px;background:rgba(16,24,32,.2)}
.vcN b .sg{margin-left:4px}
.card > h2{gap:8px}.card > h2 > .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto;max-width:48%;text-align:right}
#vivo.det .vgrid{grid-template-columns:1fr!important}
#vivo.det .vHoja{max-height:70vh;overflow-y:auto;-webkit-overflow-scrolling:touch}
.parIco{width:20px;height:20px;border-radius:50%;background:#fff;color:#333;font-size:10px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(16,24,40,0.12)}.ritBar{display:flex;height:7px;border-radius:4px;overflow:hidden;margin:6px 0 2px}.ritBar i{display:block}.ritTx{font-size:11px;opacity:.8}
.calTop{width:26px;height:26px;border-radius:50%;background:#fff;color:#D7191C;font-weight:900;font-size:14px;display:grid;place-items:center;border:3px solid #D7191C;box-shadow:0 2px 8px rgba(16,24,40,0.16)}
.calLey{display:inline-flex;align-items:center;gap:3px;margin-left:4px}.calLey i{display:inline-block;width:14px;height:8px;border-radius:2px}
.cgP{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-size:13.5px;line-height:1.45}.cgP:first-child{border-top:0}
.cgI{font-size:20px;flex:none;width:28px;text-align:center}.cgP em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:2px}
.crP{margin-bottom:10px}.crP>b{display:block;margin-bottom:4px}
.raroT{font-size:14px;line-height:1.5;margin-bottom:6px}
.rtMin{margin-bottom:10px}
.ajSug{margin:2px 0 12px;font-size:12.5px;color:var(--sub);line-height:1.45}.ajSug>div{display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}.ajSug>div span{flex:1}
.ajSug button{border:1px solid var(--line2);background:rgba(16,24,32,.05);color:var(--txt);border-radius:10px;padding:6px 10px;font-weight:700;font-size:12px}.ajSug em{display:block;font-style:normal;font-size:11.5px;margin-top:4px}
.libroTxt{font-size:13.5px;line-height:1.55;color:var(--txt);background:rgba(16,24,32,.03);border:1px solid var(--line);border-radius:14px;padding:11px 12px;margin-bottom:12px;font-style:italic}
.libroTxt b{font-style:normal}
.apuB{display:flex;gap:8px}.apuB button{flex:1;border:1px solid var(--line2);border-top:3px solid var(--c);background:rgba(16,24,32,.04);color:var(--txt);border-radius:12px;padding:12px 6px;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center}
.apuEst{font-size:14px;line-height:1.45}.apuKm{display:flex;gap:16px;margin-top:8px;font-size:13px;color:var(--sub)}.apuKm span{display:flex;align-items:center}.apuKm b{color:var(--txt);margin-left:4px}
.lv{position:relative;padding-left:4px}.lvE{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.lvE:first-child{border-top:0}
.lvE>span{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(16,24,32,.05);font-size:17px;flex:none}
.lvE b{display:block;font-size:14px}.lvE em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
body.tema-bosque{--bg:#060E09;--card:#0C1810;--card2:#122217;--acc:#7BD389;--up:#7BD389;--line:rgba(160,220,170,.09);--line2:rgba(160,220,170,.16);--sub:#8FA796}
body.tema-bosque{background:radial-gradient(700px 380px at 100% -120px,rgba(123,211,137,.16),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(120,90,50,.18),transparent 70%),var(--bg)}
body.tema-lobo{--bg:#06090F;--card:#0D121B;--card2:#131A25;--acc:#8FB8DE;--up:#8FB8DE;--line:rgba(170,200,230,.09);--line2:rgba(170,200,230,.16);--sub:#8D99AE;--dim:#5D6878}
body.tema-lobo{background:radial-gradient(700px 380px at 100% -120px,rgba(143,184,222,.16),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(200,210,230,.07),transparent 70%),var(--bg)}
body.tema-atardecer{--bg:#0F0806;--card:#1A100C;--card2:#231611;--acc:#F2A65A;--up:#F2A65A;--line:rgba(242,166,90,.10);--line2:rgba(242,166,90,.18);--sub:#A8968B}
body.tema-atardecer{background:radial-gradient(700px 380px at 100% -120px,rgba(242,166,90,.18),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(200,80,80,.12),transparent 70%),var(--bg)}
.p .porque{color:#856222;font-size:11.5px;line-height:1.35;margin-top:3px}
.tag.manual{background:#1F2F3A;color:#4D6E8C}
.toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 84px);transform:translate(-50%,20px);background:#E3F5F4;border:1px solid #D5E3E2;color:var(--txt);padding:11px 16px;border-radius:14px;font-size:14px;font-weight:600;opacity:0;transition:all .25s;pointer-events:none;z-index:3000;white-space:nowrap;box-shadow:0 6px 20px rgba(16,24,40,0.14)}
.toast.on{opacity:1;transform:translate(-50%,0)}
.mas{width:100%;border:1px solid var(--line);background:var(--card2);border-radius:12px;padding:11px;font-weight:600;font-size:14px;margin-top:8px;color:var(--acc)}
.vacio{color:var(--sub);text-align:center;padding:26px 0;font-size:14px}
.vacio div{font-size:34px;margin-bottom:6px}
details summary{list-style:none;font-weight:700;font-size:17px;display:flex;justify-content:space-between;align-items:center}
details summary::-webkit-details-marker{display:none}
details summary .flecha{transition:transform .2s;color:var(--sub)}
details[open] summary .flecha{transform:rotate(90deg)}
.tag{font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:6px;margin-left:6px;vertical-align:1px}
.tag.coche{background:#FFF1EF;color:#8C5649}.tag.largo{background:#3A3420;color:#85723B}.tag.bici{background:#1E3326;color:#6FCF8E}
.pie{color:var(--dim);font-size:11px;text-align:center;margin-top:16px;line-height:1.6}
.leaflet-container{font:inherit;background:#E4E9EC}
.lugTip{background:#FFFFFF;color:#0B6E6D;border:1px solid #CFE5E3;font-weight:700;font-size:11px;box-shadow:none}
.lugTip:before{display:none}
.fade{animation:f .25s ease}@keyframes f{from{opacity:.4}to{opacity:1}}

/* ===== Capa PRO ===== */
:root{--bg:#060809;--card:#FFFFFF;--card2:#FFFFFF;--line:rgba(16,24,32,.07);--line2:rgba(16,24,32,.12);--txt:#15202B;--sub:#8B969E;--dim:#59636B;--acc:#46D483;--up:#46D483;--down:#FF7A66}
html,body{background:var(--bg);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
body{background:radial-gradient(700px 380px at 100% -120px,rgba(70,212,131,.10),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(59,130,246,.08),transparent 70%),var(--bg);background-attachment:fixed}
.i{width:18px;height:18px;flex:none;display:inline-block;vertical-align:-3px}
.cab{background:color-mix(in srgb,var(--bg) 80%,transparent);border-bottom:1px solid var(--line)}
.cab .top{align-items:center}
.cab h1{font-size:30px;font-weight:800;letter-spacing:-1px}
#act{font-size:12px;font-weight:600;color:var(--sub);display:flex;align-items:center;gap:6px}
#act:before{content:"";width:7px;height:7px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 3px rgba(70,212,131,.18)}
.refresh{width:40px;height:40px;background:var(--card2);border:1px solid var(--line2)}
.refresh .i{width:19px;height:19px}
.seg{background:rgba(16,24,32,.04);border:1px solid var(--line);border-radius:13px;padding:3px}
.seg button{font-size:13px;padding:7px 0;border-radius:10px}
.seg button.on{background:linear-gradient(180deg,#E3F5F4,#E3F5F4);color:#fff;box-shadow:0 1px 0 rgba(16,24,32,.06) inset,0 4px 10px rgba(16,24,40,0.12)}
.nav button{width:34px;height:34px;font-size:18px;background:var(--card2);border:1px solid var(--line2)}
.nav .lbl b{font-size:16px;letter-spacing:-.2px}
.nav .lbl .sub{font-size:12px}
.chips{gap:6px;margin:10px 0 12px}
.chip{background:var(--card);border:1px solid var(--line);padding:7px 13px;font-size:13px;display:inline-flex;align-items:center}
.chip.on{background:color-mix(in srgb,var(--c,var(--acc)) 16%,var(--card));border-color:color-mix(in srgb,var(--c,var(--acc)) 60%,transparent);color:var(--txt)}
.dot{width:8px;height:8px;margin-right:6px}
.duo{display:inline-flex;margin-right:6px}.duo i{width:8px;height:8px;border-radius:50%;display:block;border:1.5px solid var(--card)}.duo i+i{margin-left:-3px}
.card{background:linear-gradient(180deg,rgba(16,24,32,.03),rgba(16,24,32,.008)),var(--card);border:1px solid var(--line);border-radius:22px;padding:16px;box-shadow:0 1px 0 rgba(16,24,32,.035) inset,0 14px 30px -18px rgba(16,24,40,0.16)}
.card h2{font-size:15px;font-weight:700;letter-spacing:-.2px}
.card h2 .sub{font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:var(--dim)}
.hint{font-size:11px}
/* Día: anillos */
.hoyHero{display:grid;grid-template-columns:124px 1fr;gap:16px;align-items:center;background:radial-gradient(380px 220px at 0% 0%,rgba(70,212,131,.14),transparent 70%),linear-gradient(180deg,#FFFFFF,#FFFFFF);border:1px solid var(--line2);border-radius:26px;padding:16px;box-shadow:0 20px 40px -24px rgba(16,24,40,0.16)}
.hoyHero .l{font-size:11px;letter-spacing:.8px}
.hoyHero .big{font-size:50px;letter-spacing:-2.2px;margin-top:2px}
.hoyHero .big small{font-size:17px}
.hoyHero .sub{font-size:12.5px;line-height:1.45}
.rings{position:relative;width:124px;height:124px}
.rings svg{width:100%;height:100%;transform:rotate(-90deg)}
.rings circle{fill:none;stroke-linecap:round;transition:stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)}
.rleg{display:flex;flex-direction:column;gap:5px;margin-top:10px}
.rleg span{display:flex;align-items:center;gap:7px;white-space:nowrap;font-size:12px;color:var(--sub);font-weight:600}
.rleg b{color:var(--txt);font-weight:800}
.rleg i{width:8px;height:8px;border-radius:50%}
.pdg{gap:10px}
.pd{border:1px solid var(--line);border-left:0;border-radius:20px;padding:13px 13px 11px;background:linear-gradient(180deg,rgba(16,24,32,.035),rgba(16,24,32,.01)),var(--card);position:relative;overflow:hidden}
.pd:before{content:"";position:absolute;left:0;top:0;right:0;height:3px;background:var(--c);opacity:.9}
.pd.on{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 16%,transparent),transparent),var(--card);border-color:color-mix(in srgb,var(--c) 55%,transparent)}
.pd .n{font-size:13px;color:var(--sub);display:flex;align-items:center}
.pd .v{font-size:28px;letter-spacing:-1px}
.pd .d{font-size:11.5px}
.pd .z{display:flex;align-items:center;gap:5px;font-size:11.5px}
.pd .z .i{width:13px;height:13px}
.spk{display:flex;align-items:flex-end;gap:3px;height:30px;margin-top:9px}
.spk i{flex:1;border-radius:3px 3px 1px 1px;background:color-mix(in srgb,var(--c) 45%,transparent);min-height:2px}
.spk i.h{background:var(--c)}
.spkL{display:flex;justify-content:space-between;font-size:9.5px;color:var(--dim);margin-top:3px;font-weight:600}
/* Resumen semana/mes */
.hero{background:radial-gradient(380px 220px at 100% 0%,rgba(70,212,131,.14),transparent 70%),linear-gradient(180deg,#FFFFFF,#FFFFFF);border:1px solid var(--line2);border-radius:26px}
.hero .big{font-size:50px;letter-spacing:-2.2px}
.kpis{gap:8px}.kpis:has(.kpi:nth-child(4)){grid-template-columns:repeat(4,1fr)}.kpis:has(.kpi:nth-child(4)) .kpi .v{font-size:19px}
.kpi{background:linear-gradient(180deg,rgba(16,24,32,.03),transparent),var(--card);border-radius:18px;padding:11px 12px}
.kpi .l{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--dim)}
.kpi .l .i{width:13px;height:13px;color:var(--sub)}
.kpi .v{font-size:20px}
.reparto .barra{height:8px;border-radius:4px}
.reparto .ley{font-size:12px;color:var(--sub)}
.reparto .ley span{display:flex;align-items:center}
/* Listas */
.dl{padding:11px 2px}
.dl .f b{font-size:13.5px}.dl .km{font-size:14px}
.dl .bar{height:8px;background:rgba(16,24,32,.05)}
.rec{background:var(--card2);border:1px solid var(--line);border-radius:16px;padding:11px}
.rec .i{width:22px;height:22px;padding:5px;box-sizing:content-box;border-radius:9px;background:rgba(16,24,32,.05);color:var(--acc);display:block}
.rec .v{font-size:16px;margin-top:8px}
.p{padding:12px 4px;gap:12px}
.p .av{width:40px;height:40px;border-radius:13px}
.p .av .i{width:20px;height:20px}
.p .t{font-size:14.5px;display:flex;align-items:center;flex-wrap:wrap;gap:4px}
.p .t .tag{margin-left:2px}
.p .d{font-size:12px}
.p .k{font-size:19px;letter-spacing:-.5px}
.tag{border-radius:999px;font-size:10px;padding:2px 8px;letter-spacing:.2px}
.fix{display:inline-flex;align-items:center;gap:5px;border-radius:10px;font-size:11.5px;padding:6px 10px;background:rgba(16,24,32,.04);border:1px solid var(--line2)}
.fix .i{width:13px;height:13px}
.lugBtn{display:inline-flex;align-items:center;gap:5px;border-radius:10px;background:rgba(16,24,32,.04);border:1px solid var(--line2)}
.lugBtn .i{width:14px;height:14px}
.capas{background:rgba(16,24,32,.04);border-color:var(--line2);border-radius:10px}
#mapa{border-radius:16px;border:1px solid var(--line)}
.mapaWrap{position:relative}
.capasMapa{display:flex;margin-top:10px;padding:3px;border-radius:12px}
.capasMapa button{flex:1;padding:7px 0;font-size:12px;border-radius:9px;white-space:nowrap}
.zoomBtns{position:absolute;top:10px;right:10px;z-index:600;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.94);box-shadow:0 2px 10px rgba(16,24,40,0.09)}
.zoomBtns button{width:38px;height:38px;border:0;background:none;color:#1F2937;font-size:20px;font-weight:600;line-height:1;display:flex;align-items:center;justify-content:center}
.zoomBtns button+button{border-top:1px solid #E5E7EB}
.zoomBtns svg{width:18px;height:18px}
.mapaAbrir{position:absolute;left:10px;bottom:10px;z-index:600;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:9px 13px;background:rgba(255,255,255,.95);color:#111827;font-weight:800;font-size:13px;box-shadow:0 2px 10px rgba(16,24,40,0.10)}
.mapaAbrir svg{width:15px;height:15px}
.mapaCerrar,.mapaTit2{display:none}
body.mapaGrande{overflow:hidden}
body.mapaGrande .mapaWrap{position:fixed;inset:0;z-index:3000;background:#F7F8F9}
body.mapaGrande #mapa{height:100%!important;border-radius:0!important;border:0!important}
body.mapaGrande .mapaAbrir,body.mapaGrande .tabbar{display:none}
body.mapaGrande .zoomBtns{top:calc(env(safe-area-inset-top) + 12px);right:12px}
body.mapaGrande .mapaCerrar{display:flex;position:absolute;z-index:700;top:calc(env(safe-area-inset-top) + 12px);left:12px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.95);color:#111827;font-size:20px;font-weight:800;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(16,24,40,0.10)}
body.mapaGrande .mapaTit2{display:block;position:absolute;z-index:650;top:calc(env(safe-area-inset-top) + 16px);left:66px;right:66px;text-align:center;background:rgba(255,255,255,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:var(--txt);border-radius:14px;padding:7px 10px;font-weight:800;font-size:13.5px;pointer-events:none}
body.mapaGrande .mapaTit2 span{display:block;font-size:11px;font-weight:600;color:#565A60}
body.mapaGrande .capasMapa{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:3100;margin:0;background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(16,24,32,.14)}
body.mapaGrande #editForm,body.mapaGrande #lugForm{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 66px);z-index:3100;max-height:46vh;overflow:auto}
body.mapaGrande #editForm .lugForm,body.mapaGrande #lugForm .lugForm{margin:0;background:rgba(255,255,255,.96);box-shadow:0 8px 30px rgba(16,24,40,0.16)}
body.mapaGrande .leaflet-control-attribution{margin-bottom:calc(env(safe-area-inset-bottom) + 62px)!important}
.leaflet-control-attribution{background:rgba(255,255,255,.55)!important;color:#6B7280!important;font-size:8.5px!important;line-height:1.5!important;padding:0 6px!important;border-radius:8px 0 0 0;box-shadow:none!important}
.leaflet-control-attribution a{color:#6B7280!important;text-decoration:none!important}
.sbar{height:12px;border-radius:6px;gap:2px;background:rgba(16,24,32,.05)}
.sbar div{border-radius:3px}
.sk div{background:rgba(16,24,32,.03);border-radius:13px}
.sk b{font-size:14px}
.sl{padding-top:2px}
.sl+.sl{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}
.vacio .i{width:30px;height:30px;color:var(--dim);display:block;margin:0 auto 8px}
.pie{color:var(--dim);font-size:10.5px}
.ahora .fila{display:flex;align-items:center;gap:11px;padding:11px 2px;border-top:1px solid var(--line);width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;color:var(--txt)}
.ahora .fila:first-of-type{border-top:0}
.ahora .av2{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none}
.ahora .av2 i{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 4px color-mix(in srgb,currentColor 22%,transparent)}
.ahora .m{flex:1;min-width:0}.ahora .m b{display:block;font-size:14.5px}.ahora .m span{display:block;font-size:12px;color:var(--sub);margin-top:2px}
.est{font-size:11px;font-weight:800;padding:4px 9px;border-radius:999px;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}
.est:before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.est.on{background:rgba(70,212,131,.13);color:#267548}.est.off{background:rgba(16,24,32,.06);color:#4C5257}.est.warn{background:rgba(242,179,61,.14);color:#856222}
.bat{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--sub);margin-left:6px}
.bat .i{width:16px;height:16px}
.yoDot{width:16px;height:16px;border-radius:50%;background:#0A84FF;border:3px solid #fff;box-shadow:0 0 0 6px rgba(10,132,255,.25)}
.perroPin{width:22px;height:22px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(16,24,40,0.16);position:relative}
.perroPin:after{content:"";position:absolute;inset:-9px;border-radius:50%;border:2px solid currentColor;opacity:.5;animation:pul 1.8s ease-out infinite}
@keyframes pul{from{transform:scale(.6);opacity:.7}to{transform:scale(1.4);opacity:0}}
body.tab-hoy .soloPaseos,body.tab-tiempo .soloPaseos,body.tab-descanso .soloPaseos,body.tab-collares .soloPaseos,body.tab-cartilla .soloPaseos,body.tab-llamar .soloPaseos,body.tab-directo .soloPaseos{display:none!important}
#tabHoy{display:flex;flex-direction:column;padding-top:4px}
body:not(.tab-hoy) #tabHoy{display:none!important}
#tabTiempo{display:flex;flex-direction:column;padding-top:4px}body:not(.tab-tiempo) #tabTiempo{display:none!important}
.soloHoy{display:none}body.tab-hoy .soloHoy{display:block}
.hoyFecha{color:var(--sub);font-size:14px;font-weight:600;margin:-6px 0 8px}
body.tab-paseos #ctrl{display:none!important}
.tabbar button{font-size:10px}.tabbar button .i{width:22px;height:22px}
body:not(.tab-cartilla) #tabCartilla{display:none!important}
#tabCartilla{padding-top:12px}
body:not(.tab-descanso) .soloDescanso,body:not(.tab-descanso) #tabDescanso{display:none!important}
body:not(.tab-collares) #tabCollares{display:none!important}
#tabDescanso,#tabCollares{padding-top:12px}
.tabbar{position:fixed;left:0;right:0;bottom:0;z-index:1400;display:flex;padding:6px 8px calc(env(safe-area-inset-bottom) + 4px);background:color-mix(in srgb,var(--bg) 82%,transparent);-webkit-backdrop-filter:blur(20px) saturate(1.5);backdrop-filter:blur(20px) saturate(1.5);border-top:1px solid var(--line)}
.tabbar button{flex:1;border:0;background:none;color:var(--dim);display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10.5px;font-weight:700;padding:5px 0;transition:color .2s}
.tabbar button .i{width:24px;height:24px}
.tabbar button.on{color:var(--acc)}
.dc{position:relative;overflow:hidden}
.dc:before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--c)}
.dcTop{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.dcTop .n{font-weight:800;font-size:16px;display:flex;align-items:center}
.dcBig{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.dcBig div{background:rgba(16,24,32,.03);border:1px solid var(--line);border-radius:14px;padding:10px}
.dcBig span{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--dim);font-weight:800;text-transform:uppercase;letter-spacing:.4px}
.dcBig span .i{width:13px;height:13px}
.dcBig b{display:block;font-size:24px;font-weight:800;letter-spacing:-.8px;margin-top:3px}
.dcBig em{display:block;font-style:normal;font-size:11px;color:var(--sub);font-weight:600;margin-top:1px}
.prog{height:5px;border-radius:3px;background:rgba(16,24,32,.06);margin-top:6px;overflow:hidden}.prog i{display:block;height:100%;border-radius:3px}
.horas{display:flex;align-items:flex-end;gap:2px;height:44px;margin-top:6px}
.horas i{flex:1;border-radius:2px 2px 1px 1px;background:var(--c);min-height:2px;opacity:.9}
.horas i.cero{background:rgba(16,24,32,.07);opacity:1}
.horasL{display:flex;justify-content:space-between;font-size:9.5px;color:var(--dim);font-weight:600;margin-top:3px}
.dcSub{font-size:12px;font-weight:700;color:var(--sub);margin-top:12px;display:flex;justify-content:space-between}
.d7{display:flex;align-items:center;gap:8px;padding:6px 0}
.d7 .f{width:46px;font-size:12px;font-weight:700;color:var(--sub)}.d7 .f::first-letter{text-transform:uppercase}
.d7 .sbar{flex:1;height:10px}
.d7 b{width:52px;text-align:right;font-size:12.5px;font-weight:800;white-space:nowrap}
.d7h{display:flex;align-items:center;font-weight:700;font-size:13.5px;margin:10px 0 2px}.d7h:first-child{margin-top:0}
.ctrl{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:-4px 0 12px}
.ct{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:9px 10px 2px;position:relative;overflow:hidden}
.ct:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--c)}
.ct .n{font-size:12.5px;font-weight:800;display:flex;align-items:center;margin-bottom:6px}
.ct .acc{margin:0 0 8px}.ct .cbtn{padding:6px 4px;font-size:11.5px}
[data-mapa]{cursor:pointer}
#diag .m span{display:block;margin-top:2px}
.acc{display:flex;gap:6px;margin:2px 0 8px}
.ahora .acc{margin-left:47px}
.cbtn{flex:1;border:1px solid var(--line2);background:rgba(16,24,32,.04);color:var(--sub);font-size:12px;font-weight:700;padding:7px 8px;border-radius:10px;white-space:nowrap}
.cbtn.on{color:#856222;border-color:rgba(242,179,61,.6);background:rgba(242,179,61,.12)}
.vp .acc{margin:10px 0 0}
.acciones{display:flex;align-items:center;gap:8px}
.vivoBtn{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:10px 15px 10px 12px;font-weight:800;font-size:14px;color:#FFFFFF;background:linear-gradient(135deg,#5BE596,#2FBF6E);box-shadow:0 8px 20px -8px rgba(47,191,110,.7),0 1px 0 rgba(16,24,32,.3) inset}
.vivoBtn .i{width:16px;height:16px}
.gps{display:grid;grid-template-columns:1fr 1fr 1fr 78px;gap:7px;margin:12px 0 0;align-items:stretch}
.gt{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:9px 9px 8px;min-width:0}
.gt span{display:block;font-size:9.5px;color:var(--dim);font-weight:800;letter-spacing:.4px;text-transform:uppercase}
.gt b{display:block;font-size:23px;font-weight:800;letter-spacing:-.8px;margin-top:2px;white-space:nowrap}
.gt b em{display:block;font-style:normal;font-size:18px;line-height:1.15;letter-spacing:-.5px}
.gt small{font-size:10.5px;color:var(--sub);font-weight:700}
.bruj{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:5px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.bruj svg{width:58px;height:58px}
.brT{font-size:10.5px;font-weight:800;color:var(--sub);margin-top:1px;white-space:nowrap}
.fab{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom) + 18px);z-index:1500;border:0;border-radius:999px;padding:13px 18px 13px 14px;display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;color:#FFFFFF;background:linear-gradient(135deg,#5BE596,#2FBF6E);box-shadow:0 10px 26px -6px rgba(47,191,110,.6),0 2px 0 rgba(16,24,32,.3) inset}
.fab .i{width:20px;height:20px}
#vivo{position:fixed;inset:0;z-index:2500;background:var(--bg);display:none;flex-direction:column;padding:calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 16px);overflow:auto}
#vivo.on{display:flex}
.vcab{display:flex;justify-content:space-between;align-items:center}
.vcab h3{margin:0;font-size:22px;font-weight:800;letter-spacing:-.5px}
.live{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.8px;color:#FF5B4D;background:rgba(255,91,77,.12);padding:5px 10px;border-radius:999px}
.live i{width:8px;height:8px;border-radius:50%;background:#FF5B4D;animation:pul2 1.2s infinite}
.live.fin{color:var(--sub);background:rgba(16,24,32,.06)}.live.fin i{background:var(--sub);animation:none}
@keyframes pul2{50%{opacity:.25}}
.reloj{font-size:58px;font-weight:800;letter-spacing:-2px;text-align:center;margin:14px 0 2px;font-variant-numeric:tabular-nums}
.vsub{text-align:center;color:var(--sub);font-size:12.5px;min-height:18px}
.vgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0 12px}
.vp{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:13px;position:relative;overflow:hidden}
.vp:before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--c)}
.vp .n{font-size:13px;color:var(--sub);font-weight:700;display:flex;align-items:center}
.vp .km{font-size:34px;font-weight:800;letter-spacing:-1.2px;margin-top:2px}.vp .km small{font-size:14px;color:var(--sub);margin-left:3px}
.vp .vv{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-top:8px}
.vp .vv span{display:block;font-size:9.5px;color:var(--dim);font-weight:700;letter-spacing:.3px;text-transform:uppercase}
.vp .vv b{display:block;font-size:14.5px;font-weight:800;margin-top:1px}
.vact{position:absolute;left:10px;bottom:10px;z-index:1000;display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(70,212,131,.5);background:rgba(255,255,255,.92);color:var(--acc);font-weight:800;font-size:13px;padding:9px 12px;border-radius:999px}
.vact .i{width:15px;height:15px}.vact.gira .i{animation:g 1s linear infinite}
.vcentrar{position:absolute;right:10px;bottom:10px;z-index:1000;border:1px solid var(--line2);background:rgba(255,255,255,.92);color:#32618C;font-weight:800;font-size:13px;padding:9px 12px;border-radius:999px}
#mapaVivo{flex:1;min-height:240px;border-radius:18px;overflow:hidden;border:1px solid var(--line);background:#E4E9EC}
.vbtn{margin-top:12px;border:0;border-radius:16px;padding:15px;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px}
.vbtn.stop{background:#FF5B4D;color:#fff}.vbtn.cerrar{background:var(--card2);color:var(--txt);border:1px solid var(--line2)}
.vbtn .i{width:18px;height:18px}
.tipoL{display:flex;gap:6px;margin:8px 0 2px}
.tipoL button{flex:1;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:8px 4px;font-size:12px;font-weight:700;color:var(--sub)}
.tipoL button.on{border-color:var(--acc);color:var(--acc)}.tipoL button.on.no{border-color:#FF7A66;color:#8C4338}
.toast{background:rgba(255,255,255,.92);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--line2);border-radius:18px;white-space:normal;text-align:center;width:max-content;max-width:calc(100vw - 32px);line-height:1.35}
.cnota{font-size:11px;color:#856222;font-weight:600;margin:-2px 0 8px;line-height:1.35}.ahora .cnota{margin-left:47px}
/* Directo: mapa a pantalla completa y datos en pequeño */
#vivo{padding:0;overflow:hidden}
#vivo.on{display:block}
#vivo #mapaVivo{position:absolute;inset:0;min-height:0;border:0;border-radius:0}
.vTop{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 8px);z-index:1000;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 14px 8px 12px;background:rgba(255,255,255,.84);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--line2);border-radius:18px}
.vTopL{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0}
.vTop h3{margin:0;font-size:14px;font-weight:800;white-space:nowrap}
.vTop .live{padding:3px 8px;font-size:10px}
.vTop .reloj{font-size:32px;margin:0;letter-spacing:-1px;line-height:1}
.vAbajo{position:absolute;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 8px);z-index:1000;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.vBotones{display:flex;gap:8px}
.vBotones button{pointer-events:auto}
.vAbajo .vact,.vAbajo .vcentrar{position:static;box-shadow:0 4px 14px rgba(16,24,40,0.16)}
.vAbajo .vcentrar{margin-left:auto}
.vHoja{pointer-events:auto;background:rgba(255,255,255,.88);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--line2);border-radius:22px;padding:2px 10px 10px;max-height:56vh;overflow:auto}
.vAsa{display:block;margin:0 auto;width:60px;height:16px;border:0;background:none;position:relative}
.vAsa:before{content:"";position:absolute;left:12px;right:12px;top:6px;height:4px;border-radius:2px;background:rgba(16,24,32,.28)}
.vHoja .vgrid{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;margin:2px 0 6px}
.vHoja .vp{padding:8px 10px 8px;border-radius:14px}
.vHoja .vp .n{font-size:12px}
.vHoja .vp .km{font-size:24px;margin-top:0}.vHoja .vp .km small{font-size:11px}
.vHoja .vp .vv{display:none}
.vHoja .vp .acc{margin:6px 0 0}.vHoja .vp .cbtn{padding:5px 4px;font-size:11px}
.vHoja .vp .cnota{display:none}
.vHoja .gps{margin:0;grid-template-columns:1fr 1fr 1fr 62px;gap:6px}
.vHoja .gt{padding:6px 8px;border-radius:13px}
.vHoja .gt span{font-size:9px}
.vHoja .gt b{font-size:18px;letter-spacing:-.5px}.vHoja .gt b em{font-size:15px}
.vHoja .gt small{font-size:9.5px}
.vHoja .bruj{border-radius:13px;padding:3px}.vHoja .bruj svg{width:44px;height:44px}.vHoja .brT{font-size:9.5px}
.vHoja .vsub{font-size:11px;min-height:0;margin-top:6px}
.vHoja .vbtn{width:100%;margin-top:8px;padding:11px;font-size:15px;border-radius:14px}
#vivo.mini .gps,#vivo.mini .vp .acc,#vivo.mini .vp>div:not(.n):not(.km),#vivo.mini .vsub{display:none}
#vivo.mini .vHoja .vbtn{padding:9px;margin-top:6px}
.acciones .refresh{flex:none}
.hojaInf{position:fixed;inset:0;z-index:2800;background:rgba(0,0,0,.55);display:none;align-items:flex-end}
.hojaInf.on{display:flex}
#ofrece{position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 60px);z-index:2600;display:none;align-items:center;gap:8px;padding:10px 10px 10px 14px;border-radius:16px;background:rgba(255,255,255,.94);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--acc);box-shadow:0 8px 24px rgba(16,24,40,0.16);font-size:14px;font-weight:700}
#ofrece.on{display:flex}#ofrece span{flex:1}
#ofreceSi{border:0;border-radius:10px;padding:9px 12px;background:var(--acc);color:#FFFFFF;font-weight:800}
#ofreceNo{border:0;background:none;color:var(--sub);font-size:18px;padding:4px 6px}
#otroVivo{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 70px);z-index:1450;display:none;padding:9px 12px;border-radius:14px;background:rgba(255,255,255,.94);border:1px solid #FF5A5A;font-size:13px;line-height:1.35}
#otroVivo.on{display:block}body.tab-directo #otroVivo{top:calc(env(safe-area-inset-top) + 60px);bottom:auto}
#mapaR.dibujando{cursor:crosshair;outline:3px solid #F2B33D;outline-offset:-3px}
/* Modo lienzo: al dibujar o afinar una zona, el mapa ocupa toda la pantalla y solo queda una barra flotante abajo */
body.lienzo #rAbajo,body.lienzo .rModo,body.lienzo #rChips,body.lienzo .tabbar,body.lienzo #trCrea{display:none!important}
body.lienzo #rutasTab{bottom:0}
#lienzoBar{display:none;position:absolute;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 10px);z-index:1200;padding:10px;border-radius:18px;background:rgba(255,255,255,.93);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid #F2B33D;box-shadow:0 8px 24px rgba(16,24,40,0.16)}
body.lienzo #lienzoBar{display:block}
#lienzoBar .lnzT{font-size:13.5px;font-weight:700;line-height:1.35;margin:0 2px 8px}#lienzoBar .lnzT span{color:var(--sub);font-weight:600}
#lienzoBar .lnzB{display:flex!important;flex-direction:row!important;gap:6px;flex-wrap:wrap;background:none!important;border:0!important;padding:0!important;margin:0!important}
#lienzoBar .lnzB button{flex:1 1 0!important;width:auto!important;margin:0!important;min-width:0;border:0;border-radius:12px;padding:11px 6px;font:inherit;font-size:13.5px;font-weight:800;background:var(--card2);color:var(--txt);white-space:nowrap}
#lienzoBar button.ok{background:var(--acc);color:#FFFFFF}#lienzoBar button.am{background:#F2B33D;color:#111}#lienzoBar button.rj{background:#5A2323;color:#8C6363}
.marcaIco.mkOff{opacity:.45;filter:grayscale(1)}
.verApp{text-align:center;margin:18px 0 100px;color:var(--dim);font-size:12px}
.rSug{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:12px;padding:9px 10px;margin-top:6px}
.rSug div{flex:1}.rSug em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
.rSug button{border:0;border-radius:9px;padding:7px 10px;background:var(--card2);color:var(--txt);font:inherit;font-size:12px;font-weight:800}
.rSug button.g{background:var(--acc);color:#FFFFFF}
.trC{background:var(--card);border-radius:12px;padding:10px 12px;margin-top:8px}
.trC .trH{display:flex;align-items:center;gap:8px}.trC .trH b{flex:1}
.trC .trH button{border:0;border-radius:9px;padding:6px 9px;background:var(--card2);color:var(--txt);font:inherit;font-size:12px;font-weight:700}
.trF{display:flex;justify-content:space-between;font-size:13px;padding:4px 0;border-top:1px solid var(--line2)}.trF:first-of-type{border-top:0}
.trF span{color:var(--sub)}
.trCrea{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 156px);z-index:1100;background:rgba(255,255,255,.94);border:1px solid #F2B33D;border-radius:14px;padding:10px 12px;font-size:14px;font-weight:700;display:none}
.trCrea.on{display:block}
body:not(.tab-rutas) #rutasTab{display:none!important}
body.tab-rutas{overflow:hidden}
#rutasTab{position:fixed;left:0;right:0;top:0;bottom:calc(env(safe-area-inset-bottom) + 62px);z-index:1300;background:var(--bg)}
#mapaR{position:absolute;inset:0;background:#E4E9EC}
.rModo{position:absolute;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 62px);z-index:1100;display:flex;gap:4px;padding:4px;border-radius:14px;background:rgba(255,255,255,.9);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line2)}
.rModo button{flex:1;border:0;background:none;color:var(--sub);font:inherit;font-size:13px;font-weight:800;padding:8px 0;border-radius:10px}
.rModo button.on{background:var(--card2);color:var(--txt)}
#rRec,#rFav{position:absolute;inset:0;display:none}
#rutasTab.mRec #rRec,#rutasTab.mFav #rFav{display:block}
#rRec{overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top) + 112px) 10px 20px}
#rRec #mapaCard{display:block!important;margin:8px 0 0}
body:not(.mapaGrande) #rRec #mapa{height:58vh}
.rIr,.rIrF{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 0 6px}.rIr::-webkit-scrollbar,.rIrF::-webkit-scrollbar{display:none}
.rIr button,.rIrF button{flex:none;border:1px solid var(--line2);background:var(--card);color:var(--txt);border-radius:999px;padding:7px 11px;font:inherit;font-size:12.5px;font-weight:700}
.rIr button span,.rIrF button span{color:var(--sub);font-weight:600;margin-left:2px}
.rIrF{position:absolute;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 160px);z-index:1000}
.rIrF button{background:rgba(255,255,255,.86);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
body.lienzo .rIrF{display:none}
/* «Ver en grande» dentro de Rutas: el mapa ocupa toda la pantalla y se esconden la barra de modos y los filtros (antes se montaban encima) */
body.mapaGrande .rModo,body.mapaGrande #rPer,body.mapaGrande #offCard,body.mapaGrande #ofrece{display:none!important}
body.mapaGrande #rRec{overflow:visible!important;-webkit-overflow-scrolling:auto!important;padding:0!important}
body.mapaGrande #rutasTab{bottom:0!important;z-index:3000}
.rPer .seg{margin:0 0 8px}.rPer .rNav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.rPer .rNav button{width:38px;height:38px;border-radius:50%;border:1px solid var(--line2);background:var(--card);color:var(--txt);font-size:20px}
.rPer .rNav button:disabled{opacity:.3}.rPer .rNav div{flex:1;text-align:center}.rPer .rNav b{display:block}.rPer .rNav span{font-size:12px;color:var(--sub)}
.rTop{position:absolute;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 112px);z-index:1000;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.rTop::-webkit-scrollbar{display:none}
.rTop button{flex:none;border:1px solid var(--line2);background:rgba(255,255,255,.86);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:var(--txt);border-radius:999px;padding:8px 13px;font:inherit;font-size:13px;font-weight:700}
.rTop button.on{background:var(--acc);color:#FFFFFF;border-color:var(--acc)}
.rAbajo{position:absolute;left:0;right:0;bottom:0;z-index:1000;max-height:48%;overflow:auto;background:rgba(255,255,255,.95);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid var(--line2);border-radius:20px 20px 0 0;padding:6px 12px 12px}
.rAbajo.min{max-height:92px;overflow:hidden}
.rAsa{width:44px;height:5px;border-radius:3px;background:var(--line2);margin:2px auto 8px}
.rFila{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
.rBtn{border:0;border-radius:10px;padding:9px 12px;background:var(--acc);color:#FFFFFF;font:inherit;font-weight:700}
.evP{background:var(--card);border-radius:12px;padding:10px 12px;margin-top:10px}
.evG{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}
.evG div{display:flex;flex-direction:column}.evG span{font-size:11px;color:var(--sub)}.evG b{font-size:18px}.evG em{font-size:11px;font-style:normal;color:var(--sub)}
.evT{margin-top:8px;font-size:13px}
.evV{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:var(--card);border:1px solid transparent;border-radius:10px;padding:9px 10px;margin-top:6px;color:inherit;font:inherit;flex-wrap:wrap}
.evV.on{border-color:var(--acc)}.evVf{flex:1}.evV em{width:100%;font-style:normal;font-size:12px;color:var(--sub);padding-left:16px}
.evCmp{background:var(--card);border-radius:12px;padding:10px 12px;margin:10px 0}.evCmp table{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px}
.evCmp td{padding:5px 3px;border-top:1px solid var(--line2)}.evCmp td:first-child{color:var(--sub)}
.evMapa{margin-top:10px;width:100%;padding:10px;border-radius:10px;border:0;background:var(--acc);color:#FFFFFF;font-weight:700;font:inherit}
.hojaCaja{width:100%;background:var(--card2);border:1px solid var(--line2);border-bottom:0;border-radius:22px 22px 0 0;padding:18px 16px calc(env(safe-area-inset-bottom) + 16px)}
.hojaCaja b{font-size:17px}
.infBtn{display:block;width:100%;margin-top:10px;border:1px solid var(--line2);background:rgba(16,24,32,.05);color:var(--txt);border-radius:14px;padding:13px 14px;font-weight:700;font-size:15px;text-align:left}
.infBtn span{display:block;font-size:12px;font-weight:600;color:var(--sub);margin-top:3px}
.infBtn.no{text-align:center;color:var(--sub)}
.hojaCaja{max-height:92vh;overflow:auto}
.infL{font-size:11px;font-weight:800;color:var(--dim);text-transform:uppercase;letter-spacing:.5px;margin:14px 0 6px}
.infChips{flex-wrap:wrap;margin:0}
.infFechas{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.infFechas label{font-size:11.5px;font-weight:700;color:var(--sub)}
.infFechas input{display:block;width:100%;margin-top:4px;background:var(--bg);border:1px solid var(--line2);color:var(--txt);border-radius:10px;padding:9px;font-size:15px;min-height:42px;-webkit-appearance:none;color-scheme:dark}

/* ===== Acabado claro (v40): limpio, tarjetas blancas, sombras suaves ===== */
:root{--bg:#F3F5F7;--card:#FFFFFF;--card2:#F2F4F6;--line:#E7EAEE;--line2:#DDE2E7;--txt:#15202B;--sub:#5E6A75;--dim:#8C96A0;--acc:#0BA5A4;--up:#12A150;--down:#E5484D}
html,body{background:var(--bg);color:var(--txt)}
.card{background:#fff;border:0;border-radius:22px;box-shadow:0 1px 2px rgba(16,24,40,.04),0 4px 16px rgba(16,24,40,.06)}
.card h2{color:var(--txt);font-weight:800;letter-spacing:-.2px}
.cab{background:color-mix(in srgb,#fff 86%,transparent);border-bottom:1px solid var(--line)}
.tabbar{background:color-mix(in srgb,#fff 92%,transparent);border-top:1px solid var(--line);box-shadow:0 -4px 20px rgba(16,24,40,.05)}
.tabbar button{color:#9AA4AE}.tabbar button.on{color:var(--acc)}
.seg{background:#E9EDF1;border:0}.seg button{color:var(--sub)}.seg button.on{background:#fff;color:var(--txt);box-shadow:0 1px 3px rgba(16,24,40,.12)}
.nav button{background:#fff;border:1px solid var(--line);color:var(--txt);box-shadow:0 1px 3px rgba(16,24,40,.06)}
.chip{background:#fff;border:1px solid var(--line);color:var(--txt)}.chip.on{background:color-mix(in srgb,var(--c,var(--acc)) 12%,#fff);border-color:color-mix(in srgb,var(--c,var(--acc)) 55%,transparent);color:var(--txt)}
.vivoBtn{background:var(--acc)!important;color:#fff!important;box-shadow:0 6px 18px -6px rgba(11,165,164,.55)!important}
.refresh{background:#fff!important;border:1px solid var(--line)!important;color:var(--txt)!important}
.hoyHero,.hero{background:linear-gradient(160deg,#FFFFFF 0%,#F0FAF9 100%);border:0;box-shadow:0 1px 2px rgba(16,24,40,.04),0 6px 20px rgba(16,24,40,.07)}
.pd{background:#fff;border:0;box-shadow:0 1px 2px rgba(16,24,40,.04),0 4px 14px rgba(16,24,40,.06)}
.toast{background:#15202B;color:#fff;border:0}
.leaflet-container{background:#E4E9EC}
.popPaseo .leaflet-popup-content-wrapper,.popPaseo .leaflet-popup-tip{background:#fff;color:var(--txt);border:0;box-shadow:0 8px 28px rgba(16,24,40,.18)}
.kdE.si{background:#E3F5F4;color:#0B7F7E}.kdE.no{background:#EEF0F3;color:#5E6A75}
.kdRes div{background:#F4F6F8}

.rAbajo{background:rgba(255,255,255,.97);box-shadow:0 -8px 28px rgba(16,24,40,.12);border-top:0}
.evP,.evV,.rSug{background:#F4F6F8}
.mrC{background:#fff;box-shadow:0 2px 10px rgba(16,24,40,.06)}.mrS{background:linear-gradient(160deg,#EAF6F4,#F4F6F8)}
.vivoBtn{color:#fff!important}
`
// Sin efecto cristal (desenfoque). Es lo que más memoria gráfica gasta en el iPhone: con muchos a la vez
// (cabecera, barra, directo, etiquetas del mapa…) la pantalla se quedaba en negro. Los fondos ya son casi opacos.
const CSS_MAPADIA = `/* v53: tiempo donde estás + radar */
.tyBusca{display:flex;gap:8px;margin-bottom:10px}
.tyBusca input{flex:1;min-width:0;border:1px solid var(--line);background:var(--card2);color:var(--txt);border-radius:14px;padding:11px 13px;font-size:16px;font-family:inherit}
.tyBusca button,.tyRec{border:1px solid var(--line);background:var(--card2);color:var(--txt);border-radius:14px;padding:0 13px;font-weight:700;font-size:13.5px;font-family:inherit}
#tyRes{display:flex;flex-direction:column;gap:6px;margin-bottom:6px}
#tyRes button{display:flex;flex-direction:column;align-items:flex-start;border:1px solid var(--line);background:var(--card2);color:var(--txt);border-radius:14px;padding:10px 13px;font-family:inherit;text-align:left}
#tyRes button b{font-size:15px}#tyRes button small{font-size:12px;color:var(--sub)}
#tyRecientes{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin-bottom:8px}#tyRecientes:empty{display:none}
.tyRec{flex:none;padding:7px 12px;border-radius:999px;font-size:12.5px}
#tabTiempo #tyCard{order:-2}#tabTiempo #tyRadarCard{order:-1}
.tyCab{display:flex;flex-direction:column;gap:2px;margin-bottom:10px}
.tyGrande{display:flex;align-items:center;gap:14px}
.tyGrande .tyIco{font-size:62px;line-height:1;color:inherit}
.tyGrande b{display:block;font-size:56px;font-weight:800;letter-spacing:-.04em;line-height:1}
.tyGrande span{color:var(--sub);font-size:15px;font-weight:600}
.tyDatos{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:12px}
.tyDatos div{background:var(--card2);border-radius:12px;padding:8px 9px}
.tyDatos small{display:block;font-size:10.5px;color:var(--sub);font-weight:700;text-transform:uppercase;letter-spacing:.04em}
.tyDatos b{font-size:16px}.tyDatos i{font-style:normal;font-size:11px;color:var(--sub)}
.tyLluv{margin-top:12px;background:var(--card2);border-radius:14px;padding:10px 12px}
.tyLluvT{font-weight:700;font-size:14px;margin-bottom:8px}
.tyBarras{display:flex;gap:5px;height:58px;align-items:flex-end}
.tyBarras div{flex:1;height:100%;display:flex;flex-direction:column;justify-content:flex-end;align-items:center;gap:3px}
.tyBarras i{display:block;width:100%;background:#4D8DFF;border-radius:4px 4px 2px 2px;max-height:40px}
.tyBarras span{font-size:9.5px;color:var(--sub);font-weight:600}
.tyHoras{display:flex;gap:6px;overflow-x:auto;margin:12px -4px 0;padding:0 4px 4px;scrollbar-width:none}
.tyHoras::-webkit-scrollbar{display:none}
.tyH{flex:none;width:50px;background:var(--card2);border-radius:14px;padding:8px 0;display:flex;flex-direction:column;align-items:center;gap:3px}
.tyH span{font-size:11px;color:var(--sub);font-weight:700}.tyH em{font-style:normal;font-size:20px}.tyH b{font-size:15px}
.tyH small,.tyD small{font-size:10.5px;color:var(--dim);font-weight:700}.tyH small.si,.tyD small.si{color:#6FA8FF}
.tyDias{margin-top:12px;display:flex;flex-direction:column}
.tyD{display:grid;grid-template-columns:56px 28px 48px 30px 1fr 32px;align-items:center;gap:6px;padding:7px 0;border-top:1px solid var(--line);font-size:14px}
.tyD:first-child{border-top:0}.tyD span{font-weight:700}.tyD em{font-style:normal;font-size:19px;text-align:center}
.tyD i{font-style:normal;color:var(--sub);text-align:right}.tyD b{text-align:right}
.tyRango{position:relative;height:6px;border-radius:3px;background:var(--card2)}
.tyRango s{position:absolute;top:0;bottom:0;border-radius:3px;background:linear-gradient(90deg,#4D8DFF,#F2B33D,#FF7A66)}
.tyFuente{font-size:11px;color:var(--dim);margin-top:8px;text-align:right}
#tyRadarW{position:relative;height:52vh;min-height:300px;border-radius:16px;overflow:hidden;background:#1a1f24}
#tyRadar{position:absolute;inset:0}
#tyRadT{position:absolute;left:10px;top:10px;z-index:500;padding:7px 11px;border-radius:11px;background:rgba(10,14,12,.72);color:#fff;font:800 15px/1 ui-monospace,Menlo,monospace}
#tyRadT.prev{background:rgba(242,179,61,.92);color:#1b1300}
#tyPlay,#tyCentrar{position:absolute;right:10px;z-index:500;width:44px;height:44px;border-radius:14px;border:0;background:rgba(10,14,12,.72);color:#fff;font-size:18px}
#tyPlay{bottom:22px}#tyCentrar{bottom:72px}
.tyBarraW{position:absolute;left:0;right:0;bottom:0;height:5px;background:rgba(255,255,255,.15);z-index:500}
#tyBarraR{height:100%;background:#4D8DFF;transition:width .3s}
.tyLeyR{display:flex;align-items:center;gap:8px;margin-top:8px;font-size:11px;color:var(--sub);font-weight:600}
.tyLeyR i{flex:1;height:7px;border-radius:4px;background:linear-gradient(90deg,#9ee3ff,#29a8f2,#1b6fe0,#f5d742,#f59a23,#e5352b,#c428c4)}
/* v66: Ir a por él */
#sgVista{position:fixed;inset:0;z-index:2800;background:#111}
#sgMapa{position:absolute;inset:0}
.sgCab{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 10px);z-index:500;display:flex;align-items:center;gap:12px;padding:12px 12px 12px 14px;border-radius:20px;background:rgba(10,14,12,.82);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);color:#fff;box-shadow:0 8px 24px rgba(0,0,0,.4)}
.sgCab>div{flex:1;display:flex;flex-direction:column}.sgCab b{font-size:20px;font-weight:800;letter-spacing:-.02em}.sgCab small{font-size:12.5px;color:#B8C4BC;margin-top:2px}
.sgFle{width:46px;height:46px;border-radius:50%;display:grid;place-items:center;background:var(--acc);color:#0b120d;font-size:22px;transition:transform .4s ease;flex:none}
#sgX{width:40px;height:40px;border-radius:50%;border:0;background:rgba(255,255,255,.14);color:#fff;font-size:17px}
.sgAviso{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 92px);z-index:500;display:none;align-items:center;gap:10px;padding:11px 12px;border-radius:16px;background:#F2B33D;color:#1b1300;font-weight:700;font-size:13.5px}
.sgAviso.on{display:flex}.sgAviso button{margin-left:auto;border:0;border-radius:11px;padding:8px 11px;background:#1b1300;color:#fff;font-weight:800;font-family:inherit;white-space:nowrap}
.sgCentrar{position:absolute;right:12px;bottom:calc(env(safe-area-inset-bottom) + 96px);z-index:500;border:0;border-radius:14px;padding:10px 13px;background:rgba(10,14,12,.8);color:#fff;font-weight:700;font-family:inherit}
.sgPie{position:absolute;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 14px);z-index:500;display:flex;gap:8px}
.sgPie button{flex:1;border:0;border-radius:16px;padding:15px 6px;background:rgba(10,14,12,.82);color:#fff;font-weight:800;font-size:14.5px;font-family:inherit;-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px)}
.sgPie .sgNav{background:var(--acc);color:#0b120d;flex:1.3}
#navSel .navSg{border-color:var(--acc)}
#kpis.k4{display:grid!important;grid-template-columns:repeat(4,minmax(0,1fr))!important}#kpis.k4 .kpi .v{font-size:18px}#kpis.k4 .kpi .l{font-size:9.5px}
/* v64: versión discreta arriba en Más */
.verTop{text-align:right;font-size:11.5px;font-weight:700;color:var(--dim);margin:2px 4px 8px;letter-spacing:.03em}
.verTop.nueva{color:var(--acc)}
/* v59: personalizar (ocultar tarjetas) */
body:not(.personaliza) .card.cOculta{display:none!important}
body.personaliza .card.cOculta{opacity:.45;filter:grayscale(.6)}
body.personaliza .card[id]{position:relative}
.cOjo{display:block;width:100%;margin:-4px 0 10px;border:1px dashed var(--line);background:var(--card2);color:var(--txt);border-radius:12px;padding:9px;font-weight:700;font-size:13.5px;font-family:inherit}
.cOjo.off{border-style:solid;border-color:var(--acc);color:var(--acc)}
#persBanner{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 76px);z-index:2500;display:flex;align-items:center;gap:8px;padding:10px 10px 10px 14px;border-radius:16px;background:var(--acc);color:#0b120d;font-weight:700;font-size:13px;box-shadow:0 8px 24px rgba(0,0,0,.35)}
#persBanner span{flex:1}#persBanner button{border:0;border-radius:11px;padding:8px 11px;font-weight:800;font-family:inherit;background:rgba(0,0,0,.15);color:#0b120d}
#persBanner #persOk{background:#0b120d;color:#fff}
body.personaliza #persBtn{background:var(--acc);color:#0b120d}
.top .acciones{gap:6px}.top .vivoBtn{white-space:nowrap}#persBtn{width:40px;height:40px;min-width:40px;padding:0}#persBtn .i{width:18px;height:18px}
@media (max-width:400px){.top .vivoBtn{padding-left:12px;padding-right:12px}}
body.tab-paseos .top .vivoBtn{font-size:0!important;gap:0;padding:0!important;width:44px;min-width:44px;height:44px;justify-content:center}body.tab-paseos .top .vivoBtn .i{width:18px;height:18px;margin:0}
/* v59: ordenar pestañas */
.tabFantasma{position:fixed;z-index:3000;pointer-events:none;border:0;background:var(--card);color:var(--acc);border-radius:14px;display:flex;flex-direction:column;align-items:center;gap:3px;padding:7px 0;font-size:10px;font-weight:800;box-shadow:0 10px 26px rgba(0,0,0,.45);transform:scale(1.18)}
.tabFantasma .i{width:22px;height:22px}
.tabbar.tabEdit button.tabArr{opacity:.25;transform:none!important;background:none}
body.desIzq .top,body.desIzq #cuerpo,body.desIzq #tabHoy,body.desIzq #tabTiempo,body.desIzq #tabMapa,body.desIzq #tabLuz,body.desIzq #tabCollares,body.desIzq #tabDescanso{animation:desI .28s ease}
body.desDer .top,body.desDer #cuerpo,body.desDer #tabHoy,body.desDer #tabTiempo,body.desDer #tabMapa,body.desDer #tabLuz,body.desDer #tabCollares,body.desDer #tabDescanso{animation:desD .28s ease}
@keyframes desI{from{transform:translateX(40px);opacity:.3}to{transform:none;opacity:1}}
@keyframes desD{from{transform:translateX(-40px);opacity:.3}to{transform:none;opacity:1}}
.tabbar{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none}
.tabbar.tabEdit{touch-action:none}
.tabbar.tabEdit button{animation:tabTiembla .28s ease-in-out infinite alternate}
.tabbar.tabEdit button.tabArr{animation:none;transform:scale(1.22) translateY(-6px);color:var(--acc);background:color-mix(in srgb,var(--acc) 14%,transparent);border-radius:12px;z-index:2}
@keyframes tabTiembla{from{transform:rotate(-2.5deg)}to{transform:rotate(2.5deg)}}
/* v58: elegir navegador */
#navSel{position:fixed;inset:0;z-index:3000}
#navSel .navFondo{position:absolute;inset:0;background:rgba(0,0,0,.5);opacity:0;transition:opacity .25s}
#navSel .navHoja{position:absolute;left:0;right:0;bottom:0;background:var(--card);border-radius:24px 24px 0 0;padding:10px 16px calc(env(safe-area-inset-bottom) + 16px);transform:translateY(100%);transition:transform .25s ease;display:flex;flex-direction:column;gap:8px}
#navSel.on .navFondo{opacity:1}#navSel.on .navHoja{transform:none}
.navAsa{width:40px;height:5px;border-radius:3px;background:var(--line);margin:0 auto 6px}
#navSel h3{margin:4px 0 0;font-size:19px}#navSel p{margin:0 0 6px;color:var(--sub);font-size:13px}
#navSel button{display:flex;align-items:center;gap:12px;border:1px solid var(--line);background:var(--card2);color:var(--txt);border-radius:16px;padding:14px;font-size:16px;font-weight:700;font-family:inherit;text-align:left}
#navSel button span{font-size:24px}#navSel button em{margin-left:auto;font-style:normal;font-size:11.5px;color:var(--acc);font-weight:700}
#navSel .navNo{justify-content:center;background:none;color:var(--sub)}
/* v57: desplegable Coche en Hoy */
.kdCoche{margin-top:10px;border:1px solid var(--line);border-radius:14px;padding:0 12px;background:var(--card2)}
.kdCoche>summary{list-style:none;cursor:pointer;padding:12px 0;font-weight:700;font-size:14.5px;display:flex;align-items:center;gap:8px}
.kdCoche>summary::-webkit-details-marker{display:none}
.kdCoche>summary span{font-weight:600;font-size:12.5px;color:var(--sub);flex:1}
.kdCoche>summary:after{content:'▾';color:var(--sub);transition:transform .2s}
.kdCoche[open]>summary:after{transform:rotate(180deg)}
.kdCoche[open]{padding-bottom:10px}
/* v53: pestaña Mapa */
body:not(.tab-mapa) #tabMapa{display:none!important}
body.tab-mapa .biciFab{display:none!important}
body.tab-mapa .soloPaseos{display:none!important}
#tabMapa{display:flex;flex-direction:column;gap:12px;padding-top:6px}
#mdCal{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:12px 12px 10px}
.mdCabe{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.mdCabe>div{text-align:center;display:flex;flex-direction:column}
.mdCabe b{font-size:17px;letter-spacing:-.01em}.mdCabe span{font-size:11.5px;color:var(--sub);margin-top:1px}
.mdCabe button{width:38px;height:38px;border-radius:12px;border:1px solid var(--line);background:var(--card2);color:var(--txt);font-size:20px;line-height:1}
.mdCabe button:disabled{opacity:.3}
.mdGrid{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px}
.mdGrid>i{font-style:normal;text-align:center;font-size:10.5px;font-weight:700;color:var(--dim);padding-bottom:2px}
.mdD{position:relative;aspect-ratio:1/.98;border:0;border-radius:11px;background:var(--card2);color:var(--sub);display:flex;flex-direction:column;align-items:center;justify-content:center;gap:0;padding:0;font:inherit;transition:transform .15s}
.mdD b{font-size:13px;font-weight:700;line-height:1.1}
.mdD small{font-size:9px;font-weight:700;opacity:.9;line-height:1.1;margin-bottom:7px}
.mdD.con{background:color-mix(in srgb,var(--acc) calc(var(--f,.3)*100%),var(--card2));color:var(--txt)}
.mdD.fut{opacity:.28}
.mdD.hoy{box-shadow:inset 0 0 0 2px var(--acc)}
.mdD.sel{outline:2.5px solid var(--txt);outline-offset:1px;transform:scale(1.06);z-index:1}
.mdPts{position:absolute;bottom:4px;display:flex;gap:2px}.mdPts em{width:5px;height:5px;border-radius:50%;box-shadow:0 0 0 1px rgba(0,0,0,.25)}
#mdMapaW{position:relative;border-radius:22px;overflow:hidden;border:1px solid var(--line);height:58vh;min-height:330px;background:var(--card2)}
#mdMapa{position:absolute;inset:0}
.mdTop{position:absolute;left:10px;right:10px;top:10px;z-index:500;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;pointer-events:none}
.mdTop::-webkit-scrollbar{display:none}
.mdChip{pointer-events:auto;flex:none;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:7px 12px;font-weight:700;font-size:12.5px;line-height:1;font-family:inherit;color:#fff;background:rgba(10,14,12,.62);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 2px 10px rgba(0,0,0,.25)}
.mdChip.on{background:#fff;color:#111}
.mdChip em,.mdPas em{width:10px;height:10px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.85)}
.mdBtns{position:absolute;right:10px;bottom:12px;z-index:500;display:flex;flex-direction:column;gap:8px}
.mdBtns button{width:44px;height:44px;border-radius:14px;border:0;background:rgba(10,14,12,.68);color:#fff;font-size:18px;-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);box-shadow:0 3px 12px rgba(0,0,0,.3)}
#mdPlay{background:var(--acc);color:#0b120d}
#mdReloj{position:absolute;left:12px;bottom:14px;z-index:500;padding:7px 12px;border-radius:12px;background:rgba(10,14,12,.68);color:#fff;font:800 17px/1 ui-monospace,Menlo,monospace;opacity:0;transition:opacity .3s;pointer-events:none}
#mdReloj.on{opacity:1}
.mdDia{background:var(--card);border:1px solid var(--line);border-radius:22px;padding:14px}
.mdDiaCab{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.mdDiaCab h2{margin:0;font-size:17px}
.mdDiaCab button,.mdPie button{border:1px solid var(--line);background:var(--card2);color:var(--txt);border-radius:12px;padding:8px 12px;font-weight:700;font-size:12.5px;font-family:inherit}
.mdPas{width:100%;display:flex;align-items:center;gap:12px;border:0;border-top:1px solid var(--line);background:none;color:var(--txt);padding:11px 2px;text-align:left;font-family:inherit}
.mdPas:first-child{border-top:0}
.mdPas span{flex:1;display:flex;flex-direction:column}.mdPas b{font-size:14.5px}.mdPas small{font-size:12px;color:var(--sub);margin-top:2px}
.mdPas strong{font-size:15px;font-variant-numeric:tabular-nums}
.mdPie{display:flex;gap:8px;flex-wrap:wrap;margin-top:10px}
body.mdFull #mdMapaW{position:fixed;inset:0;height:auto;z-index:1500;border-radius:0;border:0}
body.mdFull .mdTop{top:calc(env(safe-area-inset-top) + 10px)}
body.mdFull .mdBtns{bottom:calc(env(safe-area-inset-bottom) + 16px)}
`
const CSS_SIN_CRISTAL = `
*,*::before,*::after{-webkit-backdrop-filter:none!important;backdrop-filter:none!important}
`
const CSS_FORMA = `
/* ===== Forma y letra (valen para todos los temas) ===== */
.temaG{display:grid;grid-template-columns:repeat(3,1fr);gap:10px;margin:6px 0 14px}
.temaB{border:2px solid transparent;border-radius:16px;padding:0;overflow:hidden;background:none;font:inherit;color:var(--txt);text-align:left}
.temaB.on{border-color:var(--acc)}
.temaP{height:62px;padding:8px;display:flex;flex-direction:column;gap:5px}
.temaP i{display:block;height:16px;border-radius:5px}.temaP em{display:block;width:26px;height:10px;border-radius:5px}
.temaB b{display:block;font-size:12.5px;padding:6px 8px 7px;background:var(--card2)}
.temaL{font-size:12px;font-weight:800;color:var(--sub);text-transform:uppercase;letter-spacing:.4px;margin:4px 0 6px}
.temaS{display:flex;gap:8px;margin-bottom:14px}.temaS button{flex:1;border:2px solid var(--line);background:var(--card2);color:var(--txt);border-radius:12px;padding:10px 4px;font:inherit;font-size:13.5px;font-weight:700;display:flex;flex-direction:column;align-items:center;gap:6px}
.temaS button.on{border-color:var(--acc)}.temaS svg{width:30px;height:22px}
body.f-recto .card,body.f-recto .pd,body.f-recto .hoyHero,body.f-recto .hero,body.f-recto .mrC,body.f-recto .evP,body.f-recto .kdRes div,body.f-recto .temaB{border-radius:6px!important;box-shadow:none!important;border:1px solid var(--line2)!important}
body.f-recto .seg,body.f-recto .seg button,body.f-recto .chip,body.f-recto .nav button,body.f-recto .vivoBtn,body.f-recto .refresh,body.f-recto .kdB button,body.f-recto .rTop button,body.f-recto .rModo,body.f-recto .rModo button,body.f-recto .temaS button{border-radius:5px!important}
body.f-recto .rAbajo{border-radius:0!important}
body.f-burbuja .card,body.f-burbuja .pd,body.f-burbuja .hoyHero,body.f-burbuja .hero{border-radius:32px!important}
body.f-burbuja .card{padding:20px 20px!important}
body.f-burbuja .mrC,body.f-burbuja .evP,body.f-burbuja .kdRes div{border-radius:24px!important}
body.f-burbuja .seg,body.f-burbuja .seg button,body.f-burbuja .chip,body.f-burbuja .kdB button,body.f-burbuja .temaS button{border-radius:999px!important}
body.f-burbuja .tabbar{left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 6px);padding:6px 6px 4px;border-radius:28px;border:1px solid var(--line2);box-shadow:0 10px 30px rgba(0,0,0,.35)}
body.f-burbuja .rAbajo{border-radius:30px 30px 0 0!important}
body.l-redonda,body.l-redonda button,body.l-redonda input,body.l-redonda textarea{font-family:ui-rounded,"SF Pro Rounded",-apple-system,BlinkMacSystemFont,sans-serif!important}
body.l-diario h1,body.l-diario h2,body.l-diario .big,body.l-diario .pd .v,body.l-diario .mrC b,body.l-diario .temaS .lt{font-family:ui-serif,"New York",Georgia,serif!important;letter-spacing:0!important}
`
const CSS = `
.kdRes{display:flex;gap:8px;margin:2px 0 10px}.kdRes div{flex:1;background:var(--card2);border-radius:12px;padding:8px 10px}.kdRes b{display:block;font-size:18px}.kdRes span{font-size:11.5px;color:var(--sub)}
.kdF{border-top:1px solid var(--line);padding:10px 0}.kdF:first-of-type{border-top:0}
.kdT{display:flex;align-items:center;gap:8px;font-weight:700;font-size:15px}.kdT .kdE{margin-left:auto;font-size:12px;font-weight:700;padding:3px 8px;border-radius:20px}
.kdE.si{background:#1E3A28;color:#6FD08C}.kdE.no{background:#2A2F33;color:#A3ADB8}
.kdP{display:flex;flex-wrap:wrap;gap:4px 12px;margin:5px 0 0 2px;font-size:13.5px}.kdP i{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:5px}
.kdD{font-size:12.5px;color:var(--sub);margin:4px 0 0 2px;line-height:1.4}.kdW{color:#F2B33D}
.kdB{display:flex;gap:8px;margin-top:8px}.kdB button{flex:1;border:1px solid var(--line);background:var(--card2);border-radius:10px;padding:8px 4px;font-size:13px;font-weight:600}
.kdB button.r{color:#FF8A73}.kdB button.g{color:#6FD08C}
:root{--bg:#090D0B;--card:#121915;--card2:#18211C;--line:#212C25;--txt:#EEF4F0;--sub:#8CA394;--dim:#5C7064;--acc:#6FD08C;--up:#6FD08C;--down:#FF8A73}
*{box-sizing:border-box;-webkit-tap-highlight-color:transparent;-webkit-user-select:none;user-select:none}
html,body{margin:0;background:var(--bg);color:var(--txt);font-family:-apple-system,BlinkMacSystemFont,"SF Pro Text",sans-serif;-webkit-font-smoothing:antialiased}
body{padding:0 16px calc(env(safe-area-inset-bottom) + 92px)}
input,textarea{-webkit-user-select:text;user-select:text;font:inherit}
.cab{position:sticky;top:0;z-index:1200;margin:0 -16px 6px;padding:calc(env(safe-area-inset-top) + 8px) 16px 4px;background:color-mix(in srgb,var(--bg) 88%,transparent);-webkit-backdrop-filter:blur(18px) saturate(1.4);backdrop-filter:blur(18px) saturate(1.4);border-bottom:1px solid var(--line)}
.cab .top{margin:0 0 10px}.cab h1{font-size:28px}
.cab .nav{margin:2px 0 6px}
button{font:inherit;color:inherit;cursor:pointer}
.top{display:flex;justify-content:space-between;align-items:flex-end;margin:4px 0 14px}
h1{font-size:32px;font-weight:800;letter-spacing:-.8px;margin:0}
.sub{color:var(--sub);font-size:13px}
.dim{color:var(--dim);font-size:12px}
.seg{display:flex;background:var(--card);border:1px solid var(--line);border-radius:12px;padding:3px;margin-bottom:10px}
.seg button{flex:1;border:0;background:none;color:var(--sub);font-weight:600;font-size:13.5px;padding:8px 0;border-radius:9px;transition:background .2s,color .2s}
.seg button.on{background:#25352B;color:var(--txt);box-shadow:0 1px 3px rgba(0,0,0,.3)}
.nav{display:flex;align-items:center;justify-content:space-between;margin:4px 0 12px}
.nav button{width:38px;height:38px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:20px;line-height:1;color:var(--txt)}
.nav button:disabled{opacity:.25}
.nav .lbl{text-align:center;flex:1}
.nav .lbl b{display:block;font-size:17px;font-weight:700}
.nav .lbl b::first-letter{text-transform:uppercase}
.chips{display:flex;gap:8px;margin-bottom:14px;overflow-x:auto;scrollbar-width:none}
.chip{border:1px solid var(--line);background:var(--card);padding:8px 15px;border-radius:22px;font-size:14px;font-weight:600;white-space:nowrap;transition:all .2s}
.chip.on{border-color:var(--c,var(--acc));background:color-mix(in srgb,var(--c,var(--acc)) 14%,var(--card))}
.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:7px;vertical-align:0}
.hero{background:linear-gradient(145deg,#17251D,#0F1613);border:1px solid var(--line);border-radius:22px;padding:18px;margin-bottom:12px}
.hero .l{color:var(--sub);font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
.hero .big{font-size:52px;font-weight:800;letter-spacing:-2px;line-height:1.05;margin-top:6px}
.hero .big small{font-size:20px;color:var(--sub);font-weight:700;letter-spacing:0;margin-left:4px}
.delta{display:inline-block;font-size:12.5px;font-weight:700;padding:3px 8px;border-radius:8px;margin-top:8px}
.delta.up{background:rgba(111,208,140,.14);color:var(--up)}.delta.down{background:rgba(255,138,115,.14);color:var(--down)}.delta.eq{background:#1E2924;color:var(--sub)}
.reparto{margin-top:16px}
.reparto .barra{display:flex;height:10px;border-radius:5px;overflow:hidden;background:#1E2924}
.reparto .barra div{height:100%;transition:width .4s}
.reparto .ley{display:flex;justify-content:space-between;margin-top:8px;font-size:13px;font-weight:600}
.kpis{display:grid;grid-template-columns:repeat(3,1fr);gap:8px;margin-bottom:12px}
.kpi{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:12px}
.kpi .l{color:var(--sub);font-size:11px;font-weight:700;text-transform:uppercase;letter-spacing:.4px}
.kpi .v{font-size:21px;font-weight:800;margin-top:5px;letter-spacing:-.4px;white-space:nowrap}
.kpi .v small{font-size:12px;color:var(--sub);font-weight:700;margin-left:2px}
.card{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:15px;margin-bottom:12px}
.card h2{font-size:17px;font-weight:700;margin:0 0 12px;display:flex;justify-content:space-between;align-items:center}
.card h2 .sub{font-size:12px;font-weight:600}
.chartbox{position:relative;height:210px}
.hint{color:var(--dim);font-size:11.5px;margin-top:8px;text-align:center}
#mapa{height:360px;border-radius:14px;overflow:hidden;background:#1a241e}
.capas{display:flex;background:var(--card2);border:1px solid var(--line);border-radius:9px;padding:2px}
.capas button{border:0;background:none;color:var(--sub);font-size:12px;font-weight:600;padding:5px 10px;border-radius:7px}
.capas button.on{background:#2A3B30;color:var(--txt)}
.recs{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}
.rec{background:var(--card2);border:1px solid var(--line);border-radius:14px;padding:11px 10px;text-align:left}
.rec .i{font-size:20px}
.rec .v{font-size:17px;font-weight:800;margin-top:4px}
.rec .l{font-size:11px;color:var(--sub);font-weight:600;margin-top:2px;line-height:1.3}
.p{display:flex;align-items:center;gap:12px;padding:12px 6px;border-top:1px solid var(--line);border-radius:10px;transition:background .2s}
.p:first-child{border-top:0}
.p .av{width:38px;height:38px;border-radius:12px;display:flex;align-items:center;justify-content:center;font-size:18px;flex:none}
.p .m{flex:1;min-width:0}
.p .t{font-weight:700;font-size:15px}
.p .d{color:var(--sub);font-size:12px;margin-top:2px}
.p .k{font-weight:800;font-size:18px;text-align:right;white-space:nowrap}
.p .k small{display:block;color:var(--sub);font-size:11px;font-weight:600}
.p.sel{background:#1F2C24}
.refresh{width:42px;height:42px;border-radius:50%;border:1px solid var(--line);background:var(--card);font-size:21px;color:var(--txt);display:flex;align-items:center;justify-content:center}
.refresh.gira{animation:g 1s linear infinite;color:var(--acc)}@keyframes g{to{transform:rotate(360deg)}}
#cuerpo{display:flex;flex-direction:column}
.volver{border:0;background:none;color:var(--acc);font-weight:700;font-size:15px;padding:2px 0 8px}
body.dia #mapa{height:52vh}
.perros{margin-bottom:12px}
.hoyHero{background:radial-gradient(420px 200px at 100% 0%,rgba(111,208,140,.18),transparent 70%),linear-gradient(145deg,#17251D,#0F1613);border:1px solid var(--line);border-radius:22px;padding:16px 18px;margin-bottom:10px}
.hoyHero .l{color:var(--sub);font-size:12px;font-weight:700;letter-spacing:.6px;text-transform:uppercase}
.hoyHero .big{font-size:56px;font-weight:800;letter-spacing:-2px;line-height:1.02;margin-top:4px}
.hoyHero .big small{font-size:20px;color:var(--sub);font-weight:700;letter-spacing:0;margin-left:4px}
.hoyHero .sub{margin-top:4px}
.pdg{display:grid;grid-template-columns:repeat(auto-fit,minmax(140px,1fr));gap:8px}
.pd .z{color:var(--sub);font-size:11.5px;margin-top:6px;font-weight:600}
.sl{margin-top:10px}.sl:first-child{margin-top:0}
.sl .n{display:flex;justify-content:space-between;align-items:baseline;font-weight:700;font-size:14px;margin-bottom:7px}
.sl .n small{color:var(--sub);font-weight:600;font-size:11.5px}
.sbar{display:flex;height:14px;border-radius:7px;overflow:hidden;background:#1E2924}
.sbar div{height:100%}
.sk{display:grid;grid-template-columns:repeat(4,1fr);gap:6px;margin-top:8px}
.sk div{background:var(--card2);border:1px solid var(--line);border-radius:12px;padding:8px 8px 7px}
.sk span{display:block;font-size:10px;color:var(--sub);font-weight:700;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.sk b{display:block;font-size:15px;font-weight:800;margin-top:2px;white-space:nowrap}
.sk i{display:inline-block;width:8px;height:8px;border-radius:2px;margin-right:4px;vertical-align:0}
.lugBtn{border:1px solid var(--line);background:var(--card2);color:var(--txt);font-size:12px;font-weight:700;padding:6px 10px;border-radius:9px;margin-right:6px}
.lugBtn.on{background:#2A3B30;border-color:var(--acc);color:var(--acc)}
.lugForm{background:var(--card2);border:1px solid var(--acc);border-radius:14px;padding:12px;margin-top:10px}
.lugForm input{width:100%;background:var(--bg);border:1px solid var(--line);color:var(--txt);border-radius:10px;padding:10px;font-size:15px;margin:6px 0 10px;outline:0}
.lugForm .rr{display:flex;gap:6px;margin-bottom:10px;flex-wrap:wrap}.lugForm .rr button{flex:1 0 28%}
.lugForm .rr button{flex:1;border:1px solid var(--line);background:var(--bg);border-radius:9px;padding:7px 0;font-size:13px;font-weight:700;color:var(--sub)}
.lugForm .rr button.on{border-color:var(--acc);color:var(--acc)}
.lugForm .bb{display:flex;gap:8px}.lugForm .bb button{flex:1;border:0;border-radius:11px;padding:11px;font-weight:700;font-size:14px}
.ok1{background:var(--acc);color:#08130C}.no1{background:var(--card);color:var(--sub);border:1px solid var(--line)!important}
.lg{display:flex;align-items:center;gap:10px;padding:11px 2px;border-top:1px solid var(--line)}.lg:first-child{border-top:0}
.lg .m{flex:1;min-width:0}.lg .m b{display:block;font-size:14.5px}.lg .m span{font-size:12px;color:var(--sub)}
.lg button{border:1px solid var(--line);background:var(--card2);color:var(--sub);font-size:12px;font-weight:700;padding:6px 10px;border-radius:9px}
.pd{background:var(--card);border:1px solid var(--line);border-left:4px solid var(--c);border-radius:16px;padding:12px;text-align:left;transition:background .2s}
.pd.on{background:color-mix(in srgb,var(--c) 16%,var(--card));border-color:var(--c)}
.pd .n{font-weight:700;font-size:14px}.pd .v{font-size:26px;font-weight:800;margin-top:4px;letter-spacing:-.5px}.pd .v small{font-size:13px;color:var(--sub);margin-left:3px}
.pd .d{color:var(--sub);font-size:12px;margin-top:2px}
.dl{display:flex;align-items:center;gap:10px;padding:12px 4px;border:0;border-top:1px solid var(--line);width:100%;background:none;text-align:left}
.dl:first-child{border-top:0}
.dl .f{width:70px;flex:none}.dl .f b{display:block;font-size:14px}.dl .f b::first-letter{text-transform:uppercase}.dl .f span{font-size:12px;color:var(--sub)}
.dl .bar{flex:1;height:9px;border-radius:5px;background:#1A231E;display:flex;overflow:hidden}
.dl .bar div{height:100%}
.dl .km{width:66px;text-align:right;font-weight:800;font-size:15px;white-space:nowrap}
.dl .km.cero{color:var(--dim);font-weight:600}
.dl .fl{color:var(--dim);font-size:18px;width:10px}
.fix{border:1px solid var(--line);background:var(--card2);color:var(--sub);font-size:12px;font-weight:600;padding:6px 10px;border-radius:9px;margin-top:7px}
.fix.undo{color:var(--acc)}
.popPaseo .leaflet-popup-content-wrapper{background:#141A1E;color:#F3F6F8;border-radius:16px;border:1px solid rgba(255,255,255,.12);box-shadow:0 10px 30px rgba(0,0,0,.5)}
.popPaseo .leaflet-popup-tip{background:#141A1E}
.popPaseo .leaflet-popup-content{margin:12px 14px;font-size:12.5px;line-height:1.5;color:#C9D1D7}
.popPaseo a.leaflet-popup-close-button{color:#8B969E;font-size:20px;padding:6px 8px 0 0}
.popP b{display:flex;align-items:center;font-size:15px;color:#F3F6F8;margin-bottom:3px;padding-right:18px}
.popE{margin-left:8px;font-size:10.5px;font-weight:800;color:#8B969E;background:rgba(255,255,255,.07);border-radius:999px;padding:2px 8px}
.popM{color:#F2B33D;font-size:11.5px;margin-top:5px;line-height:1.35}
.popB{display:flex;gap:6px;margin-top:10px;flex-wrap:wrap}
.popB button{flex:1 1 40%;border:1px solid rgba(255,255,255,.14);background:rgba(255,255,255,.06);color:#F3F6F8;border-radius:10px;padding:9px 6px;font-size:12px;font-weight:700;white-space:nowrap}
.popB .popDel{color:#FF7A66}
.popB .popDel.seguro{background:#FF5B4D;border-color:#FF5B4D;color:#fff}
.hEd{width:22px;height:22px;border-radius:50%;background:#fff;border:4px solid;box-shadow:0 1px 6px rgba(0,0,0,.45);transition:transform .15s}
.hEd.on{background:#F2B33D;transform:scale(1.3)}
.edKm{font-size:24px;font-weight:800;letter-spacing:-.5px;margin:8px 0 6px}.edKm small{font-size:12px;color:var(--sub);font-weight:600;margin-left:6px}
.edBtns{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0 10px}.edBtns button{flex:1 1 30%;border:1px solid var(--line2);background:var(--bg);border-radius:10px;padding:9px 4px;font-size:12px;font-weight:700;color:var(--txt);white-space:nowrap}
.pdfOv{position:fixed;inset:0;z-index:3500;background:rgba(0,0,0,.6);display:none;align-items:center;justify-content:center;padding:20px}
.pdfOv.on{display:flex}
.pdfCaja{width:100%;max-width:380px;background:var(--card2);border:1px solid var(--line2);border-radius:22px;padding:20px 18px;text-align:center}
.pdfCaja b{display:block;font-size:18px;margin:6px 0 12px}
#pdfPasos{text-align:left;font-size:13px;line-height:1.5;color:var(--sub);max-height:45vh;overflow:auto}
#pdfPasos div{padding:3px 0}#pdfPasos .bien{color:#46D483;font-weight:700}#pdfPasos .mal{color:#FF7A66;font-weight:700}
#pdfCerrar{margin-top:14px;width:100%;border:0;border-radius:12px;padding:12px;font-weight:800;font-size:15px;background:var(--acc);color:#05140B}
.slh{display:flex;align-items:center;font-weight:800;font-size:15px;margin:4px 0 10px}
.hgrid{display:grid;grid-template-columns:1fr 1fr;gap:8px}
.hc{position:relative;overflow:hidden;background:rgba(255,255,255,.03);border:1px solid var(--line);border-radius:14px;padding:11px 11px 10px}
.hc:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--c)}
.hc span{display:block;font-size:10.5px;font-weight:800;color:var(--dim);text-transform:uppercase;letter-spacing:.4px}
.hc b{display:block;font-size:22px;font-weight:800;letter-spacing:-.6px;margin-top:3px}
.hc b small{font-size:11px;color:var(--sub);font-weight:700;margin-left:3px;letter-spacing:0}
.hc em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:1px;line-height:1.3}
.hc.vacia b{color:var(--dim)}.hc.vacia:before{opacity:.35}
.hpie{font-size:11.5px;color:var(--sub);margin:10px 0 16px;line-height:1.45}
.tecnico{margin-top:6px;border-top:1px solid var(--line);padding-top:12px}
.tecnico summary{font-size:13px!important;color:var(--sub)}
.tl{display:flex;justify-content:space-between;gap:10px;padding:5px 0;border-top:1px solid var(--line);font-size:11px}
.tl span{color:var(--sub);word-break:break-all}.tl b{font-weight:700;text-align:right;word-break:break-all}
.hrow{padding:10px 0;border-top:1px solid var(--line)}.slh+.hrow{border-top:0}
.htop{display:flex;justify-content:space-between;align-items:baseline;gap:8px}
.htop span{display:flex;align-items:center;gap:7px;font-weight:700;font-size:13.5px}.htop span i{width:8px;height:8px;border-radius:2px}
.htop b{font-size:16px;font-weight:800;white-space:nowrap}.htop b small{font-size:11px;color:var(--sub);font-weight:600}
.hsvg{width:100%;height:58px;display:block;margin-top:6px}
.hmeta{font-size:11px;color:var(--dim);margin-top:2px}
.ajObj{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:12px}
.ajObj label{display:block;background:rgba(255,255,255,.03);border:1px solid var(--line);border-top:3px solid var(--c);border-radius:14px;padding:10px}
.ajObj label>span{display:flex;align-items:center;font-weight:800;font-size:13.5px}
.ajObj input{width:100%;margin-top:6px;background:var(--bg);border:1px solid var(--line2);color:var(--txt);border-radius:10px;padding:9px;font-size:18px;font-weight:800;outline:0}
.ajObj small{display:block;font-size:11px;color:var(--sub);margin-top:4px}
.ajSw,.ajFila{display:flex;align-items:center;justify-content:space-between;gap:10px;width:100%;border:0;border-top:1px solid var(--line);background:none;padding:12px 2px;text-align:left;color:var(--txt)}
.ajSw span,.ajFila>span{flex:1}.ajSw b,.ajFila b{display:block;font-size:14px}.ajSw em,.ajFila em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:2px}
.ajSw i{width:46px;height:28px;border-radius:999px;background:rgba(255,255,255,.12);position:relative;flex:none;transition:background .2s}
.ajSw i:after{content:"";position:absolute;top:3px;left:3px;width:22px;height:22px;border-radius:50%;background:#fff;transition:transform .2s}
.ajSw.on i{background:var(--acc)}.ajSw.on i:after{transform:translateX(18px)}
.ajHoras{display:flex;gap:6px;margin:-4px 0 6px}.ajHoras button{flex:1;border:1px solid var(--line2);background:var(--bg);color:var(--sub);border-radius:9px;padding:7px 6px;font-size:12px;font-weight:700}
.ajHoras button.on{border-color:var(--acc);color:var(--acc)}
.ajGuardar{width:100%;border:0;border-radius:12px;padding:13px;font-weight:800;font-size:15px;background:var(--acc);color:#05140B}
.cpx{display:flex;align-items:center;gap:10px;padding:10px 2px;border-top:1px solid var(--line)}.cpx:first-of-type{border-top:0}
.cpx>span{font-size:22px}.cpx div{flex:1;min-width:0}.cpx b{display:block;font-size:14px}.cpx em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
.cpx i{font-style:normal;font-size:12px;font-weight:800;color:var(--sub);white-space:nowrap}.cpx.pronto i{color:#F2B33D}.cpx.mal i{color:#FF7A66}
.cf2{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:6px}
.cf2 label{display:block;background:rgba(255,255,255,.03);border:1px solid var(--line);border-radius:14px;padding:10px;font-size:10.5px;font-weight:800;color:var(--dim);text-transform:uppercase;letter-spacing:.4px}
.cf2 b{display:block;font-size:20px;color:var(--txt);text-transform:none;letter-spacing:-.4px;margin-top:4px}.cf2 em{display:block;font-style:normal;font-size:11px;color:var(--sub);text-transform:none;letter-spacing:0;font-weight:600}
.cf2 input,.cAdd input,.cNotas{width:100%;background:var(--bg);border:1px solid var(--line2);color:var(--txt);border-radius:10px;padding:9px;font-size:15px;outline:0;color-scheme:dark;min-height:40px;-webkit-appearance:none}
.cf2 input{margin-top:4px;font-size:14px;text-transform:none}
.cAdd{display:flex;gap:6px;align-items:center;margin-top:8px}.cAdd input{flex:1;min-width:0}
.cAdd button{flex:none;border:0;border-radius:10px;padding:10px 12px;font-weight:800;font-size:13px;background:var(--acc);color:#05140B;white-space:nowrap}
.cLbl{font-size:12px;color:var(--sub);font-weight:700;white-space:nowrap}
.cChips{display:flex;gap:6px;flex-wrap:wrap}.cChips button{border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--sub);border-radius:999px;padding:6px 11px;font-size:12px;font-weight:700}
.cList{margin-top:10px}.cList>div{display:flex;align-items:center;gap:8px;padding:8px 2px;border-top:1px solid var(--line);font-size:13px}
.cList span{flex:1;min-width:0;color:var(--sub)}.cList span b{color:var(--txt)}.cList em{display:block;font-style:normal;font-size:11.5px;color:var(--dim)}
.cList>div>b{font-weight:800}.cList button{border:1px solid var(--line2);background:none;color:var(--dim);border-radius:8px;padding:4px 9px;font-size:12px;font-weight:700}
.cList button.seguro{background:#FF5B4D;border-color:#FF5B4D;color:#fff}
.cTel{flex:none;text-decoration:none;border-radius:10px;padding:10px 12px;font-weight:800;font-size:13px;background:#5AB0FF;color:#05140B}
.cNotas{margin-top:8px;resize:vertical;font-size:14px;line-height:1.4}
.fix.bien{margin-left:6px;color:var(--acc)}
.cmp{font-size:13.5px}.cmpH,.cmpR{display:grid;grid-template-columns:1.3fr 1fr 1fr;gap:8px;align-items:center;padding:8px 2px;border-top:1px solid var(--line)}
.cmpH{border-top:0;padding-top:0}.cmpH b{text-align:right;font-size:14px}.cmpR>span{color:var(--sub);font-weight:600;display:flex;align-items:center}
.cmpR b{text-align:right;font-weight:800;white-space:nowrap}.cmpR b.gana{color:var(--c)}
#yo .cmpR{grid-template-columns:1fr auto}
.lst{position:relative;padding:10px 2px;border-top:1px solid var(--line)}.lst:first-child{border-top:0}
.lst div{display:flex;justify-content:space-between;gap:8px;position:relative;z-index:1}.lst b{font-size:14px}.lst span{font-size:12.5px;color:var(--sub);white-space:nowrap}
.lst i{display:block;height:4px;border-radius:2px;background:var(--acc);margin-top:6px;opacity:.8}
.dbar{position:relative;height:14px;border-radius:7px;background:rgba(255,255,255,.05);overflow:hidden}.dbar i{position:absolute;top:0;bottom:0}
.dtot{display:flex;flex-wrap:wrap;gap:6px 12px;margin:8px 0 6px;font-size:12px;color:var(--sub)}.dtot span{display:flex;align-items:center;gap:5px}.dtot i{width:8px;height:8px;border-radius:2px}.dtot b{color:var(--txt)}
.dlist{margin-bottom:14px}
.dmom{display:flex;align-items:center;gap:10px;width:100%;border:0;border-top:1px solid var(--line);background:none;padding:9px 2px;text-align:left;color:var(--txt)}
.dico{width:34px;height:34px;border-radius:11px;display:grid;place-items:center;font-size:16px;flex:none}
.dmom div{flex:1;min-width:0}.dmom b{display:block;font-size:14px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.dmom span{display:block;font-size:12px;color:var(--sub);margin-top:1px}
.dnow{font-style:normal;font-size:10px;font-weight:800;color:#05140B;background:var(--acc);border-radius:999px;padding:1px 7px;margin-left:4px;vertical-align:1px}
.tbars{display:flex;gap:3px;height:120px;align-items:stretch}
.tbars>div{flex:1;display:flex;flex-direction:column;align-items:center;justify-content:flex-end;min-width:0}
.tbars b{font-size:10.5px;font-weight:800}.tbars i{width:100%;max-width:18px;border-radius:4px 4px 2px 2px;margin:3px 0}
.tbars span{font-size:9.5px;color:var(--dim);font-weight:700}.tbars em{font-style:normal;font-size:8px;color:#5AB0FF;height:11px;white-space:nowrap}
.tnd{display:flex;gap:9px;align-items:flex-start;padding:9px 2px;border-top:1px solid var(--line);font-size:13.5px;line-height:1.4}.tnd:first-child{border-top:0}
.tnd .dot{margin-top:6px;flex:none}.tnd.aviso div{color:#F2B33D;font-weight:700}
.fMinis{display:flex;gap:4px;margin-top:5px;flex-wrap:wrap}.fMinis img{width:40px;height:40px;object-fit:cover;border-radius:8px;border:1px solid var(--line2)}
.fAdd{flex:none;width:32px;height:32px;border-radius:10px;display:grid;place-items:center;background:rgba(255,255,255,.05);font-size:15px}
.fotoOv{position:fixed;inset:0;z-index:3600;background:rgba(0,0,0,.92);display:none;flex-direction:column;align-items:center;justify-content:center;padding:calc(env(safe-area-inset-top) + 10px) 10px calc(env(safe-area-inset-bottom) + 10px)}
.fotoOv.on{display:flex}.fotoOv img{max-width:100%;max-height:78vh;border-radius:12px;object-fit:contain}
.fotoBtns{display:flex;gap:10px;margin-top:14px;width:100%;max-width:400px}.fotoBtns button{flex:1;border:0;border-radius:12px;padding:12px;font-weight:800;font-size:15px;background:rgba(255,255,255,.12);color:#fff}
#fotoDel{color:#FF7A66}#fotoDel.seguro{background:#FF5B4D;color:#fff}
.popP .fMinis img{width:52px;height:52px}
.emBtns{display:grid;grid-template-columns:1fr 1fr;gap:8px}.emBtns button{border:1px solid var(--line2);background:rgba(255,255,255,.05);color:var(--txt);border-radius:14px;padding:13px 8px;font-weight:800;font-size:13.5px}
.emBtns .emRojo{grid-column:1 / -1;background:#FF5B4D;border-color:#FF5B4D;color:#fff;font-size:15px}
.emItem{display:flex;align-items:center;gap:10px;padding:10px 2px;border-top:1px solid var(--line)}.emItem>span{font-size:20px}
.emItem div{flex:1;min-width:0}.emItem b{display:block;font-size:14px}.emItem em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:2px}
.emItem button{flex:none;width:40px;height:40px;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.06);color:var(--txt);font-size:16px;font-weight:800}
.emMapa{width:100%;margin:12px 0 4px;border:0;border-radius:12px;padding:11px;font-weight:800;background:var(--card2);color:var(--acc);border:1px solid var(--line2)}
.cPerfil{display:flex;gap:12px;align-items:center;margin-bottom:6px}.cPerfil img,.cSinFoto{width:72px;height:72px;border-radius:18px;object-fit:cover;border:1px solid var(--line2);flex:none}
.cSinFoto{display:grid;place-items:center;font-size:30px;background:rgba(255,255,255,.04)}
.cBtn2{border:1px solid var(--line2);background:rgba(255,255,255,.06);color:var(--txt);border-radius:10px;padding:9px 12px;font-weight:800;font-size:13px}
.fv{padding:10px 2px;border-top:1px solid var(--line)}.fv:first-child{border-top:0}
.fvN{width:100%;background:none;border:0;border-bottom:1px dashed var(--line2);color:var(--txt);font-weight:800;font-size:15px;padding:2px 0 4px;outline:0}
.fvD{font-size:12px;color:var(--sub);margin-top:4px}.fvB{display:flex;gap:6px;margin-top:8px}
.fvB button{flex:1;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--txt);border-radius:10px;padding:8px 4px;font-size:12.5px;font-weight:700}
.fvB .fvQ{color:var(--dim)}.fvB .fvQ.seguro{background:#FF5B4D;color:#fff;border-color:#FF5B4D}
.reto{display:flex;flex-direction:column;gap:6px;background:rgba(255,255,255,.03);border:1px solid var(--line);border-radius:14px;padding:10px;margin-bottom:10px}
.reto b{display:block;font-size:14px}.reto span{font-size:12px;color:var(--sub)}
.reto i{display:block;height:8px;border-radius:4px;background:rgba(255,255,255,.07);overflow:hidden}.reto i em{display:block;height:100%;border-radius:4px}
.meds{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-bottom:14px}
.md{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:12px;padding:8px 6px;text-align:center}
.md span{display:block;font-size:24px}.md b{display:block;font-size:11.5px;margin-top:2px}.md em{display:block;font-style:normal;font-size:10px;color:var(--sub);margin-top:1px;line-height:1.25}
.md.no{opacity:.35;filter:grayscale(1)}
body:not(.tab-directo) #vivo{display:none!important}
body.tab-directo #vivo{display:block!important;bottom:calc(env(safe-area-inset-bottom) + 62px);z-index:1300}
body.tab-directo{overflow:hidden}
body.tab-directo #vivo:not(.on) .vTop,body.tab-directo #vivo:not(.on) .vAbajo{display:none}
body.tab-directo .vAbajo{bottom:8px}
.dirInicio{position:absolute;left:8px;right:8px;bottom:8px;z-index:1001;background:rgba(10,13,15,.9);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--line2);border-radius:22px;padding:14px 14px 12px;display:none}
body.tab-directo #vivo:not(.on) .dirInicio{display:block}
.diTit{font-size:19px;font-weight:800;margin-bottom:6px}
.diP{display:flex;align-items:center;gap:2px;padding:5px 0;font-size:14px}.diP em{font-style:normal;color:var(--sub);font-size:12.5px;margin-left:8px}
.diInfo{font-size:12.5px;color:var(--sub);margin-top:6px}
.diAviso{font-size:13px;color:#FFB86B;margin-top:8px;line-height:1.45}
.diGo{display:flex;align-items:center;justify-content:center;gap:8px;width:100%;margin-top:12px;border:0;border-radius:16px;padding:15px;font-weight:800;font-size:17px;color:#05140B;background:linear-gradient(135deg,#5BE596,#2FBF6E)}
.diGo .i{width:18px;height:18px}
.diPie{font-size:11.5px;color:var(--dim);margin-top:8px;text-align:center}
.vmini{pointer-events:auto;border:1px solid var(--line2);background:rgba(10,13,15,.85);color:#fff;border-radius:999px;width:42px;height:42px;font-size:18px;box-shadow:0 4px 14px rgba(0,0,0,.45)}
.vMarcas{display:none;gap:6px;pointer-events:auto;flex-wrap:wrap}.vMarcas.on{display:flex}
.vMarcas button{border:1px solid var(--line2);background:rgba(10,13,15,.9);color:#fff;border-radius:999px;padding:9px 12px;font-weight:700;font-size:13px}
.marcaIco{font-size:20px;line-height:28px;text-align:center;filter:drop-shadow(0 1px 2px rgba(0,0,0,.6))}
.mkQuitar{margin-top:6px;border:0;background:#FF5A5A;color:#fff;border-radius:8px;padding:4px 10px;font-weight:700}
.tipPerro{font-weight:800}
.leaflet-tooltip.pillP{background:rgba(12,16,18,.88);-webkit-backdrop-filter:blur(8px);backdrop-filter:blur(8px);border:1px solid rgba(255,255,255,.14);border-radius:999px;box-shadow:0 3px 10px rgba(0,0,0,.45);color:#fff;padding:3px 9px 3px 7px;font-size:12px;line-height:1.25;white-space:nowrap;display:flex;align-items:center;gap:5px}
.leaflet-tooltip.pillP:before{display:none}
.pillP i{width:8px;height:8px;border-radius:50%;flex:none;box-shadow:0 0 0 2px rgba(255,255,255,.25)}
.pillP b{font-weight:800}.pillP span{color:#B8C2C8;font-weight:600}.pillP span.v{color:#7EE2A8;font-weight:800}.pillP span.k{color:#fff;font-weight:700;padding-left:6px;border-left:1px solid rgba(255,255,255,.2)}
.tabbar button.vivoOn{color:#FF5A5A}.tabbar button.vivoOn .i{animation:latido 1.4s infinite}
@keyframes latido{50%{transform:scale(1.18)}}
.vCompacto{display:none;flex-direction:column;gap:2px;margin:2px 0 4px}
#vivo:not(.det) .vCompacto{display:flex}
#vivo:not(.det) .vgrid,#vivo:not(.det) .gps,#vivo:not(.det) .vtx,#vivo:not(.det) #vYo{display:none}
.vcYo{opacity:.85}.vcYo .vcKm,.vcYo .vcV{font-size:16px}
.vcP{display:grid;grid-template-columns:14px 1fr auto auto auto;align-items:center;gap:8px;padding:6px 2px;border-bottom:1px solid var(--line)}
.vcP:last-child{border-bottom:0}
.vcDot{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 2px rgba(255,255,255,.85)}
.vcN{font-size:14px;min-width:0}.vcN b{display:block}.vcN em{display:block;font-style:normal;font-size:11px;color:var(--sub);white-space:nowrap;overflow:hidden;text-overflow:ellipsis}
.vcBs{display:flex;gap:5px}.vcB{width:36px;height:36px;border-radius:50%;border:1px solid var(--line2);background:rgba(255,255,255,.06);font-size:16px;padding:0}
.vcB.on{background:#F2B33D;border-color:#F2B33D;box-shadow:0 0 12px rgba(242,179,61,.6)}.vcKm,.vcV{font-size:19px;font-weight:800;letter-spacing:-.4px;text-align:right}
.vcKm small,.vcV small{font-size:11px;font-weight:700;color:var(--sub)}
.vcA{font-size:11.5px;color:var(--sub);text-align:right;white-space:nowrap}
.vDet{display:block;width:100%;border:0;background:none;color:var(--acc,#5BE596);font-weight:700;font-size:13px;padding:6px 0 2px}
.vHoja .vp .km{display:flex;align-items:baseline;gap:4px}
.vEst{margin-left:auto;align-self:center;font-size:10.5px;font-weight:800;color:#05140B;border-radius:999px;padding:2px 8px;letter-spacing:.2px}
.vs{display:grid;grid-template-columns:repeat(3,1fr);gap:5px;margin-top:6px}
.vc{background:rgba(255,255,255,.045);border-radius:10px;padding:5px 7px}
.vc span{display:block;font-size:9.5px;color:var(--sub);font-weight:700;text-transform:uppercase;letter-spacing:.3px}
.vc b{font-size:17px;font-weight:800;letter-spacing:-.3px}.vc.big b{font-size:20px;color:#fff}
.vc small{display:block;font-size:9.5px;color:var(--dim)}
.vRumbo{font-size:12px;color:var(--sub);margin-top:6px;display:flex;align-items:center;gap:6px}
.vFle{display:inline-block;font-size:11px;line-height:1;color:#fff;font-style:normal;margin-right:3px}
.vSpark{margin-top:6px}.vSpark span{display:block;font-size:9.5px;color:var(--sub);font-weight:700;text-transform:uppercase;letter-spacing:.3px}
.vSpark em{font-style:normal;font-size:11px;color:var(--dim)}.vSpark svg{width:100%;height:30px;display:block}
.vTiempo{display:flex;flex-wrap:wrap;gap:4px 12px;font-size:12px;color:var(--sub);padding:2px 2px 6px}.vTiempo b{color:#fff;font-size:15px}
.vTiempo span{display:inline-flex;align-items:center;gap:3px}
#vivo.mini .vsx,#vivo.mini .vtx{display:none}
#vivo.mini .vs{grid-template-columns:1fr 1fr}
.pinF{position:absolute;inset:-11px;pointer-events:none}
.pinF:before{content:"";position:absolute;left:50%;top:0;margin-left:-5px;border-left:5px solid transparent;border-right:5px solid transparent;border-bottom:8px solid #fff;filter:drop-shadow(0 1px 1px rgba(0,0,0,.6))}
.velTip{font-weight:800;font-size:12px;padding:2px 7px}
.leaflet-control-scale{margin-top:calc(env(safe-area-inset-top) + 92px)!important}
.vDiag{display:none;font-size:11px;line-height:1.5;color:var(--sub);background:rgba(255,255,255,.04);border-radius:10px;padding:8px 10px;margin-top:8px}
#vivo.det .vDiag{display:block}
.hEd.ini{background:#FF5A5A!important;border-color:#fff!important;transform:scale(1.25)}
.edElegir{display:flex;align-items:center;gap:6px;width:100%;text-align:left;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--txt);border-radius:12px;padding:10px 12px;margin-bottom:6px;font-size:14px}
.edElegir em{font-style:normal;color:#A3ADB8}
.edCoche{background:#FF5A5A!important;color:#fff!important;border-color:#FF5A5A!important}
body:not(.tab-llamar) #tabLuz{display:none!important}
body:not(.tab-descanso):not(.tab-cartilla) #saludSeg{display:none!important}
.seg{display:flex;background:rgba(255,255,255,.05);border:1px solid var(--line);border-radius:12px;padding:3px;margin:8px 0 4px}
.seg button{flex:1;border:0;background:none;color:var(--sub);font-weight:800;font-size:14px;padding:9px 0;border-radius:9px}
.seg button.on{background:var(--card2);color:var(--txt);box-shadow:0 1px 6px rgba(0,0,0,.35)}
#tabLuz{padding-top:12px}
.lzTodos{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin:4px 0 14px}
.lzFila3{display:grid;grid-template-columns:1fr 1fr 1fr;gap:8px}.lzFila3 .lzB{min-height:84px;padding:12px 4px;font-size:14px}.lzFila3 .lzB span{font-size:26px}
.lzB[disabled]{opacity:.35}
.llEsc{display:block;width:100%;border:0;border-radius:18px;padding:16px;margin-bottom:14px;background:linear-gradient(135deg,#FF5A5A,#D93636);color:#fff;font-weight:900;font-size:19px;text-align:center;box-shadow:0 10px 30px -10px rgba(255,90,90,.7)}
.llEsc small{display:block;font-size:12px;font-weight:600;opacity:.9;margin-top:3px}
div.llEsc b{display:block;margin-bottom:10px}.llEscB{display:flex;gap:8px;flex-wrap:wrap;justify-content:center}
.llEscB button{border:0;border-radius:12px;padding:12px 16px;font-weight:800;font-size:15px;background:#fff;color:#7A1010;display:flex;align-items:center}
.llEscNo{margin-top:10px;border:0;background:none;color:#fff;font-weight:700;text-decoration:underline}
.llDir{display:flex;align-items:center;gap:14px;margin:2px 0 12px}
.llFle{width:56px;height:56px;border-radius:50%;background:rgba(255,255,255,.06);border:2px solid var(--c);display:grid;place-items:center;font-size:26px;color:var(--c);flex:none;transition:transform .3s ease-out}
.llDir b{display:block;font-size:24px;letter-spacing:-.5px}.llDir b.llSin{font-size:16px;letter-spacing:0}.llDir em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
.lzFila{display:grid;grid-template-columns:1fr 1fr;gap:10px}
.lzB{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:6px;border:1px solid var(--line2);background:rgba(255,255,255,.05);color:var(--txt);border-radius:18px;padding:18px 8px;font-weight:800;font-size:15px;min-height:96px}
.lzB span{font-size:30px;line-height:1}
.lzBig{min-height:120px;font-size:16px;background:rgba(255,255,255,.07)}
.lzB.on{background:#F2B33D;border-color:#F2B33D;color:#1A1200;box-shadow:0 0 24px rgba(242,179,61,.55)}
.lzB.pit.on{background:#FF7A66;border-color:#FF7A66;color:#1F0703;box-shadow:0 0 24px rgba(255,122,102,.55)}
.lzP h2 .sub{font-size:12px}
.tabbar button{font-size:9.5px!important;min-width:0}.tabbar button .i{width:21px!important;height:21px!important}
.card > h2{cursor:pointer;-webkit-user-select:none;user-select:none}
.card[id] > h2:after{content:"▾";margin-left:8px;font-size:12px;color:var(--dim);transition:transform .2s}
#mapaCard > h2:after{content:none}
.card.pleg > *:not(h2){display:none!important}
.card.pleg > h2{margin-bottom:0}
.card.pleg > h2:after{transform:rotate(-90deg)}
.tarea{display:flex;align-items:center;gap:12px;padding:9px 0;border-top:1px solid var(--line)}.tarea:first-child{border-top:0}
.tarea b{display:block;font-size:15px}.tarea em{display:block;font-style:normal;font-size:11.5px;color:var(--sub)}.tarea>div{flex:1}
.tarea.ok b{color:var(--sub);text-decoration:line-through}
.tCheck{width:34px;height:34px;border-radius:50%;border:2px solid var(--line2);background:none;color:#05140B;font-weight:900;font-size:17px;flex:none}
.tarea.ok .tCheck{background:#46D483;border-color:#46D483}.tCheck[disabled]{opacity:1}
.tQuitar{border:0;background:none;color:#FF7A66;font-size:18px}
.tNueva{display:grid;grid-template-columns:1fr 70px auto;gap:6px;margin-top:8px}.tNueva input{background:rgba(255,255,255,.05);border:1px solid var(--line2);border-radius:10px;color:var(--txt);padding:8px;font-size:14px}
.tNueva button,.tEditar{border:1px solid var(--line2);background:rgba(255,255,255,.05);color:var(--txt);border-radius:10px;padding:8px 12px;font-weight:700;font-size:13px}
.tEditar{display:block;margin:10px auto 0;background:none;border:0;color:var(--sub)}
.qn{margin-bottom:10px}.qnT{display:flex;justify-content:space-between;gap:8px;font-size:14px}.qnT span{color:var(--sub);font-size:12px}
.qnB{height:8px;border-radius:4px;background:rgba(255,255,255,.06);margin-top:4px;overflow:hidden}.qnB i{display:block;height:100%;background:var(--acc,#5BE596);border-radius:4px}
.popQ{margin-top:8px;font-size:12px;color:var(--sub);display:flex;flex-wrap:wrap;gap:5px;align-items:center}
.popQ button{border:1px solid rgba(255,255,255,.2);background:rgba(255,255,255,.06);color:#fff;border-radius:8px;padding:4px 9px;font-weight:700;font-size:12px}.popQ button.on{background:#46D483;color:#05140B;border-color:#46D483}
.famF{display:block!important}.famF label{display:block;margin-bottom:10px}.famF label span{display:block;font-size:13px;font-weight:700;color:var(--sub);margin-bottom:4px}
.famF input[type=text]{width:100%;font-size:16px!important;font-weight:600!important;padding:11px 12px!important;border-radius:12px;border:1px solid var(--line2);background:rgba(255,255,255,.05);color:var(--txt)}
.famF small{display:block;font-size:11px;color:var(--dim);margin-top:3px}
.cSen{display:block;margin-top:2px}
.sg,.m .sg,.vcN .sg,em .sg{display:inline-flex!important;align-items:center;white-space:nowrap}
.sg span,.m .sg span,.m .sgB{display:inline-flex!important}
.sg b{display:inline!important}
.famPasos b,.famPasos li b{display:inline!important;margin:0!important}
.famBloque{margin-top:14px;padding-top:12px;border-top:1px solid var(--line)}.famBloque b{display:block;margin-bottom:4px}.famBloque .emMapa{margin-top:8px}
.famPasos{margin:8px 0 0;padding-left:20px;font-size:12.5px;color:var(--sub);line-height:1.5}
#saludoCard{background:linear-gradient(135deg,rgba(91,229,150,.12),rgba(59,130,246,.10))}
.saludoT{font-size:15px;line-height:1.55}
.tpL{font-size:13.5px;line-height:1.5;margin-bottom:8px}.tpP{font-size:13px;padding:5px 0;border-top:1px solid var(--line)}
.smF{display:flex;justify-content:space-between;gap:8px;padding:6px 0;border-top:1px solid var(--line);font-size:13.5px}.smF:first-child{border-top:0}.smF b{min-width:64px}
.wrapGo{display:block;width:100%;border:0;border-radius:16px;padding:16px;font-weight:900;font-size:17px;color:#fff;background:linear-gradient(135deg,#E5484D,#7C3AED 55%,#3B82F6)}
.llEnv{display:block;width:100%;margin-top:8px;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--txt);border-radius:12px;padding:10px;font-weight:700;font-size:13.5px}
.wrap{position:fixed;inset:0;z-index:4000;display:none;background:#0B0B12}.wrap.on{display:block}
.wrapBar{position:absolute;top:calc(env(safe-area-inset-top) + 10px);left:12px;right:12px;display:flex;gap:4px;z-index:2}.wrapBar i{flex:1;height:3px;border-radius:2px;background:rgba(255,255,255,.25)}.wrapBar i.on{background:#fff}
.wrapX{position:absolute;top:calc(env(safe-area-inset-top) + 22px);right:12px;z-index:3;border:0;background:rgba(255,255,255,.12);color:#fff;width:36px;height:36px;border-radius:50%;font-size:16px}
.wrapS{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;padding:70px 26px;text-align:center;color:#fff}
.wrapS.c0{background:linear-gradient(160deg,#3B1D60,#E5484D)}.wrapS.c1{background:linear-gradient(160deg,#0E3B5C,#3B82F6)}.wrapS.c2{background:linear-gradient(160deg,#103B2A,#2FBF6E)}.wrapS.c3{background:linear-gradient(160deg,#4A2A05,#F2A65A)}
.wsIn{width:100%;max-width:420px;animation:wsEnt .45s ease-out}@keyframes wsEnt{from{opacity:0;transform:translateY(16px)}to{opacity:1;transform:none}}
.wsBig{font-size:64px;font-weight:900;letter-spacing:-2px;line-height:1.05;margin:10px 0}
.wsDot{display:inline-block;width:12px;height:12px;border-radius:50%;margin-right:7px;border:2px solid #fff;vertical-align:-1px}
.wsT{font-size:20px;font-weight:800;opacity:.92}.wsL{font-size:17px;font-weight:700;margin-top:8px}.wsS{font-size:14px;opacity:.8;margin-top:16px}
.wsC{background:rgba(0,0,0,.22);border-left:4px solid;border-radius:14px;padding:12px 14px;margin-top:12px;text-align:left}.wsC b{display:block;font-size:18px;margin-bottom:4px}.wsC span{display:block;font-size:14px;margin-top:3px}
.wsBars{display:flex;align-items:flex-end;gap:4px;height:90px;margin-top:16px}.wsBars i{flex:1;background:rgba(255,255,255,.35);border-radius:3px 3px 0 0}.wsBars i.on{background:#fff}
.wrapComp{margin-top:22px;border:0;border-radius:14px;padding:14px 18px;font-weight:800;font-size:16px;background:#fff;color:#111}
.wrapNav{position:absolute;bottom:calc(env(safe-area-inset-bottom) + 14px);left:0;right:0;display:flex;justify-content:space-between;padding:0 16px;z-index:2}.wrapNav button{border:0;background:rgba(255,255,255,.15);color:#fff;width:44px;height:44px;border-radius:50%;font-size:24px}
.ajSec{font-size:12px;font-weight:800;color:var(--sub);text-transform:uppercase;letter-spacing:.5px;margin:18px 0 6px;padding-top:12px;border-top:1px solid var(--line)}
.hA{padding:8px 0;border-top:1px solid var(--line)}.hA:first-child{border-top:0}.hA em{display:block;font-style:normal;font-size:11px;color:var(--dim)}.hA b{display:block;font-size:14px}.hA span{display:block;font-size:12.5px;color:var(--sub)}
.vsDif{font-style:normal;font-weight:800;text-align:right;min-width:72px}.vsDif small{display:block;font-weight:600;font-size:10.5px;color:var(--dim)}.vsDif.up{color:#46D483}.vsDif.down{color:#FF7A66}
.vsBar{display:flex;gap:4px;height:110px;align-items:flex-end;margin-top:12px}.vsBar>div{flex:1;display:flex;flex-direction:column;align-items:center;height:100%;justify-content:flex-end;position:relative}
.vsBar i{position:absolute;bottom:14px;width:70%;border-radius:3px 3px 0 0}.vsBar i.v0{background:rgba(255,255,255,.18);left:0}.vsBar i.v1{background:var(--acc,#5BE596);right:0;width:55%}
.vsBar span{font-size:9.5px;color:var(--dim)}.vsLeg{display:inline-block;width:10px;height:10px;border-radius:2px;margin:0 4px 0 8px;vertical-align:-1px}.vsLeg.v1{background:var(--acc,#5BE596)}.vsLeg.v0{background:rgba(255,255,255,.25)}
.rtSeg{margin:0 0 10px}
.pesoAct{position:relative;height:200px}
.guia{position:fixed;inset:0;z-index:4500;display:none;flex-direction:column;align-items:center;justify-content:center;padding:40px 28px;background:linear-gradient(170deg,#0F1A14,#0B0F14 60%);text-align:center}.guia.on{display:flex}
.guiaS{max-width:420px;animation:wsEnt .4s ease-out}.gIco{font-size:64px}.gTit{font-size:24px;font-weight:900;margin:14px 0 10px}.gTxt{font-size:15.5px;line-height:1.55;color:var(--sub)}.gTxt b{color:var(--txt)}
.guiaIn{display:block;width:100%;margin-top:16px;padding:14px;border-radius:14px;border:1px solid var(--line2);background:rgba(255,255,255,.06);color:var(--txt);font-size:17px;text-align:center}
.guiaPts{display:flex;gap:6px;margin:26px 0 18px}.guiaPts i{width:8px;height:8px;border-radius:50%;background:rgba(255,255,255,.2)}.guiaPts i.on{background:#5BE596;width:22px;border-radius:4px}
.guiaSig{border:0;border-radius:16px;padding:15px 40px;font-weight:900;font-size:17px;color:#05140B;background:linear-gradient(135deg,#5BE596,#2FBF6E)}
.guiaSaltar{position:absolute;top:calc(env(safe-area-inset-top) + 14px);right:16px;border:0;background:none;color:var(--sub);font-weight:700;font-size:15px}
body.letraG .card:not(#mapaCard){zoom:1.1}body.letraMG .card:not(#mapaCard){zoom:1.22}
body.letraG .vHoja{zoom:1.08}body.letraMG .vHoja{zoom:1.16}
.vmini{width:50px!important;height:50px!important;font-size:21px!important}
.vcB{width:44px!important;height:44px!important;font-size:19px!important}
#vStop{min-height:56px;font-size:17px}
.repN{position:absolute;top:calc(env(safe-area-inset-top) + 18px);left:18px;font-weight:800;color:var(--sub)}
.repT{font-size:15px;margin-bottom:10px;display:flex;align-items:center;justify-content:center;gap:4px}
#repMapa{width:100%;max-width:460px;height:40vh;min-height:220px;border-radius:18px;overflow:hidden;border:1px solid var(--line2);margin:4px 0 4px;background:#1a1f24}
#repaso{justify-content:flex-start;padding-top:calc(env(safe-area-inset-top) + 56px);overflow-y:auto}
#repaso .repT{margin-bottom:8px}
.repSvg{width:240px;height:240px;background:rgba(255,255,255,.04);border-radius:20px;border:1px solid var(--line)}
.repD{display:flex;justify-content:center;gap:16px;margin:12px 0 6px;font-size:13px;color:var(--sub)}.repD b{font-size:20px;color:var(--txt)}
.repM{font-size:13.5px;color:var(--sub);margin-top:4px}
.repB{display:grid;grid-template-columns:1fr 1fr;gap:10px;margin-top:18px;width:100%}.repB button{border:0;border-radius:16px;padding:18px 8px;font-weight:900;font-size:16px}
.repOk{background:#46D483;color:#05140B}.repCoche{background:#3A434C;color:#fff}
.repSalta{margin-top:12px;border:0;background:none;color:var(--sub);font-weight:700;text-decoration:underline}
.repGo{margin-bottom:10px;font-size:15px;padding:13px}
.acBar{height:10px;border-radius:5px;background:rgba(255,255,255,.07);margin:6px 0;overflow:hidden}.acBar i{display:block;height:100%;background:linear-gradient(90deg,#F2B33D,#46D483);border-radius:5px}
.toastUndo{margin-left:10px;border:0;background:#5BE596;color:#05140B;font-weight:800;border-radius:10px;padding:5px 10px;font-size:13px}
.toast{pointer-events:auto}
.cheq{margin-top:8px;padding:8px 10px;border-radius:12px;background:rgba(242,179,61,.12);border:1px solid rgba(242,179,61,.3);font-size:12.5px;line-height:1.5}
.sg{display:inline-flex;align-items:center;gap:4px;font-size:11.5px;color:var(--sub);vertical-align:middle;font-weight:600}.sg b{font-size:11.5px}
.sgB{display:inline-flex;align-items:flex-end;gap:1.5px;height:15px}.sgB i{display:block;width:3px;border-radius:1px;background:rgba(255,255,255,.2)}
.vcN b .sg{margin-left:4px}
.card > h2{gap:8px}.card > h2 > .sub{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;min-width:0;flex:0 1 auto;max-width:48%;text-align:right}
#vivo.det .vgrid{grid-template-columns:1fr!important}
#vivo.det .vHoja{max-height:70vh;overflow-y:auto;-webkit-overflow-scrolling:touch}
.parIco{width:20px;height:20px;border-radius:50%;background:#fff;color:#333;font-size:10px;display:flex;align-items:center;justify-content:center;box-shadow:0 1px 4px rgba(0,0,0,.35)}.ritBar{display:flex;height:7px;border-radius:4px;overflow:hidden;margin:6px 0 2px}.ritBar i{display:block}.ritTx{font-size:11px;opacity:.8}
.calTop{width:26px;height:26px;border-radius:50%;background:#fff;color:#D7191C;font-weight:900;font-size:14px;display:grid;place-items:center;border:3px solid #D7191C;box-shadow:0 2px 8px rgba(0,0,0,.5)}
.calLey{display:inline-flex;align-items:center;gap:3px;margin-left:4px}.calLey i{display:inline-block;width:14px;height:8px;border-radius:2px}
.cgP{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line);font-size:13.5px;line-height:1.45}.cgP:first-child{border-top:0}
.cgI{font-size:20px;flex:none;width:28px;text-align:center}.cgP em{display:block;font-style:normal;font-size:11.5px;color:var(--sub);margin-top:2px}
.crP{margin-bottom:10px}.crP>b{display:block;margin-bottom:4px}
.raroT{font-size:14px;line-height:1.5;margin-bottom:6px}
.rtMin{margin-bottom:10px}
.ajSug{margin:2px 0 12px;font-size:12.5px;color:var(--sub);line-height:1.45}.ajSug>div{display:flex;gap:8px;align-items:center;padding:6px 0;border-top:1px solid var(--line)}.ajSug>div span{flex:1}
.ajSug button{border:1px solid var(--line2);background:rgba(255,255,255,.05);color:var(--txt);border-radius:10px;padding:6px 10px;font-weight:700;font-size:12px}.ajSug em{display:block;font-style:normal;font-size:11.5px;margin-top:4px}
.libroTxt{font-size:13.5px;line-height:1.55;color:var(--txt);background:rgba(255,255,255,.03);border:1px solid var(--line);border-radius:14px;padding:11px 12px;margin-bottom:12px;font-style:italic}
.libroTxt b{font-style:normal}
.apuB{display:flex;gap:8px}.apuB button{flex:1;border:1px solid var(--line2);border-top:3px solid var(--c);background:rgba(255,255,255,.04);color:var(--txt);border-radius:12px;padding:12px 6px;font-weight:800;font-size:15px;display:flex;align-items:center;justify-content:center}
.apuEst{font-size:14px;line-height:1.45}.apuKm{display:flex;gap:16px;margin-top:8px;font-size:13px;color:var(--sub)}.apuKm span{display:flex;align-items:center}.apuKm b{color:var(--txt);margin-left:4px}
.lv{position:relative;padding-left:4px}.lvE{display:flex;gap:10px;padding:8px 0;border-top:1px solid var(--line)}.lvE:first-child{border-top:0}
.lvE>span{width:34px;height:34px;border-radius:50%;display:grid;place-items:center;background:rgba(255,255,255,.05);font-size:17px;flex:none}
.lvE b{display:block;font-size:14px}.lvE em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
body.tema-bosque{--bg:#060E09;--card:#0C1810;--card2:#122217;--acc:#7BD389;--up:#7BD389;--line:rgba(160,220,170,.09);--line2:rgba(160,220,170,.16);--sub:#8FA796}
body.tema-bosque{background:radial-gradient(700px 380px at 100% -120px,rgba(123,211,137,.16),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(120,90,50,.18),transparent 70%),var(--bg)}
body.tema-lobo{--bg:#06090F;--card:#0D121B;--card2:#131A25;--acc:#8FB8DE;--up:#8FB8DE;--line:rgba(170,200,230,.09);--line2:rgba(170,200,230,.16);--sub:#8D99AE;--dim:#5D6878}
body.tema-lobo{background:radial-gradient(700px 380px at 100% -120px,rgba(143,184,222,.16),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(200,210,230,.07),transparent 70%),var(--bg)}
body.tema-atardecer{--bg:#0F0806;--card:#1A100C;--card2:#231611;--acc:#F2A65A;--up:#F2A65A;--line:rgba(242,166,90,.10);--line2:rgba(242,166,90,.18);--sub:#A8968B}
body.tema-atardecer{background:radial-gradient(700px 380px at 100% -120px,rgba(242,166,90,.18),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(200,80,80,.12),transparent 70%),var(--bg)}
.p .porque{color:#F2B33D;font-size:11.5px;line-height:1.35;margin-top:3px}
.tag.manual{background:#1F2F3A;color:#8CC8FF}
.toast{position:fixed;left:50%;bottom:calc(env(safe-area-inset-bottom) + 84px);transform:translate(-50%,20px);background:#25352B;border:1px solid #33483A;color:var(--txt);padding:11px 16px;border-radius:14px;font-size:14px;font-weight:600;opacity:0;transition:all .25s;pointer-events:none;z-index:3000;white-space:nowrap;box-shadow:0 6px 20px rgba(0,0,0,.4)}
.toast.on{opacity:1;transform:translate(-50%,0)}
.mas{width:100%;border:1px solid var(--line);background:var(--card2);border-radius:12px;padding:11px;font-weight:600;font-size:14px;margin-top:8px;color:var(--acc)}
.vacio{color:var(--sub);text-align:center;padding:26px 0;font-size:14px}
.vacio div{font-size:34px;margin-bottom:6px}
details summary{list-style:none;font-weight:700;font-size:17px;display:flex;justify-content:space-between;align-items:center}
details summary::-webkit-details-marker{display:none}
details summary .flecha{transition:transform .2s;color:var(--sub)}
details[open] summary .flecha{transform:rotate(90deg)}
.tag{font-size:10.5px;font-weight:700;padding:2px 7px;border-radius:6px;margin-left:6px;vertical-align:1px}
.tag.coche{background:#3A2420;color:#FF9C85}.tag.largo{background:#3A3420;color:#F2CF6B}
.pie{color:var(--dim);font-size:11px;text-align:center;margin-top:16px;line-height:1.6}
.leaflet-container{font:inherit;background:#1a241e}
.lugTip{background:#0F1613;color:#BFF0CC;border:1px solid #2E4035;font-weight:700;font-size:11px;box-shadow:none}
.lugTip:before{display:none}
.fade{animation:f .25s ease}@keyframes f{from{opacity:.4}to{opacity:1}}

/* ===== Capa PRO ===== */
:root{--bg:#060809;--card:#0E1215;--card2:#141A1E;--line:rgba(255,255,255,.07);--line2:rgba(255,255,255,.12);--txt:#F3F6F8;--sub:#8B969E;--dim:#59636B;--acc:#46D483;--up:#46D483;--down:#FF7A66}
html,body{background:var(--bg);font-variant-numeric:tabular-nums;letter-spacing:-.01em}
body{background:radial-gradient(700px 380px at 100% -120px,rgba(70,212,131,.10),transparent 70%),radial-gradient(600px 320px at -10% -80px,rgba(59,130,246,.08),transparent 70%),var(--bg);background-attachment:fixed}
.i{width:18px;height:18px;flex:none;display:inline-block;vertical-align:-3px}
.cab{background:color-mix(in srgb,var(--bg) 80%,transparent);border-bottom:1px solid var(--line)}
.cab .top{align-items:center}
.cab h1{font-size:30px;font-weight:800;letter-spacing:-1px}
#act{font-size:12px;font-weight:600;color:var(--sub);display:flex;align-items:center;gap:6px}
#act:before{content:"";width:7px;height:7px;border-radius:50%;background:var(--acc);box-shadow:0 0 0 3px rgba(70,212,131,.18)}
.refresh{width:40px;height:40px;background:var(--card2);border:1px solid var(--line2)}
.refresh .i{width:19px;height:19px}
.seg{background:rgba(255,255,255,.04);border:1px solid var(--line);border-radius:13px;padding:3px}
.seg button{font-size:13px;padding:7px 0;border-radius:10px}
.seg button.on{background:linear-gradient(180deg,#22302A,#1A2520);color:#fff;box-shadow:0 1px 0 rgba(255,255,255,.06) inset,0 4px 10px rgba(0,0,0,.35)}
.nav button{width:34px;height:34px;font-size:18px;background:var(--card2);border:1px solid var(--line2)}
.nav .lbl b{font-size:16px;letter-spacing:-.2px}
.nav .lbl .sub{font-size:12px}
.chips{gap:6px;margin:10px 0 12px}
.chip{background:var(--card);border:1px solid var(--line);padding:7px 13px;font-size:13px;display:inline-flex;align-items:center}
.chip.on{background:color-mix(in srgb,var(--c,var(--acc)) 16%,var(--card));border-color:color-mix(in srgb,var(--c,var(--acc)) 60%,transparent);color:#fff}
.dot{width:8px;height:8px;margin-right:6px}
.duo{display:inline-flex;margin-right:6px}.duo i{width:8px;height:8px;border-radius:50%;display:block;border:1.5px solid var(--card)}.duo i+i{margin-left:-3px}
.card{background:linear-gradient(180deg,rgba(255,255,255,.03),rgba(255,255,255,.008)),var(--card);border:1px solid var(--line);border-radius:22px;padding:16px;box-shadow:0 1px 0 rgba(255,255,255,.035) inset,0 14px 30px -18px rgba(0,0,0,.8)}
.card h2{font-size:15px;font-weight:700;letter-spacing:-.2px}
.card h2 .sub{font-size:11.5px;font-weight:600;text-transform:uppercase;letter-spacing:.5px;color:var(--dim)}
.hint{font-size:11px}
/* Día: anillos */
.hoyHero{display:grid;grid-template-columns:124px 1fr;gap:16px;align-items:center;background:radial-gradient(380px 220px at 0% 0%,rgba(70,212,131,.14),transparent 70%),linear-gradient(180deg,#121A16,#0C110F);border:1px solid var(--line2);border-radius:26px;padding:16px;box-shadow:0 20px 40px -24px rgba(0,0,0,.9)}
.hoyHero .l{font-size:11px;letter-spacing:.8px}
.hoyHero .big{font-size:50px;letter-spacing:-2.2px;margin-top:2px}
.hoyHero .big small{font-size:17px}
.hoyHero .sub{font-size:12.5px;line-height:1.45}
.rings{position:relative;width:124px;height:124px}
.rings svg{width:100%;height:100%;transform:rotate(-90deg)}
.rings circle{fill:none;stroke-linecap:round;transition:stroke-dashoffset .8s cubic-bezier(.2,.8,.2,1)}
.rleg{display:flex;flex-direction:column;gap:5px;margin-top:10px}
.rleg span{display:flex;align-items:center;gap:7px;white-space:nowrap;font-size:12px;color:var(--sub);font-weight:600}
.rleg b{color:var(--txt);font-weight:800}
.rleg i{width:8px;height:8px;border-radius:50%}
.pdg{gap:10px}
.pd{border:1px solid var(--line);border-left:0;border-radius:20px;padding:13px 13px 11px;background:linear-gradient(180deg,rgba(255,255,255,.035),rgba(255,255,255,.01)),var(--card);position:relative;overflow:hidden}
.pd:before{content:"";position:absolute;left:0;top:0;right:0;height:3px;background:var(--c);opacity:.9}
.pd.on{background:linear-gradient(180deg,color-mix(in srgb,var(--c) 16%,transparent),transparent),var(--card);border-color:color-mix(in srgb,var(--c) 55%,transparent)}
.pd .n{font-size:13px;color:var(--sub);display:flex;align-items:center}
.pd .v{font-size:28px;letter-spacing:-1px}
.pd .d{font-size:11.5px}
.pd .z{display:flex;align-items:center;gap:5px;font-size:11.5px}
.pd .z .i{width:13px;height:13px}
.spk{display:flex;align-items:flex-end;gap:3px;height:30px;margin-top:9px}
.spk i{flex:1;border-radius:3px 3px 1px 1px;background:color-mix(in srgb,var(--c) 45%,transparent);min-height:2px}
.spk i.h{background:var(--c)}
.spkL{display:flex;justify-content:space-between;font-size:9.5px;color:var(--dim);margin-top:3px;font-weight:600}
/* Resumen semana/mes */
.hero{background:radial-gradient(380px 220px at 100% 0%,rgba(70,212,131,.14),transparent 70%),linear-gradient(180deg,#121A16,#0C110F);border:1px solid var(--line2);border-radius:26px}
.hero .big{font-size:50px;letter-spacing:-2.2px}
.kpis{gap:8px}
.kpi{background:linear-gradient(180deg,rgba(255,255,255,.03),transparent),var(--card);border-radius:18px;padding:11px 12px}
.kpi .l{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--dim)}
.kpi .l .i{width:13px;height:13px;color:var(--sub)}
.kpi .v{font-size:20px}
.reparto .barra{height:8px;border-radius:4px}
.reparto .ley{font-size:12px;color:var(--sub)}
.reparto .ley span{display:flex;align-items:center}
/* Listas */
.dl{padding:11px 2px}
.dl .f b{font-size:13.5px}.dl .km{font-size:14px}
.dl .bar{height:8px;background:rgba(255,255,255,.05)}
.rec{background:var(--card2);border:1px solid var(--line);border-radius:16px;padding:11px}
.rec .i{width:22px;height:22px;padding:5px;box-sizing:content-box;border-radius:9px;background:rgba(255,255,255,.05);color:var(--acc);display:block}
.rec .v{font-size:16px;margin-top:8px}
.p{padding:12px 4px;gap:12px}
.p .av{width:40px;height:40px;border-radius:13px}
.p .av .i{width:20px;height:20px}
.p .t{font-size:14.5px;display:flex;align-items:center;flex-wrap:wrap;gap:4px}
.p .t .tag{margin-left:2px}
.p .d{font-size:12px}
.p .k{font-size:19px;letter-spacing:-.5px}
.tag{border-radius:999px;font-size:10px;padding:2px 8px;letter-spacing:.2px}
.fix{display:inline-flex;align-items:center;gap:5px;border-radius:10px;font-size:11.5px;padding:6px 10px;background:rgba(255,255,255,.04);border:1px solid var(--line2)}
.fix .i{width:13px;height:13px}
.lugBtn{display:inline-flex;align-items:center;gap:5px;border-radius:10px;background:rgba(255,255,255,.04);border:1px solid var(--line2)}
.lugBtn .i{width:14px;height:14px}
.capas{background:rgba(255,255,255,.04);border-color:var(--line2);border-radius:10px}
#mapa{border-radius:16px;border:1px solid var(--line)}
.mapaWrap{position:relative}
.capasMapa{display:flex;margin-top:10px;padding:3px;border-radius:12px}
.capasMapa button{flex:1;padding:7px 0;font-size:12px;border-radius:9px;white-space:nowrap}
.zoomBtns{position:absolute;top:10px;right:10px;z-index:600;display:flex;flex-direction:column;border-radius:12px;overflow:hidden;background:rgba(255,255,255,.94);box-shadow:0 2px 10px rgba(0,0,0,.25)}
.zoomBtns button{width:38px;height:38px;border:0;background:none;color:#1F2937;font-size:20px;font-weight:600;line-height:1;display:flex;align-items:center;justify-content:center}
.zoomBtns button+button{border-top:1px solid #E5E7EB}
.zoomBtns svg{width:18px;height:18px}
.mapaAbrir{position:absolute;left:10px;bottom:10px;z-index:600;display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:9px 13px;background:rgba(255,255,255,.95);color:#111827;font-weight:800;font-size:13px;box-shadow:0 2px 10px rgba(0,0,0,.3)}
.mapaAbrir svg{width:15px;height:15px}
.mapaCerrar,.mapaTit2{display:none}
body.mapaGrande{overflow:hidden}
body.mapaGrande .mapaWrap{position:fixed;inset:0;z-index:3000;background:#0b0f0d}
body.mapaGrande #mapa{height:100%!important;border-radius:0!important;border:0!important}
body.mapaGrande .mapaAbrir,body.mapaGrande .tabbar{display:none}
body.mapaGrande .zoomBtns{top:calc(env(safe-area-inset-top) + 12px);right:12px}
body.mapaGrande .mapaCerrar{display:flex;position:absolute;z-index:700;top:calc(env(safe-area-inset-top) + 12px);left:12px;width:44px;height:44px;border-radius:50%;border:0;background:rgba(255,255,255,.95);color:#111827;font-size:20px;font-weight:800;align-items:center;justify-content:center;box-shadow:0 2px 10px rgba(0,0,0,.3)}
body.mapaGrande .mapaTit2{display:block;position:absolute;z-index:650;top:calc(env(safe-area-inset-top) + 16px);left:66px;right:66px;text-align:center;background:rgba(10,13,15,.82);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px);color:#fff;border-radius:14px;padding:7px 10px;font-weight:800;font-size:13.5px;pointer-events:none}
body.mapaGrande .mapaTit2 span{display:block;font-size:11px;font-weight:600;color:#9CA3AF}
body.mapaGrande .capasMapa{position:fixed;left:12px;right:12px;bottom:calc(env(safe-area-inset-bottom) + 12px);z-index:3100;margin:0;background:rgba(10,13,15,.9);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid rgba(255,255,255,.14)}
body.mapaGrande #editForm,body.mapaGrande #lugForm{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 66px);z-index:3100;max-height:46vh;overflow:auto}
body.mapaGrande #editForm .lugForm,body.mapaGrande #lugForm .lugForm{margin:0;background:rgba(20,26,30,.96);box-shadow:0 8px 30px rgba(0,0,0,.5)}
body.mapaGrande .leaflet-control-attribution{margin-bottom:calc(env(safe-area-inset-bottom) + 62px)!important}
.leaflet-control-attribution{background:rgba(255,255,255,.55)!important;color:#6B7280!important;font-size:8.5px!important;line-height:1.5!important;padding:0 6px!important;border-radius:8px 0 0 0;box-shadow:none!important}
.leaflet-control-attribution a{color:#6B7280!important;text-decoration:none!important}
.sbar{height:12px;border-radius:6px;gap:2px;background:rgba(255,255,255,.05)}
.sbar div{border-radius:3px}
.sk div{background:rgba(255,255,255,.03);border-radius:13px}
.sk b{font-size:14px}
.sl{padding-top:2px}
.sl+.sl{border-top:1px solid var(--line);padding-top:12px;margin-top:12px}
.vacio .i{width:30px;height:30px;color:var(--dim);display:block;margin:0 auto 8px}
.pie{color:var(--dim);font-size:10.5px}
.ahora .fila{display:flex;align-items:center;gap:11px;padding:11px 2px;border-top:1px solid var(--line);width:100%;background:none;border-left:0;border-right:0;border-bottom:0;text-align:left;color:var(--txt)}
.ahora .fila:first-of-type{border-top:0}
.ahora .av2{width:36px;height:36px;border-radius:12px;display:grid;place-items:center;flex:none}
.ahora .av2 i{width:12px;height:12px;border-radius:50%;box-shadow:0 0 0 4px color-mix(in srgb,currentColor 22%,transparent)}
.ahora .m{flex:1;min-width:0}.ahora .m b{display:block;font-size:14.5px}.ahora .m span{display:block;font-size:12px;color:var(--sub);margin-top:2px}
.est{font-size:11px;font-weight:800;padding:4px 9px;border-radius:999px;white-space:nowrap;display:inline-flex;align-items:center;gap:5px}
.est:before{content:"";width:6px;height:6px;border-radius:50%;background:currentColor}
.est.on{background:rgba(70,212,131,.13);color:#46D483}.est.off{background:rgba(255,255,255,.06);color:#8B969E}.est.warn{background:rgba(242,179,61,.14);color:#F2B33D}
.bat{display:inline-flex;align-items:center;gap:4px;font-size:12px;font-weight:700;color:var(--sub);margin-left:6px}
.bat .i{width:16px;height:16px}
.yoDot{width:16px;height:16px;border-radius:50%;background:#0A84FF;border:3px solid #fff;box-shadow:0 0 0 6px rgba(10,132,255,.25)}
.perroPin{width:22px;height:22px;border-radius:50%;border:3px solid #fff;box-shadow:0 2px 8px rgba(0,0,0,.5);position:relative}
.perroPin:after{content:"";position:absolute;inset:-9px;border-radius:50%;border:2px solid currentColor;opacity:.5;animation:pul 1.8s ease-out infinite}
@keyframes pul{from{transform:scale(.6);opacity:.7}to{transform:scale(1.4);opacity:0}}
body.tab-hoy .soloPaseos,body.tab-tiempo .soloPaseos,body.tab-descanso .soloPaseos,body.tab-collares .soloPaseos,body.tab-cartilla .soloPaseos,body.tab-llamar .soloPaseos,body.tab-directo .soloPaseos{display:none!important}
#tabHoy{display:flex;flex-direction:column;padding-top:4px}
body:not(.tab-hoy) #tabHoy{display:none!important}
#tabTiempo{display:flex;flex-direction:column;padding-top:4px}body:not(.tab-tiempo) #tabTiempo{display:none!important}
.soloHoy{display:none}body.tab-hoy .soloHoy{display:block}
.hoyFecha{color:var(--sub);font-size:14px;font-weight:600;margin:-6px 0 8px}
body.tab-paseos #ctrl{display:none!important}
.tabbar button{font-size:10px}.tabbar button .i{width:22px;height:22px}
body:not(.tab-cartilla) #tabCartilla{display:none!important}
#tabCartilla{padding-top:12px}
body:not(.tab-descanso) .soloDescanso,body:not(.tab-descanso) #tabDescanso{display:none!important}
body:not(.tab-collares) #tabCollares{display:none!important}
#tabDescanso,#tabCollares{padding-top:12px}
.tabbar{position:fixed;left:0;right:0;bottom:0;z-index:1400;display:flex;padding:6px 8px calc(env(safe-area-inset-bottom) + 4px);background:color-mix(in srgb,var(--bg) 82%,transparent);-webkit-backdrop-filter:blur(20px) saturate(1.5);backdrop-filter:blur(20px) saturate(1.5);border-top:1px solid var(--line)}
.tabbar button{flex:1;border:0;background:none;color:var(--dim);display:flex;flex-direction:column;align-items:center;gap:3px;font-size:10.5px;font-weight:700;padding:5px 0;transition:color .2s}
.tabbar button .i{width:24px;height:24px}
.tabbar button.on{color:var(--acc)}
.dc{position:relative;overflow:hidden}
.dc:before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--c)}
.dcTop{display:flex;justify-content:space-between;align-items:center;margin-bottom:10px}
.dcTop .n{font-weight:800;font-size:16px;display:flex;align-items:center}
.dcBig{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-bottom:10px}
.dcBig div{background:rgba(255,255,255,.03);border:1px solid var(--line);border-radius:14px;padding:10px}
.dcBig span{display:flex;align-items:center;gap:5px;font-size:10.5px;color:var(--dim);font-weight:800;text-transform:uppercase;letter-spacing:.4px}
.dcBig span .i{width:13px;height:13px}
.dcBig b{display:block;font-size:24px;font-weight:800;letter-spacing:-.8px;margin-top:3px}
.dcBig em{display:block;font-style:normal;font-size:11px;color:var(--sub);font-weight:600;margin-top:1px}
.prog{height:5px;border-radius:3px;background:rgba(255,255,255,.06);margin-top:6px;overflow:hidden}.prog i{display:block;height:100%;border-radius:3px}
.horas{display:flex;align-items:flex-end;gap:2px;height:44px;margin-top:6px}
.horas i{flex:1;border-radius:2px 2px 1px 1px;background:var(--c);min-height:2px;opacity:.9}
.horas i.cero{background:rgba(255,255,255,.07);opacity:1}
.horasL{display:flex;justify-content:space-between;font-size:9.5px;color:var(--dim);font-weight:600;margin-top:3px}
.dcSub{font-size:12px;font-weight:700;color:var(--sub);margin-top:12px;display:flex;justify-content:space-between}
.d7{display:flex;align-items:center;gap:8px;padding:6px 0}
.d7 .f{width:46px;font-size:12px;font-weight:700;color:var(--sub)}.d7 .f::first-letter{text-transform:uppercase}
.d7 .sbar{flex:1;height:10px}
.d7 b{width:52px;text-align:right;font-size:12.5px;font-weight:800;white-space:nowrap}
.d7h{display:flex;align-items:center;font-weight:700;font-size:13.5px;margin:10px 0 2px}.d7h:first-child{margin-top:0}
.ctrl{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:8px;margin:-4px 0 12px}
.ct{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:9px 10px 2px;position:relative;overflow:hidden}
.ct:before{content:"";position:absolute;left:0;top:0;bottom:0;width:3px;background:var(--c)}
.ct .n{font-size:12.5px;font-weight:800;display:flex;align-items:center;margin-bottom:6px}
.ct .acc{margin:0 0 8px}.ct .cbtn{padding:6px 4px;font-size:11.5px}
[data-mapa]{cursor:pointer}
#diag .m span{display:block;margin-top:2px}
.acc{display:flex;gap:6px;margin:2px 0 8px}
.ahora .acc{margin-left:47px}
.cbtn{flex:1;border:1px solid var(--line2);background:rgba(255,255,255,.04);color:var(--sub);font-size:12px;font-weight:700;padding:7px 8px;border-radius:10px;white-space:nowrap}
.cbtn.on{color:#F2B33D;border-color:rgba(242,179,61,.6);background:rgba(242,179,61,.12)}
.vp .acc{margin:10px 0 0}
.acciones{display:flex;align-items:center;gap:8px}
.vivoBtn{display:inline-flex;align-items:center;gap:6px;border:0;border-radius:999px;padding:10px 15px 10px 12px;font-weight:800;font-size:14px;color:#05140B;background:linear-gradient(135deg,#5BE596,#2FBF6E);box-shadow:0 8px 20px -8px rgba(47,191,110,.7),0 1px 0 rgba(255,255,255,.3) inset}
.vivoBtn .i{width:16px;height:16px}
.gps{display:grid;grid-template-columns:1fr 1fr 1fr 78px;gap:7px;margin:12px 0 0;align-items:stretch}
.gt{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:9px 9px 8px;min-width:0}
.gt span{display:block;font-size:9.5px;color:var(--dim);font-weight:800;letter-spacing:.4px;text-transform:uppercase}
.gt b{display:block;font-size:23px;font-weight:800;letter-spacing:-.8px;margin-top:2px;white-space:nowrap}
.gt b em{display:block;font-style:normal;font-size:18px;line-height:1.15;letter-spacing:-.5px}
.gt small{font-size:10.5px;color:var(--sub);font-weight:700}
.bruj{background:var(--card);border:1px solid var(--line);border-radius:16px;padding:5px;display:flex;flex-direction:column;align-items:center;justify-content:center}
.bruj svg{width:58px;height:58px}
.brT{font-size:10.5px;font-weight:800;color:var(--sub);margin-top:1px;white-space:nowrap}
.fab{position:fixed;right:16px;bottom:calc(env(safe-area-inset-bottom) + 18px);z-index:1500;border:0;border-radius:999px;padding:13px 18px 13px 14px;display:flex;align-items:center;gap:8px;font-weight:800;font-size:14px;color:#05140B;background:linear-gradient(135deg,#5BE596,#2FBF6E);box-shadow:0 10px 26px -6px rgba(47,191,110,.6),0 2px 0 rgba(255,255,255,.3) inset}
.fab .i{width:20px;height:20px}
#vivo{position:fixed;inset:0;z-index:2500;background:var(--bg);display:none;flex-direction:column;padding:calc(env(safe-area-inset-top) + 12px) 16px calc(env(safe-area-inset-bottom) + 16px);overflow:auto}
#vivo.on{display:flex}
.vcab{display:flex;justify-content:space-between;align-items:center}
.vcab h3{margin:0;font-size:22px;font-weight:800;letter-spacing:-.5px}
.live{display:inline-flex;align-items:center;gap:6px;font-size:11px;font-weight:800;letter-spacing:.8px;color:#FF5B4D;background:rgba(255,91,77,.12);padding:5px 10px;border-radius:999px}
.live i{width:8px;height:8px;border-radius:50%;background:#FF5B4D;animation:pul2 1.2s infinite}
.live.fin{color:var(--sub);background:rgba(255,255,255,.06)}.live.fin i{background:var(--sub);animation:none}
@keyframes pul2{50%{opacity:.25}}
.reloj{font-size:58px;font-weight:800;letter-spacing:-2px;text-align:center;margin:14px 0 2px;font-variant-numeric:tabular-nums}
.vsub{text-align:center;color:var(--sub);font-size:12.5px;min-height:18px}
.vgrid{display:grid;grid-template-columns:repeat(auto-fit,minmax(150px,1fr));gap:10px;margin:14px 0 12px}
.vp{background:var(--card);border:1px solid var(--line);border-radius:20px;padding:13px;position:relative;overflow:hidden}
.vp:before{content:"";position:absolute;left:0;right:0;top:0;height:3px;background:var(--c)}
.vp .n{font-size:13px;color:var(--sub);font-weight:700;display:flex;align-items:center}
.vp .km{font-size:34px;font-weight:800;letter-spacing:-1.2px;margin-top:2px}.vp .km small{font-size:14px;color:var(--sub);margin-left:3px}
.vp .vv{display:grid;grid-template-columns:1fr 1fr 1fr;gap:4px;margin-top:8px}
.vp .vv span{display:block;font-size:9.5px;color:var(--dim);font-weight:700;letter-spacing:.3px;text-transform:uppercase}
.vp .vv b{display:block;font-size:14.5px;font-weight:800;margin-top:1px}
.vact{position:absolute;left:10px;bottom:10px;z-index:1000;display:inline-flex;align-items:center;gap:6px;border:1px solid rgba(70,212,131,.5);background:rgba(14,18,21,.92);color:var(--acc);font-weight:800;font-size:13px;padding:9px 12px;border-radius:999px}
.vact .i{width:15px;height:15px}.vact.gira .i{animation:g 1s linear infinite}
.vcentrar{position:absolute;right:10px;bottom:10px;z-index:1000;border:1px solid var(--line2);background:rgba(14,18,21,.92);color:#5AB0FF;font-weight:800;font-size:13px;padding:9px 12px;border-radius:999px}
#mapaVivo{flex:1;min-height:240px;border-radius:18px;overflow:hidden;border:1px solid var(--line);background:#1a241e}
.vbtn{margin-top:12px;border:0;border-radius:16px;padding:15px;font-size:16px;font-weight:800;display:flex;align-items:center;justify-content:center;gap:8px}
.vbtn.stop{background:#FF5B4D;color:#fff}.vbtn.cerrar{background:var(--card2);color:var(--txt);border:1px solid var(--line2)}
.vbtn .i{width:18px;height:18px}
.tipoL{display:flex;gap:6px;margin:8px 0 2px}
.tipoL button{flex:1;border:1px solid var(--line);background:var(--bg);border-radius:10px;padding:8px 4px;font-size:12px;font-weight:700;color:var(--sub)}
.tipoL button.on{border-color:var(--acc);color:var(--acc)}.tipoL button.on.no{border-color:#FF7A66;color:#FF7A66}
.toast{background:rgba(20,28,24,.92);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--line2);border-radius:18px;white-space:normal;text-align:center;width:max-content;max-width:calc(100vw - 32px);line-height:1.35}
.cnota{font-size:11px;color:#F2B33D;font-weight:600;margin:-2px 0 8px;line-height:1.35}.ahora .cnota{margin-left:47px}
/* Directo: mapa a pantalla completa y datos en pequeño */
#vivo{padding:0;overflow:hidden}
#vivo.on{display:block}
#vivo #mapaVivo{position:absolute;inset:0;min-height:0;border:0;border-radius:0}
.vTop{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 8px);z-index:1000;display:flex;justify-content:space-between;align-items:center;gap:10px;padding:8px 14px 8px 12px;background:rgba(10,13,15,.84);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--line2);border-radius:18px}
.vTopL{display:flex;flex-direction:column;align-items:flex-start;gap:4px;min-width:0}
.vTop h3{margin:0;font-size:14px;font-weight:800;white-space:nowrap}
.vTop .live{padding:3px 8px;font-size:10px}
.vTop .reloj{font-size:32px;margin:0;letter-spacing:-1px;line-height:1}
.vAbajo{position:absolute;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 8px);z-index:1000;display:flex;flex-direction:column;gap:8px;pointer-events:none}
.vBotones{display:flex;gap:8px}
.vBotones button{pointer-events:auto}
.vAbajo .vact,.vAbajo .vcentrar{position:static;box-shadow:0 4px 14px rgba(0,0,0,.45)}
.vAbajo .vcentrar{margin-left:auto}
.vHoja{pointer-events:auto;background:rgba(10,13,15,.88);-webkit-backdrop-filter:blur(16px);backdrop-filter:blur(16px);border:1px solid var(--line2);border-radius:22px;padding:2px 10px 10px;max-height:56vh;overflow:auto}
.vAsa{display:block;margin:0 auto;width:60px;height:16px;border:0;background:none;position:relative}
.vAsa:before{content:"";position:absolute;left:12px;right:12px;top:6px;height:4px;border-radius:2px;background:rgba(255,255,255,.28)}
.vHoja .vgrid{grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:6px;margin:2px 0 6px}
.vHoja .vp{padding:8px 10px 8px;border-radius:14px}
.vHoja .vp .n{font-size:12px}
.vHoja .vp .km{font-size:24px;margin-top:0}.vHoja .vp .km small{font-size:11px}
.vHoja .vp .vv{display:none}
.vHoja .vp .acc{margin:6px 0 0}.vHoja .vp .cbtn{padding:5px 4px;font-size:11px}
.vHoja .vp .cnota{display:none}
.vHoja .gps{margin:0;grid-template-columns:1fr 1fr 1fr 62px;gap:6px}
.vHoja .gt{padding:6px 8px;border-radius:13px}
.vHoja .gt span{font-size:9px}
.vHoja .gt b{font-size:18px;letter-spacing:-.5px}.vHoja .gt b em{font-size:15px}
.vHoja .gt small{font-size:9.5px}
.vHoja .bruj{border-radius:13px;padding:3px}.vHoja .bruj svg{width:44px;height:44px}.vHoja .brT{font-size:9.5px}
.vHoja .vsub{font-size:11px;min-height:0;margin-top:6px}
.vHoja .vbtn{width:100%;margin-top:8px;padding:11px;font-size:15px;border-radius:14px}
#vivo.mini .gps,#vivo.mini .vp .acc,#vivo.mini .vp>div:not(.n):not(.km),#vivo.mini .vsub{display:none}
#vivo.mini .vHoja .vbtn{padding:9px;margin-top:6px}
.acciones .refresh{flex:none}
.hojaInf{position:fixed;inset:0;z-index:2800;background:rgba(0,0,0,.55);display:none;align-items:flex-end}
.hojaInf.on{display:flex}
#ofrece{position:fixed;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 60px);z-index:2600;display:none;align-items:center;gap:8px;padding:10px 10px 10px 14px;border-radius:16px;background:rgba(12,16,18,.94);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid var(--acc);box-shadow:0 8px 24px rgba(0,0,0,.5);font-size:14px;font-weight:700}
#ofrece.on{display:flex}#ofrece span{flex:1}
#ofreceSi{border:0;border-radius:10px;padding:9px 12px;background:var(--acc);color:#04130A;font-weight:800}
#ofreceNo{border:0;background:none;color:var(--sub);font-size:18px;padding:4px 6px}
#otroVivo{position:fixed;left:10px;right:10px;bottom:calc(env(safe-area-inset-bottom) + 70px);z-index:1450;display:none;padding:9px 12px;border-radius:14px;background:rgba(12,16,18,.94);border:1px solid #FF5A5A;font-size:13px;line-height:1.35}
#otroVivo.on{display:block}body.tab-directo #otroVivo{top:calc(env(safe-area-inset-top) + 60px);bottom:auto}
#mapaR.dibujando{cursor:crosshair;outline:3px solid #F2B33D;outline-offset:-3px}
/* Modo lienzo: al dibujar o afinar una zona, el mapa ocupa toda la pantalla y solo queda una barra flotante abajo */
body.lienzo #rAbajo,body.lienzo .rModo,body.lienzo #rChips,body.lienzo .tabbar,body.lienzo #trCrea{display:none!important}
body.lienzo #rutasTab{bottom:0}
#lienzoBar{display:none;position:absolute;left:8px;right:8px;bottom:calc(env(safe-area-inset-bottom) + 10px);z-index:1200;padding:10px;border-radius:18px;background:rgba(12,16,18,.93);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border:1px solid #F2B33D;box-shadow:0 8px 24px rgba(0,0,0,.5)}
body.lienzo #lienzoBar{display:block}
#lienzoBar .lnzT{font-size:13.5px;font-weight:700;line-height:1.35;margin:0 2px 8px}#lienzoBar .lnzT span{color:var(--sub);font-weight:600}
#lienzoBar .lnzB{display:flex!important;flex-direction:row!important;gap:6px;flex-wrap:wrap;background:none!important;border:0!important;padding:0!important;margin:0!important}
#lienzoBar .lnzB button{flex:1 1 0!important;width:auto!important;margin:0!important;min-width:0;border:0;border-radius:12px;padding:11px 6px;font:inherit;font-size:13.5px;font-weight:800;background:var(--card2);color:var(--txt);white-space:nowrap}
#lienzoBar button.ok{background:var(--acc);color:#04130A}#lienzoBar button.am{background:#F2B33D;color:#111}#lienzoBar button.rj{background:#5A2323;color:#FFB4B4}
.marcaIco.mkOff{opacity:.45;filter:grayscale(1)}
.verApp{text-align:center;margin:18px 0 100px;color:var(--dim);font-size:12px}
.rSug{display:flex;align-items:center;gap:8px;background:var(--card);border-radius:12px;padding:9px 10px;margin-top:6px}
.rSug div{flex:1}.rSug em{display:block;font-style:normal;font-size:12px;color:var(--sub)}
.rSug button{border:0;border-radius:9px;padding:7px 10px;background:var(--card2);color:var(--txt);font:inherit;font-size:12px;font-weight:800}
.rSug button.g{background:var(--acc);color:#04130A}
.trC{background:var(--card);border-radius:12px;padding:10px 12px;margin-top:8px}
.trC .trH{display:flex;align-items:center;gap:8px}.trC .trH b{flex:1}
.trC .trH button{border:0;border-radius:9px;padding:6px 9px;background:var(--card2);color:var(--txt);font:inherit;font-size:12px;font-weight:700}
.trF{display:flex;justify-content:space-between;font-size:13px;padding:4px 0;border-top:1px solid var(--line2)}.trF:first-of-type{border-top:0}
.trF span{color:var(--sub)}
.trCrea{position:absolute;left:10px;right:10px;top:calc(env(safe-area-inset-top) + 156px);z-index:1100;background:rgba(12,16,18,.94);border:1px solid #F2B33D;border-radius:14px;padding:10px 12px;font-size:14px;font-weight:700;display:none}
.trCrea.on{display:block}
body:not(.tab-rutas) #rutasTab{display:none!important}
body.tab-rutas{overflow:hidden}
#rutasTab{position:fixed;left:0;right:0;top:0;bottom:calc(env(safe-area-inset-bottom) + 62px);z-index:1300;background:var(--bg)}
#mapaR{position:absolute;inset:0;background:#1a241e}
.rModo{position:absolute;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 62px);z-index:1100;display:flex;gap:4px;padding:4px;border-radius:14px;background:rgba(10,13,15,.9);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);border:1px solid var(--line2)}
.rModo button{flex:1;border:0;background:none;color:var(--sub);font:inherit;font-size:13px;font-weight:800;padding:8px 0;border-radius:10px}
.rModo button.on{background:var(--card2);color:var(--txt)}
#rRec,#rFav{position:absolute;inset:0;display:none}
#rutasTab.mRec #rRec,#rutasTab.mFav #rFav{display:block}
#rRec{overflow:auto;-webkit-overflow-scrolling:touch;padding:calc(env(safe-area-inset-top) + 112px) 10px 20px}
#rRec #mapaCard{display:block!important;margin:8px 0 0}
body:not(.mapaGrande) #rRec #mapa{height:58vh}
.rIr,.rIrF{display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding:2px 0 6px}.rIr::-webkit-scrollbar,.rIrF::-webkit-scrollbar{display:none}
.rIr button,.rIrF button{flex:none;border:1px solid var(--line2);background:var(--card);color:var(--txt);border-radius:999px;padding:7px 11px;font:inherit;font-size:12.5px;font-weight:700}
.rIr button span,.rIrF button span{color:var(--sub);font-weight:600;margin-left:2px}
.rIrF{position:absolute;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 160px);z-index:1000}
.rIrF button{background:rgba(10,13,15,.86);-webkit-backdrop-filter:blur(10px);backdrop-filter:blur(10px)}
body.lienzo .rIrF{display:none}
/* «Ver en grande» dentro de Rutas: el mapa ocupa toda la pantalla y se esconden la barra de modos y los filtros (antes se montaban encima) */
body.mapaGrande .rModo,body.mapaGrande #rPer,body.mapaGrande #offCard,body.mapaGrande #ofrece{display:none!important}
body.mapaGrande #rRec{overflow:visible!important;-webkit-overflow-scrolling:auto!important;padding:0!important}
body.mapaGrande #rutasTab{bottom:0!important;z-index:3000}
.rPer .seg{margin:0 0 8px}.rPer .rNav{display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:8px}
.rPer .rNav button{width:38px;height:38px;border-radius:50%;border:1px solid var(--line2);background:var(--card);color:var(--txt);font-size:20px}
.rPer .rNav button:disabled{opacity:.3}.rPer .rNav div{flex:1;text-align:center}.rPer .rNav b{display:block}.rPer .rNav span{font-size:12px;color:var(--sub)}
.rTop{position:absolute;left:8px;right:8px;top:calc(env(safe-area-inset-top) + 112px);z-index:1000;display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;padding-bottom:2px}
.rTop::-webkit-scrollbar{display:none}
.rTop button{flex:none;border:1px solid var(--line2);background:rgba(10,13,15,.86);-webkit-backdrop-filter:blur(12px);backdrop-filter:blur(12px);color:var(--txt);border-radius:999px;padding:8px 13px;font:inherit;font-size:13px;font-weight:700}
.rTop button.on{background:var(--acc);color:#04130A;border-color:var(--acc)}
.rAbajo{position:absolute;left:0;right:0;bottom:0;z-index:1000;max-height:48%;overflow:auto;background:rgba(14,18,20,.95);-webkit-backdrop-filter:blur(14px);backdrop-filter:blur(14px);border-top:1px solid var(--line2);border-radius:20px 20px 0 0;padding:6px 12px 12px}
.rAbajo.min{max-height:92px;overflow:hidden}
.rAsa{width:44px;height:5px;border-radius:3px;background:var(--line2);margin:2px auto 8px}
.rFila{display:flex;gap:6px;flex-wrap:wrap;margin:6px 0}
.rBtn{border:0;border-radius:10px;padding:9px 12px;background:var(--acc);color:#04130A;font:inherit;font-weight:700}
.evP{background:var(--card);border-radius:12px;padding:10px 12px;margin-top:10px}
.evG{display:grid;grid-template-columns:repeat(3,1fr);gap:6px;margin-top:8px}
.evG div{display:flex;flex-direction:column}.evG span{font-size:11px;color:var(--sub)}.evG b{font-size:18px}.evG em{font-size:11px;font-style:normal;color:var(--sub)}
.evT{margin-top:8px;font-size:13px}
.evV{display:flex;align-items:center;gap:8px;width:100%;text-align:left;background:var(--card);border:1px solid transparent;border-radius:10px;padding:9px 10px;margin-top:6px;color:inherit;font:inherit;flex-wrap:wrap}
.evV.on{border-color:var(--acc)}.evVf{flex:1}.evV em{width:100%;font-style:normal;font-size:12px;color:var(--sub);padding-left:16px}
.evCmp{background:var(--card);border-radius:12px;padding:10px 12px;margin:10px 0}.evCmp table{width:100%;border-collapse:collapse;margin-top:6px;font-size:13px}
.evCmp td{padding:5px 3px;border-top:1px solid var(--line2)}.evCmp td:first-child{color:var(--sub)}
.evMapa{margin-top:10px;width:100%;padding:10px;border-radius:10px;border:0;background:var(--acc);color:#04130A;font-weight:700;font:inherit}
.hojaCaja{width:100%;background:var(--card2);border:1px solid var(--line2);border-bottom:0;border-radius:22px 22px 0 0;padding:18px 16px calc(env(safe-area-inset-bottom) + 16px)}
.hojaCaja b{font-size:17px}
.infBtn{display:block;width:100%;margin-top:10px;border:1px solid var(--line2);background:rgba(255,255,255,.05);color:var(--txt);border-radius:14px;padding:13px 14px;font-weight:700;font-size:15px;text-align:left}
.infBtn span{display:block;font-size:12px;font-weight:600;color:var(--sub);margin-top:3px}
.infBtn.no{text-align:center;color:var(--sub)}
.hojaCaja{max-height:92vh;overflow:auto}
.infL{font-size:11px;font-weight:800;color:var(--dim);text-transform:uppercase;letter-spacing:.5px;margin:14px 0 6px}
.infChips{flex-wrap:wrap;margin:0}
.infFechas{display:grid;grid-template-columns:1fr 1fr;gap:8px;margin-top:10px}
.infFechas label{font-size:11.5px;font-weight:700;color:var(--sub)}
.infFechas input{display:block;width:100%;margin-top:4px;background:var(--bg);border:1px solid var(--line2);color:var(--txt);border-radius:10px;padding:9px;font-size:15px;min-height:42px;-webkit-appearance:none;color-scheme:dark}

/* ===== Acabado v42: oscuro con variables (los temas oscuros solo cambian estas variables) ===== */
:root{--bg:#11151A;--card:#1B2128;--card2:#242B33;--line:rgba(255,255,255,.06);--line2:rgba(255,255,255,.10);--txt:#EEF2F5;--sub:#9AA6B2;--dim:#6B7681;--acc:#1EC8B8;--accRGB:30,200,184;--accTxt:#05211E;--hero1:#1E252D;--hero2:#171C22;--bar:#151A20;--up:#3DD68C;--down:#FF7A66}
html,body{background:var(--bg);color:var(--txt)}
.card{background:var(--card);border:0;border-radius:22px;box-shadow:0 1px 0 rgba(255,255,255,.03) inset,0 6px 20px rgba(0,0,0,.28)}
.card h2{font-weight:800;letter-spacing:-.2px}
.cab{background:color-mix(in srgb,var(--bg) 88%,transparent);border-bottom:1px solid var(--line)}
.tabbar{background:color-mix(in srgb,var(--bar) 92%,transparent);border-top:1px solid var(--line)}
.tabbar button{color:var(--dim)}.tabbar button.on{color:var(--acc)}
.seg{background:color-mix(in srgb,var(--card) 70%,var(--bg));border:0}.seg button{color:var(--sub)}.seg button.on{background:var(--card2);color:var(--txt);box-shadow:0 2px 8px rgba(0,0,0,.35)}
.nav button{background:var(--card);border:0;color:var(--txt);box-shadow:0 2px 8px rgba(0,0,0,.25)}
.chip{background:var(--card);border:1px solid var(--line);color:var(--txt)}.chip.on{background:color-mix(in srgb,var(--c,var(--acc)) 18%,var(--card));border-color:color-mix(in srgb,var(--c,var(--acc)) 55%,transparent);color:var(--txt)}
.vivoBtn{background:var(--acc)!important;color:var(--accTxt)!important;box-shadow:0 6px 20px -6px rgba(var(--accRGB),.55)!important}
.refresh{background:var(--card)!important;border:0!important;color:var(--txt)!important}
.hoyHero,.hero{background:radial-gradient(380px 220px at 0% 0%,rgba(var(--accRGB),.14),transparent 70%),linear-gradient(170deg,var(--hero1),var(--hero2));border:0;box-shadow:0 8px 24px rgba(0,0,0,.3)}
.pd{background:var(--card);border:0;box-shadow:0 6px 18px rgba(0,0,0,.25)}
.toast{background:var(--txt);color:var(--bg);border:0}
.rAbajo{background:color-mix(in srgb,var(--bar) 97%,transparent);border-top:0;box-shadow:0 -8px 28px rgba(0,0,0,.4)}
.rModo,.rTop button{background:color-mix(in srgb,var(--bar) 90%,transparent)}
.evP,.evV,.rSug{background:var(--card2)}
.kdE.si{background:rgba(var(--accRGB),.16);color:var(--acc)}.kdE.no{background:var(--card2);color:var(--sub)}
.kdRes div{background:var(--card2)}
.mrT{font-size:13px;font-weight:800;color:var(--sub);text-transform:uppercase;letter-spacing:.4px;margin:8px 2px 6px}
.mrL{display:flex;gap:10px;overflow-x:auto;scrollbar-width:none;padding:2px 2px 10px;margin:0 -2px}.mrL::-webkit-scrollbar{display:none}
.mrC{flex:none;width:150px;text-align:left;border:1.5px solid var(--line);background:var(--card);border-radius:18px;padding:8px 10px 10px;color:var(--txt);font:inherit;box-shadow:0 4px 14px rgba(0,0,0,.3);display:flex;flex-direction:column;gap:2px}
.mrC.on{border-color:var(--acc);box-shadow:0 4px 18px rgba(var(--accRGB),.25)}
.mrS{height:78px;border-radius:12px;background:linear-gradient(160deg,var(--card2),var(--card));margin-bottom:6px;display:grid;place-items:center;overflow:hidden}.mrS svg{width:78px;height:78px}
.mrC b{font-size:14.5px;white-space:nowrap;overflow:hidden;text-overflow:ellipsis}.mrC span{font-size:12px;color:var(--sub)}.mrC .mrM{color:var(--txt);font-weight:600}
`

function htmlCarga() {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<style>${CSS}
.wrap{height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center}
.paw{font-size:54px;animation:b 1.2s ease-in-out infinite}@keyframes b{50%{transform:translateY(-8px)}}
.track{width:220px;height:6px;background:var(--card);border-radius:3px;margin-top:22px;overflow:hidden}
#barra{height:100%;width:3%;background:var(--acc);transition:width .3s}
</style></head><body><div class="wrap"><div class="paw">🐾</div>
<h1 style="font-size:22px">Paseos de Choco y Moa</h1>
<div class="sub" id="txt">Conectando con Tractive…</div><div class="track"><div id="barra"></div></div>
<div class="sub" style="margin-top:14px;font-size:11px">La primera vez tarda un poco; después solo descarga lo nuevo.</div></div>
<script>function setP(t,f){document.getElementById('txt').textContent=t;document.getElementById('barra').style.width=Math.max(3,f*100)+'%'}</script>
</body></html>`
}

function htmlError(msg) {
  return `<!DOCTYPE html><html><head><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover"><style>${CSS}</style></head>
<body><div style="padding-top:30vh;text-align:center"><div style="font-size:44px">⚠️</div><h1 style="font-size:20px">No se pudo cargar</h1>
<div class="sub">${String(msg).replace(/</g, "&lt;")}</div><div class="sub" style="margin-top:12px">Cierra y vuelve a abrir el script.</div></div></body></html>`
}

// El JavaScript del panel va como texto normal (sin plantillas) para no mezclarlo con el del script.
const JS_PANEL = String.raw`
window.onerror = function (m, f, l) { try { if (window.COLA) window.COLA.push({ tipo: 'errorPanel', donde: 'línea ' + l, msg: String(m) }); } catch (e0) {} try { var t = document.getElementById('toast'); if (t) { t.textContent = '⚠️ Error en el panel: ' + m + ' (línea ' + l + ')'; t.classList.add('on'); } } catch (x) {} };
var D = window.DATOS;
var S = { tipo: 'dia', off: 0, perro: 'todos', capa: 'mapa', verTodos: false, pila: [] };
var PERROS = {}, HOY, PRIMERO;
var CORR = (D.correcciones || []).slice();
var COLA = [];
var ULT_MARCO = null, CALOR = false, VELMAP = false;
var mapa = null, capaRutas = null, capaSel = null, capaLug = null, capasBase = {}, grafica = null;
var LUG = (D.lugares || []).slice(), modoLugar = false, nuevoLugar = null;
var AHORA = null, YO = null, capaAhora = null;
var VIVO = null, mapaV = null, capaV = null, tReloj = null, vEncuadre = false;
var MESES = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];
var MESES_L = ['enero', 'febrero', 'marzo', 'abril', 'mayo', 'junio', 'julio', 'agosto', 'septiembre', 'octubre', 'noviembre', 'diciembre'];
var NOMBRE_PERIODO = { dia: 'el día anterior', semana: 'la semana anterior', mes: 'el mes anterior', anio: 'el año anterior' };
var NOMBRE_VOLVER = { semana: 'la semana', mes: 'el mes', anio: 'el año', todo: 'todo el historial' };

// ---------- iconos ----------
var ICO = {
  paw: '<circle cx="5.5" cy="10" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="18.5" cy="10" r="2"/><path d="M12 12c-3 0-6 3.5-6 6a3 3 0 0 0 3 3c1.2 0 2-.6 3-.6s1.8.6 3 .6a3 3 0 0 0 3-3c0-2.5-3-6-6-6z"/>',
  run: '<path d="M13 4a2 2 0 1 0 4 0 2 2 0 0 0-4 0M4 17l5 1 2-3M9 22l2-6-3-3 2-5 4 3 3 1M14 8l-3 2"/>',
  car: '<path d="M5 17h14M6 17v2M18 17v2M3 13l2-6a2 2 0 0 1 2-1.4h10A2 2 0 0 1 19 7l2 6v4H3z"/><circle cx="7.5" cy="13.5" r="1"/><circle cx="16.5" cy="13.5" r="1"/>',
  bolt: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  trophy: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>',
  cal: '<rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  clock: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  route: '<circle cx="6" cy="19" r="2"/><circle cx="18" cy="5" r="2"/><path d="M8 19h7a3.5 3.5 0 0 0 0-7H9a3.5 3.5 0 0 1 0-7h7"/>',
  avg: '<path d="M3 3v18h18M7 15l4-4 3 3 6-6"/>',
  moon: '<path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/>',
  sofa: '<path d="M4 11V8a3 3 0 0 1 3-3h10a3 3 0 0 1 3 3v3M2 13a2 2 0 0 1 4 0v2h12v-2a2 2 0 0 1 4 0v5H2zM5 18v2M19 18v2"/>',
  undo: '<path d="M9 14 4 9l5-5M4 9h11a5 5 0 0 1 0 10h-3"/>',
  empty: '<circle cx="12" cy="12" r="9"/><path d="M8 15h8M9 9h.01M15 9h.01"/>'
};
function ico(n) { return '<svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round">' + ICO[n] + '</svg>'; }

// ---------- utilidades ----------
function $(id) { return document.getElementById(id); }
function fmt(n, d) { return (+n).toFixed(d == null ? 1 : d).replace('.', ','); }
function parse(s) { var p = s.split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
function iso(d) { return d.getFullYear() + '-' + ('0' + (d.getMonth() + 1)).slice(-2) + '-' + ('0' + d.getDate()).slice(-2); }
function sumarDias(d, n) { var r = new Date(d); r.setDate(r.getDate() + n); return r; }
function lunes(d) { var r = new Date(d); r.setDate(r.getDate() - ((r.getDay() + 6) % 7)); return r; }
function hora(t) { var d = new Date(t * 1000); return ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); }
function fechaCorta(s) { return parse(s).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric', month: 'short' }); }
function dur(s) { var m = Math.round(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + ('0' + (m % 60)).slice(-2); }
function sumaKm(l) { return l.reduce(function (a, x) { return a + x.km; }, 0); }
function tiempoDe(x) { return x.mov != null ? x.mov : (x.fin - x.inicio); }
function sumaT(l) { return l.reduce(function (a, x) { return a + tiempoDe(x); }, 0); }

function prepararDatos() {
  // Los nombres, siempre como «Choco» y «Moa» (Tractive los da en mayúsculas)
  PERROS = {}; D.perros.forEach(function (p) { p.nombre = String(p.nombre || '').charAt(0).toUpperCase() + String(p.nombre || '').slice(1).toLowerCase(); PERROS[p.id] = p; });
  HOY = new Date(); HOY.setHours(0, 0, 0, 0);
  PRIMERO = parse(D.dias[0]);
  aplicarCorr();
}
function aplicarCorr() {
  D.paseos.forEach(function (x) {
    if (x.estado0 == null) x.estado0 = x.estado;
    x.estado = x.estado0; x.manual = 0;
    var m = (x.inicio + x.fin) / 2;
    CORR.forEach(function (c) { if (c.perro === x.perro && m >= c.inicio && m <= c.fin) { x.estado = c.estado; x.manual = 1; } });
  });
}
prepararDatos();

// ---------- periodo seleccionado ----------
function rango(tipo, off) {
  var a, b;
  if (tipo === 'dia') { a = sumarDias(HOY, -off); b = a; }
  else if (tipo === 'semana') { a = sumarDias(lunes(HOY), -7 * off); b = sumarDias(a, 6); }
  else if (tipo === 'mes') { a = new Date(HOY.getFullYear(), HOY.getMonth() - off, 1); b = new Date(a.getFullYear(), a.getMonth() + 1, 0); }
  else if (tipo === 'anio') { a = new Date(HOY.getFullYear() - off, 0, 1); b = new Date(a.getFullYear(), 11, 31); }
  else { a = PRIMERO; b = HOY; }
  var fin = b > HOY ? HOY : b;
  var dias = []; for (var d = new Date(a); d <= fin; d = sumarDias(d, 1)) dias.push(iso(d));
  return { a: a, b: b, fin: fin, ia: iso(a), ib: iso(fin), dias: dias };
}
function etiquetaPeriodo(r) {
  if (S.tipo === 'dia') {
    var f = r.a.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
    if (S.off === 0) return ['Hoy', f];
    if (S.off === 1) return ['Ayer', f];
    return [r.a.toLocaleDateString('es-ES', { weekday: 'long' }), r.a.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' })];
  }
  if (S.tipo === 'semana') return [S.off === 0 ? 'Esta semana' : (S.off === 1 ? 'Semana pasada' : 'Semana'), r.a.getDate() + ' ' + MESES[r.a.getMonth()] + ' – ' + r.b.getDate() + ' ' + MESES[r.b.getMonth()] + ' ' + r.b.getFullYear()];
  if (S.tipo === 'mes') return [MESES_L[r.a.getMonth()], String(r.a.getFullYear())];
  if (S.tipo === 'anio') return [String(r.a.getFullYear()), S.off === 0 ? 'Este año' : ''];
  return ['Todo el historial', 'Desde ' + PRIMERO.getDate() + ' ' + MESES[PRIMERO.getMonth()] + ' ' + PRIMERO.getFullYear()];
}
function paseosEn(r, ok, perro) {
  perro = perro || S.perro;
  return D.paseos.filter(function (x) {
    return x.estado !== 'borrado' && x.dia >= r.ia && x.dia <= r.ib && (perro === 'todos' || x.perro === perro) && (ok ? x.estado === 'ok' : x.estado !== 'ok');
  });
}

// ---------- qué se ve en cada vista ----------
// Día: el mapa arriba del todo, luego cada perro y sus paseos. Semana/mes/año: resumen, gráfica y lista de días.
// Hoy: lo de ahora mismo. Actividad: paseos con su mapa, gráficas y estadísticas. Descanso: sueño y salud.
// Cartilla: cuidados. Más: collares, emergencias, lugares y ajustes.
// El tiempo y todo lo que depende de él (calor, mejores horas, temporada de procesionaria y garrapatas) va en su pestaña
var CARTAS_TIEMPO = ['tiempoCard', 'semanaCard', 'tempCard', 'procCard'];
var CARTAS_HOY = ['saludoCard', 'wrapCard', 'perrosDia', 'kmDeCard', 'tareasCard', 'raroCard', 'cargaCard', 'rutaCard', 'diaCard', 'notasCard', 'recuerdoCard', 'tendCard', 'apuCard', 'ahoraCard'];
function layout() {
  var dia = S.tipo === 'dia';
  document.body.classList.toggle('dia', dia);
  var orden = TAB === 'hoy' ? CARTAS_HOY : TAB === 'tiempo' ? CARTAS_TIEMPO
    : dia ? ['revCard', 'resumen', 'grafDiaCard', 'paseosCard', 'descCard']
    : (S.tipo === 'semana' || S.tipo === 'mes') ? ['revCard', 'resumen', 'vsCard', 'grafCard', 'quienCard', 'carrCard', 'explCard', 'olfCard', 'diasCard', 'compCard', 'medCard', 'favCard', 'lugStatCard', 'yoCard', 'recsCard', 'descCard']
    : ['resumen', 'vsCard', 'libroCard', 'grafCard', 'quienCard', 'carrCard', 'explCard', 'olfCard', 'medCard', 'compCard', 'diasCard', 'recsCard', 'favCard', 'lugStatCard', 'yoCard', 'descCard'];
  ['resumen', 'vsCard', 'saludoCard', 'wrapCard', 'tempCard', 'semanaCard', 'procCard', 'kmDeCard', 'perrosDia', 'tareasCard', 'recuerdoCard', 'quienCard', 'cargaCard', 'carrCard', 'raroCard', 'rutaCard', 'olfCard', 'apuCard', 'explCard', 'libroCard', 'tendCard', 'tiempoCard', 'diaCard', 'notasCard', 'revCard', 'ahoraCard', 'grafDiaCard', 'saludCard', 'grafCard', 'compCard', 'yoCard', 'diasCard', 'recsCard', 'favCard', 'medCard', 'lugStatCard', 'paseosCard', 'descCard'].forEach(function (id) {
    var e = $(id); if (!e) return;
    var i = orden.indexOf(id);
    e.style.display = i < 0 ? 'none' : '';
    e.style.order = i < 0 ? 99 : i;
  });
  if (TAB === 'hoy' && $('hoyFecha')) $('hoyFecha').textContent = mayus(HOY.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' }));
}

// ---------- pintar ----------
function pintarCabecera(r) {
  document.querySelectorAll('.seg button').forEach(function (b) { b.classList.toggle('on', b.getAttribute('data-t') === S.tipo); });
  var e = etiquetaPeriodo(r);
  $('lblA').textContent = e[0];
  $('lblB').textContent = e[1];
  $('nav').style.display = S.tipo === 'todo' ? 'none' : 'flex';
  $('ant').disabled = rango(S.tipo, S.off + 1).b < PRIMERO;
  $('sig').disabled = S.off === 0;
  var v = $('volver');
  if (S.pila.length) { v.style.display = ''; v.textContent = '‹ Volver a ' + NOMBRE_VOLVER[S.pila[S.pila.length - 1].tipo]; }
  else v.style.display = 'none';
}

function pintarChips() {
  var h = '<button class="chip' + (S.perro === 'todos' ? ' on' : '') + '" data-p="todos"><span class="duo">' + D.perros.map(function (p) { return '<i style="background:' + p.color + '"></i>'; }).join('') + '</span>Los dos</button>';
  D.perros.forEach(function (p) {
    h += '<button class="chip' + (S.perro === p.id ? ' on' : '') + '" style="--c:' + p.color + '" data-p="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</button>';
  });
  var c = $('chips'); c.innerHTML = h;
  Array.prototype.forEach.call(c.children, function (b) { b.onclick = function () { var id = b.getAttribute('data-p'); irMapaPerro(id); }; });
}

function pintarHero(r, ok) {
  var km = sumaKm(ok);
  var h = '<div data-mapa="todos"><div class="l">Distancia recorrida <span style="color:var(--dim)">›</span></div><div class="big">' + fmt(km) + '<small>km</small></div></div>';
  if (S.tipo !== 'todo') {
    var antes = sumaKm(paseosEn(rango(S.tipo, S.off + 1), true));
    if (antes > 0.05) {
      var pct = Math.round((km - antes) / antes * 100);
      var cls = pct > 2 ? 'up' : (pct < -2 ? 'down' : 'eq');
      var txt = cls === 'eq' ? 'Igual que ' + NOMBRE_PERIODO[S.tipo] : (pct > 0 ? '▲ ' : '▼ ') + Math.abs(pct) + ' % ' + (pct > 0 ? 'más' : 'menos') + ' que ' + NOMBRE_PERIODO[S.tipo];
      h += '<span class="delta ' + cls + '">' + txt + '</span>';
    }
  }
  if (S.perro === 'todos' && D.perros.length > 1 && km > 0) {
    h += '<div class="reparto"><div class="barra">';
    var ley = '';
    D.perros.forEach(function (p) {
      var k = sumaKm(ok.filter(function (x) { return x.perro === p.id; }));
      h += '<div style="width:' + (k / km * 100) + '%;background:' + p.color + '"></div>';
      ley += '<span data-mapa="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + ' · ' + fmt(k) + ' km</span>';
    });
    h += '</div><div class="ley">' + ley + '</div></div>';
  }
  $('hero').innerHTML = h;
}

function pintarKpis(r, ok) {
  var media = r.dias.length ? sumaKm(ok) / r.dias.length : 0;
  var h = '';
  h += '<div class="kpi"><div class="l">' + ico('route') + 'Paseos</div><div class="v">' + ok.length + '</div></div>';
  h += '<div class="kpi"><div class="l">' + ico('clock') + 'En marcha</div><div class="v">' + dur(sumaT(ok)) + '</div></div>';
  h += '<div class="kpi"><div class="l">' + ico('avg') + 'Media/día</div><div class="v">' + fmt(media) + '<small>km</small></div></div>';
  // v66: desnivel (por perro se toma el que más subió, para no sumar dos veces la misma cuesta cuando van juntos)
  var conA = ok.filter(function (x) { return x.sube != null; });
  if (conA.length) { var porP = {}; conA.forEach(function (x) { porP[x.perro] = (porP[x.perro] || 0) + x.sube; }); var sb = Math.max.apply(null, Object.keys(porP).map(function (k) { return porP[k]; }));
    h += '<div class="kpi"><div class="l">⛰ Desnivel</div><div class="v">' + (sb >= 10000 ? fmt(sb / 1000, 1) + '<small>km</small>' : Math.round(sb) + '<small>m</small>') + '</div></div>'; }
  $('kpis').innerHTML = h;
  $('kpis').classList.toggle('k4', !!conA.length);
}

// Vista de día: los km del día arriba del todo y una tarjeta por perro. Tocarla deja solo su ruta en el mapa.
function fmtMin(m) { m = Math.round(m || 0); return Math.floor(m / 60) + 'h ' + ('0' + (m % 60)).slice(-2); }
function saludDia(pid, dia) { var o = (D.salud || {})[pid]; return o ? o[dia] : null; }
function kmDia(pid, dia) { return sumaKm(D.paseos.filter(function (x) { return x.perro === pid && x.dia === dia && x.estado === 'ok'; })); }
// Referencia del anillo: tu objetivo para ese perro; si no hay, la media diaria de los 30 días anteriores (mínimo 2 km)
function objetivoDe(pid) { var u = D.usr || {}; return u.objetivo && +u.objetivo[pid] > 0 ? +u.objetivo[pid] : 0; }
function rachaDe(pid) {
  var o = objetivoDe(pid); if (!o) return 0;
  var n = 0, d = new Date(HOY);
  if (kmDia(pid, iso(d)) >= o) n++;
  for (d = sumarDias(d, -1); d >= PRIMERO; d = sumarDias(d, -1)) { if (kmDia(pid, iso(d)) >= o) n++; else break; }
  return n;
}
function metaPerro(pid, dia) {
  if (objetivoDe(pid)) return objetivoDe(pid);
  var d0 = parse(dia), t = 0;
  for (var i = 1; i <= 30; i++) t += kmDia(pid, iso(sumarDias(d0, -i)));
  return Math.max(2, t / 30);
}
function anillos(lista) {
  var h = '<svg viewBox="0 0 136 136">';
  lista.forEach(function (a, i) {
    var r = 58 - i * 16, c = 2 * Math.PI * r, f = Math.min(1, a.f);
    h += '<circle cx="68" cy="68" r="' + r + '" stroke="' + a.color + '" stroke-opacity=".16" stroke-width="12"/>' +
      '<circle cx="68" cy="68" r="' + r + '" stroke="' + a.color + '" stroke-width="12" stroke-dasharray="' + c.toFixed(1) + '" stroke-dashoffset="' + (c * (1 - f)).toFixed(1) + '"/>';
  });
  return '<div class="rings">' + h + '</svg></div>';
}
function pintarPerrosDia(r) {
  var c = $('perrosDia');
  if (S.tipo !== 'dia') { c.innerHTML = ''; return; }
  var todos = paseosEn(r, true, 'todos'), km = sumaKm(todos);
  var et = S.off === 0 ? 'Hoy han andado' : (S.off === 1 ? 'Ayer anduvieron' : 'Ese día anduvieron');
  var ri = D.perros.slice(0, 3).map(function (p) { var k = kmDia(p.id, r.ia), m = metaPerro(p.id, r.ia); return { id: p.id, color: p.color, nombre: p.nombre, k: k, m: m, f: k / m }; });
  var h = '<div class="hoyHero" data-mapa="todos">' + anillos(ri) + '<div><div class="l">' + et + ' <span style="color:var(--dim)">›</span></div><div class="big">' + fmt(km) + '<small>km</small></div>' +
    '<div class="sub">' + (todos.length ? todos.length + (todos.length === 1 ? ' paseo' : ' paseos') + ' · ' + dur(sumaT(todos)) + ' en marcha' : 'Sin paseos todavía') + '</div>' +
    '<div class="rleg">' + ri.map(function (a) { return '<span data-mapa="' + a.id + '"><i style="background:' + a.color + '"></i>' + a.nombre + '<b style="margin-left:auto">' + Math.round(a.f * 100) + ' %</b></span>'; }).join('') + '<span style="font-size:10.5px;color:var(--dim);font-weight:600">' + (D.perros.some(function (p) { return objetivoDe(p.id); }) ? 'de su objetivo diario' : 'de su media diaria (30 días) · pon un objetivo en Collares') + '</span></div></div></div><div class="pdg">';
  D.perros.forEach(function (p) {
    var l = paseosEn(r, true, p.id), sd = saludDia(p.id, r.ia);
    var serie = [], mx = 0.1, d0 = parse(r.ia);
    for (var i = 6; i >= 0; i--) { var k = kmDia(p.id, iso(sumarDias(d0, -i))); serie.push(k); mx = Math.max(mx, k); }
    h += '<button class="pd' + (S.perro === p.id ? ' on' : '') + '" style="--c:' + p.color + '" data-p="' + p.id + '">' +
      '<div class="n"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</div>' +
      '<div class="v">' + fmt(sumaKm(l)) + '<small>km</small></div>' +
      '<div class="d">' + (l.length ? l.length + (l.length === 1 ? ' paseo' : ' paseos') + ' · ' + dur(sumaT(l)) : 'Sin paseos') + '</div>' +
      (objetivoDe(p.id) ? '<div class="z">🎯 ' + fmt(Math.min(sumaKm(l), objetivoDe(p.id))) + ' de ' + fmt(objetivoDe(p.id)) + ' km' + (S.off === 0 && rachaDe(p.id) > 1 ? ' · 🔥 ' + rachaDe(p.id) + ' días seguidos' : '') + '</div>' : '') +
      (sd && (sd.noche != null || sd.dia != null) ? '<div class="z">' + ico('moon') + fmtMin((sd.noche || 0) + (sd.dia || 0)) + (sd.calma != null ? ' · ' + ico('sofa') + fmtMin(sd.calma) : '') + '</div>' : '') +
      '<div class="spk">' + serie.map(function (k, i) { return '<i class="' + (i === 6 ? 'h' : '') + '" style="height:' + Math.max(6, k / mx * 100) + '%"></i>'; }).join('') + '</div>' +
      '<div class="spkL"><span>7 días</span><span>' + fmt(serie.reduce(function (a, b) { return a + b; }, 0)) + ' km</span></div>' +
      '</button>';
  });
  c.innerHTML = h + '</div>';
  Array.prototype.forEach.call(c.querySelectorAll('.pd'), function (b) {
    b.onclick = function () { irMapaPerro(b.getAttribute('data-p')); };
  });
}

// ---------- ¿De dónde salen los km? Cada trayecto del día, en orden, con lo que suma y lo que no ----------
// Si Choco y Moa iban juntos se ve en una sola fila, y con un toque se corrige para los dos a la vez.
var KD_COCHE = false;
function pintarKmDe(r) {
  var card = $('kmDeCard'); if (!card) return;
  if (S.tipo !== 'dia') { card.style.display = 'none'; return; }
  var l = D.paseos.filter(function (x) { return x.dia === r.ia && x.estado !== 'borrado' && PERROS[x.perro] && (!S.perro || S.perro === 'todos' || x.perro === S.perro); }).sort(function (a, b) { return a.inicio - b.inicio; });
  if (!l.length) { card.style.display = 'none'; return; }
  card.style.display = '';
  // Junta en un grupo los trayectos de perros distintos que van a la vez (se solapan más de la mitad)
  var grupos = [];
  l.forEach(function (x) {
    var g = null;
    for (var i = 0; i < grupos.length && !g; i++) {
      var G = grupos[i]; if (G.l.some(function (y) { return y.perro === x.perro; })) continue;
      var sol = Math.min(G.fin, x.fin) - Math.max(G.ini, x.inicio), corto = Math.min(G.fin - G.ini, x.fin - x.inicio) || 1;
      if (sol / corto > 0.5 && (G.l[0].estado === 'ok') === (x.estado === 'ok')) g = G;
    }
    if (g) { g.l.push(x); g.ini = Math.min(g.ini, x.inicio); g.fin = Math.max(g.fin, x.fin); }
    else grupos.push({ l: [x], ini: x.inicio, fin: x.fin });
  });
  var si = l.filter(function (x) { return x.estado === 'ok'; }), no = l.filter(function (x) { return x.estado !== 'ok'; });
  var porPerro = function (lst) { var o = {}; lst.forEach(function (x) { o[x.perro] = (o[x.perro] || 0) + x.km; }); return D.perros.filter(function (p) { return o[p.id]; }).map(function (p) { return nomC(p) + ' ' + fmt(o[p.id]); }).join(' · ') || '—'; };
  var yo = ((D.usr || {}).yo || {})[r.ia];
  var h = '<div class="kdRes"><div><b style="color:#6FD08C">' + fmt(sumaKm(si)) + ' km</b><span>Suman · ' + porPerro(si) + '</span></div></div>';
  if (yo != null) h += '<div class="kdD" style="margin:-4px 0 8px">🚶 Tú, según el Garmin: <b>' + fmt(yo) + ' km</b>. Es normal que ellos hagan bastante más (van y vuelven).</div>';
  h += '<div class="kdD" style="margin:-2px 0 6px">Toca un trayecto para verlo en el mapa. Si uno está mal, cámbialo aquí mismo.</div>';
  // v57: lo que no suma (coche…) va aparte, dentro de un desplegable «Coche» cerrado
  var hNo = '', nNo = 0;
  grupos.forEach(function (G, gi) {
    var ok = G.l[0].estado === 'ok', km = sumaKm(G.l) / G.l.length, x0 = G.l[0];
    var h0 = h; if (!ok) { h = ''; nNo++; }
    var med = G.l.reduce(function (a, x) { return a + (x.velMedia || 0); }, 0) / G.l.length, mx = Math.max.apply(null, G.l.map(function (x) { return x.velMax || 0; }));
    var aviso = '';
    if (ok && med > 7) aviso = '⚠️ Va bastante rápido para un paseo (media ' + fmt(med) + ' km/h). ¿Fue en coche?';
    else if (ok && G.l.some(function (x) { return x.km > 6; })) aviso = '⚠️ Trayecto largo. Míralo en el mapa por si se coló un viaje.';
    var porque = !ok ? (x0.motivo ? String(x0.motivo).replace(/^Cerebro: /, '') : (x0.estado === 'largo' ? 'Más de ' + (x0.bici ? (D.ajustes.maxKmBici || 40) : D.ajustes.maxKmPorPaseo) + ' km' : 'Velocidad de coche')) : '';
    h += '<div class="kdF" data-g="' + gi + '"><div class="kdT">' + hora(G.ini) + '–' + hora(G.fin) + ' <span class="dim" style="font-weight:500">' + dur(G.fin - G.ini) + '</span>' +
      '<span class="kdE ' + (ok ? 'si' : 'no') + '">' + (ok ? '✓ Suma' : (x0.estado === 'coche' ? '🚗 No suma' : 'No suma')) + (x0.manual ? ' · tú' : (x0.aprendido ? ' · aprendido' : '')) + '</span></div>' +
      '<div class="kdP">' + G.l.map(function (x) { var p = PERROS[x.perro]; return '<span><i style="background:' + p.color + '"></i>' + esc(nomC(p)) + ' <b>' + fmt(x.km, 2) + ' km</b></span>'; }).join('') + '</div>' +
      '<div class="kdD">Media ' + fmt(med) + ' km/h · máx ' + fmt(mx, 0) + ' km/h' + (porque ? ' · Por qué no suma: ' + esc(porque) : '') + '</div>' +
      (aviso ? '<div class="kdD kdW">' + aviso + '</div>' : '') +
      '<div class="kdB">' + (ok ? '<button class="r" data-a="coche">🚗 Fue en coche, quitar</button>' : '<button class="g" data-a="ok">🐾 Fue paseo, sumar</button>') +
      (x0.manual ? '<button data-a="auto">↺ Como lo veía la app</button>' : '') + '<button data-a="mapa">🗺 Ver</button></div></div>';
    if (!ok) { hNo += h; h = h0; }
  });
  if (nNo) h += '<details class="kdCoche" id="kdCoche"' + (KD_COCHE ? ' open' : '') + '><summary>🚗 Coche <span>' + nNo + (nNo === 1 ? ' trayecto' : ' trayectos') + ' · ' + fmt(sumaKm(no)) + ' km que no suman</span></summary>' + hNo + '</details>';
  if (!si.length && !nNo) h += '<div class="dim">Sin trayectos</div>';
  $('kmDe').innerHTML = h;
  try { $('kdCoche').addEventListener('toggle', function () { KD_COCHE = this.open; }); } catch (e) {}
  $('kmDeSub').textContent = grupos.length + (grupos.length === 1 ? ' trayecto' : ' trayectos');
  Array.prototype.forEach.call($('kmDe').querySelectorAll('.kdF'), function (f) {
    var G = grupos[+f.getAttribute('data-g')];
    f.onclick = function (ev) {
      var b = ev.target.closest ? ev.target.closest('button') : null, a = b ? b.getAttribute('data-a') : 'mapa';
      if (a === 'mapa') { try { seleccionar(G.l[0]); } catch (e) {} return; }
      if (a === 'auto') { G.l.forEach(function (x) { marcar(x, null, true); }); return; }
      if (G.l.length === 1) marcar(G.l[0], a); else { marcarVarios(G.l, a); toast(a === 'coche' ? '🚗 Quitado para los ' + G.l.length + ' · ya no suma' : '🐾 Sumado para los ' + G.l.length); }
    };
  });
}

// Sueño y descanso: noche, siestas, descanso y rato activo, en una barra de 24 h
var SCOL = { noche: '#6C63FF', dia: '#3B82F6', calma: '#2BB3A3', activo: '#6FD08C' };
function barraSueno(v) {
  var tot = 1440, h = '<div class="sbar">';
  ['noche', 'dia', 'calma', 'activo'].forEach(function (k) { if (v[k]) h += '<div style="width:' + Math.min(100, v[k] / tot * 100) + '%;background:' + SCOL[k] + '"></div>'; });
  h += '</div><div class="sk">' +
    '<div><span><i style="background:' + SCOL.noche + '"></i>Noche</span><b>' + (v.noche != null ? fmtMin(v.noche) : '–') + '</b></div>' +
    '<div><span><i style="background:' + SCOL.dia + '"></i>Siestas</span><b>' + (v.dia != null ? fmtMin(v.dia) : '–') + '</b></div>' +
    '<div><span><i style="background:' + SCOL.calma + '"></i>Descanso</span><b>' + (v.calma != null ? fmtMin(v.calma) : '–') + '</b></div>' +
    '<div><span><i style="background:' + SCOL.activo + '"></i>Activo</span><b>' + (v.activo != null ? fmtMin(v.activo) : '–') + '</b></div></div>';
  return h;
}
function pintarSalud(r) {
  var c = $('salud'), SD = D.salud || {}, hay = Object.keys(SD).some(function (k) { return Object.keys(SD[k] || {}).length; });
  var perros = S.perro === 'todos' ? D.perros : [PERROS[S.perro]];
  if (!hay) {
    $('saludSub').textContent = '';
    c.innerHTML = '<div class="dim" style="line-height:1.5">Todavía no hay datos de sueño. Tractive solo da los del día de hoy, así que la app los va guardando cada vez que la abres. Si tras actualizar sigue vacío, puede que tu plan de Tractive no incluya el seguimiento de bienestar.</div>';
    return;
  }
  var h = '';
  if (S.tipo === 'dia') {
    $('saludSub').textContent = S.off === 0 ? 'hoy' : '';
    perros.forEach(function (p) {
      var v = saludDia(p.id, r.ia);
      h += '<div class="sl"><div class="n"><span data-mapa="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</span>' +
        (v && v.noche != null ? '<small>' + fmtMin((v.noche || 0) + (v.dia || 0)) + ' dormido</small>' : '') + '</div>' +
        (v ? barraSueno(v) : '<div class="dim">Sin datos de este día</div>') + '</div>';
    });
  } else {
    $('saludSub').textContent = 'media por día';
    perros.forEach(function (p) {
      var o = SD[p.id] || {}, l = r.dias.map(function (d) { return o[d]; }).filter(Boolean), m = {};
      ['noche', 'dia', 'calma', 'activo'].forEach(function (k) {
        var x = l.filter(function (v) { return v[k] != null; });
        m[k] = x.length ? x.reduce(function (a, v) { return a + v[k]; }, 0) / x.length : null;
      });
      h += '<div class="sl"><div class="n"><span data-mapa="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</span><small>' +
        (l.length ? 'media de ' + l.length + (l.length === 1 ? ' día' : ' días') + ' con datos' : 'sin datos') + '</small></div>' +
        (l.length ? barraSueno(m) : '') + '</div>';
    });
  }
  c.innerHTML = h;
}

function cubos(r) {
  var c = [];
  if (S.tipo === 'semana' || S.tipo === 'mes') {
    for (var d = new Date(r.a); d <= r.b; d = sumarDias(d, 1)) c.push({ l: S.tipo === 'semana' ? d.toLocaleDateString('es-ES', { weekday: 'short' }) : String(d.getDate()), k: iso(d), dia: new Date(d) });
    var idx = {}; c.forEach(function (x, i) { idx[x.k] = i; });
    return { c: c, de: function (x) { return idx[x.dia]; } };
  }
  var ini = S.tipo === 'anio' ? new Date(r.a) : new Date(PRIMERO.getFullYear(), PRIMERO.getMonth(), 1);
  for (var m = new Date(ini.getFullYear(), ini.getMonth(), 1); m <= r.b; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
    c.push({ l: MESES[m.getMonth()] + (S.tipo === 'todo' ? ' ' + String(m.getFullYear()).slice(2) : ''), k: m.getFullYear() * 12 + m.getMonth(), mes: new Date(m) });
  }
  var idm = {}; c.forEach(function (x, i) { idm[x.k] = i; });
  return { c: c, de: function (x) { var p = parse(x.dia); return idm[p.getFullYear() * 12 + p.getMonth()]; } };
}

// Abre un día (con su mapa) o un mes, recordando de dónde venías para poder volver
function irA(cubo) {
  if (!cubo.dia && !cubo.mes) return;
  S.pila.push({ tipo: S.tipo, off: S.off });
  if (cubo.dia) { S.tipo = 'dia'; S.off = Math.round((HOY - cubo.dia) / 86400000); }
  else { S.tipo = 'mes'; S.off = (HOY.getFullYear() * 12 + HOY.getMonth()) - (cubo.mes.getFullYear() * 12 + cubo.mes.getMonth()); }
  if (S.off < 0) S.off = 0;
  todo(); window.scrollTo(0, 0);
}
function volver() {
  var v = S.pila.pop(); if (!v) return;
  S.tipo = v.tipo; S.off = v.off; todo(); window.scrollTo(0, 0);
}

function pintarGrafica(r, ok) {
  if (S.tipo === 'dia') return;
  var cv = $('graf'); if (!cv) return;
  if (typeof Chart === 'undefined') { cv.parentNode.innerHTML = '<div class="vacio">Sin conexión para la gráfica</div>'; return; }
  var cb = cubos(r);
  var perros = S.perro === 'todos' ? D.perros : [PERROS[S.perro]];
  var sets = perros.map(function (p) {
    var v = cb.c.map(function () { return 0; });
    ok.forEach(function (x) { if (x.perro === p.id) { var i = cb.de(x); if (i != null) v[i] += x.km; } });
    return { label: nomC(p), data: v.map(function (n) { return +n.toFixed(2); }), backgroundColor: p.color, borderRadius: 7, borderSkipped: false, maxBarThickness: 26 };
  });
  var porMes = S.tipo === 'anio' || S.tipo === 'todo';
  $('grafSub').textContent = porMes ? 'por mes' : 'por día';
  $('grafHint').textContent = porMes ? 'Toca un mes para verlo' : 'Toca un día para ver su ruta en el mapa';
  if (grafica) grafica.destroy();
  grafica = new Chart(cv, {
    type: 'bar',
    data: { labels: cb.c.map(function (x) { return x.l; }), datasets: sets },
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
      onClick: function (ev, el) { if (el && el.length) irA(cb.c[el[0].index]); },
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: 'rgba(14,18,21,.95)', borderColor: 'rgba(255,255,255,.12)', cornerRadius: 10, titleFont: { weight: '700' }, borderWidth: 1, padding: 10, callbacks: { label: function (c) { return ' ' + c.dataset.label + ': ' + fmt(c.parsed.y, 2) + ' km'; } } }
      },
      scales: {
        x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: '#8B969E', font: { size: 11, weight: '600' }, maxRotation: 0, autoSkip: true, maxTicksLimit: S.tipo === 'mes' ? 10 : 12 } },
        y: { stacked: true, beginAtZero: true, border: { display: false }, grid: { color: 'rgba(255,255,255,.05)' }, ticks: { color: '#59636B', font: { size: 10 }, maxTicksLimit: 5, callback: function (v) { return v + ' km'; } } }
      }
    }
  });
}

// Lista de días (semana/mes) o de meses (año/todo). Tocar un día abre su mapa.
function pintarDias(r, ok) {
  var c = $('dias'); c.innerHTML = '';
  if (S.tipo === 'dia') return;
  var perros = S.perro === 'todos' ? D.perros : [PERROS[S.perro]];
  var filas = [];
  if (S.tipo === 'semana' || S.tipo === 'mes') {
    $('diasTit').textContent = 'Días';
    $('diasSub').textContent = 'toca uno para ver su ruta';
    r.dias.slice().reverse().forEach(function (s) {
      var d = parse(s);
      filas.push({ t1: d.toLocaleDateString('es-ES', { weekday: 'short' }) + ' ' + d.getDate(), t2: MESES[d.getMonth()], l: ok.filter(function (x) { return x.dia === s; }), ir: { dia: d } });
    });
  } else {
    $('diasTit').textContent = 'Meses';
    $('diasSub').textContent = 'toca uno para verlo';
    var ini = S.tipo === 'anio' ? new Date(r.a) : new Date(PRIMERO.getFullYear(), PRIMERO.getMonth(), 1);
    var meses = [];
    for (var m = new Date(ini.getFullYear(), ini.getMonth(), 1); m <= r.fin; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) meses.push(new Date(m));
    meses.reverse().forEach(function (m) {
      var pref = m.getFullYear() + '-' + ('0' + (m.getMonth() + 1)).slice(-2);
      filas.push({ t1: MESES_L[m.getMonth()], t2: String(m.getFullYear()), l: ok.filter(function (x) { return x.dia.slice(0, 7) === pref; }), ir: { mes: m } });
    });
  }
  var max = filas.reduce(function (a, f) { return Math.max(a, sumaKm(f.l)); }, 0) || 1;
  filas.forEach(function (f) {
    var km = sumaKm(f.l), barra = '';
    perros.forEach(function (p) {
      var k = sumaKm(f.l.filter(function (x) { return x.perro === p.id; }));
      if (k > 0) barra += '<div style="width:' + (k / max * 100) + '%;background:' + p.color + '"></div>';
    });
    var b = document.createElement('button'); b.className = 'dl';
    b.innerHTML = '<div class="f"><b>' + f.t1 + '</b><span>' + f.t2 + '</span></div><div class="bar">' + barra + '</div>' +
      '<div class="km' + (km > 0 ? '' : ' cero') + '">' + (km > 0 ? fmt(km) + ' km' : '—') + '</div><div class="fl">›</div>';
    b.onclick = function () { irA(f.ir); };
    c.appendChild(b);
  });
}

function pintarRecords(r, ok) {
  if (S.tipo === 'dia') return;
  var c = $('recs');
  if (!ok.length) { $('recsCard').style.display = 'none'; return; }
  var largo = ok.reduce(function (a, x) { return x.km > a.km ? x : a; }, ok[0]);
  var rapido = ok.reduce(function (a, x) { return x.velMax > a.velMax ? x : a; }, ok[0]);
  var porDia = {}; ok.forEach(function (x) { porDia[x.dia] = (porDia[x.dia] || 0) + x.km; });
  var mejor = Object.keys(porDia).reduce(function (a, k) { return porDia[k] > porDia[a] ? k : a; }, Object.keys(porDia)[0]);
  c.innerHTML =
    '<button class="rec" id="rLargo">' + ico('trophy') + '<div class="v">' + fmt(largo.km) + ' km</div><div class="l">Paseo más largo<br>' + PERROS[largo.perro].nombre + ' · ' + fechaCorta(largo.dia) + '</div></button>' +
    '<button class="rec" id="rDia">' + ico('cal') + '<div class="v">' + fmt(porDia[mejor]) + ' km</div><div class="l">Mejor día<br>' + fechaCorta(mejor) + '</div></button>' +
    '<button class="rec" id="rRapido">' + ico('bolt') + '<div class="v">' + fmt(rapido.velMax, 0) + ' km/h</div><div class="l">Más rápido<br>' + PERROS[rapido.perro].nombre + ' · ' + fechaCorta(rapido.dia) + '</div></button>';
  $('rLargo').onclick = function () { irA({ dia: parse(largo.dia) }); };
  $('rRapido').onclick = function () { irA({ dia: parse(rapido.dia) }); };
  $('rDia').onclick = function () { irA({ dia: parse(mejor) }); };
}

try { document.getElementById('descDet').addEventListener('toggle', function () { try { var r = rango(S.tipo, S.off); pintarMapa(r, paseosEn(r, true)); } catch (e) {} }); } catch (e) {}
function iniciarMapa() {
  if (typeof L === 'undefined') { $('mapa').innerHTML = '<div class="vacio">Sin conexión para el mapa</div>'; return; }
  mapa = L.map('mapa', { zoomControl: false, preferCanvas: true, renderer: L.canvas({ tolerance: 14 }), attributionControl: false }).setView([43.54, -6.9], 9);
  L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(mapa);
  $('mapaAbrir').onclick = function () { mapaGrande(true); };
  $('mapaCerrar').onclick = function () { mapaGrande(false); };
  $('zMas').onclick = function () { mapa.zoomIn(); };
  $('zMenos').onclick = function () { mapa.zoomOut(); };
  $('zCalor').onclick = function () {
    CALOR = !CALOR; this.style.background = CALOR ? '#FFE3D6' : '';
    if (CALOR && VELMAP) { VELMAP = false; $('zVel').style.background = ''; }
    toast(CALOR ? '🔥 Mapa de calor: donde más han pasado, más intenso' : 'Mapa normal');
    pintarMapa(rango(S.tipo, S.off), paseosEn(rango(S.tipo, S.off), true));
  };
  $('zVel').onclick = function () {
    VELMAP = !VELMAP; this.style.background = VELMAP ? '#FFF3C4' : '';
    if (VELMAP && CALOR) { CALOR = false; $('zCalor').style.background = ''; }
    toast(VELMAP ? '⚡ Ruta por colores: de verde (al paso) a rojo (corriendo)' : 'Colores de cada perro');
    pintarMapa(rango(S.tipo, S.off), paseosEn(rango(S.tipo, S.off), true));
  };
  $('zAjustar').onclick = function () { if (ULT_MARCO && ULT_MARCO.length) mapa.fitBounds(ULT_MARCO, { padding: [30, 30], maxZoom: 16 }); };
  ponerCapa(capaGuardada());
  capaRutas = L.layerGroup().addTo(mapa);
  capaSel = L.layerGroup().addTo(mapa);
  capaLug = L.layerGroup().addTo(mapa);
  capaAhora = L.layerGroup().addTo(mapa);
  mapa.on('click', function (e) {
    if (!modoLugar) { if (TAB === 'rutas' && !EDIT) acercarAZona(mapa, e.latlng); return; }
    nuevoLugar = { lat: +e.latlng.lat.toFixed(5), lon: +e.latlng.lng.toFixed(5), r: nuevoLugar ? nuevoLugar.r : 100, nombre: nuevoLugar ? nuevoLugar.nombre : '', tipo: nuevoLugar ? nuevoLugar.tipo : 'si' };
    pintarLugares(); pintarFormLugar();
  });
  document.querySelectorAll('.capas button').forEach(function (b) {
    b.onclick = function () { ponerCapa(b.getAttribute('data-c')); };
  });
}
// Fondos del mapa (todos de Esri, sin clave): Mapa (callejero), Claro y Oscuro (estilo lienzo, muy limpios), Satélite (con carreteras y nombres) y Relieve
var ESRI = 'https://server.arcgisonline.com/ArcGIS/rest/services/';
// Cada trozo de mapa se busca primero en el iPhone (zonas bajadas para cuando no hay cobertura) y, si no está, en internet
var TileLocal = null;
function esri(ruta, o) {
  o = o || {}; o.maxZoom = 20; if (!o.maxNativeZoom) o.maxNativeZoom = 19;
  if (!TileLocal && L.TileLayer && L.TileLayer.extend) TileLocal = L.TileLayer.extend({
    createTile: function (coords, done) {
      var img = document.createElement('img'), self = this, remoto = this.getTileUrl(coords), local = 'teselas/' + this.options.clave + '/' + coords.z + '_' + coords.x + '_' + coords.y + '.jpg', probado = false;
      img.alt = ''; img.setAttribute('role', 'presentation');
      img.onload = function () { self._tileOnLoad(done, img); };
      img.onerror = function () { if (!probado) { probado = true; img.src = remoto; } else self._tileOnError(done, img, new Error('sin mapa')); };
      img.src = (location.protocol === 'file:' && ZONAS_HAY) ? local : (probado = true, remoto);
      return img;
    }
  });
  o.clave = ruta.replace(/[^A-Za-z0-9]/g, '_');
  return TileLocal ? new TileLocal(ESRI + ruta + '/MapServer/tile/{z}/{y}/{x}', o) : L.tileLayer(ESRI + ruta + '/MapServer/tile/{z}/{y}/{x}', o);
}
var ZONAS_HAY = !!(window.DATOS && window.DATOS.zonasMapa && window.DATOS.zonasMapa.length);
try { if (window.DATOS && window.DATOS.zonasMapa) ZONAS = window.DATOS.zonasMapa; } catch (e) {}
function nuevaCapa(n) {
  if (n === 'claro') return L.layerGroup([esri('Canvas/World_Light_Gray_Base', { maxNativeZoom: 16, attribution: '© Esri · OpenStreetMap' }), esri('Canvas/World_Light_Gray_Reference', { maxNativeZoom: 16 })]);
  if (n === 'oscuro') return L.layerGroup([esri('Canvas/World_Dark_Gray_Base', { maxNativeZoom: 16, attribution: '© Esri · OpenStreetMap' }), esri('Canvas/World_Dark_Gray_Reference', { maxNativeZoom: 16 })]);
  if (n === 'sat') return L.layerGroup([esri('World_Imagery', { attribution: '© Esri' }), esri('Reference/World_Transportation', { opacity: 0.85 }), esri('Reference/World_Boundaries_and_Places')]);
  if (n === 'relieve') return esri('World_Topo_Map', { attribution: '© Esri' });
  return esri('World_Street_Map', { attribution: '© Esri · OpenStreetMap' });
}
// Mapa a pantalla completa: más sitio para mover, ampliar y tocar trayectos
function mapaGrande(on) {
  if (!mapa) return;
  if (on && (TAB !== 'rutas' || RT.modo !== 'rec')) irRecorridos(); // el mapa vive en la pestaña Rutas
  var ya = document.body.classList.contains('mapaGrande');
  if (ya === on) return;
  document.body.classList.toggle('mapaGrande', on);
  if (on) {
    var r = rango(S.tipo, S.off), e = etiquetaPeriodo(r);
    $('mapaTit2').innerHTML = esc($('mapaTit').textContent + ' · ' + e[0]) + '<span>' + esc(S.perro === 'todos' ? 'Los dos' : PERROS[S.perro].nombre) + ' · toca un trayecto para ver sus datos</span>';
  }
  setTimeout(function () {
    mapa.invalidateSize();
    if (!EDIT && ULT_MARCO && ULT_MARCO.length) mapa.fitBounds(ULT_MARCO, { padding: on ? [70, 40] : [26, 26], maxZoom: 17 });
    else if (EDIT) mapa.fitBounds(EDIT.pts, { padding: [70, 40], maxZoom: 18 });
  }, 150);
}
function capaGuardada() { try { var c = localStorage.getItem('capaMapa3'); if (c === 'mapa' || c === 'claro' || c === 'oscuro' || c === 'sat' || c === 'relieve') return c; } catch (e) {} return 'mapa'; }
function ponerCapa(n) {
  if (!mapa) return;
  if (!capasBase[n]) capasBase[n] = nuevaCapa(n);
  Object.keys(capasBase).forEach(function (k) { if (mapa.hasLayer(capasBase[k])) mapa.removeLayer(capasBase[k]); });
  capasBase[n].addTo(mapa); S.capa = n;
  document.querySelectorAll('.capas button').forEach(function (x) { x.classList.toggle('on', x.getAttribute('data-c') === n); });
  try { localStorage.setItem('capaMapa3', n); } catch (e) {}
}

function pintarMapa(r, ok) {
  var dia = S.tipo === 'dia';
  $('mapaTit').textContent = dia ? 'Ruta del día' : 'Recorridos';
  $('edDiaBtn').style.display = dia && paseosEn(r, true).concat(paseosEn(r, false)).some(function (x) { return x.estado !== 'borrado' && x.ruta && x.ruta.length > 1; }) ? '' : 'none';
  if (!mapa) return;
  capaRutas.clearLayers(); capaSel.clearLayers();
  var lim = [], limCoche = [];
  if (dia) {
    // Lo descartado por ir en coche, en gris discontinuo: v56: solo si abres el desplegable «Coche»
    var verCoche = false; try { verCoche = $('descCard').querySelector('details').open; } catch (e) {}
    if (verCoche) paseosEn(r, false).forEach(function (x) {
      L.polyline(x.ruta, { color: '#A3ADB8', weight: 3, opacity: 0.75, dashArray: '6 8' }).on('click', function () { seleccionar(x); }).addTo(capaRutas);
      x.ruta.forEach(function (p, i) { if (i % 10 === 0) limCoche.push(p); });
    });
  }
  // Mapa de calor de verdad: el tiempo que han pasado en cada trocito de terreno (25 m), de azul (poco) a rojo (mucho)
  if (CALOR) {
    var celda = 0.000225, cel = {}, n = 0;
    var sumar = function (paso) {
      cel = {}; n = 0;
      ok.forEach(function (x) {
        if (!x.ruta || x.ruta.length < 2) return;
        var tp = Math.max(1, (x.fin - x.inicio) / x.ruta.length), k0 = Math.cos(x.ruta[0][0] * Math.PI / 180);
        x.ruta.forEach(function (q) {
          var k = Math.round(q[0] / paso) + '_' + Math.round(q[1] * k0 / paso), c = cel[k];
          if (!c) { c = cel[k] = { la: 0, lo: 0, n: 0, t: 0, v: {} }; n++; }
          c.la += q[0]; c.lo += q[1]; c.n++; c.t += tp; c.v[x.inicio] = 1;
        });
      });
    };
    sumar(celda); if (n > 5000) { celda *= 2; sumar(celda); } if (n > 5000) { celda *= 2; sumar(celda); }
    var l = Object.keys(cel).map(function (k) { var c = cel[k]; return { la: c.la / c.n, lo: c.lo / c.n, t: c.t, veces: Object.keys(c.v).length }; });
    var tmax = l.reduce(function (m, c) { return Math.max(m, c.t); }, 1), rend = L.canvas({ padding: 0.5 });
    var rampa = [[0, [43, 131, 186]], [0.3, [102, 194, 165]], [0.5, [230, 245, 152]], [0.7, [253, 174, 97]], [0.85, [244, 109, 67]], [1, [215, 25, 28]]];
    var color = function (v) { for (var i = 1; i < rampa.length; i++) if (v <= rampa[i][0]) { var a = rampa[i - 1], b = rampa[i], f = (v - a[0]) / (b[0] - a[0]); return 'rgb(' + [0, 1, 2].map(function (j) { return Math.round(a[1][j] + (b[1][j] - a[1][j]) * f); }).join(',') + ')'; } return 'rgb(215,25,28)'; };
    var radio = celda * 111000 * 0.75;
    l.sort(function (a, b) { return a.t - b.t; }).forEach(function (c) {
      var v = Math.log(1 + c.t) / Math.log(1 + tmax);
      L.circle([c.la, c.lo], { renderer: rend, radius: radio * (0.8 + v * 0.7), stroke: false, fillColor: color(v), fillOpacity: 0.35 + v * 0.55, interactive: false }).addTo(capaRutas);
      lim.push([c.la, c.lo]);
    });
    // Los sitios donde más tiempo han pasado (zonas de unos 150 m)
    var zonas = {};
    l.forEach(function (c) { var k = Math.round(c.la / 0.0014) + '_' + Math.round(c.lo / 0.0019), z = zonas[k] = zonas[k] || { la: 0, lo: 0, w: 0, t: 0 }; z.la += c.la * c.t; z.lo += c.lo * c.t; z.w += c.t; z.t += c.t; });
    var top = Object.keys(zonas).map(function (k) { var z = zonas[k]; return { la: z.la / z.w, lo: z.lo / z.w, t: z.t }; }).sort(function (a, b) { return b.t - a.t; });
    // Tres sitios distintos (si dos zonas son del mismo sitio con nombre, cuenta una vez)
    var vistosT = {}; top = top.filter(function (z) { var si = sitioDe([z.la, z.lo]), k = si ? si.nombre : z.la.toFixed(3) + ',' + z.lo.toFixed(3); if (vistosT[k]) return false; vistosT[k] = 1; return true; }).slice(0, 3);
    top.forEach(function (z, i) {
      var si = sitioDe([z.la, z.lo]);
      L.marker([z.la, z.lo], { icon: L.divIcon({ className: '', html: '<div class="calTop">' + (i + 1) + '</div>', iconSize: [26, 26], iconAnchor: [13, 13] }) })
        .bindTooltip((i + 1) + 'º · ' + (si ? si.nombre + ' · ' : '') + dur(z.t), { direction: 'top', offset: [0, -12] }).addTo(capaRutas);
    });
    $('mapaVacio').style.display = ok.length ? 'none' : 'block';
    $('mapaHint').innerHTML = '🔥 Donde más tiempo han pasado: <span class="calLey"><i style="background:rgb(43,131,186)"></i>poco<i style="background:rgb(230,245,152)"></i><i style="background:rgb(253,174,97)"></i><i style="background:rgb(215,25,28)"></i>mucho</span>' +
      (top.length ? '<br>' + top.map(function (z, i) { var si = sitioDe([z.la, z.lo]); return '<b>' + (i + 1) + 'º</b> ' + (si ? esc(si.nombre) : 'zona ' + (i + 1)) + ' (' + dur(z.t) + ')'; }).join(' · ') : '') + '<br>Toca 🔥 para volver.';
    pintarLugares(); pintarMarcadores(); ULT_MARCO = lim;
    setTimeout(function () { mapa.invalidateSize(); if (lim.length) mapa.fitBounds(lim, { padding: [26, 26], maxZoom: 16 }); }, 80);
    return;
  }
  // Cuando van juntos, las rutas se pisan: primero todos los bordes blancos y luego las líneas,
  // el primer perro más ancho y el segundo más fino por encima (la azul de Moa va por dentro de la roja de Choco)
  var idxP = {}; D.perros.forEach(function (p, i) { idxP[p.id] = i; });
  var muchosR = ok.length > 200;
  if (VELMAP) {
    var conV = ok.filter(function (x) { return x.vr && x.ruta && x.vr.length === x.ruta.length; }), rendV = L.canvas({ padding: 0.5 });
    ok.forEach(function (x) { L.polyline(x.ruta, { color: '#fff', weight: dia ? 10 : 7, opacity: 0.8, interactive: false, renderer: rendV }).addTo(capaRutas); });
    ok.forEach(function (x) {
      if (conV.indexOf(x) < 0) { L.polyline(x.ruta, { color: '#A3ADB8', weight: dia ? 5 : 3, opacity: 0.8, renderer: rendV }).on('click', function () { seleccionar(x); }).addTo(capaRutas); return; }
      var tramo = [x.ruta[0]], cAnt = colorVel(x.vr[0]);
      for (var i = 1; i < x.ruta.length; i++) {
        var cN = colorVel((x.vr[i - 1] + x.vr[i]) / 2);
        if (cN !== cAnt && tramo.length > 1) { L.polyline(tramo, { color: cAnt, weight: dia ? 6 : 4, opacity: 0.95, lineCap: 'round', renderer: rendV }).on('click', function () { seleccionar(x); }).addTo(capaRutas); tramo = [x.ruta[i - 1]]; }
        cAnt = cN; tramo.push(x.ruta[i]);
      }
      if (tramo.length > 1) L.polyline(tramo, { color: cAnt, weight: dia ? 6 : 4, opacity: 0.95, lineCap: 'round', renderer: rendV }).on('click', function () { seleccionar(x); }).addTo(capaRutas);
    });
    ok.forEach(function (x) { for (var i = 0; i < x.ruta.length; i += 10) lim.push(x.ruta[i]); lim.push(x.ruta[x.ruta.length - 1]); });
    if (dia) pintarParadas(ok);
    $('mapaVacio').style.display = ok.length ? 'none' : 'block';
    $('mapaHint').innerHTML = '⚡ Ritmo: ' + RITMOS.map(function (r) { return '<span class="calLey"><i style="background:' + r[2] + '"></i>' + r[1] + '</span>'; }).join(' ') +
      (conV.length < ok.length ? '<br>En gris, paseos antiguos sin datos de velocidad.' : '') + '<br>Toca ⚡ para volver.';
    pintarLugares(); pintarMarcadores(); ULT_MARCO = lim;
    setTimeout(function () { mapa.invalidateSize(); if (lim.length) mapa.fitBounds(lim, { padding: [26, 26], maxZoom: 16 }); }, 80);
    return;
  }
  if (dia || ok.length <= 60) ok.forEach(function (x) { L.polyline(x.ruta, { color: '#fff', weight: dia ? 11 : 8, opacity: 0.85, lineJoin: 'round', lineCap: 'round', interactive: false }).addTo(capaRutas); });
  ok.slice().sort(function (a, b) { return (idxP[a.perro] || 0) - (idxP[b.perro] || 0) || a.inicio - b.inicio; }).forEach(function (x) {
    var c = PERROS[x.perro].color, k = idxP[x.perro] || 0;
    var w = dia ? (k ? 3.5 : 7) : (muchosR ? (k ? 1.6 : 2.8) : (k ? 2.4 : 4.5));
    L.polyline(x.ruta, { color: c, weight: w, opacity: muchosR ? 0.65 : 0.95, lineJoin: 'round', lineCap: 'round' }).on('click', function () { seleccionar(x); }).addTo(capaRutas);
  });
  ok.forEach(function (x) {
    var c = PERROS[x.perro].color;
    if (ok.length <= 60) {
      L.circleMarker(x.ruta[0], { radius: dia ? 6 : 4, color: '#fff', weight: 2, fillColor: '#2BB673', fillOpacity: 1 }).bindTooltip('Salida ' + hora(x.inicio)).addTo(capaRutas);
      if (dia) L.circleMarker(x.ruta[x.ruta.length - 1], { radius: 5, color: c, weight: 3, fillColor: '#fff', fillOpacity: 1 }).bindTooltip('Llegada ' + hora(x.fin)).addTo(capaRutas);
    }
    for (var i = 0; i < x.ruta.length; i += 10) lim.push(x.ruta[i]);
    lim.push(x.ruta[x.ruta.length - 1]);
  });
  if (dia) pintarParadas(ok);
  var hay = ok.length || (dia && limCoche.length);
  $('mapaVacio').style.display = hay ? 'none' : 'block';
  $('mapaVacio').textContent = dia ? 'No hay paseos este día' : 'No hay recorridos en este periodo';
  $('mapaHint').textContent = (dia ? 'Toca un trayecto para ver sus datos, corregirlo o borrarlo · en gris, lo que fue en coche' : 'Toca un día de la lista para ver su ruta') + (D.perros.length > 1 && S.perro === 'todos' ? ' · cuando van juntos, la línea de ' + nomC(D.perros[1]) + ' va por dentro de la de ' + nomC(D.perros[0]) : '');
  pintarLugares(); pintarMarcadores();
  var marco = lim.length ? lim : limCoche;
  if (!marco.length && S.perro !== 'todos') {
    var up = ultimaPosPerro(S.perro, r.ib);
    if (up) {
      marco = [up.ll];
      L.circleMarker(up.ll, { radius: 9, color: '#fff', weight: 3, fillColor: PERROS[S.perro].color, fillOpacity: 1 })
        .bindTooltip(PERROS[S.perro].nombre + ' · ' + up.txt, { permanent: true, direction: 'top', offset: [0, -10], className: 'lugTip' }).addTo(capaRutas);
      $('mapaVacio').style.display = 'block';
      $('mapaVacio').textContent = PERROS[S.perro].nombre + ' no tiene paseos ' + (dia ? 'este día' : 'en este periodo') + ' · se ve su última posición';
    }
  }
  if (!marco.length && dia && S.off === 0) marco = posAhora();
  marcas().forEach(function (m) { L.marker([m.lat, m.lon], { icon: L.divIcon({ className: 'marcaIco', html: ICO_MARCA[m.tipo] || '📍', iconSize: [24, 24], iconAnchor: [12, 12] }) }).bindTooltip(TXT_MARCA[m.tipo] || 'Marca').addTo(capaRutas); });
  ULT_MARCO = marco;
  setTimeout(function () { mapa.invalidateSize(); if (marco.length) mapa.fitBounds(marco, { padding: [26, 26], maxZoom: 16 }); }, 80);
}

// Ritmos para colorear la ruta: [hasta km/h, nombre, color]
var RITMOS = [[3, 'parado o lento', '#5AB0FF'], [6.5, 'al paso', '#2BB673'], [10, 'trote', '#E8C547'], [15, 'carrera', '#F28C38'], [999, 'sprint', '#E5484D']];
function colorVel(v) { for (var i = 0; i < RITMOS.length; i++) if (v < RITMOS[i][0]) return RITMOS[i][2]; return RITMOS[RITMOS.length - 1][2]; }
// Cuánto rato fue a cada ritmo (por tramos de ruta, repartiendo el tiempo del paseo)
function repartoRitmo(x) {
  if (!x.vr || !x.ruta || x.vr.length !== x.ruta.length || x.vr.length < 3) return null;
  var r = RITMOS.map(function () { return 0; }), tot = 0;
  for (var i = 1; i < x.vr.length; i++) { var v = (x.vr[i - 1] + x.vr[i]) / 2, k = 0; while (k < RITMOS.length - 1 && v >= RITMOS[k][0]) k++; r[k]++; tot++; }
  return tot ? r.map(function (n) { return n / tot; }) : null;
}
// Los ratos parados del paseo (olfateando, en una terraza, esperando…)
function pintarParadas(ok) {
  ok.forEach(function (x) {
    (x.par || []).forEach(function (q) {
      var si = sitioDe([q[0], q[1]]);
      L.marker([q[0], q[1]], { icon: L.divIcon({ className: '', html: '<div class="parIco">⏸</div>', iconSize: [20, 20], iconAnchor: [10, 10] }) })
        .bindTooltip(nomC(PERROS[x.perro]) + ' parado ' + dur(q[2]) + ' · ' + hora(q[3]) + (si ? ' · ' + si.nombre : ''), { direction: 'top', offset: [0, -10] }).addTo(capaRutas);
    });
  });
}
// ---------- ahora: collares y ubicación ----------
var ESTADOS = { OPERATIONAL: 'Encendido', NOT_REPORTING: 'Sin señal', SHUTDOWN_BY_USER: 'Apagado', SHUTDOWN_LOW_BATTERY: 'Apagado · sin batería', SYSTEM_SHUTDOWN_USER_INACTIVE: 'Apagado por inactividad', HIBERNATING: 'En reposo', POWER_SAVING: 'Ahorro de energía' };
function haceTxt(t) { var m = Math.round((Date.now() / 1000 - t) / 60); if (m < 1) return 'ahora mismo'; if (m < 60) return 'hace ' + m + ' min'; var h = Math.floor(m / 60); if (h < 24) return 'hace ' + h + ' h ' + ('0' + (m % 60)).slice(-2); return 'hace ' + Math.floor(h / 24) + ' d'; }
function estadoCollar(c) {
  var ult = Math.max(c.tHw || 0, (c.pos && c.pos.t) || 0), min = ult ? (Date.now() / 1000 - ult) / 60 : null;
  if (c.estado && c.estado !== 'OPERATIONAL') return { cls: /SHUTDOWN/.test(c.estado) ? 'off' : 'warn', txt: ESTADOS[c.estado] || c.estado, ult: ult };
  if (min == null) return { cls: 'warn', txt: 'Sin datos', ult: ult };
  if (c.ahorro) return { cls: 'on', txt: 'En casa · ahorro', ult: ult };
  if (min > 60) return { cls: 'warn', txt: 'Sin señal', ult: ult };
  return { cls: 'on', txt: c.ahorro ? 'Encendido · ahorro' : 'Encendido', ult: ult };
}
function quedaTxt(h) { return h == null ? '' : (h >= 48 ? '≈ ' + Math.round(h / 24) + ' días' : '≈ ' + Math.max(1, Math.round(h)) + ' h'); }
function bateria(c) {
  if (c.bateria == null) return '';
  var v = c.bateria, col = v <= 15 ? '#FF7A66' : (v <= 35 ? '#F2B33D' : '#46D483');
  return '<span class="bat" style="color:' + col + '"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2"><rect x="2" y="7" width="18" height="10" rx="2.5"/><path d="M22 11v2"/><rect x="4" y="9" width="' + Math.max(1, 14 * v / 100).toFixed(1) + '" height="6" rx="1" fill="currentColor" stroke="none"/></svg>' + v + ' %' + (c.cargando ? ' ⚡' : (c.queda != null ? ' · ' + quedaTxt(c.queda) : '')) + '</span>';
}
// ---------- Diario del día: paseos, coche y ratos quietos (dónde y cuánto), sin necesidad del directo ----------
var SITIOS = (D.sitios || {});
var TIPOS_DIA = { paseo: ['🐾', 'Paseo', '#46D483'], coche: ['🚗', 'En coche', '#8B969E'], quieto: ['☕', 'Quietos', '#F2B33D'], casa: ['🏠', 'En casa', '#5AB0FF'], noche: ['🌙', 'Noche', '#6C63FF'], lugar: ['📍', 'Quietos', '#2BB3A3'] };
function claveSitio(ll) { return ll ? (+ll[0]).toFixed(4) + ',' + (+ll[1]).toFixed(4) : null; }
function sitioDe(ll) {
  if (!ll) return null;
  for (var i = 0; i < LUG.length; i++) { var l = LUG[i]; if (l.tipo !== 'no' && dentroLugarP(l, ll)) return { tipo: l.tipo === 'casa' ? 'casa' : 'lugar', nombre: l.nombre }; }
  var mejor = null, md = 60;
  Object.keys(SITIOS).forEach(function (k) { var q = k.split(',').map(Number), d = distM(ll, q); if (d < md) { md = d; mejor = SITIOS[k]; } });
  return mejor ? { tipo: 'sitio', nombre: mejor } : null;
}
function lineaDia(pid, dia) {
  var d0 = parse(dia).getTime() / 1000, d1 = d0 + 86400, fin = Math.min(d1, Date.now() / 1000);
  var tr = D.paseos.filter(function (x) { return x.perro === pid && x.estado !== 'borrado' && x.fin > d0 && x.inicio < d1; }).sort(function (a, b) { return a.inicio - b.inicio; });
  var seg = [], t = d0, ultLL = null;
  function quieto(a, b, ll) {
    if (b - a < 600) return;
    var noche = new Date(a * 1000).getHours() < 7 && (b - a) > 3600 || new Date(b * 1000).getHours() >= 23 && (b - a) > 3600;
    var si = sitioDe(ll), tipo = si && si.tipo === 'casa' ? 'casa' : (noche && !si ? 'noche' : (si && si.tipo === 'lugar' ? 'lugar' : 'quieto'));
    seg.push({ tipo: tipo, ini: a, fin: b, ll: ll, sitio: si ? si.nombre : null });
  }
  tr.forEach(function (x) {
    var r0 = x.ruta && x.ruta.length ? x.ruta[0] : null;
    quieto(t, Math.max(t, x.inicio), ultLL || r0);
    seg.push({ tipo: x.estado === 'coche' ? 'coche' : 'paseo', ini: Math.max(d0, x.inicio), fin: Math.min(d1, x.fin), km: x.km, x: x });
    t = Math.max(t, x.fin); ultLL = x.ruta && x.ruta.length ? x.ruta[x.ruta.length - 1] : ultLL;
  });
  var llFin = ultLL;
  if (dia === iso(HOY) && AHORA) { var c = (AHORA.collares || []).filter(function (q) { return q.id === pid; })[0]; if (c && c.pos) llFin = [c.pos.lat, c.pos.lon]; if (c && c.ahorro) llFin = llFin || null; }
  quieto(t, fin, llFin);
  // ratos quietos seguidos en el mismo sitio se juntan
  var out = [];
  seg.forEach(function (s) { var a = out[out.length - 1]; if (a && a.tipo === s.tipo && s.tipo !== 'paseo' && s.tipo !== 'coche' && (a.sitio || '') === (s.sitio || '')) a.fin = s.fin; else out.push(s); });
  return out;
}
function sitiosPendientes() {
  var hoy = iso(HOY), l = {};
  [0, 1, 2].forEach(function (i) {
    var dia = iso(sumarDias(HOY, -i));
    D.perros.forEach(function (p) { lineaDia(p.id, dia).forEach(function (s) { if ((s.tipo === 'quieto' || s.tipo === 'noche') && s.ll && s.fin - s.ini >= 900) { var k = claveSitio(s.ll); if (!SITIOS[k] && !sitioDe(s.ll)) l[k] = 1; } }); });
  });
  return JSON.stringify(Object.keys(l));
}
window.sitiosPendientes = sitiosPendientes;
window.ponerSitios = function (n) { Object.keys(n || {}).forEach(function (k) { SITIOS[k] = n[k]; }); if (S.tipo === 'dia') { pintarDiario(rango(S.tipo, S.off)); if (AHORA) pintarAhora(); } return 'ok'; };
// ---------- Fotos ----------
var FOTO_CLAVE = null;
function claveMom(pid, s) { return s.x ? 'p|' + s.x.perro + '|' + s.x.inicio : 's|' + pid + '|' + Math.round(s.ini / 600) * 600; }
function fotosDe(clave) { return (((D.usr || {}).fotos) || {})[clave] || []; }
function miniaturas(clave) { var l = fotosDe(clave); return l.length ? '<span class="fMinis">' + l.map(function (f) { return '<img src="' + f.th + '" data-ver="' + f.id + '" data-clave="' + esc(clave) + '">'; }).join('') + '</span>' : ''; }
function pedirFoto(clave) { FOTO_CLAVE = clave; $('fotoIn').value = ''; $('fotoIn').click(); }
function reducir(img, max, q) { var k = Math.min(1, max / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); return cv.toDataURL('image/jpeg', q); }
$('fotoIn').onchange = function () {
  var f = this.files && this.files[0], clave = FOTO_CLAVE;
  if (!f || !clave) return;
  toast('Guardando la foto…');
  var url = URL.createObjectURL(f), img = new Image();
  img.onload = function () {
    try {
      var grande = reducir(img, 1600, 0.82), th = reducir(img, 240, 0.7), id = 'f' + Date.now();
      URL.revokeObjectURL(url);
      window.FOTO_B64 = grande.slice(grande.indexOf(',') + 1);
      COLA.push({ tipo: 'foto', clave: clave, id: id, th: th, n: window.FOTO_B64.length });
      D.usr = D.usr || {}; D.usr.fotos = D.usr.fotos || {}; (D.usr.fotos[clave] = D.usr.fotos[clave] || []).push({ id: id, th: th, t: Date.now() });
      var y = window.scrollY; todo(); window.scrollTo(0, y);
    } catch (e) { toast('⚠️ No se pudo leer la foto: ' + e.message); }
  };
  img.onerror = function () { toast('⚠️ No se pudo abrir esa foto'); };
  img.src = url;
};
window.fotoGuardada = function () { toast('📷 Foto guardada'); return 'ok'; };
var FOTO_VER = null;
function verFoto(clave, id) {
  var f = fotosDe(clave).filter(function (x) { return x.id === id; })[0]; if (!f) return;
  FOTO_VER = { clave: clave, id: id };
  $('fotoImg').src = location.protocol === 'file:' ? 'fotos/' + id + '.jpg' : f.th;
  $('fotoImg').onerror = function () { this.onerror = null; this.src = f.th; };
  $('fotoDel').textContent = '🗑 Borrar'; $('fotoDel').classList.remove('seguro');
  $('fotoOv').classList.add('on');
}
$('fotoCerrar').onclick = function () { $('fotoOv').classList.remove('on'); };
$('fotoDel').onclick = function () {
  if (!this.classList.contains('seguro')) { this.classList.add('seguro'); this.textContent = '¿Seguro? Toca otra vez'; return; }
  var v = FOTO_VER; if (!v) return;
  COLA.push({ tipo: 'fotoBorrar', clave: v.clave, id: v.id });
  D.usr.fotos[v.clave] = fotosDe(v.clave).filter(function (x) { return x.id !== v.id; });
  $('fotoOv').classList.remove('on'); toast('Foto borrada');
  var y = window.scrollY; todo(); window.scrollTo(0, y);
};
// ---------- Compartir un paseo (imagen con el mapa y los datos) ----------
function compartir(x) {
  var p = PERROS[x.perro], nom = p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase();
  mapa.closePopup();
  COLA.push({ tipo: 'compartir', color: p.color, nombre: 'Paseo ' + nom + ' ' + x.dia + '.png', titulo: nom + ' · ' + mayus(fechaLarga(x.dia)),
    lineas: [fmt(x.km, 2) + ' km', dur(tiempoDe(x)) + ' en marcha', 'media ' + fmt(x.velMedia) + ' km/h', 'máx ' + fmt(x.velMax, 0) + ' km/h'],
    rutas: [{ c: p.color, p: x.ruta.length > 150 ? x.ruta.filter(function (_, i) { return i % Math.ceil(x.ruta.length / 150) === 0; }).concat([x.ruta[x.ruta.length - 1]]) : x.ruta }] });
  toast('Preparando la imagen…');
}

// ---------- Notas del día: «cojea», «no ha comido»… salen en el diario y en el informe del veterinario ----------
var NOTA_PERRO = null, tNotas = null;
function notasDia(dia) { return (((D.usr || {}).notas) || {})[dia] || []; }
function guardarNotas() { clearTimeout(tNotas); tNotas = setTimeout(function () { COLA.push({ tipo: 'usr', cambios: { notas: D.usr.notas } }); }, 500); }
function pintarNotas(r) {
  var c = $('notas');
  if (S.tipo !== 'dia') { c.innerHTML = ''; return; }
  if (!NOTA_PERRO || (NOTA_PERRO !== 'ambos' && !PERROS[NOTA_PERRO])) NOTA_PERRO = S.perro !== 'todos' ? S.perro : 'ambos';
  var l = notasDia(r.ia);
  var h = '<div class="chips infChips" style="margin:0 0 8px">' + [['ambos', 'Los dos']].concat(D.perros.map(function (p) { return [p.id, p.nombre]; })).map(function (o) { return '<button class="chip' + (NOTA_PERRO === o[0] ? ' on' : '') + '" data-np="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>' +
    '<div class="cChips">' + ['Cojea', 'No come', 'Vómito', 'Diarrea', 'Tos', 'Se rasca mucho', 'Decaído', 'Bebe mucho', 'Muy activo'].map(function (n) { return '<button data-nq="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
    '<div class="cAdd"><input id="nTxt" placeholder="Escribe una nota…"><button id="nAdd">+ Nota</button></div>' +
    (l.length ? '<div class="cList">' + l.slice().sort(function (a, b) { return b.t - a.t; }).map(function (n, i) { var p = PERROS[n.perro]; return '<div><span><b>' + (p ? '<span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) : 'Los dos') + '</b> · ' + hora(n.t) + '<em style="color:var(--txt);font-size:13px">' + esc(n.txt) + '</em></span><button data-nd="' + n.t + '">✕</button></div>'; }).join('') + '</div>' : '');
  c.innerHTML = h;
  var poner = function (txt) {
    txt = String(txt || '').trim(); if (!txt) return;
    D.usr = D.usr || {}; D.usr.notas = D.usr.notas || {};
    var t = r.ia === iso(HOY) ? Math.round(Date.now() / 1000) : Math.round(parse(r.ia).getTime() / 1000) + 12 * 3600;
    (D.usr.notas[r.ia] = D.usr.notas[r.ia] || []).push({ perro: NOTA_PERRO === 'ambos' ? null : NOTA_PERRO, t: t, txt: txt });
    guardarNotas(); toast('Nota apuntada'); pintarNotas(r);
  };
  Array.prototype.forEach.call(c.querySelectorAll('[data-np]'), function (b) { b.onclick = function () { NOTA_PERRO = b.getAttribute('data-np'); pintarNotas(r); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-nq]'), function (b) { b.onclick = function () { poner(b.getAttribute('data-nq')); }; });
  $('nAdd').onclick = function () { poner($('nTxt').value); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-nd]'), function (b) {
    b.onclick = function () { if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = '¿Borrar?'; return; } var t = +b.getAttribute('data-nd'); D.usr.notas[r.ia] = notasDia(r.ia).filter(function (n) { return n.t !== t; }); guardarNotas(); pintarNotas(r); };
  });
}

// ---------- Rutas favoritas ----------
function favs() { return ((D.usr || {}).rutas) || []; }
function guardarFavs(l, msg) { D.usr = D.usr || {}; D.usr.rutas = l; COLA.push({ tipo: 'usr', cambios: { rutas: l } }); if (msg) toast(msg); var y = window.scrollY; todo(); window.scrollTo(0, y); }
function guardarFavorita(x) {
  var paso = Math.max(1, Math.ceil(x.ruta.length / 120)), r = x.ruta.filter(function (_, i) { return i % paso === 0; }).concat([x.ruta[x.ruta.length - 1]]);
  var si = sitioDe(x.ruta[0]), nombre = 'Ruta ' + (si ? si.nombre : fechaCorta(x.dia));
  guardarFavs(favs().concat([{ id: 'r' + Date.now(), nombre: nombre, km: x.km, ruta: r }]), '⭐ Guardada en Rutas favoritas (en la vista de Semana, Mes o Año)');
}
// ¿Este paseo es esa ruta? Que vaya por encima de ella en el 70 % y con una distancia parecida
function esRuta(x, f) {
  if (!x.ruta || x.ruta.length < 2 || x.km < f.km * 0.6 || x.km > f.km * 1.6) return false;
  var lat0 = f.ruta[0][0], P = f.ruta.map(function (q) { return xyM(q, lat0); }), paso = Math.max(1, Math.ceil(x.ruta.length / 25)), n = 0, si = 0;
  for (var i = 0; i < x.ruta.length; i += paso) {
    var p = xyM(x.ruta[i], lat0), mn = Infinity; n++;
    for (var j = 1; j < P.length && mn > 40; j++) mn = Math.min(mn, distSegM(p, P[j - 1], P[j]));
    if (mn <= 40) si++;
  }
  return n && si / n >= 0.7;
}
function pintarFavoritas() {
  var c = $('fav'), l = favs();
  if (S.tipo === 'dia') { $('favCard').style.display = 'none'; return; }
  if (!l.length) { c.innerHTML = '<div class="dim" style="line-height:1.5">Toca un paseo en el mapa y pulsa «⭐ Favorita» para guardarlo. Aquí verás cuántas veces lo habéis hecho, el mejor tiempo y cómo llegar.</div>'; $('favSub').textContent = ''; return; }
  $('favSub').textContent = l.length + (l.length === 1 ? ' ruta' : ' rutas');
  c.innerHTML = l.map(function (f, i) {
    var hechas = D.paseos.filter(function (x) { return x.estado === 'ok' && esRuta(x, f); });
    var mejor = hechas.reduce(function (m, x) { return !m || tiempoDe(x) < tiempoDe(m) ? x : m; }, null), ult = hechas.reduce(function (m, x) { return !m || x.inicio > m.inicio ? x : m; }, null);
    return '<div class="fv"><input class="fvN" data-fn="' + i + '" value="' + esc(f.nombre) + '"><div class="fvD">' + fmt(f.km, 1) + ' km · ' + hechas.length + (hechas.length === 1 ? ' vez' : ' veces') +
      (mejor ? ' · mejor ' + dur(tiempoDe(mejor)) : '') + (ult ? ' · última ' + fechaCorta(ult.dia) : '') + '</div>' +
      '<div class="fvB"><button data-fe="' + i + '">📈 Tiempos</button><button data-fv="' + i + '">🗺 Ver</button><button data-fi="' + i + '">🧭 Ir</button><button data-fq="' + i + '" class="fvQ">Quitar</button></div></div>';
  }).join('');
  Array.prototype.forEach.call(c.querySelectorAll('[data-fn]'), function (e) { e.onchange = function () { var l2 = favs().slice(); l2[+e.getAttribute('data-fn')].nombre = e.value.trim() || 'Ruta'; guardarFavs(l2, 'Nombre guardado'); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-fv]'), function (b) { b.onclick = function () { var f = favs()[+b.getAttribute('data-fv')]; if (!mapa) return; mapaGrande(true); capaSel.clearLayers(); L.polyline(f.ruta, { color: '#fff', weight: 10, opacity: 0.9 }).addTo(capaSel); L.polyline(f.ruta, { color: '#F2B33D', weight: 6 }).addTo(capaSel); L.circleMarker(f.ruta[0], { radius: 7, color: '#fff', weight: 2, fillColor: '#2BB673', fillOpacity: 1 }).bindTooltip('Salida').addTo(capaSel); setTimeout(function () { mapa.fitBounds(f.ruta, { padding: [70, 40], maxZoom: 17 }); }, 200); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-fe]'), function (b) { b.onclick = function () { abrirEvolucion(+b.getAttribute('data-fe')); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-fi]'), function (b) { b.onclick = function () { var q = favs()[+b.getAttribute('data-fi')].ruta[0]; abrirUrl('https://maps.apple.com/?daddr=' + q[0] + ',' + q[1] + '&dirflg=d'); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-fq]'), function (b) { b.onclick = function () { if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = '¿Seguro?'; return; } var l2 = favs().slice(); l2.splice(+b.getAttribute('data-fq'), 1); guardarFavs(l2, 'Ruta quitada'); }; });
}
// ---------- Tiempos de una ruta favorita: cada vuelta, el mejor, la evolución y comparar dos días ----------
var EV = null, GEV = null;
function ritmoTxt(seg, km) { if (!km) return '—'; var s = Math.round(seg / km); return Math.floor(s / 60) + ':' + ('0' + (s % 60)).slice(-2) + ' /km'; }
function durS(s) { s = Math.round(s); var h = Math.floor(s / 3600), m = Math.floor(s / 60) % 60, x = s % 60; return (h ? h + ':' + ('0' + m).slice(-2) : m) + ':' + ('0' + x).slice(-2); }
function difTxt(s) { var a = Math.abs(Math.round(s)); var t = a >= 60 ? Math.floor(a / 60) + ' min ' + (a % 60) + ' s' : a + ' s'; return s < 0 ? t + ' más rápido' : s > 0 ? t + ' más lento' : 'igual'; }
function abrirEvolucion(i) {
  var f = favs()[i]; if (!f) return;
  var l = D.paseos.filter(function (x) { return x.estado === 'ok' && esRuta(x, f); }).sort(function (a, b) { return a.inicio - b.inicio; });
  EV = { f: f, l: l, perro: S.perro !== 'todos' && PERROS[S.perro] ? S.perro : 'todos', sel: [] };
  $('evSheet').classList.add('on');
  pintarEvolucion();
}
function pintarEvolucion() {
  if (!EV) return;
  var f = EV.f, l = EV.l.filter(function (x) { return EV.perro === 'todos' || x.perro === EV.perro; });
  $('evTit').textContent = '📈 ' + f.nombre;
  $('evSub').textContent = fmt(f.km, 1) + ' km · ' + l.length + (l.length === 1 ? ' vuelta' : ' vueltas') + ' · el tiempo es el rato en marcha';
  $('evPerro').innerHTML = [['todos', 'Los dos']].concat(D.perros.map(function (p) { return [p.id, nomC(p)]; })).map(function (o) { return '<button class="chip' + (EV.perro === o[0] ? ' on' : '') + '" data-evp="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('');
  Array.prototype.forEach.call($('evSheet').querySelectorAll('[data-evp]'), function (b) { b.onclick = function () { EV.perro = b.getAttribute('data-evp'); EV.sel = []; pintarEvolucion(); }; });
  if (!l.length) { $('evRes').innerHTML = '<div class="dim" style="line-height:1.5">Todavía no hay vueltas de esta ruta. Cuentan los paseos que van por encima de ella en el 70 % y con una distancia parecida. Si una vuelta salió como «coche», ábrela y marca «Fue un paseo».</div>'; $('evLista').innerHTML = ''; $('evCmp').innerHTML = ''; if (GEV) { try { GEV.destroy(); } catch (e) {} GEV = null; } return; }
  // Resumen por perro: mejor, media, última y si va mejorando (media de las 5 últimas frente a las 5 anteriores)
  var porPerro = {};
  l.forEach(function (x) { (porPerro[x.perro] = porPerro[x.perro] || []).push(x); });
  var h = '';
  Object.keys(porPerro).forEach(function (pid) {
    var v = porPerro[pid], p = PERROS[pid]; if (!p) return;
    var ts = v.map(tiempoDe), mejor = v.reduce(function (m, x) { return !m || tiempoDe(x) < tiempoDe(m) ? x : m; }, null), ult = v[v.length - 1];
    var media = ts.reduce(function (a, b) { return a + b; }, 0) / ts.length;
    var tend = '';
    if (v.length >= 4) {
      var n = Math.min(5, Math.floor(v.length / 2)), rec = ts.slice(-n), ant = ts.slice(-2 * n, -n);
      var d = rec.reduce(function (a, b) { return a + b; }, 0) / n - ant.reduce(function (a, b) { return a + b; }, 0) / n;
      tend = Math.abs(d) < 10 ? '➡️ Estable' : d < 0 ? '📈 Mejorando: ' + difTxt(d) + ' de media' : '📉 Más lentos: ' + difTxt(d) + ' de media';
      tend += ' <span class="dim">(últimas ' + n + ' frente a las ' + n + ' anteriores)</span>';
    } else tend = '<span class="dim">Con 4 vueltas o más verás si va mejorando</span>';
    h += '<div class="evP" style="border-left:4px solid ' + p.color + '"><b>' + esc(nomC(p)) + '</b> · ' + v.length + (v.length === 1 ? ' vuelta' : ' vueltas') +
      '<div class="evG"><div><span>Mejor</span><b>' + durS(tiempoDe(mejor)) + '</b><em>' + fechaCorta(mejor.dia) + '</em></div>' +
      '<div><span>Media</span><b>' + durS(media) + '</b><em>' + ritmoTxt(media, f.km) + '</em></div>' +
      '<div><span>Última</span><b>' + durS(tiempoDe(ult)) + '</b><em>' + (tiempoDe(ult) <= tiempoDe(mejor) ? '🏆 récord' : difTxt(tiempoDe(ult) - tiempoDe(mejor)).replace('más lento', 'del récord')) + '</em></div></div>' +
      '<div class="evT">' + tend + '</div></div>';
  });
  $('evRes').innerHTML = h;
  // Gráfica: minutos de cada vuelta por fecha, una línea por perro
  var dias = []; l.forEach(function (x) { if (dias.indexOf(x.dia) < 0) dias.push(x.dia); });
  var sets = Object.keys(porPerro).filter(function (pid) { return PERROS[pid]; }).map(function (pid) {
    return { label: nomC(PERROS[pid]), data: dias.map(function (d) { var x = porPerro[pid].filter(function (y) { return y.dia === d; }).sort(function (a, b) { return tiempoDe(a) - tiempoDe(b); })[0]; return x ? +(tiempoDe(x) / 60).toFixed(1) : null; }),
      borderColor: PERROS[pid].color, backgroundColor: PERROS[pid].color, spanGaps: true, tension: 0.25, pointRadius: 4 };
  });
  if (GEV) { try { GEV.destroy(); } catch (e) {} GEV = null; }
  if (typeof Chart !== 'undefined') GEV = new Chart($('evC'), { type: 'line', data: { labels: dias.map(function (d) { return parse(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }); }), datasets: sets },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: sets.length > 1, labels: { color: '#8B969E' } } },
      scales: { x: { grid: { display: false }, ticks: { color: '#8B969E', font: { size: 10 }, maxRotation: 0, autoSkip: true } }, y: { reverse: true, grid: { color: 'rgba(255,255,255,.06)' }, ticks: { color: '#8B969E', font: { size: 10 } }, title: { display: true, text: 'minutos (arriba = más rápido)', color: '#8B969E' } } } } });
  // Lista de vueltas: toca dos para compararlas
  $('evLista').innerHTML = '<div class="infL">Todas las vueltas · toca dos para compararlas</div>' + l.slice().reverse().map(function (x) {
    var p = PERROS[x.perro], t = tiempoDe(x), on = EV.sel.indexOf(x.inicio + '|' + x.perro) >= 0;
    return '<button class="evV' + (on ? ' on' : '') + '" data-evs="' + x.inicio + '|' + x.perro + '"><span class="dot" style="background:' + (p ? p.color : '#888') + '"></span><span class="evVf">' + fechaCorta(x.dia) + ' · ' + hora(x.inicio) + '</span><b>' + durS(t) + '</b><em>' + fmt(x.km, 2) + ' km · ' + fmt(x.km / Math.max(1, t) * 3600, 1) + ' km/h</em></button>';
  }).join('');
  Array.prototype.forEach.call($('evSheet').querySelectorAll('[data-evs]'), function (b) { b.onclick = function () {
    var k = b.getAttribute('data-evs'), j = EV.sel.indexOf(k);
    if (j >= 0) EV.sel.splice(j, 1); else { EV.sel.push(k); if (EV.sel.length > 2) EV.sel.shift(); }
    pintarEvolucion();
  }; });
  pintarComparar();
}
function pintarComparar() {
  var c = $('evCmp');
  var xs = EV.sel.map(function (k) { var a = k.split('|'); return EV.l.filter(function (x) { return String(x.inicio) === a[0] && x.perro === a[1]; })[0]; }).filter(Boolean);
  if (xs.length < 2) { c.innerHTML = xs.length ? '<div class="dim">Elige otra vuelta para compararla.</div>' : ''; return; }
  xs.sort(function (a, b) { return a.inicio - b.inicio; });
  var a = xs[0], b = xs[1], ta = tiempoDe(a), tb = tiempoDe(b), va = a.km / Math.max(1, ta) * 3600, vb = b.km / Math.max(1, tb) * 3600;
  var fila = function (n, x, y, z) { return '<tr><td>' + n + '</td><td>' + x + '</td><td>' + y + '</td><td>' + z + '</td></tr>'; };
  var col = function (x) { var p = PERROS[x.perro]; return '<span class="dot" style="background:' + (p ? p.color : '#888') + '"></span>' + fechaCorta(x.dia); };
  c.innerHTML = '<div class="evCmp"><b>Comparación</b><table>' +
    fila('', col(a), col(b), 'Diferencia') +
    fila('Tiempo', durS(ta), durS(tb), '<b style="color:' + (tb <= ta ? '#46D483' : '#FF7A66') + '">' + difTxt(tb - ta) + '</b>') +
    fila('Distancia', fmt(a.km, 2) + ' km', fmt(b.km, 2) + ' km', (b.km >= a.km ? '+' : '') + fmt(b.km - a.km, 2) + ' km') +
    fila('Velocidad media', fmt(va, 1) + ' km/h', fmt(vb, 1) + ' km/h', (vb >= va ? '+' : '') + fmt(vb - va, 1) + ' km/h') +
    fila('Ritmo', ritmoTxt(ta, a.km), ritmoTxt(tb, b.km), '') +
    (a.velMax != null && b.velMax != null ? fila('Punta', fmt(a.velMax, 0) + ' km/h', fmt(b.velMax, 0) + ' km/h', '') : '') +
    '</table><button class="evMapa" id="evMapa">🗺 Ver las dos en el mapa</button></div>';
  $('evMapa').onclick = function () {
    $('evSheet').classList.remove('on');
    if (!mapa) return; mapaGrande(true); capaSel.clearLayers();
    [[a, '#F2B33D'], [b, '#B48CF2']].forEach(function (z) { if (!z[0].ruta) return; L.polyline(z[0].ruta, { color: '#fff', weight: 9, opacity: 0.8 }).addTo(capaSel); L.polyline(z[0].ruta, { color: z[1], weight: 5 }).bindTooltip(fechaCorta(z[0].dia) + ' · ' + durS(tiempoDe(z[0]))).addTo(capaSel); });
    setTimeout(function () { mapa.fitBounds(a.ruta.concat(b.ruta), { padding: [70, 40], maxZoom: 17 }); }, 200);
    toast('Amarillo: ' + fechaCorta(a.dia) + ' · Morado: ' + fechaCorta(b.dia));
  };
}
$('evCerrar').onclick = function () { $('evSheet').classList.remove('on'); };
$('evSheet').onclick = function (ev) { if (ev.target === this) this.classList.remove('on'); };
// ---------- Pestaña Rutas: solo el mapa, para las rutas favoritas y sus tiempos ----------
var RT = { i: -1, perro: 'todos', marc: [], cand: null, mapa: null, capa: null, min: false, encuadre: '', modo: 'rec' };
// El mapa de recorridos (con «Editar», «Lugar», capas, calor y velocidad) vive ahora en esta pestaña
try { $('rRecMapa').appendChild($('mapaCard')); } catch (e) {}
Array.prototype.forEach.call(document.querySelectorAll('#rModo [data-rm]'), function (b) { b.onclick = function () { RT.modo = b.getAttribute('data-rm'); abrirRutas(); }; });
function pintarPer() {
  var c = $('rPer'); if (!c) return;
  var r = rango(S.tipo, S.off), e = etiquetaPeriodo(r);
  c.innerHTML = '<div class="seg">' + [['dia', 'Día'], ['semana', 'Semana'], ['mes', 'Mes'], ['anio', 'Año'], ['todo', 'Todo']].map(function (o) { return '<button data-rt="' + o[0] + '" class="' + (S.tipo === o[0] ? 'on' : '') + '">' + o[1] + '</button>'; }).join('') + '</div>' +
    (S.tipo === 'todo' ? '' : '<div class="rNav"><button id="rAnt"' + (rango(S.tipo, S.off + 1).b < PRIMERO ? ' disabled' : '') + '>‹</button><div><b>' + esc(e[0]) + '</b><span>' + esc(e[1]) + '</span></div><button id="rSig"' + (S.off === 0 ? ' disabled' : '') + '>›</button></div>') +
    htmlZonasIr('rIr') + '<div class="chips" style="margin:0">' + [['todos', 'Los dos']].concat(D.perros.map(function (p) { return [p.id, nomC(p)]; })).map(function (o) { var p = PERROS[o[0]]; return '<button class="chip' + (S.perro === o[0] ? ' on' : '') + '" data-rpp="' + o[0] + '">' + (p ? '<span class="dot" style="background:' + p.color + '"></span>' : '') + esc(o[1]) + '</button>'; }).join('') + '</div>';
  var despues = function () { todo(); pintarPer(); if (mapa) setTimeout(function () { mapa.invalidateSize(); }, 60); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-rt]'), function (b) { b.onclick = function () { S.tipo = b.getAttribute('data-rt'); S.off = 0; S.pila = []; despues(); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-rpp]'), function (b) { b.onclick = function () { S.perro = b.getAttribute('data-rpp'); despues(); }; });
  if ($('rAnt')) $('rAnt').onclick = function () { S.off++; despues(); };
  if ($('rSig')) $('rSig').onclick = function () { if (S.off > 0) { S.off--; despues(); } };
  enlazarZonasIr(c, mapa);
  setTimeout(ajustarAltoMapaRec, 0);
}
// Ir al mapa de recorridos desde cualquier sitio de la app
function irRecorridos() { RT.modo = 'rec'; if (TAB !== 'rutas') irTab('rutas'); else abrirRutas(); }
function abrirRutas() {
  $('rutasTab').classList.toggle('mRec', RT.modo === 'rec'); $('rutasTab').classList.toggle('mFav', RT.modo === 'fav');
  Array.prototype.forEach.call(document.querySelectorAll('#rModo [data-rm]'), function (b) { b.classList.toggle('on', b.getAttribute('data-rm') === RT.modo); });
  if (RT.modo === 'rec') { pintarPer(); pintarZonas(); setTimeout(function () { if (!mapa) return; mapa.invalidateSize(); if (!EDIT && ULT_MARCO && ULT_MARCO.length) mapa.fitBounds(ULT_MARCO, { padding: [26, 26], maxZoom: 17 }); }, 80); return; }
  if (!RT.mapa && typeof L !== 'undefined') {
    RT.mapa = L.map('mapaR', { zoomControl: false, attributionControl: false });
    L.control.attribution({ prefix: false, position: 'topright' }).addTo(RT.mapa);
    nuevaCapa(S.capa === 'mapa' ? 'sat' : (S.capa || 'sat')).addTo(RT.mapa);
    RT.capa = L.layerGroup().addTo(RT.mapa);
    RT.mapa.setView([43.46, -3.81], 13);
    RT.mapa.on('click', function (ev) {
      if (!RT.caja && !RT.marcando && !RT.buscando && !RT.creando && !DIBUJO && !EDZ && acercarAZona(RT.mapa, ev.latlng)) return;
      if (RT.caja) {
        var ll0 = [ev.latlng.lat, ev.latlng.lng];
        if (!RT.caja.a) { RT.caja.a = ll0; avisoCaja(); RT.capa.eachLayer(function () {}); L.circleMarker(ll0, { radius: 6, color: '#fff', weight: 2, fillColor: '#F2B33D', fillOpacity: 1, interactive: false }).addTo(RT.capa); return; }
        var a0 = RT.caja.a; RT.caja = null; avisoCaja(); RT.min = false; $('rAbajo').classList.remove('min'); RT.cand = null;
        buscarCaja([Math.min(a0[0], ll0[0]), Math.min(a0[1], ll0[1]), Math.max(a0[0], ll0[0]), Math.max(a0[1], ll0[1])]);
        return;
      }
      if (RT.buscando) { RT.buscando = false; $('trCrea').classList.remove('on'); RT.min = false; $('rAbajo').classList.remove('min'); RT.cand = null; buscarEn([ev.latlng.lat, ev.latlng.lng]); return; }
      if (RT.marcando) {
        var t = RT.marcando; RT.marcando = null; $('trCrea').classList.remove('on');
        var l = marcas().concat([{ tipo: t, lat: +ev.latlng.lat.toFixed(5), lon: +ev.latlng.lng.toFixed(5), t: Date.now() }]);
        D.usr = D.usr || {}; D.usr.marcas = l; COLA.push({ tipo: 'usr', cambios: { marcas: l } });
        toast(ICO_MARCA[t] + ' Marcado: ' + TXT_MARCA[t] + (PELIGROS[t] ? ' · te aviso en el directo al acercaros' : '')); RT.min = false; $('rAbajo').classList.remove('min'); pintarRutas(); return;
      }
      var k = RT.creando; if (!k) return;
      var ll = [+ev.latlng.lat.toFixed(6), +ev.latlng.lng.toFixed(6)];
      if (k.paso === 'a') { k.a = ll; k.paso = 'b'; } else if (k.paso === 'b') { k.b = ll; k.paso = 'nombre'; }
      avisoCrea(); pintarRutas();
    });
  }
  if (RT.i >= favs().length) RT.i = -1;
  if (RT.i === -1 && favs().length) RT.i = 0;
  if (RT.i === -2 && !BUSCA) RT.i = favs().length ? 0 : -1;
  pintarRutas();
  setTimeout(function () { if (RT.mapa) { RT.mapa.invalidateSize(); pintarRutas(); } }, 80);
}
$('rAsa').onclick = function () { RT.min = !RT.min; $('rAbajo').classList.toggle('min', RT.min); };
// Qué parte de un paseo va por encima de la ruta (0 a 1), sin mirar la distancia
function solapeRuta(x, f) {
  if (!x.ruta || x.ruta.length < 2 || !f.ruta || f.ruta.length < 2) return 0;
  var lat0 = f.ruta[0][0], P = f.ruta.map(function (q) { return xyM(q, lat0); }), paso = Math.max(1, Math.ceil(x.ruta.length / 40)), n = 0, si = 0;
  for (var i = 0; i < x.ruta.length; i += paso) {
    var p = xyM(x.ruta[i], lat0), mn = Infinity; n++;
    for (var j = 1; j < P.length && mn > 45; j++) mn = Math.min(mn, distSegM(p, P[j - 1], P[j]));
    if (mn <= 45) si++;
  }
  return n ? si / n : 0;
}
// Vueltas a una ruta: los paseos que van por ella (también si dan 2 o más vueltas seguidas: se reparte el tiempo)
// y los que la app marcó como «coche» pero van por la ruta a velocidad de perro (en La Roda corren delante del coche)
var VUELTAS_C = {};
// Marcar muchos de golpe (una sola vez se recalcula y se guarda, para que no se trabe)
function marcarVarios(l, estado) {
  l.forEach(function (x) { var m = (x.inicio + x.fin) / 2; CORR = CORR.filter(function (c) { return !(c.perro === x.perro && m >= c.inicio && m <= c.fin); }); CORR.push({ perro: x.perro, inicio: x.inicio, fin: x.fin, estado: estado }); });
  COLA.push({ tipo: 'corr', lista: CORR }); aplicarCorr(); VUELTAS_C = {}; RUTAS_H = null;
  var y = window.scrollY; todo(); window.scrollTo(0, y);
}
function refrescarBusqueda() { if (BUSCA) { if (BUSCA.poly) buscarPoligono(BUSCA.poly, true); else if (BUSCA.box) buscarCaja(BUSCA.box); else buscarEn(BUSCA.ll); } }
function vueltasDe(f) {
  var k = f.id + '|' + D.generado + '|' + D.paseos.length + '|' + (CORR ? CORR.length : 0);
  if (VUELTAS_C[f.id] && VUELTAS_C[f.id].k === k) return VUELTAS_C[f.id].l;
  var out = [];
  D.paseos.forEach(function (x) {
    if (!x.ruta || x.ruta.length < 2 || (x.estado !== 'ok' && x.estado !== 'coche')) return;
    if (x.estado === 'coche' && ((x.velMedia || 0) > 26 || x.carretera)) return;
    var r = x.km / Math.max(0.05, f.km); if (r < 0.6 || r > 8.5) return;
    if (distM(x.ruta[0], f.ruta[0]) > 3000 && distM(x.ruta[x.ruta.length - 1], f.ruta[0]) > 3000 && solapeRuta({ ruta: [x.ruta[Math.floor(x.ruta.length / 2)]] }, f) === 0) return;
    var sol = solapeRuta(x, f); if (sol < 0.7) return;
    var nv = r <= 1.6 ? 1 : Math.round(r);
    var v = Object.create(x); v.base = x; v.nv = nv; v.esCoche = x.estado === 'coche';
    if (nv > 1) { v.mov = tiempoDe(x) / nv; v.km = x.km / nv; }
    out.push(v);
  });
  out.sort(function (a, b) { return a.inicio - b.inicio; });
  VUELTAS_C[f.id] = { k: k, l: out };
  return out;
}
function lineaClic(ruta, color, peso, op, fn) {
  L.polyline(ruta, { color: color, weight: peso, opacity: op, interactive: false }).addTo(RT.capa);
  if (fn) L.polyline(ruta, { color: '#000', weight: 18, opacity: 0.01 }).on('click', function (ev) { if (RT.creando || RT.caja || RT.marcando || RT.buscando || EDZ) return; L.DomEvent.stopPropagation(ev); fn(ev); }).addTo(RT.capa); // zona ancha para tocar con el dedo
}
// Marcas de los tramos en el mapa (y las del que estás creando)
function pintarMarcasTramos(f) {
  var bandera = function (ll, col, txt, op) { L.circleMarker(ll, { radius: 8, color: '#fff', weight: 2.5, fillColor: col, fillOpacity: op == null ? 1 : op, interactive: false }).bindTooltip(txt, { permanent: true, direction: 'top', offset: [0, -10], className: 'pillP' }).addTo(RT.capa); };
  tramosCerca(f).forEach(function (t) {
    var sel = RT.tramo === t.id, op = sel ? 1 : 0.75;
    bandera(t.a, '#46D483', '<b>' + esc(t.nombre) + '</b><span>inicio</span>', op);
    if (distM(t.a, t.b) > 30) bandera(t.b, '#FF7A66', '<span>fin</span>', op);
    if (sel) L.polyline([t.a, t.b], { color: '#F2B33D', weight: 2, dashArray: '4 6', interactive: false }).addTo(RT.capa);
  });
  var k = RT.creando;
  if (k && k.a) bandera(k.a, '#46D483', '<b>Inicio</b>');
  if (k && k.b) bandera(k.b, '#FF7A66', '<b>Final</b>');
}
function pintarRutas() {
  if (!RT.mapa) { $('rCont').innerHTML = '<div class="dim">El mapa aún no está listo.</div>'; return; }
  var l = favs();
  // Arriba: una pastilla por ruta favorita y otra para elegir una nueva entre los paseos recientes
  $('rChips').innerHTML = l.map(function (f, i) { return '<button data-ri="' + i + '" class="' + (RT.i === i ? 'on' : '') + '">⭐ ' + esc(f.nombre) + '</button>'; }).join('') +
    zonas().map(function (z) { return '<button data-zon="' + z.id + '" class="' + (RT.i === -2 && BUSCA && BUSCA.zonaId === z.id ? 'on' : '') + '">✏️ ' + esc(z.nombre) + '</button>'; }).join('') +
    (BUSCA && !BUSCA.zonaId ? '<button data-ri="-2" class="' + (RT.i === -2 ? 'on' : '') + '">' + (BUSCA.poly ? '✏️ Zona' : BUSCA.box ? '▭ Recuadro' : '🔎 Aquí') + ' (' + BUSCA.l.length + ')</button>' : '') +
    '<button data-ri="-1" class="' + (RT.i === -1 ? 'on' : '') + '">＋ Nueva ruta' + (rutasSugeridas().length ? ' 💡' + rutasSugeridas().length : '') + '</button>';
  $('rIrF').innerHTML = htmlZonasIr('rIrF'); enlazarZonasIr($('rIrF'), RT.mapa);
  Array.prototype.forEach.call($('rChips').querySelectorAll('[data-zon]'), function (b) { b.onclick = function () { var z = zonas().filter(function (q) { return q.id === b.getAttribute('data-zon'); })[0]; if (z) abrirZona(z); }; });
  Array.prototype.forEach.call($('rChips').querySelectorAll('[data-ri]'), function (b) { b.onclick = function () { RT.i = +b.getAttribute('data-ri'); RT.marc = []; RT.cand = null; RT.sug = null; RT.tramo = null; RT.creando = null; avisoCrea(); RT.encuadre = ''; pintarRutas(); }; });
  RT.capa.clearLayers();
  if (RT.i === -2 && BUSCA) return pintarBusqueda();
  if (RT.i < 0) return pintarRutaNueva();
  var f = l[RT.i], todas = vueltasDe(f), v = todas.filter(function (x) { return RT.perro === 'todos' || x.perro === RT.perro; });
  // Mapa: la ruta de fondo, todas las vueltas finas y las dos elegidas bien marcadas
  L.polyline(f.ruta, { color: '#fff', weight: 12, opacity: 0.35 }).addTo(RT.capa);
  v.forEach(function (x) { var p = PERROS[x.perro]; if (RT.marc.indexOf(x.inicio + '|' + x.perro) < 0) lineaClic(x.ruta, p ? p.color : '#888', 2.5, 0.45, function () { marcarVuelta(x); }); });
  var colM = ['#F2B33D', '#B48CF2'];
  RT.marc.forEach(function (k, j) { var x = v.filter(function (y) { return y.inicio + '|' + y.perro === k; })[0]; if (!x) return; L.polyline(x.ruta, { color: '#fff', weight: 9, opacity: 0.9 }).addTo(RT.capa); lineaClic(x.ruta, colM[j], 5.5, 1, function () { marcarVuelta(x); }); });
  L.circleMarker(f.ruta[0], { radius: 7, color: '#fff', weight: 2, fillColor: '#2BB673', fillOpacity: 1, interactive: false }).addTo(RT.capa);
  pintarMarcasTramos(f); pintarMarcasRT();
  if (RT.encuadre !== f.id) { RT.encuadre = f.id; RT.mapa.fitBounds(f.ruta, { padding: [60, 40], paddingBottomRight: [20, 220], maxZoom: 17 }); }
  // Abajo: tus rutas en tarjetas (con su dibujo), y luego perro, resumen, gráfica, comparación y lista
  var h = htmlMisRutas(l) + '<div class="rFila">' + [['todos', 'Los dos']].concat(D.perros.map(function (p) { return [p.id, nomC(p)]; })).map(function (o) { return '<button class="chip' + (RT.perro === o[0] ? ' on' : '') + '" data-rp="' + o[0] + '">' + esc(o[1]) + '</button>'; }).join('') + '</div>' +
    '<div class="dim" style="margin-bottom:4px">' + fmt(f.km, 1) + ' km · ' + v.length + (v.length === 1 ? ' vuelta' : ' vueltas') + ' · toca dos vueltas en el mapa o en la lista para compararlas</div>';
  if (!v.length) h += '<div class="dim" style="line-height:1.5;margin-top:8px">Todavía no hay vueltas de esta ruta' + (RT.perro !== 'todos' ? ' para ' + esc(nomC(PERROS[RT.perro])) : '') + '. Cuentan los paseos que coinciden con ella en el 70 % y con una distancia parecida. Si una salió como «coche», en Actividad ábrela y marca «Fue un paseo».</div>';
  else {
    var por = {}; v.forEach(function (x) { (por[x.perro] = por[x.perro] || []).push(x); });
    Object.keys(por).forEach(function (pid) {
      var w = por[pid], p = PERROS[pid]; if (!p) return;
      var ts = w.map(tiempoDe), mejor = w.reduce(function (m, x) { return !m || tiempoDe(x) < tiempoDe(m) ? x : m; }, null), ult = w[w.length - 1], media = ts.reduce(function (a, b) { return a + b; }, 0) / ts.length, tend = '';
      if (w.length >= 4) { var n = Math.min(5, Math.floor(w.length / 2)), d = ts.slice(-n).reduce(function (a, b) { return a + b; }, 0) / n - ts.slice(-2 * n, -n).reduce(function (a, b) { return a + b; }, 0) / n; tend = Math.abs(d) < 10 ? '➡️ Estable' : d < 0 ? '📈 Mejorando: ' + difTxt(d) : '📉 ' + difTxt(d); }
      h += '<div class="evP" style="border-left:4px solid ' + p.color + '"><b>' + esc(nomC(p)) + '</b>' + (tend ? ' · <span style="font-size:13px">' + tend + '</span>' : '') +
        '<div class="evG"><div><span>Mejor</span><b>' + durS(tiempoDe(mejor)) + '</b><em>' + fechaCorta(mejor.dia) + '</em></div><div><span>Media</span><b>' + durS(media) + '</b><em>' + ritmoTxt(media, f.km) + '</em></div><div><span>Última</span><b>' + durS(tiempoDe(ult)) + '</b><em>' + fechaCorta(ult.dia) + '</em></div></div></div>';
    });
    h += '<div class="chartbox" style="height:170px;margin:10px 0"><canvas id="rC"></canvas></div><div id="rCmp"></div>';
    h += v.slice().reverse().map(function (x) { var p = PERROS[x.perro], t = tiempoDe(x), j = RT.marc.indexOf(x.inicio + '|' + x.perro);
      return '<button class="evV' + (j >= 0 ? ' on' : '') + '" data-rv="' + x.inicio + '|' + x.perro + '"' + (j >= 0 ? ' style="border-color:' + colM[j] + '"' : '') + '><span class="dot" style="background:' + (p ? p.color : '#888') + '"></span><span class="evVf">' + fechaCorta(x.dia) + ' · ' + hora(x.inicio) + (x.nv > 1 ? ' · ' + x.nv + ' vueltas' : '') + (x.esCoche ? ' · 🚗' : '') + '</span><b>' + durS(t) + '</b><em>' + fmt(x.km, 2) + ' km · ' + fmt(x.km / Math.max(1, t) * 3600, 1) + ' km/h' + (x.nv > 1 ? ' (media de cada vuelta)' : '') + (x.esCoche ? ' · la app lo marcó como coche' : '') + '</em></button>'; }).join('');
    var nCoche = v.filter(function (x) { return x.esCoche; }).length;
    if (nCoche) h = h.replace('<div class="chartbox"', '<div class="rSug" style="border:1px solid #F2B33D"><div><b>🚗 ' + nCoche + (nCoche === 1 ? ' vuelta salió' : ' vueltas salieron') + ' como «coche»</b><em>Van por esta ruta a velocidad de perro (corriendo delante del coche). Ya cuentan aquí; si quieres que sumen también en los km, márcalas como paseo.</em></div><button class="g" id="rCocheOk">🐾 Son paseos</button></div><div class="chartbox"');
  }
  h += htmlTramos(f) + htmlMarcarMapa() + htmlBuscarBtn();
  $('rCont').innerHTML = h;
  enlazarTramos(); enlazarMarcarMapa(); enlazarBuscar();
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-rp]'), function (b) { b.onclick = function () { RT.perro = b.getAttribute('data-rp'); RT.marc = []; pintarRutas(); }; });
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-rv]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-rv'); var x = v.filter(function (y) { return y.inicio + '|' + y.perro === k; })[0]; if (x) marcarVuelta(x, true); }; });
  if (v.length) { graficaRuta(v); compararRuta(v, colM); }
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-mr]'), function (b) { b.onclick = function () { RT.i = +b.getAttribute('data-mr'); RT.marc = []; RT.cand = null; RT.sug = null; RT.tramo = null; RT.creando = null; avisoCrea(); RT.encuadre = ''; pintarRutas(); }; });
  if ($('rCocheOk')) $('rCocheOk').onclick = function () {
    var l = v.filter(function (x) { return x.esCoche; }).map(function (x) { return x.base; });
    marcarVarios(l, 'ok'); toast('🐾 ' + l.length + (l.length === 1 ? ' vuelta marcada' : ' vueltas marcadas') + ' como paseo'); pintarRutas();
  };
}
// Tarjetas de «Mis rutas»: el dibujo de cada ruta, sus km, cuántas vueltas lleváis y el mejor tiempo
function htmlMisRutas(l) {
  if (!l || l.length < 1) return '';
  return '<div class="mrT">Mis rutas</div><div class="mrL">' + l.map(function (f, i) {
    var w = []; try { w = vueltasDe(f); } catch (e) {}
    var mejor = w.reduce(function (m, x) { return !m || tiempoDe(x) < tiempoDe(m) ? x : m; }, null), ult = w.length ? w[w.length - 1] : null;
    return '<button class="mrC' + (RT.i === i ? ' on' : '') + '" data-mr="' + i + '"><div class="mrS">' + svgRuta(f.ruta, RT.i === i ? '#1EC8B8' : '#8A96A2') + '</div>' +
      '<b>' + esc(f.nombre) + '</b><span>' + fmt(f.km, 1) + ' km · ' + w.length + (w.length === 1 ? ' vuelta' : ' vueltas') + '</span>' +
      (mejor ? '<span class="mrM">🏆 ' + durS(tiempoDe(mejor)) + (ult ? ' · última ' + fechaCorta(ult.dia) : '') + '</span>' : '<span class="mrM">Aún sin vueltas</span>') + '</button>';
  }).join('') + '</div>';
}
function marcarVuelta(x, desdeLista) {
  var k = x.inicio + '|' + x.perro, j = RT.marc.indexOf(k);
  if (j >= 0) RT.marc.splice(j, 1); else { RT.marc.push(k); if (RT.marc.length > 2) RT.marc.shift(); }
  var y = $('rAbajo').scrollTop; pintarRutas(); if (desdeLista) $('rAbajo').scrollTop = y;
  if (!desdeLista && RT.marc.length === 2) { RT.min = false; $('rAbajo').classList.remove('min'); var c = $('rCmp'); if (c) $('rAbajo').scrollTop = c.offsetTop - 10; }
}
var GRT = null;
function graficaRuta(v) {
  var cv = $('rC'); if (!cv || typeof Chart === 'undefined') return;
  var dias = []; v.forEach(function (x) { if (dias.indexOf(x.dia) < 0) dias.push(x.dia); });
  var pids = []; v.forEach(function (x) { if (pids.indexOf(x.perro) < 0 && PERROS[x.perro]) pids.push(x.perro); });
  var sets = pids.map(function (pid) { return { label: nomC(PERROS[pid]), borderColor: PERROS[pid].color, backgroundColor: PERROS[pid].color, spanGaps: true, tension: 0.25, pointRadius: 4,
    data: dias.map(function (d) { var m = v.filter(function (x) { return x.perro === pid && x.dia === d; }).map(tiempoDe).sort(function (a, b) { return a - b; })[0]; return m != null ? +(m / 60).toFixed(1) : null; }) }; });
  if (GRT) { try { GRT.destroy(); } catch (e) {} }
  GRT = new Chart(cv, { type: 'line', data: { labels: dias.map(function (d) { return parse(d).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }); }), datasets: sets },
    options: { responsive: true, maintainAspectRatio: false, animation: false, plugins: { legend: { display: sets.length > 1, labels: { color: '#8B969E' } } },
      scales: { x: { grid: { display: false }, ticks: { color: '#8B969E', font: { size: 10 }, maxRotation: 0, autoSkip: true } }, y: { reverse: true, grid: { color: 'rgba(255,255,255,.06)' }, ticks: { color: '#8B969E', font: { size: 10 } }, title: { display: true, text: 'min (arriba = más rápido)', color: '#8B969E' } } } } });
}
function compararRuta(v, colM) {
  var c = $('rCmp'); if (!c) return;
  var xs = RT.marc.map(function (k) { return v.filter(function (y) { return y.inicio + '|' + y.perro === k; })[0]; });
  if (xs.length < 2 || !xs[0] || !xs[1]) { c.innerHTML = ''; return; }
  var a = xs[0], b = xs[1], ta = tiempoDe(a), tb = tiempoDe(b), va = a.km / Math.max(1, ta) * 3600, vb = b.km / Math.max(1, tb) * 3600;
  var col = function (x, j) { var p = PERROS[x.perro]; return '<span class="dot" style="background:' + colM[j] + '"></span>' + (p ? esc(nomC(p)) + ' · ' : '') + fechaCorta(x.dia); };
  var fila = function (n, x, y, z) { return '<tr><td>' + n + '</td><td>' + x + '</td><td>' + y + '</td><td>' + z + '</td></tr>'; };
  c.innerHTML = '<div class="evCmp"><b>Comparación</b><table>' + fila('', col(a, 0), col(b, 1), 'Diferencia') +
    fila('Tiempo', durS(ta), durS(tb), '<b style="color:' + (tb <= ta ? '#46D483' : '#FF7A66') + '">' + difTxt(tb - ta) + '</b>') +
    fila('Distancia', fmt(a.km, 2) + ' km', fmt(b.km, 2) + ' km', (b.km >= a.km ? '+' : '') + fmt(b.km - a.km, 2) + ' km') +
    fila('Media', fmt(va, 1) + ' km/h', fmt(vb, 1) + ' km/h', (vb >= va ? '+' : '') + fmt(vb - va, 1) + ' km/h') +
    fila('Ritmo', ritmoTxt(ta, a.km), ritmoTxt(tb, b.km), '') +
    (a.velMax != null && b.velMax != null ? fila('Punta', fmt(a.velMax, 0) + ' km/h', fmt(b.velMax, 0) + ' km/h', '') : '') + '</table></div>';
}
// Nueva ruta: se ven los paseos de los últimos 30 días; tocas uno y lo guardas como ruta
function pintarRutaNueva() {
  var desde = iso(new Date(HOY.getTime() - 90 * 86400000)), l = D.paseos.filter(function (x) { return (x.estado === 'ok' || (x.estado === 'coche' && (x.velMedia || 0) <= 26 && !x.carretera)) && x.dia >= desde && x.ruta && x.ruta.length > 1 && x.km >= 0.3; }), pts = [];
  if (RT.sug) { L.polyline(RT.sug.ruta, { color: '#fff', weight: 11, opacity: 0.8, interactive: false }).addTo(RT.capa); L.polyline(RT.sug.ruta, { color: '#F2B33D', weight: 6, interactive: false }).addTo(RT.capa); setTimeout(function () { RT.mapa.fitBounds(RT.sug.ruta, { padding: [80, 40], maxZoom: 16 }); }, 50); }
  l.forEach(function (x) { var p = PERROS[x.perro], el = RT.cand === x, co = x.estado === 'coche'; lineaClic(x.ruta, el ? '#F2B33D' : (co ? '#9AA3A8' : (p ? p.color : '#888')), el ? 6 : (co ? 2 : 3), el ? 1 : (co ? 0.55 : 0.6), function () { RT.cand = x; RT.sug = null; pintarRutas(); }); pts = pts.concat(x.ruta); });
  if (RT.encuadre !== 'nueva' && pts.length) { RT.encuadre = 'nueva'; RT.mapa.fitBounds(pts, { padding: [60, 40], maxZoom: 15 }); }
  var x = RT.cand, p = x ? PERROS[x.perro] : null;
  $('rCont').innerHTML = x
    ? '<b>' + (p ? esc(nomC(p)) + ' · ' : '') + fechaCorta(x.dia) + ' · ' + hora(x.inicio) + '</b><div class="dim" style="margin:4px 0 8px">' + fmt(x.km, 2) + ' km · ' + durS(tiempoDe(x)) + ' en marcha' + (x.estado === 'coche' ? ' · 🚗 la app lo marcó como coche (si iban corriendo, pulsa «Fue un paseo»)' : '') + '</div>' + (x.estado === 'coche' ? '<div class="rFila"><button class="chip" id="rFuePaseo">🐾 Fue un paseo</button></div>' : '') + '<div class="rFila"><button class="rBtn" id="rGuardar">⭐ Guardar como ruta</button><input id="rNom" placeholder="Nombre (p. ej. La Roda)" style="flex:1;min-width:140px"></div>'
    : '<div class="dim" style="line-height:1.5">Estos son los paseos de los últimos 3 meses (en gris, lo que la app marcó como coche: en La Roda, si corren delante del coche, puede salir así). Toca en el mapa el recorrido que queráis seguir (por ejemplo, la vuelta de La Roda) y guárdalo como ruta: desde ahí verás todas las vueltas, los tiempos y cómo van mejorando.</div>';
  $('rCont').innerHTML += htmlSugeridas() + htmlBuscarBtn(); enlazarSugeridas(); enlazarBuscar();
  if (x && $('rFuePaseo')) $('rFuePaseo').onclick = function () { marcar(x, 'ok'); VUELTAS_C = {}; pintarRutas(); };
  if (x) $('rGuardar').onclick = function () {
    var paso = Math.max(1, Math.ceil(x.ruta.length / 120)), r = x.ruta.filter(function (_, i) { return i % paso === 0; }).concat([x.ruta[x.ruta.length - 1]]);
    var si = sitioDe(x.ruta[0]), nom = ($('rNom').value || '').trim() || ('Ruta ' + (si ? si.nombre : fechaCorta(x.dia)));
    guardarFavs(favs().concat([{ id: 'r' + Date.now(), nombre: nom, km: x.km, ruta: r }]), '⭐ Ruta «' + nom + '» guardada');
    RT.i = favs().length - 1; RT.cand = null; RT.marc = []; RT.encuadre = ''; pintarRutas();
  };
}
// ---------- Versión (abajo del todo en Más) ----------
try { var vEl = document.createElement('div'); vEl.className = 'verApp'; vEl.id = 'verApp'; vEl.textContent = 'PASEOS PERROS · versión ' + (D.app || '?'); $('tabCollares').appendChild(vEl); } catch (e) {}
// ---------- «Se han puesto en marcha»: aviso dentro de la app para empezar el directo ----------
window.ofrecerPaseo = function (l) {
  if (VIVO && VIVO.activo) return 'ok';
  var n = (l || []).map(function (x) { return x.charAt(0) + x.slice(1).toLowerCase(); });
  $('ofreceT').textContent = '🐾 ' + (n.length > 1 ? n.slice(0, -1).join(', ') + ' y ' + n[n.length - 1] + ' se han puesto en marcha' : (n[0] || 'Los perros') + ' se ha puesto en marcha');
  $('ofrece').classList.add('on');
  COLA.push({ tipo: 'vivoPre' }); // v54: se despiertan ya los collares, para que al empezar el directo ya manden posiciones
  // v52: el directo empieza solo a los 15 s (salvo que toques «No»): ya se ha visto que andan, no que van en coche
  var base = $('ofreceT').textContent, seg = 15;
  clearInterval(window._iOfrece); clearTimeout(window._tOfrece);
  $('ofreceT').textContent = base + ' · empiezo el directo en ' + seg + ' s';
  window._iOfrece = setInterval(function () {
    if (VIVO && VIVO.activo) { clearInterval(window._iOfrece); $('ofrece').classList.remove('on'); return; }
    if (--seg <= 0) { clearInterval(window._iOfrece); $('ofreceSi').onclick(); return; }
    $('ofreceT').textContent = base + ' · empiezo el directo en ' + seg + ' s';
  }, 1000);
  return 'ok';
};
$('ofreceSi').onclick = function () { clearInterval(window._iOfrece); $('ofrece').classList.remove('on'); irTab('directo'); if (!VIVO || !VIVO.activo) abrirVivo(); };
$('ofreceNo').onclick = function () { clearInterval(window._iOfrece); $('ofrece').classList.remove('on'); toast('Vale, no empiezo el directo'); };

// ---------- Rutas que repetís y aún no están guardadas ----------
function rutasSugeridas() {
  var l = []; try { l = rutasHabituales() || []; } catch (e) { return []; }
  return l.filter(function (r) {
    if (r.fav || r.veces < 3) return false;
    return !favs().some(function (f) { return esRuta({ ruta: r.ruta, km: r.km }, f) || esRuta({ ruta: f.ruta, km: f.km }, { ruta: r.ruta, km: r.km }); });
  }).slice(0, 6);
}
function htmlSugeridas() {
  var l = rutasSugeridas(); if (!l.length) return '';
  return '<div class="infL" style="margin-top:12px">💡 Rutas que repetís (últimos 4 meses)</div>' + l.map(function (r, i) {
    return '<div class="rSug"><div><b>' + esc(r.nombre) + '</b><em>' + fmt(r.km, 1) + ' km · ' + r.veces + ' veces · unos ' + Math.round(r.dura) + ' min</em></div><button data-sv="' + i + '">Ver</button><button class="g" data-sg="' + i + '">⭐ Guardar</button></div>';
  }).join('');
}
function enlazarSugeridas() {
  var l = rutasSugeridas();
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-sv]'), function (b) { b.onclick = function () {
    var r = l[+b.getAttribute('data-sv')]; if (!r || !RT.mapa) return;
    RT.cand = null; RT.sug = r; pintarRutas();
  }; });
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-sg]'), function (b) { b.onclick = function () {
    var r = l[+b.getAttribute('data-sg')]; if (!r) return;
    var paso = Math.max(1, Math.ceil(r.ruta.length / 120)), ru = r.ruta.filter(function (_, i) { return i % paso === 0; }).concat([r.ruta[r.ruta.length - 1]]);
    guardarFavs(favs().concat([{ id: 'r' + Date.now(), nombre: r.nombre, km: r.km, ruta: ru }]), '⭐ «' + r.nombre + '» guardada · cámbiale el nombre en Actividad › Rutas favoritas si quieres');
    RUTAS_H = null; RT.i = favs().length - 1; RT.sug = null; RT.marc = []; RT.encuadre = ''; pintarRutas();
  }; });
}

// ---------- Tramos (como los segmentos de Strava) ----------
function tramos() { return ((D.usr || {}).tramos) || []; }
function guardarTramos(l, msg) { D.usr = D.usr || {}; D.usr.tramos = l; COLA.push({ tipo: 'usr', cambios: { tramos: l } }); if (msg) toast(msg); }
window.ponerTramos = function (r) { D.tramosRes = r || {}; if (TAB === 'rutas' && RT.modo === 'fav') pintarRutas(); return 'ok'; };
function tramosCerca(f) {
  // Los tramos que caen sobre esta ruta (o todos si no hay ruta elegida)
  if (!f) return tramos();
  return tramos().filter(function (t) { return f.ruta.some(function (q) { return distM(q, t.a) < 120; }) || f.ruta.some(function (q) { return distM(q, t.b) < 120; }); });
}
function htmlTramos(f) {
  var l = tramosCerca(f), R = D.tramosRes || {};
  var h = '<div class="infL" style="margin-top:14px">✂️ Tramos <span class="dim">· un trozo entre dos puntos, como los segmentos de Strava</span></div>';
  l.forEach(function (t) {
    var v = (R[t.id] || []).filter(function (x) { return RT.perro === 'todos' || x.perro === RT.perro; }), abierto = RT.tramo === t.id;
    h += '<div class="trC"><div class="trH"><b>' + esc(t.nombre) + '</b><span class="dim">' + v.length + (v.length === 1 ? ' pasada' : ' pasadas') + '</span><button data-tv="' + t.id + '">' + (abierto ? 'Ocultar' : 'Ver') + '</button></div>';
    var por = {}; v.forEach(function (x) { (por[x.perro] = por[x.perro] || []).push(x); });
    Object.keys(por).forEach(function (pid) {
      var w = por[pid], p = PERROS[pid]; if (!p) return;
      var mejor = w.reduce(function (m, x) { return !m || x.t < m.t ? x : m; }, null), ult = w[w.length - 1], tend = '';
      if (w.length >= 4) { var n = Math.min(5, Math.floor(w.length / 2)), s1 = 0, s0 = 0; w.slice(-n).forEach(function (x) { s1 += x.t; }); w.slice(-2 * n, -n).forEach(function (x) { s0 += x.t; }); var d = (s1 - s0) / n; tend = Math.abs(d) < 3 ? ' ➡️' : d < 0 ? ' 📈' : ' 📉'; }
      h += '<div class="trF"><span><i class="dot" style="background:' + p.color + ';display:inline-block;width:8px;height:8px;border-radius:50%;margin-right:5px"></i>' + esc(nomC(p)) + tend + '</span><b>🏆 ' + durS(mejor.t) + '</b><span>última ' + durS(ult.t) + ' · ' + fmt(ult.km / Math.max(1, ult.t) * 3600, 1) + ' km/h</span></div>';
    });
    if (!v.length) h += '<div class="dim" style="margin-top:4px">Aún sin pasadas. Se calculan con los paseos guardados; los de esta semana, al actualizar.</div>';
    if (abierto) {
      h += v.slice().reverse().slice(0, 15).map(function (x) { var p = PERROS[x.perro]; return '<div class="trF"><span>' + (p ? esc(nomC(p)) + ' · ' : '') + fechaCorta(x.dia) + ' ' + hora(x.ini) + '</span><b>' + durS(x.t) + '</b><span>' + fmt(x.km, 2) + ' km · punta ' + fmt(x.vmax || 0, 0) + '</span></div>'; }).join('');
      h += '<div class="rFila"><button class="rSug" style="padding:7px 10px" data-trq="' + t.id + '">🗑 Quitar tramo</button></div>';
    }
    h += '</div>';
  });
  h += '<div class="rFila"><button class="rBtn" id="trNuevo">✂️ Nuevo tramo</button></div>';
  return h;
}
function enlazarTramos() {
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-tv]'), function (b) { b.onclick = function () {
    var id = b.getAttribute('data-tv'); RT.tramo = RT.tramo === id ? null : id;
    var t = tramos().filter(function (x) { return x.id === id; })[0];
    pintarRutas();
    if (t && RT.tramo) RT.mapa.fitBounds([t.a, t.b], { padding: [80, 60], maxZoom: 18 });
  }; });
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-trq]'), function (b) { b.onclick = function () {
    if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = '¿Seguro?'; return; }
    var id = b.getAttribute('data-trq'); guardarTramos(tramos().filter(function (t) { return t.id !== id; }), 'Tramo quitado'); RT.tramo = null; pintarRutas();
  }; });
  if ($('trNuevo')) $('trNuevo').onclick = function () { RT.creando = { paso: 'a' }; RT.min = true; $('rAbajo').classList.add('min'); avisoCrea(); pintarRutas(); };
}
function avisoCrea() {
  var c = $('trCrea'), k = RT.creando;
  if (!k) { c.classList.remove('on'); return; }
  c.classList.add('on');
  if (k.paso === 'a') c.innerHTML = '✂️ Toca en el mapa el <b style="color:#46D483">INICIO</b> del tramo <button id="trCancel" style="float:right;border:0;background:none;color:var(--sub)">Cancelar</button>';
  else if (k.paso === 'b') c.innerHTML = '✂️ Ahora toca el <b style="color:#FF7A66">FINAL</b> (si es una vuelta entera, toca el mismo sitio) <button id="trCancel" style="float:right;border:0;background:none;color:var(--sub)">Cancelar</button>';
  else c.innerHTML = '<div style="margin-bottom:6px">Ponle nombre al tramo</div><div class="rFila" style="margin:0"><input id="trNom" placeholder="p. ej. Sprint de la pista" style="flex:1;min-width:140px"><button class="rBtn" id="trOk">Guardar</button><button id="trCancel" style="border:0;background:none;color:var(--sub)">Cancelar</button></div>';
  $('trCancel').onclick = function () { RT.creando = null; avisoCrea(); pintarRutas(); };
  if ($('trOk')) $('trOk').onclick = function () {
    var nom = ($('trNom').value || '').trim() || 'Tramo ' + (tramos().length + 1);
    guardarTramos(tramos().concat([{ id: 't' + Date.now(), nombre: nom, a: k.a, b: k.b }]), '✂️ Tramo «' + nom + '» guardado');
    RT.creando = null; avisoCrea(); RT.min = false; $('rAbajo').classList.remove('min');
    setTimeout(function () { COLA.push({ tipo: 'tramos' }); }, 300);
    pintarRutas();
  };
}
// ---------- Marcar un peligro (o agua, sitio bonito…) tocando el mapa de Rutas, sin estar allí ----------
function htmlMarcarMapa() {
  var act = marcas().filter(peligroActivo).length;
  return '<div class="infL" style="margin-top:14px">📍 Marcas del camino <span class="dim">· ' + marcas().length + ' en total, ' + act + ' peligros activos. Avisan en el directo al acercaros</span></div>' +
    '<div class="rFila">' + ['peligro', 'veneno', 'procesionaria', 'perros', 'cazadores', 'agua', 'bonito'].map(function (t) { return '<button class="chip" data-mkr="' + t + '">' + ICO_MARCA[t] + ' ' + TXT_MARCA[t] + '</button>'; }).join('') + '</div>';
}
function enlazarMarcarMapa() {
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-mkr]'), function (b) { b.onclick = function () {
    RT.marcando = b.getAttribute('data-mkr'); RT.min = true; $('rAbajo').classList.add('min');
    var c = $('trCrea'); c.classList.add('on'); c.innerHTML = ICO_MARCA[RT.marcando] + ' Toca en el mapa dónde está: <b>' + TXT_MARCA[RT.marcando] + '</b> <button id="mkCancel" style="float:right;border:0;background:none;color:var(--sub)">Cancelar</button>';
    $('mkCancel').onclick = function () { RT.marcando = null; c.classList.remove('on'); };
  }; });
}
function pintarMarcasRT() {
  marcas().forEach(function (m, i) {
    var activo = peligroActivo(m);
    L.marker([m.lat, m.lon], { icon: L.divIcon({ className: 'marcaIco' + (PELIGROS[m.tipo] && !activo ? ' mkOff' : ''), html: ICO_MARCA[m.tipo] || '📍', iconSize: [28, 28], iconAnchor: [14, 14] }) })
      .bindPopup('<b>' + (TXT_MARCA[m.tipo] || 'Marca') + '</b>' + (m.nota ? '<br>' + esc(m.nota) : '') + '<br>' + fechaCorta(iso(new Date(m.t))) + (PELIGROS[m.tipo] ? '<br>' + (activo ? '🔔 Avisa en el directo' : '💤 Ahora no avisa' + (m.tipo === 'procesionaria' ? ' (solo de enero a abril)' : '')) : '') + '<br><button class="mkQuitar" onclick="quitarMarca(' + i + ');pintarRutas()">Quitar</button>').addTo(RT.capa);
  });
}

// ---------- Temporada de procesionaria (enero a abril) ----------
function pintarProc() {
  var c = $('procCard'); if (!c) return;
  if (TAB !== 'tiempo' || !esTemporadaProc()) { c.style.display = 'none'; return; }
  var n = marcas().filter(function (m) { return m.tipo === 'procesionaria'; }).length;
  $('proc').innerHTML = '<div style="font-size:14px;line-height:1.5">Es temporada de <b>procesionaria del pino</b>: las orugas bajan de los pinos en fila y sus pelos son muy urticantes para los perros. Mejor evitar los pinares estos meses.</div>' +
    '<div class="dim" style="margin:6px 0">' + (n ? '🐛 Tienes ' + n + (n === 1 ? ' sitio marcado' : ' sitios marcados') + ': en el directo te aviso al acercaros.' : 'Marca los pinares con procesionaria (Rutas › Rutas y tiempos › 🐛, o en el directo) y te aviso al acercaros.') + '</div>' +
    '<details><summary style="font-weight:800">🚑 Si la toca o la muerde</summary><ol style="margin:6px 0 0 18px;padding:0;font-size:13.5px;line-height:1.5"><li>No le frotes la boca ni la cara (se rompen más pelos).</li><li>Lávale la boca y la zona con mucha agua, sin frotar. Ponte guantes si puedes.</li><li><b>Al veterinario de urgencia</b>, aunque parezca leve: la lengua puede inflamarse y necrosarse en pocas horas.</li><li>Señales: babea mucho, se frota la boca, lengua hinchada o con manchas, vómitos.</li></ol></details>';
  c.style.display = '';
}

// ---------- Mapas sin cobertura: zonas bajadas al iPhone ----------
var ZONAS = ZONAS || [];
window.ponerZonas = function (l) { ZONAS = l || []; ZONAS_HAY = ZONAS.length > 0; pintarZonas(); return 'ok'; };
window.progZona = function (t) { var e = $('zonaProg'); if (e) e.textContent = t; return 'ok'; };
function pintarZonas() {
  var c = $('offCard'); if (!c) return;
  var tot = ZONAS.reduce(function (a, z) { return a + (z.kb || 0); }, 0);
  c.innerHTML = '<h2>📥 Mapas sin cobertura <span class="sub">' + (ZONAS.length ? ZONAS.length + (ZONAS.length === 1 ? ' zona' : ' zonas') + ' · ' + fmt(tot / 1024, 0) + ' MB' : '') + '</span></h2>' +
    '<div class="dim" style="line-height:1.45;margin-bottom:8px">Encuadra arriba en el mapa la zona donde paseáis (el monte, La Roda…) y bájala. Sin datos móviles, el mapa de Directo y de Rutas sigue viéndose ahí (hasta un zoom de calle). Se bajan el mapa normal, el satélite y el oscuro de noche.</div>' +
    '<div class="rFila"><input id="zonaNom" placeholder="Nombre (p. ej. Monte de Gijón)" style="flex:1;min-width:150px"><button class="rBtn" id="zonaBajar">📥 Bajar esta zona</button></div><div class="dim" id="zonaProg"></div>' +
    ZONAS.map(function (z, i) { return '<div class="rSug"><div><b>' + esc(z.nombre) + '</b><em>' + z.n + ' trozos de mapa · ' + fmt((z.kb || 0) / 1024, 1) + ' MB · ' + fechaCorta(iso(new Date(z.t))) + '</em></div><button data-zv="' + i + '">Ver</button><button data-zq="' + i + '">Quitar</button></div>'; }).join('');
  $('zonaBajar').onclick = function () {
    if (!mapa) return;
    var b = mapa.getBounds(), s = b.getSouth(), w = b.getWest(), n = b.getNorth(), e = b.getEast();
    var km2 = (n - s) * 111 * (e - w) * 111 * Math.cos(s * Math.PI / 180);
    if (!(km2 > 0)) { toast('Mueve el mapa a la zona primero'); return; }
    if (km2 > 60) { toast('Zona muy grande (' + fmt(km2, 0) + ' km²): acerca el mapa a un trozo de unos 5 × 5 km'); return; }
    COLA.push({ tipo: 'teselas', nombre: ($('zonaNom').value || '').trim() || 'Zona ' + (ZONAS.length + 1), b: [s, w, n, e] });
    $('zonaProg').textContent = 'Preparando la descarga…';
  };
  Array.prototype.forEach.call(c.querySelectorAll('[data-zv]'), function (x) { x.onclick = function () { var z = ZONAS[+x.getAttribute('data-zv')]; if (mapa && z) mapa.fitBounds([[z.b[0], z.b[1]], [z.b[2], z.b[3]]]); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-zq]'), function (x) { x.onclick = function () { if (!x.classList.contains('seguro')) { x.classList.add('seguro'); x.textContent = '¿Seguro?'; return; } COLA.push({ tipo: 'teselasQuitar', i: +x.getAttribute('data-zq') }); }; });
}

// ---------- Si alguien de la familia va de paseo con ellos ahora mismo ----------
var OTRO = null;
window.ponerDirectoOtro = function (o) { OTRO = o && o.perros ? o : null; if (TAB === 'directo' && !VIVO) pintarDirInicio(); pintarOtroAviso(); return 'ok'; };
function pintarOtroAviso() {
  var c = $('otroVivo'); if (!c) return;
  if (!OTRO || (VIVO && VIVO.activo)) { c.classList.remove('on'); return; }
  var hace = Math.round((Date.now() - OTRO.t) / 1000), min = Math.round((Date.now() - OTRO.inicio) / 60000);
  c.innerHTML = '🔴 <b>' + esc(OTRO.por || 'Alguien') + '</b> está paseando con ' + esc(OTRO.perros.map(function (p) { return p.n; }).join(' y ')) + ' · ' + min + ' min · ' + OTRO.perros.map(function (p) { return esc(p.n) + ' ' + fmt(p.km || 0, 1) + ' km'; }).join(', ') + ' <span class="dim">(hace ' + (hace < 90 ? hace + ' s' : Math.round(hace / 60) + ' min') + ')</span>';
  c.classList.add('on');
  c.onclick = function () { irTab('directo'); };
}

// ---------- Más lentos o más parados de lo normal: aviso al móvil (una vez al día) ----------
function avisarRaros() {
  try {
    var hoy = iso(HOY), u = D.usr || {}; if ((u.avisos || {}).raro === false) return;
    raros().forEach(function (z) { COLA.push({ tipo: 'avisoSalud', id: 'raro_' + z.p.id + '_' + hoy, titulo: '🩺 ' + nomC(z.p) + ' va más lento de lo normal', cuerpo: (z.dias >= 5 ? 'Los últimos 5 días' : z.dias + ' de los últimos 5 días') + ' en sus rutas de siempre. Fíjate si cojea o se cansa antes.' }); });
    parados().forEach(function (z) { COLA.push({ tipo: 'avisoSalud', id: 'parado_' + z.p.id + '_' + hoy, titulo: '🩺 ' + nomC(z.p) + ' se para más de lo normal', cuerpo: 'En sus últimos paseos ha estado parado el ' + Math.round(z.ahora * 100) + ' % del tiempo (lo normal en él es un ' + Math.round(z.antes * 100) + ' %).' }); });
  } catch (e) {}
}
// Porcentaje del paseo que se queda parado: últimos 5 días frente a los 2 meses anteriores
function parados() {
  var d5 = iso(sumarDias(HOY, -5)), d60 = iso(sumarDias(HOY, -65)), l = [];
  D.perros.forEach(function (p) {
    var mios = D.paseos.filter(function (x) { return x.perro === p.id && x.estado === 'ok' && x.km >= 1 && x.mov != null && x.fin > x.inicio; });
    var fr = function (v) { var a = 0, b = 0; v.forEach(function (x) { a += Math.max(0, (x.fin - x.inicio) - x.mov); b += (x.fin - x.inicio); }); return b ? a / b : null; };
    var rec = mios.filter(function (x) { return x.dia >= d5; }), ant = mios.filter(function (x) { return x.dia < d5 && x.dia >= d60; });
    if (rec.length < 3 || ant.length < 8) return;
    var ahora = fr(rec), antes = fr(ant);
    if (ahora != null && antes != null && ahora > antes + 0.15 && ahora > antes * 1.5) l.push({ p: p, ahora: ahora, antes: antes });
  });
  return l;
}
// ---------- 🔎 ¿Qué hay aquí? Todos los registros que pasan por un sitio (paseos, coche, borrados, largos) ----------
var BUSCA = null;
function htmlBuscarBtn() { return (DESH_Z.length && !BUSCA ? '<div class="rFila" style="margin-top:12px"><button class="rBtn" style="background:#F2B33D" id="bDesh2">↩️ Deshacer: ' + esc(DESH_Z[DESH_Z.length - 1].txt) + '</button></div>' : '') + '<div class="infL" style="margin-top:12px">🔎 ¿Qué hay aquí? Todos los registros de una zona (también los marcados como coche)</div><div class="rFila"><button class="rBtn" style="background:#3B82F6;color:#fff" id="rDibujar">✏️ Dibujar la zona con el dedo</button><button class="chip" id="rBuscar">📍 Tocar un punto</button></div>'; }
// ---------- Dibujar a mano una zona: se arrastra el dedo alrededor y se cierra sola al soltar ----------
function enPoliP(ll, poly) { var d = false; for (var i = 0, j = poly.length - 1; i < poly.length; j = i++) { var yi = poly[i][0], xi = poly[i][1], yj = poly[j][0], xj = poly[j][1]; if (((yi > ll[0]) !== (yj > ll[0])) && (ll[1] < (xj - xi) * (ll[0] - yi) / (yj - yi) + xi)) d = !d; } return d; }
function dentroLugarP(l, ll) { return l.poly && l.poly.length >= 3 ? enPoliP(ll, l.poly) : distM(ll, [l.lat, l.lon]) <= l.r; }
var DIBUJO = null, DIB_ENLAZADO = false;
function empezarDibujo() {
  if (!RT.mapa) return;
  DIBUJO = { pts: [], on: false, linea: null, modo: 'mover', dedos: {} };
  actualizarLienzo();
  if (!DIB_ENLAZADO) {
    DIB_ENLAZADO = true;
    var ll = function (e) { var t = e.touches && e.touches[0] ? e.touches[0] : (e.changedTouches && e.changedTouches[0] ? e.changedTouches[0] : e); return RT.mapa.mouseEventToLatLng(t); };
    var ndedos = function () { return Object.keys(DIBUJO.dedos).length; };
    var cortar = function () { if (DIBUJO.linea) RT.capa.removeLayer(DIBUJO.linea); DIBUJO.linea = null; DIBUJO.on = false; DIBUJO.pts = []; };
    var ini = function (e) {
      if (!DIBUJO || DIBUJO.modo !== 'dibujar') return;
      if (e.pointerId != null) DIBUJO.dedos[e.pointerId] = 1;
      // Con dos dedos no se dibuja: se descarta el trazo (para ampliar, pulsa «✋ Mover»)
      if (ndedos() > 1 || (e.touches && e.touches.length > 1)) { if (DIBUJO.on) { cortar(); toast('Dos dedos: trazo descartado. Para ampliar, pulsa «✋ Mover / zoom»'); } return; }
      e.preventDefault(); e.stopPropagation(); DIBUJO.on = true; DIBUJO.pts = [ll(e)]; if (DIBUJO.linea) RT.capa.removeLayer(DIBUJO.linea); DIBUJO.linea = L.polyline(DIBUJO.pts, { color: '#F2B33D', weight: 4, interactive: false }).addTo(RT.capa); };
    var mover = function (e) { if (!DIBUJO || !DIBUJO.on || DIBUJO.modo !== 'dibujar') return; if (ndedos() > 1 || (e.touches && e.touches.length > 1)) { cortar(); return; } e.preventDefault(); e.stopPropagation(); var p = ll(e), u = DIBUJO.pts[DIBUJO.pts.length - 1]; if (RT.mapa.latLngToContainerPoint(p).distanceTo(RT.mapa.latLngToContainerPoint(u)) < 6) return; DIBUJO.pts.push(p); DIBUJO.linea.setLatLngs(DIBUJO.pts); };
    var fin = function (e) {
      if (DIBUJO && e.pointerId != null) delete DIBUJO.dedos[e.pointerId];
      if (!DIBUJO || !DIBUJO.on) return; e.preventDefault(); e.stopPropagation(); DIBUJO.on = false;
      // Un toque o un trazo corto (sin querer) no cuenta
      var largo = 0; for (var k = 1; k < DIBUJO.pts.length; k++) largo += RT.mapa.latLngToContainerPoint(DIBUJO.pts[k]).distanceTo(RT.mapa.latLngToContainerPoint(DIBUJO.pts[k - 1]));
      var pts = DIBUJO.pts.map(function (q) { return [+q.lat.toFixed(6), +q.lng.toFixed(6)]; });
      if (pts.length < 5 || largo < 120) { cortar(); toast('Trazo muy corto: dibuja una vuelta completa alrededor de la zona'); return; }
      var paso = Math.max(1, Math.ceil(pts.length / 150)), poly = pts.filter(function (_, i) { return i % paso === 0; });
      terminarDibujo(); EDZ = null; buscarPoligono(poly); empezarEdicionZona();
    };
    var cont = RT.mapa.getContainer();
    if (window.PointerEvent) { cont.addEventListener('pointerdown', ini, true); cont.addEventListener('pointermove', mover, true); cont.addEventListener('pointerup', fin, true); cont.addEventListener('pointercancel', fin, true); }
    else { cont.addEventListener('touchstart', ini, { capture: true, passive: false }); cont.addEventListener('touchmove', mover, { capture: true, passive: false }); cont.addEventListener('touchend', fin, true); cont.addEventListener('mousedown', ini, true); cont.addEventListener('mousemove', mover, true); cont.addEventListener('mouseup', fin, true); }
  }
}
function modoTrazo(dibujar) {
  if (!DIBUJO || !RT.mapa) return;
  DIBUJO.modo = dibujar ? 'dibujar' : 'mover'; DIBUJO.dedos = {};
  var cont = RT.mapa.getContainer();
  if (dibujar) { RT.mapa.dragging.disable(); if (RT.mapa.touchZoom) RT.mapa.touchZoom.disable(); if (RT.mapa.doubleClickZoom) RT.mapa.doubleClickZoom.disable(); if (RT.mapa.tap) RT.mapa.tap.disable(); cont.style.touchAction = 'none'; cont.classList.add('dibujando'); }
  else { RT.mapa.dragging.enable(); if (RT.mapa.touchZoom) RT.mapa.touchZoom.enable(); if (RT.mapa.doubleClickZoom) RT.mapa.doubleClickZoom.enable(); if (RT.mapa.tap) RT.mapa.tap.enable(); cont.style.touchAction = ''; cont.classList.remove('dibujando'); }
  actualizarLienzo();
}
function terminarDibujo() {
  if (!RT.mapa) return;
  DIBUJO = null;
  RT.mapa.dragging.enable(); if (RT.mapa.touchZoom) RT.mapa.touchZoom.enable(); if (RT.mapa.doubleClickZoom) RT.mapa.doubleClickZoom.enable(); if (RT.mapa.tap) RT.mapa.tap.enable();
  var cont = RT.mapa.getContainer(); cont.style.touchAction = ''; cont.classList.remove('dibujando');
  actualizarLienzo();
}
function buscarPoligono(poly, sinDeshacer) {
  if (BUSCA && !sinDeshacer) DESH_Z.push({ tipo: 'zona', busca: BUSCA, txt: 'volver a la zona anterior' });
  var la = poly.map(function (q) { return q[0]; }), lo = poly.map(function (q) { return q[1]; }), b = [Math.min.apply(null, la), Math.min.apply(null, lo), Math.max.apply(null, la), Math.max.apply(null, lo)], l = [];
  D.paseos.forEach(function (x) { if (!x.ruta || x.ruta.length < 2) return; var n = 0; x.ruta.forEach(function (q) { if (dentroCaja(q, b) && enPoliP(q, poly)) n++; }); if (n) { x._fr = n / x.ruta.length; l.push(x); } });
  l.sort(function (a, c) { return c.inicio - a.inicio; });
  var cla = la.reduce(function (a, v) { return a + v; }, 0) / la.length, clo = lo.reduce(function (a, v) { return a + v; }, 0) / lo.length;
  BUSCA = { poly: poly, box: b, ll: [cla, clo], l: l, lugarId: BUSCA && BUSCA.poly ? BUSCA.lugarId : null, zonaId: BUSCA && BUSCA.poly ? BUSCA.zonaId : null };
  pedirZonaStats();
  RT.cand = null; RT.i = -2; RT.encuadre = ''; pintarRutas();
}
function avisoCaja() {
  var c = $('trCrea'), k = RT.caja; if (!k) { c.classList.remove('on'); return; }
  c.classList.add('on');
  c.innerHTML = (k.a ? '▭ Ahora toca la <b style="color:#F2B33D">esquina contraria</b> del recuadro' : '▭ Toca una <b style="color:#F2B33D">esquina</b> del recuadro (por ejemplo, arriba a la izquierda de la zona de La Roda)') + ' <button id="cCancel" style="float:right;border:0;background:none;color:var(--sub)">Cancelar</button>';
  $('cCancel').onclick = function () { RT.caja = null; avisoCaja(); pintarRutas(); };
}
function enlazarBuscar() {
  if ($('bDesh2')) $('bDesh2').onclick = function () { deshacerZona(); if (BUSCA) { RT.i = -2; pintarRutas(); } };
  if ($('rDibujar')) $('rDibujar').onclick = function () { RT.buscando = false; RT.caja = null; empezarDibujo(); };
  if ($('rBuscar')) $('rBuscar').onclick = function () {
    RT.buscando = true; RT.min = true; $('rAbajo').classList.add('min');
    var c = $('trCrea'); c.classList.add('on'); c.innerHTML = '🔎 Toca en el mapa el sitio (por ejemplo, la pista de La Roda) <button id="bCancel" style="float:right;border:0;background:none;color:var(--sub)">Cancelar</button>';
    $('bCancel').onclick = function () { RT.buscando = false; c.classList.remove('on'); };
  };
}
function buscarEn(ll) {
  var R = 250, l = D.paseos.filter(function (x) { return x.ruta && x.ruta.some(function (q) { return distM(q, ll) <= R; }); }).sort(function (a, b) { return b.inicio - a.inicio; });
  BUSCA = { ll: ll, l: l };
  RT.i = -2; RT.encuadre = ''; pintarRutas();
}
// Recuadro: los registros que se quedan dentro (el 60 % de su recorrido) y aparte los que solo lo cruzan
function dentroCaja(q, b) { return q[0] >= b[0] && q[0] <= b[2] && q[1] >= b[1] && q[1] <= b[3]; }
function buscarCaja(b) {
  var l = [];
  D.paseos.forEach(function (x) { if (!x.ruta || x.ruta.length < 2) return; var n = 0; x.ruta.forEach(function (q) { if (dentroCaja(q, b)) n++; }); if (n) { x._fr = n / x.ruta.length; l.push(x); } });
  l.sort(function (a, c) { return c.inicio - a.inicio; });
  BUSCA = { box: b, ll: [(b[0] + b[2]) / 2, (b[1] + b[3]) / 2], l: l };
  RT.i = -2; RT.encuadre = ''; pintarRutas();
}
// Deshacer lo hecho con una zona (marcar como paseo, crear el lugar…), varias veces seguidas
var DESH_Z = [];
function deshacerZona() {
  var d = DESH_Z.pop(); if (!d) return;
  if (d.tipo === 'marcar') { CORR = d.corr.slice(); COLA.push({ tipo: 'corr', lista: CORR }); aplicarCorr(); VUELTAS_C = {}; RUTAS_H = null; var y = window.scrollY; todo(); window.scrollTo(0, y); toast('↩️ Deshecho: vuelven a estar como antes (' + d.n + ')'); }
  else if (d.tipo === 'lugar') { LUG = LUG.filter(function (l) { return l.id !== d.id; }); guardarLugares('↩️ Lugar quitado · recalculando el historial como antes…'); }
  else if (d.tipo === 'zona') { BUSCA = d.busca; if (EDZ) EDZ.sel = -1; pedirZonaStats(); }
  else if (d.tipo === 'zonaGuardada') { guardarZonas(zonas().map(function (z) { return z.id === d.antes.id ? d.antes : z; }), '↩️ Vuelve la forma guardada anterior'); }
  else if (d.tipo === 'zonaBorrada' && d.z) { guardarZonas(zonas().concat([d.z]), '↩️ Zona recuperada'); if (BUSCA) BUSCA.zonaId = d.z.id; }
  else if (d.tipo === 'lugarForma') { LUG = LUG.map(function (l) { return l.id === d.id ? d.antes : l; }); guardarLugares('↩️ Vuelve la forma anterior del lugar · recalculando…'); }
  refrescarBusqueda(); if (!BUSCA) { RT.i = favs().length ? 0 : -1; pintarRutas(); }
}
var COL_EST = { ok: '#46D483', coche: '#9AA3A8', borrado: '#FF5A5A', largo: '#F2B33D' }, TXT_EST = { ok: 'Paseo', coche: 'Coche', borrado: 'Borrado', largo: 'Más de 10 km' };
function pintarBusqueda() {
  var B = BUSCA; if (!B) return;
  setTimeout(actualizarLienzo, 0);
  if (B.poly && EDZ) pintarEdicionZona();
  else if (B.poly) L.polygon(B.poly, { color: '#F2B33D', weight: 3, fillOpacity: 0.08, interactive: false }).addTo(RT.capa);
  else if (B.box) L.rectangle([[B.box[0], B.box[1]], [B.box[2], B.box[3]]], { color: '#F2B33D', weight: 2, fillOpacity: 0.06, dashArray: '6 5', interactive: false }).addTo(RT.capa);
  else L.circle(B.ll, { radius: 250, color: '#3B82F6', weight: 2, fillOpacity: 0.06, interactive: false }).addTo(RT.capa);
  var pts = [B.ll];
  B.l.forEach(function (x) { lineaClic(x.ruta, RT.cand === x ? '#fff' : (COL_EST[x.estado] || '#888'), RT.cand === x ? 6 : 2.5, RT.cand === x ? 1 : 0.7, function () { RT.cand = x; pintarRutas(); }); pts = pts.concat(x.ruta.slice(0, 1)); });
  if (RT.encuadre !== 'busca') { RT.encuadre = 'busca'; if (B.box) RT.mapa.fitBounds([[B.box[0], B.box[1]], [B.box[2], B.box[3]]], { padding: [40, 30] }); else RT.mapa.setView(B.ll, 15); }
  var n = {}, mot = {}; B.l.forEach(function (x) { n[x.estado] = (n[x.estado] || 0) + 1; if (x.estado === 'coche') { var m = x.carretera ? 'cerca de autovía o nacional' : (/Cerebro/.test(x.motivo || '') ? 'pocas posiciones / recto / rápido' : 'velocidad de coche'); mot[m] = (mot[m] || 0) + 1; } });
  var d0 = B.l.length ? B.l[B.l.length - 1].dia : null, d1 = B.l.length ? B.l[0].dia : null;
  var desh = DESH_Z.length ? '<div class="rFila" style="margin:0 0 8px"><button class="rBtn" style="background:#F2B33D" id="bDesh">↩️ Deshacer: ' + esc(DESH_Z[DESH_Z.length - 1].txt) + '</button><button class="chip" id="bBorrarZ">✕ Quitar zona</button></div>' : '<div class="rFila" style="margin:0 0 8px"><button class="chip" id="bBorrarZ">✕ Quitar zona</button></div>';
  if (B.poly && !EDZ) desh = desh.replace('<button class="chip" id="bBorrarZ">', '<button class="chip" id="bEditar">📐 Afinar la zona (puntos)</button><button class="chip" id="bBorrarZ">');
  if (EDZ) desh = htmlEdicionZona();
  var h = desh + '<b>' + (B.poly ? '✏️ ' : B.box ? '▭ ' : '🔎 ') + B.l.length + (B.l.length === 1 ? ' registro pasa' : ' registros pasan') + (B.poly ? ' por la zona dibujada' : B.box ? ' por el recuadro' : ' por aquí') + '</b>' + (d0 ? '<div class="dim">del ' + fechaCorta(d0) + ' al ' + fechaCorta(d1) + '</div>' : '') +
    '<div class="rFila">' + Object.keys(n).map(function (k) { return '<span class="chip" style="cursor:default"><span class="dot" style="background:' + COL_EST[k] + '"></span>' + (TXT_EST[k] || k) + ' ' + n[k] + '</span>'; }).join('') + '</div>';
  h += htmlGuardarZona(B) + htmlResumenZona(B);
  if (!B.l.length) h += '<div class="dim" style="line-height:1.5">No hay ningún registro guardado aquí. Si sabes que habéis pasado, puede que esos días no estén descargados de Tractive: pulsa «Recalcular todo el historial» abajo (pide a Tractive lo que falte).</div>';
  if (n.coche) h += '<div class="dim" style="line-height:1.5;margin:4px 0">Marcados como coche: ' + Object.keys(mot).map(function (k) { return mot[k] + ' por ' + k; }).join(', ') + '. Si eran paseos (corriendo delante del coche), márcalos abajo. Para que no vuelva a pasar, pulsa abajo «📍 Hacer de esta zona un lugar de paseo».</div>';
  // Solo los que se quedan por la zona (el 70 % del recorrido a menos de 600 m) y a velocidad de perro: los que pasan de largo son coche de verdad
  var local = function (x) { if (B.box) return x._fr || 0; var n = 0; x.ruta.forEach(function (q) { if (distM(q, B.ll) <= 600) n++; }); return n / x.ruta.length; };
  var cand = B.l.filter(function (x) { return x.estado === 'coche' || x.estado === 'largo'; });
  var mal = cand.filter(function (x) { return local(x) >= (B.box ? 0.6 : 0.7) && (x.velMedia || 0) <= 26 && (x.velMax || 0) <= 40; }), deLargo = cand.length - mal.length;
  if (mal.length) h += '<div class="rFila"><button class="rBtn" id="bTodos">🐾 Marcar los ' + mal.length + (B.box ? (B.poly ? ' de dentro de la zona' : ' de dentro del recuadro') : ' de la zona') + ' como paseo</button></div>';
  if (deLargo) h += '<div class="dim">' + deLargo + (deLargo === 1 ? ' solo pasa' : ' solo pasan') + ' de largo o va demasiado rápido (seguramente coche de verdad, por la A-8 o la carretera): esos no se tocan.</div>';
  h += '<div class="rFila"><button class="chip" id="bLugar">📍 Hacer de esta zona un lugar de paseo</button></div><div class="dim" style="margin-bottom:6px">Así, dentro, correr hasta 30 km/h cuenta siempre como paseo (también delante del coche), y se recalcula todo el historial.</div>';
  if (RT.cand && B.l.indexOf(RT.cand) >= 0) { var x = RT.cand, p = PERROS[x.perro]; h += '<div class="rSug"><div><b>' + (p ? esc(nomC(p)) + ' · ' : '') + fechaCorta(x.dia) + ' ' + hora(x.inicio) + '</b><em>' + (TXT_EST[x.estado] || x.estado) + (x.motivo ? ' · ' + esc(x.motivo) : '') + ' · ' + fmt(x.km, 2) + ' km · ' + fmt(x.velMedia || 0, 1) + ' km/h</em></div>' + (x.estado !== 'ok' ? '<button data-bok="1">🐾 Paseo</button>' : '') + '<button class="g" data-bfav="1">⭐ Ruta</button></div>'; }
  h += B.l.slice(0, 60).map(function (x, i) { var p = PERROS[x.perro]; return '<button class="evV" data-bi="' + i + '"><span class="dot" style="background:' + (COL_EST[x.estado] || '#888') + '"></span><span class="evVf">' + (p ? esc(nomC(p)) + ' · ' : '') + fechaCorta(x.dia) + ' ' + hora(x.inicio) + '</span><b>' + (B.poly && zst(x) && !zst(x).sin ? fmt(zst(x).km, 2) + ' km' : fmt(x.km, 1) + ' km') + '</b><em>' + (TXT_EST[x.estado] || x.estado) + (x.motivo ? ' · ' + esc(x.motivo) : '') + (B.poly ? txtDentro(x) + ' <span class="dim">(total ' + fmt(x.km, 1) + ' km)</span>' : '') + '</em></button>'; }).join('');
  h += '<div class="rFila" style="margin-top:12px"><button class="chip" id="bRecalc">🔁 Recalcular todo el historial</button><button class="chip" id="bOtro">✏️ Dibujar otra zona</button></div><div class="dim">Recalcular vuelve a analizar todos los paseos con las reglas y los lugares de ahora. Usa lo guardado; tarda unos minutos.</div>';
  $('rCont').innerHTML = h;
  Array.prototype.forEach.call($('rCont').querySelectorAll('[data-bi]'), function (b) { b.onclick = function () { RT.cand = B.l[+b.getAttribute('data-bi')]; if (RT.cand && RT.cand.ruta) RT.mapa.fitBounds(RT.cand.ruta, { padding: [60, 40], maxZoom: 17 }); pintarRutas(); }; });
  if ($('bTodos')) $('bTodos').onclick = function () { if (!this.classList.contains('seguro')) { this.classList.add('seguro'); this.textContent = '¿Seguro? Toca otra vez'; return; } DESH_Z.push({ tipo: 'marcar', corr: CORR.slice(), n: mal.length, txt: 'marcar ' + mal.length + ' como paseo' }); marcarVarios(mal, 'ok'); toast('🐾 ' + mal.length + ' registros marcados como paseo'); pintarRutas(); };
  var bo = $('rCont').querySelector('[data-bok]'); if (bo) bo.onclick = function () { marcar(RT.cand, 'ok'); VUELTAS_C = {}; pintarRutas(); };
  var bf = $('rCont').querySelector('[data-bfav]'); if (bf) bf.onclick = function () { var x = RT.cand; var paso = Math.max(1, Math.ceil(x.ruta.length / 120)), r = x.ruta.filter(function (_, i) { return i % paso === 0; }).concat([x.ruta[x.ruta.length - 1]]); var si = sitioDe(x.ruta[0]), nom = 'Ruta ' + (si ? si.nombre : fechaCorta(x.dia)); guardarFavs(favs().concat([{ id: 'r' + Date.now(), nombre: nom, km: x.km, ruta: r }]), '⭐ «' + nom + '» guardada'); RT.i = favs().length - 1; RT.cand = null; RT.encuadre = ''; pintarRutas(); };
  if ($('bLugar')) $('bLugar').onclick = function () {
    var rr = B.box ? Math.min(1500, Math.max(150, Math.round(distM([B.box[0], B.box[1]], [B.box[2], B.box[3]]) / 2))) : 400;
    var nuevo = { nombre: 'Zona de paseo ' + (LUG.length + 1), lat: +B.ll[0].toFixed(5), lon: +B.ll[1].toFixed(5), r: rr, tipo: 'si' };
    if (B.poly) nuevo.poly = B.poly.map(function (q) { return [+q[0].toFixed(5), +q[1].toFixed(5)]; }); // el lugar tiene exactamente la forma dibujada
    nuevo.id = 'L' + Date.now(); B.lugarId = nuevo.id; DESH_Z.push({ tipo: 'lugar', id: nuevo.id, txt: 'crear «' + nuevo.nombre + '»' });
    LUG.push(nuevo);
    guardarLugares('📍 Lugar de paseo creado aquí (400 m) · recalculando todo el historial…');
    this.disabled = true; this.textContent = '📍 Lugar creado · recalculando…';
  };
  $('bRecalc').onclick = function () { if (!this.classList.contains('seguro')) { this.classList.add('seguro'); this.textContent = '¿Seguro? Tarda unos minutos'; return; } COLA.push({ tipo: 'recalcular' }); toast('🔁 Recalculando todo el historial… puedes seguir usando la app'); };
  $('bOtro').onclick = function () { empezarDibujo(); };
  if ($('bDesh')) $('bDesh').onclick = deshacerZona;
  enlazarEdicionZona(); enlazarGuardarZona(B);
  if ($('bBorrarZ')) $('bBorrarZ').onclick = function () { DESH_Z.push({ tipo: 'zona', busca: BUSCA, txt: 'recuperar la zona' }); BUSCA = null; EDZ = null; RT.cand = null; RT.i = favs().length ? 0 : -1; RT.encuadre = ''; pintarRutas(); toast('Zona quitada · ↩️ puedes recuperarla'); };
}
// ---------- Editar la zona como en AutoCAD: arrastrar vértices, añadir (＋ en medio de cada lado) y borrar ----------
// Simplifica el trazo a mano (Douglas-Peucker) para que queden pocos puntos manejables
function simplificarPoly(poly, tolM) {
  if (poly.length <= 4) return poly.slice();
  var lat0 = poly[0][0], P = poly.map(function (q) { return xyM(q, lat0); });
  var keep = new Array(poly.length); keep[0] = keep[poly.length - 1] = true;
  (function rdp(a, b) {
    var mx = 0, k = -1;
    for (var i = a + 1; i < b; i++) { var d = distSegM(P[i], P[a], P[b]); if (d > mx) { mx = d; k = i; } }
    if (mx > tolM && k > 0) { keep[k] = true; rdp(a, k); rdp(k, b); }
  })(0, poly.length - 1);
  var r = poly.filter(function (_, i) { return keep[i]; });
  if (distM(r[0], r[r.length - 1]) < 5) r.pop();
  return r;
}
var EDZ = null; // { sel: índice del vértice elegido }
function empezarEdicionZona() {
  if (!BUSCA || !BUSCA.poly) return;
  var t = 4, s = BUSCA.poly; while (s.length > 40 && t < 80) { s = simplificarPoly(BUSCA.poly, t); t *= 1.6; }
  if (s.length !== BUSCA.poly.length) { DESH_Z.push({ tipo: 'zona', busca: BUSCA, txt: 'volver al trazo a mano' }); buscarPoligono(s, true); }
  EDZ = { sel: -1 };
  pintarRutas();
}
function cambiarVertices(nuevo, txt) { DESH_Z.push({ tipo: 'zona', busca: BUSCA, txt: txt }); buscarPoligono(nuevo, true); }
function pintarEdicionZona() {
  if (!EDZ || !BUSCA || !BUSCA.poly) return;
  var poly = BUSCA.poly, prev = L.polygon(poly, { color: '#F2B33D', weight: 2, fillOpacity: 0.12, interactive: false }).addTo(RT.capa);
  var mano = function (col, tam) { return L.divIcon({ className: '', html: '<div style="width:' + tam + 'px;height:' + tam + 'px;border-radius:4px;background:' + col + ';border:2px solid #fff;box-shadow:0 1px 4px rgba(0,0,0,.6)"></div>', iconSize: [tam, tam], iconAnchor: [tam / 2, tam / 2] }); };
  poly.forEach(function (q, i) {
    var m = L.marker(q, { draggable: true, icon: mano(EDZ.sel === i ? '#FF5A5A' : '#F2B33D', 18), zIndexOffset: 1000 }).addTo(RT.capa);
    m.on('drag', function (e) { var ll = e.target.getLatLng(), l = poly.slice(); l[i] = [ll.lat, ll.lng]; prev.setLatLngs(l); });
    m.on('dragend', function (e) { var ll = e.target.getLatLng(), l = poly.slice(); l[i] = [+ll.lat.toFixed(6), +ll.lng.toFixed(6)]; EDZ.sel = i; cambiarVertices(l, 'mover un punto'); });
    m.on('click', function (e) { L.DomEvent.stopPropagation(e); EDZ.sel = EDZ.sel === i ? -1 : i; pintarRutas(); });
    // ＋ en medio de cada lado: al tocarlo (o arrastrarlo) aparece un punto nuevo ahí
    var j = (i + 1) % poly.length, mid = [(q[0] + poly[j][0]) / 2, (q[1] + poly[j][1]) / 2];
    var mm = L.marker(mid, { draggable: true, icon: L.divIcon({ className: '', html: '<div style="width:16px;height:16px;border-radius:50%;background:rgba(255,255,255,.85);color:#111;font:800 13px/16px system-ui;text-align:center">+</div>', iconSize: [16, 16], iconAnchor: [8, 8] }), zIndexOffset: 900 }).addTo(RT.capa);
    var meter = function (ll) { var l = poly.slice(); l.splice(i + 1, 0, [+ll[0].toFixed(6), +ll[1].toFixed(6)]); EDZ.sel = i + 1; cambiarVertices(l, 'añadir un punto'); };
    mm.on('click', function (e) { L.DomEvent.stopPropagation(e); meter(mid); });
    mm.on('dragend', function (e) { var ll = e.target.getLatLng(); meter([ll.lat, ll.lng]); });
  });
}
function htmlEdicionZona() {
  if (!EDZ) return '';
  var B = BUSCA;
  return '<div class="evCmp" style="border:1px solid #F2B33D"><b>📐 Editando la zona</b><div class="dim" style="line-height:1.45;margin:4px 0 8px">Arrastra los cuadrados amarillos para mover cada punto. Toca o arrastra un ＋ (en medio de cada lado) para añadir uno. Toca un punto (se pone rojo) y «Borrar punto» para quitarlo. Acerca el mapa con dos dedos para afinar. ' + B.poly.length + ' puntos.</div>' +
    '<div class="rFila"><button class="rBtn" id="ezFin">✓ Terminar</button>' + (EDZ.sel >= 0 && B.poly.length > 3 ? '<button class="chip" id="ezBorrar">🗑 Borrar punto</button>' : '') + (DESH_Z.length ? '<button class="chip" id="ezDesh">↩️ Deshacer</button>' : '') +
    (B.lugarId ? '<button class="chip" id="ezLugar">📍 Guardar esta forma en el lugar</button>' : '') + '</div></div>';
}
function enlazarEdicionZona() {
  if (!EDZ) { if ($('bEditar')) $('bEditar').onclick = empezarEdicionZona; return; }
  $('ezFin').onclick = function () { EDZ = null; pintarRutas(); };
  if ($('ezBorrar')) $('ezBorrar').onclick = function () { var l = BUSCA.poly.slice(); l.splice(EDZ.sel, 1); EDZ.sel = -1; cambiarVertices(l, 'borrar un punto'); };
  if ($('ezDesh')) $('ezDesh').onclick = function () { deshacerZona(); };
  if ($('ezLugar')) $('ezLugar').onclick = function () {
    var B = BUSCA, l = LUG.filter(function (x) { return x.id === B.lugarId; })[0]; if (!l) { toast('Ese lugar ya no existe'); return; }
    DESH_Z.push({ tipo: 'lugarForma', id: l.id, antes: JSON.parse(JSON.stringify(l)), txt: 'la forma anterior del lugar' });
    l.poly = B.poly.map(function (q) { return [+q[0].toFixed(5), +q[1].toFixed(5)]; }); l.lat = +B.ll[0].toFixed(5); l.lon = +B.ll[1].toFixed(5);
    l.r = Math.round(Math.max.apply(null, B.poly.map(function (q) { return distM(q, B.ll); })));
    guardarLugares('📍 Forma del lugar actualizada · recalculando el historial…');
  };
}
// ---------- Modo lienzo: dibujar y afinar a pantalla completa, con una barra flotante abajo ----------
function actualizarLienzo() {
  var on = !!(DIBUJO || EDZ) && TAB === 'rutas';
  var antes = document.body.classList.contains('lienzo');
  document.body.classList.toggle('lienzo', on);
  if (antes !== on && RT.mapa) setTimeout(function () { RT.mapa.invalidateSize(); }, 60);
  var c = $('lienzoBar'); if (!on) { c.innerHTML = ''; return; }
  var B = BUSCA, h = '';
  if (DIBUJO && DIBUJO.modo !== 'dibujar') h = '<div class="lnzT">✋ <b>1.</b> Mueve y amplía el mapa con los dedos hasta ver bien la zona <span>· luego pulsa ✏️ Dibujar</span></div><div class="lnzB"><button class="rj" id="lzCancel">✕ Cancelar</button><button class="ok" id="lzTrazo">✏️ Dibujar</button></div>';
  else if (DIBUJO) h = '<div class="lnzT">✏️ <b>2.</b> Con <b>un dedo</b>, rodea la zona sin levantarlo <span>· el mapa está quieto; al soltar se cierra sola</span></div><div class="lnzB"><button id="lzMover">✋ Mover / zoom</button><button class="rj" id="lzCancel">✕ Cancelar</button></div>';
  else if (EDZ && B && B.poly) {
    var nCoche = B.l.filter(function (x) { return x.estado === 'coche' || x.estado === 'largo'; }).length;
    var kmD = 0; B.l.forEach(function (x) { var z = zst(x); if (z && z.km) kmD += z.km; });
    h = '<div class="lnzT">📐 ' + B.poly.length + ' puntos · ' + B.l.length + ' registros (' + nCoche + ' como coche)' + (ZST.pend ? ' · calculando…' : ' · ' + fmt(kmD, 1) + ' km dentro') + ' <span>· arrastra los cuadrados, toca un ＋ para añadir, toca un punto para elegirlo</span></div><div class="lnzB">' +
      (DESH_Z.length ? '<button class="am" id="lzDesh">↩️ Deshacer</button>' : '') +
      (EDZ.sel >= 0 && B.poly.length > 3 ? '<button class="rj" id="lzBorrar">🗑 Punto</button>' : '') +
      '<button id="lzRedib">✏️ Redibujar</button>' +
      (B.lugarId ? '<button id="lzLugar">📍 Al lugar</button>' : '') +
      '<button class="ok" id="lzFin">✓ Listo</button></div>';
  }
  c.innerHTML = h;
  if ($('lzCancel')) $('lzCancel').onclick = function () { terminarDibujo(); pintarRutas(); };
  if ($('lzTrazo')) $('lzTrazo').onclick = function () { modoTrazo(true); };
  if ($('lzMover')) $('lzMover').onclick = function () { modoTrazo(false); };
  if ($('lzDesh')) $('lzDesh').onclick = function () { deshacerZona(); };
  if ($('lzBorrar')) $('lzBorrar').onclick = function () { var l = BUSCA.poly.slice(); l.splice(EDZ.sel, 1); EDZ.sel = -1; cambiarVertices(l, 'borrar un punto'); };
  if ($('lzRedib')) $('lzRedib').onclick = function () { EDZ = null; empezarDibujo(); };
  if ($('lzLugar')) $('lzLugar').onclick = function () { if ($('ezLugar')) $('ezLugar').click(); else { EDZ.sel = EDZ.sel; } };
  if ($('lzFin')) $('lzFin').onclick = function () { EDZ = null; actualizarLienzo(); pintarRutas(); };
}
// ---------- Zona dibujada: distancia y velocidad SOLO de lo que pasa dentro del polígono ----------
var ZST = { sid: 0, r: {} };
function pedirZonaStats() {
  if (!BUSCA || !BUSCA.poly) return;
  BUSCA.sid = Date.now(); ZST = { sid: BUSCA.sid, r: {}, pend: true };
  COLA.push({ tipo: 'zonaStats', sid: BUSCA.sid, poly: BUSCA.poly, claves: BUSCA.l.map(function (x) { return x.perro + '|' + x.inicio; }) });
}
window.ponerZonaStats = function (o) {
  if (!o || !BUSCA || o.sid !== BUSCA.sid) return 'viejo';
  ZST = { sid: o.sid, r: o.r || {} };
  if (TAB === 'rutas' && RT.i === -2) pintarRutas(); else actualizarLienzo();
  return 'ok';
};
function zst(x) { return ZST.r[x.perro + '|' + x.inicio]; }
function htmlResumenZona(B) {
  if (!B.poly) return '';
  if (ZST.pend) return '<div class="evCmp"><b>📏 Solo lo de dentro de la zona</b><div class="dim">Calculando la distancia y la velocidad de cada registro dentro del polígono…</div></div>';
  var por = {};
  B.l.forEach(function (x) { var z = zst(x); if (!z || z.sin || !(z.km > 0)) return; var p = por[x.perro] = por[x.perro] || { km: 0, mov: 0, t: 0, n: 0, vmax: 0, mejorV: 0, mejor: null }; p.km += z.km; p.mov += z.mov; p.t += z.t; p.n++; p.vmax = Math.max(p.vmax, z.vmax); var vm = z.mov > 0 ? z.km / (z.mov / 3600) : 0; if (z.km >= 0.2 && vm > p.mejorV) { p.mejorV = vm; p.mejor = x; } });
  var ids = Object.keys(por); if (!ids.length) return '<div class="evCmp"><b>📏 Solo lo de dentro de la zona</b><div class="dim">Sin puntos guardados dentro para estos registros.</div></div>';
  return '<div class="evCmp"><b>📏 Solo lo de dentro de la zona</b>' + ids.map(function (pid) {
    var p = por[pid], P = PERROS[pid]; if (!P) return '';
    return '<div class="evP" style="border-left:4px solid ' + P.color + ';margin-top:8px"><b>' + esc(nomC(P)) + '</b> · ' + p.n + ' veces<div class="evG"><div><span>Distancia</span><b>' + fmt(p.km, 1) + ' km</b><em>en marcha ' + dur(p.mov) + '</em></div><div><span>Velocidad media</span><b>' + fmt(p.mov > 0 ? p.km / (p.mov / 3600) : 0, 1) + '</b><em>km/h en marcha</em></div><div><span>Punta</span><b>' + fmt(p.vmax, 0) + '</b><em>km/h</em></div></div>' + (p.mejor ? '<div class="dim" style="margin-top:4px">Su vez más rápida aquí: ' + fechaCorta(p.mejor.dia) + ', ' + fmt(p.mejorV, 1) + ' km/h de media</div>' : '') + '</div>';
  }).join('') + '<div class="dim" style="margin-top:6px">Con los puntos reales del collar: un tramo que entra o sale de la zona cuenta a medias.</div></div>';
}
function txtDentro(x) {
  var z = zst(x); if (!z) return ZST.pend ? ' · calculando…' : '';
  if (z.sin) return ' · sin puntos guardados';
  var vm = z.mov > 0 ? z.km / (z.mov / 3600) : 0;
  return ' · <b style="color:#F2B33D">dentro ' + fmt(z.km, 2) + ' km · ' + fmt(vm, 1) + ' km/h · punta ' + fmt(z.vmax, 0) + '</b>';
}
// ---------- Zonas guardadas: la forma dibujada se guarda con un nombre y se vuelve a abrir cuando quieras ----------
function zonas() { return ((D.usr || {}).zonas) || []; }
function guardarZonas(l, msg) { D.usr = D.usr || {}; D.usr.zonas = l; COLA.push({ tipo: 'usr', cambios: { zonas: l } }); if (msg) toast(msg); }
function abrirZona(z) { EDZ = null; BUSCA = null; buscarPoligono(z.poly, true); BUSCA.zonaId = z.id; BUSCA.lugarId = z.lugarId || null; RT.encuadre = ''; pintarRutas(); }
function htmlGuardarZona(B) {
  if (!B.poly) return '';
  var z = B.zonaId ? zonas().filter(function (q) { return q.id === B.zonaId; })[0] : null;
  if (z) {
    var igual = JSON.stringify(z.poly) === JSON.stringify(B.poly.map(function (q) { return [+q[0].toFixed(6), +q[1].toFixed(6)]; }));
    return '<div class="rSug" style="border:1px solid var(--acc)"><div><b>💾 ' + esc(z.nombre) + '</b><em>' + (igual ? 'Zona guardada' : 'Has cambiado la forma: guarda los cambios') + '</em></div>' + (igual ? '' : '<button class="g" id="zGuardarCamb">💾 Guardar</button>') + '<button id="zQuitarZ">🗑</button></div>';
  }
  return '<div class="rFila"><input id="zNom" placeholder="Nombre de la zona (p. ej. La Roda)" style="flex:1;min-width:140px"><button class="rBtn" id="zGuardar">💾 Guardar zona</button></div>';
}
function enlazarGuardarZona(B) {
  var norm = function () { return B.poly.map(function (q) { return [+q[0].toFixed(6), +q[1].toFixed(6)]; }); };
  if ($('zGuardar')) $('zGuardar').onclick = function () {
    var nom = ($('zNom').value || '').trim() || 'Zona ' + (zonas().length + 1), z = { id: 'z' + Date.now(), nombre: nom, poly: norm(), lugarId: B.lugarId || null, t: Date.now() };
    guardarZonas(zonas().concat([z]), '💾 Zona «' + nom + '» guardada'); B.zonaId = z.id; pintarRutas();
  };
  if ($('zGuardarCamb')) $('zGuardarCamb').onclick = function () {
    var l = zonas().map(function (z) { if (z.id !== B.zonaId) return z; DESH_Z.push({ tipo: 'zonaGuardada', antes: JSON.parse(JSON.stringify(z)), txt: 'la forma guardada anterior' }); return Object.assign({}, z, { poly: norm(), lugarId: B.lugarId || z.lugarId || null }); });
    guardarZonas(l, '💾 Cambios guardados'); pintarRutas();
  };
  if ($('zQuitarZ')) $('zQuitarZ').onclick = function () {
    if (!this.classList.contains('seguro')) { this.classList.add('seguro'); this.textContent = '¿Seguro?'; return; }
    var z = zonas().filter(function (q) { return q.id === B.zonaId; })[0];
    DESH_Z.push({ tipo: 'zonaBorrada', z: z, txt: 'recuperar «' + (z ? z.nombre : 'la zona') + '»' });
    guardarZonas(zonas().filter(function (q) { return q.id !== B.zonaId; }), 'Zona quitada de las guardadas'); B.zonaId = null; pintarRutas();
  };
}
// ---------- Paseo a medias al abrir: se pregunta en vez de encender el directo solo ----------
window.ofrecerReanudar = function (t) {
  if (VIVO && VIVO.activo) return 'ok';
  var min = Math.round((Date.now() - t) / 60000);
  $('ofreceT').textContent = '⏸ Tienes un paseo sin terminar (empezó hace ' + (min < 60 ? min + ' min' : Math.floor(min / 60) + ' h ' + (min % 60) + ' min') + ')';
  $('ofreceSi').textContent = '▶ Seguir'; $('ofreceNo').textContent = '■ Terminar'; $('ofreceNo').style.fontSize = '13px';
  $('ofreceSi').onclick = function () { $('ofrece').classList.remove('on'); restaurarOfrece(); irTab('directo'); reanudarVivo(t); };
  $('ofreceNo').onclick = function () { $('ofrece').classList.remove('on'); restaurarOfrece(); COLA.push({ tipo: 'vivoDescartar' }); toast('Paseo a medias descartado (lo andado ya está en Tractive)'); };
  $('ofrece').classList.add('on');
  return 'ok';
};
function restaurarOfrece() {
  $('ofreceSi').textContent = '▶ Empezar paseo'; $('ofreceNo').textContent = '✕'; $('ofreceNo').style.fontSize = '';
  $('ofreceSi').onclick = function () { $('ofrece').classList.remove('on'); irTab('directo'); if (!VIVO || !VIVO.activo) abrirVivo(); };
  $('ofreceNo').onclick = function () { $('ofrece').classList.remove('on'); };
}
// ---------- Zonas donde han estado: un toque y el mapa se acerca allí ----------
// Se agrupan los paseos de los últimos 4 meses por zonas de unos 3 km y se ordenan por las veces que habéis ido
var ZONAS_IR = null, ZONAS_IR_K = '';
function zonasIr() {
  var k = D.generado + '|' + D.paseos.length; if (ZONAS_IR && ZONAS_IR_K === k) return ZONAS_IR;
  var desde = iso(sumarDias(HOY, -120)), celdas = {};
  D.paseos.forEach(function (x) {
    if (!x.ruta || !x.ruta.length || x.dia < desde || (x.estado !== 'ok' && x.estado !== 'coche')) return;
    if (x.estado === 'coche' && (x.velMedia || 0) > 26) return;
    var q = x.ruta[Math.floor(x.ruta.length / 2)], c = Math.round(q[0] / 0.03) + ',' + Math.round(q[1] / 0.04);
    var z = celdas[c] = celdas[c] || { n: 0, s: 90, w: 180, nn: -90, e: -180, lat: 0, lon: 0 };
    z.n++; z.lat += q[0]; z.lon += q[1];
    var paso = Math.max(1, Math.floor(x.ruta.length / 10));
    for (var i = 0; i < x.ruta.length; i += paso) { var p = x.ruta[i]; z.s = Math.min(z.s, p[0]); z.nn = Math.max(z.nn, p[0]); z.w = Math.min(z.w, p[1]); z.e = Math.max(z.e, p[1]); }
  });
  var l = Object.keys(celdas).map(function (c) { var z = celdas[c]; z.lat /= z.n; z.lon /= z.n; return z; }).filter(function (z) { return z.n >= 2; }).sort(function (a, b) { return b.n - a.n; }).slice(0, 8);
  l.forEach(function (z, i) {
    var nom = null;
    for (var j = 0; j < LUG.length && !nom; j++) if (LUG[j].tipo !== 'no' && dentroLugarP(LUG[j], [z.lat, z.lon])) nom = LUG[j].nombre;
    if (!nom) { var si = sitioDe([z.lat, z.lon]); if (si && si.nombre) nom = si.nombre; }
    if (!nom) { var md = 3000; Object.keys(SITIOS).forEach(function (k2) { var q = k2.split(',').map(Number), d = distM([z.lat, z.lon], q); if (d < md && SITIOS[k2] && SITIOS[k2].nombre) { md = d; nom = SITIOS[k2].nombre; } }); }
    z.nombre = nom || ('Zona ' + (i + 1));
    // Encuadre: la zona con un poco de margen, sin pasar de unos 4 km de lado
    var dLat = Math.min(0.02, (z.nn - z.s) / 2 + 0.002), dLon = Math.min(0.027, (z.e - z.w) / 2 + 0.003);
    z.b = [[z.lat - dLat, z.lon - dLon], [z.lat + dLat, z.lon + dLon]];
  });
  ZONAS_IR = l; ZONAS_IR_K = k;
  return l;
}
function htmlZonasIr(clase) {
  var l = zonasIr(); if (!l.length) return '';
  return '<div class="' + (clase || 'rIr') + '">' + l.map(function (z, i) { return '<button data-zir="' + i + '">📍 ' + esc(z.nombre) + ' <span>' + z.n + '</span></button>'; }).join('') + '</div>';
}
function enlazarZonasIr(cont, mapaX) {
  Array.prototype.forEach.call(cont.querySelectorAll('[data-zir]'), function (b) { b.onclick = function () { var z = zonasIr()[+b.getAttribute('data-zir')]; if (z && mapaX) mapaX.fitBounds(z.b, { padding: [20, 20], maxZoom: 16 }); }; });
}
// Un toque en el mapa con poco zoom: se acerca a la zona más cercana donde han estado
function acercarAZona(mapaX, ll) {
  if (!mapaX || mapaX.getZoom() > 11) return false;
  var mejor = null, md = 40000;
  zonasIr().forEach(function (z) { var d = distM([ll.lat, ll.lng], [z.lat, z.lon]); if (d < md) { md = d; mejor = z; } });
  if (!mejor) return false;
  mapaX.fitBounds(mejor.b, { padding: [20, 20], maxZoom: 16 }); toast('📍 ' + mejor.nombre);
  return true;
}
// Mapa de Recorridos: que llegue justo hasta la barra de abajo (antes se veía cortado)
function ajustarAltoMapaRec() {
  var m = $('mapa'); if (!m || document.body.classList.contains('mapaGrande')) return;
  var top = m.getBoundingClientRect().top + $('rRec').scrollTop, tb = document.querySelector('.tabbar'), abajo = tb ? tb.getBoundingClientRect().height : 70;
  var h = Math.max(320, window.innerHeight - top - abajo - 16);
  m.style.setProperty('height', h + 'px', 'important');
  if (mapa) setTimeout(function () { mapa.invalidateSize(); }, 30);
}
// ---------- Diagnóstico: qué se está viendo en la pantalla (para el registro de arranque) ----------
window.estadoPantalla = function () {
  try {
    var r = [], cx = innerWidth / 2, cy = innerHeight / 2, el = document.elementFromPoint(cx, cy), cad = [];
    while (el && cad.length < 5) { cad.push((el.id ? '#' + el.id : el.tagName.toLowerCase()) + (typeof el.className === 'string' && el.className ? '.' + el.className.trim().split(/\s+/).slice(0, 2).join('.') : '')); el = el.parentElement; }
    var vis = ['guia', 'vivo', 'rutasTab', 'ofrece', 'lienzoBar', 'evSheet', 'infSheet'].filter(function (id) { var e = document.getElementById(id); return e && getComputedStyle(e).display !== 'none' && e.getBoundingClientRect().height > 0; });
    var wr = document.querySelector('.wrap'); if (wr && getComputedStyle(wr).display !== 'none') vis.push('.wrap');
    var tb = document.querySelector('.tabbar');
    r.push('pestaña=' + TAB, 'clases=' + document.body.className, 'tamaño=' + innerWidth + 'x' + innerHeight, 'encima=' + (vis.join(',') || 'nada'),
      'centro=' + cad.join(' < '), 'barra=' + (tb ? getComputedStyle(tb).display : 'no'), 'scroll=' + Math.round(scrollY) + '/' + document.body.scrollHeight,
      'paseos=' + (D && D.paseos ? D.paseos.length : '?'), 'mapa=' + (typeof mapa !== 'undefined' && mapa ? 'sí' : 'no'), 'L=' + (typeof L !== 'undefined'), 'Chart=' + (typeof Chart !== 'undefined'));
    return r.join(' · ');
  } catch (e) { return 'error al mirar: ' + e.message; }
};
// ---------- Retos y medallas ----------
var MEDALLAS = [
  ['primer', '🐾', 'Primer paseo', 'El primer paseo registrado'],
  ['km100', '💯', '100 km', '100 km en total'], ['km500', '🥈', '500 km', '500 km en total'], ['km1000', '🥇', '1.000 km', '1.000 km en total'], ['km2000', '🏆', '2.000 km', '2.000 km en total'],
  ['mes100', '📅', 'Mes de 100 km', 'Un mes con 100 km o más'],
  ['largo5', '🥾', 'Paseo de 5 km', 'Un paseo de 5 km o más'], ['largo8', '⛰️', 'Paseo de 8 km', 'Un paseo de 8 km o más'],
  ['veloz', '⚡', 'Rayo', 'Correr a 25 km/h o más'],
  ['madrugador', '🌅', 'Madrugador', 'Un paseo antes de las 7:00'], ['nocturno', '🌙', 'Nocturno', 'Un paseo después de las 22:00'],
  ['seguidos7', '🔗', '7 días seguidos', '7 días seguidos con algún paseo'], ['seguidos30', '🔥', '30 días seguidos', '30 días seguidos con algún paseo'],
  ['objetivo7', '🎯', 'Objetivo 7 días', '7 días seguidos cumpliendo el objetivo'], ['objetivo30', '👑', 'Objetivo 30 días', '30 días seguidos cumpliendo el objetivo']
];
function medallasDe(pid) {
  var l = D.paseos.filter(function (x) { return x.perro === pid && x.estado === 'ok'; }).sort(function (a, b) { return a.inicio - b.inicio; });
  var g = {}, tot = 0, porDia = {}, porMes = {}, o = objetivoDe(pid);
  var dar = function (k, dia) { if (!g[k]) g[k] = dia; };
  l.forEach(function (x) {
    tot += x.km; porDia[x.dia] = (porDia[x.dia] || 0) + x.km; porMes[x.dia.slice(0, 7)] = (porMes[x.dia.slice(0, 7)] || 0) + x.km;
    dar('primer', x.dia);
    [[100, 'km100'], [500, 'km500'], [1000, 'km1000'], [2000, 'km2000']].forEach(function (m) { if (tot >= m[0]) dar(m[1], x.dia); });
    if (porMes[x.dia.slice(0, 7)] >= 100) dar('mes100', x.dia);
    if (x.km >= 5) dar('largo5', x.dia); if (x.km >= 8) dar('largo8', x.dia);
    if ((x.velMax || 0) >= 25) dar('veloz', x.dia);
    var hIni = new Date(x.inicio * 1000).getHours(); if (hIni >= 4 && hIni < 7) dar('madrugador', x.dia); if (hIni >= 22) dar('nocturno', x.dia);
  });
  var seg = 0, segO = 0;
  for (var d = new Date(PRIMERO); d <= HOY; d = sumarDias(d, 1)) {
    var k = iso(d), km = porDia[k] || 0;
    seg = km > 0 ? seg + 1 : 0; if (seg >= 7) dar('seguidos7', k); if (seg >= 30) dar('seguidos30', k);
    if (o) { segO = km >= o ? segO + 1 : 0; if (segO >= 7) dar('objetivo7', k); if (segO >= 30) dar('objetivo30', k); }
  }
  return g;
}
function pintarMedallas(r) {
  var c = $('med');
  if (S.tipo === 'dia') { $('medCard').style.display = 'none'; return; }
  var mes = iso(HOY).slice(0, 7), diasMes = new Date(HOY.getFullYear(), HOY.getMonth() + 1, 0).getDate(), h = '', nuevas = [], todas = [];
  var vistas = (D.usr || {}).medallas;
  D.perros.forEach(function (p) {
    var g = medallasDe(p.id), o = objetivoDe(p.id), meta = o ? Math.round(o * diasMes) : 100;
    var km = sumaKm(D.paseos.filter(function (x) { return x.perro === p.id && x.estado === 'ok' && x.dia.slice(0, 7) === mes; }));
    h += '<div class="slh"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</div>' +
      '<div class="reto"><div><b>Reto de ' + MESES_L[HOY.getMonth()] + ': ' + meta + ' km</b><span>' + fmt(km) + ' km · ' + Math.min(100, Math.round(km / meta * 100)) + ' %' + (km >= meta ? ' · ¡conseguido! 🎉' : ' · faltan ' + fmt(meta - km) + ' km') + '</span></div><i><em style="width:' + Math.min(100, km / meta * 100).toFixed(0) + '%;background:' + p.color + '"></em></i></div>' +
      '<div class="meds">' + MEDALLAS.map(function (m) {
        var k = p.id + ':' + m[0], si = g[m[0]];
        if (si) { todas.push(k); if (vistas && vistas.indexOf(k) < 0) nuevas.push({ titulo: m[1] + ' ' + p.nombre + ': ' + m[2], texto: m[3] + '. ¡Bien hecho!' }); }
        return '<div class="md' + (si ? '' : ' no') + '" title="' + esc(m[3]) + '"><span>' + m[1] + '</span><b>' + esc(m[2]) + '</b><em>' + (si ? fechaCorta(si) : esc(m[3])) + '</em></div>';
      }).join('') + '</div>';
  });
  c.innerHTML = h;
  // Medallas nuevas: aviso al móvil (la primera vez solo se apuntan, para no llenarte de avisos)
  if (!vistas || nuevas.length) { D.usr = D.usr || {}; D.usr.medallas = todas; COLA.push({ tipo: 'usr', cambios: { medallas: todas } }); if (vistas && nuevas.length) COLA.push({ tipo: 'medalla', lista: nuevas }); }
}

// ---------- Caminos nuevos: cuadrícula de ~50 m por donde han pasado alguna vez ----------
var TERR = null;
function celdas(r, set) {
  for (var i = 1; i < r.length; i++) {
    var a = r[i - 1], b = r[i], n = Math.max(1, Math.ceil(distM(a, b) / 30));
    if (n > 200) continue; // salto raro del GPS
    for (var k = 0; k <= n; k++) { var la = a[0] + (b[0] - a[0]) * k / n, lo = a[1] + (b[1] - a[1]) * k / n; set[Math.round(la / 0.0005) + '_' + Math.round(lo / 0.00068)] = 1; }
  }
}
function territorio() {
  if (TERR && TERR.n === D.paseos.length && TERR.g === D.generado) return TERR;
  var primera = {}, nuevas = {};
  D.paseos.filter(function (x) { return x.estado === 'ok' && x.ruta && x.ruta.length > 1; }).sort(function (a, b) { return a.inicio - b.inicio; }).forEach(function (x) {
    var c = {}; celdas(x.ruta, c);
    Object.keys(c).forEach(function (k) { if (!primera[k]) { primera[k] = x.dia; nuevas[x.dia] = (nuevas[x.dia] || 0) + 1; } });
  });
  TERR = { n: D.paseos.length, g: D.generado, total: Object.keys(primera).length, nuevas: nuevas };
  return TERR;
}
var KM_CELDA = 0.045;
function kmNuevos(dia) { var T = territorio(); return dia < iso(sumarDias(PRIMERO, 14)) ? 0 : (T.nuevas[dia] || 0) * KM_CELDA; }
function pintarExplorado(r) {
  var c = $('expl');
  if (S.tipo === 'dia' || TAB === 'hoy') { $('explCard').style.display = 'none'; return; }
  var T = territorio(), tot = 0, mejores = [];
  r.dias.forEach(function (d) { var k = kmNuevos(d); tot += k; if (k > 0.05) mejores.push([d, k]); });
  mejores.sort(function (a, b) { return b[1] - a[1]; });
  c.innerHTML = '<div class="cmp"><div class="cmpR" style="grid-template-columns:1fr auto"><span>🧭 Caminos nuevos en este periodo</span><b>' + fmt(tot) + ' km</b></div>' +
    '<div class="cmpR" style="grid-template-columns:1fr auto"><span>🗺 Caminos distintos que conocen</span><b>' + fmt(T.total * KM_CELDA, 0) + ' km</b></div></div>' +
    (mejores.length ? '<div class="hpie" style="margin:8px 0 0">Días más exploradores: ' + mejores.slice(0, 3).map(function (m) { return fechaCorta(m[0]) + ' (' + fmt(m[1]) + ' km)'; }).join(' · ') + '</div>' : '') +
    '<div class="hpie" style="margin:6px 0 0">Aproximado: cuenta tramos de unos 50 m por los que nunca habían pasado.</div>';
}
// ---------- El diario escrito de cada día ----------
function capN(t) { t = String(t == null ? '' : t); (D.perros || []).forEach(function (p) { var up = String(p.nombre).toUpperCase(); if (up.length > 1) t = t.split(up).join(nomC(p)); }); return t; }
function nomC(p) { return p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase(); }
function momentoDia(t) { var h = new Date(t * 1000).getHours(); return h < 7 ? 'de madrugada' : h < 13 ? 'por la mañana' : h < 16 ? 'a mediodía' : h < 21 ? 'por la tarde' : 'por la noche'; }
function textoDia(dia) {
  var partes = [], f = parse(dia), hoyEs = dia === iso(HOY);
  var est = D.perros.map(function (p) { var l = D.paseos.filter(function (x) { return x.perro === p.id && x.dia === dia && x.estado === 'ok'; }); return { p: p, l: l, km: sumaKm(l), t: sumaT(l) }; });
  var conPaseo = est.filter(function (e) { return e.l.length; });
  if (!conPaseo.length) partes.push(hoyEs ? 'De momento hoy no han salido de paseo.' : 'Fue un día tranquilo, sin paseos.');
  else partes.push((hoyEs ? 'Hoy, de momento, ' : '') + est.map(function (e) { return e.l.length ? nomC(e.p) + (hoyEs ? ' ha andado ' : ' anduvo ') + fmt(e.km) + ' km en ' + e.l.length + (e.l.length === 1 ? ' paseo' : ' paseos') + ' (' + dur(e.t) + ' en marcha)' : nomC(e.p) + ' no salió'; }).join(' y ').replace(/^./, function (c) { return c.toUpperCase(); }) + '.');
  var todos = []; est.forEach(function (e) { todos = todos.concat(e.l); });
  var largo = todos.reduce(function (m, x) { return !m || x.km > m.km ? x : m; }, null);
  if (largo && largo.km >= 1) { var si = sitioDe(largo.ruta[0]); partes.push('El paseo más largo fue ' + momentoDia(largo.inicio) + (si && si.tipo !== 'casa' ? ' en ' + si.nombre : '') + ', de ' + fmt(largo.km, 1) + ' km.'); }
  var rap = todos.reduce(function (m, x) { return !m || (x.velMax || 0) > (m.velMax || 0) ? x : m; }, null);
  if (rap && rap.velMax >= 18) partes.push(nomC(PERROS[rap.perro]) + ' llegó a correr a ' + fmt(rap.velMax, 0) + ' km/h.');
  var sitios = {}; D.perros.forEach(function (p) { lineaDia(p.id, dia).forEach(function (s) { if ((s.tipo === 'quieto' || s.tipo === 'lugar') && s.sitio && s.fin - s.ini >= 1200) sitios[s.sitio] = 1; }); });
  var ls = Object.keys(sitios); if (ls.length) partes.push('Estuvieron un rato en ' + ls.slice(0, 3).join(', ') + '.');
  var nk = kmNuevos(dia); if (nk >= 0.3) partes.push('Descubrieron ' + fmt(nk) + ' km de caminos nuevos.');
  var sue = D.perros.map(function (p) { var v = saludDia(p.id, dia); return v && (v.noche != null || v.dia != null) ? nomC(p) + ' ' + fmtMin((v.noche || 0) + (v.dia || 0)) : null; }).filter(Boolean);
  if (sue.length) partes.push('Durmieron ' + sue.join(' y ') + '.');
  var notas = (typeof notasDia === 'function' ? notasDia(dia) : []).map(function (n) { return (n.perro && PERROS[n.perro] ? nomC(PERROS[n.perro]) + ': ' : '') + (n.txt || ''); }).filter(Boolean);
  if (notas.length) partes.push('Notas: ' + notas.join('; ') + '.');
  return partes.join(' ');
}
// ---------- El libro del año (PDF) ----------
function pintarLibro(r) {
  var c = $('libro');
  if (S.tipo === 'dia' || S.tipo === 'semana' || S.tipo === 'mes' || TAB === 'hoy') { $('libroCard').style.display = 'none'; return; }
  var anio = S.tipo === 'anio' ? r.a.getFullYear() : HOY.getFullYear();
  var ayer = iso(sumarDias(HOY, -1));
  c.innerHTML = '<div class="libroTxt">📖 <b>' + mayus(parse(ayer).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' })) + '.</b> ' + esc(textoDia(ayer)) + '</div>' +
    '<button class="ajGuardar" id="libroBtn" style="margin-top:12px">📕 Hacer el libro de ' + anio + ' (PDF)</button>' +
    '<button class="emMapa" id="wrapBtn2" style="margin-top:8px">🎁 Ver el resumen de ' + anio + '</button>' +
    '<div class="hpie" style="margin:8px 0 0">Un diario de todo el año, día a día, con sus fotos, sus números y sus medallas. Para guardarlo de recuerdo.</div>';
  $('wrapBtn2').onclick = function () { abrirWrap(anio); };
  $('libroBtn').onclick = function () {
    PDF_PEND = { nombre: 'Libro de Choco y Moa ' + anio + '.pdf', libro: anio };
    window.PDF_MAPA = null; $('pdfPasos').innerHTML = ''; pdfPaso('Escribiendo el libro de ' + anio + '…');
    COLA.push({ tipo: 'pdf', rutas: [] });
  };
}
function pdfLibro(anio) {
  var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), M = 16, W = 210, AN = W - 2 * M, y = 0;
  function T(t) { return String(t == null ? '' : t).replace(/[–—]/g, '-').replace(/[←-⯿️]/g, '').replace(/[\uD800-\uDFFF]/g, ''); }
  function rgb(h) { h = String(h).replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function letra(t, e, c) { var k = rgb(c || '#111827'); doc.setFont('helvetica', e || 'normal'); doc.setFontSize(t); doc.setTextColor(k[0], k[1], k[2]); }
  function sitio(h) { if (y + h > 280) { doc.addPage(); y = 20; } }
  var dias = [], d0 = new Date(anio, 0, 1), d1 = new Date(Math.min(new Date(anio, 11, 31), HOY));
  for (var d = d0; d <= d1; d = sumarDias(d, 1)) dias.push(iso(d));
  // Portada
  var k = rgb('#2E5E3E'); doc.setFillColor(k[0], k[1], k[2]); doc.rect(0, 0, W, 297, 'F');
  letra(13, 'normal', '#CFE8D5'); doc.text('El libro de', W / 2, 110, { align: 'center' });
  letra(34, 'bold', '#FFFFFF'); doc.text(T(D.perros.map(nomC).join(' y ')), W / 2, 126, { align: 'center' });
  letra(26, 'bold', '#CFE8D5'); doc.text(String(anio), W / 2, 142, { align: 'center' });
  var resumen = D.perros.map(function (p) { var l = D.paseos.filter(function (x) { return x.perro === p.id && x.estado === 'ok' && x.dia.slice(0, 4) === String(anio); }); return nomC(p) + ': ' + fmt(sumaKm(l), 0) + ' km en ' + l.length + ' paseos'; });
  letra(12, 'normal', '#FFFFFF'); resumen.forEach(function (t, i) { doc.text(T(t), W / 2, 165 + i * 8, { align: 'center' }); });
  // Días
  doc.addPage(); y = 20;
  var mesAnt = '';
  dias.forEach(function (dd) {
    var hay = D.paseos.some(function (x) { return x.dia === dd && x.estado === 'ok'; }) || (typeof notasDia === 'function' && notasDia(dd).length);
    var fotos = []; Object.keys(((D.usr || {}).fotos) || {}).forEach(function (kk) { var t = +kk.split('|')[2]; if (iso(new Date(t * 1000)) === dd) fotos = fotos.concat(D.usr.fotos[kk]); });
    if (!hay && !fotos.length) return;
    if (dd.slice(0, 7) !== mesAnt) {
      mesAnt = dd.slice(0, 7); sitio(24); if (y > 25) y += 4;
      letra(18, 'bold', '#2E5E3E'); doc.text(T(mayus(MESES_L[+dd.slice(5, 7) - 1]) + ' ' + anio), M, y); y += 3;
      var kk2 = rgb('#2E5E3E'); doc.setDrawColor(kk2[0], kk2[1], kk2[2]); doc.setLineWidth(0.5); doc.line(M, y, W - M, y); y += 7;
    }
    var txt = doc.splitTextToSize(T(textoDia(dd)), AN);
    sitio(8 + txt.length * 4.6 + (fotos.length ? 30 : 0));
    letra(10.5, 'bold'); doc.text(T(mayus(parse(dd).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric' }))), M, y); y += 5;
    letra(9.5, 'normal', '#374151'); doc.text(txt, M, y); y += txt.length * 4.4 + 2;
    if (fotos.length) { fotos.slice(0, 5).forEach(function (f, i) { try { doc.addImage(f.th, 'JPEG', M + i * 33, y, 30, 30); } catch (e) {} }); y += 33; }
    y += 3;
  });
  var np = doc.getNumberOfPages();
  for (var i = 2; i <= np; i++) { doc.setPage(i); letra(8, 'normal', '#9CA3AF'); doc.text(T('El libro de ' + D.perros.map(nomC).join(' y ') + ' · ' + anio), M, 290); doc.text(String(i - 1), W - M, 290, { align: 'right' }); }
  var u = doc.output('datauristring'); return u.slice(u.indexOf(',') + 1);
}
// ---------- ¿Quién andará más hoy? ----------
function pintarApuesta() {
  var c = $('apu'); if (!c) return;
  if (TAB !== 'hoy' || D.perros.length < 2) { $('apuCard').style.display = 'none'; return; }
  var A = ((D.usr || {}).apuestas) || {}, hoy = iso(HOY), anio = hoy.slice(0, 4), ac = 0, fa = 0;
  Object.keys(A).forEach(function (d) {
    if (d >= hoy || d.slice(0, 4) !== anio) return;
    var kms = D.perros.map(function (p) { return [p.id, kmDia(p.id, d)]; }).sort(function (a, b) { return b[1] - a[1]; });
    if (kms[0][1] <= 0 || kms[0][1] === kms[1][1]) return;
    if (kms[0][0] === A[d]) ac++; else fa++;
  });
  $('apuSub').textContent = (ac + fa) ? 'aciertos ' + ac + ' · fallos ' + fa + ' en ' + anio : '';
  var kmsHoy = D.perros.map(function (p) { return { p: p, k: kmDia(p.id, hoy) }; }).sort(function (a, b) { return b.k - a.k; });
  if (!A[hoy]) {
    c.innerHTML = '<div class="dim" style="margin-bottom:8px">Apuesta por uno y esta noche verás si has acertado.</div><div class="apuB">' + D.perros.map(function (p) { return '<button data-apu="' + p.id + '" style="--c:' + p.color + '"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</button>'; }).join('') + '</div>';
    Array.prototype.forEach.call(c.querySelectorAll('[data-apu]'), function (b) { b.onclick = function () { D.usr = D.usr || {}; D.usr.apuestas = Object.assign({}, A); D.usr.apuestas[hoy] = b.getAttribute('data-apu'); COLA.push({ tipo: 'usr', cambios: { apuestas: D.usr.apuestas } }); toast('🎲 Apuesta hecha'); pintarApuesta(); }; });
  } else {
    var mio = PERROS[A[hoy]], va = kmsHoy[0], empate = kmsHoy[0].k === kmsHoy[1].k;
    c.innerHTML = '<div class="apuEst">Apostaste por <b style="color:' + mio.color + '">' + esc(nomC(mio)) + '</b> · ' + (empate ? 'de momento van empatados' : 'va ganando <b style="color:' + va.p.color + '">' + esc(nomC(va.p)) + '</b>' + (va.p.id === mio.id ? ' 😄' : ' 😬')) + '</div>' +
      '<div class="apuKm">' + kmsHoy.map(function (e) { return '<span><span class="dot" style="background:' + e.p.color + '"></span>' + esc(nomC(e.p)) + ' <b>' + fmt(e.k) + ' km</b></span>'; }).join('') + '</div>';
  }
}
// ---------- Línea de vida (en la Cartilla) ----------
function lineaVida(pid) {
  var c = cartDe(pid), ev = [], p = PERROS[pid];
  if (c.nac) {
    ev.push({ d: c.nac, i: '🎂', t: 'Nace ' + nomC(p) });
    var a = parse(c.nac); for (var n = 1; n < 25; n++) { var cu = iso(new Date(a.getFullYear() + n, a.getMonth(), a.getDate())); if (cu > iso(HOY)) break; ev.push({ d: cu, i: '🎉', t: 'Cumple ' + n + (n === 1 ? ' año' : ' años') }); }
  }
  var g = medallasDe(pid), nombresMed = {}; MEDALLAS.forEach(function (m) { nombresMed[m[0]] = m; });
  Object.keys(g).forEach(function (k) { var m = nombresMed[k]; if (m) ev.push({ d: g[k], i: m[1], t: m[0] === 'primer' ? 'Primer paseo con collar' : m[2] }); });
  (c.vac || []).forEach(function (v) { ev.push({ d: v.fecha, i: '💉', t: 'Vacuna ' + v.nombre }); });
  var pesos = (c.peso || []).slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }), umb = 5;
  if (pesos.length) ev.push({ d: pesos[0].d, i: '⚖️', t: 'Primer peso: ' + fmt(pesos[0].kg, 1) + ' kg' });
  pesos.forEach(function (w) { while (w.kg >= umb + 5 && umb + 5 <= 60) { umb += 5; ev.push({ d: w.d, i: '📈', t: 'Ya pesa más de ' + umb + ' kg' }); } });
  var fotos = {}; Object.keys(((D.usr || {}).fotos) || {}).forEach(function (k) { var pz = k.split('|'); if (pz[1] !== pid && pz[0] !== 'perfil') return; var t = +pz[2]; if (t) D.usr.fotos[k].forEach(function (f) { var d = iso(new Date(t * 1000)); (fotos[d] = fotos[d] || []).push(f); }); });
  return ev.sort(function (a, b) { return a.d < b.d ? 1 : -1; }).map(function (e) { e.fotos = fotos[e.d] || []; return e; });
}
function htmlLineaVida(pid) {
  var l = lineaVida(pid);
  if (!l.length) return '<div class="dim">Pon su fecha de nacimiento y sus vacunas, y aquí irá apareciendo su vida.</div>';
  return '<div class="lv">' + l.slice(0, 40).map(function (e) { return '<div class="lvE"><span>' + e.i + '</span><div><b>' + esc(e.t) + '</b><em>' + fechaLarga(e.d) + '</em>' + (e.fotos.length ? '<span class="fMinis">' + e.fotos.slice(0, 4).map(function (f) { return '<img src="' + f.th + '">'; }).join('') + '</span>' : '') + '</div></div>'; }).join('') + '</div>';
}
// ---------- Voz en el directo ----------
function hablar(t) { if (((D.usr || {}).avisos || {}).voz === false) return; COLA.push({ tipo: 'hablar', txt: t }); }
function nombresJuntos(l) { return l.length > 1 ? l.slice(0, -1).join(', ') + ' y ' + l[l.length - 1] : l[0] || ''; }
window.autoPaseo = function () { irTab('directo'); if (!VIVO || !VIVO.activo) abrirVivo(); return 'ok'; };
// ---------- Hacia dónde está (para la voz) ----------
function haciaDe(a, b) {
  var r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r), x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r);
  var g = (Math.atan2(y, x) / r + 360) % 360;
  return ['el norte', 'el noreste', 'el este', 'el sureste', 'el sur', 'el suroeste', 'el oeste', 'el noroeste'][Math.round(g / 45) % 8];
}
function sensAhora() {
  var T = D.tiempo; if (!T || !T.horas) return null;
  var a = new Date(), k = iso(a) + 'T' + ('0' + a.getHours()).slice(-2), v = null;
  T.horas.forEach(function (x) { if (x.h.slice(0, 13) === k) v = x.sens; });
  return v;
}
function ponerSolHoy() { var T = D.tiempo; if (!T || !T.sol) return null; var x = T.sol.filter(function (q) { return q.d === iso(HOY); })[0]; return x ? x.pone : null; }
function aguaHablada(r) {
  VIVO.aguaPend = 0;
  var x = (r.lista || [])[0];
  if (x) hablar('El agua más cercana: ' + x.nombre + ', a ' + (x.dist < 1000 ? Math.round(x.dist / 10) * 10 + ' metros' : String((x.dist / 1000).toFixed(1)).replace('.', ',') + ' kilómetros'));
  else hablar('No encuentro fuentes cerca en el mapa.');
  return 'ok';
}
// ---------- ¿Alguno va raro? Comparado con él mismo en la misma ruta ----------
var RAROS = null;
function raros() {
  if (RAROS && RAROS.g === D.generado && RAROS.n === D.paseos.length) return RAROS.l;
  var d5 = iso(sumarDias(HOY, -5)), d120 = iso(sumarDias(HOY, -120)), l = [];
  D.perros.forEach(function (p) {
    var mios = D.paseos.filter(function (x) { return x.perro === p.id && x.estado === 'ok' && x.km >= 1 && x.ruta && x.ruta.length > 4 && x.velMedia > 0; });
    var rec = mios.filter(function (x) { return x.dia >= d5; }), ant = mios.filter(function (x) { return x.dia < d5 && x.dia >= d120; });
    var malos = {}, ej = null;
    rec.forEach(function (x) {
      var f = { km: x.km, ruta: x.ruta };
      var sim = ant.filter(function (y) { return distM(y.ruta[0], x.ruta[0]) < 500 && esRuta(y, f); });
      if (sim.length < 3) return;
      var v = sim.map(function (y) { return y.velMedia; }).sort(function (a, b) { return a - b; }), med = v[Math.floor(v.length / 2)], rr = x.velMedia / med;
      if (rr < 0.8) { malos[x.dia] = 1; if (!ej || rr < ej.r) ej = { r: rr, x: x, med: med }; }
    });
    if (Object.keys(malos).length >= 2) l.push({ p: p, dias: Object.keys(malos).length, ej: ej });
  });
  RAROS = { g: D.generado, n: D.paseos.length, l: l };
  return l;
}
function pintarRaro() {
  var c = $('raro'); if (!c) return;
  var av = ((D.usr || {}).avisos) || {};
  var l = av.raro === false ? [] : raros();
  if (TAB !== 'hoy' || !l.length) { $('raroCard').style.display = 'none'; c.innerHTML = ''; return; }
  c.innerHTML = l.map(function (z) {
    return '<div class="raroT">🩺 <b style="color:' + z.p.color + '">' + esc(nomC(z.p)) + '</b> ha ido más lento de lo normal ' + (z.dias >= 5 ? 'los últimos 5 días' : z.dias + ' de los últimos 5 días') + ' (' + fmt(z.ej.x.velMedia, 1) + ' km/h el ' + fechaCorta(z.ej.x.dia) + ', cuando en esa misma ruta suele ir a ' + fmt(z.ej.med, 1) + ' km/h).</div>';
  }).join('') + '<div class="hpie" style="margin:8px 0 0">Puede ser el calor, el terreno o que esté cansado. Si además cojea, come menos o está decaído, apúntalo en Notas y coméntaselo al veterinario. No es un diagnóstico.</div>';
  // Aviso al móvil, como mucho una vez por semana y perro
  var u = D.usr = D.usr || {}, ya = u.raroAviso || {}, cambio = false;
  l.forEach(function (z) {
    if (ya[z.p.id] && Date.now() - ya[z.p.id] < 7 * 86400000) return;
    ya[z.p.id] = Date.now(); cambio = true;
    COLA.push({ tipo: 'aviso', id: 'raro_' + z.p.id, titulo: '🩺 ' + nomC(z.p) + ' va más lento de lo normal', texto: 'Varios días seguidos ha ido bastante más despacio que otras veces por la misma ruta. Échale un ojo.' });
  });
  if (cambio) { u.raroAviso = ya; COLA.push({ tipo: 'usr', cambios: { raroAviso: ya } }); }
}
// ---------- Objetivo según raza y edad ----------
function objSugerido(pid) {
  var c = cartDe(pid), raza = String(c.raza || '').toLowerCase(), meses = c.nac ? (HOY - parse(c.nac)) / 2629800000 : null, km, min, tipo;
  if (/bodeguero|ratonero|jack|russell|fox terrier/.test(raza)) { km = 6; min = 75; tipo = 'muy activo y pequeño'; }
  else if (/podenc|galgo|border|pastor|husky|lobo|malinois|braco|setter|pointer|beagle|vizsla|weimar|d[aá]lmata|perdiguero|spaniel|terrier|labrador|retriever/.test(raza)) { km = 8; min = 90; tipo = 'de mucha energía'; }
  else if (/bulldog|carlino|pug|shih|basset|peki|mast[ií]n|san bernardo|terranova/.test(raza)) { km = 3.5; min = 45; tipo = 'de poca resistencia'; }
  else if (/yorkshire|chihuahua|bich[oó]n|malt[eé]s|pinscher|teckel|salchicha|pomerania/.test(raza)) { km = 3.5; min = 45; tipo = 'pequeño'; }
  else { km = 5; min = 60; tipo = raza ? 'de energía media' : 'sin raza apuntada'; }
  var nota = 'adulto';
  if (meses != null) {
    if (meses < 12) { var m2 = Math.max(10, Math.round(meses * 10)); km = km * Math.min(1, m2 / min); min = m2; nota = 'cachorro de ' + Math.floor(meses) + ' meses (unos 5 min por mes de edad, dos veces al día)'; }
    else if (meses < 18 && km >= 8) { km *= 0.85; min = Math.round(min * 0.85); nota = 'joven, aún creciendo'; }
    else if (meses >= 108) { km *= 0.7; min = Math.round(min * 0.7); nota = 'veterano'; }
  }
  return { km: Math.round(km * 2) / 2, min: min, txt: (c.raza ? c.raza + ' · ' : '') + tipo + ' · ' + nota };
}
function aplicarObjAuto() {
  var u = D.usr || {}; if (!(u.avisos || {}).objAuto) return;
  var o = Object.assign({}, u.objetivo || {}), cambio = false;
  D.perros.forEach(function (p) { var k = objSugerido(p.id).km; if (+o[p.id] !== k) { o[p.id] = k; cambio = true; } });
  if (cambio) { u.objetivo = o; COLA.push({ tipo: 'usr', cambios: { objetivo: o } }); }
}
// ---------- «Tengo X minutos»: rutas habituales ----------
var RUTAS_H = null, RUTA_MIN = 30;
function rutasHabituales() {
  if (RUTAS_H && RUTAS_H.g === D.generado && RUTAS_H.n === D.paseos.length) return RUTAS_H.l;
  var d120 = iso(sumarDias(HOY, -120)), grupos = [];
  var l = D.paseos.filter(function (x) { return x.estado === 'ok' && x.km >= 0.8 && x.dia >= d120 && x.ruta && x.ruta.length > 4; }).sort(function (a, b) { return b.inicio - a.inicio; }).slice(0, 200);
  l.forEach(function (x) {
    var g = null;
    for (var i = 0; i < grupos.length && !g; i++) if (distM(grupos[i].f.ruta[0], x.ruta[0]) < 300 && esRuta(x, grupos[i].f)) g = grupos[i];
    if (g) g.l.push(x); else grupos.push({ f: { km: x.km, ruta: x.ruta }, l: [x] });
  });
  favs().forEach(function (f) { grupos.push({ f: f, fav: f.nombre, l: D.paseos.filter(function (x) { return x.estado === 'ok' && x.dia >= d120 && distM(f.ruta[0], (x.ruta || [[0, 0]])[0]) < 500 && esRuta(x, f); }) }); });
  var med = function (v) { v = v.slice().sort(function (a, b) { return a - b; }); return v[Math.floor(v.length / 2)]; };
  var res = grupos.filter(function (g) { return g.fav || g.l.length >= 3; }).map(function (g) {
    var si = sitioDe(g.f.ruta[0]);
    return { fav: !!g.fav, nombre: g.fav || (si ? 'Ruta de ' + si.nombre : 'Ruta del ' + fechaCorta(g.l[0].dia)), ruta: g.f.ruta, veces: Object.keys(g.l.reduce(function (o, x) { o[Math.round(x.inicio / 600)] = 1; return o; }, {})).length,
      km: g.l.length ? med(g.l.map(function (x) { return x.km; })) : g.f.km, dura: g.l.length ? med(g.l.map(function (x) { return (x.fin - x.inicio) / 60; })) : g.f.km * 15 };
  });
  RUTAS_H = { g: D.generado, n: D.paseos.length, l: res };
  return res;
}
function pintarRutaTiempo() {
  var c = $('rutaT'); if (!c) return;
  if (TAB !== 'hoy') { $('rutaCard').style.display = 'none'; return; }
  var aqui = RUTA_AQUI && YO ? rutasDesdeAqui() : null;
  var l = aqui || rutasHabituales();
  if (!l.length && !RUTA_AQUI) { $('rutaCard').style.display = 'none'; return; }
  var cand = l.filter(function (x) { return x.dura <= RUTA_MIN * 1.25; }).sort(function (a, b) { return Math.abs(a.dura - RUTA_MIN) - Math.abs(b.dura - RUTA_MIN) || b.veces - a.veces; }).slice(0, 3);
  var notas = [], sens = sensAhora(), umbral = (((D.usr || {}).avisos || {}).umbralCalor) || 27, pone = ponerSolHoy();
  if (sens != null && sens >= umbral) notas.push('🌡️ Ahora hay ' + Math.round(sens) + '° de sensación: mejor la más corta, por sombra, y con agua.');
  if (pone) { var tp = new Date(pone).getTime(), fin = Date.now() + RUTA_MIN * 60000; if (fin > tp && Date.now() < tp + 3600000) notas.push('🌙 Anochece a las ' + pone.slice(11, 16) + ': enciéndeles la luz del collar.'); }
  c.innerHTML = '<div class="seg rtSeg"><button id="rtHab"' + (RUTA_AQUI ? '' : ' class="on"') + '>Rutas de siempre</button><button id="rtAqui"' + (RUTA_AQUI ? ' class="on"' : '') + '>🔄 Vuelta desde aquí</button></div>' +
    (RUTA_AQUI && !YO ? '<div class="dim" style="margin-bottom:8px">Activa la ubicación del iPhone para buscar vueltas que empiecen donde estás.</div>' : '') +
    '<div class="ajHoras rtMin">' + [20, 30, 45, 60, 90].map(function (m) { return '<button data-rm="' + m + '"' + (m === RUTA_MIN ? ' class="on"' : '') + '>' + m + ' min</button>'; }).join('') + '</div>' +
    (cand.length ? cand.map(function (x, i) {
      return '<div class="fv"><div class="fvN" style="pointer-events:none">' + esc(x.nombre) + '</div><div class="fvD">' + fmt(x.km, 1) + ' km · suele durar ' + Math.round(x.dura) + ' min · ' + x.veces + (x.veces === 1 ? ' vez' : ' veces') + ' en 4 meses</div>' +
        '<div class="fvB"><button data-rv="' + i + '">🗺 Ver</button><button data-ri="' + i + '">🧭 Ir</button></div></div>';
    }).join('') : '<div class="dim" style="padding:6px 0">' + (RUTA_AQUI ? 'No encuentro vueltas que empiecen y acaben cerca de donde estás con ese tiempo. Prueba con más minutos o con «Rutas de siempre».' : 'No tenéis ninguna ruta habitual tan corta. Prueba con más tiempo.') + '</div>') +
    (notas.length ? '<div class="hpie" style="margin:8px 0 0">' + notas.join(' ') + '</div>' : '');
  Array.prototype.forEach.call(c.querySelectorAll('[data-rm]'), function (b) { b.onclick = function () { RUTA_MIN = +b.getAttribute('data-rm'); pintarRutaTiempo(); }; });
  $('rtHab').onclick = function () { RUTA_AQUI = false; pintarRutaTiempo(); };
  $('rtAqui').onclick = function () { RUTA_AQUI = true; vigilarYo(); pintarRutaTiempo(); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-rv]'), function (b) { b.onclick = function () { verRutaSuelta(cand[+b.getAttribute('data-rv')].ruta); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ri]'), function (b) { b.onclick = function () { var q = cand[+b.getAttribute('data-ri')].ruta[0]; abrirUrl('https://maps.apple.com/?daddr=' + q[0] + ',' + q[1] + '&dirflg=d'); }; });
}
function verRutaSuelta(ruta) {
  irRecorridos();
  setTimeout(function () {
    if (!mapa) return; mapaGrande(true); capaSel.clearLayers();
    L.polyline(ruta, { color: '#fff', weight: 10, opacity: 0.9 }).addTo(capaSel); L.polyline(ruta, { color: '#F2B33D', weight: 6 }).addTo(capaSel);
    L.circleMarker(ruta[0], { radius: 7, color: '#fff', weight: 2, fillColor: '#2BB673', fillOpacity: 1 }).bindTooltip('Salida').addTo(capaSel);
    setTimeout(function () { mapa.fitBounds(ruta, { padding: [70, 40], maxZoom: 17 }); }, 200);
  }, 150);
}
// ---------- Sitios de olfateo: donde se quedan parados dentro del paseo ----------
function olfateo(lista) {
  var cel = {};
  lista.forEach(function (x) {
    if (!x.ruta || x.ruta.length < 8) return;
    var tp = (x.fin - x.inicio) / x.ruta.length, i = 1, N = x.ruta.length;
    while (i < N - 1) {
      var j = i + 1; while (j < N - 1 && distM(x.ruta[i], x.ruta[j]) <= 20) j++;
      var n = j - i;
      if (n >= 3 && n * tp >= 30) {
        var q = x.ruta[i], si = sitioDe(q);
        if (!si || si.tipo !== 'casa') {
          var k = Math.round(q[0] / 0.0003) + '_' + Math.round(q[1] / 0.0004), c = cel[k] = cel[k] || { lat: 0, lon: 0, n: 0, veces: {}, t: 0 };
          var kk = Math.round(x.inicio / 600); c.lat += q[0]; c.lon += q[1]; c.n++; c.veces[kk] = Math.max(c.veces[kk] || 0, n * tp);
        }
      }
      i = j;
    }
  });
  return Object.keys(cel).map(function (k) { var c = cel[k]; var ks = Object.keys(c.veces); return { lat: c.lat / c.n, lon: c.lon / c.n, veces: ks.length, t: ks.reduce(function (a, k) { return a + c.veces[k]; }, 0) }; })
    .filter(function (c) { return c.veces >= 2; }).sort(function (a, b) { return b.veces - a.veces || b.t - a.t; });
}
function pintarOlfateo(r) {
  var c = $('olf'); if (!c) return;
  if (S.tipo === 'dia' || TAB === 'hoy') { $('olfCard').style.display = 'none'; return; }
  var l = olfateo(paseosEn(r, true)).slice(0, 6);
  if (!l.length) { c.innerHTML = '<div class="dim">Todavía no hay sitios donde se paren varias veces en este periodo.</div>'; return; }
  c.innerHTML = l.map(function (x, i) { var si = sitioDe([x.lat, x.lon]); return '<div class="cmpR" style="grid-template-columns:1fr auto"><span>👃 ' + (si ? esc(si.nombre) : 'Punto ' + (i + 1)) + '</span><b>' + x.veces + ' veces · ' + fmtMin(Math.round(x.t / 60)) + '</b></div>'; }).join('') +
    '<button class="emMapa" id="olfVer" style="margin-top:10px">🗺️ Verlos en el mapa</button><div class="hpie" style="margin:6px 0 0">Aproximado: puntos donde se quedan parados al menos medio minuto dentro de un paseo.</div>';
  $('olfVer').onclick = function () {
    if (!mapa) return; mapaGrande(true); capaSel.clearLayers();
    var mx = l[0].veces;
    l.forEach(function (x, i) { L.circleMarker([x.lat, x.lon], { radius: 8 + 14 * x.veces / mx, color: '#fff', weight: 2, fillColor: '#F2B33D', fillOpacity: 0.85 }).bindTooltip((i + 1) + ' · ' + x.veces + ' veces').addTo(capaSel); });
    setTimeout(function () { mapa.fitBounds(l.map(function (x) { return [x.lat, x.lon]; }), { padding: [70, 40], maxZoom: 17 }); }, 200);
  };
}
// ---------- Pestaña Directo: mapa grande, cómo están antes de salir y marcas del camino ----------
var capaPrev = null, capaMarcas = null, DIR_ENC = false, DIR_T = 0, WAKE = null;
function asegurarMapaV() {
  if (mapaV || typeof L === 'undefined') return;
  mapaV = L.map('mapaVivo', { zoomControl: false, attributionControl: false });
  L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(mapaV);
  var noche = esNocheP(); CAPA_V = noche ? 3 : 0;
  nuevaCapa(noche ? 'oscuro' : (S.capa || 'mapa')).addTo(mapaV);
  capaV = L.layerGroup().addTo(mapaV);
  L.control.scale({ imperial: false, position: 'topleft' }).addTo(mapaV);
  mapaV.on('dragstart', function () { seguirV = false; $('vCentrar').style.display = ''; });
  mapaV.setView([43.46, -3.81], 14);
}
function pedirPantalla() {
  try { if (navigator.wakeLock && !WAKE) navigator.wakeLock.request('screen').then(function (w) { WAKE = w; w.addEventListener('release', function () { WAKE = null; }); }).catch(function () {}); } catch (e) {}
}
document.addEventListener('visibilitychange', function () { if (!document.hidden && VIVO && VIVO.activo) pedirPantalla(); });
function marcarTabVivo() {
  var b = document.querySelector('.tabbar .tabDir'); if (b && b.classList) b.classList.toggle('vivoOn', !!(VIVO && VIVO.activo));
}
function marcas() { return ((D.usr || {}).marcas) || []; }
var ICO_MARCA = { agua: '💧', peligro: '⚠️', bonito: '⭐', perros: '🐕', veneno: '☠️', procesionaria: '🐛', cazadores: '🦺' }, TXT_MARCA = { agua: 'Agua', peligro: 'Peligro', bonito: 'Sitio bonito', perros: 'Perro suelto', veneno: 'Veneno', procesionaria: 'Procesionaria', cazadores: 'Cazadores' };
// Marcas que avisan al acercarse durante el paseo (la procesionaria solo de enero a abril; el veneno, los 60 días siguientes)
var PELIGROS = { peligro: 1, perros: 1, veneno: 1, procesionaria: 1, cazadores: 1 };
function esTemporadaProc() { var m = new Date().getMonth(); return m <= 3; }
function peligroActivo(m) {
  if (!PELIGROS[m.tipo]) return false;
  if (m.tipo === 'procesionaria') return esTemporadaProc();
  if (m.tipo === 'veneno') return Date.now() - (m.t || 0) < 60 * 86400000;
  return Date.now() - (m.t || 0) < 365 * 86400000;
}
// Durante el paseo: si un perro (o tú) os acercáis a menos de 70 m de un peligro, aviso en voz alta, vibración y mensaje
function vigilarPeligros() {
  if (!VIVO || !VIVO.activo) return;
  var av = VIVO.avisados = VIVO.avisados || {};
  var quien = D.perros.map(function (p) { var u = VIVO.ult[p.id]; return u ? { n: nomC(p), lat: u.lat, lon: u.lon } : null; }).filter(Boolean);
  if (YO && Date.now() - (YO.t || 0) < 120000) quien.push({ n: 'Tú', lat: YO.lat, lon: YO.lon, yo: true });
  marcas().forEach(function (m, i) {
    if (!peligroActivo(m)) return;
    var k = m.tipo + '|' + m.lat + '|' + m.lon; if (av[k] && Date.now() - av[k] < 20 * 60000) return;
    var cerca = quien.filter(function (q) { return distM([q.lat, q.lon], [m.lat, m.lon]) < (q.yo ? 90 : 70); });
    if (!cerca.length) return;
    av[k] = Date.now();
    var perros = cerca.filter(function (q) { return !q.yo; }).map(function (q) { return q.n; });
    var txt = (perros.length ? nombresJuntos(perros) + (perros.length > 1 ? ' están' : ' está') : 'Estás') + ' cerca de ' + (m.tipo === 'perros' ? 'un perro suelto' : m.tipo === 'cazadores' ? 'una zona de cazadores' : m.tipo === 'veneno' ? 'un sitio con veneno' : m.tipo === 'procesionaria' ? 'procesionaria' : 'un peligro marcado');
    hablar('Cuidado. ' + txt + '.'); toast(ICO_MARCA[m.tipo] + ' ' + txt + (m.nota ? ' · ' + m.nota : ''));
    try { if (navigator.vibrate) navigator.vibrate([300, 150, 300]); } catch (e) {}
  });
}
function pintarMarcas() {
  if (!mapaV) return;
  if (!capaMarcas) capaMarcas = L.layerGroup().addTo(mapaV);
  capaMarcas.clearLayers();
  marcas().forEach(function (m, i) {
    L.marker([m.lat, m.lon], { icon: L.divIcon({ className: 'marcaIco', html: ICO_MARCA[m.tipo] || '📍', iconSize: [28, 28], iconAnchor: [14, 14] }) })
      .bindPopup('<b>' + (TXT_MARCA[m.tipo] || 'Marca') + '</b><br>' + fechaCorta(iso(new Date(m.t))) + '<br><button class="mkQuitar" onclick="quitarMarca(' + i + ')">Quitar</button>').addTo(capaMarcas);
  });
}
window.quitarMarca = function (i) { var l = marcas().slice(); l.splice(i, 1); D.usr = D.usr || {}; D.usr.marcas = l; COLA.push({ tipo: 'usr', cambios: { marcas: l } }); if (mapaV) mapaV.closePopup(); pintarMarcas(); toast('Marca quitada'); };
function ponerMarca(tipo) {
  var pos = YO && Date.now() - (YO.t || 0) < 120000 ? [YO.lat, YO.lon] : null;
  if (!pos && VIVO) { var u = VIVO.ult[D.perros[0].id]; if (u) pos = [u.lat, u.lon]; }
  if (!pos) { toast('No sé dónde estás: activa la ubicación'); return; }
  var l = marcas().concat([{ tipo: tipo, lat: +pos[0].toFixed(5), lon: +pos[1].toFixed(5), t: Date.now() }]);
  D.usr = D.usr || {}; D.usr.marcas = l; COLA.push({ tipo: 'usr', cambios: { marcas: l } });
  pintarMarcas(); toast(ICO_MARCA[tipo] + ' Marcado: ' + TXT_MARCA[tipo]); hablar('Marcado: ' + TXT_MARCA[tipo]);
}
$('vMarca').onclick = function () { $('vMarcas').classList.toggle('on'); };
Array.prototype.forEach.call(document.querySelectorAll('[data-mk]'), function (b) { b.onclick = function () { $('vMarcas').classList.remove('on'); ponerMarca(b.getAttribute('data-mk')); }; });
$('vFoto').onclick = function () { pedirFoto('s|' + D.perros[0].id + '|' + Math.round(Date.now() / 1000 / 600) * 600); };
// Si los dos perros están a menos de 30 m, una etiqueta va encima y la otra debajo (antes se pisaban)
function ladoEtiqueta(pid, lat, lon, posDe) {
  var i = -1, junto = false;
  D.perros.forEach(function (q, k) { if (q.id === pid) { i = k; return; } var o = posDe(q.id); if (o && distM([lat, lon], [o.lat, o.lon]) < 30) junto = true; });
  if (!junto || i % 2 === 0) return { direction: 'top', offset: [0, -13] };
  return { direction: 'bottom', offset: [0, 13] };
}
// Etiqueta de un perro en el mapa: punto de su color, nombre y velocidad (o desde cuándo está quieto)
function htmlPill(p, txt, enMarcha, km) { return '<i style="background:' + p.color + '"></i><b>' + esc(nomC(p)) + '</b>' + (txt ? '<span' + (enMarcha ? ' class="v"' : '') + '>' + esc(txt) + '</span>' : '') + (km != null ? '<span class="k">' + esc(km) + '</span>' : ''); }
function haceCorto(min) { return min < 60 ? min + ' min' : Math.floor(min / 60) + ' h' + (min % 60 ? ' ' + (min % 60) : ''); }
// Velocidad antes de salir: con las dos últimas posiciones que manda el collar (cada vez que se actualiza el estado)
var POS_PREV = {}, VEL_AH = {};
function velAntes(p, pos) {
  if (!pos) return null;
  var a = POS_PREV[p.id];
  if (!a || pos.t > a.t) {
    if (a && pos.t - a.t > 0 && pos.t - a.t <= 900) {
      var d = distM([a.lat, a.lon], [pos.lat, pos.lon]), prec = Math.max(a.prec || 10, pos.prec || 10);
      VEL_AH[p.id] = { v: d <= prec ? 0 : d / (pos.t - a.t) * 3.6, t: pos.t };
    }
    POS_PREV[p.id] = { lat: pos.lat, lon: pos.lon, t: pos.t, prec: pos.prec };
  }
  var v = VEL_AH[p.id];
  if (Date.now() / 1000 - pos.t > 600) return '💤 ' + haceCorto(Math.round((Date.now() / 1000 - pos.t) / 60));
  if (!v || v.t !== pos.t) return null;
  return v.v < 1 ? 'quieto' : fmt(v.v, 0) + ' km/h';
}
function pintarDirInicio() {
  if (TAB !== 'directo' || VIVO) return;
  asegurarMapaV(); vigilarYo(); pintarMarcas();
  var c = $('dirInicio'), col = (AHORA && AHORA.collares) || [], pts = [];
  var deP = function (id) { return col.filter(function (q) { return q.id === id; })[0] || {}; };
  if (mapaV) {
    if (!capaPrev) capaPrev = L.layerGroup().addTo(mapaV);
    capaPrev.clearLayers(); if (capaV) capaV.clearLayers();
    D.perros.forEach(function (p) {
      var x = deP(p.id); if (!x.pos) return; pts.push([x.pos.lat, x.pos.lon]);
      var vt = velAntes(p, x.pos), lado = ladoEtiqueta(p.id, x.pos.lat, x.pos.lon, function (id) { return deP(id).pos; });
      L.circleMarker([x.pos.lat, x.pos.lon], { radius: 11, color: '#fff', weight: 3, fillColor: p.color, fillOpacity: 1 })
        .bindTooltip(htmlPill(p, vt, vt && /km\/h/.test(vt), 'hoy ' + fmt(kmDia(p.id, iso(HOY))) + ' km'), { permanent: true, direction: lado.direction, offset: lado.offset, className: 'pillP' }).addTo(capaPrev);
    });
    if (YO) { pts.push([YO.lat, YO.lon]); L.circleMarker([YO.lat, YO.lon], { radius: 8, color: '#fff', weight: 3, fillColor: '#3B9BFF', fillOpacity: 1 }).bindTooltip('Tú').addTo(capaPrev); }
    if (OTRO && OTRO.yo) { L.circleMarker([OTRO.yo.lat, OTRO.yo.lon], { radius: 8, color: '#fff', weight: 3, fillColor: '#FF5A5A', fillOpacity: 1 }).bindTooltip(esc(OTRO.por || 'Familia'), { permanent: true, direction: 'bottom', offset: [0, 10], className: 'pillP' }).addTo(capaPrev); pts.push([OTRO.yo.lat, OTRO.yo.lon]); }
    pintarOtroAviso();
    setTimeout(function () { mapaV.invalidateSize(); if (pts.length && !DIR_ENC) { DIR_ENC = true; if (pts.length > 1) mapaV.fitBounds(pts, { padding: [70, 70], maxZoom: 17 }); else mapaV.setView(pts[0], 16); } }, 80);
  }
  var filas = D.perros.map(function (p) {
    var x = deP(p.id), dist = x.pos && YO ? distM([YO.lat, YO.lon], [x.pos.lat, x.pos.lon]) : null, hace = x.pos ? Math.round((Date.now() / 1000 - x.pos.t) / 60) : null, partes = [];
    if (x.bateria != null) partes.push('🔋 ' + x.bateria + ' %');
    if (x.ahorro) partes.push('en casa');
    if (dist != null) partes.push('a ' + (dist < 1000 ? Math.round(dist / 5) * 5 + ' m' : fmt(dist / 1000, 1) + ' km') + ' de ti');
    if (hace != null) partes.push(hace < 2 ? 'ahora' : 'hace ' + (hace < 60 ? hace + ' min' : Math.round(hace / 60) + ' h'));
    if (x.pos) partes.push(htmlSenal(x.pos.prec, x.pos.sensor));
    var cm = CMD[p.id] || {};
    return '<div class="diP"><span class="dot" style="background:' + p.color + '"></span><b>' + esc(nomC(p)) + '</b><em>' + (partes.join(' · ') || 'sin datos del collar todavía') + '</em>' +
      '<span class="vcBs" style="margin-left:auto"><button class="vcB' + (cm.led ? ' on' : '') + '" data-cmd="led" data-id="' + p.id + '">💡</button><button class="vcB' + (cm.buzzer ? ' on' : '') + '" data-cmd="buzzer" data-id="' + p.id + '">🔔</button></span></div>';
  }).join('');
  var sens = sensAhora(), pone = ponerSolHoy(), info = [];
  if (sens != null) info.push('🌡️ ' + Math.round(sens) + '°');
  if (pone) info.push('🌙 ' + pone.slice(11, 16));
  info.push('Hoy ' + D.perros.map(function (p) { return nomC(p) + ' ' + fmt(kmDia(p.id, iso(HOY))) + ' km'; }).join(', '));
  var avisos = [];
  col.forEach(function (x) { var p = PERROS[x.id]; if (p && x.bateria != null && x.bateria <= 20 && !x.cargando) avisos.push('🔋 ' + nomC(p) + ' tiene poca batería (' + x.bateria + ' %)'); });
  var umbral = (((D.usr || {}).avisos || {}).umbralCalor) || 27; if (sens != null && sens >= umbral) avisos.push('🌡️ Hace calor: lleva agua y busca sombra');
  if (asfaltoCaliente()) avisos.push('🔥 El asfalto puede quemarles las almohadillas: mejor por sombra o tierra');
  if (pone) { var tp = new Date(pone).getTime(); if (Date.now() > tp - 45 * 60000 && Date.now() < tp + 3 * 3600000) avisos.push('🌙 Anochece pronto: enciende la luz de los collares'); }
  c.innerHTML = '<div class="diTit">Listos para salir</div>' + filas + '<div class="diInfo">' + info.join(' · ') + '</div>' +
    (avisos.length ? '<div class="diAviso">' + avisos.join('<br>') + '</div>' : '') +
    '<button class="diGo" id="diGo"><svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>Empezar paseo</button>' +
    '<div class="diPie">Mientras dure, la pantalla no se apaga y el iPhone te va hablando. Puedes cambiar de pestaña: el paseo sigue.</div>';
  $('diGo').onclick = function () { abrirVivo(); };
}
// ---------- Directo completo: cada perro y el tiempo ----------
function velAhoraDe(id, x) {
  var u = VIVO.ult && VIVO.ult[id];
  if (!VIVO.activo || !u || Date.now() / 1000 - u.t > 90) return null;
  if (VIVO.vel[id] != null) return VIVO.vel[id];
  return x && x.velAct != null ? x.velAct : null;
}
function estadoVel(v) { return v == null ? null : v < 1 ? ['Parado', '#9AA4AE'] : v < 7 ? ['Andando', '#46D483'] : v < 14 ? ['Trotando', '#F2B33D'] : ['Corriendo', '#FF7A66']; }
function estadoPerro(id, x) { var e = estadoVel(velAhoraDe(id, x)); return e ? '<span class="vEst" style="background:' + e[1] + '">' + e[0] + '</span>' : ''; }
function ritmoDe(v) { if (!v || v < 0.5) return '–'; var m = 60 / v, mm = Math.floor(m), ss = Math.round((m - mm) * 60); if (ss === 60) { mm++; ss = 0; } return mm + ':' + ('0' + ss).slice(-2); }
function sparkVel(id, color) {
  var h = ((VIVO.velH || {})[id] || []), t1 = Date.now() / 1000, l = h.filter(function (q) { return q[0] > t1 - 600; });
  if (l.length < 2) return '<div class="vSpark vsx"><span>Velocidad últimos 10 min</span><em>esperando datos…</em></div>';
  var mx = Math.max(8, Math.max.apply(null, l.map(function (q) { return q[1]; })));
  var pts = l.map(function (q) { return ((q[0] - (t1 - 600)) / 600 * 200).toFixed(1) + ',' + (34 - q[1] / mx * 30).toFixed(1); }).join(' ');
  return '<div class="vSpark vsx"><span>Velocidad últimos 10 min · máx ' + fmt(mx, 0) + ' km/h</span><svg viewBox="0 0 200 36" preserveAspectRatio="none"><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="2" stroke-linejoin="round" vector-effect="non-scaling-stroke"/></svg></div>';
}
function statsPerro(p, x) {
  var v = velAhoraDe(p.id, x), u = VIVO.ult && VIVO.ult[p.id], A = (VIVO.alt2 || {})[p.id], rb = VIVO.rumbo && VIVO.rumbo[p.id];
  var celda = function (t, val, ud, extra) { return '<div class="vc' + (extra || '') + '"><span>' + t + '</span><b>' + val + '</b><small>' + (ud || '') + '</small></div>'; };
  var h = '<div class="vs">' +
    celda('Ahora', v != null ? fmt(v) : '–', 'km/h', ' big') +
    celda('Media', x && x.velMedia ? fmt(x.velMedia) : '–', 'km/h') +
    celda('Máxima', x && x.velMax ? fmt(x.velMax, 0) : '–', 'km/h', ' vsx') +
    celda('Ritmo', ritmoDe(x && x.velMedia), 'min/km', ' vsx') +
    celda('En marcha', x && x.mov ? dur(x.mov) : '–', '', ' vsx') +
    celda('Altitud', u && u.alt != null ? Math.round(u.alt) : '–', 'm' + (A ? ' · ↑' + Math.round(A.sube) + ' ↓' + Math.round(A.baja) : ''), ' vsx') +
    '</div>' + (u ? '<div class="vRumbo vsx">Señal de posición: ' + htmlSenal(u.prec, u.sensor) + '</div>' : '');
  var dir = rb != null && v != null && v >= 1 ? '<span class="vFle" style="transform:rotate(' + Math.round(rb) + 'deg)">▲</span>Va hacia el ' + PUNTOS_C[Math.round(rb / 45) % 8] : (v != null && v < 1 ? 'Quieto' : 'Sin rumbo todavía');
  h += '<div class="vRumbo vsx">' + dir + (u && u.alt != null && A ? ' · entre ' + Math.round(A.min) + ' y ' + Math.round(A.max) + ' m' : '') + '</div>' + sparkVel(p.id, p.color);
  return h;
}
// Vista general: una línea por perro con su punto de color, la distancia y la velocidad
function pintarCompacto(d) {
  var c = $('vCompacto'); if (!c) return;
  var sinCollar = D.perros.every(function (p) { var u = VIVO.ult[p.id]; return !u || u.t * 1000 < VIVO.inicio - 30000 || Date.now() / 1000 - u.t > 120; });
  var filaYo = '<div class="vcP vcYo"><span class="vcDot" style="background:#3B9BFF"></span><div class="vcN"><b>Tú</b><em>' + (sinCollar && Date.now() - VIVO.inicio > 90000 ? 'sin datos de los collares: tus km de referencia' : 'según tu iPhone') + '</em></div>' +
    '<span class="vcKm">' + fmt(VIVO.yoKm || 0, 2) + '<small> km</small></span><span class="vcV">' + (YO && YO.vel != null && Date.now() - YO.t < 30000 ? fmt(YO.vel) : '–') + '<small> km/h</small></span><span class="vcBs"></span></div>';
  // Tus km solo se enseñan si lo activas: cuando vas en la furgoneta y ellos corren fuera, tu iPhone no dice lo que andan ellos
  if ((((D.usr || {}).avisos) || {}).misKm !== true) filaYo = '';
  else if (YO && (YO.vel || 0) > 15) filaYo = filaYo.replace(/<em>[^<]*<\/em>/, '<em>vas en vehículo: no cuenta para ellos</em>');
  c.innerHTML = filaYo + D.perros.map(function (p) {
    var x = d ? (d.perros || []).filter(function (q) { return q.id === p.id; })[0] : null, v = velAhoraDe(p.id, x), e = estadoVel(v), u = VIVO.ult && VIVO.ult[p.id];
    var sinSenal = u && Date.now() / 1000 - u.t > 180;
    var cm = (typeof CMD !== 'undefined' && CMD[p.id]) || {};
    return '<div class="vcP"><span class="vcDot" style="background:' + p.color + '"></span><div class="vcN"><b>' + esc(nomC(p)) + (u && !sinSenal ? ' ' + htmlSenal(u.prec, u.sensor, true) : '') + '</b><em>' + motivoVivo(p.id, u, sinSenal) + '</em></div>' +
      '<span class="vcKm">' + (x ? fmt(x.km, 2) : '0,00') + '<small> km</small></span>' +
      '<span class="vcV"' + (e ? ' style="color:' + e[1] + '"' : '') + '>' + (v != null ? fmt(v) : '–') + '<small> km/h</small></span>' +
      '<span class="vcBs"><button class="vcB' + (cm.led ? ' on' : '') + '" data-cmd="led" data-id="' + p.id + '" aria-label="Luz">💡</button><button class="vcB' + (cm.buzzer ? ' on' : '') + '" data-cmd="buzzer" data-id="' + p.id + '" aria-label="Pitido">🔔</button></span></div>';
  }).join('');
}
function motivoVivo(id, u, sinSenal) {
  var e = (VIVO.est || {})[id];
  if (e && e.ahorro && (!u || Date.now() / 1000 - u.t > 60)) return 'en casa (ahorro)';
  if (e && !e.live) return 'sin directo';
  if (!u) return 'esperando…';
  if (u.t * 1000 < VIVO.inicio - 30000) { var mn = Math.round((Date.now() / 1000 - u.t) / 60); return 'esperando · última de hace ' + (mn < 60 ? mn + ' min' : Math.round(mn / 60) + ' h'); }
  if (sinSenal) return 'sin señal';
  return YO ? aTi(u.lat, u.lon).replace(/ al .*/, '') : '';
}
function horaTiempo() {
  var T = D.tiempo; if (!T || !T.horas) return null;
  var a = new Date(), k = iso(a) + 'T' + ('0' + a.getHours()).slice(-2), r = null;
  T.horas.forEach(function (x) { if (x.h.slice(0, 13) === k) r = x; });
  return r;
}
function pintarTiempoVivo() {
  var c = $('vTiempo'); if (!c) return;
  var t = horaTiempo(), pone = ponerSolHoy(), partes = [];
  if (!t) { c.innerHTML = ''; return; }
  var tmp = t.temp != null ? t.temp : t.sens;
  if (tmp != null) partes.push('<span><b>' + Math.round(tmp) + '°</b>' + (t.sens != null && t.temp != null ? ' sensación ' + Math.round(t.sens) + '°' : '') + '</span>');
  if (t.viento != null) partes.push('<span><i class="vFle" style="transform:rotate(' + Math.round((t.vDir || 0) + 180) + 'deg)">▲</i>' + Math.round(t.viento) + (t.racha ? '–' + Math.round(t.racha) : '') + ' km/h</span>');
  if (t.hum != null) partes.push('<span class="vtx">💧 ' + Math.round(t.hum) + ' %</span>');
  if (t.lluvia != null) partes.push('<span>☔ ' + t.lluvia + ' %</span>');
  if (t.uv != null && t.uv >= 3) partes.push('<span class="vtx">☀️ UV ' + Math.round(t.uv) + '</span>');
  if (pone) { var faltan = Math.round((new Date(pone).getTime() - Date.now()) / 60000); partes.push('<span>' + (faltan > 0 ? '🌙 anochece en ' + (faltan < 60 ? faltan + ' min' : Math.floor(faltan / 60) + ' h ' + ('0' + (faltan % 60)).slice(-2)) : '🌙 ya es de noche') + '</span>'); }
  c.innerHTML = partes.join('');
}
var CAPAS_V = ['mapa', 'sat', 'relieve', 'oscuro'], CAPA_V = 0, capaBaseV = null, escalaV = null;
function cambiarCapaV() {
  if (!mapaV) return;
  CAPA_V = (CAPA_V + 1) % CAPAS_V.length;
  mapaV.eachLayer(function (l) { if (l !== capaV && l !== capaPrev && l !== capaMarcas && (l instanceof L.TileLayer || (l instanceof L.LayerGroup && !(l instanceof L.FeatureGroup) && l.getLayers().some(function (q) { return q instanceof L.TileLayer; })))) mapaV.removeLayer(l); });
  nuevaCapa(CAPAS_V[CAPA_V]).addTo(mapaV);
  toast({ mapa: '🗺 Mapa', sat: '🛰 Satélite', relieve: '⛰ Relieve', oscuro: '🌙 Oscuro' }[CAPAS_V[CAPA_V]]);
}
$('vCapa').onclick = function () { if (VIVO) VIVO.capaManual = true; cambiarCapaV(); };
// ---------- Carreras en libertad ----------
function carrDia(pid, dia) { return D.paseos.filter(function (x) { return x.perro === pid && x.dia === dia && x.estado === 'ok'; }).reduce(function (a, x) { return a + (x.carr || 0); }, 0); }
function fmtSeg(sg) { sg = Math.round(sg); return sg < 60 ? sg + ' s' : Math.floor(sg / 60) + ' min' + (sg % 60 ? ' ' + (sg % 60) + ' s' : ''); }
function pintarCarreras(r) {
  var c = $('carr'); if (!c) return;
  if (S.tipo === 'dia' || TAB === 'hoy') { $('carrCard').style.display = 'none'; return; }
  var hay = D.paseos.some(function (x) { return x.carr != null; });
  if (!hay) { c.innerHTML = '<div class="dim">Se calcula la próxima vez que se actualice la app (repasa el historial una vez, sin descargar nada).</div>'; return; }
  c.innerHTML = D.perros.filter(function (p) { return S.perro === 'todos' || S.perro === p.id; }).map(function (p) {
    var l = paseosEn(r, true, p.id), seg = 0, n = 0, mejor = null, punta = null, porSitio = {}, porDia = {};
    l.forEach(function (x) {
      seg += x.carr || 0; n += x.nCarr || 0; porDia[x.dia] = (porDia[x.dia] || 0) + (x.carr || 0);
      if (x.carrMax && (!mejor || x.carrMax > mejor.carrMax)) mejor = x;
      if (x.carr && (!punta || x.velMax > punta.velMax)) punta = x;
      if (x.carr) { var si = sitioDe(x.ruta && x.ruta[0]), k = si ? si.nombre : 'otros sitios'; porSitio[k] = (porSitio[k] || 0) + x.carr; }
    });
    var dias = Object.keys(porDia).filter(function (d) { return porDia[d] > 0; }), topD = dias.sort(function (a, b) { return porDia[b] - porDia[a]; })[0];
    var sitios = Object.keys(porSitio).filter(function (k) { return k !== 'otros sitios'; }).sort(function (a, b) { return porSitio[b] - porSitio[a]; }).slice(0, 2);
    if (!seg) return '<div class="crP"><b style="color:' + p.color + '">' + esc(nomC(p)) + '</b><div class="dim">Sin carreras en este periodo.</div></div>';
    return '<div class="crP"><b style="color:' + p.color + '">' + esc(nomC(p)) + '</b>' +
      '<div class="cmp"><div class="cmpR" style="grid-template-columns:1fr auto"><span>🏃 Tiempo corriendo</span><b>' + fmtSeg(seg) + '</b></div>' +
      '<div class="cmpR" style="grid-template-columns:1fr auto"><span>⚡ Carreras</span><b>' + n + (dias.length ? ' en ' + dias.length + (dias.length === 1 ? ' día' : ' días') : '') + '</b></div>' +
      (mejor ? '<div class="cmpR" style="grid-template-columns:1fr auto"><span>🏆 Carrera más larga</span><b>' + fmtSeg(mejor.carrMax) + ' · ' + fechaCorta(mejor.dia) + '</b></div>' : '') +
      (punta ? '<div class="cmpR" style="grid-template-columns:1fr auto"><span>🚀 Velocidad punta</span><b>' + fmt(punta.velMax, 0) + ' km/h · ' + fechaCorta(punta.dia) + '</b></div>' : '') +
      (topD ? '<div class="cmpR" style="grid-template-columns:1fr auto"><span>📅 Día que más corrió</span><b>' + fechaCorta(topD) + ' · ' + fmtSeg(porDia[topD]) + '</b></div>' : '') +
      (sitios.length ? '<div class="cmpR" style="grid-template-columns:1fr auto"><span>📍 Donde más corre</span><b>' + sitios.map(esc).join(', ') + '</b></div>' : '') + '</div></div>';
  }).join('') + '<div class="hpie" style="margin:8px 0 0">Cuenta los ratos seguidos a 15–40 km/h dentro de los paseos (sin el coche). Aproximado: depende de cada cuánto manda posición el collar.</div>';
}
// ---------- Carga y descanso: qué conviene hoy ----------
function pintarCarga() {
  var c = $('carga'); if (!c) return;
  if (TAB !== 'hoy') { $('cargaCard').style.display = 'none'; return; }
  var ayer = iso(sumarDias(HOY, -1)), ante = iso(sumarDias(HOY, -2));
  var filas = D.perros.map(function (p) {
    var kms = [], carrs = [], suenos = [];
    for (var i = 3; i <= 30; i++) { var d = iso(sumarDias(HOY, -i)); kms.push(kmDia(p.id, d)); carrs.push(carrDia(p.id, d)); var sv = saludDia(p.id, d); if (sv && sv.noche != null) suenos.push(sv.noche); }
    var media = kms.reduce(function (a, b) { return a + b; }, 0) / kms.length, mediaC = carrs.reduce(function (a, b) { return a + b; }, 0) / carrs.length;
    var mediaS = suenos.length >= 5 ? suenos.reduce(function (a, b) { return a + b; }, 0) / suenos.length : null;
    var kA = kmDia(p.id, ayer), kB = kmDia(p.id, ante), cA = carrDia(p.id, ayer), sh = saludDia(p.id, iso(HOY)), sA = sh && sh.noche != null ? sh.noche : null;
    var ico, txt, col;
    if (media < 0.3) { ico = '📊'; col = 'var(--sub)'; txt = 'Aún hay pocos datos para comparar.'; }
    else if (kA >= media * 1.6 || (cA >= 180 && cA >= mediaC * 2)) { ico = '🛋️'; col = '#F2B33D'; txt = 'Ayer fue un día fuerte (' + fmt(kA) + ' km' + (cA >= 30 ? ', ' + fmtSeg(cA) + ' corriendo' : '') + '). Hoy mejor un paseo suave.'; }
    else if (mediaS && sA != null && sA < mediaS * 0.8) { ico = '😴'; col = '#8FB8DE'; txt = 'Anoche durmió menos de lo normal (' + fmtMin(sA) + ' frente a ' + fmtMin(Math.round(mediaS)) + '). Paseo tranquilo.'; }
    else if (kA < media * 0.6 && kB < media * 0.6) { ico = '🚀'; col = '#46D483'; txt = 'Lleva dos días flojos. Hoy toca salir más: unos ' + fmt(Math.max(media, objetivoDe(p.id) || 0), 1) + ' km' + (mediaC >= 30 ? ' y que corra un rato suelto' : '') + '.'; }
    else { ico = '✅'; col = '#46D483'; txt = 'Va equilibrado. Paseo normal, unos ' + fmt(media, 1) + ' km.'; }
    return '<div class="cgP"><span class="cgI">' + ico + '</span><div><b style="color:' + p.color + '">' + esc(nomC(p)) + ':</b> <span style="color:' + col + ';font-weight:700">' + txt.charAt(0).toLowerCase() + txt.slice(1) + '</span>' +
      '<em>Ayer ' + fmt(kA) + ' km' + (cA ? ' · ' + fmtSeg(cA) + ' corriendo' : '') + ' · su media ' + fmt(media, 1) + ' km/día' + (sA != null ? ' · anoche durmió ' + fmtMin(sA) : '') + '</em></div></div>';
  }).join('');
  c.innerHTML = filas + '<div class="hpie" style="margin:8px 0 0">Comparado con su último mes. Orientativo: tú los conoces mejor que nadie.</div>';
}
Array.prototype.forEach.call(document.querySelectorAll('#saludSeg button'), function (b) { b.onclick = function () { irTab(b.getAttribute('data-sub')); }; });
(function () { var seg = $('saludSeg'), top = document.querySelector('.cab .top'); if (seg && top && top.parentNode) top.parentNode.insertBefore(seg, top.nextSibling); })();
// ---------- Tarjetas plegables ----------
var PLEG = {}; try { PLEG = JSON.parse(localStorage.getItem('pp_pleg') || '{}') || {}; } catch (e) { PLEG = {}; }
function aplicarPleg() { Array.prototype.forEach.call(document.querySelectorAll('.card[id]'), function (c) { if (c.classList) c.classList.toggle('pleg', !!PLEG[c.id]); }); }
document.addEventListener('click', function (e) {
  var t = e.target; if (!t || !t.closest) return;
  if (t.closest('button,input,select,a,textarea,label,.chips')) return;
  var h = t.closest('.card > h2'); if (!h) return;
  var c = h.parentNode; if (!c || !c.id || c.id === 'mapaCard') return;
  PLEG[c.id] = !PLEG[c.id]; if (!PLEG[c.id]) delete PLEG[c.id];
  try { localStorage.setItem('pp_pleg', JSON.stringify(PLEG)); } catch (er) {}
  c.classList.toggle('pleg', !!PLEG[c.id]);
});
setTimeout(aplicarPleg, 0);
// ---------- ¿Es de noche? (para el mapa del directo) ----------
function esNocheP() {
  var T = D.tiempo, x = T && T.sol ? T.sol.filter(function (q) { return q.d === iso(HOY); })[0] : null, ahora = Date.now();
  if (x && x.sale && x.pone) return ahora < new Date(x.sale).getTime() + 1800000 || ahora > new Date(x.pone).getTime() - 600000;
  var h = new Date().getHours(); return h < 8 || h >= 19;
}
setInterval(function () {
  if (!mapaV || !VIVO || !VIVO.activo || VIVO.capaManual) return;
  var quiero = esNocheP() ? 3 : 0; if (quiero === CAPA_V) return;
  CAPA_V = (quiero + CAPAS_V.length - 1) % CAPAS_V.length; cambiarCapaV(); toast(quiero === 3 ? '🌙 Ha anochecido: mapa oscuro' : '☀️ Ya es de día: mapa claro');
}, 60000);
// ---------- Familia ----------
function familia() {
  var u = D.usr || {}, l = (u.familia || []).slice();
  if (u.yoNombre && l.indexOf(u.yoNombre) < 0) l.unshift(u.yoNombre);
  return l;
}
function paseadorDe(x) {
  var u = D.usr || {}, k = x.perro + '|' + x.inicio, m = (u.paseador || {})[k];
  if (m) return m;
  var ses = (u.sesiones || []).filter(function (s) { return x.inicio < s.fin + 300 && x.fin > s.ini - 300; })[0];
  return ses ? ses.por : null;
}
function asignarPaseador(x, nombre) {
  var u = D.usr = D.usr || {}, pz = Object.assign({}, u.paseador || {});
  // El otro perro, si iba en el mismo paseo, también
  D.paseos.forEach(function (y) { if (y.estado === 'ok' && (y === x || (y.perro !== x.perro && y.inicio < x.fin && y.fin > x.inicio))) pz[y.perro + '|' + y.inicio] = nombre; });
  u.paseador = pz; COLA.push({ tipo: 'usr', cambios: { paseador: pz } });
  toast('👤 Apuntado: lo paseó ' + nombre); var sy = window.scrollY; todo(); window.scrollTo(0, sy);
}
window.ponerUsr = function (u) { if (!u) return 'ok'; D.usr = u; CART = null; AJ = null; var sy = window.scrollY; todo(); if (TAB === 'collares') { pintarAjustes(); pintarFamilia(); } if (TAB === 'cartilla') pintarCartilla(); window.scrollTo(0, sy); return 'ok'; };
var COMP = null;
window.compEstado = function (r) { COMP = r; if (TAB === 'collares') pintarFamilia(); return 'ok'; };
function pintarFamilia() {
  var c = $('familia'); if (!c) return;
  var u = D.usr || {}, fam = (u.familia || []).join(', ');
  var est = !COMP ? 'Sin comprobar todavía' : COMP.ok ? '✅ Conectada · última vez ' + new Date(COMP.t || Date.now()).toTimeString().slice(0, 5) : (COMP.error ? '⚠️ ' + esc(COMP.error) : '⛔ Sin carpeta compartida');
  $('famSub').textContent = COMP && COMP.ok ? 'datos en común' : '';
  c.innerHTML = '<div class="ajObj famF"><label><span>Tu nombre</span><input type="text" id="famYo" placeholder="David, Helenka…" value="' + esc(u.yoNombre || '') + '"><small>en este iPhone</small></label>' +
    '<label><span>Quién los pasea</span><input type="text" id="famLista" placeholder="David, Helenka" value="' + esc(fam) + '"><small>separados por comas</small></label></div>' +
    '<button class="ajGuardar" id="famGuardar">Guardar</button>' +
    '<div class="famBloque"><b>📤 Pasarle la app a otra persona</b><div class="dim">Se abre el archivo para compartirlo (WhatsApp, AirDrop…) y las instrucciones quedan copiadas para pegarlas en el mensaje.</div><button class="emMapa" id="famApp">📤 Compartir la app</button></div>' +
    '<div class="famBloque"><b>🔗 Datos en común</b><div class="dim">Cartilla, notas, gastos, fotos, marcas, rutas, tareas y quién los ha paseado. Estado: ' + est + '</div>' +
    '<ol class="famPasos"><li>En Archivos › iCloud Drive crea una carpeta (por ejemplo «Choco y Moa») y compártela con la otra persona (mantener pulsado › Compartir).</li><li>Cada uno, en Scriptable › Ajustes › <b>Marcadores de archivo</b>, añade esa carpeta con el nombre <b>Perros</b>.</li><li>Pulsa «Sincronizar ahora». Desde entonces se sincroniza solo cada vez que la app se actualiza.</li></ol>' +
    '<button class="emMapa" id="famSinc">🔄 Sincronizar ahora</button></div>' +
    '<button class="emMapa" id="famGuia" style="margin-top:12px">👋 Ver la guía de bienvenida</button>' +
    '<div class="famBloque"><b>🗣 Siri y widget de tareas</b><ol class="famPasos"><li>En Atajos crea un atajo llamado <b>Comida hecha</b> con la acción de Scriptable «Ejecutar script»: PASEOS PERROS, parámetro <b>comida hecha</b> y «Ejecutar en la app» apagado. Di «Oye Siri, comida hecha».</li><li>Otro llamado <b>Han comido</b> con el parámetro <b>¿han comido?</b>: Siri te dice si alguien las ha marcado y quién.</li><li><b>Empezar el paseo con la voz:</b> atajo llamado <b>Empieza el paseo</b> con «Ejecutar script» PASEOS PERROS, parámetro <b>paseo</b> y «Ejecutar en la app» <b>encendido</b>. Di «Oye Siri, empieza el paseo».</li><li><b>Dónde están:</b> atajo llamado <b>Dónde están los perros</b> con el parámetro <b>donde</b> y «Ejecutar en la app» apagado. Siri te dice a cuántos metros y hacia dónde está cada uno.</li><li>Sirve para cualquier tarea: «pastilla hecha», «paseo noche hecho», «tareas».</li><li>Widget: añade un widget de Scriptable (también en la pantalla de bloqueo) con este script y escribe <b>tareas</b> en «Parameter».</li></ol></div>' +
    '<div class="hpie" style="margin:8px 0 0">Los avisos entre vosotros («Helenka ha empezado un paseo») llegan cuando la app del otro se actualiza, así que pueden tardar unos minutos.</div>';
  $('famGuardar').onclick = function () {
    var yo = $('famYo').value.trim(), lista = $('famLista').value.split(',').map(function (x) { return x.trim(); }).filter(Boolean);
    if (yo && lista.indexOf(yo) < 0) lista.unshift(yo);
    D.usr = D.usr || {}; D.usr.yoNombre = yo; D.usr.familia = lista;
    COLA.push({ tipo: 'usr', cambios: { yoNombre: yo, familia: lista } }); toast('✅ Guardado'); pintarFamilia();
  };
  $('famGuia').onclick = function () { abrirGuia(); };
  $('famApp').onclick = function () { COLA.push({ tipo: 'compartirApp' }); toast('📤 Abriendo para compartir… (instrucciones copiadas)'); };
  $('famSinc').onclick = function () { COLA.push({ tipo: 'compSinc' }); toast('🔄 Sincronizando con la carpeta común…'); };
}
// ---------- Tareas del día ----------
var TAREAS_DEF = [
  { id: 'cm', t: '🍖 Comida de la mañana', hora: 10 }, { id: 'cn', t: '🍖 Comida de la noche', hora: 21 },
  { id: 'pm', t: '🚶 Paseo de la mañana', tipo: 'paseo', h0: 5, h1: 13, hora: 12 }, { id: 'pn', t: '🌙 Paseo de la noche', tipo: 'paseo', h0: 18, h1: 24, hora: 22.5 }
];
var TAR_ED = false;
function tareasDef() { var T = (D.usr || {}).tareas; return T && T.defs ? T.defs : TAREAS_DEF; }
function guardarTareas(T) { D.usr = D.usr || {}; D.usr.tareas = T; COLA.push({ tipo: 'usr', cambios: { tareas: T } }); }
function pintarTareas() {
  var c = $('tareas'); if (!c) return;
  if (TAB !== 'hoy') { $('tareasCard').style.display = 'none'; return; }
  var hoy = iso(HOY), T = (D.usr || {}).tareas || {}, hechas = (T.hechas || {})[hoy] || {}, defs = tareasDef(), n = 0;
  var paseoEn = function (d) { return D.paseos.filter(function (x) { var h = new Date(x.inicio * 1000).getHours(); return x.dia === hoy && x.estado === 'ok' && x.km >= 0.3 && h >= (d.h0 || 0) && h < (d.h1 || 24); })[0]; };
  var h = defs.map(function (d, i) {
    var hh = hechas[d.id], auto = !hh && d.tipo === 'paseo' ? paseoEn(d) : null, ok = !!(hh || auto);
    if (ok) n++;
    var quien = hh ? (hh.por ? 'hecho por ' + esc(hh.por) + ' · ' : 'hecho · ') + new Date(hh.t).toTimeString().slice(0, 5) : auto ? 'paseo detectado a las ' + hora(auto.inicio) + (paseadorDe(auto) ? ' · ' + esc(paseadorDe(auto)) : '') : (d.hora != null ? 'aviso a las ' + Math.floor(d.hora) + ':' + ('0' + Math.round((d.hora % 1) * 60)).slice(-2) + ' si nadie la marca' : '');
    return '<div class="tarea' + (ok ? ' ok' : '') + '"><button class="tCheck" data-tar="' + i + '"' + (auto && !hh ? ' disabled' : '') + '>' + (ok ? '✓' : '') + '</button><div><b>' + esc(d.t) + '</b><em>' + quien + '</em></div>' + (TAR_ED ? '<button class="tQuitar" data-tq="' + i + '">✕</button>' : '') + '</div>';
  }).join('');
  if (TAR_ED) h += '<div class="tNueva"><input id="tNom" placeholder="Nueva tarea (💊 Pastilla…)"><input id="tHora" type="number" min="0" max="23" placeholder="Hora"><button id="tAdd">Añadir</button></div>';
  h += '<button class="tEditar" id="tEd">' + (TAR_ED ? 'Hecho' : '✏️ Cambiar tareas') + '</button>';
  c.innerHTML = h; $('tareasSub').textContent = n + ' de ' + defs.length;
  Array.prototype.forEach.call(c.querySelectorAll('[data-tar]'), function (b) {
    b.onclick = function () {
      var d = defs[+b.getAttribute('data-tar')], T2 = JSON.parse(JSON.stringify((D.usr || {}).tareas || {}));
      T2.defs = T2.defs || defs; T2.hechas = T2.hechas || {}; var dd = T2.hechas[hoy] = T2.hechas[hoy] || {};
      if (dd[d.id]) delete dd[d.id]; else dd[d.id] = { por: (D.usr || {}).yoNombre || '', t: Date.now() };
      Object.keys(T2.hechas).forEach(function (k) { if (k < iso(sumarDias(HOY, -14))) delete T2.hechas[k]; });
      guardarTareas(T2); pintarTareas();
    };
  });
  Array.prototype.forEach.call(c.querySelectorAll('[data-tq]'), function (b) { b.onclick = function () { var T2 = JSON.parse(JSON.stringify((D.usr || {}).tareas || {})); T2.defs = defs.slice(); T2.defs.splice(+b.getAttribute('data-tq'), 1); guardarTareas(T2); pintarTareas(); }; });
  if ($('tAdd')) $('tAdd').onclick = function () { var nm = $('tNom').value.trim(); if (!nm) return; var hr = parseFloat($('tHora').value); var T2 = JSON.parse(JSON.stringify((D.usr || {}).tareas || {})); T2.defs = defs.concat([{ id: 't' + Date.now(), t: nm, hora: hr >= 0 && hr < 24 ? hr : null }]); guardarTareas(T2); pintarTareas(); };
  $('tEd').onclick = function () { TAR_ED = !TAR_ED; pintarTareas(); };
}
// ---------- Un día como hoy ----------
function pintarRecuerdo() {
  var c = $('recuerdo'); if (!c) return;
  if (TAB !== 'hoy') { $('recuerdoCard').style.display = 'none'; return; }
  var cand = [];
  for (var a = 1; a <= 5; a++) cand.push([new Date(HOY.getFullYear() - a, HOY.getMonth(), HOY.getDate()), 'Hace ' + (a === 1 ? 'un año' : a + ' años')]);
  cand.push([new Date(HOY.getFullYear(), HOY.getMonth() - 6, HOY.getDate()), 'Hace seis meses'], [new Date(HOY.getFullYear(), HOY.getMonth() - 3, HOY.getDate()), 'Hace tres meses'], [new Date(HOY.getFullYear(), HOY.getMonth() - 1, HOY.getDate()), 'Hace un mes']);
  var elegido = null;
  for (var i = 0; i < cand.length && !elegido; i++) { var d = iso(cand[i][0]); if (D.paseos.some(function (x) { return x.dia === d && x.estado === 'ok'; })) elegido = [d, cand[i][1]]; }
  if (!elegido) { $('recuerdoCard').style.display = 'none'; return; }
  var fotos = []; Object.keys(((D.usr || {}).fotos) || {}).forEach(function (k) { var t = +k.split('|')[2]; if (t && iso(new Date(t * 1000)) === elegido[0]) fotos = fotos.concat(D.usr.fotos[k]); });
  c.innerHTML = '<div class="libroTxt"><b>' + elegido[1] + ' (' + fechaLarga(elegido[0]) + ').</b> ' + esc(textoDia(elegido[0])) + '</div>' +
    (fotos.length ? '<span class="fMinis">' + fotos.slice(0, 5).map(function (f) { return '<img src="' + f.th + '">'; }).join('') + '</span>' : '') +
    '<button class="emMapa" id="recVer" style="margin-top:8px">🗺 Ver ese día</button>';
  $('recVer').onclick = function () { var dias = Math.round((HOY - parse(elegido[0])) / 86400000); ACT = { tipo: 'dia', off: dias }; irTab('paseos'); };
}
// ---------- Quién los saca ----------
function pintarQuien(r) {
  var c = $('quien'); if (!c) return;
  if (S.tipo === 'dia' || TAB === 'hoy' || !familia().length) { $('quienCard').style.display = 'none'; return; }
  var vistos = {}, por = {}, sin = 0;
  paseosEn(r, true, 'todos').forEach(function (x) {
    var k = Math.round(x.inicio / 600); if (vistos[k]) return; vistos[k] = 1;
    var q = paseadorDe(x); if (!q) { sin++; return; }
    var o = por[q] = por[q] || { n: 0, km: 0, t: 0 }; o.n++; o.km += x.km; o.t += tiempoDe(x);
  });
  var tot = Object.keys(por).reduce(function (a, k) { return a + por[k].n; }, 0);
  c.innerHTML = (tot ? Object.keys(por).sort(function (a, b) { return por[b].n - por[a].n; }).map(function (k) {
    var o = por[k], pc = Math.round(o.n / tot * 100);
    return '<div class="qn"><div class="qnT"><b>' + esc(k) + '</b><span>' + o.n + (o.n === 1 ? ' paseo' : ' paseos') + ' · ' + fmt(o.km, 1) + ' km · ' + dur(o.t) + '</span></div><div class="qnB"><i style="width:' + pc + '%"></i></div></div>';
  }).join('') : '<div class="dim">Todavía no hay paseos apuntados a nadie en este periodo.</div>') +
    (sin ? '<div class="hpie" style="margin:8px 0 0">' + sin + (sin === 1 ? ' paseo sin apuntar' : ' paseos sin apuntar') + '. Se apuntan solos a quien tenía el directo puesto; los demás, tocando el paseo en el mapa › «Lo paseó».</div>' : '');
}
// ---------- Vigilancia durante el directo ----------
function vigilarPaseo(d) {
  var ahora = Date.now();
  VIVO.vg = VIVO.vg || { anc: {}, dPrev: {}, atras: {}, peligro: {}, lluvia: 0, asfalto: 0 };
  var G = VIVO.vg;

  // 1) ¿Se ha quedado atrás? Uno quieto, y tú (y el otro) alejándoos
  if (YO && ahora - (YO.t || 0) < 60000) {
    D.perros.forEach(function (p) {
      var u = VIVO.ult[p.id]; if (!u || ahora / 1000 - u.t > 90) return;
      var a = G.anc[p.id];
      if (!a || distM([a.lat, a.lon], [u.lat, u.lon]) > 15) { G.anc[p.id] = { lat: u.lat, lon: u.lon, t: ahora }; return; }
      var quieto = (ahora - a.t) / 1000, dm = distM([YO.lat, YO.lon], [u.lat, u.lon]), prev = G.dPrev[p.id];
      G.dPrev[p.id] = dm;
      var otroAnda = D.perros.some(function (q) { return q.id !== p.id && VIVO.vel[q.id] != null && VIVO.vel[q.id] >= 1.5; });
      if (quieto >= 60 && dm >= 60 && prev != null && dm > prev + 3 && (otroAnda || D.perros.length === 1) && (!G.atras[p.id] || ahora - G.atras[p.id] > 180000)) {
        G.atras[p.id] = ahora; hablar(nomC(p) + ' se ha quedado atrás, a ' + Math.round(dm / 10) * 10 + ' metros'); toast('⚠️ ' + nomC(p) + ' se ha quedado atrás');
      }
    });
    // 2) Zona marcada como peligro cerca
    marcas().forEach(function (m, i) {
      if (m.tipo !== 'peligro' || G.peligro[i]) return;
      var cerca = distM([YO.lat, YO.lon], [m.lat, m.lon]) < 60 || D.perros.some(function (p) { var u = VIVO.ult[p.id]; return u && distM([u.lat, u.lon], [m.lat, m.lon]) < 60; });
      if (cerca) { G.peligro[i] = 1; hablar('Cuidado: zona marcada como peligro aquí cerca'); toast('⚠️ Zona de peligro cerca'); }
    });
  }
  // 3) Lluvia en camino (cada 5 min se mira la hora siguiente)
  if (ahora - (G.tLluvia || 0) > 300000) {
    G.tLluvia = ahora;
    var T = D.tiempo; if (T && T.horas && !G.lluvia) {
      var a0 = new Date(), k0 = iso(a0) + 'T' + ('0' + a0.getHours()).slice(-2), a1 = new Date(ahora + 3600000), k1 = iso(a1) + 'T' + ('0' + a1.getHours()).slice(-2), h0 = null, h1 = null;
      T.horas.forEach(function (x) { if (x.h.slice(0, 13) === k0) h0 = x; if (x.h.slice(0, 13) === k1) h1 = x; });
      if (h1 && h1.lluvia != null && h1.lluvia >= 60 && (!h0 || (h0.lluvia || 0) < 50)) { G.lluvia = 1; hablar('Ojo: es probable que llueva en la próxima hora. Un ' + h1.lluvia + ' por ciento.'); toast('☔ Lluvia probable en la próxima hora (' + h1.lluvia + ' %)'); }
    }
  }
  // 5) Ahorro de batería: si nadie se mueve, GPS más tranquilo y, a los 5 min sin tocar el móvil, la pantalla puede apagarse
  var alguien = D.perros.some(function (p) { var a = (VIVO.act || {})[p.id]; return a && a.est === 'marcha'; }) || (YO && (YO.vel || 0) >= 1.5);
  if (alguien) { G.quieto = 0; ajustarGps(true); if (!WAKE && !document.hidden) pedirPantalla(); }
  else {
    if (!G.quieto) G.quieto = ahora;
    if (WAKE && ahora - G.quieto > 300000 && ahora - ULT_TOQUE > 300000) { try { WAKE.release(); } catch (e) {} WAKE = null; }
  }
  // 4) Asfalto caliente
  if (!G.asfalto && asfaltoCaliente()) { G.asfalto = 1; hablar('Hace calor y sol: el asfalto puede quemarles las almohadillas. Mejor por sombra o tierra.'); }
}
function asfaltoCaliente() {
  var t = horaTiempo(); if (!t) return false;
  var h = new Date().getHours();
  return h >= 11 && h <= 18 && ((t.temp >= 25 && (t.uv || 0) >= 6) || t.sens >= 30);
}
// ---------- Nota por voz ----------
$('vNota').onclick = function () { COLA.push({ tipo: 'dictar' }); toast('🎙 Habla: dicta la nota'); };
window.notaDictada = function (t) {
  t = String(t || '').trim();
  if (!t) { toast('No se ha guardado nada'); return 'ok'; }
  var hoy = iso(HOY), u = D.usr = D.usr || {}, n = Object.assign({}, u.notas || {});
  var quien = null; D.perros.forEach(function (p) { if (normP(t).indexOf(normP(p.nombre)) >= 0) quien = quien ? null : p.id; });
  n[hoy] = (n[hoy] || []).concat([{ perro: quien, t: Date.now(), txt: t }]);
  u.notas = n; COLA.push({ tipo: 'usr', cambios: { notas: n } });
  hablar('Nota guardada'); toast('📝 Nota guardada: ' + t);
  return 'ok';
};
function normP(t) { return String(t || '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, ''); }
// ---------- Saludo de bienvenida ----------
var CHEQ = null;
window.ponerChequeo = function (r) { CHEQ = r; if (TAB === 'hoy') pintarSaludo(); return 'ok'; };
function avisosChequeo() {
  var l = [];
  if (!CHEQ) return l;
  if (CHEQ.errores24 > 0) l.push('🧾 ' + CHEQ.errores24 + (CHEQ.errores24 === 1 ? ' error' : ' errores') + ' en las últimas 24 h (Más › Comprobación de datos)');
  (CHEQ.bat || []).forEach(function (b) { l.push('🔋 ' + esc(b)); });
  if (CHEQ.viejo) l.push('⏳ Los datos son de hace ' + CHEQ.viejo + ': pulsa ↻ para actualizar');
  if (CHEQ.compError) l.push('🔗 La carpeta compartida no responde');
  return l;
}
function pintarSaludo() {
  var c = $('saludo'); if (!c) return;
  if (TAB !== 'hoy') { $('saludoCard').style.display = 'none'; return; }
  var h = new Date().getHours(), u = D.usr || {}, nom = u.yoNombre ? ', ' + esc(u.yoNombre) : '';
  var partes = [(h < 6 ? 'Buenas noches' : h < 13 ? 'Buenos días' : h < 21 ? 'Buenas tardes' : 'Buenas noches') + nom + '.'];
  var hoy = iso(HOY), sue = D.perros.map(function (p) { var v = saludDia(p.id, hoy); return v && v.noche != null ? v.noche : null; });
  if (sue.every(function (v) { return v != null; }) && sue.length) { var m = Math.round(sue.reduce(function (a, b) { return a + b; }, 0) / sue.length); partes.push(nombresJuntos(D.perros.map(nomC)) + (m >= 540 ? ' han dormido bien' : m >= 420 ? ' han dormido regular' : ' han dormido poco') + ' (' + fmtMin(m) + ').'); }
  var km = D.perros.map(function (p) { return kmDia(p.id, hoy); }), tot = km.reduce(function (a, b) { return a + b; }, 0);
  partes.push(tot < 0.2 ? 'Aún no han salido hoy.' : 'Hoy llevan ' + D.perros.map(function (p, i) { return nomC(p) + ' ' + fmt(km[i]) + ' km'; }).join(' y ') + '.');
  var t = horaTiempo();
  if (t) {
    var tmp0 = t.temp != null ? t.temp : t.sens, txt = tmp0 != null ? 'Ahora hace ' + Math.round(tmp0) + '°' : 'Ahora', T = D.tiempo, ll = null;
    if (T && T.horas) { var ahoraK = iso(new Date()) + 'T' + ('0' + new Date().getHours()).slice(-2); T.horas.forEach(function (x) { if (!ll && x.h.slice(0, 13) > ahoraK && x.h.slice(0, 10) === iso(HOY) && (x.lluvia || 0) >= 60) ll = x; }); }
    partes.push(txt + (ll ? ' y es probable que llueva a partir de las ' + ll.h.slice(11, 13) + ':00.' : (t.lluvia || 0) >= 60 ? ' y puede llover ahora.' : ' y no se espera lluvia hoy.'));
  }
  if (asfaltoCaliente()) partes.push('🔥 Ojo con el asfalto: puede quemar las almohadillas.');
  D.perros.forEach(function (p) {
    var nac = cartDe(p.id).nac; if (!nac) return;
    var n0 = parse(nac), prox = new Date(HOY.getFullYear(), n0.getMonth(), n0.getDate()); if (prox < HOY) prox = new Date(HOY.getFullYear() + 1, n0.getMonth(), n0.getDate());
    var dias = Math.round((prox - HOY) / 86400000), anios = prox.getFullYear() - n0.getFullYear();
    if (dias === 0) partes.unshift('🎂 ¡Hoy ' + esc(nomC(p)) + ' cumple ' + anios + (anios === 1 ? ' año' : ' años') + '!');
    else if (dias <= 7) partes.push('🎂 ' + esc(nomC(p)) + ' cumple ' + anios + (anios === 1 ? ' año' : ' años') + ' ' + (dias === 1 ? 'mañana' : 'en ' + dias + ' días') + '.');
  });
  var ch = avisosChequeo();
  c.innerHTML = '<div class="saludoT">' + partes.join(' ') + '</div>' + (ch.length ? '<div class="cheq">' + ch.join('<br>') + '</div>' : '');
}
// ---------- Temporada: procesionaria y garrapatas ----------
function pintarTemporada() {
  var c = $('tempC'); if (!c) return;
  if (TAB !== 'tiempo') { $('tempCard').style.display = 'none'; return; }
  var m = HOY.getMonth(), l = [];
  if (m <= 3) l.push('<div class="tpL">🐛 <b>Temporada de procesionaria</b> (enero a abril). Evita pinares y no les dejes olisquear los bolsones ni las filas de orugas por el suelo. Si se lo acercan a la boca, lávales con agua sin frotar y ve al veterinario enseguida.</div>');
  if (m >= 2 && m <= 9) {
    l.push('<div class="tpL">🕷️ <b>Temporada de garrapatas</b>. Después de un paseo por monte o hierba alta, revísales orejas, cuello, axilas y entre los dedos.</div>');
    l.push(D.perros.map(function (p) {
      var px = proximos(cartDe(p.id)).filter(function (x) { return x.icono === '🪲'; })[0];
      if (!px) return '<div class="tpP"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + ': no tienes apuntada su pipeta o collar antiparasitario. Añádelo en Salud › Cartilla.</div>';
      var dias = Math.round((parse(px.fecha) - HOY) / 86400000);
      return '<div class="tpP"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + ': ' + (dias < 0 ? '<b style="color:#FF7A66">antiparasitario externo vencido hace ' + (-dias) + ' días</b>' : 'antiparasitario externo hasta el ' + fechaLarga(px.fecha) + (dias <= 7 ? ' <b style="color:#F2B33D">(¡ya casi!)</b>' : '')) + '</div>';
    }).join(''));
  }
  if (!l.length) { $('tempCard').style.display = 'none'; return; }
  c.innerHTML = l.join('');
}
// ---------- Mejores horas de la semana ----------
function pintarSemanaHoras() {
  var c = $('semanaC'); if (!c) return;
  var T = D.tiempo;
  if (TAB !== 'tiempo' || !T || !T.horas || T.horas.length < 48) { $('semanaCard').style.display = 'none'; return; }
  var umbral = (((D.usr || {}).avisos || {}).umbralCalor) || 27, dias = {}, ahoraK = iso(new Date()) + 'T' + ('0' + new Date().getHours()).slice(-2);
  T.horas.forEach(function (x) { if (x.h.slice(0, 13) >= ahoraK) (dias[x.h.slice(0, 10)] = dias[x.h.slice(0, 10)] || []).push(x); });
  var filas = Object.keys(dias).sort().slice(0, 7).map(function (d) {
    var sol = (T.sol || []).filter(function (q) { return q.d === d; })[0], h0 = sol ? Math.max(7, +sol.sale.slice(11, 13) + 1) : 8, h1 = sol ? Math.min(22, +sol.pone.slice(11, 13)) : 20;
    var l = dias[d].filter(function (x) { var hh = +x.h.slice(11, 13); return hh >= h0 && hh < h1; }), mejor = null;
    for (var i = 0; i + 1 < l.length; i++) {
      var a = l[i], b = l[i + 1], ll = Math.max(a.lluvia || 0, b.lluvia || 0), se = (a.sens + b.sens) / 2;
      var pts = ll * 1.5 + Math.abs(se - 14) * 3 + (se >= umbral - 2 ? 80 : 0) + ((a.viento || 0) > 35 ? 20 : 0);
      if (!mejor || pts < mejor.pts) mejor = { pts: pts, a: a, ll: ll, se: se };
    }
    var nom = d === iso(HOY) ? 'Hoy' : mayus(parse(d).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }));
    if (!mejor) return '<div class="smF"><b>' + nom + '</b><span class="dim">ya no quedan horas de luz</span></div>';
    var hh = +mejor.a.h.slice(11, 13), ico = mejor.ll >= 50 ? '☔' : mejor.ll >= 25 ? '🌦️' : mejor.se >= umbral - 2 ? '🌡️' : '☀️';
    return '<div class="smF"><b>' + nom + '</b><span>' + ico + ' de ' + hh + ' a ' + (hh + 2) + ' h · ' + Math.round(mejor.se) + '°' + (mejor.ll >= 25 ? ' · lluvia ' + mejor.ll + ' %' : '') + '</span></div>';
  });
  c.innerHTML = filas.join('') + '<div class="hpie" style="margin:6px 0 0">Las 2 horas seguidas más agradables de cada día, entre que amanece y anochece.</div>';
}
// ---------- Vuestro año (estilo «Wrapped») ----------
function pintarWrapCard() {
  var c = $('wrapC'); if (!c) return;
  var m = HOY.getMonth(), anio = m === 0 ? HOY.getFullYear() - 1 : HOY.getFullYear();
  if (TAB !== 'hoy' || (m !== 11 && m !== 0) || !D.paseos.some(function (x) { return x.dia.slice(0, 4) === String(anio); })) { $('wrapCard').style.display = 'none'; return; }
  $('wrapSub').textContent = String(anio);
  c.innerHTML = '<button class="wrapGo" id="wrapGo">Ver el ' + anio + ' de ' + nombresJuntos(D.perros.map(nomC)) + ' ›</button>';
  $('wrapGo').onclick = function () { abrirWrap(anio); };
}
var WR = null;
function datosAnio(anio) {
  var A = String(anio), ok = D.paseos.filter(function (x) { return x.estado === 'ok' && x.dia.slice(0, 4) === A; }), r = { anio: anio, perros: [] };
  D.perros.forEach(function (p) {
    var l = ok.filter(function (x) { return x.perro === p.id; }), km = sumaKm(l), t = sumaT(l);
    var largo = l.reduce(function (m, x) { return !m || x.km > m.km ? x : m; }, null), veloz = l.reduce(function (m, x) { return !m || x.velMax > m.velMax ? x : m; }, null);
    var carr = l.reduce(function (a, x) { return a + (x.carr || 0); }, 0);
    var sd = (D.salud || {})[p.id] || {}, noches = Object.keys(sd).filter(function (d) { return d.slice(0, 4) === A && sd[d] && sd[d].noche != null; }).map(function (d) { return sd[d].noche; });
    r.perros.push({ p: p, km: km, t: t, n: l.length, largo: largo, veloz: veloz, carr: carr, sueno: noches.length ? noches.reduce(function (a, b) { return a + b; }, 0) / noches.length : null });
  });
  var meses = []; for (var i = 0; i < 12; i++) meses.push(0);
  ok.forEach(function (x) { meses[+x.dia.slice(5, 7) - 1] += x.km; });
  r.meses = meses; r.mesTop = meses.indexOf(Math.max.apply(null, meses));
  var dsem = [0, 0, 0, 0, 0, 0, 0], horas = {}; ok.forEach(function (x) { dsem[parse(x.dia).getDay()] += x.km; var h = new Date(x.inicio * 1000).getHours(); horas[h] = (horas[h] || 0) + 1; });
  r.diaTop = ['domingos', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábados'][dsem.indexOf(Math.max.apply(null, dsem))];
  r.horaTop = +Object.keys(horas).sort(function (a, b) { return horas[b] - horas[a]; })[0];
  var sitios = {}; ok.forEach(function (x) { var si = sitioDe(x.ruta && x.ruta[0]); if (si && si.tipo !== 'casa') sitios[si.nombre] = (sitios[si.nombre] || 0) + 1; });
  r.sitios = Object.keys(sitios).sort(function (a, b) { return sitios[b] - sitios[a]; }).slice(0, 3).map(function (k) { return [k, sitios[k]]; });
  var T = territorio(), nuevos = 0; Object.keys(T.nuevas).forEach(function (d) { if (d.slice(0, 4) === A) nuevos += T.nuevas[d]; }); r.nuevos = nuevos * KM_CELDA;
  var por = {}, vistos = {}; ok.forEach(function (x) { var k = Math.round(x.inicio / 600); if (vistos[k]) return; vistos[k] = 1; var q = paseadorDe(x); if (q) por[q] = (por[q] || 0) + 1; }); r.por = por;
  var med = 0; D.perros.forEach(function (p) { var g = medallasDe(p.id); Object.keys(g).forEach(function (k) { if (String(g[k]).slice(0, 4) === A) med++; }); }); r.medallas = med;
  r.dias = Object.keys(ok.reduce(function (o, x) { o[x.dia] = 1; return o; }, {})).length;
  return r;
}
function slidesWrap(R) {
  var nombres = nombresJuntos(D.perros.map(nomC)), tot = R.perros.reduce(function (a, z) { return a + z.km; }, 0), S = [];
  S.push('<div class="wsBig">' + R.anio + '</div><div class="wsT">El año de ' + esc(nombres) + '</div><div class="wsS">Toca para seguir ›</div>');
  S.push('<div class="wsT">Entre los dos habéis andado</div><div class="wsBig">' + fmt(tot, 0) + ' km</div>' + R.perros.map(function (z) { return '<div class="wsL"><span class="wsDot" style="background:' + z.p.color + '"></span>' + esc(nomC(z.p)) + ' · ' + fmt(z.km, 0) + ' km en ' + z.n + (z.n === 1 ? ' paseo' : ' paseos') + '</div>'; }).join('') + '<div class="wsS">Eso son ' + fmt(tot / 42.195, 0) + ' maratones · ' + R.dias + ' días con paseo</div>');
  S.push('<div class="wsT">Vuestro momento favorito</div><div class="wsBig">' + esc(mayus(R.diaTop)) + '</div><div class="wsL">sobre todo a las ' + R.horaTop + ':00</div><div class="wsT" style="margin-top:18px">El mes más activo</div><div class="wsL">' + mayus(MESES_L[R.mesTop]) + ' · ' + fmt(R.meses[R.mesTop], 0) + ' km</div>' +
    '<div class="wsBars">' + R.meses.map(function (v, i) { var mx = Math.max.apply(null, R.meses) || 1; return '<i style="height:' + Math.max(4, v / mx * 100) + '%"' + (i === R.mesTop ? ' class="on"' : '') + '></i>'; }).join('') + '</div>');
  S.push('<div class="wsT">Los récords</div>' + R.perros.map(function (z) { return '<div class="wsC" style="border-color:' + z.p.color + '"><b>' + esc(nomC(z.p)) + '</b>' + (z.largo ? '<span>🥾 Paseo más largo: ' + fmt(z.largo.km, 1) + ' km (' + fechaCorta(z.largo.dia) + ')</span>' : '') + (z.veloz ? '<span>⚡ Velocidad punta: ' + fmt(z.veloz.velMax, 0) + ' km/h</span>' : '') + (z.carr ? '<span>🏃 ' + fmtSeg(z.carr) + ' corriendo sueltos</span>' : '') + '</div>'; }).join(''));
  if (R.sitios.length || R.nuevos > 0.5) S.push('<div class="wsT">Vuestros sitios</div>' + R.sitios.map(function (s2, i) { return '<div class="wsL">' + ['🥇', '🥈', '🥉'][i] + ' ' + esc(s2[0]) + ' · ' + s2[1] + ' paseos</div>'; }).join('') + (R.nuevos > 0.5 ? '<div class="wsS">y descubristeis ' + fmt(R.nuevos, 0) + ' km de caminos nuevos</div>' : ''));
  var conS = R.perros.filter(function (z) { return z.sueno; });
  if (conS.length) S.push('<div class="wsT">Y para recuperar…</div>' + conS.map(function (z) { return '<div class="wsL">😴 <span class="wsDot" style="background:' + z.p.color + '"></span>' + esc(nomC(z.p)) + ' durmió de media ' + fmtMin(Math.round(z.sueno)) + ' cada noche</div>'; }).join(''));
  var ks = Object.keys(R.por);
  if (ks.length) S.push('<div class="wsT">Quién los sacó más</div>' + ks.sort(function (a, b) { return R.por[b] - R.por[a]; }).map(function (k, i) { return '<div class="wsL">' + (i ? '' : '👑 ') + esc(k) + ' · ' + R.por[k] + (R.por[k] === 1 ? ' paseo' : ' paseos') + '</div>'; }).join(''));
  S.push('<div class="wsT">' + (R.medallas ? R.medallas + ' medallas conseguidas' : 'Un año de paseos') + '</div><div class="wsBig">🐾</div><div class="wsL">¡A por el ' + (R.anio + 1) + '!</div><button class="wrapComp" id="wrapComp">📤 Compartir el resumen</button>');
  return S;
}
function abrirWrap(anio) {
  var R = datosAnio(anio); WR = { R: R, S: slidesWrap(R), i: 0 };
  $('wrap').classList.add('on'); pintarWrap();
}
function pintarWrap() {
  if (!WR) return;
  $('wrapBar').innerHTML = WR.S.map(function (_, i) { return '<i' + (i <= WR.i ? ' class="on"' : '') + '></i>'; }).join('');
  $('wrapS').innerHTML = '<div class="wsIn">' + WR.S[WR.i] + '</div>';
  $('wrapS').className = 'wrapS c' + (WR.i % 4);
  if ($('wrapComp')) $('wrapComp').onclick = function (e) {
    e.stopPropagation();
    var R = WR.R, A = String(R.anio), l = D.paseos.filter(function (x) { return x.estado === 'ok' && x.dia.slice(0, 4) === A && x.ruta && x.ruta.length > 1; });
    var paso = Math.max(1, Math.ceil(l.length / 80)), rutas = l.filter(function (_, i) { return i % paso === 0; }).map(function (x) { var r = x.ruta, k = Math.max(1, Math.ceil(r.length / 50)); return { c: PERROS[x.perro].color, p: r.filter(function (_, i) { return i % k === 0; }).concat([r[r.length - 1]]) }; });
    COLA.push({ tipo: 'compartir', color: D.perros[0].color, nombre: 'El año de ' + D.perros.map(nomC).join(' y ') + ' ' + A + '.png', titulo: 'El ' + A + ' de ' + nombresJuntos(D.perros.map(nomC)),
      lineas: R.perros.map(function (z) { return nomC(z.p) + ' ' + fmt(z.km, 0) + ' km'; }).concat([R.dias + ' días de paseo']), rutas: rutas });
    toast('Preparando la imagen…');
  };
}
$('wrapS').onclick = function () { if (!WR) return; if (WR.i < WR.S.length - 1) { WR.i++; pintarWrap(); } };
$('wrapSig').onclick = function () { if (WR && WR.i < WR.S.length - 1) { WR.i++; pintarWrap(); } };
$('wrapAnt').onclick = function () { if (WR && WR.i > 0) { WR.i--; pintarWrap(); } };
$('wrapX').onclick = function () { $('wrap').classList.remove('on'); WR = null; };
var GPA = null;
function graficaPesoAct(pid) {
  var cv = $('pesoActC'); if (!cv || typeof Chart === 'undefined') return;
  var p = PERROS[pid], c = cartDe(pid), lab = [], km = [], peso = [];
  for (var i = 11; i >= 0; i--) {
    var a = new Date(HOY.getFullYear(), HOY.getMonth() - i, 1), b = new Date(HOY.getFullYear(), HOY.getMonth() - i + 1, 0), ia = iso(a), ib = iso(b);
    lab.push(MESES_L[a.getMonth()].slice(0, 3)); km.push(+sumaKm(paseosEn(rangoDe(ia, ib), true, pid)).toFixed(1));
    var ps = (c.peso || []).filter(function (w) { return w.d <= ib; }).sort(function (x, y) { return x.d < y.d ? -1 : 1; }), u = ps[ps.length - 1];
    peso.push(u && u.d >= iso(new Date(a.getFullYear(), a.getMonth() - 2, 1)) ? u.kg : null);
  }
  if (GPA) { try { GPA.destroy(); } catch (e) {} }
  GPA = new Chart(cv, { data: { labels: lab, datasets: [
    { type: 'bar', label: 'km', data: km, backgroundColor: p.color + '88', borderRadius: 5, yAxisID: 'y' },
    { type: 'line', label: 'kg', data: peso, borderColor: '#F2B33D', backgroundColor: '#F2B33D', spanGaps: true, tension: 0.3, pointRadius: 3, yAxisID: 'y1' }] },
    options: { responsive: true, maintainAspectRatio: false, plugins: { legend: { display: false } },
      scales: { x: { grid: { display: false }, ticks: { color: '#8B969E', font: { size: 10 } } }, y: { position: 'left', grid: { color: 'rgba(255,255,255,.06)' }, ticks: { color: '#8B969E', font: { size: 10 } }, title: { display: true, text: 'km', color: '#8B969E' } },
        y1: { position: 'right', grid: { display: false }, ticks: { color: '#F2B33D', font: { size: 10 } }, title: { display: true, text: 'kg', color: '#F2B33D' } } } } });
}
$('repX').onclick = cerrarRepaso;
var LETRA = ''; try { LETRA = localStorage.getItem('pp_letra') || ''; } catch (e) {}
function ponerLetra(t) { LETRA = t || ''; try { localStorage.setItem('pp_letra', LETRA); } catch (e) {} document.body.classList.toggle('letraG', LETRA === 'g'); document.body.classList.toggle('letraMG', LETRA === 'mg'); }
ponerLetra(LETRA);
// ---------- Señal de posición: Tractive no da el número de satélites, pero sí la precisión y con qué se situó ----------
function senal(prec, sensor) {
  var s = String(sensor || '').toUpperCase(), fuente = !s ? '' : /GPS/.test(s) ? 'GPS' : /KNOWN_WIFI/.test(s) ? 'wifi de casa' : /WIFI/.test(s) ? 'wifi' : /GSM|LTE|CELL|NETWORK/.test(s) ? 'red móvil' : s.toLowerCase();
  var nivel = prec == null ? null : prec <= 10 ? [4, 'Excelente', '#46D483'] : prec <= 25 ? [3, 'Buena', '#9BE15D'] : prec <= 60 ? [2, 'Regular', '#F2B33D'] : [1, 'Mala', '#FF7A66'];
  return { nivel: nivel, fuente: fuente, prec: prec };
}
function htmlSenal(prec, sensor, corto) {
  var z = senal(prec, sensor); if (!z.nivel && !z.fuente) return '';
  var barras = '<span class="sgB">' + [1, 2, 3, 4].map(function (i) { return '<i style="height:' + (3 + i * 3) + 'px;' + (z.nivel && i <= z.nivel[0] ? 'background:' + z.nivel[2] : '') + '"></i>'; }).join('') + '</span>';
  return '<span class="sg">' + barras + (z.nivel ? '<b style="color:' + z.nivel[2] + '">' + z.nivel[1] + '</b>' : '') + (corto ? '' : (prec != null ? ' ±' + Math.round(prec) + ' m' : '') + (z.fuente ? ' · ' + z.fuente : '')) + '</span>';
}
// ---------- Últimos avisos ----------
window.ponerHistAvisos = function (l) {
  var c = $('histC'); if (!c) return 'ok';
  l = (l || []).slice().reverse().slice(0, 25);
  c.innerHTML = l.length ? l.map(function (a) { var d = new Date(a.t); return '<div class="hA"><em>' + (iso(d) === iso(HOY) ? 'hoy' : fechaCorta(iso(d))) + ' · ' + ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2) + '</em><b>' + esc(a.titulo || '') + '</b><span>' + esc(a.cuerpo || '') + '</span></div>'; }).join('')
    : '<div class="dim">Todavía no te ha llegado ningún aviso. Se configuran en Ajustes, arriba.</div>';
  return 'ok';
};
// ---------- Comparado con el año pasado ----------
function pintarVsAnio(r) {
  var c = $('vsC'); if (!c) return;
  if (TAB !== 'paseos' || (S.tipo !== 'mes' && S.tipo !== 'anio')) { $('vsCard').style.display = 'none'; return; }
  var menos1 = function (d) { var f = parse(d); return iso(new Date(f.getFullYear() - 1, f.getMonth(), f.getDate())); };
  var ia0 = menos1(r.ia), ib0 = menos1(r.ib), hayAntes = D.paseos.some(function (x) { return x.estado === 'ok' && x.dia >= ia0 && x.dia <= ib0; });
  if (!hayAntes) { c.innerHTML = '<div class="dim">No hay datos del mismo periodo del año pasado para comparar.</div>'; return; }
  // Si el año pasado los datos empiezan a mitad del periodo, se comparan solo las mismas fechas
  var primero = D.paseos.reduce(function (m, x) { return x.estado === 'ok' && (!m || x.dia < m) ? x.dia : m; }, null) || ia0;
  var ini0 = ia0 < primero ? primero : ia0, f0 = parse(ini0), ini1 = iso(new Date(f0.getFullYear() + 1, f0.getMonth(), f0.getDate()));
  var hoyMenos1 = menos1(iso(HOY)), fin0 = ib0 > hoyMenos1 ? hoyMenos1 : ib0, fin1 = r.ib > iso(HOY) ? iso(HOY) : r.ib;
  if (ini0 > fin0 || ini1 > fin1) { c.innerHTML = '<div class="dim">No hay datos de las mismas fechas del año pasado para comparar.</div>'; return; }
  var r0 = rangoDe(ini0, fin0), r1 = rangoDe(ini1, fin1), parcial = ini0 !== ia0 || fin1 !== r.ib;
  var filas = D.perros.filter(function (p) { return S.perro === 'todos' || S.perro === p.id; }).map(function (p) {
    var a = sumaKm(paseosEn(r1, true, p.id)), b = sumaKm(paseosEn(r0, true, p.id)), dif = b > 0.1 ? Math.round((a - b) / b * 100) : null;
    return '<div class="cmpR" style="grid-template-columns:1fr auto auto"><span><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</span><b>' + fmt(a, 0) + ' km</b><em class="vsDif' + (dif == null ? '' : dif >= 0 ? ' up' : ' down') + '">' + (dif == null ? 'nuevo' : (dif >= 0 ? '+' : '') + dif + ' %') + '<small>' + fmt(b, 0) + ' km en ' + parse(ia0).getFullYear() + '</small></em></div>';
  }).join('');
  var barras = '';
  if (S.tipo === 'anio') {
    var y = parse(r.ia).getFullYear(), m1 = [], m0 = [];
    for (var i = 0; i < 12; i++) { var a1 = iso(new Date(y, i, 1)), b1 = iso(new Date(y, i + 1, 0)), a0 = iso(new Date(y - 1, i, 1)), b0 = iso(new Date(y - 1, i + 1, 0)); m1.push(sumaKm(paseosEn(rangoDe(a1, b1), true))); m0.push(sumaKm(paseosEn(rangoDe(a0, b0), true))); }
    var mx = Math.max.apply(null, m1.concat(m0)) || 1;
    barras = '<div class="vsBar">' + m1.map(function (v, i) { return '<div><i class="v0" style="height:' + (m0[i] / mx * 100).toFixed(0) + '%"></i><i class="v1" style="height:' + (v / mx * 100).toFixed(0) + '%"></i><span>' + MESES_L[i].charAt(0).toUpperCase() + '</span></div>'; }).join('') + '</div><div class="hpie" style="margin:6px 0 0"><span class="vsLeg v1"></span>' + y + ' <span class="vsLeg v0"></span>' + (y - 1) + '</div>';
  }
  c.innerHTML = (parcial ? '<div class="hpie" style="margin:0 0 8px">Mismas fechas los dos años: del ' + fechaCorta(ini1) + ' al ' + fechaCorta(fin1) + '.</div>' : '') + '<div class="cmp">' + filas + '</div>' + barras;
}
// ---------- Ruta circular desde donde estás ----------
function rutasDesdeAqui() {
  if (!YO) return [];
  var l = D.paseos.filter(function (x) { return x.estado === 'ok' && x.km >= 0.5 && x.ruta && x.ruta.length > 4 && distM([YO.lat, YO.lon], x.ruta[0]) < 400 && distM(x.ruta[0], x.ruta[x.ruta.length - 1]) < 250; })
    .sort(function (a, b) { return b.inicio - a.inicio; }).slice(0, 150), grupos = [];
  l.forEach(function (x) {
    var g = null;
    for (var i = 0; i < grupos.length && !g; i++) if (esRuta(x, grupos[i].f)) g = grupos[i];
    if (g) g.l.push(x); else grupos.push({ f: { km: x.km, ruta: x.ruta }, l: [x] });
  });
  var med = function (v) { v = v.slice().sort(function (a, b) { return a - b; }); return v[Math.floor(v.length / 2)]; };
  return grupos.map(function (g) { return { nombre: 'Vuelta de ' + fmt(med(g.l.map(function (x) { return x.km; })), 1) + ' km desde aquí', ruta: g.f.ruta, veces: g.l.length, km: med(g.l.map(function (x) { return x.km; })), dura: med(g.l.map(function (x) { return (x.fin - x.inicio) / 60; })), circular: true }; });
}
var RUTA_AQUI = false;
// ---------- Guía de la primera vez ----------
var GUIA = [
  ['🐾', 'Bienvenido a PASEOS PERROS', 'La app de Choco y Moa: sus paseos, su descanso y su salud, con los datos de sus collares Tractive.'],
  ['🧭', 'Seis pestañas', '<b>Hoy</b>: lo del día y las tareas. <b>Actividad</b>: paseos por día, semana, mes o año. <b>Directo</b>: el paseo en vivo. <b>Llamar</b>: luz, pitido y encontrarlos. <b>Salud</b>: descanso y cartilla. <b>Más</b>: collares, familia y ajustes.'],
  ['👤', '¿Quién eres?', 'Escribe tu nombre: así los paseos y las tareas se apuntan a quien los hace.<input id="guiaNom" class="guiaIn" placeholder="Tu nombre">'],
  ['🔗', 'Datos en común', 'Si compartís los perros, en Más › Familia está cómo conectar una carpeta de iCloud: la cartilla, las notas y las tareas se verán en los dos móviles.'],
  ['✅', '¡Listo!', 'Toca el título de cualquier tarjeta para plegarla. Y si algo no va, en Más › Comprobación de datos hay una revisión a fondo de cada collar.']
];
var GI = 0;
function abrirGuia() { GI = 0; $('guia').classList.add('on'); pintarGuia(); }
function pintarGuia() {
  var g = GUIA[GI];
  $('guiaS').innerHTML = '<div class="gIco">' + g[0] + '</div><div class="gTit">' + g[1] + '</div><div class="gTxt">' + g[2] + '</div>';
  $('guiaPts').innerHTML = GUIA.map(function (_, i) { return '<i' + (i === GI ? ' class="on"' : '') + '></i>'; }).join('');
  $('guiaSig').textContent = GI === GUIA.length - 1 ? 'Empezar' : 'Siguiente';
  if ($('guiaNom')) $('guiaNom').value = (D.usr || {}).yoNombre || '';
}
$('guiaSig').onclick = function () {
  if ($('guiaNom')) { var n = $('guiaNom').value.trim(); if (n && n !== (D.usr || {}).yoNombre) { D.usr = D.usr || {}; D.usr.yoNombre = n; var fam = (D.usr.familia || []).slice(); if (fam.indexOf(n) < 0) fam.unshift(n); D.usr.familia = fam; COLA.push({ tipo: 'usr', cambios: { yoNombre: n, familia: fam } }); } }
  if (GI < GUIA.length - 1) { GI++; pintarGuia(); } else { $('guia').classList.remove('on'); try { localStorage.setItem('pp_guia', '1'); } catch (e) {} todo(); }
};
$('guiaSaltar').onclick = function () { $('guia').classList.remove('on'); try { localStorage.setItem('pp_guia', '1'); } catch (e) {} };
setTimeout(function () { var visto = null; try { visto = localStorage.getItem('pp_guia'); } catch (e) {} if (!visto && !(D.usr || {}).yoNombre) abrirGuia(); }, 1500);
// ---------- Temas ----------
function ponerTema(t) { ['bosque', 'lobo', 'atardecer'].forEach(function (k) { document.body.classList.toggle('tema-' + k, t === k); }); }
ponerTema(((D.usr || {}).tema) || '');
try { aplicarObjAuto(); } catch (e) {}

function pintarDiario(r) {
  var c = $('diario');
  if (S.tipo !== 'dia') { c.innerHTML = ''; return; }
  var perros = S.perro === 'todos' ? D.perros : [PERROS[S.perro]], h = '', d0 = parse(r.ia).getTime() / 1000;
  perros.forEach(function (p) {
    var l = lineaDia(p.id, r.ia), tot = {};
    l.forEach(function (s) { tot[s.tipo] = (tot[s.tipo] || 0) + (s.fin - s.ini); });
    h += '<div class="slh"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</div>';
    // barra de las 24 h
    h += '<div class="dbar">' + l.map(function (s) { if (s.tipo === 'coche') return ''; return '<i style="left:' + ((s.ini - d0) / 864).toFixed(2) + '%;width:' + Math.max(0.4, (s.fin - s.ini) / 864).toFixed(2) + '%;background:' + TIPOS_DIA[s.tipo][2] + '"></i>'; }).join('') + '</div><div class="horasL"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span></div>';
    h += '<div class="dtot">' + ['paseo', 'quieto', 'lugar', 'casa', 'noche'].filter(function (k) { return tot[k]; }).map(function (k) { return '<span><i style="background:' + TIPOS_DIA[k][2] + '"></i>' + (k === 'lugar' ? 'En lugares' : (k === 'quieto' ? 'Quietos fuera' : TIPOS_DIA[k][1])) + ' <b>' + dur(tot[k]) + '</b></span>'; }).join('') + '</div>';
    // momentos (lo de más de 10 min), de lo último a lo primero
    h += '<div class="dlist">' + l.slice().reverse().map(function (s, i) {
      if (s.tipo === 'coche') return ''; // v56: lo de coche solo en el desplegable «Coche»
      var tp = TIPOS_DIA[s.tipo], ahora = s.fin >= Date.now() / 1000 - 120;
      var nom = s.tipo === 'paseo' ? 'Paseo · ' + fmt(s.km, 2) + ' km' : s.tipo === 'coche' ? 'En coche' + (s.km ? ' · ' + fmt(s.km, 1) + ' km' : '') : (s.sitio ? (s.tipo === 'casa' ? 'En casa' : esc(s.sitio)) : (s.tipo === 'noche' ? 'Durmiendo / noche' : 'Quietos'));
      return '<button class="dmom" data-i="' + (l.length - 1 - i) + '" data-p="' + p.id + '"><span class="dico" style="background:color-mix(in srgb,' + tp[2] + ' 18%,transparent)">' + tp[0] + '</span><div><b>' + nom + (ahora && s.tipo !== 'paseo' && s.tipo !== 'coche' ? ' <em class="dnow">ahora</em>' : '') + '</b><span>' + hora(s.ini) + '–' + (ahora ? 'ahora' : hora(s.fin)) + ' · ' + dur(s.fin - s.ini) + (s.tipo === 'quieto' && !s.sitio && s.ll ? ' · buscando el sitio…' : '') + '</span>' + miniaturas(claveMom(p.id, s)) + '</div><span class="fAdd" data-foto="' + claveMom(p.id, s) + '">📷</span></button>';
    }).join('') + '</div>';
  });
  $('diaSub').textContent = 'sin directo';
  h = '<div class="libroTxt">📖 ' + esc(textoDia(r.ia)) + '</div>' + h;
  c.innerHTML = h + '<div class="pie" style="text-align:left;margin-top:8px">Sale de las posiciones que mandan los collares aunque no actives el directo. Los ratos quietos de más de 10 min se apuntan con el sitio (el iPhone busca qué hay allí: un bar, una calle…).</div>';
  Array.prototype.forEach.call(c.querySelectorAll('[data-foto]'), function (b) { b.onclick = function (e) { e.stopPropagation(); pedirFoto(b.getAttribute('data-foto')); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ver]'), function (b) { b.onclick = function (e) { e.stopPropagation(); verFoto(b.getAttribute('data-clave'), b.getAttribute('data-ver')); }; });
  Array.prototype.forEach.call(c.querySelectorAll('.dmom'), function (b) {
    b.onclick = function () {
      var s = lineaDia(b.getAttribute('data-p'), r.ia)[+b.getAttribute('data-i')];
      if (!s) return;
      if (s.x) { seleccionar(s.x); return; }
      if (s.ll && mapa) { mapaGrande(true); setTimeout(function () { mapa.setView(s.ll, 17); L.popup({ className: 'popPaseo' }).setLatLng(s.ll).setContent('<div class="popP"><b>' + (s.sitio ? esc(s.sitio) : 'Quietos aquí') + '</b><div>' + hora(s.ini) + '–' + hora(s.fin) + ' · ' + dur(s.fin - s.ini) + '</div></div>').openOn(mapa); }, 250); }
    };
  });
}

function pintarAhora() {
  if (!AHORA) return;
  var sub = AHORA.t ? 'actualizado ' + haceTxt(AHORA.t / 1000) : '';
  $('ahoraSub').textContent = sub; $('ahoraSub2').textContent = sub;
  var h = '';
  D.perros.forEach(function (p) {
    var x = (AHORA.collares || []).filter(function (q) { return q.id === p.id; })[0];
    if (!x) return;
    var e = estadoCollar(x);
    h += '<button class="fila" data-p="' + p.id + '"><div class="av2" style="background:color-mix(in srgb,' + p.color + ' 16%,transparent);color:' + p.color + '"><i style="background:' + p.color + '"></i></div>' +
      '<div class="m"><b>' + p.nombre + bateria(x) + '</b><span>' + (x.ahorro ? 'En casa (zona de ahorro wifi, sin GPS)' + (x.pos ? ' · último GPS ' + haceTxt(x.pos.t) : '') : x.pos ? 'Última posición ' + haceTxt(x.pos.t) + (YO ? ' · ' + aTi(x.pos.lat, x.pos.lon) + ' de ti' : '') : 'Sin posición') + (!x.ahorro && e.ult && x.pos && Math.abs(e.ult - x.pos.t) > 300 ? ' · señal ' + haceTxt(e.ult) : '') + '</span>' + (x.pos ? '<span class="cSen">Precisión de la última posición: ' + htmlSenal(x.pos.prec, x.pos.sensor) + '</span>' : '') + '</div>' +
      '<span class="est ' + e.cls + '">' + e.txt + '</span></button>' +
      (function () { var l = lineaDia(p.id, iso(HOY)), u = l[l.length - 1]; if (!u || u.tipo === 'paseo' || u.tipo === 'coche' || Date.now() / 1000 - u.fin > 300) return ''; return '<div class="cnota" style="color:var(--sub)">' + TIPOS_DIA[u.tipo][0] + ' ' + (u.tipo === 'casa' ? 'En casa' : 'Quietos') + ' desde las ' + hora(u.ini) + ' (' + dur(u.fin - u.ini) + ')' + (u.sitio && u.tipo !== 'casa' ? ' · ' + esc(u.sitio) : '') + '</div>'; })() +
      botonesCollar(p.id);
  });
  ['ahora', 'ahora2'].forEach(function (id) {
    var c = $(id);
    c.innerHTML = h || '<div class="dim">Tractive no ha devuelto el estado de los collares.</div>';
    Array.prototype.forEach.call(c.querySelectorAll('.fila'), function (b) {
      b.onclick = function () {
        var x = (AHORA.collares || []).filter(function (q) { return q.id === b.getAttribute('data-p'); })[0];
        if (!x || !x.pos) return;
        S.tipo = 'dia'; S.off = 0; S.pila = []; todo(); irRecorridos();
        if (mapa) setTimeout(function () { mapa.setView([x.pos.lat, x.pos.lon], 17); }, 200);
      };
    });
  });
}
function posAhora() {
  var l = [];
  if (AHORA) (AHORA.collares || []).forEach(function (x) { if (x.pos) l.push([x.pos.lat, x.pos.lon]); });
    if (YO) l.push([YO.lat, YO.lon]);
  return l;
}
function pintarMarcadores() {
  if (!capaAhora) return;
  capaAhora.clearLayers();
  if (!(S.tipo === 'dia' && S.off === 0)) return;
  if (AHORA) (AHORA.collares || []).forEach(function (x) {
    var p = PERROS[x.id]; if (!p || !x.pos) return;
    var ic = L.divIcon({ className: '', html: '<div class="perroPin" style="background:' + p.color + ';color:' + p.color + '"></div>', iconSize: [22, 22], iconAnchor: [11, 11] });
    L.marker([x.pos.lat, x.pos.lon], { icon: ic }).bindTooltip(p.nombre + (x.ahorro ? ' · en casa (zona de ahorro)' : ' · ' + haceTxt(x.pos.t)), x.ahorro ? { permanent: true, direction: 'top', offset: [0, -12], className: 'lugTip' } : {}).addTo(capaAhora);
  });
  if (YO) L.marker([YO.lat, YO.lon], { icon: L.divIcon({ className: '', html: '<div class="yoDot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }) }).bindTooltip('Tú').addTo(capaAhora);
}
function ultimaConocida() {
  if (!VIVO || !AHORA) return;
  (AHORA.collares || []).forEach(function (x) {
    if (!x.pos) return;
    var u = VIVO.ult[x.id];
    if (!u || x.pos.t > u.t) VIVO.ult[x.id] = { id: x.id, lat: x.pos.lat, lon: x.pos.lon, t: x.pos.t, alt: u ? u.alt : null };
  });
}
// ---------- tocar un perro (o los dos) = ir al mapa con lo suyo ----------
// Última posición conocida de un perro hasta un día: la de ahora (Tractive) o el final de su último recorrido
function ultimaPosPerro(id, hastaDia) {
  var hoy = iso(HOY);
  if (hastaDia >= hoy && AHORA) {
    var x = (AHORA.collares || []).filter(function (q) { return q.id === id; })[0];
    if (x && x.pos) return { ll: [x.pos.lat, x.pos.lon], txt: x.ahorro ? 'en casa (zona de ahorro)' : 'ahora: ' + haceTxt(x.pos.t) };
  }
  for (var i = D.paseos.length - 1; i >= 0; i--) {
    var p = D.paseos[i];
    if (p.perro === id && p.dia <= hastaDia && p.ruta && p.ruta.length) return { ll: p.ruta[p.ruta.length - 1], txt: 'última posición ' + fechaCorta(p.dia) + ' ' + hora(p.fin) };
  }
  return null;
}
function irMapaPerro(id) {
  if (id !== 'todos' && !PERROS[id]) return;
  S.perro = id; todo();
  if (TAB === 'paseos') return; // en Actividad los botones de perro solo filtran
  irRecorridos();
  toast(id === 'todos' ? 'Los dos · en el mapa' : PERROS[id].nombre + ' · en el mapa');
}
document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-mapa]') : null;
  if (b) irMapaPerro(b.getAttribute('data-mapa'));
});

// ---------- luz y sonido del collar ----------
var CMD = {};
function botonesCollar(id) {
  var c = CMD[id] || {};
  return '<div class="acc"><button class="cbtn' + (c.led ? ' on' : '') + '" data-cmd="led" data-id="' + id + '">💡 ' + (c.led ? 'Apagar luz' : 'Luz') + '</button>' +
    '<button class="cbtn' + (c.buzzer ? ' on' : '') + '" data-cmd="buzzer" data-id="' + id + '">🔔 ' + (c.buzzer ? 'Parar pitido' : 'Pitido') + '</button></div>' +
    (function () { var x = AHORA ? (AHORA.collares || []).filter(function (q) { return q.id === id; })[0] : null; return x && x.ahorro ? '<div class="cnota">En la zona de ahorro (wifi de casa) la luz y el sonido solo van por Bluetooth, desde la app de Tractive</div>' : ''; })();
}
function pintarCtrl() {
  $('ctrl').innerHTML = D.perros.map(function (p) {
    return '<div class="ct" style="--c:' + p.color + '"><div class="n" data-mapa="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '<span style="margin-left:auto;color:var(--dim)">›</span></div>' + botonesCollar(p.id) + '</div>';
  }).join('');
}
window.luzAutoOn = function () { D.perros.forEach(function (p) { CMD[p.id] = CMD[p.id] || {}; CMD[p.id].led = true; }); repintarCmd(); toast('🌙 Ha anochecido: luces de los collares encendidas'); return 'ok'; };
// ---------- Emergencias y cerca de ti ----------
var CERCA = null, capaCerca = null;
function abrirUrl(u) { COLA.push({ tipo: 'abrir', url: u }); }
// v58: «Llévame» abre la navegación del coche (Google Maps, Apple Maps o Waze) hasta la última posición del collar
var NAVS = [
  { k: 'google', n: 'Google Maps', i: '🗺', u: function (la, lo) { return 'comgooglemaps://?daddr=' + la + ',' + lo + '&directionsmode=driving'; } },
  { k: 'apple', n: 'Mapas de Apple', i: '🍎', u: function (la, lo) { return 'maps://?daddr=' + la + ',' + lo + '&dirflg=d'; } },
  { k: 'waze', n: 'Waze', i: '🚙', u: function (la, lo) { return 'waze://?ll=' + la + ',' + lo + '&navigate=yes'; } },
  { k: 'pie', n: 'A pie (Mapas de Apple)', i: '🚶', u: function (la, lo) { return 'maps://?daddr=' + la + ',' + lo + '&dirflg=w'; } }
];
function elegirNavegador(la, lo, nom, t, desdeSeguir, app) {
  var ult = app || ((D.usr || {}).navApp) || 'google', l = NAVS.slice().sort(function (a, b) { return (b.k === ult) - (a.k === ult); });
  var idP = null; for (var k in PERROS) if (nomC(PERROS[k]) === nom) idP = k;
  var hace = t ? Math.round((Date.now() / 1000 - t) / 60) : null;
  var w = document.getElementById('navSel'); if (w) w.remove();
  w = document.createElement('div'); w.id = 'navSel';
  w.innerHTML = '<div class="navFondo"></div><div class="navHoja"><div class="navAsa"></div><h3>🧭 Ir hasta ' + esc(nom) + '</h3><p>' + (hace == null ? 'Última posición del collar' : (hace < 2 ? 'Posición de ahora mismo' : 'Posición de hace ' + (hace < 60 ? hace + ' min' : Math.round(hace / 60) + ' h'))) + ' · navegación guiada como en el coche</p>'
    + (!desdeSeguir && idP ? '<button data-sg="1" class="navSg"><span>🎯</span>Ir a por él aquí<em>en directo en la app</em></button>' : '')
    + l.map(function (n) { return '<button data-k="' + n.k + '"><span>' + n.i + '</span>' + n.n + (n.k === ult ? '<em>La última que usaste</em>' : '') + '</button>'; }).join('')
    + '<button class="navNo">Cancelar</button></div>';
  document.body.appendChild(w);
  setTimeout(function () { w.classList.add('on'); }, 10);
  var cerrar = function () { w.classList.remove('on'); setTimeout(function () { w.remove(); }, 250); };
  w.querySelector('.navFondo').onclick = cerrar; w.querySelector('.navNo').onclick = cerrar;
  var bSg = w.querySelector('[data-sg]'); if (bSg) bSg.onclick = function () { cerrar(); abrirSeguir(idP, la, lo, t); };
  Array.prototype.forEach.call(w.querySelectorAll('[data-k]'), function (b) { b.onclick = function () {
    var n = NAVS.filter(function (z) { return z.k === b.getAttribute('data-k'); })[0];
    D.usr = D.usr || {}; D.usr.navApp = n.k; COLA.push({ tipo: 'usr', cambios: { navApp: n.k } });
    abrirUrl(n.u((+la).toFixed(6), (+lo).toFixed(6))); cerrar();
    // v66: al irte a Google Maps (u otra), la app sigue vigilando al perro y te avisa si se mueve más de 200 m
    if (!SG && idP) abrirSeguir(idP, la, lo, t);
    if (SG) { SG.dest = [+la, +lo]; SG.app = n.k; COLA.push({ tipo: 'seguirDest', lat: +la, lon: +lo, app: n.k }); var a = $('sgAviso'); if (a) a.classList.remove('on'); }
    toast('Abriendo ' + n.n + '…');
  }; });
}

function posicionAhora() {
  if (YO && YO.lat != null) return [YO.lat, YO.lon];
  var c = AHORA && (AHORA.collares || []).filter(function (q) { return q.pos; })[0];
  if (c) return [c.pos.lat, c.pos.lon];
  var casa = LUG.filter(function (l) { return l.tipo === 'casa'; })[0];
  return casa ? [casa.lat, casa.lon] : null;
}
function pedirCerca(que) {
  var ll = posicionAhora();
  if (!ll) { toast('Aún no sé dónde estás. Espera unos segundos y vuelve a probar'); return; }
  $('cercaLista').innerHTML = '<div class="dim" style="padding:10px 0">Buscando ' + (que === 'vet' ? 'veterinarios' : 'fuentes y parques') + ' cerca…</div>';
  COLA.push({ tipo: 'cerca', que: que, lat: ll[0], lon: ll[1] });
}
window.ponerCerca = function (r) {
  if (VIVO && VIVO.aguaPend && r && r.que === 'agua') return aguaHablada(r);
  var c = $('cercaLista');
  if (r.error) { c.innerHTML = '<div class="dim" style="padding:10px 0">' + esc(r.error) + '</div>'; return 'ok'; }
  CERCA = r;
  if (!r.lista.length) { c.innerHTML = '<div class="dim" style="padding:10px 0">No he encontrado nada cerca en OpenStreetMap.</div>'; return 'ok'; }
  var ico2 = { vet: '🏥', agua: '💧', perros: '🐕', parque: '🌳' };
  c.innerHTML = '<button class="emMapa" id="emVerMapa">🗺️ Verlos en el mapa</button>' + r.lista.map(function (x, i) {
    return '<div class="emItem"><span>' + ico2[x.tipo] + '</span><div><b>' + esc(x.nombre) + (x.urg ? ' <em class="dnow" style="background:#FF7A66;color:#fff">urgencias</em>' : '') + '</b><em>' + (x.dist < 1000 ? x.dist + ' m' : fmt(x.dist / 1000) + ' km') + (x.horario ? ' · ' + esc(x.horario.replace('24/7', 'abierto 24 h')) : '') + '</em></div>' +
      (x.tel ? '<button data-tel="' + i + '">📞</button>' : '') + '<button data-ir="' + i + '">➜</button></div>';
  }).join('') + '<div class="hpie" style="margin:8px 0 0">Datos de OpenStreetMap: pueden faltar sitios o no estar al día. ' + (r.que === 'vet' ? 'Llama antes de ir para confirmar que atienden urgencias.' : '') + '</div>';
  Array.prototype.forEach.call(c.querySelectorAll('[data-tel]'), function (b) { b.onclick = function () { abrirUrl('tel:' + r.lista[+b.getAttribute('data-tel')].tel.replace(/[^\d+]/g, '')); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ir]'), function (b) { b.onclick = function () { var x = r.lista[+b.getAttribute('data-ir')]; abrirUrl('https://maps.apple.com/?daddr=' + x.lat + ',' + x.lon + '&dirflg=' + (x.dist > 2500 ? 'd' : 'w')); }; });
  $('emVerMapa').onclick = function () { verCercaEnMapa(); };
  return 'ok';
};
function verCercaEnMapa() {
  if (!CERCA || !mapa) return;
  irTab('paseos'); S.tipo = 'dia'; S.off = 0; todo();
  if (!capaCerca) capaCerca = L.layerGroup().addTo(mapa);
  capaCerca.clearLayers();
  var col = { vet: '#FF5B4D', agua: '#3B82F6', perros: '#46D483', parque: '#2BB3A3' }, ll = [];
  CERCA.lista.forEach(function (x) {
    L.circleMarker([x.lat, x.lon], { radius: 8, color: '#fff', weight: 2, fillColor: col[x.tipo], fillOpacity: 1 }).bindTooltip(x.nombre).addTo(capaCerca);
    ll.push([x.lat, x.lon]);
  });
  var yo = posicionAhora(); if (yo) ll.push(yo);
  mapaGrande(true);
  setTimeout(function () { if (ll.length) mapa.fitBounds(ll, { padding: [70, 40], maxZoom: 16 }); }, 300);
}
function pintarEmergencias(elegir) {
  $('emPerros').innerHTML = elegir ? '<div class="dim" style="margin:10px 0 6px">¿Cuál se ha perdido?</div><div class="chips infChips">' + D.perros.map(function (p) { return '<button class="chip" style="--c:' + p.color + '" data-perdido="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</button>'; }).join('') + '</div>' : '';
  Array.prototype.forEach.call($('emPerros').querySelectorAll('[data-perdido]'), function (b) { b.onclick = function () { perroPerdido(b.getAttribute('data-perdido')); }; });
}
function perroPerdido(pid) {
  pintarEmergencias(false);
  var p = PERROS[pid];
  // 1) Directo para seguirlo; 2) cartel en PDF para compartir
  if (!VIVO) { try { abrirVivo(); } catch (e) {} }
  PDF_PEND = { nombre: 'Cartel ' + p.nombre + ' perdido.pdf', cartel: pid };
  window.PDF_MAPA = null;
  $('pdfPasos').innerHTML = '';
  pdfPaso('Directo activado para seguir a ' + p.nombre + '. Haciendo el cartel…');
  COLA.push({ tipo: 'pdf', rutas: [] });
}
$('emPerdido').onclick = function () { pintarEmergencias(true); };
$('emVet').onclick = function () { pedirCerca('vet'); };
$('emSitios').onclick = function () { pedirCerca('sitios'); };
function repintarCmd() { pintarCtrl(); if (AHORA) pintarAhora(); if (VIVO) pintarVivo(); else if (TAB === 'directo') pintarDirInicio(); if (TAB === 'llamar') pintarLuz(); }
// ---------- Pestaña Luz y pitido: botones grandes, un toque ----------
var HEAD_TEL = null, LL_ESC = false, tLlamar = null;
function pintarLuz() {
  var c = $('tabLuz'); if (!c) return;
  var col = (AHORA && AHORA.collares) || [], av = ((D.usr || {}).avisos) || {};
  var todosLuz = D.perros.every(function (p) { return (CMD[p.id] || {}).led; }), todosPit = D.perros.every(function (p) { return (CMD[p.id] || {}).buzzer; });
  var h = LL_ESC
    ? '<div class="llEsc on"><b>🚨 ¿Cuál se ha escapado?</b><div class="llEscB">' + D.perros.map(function (p) { return '<button data-esc="' + p.id + '" style="--c:' + p.color + '"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</button>'; }).join('') + '<button data-esc="todos">Los dos</button></div><button class="llEscNo" id="llEscNo">Cancelar</button></div>'
    : '<button class="llEsc" id="llEsc">🚨 ¡Se ha escapado!<small>Luz y pitido, directo para seguirlo y cartel listo</small></button>';
  h += D.perros.map(function (p) {
    var cm = CMD[p.id] || {}, x = col.filter(function (q) { return q.id === p.id; })[0] || {}, pos = x.pos;
    var dist = pos && YO ? distM([YO.lat, YO.lon], [pos.lat, pos.lon]) : null, rb = pos && YO ? rumboEntre([YO.lat, YO.lon], [pos.lat, pos.lon]) : null;
    var hace = pos ? Math.round((Date.now() / 1000 - pos.t) / 60) : null;
    var giro = rb == null ? 0 : (HEAD_TEL != null ? rb - HEAD_TEL : rb);
    return '<div class="card lzP" style="--c:' + p.color + '"><h2><span><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</span><span class="sub">' + (x.bateria != null ? '🔋 ' + x.bateria + ' %' : '') + (x.ahorro ? ' · en casa' : '') + '</span></h2>' +
      '<div class="llDir"><span class="llFle" data-rb="' + (rb == null ? '' : rb) + '" style="transform:rotate(' + Math.round(giro) + 'deg);' + (rb == null ? 'opacity:.25' : '') + '">▲</span><div>' +
      (dist != null ? '<b>' + (dist < 1000 ? Math.round(dist / 5) * 5 + ' m' : fmt(dist / 1000, 1) + ' km') + '</b><em>' + (HEAD_TEL != null ? 'La flecha apunta hacia ' + esc(nomC(p)) + ' desde donde miras' : 'Hacia el ' + PUNTOS_C[Math.round(rb / 45) % 8] + ' (gira el móvil para afinar la flecha)') + '</em>'
        : '<b class="llSin">' + (pos ? 'Sin tu ubicación' : 'Sin posición') + '</b><em>' + (YO ? '' : 'Activa la ubicación del iPhone para ver la distancia') + '</em>') +
      (hace != null ? '<em>Posición del collar ' + (hace < 2 ? 'de ahora mismo' : 'de hace ' + (hace < 60 ? hace + ' min' : Math.round(hace / 60) + ' h')) + '</em>' : '') + (pos ? '<em>Señal: ' + htmlSenal(pos.prec, pos.sensor) + '</em>' : '') + '</div></div>' +
      '<div class="lzFila3"><button class="lzB' + (cm.led ? ' on' : '') + '" data-cmd="led" data-id="' + p.id + '"><span>💡</span>' + (cm.led ? 'Apagar' : 'Luz') + '</button>' +
      '<button class="lzB pit' + (cm.buzzer ? ' on' : '') + '" data-cmd="buzzer" data-id="' + p.id + '"><span>🔔</span>' + (cm.buzzer ? 'Parar' : 'Pitido') + '</button>' +
      '<button class="lnzB" data-ir="' + p.id + '"' + (pos ? '' : ' disabled') + '><span>🧭</span>Llévame</button></div>' +
      (pos ? '<button class="llEnv" data-env="' + p.id + '">📍 Enviar su ubicación a alguien</button>' : '') + '</div>';
  }).join('');
  h += '<div class="lzTodos"><button class="lzB' + (todosLuz ? ' on' : '') + '" data-todos="led"><span>💡</span>' + (todosLuz ? 'Apagar luces' : 'Luz a los dos') + '</button>' +
    '<button class="lzB pit' + (todosPit ? ' on' : '') + '" data-todos="buzzer"><span>🔔</span>' + (todosPit ? 'Parar pitidos' : 'Pitido a los dos') + '</button></div>';
  h += '<div class="card">' +
    '' +
    '<div class="hpie" style="margin:8px 0 0">La posición se actualiza cada minuto mientras estás en esta pestaña. En la zona de ahorro de casa el collar tarda más en responder.</div>' +
    '<div class="hpie" style="margin:6px 0 0">👤 <b>Si alguien se queda con ellos:</b> «Enviar su ubicación» manda dónde está ahora. Para que lo siga en tiempo real, en la app de Tractive: mapa › desliza hacia arriba › Compartir ubicación › enlace de seguimiento.</div></div>';
  c.innerHTML = h;
  Array.prototype.forEach.call(c.querySelectorAll('[data-todos]'), function (b) {
    b.onclick = function (e) {
      e.stopPropagation();
      var k = b.getAttribute('data-todos'), on = !D.perros.every(function (p) { return (CMD[p.id] || {})[k]; });
      D.perros.forEach(function (p) { var cm = CMD[p.id] = CMD[p.id] || {}; if (!!cm[k] !== on) { cm[k] = on; COLA.push({ tipo: 'cmd', id: p.id, cmd: k, on: on }); } });
      toast(k === 'led' ? (on ? '💡 Encendiendo las luces…' : 'Apagando las luces…') : (on ? '🔔 Haciendo sonar los collares…' : 'Parando los pitidos…'));
      repintarCmd();
    };
  });
  Array.prototype.forEach.call(c.querySelectorAll('[data-ir]'), function (b) { b.onclick = function () { var x = col.filter(function (q) { return q.id === b.getAttribute('data-ir'); })[0]; if (x && x.pos) elegirNavegador(x.pos.lat, x.pos.lon, PERROS[x.id] ? nomC(PERROS[x.id]) : 'el perro', x.pos.t); }; });
  Array.prototype.forEach.call(c.querySelectorAll('[data-env]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-env'), x = col.filter(function (q) { return q.id === id; })[0]; if (!x || !x.pos) return; var p = PERROS[id];
    COLA.push({ tipo: 'compartirTexto', txt: '🐾 ' + nomC(p) + ' está aquí (posición de las ' + hora(x.pos.t) + '): https://maps.apple.com/?ll=' + x.pos.lat.toFixed(5) + ',' + x.pos.lon.toFixed(5) + '&q=' + encodeURIComponent(nomC(p)) + '\n\nPara seguirlo en tiempo real te mando también el enlace de Tractive.' }); toast('📍 Ubicación lista para enviar'); }; });
  if ($('llEsc')) $('llEsc').onclick = function () { LL_ESC = true; pintarLuz(); };
  if ($('llEscNo')) $('llEscNo').onclick = function () { LL_ESC = false; pintarLuz(); };
  Array.prototype.forEach.call(c.querySelectorAll('[data-esc]'), function (b) { b.onclick = function () { LL_ESC = false; seHaEscapado(b.getAttribute('data-esc')); }; });
  clearInterval(tLlamar); tLlamar = setInterval(function () { if (TAB === 'llamar') COLA.push({ tipo: 'ahora' }); else clearInterval(tLlamar); }, 60000);
}
// Solo giran las flechas al mover el móvil (sin repintar todo)
function girarFlechas() {
  if (TAB !== 'llamar' || HEAD_TEL == null) return;
  Array.prototype.forEach.call(document.querySelectorAll('.llFle'), function (f) { var rb = f.getAttribute('data-rb'); if (rb !== '' && rb != null) f.style.transform = 'rotate(' + Math.round(+rb - HEAD_TEL) + 'deg)'; });
}
function seHaEscapado(cual) {
  var ids = cual === 'todos' ? D.perros.map(function (p) { return p.id; }) : [cual];
  ids.forEach(function (id) { var cm = CMD[id] = CMD[id] || {}; ['led', 'buzzer'].forEach(function (k) { if (!cm[k]) { cm[k] = true; COLA.push({ tipo: 'cmd', id: id, cmd: k, on: true }); } }); });
  hablar('Modo búsqueda. Luz y pitido encendidos.');
  if (cual !== 'todos') { irTab('collares'); perroPerdido(cual); }
  else { irTab('directo'); if (!VIVO) abrirVivo(); }
  toast('🚨 Luz y pitido encendidos · directo en marcha');
}
document.addEventListener('click', function (e) {
  var b = e.target.closest ? e.target.closest('[data-cmd]') : null;
  if (!b) return;
  e.stopPropagation();
  var id = b.getAttribute('data-id'), k = b.getAttribute('data-cmd'), c = CMD[id] = CMD[id] || {};
  c[k] = !c[k];
  COLA.push({ tipo: 'cmd', id: id, cmd: k, on: c[k] });
  var n = PERROS[id] ? PERROS[id].nombre : '';
  toast(k === 'led' ? (c[k] ? '💡 Encendiendo la luz de ' + n + '…' : 'Apagando la luz de ' + n + '…') : (c[k] ? '🔔 Haciendo sonar el collar de ' + n + '…' : 'Parando el sonido de ' + n + '…'));
  repintarCmd();
});
window.cmdRes = function (r) {
  var id = r[0], k = r[1], ok = r[2], c = CMD[id] = CMD[id] || {};
  if (ok) { toast(r[3] || (k === 'led' ? (c[k] ? '💡 Luz encendida' : 'Luz apagada') : (c[k] ? '🔔 Pitando' : 'Pitido parado'))); return; }
  c[k] = !c[k]; toast(r[3]); repintarCmd();
};
window.ponerAhora = function (d) { AHORA = d; if (TAB === 'llamar') setTimeout(pintarLuz, 0); if (TAB === 'directo' && !VIVO) setTimeout(pintarDirInicio, 0); pintarAhora(); pintarCtrl(); pintarMarcadores(); if (S.tipo === 'dia' && S.off === 0) pintarDiario(rango('dia', 0)); if (VIVO) { ultimaConocida(); pintarVivo(); } };
window.ponerYo = function (d) { ponerYoDesde(d); };

// ---------- paseo en directo ----------
function dos(n) { return ('0' + n).slice(-2); }
function reloj() {
  if (!VIVO) return;
  var s = Math.floor(((VIVO.fin || Date.now()) - VIVO.inicio) / 1000);
  $('vReloj').textContent = (s >= 3600 ? Math.floor(s / 3600) + ':' : '') + dos(Math.floor(s / 60) % 60) + ':' + dos(s % 60);
  if (VIVO.ultima && VIVO.activo) {
    var sil = (Date.now() - VIVO.ultima) / 1000;
    $('vSub').textContent = sil > 120
      ? '⚠️ Los collares no mandan posiciones nuevas desde hace ' + Math.round(sil / 60) + ' min. La app sí está conectada con Tractive; suele pasar bajo techo, sin cobertura móvil o sin ver el cielo (el GPS no coge señal). Les vuelvo a pedir el modo en vivo cada minuto y medio.'
      : 'Datos de los collares ' + haceTxt(VIVO.ultima / 1000) + ' · se pregunta a Tractive cada pocos segundos';
  }
}
function pintarVivo() {
  var d = VIVO.datos, h = '';
  D.perros.forEach(function (p) {
    var x = d ? d.perros.filter(function (q) { return q.id === p.id; })[0] : null;
    var uu = VIVO.ult && VIVO.ult[p.id];
    h += '<div class="vp" style="--c:' + p.color + '"><div class="n"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + (uu && YO ? '<span style="margin-left:auto;font-size:11px;color:var(--sub)">' + aTi(uu.lat, uu.lon) + '</span>' : '') + '</div>' +
      (uu && Date.now() / 1000 - uu.t > 180 ? '<div style="font-size:11px;color:#F2B33D;font-weight:700;margin-top:3px">Sin señal en vivo · última posición ' + haceTxt(uu.t) + '</div>' : (!uu ? '<div style="font-size:11px;color:var(--dim);margin-top:3px">Buscando su posición…</div>' : '')) +
      '<div class="km">' + (x ? fmt(x.km, 2) : '0,00') + '<small>km</small>' + estadoPerro(p.id, x) + '</div>' + statsPerro(p, x) +
      '<div class="vv"><div><span>Media km/h</span><b>' + (x && x.velMedia ? fmt(x.velMedia) : '–') + '</b></div>' +
      '<div><span>Ahora km/h</span><b>' + (VIVO.activo && VIVO.vel[p.id] != null && VIVO.ult[p.id] && Date.now() / 1000 - VIVO.ult[p.id].t < 60 ? fmt(VIVO.vel[p.id]) : (x && x.velAct != null && VIVO.activo ? fmt(x.velAct) : '–')) + '</b></div>' +
      '<div><span>Máx</span><b>' + (x && x.velMax ? fmt(x.velMax, 0) : '–') + '</b></div></div>' + botonesCollar(p.id) + '</div>';
  });
  $('vGrid').innerHTML = h;
  pintarCompacto(d);
  pintarTiempoVivo();
  $('vTit').textContent = VIVO.activo ? 'Paseo en directo' : 'Paseo terminado';
  $('vLive').className = 'live' + (VIVO.activo ? '' : ' fin');
  $('vLive').innerHTML = '<i></i>' + (VIVO.activo ? 'EN DIRECTO' : 'TERMINADO');
  var b = $('vStop');
  b.className = 'vbtn ' + (VIVO.activo ? 'stop' : 'cerrar');
  b.innerHTML = VIVO.activo ? '<svg class="i" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Terminar paseo' : 'Cerrar';
  $('vComp').style.display = !VIVO.activo && D.perros.some(function (p) { return (VIVO.trazo[p.id] || []).length > 1; }) ? '' : 'none';
  pintarMapaVivo();
}
// Mapa tipo GPS: el recorrido se va dibujando según llegan las posiciones, sin borrar ni reencuadrar todo.
// El mapa te sigue a ti (o a los perros si no hay tu ubicación); si lo mueves con el dedo, toca ◎ para volver.
var seguirV = true, yoErr = '', VL = null;
function capasVivo() {
  if (VL || !mapaV) return VL;
  VL = { perros: {}, yo: {} };
  D.perros.forEach(function (p) { VL.perros[p.id] = { sombra: L.polyline([], { color: '#fff', weight: 11, opacity: .55, lineJoin: 'round', lineCap: 'round' }).addTo(capaV), salida: null, pin: null, hilo: null }; });
  D.perros.forEach(function (p, i) { VL.perros[p.id].linea = L.polyline([], { color: p.color, weight: i ? 3.5 : 7, opacity: 1, lineJoin: 'round', lineCap: 'round' }).addTo(capaV); });
  VL.yo.circ = L.circle([0, 0], { radius: 1, color: '#0A84FF', weight: 1, fillColor: '#0A84FF', fillOpacity: 0.12, interactive: false });
  VL.yo.pin = L.marker([0, 0], { zIndexOffset: 1000, icon: L.divIcon({ className: '', html: '<div class="yoDot"></div>', iconSize: [16, 16], iconAnchor: [8, 8] }) }).bindTooltip('Tú');
  return VL;
}
function aTi(lat, lon) {
  if (!YO) return '';
  var m = distM([YO.lat, YO.lon], [lat, lon]), r = rumboEntre([YO.lat, YO.lon], [lat, lon]);
  return (m < 1000 ? 'a ' + Math.round(m / 5) * 5 + ' m' : 'a ' + fmt(m / 1000) + ' km') + ' al ' + PUNTOS_C[Math.round(r / 45) % 8];
}
function pintarMapaVivo() {
  if (!mapaV || !VIVO || !capasVivo()) return;
  var ahora = Date.now() / 1000, centro = null, centroViejo = null;
  D.perros.forEach(function (p) {
    var c = VL.perros[p.id], tr = VIVO.trazo[p.id] || [], u = VIVO.ult[p.id];
    c.linea.setLatLngs(tr); c.sombra.setLatLngs(tr);
    if (tr.length && !c.salida) c.salida = L.circleMarker(tr[0], { radius: 6, color: '#fff', weight: 2, fillColor: '#2BB673', fillOpacity: 1 }).bindTooltip('Salida').addTo(capaV);
    if (u) {
      var viejo = ahora - u.t > 180;
      if (!centroViejo) centroViejo = [u.lat, u.lon];
      if (!c.pin) c.pin = L.marker([u.lat, u.lon], { zIndexOffset: 900, icon: L.divIcon({ className: '', html: '<div class="perroPin" style="background:' + p.color + ';color:' + p.color + '"></div><i class="pinF"></i>', iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(capaV);
      c.pin.setLatLng([u.lat, u.lon]); c.pin.setOpacity(viejo ? 0.7 : 1);
      var txt = (viejo ? '📍 ' + p.nombre + ' · última posición ' : p.nombre + ' · ') + haceTxt(u.t) + (YO ? ' · ' + aTi(u.lat, u.lon) : '');
      var vA = velAhoraDe(p.id, null), rbA = VIVO.rumbo && VIVO.rumbo[p.id];
      var ladoV = ladoEtiqueta(p.id, u.lat, u.lon, function (id) { return VIVO.ult[id]; });
      if (VIVO.activo || viejo) {
        var tv = viejo ? '📍 ' + haceCorto(Math.round((ahora - u.t) / 60)) : (vA != null ? (vA < 1 ? 'quieto' : fmt(vA) + ' km/h') : '— km/h');
        var dv = ((VIVO.datos || {}).perros || []).filter(function (z) { return z.id === p.id; })[0];
        c.pin.unbindTooltip().bindTooltip(htmlPill(p, tv, !viejo && vA != null && vA >= 1, dv ? fmt(dv.km || 0, 2) + ' km' : null), { permanent: true, direction: ladoV.direction, offset: ladoV.offset, className: 'pillP' });
      } else c.pin.unbindTooltip().bindTooltip(txt, { direction: 'top', offset: [0, -14], className: 'velTip' });
      try { var elP = c.pin.getElement && c.pin.getElement(), fP = elP && elP.querySelector('.pinF'); if (fP) { fP.style.display = rbA != null && vA != null && vA >= 1 ? '' : 'none'; fP.style.transform = 'rotate(' + Math.round(rbA || 0) + 'deg)'; } } catch (e) {}
      // Círculo de precisión: lo seguro que está el filtro de dónde está el perro
      var prC = !viejo && VIVO.activo ? (u.precF || u.prec) : null;
      if (prC) { if (!c.circ) c.circ = L.circle([u.lat, u.lon], { radius: 10, color: p.color, weight: 1, opacity: 0.6, fillColor: p.color, fillOpacity: 0.12, interactive: false }).addTo(capaV); c.circ.setLatLng([u.lat, u.lon]); c.circ.setRadius(Math.max(4, Math.min(150, prC))); if (!mapaV.hasLayer(c.circ)) c.circ.addTo(capaV); }
      else if (c.circ && mapaV.hasLayer(c.circ)) capaV.removeLayer(c.circ);
      if (!c.hilo) c.hilo = L.polyline([], { color: p.color, weight: 1.5, opacity: .7, dashArray: '3 6', interactive: false }).addTo(capaV);
      c.hilo.setLatLngs(YO ? [[YO.lat, YO.lon], [u.lat, u.lon]] : []);
      if (!viejo && !centro) centro = [u.lat, u.lon];
    }
  });
  if (YO) {
    VL.yo.pin.setLatLng([YO.lat, YO.lon]); if (!mapaV.hasLayer(VL.yo.pin)) VL.yo.pin.addTo(capaV);
    if (YO.prec) { VL.yo.circ.setLatLng([YO.lat, YO.lon]); VL.yo.circ.setRadius(YO.prec); if (!mapaV.hasLayer(VL.yo.circ)) VL.yo.circ.addTo(capaV); }
    if (!centro && !centroViejo) centro = [YO.lat, YO.lon];
  }
  // Si ningún collar manda ahora, el mapa va a su última posición conocida
  if (!centro) centro = centroViejo;
  $('vYo').textContent = yoErr || ((YO ? 'Punto azul = tú (' + haceTxt((YO.t || Date.now()) / 1000) + ') · ' : '') + (separacionTxt() || 'los datos de los perros salen solo de Tractive'));
  $('vCentrar').style.display = seguirV ? 'none' : '';
  if (seguirV && centro) {
    if (!VIVO.centrado) { mapaV.setView(centroVisible(centro, 17), 17); VIVO.centrado = true; }
    else mapaV.panTo(centroVisible(centro), { animate: true, duration: 0.8 });
  }
}
// Lo separados que van los dos perros (con posiciones de hace menos de 90 s)
function separacionTxt() {
  if (!VIVO || D.perros.length < 2) return '';
  var a = VIVO.ult[D.perros[0].id], b = VIVO.ult[D.perros[1].id], ahora = Date.now() / 1000;
  if (!a || !b || ahora - a.t > 90 || ahora - b.t > 90) return '';
  var d = distM([a.lat, a.lon], [b.lat, b.lon]);
  return nomC(D.perros[0]) + ' y ' + nomC(D.perros[1]) + (d < 15 ? ' van juntos' : ' a ' + (d < 1000 ? Math.round(d / 5) * 5 + ' m' : fmt(d / 1000, 1) + ' km') + ' uno del otro');
}
// Añade un punto al final de un trazo si es nuevo y se ha movido algo
function alTrazo(tr, ll, minM) {
  var u = tr[tr.length - 1];
  if (!u || distM(u, ll) >= (minM || 3)) tr.push(ll);
}
// Filtro de Kalman en directo (uno por perro): el punto del mapa y la velocidad salen de todas las
// posiciones que van llegando, pesadas por su precisión. Quita el temblor y descarta los saltos del GPS.
var KFV = {};
function kfVivo(id, q) {
  var s = String(q.sensor || '').toUpperCase(), u = q.prec == null ? 20 : q.prec;
  if (/WIFI/.test(s)) u = Math.max(u, 15); else if (/GSM|LTE|CELL|NB|CAT|NET/.test(s)) u = Math.max(u, 60);
  var r = Math.pow(Math.max(3, u) / 1.6, 2), k = KFV[id], ky = 110540, kx = 111320 * Math.cos(q.lat * Math.PI / 180), ACC = 0.15;
  if (!k || q.t - k.t > 120) {
    k = KFV[id] = { la0: q.lat, lo0: q.lon, t: q.t, px: 0, py: 0, vx: 0, vy: 0, P: [r, 0, 0, 4], n: 1, fallos: 0 };
    return { lat: q.lat, lon: q.lon, v: null, sv: 9, n: 1 };
  }
  var dt = Math.max(0.5, q.t - k.t), qq = ACC * ACC, P = k.P;
  var ppx = k.px + k.vx * dt, ppy = k.py + k.vy * dt;
  var a = P[0] + dt * (P[1] + P[2]) + dt * dt * P[3] + qq * Math.pow(dt, 4) / 4, b = P[1] + dt * P[3] + qq * Math.pow(dt, 3) / 2, d = Math.min(400, P[3] + qq * dt * dt);
  var zx = (q.lon - k.lo0) * kx, zy = (q.lat - k.la0) * ky, S = a + r, ex = zx - ppx, ey = zy - ppy, m2 = (ex * ex + ey * ey) / S;
  k.t = q.t;
  if (m2 > 30 && k.fallos < 2) {
    // Salto del GPS: no se dibuja; el perro sigue donde el filtro cree que va
    k.fallos++; k.px = ppx; k.py = ppy; k.P = [a, b, b, d];
    return { salto: true };
  }
  if (m2 > 30) { k.px = zx; k.py = zy; k.vx = 0; k.vy = 0; k.P = [r, 0, 0, 25]; k.fallos = 0; k.n = 1; }
  else {
    var k0 = a / S, k1 = b / S;
    k.px = ppx + k0 * ex; k.vx += k1 * ex; k.py = ppy + k0 * ey; k.vy += k1 * ey;
    k.P = [(1 - k0) * a, (1 - k0) * b, (1 - k0) * b, d - k1 * b]; k.fallos = 0; k.n++;
  }
  var v = Math.sqrt(k.vx * k.vx + k.vy * k.vy) * 3.6, sv = Math.sqrt(Math.max(0, k.P[3])) * 3.6;
  return { lat: k.la0 + k.py / ky, lon: k.lo0 + k.px / kx, v: v, sv: sv, n: k.n, prec: Math.sqrt(k.P[0]) * 1.6 };
}
window.ponerPos = function (l) {
  if (!VIVO) return;
  setTimeout(function () { try { vigilarPeligros(); } catch (e) {} }, 0);
  l.forEach(function (q) {
    var u = VIVO.ult[q.id];
    if (u && q.t <= u.t) return;
    // Posición filtrada (la cruda se guarda por si hace falta)
    var kf = VIVO.activo ? kfVivo(q.id, q) : null;
    if (kf && kf.salto) { VIVO.saltos = (VIVO.saltos || 0) + 1; return; }
    if (kf && kf.n >= 2) { q.latR = q.lat; q.lonR = q.lon; q.lat = kf.lat; q.lon = kf.lon; if (kf.prec != null) q.precF = kf.prec; }
    var malo = false; // todas las posiciones cuentan, también las de wifi o red móvil
    if (VIVO.activo && !malo) {
      var H = (VIVO.hp = VIVO.hp || {})[q.id] = (VIVO.hp[q.id] || []).filter(function (z) { return q.t - z.t <= 30; });
      H.push({ t: q.t, lat: q.lat, lon: q.lon, prec: q.prec });
      var base = null; for (var hi = 0; hi < H.length - 1; hi++) if (q.t - H[hi].t >= 8) { base = H[hi]; }
      if (!base && u) base = { t: u.t, lat: u.lat, lon: u.lon, prec: u.prec };
      if (kf && kf.n >= 4 && kf.v != null) {
        // Velocidad del filtro: si no supera su propio margen de error, está parado
        var vK = kf.v < Math.max(1.5, kf.sv) ? 0 : kf.v, vA = VIVO.vel[q.id];
        VIVO.vel[q.id] = vA == null || (u && q.t - u.t > 30) ? vK : vA * 0.35 + vK * 0.65;
      } else if (base && q.t > base.t) {
        var dmv = distM([base.lat, base.lon], [q.lat, q.lon]), ruido = Math.max(5, ((base.prec || 10) + (q.prec || 10)) * 0.5);
        var vNueva = dmv <= ruido ? 0 : (dmv - ruido * 0.3) / 1000 / ((q.t - base.t) / 3600);
        var vAnt = VIVO.vel[q.id];
        VIVO.vel[q.id] = vAnt == null || q.t - u.t > 30 ? vNueva : vAnt * 0.4 + vNueva * 0.6;
      }
    }
    // Rumbo: el que da Tractive; si no lo da, la dirección entre sus dos últimas posiciones
    var rb = q.rumbo != null ? q.rumbo : (u && distM([u.lat, u.lon], [q.lat, q.lon]) > 8 ? rumboEntre([u.lat, u.lon], [q.lat, q.lon]) : null);
    if (rb != null) { VIVO.rumbo[q.id] = rb; RUMBO = rb; RUMBO_DE = q.id; pintarBrujula(); }
    if (q.alt == null && u) q.alt = u.alt;
    if (VIVO.activo) {
      VIVO.velH = VIVO.velH || {}; VIVO.alt2 = VIVO.alt2 || {};
      if (VIVO.vel[q.id] != null && u) { var hv = VIVO.velH[q.id] = VIVO.velH[q.id] || []; hv.push([q.t, Math.min(60, VIVO.vel[q.id])]); if (hv.length > 240) hv.shift(); }
      if (q.alt != null) {
        var A = VIVO.alt2[q.id] = VIVO.alt2[q.id] || { ref: q.alt, sube: 0, baja: 0, min: q.alt, max: q.alt };
        var dA = q.alt - A.ref; if (dA >= 3) { A.sube += dA; A.ref = q.alt; } else if (dA <= -3) { A.baja -= dA; A.ref = q.alt; }
        A.min = Math.min(A.min, q.alt); A.max = Math.max(A.max, q.alt);
      }
    }
    VIVO.ult[q.id] = q;
    if (VIVO.activo && !malo && q.t * 1000 >= VIVO.inicio - 30000) alTrazo(VIVO.trazo[q.id] = VIVO.trazo[q.id] || [], [q.lat, q.lon]);
  });
  VIVO.ultima = Date.now();
  pintarVivo(); reloj(); pintarGps();
};
function distM(a, b) {
  var R = 6371000, r = Math.PI / 180, dLa = (b[0] - a[0]) * r, dLo = (b[1] - a[1]) * r;
  var h = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[0] * r) * Math.cos(b[0] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2);
  return 2 * R * Math.asin(Math.sqrt(h));
}
// ---------- velocidad, media, altitud y brújula ----------
var RUMBO = null, RUMBO_DE = null, rumboBrujula = false, giroDial = 0, oriOn = false;
var PUNTOS_C = ['N', 'NE', 'E', 'SE', 'S', 'SO', 'O', 'NO'];
function pintarBrujula() {
  if (RUMBO == null) return;
  // Gira por el camino corto (de 359° a 1° no da la vuelta entera)
  var obj = -RUMBO, d = ((obj - giroDial) % 360 + 540) % 360 - 180;
  giroDial += d;
  $('dial').style.transform = 'rotate(' + giroDial.toFixed(1) + 'deg)';
  $('gRumbo').innerHTML = (RUMBO_DE && PERROS[RUMBO_DE] ? '<span style="color:' + PERROS[RUMBO_DE].color + '">●</span> ' : '') + PUNTOS_C[Math.round(RUMBO / 45) % 8] + ' ' + Math.round(RUMBO) + '°';
}
function activarBrujula() {
  if (oriOn) return;
  function escuchar() {
    oriOn = true;
    window.addEventListener('deviceorientation', function (e) {
      var h = e.webkitCompassHeading != null ? e.webkitCompassHeading : (e.absolute && e.alpha != null ? 360 - e.alpha : null);
      if (h == null || isNaN(h)) return;
      RUMBO = (h + 360) % 360; rumboBrujula = true; pintarBrujula();
      HEAD_TEL = RUMBO; girarFlechas();
    }, true);
  }
  try {
    if (window.DeviceOrientationEvent && typeof DeviceOrientationEvent.requestPermission === 'function')
      DeviceOrientationEvent.requestPermission().then(function (s) { if (s === 'granted') escuchar(); }).catch(function () {});
    else if (window.DeviceOrientationEvent) escuchar();
  } catch (e) {}
}
function rumboEntre(a, b) {
  var r = Math.PI / 180, y = Math.sin((b[1] - a[1]) * r) * Math.cos(b[0] * r);
  var x = Math.cos(a[0] * r) * Math.sin(b[0] * r) - Math.sin(a[0] * r) * Math.cos(b[0] * r) * Math.cos((b[1] - a[1]) * r);
  return (Math.atan2(y, x) / r + 360) % 360;
}
function pintarGps() {
  if (!VIVO) return;
  var ahora = Date.now() / 1000, d = VIVO.datos, alt = null;
  function linea(p, v) { return '<em style="color:' + p.color + '">' + v + '</em>'; }
  $('gVel').innerHTML = D.perros.map(function (p) {
    var u = VIVO.ult[p.id], v = VIVO.vel[p.id];
    return linea(p, VIVO.activo && u && v != null && ahora - u.t < 60 ? fmt(v < 0.5 ? 0 : v) : '–');
  }).join('');
  $('gMed').innerHTML = D.perros.map(function (p) {
    var x = d ? d.perros.filter(function (q) { return q.id === p.id; })[0] : null;
    return linea(p, x && x.velMedia ? fmt(x.velMedia) : '–');
  }).join('');
  D.perros.forEach(function (p) { var u = VIVO.ult[p.id]; if (alt == null && u && u.alt != null && ahora - u.t < 600) alt = u.alt; });
  $('gAlt').innerHTML = alt != null ? '<em>' + Math.round(alt) + '</em>' : '–';
}

// Ubicación del iPhone: la pide el propio panel (al momento) y también Scriptable (cada ~12 s), y gana la más reciente
var watchYo = null;
function ponerYoDesde(d) {
  if (!d || d.lat == null) return;
  d.t = d.t || Date.now();
  if (YO && YO.t && YO.t > d.t) return;
  YO = d; yoErr = '';
  if (VIVO && VIVO.activo && d.t >= VIVO.inicio && (d.prec == null || d.prec <= 35)) {
    var an = VIVO.yoAnc;
    if (!an) VIVO.yoAnc = { lat: d.lat, lon: d.lon };
    else { var dm = distM([an.lat, an.lon], [d.lat, d.lon]); if (dm >= Math.max(8, (d.prec || 0) * 0.5) && dm < 500) { VIVO.yoKm = (VIVO.yoKm || 0) + dm / 1000; VIVO.yoTrazo.push([d.lat, d.lon]); VIVO.yoAnc = { lat: d.lat, lon: d.lon }; } }
  }
  if (TAB === 'directo' && !VIVO && Date.now() - (DIR_T || 0) > 8000) { DIR_T = Date.now(); setTimeout(pintarDirInicio, 0); }
  pintarMarcadores(); if (AHORA) pintarAhora(); if (VIVO) pintarVivo();
}
var GPS_ALTA = true, ULT_TOQUE = Date.now();
document.addEventListener('touchstart', function () { ULT_TOQUE = Date.now(); if (VIVO && VIVO.activo && !WAKE && !document.hidden) pedirPantalla(); }, { passive: true });
function ajustarGps(alta) {
  if (alta === GPS_ALTA || watchYo == null || !navigator.geolocation) return;
  GPS_ALTA = alta;
  try { navigator.geolocation.clearWatch(watchYo); } catch (e) {}
  watchYo = null; vigilarYo();
}
function vigilarYo() {
  if (watchYo != null || !navigator.geolocation) return;
  try {
    watchYo = navigator.geolocation.watchPosition(function (p) {
      var c = p.coords;
      ponerYoDesde({ lat: c.latitude, lon: c.longitude, prec: c.accuracy, t: p.timestamp || Date.now(),
        alt: c.altitude != null ? c.altitude : null, vel: c.speed != null && c.speed >= 0 ? c.speed * 3.6 : null, rumbo: c.heading != null && !isNaN(c.heading) ? c.heading : null });
    }, function () {}, GPS_ALTA ? { enableHighAccuracy: true, maximumAge: 0, timeout: 20000 } : { enableHighAccuracy: false, maximumAge: 30000, timeout: 60000 });
  } catch (e) { watchYo = null; }
}
window.yoError = function (t) { if (!YO || Date.now() - (YO.t || 0) > 60000) { yoErr = t; if (VIVO) pintarMapaVivo(); } };
function abrirVivo(inicio) {
  if (capaPrev) capaPrev.clearLayers();
  pedirPantalla();
  KFV = {};
  VIVO = { inicio: typeof inicio === "number" ? inicio : Date.now(), activo: true, datos: null, ultima: null, trazo: {}, ult: {}, vel: {}, rumbo: {}, yoTrazo: [], centrado: false };
  COLA.push({ tipo: 'vivo', on: true, inicio: VIVO.inicio });
  ultimaConocida();
  $('vivo').classList.add('on');
  $('vSub').textContent = 'Activando el seguimiento en vivo de los collares…';
  if (!mapaV && typeof L !== 'undefined') {
    mapaV = L.map('mapaVivo', { zoomControl: false, attributionControl: false });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(mapaV);
    nuevaCapa(S.capa || 'mapa').addTo(mapaV);
    capaV = L.layerGroup().addTo(mapaV);
    mapaV.on('dragstart', function () { seguirV = false; $('vCentrar').style.display = ''; });
  }
  seguirV = true; vigilarYo();
  if (mapaV) { var c = YO ? [[YO.lat, YO.lon]] : posAhora(); mapaV.setView(c.length ? c[0] : [43.46, -3.81], 16); capaV.clearLayers(); VL = null; setTimeout(function () { mapaV.invalidateSize(); pintarMapaVivo(); }, 250); }
  pintarVivo(); reloj(); pintarGps(); pintarBrujula(); pintarMarcas(); marcarTabVivo();
  if (!inicio || typeof inicio !== 'number') hablar('Empezamos el paseo con ' + nombresJuntos(D.perros.map(nomC)) + '. ¡Vamos!');
  clearInterval(tReloj); tReloj = setInterval(function () { reloj(); pintarGps(); }, 1000);
}
function terminarVivo() {
  ajustarGps(true);
  try { if (WAKE) { WAKE.release(); WAKE = null; } } catch (e) {}
  setTimeout(marcarTabVivo, 50);
  try {
    var res = ((VIVO.datos || {}).perros || []).filter(function (x) { return PERROS[x.id]; }).map(function (x) { return nomC(PERROS[x.id]) + ' ' + String((x.km || 0).toFixed(1)).replace('.', ',') + ' kilómetros'; });
    var min = Math.round((Date.now() - VIVO.inicio) / 60000);
    hablar('Paseo terminado. ' + min + ' minutos.' + (res.length ? ' ' + nombresJuntos(res) + '.' : ''));
    VIVO.resumenPend = Date.now(); // v66: cuando lleguen los datos finales, resumen completo en voz
  } catch (e) {}
  COLA.push({ tipo: 'vivo', on: false });
  VIVO.activo = false; VIVO.fin = Date.now();
  $('vSub').textContent = 'Recogiendo los últimos datos…';
  setTimeout(function () {
    if (!VIVO || VIVO.activo || $('vSub').textContent !== 'Recogiendo los últimos datos…') return;
    var nada = D.perros.every(function (p) { var u = VIVO.ult[p.id]; return !u || u.t * 1000 < VIVO.inicio - 30000; });
    $('vSub').textContent = nada ? 'Durante este paseo no llegó ninguna posición nueva de los collares. Mira «Ver todos los datos › Estado de la conexión» y, si quieres, copia el informe de errores (Más › Comprobación de datos) y pásamelo.' : 'Paseo terminado. Ya cuenta también en el historial.';
  }, 30000);
  clearInterval(tReloj); reloj(); pintarVivo();
}
window.ponerVivo = function (d) {
  if (!VIVO) return;
  VIVO.datos = d; VIVO.ultima = Date.now(); $('vAct').classList.remove('gira');
  (d.perros || []).forEach(function (x) {
    var tr = VIVO.trazo[x.id] || [];
    if (x.ruta && x.ruta.length >= tr.length) VIVO.trazo[x.id] = x.ruta.slice();
    if (x.ultimo && (!VIVO.ult[x.id] || x.ultimo.t > VIVO.ult[x.id].t)) VIVO.ult[x.id] = { id: x.id, lat: x.ultimo.lat, lon: x.ultimo.lon, t: x.ultimo.t, alt: x.ultimo.alt };
  });
  if (!VIVO.activo) $('vSub').textContent = 'Resumen del paseo. Ya cuenta también en el historial.';
  if (!VIVO.activo && VIVO.resumenPend && Date.now() - VIVO.resumenPend < 90000) { VIVO.resumenPend = 0; try { resumenVoz(d); } catch (e) {} }
  if (VIVO.activo) {
    var avV = ((D.usr || {}).avisos) || {}, umD = avV.distancia == null ? 150 : +avV.distancia;
    if (umD > 0 && YO && Date.now() - (YO.t || 0) < 60000) {
      VIVO.lejos = VIVO.lejos || {};
      Object.keys(VIVO.ult).forEach(function (id) {
        var q = VIVO.ult[id], p = PERROS[id]; if (!p || !q || Date.now() / 1000 - q.t > 180) return;
        var dm = distM([YO.lat, YO.lon], [q.lat, q.lon]), L0 = VIVO.lejos[id];
        if (dm > umD) { if (!L0 || dm > L0.d + 100 || Date.now() - L0.t > 120000) { VIVO.lejos[id] = { d: dm, t: Date.now() }; hablar(nomC(p) + ' está a ' + Math.round(dm / 10) * 10 + ' metros, hacia ' + haciaDe([YO.lat, YO.lon], [q.lat, q.lon])); } }
        else if (L0 && dm < umD * 0.7) { delete VIVO.lejos[id]; hablar(nomC(p) + ' ya está cerca'); }
      });
    }
    vigilarPaseo(d);
    var minsV = (Date.now() - VIVO.inicio) / 60000, sensV = sensAhora();
    if (!VIVO.agua && ((minsV >= 40 && sensV != null && sensV >= 22) || minsV >= 75)) {
      VIVO.agua = 1;
      var txtA = 'Lleváis ' + Math.round(minsV) + ' minutos' + (sensV != null ? ' y hay ' + Math.round(sensV) + ' grados de sensación' : '') + '. Para y dales agua.';
      hablar(txtA); toast('💧 ' + txtA);
      var posA = YO ? [YO.lat, YO.lon] : (posAhora()[0] || null);
      if (posA) { VIVO.aguaPend = 1; COLA.push({ tipo: 'cerca', que: 'agua', lat: posA[0], lon: posA[1] }); }
    }
    // ¡Récords! (su paseo más largo o su velocidad más alta)
    if (!VIVO.rec) { VIVO.rec = {}; VIVO.recDicho = {}; D.perros.forEach(function (p) { var l = D.paseos.filter(function (x) { return x.perro === p.id && x.estado === 'ok' && x.inicio * 1000 < VIVO.inicio - 60000; }); VIVO.rec[p.id] = { km: l.reduce(function (m, x) { return Math.max(m, x.km); }, 0), vel: l.reduce(function (m, x) { return Math.max(m, x.velMax || 0); }, 0) }; }); }
    (d.perros || []).forEach(function (x) {
      var p = PERROS[x.id], R = VIVO.rec[x.id], dic = VIVO.recDicho[x.id] = VIVO.recDicho[x.id] || {};
      if (!p || !R) return;
      if (!dic.km && R.km >= 1 && x.km > R.km) { dic.km = 1; hablar('¡Nuevo récord! ' + nomC(p) + ' ya ha andado más que en su paseo más largo'); toast('🏆 Récord: el paseo más largo de ' + nomC(p)); }
      if (!dic.vel && R.vel >= 8 && x.velMax > R.vel + 0.5 && x.velMax <= 45) { dic.vel = 1; hablar('¡Récord de velocidad! ' + nomC(p) + ' ha corrido a ' + Math.round(x.velMax) + ' kilómetros por hora'); toast('⚡ Récord de velocidad de ' + nomC(p)); }
    });
    VIVO.act = VIVO.act || {};
    var ahoraT = Date.now(), arrancan = [];
    (d.perros || []).forEach(function (x) {
      var p = PERROS[x.id]; if (!p) return;
      var a = VIVO.act[x.id], km = x.km || 0;
      if (!a) { VIVO.act[x.id] = { km: km, t: ahoraT, est: 'espera' }; return; }
      if (km - a.km >= 0.03) {
        if (a.est !== 'marcha') arrancan.push({ n: nomC(p), primera: a.est === 'espera' });
        a.est = 'marcha'; a.km = km; a.t = ahoraT;
      } else if (a.est === 'marcha' && ahoraT - a.t > 180000) { a.est = 'parado'; hablar(nomC(p) + ' se ha parado'); }
    });
    if (arrancan.length) {
      var prim = arrancan.filter(function (z) { return z.primera; }).map(function (z) { return z.n; }), sig = arrancan.filter(function (z) { return !z.primera; }).map(function (z) { return z.n; });
      if (prim.length) hablar(nombresJuntos(prim) + (prim.length > 1 ? ' han empezado a andar' : ' ha empezado a andar'));
      if (sig.length) hablar(nombresJuntos(sig) + (sig.length > 1 ? ' vuelven a moverse' : ' vuelve a moverse'));
    }
    VIVO.voz = VIVO.voz || {};
    (d.perros || []).forEach(function (x) {
      var p = PERROS[x.id], n = Math.floor(x.km || 0);
      if (p && n >= 1 && n > (VIVO.voz[x.id] || 0)) { VIVO.voz[x.id] = n; hablar(nomC(p) + ' lleva ' + n + (n === 1 ? ' kilómetro' : ' kilómetros') + (x.velMedia ? ', a ' + Math.round(x.velMedia) + ' por hora' : '')); }
    });
  }
  pintarVivo(); reloj();
};
window.vivoAviso = function (t) { $('vSub').textContent = t; };
window.vivoDiag = function (g) {
  if (!VIVO) return 'ok';
  VIVO.diag = g;
  var ahora = Date.now(), seg = function (t) { if (!t) return 'nunca'; var x = Math.round((ahora - t) / 1000); return x < 90 ? 'hace ' + x + ' s' : 'hace ' + Math.round(x / 60) + ' min'; };
  var lin = D.perros.map(function (p) {
    var e = (VIVO.est || {})[p.id], tp = g.pos && g.pos[p.id];
    return nomC(p) + ': directo ' + (e ? (e.live ? '✓' : '✗') : '…') + (e && e.ahorro ? ' (zona de ahorro)' : '') + ' · última posición del collar ' + (tp ? seg(tp * 1000) : 'ninguna') + ' · ' + ((g.n && g.n[p.id]) || 0) + ' nuevas';
  });
  lin.push('Posiciones pedidas ' + seg(g.tPos) + ' · distancia calculada ' + seg(g.tDatos));
  if (g.pausa) lin.push('⏳ Tractive pidió esperar hasta las ' + new Date(g.pausa).toTimeString().slice(0, 5));
  if (g.err) lin.push('⚠️ ' + g.err);
  $('vDiag').innerHTML = '<b>Estado de la conexión</b><br>' + lin.map(esc).join('<br>');
  // Si el collar no manda posiciones nuevas, se dice claro en la vista general
  var parados = D.perros.filter(function (p) { var tp = g.pos && g.pos[p.id]; return !tp || ahora / 1000 - tp > 120; });
  if (VIVO.activo && parados.length && ahora - VIVO.inicio > 60000 && !(VIVO.est && D.perros.some(function (p) { return VIVO.est[p.id] && VIVO.est[p.id].ahorro; })))
    $('vSub').textContent = 'El collar de ' + nombresJuntos(parados.map(nomC)) + ' no está mandando posiciones nuevas. Puede tardar 1–2 min en arrancar el modo en vivo, o estar sin cobertura.';
  return 'ok';
};
window.vivoEstado = function (o) {
  if (!VIVO) return 'ok';
  VIVO.est = o || {};
  var ah = D.perros.filter(function (p) { return VIVO.est[p.id] && VIVO.est[p.id].ahorro; }).map(nomC), fl = D.perros.filter(function (p) { return VIVO.est[p.id] && !VIVO.est[p.id].live; }).map(nomC);
  var t = [];
  if (ah.length) t.push(nombresJuntos(ah) + (ah.length > 1 ? ' están' : ' está') + ' en la zona de ahorro (wifi de casa): Tractive no da el directo ahí. En cuanto salgáis de casa empiezan a llegar los datos.');
  if (fl.length) t.push('No se pudo activar el modo en vivo de ' + nombresJuntos(fl) + '. Lo vuelvo a intentar en unos minutos.');
  if (t.length) $('vSub').textContent = t.join(' ');
  pintarVivo();
  return 'ok';
};
$('playBtn').onclick = function () { try { irTab('directo'); if (!VIVO) abrirVivo(); } catch (e) { $('vivo').classList.add('on'); toast('⚠️ Directo: ' + e.message); } };
window.reanudarVivo = function (t) { if (!VIVO) { abrirVivo(t); $('vSub').textContent = 'Paseo recuperado · recogiendo lo que han hecho los collares…'; } };
$('vCentrar').onclick = function () { seguirV = true; pintarMapaVivo(); };
// La raya de arriba de los datos los pliega (solo distancia y botón de terminar) o los despliega
$('vAsa').onclick = function () { alternarDet(); };
$('vDet').onclick = function () { alternarDet(); };
function alternarDet() {
  var v = $('vivo'), on = !v.classList.contains('det');
  v.classList.toggle('det', on); v.classList.remove('mini');
  $('vDet').textContent = on ? 'Ocultar datos ▴' : 'Ver todos los datos ▾';
  try { localStorage.setItem('pp_det', on ? '1' : ''); } catch (e) {}
  if (VIVO && seguirV) setTimeout(pintarMapaVivo, 50);
}
try { if (localStorage.getItem('pp_det')) { $('vivo').classList.add('det'); $('vDet').textContent = 'Ocultar datos ▴'; } } catch (e) {}
// El mapa ocupa toda la pantalla: el perro se pone en el centro del hueco que queda entre la barra de arriba y los datos
function centroVisible(ll, z) {
  try {
    var arriba = $('vTop').getBoundingClientRect().bottom, abajo = $('vAbajo').getBoundingClientRect().top;
    var off = window.innerHeight / 2 - (arriba + abajo) / 2;
    z = z == null ? mapaV.getZoom() : z;
    return mapaV.unproject(mapaV.project(L.latLng(ll), z).add([0, off]), z);
  } catch (e) { return ll; }
}
// Pide ya mismo la posición a los collares (y vuelve a activar su modo en vivo, por si se había apagado)
$('vAct').onclick = function () {
  if (!VIVO || !VIVO.activo) return;
  COLA.push({ tipo: 'vivoYa' });
  this.classList.add('gira');
  seguirV = true;
  $('vSub').textContent = 'Pidiendo la posición a los collares…';
  var b = this; setTimeout(function () { b.classList.remove('gira'); }, 20000);
};
$('vComp').onclick = function () {
  if (!VIVO) return;
  var d = VIVO.datos || { perros: [] }, f = new Date(VIVO.inicio), dia = iso(f), con = D.perros.filter(function (p) { return (VIVO.trazo[p.id] || []).length > 1; });
  if (!con.length) { toast('Todavía no hay recorrido para compartir'); return; }
  var red = function (r) { return r.length > 150 ? r.filter(function (_, i) { return i % Math.ceil(r.length / 150) === 0; }).concat([r[r.length - 1]]) : r; };
  var min = Math.round(((VIVO.fin || Date.now()) - VIVO.inicio) / 60000);
  COLA.push({ tipo: 'compartir', color: con[0].color, nombre: 'Paseo ' + con.map(nomC).join(' y ') + ' ' + dia + '.png', titulo: con.map(nomC).join(' y ') + ' · ' + mayus(fechaLarga(dia)),
    lineas: con.map(function (p) { var x = (d.perros || []).filter(function (q) { return q.id === p.id; })[0]; return nomC(p) + ' ' + fmt(x ? x.km : 0, 2) + ' km'; }).concat([min + ' min de paseo']),
    rutas: con.map(function (p) { return { c: p.color, p: red(VIVO.trazo[p.id]) }; }) });
  toast('Preparando la imagen…');
};
$('vStop').onclick = function () { if (VIVO && VIVO.activo) terminarVivo(); else { $('vivo').classList.remove('on'); VIVO = null; DIR_ENC = false; marcarTabVivo(); pintarDirInicio(); } };

// ---------- lugares de paseo ----------
function pintarLugares() {
  if (!capaLug) return;
  capaLug.clearLayers();
  LUG.forEach(function (l) {
    var col = l.tipo === 'no' ? '#FF7A66' : (l.tipo === 'casa' ? '#5AB0FF' : '#6FD08C');
    if (l.poly && l.poly.length >= 3) L.polygon(l.poly, { color: col, weight: 2, dashArray: '5 6', fillColor: col, fillOpacity: 0.08, interactive: false }).addTo(capaLug);
    else L.circle([l.lat, l.lon], { radius: l.r, color: col, weight: 2, dashArray: '5 6', fillColor: col, fillOpacity: 0.08, interactive: false }).addTo(capaLug);
    L.marker([l.lat, l.lon], { opacity: 0, interactive: false }).bindTooltip((l.tipo === 'no' ? '⛔ ' : (l.tipo === 'casa' ? '🏠 ' : '📍 ')) + l.nombre, { permanent: true, direction: 'top', className: 'lugTip' }).addTo(capaLug);
  });
  if (nuevoLugar) { var cn = nuevoLugar.tipo === 'no' ? '#FF7A66' : '#6FD08C'; L.circle([nuevoLugar.lat, nuevoLugar.lon], { radius: nuevoLugar.r, color: cn, weight: 3, fillColor: cn, fillOpacity: 0.22, interactive: false }).addTo(capaLug); }
}
function pintarFormLugar() {
  var f = $('lugForm');
  if (!modoLugar) { f.innerHTML = ''; return; }
  if (!nuevoLugar) { f.innerHTML = '<div class="lugForm"><b>📍 Nuevo lugar de paseo</b><div class="dim" style="margin-top:4px">Toca en el mapa el centro del sitio donde corren. Usa Satélite para verlo mejor.</div><div class="bb" style="margin-top:10px"><button class="no1" id="lugNo">Cancelar</button></div></div>'; $('lugNo').onclick = salirLugar; return; }
  var rs = [60, 100, 150, 250, 500, 1000];
  f.innerHTML = '<div class="lugForm"><b>Nuevo lugar</b>' +
    '<div class="tipoL"><button data-tp="si"' + (nuevoLugar.tipo !== 'no' && nuevoLugar.tipo !== 'casa' ? ' class="on"' : '') + '>📍 Aquí corren</button><button data-tp="casa"' + (nuevoLugar.tipo === 'casa' ? ' class="on"' : '') + '>🏠 Casa</button><button data-tp="no" class="no' + (nuevoLugar.tipo === 'no' ? ' on' : '') + '">⛔ Nunca pasean</button></div>' +
    '<div class="dim" style="margin-top:4px">' + (nuevoLugar.tipo === 'casa' ? 'Zona segura: si un perro sale del círculo, te llega un aviso al móvil. No cambia cómo se cuentan los paseos.' : nuevoLugar.tipo === 'no' ? 'Todo lo que pase dentro del círculo contará como coche (autovía, puente de la ría…).' : 'Ajusta el tamaño para que el círculo tape solo la zona donde corren, no la carretera ni la rotonda.') + '</div>' +
    '<input id="lugNom" placeholder="Nombre (ej. Valdecilla casetas)" value="' + (nuevoLugar.nombre || '').replace(/"/g, '&quot;') + '">' +
    '<div class="rr">' + rs.map(function (x) { return '<button data-r="' + x + '"' + (nuevoLugar.r === x ? ' class="on"' : '') + '>' + x + ' m</button>'; }).join('') + '</div>' +
    '<div class="bb"><button class="no1" id="lugNo">Cancelar</button><button class="ok1" id="lugSi">Guardar lugar</button></div></div>';
  $('lugNom').oninput = function () { nuevoLugar.nombre = this.value; };
  Array.prototype.forEach.call(f.querySelectorAll('.tipoL button'), function (b) {
    b.onclick = function () { nuevoLugar.tipo = b.getAttribute('data-tp'); pintarLugares(); pintarFormLugar(); };
  });
  Array.prototype.forEach.call(f.querySelectorAll('.rr button'), function (b) {
    b.onclick = function () { nuevoLugar.r = +b.getAttribute('data-r'); pintarLugares(); pintarFormLugar(); };
  });
  $('lugNo').onclick = salirLugar;
  $('lugSi').onclick = function () {
    var n = (nuevoLugar.nombre || '').trim() || ('Lugar ' + (LUG.length + 1));
    LUG.push({ nombre: n, lat: nuevoLugar.lat, lon: nuevoLugar.lon, r: nuevoLugar.r, tipo: nuevoLugar.tipo || 'si' });
    guardarLugares('📍 «' + n + '» guardado · recalculando paseos…');
    salirLugar();
  };
}
function salirLugar() { modoLugar = false; nuevoLugar = null; $('lugBtn').classList.remove('on'); pintarLugares(); pintarFormLugar(); $('mapaHint').textContent = ''; }
function guardarLugares(msg) {
  COLA.push({ tipo: 'lugares', lista: LUG });
  avisoAct('Recalculando paseos…');
  toast(msg); pintarLugCard(); pintarLugares();
}
function pintarLugCard() {
  $('nLug').textContent = LUG.length ? LUG.length + ' ›' : '0';
  var c = $('lugs');
  if (!LUG.length) { c.innerHTML = '<div class="vacio" style="padding:12px 0">Aún no hay lugares</div>'; return; }
  c.innerHTML = LUG.map(function (l, i) {
    return '<div class="lg"><div class="m"><b>' + (l.tipo === 'no' ? '⛔ ' : (l.tipo === 'casa' ? '🏠 ' : '📍 ')) + l.nombre + '</b><span>' + (l.tipo === 'no' ? 'Nunca pasean · ' : (l.tipo === 'casa' ? 'Casa: aviso si salen · ' : 'Aquí corren · ')) + 'radio ' + l.r + ' m</span></div><button data-v="' + i + '">Ver</button><button data-q="' + i + '">Quitar</button></div>';
  }).join('');
  Array.prototype.forEach.call(c.querySelectorAll('[data-v]'), function (b) {
    b.onclick = function () { var l = LUG[+b.getAttribute('data-v')]; if (!mapa) return; irRecorridos(); setTimeout(function () { mapa.setView([l.lat, l.lon], 17); }, 200); };
  });
  Array.prototype.forEach.call(c.querySelectorAll('[data-q]'), function (b) {
    b.onclick = function () { var l = LUG.splice(+b.getAttribute('data-q'), 1)[0]; guardarLugares('Lugar «' + l.nombre + '» quitado · recalculando…'); };
  });
}

function seleccionar(x) {
  if (TAB !== 'paseos') { S.tipo = 'dia'; S.off = Math.max(0, Math.round((HOY - parse(x.dia)) / 86400000)); irTab('paseos', true); }
  if (EDIT) return; // mientras editas, tocar otras rutas no hace nada
  document.querySelectorAll('.p').forEach(function (e) { e.classList.toggle('sel', e.__p === x); });
  if (!mapa) return;
  capaSel.clearLayers();
  var c = x.estado === 'ok' ? PERROS[x.perro].color : (x.estado === 'coche' || x.estado === 'borrado' ? '#A3ADB8' : '#F2CF6B');
  L.polyline(x.ruta, { color: '#fff', weight: 9, opacity: 0.9 }).addTo(capaSel);
  L.polyline(x.ruta, { color: c, weight: 5, opacity: 1, dashArray: x.estado === 'ok' ? null : '8 8' }).addTo(capaSel);
  L.circleMarker(x.ruta[0], { radius: 7, color: '#fff', weight: 2, fillColor: '#2BB673', fillOpacity: 1 }).bindTooltip('Salida ' + hora(x.inicio)).addTo(capaSel);
  L.circleMarker(x.ruta[x.ruta.length - 1], { radius: 7, color: '#fff', weight: 2, fillColor: '#111', fillOpacity: 1 }).bindTooltip('Llegada ' + hora(x.fin)).addTo(capaSel);
  mapaGrande(true);
  setTimeout(function () { mapa.fitBounds(x.ruta, { padding: [80, 50], maxZoom: 17 }); }, 200);
  setTimeout(function () { fichaTrayecto(x); }, 550);
}
// Ficha del trayecto en el mapa: sus datos, por qué se clasificó así y botones para corregirlo o borrarlo
function fichaTrayecto(x) {
  if (!mapa || !x.ruta || !x.ruta.length) return;
  var p = PERROS[x.perro];
  var est = x.estado === 'ok' ? (x.bici ? 'Paseo en bici 🚲' : 'Paseo') : (x.estado === 'borrado' ? 'Borrado' : (x.estado === 'coche' ? 'En coche' : 'Más de ' + (x.bici ? (D.ajustes.maxKmBici || 40) : D.ajustes.maxKmPorPaseo) + ' km'));
  var html = '<div class="popP"><b><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '<span class="popE">' + est + (x.manual ? ' · corregido' : '') + '</span></b>' +
    '<div>' + esc(fechaCorta(x.dia)) + ' · ' + hora(x.inicio) + '–' + hora(x.fin) + '</div>' +
    '<div>' + fmt(x.km, 2) + ' km · media ' + fmt(x.velMedia) + ' · máx ' + fmt(x.velMax, 0) + ' km/h</div>' +
    (x.estado === 'ok' && x.par && x.par.length ? '<div>⏸ ' + x.par.length + (x.par.length === 1 ? ' parada' : ' paradas') + ' · ' + dur(x.par.reduce(function (a, q) { return a + q[2]; }, 0)) + '</div>' : '') +
    (function () { var rt = x.estado === 'ok' ? repartoRitmo(x) : null; if (!rt) return ''; return '<div class="ritBar">' + rt.map(function (f, i) { return f > 0.01 ? '<i style="flex:' + f.toFixed(3) + ';background:' + RITMOS[i][2] + '" title="' + RITMOS[i][1] + '"></i>' : ''; }).join('') + '</div><div class="ritTx">' + rt.map(function (f, i) { return f >= 0.08 ? Math.round(f * 100) + '% ' + RITMOS[i][1] : ''; }).filter(Boolean).join(' · ') + '</div>'; })() +
    (x.estado !== 'ok' && x.motivo && !x.manual ? '<div class="popM">Por qué: ' + esc(x.motivo.replace(/^Cerebro: /, '')) + '</div>' : '') +
    '<div class="popB">' + (x.manual ? '<button data-acc="deshacer">↺ Deshacer</button>'
      : (x.estado === 'ok' ? '<button data-acc="coche">🚗 Fue en coche</button>' : '<button data-acc="ok">🐾 Fue un paseo</button>')) +
    (x.estado !== 'borrado' ? '<button data-acc="editar">✏️ Editar</button>' : '') +
    '<button data-acc="foto">📷 Foto</button>' +
    (x.estado === 'ok' ? '<button data-acc="gpx">🗺 GPX</button>' : '') +
    (x.estado === 'ok' ? '<button data-acc="compartir">📤 Compartir</button>' : '') +
    (x.estado === 'ok' ? '<button data-acc="favorita">⭐ Favorita</button>' : '') +
    (x.editado ? '<button data-acc="original">↺ Original</button>' : '') +
    (x.estado !== 'borrado' ? '<button data-acc="borrar" class="popDel">🗑 Borrar</button>' : '') + '</div>' +
    (x.estado === 'ok' && familia().length ? '<div class="popQ">👤 Lo paseó: ' + familia().map(function (n) { return '<button data-acc="quien:' + esc(n) + '"' + (paseadorDe(x) === n ? ' class="on"' : '') + '>' + esc(n) + '</button>'; }).join('') + '</div>' : '') +
    (x.editado ? '<div class="popM" style="color:#8CC8FF">Retocado a mano</div>' : '') + miniaturas('p|' + x.perro + '|' + x.inicio) + '</div>';
  var pop = L.popup({ closeButton: true, autoPanPadding: [20, 20], maxWidth: 270, className: 'popPaseo' })
    .setLatLng(x.ruta[Math.floor(x.ruta.length / 2)]).setContent(html).openOn(mapa);
  var el = pop.getElement();
  if (!el) return;
  Array.prototype.forEach.call(el.querySelectorAll('[data-ver]'), function (b) { b.onclick = function (e) { e.stopPropagation(); verFoto(b.getAttribute('data-clave'), b.getAttribute('data-ver')); }; });
  Array.prototype.forEach.call(el.querySelectorAll('[data-acc]'), function (b) {
    b.onclick = function (e) {
      e.stopPropagation();
      var a = b.getAttribute('data-acc');
      if (a === 'editar') { mapa.closePopup(); editarTrayecto(x); return; }
      if (a === 'foto') { pedirFoto('p|' + x.perro + '|' + x.inicio); return; }
      if (a === 'compartir') { compartir(x); return; }
      if (a === 'favorita') { mapa.closePopup(); guardarFavorita(x); return; }
      if (a.indexOf('quien:') === 0) { mapa.closePopup(); asignarPaseador(x, a.slice(6)); return; }
      if (a === 'gpx') { mapa.closePopup(); var nP = nomC(PERROS[x.perro]); COLA.push({ tipo: 'gpx', nombre: 'Paseo ' + nP + ' ' + x.dia + ' ' + hora(x.inicio).replace(':', '') + '.gpx', titulo: 'Paseo de ' + nP + ' · ' + fechaLarga(x.dia), inicio: x.inicio, fin: x.fin, ruta: x.ruta, perro: x.perro }); toast('Preparando el GPX…'); return; }
      if (a === 'original') {
        mapa.closePopup();
        COLA.push({ tipo: 'edicionQuitar', perro: x.perro, inicio: x.inicio, fin: x.fin });
        toast('↺ Volviendo al recorrido original…');
        return;
      }
      if (a === 'borrar') {
        // Se pide un segundo toque para no borrar sin querer
        if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = '¿Seguro? Toca otra vez'; return; }
        mapa.closePopup(); marcar(x, 'borrado'); return;
      }
      mapa.closePopup();
      marcar(x, a === 'deshacer' ? null : a);
    };
  });
}

// ---------- editar un trayecto a mano ----------
// Se simplifica la ruta (sin perder la forma) para que haya pocos puntos que mover con el dedo
var EDIT = null;
function xyM(q, lat0) { var k = Math.cos(lat0 * Math.PI / 180); return [q[1] * 111320 * k, q[0] * 110540]; }
function distSegM(p, a, b) { var dx = b[0] - a[0], dy = b[1] - a[1], l = dx * dx + dy * dy, t = l ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / l)) : 0; return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy); }
function simplificar(r, tolM) {
  if (r.length <= 3) return r.map(function (q) { return q.slice(); });
  var lat0 = r[0][0], P = r.map(function (q) { return xyM(q, lat0); }), keep = r.map(function () { return false; });
  keep[0] = keep[r.length - 1] = true;
  var pila = [[0, r.length - 1]];
  while (pila.length) {
    var s = pila.pop(), a = s[0], b = s[1], mx = -1, idx = -1;
    for (var i = a + 1; i < b; i++) { var d = distSegM(P[i], P[a], P[b]); if (d > mx) { mx = d; idx = i; } }
    if (idx > 0 && mx > tolM) { keep[idx] = true; pila.push([a, idx], [idx, b]); }
  }
  return r.filter(function (_, i) { return keep[i]; }).map(function (q) { return q.slice(); });
}
function kmDe(r) { var t = 0; for (var i = 1; i < r.length; i++) t += distM(r[i - 1], r[i]); return t / 1000; }
function editarTrayecto(x) {
  if (!mapa || !x.ruta || x.ruta.length < 2) return;
  var tol = 4, pts = simplificar(x.ruta, tol);
  while (pts.length > 60 && tol < 200) { tol *= 1.5; pts = simplificar(x.ruta, tol); }
  capaSel.clearLayers();
  EDIT = { x: x, pts: pts, base: Math.max(0.001, kmDe(pts)), sel: -1, ini: -1, salto: 0, capa: L.layerGroup().addTo(mapa) };
  pintarEdicion(); pintarFormEdit();
  if (document.body.classList.contains('mapaGrande')) mapa.fitBounds(pts, { padding: [70, 40], maxZoom: 18 });
  else mapaGrande(true);
}
function kmEdit() { return EDIT.x.km * Math.max(0, kmDe(EDIT.pts) - (EDIT.salto || 0)) / EDIT.base; }
// Elegir qué trayecto del día editar
$('edDiaBtn').onclick = function () {
  var r = rango('dia', S.off), l = paseosEn(r, true).concat(paseosEn(r, false)).filter(function (x) { return x.estado !== 'borrado' && x.ruta && x.ruta.length > 1; }).sort(function (a, b) { return a.inicio - b.inicio; });
  if (!l.length) return;
  if (l.length === 1) { editarTrayecto(l[0]); return; }
  var f = $('editForm');
  if (!document.body.classList.contains('mapaGrande')) mapaGrande(true);
  f.innerHTML = '<div class="lugForm"><b>✏️ ¿Qué trayecto quieres editar?</b><div class="dim" style="margin:4px 0 8px">También puedes tocar cualquier línea del mapa.</div>' +
    l.map(function (x, i) { var p = PERROS[x.perro]; return '<button class="edElegir" data-ei="' + i + '"><span class="dot" style="background:' + p.color + '"></span><b>' + esc(nomC(p)) + '</b> ' + hora(x.inicio) + '–' + hora(x.fin) + ' · ' + fmt(x.km, 2) + ' km' + (x.estado !== 'ok' ? ' · <em>en coche</em>' : '') + '</button>'; }).join('') +
    '<div class="bb"><button class="no1" id="edElNo">Cancelar</button></div></div>';
  Array.prototype.forEach.call(f.querySelectorAll('[data-ei]'), function (b) { b.onclick = function () { var x = l[+b.getAttribute('data-ei')]; f.innerHTML = ''; editarTrayecto(x); }; });
  $('edElNo').onclick = function () { f.innerHTML = ''; };
};
function pintarEdicion() {
  var E = EDIT; if (!E) return;
  E.capa.clearLayers();
  var c = PERROS[E.x.perro].color;
  var borde = L.polyline(E.pts, { color: '#fff', weight: 11, opacity: 0.9, interactive: false }).addTo(E.capa);
  var linea = L.polyline(E.pts, { color: c, weight: 6, opacity: 1 }).addTo(E.capa);
  // Tocar la línea añade un punto ahí
  linea.on('click', function (ev) {
    L.DomEvent.stop(ev);
    var ll = [ev.latlng.lat, ev.latlng.lng], lat0 = ll[0], p = xyM(ll, lat0), mejor = 1, bd = Infinity;
    for (var i = 1; i < E.pts.length; i++) { var d = distSegM(p, xyM(E.pts[i - 1], lat0), xyM(E.pts[i], lat0)); if (d < bd) { bd = d; mejor = i; } }
    E.pts.splice(mejor, 0, [+ll[0].toFixed(6), +ll[1].toFixed(6)]); E.sel = mejor;
    pintarEdicion(); pintarFormEdit();
  });
  E.pts.forEach(function (q, i) {
    var m = L.marker(q, { draggable: true, zIndexOffset: 1000, icon: L.divIcon({ className: '', html: '<div class="hEd' + (i === E.sel ? ' on' : '') + (i === E.ini ? ' ini' : '') + '" style="border-color:' + c + '"></div>', iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(E.capa);
    m.on('drag', function (ev) { var p = ev.target.getLatLng(); E.pts[i] = [+p.lat.toFixed(6), +p.lng.toFixed(6)]; linea.setLatLngs(E.pts); borde.setLatLngs(E.pts); });
    m.on('dragend', function () { E.sel = i; pintarEdicion(); pintarFormEdit(); });
    m.on('click', function () { E.sel = E.sel === i ? -1 : i; pintarEdicion(); pintarFormEdit(); });
  });
}
function pintarFormEdit() {
  var f = $('editForm');
  if (!EDIT) { f.innerHTML = ''; return; }
  var E = EDIT, p = PERROS[E.x.perro];
  f.innerHTML = '<div class="lugForm"><b>✏️ Editando el trayecto de ' + esc(nomC(p)) + '</b>' +
    '<div class="dim" style="margin-top:4px;line-height:1.45">Arrastra los puntos para ponerlos donde fue de verdad. Toca la línea para añadir un punto. Toca un punto para elegirlo y quitarlo o cortar ahí. Si hay un trozo de coche en medio: elige donde empieza, pulsa «✂ Tramo desde aquí», elige donde acaba y quítalo.</div>' +
    '<div class="edKm">' + fmt(kmEdit(), 2) + ' km<small>antes ' + fmt(E.x.km, 2) + ' km</small></div>' +
    (E.ini >= 0 && E.sel >= 0 && E.sel !== E.ini ? '<div class="edBtns"><button id="edTramoSi" class="edCoche">🚗 Quitar el tramo marcado</button><button id="edTramoNo">Cancelar tramo</button></div>'
      : E.ini >= 0 ? '<div class="dim" style="margin-bottom:10px">Ahora toca el punto donde acaba el trozo de coche.</div><div class="edBtns"><button id="edTramoNo">Cancelar tramo</button></div>'
      : E.sel >= 0 ? '<div class="edBtns"><button id="edQuitar">Quitar punto</button><button id="edTramo">✂ Tramo desde aquí</button><button id="edAntes">✂ Quitar lo de antes</button><button id="edDespues">✂ Quitar lo de después</button></div>'
      : '<div class="dim" style="margin-bottom:10px">Ningún punto elegido.</div>') +
    '<div class="bb"><button class="no1" id="edNo">Cancelar</button><button class="ok1" id="edSi">Guardar</button></div></div>';
  var hecho = function () { pintarEdicion(); pintarFormEdit(); };
  if ($('edTramo')) $('edTramo').onclick = function () { E.ini = E.sel; E.sel = -1; hecho(); };
  if ($('edTramoNo')) $('edTramoNo').onclick = function () { E.ini = -1; hecho(); };
  if ($('edTramoSi')) $('edTramoSi').onclick = function () {
    var a = Math.min(E.ini, E.sel), b = Math.max(E.ini, E.sel);
    if (b - a < 1) { toast('Elige dos puntos distintos'); return; }
    // Lo de en medio se quita; el salto entre los dos puntos se dibuja pero no cuenta en los km
    E.salto = (E.salto || 0) + distM(E.pts[a], E.pts[b]) / 1000;
    E.pts = E.pts.slice(0, a + 1).concat(E.pts.slice(b)); E.ini = -1; E.sel = a; hecho();
    toast('🚗 Tramo quitado (' + fmt(kmEdit(), 2) + ' km de paseo)');
  };
  if (E.sel >= 0 && $('edQuitar')) {
    $('edQuitar').onclick = function () { if (E.pts.length > 2) { E.pts.splice(E.sel, 1); E.sel = -1; } else toast('Un trayecto necesita al menos dos puntos'); hecho(); };
    $('edAntes').onclick = function () { if (E.sel >= E.pts.length - 1) { toast('Elige un punto que no sea el último'); return; } E.pts = E.pts.slice(E.sel); E.sel = 0; hecho(); };
    $('edDespues').onclick = function () { if (E.sel < 1) { toast('Elige un punto que no sea el primero'); return; } E.pts = E.pts.slice(0, E.sel + 1); E.sel = E.pts.length - 1; hecho(); };
  }
  $('edNo').onclick = salirEdicion;
  $('edSi').onclick = function () {
    var km = +kmEdit().toFixed(3), x = E.x;
    var y = D.paseos.filter(function (q) { return q.perro === x.perro && q.inicio === x.inicio; })[0] || x;
    var ed = { perro: y.perro, inicio: y.inicio, fin: y.fin, ruta: E.pts, km: km };
    COLA.push({ tipo: 'edicion', ed: ed });
    y.ruta = E.pts; y.km = km; y.editado = 1;
    if (y.mov > 0) y.velMedia = +(km / (y.mov / 3600)).toFixed(1);
    salirEdicion();
    var sy = window.scrollY; todo(); window.scrollTo(0, sy);
    toast('✅ Trayecto guardado · ' + fmt(km, 2) + ' km');
  };
}
function salirEdicion() {
  if (EDIT && EDIT.capa) mapa.removeLayer(EDIT.capa);
  EDIT = null; pintarFormEdit();
}

function filaPaseo(x, cont) {
  var p = PERROS[x.perro];
  var e = document.createElement('div'); e.className = 'p fade'; e.__p = x;
  var tag = '';
  if (x.manual) tag = '<span class="tag manual">' + (x.estado === 'borrado' ? 'Borrado' : (x.estado === 'ok' ? 'Paseo · corregido' : 'Coche · corregido')) + '</span>';
  else if (x.estado === 'coche') tag = '<span class="tag coche">' + (x.carretera ? 'Autovía / nacional' : (x.zonaNo ? 'Zona sin paseos' : (x.cerebro != null ? 'Coche · deducido' : (x.atasco ? 'Coche · atasco' : 'En coche')))) + '</span>';
  else if (x.estado === 'largo') tag = '<span class="tag largo">Más de ' + (x.bici ? (D.ajustes.maxKmBici || 40) + ' km en bici' : D.ajustes.maxKmPorPaseo + ' km') + '</span>';
  if (x.bici && x.estado === 'ok') tag += '<span class="tag bici">🚲 En bici</span>';
  if (x.editado) tag += '<span class="tag manual">Retocado</span>';
  var icono = x.estado === 'coche' ? ico('car') : (x.velMax >= 18 ? ico('run') : ico('paw'));
  var t = x.estado === 'ok' ? dur(tiempoDe(x)) + ' en marcha' : dur(x.fin - x.inicio);
  var btn = x.manual ? '<button class="fix undo">' + ico('undo') + 'Deshacer</button>'
    : (x.estado === 'ok' ? '<button class="fix">' + ico('car') + 'Fue en coche</button>' : '<button class="fix">' + ico('paw') + 'Fue un paseo</button>');
  var colAv = x.estado === 'ok' ? p.color : '#8B969E';
  e.innerHTML = '<div class="av" style="background:color-mix(in srgb,' + colAv + ' 18%,transparent);color:' + colAv + '">' + icono + '</div>' +
    '<div class="m"><div class="t">' + p.nombre + tag + '</div>' +
    '<div class="d">' + (S.tipo === 'dia' ? '' : fechaCorta(x.dia) + ' · ') + hora(x.inicio) + '–' + hora(x.fin) + ' · ' + t + '</div>' +
    '<div class="d">Media ' + fmt(x.velMedia) + ' · máx ' + fmt(x.velMax, 0) + ' km/h' + (x.sube != null ? ' · ⛰ ↑' + x.sube + ' ↓' + x.baja + ' m' : '') + '</div>' +
    (x.estado !== 'ok' && x.motivo && !x.manual ? '<div class="d porque">Por qué: ' + esc(x.motivo.replace(/^Cerebro: /, '')) + '</div>' : '') + btn + '</div>' +
    '<div class="k">' + fmt(x.km, 2) + '<small>km</small></div>';
  e.onclick = function () { seleccionar(x); };
  e.querySelector('.fix').onclick = function (ev) {
    ev.stopPropagation();
    marcar(x, x.manual ? null : (x.estado === 'ok' ? 'coche' : 'ok'));
  };
  cont.appendChild(e);
}

function pintarListas(r, ok) {
  var l = $('lista'); l.innerHTML = '';
  var orden = ok.slice().sort(function (a, b) { return a.inicio - b.inicio; });
  if (!orden.length) l.innerHTML = '<div class="vacio">' + ico('paw') + 'Sin paseos este día</div>';
  var lim = S.verTodos ? orden.length : 40;
  orden.slice(0, lim).forEach(function (x) { filaPaseo(x, l); });
  if (orden.length > lim) {
    var b = document.createElement('button'); b.className = 'mas'; b.textContent = 'Ver los ' + orden.length + ' paseos';
    b.onclick = function () { S.verTodos = true; pintarListas(r, ok); };
    l.appendChild(b);
  }
  $('nPaseos').textContent = ok.length ? ok.length + (ok.length === 1 ? ' paseo' : ' paseos') : '';
  var borr = D.paseos.filter(function (x) { return x.estado === 'borrado' && x.dia >= r.ia && x.dia <= r.ib && (S.perro === 'todos' || x.perro === S.perro); });
  var desc = paseosEn(r, false).concat(borr).sort(function (a, b) { return b.inicio - a.inicio; });
  var d = $('desc'); d.innerHTML = '';
  $('nDesc').textContent = desc.length ? desc.length + ' ›' : '0';
  if (!desc.length) d.innerHTML = '<div class="vacio">Nada descartado</div>';
  desc.slice(0, 60).forEach(function (x) { filaPaseo(x, d); });
}

// ---------- gráfica del día: km por hora ----------
var graficaDia = null;
// Km de cada hora del día: cada paseo reparte sus km entre las horas que dura (cuenta en el día en que empezó)
function kmPorHora(pid, dia) {
  var h = []; for (var i = 0; i < 24; i++) h.push(0);
  var d0 = parse(dia).getTime() / 1000;
  var hr = function (t) { return Math.max(0, Math.min(23, Math.floor((t - d0) / 3600))); };
  D.paseos.forEach(function (x) {
    if (x.perro !== pid || x.dia !== dia || x.estado !== 'ok') return;
    if (x.fin <= x.inicio) { h[hr(x.inicio)] += x.km; return; }
    var total = x.fin - x.inicio, t = x.inicio;
    while (t < x.fin) {
      var hasta = Math.min(d0 + (Math.floor((t - d0) / 3600) + 1) * 3600, x.fin);
      h[hr(t)] += (hasta - t) / total * x.km;
      t = hasta;
    }
  });
  return h;
}
function tramoHoras(hs) {
  var a = 24, b = -1;
  hs.forEach(function (h) { h.forEach(function (k, i) { if (k > 0.005) { a = Math.min(a, i); b = Math.max(b, i); } }); });
  return b < 0 ? null : [Math.max(0, a - 1), Math.min(23, b + 1)];
}
function pintarGraficaDia(r) {
  if (S.tipo !== 'dia') return;
  var cv = $('grafDia'); if (!cv) return;
  if (typeof Chart === 'undefined') { cv.parentNode.innerHTML = '<div class="vacio">Sin conexión para la gráfica</div>'; return; }
  var perros = S.perro === 'todos' ? D.perros : [PERROS[S.perro]];
  var hs = perros.map(function (p) { return kmPorHora(p.id, r.ia); });
  var tr = tramoHoras(hs);
  if (graficaDia) { graficaDia.destroy(); graficaDia = null; }
  cv.parentNode.style.display = tr ? '' : 'none';
  $('grafDiaVacio').style.display = tr ? 'none' : 'block';
  if (!tr) { $('grafDiaSub').textContent = ''; $('grafDiaHint').textContent = ''; return; }
  var horas = []; for (var i = tr[0]; i <= tr[1]; i++) horas.push(i);
  var sets = [];
  perros.forEach(function (p, j) {
    sets.push({ type: 'bar', label: nomC(p), data: horas.map(function (i) { return +hs[j][i].toFixed(2); }), backgroundColor: p.color, borderRadius: 6, borderSkipped: false, maxBarThickness: 22, stack: 'km', yAxisID: 'y', order: 2 });
  });
  perros.forEach(function (p, j) {
    var acc = 0; for (var i = 0; i < tr[0]; i++) acc += hs[j][i];
    sets.push({ type: 'line', label: nomC(p) + ' · acumulado', data: horas.map(function (i) { acc += hs[j][i]; return +acc.toFixed(2); }), borderColor: p.color, backgroundColor: p.color, borderWidth: 2, borderDash: [4, 4], pointRadius: 0, tension: 0.3, yAxisID: 'y2', order: 1 });
  });
  // La hora con más km (sumando los perros que se ven)
  var mejor = horas[0], kmMejor = -1;
  horas.forEach(function (i) { var k = hs.reduce(function (a, h) { return a + h[i]; }, 0); if (k > kmMejor) { kmMejor = k; mejor = i; } });
  $('grafDiaSub').textContent = 'km por hora';
  $('grafDiaHint').textContent = 'Más activos de ' + mejor + ' a ' + (mejor + 1) + ' h (' + fmt(kmMejor) + ' km) · barras: km de cada hora · línea: total acumulado · toca una hora para ver su paseo';
  graficaDia = new Chart(cv, {
    data: { labels: horas.map(function (i) { return i + ' h'; }), datasets: sets },
    options: {
      responsive: true, maintainAspectRatio: false, animation: { duration: 350 },
      interaction: { mode: 'index', intersect: false },
      onClick: function (ev, el) {
        if (!el || !el.length) return;
        var hh = horas[el[0].index], d0 = parse(r.ia).getTime() / 1000, a = d0 + hh * 3600, b = a + 3600;
        var x = paseosEn(r, true).filter(function (q) { return q.inicio < b && q.fin >= a; }).sort(function (p, q) { return q.km - p.km; })[0];
        if (x) seleccionar(x);
      },
      plugins: {
        legend: { display: false },
        tooltip: { backgroundColor: 'rgba(14,18,21,.95)', borderColor: 'rgba(255,255,255,.12)', cornerRadius: 10, borderWidth: 1, padding: 10, titleFont: { weight: '700' },
          callbacks: { title: function (c) { var hh = horas[c[0].dataIndex]; return hh + ':00 – ' + (hh + 1) + ':00'; }, label: function (c) { return ' ' + c.dataset.label + ': ' + fmt(c.parsed.y, 2) + ' km'; } } }
      },
      scales: {
        x: { stacked: true, grid: { display: false }, border: { display: false }, ticks: { color: '#8B969E', font: { size: 11, weight: '600' }, maxRotation: 0, autoSkip: true, maxTicksLimit: 12 } },
        y: { stacked: true, beginAtZero: true, border: { display: false }, grid: { color: 'rgba(255,255,255,.05)' }, ticks: { color: '#59636B', font: { size: 10 }, maxTicksLimit: 5, callback: function (v) { return v + ' km'; } } },
        y2: { position: 'right', beginAtZero: true, border: { display: false }, grid: { display: false }, ticks: { color: '#59636B', font: { size: 10 }, maxTicksLimit: 5, callback: function (v) { return v; } } }
      }
    }
  });
}

// ---------- informe para descargar ----------
// Se hace del periodo y del perro que estás viendo. Sale en HTML (se ve en cualquier sitio y se puede guardar en PDF) o en CSV para Excel.
function esc(s) { return String(s == null ? '' : s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'); }
// Periodo y perro del informe: se eligen en la hoja (cualquier día, mes, año o las fechas que quieras)
var INF = { ia: null, ib: null, perro: 'todos', rapido: 'vista' };
var RAPIDOS = [['vista', 'Lo que ves'], ['hoy', 'Hoy'], ['ayer', 'Ayer'], ['semana', 'Esta semana'], ['mes', 'Este mes'], ['mesAnt', 'Mes pasado'], ['anio', 'Este año'], ['anioAnt', 'Año pasado'], ['todo', 'Todo']];
function rangoDe(ia, ib) {
  if (ib < ia) { var t = ia; ia = ib; ib = t; }
  var hoy = iso(HOY); if (ib > hoy) ib = hoy; if (ia > hoy) ia = hoy;
  var a = parse(ia), b = parse(ib), dias = [];
  for (var d = new Date(a); d <= b; d = sumarDias(d, 1)) dias.push(iso(d));
  return { a: a, b: b, fin: b, ia: ia, ib: ib, dias: dias };
}
function rangoRapido(k) {
  var r = k === 'vista' ? rango(S.tipo, S.off) : k === 'hoy' ? rango('dia', 0) : k === 'ayer' ? rango('dia', 1) : k === 'semana' ? rango('semana', 0)
    : k === 'mes' ? rango('mes', 0) : k === 'mesAnt' ? rango('mes', 1) : k === 'anio' ? rango('anio', 0) : k === 'anioAnt' ? rango('anio', 1) : rango('todo', 0);
  return [r.ia, r.ib];
}
function mayus(t) { return t.charAt(0).toUpperCase() + t.slice(1); }
function etiquetaRango(r) {
  var hoy = iso(HOY), mismoAnio = r.a.getFullYear() === r.b.getFullYear();
  if (r.ia === r.ib) return mayus(r.a.toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  if (mismoAnio && r.ia.slice(5) === '01-01' && (r.ib.slice(5) === '12-31' || r.ib === hoy)) return 'Año ' + r.a.getFullYear() + (r.ib.slice(5) !== '12-31' ? ' (hasta hoy)' : '');
  if (r.ia.slice(8) === '01' && r.ia.slice(0, 7) === r.ib.slice(0, 7) && (sumarDias(r.b, 1).getDate() === 1 || r.ib === hoy)) return mayus(MESES_L[r.a.getMonth()]) + ' de ' + r.a.getFullYear();
  return 'Del ' + r.a.getDate() + ' ' + MESES[r.a.getMonth()] + (mismoAnio ? '' : ' ' + r.a.getFullYear()) + ' al ' + r.b.getDate() + ' ' + MESES[r.b.getMonth()] + ' ' + r.b.getFullYear();
}
function nombreInforme(ext) {
  var r = rangoDe(INF.ia, INF.ib);
  return 'Informe paseos ' + (r.ia === r.ib ? r.ia : r.ia + ' a ' + r.ib) + (INF.perro !== 'todos' && PERROS[INF.perro] ? ' ' + PERROS[INF.perro].nombre : '') + '.' + ext;
}
function datosInforme() {
  var r = rangoDe(INF.ia, INF.ib), pr = INF.perro !== 'todos' && PERROS[INF.perro] ? INF.perro : 'todos';
  return { r: r, et: etiquetaRango(r), perros: pr === 'todos' ? D.perros : [PERROS[pr]], ok: paseosEn(r, true, pr).sort(function (a, b) { return a.inicio - b.inicio; }), desc: paseosEn(r, false, pr) };
}
// Un día: por horas · hasta 2 meses: por días · más: por meses
function cubosInforme(d) {
  var r = d.r, n = r.dias.length;
  if (n === 1) {
    var hs = d.perros.map(function (p) { return kmPorHora(p.id, r.ia); }), tr = tramoHoras(hs) || [7, 22], et = [];
    for (var i = tr[0]; i <= tr[1]; i++) et.push(i + ' h');
    return { titulo: 'Kilómetros por hora', et: et, series: d.perros.map(function (p, j) { return { nombre: p.nombre, color: p.color, v: hs[j].slice(tr[0], tr[1] + 1) }; }) };
  }
  var claves, et2, de;
  if (n <= 62) {
    claves = r.dias;
    et2 = r.dias.map(function (s) { var f = parse(s); return n <= 7 ? f.toLocaleDateString('es-ES', { weekday: 'short' }) + ' ' + f.getDate() : String(f.getDate()); });
    de = function (x) { return x.dia; };
  } else {
    claves = []; et2 = [];
    var varios = r.a.getFullYear() !== r.b.getFullYear();
    for (var m = new Date(r.a.getFullYear(), r.a.getMonth(), 1); m <= r.b; m = new Date(m.getFullYear(), m.getMonth() + 1, 1)) {
      claves.push(iso(m).slice(0, 7)); et2.push(MESES[m.getMonth()] + (varios ? ' ' + String(m.getFullYear()).slice(2) : ''));
    }
    de = function (x) { return x.dia.slice(0, 7); };
  }
  var idx = {}; claves.forEach(function (k, i) { idx[k] = i; });
  return {
    titulo: n <= 62 ? 'Kilómetros por día' : 'Kilómetros por mes', et: et2,
    series: d.perros.map(function (p) {
      var v = claves.map(function () { return 0; });
      d.ok.forEach(function (x) { if (x.perro === p.id) { var i = idx[de(x)]; if (i != null) v[i] += x.km; } });
      return { nombre: p.nombre, color: p.color, v: v };
    })
  };
}
function svgBarras(c) {
  var W = 720, H = 250, iz = 46, ab = 26, ar = 10, n = c.et.length;
  var tot = c.et.map(function (_, i) { return c.series.reduce(function (a, s) { return a + s.v[i]; }, 0); });
  var mx = Math.max.apply(null, tot.concat([0.1])), paso = Math.pow(10, Math.floor(Math.log10(mx)));
  var top = Math.ceil(mx / paso * 2) / 2 * paso;
  var ancho = (W - iz - 6) / n, bw = Math.max(2, Math.min(28, ancho * 0.7));
  var y = function (v) { return ar + (H - ar - ab) * (1 - v / top); };
  var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg" font-family="-apple-system,Helvetica,Arial,sans-serif" font-size="11">';
  for (var g = 0; g <= 4; g++) {
    var v = top * g / 4, yy = y(v).toFixed(1);
    h += '<line x1="' + iz + '" x2="' + W + '" y1="' + yy + '" y2="' + yy + '" stroke="#E5E7EB"/><text x="' + (iz - 6) + '" y="' + (+yy + 4) + '" text-anchor="end" fill="#6B7280">' + fmt(v, top < 4 ? 1 : 0) + ' km</text>';
  }
  var cada = Math.ceil(n / 16);
  c.et.forEach(function (e, i) {
    var x = iz + ancho * i + (ancho - bw) / 2, base = 0;
    c.series.forEach(function (s) {
      var v = s.v[i]; if (v <= 0) return;
      var y1 = y(base + v), y0 = y(base);
      h += '<rect x="' + x.toFixed(1) + '" y="' + y1.toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + Math.max(0.5, y0 - y1).toFixed(1) + '" rx="2" fill="' + s.color + '"/>';
      base += v;
    });
    if (i % cada === 0) h += '<text x="' + (x + bw / 2).toFixed(1) + '" y="' + (H - 8) + '" text-anchor="middle" fill="#6B7280">' + esc(e) + '</text>';
  });
  return h + '</svg>';
}
// Esquema de los recorridos (sin mapa de fondo), solo para un día o una semana
function svgRutas(lista) {
  lista = lista.filter(function (x) { return x.ruta && x.ruta.length > 1; });
  if (!lista.length || lista.length > 300) return '';
  var la0 = 90, la1 = -90, lo0 = 180, lo1 = -180;
  lista.forEach(function (x) { x.ruta.forEach(function (q) { la0 = Math.min(la0, q[0]); la1 = Math.max(la1, q[0]); lo0 = Math.min(lo0, q[1]); lo1 = Math.max(lo1, q[1]); }); });
  var k = Math.cos((la0 + la1) / 2 * Math.PI / 180), w = Math.max(0.0005, (lo1 - lo0) * k), hh = Math.max(0.0005, la1 - la0);
  var W = 720, H = Math.round(Math.min(480, Math.max(220, W * hh / w))), m = 16, s = Math.min((W - 2 * m) / w, (H - 2 * m) / hh);
  var ox = (W - w * s) / 2, oy = (H - hh * s) / 2;
  var P = function (q) { return (ox + (q[1] - lo0) * k * s).toFixed(1) + ',' + (oy + (la1 - q[0]) * s).toFixed(1); };
  var h = '<svg viewBox="0 0 ' + W + ' ' + H + '" xmlns="http://www.w3.org/2000/svg"><rect width="' + W + '" height="' + H + '" rx="12" fill="#F3F4F6"/>';
  lista.forEach(function (x) {
    var paso = Math.max(1, Math.ceil(x.ruta.length / 80)), pts = [];
    for (var i = 0; i < x.ruta.length; i += paso) pts.push(P(x.ruta[i]));
    pts.push(P(x.ruta[x.ruta.length - 1]));
    h += '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + PERROS[x.perro].color + '" stroke-width="3" stroke-linejoin="round" stroke-linecap="round" opacity=".85"/>';
    var a = P(x.ruta[0]).split(',');
    h += '<circle cx="' + a[0] + '" cy="' + a[1] + '" r="4.5" fill="#2BB673" stroke="#fff" stroke-width="1.5"/>';
  });
  var kmLado = (lo1 - lo0) * k * 111.32;
  return h + '<text x="' + (W - 12) + '" y="' + (H - 10) + '" text-anchor="end" font-family="-apple-system,Helvetica,Arial" font-size="11" fill="#6B7280">Ancho ≈ ' + fmt(kmLado) + ' km · punto verde = salida</text></svg>';
}
function informeHTML(pdf) {
  var d = datosInforme(), r = d.r, cb = cubosInforme(d), varios = r.dias.length > 1;
  // En el PDF cada tabla larga se parte en hojas: así el iPhone dibuja una hoja cada vez y no se corta nada
  var CORTE = pdf ? '<!--CORTE-->' : '', FILAS_PAG = 32;
  var titulo = d.et;
  var gen = new Date(), genTxt = gen.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) + ' a las ' + ('0' + gen.getHours()).slice(-2) + ':' + ('0' + gen.getMinutes()).slice(-2);
  var css = 'body{font-family:-apple-system,BlinkMacSystemFont,"Helvetica Neue",Arial,sans-serif;color:#111827;max-width:760px;margin:0 auto;padding:24px 18px 40px;font-variant-numeric:tabular-nums}' +
    'h1{font-size:26px;margin:0 0 2px;letter-spacing:-.5px}h2{font-size:17px;margin:26px 0 10px;padding-bottom:6px;border-bottom:1px solid #E5E7EB}' +
    '.sub{color:#6B7280;font-size:13px}.big{font-size:44px;font-weight:800;letter-spacing:-1.5px;margin:14px 0 2px}.big small{font-size:18px;color:#6B7280;margin-left:4px}' +
    '.cards{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:10px}.c{border:1px solid #E5E7EB;border-top:4px solid var(--c);border-radius:12px;padding:12px}' +
    '.c b{font-size:15px}.c .v{font-size:26px;font-weight:800;margin:4px 0}.c .v small{font-size:13px;color:#6B7280;margin-left:3px}.c div{font-size:12.5px;color:#374151;margin-top:3px}' +
    'table{width:100%;border-collapse:collapse;font-size:12.5px}th{text-align:left;color:#6B7280;font-weight:600;border-bottom:1px solid #E5E7EB;padding:6px 4px}td{border-bottom:1px solid #F3F4F6;padding:6px 4px}td.n,th.n{text-align:right;white-space:nowrap}' +
    '.dot{display:inline-block;width:9px;height:9px;border-radius:50%;margin-right:6px}.ley{display:flex;gap:14px;font-size:12.5px;margin:6px 0 0}svg{width:100%;height:auto;display:block}' +
    '.nota{color:#6B7280;font-size:11.5px;margin-top:22px;line-height:1.5}.tag{font-size:10.5px;background:#EEF2FF;color:#3730A3;border-radius:6px;padding:1px 6px;margin-left:4px}' +
    '@media print{body{padding:0}h2{break-after:avoid}tr,.c{break-inside:avoid}}';
  var h = '<!DOCTYPE html><html lang="es"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>' + esc(nombreInforme('html').replace(/\.html$/, '')) + '</title><style>' + css + '</style></head><body>';
  h += '<div class="sub">Paseos de ' + esc(d.perros.map(function (p) { return p.nombre; }).join(' y ')) + '</div><h1>' + esc(titulo.charAt(0).toUpperCase() + titulo.slice(1)) + '</h1>';
  h += '<div class="sub">Informe generado el ' + genTxt + '</div>';
  var km = sumaKm(d.ok);
  h += '<div class="big">' + fmt(km) + '<small>km</small></div><div class="sub">' + d.ok.length + (d.ok.length === 1 ? ' paseo' : ' paseos') + ' · ' + dur(sumaT(d.ok)) + ' en marcha' + (varios ? ' · media de ' + fmt(km / r.dias.length) + ' km al día' : '') + '</div>';
  // Por perro
  h += '<h2>Por perro</h2><div class="cards">';
  d.perros.forEach(function (p) {
    var l = d.ok.filter(function (x) { return x.perro === p.id; }), k = sumaKm(l);
    var largo = l.reduce(function (a, x) { return !a || x.km > a.km ? x : a; }, null), rap = l.reduce(function (a, x) { return !a || x.velMax > a.velMax ? x : a; }, null);
    var velMed = sumaT(l) > 0 ? k / (sumaT(l) / 3600) : 0;
    h += '<div class="c" style="--c:' + p.color + '"><b><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</b><div class="v">' + fmt(k) + '<small>km</small></div>' +
      '<div>' + l.length + (l.length === 1 ? ' paseo' : ' paseos') + ' · ' + dur(sumaT(l)) + ' en marcha</div>' +
      (velMed ? '<div>Velocidad media ' + fmt(velMed) + ' km/h' + (rap ? ' · máxima ' + fmt(rap.velMax, 0) + ' km/h' : '') + '</div>' : '') +
      (largo ? '<div>Paseo más largo: ' + fmt(largo.km, 2) + ' km' + (varios ? ' (' + esc(fechaCorta(largo.dia)) + ')' : ' (' + hora(largo.inicio) + ')') + '</div>' : '') +
      (varios ? '<div>Media al día: ' + fmt(k / r.dias.length) + ' km</div>' : '') + '</div>';
  });
  h += '</div>';
  // Gráfica
  h += '<h2>' + cb.titulo + '</h2>' + svgBarras(cb) + '<div class="ley">' + cb.series.map(function (s) { return '<span><span class="dot" style="background:' + s.color + '"></span>' + esc(s.nombre) + ' · ' + fmt(s.v.reduce(function (a, b) { return a + b; }, 0)) + ' km</span>'; }).join('') + '</div>';
  // Recorridos
  if (pdf && window.PDF_MAPA) h += '<h2>Recorridos</h2><img src="' + window.PDF_MAPA.src + '" style="width:100%;display:block;border-radius:12px;border:1px solid #E5E7EB"><div class="sub" style="margin-top:6px">' + d.perros.map(function (p) { return '<span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)); }).join(' &nbsp; ') + ' &nbsp;·&nbsp; punto verde = salida</div>';
  else if (r.dias.length <= 7) { var sr = svgRutas(d.ok); if (sr) h += '<h2>Recorridos</h2>' + sr; }
  // Tabla por días o por meses
  if (varios) {
    var porMes = r.dias.length > 62, filas = [];
    if (porMes) {
      var meses = {}; d.ok.forEach(function (x) { meses[x.dia.slice(0, 7)] = 1; });
      Object.keys(meses).sort().forEach(function (m) { filas.push({ t: MESES_L[+m.slice(5) - 1] + ' ' + m.slice(0, 4), l: d.ok.filter(function (x) { return x.dia.slice(0, 7) === m; }) }); });
    } else r.dias.forEach(function (s) { filas.push({ t: fechaCorta(s), l: d.ok.filter(function (x) { return x.dia === s; }) }); });
    var cabT = '<table><tr><th>' + (porMes ? 'Mes' : 'Día') + '</th>' + d.perros.map(function (p) { return '<th class="n"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</th>'; }).join('') + (d.perros.length > 1 ? '<th class="n">Total</th>' : '') + '</tr>';
    h += CORTE + '<h2>' + (porMes ? 'Por meses' : 'Por días') + '</h2>' + cabT;
    filas.forEach(function (f, i) {
      if (pdf && i && i % FILAS_PAG === 0) h += '</table>' + CORTE + cabT;
      h += '<tr><td>' + esc(f.t) + '</td>' + d.perros.map(function (p) { var k = sumaKm(f.l.filter(function (x) { return x.perro === p.id; })); return '<td class="n">' + (k > 0 ? fmt(k) + ' km' : '—') + '</td>'; }).join('') + (d.perros.length > 1 ? '<td class="n"><b>' + (sumaKm(f.l) > 0 ? fmt(sumaKm(f.l)) + ' km' : '—') + '</b></td>' : '') + '</tr>';
    });
    h += '</table>';
  }
  // Lista de paseos
  var MAXF = pdf ? 3000 : 1500;
  h += CORTE + '<h2>Paseos</h2>';
  if (!d.ok.length) h += '<div class="sub">Sin paseos en este periodo.</div>';
  else {
    var cabP = '<table><tr>' + (varios ? '<th>Día</th>' : '') + '<th>Perro</th><th>Hora</th><th class="n">Km</th><th class="n">En marcha</th><th class="n">Media</th><th class="n">Máx</th></tr>';
    h += cabP;
    d.ok.slice(0, MAXF).forEach(function (x, i) {
      if (pdf && i && i % FILAS_PAG === 0) h += '</table>' + CORTE + cabP;
      var p = PERROS[x.perro];
      h += '<tr>' + (varios ? '<td>' + esc(fechaCorta(x.dia)) + '</td>' : '') + '<td><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + (x.manual ? '<span class="tag">corregido</span>' : '') + '</td><td>' + hora(x.inicio) + '–' + hora(x.fin) + '</td>' +
        '<td class="n">' + fmt(x.km, 2) + '</td><td class="n">' + dur(tiempoDe(x)) + '</td><td class="n">' + fmt(x.velMedia) + ' km/h</td><td class="n">' + fmt(x.velMax, 0) + ' km/h</td></tr>';
    });
    h += '</table>';
    if (d.ok.length > MAXF) h += '<div class="sub" style="margin-top:6px">Se muestran los ' + MAXF + ' primeros de ' + d.ok.length + '. La lista completa está en el CSV.</div>';
  }
  // Sueño
  var SD = D.salud || {}, filasS = '';
  d.perros.forEach(function (p) {
    var o = SD[p.id] || {}, l = r.dias.map(function (x) { return o[x]; }).filter(Boolean);
    if (!l.length) return;
    var med = function (k) { var x = l.filter(function (v) { return v[k] != null; }); return x.length ? fmtMin(x.reduce(function (a, v) { return a + v[k]; }, 0) / x.length) : '–'; };
    filasS += '<tr><td><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</td><td class="n">' + med('noche') + '</td><td class="n">' + med('dia') + '</td><td class="n">' + med('calma') + '</td><td class="n">' + med('activo') + '</td><td class="n">' + l.length + '</td></tr>';
  });
  if (filasS) h += CORTE + '<h2>Sueño y descanso' + (varios ? ' (media por día)' : '') + '</h2><table><tr><th>Perro</th><th class="n">Noche</th><th class="n">Siestas</th><th class="n">Descanso</th><th class="n">Activo</th><th class="n">Días</th></tr>' + filasS + '</table>';
  // Descartados
  var dc = d.desc.filter(function (x) { return x.estado === 'coche'; }), dl = d.desc.filter(function (x) { return x.estado === 'largo'; });
  h += '<div class="nota">No cuentan: ' + dc.length + ' trayectos en coche (' + fmt(sumaKm(dc)) + ' km)' + (dl.length ? ' y ' + dl.length + ' recorridos de más de ' + D.ajustes.maxKmPorPaseo + ' km' : '') + '.<br>' +
    'Solo cuentan paseos de ' + D.ajustes.maxKmPorPaseo + ' km o menos. «En marcha» es solo el rato en movimiento. Datos de los collares Tractive.</div>';
  if (pdf) {
    var estilo = '<style>' + acotarCss(css, '.infPdf') + '.infPdf{background:#fff;color:#111827;text-align:left;letter-spacing:0}.infPdf>h2:first-child{margin-top:0}</style>';
    return h.slice(h.indexOf('<body>') + 6).split(CORTE).filter(function (t) { return t.replace(/<[^>]*>/g, '').trim(); })
      .map(function (t) { return estilo + '<div class="infPdf">' + t + '</div>'; });
  }
  return h + '</body></html>';
}
// Pone delante de cada regla del informe «.infPdf» para que no cambie el aspecto del panel mientras se hace el PDF
function acotarCss(css, pre) {
  css = css.replace(/@media print\{[\s\S]*\}\}\s*$/, '');
  return css.split('}').filter(function (r) { return r.indexOf('{') > 0; }).map(function (r) {
    var i = r.indexOf('{');
    return r.slice(0, i).split(',').map(function (x) { x = x.trim(); return x === 'body' ? pre : pre + ' ' + x; }).join(',') + r.slice(i);
  }).join('}') + '}';
}
// Rutas del periodo para dibujar el mapa del PDF (hasta un mes; más sería un borrón)
function rutasMapaPdf() {
  var d = datosInforme();
  if (d.r.dias.length > 31) return [];
  return d.ok.filter(function (x) { return x.ruta && x.ruta.length > 1; }).slice(-300).map(function (x) {
    var paso = Math.max(1, Math.ceil(x.ruta.length / 120)), p = [];
    for (var i = 0; i < x.ruta.length; i += paso) p.push(x.ruta[i]);
    p.push(x.ruta[x.ruta.length - 1]);
    return { c: PERROS[x.perro].color, p: p };
  });
}
function informeCSV() {
  var d = datosInforme(), todos = d.ok.concat(d.desc).sort(function (a, b) { return a.inicio - b.inicio; });
  var EST = { ok: 'Paseo', coche: 'Coche', largo: 'Más de ' + D.ajustes.maxKmPorPaseo + ' km' };
  var q = function (s) { s = String(s); return /[;"\n]/.test(s) ? '"' + s.replace(/"/g, '""') + '"' : s; };
  var filas = [['Fecha', 'Perro', 'Inicio', 'Fin', 'Km', 'Minutos en marcha', 'Media km/h', 'Máx km/h', 'Tipo', 'Corregido a mano'].join(';')];
  todos.forEach(function (x) {
    filas.push([x.dia, PERROS[x.perro] ? PERROS[x.perro].nombre : x.perro, hora(x.inicio), hora(x.fin), fmt(x.km, 3), Math.round(tiempoDe(x) / 60), fmt(x.velMedia), fmt(x.velMax), EST[x.estado] || x.estado, x.manual ? 'Sí' : ''].map(q).join(';'));
  });
  return '﻿' + filas.join('\r\n');
}
function pintarHojaInf() {
  $('infRap').innerHTML = RAPIDOS.map(function (x) { return '<button class="chip' + (INF.rapido === x[0] ? ' on' : '') + '" data-k="' + x[0] + '">' + x[1] + '</button>'; }).join('');
  $('infPerro').innerHTML = '<button class="chip' + (INF.perro === 'todos' ? ' on' : '') + '" data-pi="todos">Los dos</button>' + D.perros.map(function (p) {
    return '<button class="chip' + (INF.perro === p.id ? ' on' : '') + '" style="--c:' + p.color + '" data-pi="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</button>';
  }).join('');
  $('infDe').value = INF.ia; $('infA').value = INF.ib;
  $('infDe').min = $('infA').min = iso(PRIMERO); $('infDe').max = $('infA').max = iso(HOY);
  var r = rangoDe(INF.ia, INF.ib), n = paseosEn(r, true, INF.perro).length;
  $('infTit').textContent = 'Informe · ' + etiquetaRango(r);
  $('infSub').textContent = r.dias.length + (r.dias.length === 1 ? ' día' : ' días') + ' · ' + n + (n === 1 ? ' paseo' : ' paseos') + ' · ' + fmt(sumaKm(paseosEn(r, true, INF.perro))) + ' km';
  Array.prototype.forEach.call($('infRap').children, function (b) { b.onclick = function () { INF.rapido = b.getAttribute('data-k'); var x = rangoRapido(INF.rapido); INF.ia = x[0]; INF.ib = x[1]; pintarHojaInf(); }; });
  Array.prototype.forEach.call($('infPerro').children, function (b) { b.onclick = function () { INF.perro = b.getAttribute('data-pi'); pintarHojaInf(); }; });
}
function fechasHoja() {
  var a = $('infDe').value, b = $('infA').value;
  if (!a || !b) return;
  INF.ia = a; INF.ib = b; INF.rapido = '';
  pintarHojaInf();
}
$('infDe').onchange = fechasHoja; $('infA').onchange = fechasHoja;
function abrirInforme() {
  INF.rapido = 'vista'; INF.perro = S.perro;
  var x = rangoRapido('vista'); INF.ia = x[0]; INF.ib = x[1];
  pintarHojaInf();
  $('infSheet').classList.add('on');
}
function pedirInforme(f) {
  $('infSheet').classList.remove('on');
  if (!f) return;
  try {
    if (f === 'pdf') {
      PDF_PEND = { nombre: nombreInforme('pdf') };
      window.PDF_MAPA = null;
      $('pdfPasos').innerHTML = '';
      pdfPaso('Pedido: ' + PDF_PEND.nombre);
      COLA.push({ tipo: 'pdf', rutas: rutasMapaPdf() });
      return;
    }
    var texto = f === 'csv' ? informeCSV() : informeHTML();
    COLA.push({ tipo: 'exportar', nombre: nombreInforme(f), texto: texto });
    toast('Preparando el informe…');
  } catch (e) { toast('⚠️ No se pudo hacer el informe: ' + e.message); }
}
$('informeBtn').onclick = abrirInforme;
Array.prototype.forEach.call(document.querySelectorAll('#infSheet .infBtn'), function (b) { b.onclick = function (ev) { ev.stopPropagation(); pedirInforme(b.getAttribute('data-f')); }; });
$('infSheet').onclick = function (ev) { if (ev.target === this) pedirInforme(''); };
window.informeRes = function (t) { toast(t); };
// Pasos del informe a la vista: si algo falla se ve dónde. Si pasa mucho rato sin avanzar, también se avisa.
var PDF_T = null, PDF_ULT = 0;
function pdfPaso(t, fin, mal) {
  $('pdfOv').classList.add('on');
  $('pdfPasos').innerHTML += '<div class="' + (mal ? 'mal' : (fin ? 'bien' : '')) + '">' + (mal ? '⚠️ ' : (fin ? '✅ ' : '• ')) + esc(t) + '</div>';
  $('pdfPasos').scrollTop = 99999;
  $('pdfTit').textContent = mal ? 'No se pudo hacer el informe' : (fin ? 'Informe listo' : 'Haciendo el informe…');
  $('pdfCerrar').style.display = (fin || mal) ? '' : 'none';
  PDF_ULT = Date.now(); clearInterval(PDF_T);
  var avisado = false;
  if (!fin && !mal) PDF_T = setInterval(function () {
    var quieto = Date.now() - PDF_ULT, vivo = window.LATIDO && Date.now() - window.LATIDO < 5000;
    if (!avisado && quieto > 10000 && $('refrescar').classList.contains('gira')) { avisado = true; $('pdfPasos').innerHTML += '<div>• La app está terminando de actualizar los paseos; el informe sigue en cuanto acabe…</div>'; }
    if (quieto > 90000) { clearInterval(PDF_T); pdfPaso(vivo ? 'Lleva 90 s sin avanzar aunque la app responde. Vuelve a probar; si se repite, mándame esta captura' : 'La app no responde desde hace ' + Math.round((Date.now() - (window.LATIDO || PDF_ULT)) / 1000) + ' s. Cierra el script y ábrelo otra vez', false, true); }
  }, 3000);
  return 'ok';
}
window.pdfPaso = pdfPaso;
$('pdfCerrar').onclick = function () { $('pdfOv').classList.remove('on'); };
// PDF: se dibuja el informe en una hoja A4 dentro del panel (html2pdf) y el script lo guarda en Archivos
var PDF_PEND = null;
window.pdfFallo = function (t) { PDF_PEND = null; pdfPaso(t, false, true); return 'ok'; };
window.hacerPdf = function () {
  if (!PDF_PEND) return;
  var p = PDF_PEND; PDF_PEND = null;
  if (!window.jspdf || !window.jspdf.jsPDF) { pdfPaso('La herramienta del PDF no está cargada. Vuelve a probar', false, true); return; }
  pdfPaso('Escribiendo el PDF…');
  if (p.cartel) {
    var cl = 'perfil|' + p.cartel, fo = fotosDe(cl);
    if (!fo.length) Object.keys(((D.usr || {}).fotos) || {}).forEach(function (k) { if (k.split('|')[1] === p.cartel) { fo = D.usr.fotos[k]; cl = k; } });
    fotoGrande(cl).then(function (img) {
      try { var b = pdfCartel(p.cartel, img); window.PDF_B64 = b; pdfPaso('Cartel listo. Guardándolo…'); COLA.push({ tipo: 'pdfListo', nombre: p.nombre, n: b.length }); }
      catch (e) { pdfPaso('Error al hacer el cartel: ' + (e && e.message || e), false, true); }
    });
    return 'ok';
  }
  setTimeout(function () {
    try {
      var b64 = p.libro ? pdfLibro(p.libro) : (p.vet ? pdfVet(p.vet) : pdfInforme());
      window.PDF_B64 = b64;
      pdfPaso('PDF escrito (' + Math.max(1, Math.round(b64.length * 0.75 / 1024)) + ' KB). Guardándolo…');
      COLA.push({ tipo: 'pdfListo', nombre: p.nombre, n: b64.length, semanal: p.semanal || null, mensual: p.mensual || null });
    } catch (e) { pdfPaso('Error al escribir el PDF: ' + (e && e.message || e), false, true); }
  }, 30);
  return 'ok';
};
// Foto grande para el cartel (la de verdad si está en el iPhone; si no, la miniatura)
function fotoGrande(clave) {
  return new Promise(function (ok) {
    var l = fotosDe(clave), f = l[l.length - 1];
    if (!f) { ok(null); return; }
    var img = new Image(), listo = false;
    var fin = function (src, w, h) { if (listo) return; listo = true; ok(src ? { src: src, w: w, h: h } : null); };
    img.onload = function () { try { var k = Math.min(1, 1400 / Math.max(img.width, img.height)), cv = document.createElement('canvas'); cv.width = Math.round(img.width * k); cv.height = Math.round(img.height * k); cv.getContext('2d').drawImage(img, 0, 0, cv.width, cv.height); fin(cv.toDataURL('image/jpeg', 0.85), cv.width, cv.height); } catch (e) { fin(f.th, 1, 1); } };
    img.onerror = function () { var t = new Image(); t.onload = function () { fin(f.th, t.width, t.height); }; t.onerror = function () { fin(null); }; t.src = f.th; };
    img.src = location.protocol === 'file:' ? 'fotos/' + f.id + '.jpg' : f.th;
    setTimeout(function () { fin(f.th, 1, 1); }, 6000);
  });
}
// Utilidades comunes para los PDF del cartel y del veterinario
function kitPdf() {
  var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true }), K = { doc: doc, M: 14, W: 210, y: 18 };
  K.T = function (t) { return String(t == null ? '' : t).replace(/[–—]/g, '-').replace(/…/g, '...').replace(/[←-⯿️]/g, '').replace(/[\uD800-\uDFFF]/g, '').trim(); };
  K.rgb = function (h) { h = String(h || '#000').replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; };
  K.col = function (fn, h) { var c = K.rgb(h); doc[fn](c[0], c[1], c[2]); };
  K.letra = function (t, e, c) { doc.setFont('helvetica', e || 'normal'); doc.setFontSize(t); K.col('setTextColor', c || '#111827'); };
  K.txt = function (t, x, y, o) { doc.text(K.T(t), x, y, o || {}); };
  K.sitio = function (h) { if (K.y + h > 280) { doc.addPage(); K.y = 18; } };
  K.seccion = function (t) { K.sitio(16); K.y += 4; K.letra(12.5, 'bold'); K.txt(t, K.M, K.y); K.y += 2.2; K.col('setDrawColor', '#E5E7EB'); doc.setLineWidth(0.3); doc.line(K.M, K.y, K.W - K.M, K.y); K.y += 6; };
  K.linea = function (a, b) { K.sitio(6); K.letra(9.5, 'normal', '#6B7280'); K.txt(a, K.M, K.y); K.letra(9.5, 'bold'); K.txt(b, K.M + 55, K.y); K.y += 5.6; };
  K.tabla = function (cols, filas) {
    var cab = function () { K.letra(8.5, 'bold', '#6B7280'); var x = K.M; cols.forEach(function (c) { K.txt(c[0], x + 1, K.y); x += c[1]; }); K.y += 2; K.col('setDrawColor', '#E5E7EB'); doc.line(K.M, K.y, K.W - K.M, K.y); K.y += 4.4; };
    K.sitio(14); cab();
    filas.forEach(function (f) { if (K.y + 6 > 280) { doc.addPage(); K.y = 18; cab(); } var x = K.M; K.letra(9, 'normal'); f.forEach(function (v, j) { K.txt(v, x + 1, K.y, { maxWidth: cols[j][1] - 2 }); x += cols[j][1]; }); K.y += 6; });
  };
  K.salida = function () { var u = doc.output('datauristring'); return u.slice(u.indexOf(',') + 1); };
  return K;
}
function pdfCartel(pid, foto) {
  var K = kitPdf(), doc = K.doc, p = PERROS[pid], c = cartDe(pid), u = D.usr || {};
  K.col('setFillColor', '#DC2626'); doc.rect(0, 0, 210, 42, 'F');
  K.letra(40, 'bold', '#FFFFFF'); K.txt('SE BUSCA', 105, 22, { align: 'center' });
  K.letra(16, 'bold', '#FFFFFF'); K.txt('PERRO PERDIDO', 105, 33, { align: 'center' });
  var y = 50;
  if (foto && foto.src) { var mw = 150, mh = 105, k = Math.min(mw / (foto.w || 1), mh / (foto.h || 1)), w = (foto.w || 1) * k, h = (foto.h || 1) * k; if (foto.w <= 1) { w = mh; h = mh; } try { doc.addImage(foto.src, 'JPEG', 105 - w / 2, y, w, h); } catch (e) {} y += h + 12; }
  else y += 8;
  K.letra(38, 'bold'); K.txt(mayus(p.nombre.toLowerCase()), 105, y, { align: 'center' }); y += 10;
  K.letra(13, 'normal', '#374151');
  var datos = [c.desc, c.nac ? edad(c.nac) : '', c.chip ? 'Chip: ' + c.chip : '', 'Lleva un collar GPS Tractive'].filter(Boolean);
  datos.forEach(function (t) { var ls = doc.splitTextToSize(K.T(t), 170); doc.text(ls, 105, y, { align: 'center' }); y += 6.5 * ls.length; });
  // Visto por última vez
  var vis = '', c2 = AHORA && (AHORA.collares || []).filter(function (q) { return q.id === pid && q.pos; })[0];
  if (c2) { var si = sitioDe([c2.pos.lat, c2.pos.lon]); vis = 'Visto por última vez: ' + (si ? si.nombre + ', ' : '') + 'a las ' + hora(c2.pos.t) + ' del ' + fechaCorta(iso(new Date(c2.pos.t * 1000))); }
  if (vis) { y += 4; K.letra(12, 'bold', '#B91C1C'); var lv = doc.splitTextToSize(K.T(vis), 170); doc.text(lv, 105, y, { align: 'center' }); y += 6 * lv.length; }
  y = Math.max(y + 8, 232);
  K.col('setFillColor', '#111827'); doc.roundedRect(20, y, 170, 36, 4, 4, 'F');
  K.letra(13, 'bold', '#FFFFFF'); K.txt('SI LO VES, LLAMA', 105, y + 11, { align: 'center' });
  K.letra(28, 'bold', '#FFFFFF'); K.txt(u.telefono || 'Pon tu teléfono en Collares > Objetivos y avisos', 105, y + 26, { align: 'center' });
  K.letra(8, 'normal', '#9CA3AF'); K.txt('Gracias por ayudar. ' + new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }), 105, 290, { align: 'center' });
  return K.salida();
}
function pdfVeterinario(pid) {
  var p = PERROS[pid];
  PDF_PEND = { nombre: 'Informe veterinario ' + p.nombre + ' ' + iso(HOY) + '.pdf', vet: pid };
  window.PDF_MAPA = null;
  $('pdfPasos').innerHTML = '';
  pdfPaso('Informe para el veterinario de ' + p.nombre);
  COLA.push({ tipo: 'pdf', rutas: [] });
}
function pdfVet(pid) {
  var K = kitPdf(), doc = K.doc, p = PERROS[pid], c = cartDe(pid), M = K.M;
  K.col('setFillColor', p.color); doc.rect(0, 0, 210, 3, 'F');
  K.letra(9, 'normal', '#6B7280'); K.txt('Informe para el veterinario', M, K.y); K.y += 8;
  K.letra(22, 'bold'); K.txt(mayus(p.nombre.toLowerCase()), M, K.y); K.y += 6;
  K.letra(9, 'normal', '#6B7280'); K.txt('Generado el ' + new Date().toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) + ' con los datos del collar Tractive y lo apuntado por el dueño', M, K.y); K.y += 6;
  K.seccion('Ficha');
  var pesos = c.peso.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; }), ult = pesos[pesos.length - 1];
  if (c.nac) K.linea('Nacimiento', fechaLarga(c.nac) + ' (' + edad(c.nac) + ')');
  if (c.desc) K.linea('Raza y señas', c.desc);
  if (c.chip) K.linea('Chip', c.chip);
  if (ult) K.linea('Peso actual', fmt(ult.kg, 1) + ' kg (' + fechaLarga(ult.d) + ')');
  if (c.adulto) K.linea('Peso adulto esperado', fmt(+c.adulto, 1) + ' kg');
  if (c.comida && c.comida.gramos) K.linea('Comida', (c.comida.nombre ? c.comida.nombre + ', ' : '') + c.comida.gramos + ' g al día');
  if (pesos.length > 1) { K.seccion('Peso'); K.tabla([['Fecha', 60], ['Kg', 40]], pesos.slice(-12).map(function (w) { return [fechaLarga(w.d), fmt(w.kg, 1)]; })); }
  if (c.vac.length) { K.seccion('Vacunas'); K.tabla([['Vacuna', 70], ['Puesta', 50], ['Próxima', 50]], c.vac.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (v) { return [v.nombre, fechaLarga(v.fecha), v.prox ? fechaLarga(v.prox) : '-']; })); }
  if (c.trat.length) { K.seccion('Desparasitaciones'); K.tabla([['Tipo', 50], ['Producto', 60], ['Fecha', 40], ['Cada', 25]], c.trat.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (t) { return [t.tipo, t.producto || '-', fechaLarga(t.fecha), t.cada + ' días']; })); }
  // Actividad y descanso de los últimos 6 meses, por mes
  K.seccion('Actividad y descanso (últimos 6 meses, media por día)');
  var SD = (D.salud || {})[pid] || {}, HR = (((D.saludMed || {})[pid]) || {}).restingHeartRate || {}, filas = [];
  for (var i = 5; i >= 0; i--) {
    var m0 = new Date(HOY.getFullYear(), HOY.getMonth() - i, 1), m1 = new Date(m0.getFullYear(), m0.getMonth() + 1, 0), dias = [];
    for (var d = new Date(m0); d <= m1 && d <= HOY; d = sumarDias(d, 1)) if (iso(d) >= D.dias[0]) dias.push(iso(d));
    if (!dias.length) continue;
    var ok = D.paseos.filter(function (x) { return x.perro === pid && x.estado === 'ok' && dias.indexOf(x.dia) >= 0; });
    var su = dias.map(function (dd) { var v = SD[dd]; return v && (v.noche != null || v.dia != null) ? (v.noche || 0) + (v.dia || 0) : null; }).filter(function (v) { return v != null; });
    var hr = dias.map(function (dd) { return HR[dd] ? HR[dd].v : null; }).filter(function (v) { return v != null; });
    filas.push([mayus(MESES_L[m0.getMonth()]) + ' ' + m0.getFullYear(), fmt(sumaKm(ok) / dias.length) + ' km', dur(sumaT(ok) / dias.length), su.length ? fmtMin(su.reduce(function (a, b) { return a + b; }, 0) / su.length) : '-', hr.length ? Math.round(hr.reduce(function (a, b) { return a + b; }, 0) / hr.length) + ' ppm' : '-']);
  }
  K.tabla([['Mes', 42], ['Paseo', 30], ['En marcha', 32], ['Sueño', 30], ['Pulso reposo', 36]], filas);
  var td = (D.tendencias || []).filter(function (t) { return t.perro === pid; });
  if (td.length) { K.seccion('Cambios recientes'); td.forEach(function (t) { K.sitio(8); K.letra(9.5, 'normal'); var ls = doc.splitTextToSize(K.T('- ' + capN(t.texto)), 182); doc.text(ls, M, K.y); K.y += 5 * ls.length + 1; }); }
  // Síntomas y notas de los últimos 90 días
  var ns = [], N = (D.usr || {}).notas || {};
  Object.keys(N).sort().forEach(function (dd) { if (dd >= iso(sumarDias(HOY, -90))) N[dd].forEach(function (n) { if (!n.perro || n.perro === pid) ns.push([fechaLarga(dd) + ' ' + hora(n.t), n.txt]); }); });
  if (ns.length) { K.seccion('Síntomas y notas (últimos 90 días)'); K.tabla([['Cuándo', 45], ['Nota', 137]], ns.reverse()); }
  if (c.vet && c.vet.notas) { K.seccion('Otras notas'); K.letra(9.5, 'normal'); var lv = doc.splitTextToSize(K.T(c.vet.notas), 182); K.sitio(lv.length * 5); doc.text(lv, M, K.y); K.y += lv.length * 5; }
  K.sitio(14); K.y += 6; K.letra(8, 'normal', '#9CA3AF');
  doc.text(doc.splitTextToSize('La actividad, el sueño y el pulso en reposo los mide el collar Tractive (no es un aparato médico). Los síntomas y datos de la cartilla los apunta el dueño.', 182), M, K.y);
  return K.salida();
}

// Informe en PDF dibujado a mano: cabecera, total, tarjetas por perro, gráfica, mapa y tablas con saltos de página
function pdfInforme() {
  var d = datosInforme(), r = d.r, cb = cubosInforme(d), varios = r.dias.length > 1;
  var doc = new window.jspdf.jsPDF({ unit: 'mm', format: 'a4', compress: true });
  var M = 14, W = 210, AN = W - 2 * M, ABAJO = 282, y = 16;
  function T(t) { return String(t == null ? '' : t).replace(/[–—]/g, '-').replace(/…/g, '...').replace(/≈/g, '~').replace(/[›»]/g, '>').replace(/[‹«]/g, '<').replace(/[←-⯿️]/g, '').replace(/[\uD800-\uDFFF]/g, '').trim(); }
  function rgb(h) { h = String(h || '#000000').replace('#', ''); return [parseInt(h.substr(0, 2), 16), parseInt(h.substr(2, 2), 16), parseInt(h.substr(4, 2), 16)]; }
  function col(fn, h) { var c = rgb(h); doc[fn](c[0], c[1], c[2]); }
  function letra(tam, estilo, c) { doc.setFont('helvetica', estilo || 'normal'); doc.setFontSize(tam); col('setTextColor', c || '#111827'); }
  function txt(t, x, yy, o) { doc.text(T(t), x, yy, o || {}); }
  function ancho(t) { return doc.getTextWidth(T(t)); }
  function sitio(h) { if (y + h > ABAJO) { doc.addPage(); y = 18; return true; } return false; }
  function punto(x, yy, c) { col('setFillColor', c); doc.circle(x, yy, 1.15, 'F'); }
  function seccion(t, alto) {
    sitio(14 + (alto || 0)); y += 5;
    letra(12.5, 'bold'); txt(t, M, y); y += 2.2;
    col('setDrawColor', '#E5E7EB'); doc.setLineWidth(0.3); doc.line(M, y, W - M, y); y += 6;
  }
  // Tabla con cabecera que se repite en cada hoja. cols: [{t, w, der}]; filas: [[{v, c (punto de color), b (negrita)}]]
  function tabla(cols, filas) {
    var alto = 6.4;
    function cabecera() {
      letra(8.5, 'bold', '#6B7280');
      var x = M; cols.forEach(function (c) { txt(c.t, c.der ? x + c.w - 1 : x + 1, y, c.der ? { align: 'right' } : {}); x += c.w; });
      y += 2; col('setDrawColor', '#E5E7EB'); doc.setLineWidth(0.3); doc.line(M, y, M + cols.reduce(function (a, c) { return a + c.w; }, 0), y); y += 4.4;
    }
    sitio(alto * 3); cabecera();
    filas.forEach(function (f, i) {
      if (sitio(alto)) cabecera();
      if (i % 2) { col('setFillColor', '#F9FAFB'); doc.rect(M, y - 4.3, cols.reduce(function (a, c) { return a + c.w; }, 0), alto, 'F'); }
      var x = M;
      f.forEach(function (cel, j) {
        var c = cols[j], tx = c.der ? x + c.w - 1 : x + 1;
        letra(9, cel.b ? 'bold' : 'normal', '#111827');
        if (cel.c) { punto(tx + 1.2, y - 1.15, cel.c); tx += 3.6; }
        txt(cel.v, tx, y, c.der ? { align: 'right' } : {});
        x += c.w;
      });
      y += alto;
    });
    y += 1;
  }
  var nombres = d.perros.map(function (p) { return p.nombre; }).join(' y ');
  var gen = new Date(), genTxt = gen.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' }) + ' a las ' + ('0' + gen.getHours()).slice(-2) + ':' + ('0' + gen.getMinutes()).slice(-2);
  // --- Cabecera ---
  col('setFillColor', '#46D483'); doc.rect(0, 0, W, 3, 'F');
  letra(9, 'normal', '#6B7280'); txt('Paseos de ' + nombres, M, y); y += 8;
  letra(20, 'bold'); txt(mayus(d.et), M, y); y += 6;
  letra(9, 'normal', '#6B7280'); txt('Informe generado el ' + genTxt, M, y); y += 14;
  var km = sumaKm(d.ok);
  letra(30, 'bold'); txt(fmt(km), M, y); var wk = ancho(fmt(km));
  letra(13, 'bold', '#6B7280'); txt('km', M + wk + 2, y); y += 6.5;
  letra(10, 'normal', '#374151');
  txt(d.ok.length + (d.ok.length === 1 ? ' paseo' : ' paseos') + ' · ' + dur(sumaT(d.ok)) + ' en marcha' + (varios ? ' · media de ' + fmt(km / r.dias.length) + ' km al día' : ''), M, y); y += 3;
  // --- Por perro ---
  var lineas = d.perros.map(function (p) {
    var l = d.ok.filter(function (x) { return x.perro === p.id; }), k = sumaKm(l);
    var largo = l.reduce(function (a, x) { return !a || x.km > a.km ? x : a; }, null), rap = l.reduce(function (a, x) { return !a || x.velMax > a.velMax ? x : a; }, null);
    var vmed = sumaT(l) > 0 ? k / (sumaT(l) / 3600) : 0, t = [];
    t.push(l.length + (l.length === 1 ? ' paseo' : ' paseos') + ' · ' + dur(sumaT(l)) + ' en marcha');
    if (vmed) t.push('Media ' + fmt(vmed) + ' km/h' + (rap ? ' · máxima ' + fmt(rap.velMax, 0) + ' km/h' : ''));
    if (largo) t.push('Más largo: ' + fmt(largo.km, 2) + ' km' + (varios ? ' (' + fechaCorta(largo.dia) + ')' : ' (' + hora(largo.inicio) + ')'));
    if (varios) t.push('Media al día: ' + fmt(k / r.dias.length) + ' km');
    return { p: p, k: k, t: t };
  });
  var nC = lineas.length, gap = 4, cw = (AN - gap * (nC - 1)) / nC, ch = 17 + 4.6 * Math.max.apply(null, lineas.map(function (l) { return l.t.length; }));
  seccion('Por perro', ch);
  lineas.forEach(function (l, i) {
    var x = M + i * (cw + gap);
    col('setDrawColor', '#E5E7EB'); doc.setLineWidth(0.3); doc.roundedRect(x, y - 4, cw, ch, 2.5, 2.5, 'S');
    col('setFillColor', l.p.color); doc.rect(x + 0.2, y - 4, cw - 0.4, 1.4, 'F');
    punto(x + 4.5, y + 1.6, l.p.color); letra(11, 'bold'); txt(l.p.nombre, x + 7.5, y + 2.6);
    letra(18, 'bold'); txt(fmt(l.k), x + 4, y + 10.5); var w2 = ancho(fmt(l.k)); letra(9, 'bold', '#6B7280'); txt('km', x + 5.5 + w2, y + 10.5);
    letra(8.5, 'normal', '#374151');
    l.t.forEach(function (t, j) { txt(t, x + 4, y + 15.8 + j * 4.6, { maxWidth: cw - 7 }); });
  });
  y += ch;
  // --- Gráfica ---
  var GH = 58; seccion(cb.titulo, GH);
  (function () {
    var x0 = M + 13, gw = AN - 13, top = y, base = y + GH - 12, n = cb.et.length;
    var tot = cb.et.map(function (_, i) { return cb.series.reduce(function (a, s) { return a + s.v[i]; }, 0); });
    var mx = Math.max.apply(null, tot.concat([0.1])), paso = Math.pow(10, Math.floor(Math.log10(mx))), tope = Math.ceil(mx / paso * 2) / 2 * paso;
    var yv = function (v) { return base - (base - top) * v / tope; };
    letra(7.5, 'normal', '#6B7280'); doc.setLineWidth(0.2);
    for (var g = 0; g <= 4; g++) { var v = tope * g / 4, yy = yv(v); col('setDrawColor', '#E5E7EB'); doc.line(x0, yy, W - M, yy); txt(fmt(v, tope < 4 ? 1 : 0), x0 - 2, yy + 1, { align: 'right' }); }
    var an = gw / n, bw = Math.max(0.8, Math.min(9, an * 0.68)), cada = Math.ceil(n / 16);
    cb.et.forEach(function (e, i) {
      var x = x0 + an * i + (an - bw) / 2, acc = 0;
      cb.series.forEach(function (s) { var v = s.v[i]; if (v <= 0) return; col('setFillColor', s.color); doc.rect(x, yv(acc + v), bw, Math.max(0.2, yv(acc) - yv(acc + v)), 'F'); acc += v; });
      if (i % cada === 0) { letra(7, 'normal', '#6B7280'); txt(e, x + bw / 2, base + 4, { align: 'center' }); }
    });
    letra(7, 'normal', '#9CA3AF'); txt('km', x0 - 2, top - 2, { align: 'right' });
    y = base + 9.5; var x = M;
    cb.series.forEach(function (s) { punto(x + 1.2, y - 1.15, s.color); letra(8.5, 'normal', '#374151'); var t = s.nombre + ' · ' + fmt(s.v.reduce(function (a, b) { return a + b; }, 0)) + ' km'; txt(t, x + 3.6, y); x += 3.6 + ancho(t) + 7; });
    y += 2;
  })();
  // --- Mapa ---
  if (window.PDF_MAPA && window.PDF_MAPA.src) {
    var im = window.PDF_MAPA, mh = Math.min(150, AN * im.h / im.w), mw = mh * im.w / im.h;
    seccion('Recorridos', mh + 6);
    doc.addImage(im.src, 'JPEG', M + (AN - mw) / 2, y - 2, mw, mh);
    y += mh + 2; var xx = M;
    d.perros.forEach(function (p) { punto(xx + 1.2, y - 1.15, p.color); letra(8.5, 'normal', '#374151'); txt(p.nombre, xx + 3.6, y); xx += 3.6 + ancho(p.nombre) + 6; });
    punto(xx + 1.2, y - 1.15, '#2BB673'); txt('salida', xx + 3.6, y); y += 3;
  }
  // --- Por días / meses ---
  if (varios) {
    var porMes = r.dias.length > 62, filas = [];
    if (porMes) {
      var meses = {}; d.ok.forEach(function (x) { meses[x.dia.slice(0, 7)] = 1; });
      Object.keys(meses).sort().forEach(function (m) { filas.push({ t: mayus(MESES_L[+m.slice(5) - 1]) + ' ' + m.slice(0, 4), l: d.ok.filter(function (x) { return x.dia.slice(0, 7) === m; }) }); });
    } else r.dias.forEach(function (sd) { filas.push({ t: fechaCorta(sd), l: d.ok.filter(function (x) { return x.dia === sd; }) }); });
    var cw2 = d.perros.length > 1 ? 30 : 40;
    var cols = [{ t: porMes ? 'Mes' : 'Día', w: 44 }].concat(d.perros.map(function (p) { return { t: p.nombre, w: cw2, der: true }; }));
    if (d.perros.length > 1) cols.push({ t: 'Total', w: cw2, der: true });
    seccion(porMes ? 'Por meses' : 'Por días', 20);
    tabla(cols, filas.map(function (f) {
      var fila = [{ v: f.t }].concat(d.perros.map(function (p) { var k = sumaKm(f.l.filter(function (x) { return x.perro === p.id; })); return { v: k > 0 ? fmt(k) + ' km' : '-' }; }));
      if (d.perros.length > 1) { var k = sumaKm(f.l); fila.push({ v: k > 0 ? fmt(k) + ' km' : '-', b: true }); }
      return fila;
    }));
  }
  // --- Paseos ---
  seccion('Paseos', 20);
  if (!d.ok.length) { letra(9.5, 'normal', '#6B7280'); txt('Sin paseos en este periodo.', M, y); y += 6; }
  else {
    var cp = (varios ? [{ t: 'Día', w: 32 }] : []).concat([{ t: 'Perro', w: 28 }, { t: 'Hora', w: 26 }, { t: 'Km', w: 18, der: true }, { t: 'En marcha', w: 24, der: true }, { t: 'Media', w: 25, der: true }, { t: 'Máx', w: 22, der: true }]);
    tabla(cp, d.ok.slice(0, 3000).map(function (x) {
      var p = PERROS[x.perro];
      return (varios ? [{ v: fechaCorta(x.dia) }] : []).concat([{ v: p.nombre + (x.manual ? ' *' : '') + (x.editado ? ' (r)' : ''), c: p.color }, { v: hora(x.inicio) + '-' + hora(x.fin) }, { v: fmt(x.km, 2) }, { v: dur(tiempoDe(x)) }, { v: fmt(x.velMedia) + ' km/h' }, { v: fmt(x.velMax, 0) + ' km/h' }]);
    }));
  }
  // --- Sueño ---
  var SD = D.salud || {}, filasS = [];
  d.perros.forEach(function (p) {
    var o = SD[p.id] || {}, l = r.dias.map(function (x) { return o[x]; }).filter(Boolean);
    if (!l.length) return;
    var med = function (k) { var x = l.filter(function (v) { return v[k] != null; }); return x.length ? fmtMin(x.reduce(function (a, v) { return a + v[k]; }, 0) / x.length) : '-'; };
    filasS.push([{ v: p.nombre, c: p.color }, { v: med('noche') }, { v: med('dia') }, { v: med('calma') }, { v: med('activo') }, { v: String(l.length) }]);
  });
  if (filasS.length) {
    seccion('Sueño y descanso' + (varios ? ' (media por día)' : ''), 16);
    tabla([{ t: 'Perro', w: 40 }, { t: 'Noche', w: 26, der: true }, { t: 'Siestas', w: 26, der: true }, { t: 'Descanso', w: 28, der: true }, { t: 'Activo', w: 26, der: true }, { t: 'Días', w: 20, der: true }], filasS);
  }
  // --- Fotos ---
  var fotosP = [];
  Object.keys(((D.usr || {}).fotos) || {}).forEach(function (k) {
    var pz = k.split('|'), t = +pz[2], dd = iso(new Date(t * 1000));
    if (dd >= r.ia && dd <= r.ib && (INF.perro === 'todos' || pz[1] === INF.perro)) D.usr.fotos[k].forEach(function (f) { fotosP.push({ f: f, t: t, perro: pz[1] }); });
  });
  if (fotosP.length) {
    fotosP.sort(function (a, b) { return a.t - b.t; });
    var lado = (AN - 3 * 4) / 4;
    seccion('Fotos', lado + 8);
    fotosP.slice(0, 40).forEach(function (o, i) {
      var col = i % 4; if (col === 0 && i) { y += lado + 9; sitio(lado + 9); }
      var x0 = M + col * (lado + 4);
      try { doc.addImage(o.f.th, 'JPEG', x0, y - 2, lado, lado); } catch (e) {}
      letra(7.5, 'normal', '#6B7280'); txt(fechaCorta(iso(new Date(o.t * 1000))) + ' ' + hora(o.t) + (PERROS[o.perro] ? ' · ' + PERROS[o.perro].nombre : ''), x0, y + lado + 2.5);
    });
    y += lado + 8;
  }
  // --- Nota ---
  var dc = d.desc.filter(function (x) { return x.estado === 'coche'; }), dl = d.desc.filter(function (x) { return x.estado === 'largo'; });
  sitio(18); y += 4; letra(8.5, 'normal', '#6B7280');
  var nota = 'No cuentan: ' + dc.length + ' trayectos en coche (' + fmt(sumaKm(dc)) + ' km)' + (dl.length ? ' y ' + dl.length + ' recorridos de más de ' + D.ajustes.maxKmPorPaseo + ' km' : '') + '. ' +
    'Solo cuentan paseos de ' + D.ajustes.maxKmPorPaseo + ' km o menos. «En marcha» es solo el rato en movimiento. * = corregido a mano · (r) = trayecto retocado. Datos de los collares Tractive.';
  var partes = doc.splitTextToSize(T(nota), AN);
  doc.text(partes, M, y); y += partes.length * 4;
  // --- Pie con número de página ---
  var np = doc.getNumberOfPages();
  for (var i = 1; i <= np; i++) {
    doc.setPage(i); letra(7.5, 'normal', '#9CA3AF');
    txt('Paseos de ' + nombres + ' · ' + d.et, M, 291);
    txt('Página ' + i + ' de ' + np, W - M, 291, { align: 'right' });
  }
  var u = doc.output('datauristring');
  return u.slice(u.indexOf(',') + 1);
}

function todo() {
  try { pintarBiciFab(); } catch (e) {}
  S.verTodos = false;
  var r = rango(S.tipo, S.off);
  var ok = paseosEn(r, true);
  layout();
  try { if (TAB === 'mapa' && MD.mapa) { MD.cache = null; pintarCalMD(); pintarDiaMD(false); } } catch (e) {}
  pintarCabecera(r); pintarChips(); pintarHero(r, ok); pintarKpis(r, ok); pintarPerrosDia(r); try { pintarKmDe(r); } catch (e) {}
  pintarGrafica(r, ok); pintarDias(r, ok); pintarRecords(r, ok); pintarMapa(r, ok); pintarListas(r, ok);
  pintarSalud(r); pintarLugCard(); pintarCtrl(); pintarGraficaDia(r);
  pintarRevisar(); pintarComparativa(r); pintarYo(r); pintarLugStats(r); pintarDiario(r); pintarTiempo(); pintarTendencias(); pintarNotas(r); pintarFavoritas(); pintarMedallas(r); pintarApuesta(); pintarLibro(r); pintarCarga(); pintarTareas(); pintarSaludo(); pintarTemporada(); pintarSemanaHoras();
  // Lo que más cuesta calcular va un instante después: así la pantalla sale al momento
  var vez = ++PINTA_VEZ;
  setTimeout(function () {
    if (vez !== PINTA_VEZ) return;
    try { pintarRaro(); pintarProc(); pintarRutaTiempo(); pintarRecuerdo(); pintarWrapCard(); } catch (e) {}
    setTimeout(function () { if (vez !== PINTA_VEZ) return; try { pintarExplorado(r); pintarOlfateo(r); pintarCarreras(r); pintarQuien(r); pintarVsAnio(r); } catch (e) {} }, 30);
  }, 30);
}
var PINTA_VEZ = 0;

// ---------- correcciones a mano ----------
var DESHACER = null;
function marcar(x, estado, sinDeshacer) {
  if (!sinDeshacer) DESHACER = { x: x, antes: CORR.filter(function (c) { return c.perro === x.perro && (x.inicio + x.fin) / 2 >= c.inicio && (x.inicio + x.fin) / 2 <= c.fin; }) };
  var m = (x.inicio + x.fin) / 2;
  // Se apunta si la app había acertado (para la nota de acierto)
  try {
    if (estado === 'ok' || estado === 'coche') {
      var antes = x.estadoAuto || x.estado, u = D.usr = D.usr || {}, l = (u.aciertos || []).filter(function (a) { return a.k !== x.perro + '|' + x.inicio; });
      l.push({ k: x.perro + '|' + x.inicio, app: antes, real: estado, t: Date.now() });
      u.aciertos = l.slice(-100); COLA.push({ tipo: 'usr', cambios: { aciertos: u.aciertos } });
    }
  } catch (e) {}
  CORR = CORR.filter(function (c) { return !(c.perro === x.perro && m >= c.inicio && m <= c.fin); });
  if (estado) CORR.push({ perro: x.perro, inicio: x.inicio, fin: x.fin, estado: estado });
  COLA.push({ tipo: 'corr', lista: CORR });
  aplicarCorr();
  var y = window.scrollY; todo(); window.scrollTo(0, y);
  toast(estado === 'coche' ? '🚗 Marcado como coche · ya no suma' : (estado === 'ok' ? '🐾 Marcado como paseo · ya suma' : (estado === 'borrado' ? '🗑 Trayecto borrado · ya no cuenta. Si te equivocaste, está en «Descartados» para deshacerlo' : '↺ Corrección deshecha')));
}
var tToast = null;
function toast(t) {
  var e = $('toast'); e.textContent = t; e.classList.add('on');
  // Tras corregir o borrar algo, el aviso lleva «Deshacer» unos segundos
  var conDeshacer = DESHACER && Date.now() - (DESHACER.t || (DESHACER.t = Date.now())) < 1500;
  if (conDeshacer) {
    var bt = document.createElement('button'); bt.className = 'toastUndo'; bt.textContent = 'Deshacer';
    bt.onclick = function (ev) { ev.stopPropagation(); deshacer(); };
    e.appendChild(bt);
  } else DESHACER = null;
  clearTimeout(tToast); tToast = setTimeout(function () { e.classList.remove('on'); DESHACER = null; }, conDeshacer ? 7000 : (t.length > 50 ? 6000 : 2200));
}
function deshacer() {
  if (!DESHACER) return;
  var x = DESHACER.x, m = (x.inicio + x.fin) / 2;
  CORR = CORR.filter(function (c) { return !(c.perro === x.perro && m >= c.inicio && m <= c.fin); }).concat(DESHACER.antes);
  DESHACER = null; COLA.push({ tipo: 'corr', lista: CORR }); aplicarCorr();
  var y = window.scrollY; todo(); window.scrollTo(0, y);
  $('toast').textContent = '↺ Deshecho'; clearTimeout(tToast); tToast = setTimeout(function () { $('toast').classList.remove('on'); }, 1800);
}
// El script recoge esto cada segundo y lo guarda en el iPhone
// Lo enviado se guarda hasta que el script confirma que le ha llegado: si una vez falla, se vuelve a mandar
var COLA_ENV = null;
function sacarCola() {
  window.LATIDO = Date.now(); // la app sigue viva y escuchando
  if (!COLA_ENV || !COLA_ENV.length) { COLA_ENV = COLA; COLA = []; }
  return JSON.stringify(COLA_ENV);
}
function confirmarCola() { COLA_ENV = null; return 'ok'; }

// ---------- eventos ----------
document.querySelectorAll('.seg button').forEach(function (b) { b.onclick = function () { S.tipo = b.getAttribute('data-t'); S.off = 0; S.pila = []; todo(); }; });
$('ant').onclick = function () { S.off++; todo(); };
$('sig').onclick = function () { if (S.off > 0) { S.off--; todo(); } };
$('volver').onclick = volver;
$('refrescar').onclick = function () { COLA.push({ tipo: 'refrescar' }); avisoAct('Actualizando…'); };
setInterval(function () { if (AHORA) pintarAhora(); }, 30000);
$('lugBtn').onclick = function () {
  if (modoLugar) { salirLugar(); return; }
  modoLugar = true; nuevoLugar = null; this.classList.add('on'); mapaGrande(true);
  $('mapaHint').textContent = 'Toca en el mapa dónde corren';
  pintarFormLugar();
};
['resumen', 'nav'].forEach(function (id) {
  var x0 = null, el = $(id);
  el.addEventListener('touchstart', function (e) { x0 = e.touches[0].clientX; }, { passive: true });
  el.addEventListener('touchend', function (e) {
    if (x0 == null || S.tipo === 'todo') return;
    var dx = e.changedTouches[0].clientX - x0; x0 = null;
    if (dx > 60 && !$('ant').disabled) { S.off++; todo(); }
    else if (dx < -60 && S.off > 0) { S.off--; todo(); }
  }, { passive: true });
});

function ponerHora() {
  var g = new Date(D.generado), min = Math.round((Date.now() - D.generado) / 60000);
  var hm = ('0' + g.getHours()).slice(-2) + ':' + ('0' + g.getMinutes()).slice(-2);
  var t;
  if (min < 1) t = 'Actualizado ahora mismo';
  else if (min < 60) t = 'Actualizado hace ' + min + ' min';
  else if (iso(g) === iso(new Date())) t = 'Actualizado a las ' + hm;
  else t = 'Actualizado el ' + g.getDate() + ' ' + MESES[g.getMonth()] + ' a las ' + hm;
  $('act').textContent = t;
  $('refrescar').classList.remove('gira');
}
function avisoAct(t, fin) {
  $('act').textContent = t;
  $('refrescar').classList.toggle('gira', !fin);
}
// El script llama a esto cuando termina de bajar lo nuevo: refresca sin perder dónde estabas
function actualizar(n) {
  D = n; prepararDatos();
  if (D.lugares && !modoLugar) LUG = D.lugares.slice();
  var y = window.scrollY; ponerHora(); todo(); if (TAB === 'descanso') { pintarDescanso(); pintarCrudo(); } window.scrollTo(0, y);
}
// Con el panel abierto desde archivo, lo nuevo llega en panel_datos.js y se recarga aquí
window.recargarDatos = function () {
  var s = document.createElement('script');
  s.src = 'panel_datos.js?t=' + Date.now();
  s.onload = function () { s.parentNode.removeChild(s); actualizar(window.DATOS); };
  s.onerror = function () { avisoAct('Sin actualizar: no se pudo leer lo nuevo', true); };
  document.body.appendChild(s);
};
ponerHora();
$('reglas').innerHTML = 'Solo cuentan paseos de ' + D.ajustes.maxKmPorPaseo + ' km o menos. El tiempo es solo el rato en marcha.<br>' +
  'Lo que va por una autovía o una nacional (según OpenStreetMap) es coche: el paseo entero o solo ese trozo.<br>' +
  'Coche: más de ' + D.ajustes.velSostenida + ' km/h seguidos, tramos casi rectos a más de ' + D.ajustes.velMediaRecto + ' km/h, semáforos y atascos.<br>' +
  'Además, un cerebro repasa los últimos 30 días sumando pistas (pocas posiciones, los dos perros pegados, recto sin volver, sin zigzag, rutas de coche que ya conoce) y aprende de tus correcciones.<br>' +
  'Si alguno sale mal, corrígelo con «Fue en coche» o «Fue un paseo»: la próxima vez acertará solo en recorridos parecidos.';
// ---------- pestañas ----------
var TAB = 'hoy', SOFF = 0, ACT = { tipo: 'dia', off: 0 };
var TITULOS = { mapa: 'Mapa', hoy: 'Hoy', tiempo: 'Tiempo', rutas: 'Rutas', paseos: 'Actividad', directo: 'Directo', llamar: 'Llamar', descanso: 'Salud', collares: 'Más', cartilla: 'Salud' };
var SALUD_SUB = 'descanso';
// «mantener»: entrar en Actividad sin cambiar el periodo (p. ej. para ver en el mapa algo de hoy)

// ---------- v53: pestaña Mapa · las rutas de cada día con calendario ----------
var MD = { dia: null, mes: null, perro: 'todos', coche: false, capa: null, mapa: null, capaR: null, anim: 0, cache: null, cacheN: -1 };
var MESES_MD = ['Enero', 'Febrero', 'Marzo', 'Abril', 'Mayo', 'Junio', 'Julio', 'Agosto', 'Septiembre', 'Octubre', 'Noviembre', 'Diciembre'];
function mdPorDia() {
  if (MD.cache && MD.cacheN === D.paseos.length + CORR.length) return MD.cache;
  var o = {};
  D.paseos.forEach(function (x) {
    if (x.estado !== 'ok' || !x.dia) return;
    var d = o[x.dia] = o[x.dia] || { tot: 0, p: {} };
    d.tot += x.km; d.p[x.perro] = (d.p[x.perro] || 0) + x.km;
  });
  MD.cache = o; MD.cacheN = D.paseos.length + CORR.length; return o;
}
function mdColor(id) { var p = PERROS[id]; return p && p.color ? p.color : '#6FD08C'; }
function mdNombre(id) { var p = PERROS[id]; return p ? p.nombre : ''; }
function abrirMapaDia() {
  var pd = mdPorDia(), hoy = iso(HOY);
  if (!MD.dia) {
    if (pd[hoy]) MD.dia = hoy;
    else { var ks = Object.keys(pd).sort(); MD.dia = ks.length ? ks[ks.length - 1] : hoy; }
  }
  if (!MD.mes) MD.mes = MD.dia.slice(0, 7);
  if (!MD.mapa && typeof L !== 'undefined') {
    MD.mapa = L.map('mdMapa', { zoomControl: false, attributionControl: false, preferCanvas: true });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(MD.mapa);
    MD.capa = MD.capa || 'mapa'; MD.tiles = nuevaCapa(MD.capa).addTo(MD.mapa);
    MD.capaR = L.layerGroup().addTo(MD.mapa);
    MD.mapa.setView([43.46, -3.81], 13);
  }
  pintarCalMD(); pintarDiaMD(true);
  setTimeout(function () { if (MD.mapa) { MD.mapa.invalidateSize(); encuadrarMD(); } }, 80);
}
function pintarCalMD() {
  var pd = mdPorDia(), p = MD.mes.split('-'), y = +p[0], m = +p[1] - 1, f = new Date(y, m, 1), off = (f.getDay() + 6) % 7, nd = new Date(y, m + 1, 0).getDate(), hoy = iso(HOY);
  var mx = 0; for (var k in pd) if (k.slice(0, 7) === MD.mes) mx = Math.max(mx, pd[k].tot);
  var tot = 0, nDias = 0;
  var h = '<div class="mdCabe"><button id="mdAnt" aria-label="Mes anterior">‹</button><div><b>' + MESES_MD[m] + ' ' + y + '</b><span id="mdMesRes"></span></div><button id="mdSig" aria-label="Mes siguiente">›</button></div><div class="mdGrid">';
  ['L', 'M', 'X', 'J', 'V', 'S', 'D'].forEach(function (c) { h += '<i>' + c + '</i>'; });
  for (var j = 0; j < off; j++) h += '<span></span>';
  for (var d = 1; d <= nd; d++) {
    var k2 = MD.mes + '-' + ('0' + d).slice(-2), x = pd[k2], fut = k2 > hoy, cl = 'mdD' + (k2 === MD.dia ? ' sel' : '') + (k2 === hoy ? ' hoy' : '') + (fut ? ' fut' : '') + (x ? ' con' : '');
    var st = '';
    if (x) { tot += x.tot; nDias++; st = ' style="--f:' + (0.18 + 0.62 * (mx ? x.tot / mx : 0)).toFixed(2) + '"'; }
    var puntos = '';
    if (x) D.perros.forEach(function (q) { if (x.p[q.id]) puntos += '<em style="background:' + mdColor(q.id) + '"></em>'; });
    h += '<button class="' + cl + '" data-d="' + k2 + '"' + st + (fut ? ' disabled' : '') + '><b>' + d + '</b>' + (x ? '<small>' + fmt(x.tot, x.tot >= 10 ? 0 : 1) + '</small><span class="mdPts">' + puntos + '</span>' : '') + '</button>';
  }
  h += '</div>';
  $('mdCal').innerHTML = h;
  $('mdMesRes').textContent = nDias ? nDias + ' días con paseo · ' + fmt(tot, 1) + ' km' : 'Sin paseos este mes';
  var primero = D.dias && D.dias.length ? D.dias[0].slice(0, 7) : MD.mes;
  $('mdAnt').disabled = MD.mes <= primero; $('mdSig').disabled = MD.mes >= hoy.slice(0, 7);
  $('mdAnt').onclick = function () { var q = new Date(y, m - 1, 1); MD.mes = iso(q).slice(0, 7); pintarCalMD(); };
  $('mdSig').onclick = function () { var q = new Date(y, m + 1, 1); MD.mes = iso(q).slice(0, 7); pintarCalMD(); };
  Array.prototype.forEach.call(document.querySelectorAll('#mdCal .mdD'), function (b) { b.onclick = function () { MD.dia = b.getAttribute('data-d'); pintarCalMD(); pintarDiaMD(true); }; });
}
function paseosDiaMD(coche) {
  return D.paseos.filter(function (x) { return x.dia === MD.dia && x.ruta && x.ruta.length > 1 && (coche ? x.estado === 'coche' : x.estado === 'ok') && (MD.perro === 'todos' || x.perro === MD.perro); }).sort(function (a, b) { return a.inicio - b.inicio; });
}
function encuadrarMD() {
  if (!MD.mapa) return;
  var b = []; paseosDiaMD(false).concat(MD.coche ? paseosDiaMD(true) : []).forEach(function (x) { b = b.concat(x.ruta); });
  if (b.length) MD.mapa.fitBounds(b, { padding: [30, 30], maxZoom: 17 });
}
function pintarDiaMD(animar) {
  var ok = paseosDiaMD(false), todosDia = D.paseos.filter(function (x) { return x.dia === MD.dia && x.estado === 'ok'; });
  var fd = parse(MD.dia).toLocaleDateString('es-ES', { weekday: 'long', day: 'numeric', month: 'long' });
  $('mdTit').textContent = fd.charAt(0).toUpperCase() + fd.slice(1);
  // Leyenda / filtro por perro con sus km del día
  var lg = '<button class="mdChip' + (MD.perro === 'todos' ? ' on' : '') + '" data-p="todos">Todos · ' + fmt(sumaKm(todosDia), 1) + ' km</button>';
  D.perros.forEach(function (q) { var k = sumaKm(todosDia.filter(function (x) { return x.perro === q.id; })); var sb = todosDia.filter(function (x) { return x.perro === q.id && x.sube != null; }).reduce(function (a, x) { return a + x.sube; }, 0); lg += '<button class="mdChip' + (MD.perro === q.id ? ' on' : '') + '" data-p="' + q.id + '"><em style="background:' + mdColor(q.id) + '"></em>' + esc(q.nombre) + ' · ' + fmt(k, 1) + ' km' + (sb ? ' · ↑' + sb + ' m' : '') + '</button>'; });
  $('mdLeyenda').innerHTML = lg;
  Array.prototype.forEach.call(document.querySelectorAll('#mdLeyenda .mdChip'), function (b) { b.onclick = function () { MD.perro = b.getAttribute('data-p'); pintarDiaMD(true); encuadrarMD(); }; });
  // Lista de paseos del día
  var li = '';
  ok.forEach(function (x, i) { li += '<button class="mdPas" data-i="' + i + '"><em style="background:' + mdColor(x.perro) + '"></em><span><b>' + hora(x.inicio) + ' – ' + hora(x.fin) + '</b><small>' + esc(mdNombre(x.perro)) + ' · ' + dur(tiempoDe(x)) + (x.sube != null ? ' · ⛰ ↑' + x.sube + ' m' : '') + '</small></span><strong>' + fmt(x.km, 2) + ' km</strong></button>'; });
  $('mdLista').innerHTML = li || '<div class="dim" style="padding:6px 2px">Sin paseos este día. Elige otro en el calendario.</div>';
  Array.prototype.forEach.call(document.querySelectorAll('#mdLista .mdPas'), function (b) { b.onclick = function () { var x = ok[+b.getAttribute('data-i')]; resaltarMD(x); }; });
  var nc = paseosDiaMD(true).length; $('mdCoche').textContent = (MD.coche ? '🚗 Ocultar coche' : '🚗 Ver coche') + (nc ? ' (' + nc + ')' : '');
  dibujarMD(animar);
  encuadrarMD();
}
function resaltarMD(x) {
  if (!MD.mapa) return;
  dibujarMD(false);
  L.polyline(x.ruta, { color: '#fff', weight: 13, opacity: 0.95, lineJoin: 'round', lineCap: 'round', interactive: false }).addTo(MD.capaR);
  L.polyline(x.ruta, { color: mdColor(x.perro), weight: 7, opacity: 1, lineJoin: 'round', lineCap: 'round', interactive: false }).addTo(MD.capaR);
  MD.mapa.fitBounds(x.ruta, { padding: [40, 40], maxZoom: 17 });
  toast(mdNombre(x.perro) + ' · ' + hora(x.inicio) + ' · ' + fmt(x.km, 2) + ' km');
  try { $('mdMapaW').scrollIntoView({ behavior: 'smooth', block: 'center' }); } catch (e) {}
}
// Dibuja las rutas del día; con «animar», van saliendo poco a poco en el orden en que se anduvieron
// (los dos perros a la vez si pasearon juntos), con un punto que marca por dónde va cada uno
function dibujarMD(animar) {
  if (!MD.mapa) return;
  cancelAnimationFrame(MD.anim); MD.capaR.clearLayers();
  if (MD.coche) paseosDiaMD(true).forEach(function (x) { L.polyline(x.ruta, { color: '#A3ADB8', weight: 4, opacity: 0.85, dashArray: '6 8', interactive: false }).addTo(MD.capaR); });
  var ok = paseosDiaMD(false); if (!ok.length) return;
  var t0 = Math.min.apply(null, ok.map(function (x) { return x.inicio; })), t1 = Math.max.apply(null, ok.map(function (x) { return x.fin; }));
  var L2 = ok.map(function (x) {
    return {
      x: x,
      bajo: L.polyline(animar ? [] : x.ruta, { color: '#fff', weight: 9, opacity: 0.85, lineJoin: 'round', lineCap: 'round', interactive: false }).addTo(MD.capaR),
      linea: L.polyline(animar ? [] : x.ruta, { color: mdColor(x.perro), weight: 5, opacity: 0.95, lineJoin: 'round', lineCap: 'round' }).on('click', function () { resaltarMD(x); }).addTo(MD.capaR),
      punta: null
    };
  });
  L2.forEach(function (o) {
    L.circleMarker(o.x.ruta[0], { radius: 4, color: '#fff', weight: 2, fillColor: mdColor(o.x.perro), fillOpacity: 1, interactive: false }).addTo(MD.capaR);
  });
  if (!animar) return;
  // Las pausas largas entre paseos se acortan, para que la animación no se quede quieta
  var tramos = ok.map(function (x) { return [x.inicio, x.fin]; }).sort(function (a, b) { return a[0] - b[0]; }), uni = [];
  tramos.forEach(function (t) { var u = uni[uni.length - 1]; if (u && t[0] <= u[1]) u[1] = Math.max(u[1], t[1]); else uni.push([t[0], t[1]]); });
  var activo = uni.reduce(function (a, u) { return a + (u[1] - u[0]); }, 0) || 1;
  var huecoS = activo * 0.06, total = activo + huecoS * (uni.length - 1);
  function aReal(f) { var v = f * total, acc = 0; for (var i = 0; i < uni.length; i++) { var d = uni[i][1] - uni[i][0]; if (v <= acc + d) return uni[i][0] + (v - acc); acc += d; if (v <= acc + huecoS) return uni[i][1]; acc += huecoS; } return t1; }
  var ms = Math.max(2500, Math.min(7000, 1800 + ok.length * 700)), ini = performance.now();
  function paso(ahora) {
    var f = Math.min(1, (ahora - ini) / ms), t = aReal(f);
    L2.forEach(function (o) {
      var x = o.x, n = x.ruta.length, g = x.fin > x.inicio ? (t - x.inicio) / (x.fin - x.inicio) : (t >= x.inicio ? 1 : 0);
      g = Math.max(0, Math.min(1, g));
      var c = Math.max(0, Math.round(g * (n - 1))), parte = g > 0 ? x.ruta.slice(0, c + 1) : [];
      o.bajo.setLatLngs(parte); o.linea.setLatLngs(parte);
      if (g > 0 && g < 1) {
        if (!o.punta) o.punta = L.circleMarker(x.ruta[c], { radius: 7, color: '#fff', weight: 3, fillColor: mdColor(x.perro), fillOpacity: 1, interactive: false }).addTo(MD.capaR);
        else o.punta.setLatLng(x.ruta[c]);
      } else if (o.punta) { MD.capaR.removeLayer(o.punta); o.punta = null; }
    });
    var h = new Date(t * 1000); $('mdReloj').textContent = ('0' + h.getHours()).slice(-2) + ':' + ('0' + h.getMinutes()).slice(-2);
    $('mdReloj').classList.toggle('on', f < 1);
    if (f < 1) MD.anim = requestAnimationFrame(paso);
  }
  MD.anim = requestAnimationFrame(paso);
}
function cambiarCapaMD() {
  var orden = ['mapa', 'sat', 'relieve'], nom = { mapa: '🗺 Calles', sat: '🛰 Satélite', relieve: '⛰ Relieve' };
  MD.capa = orden[(orden.indexOf(MD.capa) + 1) % orden.length];
  if (MD.tiles) MD.mapa.removeLayer(MD.tiles); MD.tiles = nuevaCapa(MD.capa).addTo(MD.mapa); MD.tiles.bringToBack && MD.tiles.bringToBack();
  toast(nom[MD.capa]);
}
$('mdPlay').onclick = function () { dibujarMD(true); encuadrarMD(); };
$('mdCapaB').onclick = cambiarCapaMD;
$('mdCentrar').onclick = encuadrarMD;
$('mdHoy').onclick = function () { MD.dia = iso(HOY); MD.mes = MD.dia.slice(0, 7); pintarCalMD(); pintarDiaMD(true); };
$('mdCoche').onclick = function () { MD.coche = !MD.coche; pintarDiaMD(false); };
$('mdRutas').onclick = function () { irTab('rutas'); };
$('mdGrande').onclick = function () { var on = !document.body.classList.contains('mdFull'); document.body.classList.toggle('mdFull', on); $('mdGrande').textContent = on ? '✕' : '⤢'; setTimeout(function () { if (MD.mapa) { MD.mapa.invalidateSize(); encuadrarMD(); } }, 120); };


// ---------- v53: Tiempo donde estás tú, con radar de lluvia ----------
var TY = { mapa: null, frames: [], i: 0, play: null, capas: {}, yoM: null, datos: null, t: 0, lugar: '', host: '', pedido: 0 };
var WMO = { 0: ['☀️', 'Despejado'], 1: ['🌤', 'Casi despejado'], 2: ['⛅', 'Parcialmente nuboso'], 3: ['☁️', 'Nublado'], 45: ['🌫', 'Niebla'], 48: ['🌫', 'Niebla con escarcha'], 51: ['🌦', 'Llovizna débil'], 53: ['🌦', 'Llovizna'], 55: ['🌧', 'Llovizna fuerte'], 56: ['🌧', 'Llovizna helada'], 57: ['🌧', 'Llovizna helada'], 61: ['🌦', 'Lluvia débil'], 63: ['🌧', 'Lluvia'], 65: ['🌧', 'Lluvia fuerte'], 66: ['🌧', 'Lluvia helada'], 67: ['🌧', 'Lluvia helada'], 71: ['🌨', 'Nieve débil'], 73: ['🌨', 'Nieve'], 75: ['❄️', 'Nieve fuerte'], 77: ['🌨', 'Granizo fino'], 80: ['🌦', 'Chubascos'], 81: ['🌧', 'Chubascos'], 82: ['⛈', 'Chubascos fuertes'], 85: ['🌨', 'Chubascos de nieve'], 86: ['❄️', 'Chubascos de nieve'], 95: ['⛈', 'Tormenta'], 96: ['⛈', 'Tormenta con granizo'], 99: ['⛈', 'Tormenta con granizo'] };
function wmo(c) { return WMO[c] || ['🌡', '']; }
window.ponerYoLugar = function (n) { TY.lugar = n || ''; if ($('tyLugar') && TY.lugar) $('tyLugar').textContent = '📍 ' + TY.lugar; return 'ok'; };
function abrirTiempoYo() {
  pintarRecientesTY();
  if (!YO && !TY.sitio) {
    $('tyLugar').textContent = '📍 Buscando dónde estás…';
    if (Date.now() - TY.pedido > 10000) { TY.pedido = Date.now(); COLA.push({ tipo: 'ahora' }); }
    clearTimeout(TY.esp); TY.esp = setTimeout(function () { if (TAB === 'tiempo') abrirTiempoYo(); }, 2500);
  } else {
    if (TY.lugar && !TY.sitio) $('tyLugar').textContent = '📍 ' + TY.lugar;
    var dest = TY.sitio || YO;
    if (!TY.datos || Date.now() - TY.t > 15 * 60000 || (TY.datos && Math.abs(TY.datos.latitude - dest.lat) + Math.abs(TY.datos.longitude - dest.lon) > 0.05)) cargarTiempoYo(); else pintarTiempoYo();
  }
  iniciarRadar();
}
function cargarTiempoYo() {
  var dest = TY.sitio || YO; if (!dest) return;
  var la = dest.lat.toFixed(3), lo = dest.lon.toFixed(3);
  fetch('https://api.open-meteo.com/v1/forecast?latitude=' + la + '&longitude=' + lo + '&current=temperature_2m,apparent_temperature,relative_humidity_2m,precipitation,weather_code,wind_speed_10m,wind_gusts_10m,is_day&hourly=temperature_2m,precipitation_probability,precipitation,weather_code&daily=weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max,precipitation_sum&minutely_15=precipitation&forecast_days=' + (TY.sitio ? 16 : 7) + '&timezone=auto')
    .then(function (r) { return r.json(); })
    .then(function (j) { if (!j || !j.current) throw new Error('sin datos'); TY.datos = j; TY.t = Date.now(); pintarTiempoYo(); })
    .catch(function () { $('tyAhora').innerHTML = '<div class="dim">No he podido bajar el tiempo. Comprueba la conexión y vuelve a entrar.</div>'; });
}
function pintarTiempoYo() {
  var j = TY.datos; if (!j) return;
  var c = j.current, w = wmo(c.weather_code), noche = c.is_day === 0 && (c.weather_code <= 1);
  $('tyAhora').innerHTML = '<div class="tyGrande"><span class="tyIco">' + (noche ? '🌙' : w[0]) + '</span><div><b>' + Math.round(c.temperature_2m) + '°</b><span>' + w[1] + '</span></div></div>'
    + '<div class="tyDatos"><div><small>Sensación</small><b>' + Math.round(c.apparent_temperature) + '°</b></div><div><small>Viento</small><b>' + Math.round(c.wind_speed_10m) + ' <i>km/h</i></b></div><div><small>Rachas</small><b>' + Math.round(c.wind_gusts_10m) + ' <i>km/h</i></b></div><div><small>Humedad</small><b>' + Math.round(c.relative_humidity_2m) + ' %</b></div></div>';
  // Lluvia en las próximas 2 horas (cada 15 min)
  var m = j.minutely_15, ll = '';
  if (m && m.time) {
    var ahora = Date.now(), idx = []; for (var i = 0; i < m.time.length && idx.length < 8; i++) { if (new Date(m.time[i]).getTime() >= ahora - 15 * 60000) idx.push(i); }
    var mxp = Math.max(1, Math.max.apply(null, idx.map(function (i) { return m.precipitation[i] || 0; })));
    var hay = idx.some(function (i) { return (m.precipitation[i] || 0) > 0.05; }), primera = null;
    idx.forEach(function (i) { if (primera === null && (m.precipitation[i] || 0) > 0.05) primera = i; });
    ll = '<div class="tyLluv"><div class="tyLluvT">' + (hay ? (primera === idx[0] ? '🌧 Está lloviendo o va a llover ya' : '🌧 Lluvia hacia las ' + m.time[primera].slice(11, 16)) : '✅ Sin lluvia en las próximas 2 horas') + '</div><div class="tyBarras">'
      + idx.map(function (i) { var v = m.precipitation[i] || 0; return '<div><i style="height:' + Math.max(3, v / mxp * 100).toFixed(0) + '%;opacity:' + (v > 0.05 ? 1 : 0.25) + '"></i><span>' + m.time[i].slice(11, 16) + '</span></div>'; }).join('') + '</div></div>';
  }
  $('tyLluvia').innerHTML = ll;
  // Próximas 24 horas
  var h = j.hourly, ini = 0, nowH = new Date(); for (var k = 0; k < h.time.length; k++) { if (new Date(h.time[k]).getTime() > nowH.getTime() - 3600000) { ini = k; break; } }
  var hh = '';
  for (var q = ini; q < Math.min(h.time.length, ini + 24); q++) {
    var hw = wmo(h.weather_code[q]), pp = h.precipitation_probability ? h.precipitation_probability[q] : null;
    hh += '<div class="tyH"><span>' + (q === ini ? 'Ahora' : h.time[q].slice(11, 13) + 'h') + '</span><em>' + hw[0] + '</em><b>' + Math.round(h.temperature_2m[q]) + '°</b><small' + (pp >= 40 ? ' class="si"' : '') + '>' + (pp != null ? pp + '%' : '') + '</small></div>';
  }
  $('tyHoras').innerHTML = hh;
  // 7 días
  var d = j.daily, mn = Math.min.apply(null, d.temperature_2m_min), mx = Math.max.apply(null, d.temperature_2m_max), dd = '';
  for (var z = 0; z < d.time.length; z++) {
    var dw = wmo(d.weather_code[z]), nom = z === 0 ? 'Hoy' : parse(d.time[z]).toLocaleDateString('es-ES', { weekday: 'short' }).replace('.', '') + (d.time.length > 7 ? ' ' + (+d.time[z].slice(8, 10)) : '');
    var a = (d.temperature_2m_min[z] - mn) / ((mx - mn) || 1) * 100, b = (d.temperature_2m_max[z] - mn) / ((mx - mn) || 1) * 100;
    dd += '<div class="tyD"><span>' + nom.charAt(0).toUpperCase() + nom.slice(1) + '</span><em>' + dw[0] + '</em><small' + (d.precipitation_probability_max[z] >= 40 ? ' class="si"' : '') + '>' + (d.precipitation_probability_max[z] != null ? '💧' + d.precipitation_probability_max[z] + '%' : '') + '</small><i>' + Math.round(d.temperature_2m_min[z]) + '°</i><div class="tyRango"><s style="left:' + a.toFixed(0) + '%;right:' + (100 - b).toFixed(0) + '%"></s></div><b>' + Math.round(d.temperature_2m_max[z]) + '°</b></div>';
  }
  $('tyDias').innerHTML = dd;
  $('tyFuente').textContent = 'Open-Meteo · actualizado a las ' + new Date(TY.t).toTimeString().slice(0, 5);
  if (TY.mapa && TY.sitio) { if (!TY.sitM) TY.sitM = L.circleMarker([TY.sitio.lat, TY.sitio.lon], { radius: 8, color: '#fff', weight: 3, fillColor: '#F2B33D', fillOpacity: 1, interactive: false }).addTo(TY.mapa); else TY.sitM.setLatLng([TY.sitio.lat, TY.sitio.lon]); }
  else if (TY.sitM) { TY.mapa.removeLayer(TY.sitM); TY.sitM = null; }
  if (TY.mapa && YO) { if (!TY.yoM) TY.yoM = L.circleMarker([YO.lat, YO.lon], { radius: 8, color: '#fff', weight: 3, fillColor: '#3B82F6', fillOpacity: 1, interactive: false }).addTo(TY.mapa); else TY.yoM.setLatLng([YO.lat, YO.lon]); }
}
// Radar de precipitación (RainViewer): las 2 últimas horas y la previsión inmediata, en bucle

// v55: buscador de sitios (Open-Meteo, gratis): el tiempo de otra zona, hasta 16 días, por si vas a viajar
var tBuscaTY = null;
function irSitioTY(x) {
  TY.sitio = x; TY.datos = null;
  $('tyTitulo').textContent = x ? 'Tiempo en ' + x.n : 'Donde estás';
  $('tyLugar').textContent = x ? '🧳 ' + [x.n, x.r].filter(Boolean).join(', ') + ' · próximos 16 días' : (TY.lugar ? '📍 ' + TY.lugar : '📍 Buscando dónde estás…');
  $('tyYo').style.display = x ? '' : 'none'; $('tyRes').innerHTML = ''; $('tyQ').value = '';
  $('tyAhora').innerHTML = '<div class="dim">Cargando el tiempo…</div>'; $('tyLluvia').innerHTML = ''; $('tyHoras').innerHTML = ''; $('tyDias').innerHTML = '';
  if (x) {
    var u = D.usr = D.usr || {}, l = (u.sitiosTiempo || []).filter(function (z) { return z.n !== x.n || Math.abs(z.lat - x.lat) > 0.01; });
    l.unshift({ n: x.n, r: x.r || '', lat: x.lat, lon: x.lon }); u.sitiosTiempo = l.slice(0, 6); COLA.push({ tipo: 'usr', cambios: { sitiosTiempo: u.sitiosTiempo } });
  }
  var c = x || YO; if (TY.mapa && c) TY.mapa.setView([c.lat, c.lon], 8);
  abrirTiempoYo();
}
function pintarRecientesTY() {
  var l = ((D.usr || {}).sitiosTiempo) || [];
  $('tyRecientes').innerHTML = l.map(function (z, i) { return '<button class="tyRec" data-i="' + i + '">🧳 ' + esc(z.n) + '</button>'; }).join('');
  Array.prototype.forEach.call(document.querySelectorAll('#tyRecientes .tyRec'), function (b) { b.onclick = function () { irSitioTY(l[+b.getAttribute('data-i')]); }; });
}
$('tyYo').onclick = function () { irSitioTY(null); };
$('tyQ').oninput = function () {
  var q = $('tyQ').value.trim(); clearTimeout(tBuscaTY);
  if (q.length < 2) { $('tyRes').innerHTML = ''; return; }
  tBuscaTY = setTimeout(function () {
    fetch('https://geocoding-api.open-meteo.com/v1/search?count=6&language=es&format=json&name=' + encodeURIComponent(q)).then(function (r) { return r.json(); }).then(function (j) {
      if ($('tyQ').value.trim() !== q) return;
      var l = (j && j.results) || [];
      $('tyRes').innerHTML = l.length ? l.map(function (z, i) { return '<button data-i="' + i + '"><b>' + esc(z.name) + '</b><small>' + esc([z.admin2, z.admin1, z.country].filter(Boolean).join(', ')) + '</small></button>'; }).join('') : '<div class="dim" style="padding:4px 2px">No encuentro ese sitio</div>';
      Array.prototype.forEach.call(document.querySelectorAll('#tyRes button'), function (b) { b.onclick = function () { var z = l[+b.getAttribute('data-i')]; try { $('tyQ').blur(); } catch (e) {} irSitioTY({ n: z.name, r: [z.admin1, z.country].filter(Boolean).join(', '), lat: z.latitude, lon: z.longitude }); }; });
    }).catch(function () { $('tyRes').innerHTML = '<div class="dim" style="padding:4px 2px">Sin conexión para buscar</div>'; });
  }, 350);
};
$('tyQ').onkeydown = function (e) { if (e.key === 'Enter') { var b = document.querySelector('#tyRes button'); if (b) b.click(); } };
function iniciarRadar() {
  if (typeof L === 'undefined') return;
  if (!TY.mapa) {
    TY.mapa = L.map('tyRadar', { zoomControl: false, attributionControl: false, maxZoom: 10, minZoom: 4 });
    L.control.attribution({ prefix: false, position: 'bottomright' }).addTo(TY.mapa);
    nuevaCapa('oscuro').addTo(TY.mapa);
    TY.mapa.setView(YO ? [YO.lat, YO.lon] : [43.46, -3.81], 8);
    TY.mapa.attributionControl = true;
    $('tyPlay').onclick = function () { if (TY.play) pararRadar(); else animarRadar(); };
    $('tyCentrar').onclick = function () { var c = TY.sitio || YO; if (c) TY.mapa.setView([c.lat, c.lon], 8); };
  } else if (YO && !TY.centrado) { TY.mapa.setView([YO.lat, YO.lon], 8); }
  if (YO) TY.centrado = true;
  setTimeout(function () { if (TY.mapa) TY.mapa.invalidateSize(); }, 80);
  if (YO) { if (!TY.yoM) TY.yoM = L.circleMarker([YO.lat, YO.lon], { radius: 8, color: '#fff', weight: 3, fillColor: '#3B82F6', fillOpacity: 1, interactive: false }).addTo(TY.mapa); }
  if (TY.frames.length && Date.now() - TY.tRad < 10 * 60000) { if (!TY.play) animarRadar(); return; }
  fetch('https://api.rainviewer.com/public/weather-maps.json').then(function (r) { return r.json(); }).then(function (j) {
    for (var k in TY.capas) TY.mapa.removeLayer(TY.capas[k]);
    TY.capas = {}; TY.host = j.host;
    TY.frames = (j.radar.past || []).map(function (f) { return { t: f.time, p: f.path, prev: false }; }).concat((j.radar.nowcast || []).map(function (f) { return { t: f.time, p: f.path, prev: true }; }));
    TY.tRad = Date.now(); TY.i = Math.max(0, (j.radar.past || []).length - 1);
    if (!TY.frames.length) throw new Error('sin radar');
    verFrame(TY.i); animarRadar();
  }).catch(function () { $('tyRadT').textContent = 'Radar no disponible ahora'; });
}
function capaRadar(f) {
  if (!TY.capas[f.p]) TY.capas[f.p] = L.tileLayer(TY.host + f.p + '/256/{z}/{x}/{y}/4/1_1.png', { opacity: 0, maxNativeZoom: 7, maxZoom: 10, zIndex: 400, attribution: 'Radar © RainViewer' }).addTo(TY.mapa);
  return TY.capas[f.p];
}
function verFrame(i) {
  var f = TY.frames[i]; if (!f) return;
  capaRadar(f).setOpacity(0.75);
  var sig = TY.frames[(i + 1) % TY.frames.length]; if (sig) capaRadar(sig); // se precarga la siguiente
  for (var k in TY.capas) if (k !== f.p) TY.capas[k].setOpacity(0);
  var d = new Date(f.t * 1000), hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2);
  $('tyRadT').textContent = (f.prev ? 'Previsión ' : '') + hm;
  $('tyRadT').classList.toggle('prev', f.prev);
  $('tyBarraR').style.width = ((i + 1) / TY.frames.length * 100).toFixed(0) + '%';
}
function animarRadar() {
  if (!TY.frames.length) return; pararRadar(); $('tyPlay').textContent = '⏸';
  TY.play = setInterval(function () {
    if (TAB !== 'tiempo') { pararRadar(); return; }
    TY.i = (TY.i + 1) % TY.frames.length; verFrame(TY.i);
  }, 650);
}
function pararRadar() { clearInterval(TY.play); TY.play = null; if ($('tyPlay')) $('tyPlay').textContent = '▶'; }

// v63: versión arriba del todo en «Más»
function pintarVerTop(nueva) {
  var el = $('verTop'); if (!el) return;
  var v = D.app || '?', a = D.act || {}, txt = '', est = 'ok';
  if (nueva && +nueva > +v) { txt = '⬇️ Versión ' + nueva + ' descargada · se pondrá al volver a abrir la app'; est = 'nueva'; }
  else if (a.a && +a.a > +v && !a.mala) { txt = '⬇️ Versión ' + a.a + ' descargada · se pondrá al volver a abrir la app'; est = 'nueva'; }
  else if (a.a === v && a.desde && a.t) { txt = 'Actualizada sola desde la ' + a.desde + ' · ' + new Date(a.t).toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + ' ' + new Date(a.t).toTimeString().slice(0, 5); }
  else txt = 'Al día';
  el.className = 'verTop ' + est;
  el.textContent = 'V' + v + (est === 'nueva' ? ' · V' + (nueva || a.a) + ' lista al reabrir' : '');
}
window.verNueva = function (v) { pintarVerTop(v); return 'ok'; };
try { pintarVerTop(); } catch (e) {}

// v66: modo «Ir a por él»: mapa a pantalla completa contigo y el perro en directo (posición cada 5 s)
var SG = null;
function abrirSeguir(id, la, lo, t) {
  cerrarSeguir(true);
  var p = PERROS[id]; if (!p) return;
  SG = { id: id, pos: { lat: +la, lon: +lo, t: t || 0 }, rastro: [[+la, +lo]], libre: false, mapa: null, dest: null };
  COLA.push({ tipo: 'seguir', id: id, on: true, nom: nomC(p) });
  try { activarBrujula(); } catch (e) {}
  var w = document.createElement('div'); w.id = 'sgVista';
  w.innerHTML = '<div id="sgMapa"></div>'
    + '<div class="sgCab"><span class="sgFle" id="sgFle">▲</span><div><b id="sgDist">–</b><small id="sgSub">Buscando a ' + esc(nomC(p)) + '…</small></div><button id="sgX" aria-label="Salir">✕</button></div>'
    + '<div class="sgAviso" id="sgAviso"></div>'
    + '<button class="sgCentrar" id="sgCentrar" style="display:none">◎ Centrar</button>'
    + '<div class="sgPie"><button data-cmd="led" data-id="' + id + '">💡 Luz</button><button data-cmd="buzzer" data-id="' + id + '">🔔 Pitido</button><button id="sgNav" class="sgNav">🧭 Navegar</button></div>';
  document.body.appendChild(w);
  $('sgX').onclick = function () { cerrarSeguir(); };
  $('sgNav').onclick = function () { elegirNavegador(SG.pos.lat, SG.pos.lon, nomC(p), SG.pos.t, true); };
  $('sgCentrar').onclick = function () { SG.libre = false; $('sgCentrar').style.display = 'none'; encuadrarSG(); };
  if (typeof L !== 'undefined') {
    SG.mapa = L.map('sgMapa', { zoomControl: false, attributionControl: false });
    nuevaCapa('mapa').addTo(SG.mapa);
    SG.linea = L.polyline([], { color: '#fff', weight: 3, opacity: 0.9, dashArray: '2 8', interactive: false }).addTo(SG.mapa);
    SG.tr = L.polyline(SG.rastro, { color: p.color, weight: 5, opacity: 0.7, lineCap: 'round', interactive: false }).addTo(SG.mapa);
    SG.mP = L.circleMarker([SG.pos.lat, SG.pos.lon], { radius: 11, color: '#fff', weight: 3, fillColor: p.color, fillOpacity: 1, interactive: false }).addTo(SG.mapa);
    SG.mapa.setView([SG.pos.lat, SG.pos.lon], 16);
    SG.mapa.on('dragstart', function () { SG.libre = true; $('sgCentrar').style.display = ''; });
    setTimeout(function () { SG.mapa.invalidateSize(); encuadrarSG(); }, 120);
  }
  SG.reloj = setInterval(pintarSG, 1000); pintarSG();
}
function encuadrarSG() {
  if (!SG || !SG.mapa || SG.libre) return;
  var b = [[SG.pos.lat, SG.pos.lon]]; if (YO) b.push([YO.lat, YO.lon]);
  if (b.length > 1 && distM(b[0], b[1]) > 40) SG.mapa.fitBounds(b, { padding: [90, 60], maxZoom: 17 }); else SG.mapa.setView(b[0], 17);
}
function pintarSG() {
  if (!SG) return;
  var p = PERROS[SG.id], d = YO ? distM([YO.lat, YO.lon], [SG.pos.lat, SG.pos.lon]) : null, rb = YO ? rumboEntre([YO.lat, YO.lon], [SG.pos.lat, SG.pos.lon]) : null;
  var hace = SG.pos.t ? Math.max(0, Math.round(Date.now() / 1000 - SG.pos.t)) : null;
  $('sgDist').textContent = d == null ? nomC(p) : (d < 1000 ? Math.round(d / 5) * 5 + ' m' : fmt(d / 1000, 1) + ' km') + ' hasta ' + nomC(p);
  $('sgSub').textContent = (YO ? '' : 'Sin tu ubicación · ') + (hace == null ? 'Esperando posición…' : 'Posición de hace ' + (hace < 90 ? hace + ' s' : Math.round(hace / 60) + ' min'));
  var f = $('sgFle'); if (rb != null) { f.style.opacity = 1; f.style.transform = 'rotate(' + Math.round(HEAD_TEL != null ? rb - HEAD_TEL : rb) + 'deg)'; } else f.style.opacity = .25;
  if (SG.mapa) {
    if (YO) { if (!SG.mY) SG.mY = L.circleMarker([YO.lat, YO.lon], { radius: 9, color: '#fff', weight: 3, fillColor: '#3B82F6', fillOpacity: 1, interactive: false }).addTo(SG.mapa); else SG.mY.setLatLng([YO.lat, YO.lon]); SG.linea.setLatLngs([[YO.lat, YO.lon], [SG.pos.lat, SG.pos.lon]]); }
  }
}
window.ponerSeguir = function (q) {
  if (!SG || q.id !== SG.id) return 'ok';
  if (q.t && SG.pos.t && q.t <= SG.pos.t) return 'ok';
  SG.pos = { lat: q.lat, lon: q.lon, t: q.t };
  var u = SG.rastro[SG.rastro.length - 1]; if (!u || distM(u, [q.lat, q.lon]) > 5) SG.rastro.push([q.lat, q.lon]); if (SG.rastro.length > 200) SG.rastro.shift();
  if (SG.mapa) { SG.mP.setLatLng([q.lat, q.lon]); SG.tr.setLatLngs(SG.rastro); encuadrarSG(); }
  if (SG.dest && distM(SG.dest, [q.lat, q.lon]) > 200) seguirMovido(distM(SG.dest, [q.lat, q.lon]));
  pintarSG(); return 'ok';
};
window.seguirMovido = function (d) {
  if (!SG) return 'ok';
  var a = $('sgAviso'); a.innerHTML = '🐾 ' + esc(nomC(PERROS[SG.id])) + ' se ha movido ' + Math.round(d / 10) * 10 + ' m de donde te lleva la ruta <button id="sgRe">Recalcular</button>'; a.classList.add('on');
  $('sgRe').onclick = function () { a.classList.remove('on'); elegirNavegador(SG.pos.lat, SG.pos.lon, nomC(PERROS[SG.id]), SG.pos.t, true, SG.app); };
  return 'ok';
};
window.seguirAviso = function (t) { if (SG) toast(t); return 'ok'; };
function cerrarSeguir(silencio) {
  if (!SG) return;
  clearInterval(SG.reloj); COLA.push({ tipo: 'seguir', on: false });
  try { if (SG.mapa) SG.mapa.remove(); } catch (e) {}
  var w = $('sgVista'); if (w) w.remove(); SG = null;
}
// Con el directo puesto, las posiciones rápidas también mueven este mapa
(function () { var pp = window.ponerPos; if (typeof pp !== 'function') return; window.ponerPos = function (l) { var r = pp.apply(this, arguments); try { if (SG) (l || []).forEach(function (q) { if (q.id === SG.id) ponerSeguir({ id: q.id, lat: q.latR != null ? q.latR : q.lat, lon: q.lonR != null ? q.lonR : q.lon, t: q.t }); }); } catch (e) {} return r; }; })();

// v66: resumen en voz al terminar el directo, con los datos finales: km, ritmo, velocidad máxima y desnivel de cada perro
function resumenVoz(d) {
  var n = function (v, k) { return String((+v).toFixed(k == null ? 1 : k)).replace('.', ','); };
  var l = (d.perros || []).filter(function (x) { return PERROS[x.id] && x.km > 0.05; });
  if (!l.length) return;
  l.sort(function (a, b) { return b.km - a.km; });
  var partes = l.map(function (x) {
    var A = (VIVO.alt2 || {})[x.id], t = nomC(PERROS[x.id]) + ' ha hecho ' + n(x.km) + ' kilómetros';
    if (x.velMedia > 0) t += ' a ' + n(x.velMedia) + ' por hora de media';
    if (x.velMax >= 10) t += ', con una punta de ' + Math.round(x.velMax) + ' kilómetros por hora';
    if (A && A.sube >= 15) t += ' y ha subido ' + Math.round(A.sube / 5) * 5 + ' metros';
    return t;
  });
  var txt = 'Resumen. ' + partes.join('. ') + '.';
  if (l.length > 1 && l[0].km - l[1].km > 0.5) txt += ' Hoy ' + nomC(PERROS[l[0].id]) + ' ha andado más.';
  var mov = Math.max.apply(null, l.map(function (x) { return x.mov || 0; }));
  if (mov > 120) txt += ' En marcha ' + Math.round(mov / 60) + ' minutos.';
  hablar(txt);
}

// v59: personalizar: ocultar las tarjetas que no te interesan (lápiz de arriba). Se ocultan en todas las pestañas donde salgan.
var PERS = false;
function cartasOcultas() { return ((D.usr || {}).cartasOcultas) || []; }
function aplicarOcultas() {
  var l = cartasOcultas();
  Array.prototype.forEach.call(document.querySelectorAll('.card[id]'), function (c) { c.classList.toggle('cOculta', l.indexOf(c.id) >= 0); });
}
function tituloCarta(c) { var h = c.querySelector('h2, summary'); return h ? (h.childNodes[0] && h.childNodes[0].textContent || h.textContent).trim() : c.id; }
function personalizar(on) {
  PERS = on; document.body.classList.toggle('personaliza', on);
  Array.prototype.forEach.call(document.querySelectorAll('.cOjo'), function (b) { b.remove(); });
  var bn = document.getElementById('persBanner'); if (bn) bn.remove();
  if (!on) { toast('Pantalla personalizada'); return; }
  bn = document.createElement('div'); bn.id = 'persBanner';
  bn.innerHTML = '<span>✏️ Toca el ojo de lo que no quieras ver</span><button id="persRest">Mostrar todo</button><button id="persOk">Listo</button>';
  document.body.appendChild(bn);
  $('persOk').onclick = function () { personalizar(false); };
  $('persRest').onclick = function () { guardarOcultas([]); personalizar(true); };
  Array.prototype.forEach.call(document.querySelectorAll('.card[id]'), function (c) {
    if (c.closest('#navSel') || c.id === 'tiempoVacio') return;
    var b = document.createElement('button'); b.className = 'cOjo';
    var pon = function () { var o = c.classList.contains('cOculta'); b.textContent = o ? '🙈 Oculta · tocar para mostrar' : '👁 Ocultar'; b.classList.toggle('off', o); };
    pon();
    b.onclick = function (e) {
      e.stopPropagation(); e.preventDefault();
      var l = cartasOcultas().slice(), i = l.indexOf(c.id);
      if (i >= 0) l.splice(i, 1); else l.push(c.id);
      guardarOcultas(l); pon();
      if (i < 0) toast('«' + tituloCarta(c) + '» oculta');
    };
    c.insertBefore(b, c.firstChild);
  });
}
function guardarOcultas(l) { D.usr = D.usr || {}; D.usr.cartasOcultas = l; COLA.push({ tipo: 'usr', cambios: { cartasOcultas: l } }); aplicarOcultas(); }
try { aplicarOcultas(); $('persBtn').onclick = function () { personalizar(!PERS); }; } catch (e) {}

// v59: ordenar las pestañas arrastrándolas (mantén pulsada una pestaña y muévela)
function aplicarOrdenTabs() {
  var bar = document.querySelector('.tabbar'); if (!bar) return;
  var ord = ((D.usr || {}).ordenTabs) || []; if (!ord.length) return;
  ord.forEach(function (k) { var b = bar.querySelector('button[data-tab="' + k + '"]'); if (b) bar.appendChild(b); });
  Array.prototype.forEach.call(bar.querySelectorAll('button[data-tab]'), function (b) { if (ord.indexOf(b.getAttribute('data-tab')) < 0) bar.appendChild(b); });
}
(function () {
  var bar = document.querySelector('.tabbar'); if (!bar) return;
  aplicarOrdenTabs();
  // v60: con eventos táctiles (en el iPhone los de puntero se cancelaban al mover el dedo y la pestaña no se movía)
  var tPulsa = null, arr = null, x0 = 0, y0 = 0, comer = false, fantasma = null;
  function botones() { return Array.prototype.slice.call(bar.querySelectorAll('button[data-tab]')); }
  function guardar() {
    var o = botones().map(function (b) { return b.getAttribute('data-tab'); });
    D.usr = D.usr || {}; D.usr.ordenTabs = o; COLA.push({ tipo: 'usr', cambios: { ordenTabs: o } });
  }
  function mover(x) {
    if (fantasma) fantasma.style.left = (x - fantasma.offsetWidth / 2) + 'px';
    // la pestaña va al hueco según cuántas de las otras quedan a la izquierda del dedo
    var otras = botones().filter(function (b) { return b !== arr; }), pos = 0;
    otras.forEach(function (b) { var rc = b.getBoundingClientRect(); if (x > rc.left + rc.width / 2) pos++; });
    var ref = otras[pos] || null;
    if (ref !== arr.nextElementSibling || (!ref && bar.lastElementChild !== arr)) bar.insertBefore(arr, ref);
  }
  function soltar() {
    clearTimeout(tPulsa); tPulsa = null;
    if (!arr) return;
    arr.classList.remove('tabArr'); arr = null; bar.classList.remove('tabEdit');
    if (fantasma) { fantasma.remove(); fantasma = null; }
    guardar(); toast('Orden de las pestañas guardado'); comer = true; setTimeout(function () { comer = false; }, 500);
  }
  function empezar(b, x) {
    arr = b; bar.classList.add('tabEdit'); b.classList.add('tabArr');
    fantasma = b.cloneNode(true); fantasma.className = 'tabFantasma'; fantasma.removeAttribute('data-tab');
    var rc = b.getBoundingClientRect(); fantasma.style.width = rc.width + 'px'; fantasma.style.top = (rc.top - 14) + 'px';
    document.body.appendChild(fantasma); fantasma.style.left = (x - rc.width / 2) + 'px';
    try { if (navigator.vibrate) navigator.vibrate(15); } catch (e) {}
  }
  bar.addEventListener('touchstart', function (e) {
    var b = e.target.closest ? e.target.closest('button[data-tab]') : null; if (!b || e.touches.length > 1) return;
    x0 = e.touches[0].clientX; y0 = e.touches[0].clientY;
    clearTimeout(tPulsa); tPulsa = setTimeout(function () { empezar(b, x0); }, 400);
  }, { passive: true });
  bar.addEventListener('touchmove', function (e) {
    var t = e.touches[0];
    if (!arr) { if (tPulsa && (Math.abs(t.clientX - x0) > 12 || Math.abs(t.clientY - y0) > 12)) { clearTimeout(tPulsa); tPulsa = null; } return; }
    e.preventDefault(); mover(t.clientX);
  }, { passive: false });
  bar.addEventListener('touchend', function (e) { if (arr) e.preventDefault(); soltar(); }, { passive: false });
  bar.addEventListener('touchcancel', soltar);
  // Con ratón (en el ordenador) también
  var raton = false;
  bar.addEventListener('mousedown', function (e) { var b = e.target.closest('button[data-tab]'); if (!b) return; raton = true; x0 = e.clientX; tPulsa = setTimeout(function () { empezar(b, x0); }, 400); });
  document.addEventListener('mousemove', function (e) { if (raton && arr) mover(e.clientX); });
  document.addEventListener('mouseup', function () { if (raton) { raton = false; soltar(); } });
  bar.addEventListener('click', function (e) { if (arr || comer) { e.stopPropagation(); e.preventDefault(); } }, true);
  bar.addEventListener('contextmenu', function (e) { e.preventDefault(); });
})();

// v65: deslizar el dedo para pasar de pestaña. La pantalla sigue al dedo y al soltar pasa con una animación suave
// (antes saltaba de golpe al levantar el dedo). Desde el borde (32 px) funciona también encima de un mapa.
(function () {
  var sx = 0, sy = 0, st = 0, lx = 0, lt = 0, modo = 0, borde = false, sig = null, conts = [], ancho = 1, vel = 0;
  var FUERA = { cab: 1, tabbar: 1, toast: 1, biciFab: 1, repaso: 1, guia: 1, wrap: 1, fotoOv: 1, pdfOv: 1, infSheet: 1, evSheet: 1, otroVivo: 1, ofrece: 1, navSel: 1, persBanner: 1, fotoIn: 1, sheet: 1 };
  function enMenu(el) { for (var n = el; n && n !== document.body; n = n.parentNode) { if (n.id === 'navSel' || n.id === 'sheet' || n.id === 'guia' || n.id === 'wrap' || n.id === 'persBanner' || n.id === 'infSheet' || n.id === 'evSheet' || (n.classList && n.classList.contains('tabbar'))) return true; } return false; }
  function esMapa(el) { for (var n = el; n && n !== document.body; n = n.parentNode) if (n.classList && n.classList.contains('leaflet-container')) return true; return false; }
  function bloquea(el) {
    for (var n = el; n && n !== document.body; n = n.parentNode) {
      if (!n.classList) continue;
      if (n.classList.contains('leaflet-container')) return true;
      if (/^(INPUT|TEXTAREA|SELECT|CANVAS)$/.test(n.tagName)) return true;
      var cs = getComputedStyle(n); if ((cs.overflowX === 'auto' || cs.overflowX === 'scroll') && n.scrollWidth > n.clientWidth + 4) return true;
    }
    return false;
  }
  function vecina(dir) {
    var bs = Array.prototype.slice.call(document.querySelectorAll('.tabbar button[data-tab]')).map(function (b) { return b.getAttribute('data-tab'); });
    var actual = TAB === 'descanso' || TAB === 'cartilla' ? 'salud' : (TAB === 'rutas' ? 'mapa' : TAB), i = bs.indexOf(actual);
    if (i < 0) return null; var j = i + dir; return j >= 0 && j < bs.length ? bs[j] : null;
  }
  function contenidos() {
    return Array.prototype.filter.call(document.body.children, function (c) {
      if (FUERA[c.id] || /^(SCRIPT|STYLE|INPUT|NAV)$/.test(c.tagName) || (c.classList && (c.classList.contains('cab') || c.classList.contains('tabbar')))) return false;
      return c.offsetParent !== null || getComputedStyle(c).position === 'fixed' && getComputedStyle(c).display !== 'none';
    });
  }
  function poner(x, op, trans) {
    conts.forEach(function (c) { c.style.transition = trans || 'none'; c.style.transform = x ? 'translate3d(' + x + 'px,0,0)' : ''; c.style.opacity = op == null ? '' : op; });
  }
  function limpiar() { conts.forEach(function (c) { c.style.transition = ''; c.style.transform = ''; c.style.opacity = ''; c.style.willChange = ''; }); conts = []; }
  document.addEventListener('touchstart', function (e) {
    modo = 0; if (e.touches.length !== 1) return;
    var t = e.touches[0]; sx = lx = t.clientX; sy = t.clientY; st = lt = Date.now(); vel = 0; ancho = window.innerWidth || 390;
    borde = (sx < 32 || sx > ancho - 32) && !enMenu(e.target) && !PERS;
    if (borde && esMapa(e.target)) e.stopPropagation(); // el mapa no se mueve con ese gesto
    var pantallaMapa = document.body.classList.contains('mapaGrande') || document.body.classList.contains('mdFull') || document.body.classList.contains('lienzo');
    modo = (borde || (!pantallaMapa && !PERS && !enMenu(e.target) && !bloquea(e.target))) ? 1 : 0; // 1 = aún no se sabe si es horizontal
  }, { capture: true, passive: true });
  document.addEventListener('touchmove', function (e) {
    if (borde && esMapa(e.target)) e.stopPropagation();
    if (!modo) return;
    var t = e.touches[0], dx = t.clientX - sx, dy = t.clientY - sy, ahora = Date.now();
    if (modo === 1) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      if (Math.abs(dx) > Math.abs(dy) * 1.2) { modo = 2; sig = vecina(dx < 0 ? 1 : -1); conts = contenidos(); conts.forEach(function (c) { c.style.willChange = 'transform'; }); }
      else { modo = 0; return; }
    }
    e.preventDefault();
    var d2 = dx; if ((dx < 0 ? vecina(1) : vecina(-1)) === null) d2 = dx * 0.25; // al final de la fila, resistencia
    sig = vecina(dx < 0 ? 1 : -1);
    poner(d2, Math.max(0.55, 1 - Math.abs(d2) / ancho * 0.8));
    if (ahora > lt) { vel = (t.clientX - lx) / (ahora - lt); lx = t.clientX; lt = ahora; }
  }, { capture: true, passive: false });
  function terminar(e) {
    if (modo !== 2) { modo = 0; return; }
    modo = 0;
    var t = e.changedTouches && e.changedTouches[0], dx = (t ? t.clientX : lx) - sx, dir = dx < 0 ? 1 : -1, dest = vecina(dir);
    var pasa = dest && (Math.abs(dx) > ancho * 0.22 || (Math.abs(vel) > 0.45 && Math.abs(dx) > 30 && (vel < 0) === (dx < 0)));
    if (!pasa) { poner(0, 1, 'transform .22s cubic-bezier(.2,.9,.3,1), opacity .22s'); setTimeout(limpiar, 240); return; }
    // sale hacia el lado del gesto…
    poner(-dir * ancho * 0.45, 0, 'transform .14s ease-in, opacity .14s ease-in');
    setTimeout(function () {
      limpiar();
      irTab(dest);
      // …y la nueva entra desde el otro lado
      conts = contenidos();
      poner(dir * ancho * 0.3, 0);
      void document.body.offsetWidth;
      requestAnimationFrame(function () { poner(0, 1, 'transform .24s cubic-bezier(.2,.9,.3,1), opacity .2s ease-out'); setTimeout(limpiar, 260); });
    }, 140);
  }
  document.addEventListener('touchend', terminar, { capture: true, passive: true });
  document.addEventListener('touchcancel', function () { if (modo === 2) { poner(0, 1, 'transform .2s'); setTimeout(limpiar, 220); } modo = 0; }, { capture: true, passive: true });
})();

function irTab(t, mantener) {
  if (t === 'salud') t = SALUD_SUB || 'descanso';
  if (t === 'descanso' || t === 'cartilla') SALUD_SUB = t;
  if (t === 'llamar') activarBrujula();
  if (TAB === 'paseos' && t !== 'paseos') ACT = { tipo: S.tipo, off: S.off };
  TAB = t;
  document.body.classList.remove('tab-mapa', 'tab-hoy', 'tab-tiempo', 'tab-rutas', 'tab-paseos', 'tab-directo', 'tab-llamar', 'tab-descanso', 'tab-collares', 'tab-cartilla');
  document.body.classList.add('tab-' + t);
  document.querySelectorAll('.tabbar button').forEach(function (b) { var dt = b.getAttribute('data-tab'); b.classList.toggle('on', dt === t || (dt === 'mapa' && t === 'rutas') || (dt === 'salud' && (t === 'descanso' || t === 'cartilla'))); });
  Array.prototype.forEach.call(document.querySelectorAll('#saludSeg button'), function (b) { b.classList.toggle('on', b.getAttribute('data-sub') === t); });
  $('titulo').textContent = TITULOS[t];
  if (t === 'hoy') { S.tipo = 'dia'; S.off = 0; S.pila = []; todo(); if (AHORA) pintarAhora(); setTimeout(avisarRaros, 1500); }
  if (t === 'tiempo') { S.tipo = 'dia'; S.off = 0; S.pila = []; todo(); setTimeout(function () { var hayAlgo = CARTAS_TIEMPO.some(function (id) { return $(id) && $(id).style.display !== 'none'; }); if ($('tiempoVacio')) $('tiempoVacio').style.display = hayAlgo ? 'none' : ''; }, 200); }
  if (t === 'paseos') { if (!mantener) { S.tipo = ACT.tipo; S.off = ACT.off; } todo(); }
  if (t === 'descanso') { pintarDescanso(); pintarCrudo(); }
  if (t === 'collares') { pintarTema(); pintarAhora(); pintarDiag(); pintarAjustes(); pintarFamilia(); COLA.push({ tipo: 'histAvisos' }); }
  if (t === 'cartilla') pintarCartilla();
  if (t === 'rutas') abrirRutas(); else document.body.classList.remove('lienzo');
  if (t === 'mapa') abrirMapaDia(); else document.body.classList.remove('mdFull');
  if (t === 'tiempo') setTimeout(abrirTiempoYo, 60);
  if (t === 'llamar') { pintarLuz(); COLA.push({ tipo: 'ahora' }); }
  if (t === 'directo') { COLA.push({ tipo: 'ahora' }); if (!VIVO) { COLA.push({ tipo: 'vivoPre' }); DIR_ENC = false; pintarDirInicio(); } else setTimeout(function () { if (mapaV) mapaV.invalidateSize(); }, 60); }
  marcarTabVivo();
  if (t === 'paseos' && mapa) setTimeout(function () { mapa.invalidateSize(); }, 60);
  window.scrollTo(0, 0);
}
document.querySelectorAll('.tabbar button').forEach(function (b) { b.onclick = function () { irTab(b.getAttribute('data-tab')); }; });

// ---------- Descanso: sueño, actividad y movimiento por horas ----------
// Minutos en marcha por hora del día según el GPS (todo menos lo que fue en coche)
function movPorHora(pid, dia) {
  var h = [], d0 = parse(dia).getTime() / 1000, d1 = d0 + 86400;
  for (var i = 0; i < 24; i++) h.push(0);
  D.paseos.forEach(function (x) {
    if (x.perro !== pid || x.estado === 'coche' || x.estado === 'borrado' || x.fin <= d0 || x.inicio >= d1) return;
    var total = Math.max(1, x.fin - x.inicio), mov = tiempoDe(x);
    var t = Math.max(x.inicio, d0), fin = Math.min(x.fin, d1);
    while (t < fin) {
      var hh = Math.min(23, Math.floor((t - d0) / 3600)), hasta = Math.min(d0 + (hh + 1) * 3600, fin);
      h[hh] += (hasta - t) / total * mov / 60;
      t = hasta;
    }
  });
  return h;
}
function primerDiaSalud() {
  var m = D.dias[D.dias.length - 1], SD = D.salud || {};
  Object.keys(SD).forEach(function (k) { Object.keys(SD[k] || {}).forEach(function (d) { if (d < m) m = d; }); });
  return D.dias[0] < m ? D.dias[0] : m;
}
// Cuántos tramos tiene cada perro y cómo se han clasificado: si a uno le faltan paseos, aquí se ve por qué
function motivosDe(l) {
  var m = {}; l.filter(function (x) { return x.estado === 'coche' && x.motivo; }).forEach(function (x) { var k = String(x.motivo).replace(/^Cerebro: /, '').replace(/[\d,.]+ ?km\/h/g, '…').slice(0, 60); m[k] = (m[k] || 0) + 1; });
  var ks = Object.keys(m).sort(function (a, b) { return m[b] - m[a]; }).slice(0, 3);
  return ks.length ? '<span style="font-size:11px;color:var(--sub)">Descartado por: ' + ks.map(function (k) { return esc(k) + ' (' + m[k] + ')'; }).join(' · ') + '</span>' : '';
}
$('errCopiar').onclick = function () { COLA.push({ tipo: 'copiarErrores' }); };
$('errBorrar').onclick = function () { COLA.push({ tipo: 'borrarErrores' }); };
$('revBtn2').onclick = function () { COLA.push({ tipo: 'revisarPerros' }); $('revRes').innerHTML = '<div class="dim" style="margin-top:8px">Preguntando a Tractive por cada collar…</div>'; };
window.ponerRevision = function (r) {
  var c = $('revRes'); if (!c) return 'ok';
  if (r.error) { c.innerHTML = '<div class="diAviso">' + esc(r.error) + '</div>'; return 'ok'; }
  var ahora = Date.now() / 1000, hace = function (t) { if (!t) return 'nunca'; var m = Math.round((ahora - t) / 60); return m < 60 ? 'hace ' + m + ' min' : m < 2880 ? 'hace ' + Math.round(m / 60) + ' h' : 'hace ' + Math.round(m / 1440) + ' días'; };
  var h = (r.avisos || []).map(function (a) { return '<div class="diAviso">⚠️ ' + esc(a) + '</div>'; }).join('');
  h += (r.perros || []).map(function (p) {
    var pr = PERROS[p.id], nom = pr ? nomC(pr) : p.nombre, problemas = [];
    var todos = D.paseos.filter(function (x) { return x.perro === p.id; }), ult = todos.reduce(function (m, x) { return Math.max(m, x.fin); }, 0);
    if (p.errTracker || p.errPts) problemas.push('Tractive no deja leer este collar (' + esc(p.errTracker || p.errPts) + ')');
    if (p.estado && p.estado !== 'OPERATIONAL') problemas.push('El collar está «' + esc(p.estado) + '» (apagado, sin suscripción o en espera)');
    if (p.pts48 === 0) problemas.push('No ha mandado ninguna posición en 48 h: ¿está cargado y puesto?');
    if (!todos.length) problemas.push('No hay ningún paseo guardado de ' + nom + '. Pulsa ↻ para volver a descargar');
    else if (ahora - ult > 3 * 86400) problemas.push('Su último paseo guardado es de ' + hace(ult) + '');
    if (!p.petId) problemas.push('Falta su ficha de Tractive (sin ella no hay datos de salud)');
    return '<div class="lg"><div class="m"><b><span class="dot" style="background:' + (pr ? pr.color : '#888') + '"></span>' + esc(nom) + '</b>' +
      '<span>Estado: ' + esc(p.estado || '¿?') + ' · batería ' + (p.bateria != null ? p.bateria + ' %' : '¿?') + (p.ahorro ? ' · en casa (ahorro)' : '') + '</span>' +
      '<span>Última posición ' + hace(p.tPos) + ' · posiciones en 48 h: ' + (p.pts48 == null ? '¿?' : p.pts48) + ' · semanas guardadas: ' + (p.semanas == null ? '¿?' : p.semanas) + '</span>' +
      '<span>Paseos guardados: ' + todos.filter(function (x) { return x.estado === 'ok'; }).length + ' · tramos en total: ' + todos.length + '</span>' +
      (problemas.length ? problemas.map(function (t) { return '<span style="color:#FFB86B">⚠️ ' + t + '</span>'; }).join('') : '<span style="color:#46D483">✅ Todo en orden</span>') + '</div></div>';
  }).join('');
  if (r.recargar) h += '<div class="dim" style="margin-top:6px">He actualizado la lista de collares y estoy volviendo a descargar.</div>';
  c.innerHTML = h;
  return 'ok';
};
function pintarDiag() {
  var desde = iso(sumarDias(HOY, -29)), h = '';
  D.perros.forEach(function (p) {
    var l = D.paseos.filter(function (x) { return x.perro === p.id && x.dia >= desde; });
    var n = { ok: 0, coche: 0, largo: 0 }, km = { ok: 0, coche: 0, largo: 0 }, ultimo = null;
    l.forEach(function (x) { n[x.estado] = (n[x.estado] || 0) + 1; km[x.estado] = (km[x.estado] || 0) + x.km; if (!ultimo || x.fin > ultimo) ultimo = x.fin; });
    var todos = D.paseos.filter(function (x) { return x.perro === p.id; });
    h += '<div class="lg"><div class="m"><b><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</b>' +
      '<span>Paseos ' + n.ok + ' (' + fmt(km.ok) + ' km) · coche ' + n.coche + ' (' + fmt(km.coche) + ' km) · largos ' + n.largo + '</span>' +
      '<span>Último tramo: ' + (ultimo ? fechaCorta(iso(new Date(ultimo * 1000))) + ' ' + hora(ultimo) : 'ninguno') + ' · historial: ' + todos.length + ' tramos</span>' +
      motivosDe(l) +
      '<span style="color:var(--dim);font-size:10.5px">collar ' + p.id + '</span></div></div>';
  });
  $('diag').innerHTML = h;
  var na = notaAcierto();
  $('acierto').innerHTML = na ? '<div class="famBloque"><b>🎯 Acierto del detector de coche</b><div class="acBar"><i style="width:' + na.pc + '%"></i></div><div class="dim">De tus últimas ' + na.n + ' respuestas, la app había acertado ' + na.ok + ' (' + na.pc + ' %). Cuantas más corrijas, más afina.</div></div>' : '<div class="famBloque"><b>🎯 Acierto del detector de coche</b><div class="dim">Corrige o confirma unos pocos trayectos (con el repaso rápido) y aquí verás cuánto acierta.</div></div>';
}
// Salud según Tractive, en castellano: cada medida en su casilla. Lo técnico queda escondido abajo.
var MEDIDAS = {
  restingHeartRate: ['Pulsaciones en reposo', 'ppm', '#FF7A66'],
  heartRate: ['Pulsaciones', 'ppm', '#FF7A66'],
  restingRespiratoryRate: ['Respiración en reposo', 'resp/min', '#5AB0FF'],
  respiratoryRate: ['Respiración', 'resp/min', '#5AB0FF'],
  bark: ['Ladridos', '', '#F2B33D'],
  barking: ['Ladridos', '', '#F2B33D'],
  scratch: ['Rascado', '', '#B48CF2'],
  scratching: ['Rascado', '', '#B48CF2'],
  licking: ['Lamido', '', '#2BB3A3'],
  shaking: ['Sacudidas', '', '#8BD17C'],
  drinking: ['Bebida', '', '#5AB0FF'],
  eating: ['Comida', '', '#F2B33D'],
  sleep: ['Sueño', '', '#6C63FF'],
  sleepScore: ['Calidad del sueño', '', '#6C63FF'],
  activity: ['Actividad', '', '#46D483'],
  calories: ['Calorías', 'kcal', '#FF9C85'],
  wellness: ['Bienestar', '', '#46D483'],
  wellnessScore: ['Bienestar', '', '#46D483']
};
var ESTADOS_MEDIDA = {
  NOT_SYNCED_YET: 'Sin datos todavía', NOT_AVAILABLE: 'No disponible', UNAVAILABLE: 'No disponible', NOT_SUPPORTED: 'Este collar no lo mide',
  NO_DATA: 'Sin datos', CALCULATING: 'Calculando…', IN_PROGRESS: 'Calculando…', LEARNING: 'Aprendiendo lo normal en tu perro',
  NORMAL: 'Normal', OK: 'Normal', HIGH: 'Alto', LOW: 'Bajo', ELEVATED: 'Más alto de lo normal', REDUCED: 'Más bajo de lo normal', ABNORMAL: 'Fuera de lo normal'
};
var OCULTOS = { petId: 1, associatedData: 1, separationPhaseStatus: 1, _id: 1, _type: 1, _version: 1, stateTimeline: 1, state_timeline: 1, timeline: 1, states: 1 };
// Lo que Tractive manda en inglés, en castellano
var FRASES_EN = [
  [/^not enough data( yet)?( today)?\.?$/i, 'Aún no hay datos suficientes hoy'], [/^no data( today)?\.?$/i, 'Sin datos hoy'], [/^collecting data\.?$/i, 'Recogiendo datos…'],
  [/^(learning|still learning)\.?$/i, 'Aprendiendo lo normal en tu perro'], [/^calculating\.?$/i, 'Calculando…'],
  [/^very infrequent$/i, 'Muy poco frecuente'], [/^infrequent$/i, 'Poco frecuente'], [/^very frequent$/i, 'Muy frecuente'], [/^frequent$/i, 'Frecuente'],
  [/^rare(ly)?$/i, 'Casi nunca'], [/^occasional(ly)?$/i, 'De vez en cuando'], [/^(often)$/i, 'A menudo'], [/^none$/i, 'Nada'],
  [/^(within )?normal( range)?$/i, 'Normal'], [/^(usual|as usual|typical)$/i, 'Como siempre'],
  [/^(above normal|higher than usual|elevated|increased|higher)$/i, 'Más alto de lo normal'], [/^(below normal|lower than usual|reduced|decreased|lower)$/i, 'Más bajo de lo normal'],
  [/^stable$/i, 'Estable'], [/^good$/i, 'Bien'], [/^very good$/i, 'Muy bien'], [/^excellent$/i, 'Excelente'], [/^fair$/i, 'Regular'], [/^poor$/i, 'Mal'],
  [/^high$/i, 'Alto'], [/^low$/i, 'Bajo'], [/^medium|moderate$/i, 'Medio'], [/^active$/i, 'Activo'], [/^inactive$/i, 'Inactivo'], [/^resting$/i, 'Descansando'], [/^sleeping$/i, 'Durmiendo'],
  [/^not available\.?$/i, 'No disponible'], [/^not supported\.?$/i, 'Este collar no lo mide'], [/^unknown$/i, 'Desconocido']
];
var PALABRAS_EN = { not: 'no', enough: 'suficientes', data: 'datos', today: 'hoy', yesterday: 'ayer', yet: 'todavía', than: 'que', usual: 'lo normal', more: 'más', less: 'menos', higher: 'más alto', lower: 'más bajo',
  activity: 'actividad', sleep: 'sueño', rest: 'descanso', resting: 'en reposo', goal: 'objetivo', minutes: 'minutos', minute: 'minuto', hours: 'horas', score: 'puntuación', heart: 'corazón', rate: 'ritmo',
  time: 'tiempo', day: 'día', night: 'noche', calories: 'calorías', steps: 'pasos', distance: 'distancia', walk: 'paseo', play: 'juego', run: 'carrera', average: 'media', total: 'total', week: 'semana',
  and: 'y', of: 'de', the: '', for: 'para', with: 'con', no: 'no', normal: 'normal', frequent: 'frecuente', infrequent: 'poco frecuente', health: 'salud', alerts: 'avisos', status: 'estado', active: 'activo', duration: 'duración', count: 'número' };
function traducir(t) {
  if (t == null) return '';
  var x = String(t).trim(); if (!x) return '';
  for (var i = 0; i < FRASES_EN.length; i++) if (FRASES_EN[i][0].test(x)) return FRASES_EN[i][1];
  if (!/[a-z]/i.test(x) || /[áéíóúñ]/i.test(x)) return x;
  var r = x.replace(/[A-Za-z]+/g, function (w) { var k = w.toLowerCase(); return PALABRAS_EN[k] != null ? PALABRAS_EN[k] : w; }).replace(/\s+/g, ' ').trim();
  return r.charAt(0).toUpperCase() + r.slice(1);
}
function humanizar(k) { var t = k.replace(/([a-z])([A-Z])/g, '$1 $2').replace(/_/g, ' ').toLowerCase(); return traducir(t.charAt(0).toUpperCase() + t.slice(1)); }
function cuandoDia(o) { o = +o; return isNaN(o) ? '' : (o === 0 ? 'hoy' : (o === 1 ? 'ayer' : 'hace ' + o + ' días')); }
function haceIso(t) { var d = new Date(t); if (isNaN(d)) return t; var m = Math.round((Date.now() - d) / 60000); var hm = ('0' + d.getHours()).slice(-2) + ':' + ('0' + d.getMinutes()).slice(-2); return m < 1 ? 'ahora mismo' : (m < 60 ? 'hace ' + m + ' min (' + hm + ')' : (m < 1440 ? 'hoy a las ' + hm : d.toLocaleDateString('es-ES', { day: 'numeric', month: 'short' }) + ' a las ' + hm)); }
// ---------- Modo bici (botón flotante 🚲 en todas las pestañas) ----------
function biciHMax() { return (D.ajustes && D.ajustes.horasModoBici) || 8; }
function biciRango() { var bl = (D.usr && Array.isArray(D.usr.bici)) ? D.usr.bici : [], br = bl[bl.length - 1]; return (br && !br[1] && Date.now() - br[0] < biciHMax() * 3600000) ? br : null; }
function cambiarBici() {
  var on = !biciRango(), bl = (D.usr && Array.isArray(D.usr.bici)) ? D.usr.bici.slice() : [], h = biciHMax();
  if (on) bl.push([Date.now(), null]); else bl = bl.map(function (r) { return r[1] ? r : [r[0], Math.min(Date.now(), r[0] + h * 3600000)]; });
  D.usr = D.usr || {}; D.usr.bici = bl;
  COLA.push({ tipo: 'bici', on: on });
  toast(on ? '🚲 Modo bici encendido: lo que corran detrás de la bici cuenta como paseo. Tócalo otra vez al volver' : '🚲 Modo bici apagado');
  pintarBiciFab();
  if (TAB === 'collares') pintarAjustes();
}
function pintarBiciFab() {
  var b = document.getElementById('biciFab'); if (!b) return;
  var r = biciRango();
  b.classList.toggle('on', !!r);
  var tx = document.getElementById('biciFabTx'); if (tx) tx.textContent = r ? 'En bici desde las ' + hora(r[0] / 1000) : 'En bici';
  b.onclick = cambiarBici;
}
setInterval(function () { try { pintarBiciFab(); } catch (e) {} }, 60000);

// ---------- Objetivos y avisos ----------
var AJ = null;
function pintarAjustes() {
  var u = D.usr || {}, av = Object.assign({ objetivo: true, horaObjetivo: 19, bateria: 20, zonas: true, cartilla: true, semanal: true, calor: true, umbralCalor: 27, tendencias: true, voz: true, actividad: true, mensual: true, tareas: true, familia: true, raro: true, cargar: true, domingo: true, distancia: 150, objAuto: false, luzAuto: true, calendario: false }, u.avisos || {});
  if (!AJ) AJ = { objetivo: Object.assign({}, u.objetivo || {}), avisos: av };
  var a = AJ.avisos;
  var sw = function (k, t, sub) { return '<button class="ajSw' + (a[k] ? ' on' : '') + '" data-sw="' + k + '"><span><b>' + t + '</b><em>' + sub + '</em></span><i></i></button>'; };
  var h = '<div class="ajFila"><span><b>Nombre de cada collar</b><em>Por si en un móvil invitado (como el de Helenka) sale un código en vez del nombre</em></span></div><div class="ajObj">' + D.perros.map(function (p) {
    return '<label style="--c:' + p.color + '"><span><span class="dot" style="background:' + p.color + '"></span>' + esc(p.id) + '</span><input type="text" data-alias="' + p.id + '" value="' + esc(nomC(p)) + '"><small>nombre</small></label>';
  }).join('') + '</div>' +
    '<div class="ajObj">' + D.perros.map(function (p) {
    return '<label style="--c:' + p.color + '"><span><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</span><input type="number" inputmode="decimal" min="0" step="0.5" data-obj="' + p.id + '" placeholder="sin objetivo" value="' + (AJ.objetivo[p.id] || '') + '"><small>km al día</small></label>';
  }).join('') + '</div>' +
    '<div class="ajSug">' + D.perros.map(function (p) { var sg = objSugerido(p.id); return '<div><span><b style="color:' + p.color + '">' + esc(nomC(p)) + ':</b> le convienen unos ' + fmt(sg.km, 1) + ' km (≈' + sg.min + ' min) · ' + esc(sg.txt) + '</span><button data-usg="' + p.id + '">Usar</button></div>'; }).join('') + '<em>Orientativo, según raza y edad de su Cartilla. Cada perro es un mundo.</em></div>' +
    sw('objAuto', 'Objetivo automático', 'Se ajusta solo según su raza y su edad (útil mientras Moa crece)') +
    '<div class="ajSec">🐾 Paseos y objetivo</div>' +
    (function () {
      var bl = Array.isArray(u.bici) ? u.bici : [], br = bl[bl.length - 1], hMax = (D.ajustes && D.ajustes.horasModoBici) || 8;
      var on = !!(br && !br[1] && Date.now() - br[0] < hMax * 3600000);
      var sub = on ? 'Encendido desde las ' + hora(br[0] / 1000) + ' · apágalo al volver (se apaga solo a las ' + hMax + ' h)'
        : 'Enciéndelo al salir en la Mondraker con ellos: lo que corran detrás de la bici (hasta ' + ((D.ajustes && D.ajustes.velBiciMax) || 28) + ' km/h y ' + ((D.ajustes && D.ajustes.maxKmBici) || 40) + ' km) cuenta como paseo. Si se te olvida, la app intenta reconocer la bici sola';
      return '<button class="ajSw' + (on ? ' on' : '') + '" id="ajBici"><span><b>🚲 Modo bici</b><em>' + sub + '</em></span><i></i></button>';
    })() +
    sw('objetivo', 'Aviso si falta paseo', 'A las ' + a.horaObjetivo + ':30, si no han llegado a su objetivo') +
    '<div class="ajHoras">' + [17, 18, 19, 20, 21].map(function (hh) { return '<button data-hora="' + hh + '"' + (a.horaObjetivo === hh ? ' class="on"' : '') + '>' + hh + ':30</button>'; }).join('') + '</div>' +
    '<div class="ajSec">🔋 Collares</div>' +
    '<div class="ajFila"><span><b>Aviso de batería baja</b><em>Cuando un collar baje de este nivel</em></span><div class="ajHoras" style="margin:0">' + [0, 10, 20, 30].map(function (b) { return '<button data-bat="' + b + '"' + ((a.bateria || 0) === b ? ' class="on"' : '') + '>' + (b ? b + ' %' : 'No') + '</button>'; }).join('') + '</div></div>' +
    sw('zonas', 'Aviso si salen de casa', 'Marca tu casa en el mapa con «📍 Lugar» → «🏠 Casa»') +
    sw('cargar', 'Recordatorio de carga al llegar a casa', 'Si a un collar le queda poca batería para el próximo paseo') +
    sw('actividad', 'Aviso cuando empiecen a moverse', 'Aunque no tengas el directo: te avisa (y habla si la app está abierta) cuando los collares detectan que se han puesto en marcha') +
    '<div class="ajSec">🩺 Salud</div>' +
    sw('cartilla', 'Recordatorios de la cartilla', 'Vacunas y desparasitaciones') +
    sw('raro', 'Aviso si alguno va raro', 'Si va más lento de lo normal en sus rutas de siempre varios días seguidos') +
    sw('tendencias', 'Aviso de tendencias raras', 'Si andan, duermen o están activos muy distinto de lo normal') +
    '<div class="ajSec">📄 Informes y resúmenes</div>' +
    sw('semanal', 'Resumen semanal en PDF', 'Cada lunes, al abrir la app, se guarda el de la semana anterior') +
    sw('mensual', 'Informe mensual en PDF', 'Al empezar cada mes se guarda el del mes anterior (actividad, sueño, peso y notas)') +
    sw('domingo', 'Resumen del domingo', 'Cada domingo a las 21:00, su semana. Si tocas el aviso, te la lee en voz alta') +
    '<div class="ajSec">🌦 Tiempo</div>' +
    sw('calor', 'Aviso de calor', 'Por la mañana, si va a hacer calor, con las mejores horas para pasear') +
    sw('lluvia', 'Aviso de lluvia', 'Si va a llover a la hora a la que soléis salir, con tiempo y con la hora seca más cercana') +
    '<div class="ajHoras">' + [25, 27, 30].map(function (t) { return '<button data-calor="' + t + '"' + ((a.umbralCalor || 27) === t ? ' class="on"' : '') + '>desde ' + t + ' °C</button>'; }).join('') + '</div>' +
    '<div class="ajSec">🎧 Paseo en directo</div>' +
    sw('misKm', 'Ver mis km en el directo', 'Solo como referencia tuya. Nunca se usan para los km de los perros (en La Roda tú vas en la furgoneta y ellos corren fuera)') +
    sw('voz', 'Voz en el directo', 'El iPhone habla al empezar, cuando se ponen en marcha o se paran, cada kilómetro y al terminar') +
    '<div class="ajFila"><span><b>Aviso si se alejan de ti</b><em>En el directo, el iPhone te dice a qué distancia está y hacia dónde</em></span></div><div class="ajHoras">' + [[0, 'No'], [100, '100 m'], [150, '150 m'], [250, '250 m'], [400, '400 m']].map(function (t) { return '<button data-dist="' + t[0] + '"' + (+a.distancia === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="ajSec">👨‍👩 Familia y tareas</div>' +
    sw('tareas', 'Recordatorio de tareas', 'Si a su hora nadie ha marcado la comida, la pastilla o el paseo') +
    sw('familia', 'Avisos de la familia', '«Helenka ha empezado un paseo», «David ha terminado»…') +
    '<div class="ajSec">🎨 App</div>' +
    '<div class="ajFila"><span><b>Tamaño de letra</b><em>Para leer mejor las tarjetas</em></span></div><div class="ajHoras">' + [['', 'Normal'], ['g', 'Grande'], ['mg', 'Muy grande']].map(function (t) { return '<button data-letra="' + t[0] + '"' + (LETRA === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
    '<div class="ajFila"><span><b>Tema de la app</b><em>Colores</em></span></div><div class="ajHoras">' + [['', 'Noche'], ['bosque', 'Bosque'], ['lobo', 'Lobo'], ['atardecer', 'Atardecer']].map(function (t) { return '<button data-tema="' + t[0] + '"' + (((D.usr || {}).tema || '') === t[0] ? ' class="on"' : '') + '>' + t[1] + '</button>'; }).join('') + '</div>' +
    sw('calendario', 'Paseos en el Calendario', 'Cada paseo aparece en un calendario «Paseos perros» del iPhone') +
    '<div class="ajFila"><span><b>Tu teléfono</b><em>Sale en el cartel si se pierde un perro</em></span></div><div class="cAdd" style="margin:-4px 0 6px"><input id="ajTel" type="tel" placeholder="600 000 000" value="' + esc((D.usr || {}).telefono || '') + '"></div>' +
    '<div class="dim" style="margin:10px 0 12px;line-height:1.45">Los avisos se comprueban cada vez que se ejecuta el script: al abrir la app, al refrescarse el widget o con la automatización de Atajos.</div>' +
    '<button class="ajGuardar" id="ajGuardar">Guardar</button>' +
    '<div class="ajFila" style="margin-top:14px"><span><b>Copia de seguridad</b><em id="copiaTxt">' + ((D.usr || {}).copia ? 'Última copia: ' + haceTxt(D.usr.copia / 1000) + ' · se hace sola cada 3 días' : 'Aún no hay copia · se hace sola cada 3 días') + '</em></span></div>' +
    '<div class="ajHoras"><button id="cpHacer">Hacer copia ahora</button><button id="cpProbar">Comprobar copia</button><button id="cpRest">Restaurar copia</button></div>' +
    '<div class="dim" style="line-height:1.45">Se guarda en iCloud Drive › Scriptable › Copia paseos: historial, correcciones, cartilla, lugares y ajustes. Si cambias de iPhone, instala el script y pulsa «Restaurar copia».</div>';
  $('aj').innerHTML = h;
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-obj]'), function (i) { i.oninput = function () { var v = parseFloat(String(i.value).replace(',', '.')); if (v > 0) AJ.objetivo[i.getAttribute('data-obj')] = v; else delete AJ.objetivo[i.getAttribute('data-obj')]; }; });
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-sw]'), function (b) { b.onclick = function () { var k = b.getAttribute('data-sw'); a[k] = !a[k]; pintarAjustes(); }; });
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-hora]'), function (b) { b.onclick = function () { a.horaObjetivo = +b.getAttribute('data-hora'); pintarAjustes(); }; });
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-bat]'), function (b) { b.onclick = function () { a.bateria = +b.getAttribute('data-bat'); pintarAjustes(); }; });
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-calor]'), function (b) { b.onclick = function () { a.umbralCalor = +b.getAttribute('data-calor'); pintarAjustes(); }; });
  $('ajBici').onclick = cambiarBici;
  $('cpHacer').onclick = function () { COLA.push({ tipo: 'copia' }); $('copiaTxt').textContent = 'Haciendo la copia…'; };
  $('cpProbar').onclick = function () { COLA.push({ tipo: 'probarCopia' }); $('copiaTxt').textContent = 'Comprobando la copia…'; };
  $('cpRest').onclick = function () {
    if (!this.classList.contains('on')) { this.classList.add('on'); this.textContent = '¿Seguro? Toca otra vez'; return; }
    COLA.push({ tipo: 'restaurar' }); $('copiaTxt').textContent = 'Restaurando…'; this.classList.remove('on'); this.textContent = 'Restaurar copia';
  };
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-letra]'), function (b) { b.onclick = function () { ponerLetra(b.getAttribute('data-letra')); pintarAjustes(); }; });
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-dist]'), function (b) { b.onclick = function () { AJ.avisos.distancia = +b.getAttribute('data-dist'); pintarAjustes(); }; });
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-usg]'), function (b) { b.onclick = function () { var id = b.getAttribute('data-usg'); AJ.objetivo[id] = objSugerido(id).km; pintarAjustes(); toast('Pulsa «Guardar» para quedártelo'); }; });
  Array.prototype.forEach.call($('aj').querySelectorAll('[data-tema]'), function (b) { b.onclick = function () { var t = b.getAttribute('data-tema'); D.usr = D.usr || {}; D.usr.tema = t; ponerTema(t); COLA.push({ tipo: 'usr', cambios: { tema: t } }); pintarAjustes(); }; });
  $('ajGuardar').onclick = function () {
    if (AJ.avisos.objAuto) D.perros.forEach(function (p) { AJ.objetivo[p.id] = objSugerido(p.id).km; });
    var alias = Object.assign({}, (D.usr || {}).alias || {}), cambioAlias = false;
    Array.prototype.forEach.call($('aj').querySelectorAll('[data-alias]'), function (i) { var id = i.getAttribute('data-alias'), v = String(i.value || '').trim().toUpperCase(); if (v && v !== String(PERROS[id].nombre).toUpperCase()) { alias[id] = v; cambioAlias = true; } });
    if (cambioAlias) { D.usr = D.usr || {}; D.usr.alias = alias; COLA.push({ tipo: 'usr', cambios: { alias: alias } }); toast('Nombre guardado: se verá en la próxima actualización (↻)'); }
    D.usr = D.usr || {}; D.usr.objetivo = AJ.objetivo; D.usr.avisos = AJ.avisos; D.usr.telefono = $('ajTel').value.trim();
    COLA.push({ tipo: 'usr', cambios: { objetivo: AJ.objetivo, avisos: AJ.avisos, telefono: D.usr.telefono } });
    toast('Guardando…'); var y = window.scrollY; todo(); window.scrollTo(0, y);
  };
}
window.usrGuardado = function () { toast('✅ Guardado. La primera vez el iPhone te pedirá permiso para los avisos'); return 'ok'; };

// ---------- Cartilla: peso, vacunas, desparasitaciones y veterinario ----------
var CART = null, CPERRO = null, tCart = null;
var NAC_DEF = { CHOCO: '2024-02-02', MOA: '2025-11-19' };
function hoyIso() { return iso(HOY); }
function masDias(f, n) { var d = parse(f); d.setDate(d.getDate() + n); return iso(d); }
function cartDe(pid) {
  if (!CART) CART = JSON.parse(JSON.stringify((D.usr || {}).cartilla || {})); // también desde fuera de la pestaña Cartilla (cartel de perro perdido)
  var c = CART[pid] = CART[pid] || {};
  c.peso = c.peso || []; c.vac = c.vac || []; c.trat = c.trat || []; c.vet = c.vet || {};
  if (!c.nac && PERROS[pid] && NAC_DEF[String(PERROS[pid].nombre).toUpperCase()]) c.nac = NAC_DEF[String(PERROS[pid].nombre).toUpperCase()];
  return c;
}
function finPienso(co) { return masDias(co.abierto, Math.floor(co.saco * 1000 / co.gramos)); }
function proximos(c) {
  var ult = {}, out = [];
  c.vac.forEach(function (v) { if (v.prox && (!ult['v' + v.nombre] || v.fecha > ult['v' + v.nombre].fecha)) ult['v' + v.nombre] = v; });
  c.trat.forEach(function (t) { if (t.fecha && +t.cada > 0 && (!ult['t' + t.tipo] || t.fecha > ult['t' + t.tipo].fecha)) ult['t' + t.tipo] = t; });
  Object.keys(ult).forEach(function (k) {
    var x = ult[k];
    if (k[0] === 'v') out.push({ icono: '💉', que: 'Vacuna ' + x.nombre, fecha: x.prox });
    else out.push({ icono: x.tipo === 'Externa' ? '🪲' : '💊', que: 'Desparasitación ' + x.tipo.toLowerCase() + (x.producto ? ' · ' + x.producto : ''), fecha: masDias(x.fecha, +x.cada) });
  });
  if (c.comida && +c.comida.gramos > 0 && +c.comida.saco > 0 && c.comida.abierto) out.push({ icono: '🛒', que: 'Se acaba el pienso' + (c.comida.nombre ? ' (' + c.comida.nombre + ')' : ''), fecha: finPienso(c.comida) });
  return out.sort(function (a, b) { return a.fecha < b.fecha ? -1 : 1; });
}
function faltan(f) { var n = Math.round((parse(f) - HOY) / 86400000); return n < 0 ? { t: 'hace ' + (-n) + (n === -1 ? ' día' : ' días'), c: 'mal' } : n === 0 ? { t: 'hoy', c: 'mal' } : { t: 'en ' + n + (n === 1 ? ' día' : ' días'), c: n <= 7 ? 'pronto' : '' }; }
function edad(nac) {
  if (!nac) return '';
  var a = parse(nac), m = (HOY.getFullYear() - a.getFullYear()) * 12 + HOY.getMonth() - a.getMonth() - (HOY.getDate() < a.getDate() ? 1 : 0);
  return m < 12 ? m + (m === 1 ? ' mes' : ' meses') : Math.floor(m / 12) + (Math.floor(m / 12) === 1 ? ' año' : ' años') + (m % 12 ? ' y ' + (m % 12) + (m % 12 === 1 ? ' mes' : ' meses') : '');
}
function guardarCartilla(msg) {
  D.usr = D.usr || {}; D.usr.cartilla = CART;
  clearTimeout(tCart);
  tCart = setTimeout(function () { COLA.push({ tipo: 'usr', cambios: { cartilla: CART } }); }, 600);
  if (msg) toast(msg);
}
function fechaLarga(f) { return parse(f).toLocaleDateString('es-ES', { day: 'numeric', month: 'short', year: 'numeric' }); }
function pintarCartilla() {
  if (!CART) CART = JSON.parse(JSON.stringify((D.usr || {}).cartilla || {}));
  if (!D.perros.length) { $('cart').innerHTML = '<div class="card"><div class="dim">Todavía no hay collares en tu cuenta de Tractive.</div></div>'; return; }
  if (!CPERRO || !PERROS[CPERRO]) CPERRO = D.perros[0].id;
  $('cartPerros').innerHTML = D.perros.map(function (p) { return '<button class="chip' + (CPERRO === p.id ? ' on' : '') + '" style="--c:' + p.color + '" data-cp="' + p.id + '"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</button>'; }).join('');
  Array.prototype.forEach.call($('cartPerros').children, function (b) { b.onclick = function () { CPERRO = b.getAttribute('data-cp'); pintarCartilla(); }; });
  var p = PERROS[CPERRO], c = cartDe(CPERRO), pr = proximos(c), ultPeso = c.peso.slice().sort(function (a, b) { return a.d < b.d ? -1 : 1; });
  var h = '';
  // Próximo
  h += '<div class="card"><h2>Próximo <span class="sub">' + (D.usr && D.usr.avisos && D.usr.avisos.cartilla === false ? 'avisos apagados' : 'te aviso 3 días antes y el mismo día') + '</span></h2>' +
    (pr.length ? pr.map(function (x) { var f = faltan(x.fecha); return '<div class="cpx ' + f.c + '"><span>' + x.icono + '</span><div><b>' + esc(x.que) + '</b><em>' + fechaLarga(x.fecha) + '</em></div><i>' + f.t + '</i></div>'; }).join('')
      : '<div class="dim">Aún no hay nada apuntado. Añade abajo sus vacunas y desparasitaciones y la app te avisará cuando toque.</div>') + '</div>';
  // Datos y peso
  // Crecimiento: con el peso adulto esperado, lo normal para su edad (orientativo, depende de la raza)
  var meses = c.nac ? ((HOY - parse(c.nac)) / (86400000 * 30.44)) : null, cachorro = meses != null && meses < 18 && +c.adulto > 0;
  var esperado = function (d) { var m = (parse(d) - parse(c.nac)) / (86400000 * 30.44), T = [[2, .25], [3, .35], [4, .45], [5, .55], [6, .65], [7, .72], [8, .8], [9, .86], [10, .9], [11, .93], [12, .96], [15, .99], [18, 1]];
    if (m <= T[0][0]) return +c.adulto * T[0][1]; for (var i = 1; i < T.length; i++) if (m <= T[i][0]) return +c.adulto * (T[i - 1][1] + (T[i][1] - T[i - 1][1]) * (m - T[i - 1][0]) / (T[i][0] - T[i - 1][0])); return +c.adulto; };
  var todosKg = ultPeso.map(function (w) { return w.kg; }).concat(cachorro ? ultPeso.map(function (w) { return esperado(w.d); }) : []);
  var pesoMax = Math.max.apply(null, todosKg.concat([1])), pesoMin = Math.min.apply(null, todosKg.concat([pesoMax]));
  var graf = '';
  if (ultPeso.length >= 2) {
    var W = 300, H = 60, rng = Math.max(0.5, pesoMax - pesoMin), yk = function (k) { return (H - 6 - (k - pesoMin) / rng * (H - 14)).toFixed(1); }, xk = function (i) { return (i / (ultPeso.length - 1) * (W - 10) + 5).toFixed(1); };
    var pts = ultPeso.map(function (w, i) { return xk(i) + ',' + yk(w.kg); });
    graf = '<svg viewBox="0 0 ' + W + ' ' + H + '" class="hsvg" style="height:64px">' +
      (cachorro ? '<polyline points="' + ultPeso.map(function (w, i) { return xk(i) + ',' + yk(esperado(w.d)); }).join(' ') + '" fill="none" stroke="#8B969E" stroke-width="1.5" stroke-dasharray="4 4"/>' : '') +
      '<polyline points="' + pts.join(' ') + '" fill="none" stroke="' + p.color + '" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>' + pts.map(function (q) { var xy = q.split(','); return '<circle cx="' + xy[0] + '" cy="' + xy[1] + '" r="3" fill="' + p.color + '"/>'; }).join('') + '</svg>';
  }
  var creci = '';
  if (meses != null && meses < 18) {
    var ultP = ultPeso[ultPeso.length - 1];
    creci = '<div class="cAdd"><label class="cLbl">Peso de adulto esperado</label><input type="number" inputmode="decimal" step="0.5" id="cAdulto" placeholder="kg" value="' + (c.adulto || '') + '"><label class="cLbl">kg</label></div>';
    if (cachorro && ultP) {
      var e = esperado(ultP.d), dif = (ultP.kg - e) / e;
      creci += '<div class="hpie" style="margin:8px 0 0">Con ' + Math.round(meses) + ' meses lo normal sería unos <b>' + fmt(e * 0.9, 1) + '–' + fmt(e * 1.1, 1) + ' kg</b>; pesa ' + fmt(ultP.kg, 1) + ' kg ' + (Math.abs(dif) <= 0.1 ? '✅ va bien.' : (dif > 0 ? '(algo por encima).' : '(algo por debajo).')) + ' Línea discontinua: lo esperado. Es orientativo y depende de la raza; tu veterinario es quien mejor lo valora.</div>' +
        '<div class="hpie" style="margin:6px 0 0">Mientras crece (hasta los 12–18 meses), mejor paseos moderados y que corra y juegue a su ritmo, sin carreras largas forzadas ni muchos saltos.</div>';
    } else creci += '<div class="dim" style="margin-top:6px">Pon el peso que tendrá de adulto (pregúntaselo a tu veterinario) y verás si su peso va bien para su edad.</div>';
  }
  var ult = ultPeso[ultPeso.length - 1];
  var perfil = fotosDe('perfil|' + CPERRO), fp = perfil[perfil.length - 1];
  h += '<div class="card"><h2>' + esc(nomC(p)) + ' <span class="sub">' + esc(edad(c.nac)) + '</span></h2>' +
    '<div class="cPerfil">' + (fp ? '<img src="' + fp.th + '" data-ver="' + fp.id + '" data-clave="perfil|' + CPERRO + '">' : '<div class="cSinFoto">🐕</div>') +
    '<div><button class="cBtn2" id="cFoto">📷 ' + (fp ? 'Cambiar foto' : 'Poner foto') + '</button><div class="dim" style="margin-top:4px">Sale en el cartel si se pierde</div></div></div>' +
    '<div class="cAdd"><input id="cDesc" placeholder="Raza, color y señas (ej. podenca canela, mancha blanca en el pecho)" value="' + esc(c.desc || '') + '"></div>' +
    '<div class="cAdd"><input id="cChip" placeholder="Número de chip" inputmode="numeric" value="' + esc(c.chip || '') + '"></div>' +
    '<div class="cf2"><label>Nacimiento<input type="date" id="cNac" value="' + (c.nac || '') + '"></label><label>Peso actual<b>' + (ult ? fmt(ult.kg, 1) + ' kg' : '—') + '</b><em>' + (ult ? fechaLarga(ult.d) : 'sin pesar') + '</em></label></div>' + graf +
    '<div class="cAdd"><input type="date" id="pD" value="' + hoyIso() + '"><input type="number" inputmode="decimal" step="0.1" id="pK" placeholder="kg"><button id="pAdd">+ Peso</button></div>' + creci +
    (ultPeso.length ? '<div class="cList">' + ultPeso.slice().reverse().slice(0, 12).map(function (w) { return '<div><span>' + fechaLarga(w.d) + '</span><b>' + fmt(w.kg, 1) + ' kg</b><button data-del="peso" data-k="' + w.d + '|' + w.kg + '">✕</button></div>'; }).join('') + '</div>' : '') + '</div>';
  // Vacunas
  h += '<div class="card"><h2>Vacunas</h2>' +
    '<div class="cChips" id="vChips">' + ['Rabia', 'Polivalente', 'Leishmania', 'Tos de las perreras', 'Leptospirosis'].map(function (n) { return '<button data-vn="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
    '<div class="cAdd"><input id="vN" placeholder="Vacuna"><input type="date" id="vF" value="' + hoyIso() + '"></div>' +
    '<div class="cAdd"><label class="cLbl">Próxima</label><input type="date" id="vP" value="' + masDias(hoyIso(), 365) + '"><button id="vAdd">+ Vacuna</button></div>' +
    (c.vac.length ? '<div class="cList">' + c.vac.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (v) { return '<div><span><b>' + esc(v.nombre) + '</b> · ' + fechaLarga(v.fecha) + (v.prox ? '<em>próxima ' + fechaLarga(v.prox) + '</em>' : '') + '</span><button data-del="vac" data-k="' + esc(v.nombre) + '|' + v.fecha + '">✕</button></div>'; }).join('') + '</div>' : '') + '</div>';
  // Desparasitaciones
  h += '<div class="card"><h2>Desparasitaciones</h2>' +
    '<div class="cChips" id="tChips">' + [['Interna', 90], ['Externa', 30], ['Collar antiparasitario', 240], ['Otro', 30]].map(function (t) { return '<button data-tt="' + t[0] + '" data-tc="' + t[1] + '">' + t[0] + '</button>'; }).join('') + '</div>' +
    '<div class="cAdd"><input id="tT" placeholder="Tipo (interna, externa…)"><input id="tP" placeholder="Producto (opcional)"></div>' +
    '<div class="cAdd"><input type="date" id="tF" value="' + hoyIso() + '"><label class="cLbl">cada</label><input type="number" inputmode="numeric" id="tC" value="90" style="max-width:70px"><label class="cLbl">días</label><button id="tAdd">+ Dada</button></div>' +
    (c.trat.length ? '<div class="cList">' + c.trat.slice().sort(function (a, b) { return a.fecha < b.fecha ? 1 : -1; }).map(function (t) { return '<div><span><b>' + esc(t.tipo) + '</b>' + (t.producto ? ' · ' + esc(t.producto) : '') + ' · ' + fechaLarga(t.fecha) + '<em>cada ' + t.cada + ' días</em></span><button data-del="trat" data-k="' + esc(t.tipo) + '|' + t.fecha + '">✕</button></div>'; }).join('') + '</div>' : '') + '</div>';
  // Comida
  var co = c.comida || {}, quedan = co.gramos > 0 && co.saco > 0 && co.abierto ? Math.round((parse(finPienso(co)) - HOY) / 86400000) : null;
  h += '<div class="card"><h2>Comida <span class="sub">' + (quedan != null ? (quedan > 0 ? 'quedan unos ' + quedan + ' días de pienso' : 'el saco ya se habrá acabado') : '') + '</span></h2>' +
    '<div class="cAdd"><input id="coN" placeholder="Pienso (marca)" value="' + esc(co.nombre || '') + '"></div>' +
    '<div class="cAdd"><input id="coG" type="number" inputmode="numeric" placeholder="gramos al día" value="' + (co.gramos || '') + '"><input id="coS" type="number" inputmode="decimal" placeholder="saco (kg)" value="' + (co.saco || '') + '"></div>' +
    '<div class="cAdd"><label class="cLbl">Saco abierto el</label><input id="coA" type="date" value="' + (co.abierto || hoyIso()) + '"><button id="coOk">Guardar</button></div>' +
    '<div class="dim" style="margin-top:6px">Te aviso 5 días antes de que se acabe el saco. Cuando abras uno nuevo, cambia la fecha.</div></div>';
  // Gastos
  var g = c.gastos || [], esteMes = hoyIso().slice(0, 7), esteAnio = hoyIso().slice(0, 4);
  var totM = g.filter(function (x) { return x.f.slice(0, 7) === esteMes; }).reduce(function (a, x) { return a + x.e; }, 0), totA = g.filter(function (x) { return x.f.slice(0, 4) === esteAnio; }).reduce(function (a, x) { return a + x.e; }, 0);
  var porCat = {}; g.filter(function (x) { return x.f.slice(0, 4) === esteAnio; }).forEach(function (x) { porCat[x.cat] = (porCat[x.cat] || 0) + x.e; });
  var eur = function (n) { return n.toFixed(2).replace('.', ',') + ' €'; };
  h += '<div class="card"><h2>Gastos <span class="sub">este mes ' + eur(totM) + '</span></h2>' +
    '<div class="cf2"><label>Este mes<b>' + eur(totM) + '</b></label><label>Este año<b>' + eur(totA) + '</b></label></div>' +
    (Object.keys(porCat).length ? '<div class="dtot" style="margin:4px 0 8px">' + Object.keys(porCat).sort(function (a, b) { return porCat[b] - porCat[a]; }).map(function (k) { return '<span>' + esc(k) + ' <b>' + eur(porCat[k]) + '</b></span>'; }).join('') + '</div>' : '') +
    '<div class="cChips" id="gChips">' + ['Pienso', 'Veterinario', 'Medicinas', 'Seguro', 'Peluquería', 'Accesorios', 'Otros'].map(function (n) { return '<button data-gc="' + n + '">' + n + '</button>'; }).join('') + '</div>' +
    '<div class="cAdd"><input id="gC" placeholder="Qué (ej. Veterinario)"><input id="gE" type="number" inputmode="decimal" step="0.01" placeholder="€" style="max-width:90px"></div>' +
    '<div class="cAdd"><input id="gF" type="date" value="' + hoyIso() + '"><input id="gN" placeholder="Nota (opcional)"><button id="gAdd">+ Gasto</button></div>' +
    (g.length ? '<div class="cList">' + g.slice().sort(function (a, b) { return a.f < b.f ? 1 : -1; }).slice(0, 20).map(function (x) { return '<div><span><b>' + esc(x.cat) + '</b> · ' + fechaLarga(x.f) + (x.n ? '<em>' + esc(x.n) + '</em>' : '') + '</span><b>' + eur(x.e) + '</b><button data-del="gasto" data-k="' + x.f + '|' + x.e + '|' + esc(x.cat) + '">✕</button></div>'; }).join('') + '</div>' : '') + '</div>';
  // Informe para el veterinario
  h += '<button class="ajGuardar" id="cVetPdf" style="margin:0 0 12px">📄 Informe para el veterinario (PDF)</button>';
  // Veterinario
  h += '<div class="card"><h2>Veterinario</h2>' +
    '<div class="cAdd"><input id="vtN" placeholder="Clínica o veterinario" value="' + esc(c.vet.nombre || '') + '"></div>' +
    '<div class="cAdd"><input id="vtT" type="tel" placeholder="Teléfono" value="' + esc(c.vet.tel || '') + '">' + (c.vet.tel ? '<a class="cTel" data-tel="' + esc(c.vet.tel.replace(/[^\d+]/g, '')) + '">📞 Llamar</a>' : '') + '</div>' +
    '<textarea id="vtX" rows="3" class="cNotas" placeholder="Notas: alergias, chip, seguro, medicación…">' + esc(c.vet.notas || '') + '</textarea></div>';
  h += '<div class="card"><h2>Línea de vida <span class="sub">sus momentos</span></h2>' + htmlLineaVida(CPERRO) + '</div>';
  h += '<div class="card"><h2>Peso y actividad <span class="sub">últimos 12 meses</span></h2><div class="pesoAct"><canvas id="pesoActC"></canvas></div><div class="hpie" style="margin:6px 0 0">Barras: km de cada mes · línea: su peso. Así se ve si coge peso cuando anda menos.</div></div>';
  $('cart').innerHTML = h;
  setTimeout(function () { try { graficaPesoAct(CPERRO); } catch (e) {} }, 0);
  // Eventos
  $('cNac').onchange = function () { c.nac = this.value; guardarCartilla(); pintarCartilla(); };
  $('cFoto').onclick = function () { pedirFoto('perfil|' + CPERRO); };
  $('cDesc').onchange = function () { c.desc = this.value.trim(); guardarCartilla('Guardado'); };
  $('cChip').onchange = function () { c.chip = this.value.trim(); guardarCartilla('Guardado'); };
  Array.prototype.forEach.call($('cart').querySelectorAll('[data-ver]'), function (b) { b.onclick = function () { verFoto(b.getAttribute('data-clave'), b.getAttribute('data-ver')); }; });
  $('coOk').onclick = function () { c.comida = { nombre: $('coN').value.trim(), gramos: +$('coG').value || 0, saco: parseFloat(String($('coS').value).replace(',', '.')) || 0, abierto: $('coA').value }; guardarCartilla('Comida guardada'); pintarCartilla(); };
  Array.prototype.forEach.call($('gChips').children, function (b) { b.onclick = function () { $('gC').value = b.getAttribute('data-gc'); }; });
  $('gAdd').onclick = function () { var e = parseFloat(String($('gE').value).replace(',', '.')), cat = $('gC').value.trim(); if (!(e > 0) || !cat) { toast('Pon qué es y cuánto'); return; } c.gastos = (c.gastos || []).concat([{ f: $('gF').value || hoyIso(), cat: cat, e: e, n: $('gN').value.trim() }]); guardarCartilla('Gasto apuntado'); pintarCartilla(); };
  $('cVetPdf').onclick = function () { pdfVeterinario(CPERRO); };
  if ($('cAdulto')) $('cAdulto').onchange = function () { var v = parseFloat(String(this.value).replace(',', '.')); c.adulto = v > 0 ? v : ''; guardarCartilla('Guardado'); pintarCartilla(); };
  $('pAdd').onclick = function () { var kg = parseFloat(String($('pK').value).replace(',', '.')), d = $('pD').value; if (!(kg > 0) || !d) { toast('Pon la fecha y los kilos'); return; } c.peso = c.peso.filter(function (w) { return w.d !== d; }); c.peso.push({ d: d, kg: kg }); guardarCartilla('Peso apuntado'); pintarCartilla(); };
  Array.prototype.forEach.call($('vChips').children, function (b) { b.onclick = function () { $('vN').value = b.getAttribute('data-vn'); }; });
  $('vF').onchange = function () { if (this.value) $('vP').value = masDias(this.value, 365); };
  $('vAdd').onclick = function () { var n = $('vN').value.trim(), f = $('vF').value; if (!n || !f) { toast('Pon la vacuna y la fecha'); return; } c.vac.push({ nombre: n, fecha: f, prox: $('vP').value || '' }); guardarCartilla('Vacuna apuntada'); pintarCartilla(); };
  Array.prototype.forEach.call($('tChips').children, function (b) { b.onclick = function () { $('tT').value = b.getAttribute('data-tt'); $('tC').value = b.getAttribute('data-tc'); }; });
  $('tAdd').onclick = function () { var t = $('tT').value.trim(), f = $('tF').value, n = parseInt($('tC').value, 10); if (!t || !f) { toast('Pon el tipo y la fecha'); return; } c.trat.push({ tipo: t.charAt(0).toUpperCase() + t.slice(1), producto: $('tP').value.trim(), fecha: f, cada: n > 0 ? n : 0 }); guardarCartilla('Desparasitación apuntada'); pintarCartilla(); };
  Array.prototype.forEach.call($('cart').querySelectorAll('.cTel[data-tel]'), function (a) { a.onclick = function () { abrirUrl('tel:' + a.getAttribute('data-tel')); }; });
  ['vtN', 'vtT', 'vtX'].forEach(function (id) { $(id).onchange = function () { c.vet = { nombre: $('vtN').value.trim(), tel: $('vtT').value.trim(), notas: $('vtX').value }; guardarCartilla('Guardado'); }; });
  Array.prototype.forEach.call($('cart').querySelectorAll('[data-del]'), function (b) {
    b.onclick = function () {
      if (!b.classList.contains('seguro')) { b.classList.add('seguro'); b.textContent = '¿Borrar?'; return; }
      var tipo = b.getAttribute('data-del'), k = b.getAttribute('data-k').split('|');
      if (tipo === 'peso') c.peso = c.peso.filter(function (w) { return !(w.d === k[0] && String(w.kg) === k[1]); });
      if (tipo === 'vac') c.vac = c.vac.filter(function (v) { return !(v.nombre === k[0] && v.fecha === k[1]); });
      if (tipo === 'trat') c.trat = c.trat.filter(function (t) { return !(t.tipo === k[0] && t.fecha === k[1]); });
      if (tipo === 'gasto') c.gastos = (c.gastos || []).filter(function (x) { return !(x.f === k[0] && String(x.e) === k[1] && x.cat === k[2]); });
      guardarCartilla('Borrado'); pintarCartilla();
    };
  });
}

// ---------- Tiempo para pasear ----------
function pintarTiempo() {
  var c = $('tiempo'), T = D.tiempo, u = D.usr || {}, umbral = ((u.avisos || {}).umbralCalor) || 27;
  if (TAB !== 'tiempo' || !T || !T.horas) { $('tiempoCard').style.display = 'none'; if ($('tiempo') && TAB === 'tiempo') $('tiempo').innerHTML = ''; return; }
  var ahora = new Date(), clave = iso(ahora) + 'T' + ('0' + ahora.getHours()).slice(-2);
  var i0 = 0; T.horas.forEach(function (x, i) { if (x.h.slice(0, 13) <= clave) i0 = i; });
  var l = T.horas.slice(i0, i0 + 14);
  if (!l.length) { $('tiempoCard').style.display = 'none'; return; }
  var mx = Math.max.apply(null, l.map(function (x) { return x.sens; }).concat([umbral + 2])), mn = Math.min.apply(null, l.map(function (x) { return x.sens; }));
  var col = function (v) { return v >= umbral ? '#FF7A66' : (v >= umbral - 3 ? '#F2B33D' : '#46D483'); };
  var h = '<div class="tbars">' + l.map(function (x) {
    var alto = Math.max(12, (x.sens - Math.min(mn, umbral - 10)) / (mx - Math.min(mn, umbral - 10)) * 100);
    return '<div><b>' + Math.round(x.sens) + '°</b><i style="height:' + alto.toFixed(0) + '%;background:' + col(x.sens) + '"></i><span>' + x.h.slice(11, 13) + '</span>' + (x.lluvia >= 40 ? '<em>💧' + x.lluvia + '%</em>' : '<em></em>') + '</div>';
  }).join('') + '</div>';
  var malas = l.filter(function (x) { return x.sens >= umbral; }), buenas = l.filter(function (x) { var hh = +x.h.slice(11, 13); return x.sens < umbral - 2 && hh >= 7 && hh <= 22 && (x.lluvia == null || x.lluvia < 50); });
  var txt = malas.length ? '🌡️ Calor de ' + malas[0].h.slice(11, 13) + ' a ' + (+malas[malas.length - 1].h.slice(11, 13) + 1) + ' h (hasta ' + Math.round(Math.max.apply(null, malas.map(function (x) { return x.sens; }))) + ' °C de sensación). Evita esas horas y lleva agua.'
    : (buenas.length ? '✅ Buenas horas para pasear: ' + buenas.slice(0, 4).map(function (x) { return x.h.slice(11, 13) + ' h'; }).join(', ') + (buenas.length > 4 ? '…' : '') : 'Hoy no hay horas ideales: mira la lluvia antes de salir.');
  var uv = Math.max.apply(null, l.map(function (x) { return x.uv || 0; }));
  $('tiempoSub').textContent = 'sensación térmica';
  c.innerHTML = h + '<div class="hpie" style="margin:8px 0 0">' + txt + (uv >= 7 ? ' UV muy alto: busca sombra.' : '') + '</div>';
}
window.ponerTiempo = function (t) { if (t) { D.tiempo = t; pintarTiempo(); } return 'ok'; };
// ---------- Tendencias ----------
function pintarTendencias() {
  var c = $('tend'), l = D.tendencias || [];
  if (S.tipo !== 'dia' || S.off !== 0 || !l.length) { $('tendCard').style.display = 'none'; return; }
  c.innerHTML = l.map(function (t) { var p = PERROS[t.perro] || {}; return '<div class="tnd ' + t.nivel + '"><span class="dot" style="background:' + (p.color || '#888') + '"></span><div>' + esc(capN(t.texto)) + '</div></div>'; }).join('') +
    '<div class="hpie" style="margin:8px 0 0">Comparado con sus últimas semanas. No es un diagnóstico: si algo te preocupa, coméntalo con el veterinario.</div>';
}
window.copiaRes = function (t) { toast(t); var e = $('copiaTxt'); if (e) e.textContent = t; return 'ok'; };

function pintarCrudo() {
  var C = D.saludCrudo || {}, h = '', tec = '';
  D.perros.forEach(function (p) {
    var x = C[p.id];
    h += '<div class="slh"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</div>';
    tec += '<div class="d7h"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</div>';
    if (!x) { h += '<div class="dim" style="margin-bottom:12px">' + (p.petId ? 'Aún sin respuesta de Tractive para ' + esc(nomC(p)) + '. Se vuelve a pedir en un par de minutos.' : 'No encuentro la ficha de ' + esc(nomC(p)) + ' en Tractive, así que no llegan sus datos de salud. Lo vuelvo a intentar cada hora; si sigue así, en la app de Tractive comprueba que su collar está asignado a su perfil de mascota.') + '</div>'; return; }
    if (!x.campos.length) { h += '<div class="dim" style="margin-bottom:12px">Tractive no ha mandado datos de salud' + (x.st >= 400 ? ' (puede que tu plan no los incluya)' : '') + '.</div>'; return; }
    tec += x.campos.map(function (c) { return '<div class="tl"><span>' + esc(c[0]) + '</span><b>' + esc(c[1]) + '</b></div>'; }).join('');
    // Agrupar por medida: «restingHeartRate.status», «restingHeartRate.dayOffset»… → una casilla
    var g = {}, sync = null, avisos = null;
    x.campos.forEach(function (c) {
      var partes = c[0].split('.'), k = partes[0], sub = partes.slice(1).join('.');
      if (OCULTOS[k] || /timeline|^state/i.test(k)) return;
      if (k === 'activityDataSyncedAt') { sync = c[1]; return; }
      if (k === 'healthAlerts') { if (/unseen/i.test(sub)) avisos = c[1]; return; }
      (g[k] = g[k] || {})[sub || 'valor'] = c[1];
    });
    var casillas = Object.keys(g).map(function (k) {
      var m = g[k], def = MEDIDAS[k] || [humanizar(k), '', '#8B969E'];
      var valor = null, clave = null;
      ['value', 'valor', 'average', 'avg', 'current', 'bpm', 'count', 'minutes', 'duration', 'score', 'total'].some(function (q) { if (m[q] != null && !isNaN(+m[q])) { valor = +m[q]; clave = q; return true; } return false; });
      if (valor == null) Object.keys(m).some(function (q) { if (!/offset|status|unit|time|date|at$/i.test(q) && m[q] !== '' && !isNaN(+m[q])) { valor = +m[q]; clave = q; return true; } return false; });
      var unidad = def[1];
      if (!unidad && clave && /minute|duration/i.test(clave)) unidad = 'min';
      if (!unidad && clave && /score|points?/i.test(clave)) unidad = 'puntos';
      // Un 0 en sueño o actividad a media mañana es que el collar aún no lo ha calculado
      if (valor === 0 && /sleep|activity/i.test(k) && !m.status) valor = null;
      var textos = ['status', 'label', 'text', 'description', 'level', 'state'].map(function (q) { return m[q]; }).filter(function (v) { return v != null && v !== '' && isNaN(+v); });
      var est = textos.length ? (ESTADOS_MEDIDA[textos[0]] || traducir(textos[0])) : '';
      var cuando = m.dayOffset != null ? cuandoDia(m.dayOffset) : '';
      var sinDatos = valor == null;
      return { orden: sinDatos ? 1 : 0, html: '<div class="hc' + (sinDatos ? ' vacia' : '') + '" style="--c:' + def[2] + '"><span>' + esc(def[0]) + '</span>' +
        '<b>' + (sinDatos ? '—' : (unidad === 'min' && valor >= 60 ? Math.floor(valor / 60) + '<small>h</small> ' + Math.round(valor % 60) + '<small>min</small>' : fmt(valor, valor % 1 ? 1 : 0) + (unidad ? '<small>' + unidad + '</small>' : ''))) + '</b>' +
        '<em>' + esc(sinDatos ? (est || 'Sin datos') : [est, cuando].filter(Boolean).join(' · ')) + '</em></div>' };
    }).sort(function (a, b) { return a.orden - b.orden; });
    h += '<div class="hgrid">' + casillas.map(function (c) { return c.html; }).join('') + '</div>';
    var pie = [];
    if (sync) pie.push('Actividad sincronizada ' + haceIso(sync));
    if (avisos != null) pie.push(+avisos ? '<b style="color:#FF7A66">' + avisos + (+avisos === 1 ? ' aviso de salud sin ver' : ' avisos de salud sin ver') + ' (míralo en la app de Tractive)</b>' : 'Sin avisos de salud');
    if (pie.length) h += '<div class="hpie">' + pie.join(' · ') + '</div>';
  });
  $('crudo').innerHTML = h;
  $('crudoTec').innerHTML = tec;
}
function pintarDescanso() {
  var dia = iso(sumarDias(HOY, -SOFF)), f = parse(dia);
  $('dLblA').textContent = SOFF === 0 ? 'Hoy' : (SOFF === 1 ? 'Ayer' : f.toLocaleDateString('es-ES', { weekday: 'long' }));
  $('dLblB').textContent = f.toLocaleDateString('es-ES', { day: 'numeric', month: 'long', year: 'numeric' });
  $('dAnt').disabled = dia <= primerDiaSalud();
  $('dSig').disabled = SOFF === 0;
  var h = '';
  D.perros.forEach(function (p) {
    var v = saludDia(p.id, dia);
    var ok = D.paseos.filter(function (x) { return x.perro === p.id && x.dia === dia && x.estado === 'ok'; });
    var horas = movPorHora(p.id, dia), mx = Math.max.apply(null, horas.concat([5]));
    var dormido = v && (v.noche != null || v.dia != null) ? (v.noche || 0) + (v.dia || 0) : null;
    var pct = v && v.activo != null && v.objetivo ? Math.round(v.activo / v.objetivo * 100) : null;
    h += '<div class="card dc" style="--c:' + p.color + '"><div class="dcTop"><div class="n"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</div>' +
      (v ? '' : '<span class="dim">Sin datos de Tractive ese día</span>') + '</div>' +
      '<div class="dcBig"><div><span>' + ico('moon') + 'Dormido</span><b>' + (dormido != null ? fmtMin(dormido) : '–') + '</b>' +
      '<em>' + (v && v.noche != null ? 'noche ' + fmtMin(v.noche) + (v.dia != null ? ' · siestas ' + fmtMin(v.dia) : '') : '&nbsp;') + '</em></div>' +
      '<div><span>' + ico('run') + 'Activo</span><b>' + (v && v.activo != null ? fmtMin(v.activo) : '–') + '</b>' +
      '<em>' + (pct != null ? pct + ' % del objetivo (' + fmtMin(v.objetivo) + ')' : '&nbsp;') + '</em>' +
      (pct != null ? '<div class="prog"><i style="width:' + Math.min(100, pct) + '%;background:' + SCOL.activo + '"></i></div>' : '') + '</div></div>' +
      (v ? barraSueno(v) : '') +
      '<div class="dcSub"><span>Movimiento por horas (GPS)</span><span>' + (ok.length ? fmt(sumaKm(ok)) + ' km de paseo' : 'sin paseos') + '</span></div>' +
      '<div class="horas">' + horas.map(function (m) { return '<i class="' + (m < 0.5 ? 'cero' : '') + '" style="height:' + Math.max(4, m / mx * 100) + '%"></i>'; }).join('') + '</div>' +
      '<div class="horasL"><span>0 h</span><span>6 h</span><span>12 h</span><span>18 h</span><span>24 h</span></div></div>';
  });
  $('desc2').innerHTML = h;
  // Últimos 7 días hasta el día elegido
  var h7 = '';
  D.perros.forEach(function (p) {
    h7 += '<div class="d7h"><span class="dot" style="background:' + p.color + '"></span>' + p.nombre + '</div>';
    for (var i = 0; i < 7; i++) {
      var d = iso(sumarDias(f, -i)), v = saludDia(p.id, d), barra = '';
      if (v) ['noche', 'dia', 'calma', 'activo'].forEach(function (k) { if (v[k]) barra += '<div style="width:' + Math.min(100, v[k] / 1440 * 100) + '%;background:' + SCOL[k] + '"></div>'; });
      h7 += '<div class="d7"><span class="f">' + parse(d).toLocaleDateString('es-ES', { weekday: 'short', day: 'numeric' }) + '</span><div class="sbar">' + barra + '</div><b>' +
        (v && (v.noche != null || v.dia != null) ? fmtMin((v.noche || 0) + (v.dia || 0)) : '<span class="dim">–</span>') + '</b></div>';
    }
  });
  h7 += '<div class="sk" style="grid-template-columns:repeat(4,1fr);margin-top:10px">' + ['noche', 'dia', 'calma', 'activo'].map(function (k) {
    return '<div><span><i style="background:' + SCOL[k] + '"></i>' + { noche: 'Noche', dia: 'Siestas', calma: 'Descanso', activo: 'Activo' }[k] + '</span></div>';
  }).join('') + '</div>';
  $('desc7').innerHTML = h7;
  pintarHistorico();
}
// ---------- Histórico de salud y actividad ----------
// Paseo y tiempo en marcha salen del GPS (histórico completo). Sueño, descanso y medidas de salud: lo que la app ha ido guardando cada día.
var HIST = '365';
var HIST_OP = [['30', '30 días'], ['90', '3 meses'], ['anio', 'Este año'], ['365', '12 meses'], ['todo', 'Todo']];
function diasHist() {
  var fin = HOY, ini;
  if (HIST === 'anio') ini = new Date(HOY.getFullYear(), 0, 1);
  else if (HIST === 'todo') ini = PRIMERO;
  else ini = sumarDias(HOY, -(+HIST) + 1);
  var l = []; for (var d = new Date(ini); d <= fin; d = sumarDias(d, 1)) l.push(iso(d));
  return l;
}
function serieHist(pid, k, dias) {
  var o = {};
  if (k === 'km' || k === 'mov') {
    var desde = dias[0];
    D.paseos.forEach(function (x) { if (x.perro === pid && x.estado === 'ok' && x.dia >= desde) o[x.dia] = (o[x.dia] || 0) + (k === 'km' ? x.km : tiempoDe(x) / 60); });
    // los días sin paseos (con collar ya puesto) cuentan como 0
    dias.forEach(function (d) { if (o[d] == null && d >= D.dias[0]) o[d] = 0; });
    return o;
  }
  if (k === 'sueno' || k === 'calma' || k === 'activo') {
    var SD = (D.salud || {})[pid] || {};
    dias.forEach(function (d) { var v = SD[d]; if (!v) return; var n = k === 'sueno' ? (v.noche != null || v.dia != null ? (v.noche || 0) + (v.dia || 0) : null) : v[k]; if (n != null) o[d] = n; });
    return o;
  }
  var M = (((D.saludMed || {})[pid] || {})[k]) || {};
  dias.forEach(function (d) { if (M[d] && M[d].v != null) o[d] = M[d].v; });
  return o;
}
function cubosHist(dias) {
  var n = dias.length, c = [];
  if (n <= 45) dias.forEach(function (d) { c.push({ l: String(parse(d).getDate()), dias: [d] }); });
  else if (n <= 200) { for (var i = 0; i < n; i += 7) c.push({ l: String(parse(dias[i]).getDate()) + ' ' + MESES[parse(dias[i]).getMonth()], dias: dias.slice(i, i + 7) }); }
  else { var g = {}; dias.forEach(function (d) { var k = d.slice(0, 7); if (!g[k]) { g[k] = { l: MESES[+d.slice(5, 7) - 1], dias: [] }; c.push(g[k]); } g[k].dias.push(d); }); }
  return c;
}
function barrasHist(cub, ser, color) {
  var vals = cub.map(function (b) { var v = b.dias.filter(function (d) { return ser[d] != null; }).map(function (d) { return ser[d]; }); return v.length ? v.reduce(function (a, x) { return a + x; }, 0) / v.length : null; });
  var mx = Math.max.apply(null, vals.filter(function (v) { return v != null; }).concat([0.0001]));
  var W = 300, H = 46, n = cub.length, an = W / n, bw = Math.max(1, an * 0.7), h = '<svg viewBox="0 0 ' + W + ' ' + (H + 12) + '" preserveAspectRatio="none" class="hsvg">';
  vals.forEach(function (v, i) {
    var x = i * an + (an - bw) / 2;
    if (v == null) h += '<rect x="' + x.toFixed(1) + '" y="' + (H - 1.5) + '" width="' + bw.toFixed(1) + '" height="1.5" fill="rgba(255,255,255,.08)"/>';
    else { var bh = Math.max(1.5, v / mx * H); h += '<rect x="' + x.toFixed(1) + '" y="' + (H - bh).toFixed(1) + '" width="' + bw.toFixed(1) + '" height="' + bh.toFixed(1) + '" rx="1.5" fill="' + color + '"/>'; }
  });
  var cada = Math.ceil(n / 7);
  cub.forEach(function (b, i) { if (i % cada === 0) h += '<text x="' + (i * an + an / 2).toFixed(1) + '" y="' + (H + 10) + '" text-anchor="middle" font-size="8" fill="#59636B">' + esc(b.l) + '</text>'; });
  return h + '</svg>';
}
function pintarHistorico() {
  var c = $('hist'); if (!c) return;
  $('histRap').innerHTML = HIST_OP.map(function (o) { return '<button class="chip' + (HIST === o[0] ? ' on' : '') + '" data-h="' + o[0] + '">' + o[1] + '</button>'; }).join('');
  Array.prototype.forEach.call($('histRap').children, function (b) { b.onclick = function () { HIST = b.getAttribute('data-h'); pintarHistorico(); }; });
  var dias = diasHist(), cub = cubosHist(dias);
  $('histSub').textContent = dias.length <= 45 ? 'por día' : (dias.length <= 200 ? 'media por semana' : 'media por mes');
  var defs = [
    { k: 'km', t: 'Paseo', c: '#46D483', f: function (v) { return fmt(v) + ' km'; }, nota: 'al día · GPS' },
    { k: 'mov', t: 'En marcha', c: '#8BD17C', f: function (v) { return Math.round(v) + ' min'; }, nota: 'al día · GPS' },
    { k: 'sueno', t: 'Sueño', c: '#6C63FF', f: fmtMin, nota: 'al día' },
    { k: 'calma', t: 'Descanso', c: '#2BB3A3', f: fmtMin, nota: 'al día' },
    { k: 'activo', t: 'Activo', c: '#F2B33D', f: fmtMin, nota: 'al día' }
  ];
  var h = '', primeroSalud = null;
  D.perros.forEach(function (p) {
    var med = Object.keys(((D.saludMed || {})[p.id]) || {});
    if (med.indexOf('restingHeartRate') < 0) med.unshift('restingHeartRate');
    var lista = defs.concat(med.map(function (k) { var m = MEDIDAS[k] || [humanizar(k), '', '#8B969E']; return { k: k, t: m[0], c: m[2], f: function (v) { return fmt(v, v % 1 ? 1 : 0) + (m[1] ? ' ' + m[1] : ''); }, nota: 'de media' }; }));
    var filas = '';
    lista.forEach(function (m) {
      var ser = serieHist(p.id, m.k, dias), ks = Object.keys(ser).sort();
      if (!ks.length && m.k === 'restingHeartRate') { filas += '<div class="hrow"><div class="htop"><span><i style="background:' + m.c + '"></i>' + esc(m.t) + '</span><b style="color:var(--dim)">—</b></div><div class="hmeta">Aún sin datos: Tractive todavía no ha mandado ninguna medida. En cuanto llegue, la app la guarda cada día.</div></div>'; return; }
      if (!ks.length || (m.k !== 'km' && m.k !== 'mov' && !ks.some(function (d) { return ser[d] != null; }))) return;
      if (m.k !== 'km' && m.k !== 'mov' && (!primeroSalud || ks[0] < primeroSalud)) primeroSalud = ks[0];
      var v = ks.map(function (d) { return ser[d]; }), media = v.reduce(function (a, x) { return a + x; }, 0) / v.length;
      var mn = Math.min.apply(null, v), mxv = Math.max.apply(null, v);
      filas += '<div class="hrow"><div class="htop"><span><i style="background:' + m.c + '"></i>' + esc(m.t) + '</span><b>' + m.f(media) + '<small> ' + m.nota + '</small></b></div>' +
        barrasHist(cub, ser, m.c) +
        '<div class="hmeta">' + (m.k === 'km' || m.k === 'mov' ? 'Mejor día: ' + m.f(mxv) : 'Mín. ' + m.f(mn) + ' · máx. ' + m.f(mxv)) + ' · ' + ks.length + (ks.length === 1 ? ' día' : ' días') + ' con datos</div></div>';
    });
    h += '<div class="slh"><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</div>' + (filas || '<div class="dim" style="margin-bottom:12px">Sin datos en este periodo.</div>');
  });
  h += '<div class="pie" style="text-align:left;margin-top:6px">Paseo y tiempo en marcha salen del GPS: hay histórico completo desde que llevan collar.<br>' +
    'Sueño, pulso, respiración, ladridos y rascado: Tractive solo da el dato del día, así que la app los va guardando cada día' + (primeroSalud ? ' (los tienes desde el ' + esc(fechaCorta(primeroSalud)) + ')' : '') + '. Con el widget en la pantalla de inicio se guardan aunque no abras la app.</div>';
  c.innerHTML = h;
}

// ---------- Revisar dudosos: lo que el cerebro no tiene claro de los últimos 14 días ----------
function dudosos() {
  var desde = iso(sumarDias(HOY, -13));
  return D.paseos.filter(function (x) {
    if (x.manual || x.aprendido || x.estado === 'borrado' || x.dia < desde || x.km < 0.3) return false;
    if (x.cerebro != null && x.cerebro >= 1 && x.cerebro <= 4) return true;
    return x.estado === 'coche' && !x.fuerte && !x.carretera;
  }).sort(function (a, b) { return b.inicio - a.inicio; });
}
// Repaso rápido: uno a uno, con su dibujo, y dos botones
var REP = null;
function abrirRepaso() { var l = dudosos(); if (!l.length) { toast('No hay nada dudoso que repasar ✅'); return; } REP = { l: l, i: 0, hechos: 0 }; $('repaso').classList.add('on'); pintarRepaso(); }
function svgRuta(r, color) {
  if (!r || r.length < 2) return '';
  var la = r.map(function (q) { return q[0]; }), lo = r.map(function (q) { return q[1]; }), mnA = Math.min.apply(null, la), mxA = Math.max.apply(null, la), mnO = Math.min.apply(null, lo), mxO = Math.max.apply(null, lo);
  var k = Math.cos(mnA * Math.PI / 180), w = Math.max((mxO - mnO) * k, 1e-5), h = Math.max(mxA - mnA, 1e-5), esc2 = 280 / Math.max(w, h);
  var pts = r.map(function (q) { return (10 + (q[1] - mnO) * k * esc2 + (280 - w * esc2) / 2).toFixed(1) + ',' + (10 + (mxA - q[0]) * esc2 + (280 - h * esc2) / 2).toFixed(1); }).join(' ');
  var a = pts.split(' ')[0].split(','), b = pts.split(' ').pop().split(',');
  return '<svg viewBox="0 0 300 300" class="repSvg"><polyline points="' + pts + '" fill="none" stroke="#fff" stroke-width="8" stroke-linejoin="round" stroke-linecap="round" opacity=".5"/><polyline points="' + pts + '" fill="none" stroke="' + color + '" stroke-width="4" stroke-linejoin="round" stroke-linecap="round"/><circle cx="' + a[0] + '" cy="' + a[1] + '" r="7" fill="#2BB673" stroke="#fff" stroke-width="2"/><circle cx="' + b[0] + '" cy="' + b[1] + '" r="7" fill="#FF5A5A" stroke="#fff" stroke-width="2"/></svg>';
}
var mapaRep = null, capaRep = null;
function dibujarRepaso(x) {
  var el = $('repMapa');
  if (!x) { el.style.display = 'none'; return; }
  if (typeof L === 'undefined') { el.style.display = ''; el.innerHTML = '<div style="display:grid;place-items:center;height:100%">' + svgRuta(x.ruta, PERROS[x.perro].color) + '</div>'; return; }
  el.style.display = '';
  if (!mapaRep) {
    mapaRep = L.map('repMapa', { zoomControl: false, attributionControl: false });
    nuevaCapa('sat').addTo(mapaRep);
    capaRep = L.layerGroup().addTo(mapaRep);
  }
  capaRep.clearLayers();
  var p = PERROS[x.perro], r = x.ruta || [];
  if (r.length < 2) return;
  L.polyline(r, { color: '#fff', weight: 9, opacity: 0.8, lineJoin: 'round', lineCap: 'round' }).addTo(capaRep);
  L.polyline(r, { color: p.color, weight: 5, lineJoin: 'round', lineCap: 'round' }).addTo(capaRep);
  L.circleMarker(r[0], { radius: 8, color: '#fff', weight: 3, fillColor: '#2BB673', fillOpacity: 1 }).bindTooltip('Salida').addTo(capaRep);
  L.circleMarker(r[r.length - 1], { radius: 8, color: '#fff', weight: 3, fillColor: '#FF5A5A', fillOpacity: 1 }).bindTooltip('Llegada').addTo(capaRep);
  // También lo que hizo el otro perro a la misma hora, más fino: ayuda a ver si iban juntos en el coche
  D.paseos.forEach(function (y) { if (y !== x && y.perro !== x.perro && y.ruta && y.ruta.length > 1 && y.inicio < x.fin && y.fin > x.inicio) L.polyline(y.ruta, { color: PERROS[y.perro].color, weight: 2.5, opacity: 0.8, dashArray: '4 6' }).addTo(capaRep); });
  setTimeout(function () { mapaRep.invalidateSize(); mapaRep.fitBounds(r, { padding: [24, 24], maxZoom: 17 }); }, 60);
}
function pintarRepaso() {
  if (!REP) return;
  if (REP.i >= REP.l.length) { $('repTit').innerHTML = ''; dibujarRepaso(null); $('repasoS').innerHTML = '<div class="gIco">✅</div><div class="gTit">¡Repaso hecho!</div><div class="gTxt">Has revisado ' + REP.hechos + (REP.hechos === 1 ? ' trayecto' : ' trayectos') + '. La app aprende de tus respuestas para acertar más la próxima vez.</div><button class="guiaSig" id="repFin">Cerrar</button>'; $('repFin').onclick = cerrarRepaso; $('repasoN').textContent = ''; return; }
  var x = REP.l[REP.i], p = PERROS[x.perro], si = sitioDe(x.ruta && x.ruta[0]);
  $('repasoN').textContent = (REP.i + 1) + ' de ' + REP.l.length;
  $('repTit').innerHTML = '<span class="dot" style="background:' + p.color + '"></span><b>' + esc(nomC(p)) + '</b> · ' + mayus(fechaLarga(x.dia)) + ' · ' + hora(x.inicio) + '–' + hora(x.fin);
  dibujarRepaso(x);
  $('repasoS').innerHTML = '<div class="repD"><span><b>' + fmt(x.km, 2) + '</b> km</span><span><b>' + fmt(x.velMedia || 0, 1) + '</b> km/h media</span><span><b>' + fmt(x.velMax || 0, 0) + '</b> km/h máx.</span></div>' +
    (si ? '<div class="repM">📍 ' + esc(si.nombre) + '</div>' : '') +
    '<div class="repM">La app cree que fue ' + (x.estado === 'coche' ? '<b style="color:#A3ADB8">en coche</b>' : '<b style="color:#46D483">un paseo</b>') + (x.motivo ? ' · ' + esc(String(x.motivo).replace(/^Cerebro: /, '')) : '') + '</div>' +
    '<div class="repB"><button class="repOk" id="repOk">🐾 Fue paseo</button><button class="repCoche" id="repCoche">🚗 Fue en coche</button></div><button class="repSalta" id="repSalta">No lo sé, saltar</button>';
  $('repOk').onclick = function () { responderRepaso('ok'); };
  $('repCoche').onclick = function () { responderRepaso('coche'); };
  $('repSalta').onclick = function () { REP.i++; pintarRepaso(); };
}
function responderRepaso(estado) { var x = REP.l[REP.i]; REP.hechos++; REP.i++; marcar(x, estado, true); pintarRepaso(); }
function cerrarRepaso() { $('repaso').classList.remove('on'); REP = null; $('repTit').innerHTML = ''; var y = window.scrollY; todo(); window.scrollTo(0, y); }
function notaAcierto() {
  var l = ((D.usr || {}).aciertos || []).slice(-30);
  if (l.length < 3) return null;
  var ok = l.filter(function (a) { return a.app === a.real; }).length;
  return { ok: ok, n: l.length, pc: Math.round(ok / l.length * 100) };
}
function pintarRevisar() {
  var l = dudosos(), c = $('rev');
  $('revCard').style.display = l.length ? $('revCard').style.display : 'none';
  if (!l.length) { c.innerHTML = ''; return; }
  $('revSub').textContent = l.length + (l.length === 1 ? ' pendiente' : ' pendientes');
  c.innerHTML = '<button class="wrapGo repGo" id="repGo">⚡ Repaso rápido (' + l.length + ')</button>';
  $('repGo').onclick = abrirRepaso;
  var tipoAntes = S.tipo; S.tipo = 'semana'; // para que cada fila enseñe su fecha
  l.slice(0, 8).forEach(function (x) {
    filaPaseo(x, c);
    var b = document.createElement('button'); b.className = 'fix bien'; b.innerHTML = '✓ Está bien';
    b.onclick = function (e) { e.stopPropagation(); marcar(x, x.estado); toast('✓ Confirmado · la app lo recordará'); };
    c.lastChild.querySelector('.m').appendChild(b);
  });
  S.tipo = tipoAntes;
  if (l.length > 8) c.insertAdjacentHTML('beforeend', '<div class="dim" style="margin-top:8px">Y ' + (l.length - 8) + ' más: aparecerán al revisar estos.</div>');
}
// ---------- Comparativa entre los perros ----------
function pintarComparativa(r) {
  var c = $('comp');
  if (S.tipo === 'dia' || D.perros.length < 2 || S.perro !== 'todos') { $('compCard').style.display = 'none'; c.innerHTML = ''; return; }
  var est = D.perros.map(function (p) {
    var l = paseosEn(r, true, p.id), k = sumaKm(l), SD = (D.salud || {})[p.id] || {};
    var sue = r.dias.map(function (d) { var v = SD[d]; return v && (v.noche != null || v.dia != null) ? (v.noche || 0) + (v.dia || 0) : null; }).filter(function (v) { return v != null; });
    var porDia = {}; l.forEach(function (x) { porDia[x.dia] = (porDia[x.dia] || 0) + x.km; });
    return { p: p, km: k, n: l.length, t: sumaT(l), media: r.dias.length ? k / r.dias.length : 0,
      vmax: l.reduce(function (m, x) { return Math.max(m, x.velMax || 0); }, 0), largo: l.reduce(function (m, x) { return Math.max(m, x.km); }, 0),
      mejor: Object.keys(porDia).reduce(function (m, d) { return Math.max(m, porDia[d]); }, 0), sueno: sue.length ? sue.reduce(function (a, b) { return a + b; }, 0) / sue.length : null };
  });
  var filas = [['Distancia', 'km', function (e) { return fmt(e.km) + ' km'; }], ['Paseos', 'n', function (e) { return String(e.n); }], ['En marcha', 't', function (e) { return dur(e.t); }],
    ['Media al día', 'media', function (e) { return fmt(e.media) + ' km'; }], ['Mejor día', 'mejor', function (e) { return fmt(e.mejor) + ' km'; }], ['Paseo más largo', 'largo', function (e) { return fmt(e.largo) + ' km'; }],
    ['Velocidad máx.', 'vmax', function (e) { return fmt(e.vmax, 0) + ' km/h'; }], ['Sueño medio', 'sueno', function (e) { return e.sueno != null ? fmtMin(e.sueno) : '—'; }]];
  var h = '<div class="cmp"><div class="cmpH"><span></span>' + est.map(function (e) { return '<b style="color:' + e.p.color + '">' + esc(e.p.nombre) + '</b>'; }).join('') + '</div>';
  filas.forEach(function (f) {
    var mx = Math.max.apply(null, est.map(function (e) { return e[f[1]] || 0; }));
    h += '<div class="cmpR"><span>' + f[0] + '</span>' + est.map(function (e) { var gana = mx > 0 && e[f[1]] === mx; return '<b class="' + (gana ? 'gana' : '') + '" style="--c:' + e.p.color + '">' + f[2](e) + '</b>'; }).join('') + '</div>';
  });
  h += '</div>';
  var a = est[0], b = est[1];
  if (a.km > 0 && b.km > 0) { var hi = a.km >= b.km ? a : b, lo = hi === a ? b : a; h += '<div class="hpie" style="margin:10px 0 0">' + esc(lo.p.nombre) + ' ha andado el <b>' + Math.round(lo.km / hi.km * 100) + ' %</b> de lo que ha andado ' + esc(hi.p.nombre) + ' en este periodo.</div>'; }
  c.innerHTML = h;
}
// ---------- Tus km (Salud / Garmin) frente a los suyos ----------
function pintarYo(r) {
  var c = $('yo'), Y = (D.usr || {}).yo || {};
  var dias = r.dias.filter(function (d) { return Y[d] != null; });
  if (S.tipo === 'dia' || !dias.length) {
    $('yoCard').style.display = S.tipo !== 'dia' && !Object.keys(Y).length ? $('yoCard').style.display : 'none';
    c.innerHTML = Object.keys(Y).length ? '' : '<div class="dim" style="line-height:1.5">Aún no tengo tus km. Crea el Atajo «Mis km para los perros» (te lo explico en el chat) y aquí verás cuánto andan ellos por cada km tuyo.</div>';
    return;
  }
  var tuKm = dias.reduce(function (a, d) { return a + Y[d]; }, 0);
  var h = '<div class="cmp"><div class="cmpR"><span>Tú</span><b>' + fmt(tuKm) + ' km</b></div>';
  D.perros.forEach(function (p) {
    var k = sumaKm(paseosEn(r, true, p.id).filter(function (x) { return Y[x.dia] != null; }));
    h += '<div class="cmpR"><span><span class="dot" style="background:' + p.color + '"></span>' + esc(nomC(p)) + '</span><b>' + fmt(k) + ' km' + (tuKm > 0 ? ' <small style="color:var(--sub);font-weight:700">· ' + fmt(k / tuKm, 1) + ' × tú</small>' : '') + '</b></div>';
  });
  c.innerHTML = h + '</div><div class="hpie" style="margin:8px 0 0">Comparado solo en los ' + dias.length + ' días con tus datos. Corriendo sueltos andan más que tú; con correa, más o menos lo mismo.</div>';
}
// ---------- Lugares: cuántas veces y cuántos km en cada sitio ----------
function pintarLugStats(r) {
  var c = $('lugStat'), lugs = LUG.filter(function (l) { return l.tipo !== 'no'; });
  if (S.tipo === 'dia' || !lugs.length) { $('lugStatCard').style.display = 'none'; c.innerHTML = ''; return; }
  var ok = paseosEn(r, true), res = lugs.map(function (l) { return { l: l, dias: {}, km: 0 }; }), otros = 0;
  ok.forEach(function (x) {
    if (!x.ruta || !x.ruta.length) return;
    var paso = Math.max(1, Math.ceil(x.ruta.length / 20)), mejor = null, mejorN = 0;
    res.forEach(function (e) {
      var n = 0, t = 0; for (var i = 0; i < x.ruta.length; i += paso) { t++; if (dentroLugarP(e.l, x.ruta[i])) n++; }
      if (t && n / t >= 0.3 && n > mejorN) { mejor = e; mejorN = n; }
    });
    if (mejor) { mejor.dias[x.dia] = 1; mejor.km += x.km; } else otros += x.km;
  });
  res = res.filter(function (e) { return e.km > 0; }).sort(function (a, b) { return b.km - a.km; });
  if (!res.length) { c.innerHTML = '<div class="dim">Ningún paseo de este periodo en tus lugares marcados.</div>'; return; }
  var mx = res[0].km;
  c.innerHTML = res.map(function (e) {
    var n = Object.keys(e.dias).length;
    return '<div class="lst"><div><b>' + (e.l.tipo === 'casa' ? '🏠 ' : '📍 ') + esc(e.l.nombre) + '</b><span>' + n + (n === 1 ? ' día' : ' días') + ' · ' + fmt(e.km) + ' km</span></div><i style="width:' + Math.max(4, e.km / mx * 100) + '%"></i></div>';
  }).join('') + (otros > 0 ? '<div class="hpie" style="margin:8px 0 0">Fuera de tus lugares: ' + fmt(otros) + ' km</div>' : '');
}
// ---------- Resumen semanal automático (cada lunes, la semana anterior) ----------
function resumenSemanal() {
  var u = D.usr || {}, av = u.avisos || {};
  if (av.semanal === false || PDF_PEND || EDIT) return;
  var ini = sumarDias(lunes(HOY), -7), clave = iso(ini), fin = iso(sumarDias(ini, 6));
  if (u.semanal === clave || iso(ini) < D.dias[0]) return;
  var r = rangoDe(clave, fin);
  if (!paseosEn(r, true, 'todos').length) return;
  INF.ia = clave; INF.ib = fin; INF.perro = 'todos'; INF.rapido = '';
  D.usr = D.usr || {}; D.usr.semanal = clave;
  PDF_PEND = { nombre: 'Resumen semana ' + clave + '.pdf', semanal: clave };
  window.PDF_MAPA = null;
  $('pdfPasos').innerHTML = '';
  pdfPaso('Resumen semanal automático de la semana del ' + fechaLarga(clave));
  COLA.push({ tipo: 'pdf', rutas: rutasMapaPdf() });
}
setTimeout(function () { try { resumenSemanal(); } catch (e) {} }, 9000);
setTimeout(function () { COLA.push({ tipo: 'chequeo' }); }, 4000);
function resumenMensual() {
  var u = D.usr || {}, av = u.avisos || {};
  if (av.mensual === false || PDF_PEND || EDIT) return;
  var ini = new Date(HOY.getFullYear(), HOY.getMonth() - 1, 1), fin = new Date(HOY.getFullYear(), HOY.getMonth(), 0), clave = iso(ini).slice(0, 7);
  if (u.mensual === clave || iso(fin) < D.dias[0]) return;
  var r = rangoDe(iso(ini), iso(fin));
  if (!paseosEn(r, true, 'todos').length) return;
  INF.ia = iso(ini); INF.ib = iso(fin); INF.perro = 'todos'; INF.rapido = '';
  D.usr = D.usr || {}; D.usr.mensual = clave;
  PDF_PEND = { nombre: 'Informe mes ' + clave + '.pdf', mensual: clave };
  window.PDF_MAPA = null; $('pdfPasos').innerHTML = '';
  pdfPaso('Informe automático de ' + MESES_L[ini.getMonth()] + ' ' + ini.getFullYear());
  COLA.push({ tipo: 'pdf', rutas: rutasMapaPdf() });
}
setTimeout(function () { try { resumenMensual(); } catch (e) {} }, 40000);

$('dAnt').onclick = function () { if (!this.disabled) { SOFF++; pintarDescanso(); } };
$('dSig').onclick = function () { if (SOFF > 0) { SOFF--; pintarDescanso(); } };

// Cada tarjeta a su pestaña (se mueven una vez al abrir; conservan todo lo que tienen)
(function ordenarPestanas() {
  var hoy = $('tabHoy');
  CARTAS_HOY.forEach(function (id) { var e = $(id); if (e) hoy.appendChild(e); });
  var tie = $('tabTiempo'); CARTAS_TIEMPO.forEach(function (id) { var e = $(id); if (e && tie) tie.appendChild(e); });
  var des = $('tabDescanso'), salud = $('crudo') ? $('crudo').parentNode : null;
  if (des && salud && $('desc2')) des.insertBefore(salud, $('desc2').nextSibling);
  var mas = $('tabCollares'), col = $('ahora2') ? $('ahora2').parentNode : null, diag = $('diag') ? $('diag').parentNode : null;
  [col, $('familiaCard'), $('emCard'), $('lugCard'), $('ajCard'), $('histCard'), diag].forEach(function (e) { if (e && mas) mas.appendChild(e); });
  if ($('lugCard')) $('lugCard').style.display = '';
})();
// ---------- Aspecto: temas de color, forma y letra (se guarda y se aplica al abrir) ----------
var TEMAS = {
  pizarra: { n: 'Pizarra', v: { bg: '#11151A', card: '#1B2128', card2: '#242B33', txt: '#EEF2F5', sub: '#9AA6B2', dim: '#6B7681', acc: '#1EC8B8', accRGB: '30,200,184', accTxt: '#05211E', hero1: '#1E252D', hero2: '#171C22', bar: '#151A20' } },
  noche: { n: 'Noche', v: { bg: '#000000', card: '#101214', card2: '#191C1F', txt: '#F3F6F8', sub: '#8B969E', dim: '#59636B', acc: '#46D483', accRGB: '70,212,131', accTxt: '#04130A', hero1: '#121A16', hero2: '#0A0E0C', bar: '#07090A' } },
  bosque: { n: 'Bosque', v: { bg: '#0E1611', card: '#17231B', card2: '#203026', txt: '#ECF3EC', sub: '#9DB3A3', dim: '#66796B', acc: '#9BD66B', accRGB: '155,214,107', accTxt: '#102008', hero1: '#1C2C21', hero2: '#132019', bar: '#111B15' } },
  mar: { n: 'Mar', v: { bg: '#0C1420', card: '#142033', card2: '#1C2B43', txt: '#EEF3FA', sub: '#9CADC6', dim: '#647590', acc: '#FF8A5C', accRGB: '255,138,92', accTxt: '#2B0F03', hero1: '#18273E', hero2: '#111C2D', bar: '#0F1928' } },
  lobo: { n: 'Lobo', v: { bg: '#13161B', card: '#1D2128', card2: '#272C34', txt: '#F0F3F7', sub: '#A3ABB6', dim: '#6E7682', acc: '#A8C8EC', accRGB: '168,200,236', accTxt: '#0C1828', hero1: '#232831', hero2: '#1A1E24', bar: '#171A20' } },
  claro: { n: 'Claro', claro: 1, v: { bg: '#F3F5F7', card: '#FFFFFF', card2: '#E9EDF1', acc: '#0BA5A4', txt: '#15202B' } }
};
var FORMAS = { redondo: 'Redondeada', recto: 'Recta', burbuja: 'Burbuja' }, LETRAS = { normal: 'Normal', redonda: 'Redondeada', diario: 'Diario' };
function temaActual() { var t = (D.usr || {}).tema; if (!t) { try { t = JSON.parse(localStorage.getItem('pp_tema') || 'null'); } catch (e) {} } t = t || {}; return { t: TEMAS[t.t] ? t.t : 'pizarra', f: FORMAS[t.f] ? t.f : 'redondo', l: LETRAS[t.l] ? t.l : 'normal' }; }
function aplicarTema() {
  var a = temaActual(), T = TEMAS[a.t], r = document.documentElement.style;
  var css = $('cssClaro'); if (css) css.media = T.claro ? 'all' : 'not all';
  ['bg', 'card', 'card2', 'txt', 'sub', 'dim', 'acc', 'accRGB', 'accTxt', 'hero1', 'hero2', 'bar'].forEach(function (k) { if (T.claro || T.v[k] == null) r.removeProperty('--' + k); else r.setProperty('--' + k, T.v[k]); });
  ['f-redondo', 'f-recto', 'f-burbuja', 'l-normal', 'l-redonda', 'l-diario', 't-claro'].forEach(function (c) { document.body.classList.remove(c); });
  document.body.classList.add('f-' + a.f, 'l-' + a.l); if (T.claro) document.body.classList.add('t-claro');
}
function guardarTema(a) { D.usr = D.usr || {}; D.usr.tema = a; try { localStorage.setItem('pp_tema', JSON.stringify(a)); } catch (e) {} COLA.push({ tipo: 'usr', cambios: { tema: a } }); }
function pintarTema() {
  var c = $('temaC'); if (!c) return;
  var a = temaActual();
  var svgF = { redondo: '<svg viewBox="0 0 30 22"><rect x="2" y="2" width="26" height="18" rx="6" fill="none" stroke="currentColor" stroke-width="2"/></svg>', recto: '<svg viewBox="0 0 30 22"><rect x="2" y="2" width="26" height="18" rx="1" fill="none" stroke="currentColor" stroke-width="2"/></svg>', burbuja: '<svg viewBox="0 0 30 22"><rect x="2" y="2" width="26" height="18" rx="9" fill="none" stroke="currentColor" stroke-width="2"/></svg>' };
  var fam = { normal: '-apple-system,sans-serif', redonda: 'ui-rounded,-apple-system,sans-serif', diario: 'ui-serif,Georgia,serif' };
  c.innerHTML = '<div class="temaL">Tema</div><div class="temaG">' + Object.keys(TEMAS).map(function (k) { var v = TEMAS[k].v; return '<button class="temaB' + (a.t === k ? ' on' : '') + '" data-tt="' + k + '"><div class="temaP" style="background:' + v.bg + '"><i style="background:' + v.card + '"></i><i style="background:' + v.card + ';width:70%"></i><em style="background:' + v.acc + '"></em></div><b>' + TEMAS[k].n + '</b></button>'; }).join('') + '</div>' +
    '<div class="temaL">Forma</div><div class="temaS">' + Object.keys(FORMAS).map(function (k) { return '<button class="' + (a.f === k ? 'on' : '') + '" data-tf="' + k + '">' + svgF[k] + FORMAS[k] + '</button>'; }).join('') + '</div>' +
    '<div class="temaL">Letra</div><div class="temaS">' + Object.keys(LETRAS).map(function (k) { return '<button class="' + (a.l === k ? 'on' : '') + '" data-tl="' + k + '"><span class="lt" style="font-family:' + fam[k] + ';font-size:22px;font-weight:800">Aa</span>' + LETRAS[k] + '</button>'; }).join('') + '</div>' +
    '<div class="dim">Se guarda en este iPhone y se aplica cada vez que abres la app.</div>';
  Array.prototype.forEach.call(c.querySelectorAll('button'), function (b) {
    b.onclick = function () {
      var n = temaActual();
      if (b.getAttribute('data-tt')) n.t = b.getAttribute('data-tt');
      if (b.getAttribute('data-tf')) n.f = b.getAttribute('data-tf');
      if (b.getAttribute('data-tl')) n.l = b.getAttribute('data-tl');
      guardarTema(n); aplicarTema(); pintarTema();
      toast('🎨 ' + TEMAS[n.t].n + ' · ' + FORMAS[n.f] + ' · letra ' + LETRAS[n.l].toLowerCase());
    };
  });
}

aplicarTema();
iniciarMapa();
todo();
`

// Leaflet y Chart.js se guardan en el iPhone la primera vez: no hay que bajarlos en cada apertura
const LIBS = [
  { f: "lib_leaflet.css", url: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.css" },
  { f: "lib_leaflet.js", url: "https://cdnjs.cloudflare.com/ajax/libs/leaflet/1.9.4/leaflet.min.js" },
  { f: "lib_chart.js", url: "https://cdnjs.cloudflare.com/ajax/libs/Chart.js/4.4.1/chart.umd.min.js" },
]
function libsLocales() {
  const r = {}
  for (const l of LIBS) {
    const p = fm.joinPath(DIR, l.f)
    if (!fm.fileExists(p)) return null
    r[l.f] = fm.readString(p)
  }
  return r
}
async function descargarLibs() {
  for (const l of LIBS) {
    const p = fm.joinPath(DIR, l.f)
    if (fm.fileExists(p)) continue
    try { const t = await new Request(l.url).loadString(); if (t && t.length > 1000) fm.writeString(p, t) } catch (e) {}
  }
}
function cabeceraLibs(libs) {
  // Sin las librerías guardadas no se piden a internet aquí: con mala cobertura dejaban la pantalla en blanco
  if (!libs) return ""
  if (libs === "archivos") return '<link rel="stylesheet" href="lib_leaflet.css"><script src="lib_leaflet.js"></script><script src="lib_chart.js"></script>'
  const s = t => t.replace(/<\/script/gi, "<\\/script")
  return "<style>" + libs["lib_leaflet.css"] + "</style><script>" + s(libs["lib_leaflet.js"]) + "</script><script>" + s(libs["lib_chart.js"]) + "</script>"
}


// El panel se escribe en archivos del iPhone (panel.html + panel_datos.js) y se abre desde ahí:
// así no se pasa todo el historial de golpe como un texto enorme, que era lo que lo hacía lento o lo colgaba.
// ---------- Diagnóstico de arranque ----------
// Cada paso del arranque se apunta en Archivos › iCloud Drive › Scriptable › PASEOS diagnostico.txt (y en el registro de Scriptable).
// Si la app se queda en negro, ese archivo dice en qué paso se quedó.
const TRAZA = [], T_INI = Date.now()
function traza(t) {
  // La primera vez se guarda el registro de la vez anterior (para ver en qué paso se quedó si se colgó)
  if (!TRAZA.length) { try { const fi = FileManager.iCloud(), d = fi.documentsDirectory(), a = fi.joinPath(d, "PASEOS diagnostico.txt"); if (fi.fileExists(a) && fi.isFileDownloaded(a)) fi.writeString(fi.joinPath(d, "PASEOS diagnostico anterior.txt"), fi.readString(a)) } catch (e) {} }
  if (!TRAZA.length) TRAZA.push("Versión " + VERSION_APP)
  const l = ((Date.now() - T_INI) / 1000).toFixed(1) + " s · " + t
  TRAZA.push(l); console.log(l)
  try { const fi = FileManager.iCloud(); fi.writeString(fi.joinPath(fi.documentsDirectory(), "PASEOS diagnostico.txt"), new Date().toLocaleString("es-ES") + "\n" + TRAZA.join("\n")) }
  catch (e) { try { fm.writeString(fm.joinPath(DIR, "diagnostico.txt"), TRAZA.join("\n")) } catch (x) {} }
}
// Modo seguro: si la vez anterior el panel no llegó a abrirse, esta vez se le manda solo el último año (pesa mucho menos)
let MODO_SEGURO = false
function datosPanel(datos) {
  if (!MODO_SEGURO || !datos || !datos.dias || datos.dias.length <= 90) return datos
  const desde = datos.dias[datos.dias.length - 90]
  return Object.assign({}, datos, { dias: datos.dias.slice(-90), paseos: datos.paseos.filter(p => p.dia >= desde), modoSeguro: 1 })
}
function escribirDatosPanel(datos) {
  datos = datosPanel(datos); datos.app = VERSION_APP; datos.tramosRes = tramosParaPanel(); datos.zonasMapa = leerJSON(F_ZONAS, [])
  datos.usr = leerUsr(); datos.sitios = leerJSON(F_SITIOS, {}); datos.tiempo = leerJSON(F_TIEMPO, null); datos.act = leerJSON(F_ACT, null)
  fm.writeString(F_PDATOS, "window.DATOS=" + JSON.stringify(datos).replace(/</g, "\\u003c") + ";")
}
async function cargarPanel(wv, datos, libs, base) {
  if (libs) {
    try {
      escribirDatosPanel(datos)
      fm.writeString(F_PANEL, htmlPanel(null, "archivos"))
      await Promise.race([wv.loadFile(F_PANEL), esperar(12000)])
      const ok = await Promise.race([wv.evaluateJavaScript("(typeof window.DATOS==='object'&&typeof L!=='undefined'&&typeof todo==='function')?'si':'no'", false), esperar(5000).then(() => "no")])
      if (ok === "si") return "archivo"
      // No abrió con todo el historial (la pantalla se quedaba en negro): se prueba otra vez solo con los últimos 90 días
      if (!MODO_SEGURO) {
        MODO_SEGURO = true; traza("El panel no abrió con todo: se prueba en modo seguro (90 días)")
        escribirDatosPanel(datos)
        await Promise.race([wv.loadFile(F_PANEL), esperar(12000)])
        const ok2 = await Promise.race([wv.evaluateJavaScript("(typeof window.DATOS==='object'&&typeof L!=='undefined'&&typeof todo==='function')?'si':'no'", false), esperar(5000).then(() => "no")])
        if (ok2 === "si") return "archivo"
      }
    } catch (e) { traza("Fallo al abrir el panel: " + e.message) }
  }
  // Último recurso: dentro del HTML, pero NUNCA con todo el historial (antes metía todo aquí y era lo que dejaba la pantalla en negro)
  MODO_SEGURO = true
  traza("Panel dentro del HTML (modo seguro)")
  await wv.loadHTML(htmlPanel(datos, libs), base)
  return "html"
}

function htmlPanel(datos, libs) {
  if (datos) { datos = datosPanel(datos); datos.app = VERSION_APP; datos.tramosRes = tramosParaPanel(); datos.zonasMapa = leerJSON(F_ZONAS, []) }
  if (datos) { datos.usr = leerUsr(); datos.sitios = leerJSON(F_SITIOS, {}); datos.tiempo = leerJSON(F_TIEMPO, null); datos.act = leerJSON(F_ACT, null) }
  const scriptDatos = libs === "archivos" ? '<script src="panel_datos.js"></script>'
    : "<script>window.DATOS=" + JSON.stringify(datos).replace(/</g, "\\u003c") + ";</script>"
  return `<!DOCTYPE html><html lang="es"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1,maximum-scale=1,viewport-fit=cover">
${cabeceraLibs(libs)}
<style>${CSS}</style><style id="cssClaro" media="not all">${CSS_CLARO}</style><style>${CSS_FORMA}</style><style>${CSS_SIN_CRISTAL}</style><style>${CSS_MAPADIA}</style></head><body class="tab-hoy">
<div class="cab">
<div class="top"><div><div class="sub" id="act"></div><h1 id="titulo">Paseos</h1></div><div class="acciones"><button class="refresh" id="persBtn" aria-label="Personalizar"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20h9"/><path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4z"/></svg></button><button class="vivoBtn" id="playBtn"><svg class="i" viewBox="0 0 24 24" fill="currentColor"><path d="M7 4.5v15a1 1 0 0 0 1.5.86l12-7.5a1 1 0 0 0 0-1.72l-12-7.5A1 1 0 0 0 7 4.5z"/></svg>En directo</button><button class="refresh soloPaseos" id="informeBtn" aria-label="Descargar informe"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7 10l5 5 5-5M5 21h14"/></svg></button><button class="refresh" id="refrescar" aria-label="Actualizar"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5"/></svg></button></div></div>
<div class="soloHoy hoyFecha" id="hoyFecha"></div>
<div class="seg soloPaseos"><button data-t="dia">Día</button><button data-t="semana">Semana</button><button data-t="mes">Mes</button><button data-t="anio">Año</button><button data-t="todo">Todo</button></div>
<div class="soloPaseos"><button class="volver" id="volver" style="display:none"></button></div>
<div class="soloPaseos"><div class="nav" id="nav"><button id="ant">‹</button><div class="lbl"><b id="lblA"></b><span class="sub" id="lblB"></span></div><button id="sig">›</button></div></div>
<div class="nav soloDescanso"><button id="dAnt">‹</button><div class="lbl"><b id="dLblA"></b><span class="sub" id="dLblB"></span></div><button id="dSig">›</button></div>
</div>
<div class="chips soloPaseos" id="chips"></div>
<div class="ctrl soloPaseos" id="ctrl"></div>
<div id="tabHoy"></div>
<div id="tabTiempo"><div class="card tyCard" id="tyCard"><div class="tyBusca"><input id="tyQ" type="search" placeholder="🔎 Buscar otro sitio (para un viaje…)" autocomplete="off" enterkeyhint="search"><button id="tyYo" style="display:none">📍 Aquí</button></div><div id="tyRes"></div><div id="tyRecientes"></div><div class="tyCab"><h2 style="margin:0" id="tyTitulo">Donde estás</h2><span class="sub" id="tyLugar">📍 Buscando dónde estás…</span></div><div id="tyAhora"><div class="dim">Cargando el tiempo…</div></div><div id="tyLluvia"></div><div class="tyHoras" id="tyHoras"></div><div class="tyDias" id="tyDias"></div><div class="tyFuente" id="tyFuente"></div></div>
<div class="card tyCard" id="tyRadarCard"><h2>Radar de lluvia <span class="sub">últimas 2 horas y lo que viene</span></h2><div id="tyRadarW"><div id="tyRadar"></div><div id="tyRadT">Cargando radar…</div><button id="tyPlay">▶</button><button id="tyCentrar">◎</button><div class="tyBarraW"><div id="tyBarraR"></div></div></div><div class="tyLeyR"><span>Débil</span><i></i><span>Fuerte</span></div></div><div class="card" id="tiempoVacio" style="order:98"><div class="dim" style="line-height:1.5">Aquí verás el tiempo donde están los perros, las mejores horas para pasear y los avisos de temporada (procesionaria y garrapatas). Si está vacío, toca ↻ para actualizar.</div></div></div>
<div id="repaso" class="guia"><button class="guiaSaltar" id="repX">Cerrar</button><div class="repN" id="repasoN"></div><div class="repT" id="repTit"></div><div id="repMapa"></div><div class="guiaS" id="repasoS"></div></div>
<div id="guia" class="guia"><button class="guiaSaltar" id="guiaSaltar">Saltar</button><div class="guiaS" id="guiaS"></div><div class="guiaPts" id="guiaPts"></div><button class="guiaSig" id="guiaSig">Siguiente</button></div>
<div id="wrap" class="wrap"><div class="wrapBar" id="wrapBar"></div><button class="wrapX" id="wrapX">✕</button><div class="wrapS" id="wrapS"></div><div class="wrapNav"><button id="wrapAnt">‹</button><button id="wrapSig">›</button></div></div>
<div id="cuerpo" class="soloPaseos">
<div id="resumen"><div class="hero fade" id="hero"></div><div class="kpis" id="kpis"></div></div>
<div class="perros" id="perrosDia"></div>
<div class="card" id="kmDeCard" style="display:none"><h2>¿De dónde salen los km? <span class="sub" id="kmDeSub"></span></h2><div id="kmDe"></div></div>
<div class="card" id="tendCard"><h2>Fíjate en esto <span class="sub">tendencias</span></h2><div id="tend"></div></div>
<div class="card" id="tiempoCard"><h2>Tiempo para pasear <span class="sub" id="tiempoSub"></span></h2><div id="tiempo"></div></div>
<div class="card" id="notasCard"><h2>Notas del día <span class="sub">síntomas y apuntes</span></h2><div id="notas"></div></div>
<div class="card" id="diaCard"><h2>Así ha ido el día <span class="sub" id="diaSub"></span></h2><div id="diario"></div></div>
<div class="card" id="saludCard"><h2>Sueño y descanso <span class="sub" id="saludSub"></span></h2><div id="salud"></div></div>
<div class="card" id="grafDiaCard"><h2>Actividad del día <span class="sub" id="grafDiaSub"></span></h2><div class="chartbox"><canvas id="grafDia"></canvas></div><div class="vacio" id="grafDiaVacio" style="display:none">Sin paseos este día</div><div class="hint" id="grafDiaHint"></div></div>
<div class="card" id="grafCard"><h2>Kilómetros <span class="sub" id="grafSub"></span></h2><div class="chartbox"><canvas id="graf"></canvas></div><div class="hint" id="grafHint"></div></div>
<div class="card" id="diasCard"><h2><span id="diasTit">Días</span> <span class="sub" id="diasSub"></span></h2><div id="dias"></div></div>
<div class="card" id="recsCard"><h2>Récords del periodo</h2><div class="recs" id="recs"></div></div>
<div class="card" id="revCard"><h2>Revisar trayectos dudosos <span class="sub" id="revSub"></span></h2><div class="dim" style="margin:-4px 0 6px;line-height:1.45">La app no está segura de estos. Confírmalos o corrígelos: así aprende y cada vez acierta más.</div><div id="rev"></div></div>
<div class="card" id="compCard"><h2>Choco y Moa <span class="sub">comparados</span></h2><div id="comp"></div></div>
<div class="card" id="yoCard"><h2>Tú y ellos <span class="sub">tus km del Garmin</span></h2><div id="yo"></div></div>
<div class="card" id="favCard"><h2>Rutas favoritas <span class="sub" id="favSub"></span></h2><div id="fav"></div></div>
<div class="card" id="vsCard"><h2>Comparado con el año pasado</h2><div id="vsC"></div></div>
<div class="card" id="histCard"><h2>Últimos avisos <span class="sub">lo que te ha mandado la app</span></h2><div id="histC"><div class="dim">Cargando…</div></div></div>
<div class="card" id="saludoCard"><div id="saludo"></div></div>
<div class="card" id="wrapCard"><h2>🎁 Vuestro año <span class="sub" id="wrapSub"></span></h2><div id="wrapC"></div></div>
<div class="card" id="tempCard"><h2>Temporada <span class="sub">procesionaria y garrapatas</span></h2><div id="tempC"></div></div>
<div class="card" id="semanaCard"><h2>Mejores horas de la semana <span class="sub">sin lluvia, sin calor y con luz</span></h2><div id="semanaC"></div></div>
<div class="card" id="tareasCard"><h2>Tareas de hoy <span class="sub" id="tareasSub"></span></h2><div id="tareas"></div></div>
<div class="card" id="recuerdoCard"><h2>Un día como hoy</h2><div id="recuerdo"></div></div>
<div class="card" id="quienCard"><h2>Quién los saca <span class="sub">paseos de cada uno</span></h2><div id="quien"></div></div>
<div class="card" id="familiaCard"><h2>Familia <span class="sub" id="famSub"></span></h2><div id="familia"></div></div>
<div class="card" id="cargaCard"><h2>Carga y descanso <span class="sub">qué toca hoy</span></h2><div id="carga"></div></div>
<div class="card" id="carrCard"><h2>Carreras en libertad <span class="sub">a más de 15 km/h</span></h2><div id="carr"></div></div>
<div class="card" id="procCard" style="display:none"><h2>🐛 Temporada de procesionaria <span class="sub">enero a abril</span></h2><div id="proc"></div></div>
<div class="card" id="raroCard"><h2>Un aviso de salud <span class="sub">comparado con lo normal</span></h2><div id="raro"></div></div>
<div class="card" id="rutaCard"><h2>¿Cuánto tiempo tienes? <span class="sub">te propongo una ruta</span></h2><div id="rutaT"></div></div>
<div class="card" id="olfCard"><h2>Sitios de olfateo <span class="sub">donde siempre se paran</span></h2><div id="olf"></div></div>
<div class="card" id="apuCard"><h2>¿Quién andará más hoy? <span class="sub" id="apuSub"></span></h2><div id="apu"></div></div>
<div class="card" id="explCard"><h2>Caminos nuevos <span class="sub">territorio explorado</span></h2><div id="expl"></div></div>
<div class="card" id="libroCard"><h2>El libro de Choco y Moa</h2><div id="libro"></div></div>
<div class="card" id="medCard"><h2>Retos y medallas</h2><div id="med"></div></div>
<div class="card" id="lugStatCard"><h2>Lugares <span class="sub">del periodo</span></h2><div id="lugStat"></div></div>
<div class="card ahora" id="ahoraCard"><h2>Ahora <span class="sub" id="ahoraSub"></span></h2><div id="ahora"><div class="dim">Preguntando a los collares…</div></div></div>
<div class="card" id="mapaCard"><h2><span id="mapaTit">Recorridos</span> <span style="display:flex;align-items:center"><button class="lugBtn" id="edDiaBtn" style="display:none">✏️ Editar</button><button class="lugBtn" id="lugBtn"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.5"/></svg>Lugar</button></span></h2><div class="mapaWrap"><div id="mapa"></div><button class="mapaCerrar" id="mapaCerrar" aria-label="Cerrar el mapa grande">✕</button><div class="mapaTit2" id="mapaTit2"></div><button class="mapaAbrir" id="mapaAbrir"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.3" stroke-linecap="round" stroke-linejoin="round"><path d="M15 3h6v6M9 21H3v-6M21 3l-7 7M3 21l7-7"/></svg>Ver en grande</button><div class="zoomBtns"><button id="zMas" aria-label="Acercar">+</button><button id="zMenos" aria-label="Alejar">−</button><button id="zCalor" aria-label="Mapa de calor">🔥</button><button id="zVel" aria-label="Velocidad por colores">⚡</button><button id="zAjustar" aria-label="Ver la ruta entera"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M4 9V4h5M20 9V4h-5M4 15v5h5M20 15v5h-5"/></svg></button></div></div><div class="capas capasMapa"><button data-c="mapa">Mapa</button><button data-c="claro">Claro</button><button data-c="oscuro">Oscuro</button><button data-c="sat">Satélite</button><button data-c="relieve">Relieve</button></div><div id="lugForm"></div><div id="editForm"></div><div class="vacio" id="mapaVacio" style="display:none;padding:10px 0 0"></div><div class="hint" id="mapaHint"></div></div>
<div class="card" id="paseosCard"><h2>Paseos <span class="sub" id="nPaseos"></span></h2><div id="lista"></div></div>
<div class="card" id="lugCard"><details><summary>Lugares de paseo <span class="sub" id="nLug"></span></summary><div class="dim" style="margin:6px 0 8px">Sitios donde corren (aparcamiento de las casetas en Valdecilla, prao de Castro…). Dentro, todo cuenta como paseo; lo que va desde el coche hasta entrar en ellos, como coche. Para añadir uno, toca «📍 Lugar» en el mapa.</div><div id="lugs"></div></details></div>
<div class="card" id="descCard"><details id="descDet"><summary>🚗 Coche <span class="sub" id="nDesc"></span></summary><div class="dim" style="margin:6px 0 4px">Trayectos en coche (también atascos y semáforos) y paseos de más de ${AJUSTES.maxKmPorPaseo} km. No suman y no salen en el resto de la pestaña. Con esto abierto también se ven en el mapa, en gris. Si alguno era un paseo, toca «Fue un paseo».</div><div id="desc"></div></details></div>
</div>
<div class="pie soloPaseos" id="reglas"></div>
<div id="tabLuz"></div>
<div class="seg" id="saludSeg"><button data-sub="descanso">😴 Descanso</button><button data-sub="cartilla">🩺 Cartilla</button></div>
<div id="tabDescanso"><div id="desc2"></div>
<div class="card"><h2>Últimos 7 días <span class="sub">sueño y actividad</span></h2><div id="desc7"></div></div>
<div class="card"><h2>Histórico <span class="sub" id="histSub"></span></h2><div class="chips infChips" id="histRap" style="margin-bottom:12px"></div><div id="hist"></div></div>
<div class="pie">Tractive solo da el resumen del día en curso: se guarda cada vez que se abre la app o se actualiza el widget. Con el widget en la pantalla de inicio, el historial se completa solo.<br>El movimiento por horas sale del GPS del collar (en casa, con la zona de ahorro, apenas manda posiciones).</div></div>
<div id="tabCartilla"><div class="chips" id="cartPerros" style="margin-top:0"></div><div id="cart"></div></div>
<div id="tabCollares"><div class="verTop" id="verTop"></div><div class="card" id="temaCard"><h2>🎨 Aspecto <span class="sub">tema, forma y letra</span></h2><div id="temaC"></div></div><div class="card" id="emCard"><h2>Emergencias y cerca de ti</h2>
<div class="emBtns"><button id="emPerdido" class="emRojo">🆘 Perro perdido</button><button id="emVet">🏥 Veterinarios cerca</button><button id="emSitios">💧 Fuentes y parques</button></div>
<div id="emPerros"></div><div id="cercaLista"></div></div>
<div class="card" id="ajCard"><h2>Objetivos y avisos <span class="sub">en este móvil</span></h2><div id="aj"></div></div>
<div class="card ahora"><h2>Collares <span class="sub" id="ahoraSub2"></span></h2><div id="ahora2"><div class="dim">Preguntando a los collares…</div></div><div class="hint">Toca uno para verlo en el mapa</div></div>
<div class="card"><h2>Comprobación de datos <span class="sub">últimos 30 días</span></h2><div id="diag"></div><button class="emMapa" id="revBtn2" style="margin-top:10px">🔍 Revisar a fondo cada collar</button><div id="revRes"></div><div id="acierto"></div>
<div class="famBloque"><b>🧾 Registro de errores</b><div class="dim">Si algo falla, la app lo apunta. Cópialo y pégalo en el chat para arreglarlo.</div><div class="ajHoras" style="margin-top:8px"><button id="errCopiar">📋 Copiar informe de errores</button><button id="errBorrar">Vaciar</button></div></div></div>
<div class="card"><h2>Salud <span class="sub">según los collares</span></h2><div class="dim" style="margin:-4px 0 12px;line-height:1.45">Lo que miden los collares además de los paseos. Si una medida sale «sin datos», es que el collar todavía no la ha enviado hoy o tu modelo de collar no la mide.</div><div id="crudo"></div>
<details class="tecnico"><summary>Datos técnicos <span class="sub">›</span></summary><div class="dim" style="margin:6px 0 8px">Lo que manda Tractive tal cual. Solo hace falta para revisar fallos.</div><div id="crudoTec"></div></details></div></div>
<nav class="tabbar">
<button data-tab="hoy" class="on"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>Hoy</button>

<button data-tab="paseos"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><circle cx="5.5" cy="10" r="2"/><circle cx="9.5" cy="5.5" r="2"/><circle cx="14.5" cy="5.5" r="2"/><circle cx="18.5" cy="10" r="2"/><path d="M12 12c-3 0-6 3.5-6 6a3 3 0 0 0 3 3c1.2 0 2-.6 3-.6s1.8.6 3 .6a3 3 0 0 0 3-3c0-2.5-3-6-6-6z"/></svg>Actividad</button>
<button data-tab="mapa"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M9 4 3 6.5v13.5l6-2.5 6 2.5 6-2.5V4l-6 2.5z"/><path d="M9 4v13.5M15 6.5V20"/></svg>Mapa</button>
<button data-tab="directo" class="tabDir"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 21s-7-6.2-7-11.5a7 7 0 0 1 14 0C19 14.8 12 21 12 21z"/><circle cx="12" cy="9.5" r="2.6"/></svg>Directo</button>
<button data-tab="llamar"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M6 9a6 6 0 0 1 12 0c0 4 2 5 2 6H4c0-1 2-2 2-6z"/><path d="M10 19a2 2 0 0 0 4 0"/><path d="M2.5 6.5A9 9 0 0 1 5 3M21.5 6.5A9 9 0 0 0 19 3"/></svg>Llamar</button>
<button data-tab="salud"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10z"/><path d="M7.5 12h2.5l1.2-2.5 1.6 5 1.2-2.5h2.5"/></svg>Salud</button>
<button data-tab="tiempo"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M8 3v1.5M3.5 7.5H5M4.6 4.1l1 1M12.4 4.1l-1 1"/><path d="M5.6 11a3.5 3.5 0 1 1 6.2-3"/><path d="M8.5 20h9a3.5 3.5 0 0 0 .4-7 5 5 0 0 0-9.6 1.2A3 3 0 0 0 8.5 20z"/></svg>Tiempo</button>
<button data-tab="collares"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12.5a7 7 0 0 1 14 0M8.5 12.5a3.5 3.5 0 0 1 7 0"/><circle cx="12" cy="16" r="2"/><path d="M2 9a14 14 0 0 1 20 0"/></svg>Más</button>
</nav>
<style>
.biciFab{position:fixed;right:14px;bottom:calc(env(safe-area-inset-bottom) + 80px);z-index:1450;height:50px;min-width:50px;padding:0 13px;border-radius:25px;border:2px solid #3A434C;background:#1C2026;color:#fff;font:700 13px -apple-system,system-ui,sans-serif;display:flex;align-items:center;gap:7px}
.biciFab b{font-size:23px;line-height:1;font-weight:400}
.biciFab span{display:none;white-space:nowrap}
.biciFab.on{background:#2FA35A;border-color:#7BE3A0}
.biciFab.on span{display:inline}
body.mapaGrande .biciFab{display:none}
</style>
<button class="biciFab" id="biciFab" aria-label="Modo bici"><b>🚲</b><span id="biciFabTx">En bici</span></button>
<div class="toast" id="toast"></div>
<input type="file" accept="image/*" id="fotoIn" style="display:none">
<div class="fotoOv" id="fotoOv"><img id="fotoImg" alt=""><div class="fotoBtns"><button id="fotoDel">🗑 Borrar</button><button id="fotoCerrar">Cerrar</button></div></div>
<div class="pdfOv" id="pdfOv"><div class="pdfCaja"><div style="font-size:34px">📄</div><b id="pdfTit">Haciendo el informe…</b><div id="pdfPasos"></div><button id="pdfCerrar" style="display:none">Cerrar</button></div></div>
<div class="hojaInf" id="infSheet"><div class="hojaCaja"><b id="infTit">Informe</b><div class="dim" id="infSub" style="margin-top:4px;line-height:1.4"></div>
<div class="infL">Periodo</div><div class="chips infChips" id="infRap"></div>
<div class="infFechas"><label>Desde<input type="date" id="infDe"></label><label>Hasta<input type="date" id="infA"></label></div>
<div class="infL">Perro</div><div class="chips infChips" id="infPerro"></div>
<button class="infBtn" data-f="pdf">📄 Informe en PDF<span>Se guarda en Archivos › iCloud Drive › Scriptable › Informes paseos</span></button>
<button class="infBtn" data-f="csv">📊 Datos para Excel (CSV)<span>Todos los tramos del periodo, uno por fila</span></button>
<button class="infBtn no" data-f="">Cancelar</button></div></div>
<div class="hojaInf" id="evSheet"><div class="hojaCaja"><b id="evTit">Tiempos</b><div class="dim" id="evSub" style="margin-top:4px;line-height:1.4"></div>
<div class="chips infChips" id="evPerro" style="margin-top:10px"></div><div id="evRes"></div>
<div class="chartbox" style="height:200px;margin:10px 0"><canvas id="evC"></canvas></div>
<div id="evCmp"></div><div id="evLista"></div><button class="infBtn no" id="evCerrar">Cerrar</button></div></div>
<div id="otroVivo"></div>
<div id="ofrece"><span id="ofreceT"></span><button id="ofreceSi">▶ Empezar paseo</button><button id="ofreceNo" aria-label="Cerrar">✕</button></div>
<div id="tabMapa"><div id="mdCal"></div>
<div id="mdMapaW"><div id="mdMapa"></div><div class="mdTop" id="mdLeyenda"></div><div id="mdReloj"></div>
<div class="mdBtns"><button id="mdGrande" aria-label="Pantalla completa">⤢</button><button id="mdCapaB" aria-label="Cambiar mapa">🗺</button><button id="mdCentrar" aria-label="Encuadrar">◎</button><button id="mdPlay" aria-label="Volver a dibujar">▶</button></div></div>
<div class="mdDia"><div class="mdDiaCab"><h2 id="mdTit"></h2><button id="mdHoy">Hoy</button></div><div id="mdLista"></div>
<div class="mdPie"><button id="mdCoche">🚗 Ver coche</button><button id="mdRutas">⭐ Rutas favoritas y tiempos</button></div></div></div>
<div id="rutasTab"><div class="rModo" id="rModo"><button data-rm="rec">🗺 Recorridos y edición</button><button data-rm="fav">⭐ Rutas y tiempos</button></div>
<div id="rRec"><div class="rPer" id="rPer"></div><div id="rRecMapa"></div><div class="card" id="offCard" style="margin-top:10px"></div></div>
<div id="rFav"><div id="mapaR"></div><div class="rTop" id="rChips"></div><div id="rIrF"></div><div class="trCrea" id="trCrea"></div><div id="lienzoBar"></div>
<div class="rAbajo" id="rAbajo"><div class="rAsa" id="rAsa"></div><div id="rCont"></div></div></div></div>
<div id="vivo"><div id="mapaVivo"></div><div class="dirInicio" id="dirInicio"></div>
<div class="vTop" id="vTop"><div class="vTopL"><span class="live" id="vLive"><i></i>EN DIRECTO</span><h3 id="vTit">Paseo en directo</h3></div><div class="reloj" id="vReloj">00:00</div></div>
<div class="vAbajo" id="vAbajo">
<div class="vBotones"><button id="vAct" class="vact"><svg class="i" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a9 9 0 1 1-2.64-6.36L21 8M21 3v5h-5"/></svg>Actualizar ubicación</button><button id="vCapa" class="vmini">🗺</button><button id="vNota" class="vmini">🎙</button><button id="vFoto" class="vmini">📷</button><button id="vMarca" class="vmini">📍</button><button id="vCentrar" class="vcentrar" style="display:none">◎ Seguir</button></div>
<div class="vMarcas" id="vMarcas"><button data-mk="agua">💧 Agua</button><button data-mk="peligro">⚠️ Peligro</button><button data-mk="bonito">⭐ Bonito</button><button data-mk="perros">🐕 Perro suelto</button><button data-mk="veneno">☠️ Veneno</button><button data-mk="procesionaria">🐛 Procesionaria</button><button data-mk="cazadores">🦺 Cazadores</button></div>
<div class="vHoja"><button class="vAsa" id="vAsa" aria-label="Plegar o desplegar los datos"></button>
<div class="vTiempo" id="vTiempo"></div><div class="vCompacto" id="vCompacto"></div><button class="vDet" id="vDet">Ver todos los datos ▾</button><div class="vgrid" id="vGrid"></div>
<div class="gps">
<div class="gt"><span>Velocidad</span><b id="gVel">–</b><small>km/h</small></div>
<div class="gt"><span>Media</span><b id="gMed">–</b><small>km/h</small></div>
<div class="gt"><span>Altitud</span><b id="gAlt">–</b><small>m</small></div>
<div class="bruj"><svg viewBox="0 0 100 100"><g id="dial" style="transform-origin:50px 50px;transition:transform .35s ease-out">
<circle cx="50" cy="50" r="46" fill="#0E1215" stroke="rgba(255,255,255,.14)" stroke-width="2"/>
<g stroke="rgba(255,255,255,.35)" stroke-width="2"><path d="M50 8v7M50 85v7M8 50h7M85 50h7"/></g>
<g stroke="rgba(255,255,255,.15)" stroke-width="1.5"><path d="M79.7 20.3l-4.2 4.2M20.3 79.7l4.2-4.2M20.3 20.3l4.2 4.2M79.7 79.7l-4.2-4.2"/></g>
<text x="50" y="29" fill="#FF5B4D" font-size="15" font-weight="800" text-anchor="middle">N</text>
<text x="50" y="81" fill="#8B969E" font-size="12" font-weight="700" text-anchor="middle">S</text>
<text x="77" y="55" fill="#8B969E" font-size="12" font-weight="700" text-anchor="middle">E</text>
<text x="23" y="55" fill="#8B969E" font-size="12" font-weight="700" text-anchor="middle">O</text>
</g><path d="M50 34l7 20-7-4-7 4z" fill="#fff"/></svg><div class="brT" id="gRumbo">–</div></div>
</div>
<div class="vsub" id="vSub">Activando el seguimiento en vivo de los collares…</div>
<div class="vsub" id="vYo" style="color:var(--dim)"></div><div class="vDiag" id="vDiag"></div>
<button class="vbtn stop" id="vStop"><svg class="i" viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2"/></svg>Terminar paseo</button><button class="vbtn cerrar" id="vComp" style="display:none;margin-top:6px">📤 Compartir el paseo</button></div></div></div>
${scriptDatos}
<script>${JS_PANEL}</script>
</body></html>`
}

// ------------------------- PRINCIPAL -------------------------
function mensajeLimite(e) {
  return "Tractive ha pedido esperar un rato por exceso de peticiones. Vuelvo a probar a partir de las " + horaCorta(e.hasta) + "."
}

// ------------------------- ACTUALIZACIÓN SOLA DESDE GITHUB -------------------------
// Mira un archivo pequeñito (version.txt) en github.com/pixotoo80/PASEOS-PERROS- y, si hay versión nueva,
// se baja el script entero y se sustituye a sí mismo. Con la app abierta se vuelve a abrir ya actualizada.
let ACT_P = null
const GH_RAW = "https://raw.githubusercontent.com/pixotoo80/PASEOS-PERROS-/main/"
async function autoActualizar() {
  try {
    const rv = new Request(GH_RAW + "version.txt?t=" + Date.now()); rv.timeoutInterval = 6
    const nueva = parseInt(String(await rv.loadString()).trim(), 10)
    if (!(nueva > +VERSION_APP)) return null
    const rs = new Request(GH_RAW + "PASEOS-PERROS.js?t=" + Date.now()); rs.timeoutInterval = 40
    const txt = await rs.loadString()
    const m = txt.match(/const VERSION_APP = "(\d+)"/)
    // Solo si el archivo bajado está entero y es de verdad este script
    if (!m || +m[1] <= +VERSION_APP || txt.length < 200000 || txt.indexOf("TRACTIVE KM") < 0 || !/Script\.complete\(\)\s*$/.test(txt.trim() + "\n")) return null
    const act0 = leerJSON(F_ACT, null)
    if (act0 && act0.mala === m[1]) return null // esa versión ya te dio problemas y volviste atrás: no se vuelve a poner
    const f = module.filename
    const fmx = f.indexOf("Mobile Documents") >= 0 ? FileManager.iCloud() : FileManager.local()
    try { fm.writeString(F_PREV, fmx.readString(f)) } catch (e) {} // la versión de ahora, por si hay que volver
    fmx.writeString(f, txt)
    guardarJSON(F_ACT, { desde: VERSION_APP, a: m[1], t: Date.now(), mala: act0 && act0.mala })
    return m[1]
  } catch (e) { return null }
}

async function principal() {
  let param = args.shortcutParameter != null ? String(args.shortcutParameter).trim().toLowerCase() : (args.widgetParameter || "")
  // scriptable:///run/PASEOS%20PERROS?paseo=1 (o el parámetro «paseo»): abre la app y empieza el directo solo
  let autoPaseo = !!((args.queryParameters || {}).paseo) || param === "paseo"
  if (param === "paseo") param = ""
  // «Oye Siri, empieza el paseo» (y parecidas): abre la app y empieza el directo
  if (/^(empieza|empezar|empezamos|vamos|salimos|inicia|iniciar)\b/.test(normTxt(param))) { autoPaseo = true; param = "" }
  // «Oye Siri, ¿dónde están los perros?»: lo dice en voz alta (distancia y dirección desde donde estás)
  if (/^(donde|localiza|busca)\b/.test(normTxt(param))) {
    SIN_UI = true
    try { Script.setShortcutOutput(await siriDonde()) } catch (e) { Script.setShortcutOutput("No he podido preguntar a Tractive: " + (e.limite ? mensajeLimite(e) : e.message)) }
    return
  }
  let leerResumen = !!((args.queryParameters || {}).resumen)
  // Tus km desde Salud (Garmin), mandados por el Atajo «Mis km para los perros»: texto que empieza por «yo:»
  if (param.indexOf("yo:") === 0) {
    const u = leerUsr(); let n = 0
    const re = /(\d{4}-\d{2}-\d{2})[^\d]+(\d+(?:[.,]\d+)?)/g
    let mm
    while ((mm = re.exec(param))) { let v = parseFloat(mm[2].replace(",", ".")); if (v > 200) v = v / 1000; if (v >= 0) { u.yo[mm[1]] = +v.toFixed(2); n++ } }
    guardarUsr(u)
    Script.setShortcutOutput(n ? "Guardados tus km de " + n + (n === 1 ? " día" : " días") : "No encontré fechas con km en lo que mandó el atajo")
    return
  }
  // Desde Atajos sin «Ejecutar en la app» no se puede abrir el panel ni mostrar avisos: sin parámetro, se actualiza en segundo plano
  if (param && !config.runsInWidget && param.indexOf("yo:") !== 0) { try { if (await siriTareas(param)) return } catch (e) { Script.setShortcutOutput("No pude apuntarlo: " + e.message); return } }
  if (!config.runsInApp && !config.runsInWidget && !/^(hoy|\d+|salir|sync|actualizar|siri)$/.test(param)) param = "sync"

  if (param === "salir") {
    cerrarSesion()
    Script.setShortcutOutput("Sesión de Tractive cerrada.")
    return
  }

  // Segundo plano (automatización de Atajos con el parámetro «sync»): baja lo nuevo de Tractive y lo guarda, sin abrir nada
  if (param === "sync" || param === "actualizar") {
    SIN_UI = true
    if (!Keychain.contains(KC + "email") || !Keychain.contains(KC + "clave")) { Script.setShortcutOutput("Abre antes el script una vez para iniciar sesión en Tractive."); return }
    const b = bloqueado()
    if (b) { Script.setShortcutOutput("Tractive pide esperar hasta las " + horaCorta(b) + "."); return }
    const g = leerGuardado()
    try {
      if (g) {
        // Se bajan las mismas semanas que luego se sustituyen al juntar (antes se perdía una semana)
        const n = semanasPendientes(g)
        await fusionar(g, await recopilarConReintento(n), null, 2, n)
      } else {
        // Sin historial calculado (o con ajustes nuevos): eso se hace al abrir la app; aquí solo sueño y descanso
        const tk = await login()
        await saludPerros(tk, await perrosCache(tk))
      }
      try {
        const gg = leerGuardado(); if (gg) { await revisarObjetivos(kmHoyDe(gg), gg.perros); await avisarTendencias(gg.tendencias); await programarDomingo(gg); try { await sincCompartido(); await programarTareas(gg) } catch (e) {} }
        try { if (copiaVieja()) await espejoICloud() } catch (e) {}
        const tk2 = await login(), l2 = await perrosCache(tk2); await revisarCollares(await estadoCollares(tk2, l2), l2)
      } catch (e) {}
      try { const v = await autoActualizar(); if (v) traza("Actualización por detrás: versión " + v) } catch (e) {}
      Script.setShortcutOutput("Paseos de Choco y Moa actualizados · " + horaCorta(Date.now()))
    } catch (e) {
      Script.setShortcutOutput("Sin actualizar: " + (e.limite ? mensajeLimite(e) : e.message))
    }
    return
  }

  // Widget: usa lo guardado si es reciente; solo pregunta a Tractive si hace falta y no estamos bloqueados
  // Lee solo el resumen pequeño, y si pregunta a Tractive lo guarda: así no vuelve a preguntar en cada refresco
  if (config.runsInWidget && String(args.widgetParameter || "").toLowerCase().trim() === "tareas") {
    try { await sincCompartido() } catch (e) {}
    Script.setWidget(widgetTareas(config.widgetFamily || "")); return
  }
  if (config.runsInWidget) {
    let res = leerJSON(F_WIDGET, null)
    if (!res) { const g = leerGuardado(); if (g) { guardarResumenWidget(g); res = leerJSON(F_WIDGET, null) } }
    const fresco = res && Date.now() - res.generado < 30 * 60000
    if (!fresco && !bloqueado()) {
      try {
        const dw = await recopilarConReintento(2); guardarResumenWidget(dw); res = leerJSON(F_WIDGET, res)
        try { await revisarObjetivos(kmHoyDe(dw), dw.perros) } catch (e) {}
        try { await programarDomingo(dw) } catch (e) {}
        try { await sincCompartido(); await programarTareas(dw) } catch (e) {}
      }
      catch (e) { if (!res) { Script.setWidget(widget(null, e.limite ? "Tractive pide esperar. Vuelve a las " + horaCorta(e.hasta) : e.message)); return } }
    }
    if (!res) { Script.setWidget(widget(null, "Abre el script para descargar los paseos.")); return }
    Script.setWidget(widget(res))
    return
  }

  // «Oye Siri, paseos de los perros»: una frase para que Siri la lea en voz alta
  if (param === "siri") {
    SIN_UI = true
    let datos = leerGuardado()
    try {
      if (datos && !bloqueado()) datos = await Promise.race([fusionar(datos, await recopilarConReintento(1), null, 0, 1), esperar(15000).then(() => datos)])
    } catch (e) {}
    try { const tk = await login(), l = await perrosCache(tk); await Promise.race([revisarCollares(await estadoCollares(tk, l), l), esperar(9000)]) } catch (e) {}
    if (!datos) { Script.setShortcutOutput("Aún no tengo datos. Abre la app de los paseos una vez."); return }
    const u = leerUsr(), est = leerJSON(F_ESTADO, {}) || {}, kmH = kmHoyDe(datos), hoy = isoDia(new Date())
    const n = x => x.toFixed(1).replace(".", ","), nom = p => p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase()
    const frases = datos.perros.map(p => {
      const k = kmH[p.id] || 0, np = datos.paseos.filter(x => x.perro === p.id && x.dia === hoy && x.estado === "ok").length, obj = +u.objetivo[p.id] || 0
      return nom(p) + " ha andado " + n(k) + " kilómetros" + (np ? " en " + np + (np === 1 ? " paseo" : " paseos") : "") + (obj ? (k >= obj ? " y ha cumplido su objetivo" : "; le faltan " + n(obj - k) + " para su objetivo") : "")
    })
    let txt = "Hoy " + frases.join(". ") + "."
    const ult = datos.paseos.filter(x => x.dia === hoy && x.estado !== "borrado").sort((a, b) => b.fin - a.fin)[0]
    if (ult && Date.now() / 1000 - ult.fin > 600) txt += " Desde las " + horaCorta(ult.fin * 1000) + " están quietos."
    const bats = datos.perros.filter(p => (est.bat || {})[p.id] != null).map(p => nom(p) + " " + est.bat[p.id] + " por ciento")
    if (bats.length) txt += " Batería: " + bats.join(", ") + "."
    try { const r = resumenCalor(leerJSON(F_TIEMPO, null), u.avisos.umbralCalor || 27); if (r && r.calor && new Date().getHours() < r.despues) txt += " Hoy hace calor: mejor pasear antes de las " + r.antes + " o después de las " + r.despues + "." } catch (e) {}
    Script.setShortcutOutput(txt)
    return
  }

  // Solo da el resumen en texto si el atajo le pasa "hoy" o un número; si no, abre el panel
  if (/^(hoy|\d+)$/.test(param)) {
    const n = param === "hoy" ? 1 : (parseInt(param, 10) || 7)
    const nd = Math.min(Math.max(n, 1), 365)
    let datos
    try { datos = await recopilarConReintento(Math.ceil(nd / 7) + 1) }
    catch (e) { datos = leerGuardado(); if (!datos) throw e }
    Script.setShortcutOutput(resumenTexto(datos, nd))
    return
  }

  // Panel completo: se abre al momento con lo último guardado y se actualiza por detrás
  if (!Keychain.contains(KC + "email") || !Keychain.contains(KC + "clave")) await pedirCredenciales()
  const BASE = "https://tractive-km.local/"

  // 1) La pantalla sale al instante (la huella), y después se carga lo guardado encima
  traza("Inicio (panel)")
  {
    const prev = leerJSON(F_INST, null)
    guardarJSON(F_INST, { id: INSTANCIA, t: Date.now() })
    if (prev && prev.id !== INSTANCIA && Date.now() - prev.t < 8000) {
      traza("Había otra apertura de la app funcionando por detrás: se le pide que se cierre")
      let ok = false
      for (let i = 0; i < 12 && !ok; i++) { await esperar(500); const x = leerJSON(F_INST, null); ok = !!(x && x.cerrada === prev.id) }
      traza(ok ? "La apertura anterior se ha cerrado" : "La anterior no contestó (seguramente ya estaba parada)")
    }
  }
  const arr = leerJSON(F_SYNC, {}) || {}
  if (arr.arrancando && Date.now() - arr.arrancando < 6 * 3600000) { MODO_SEGURO = true; traza("La vez anterior no llegó a abrirse: MODO SEGURO (solo los últimos 90 días en pantalla)") }
  // Si la cerraste muy rápido dos veces seguidas, seguramente se veía en negro: se pregunta con un aviso
  // normal del iPhone (ese se ve siempre, aunque la pantalla de la app no pinte) y se arregla
  let VISUAL_SEGURO = false
  if ((arr.rapidos || 0) >= 2) {
    arr.rapidos = 0; guardarJSON(F_SYNC, arr)
    const act = leerJSON(F_ACT, null)
    const puedeVolver = act && act.a === VERSION_APP && act.desde && fm.fileExists(F_PREV)
    const al = new Alert()
    al.title = "¿Se te queda la pantalla en negro?"
    al.message = "Has cerrado la app muy deprisa dos veces seguidas." + (puedeVolver ? " Acaba de actualizarse a la versión " + VERSION_APP + "." : "")
    al.addAction("Se ve bien")
    al.addAction("Abrir en modo seguro")
    if (puedeVolver) al.addAction("Volver a la versión " + act.desde)
    const r = await al.presentAlert()
    traza("Aviso de pantalla negra: " + ["se ve bien", "modo seguro", "volver a la anterior"][r])
    if (r === 1) { MODO_SEGURO = true; VISUAL_SEGURO = true }
    if (r === 2 && puedeVolver) {
      try {
        const f = module.filename, fmx = f.indexOf("Mobile Documents") >= 0 ? FileManager.iCloud() : FileManager.local()
        fmx.writeString(f, fm.readString(F_PREV))
        act.mala = VERSION_APP; guardarJSON(F_ACT, act)
        Safari.open("scriptable:///run/" + encodeURIComponent(Script.name()))
        Script.complete(); return
      } catch (e) { traza("No se pudo volver a la anterior: " + e.message); MODO_SEGURO = true; VISUAL_SEGURO = true }
    }
  }
  arr.arrancando = Date.now(); guardarJSON(F_SYNC, arr)
  const wv = new WebView()
  let hayPanel = false
  await wv.loadHTML(htmlCarga())
  traza("Pantalla de carga lista")
  let abierto = true
  const cerrado = wv.present(true).then(() => {
    abierto = false; PANEL_CERRADO = true; traza("Panel cerrado")
    // Cerrada a los pocos segundos de abrirla (y sin paseo en directo): se apunta por si es que se veía en negro
    try { const s = leerJSON(F_SYNC, {}) || {}, rapido = Date.now() - T_INI < 25000 && !VIVO_ON; s.rapidos = rapido ? ((s.tRapido && Date.now() - s.tRapido < 180000) ? (s.rapidos || 0) + 1 : 1) : 0; s.tRapido = rapido ? Date.now() : 0; guardarJSON(F_SYNC, s) } catch (e) {}
  })
  // Si el panel se cierra mientras se le habla, el iPhone puede no contestar nunca y el script se quedaba vivo por detrás:
  // la siguiente vez que lo abrías, se atascaba. Ahora, cerrado el panel, se deja de esperar al momento.
  const js = async c => { if (!abierto) return null; try { return await Promise.race([wv.evaluateJavaScript(c, false), cerrado.then(() => null)]) } catch (e) { return null } }
  // v61: la búsqueda de versión nueva en GitHub empieza nada más abrir (antes a los pocos segundos, y si cerrabas rápido no llegaba a bajarse)
  ACT_P = esperar(1500).then(() => autoActualizar()).catch(() => null)
  const jsT = c => Promise.race([js(c), esperar(3000).then(() => null)]) // v66: con la app por detrás, la pantalla puede no contestar
  // v50: antes de leer el historial (que bloquea un rato) se deja pintar la pantalla de carga.
  // Si no, el iPhone presentaba la ventana pero no le daba tiempo a dibujar nada: se veía todo negro
  // con el círculo de carga hasta que terminaba de leer (y si tardaba mucho, parecía colgada).
  await esperar(700)
  try { traza("Pantalla de carga pintada: " + await Promise.race([js("document.getElementById('txt')?'si':'no'"), esperar(3000).then(() => "sin respuesta")])) } catch (e) {}

  let tG = Date.now()
  let guardado = leerGuardado()
  try { traza("Historial leído en " + (Date.now() - tG) + " ms · " + (guardado ? guardado.paseos.length + " paseos, " + guardado.dias.length + " días, " + Math.round(fm.fileSize(F_ULTIMO)) + " KB" : "sin historial")) } catch (e) {}
  let libs = libsLocales()
  traza(libs ? "Mapa y gráficas ya en el iPhone" : "Faltan mapa y gráficas: se bajan")
  if (!libs) {
    // Solo la primera vez (o si se borraron): se bajan el mapa y las gráficas, como mucho 10 s
    await js("setP('Preparando el mapa…',0.3)")
    await Promise.race([descargarLibs(), esperar(10000)])
    libs = libsLocales()
  }
  // El vigía (ver respirar): si en la pantalla ya está empezado el paseo, se para la actualización al momento
  VIGIA = async () => { if (!hayPanel || vivo) return; const r = await Promise.race([js("typeof VIVO==='object'&&VIVO&&VIVO.activo?'1':'0'"), esperar(1500).then(() => "0")]); if (r === "1") { VIVO_ON = true; traza("Vigía: has empezado el paseo, se para la actualización") } }
  let modo = "html"
  if (guardado) {
    await js("setP('Abriendo los paseos…',0.6)")
    traza("Cargando el panel…")
    modo = await cargarPanel(wv, guardado, libs, BASE)
    hayPanel = true
    traza("Panel cargado (" + modo + ")" + (modo === "archivo" ? " · datos " + Math.round(fm.fileSize(F_PDATOS)) + " KB" : ""))
    if (VISUAL_SEGURO) await js("(function(){var s=document.createElement('style');s.textContent='*{-webkit-backdrop-filter:none!important;backdrop-filter:none!important;animation:none!important;transition:none!important;filter:none!important}';document.head.appendChild(s);setTimeout(function(){try{toast('🛟 Abierta en modo seguro: sin efectos y con los últimos 90 días')}catch(e){}},800)})()")
  }
  // Comprobación a los 2 s: si el panel responde, el arranque fue bien y se quita la marca.
  // Si no responde en 8 s, se recarga él solo en modo seguro (solo los últimos 90 días), sin que tengas que cerrar.
  if (hayPanel) {
    await esperar(2000)
    const prueba = () => Promise.race([js("typeof D==='object'&&D&&D.paseos?'ok':'no'"), esperar(8000).then(() => "sin respuesta")])
    let r = await prueba()
    traza("Panel responde: " + r)
    if (r !== "ok" && abierto) {
      MODO_SEGURO = true
      traza("Recargando el panel en modo seguro…")
      try {
        if (modo === "archivo") { escribirDatosPanel(guardado); await Promise.race([wv.loadFile(F_PANEL), esperar(12000)]) }
        else await Promise.race([wv.loadHTML(htmlPanel(guardado, libs), BASE), esperar(12000)])
      } catch (e) { traza("Fallo al recargar: " + e.message) }
      r = await prueba()
      traza("Tras recargar, el panel responde: " + r)
      if (r === "ok") await js("toast('⚠️ Abierto en modo seguro: solo se ven los últimos 90 días. La próxima vez se intenta con todo.')")
    }
    if (r === "ok") { const a = leerJSON(F_SYNC, {}) || {}; a.arrancando = 0; guardarJSON(F_SYNC, a) }
    try { traza("Pantalla: " + await Promise.race([js("typeof estadoPantalla==='function'?estadoPantalla():'sin diagnóstico'"), esperar(5000).then(() => "sin respuesta")])) } catch (e) {}
  }

  let sincronizando = false, pendiente = false, pendienteTodo = false, ultIntentoSync = Date.now(), recargaPendiente = false, ultPre = 0
  async function sincronizar(forzar, todoHist) {
    if (sincronizando) { if (forzar) pendiente = true; return }
    if (vivo && !forzar) return
    // Si se actualizó hace muy poco, no se molesta a Tractive (el botón ↻ lo fuerza)
    if (!forzar && guardado && Date.now() - guardado.generado < AJUSTES.minutosEntreSync * 60000) return
    sincronizando = true; EN_SYNC = true
    traza("Actualizando con Tractive…")
    if (hayPanel) await js("avisoAct('Actualizando…')")
    // Siempre de arriba hacia abajo: solo se bajan de Tractive las semanas nuevas desde la última vez.
    // Lo antiguo ya está guardado en el iPhone y no se vuelve a pedir nunca.
    // Solo si cambian las reglas (versión nueva de la app o un «Lugar» nuevo) se recalcula el historial,
    // y eso se hace con lo guardado, sin descargar nada; una sola vez.
    // Con historial guardado (en el iPhone o en iCloud) SIEMPRE se baja solo lo nuevo desde la última vez.
    // Aunque cambien los ajustes o los «Lugares», lo antiguo no se vuelve a recorrer al abrir: las reglas nuevas valen desde ahora.
    if (!guardado) { try { if (await traerDeICloud("ultimo.json")) guardado = leerGuardado() } catch (e) {} }
    // Solo si lo pides (botón «Recalcular todo el historial»): se vuelve a analizar todo con las reglas y lugares de ahora,
    // con lo guardado en el iPhone o en iCloud; a Tractive solo se le pide lo que no esté guardado
    const rapido = !!guardado && !todoHist
    const nSem = rapido ? semanasPendientes(guardado) : 0
    const etiqueta = rapido ? "Bajando lo nuevo… " : (guardado ? "Recalculando todo el historial con lo guardado… " : "Primera descarga del historial… ")
    const progreso = async (t, f) => hayPanel
      ? js("avisoAct(" + JSON.stringify(etiqueta + Math.round(f * 100) + " %") + ")")
      : js("setP(" + JSON.stringify(t) + "," + f + ")")
    try {
      const datos = rapido
        ? await fusionar(guardado, await recopilarConReintento(nSem, progreso, forzar), progreso, null, nSem)
        : await recopilarConReintento(0, progreso, forzar)
      guardado = datos
      traza("Actualizado: " + datos.paseos.length + " paseos")
      esperar(3000).then(async () => { try { if (abierto) traza("Pantalla tras actualizar: " + await Promise.race([js("typeof estadoPantalla==='function'?estadoPantalla():'sin diagnóstico'"), esperar(8000).then(() => "SIN RESPUESTA (atascada)")])) } catch (e) {} })
      try { if (!VIVO_ON) { const tkT = await login(); if (await calcTramos(datos, tkT, 4) && hayPanel) await js("ponerTramos(" + JSON.stringify(tramosParaPanel()) + ")") } } catch (e) { if (!e.pausaDirecto) anotarError("Tramos", e) }
      try { await revisarObjetivos(kmHoyDe(datos), datos.perros) } catch (e) {}
      try { await avisarTendencias(datos.tendencias) } catch (e) {}
      try { await programarDomingo(datos) } catch (e) {}
      try { const rc = await sincCompartido(); if (rc.cambioLocal) datos.usr = leerUsr(); if (hayPanel) await js("compEstado(" + JSON.stringify(rc) + ")") } catch (e) {}
      try { await programarTareas(datos) } catch (e) {}
      try { await sincronizarCalendario(datos) } catch (e) {}
      if (copiaVieja()) esperar(20000).then(() => { if (abierto && !vivo) return espejoICloud() }).catch(() => {}) // a iCloud, 20 s después y por tandas
      if (!abierto) return
      datos.app = VERSION_APP; try { datos.tramosRes = tramosParaPanel(); datos.zonasMapa = leerJSON(F_ZONAS, []) } catch (e) {}
      // Con el paseo en directo empezado no se repinta toda la pantalla (el mapa del directo se quedaba trabado): se hace al terminar
      if (hayPanel && (vivo || VIVO_ON)) { recargaPendiente = true; traza("Datos nuevos: se ponen al terminar el directo") }
      else if (hayPanel && modo === "archivo") { escribirDatosPanel(datos); await js("recargarDatos()") }
      else if (hayPanel) { datos.usr = leerUsr(); await js("actualizar(" + JSON.stringify(datosPanel(datos)).replace(/</g, "\\u003c") + ")") }
      else { modo = await cargarPanel(wv, datos, libsLocales() || libs, BASE); hayPanel = true }
    } catch (e) {
      if (e.pausaDirecto) { traza("Actualización en pausa: hay paseo en directo"); if (abierto && hayPanel) await js("avisoAct('En pausa durante el paseo en directo')"); return }
      anotarError(e.limite ? "Actualizar (límite de Tractive)" : "Actualizar", e)
      if (!abierto) return
      if (hayPanel) await js("avisoAct(" + JSON.stringify(e.limite ? "⏳ Tractive pide esperar · vuelvo a probar a las " + horaCorta(e.hasta) : "Sin actualizar: " + e.message) + ", true)")
      else await wv.loadHTML(htmlError(e.limite ? mensajeLimite(e) : e.message))
    } finally {
      sincronizando = false; EN_SYNC = false
      if (pendiente && abierto) { pendiente = false; const t = pendienteTodo; pendienteTodo = false; sincronizar(true, t) }
    }
  }

  // Recoge lo que se toca en el panel: correcciones a mano y el botón de actualizar
  async function atender() {
    const r = await js("typeof sacarCola==='function'?sacarCola():'[]'")
    if (typeof r !== "string") return  // no llegó: se volverá a pedir en la siguiente vuelta
    let cola = []
    try { cola = JSON.parse(r) } catch (e) { return }
    await js("typeof confirmarCola==='function'&&confirmarCola()") // siempre: también cuando llega vacío
    // El informe va por su cuenta: no espera a que terminen otras cosas (correcciones, collares…)
    for (const m of cola) if (m.tipo === "pdf" || m.tipo === "pdfListo") {
      if (m.tipo === "pdf") await js("pdfPaso('Recibido por la app')")
      const f = m.tipo === "pdf" ? prepararPdf : guardarPdf
      f(m).catch(e => js("pdfPaso(" + JSON.stringify("Error: " + (e && e.message || e)) + ",false,true)"))
    }
    cola = cola.filter(m => m.tipo !== "pdf" && m.tipo !== "pdfListo")
    let lista = null, refrescar = false, lugares = null
    if (autoPaseo && hayPanel) { autoPaseo = false; await js("autoPaseo()") }
    if (leerResumen && hayPanel) { leerResumen = false; const tx = textoSemana(guardado); if (tx) { try { Speech.speak(tx) } catch (e) {} } }
    for (const m of cola) {
      if (m.tipo === "corr") lista = m.lista
      else if (m.tipo === "refrescar") { refrescar = true; ultEstado = 0 }
      else if (m.tipo === "lugares") lugares = m.lista
      else if (m.tipo === "ahora") { ultEstado = 0; if (bloqueado() || vivo) tuUbicacion(false).catch(() => {}) }
      else if (m.tipo === "vivoPre") {
        // Al entrar en Directo se despiertan ya los collares (tardan en encender el GPS): al pulsar «empezar» ya van mandando
        if (!vivo && !VIVO_ON && Date.now() - ultPre > 240000 && !bloqueado()) {
          ultPre = Date.now()
          ;(async () => { try { const tk = await login(), l = await perrosCache(tk); await vivoComando(tk, l, true); traza("Collares despertados al entrar en Directo") } catch (e) { ultPre = 0 } })()
        }
      }
      else if (m.tipo === "vivoDescartar") { try { if (fm.fileExists(F_VIVO)) fm.remove(F_VIVO) } catch (e) {} traza("Paseo a medias descartado") }
      else if (m.tipo === "vivo") { const on = m.on, ini = m.inicio; cadenaVivo = cadenaVivo.then(() => cambiarVivo(on, ini)).catch(e => anotarError("Directo · empezar/terminar", e)) }
      else if (m.tipo === "revisarPerros") {
        try { const rv = await revisarPerros(); await js("ponerRevision(" + JSON.stringify(rv) + ")"); if (rv.recargar) { ultEstado = 0; sincronizar(true) } }
        catch (e) { anotarError("Revisar collares", e); await js("ponerRevision(" + JSON.stringify({ error: e.limite ? "Tractive pide esperar un poco. Prueba en unos minutos." : e.message }) + ")") }
      }
      else if (m.tipo === "dictar") {
        try { const t = await Dictation.start("es-ES"); await js("notaDictada(" + JSON.stringify(t || "") + ")") } catch (e) { await js("notaDictada(" + JSON.stringify("") + ")") }
      }
      else if (m.tipo === "compartirTexto") { try { await ShareSheet.present([String(m.txt || "")]) } catch (e) {} }
      else if (m.tipo === "gpx") {
        try {
          const r = m.ruta || [], t0 = m.inicio, t1 = m.fin, n = Math.max(1, r.length - 1)
          const esc = t => String(t).replace(/&/g, "&amp;").replace(/</g, "&lt;")
          const iso = t => new Date(t * 1000).toISOString()
          // Con los puntos de verdad del collar y su hora real (así Strava calcula bien tiempos y velocidades).
          // Si no se pueden conseguir, como antes: la ruta con las horas repartidas.
          let reales = null
          if (m.perro) { try { const tk = bloqueado() ? null : await login(); const rr = await puntosPaseo({ perro: m.perro, inicio: t0, fin: t1 }, tk, true); if (rr && rr.l.length >= 2) reales = rr.l.filter(q => q[0] >= t0 - 30 && q[0] <= t1 + 30) } catch (e) {} }
          const filas = reales && reales.length >= 2
            ? reales.map(q => '<trkpt lat="' + q[1].toFixed(6) + '" lon="' + q[2].toFixed(6) + '"><time>' + iso(q[0]) + '</time></trkpt>')
            : r.map((q, i) => '<trkpt lat="' + q[0] + '" lon="' + q[1] + '"><time>' + iso(t0 + (t1 - t0) * i / n) + '</time></trkpt>')
          const gpx = '<?xml version="1.0" encoding="UTF-8"?>\n<gpx version="1.1" creator="PASEOS PERROS" xmlns="http://www.topografix.com/GPX/1/1">\n<trk><name>' + esc(m.titulo) + '</name><type>walking</type><trkseg>\n' +
            filas.join("\n") + '\n</trkseg></trk>\n</gpx>\n'
          const g = guardarArchivo(limpiarNombre(m.nombre, "Paseo.gpx"), (f, ruta) => f.writeString(ruta, gpx))
          await js("toast(" + JSON.stringify("🗺 GPX guardado en " + g.txt + (reales ? " · con los puntos reales del collar" : " · horas aproximadas")) + ")")
          try { QuickLook.present(g.ruta, false).catch(() => {}) } catch (e) {}
        } catch (e) { anotarError("GPX", e); await js("toast(" + JSON.stringify("No se pudo guardar el GPX: " + e.message) + ")") }
      }
      else if (m.tipo === "tramos") {
        try {
          await js("toast('✂️ Calculando los tiempos del tramo…')")
          const tk = bloqueado() ? null : await login().catch(() => null)
          await calcTramos(guardado, tk, 6)
          await js("ponerTramos(" + JSON.stringify(tramosParaPanel()) + ")")
        } catch (e) { anotarError("Tramos", e); await js("toast(" + JSON.stringify("No se pudieron calcular los tramos: " + e.message) + ")") }
      }
      else if (m.tipo === "teselas") {
        // Se baja por detrás, sin parar el resto de la app
        bajarZona(m, js).catch(e => { anotarError("Mapas sin cobertura", e); js("progZona(" + JSON.stringify("No se pudo bajar: " + e.message) + ")") })
      }
      else if (m.tipo === "recalcular") {
        if (sincronizando) await js("toast('Espera a que termine la actualización y vuelve a pulsar')")
        else sincronizar(true, true).catch(e => anotarError("Recalcular", e))
      }
      else if (m.tipo === "zonaStats") {
        (async () => {
          try {
            const tk = bloqueado() ? null : await login().catch(() => null)
            const r = await statsZona(m.poly, m.claves || [], (guardado || {}).paseos, tk)
            await js("ponerZonaStats(" + JSON.stringify({ sid: m.sid, r }) + ")")
          } catch (e) { anotarError("Zona dibujada", e) }
        })()
      }
      else if (m.tipo === "teselasQuitar") { try { const Z = quitarZona(m.i); await js("ponerZonas(" + JSON.stringify(Z) + ")"); await js("toast('Zona quitada del iPhone')") } catch (e) { anotarError("Quitar zona", e) } }
      else if (m.tipo === "avisoSalud") {
        try { const u = leerUsr(); u.notif = u.notif || {}; if (!u.notif[m.id]) { u.notif[m.id] = Date.now(); guardarUsr(u); await avisar(m.id, m.titulo, m.cuerpo) } } catch (e) {}
      }
      else if (m.tipo === "errorPanel") { anotarError("Pantalla: " + (m.donde || "panel"), { message: m.msg }); traza("❌ Error en la pantalla (" + (m.donde || "") + "): " + String(m.msg).slice(0, 160)) }
      else if (m.tipo === "copiarErrores") { try { Pasteboard.copy(informeErrores()); await js("toast(" + JSON.stringify("📋 Informe copiado: pégalo en el chat") + ")") } catch (e) {} }
      else if (m.tipo === "borrarErrores") { guardarJSON(F_ERRORES, []); await js("toast('Registro de errores vaciado')") }
      else if (m.tipo === "probarCopia") { try { await js("copiaRes(" + JSON.stringify(await probarCopia()) + ")") } catch (e) { anotarError("Probar copia", e); await js("copiaRes(" + JSON.stringify("⚠️ " + e.message) + ")") } }
      else if (m.tipo === "chequeo") { try { await js("ponerChequeo(" + JSON.stringify(chequeo()) + ")") } catch (e) {} }
      else if (m.tipo === "histAvisos") { try { await js("ponerHistAvisos(" + JSON.stringify(leerJSON(F_AVISOS, []) || []) + ")") } catch (e) {} }
      else if (m.tipo === "compartirApp") { try { await compartirApp() } catch (e) {} }
      else if (m.tipo === "compSinc") { try { const rc = await sincCompartido(); await js("compEstado(" + JSON.stringify(rc) + ")"); if (rc.cambioLocal) await js("ponerUsr(" + JSON.stringify(leerUsr()).replace(/</g, "\u003c") + ")") } catch (e) { await js("compEstado(" + JSON.stringify({ ok: false, error: e.message }) + ")") } }
      else if (m.tipo === "aviso") { try { await avisar(m.id, m.titulo, m.texto) } catch (e) {} }
      else if (m.tipo === "hablar") { try { Speech.speak(String(m.txt || "")) } catch (e) {} }
      else if (m.tipo === "cmd") await comandoCollar(m)
      else if (m.tipo === "seguirDest") { if (seguirP) { seguirP.dest = [m.lat, m.lon]; seguirP.app = m.app || "google" } }
      else if (m.tipo === "seguir") {
        // v66: modo «Ir a por él»: posición de ese collar cada 5 s y la tuya, con el modo en vivo del collar encendido
        seguirP = m.on ? { id: m.id, live: 0, nom: m.nom || "el perro", dest: null, avisado: 0 } : null; ultSeguir = 0
        traza(m.on ? "Ir a por él: empieza" : "Ir a por él: termina")
      }
      else if (m.tipo === "exportar") await exportarInforme(m)
      else if (m.tipo === "medalla") { for (const x of (m.lista || []).slice(0, 5)) await avisar("med_" + Date.now() + Math.random(), "🏅 " + x.titulo, x.texto) }
      else if (m.tipo === "foto") await guardarFoto(m)
      else if (m.tipo === "abrir") { try { Safari.open(m.url) } catch (e) {} }
      else if (m.tipo === "cerca") {
        try { const l = await buscarCerca(m.que, m.lat, m.lon); await js("ponerCerca(" + JSON.stringify({ que: m.que, lista: l }) + ")") }
        catch (e) { await js("ponerCerca(" + JSON.stringify({ que: m.que, error: "No se pudo buscar (¿hay cobertura?). Prueba otra vez" }) + ")") }
      }
      else if (m.tipo === "fotoBorrar") borrarFoto(m)
      else if (m.tipo === "compartir") await compartirPaseo(m)
      else if (m.tipo === "copia") {
        try { const n = hacerCopia(); await js("copiaRes(" + JSON.stringify("✅ Copia hecha (" + n + " archivos) en iCloud Drive › Scriptable › Copia paseos") + ")") }
        catch (e) { await js("copiaRes(" + JSON.stringify("No se pudo hacer la copia: " + e.message + ". ¿Tienes iCloud Drive activado para Scriptable?") + ")") }
      }
      else if (m.tipo === "restaurar") {
        try { const n = await restaurarCopia(); await js("copiaRes(" + JSON.stringify("✅ Copia restaurada (" + n + " archivos). Cierra la app con la ✕ y ábrela otra vez") + ")") }
        catch (e) { await js("copiaRes(" + JSON.stringify("No se pudo restaurar: " + e.message) + ")") }
      }
      else if (m.tipo === "bici") {
        const u = leerUsr(), ahora = Date.now()
        u.bici = Array.isArray(u.bici) ? u.bici : []
        if (m.on) { if (!biciActiva(u)) u.bici.push([ahora, null]) }
        else u.bici.forEach(r => { if (!r[1]) r[1] = Math.min(ahora, r[0] + AJUSTES.horasModoBici * 3600000) })
        u.bici = u.bici.slice(-300)
        guardarUsr(u); CACHE_BICI = null
        traza("Modo bici " + (m.on ? "encendido" : "apagado"))
        await js("ponerUsr(" + JSON.stringify(leerUsr()) + ")")
        await js("toast(" + JSON.stringify(m.on ? "🚲 Modo bici encendido: lo que corran detrás de la bici cuenta como paseo" : "🚲 Modo bici apagado: recalculando los paseos de hoy…") + ")")
        if (!m.on && !sincronizando) sincronizar(true).catch(e => anotarError("Modo bici", e))
      }
      else if (m.tipo === "usr") {
        const u = leerUsr(); u._t = u._t || {}
        for (const k of Object.keys(m.cambios || {})) { u[k] = m.cambios[k]; if (CLAVES_COMP.indexOf(k) >= 0) u._t[k] = Date.now() }
        guardarUsr(u)
        if (Object.keys(m.cambios || {}).some(k => CLAVES_COMP.indexOf(k) >= 0)) { try { const rc = await sincCompartido(); await js("compEstado(" + JSON.stringify(rc) + ")") } catch (e) {} }
        if (m.cambios && (m.cambios.tareas || m.cambios.avisos)) { try { await programarTareas(guardado) } catch (e) {} }
        try { await revisarObjetivos(kmHoyDe(guardado), (guardado || {}).perros) } catch (e) {}
        try { if (typeof programarCartilla === "function") await programarCartilla() } catch (e) {}
        await js("typeof usrGuardado==='function'&&usrGuardado()")
      }
      else if (m.tipo === "edicion" || m.tipo === "edicionQuitar") {
        const mid = e => (e.inicio + e.fin) / 2
        const ed = m.tipo === "edicion" ? m.ed : m
        let l = leerEdic().filter(e => !(e.perro === ed.perro && mid(e) >= ed.inicio - 60 && mid(e) <= ed.fin + 60))
        if (m.tipo === "edicion") l.push(m.ed)
        guardarJSON(F_EDIC, l)
        const g = leerGuardado()
        if (g) { aplicarEdic(g, l); const c = aplicarCorr(g, leerCorr()); guardarJSON(F_ULTIMO, c); guardarResumenWidget(c) }
        if (m.tipo === "edicionQuitar" && g) {
          // Se vuelve a pintar con el recorrido original
          if (modo === "archivo") { escribirDatosPanel(g); await js("recargarDatos()") } else await js("actualizar(" + JSON.stringify(datosPanel(g)).replace(/</g, "\\u003c") + ")")
        }
      }
      else if (m.tipo === "pdf") await prepararPdf(m)
      else if (m.tipo === "pdfListo") await guardarPdf(m)
      else if (m.tipo === "vivoYa" && vivo) {
        try { const tk = await login(); const ev = await vivoComando(tk, await perrosCache(tk), true); if (abierto) await js("vivoEstado(" + JSON.stringify(ev) + ")") } catch (e) {}
        ultVivo = 0; ultRapido = 0 // la siguiente vuelta pide todo: posición de los collares, recorrido y tu ubicación
      }
    }
    let todoHist = false
    if (lugares) {
      guardarJSON(F_LUGARES, lugares)
      LUGARES = lugares
      calcVersion()
      refrescar = true; todoHist = true // un lugar nuevo cambia también los paseos antiguos que pasan por él
    }
    if (lista) {
      guardarJSON(F_CORR, lista)
      const g = leerGuardado()
      if (g) { try { cerebro(g.paseos) } catch (e) {} const c = aplicarCorr(g, lista); guardarJSON(F_ULTIMO, c); guardarResumenWidget(c) } // así el widget también cuenta la corrección
    }
    if (refrescar) {
      if (sincronizando) { pendiente = true; if (todoHist) pendienteTodo = true; return }
      sincronizar(true, todoHist)
    }
  }

  // Informes: se guardan directamente en una carpeta fija (el selector de carpetas no sale encima del panel).
  // Primero en iCloud Drive › Scriptable › Informes paseos; si no hay iCloud, en En mi iPhone › Scriptable › Informes paseos.
  const limpiarNombre = (n, def) => String(n || def).replace(/[^\p{L}\p{N} ._-]/gu, "").trim() || def
  function guardarArchivo(nombre, escribir) {
    const sitios = []
    try { const fi = FileManager.iCloud(); sitios.push({ f: fi, base: fi.documentsDirectory(), txt: "Archivos › iCloud Drive › Scriptable › Informes paseos" }) } catch (e) {}
    sitios.push({ f: fm, base: fm.documentsDirectory(), txt: "Archivos › En mi iPhone › Scriptable › Informes paseos" })
    let error = null
    for (const o of sitios) {
      try {
        const d = o.f.joinPath(o.base, "Informes paseos")
        if (!o.f.fileExists(d)) o.f.createDirectory(d, true)
        const ruta = o.f.joinPath(d, nombre)
        escribir(o.f, ruta)
        return { ruta, txt: o.txt }
      } catch (e) { error = e }
    }
    throw error || new Error("no hay carpeta donde guardar")
  }
  async function exportarInforme(m) {
    const nombre = limpiarNombre(m.nombre, "Informe paseos.csv")
    try {
      const g = guardarArchivo(nombre, (f, ruta) => f.writeString(ruta, String(m.texto || "")))
      await js("informeRes(" + JSON.stringify("✅ Guardado en " + g.txt) + ")")
    } catch (e) { await js("informeRes(" + JSON.stringify("No se pudo guardar el informe: " + e.message) + ")") }
  }
  // La librería del PDF se baja la primera vez y se queda en el iPhone
  // jsPDF escribe el PDF directamente (textos, tablas y dibujos), sin hacer «fotos» de la página: más ligero y fiable
  const URL_PDF = "https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"
  const LISTO_PDF = "(window.jspdf&&typeof window.jspdf.jsPDF==='function')?'si':'no'"
  const paso = (t, fin, mal) => js("pdfPaso(" + JSON.stringify(t) + "," + (fin ? "true" : "false") + "," + (mal ? "true" : "false") + ")")
  async function cargarLibPdf() {
    const p = fm.joinPath(DIR, "lib_jspdf.js")
    if ((await js(LISTO_PDF)) === "si") return true
    for (let intento = 0; intento < 2; intento++) {
      if (!fm.fileExists(p)) {
        await paso("Bajando la herramienta del PDF (solo la primera vez)…")
        try { const t = await new Request(URL_PDF).loadString(); if (t && t.length > 100000 && /jsPDF/.test(t)) fm.writeString(p, t) } catch (e) {}
      }
      if (!fm.fileExists(p)) return false
      if ((await js(LISTO_PDF)) === "si") return true
      // Con el panel abierto desde archivo se carga como un archivo más (lo más fiable); si no, se mete el código
      if (modo === "archivo") {
        await js("(function(){var s=document.createElement('script');s.src='lib_jspdf.js?t='+Date.now();document.head.appendChild(s);return 'ok'})()")
        for (let i = 0; i < 30; i++) { await esperar(200); if ((await js(LISTO_PDF)) === "si") return true }
      }
      await js(fm.readString(p) + ";'ok'")
      if ((await js(LISTO_PDF)) === "si") return true
      try { fm.remove(p) } catch (e) {} // estaba a medias: se baja otra vez
    }
    return false
  }
  async function prepararPdf(m) {
    await paso("Preparando la herramienta del PDF…")
    let lista = false
    try { lista = await cargarLibPdf() } catch (e) { lista = false }
    if (!lista) { await js("pdfFallo(" + JSON.stringify("No se pudo cargar la herramienta del PDF. Comprueba que tienes internet y vuelve a probar") + ")"); return }
    await paso("Herramienta lista")
    let img = null
    if (m && m.rutas && m.rutas.length) {
      await paso("Dibujando el mapa de los recorridos…")
      try { img = await mapaPdf(m.rutas) } catch (e) { img = null }
      await paso(img ? "Mapa listo" : "Sin mapa (no se pudo bajar a tiempo); el informe sale igual")
    }
    await js("window.PDF_MAPA=" + JSON.stringify(img ? { src: "data:image/jpeg;base64," + img.b64, w: img.w, h: img.h } : null) + ";'ok'")
    await js("hacerPdf()")
  }
  // Mapa del PDF: se piden los cuadros del mapa (Esri) y se dibujan las rutas encima, en el iPhone
  async function mapaPdf(rutas) {
    const r = await mapaImg(rutas)
    return r ? { b64: Data.fromJPEG(r.img).toBase64String(), w: r.w, h: r.h } : null
  }
  async function mapaImg(rutas) {
    const T = 512, W = 1440
    let la0 = 90, la1 = -90, lo0 = 180, lo1 = -180
    for (const r of rutas) for (const q of r.p) { la0 = Math.min(la0, q[0]); la1 = Math.max(la1, q[0]); lo0 = Math.min(lo0, q[1]); lo1 = Math.max(lo1, q[1]) }
    const X = (lon, z) => (lon + 180) / 360 * T * Math.pow(2, z)
    const Y = (lat, z) => { const s = Math.sin(lat * Math.PI / 180); return (0.5 - Math.log((1 + s) / (1 - s)) / (4 * Math.PI)) * T * Math.pow(2, z) }
    let z = 17
    while (z > 4 && (X(lo1, z) - X(lo0, z) > W * 0.84 || Y(la0, z) - Y(la1, z) > 900 * 0.84)) z--
    const H = Math.round(Math.max(620, Math.min(1000, (Y(la0, z) - Y(la1, z)) + 180)))
    const cx = (X(lo0, z) + X(lo1, z)) / 2, cy = (Y(la0, z) + Y(la1, z)) / 2
    const x0 = cx - W / 2, y0 = cy - H / 2, n = Math.pow(2, z)
    const dc = new DrawContext()
    dc.size = new Size(W, H); dc.opaque = true; dc.respectScreenScale = false
    dc.setFillColor(new Color("#F2EFE9")); dc.fillRect(new Rect(0, 0, W, H))
    let bien = 0, total = 0
    const tMapa = Date.now()
    for (let ty = Math.floor(y0 / T); ty <= Math.floor((y0 + H) / T); ty++) {
      for (let tx = Math.floor(x0 / T); tx <= Math.floor((x0 + W) / T); tx++) {
        if (ty < 0 || ty >= n) continue
        total++
        try {
          const req = new Request("https://server.arcgisonline.com/ArcGIS/rest/services/World_Street_Map/MapServer/tile/" + z + "/" + ty + "/" + (((tx % n) + n) % n))
          req.timeoutInterval = 6
          if (Date.now() - tMapa > 15000) continue // como mucho 15 s para el mapa
          const im = await req.loadImage()
          dc.drawImageInRect(im, new Rect(tx * T - x0, ty * T - y0, T, T)); bien++
        } catch (e) {}
      }
    }
    if (!bien) return null
    const P = q => new Point(X(q[1], z) - x0, Y(q[0], z) - y0)
    // Primero todos los bordes y luego las líneas: si van juntos, el segundo perro va por dentro del primero
    const camino = r => { const path = new Path(); path.move(P(r.p[0])); for (let i = 1; i < r.p.length; i++) path.addLine(P(r.p[i])); return path }
    const orden = (D_COL => rutas.slice().sort((a, b) => D_COL.indexOf(a.c) - D_COL.indexOf(b.c)))(Object.values(COLORES).concat(COLORES_EXTRA))
    for (const r of orden) { dc.setStrokeColor(new Color("#FFFFFF", 0.9)); dc.setLineWidth(13); dc.addPath(camino(r)); dc.strokePath() }
    const primero = orden.length ? orden[0].c : null
    for (const r of orden) { dc.setStrokeColor(new Color(r.c)); dc.setLineWidth(r.c === primero ? 8 : 4); dc.addPath(camino(r)); dc.strokePath() }
    for (const r of rutas) {
      const a = P(r.p[0])
      dc.setFillColor(new Color("#2BB673")); dc.fillEllipse(new Rect(a.x - 9, a.y - 9, 18, 18))
      dc.setStrokeColor(Color.white()); dc.setLineWidth(3); dc.strokeEllipse(new Rect(a.x - 9, a.y - 9, 18, 18))
    }
    dc.setFillColor(new Color("#FFFFFF", 0.8)); dc.fillRect(new Rect(W - 330, H - 34, 330, 34))
    dc.setFont(Font.systemFont(18)); dc.setTextColor(new Color("#444444")); dc.setTextAlignedRight()
    dc.drawTextInRect("© Esri · OpenStreetMap", new Rect(W - 324, H - 30, 312, 26))
    return { img: dc.getImage(), w: W, h: H }
  }
  async function recogerTexto(variable, n) {
    const TROZO = 300000
    let b64 = ""
    for (let i = 0; i < (n || 0); i += TROZO) {
      let t = null
      for (let k = 0; k < 3 && typeof t !== "string"; k++) t = await js("window." + variable + "?window." + variable + ".substr(" + i + "," + TROZO + "):null")
      if (typeof t !== "string" || !t) throw new Error("no llegó entero, vuelve a probar")
      b64 += t
    }
    await js("window." + variable + "=null;'ok'")
    return b64
  }
  // Fotos de los paseos: la foto entera se guarda en tractive_km/fotos y una miniatura va con tus ajustes
  const DIR_FOTOS = fm.joinPath(DIR, "fotos")
  async function guardarFoto(m) {
    try {
      const b64 = await recogerTexto("FOTO_B64", m.n)
      const data = Data.fromBase64String(b64)
      if (!data) throw new Error("la foto llegó vacía")
      if (!fm.fileExists(DIR_FOTOS)) fm.createDirectory(DIR_FOTOS, true)
      fm.write(fm.joinPath(DIR_FOTOS, m.id + ".jpg"), data)
      const u = leerUsr(); u.fotos = u.fotos || {}
      ;(u.fotos[m.clave] = u.fotos[m.clave] || []).push({ id: m.id, th: m.th, t: Date.now() })
      guardarUsr(u)
      await js("fotoGuardada(" + JSON.stringify({ clave: m.clave, id: m.id }) + ")")
    } catch (e) { await js("informeRes(" + JSON.stringify("No se pudo guardar la foto: " + e.message) + ")") }
  }
  function borrarFoto(m) {
    const u = leerUsr(); u.fotos = u.fotos || {}
    u.fotos[m.clave] = (u.fotos[m.clave] || []).filter(f => f.id !== m.id)
    if (!u.fotos[m.clave].length) delete u.fotos[m.clave]
    guardarUsr(u)
    try { const r = fm.joinPath(DIR_FOTOS, m.id + ".jpg"); if (fm.fileExists(r)) fm.remove(r) } catch (e) {}
  }
  // Imagen para compartir un paseo: mapa con la ruta y los datos debajo. Se guarda en Fotos.
  async function compartirPaseo(m) {
    try {
      await js("informeRes('Preparando la imagen…')")
      const mp = await mapaImg(m.rutas)
      const W = 1440, Hm = mp ? mp.h : 700, H = Hm + 260
      const dc = new DrawContext(); dc.size = new Size(W, H); dc.opaque = true; dc.respectScreenScale = false
      dc.setFillColor(new Color("#FFFFFF")); dc.fillRect(new Rect(0, 0, W, H))
      if (mp) dc.drawImageInRect(mp.img, new Rect(0, 0, W, Hm))
      dc.setFillColor(new Color(m.color || "#46D483")); dc.fillRect(new Rect(0, Hm, W, 10))
      dc.setTextColor(new Color("#111827")); dc.setFont(Font.boldSystemFont(64)); dc.setTextAlignedLeft()
      dc.drawTextInRect(m.titulo || "Paseo", new Rect(60, Hm + 40, W - 120, 80))
      dc.setTextColor(new Color("#4B5563")); dc.setFont(Font.systemFont(40))
      dc.drawTextInRect((m.lineas || []).join("   ·   "), new Rect(60, Hm + 130, W - 120, 56))
      dc.setTextColor(new Color("#9CA3AF")); dc.setFont(Font.systemFont(28))
      dc.drawTextInRect("🐾 Paseos de Choco y Moa", new Rect(60, Hm + 200, W - 120, 40))
      const img = dc.getImage()
      try { await Photo.save(img) } catch (e) {}
      const g = guardarArchivo(limpiarNombre(m.nombre, "Paseo.png"), (f, ruta) => f.writeImage(ruta, img))
      await js("informeRes(" + JSON.stringify("✅ Imagen guardada en Fotos (y en " + g.txt + "). Compártela desde Fotos por WhatsApp") + ")")
    } catch (e) { await js("informeRes(" + JSON.stringify("No se pudo hacer la imagen: " + e.message) + ")") }
  }
  async function guardarPdf(m) {
    const nombre = limpiarNombre(m.nombre, "Informe paseos.pdf")
    try {
      // Se recoge a trozos de 300 KB, y cada trozo se reintenta si falla
      const TROZO = 300000
      let b64 = ""
      await paso("Recogiendo el PDF…")
      for (let i = 0; i < (m.n || 0); i += TROZO) {
        let t = null
        for (let k = 0; k < 3 && typeof t !== "string"; k++) t = await js("window.PDF_B64?window.PDF_B64.substr(" + i + "," + TROZO + "):null")
        if (typeof t !== "string" || !t) throw new Error("no llegó entero, vuelve a probar")
        b64 += t
      }
      await js("window.PDF_B64=null;'ok'")
      const data = Data.fromBase64String(b64)
      if (!data) throw new Error("el PDF salió vacío")
      const g = guardarArchivo(nombre, (f, ruta) => f.write(ruta, data))
      if (m.semanal) { const u = leerUsr(); u.semanal = m.semanal; guardarUsr(u) }
      if (m.mensual) { const u = leerUsr(); u.mensual = m.mensual; guardarUsr(u); try { await avisar("pp_mes_" + m.mensual, "📄 Informe de " + m.mensual + " listo", "Guardado en Archivos › Scriptable › Informes paseos. Por si toca revisión en el veterinario.") } catch (e) {} }
      await paso("Guardado en " + g.txt + " con el nombre «" + nombre + "»", true)
      // Se abre para verlo (desde ahí también se puede compartir o imprimir)
      // Se abre sin esperar: si el iPhone no puede mostrarlo encima del panel, la app no se queda bloqueada
      try { QuickLook.present(g.ruta, false).catch(() => {}) } catch (e) {}
    } catch (e) { await paso("No se pudo guardar el PDF: " + e.message, false, true) }
  }

  // Luz y sonido del collar: las mismas órdenes que manda la app de Tractive
  async function comandoCollar(m) {
    const ruta = { led: "led_control", buzzer: "buzzer_control" }[m.cmd]
    if (!ruta) return
    const nombre = ((leerJSON(F_PERROS, {}).lista || []).find(p => p.id === m.id) || {}).nombre || "el collar"
    const que = m.cmd === "led" ? "la luz" : "el sonido"
    const seguro = async (ruta, tk) => { try { return await get(ruta, tk, true) } catch (e) { if (e.auth || e.limite) throw e; return null } }
    try {
      const tk = await login()
      let aviso = ""
      if (m.on) {
        // Antes de mandar la orden se mira si el collar puede recibirla: Tractive responde «OK» aunque el collar no se entere
        const d = await seguro("/tracker/" + m.id, tk)
        const h = await seguro("/device_hw_report/" + m.id, tk)
        const caps = d && Array.isArray(d.capabilities) ? d.capabilities.map(String) : null
        const re = m.cmd === "led" ? /LED|LIGHT/i : /BUZZ|SOUND/i
        let no = ""
        if (caps && caps.length && !caps.some(c => re.test(c))) no = "El collar de " + nombre + " no tiene " + que
        else if (d && d.state && /SHUTDOWN/.test(d.state)) no = "El collar de " + nombre + " está apagado"
        else if (h && h.power_saving_zone_id) no = nombre + " está en la zona de ahorro (wifi de casa): ahí " + que + " solo funciona por Bluetooth desde la app de Tractive"
        if (no) { await js("cmdRes(" + JSON.stringify([m.id, m.cmd, false, no]) + ")"); return }
        const min = h && h.time ? Math.round((Date.now() / 1000 - h.time) / 60) : null
        if (min != null && min > 15) aviso = "Orden enviada, pero el collar de " + nombre + " lleva " + min + " min sin conectar (puede estar en reposo, quieto o sin cobertura)"
      }
      const r = await get("/tracker/" + m.id + "/command/" + ruta + "/" + (m.on ? "on" : "off"), tk)
      const pendiente = r && (r.pending === true || /PENDING/i.test(String(r.state || r.status || "")))
      if (!aviso && pendiente) aviso = "Orden enviada · el collar de " + nombre + " la hará cuando se conecte"
      await js("cmdRes(" + JSON.stringify([m.id, m.cmd, true, aviso]) + ")")
    } catch (e) {
      if (e.limite) anotarLimite(e)
      if (e.auth) Keychain.remove(KC + "token")
      const txt = e.limite ? "Tractive pide esperar un poco" : (/40[04]/.test(e.message) ? "Este collar no admite esa orden" : "No se pudo: " + e.message)
      await js("cmdRes(" + JSON.stringify([m.id, m.cmd, false, txt]) + ")")
    }
  }

  // Tu ubicación del iPhone: SOLO para verte en el mapa respecto a los perros. No entra en ningún dato de los collares.
  let ultYo = null, ultDirectoEscrito = 0, ultDirectoLeido = 0
  let lugarYo = null
  async function tuUbicacion(precisa) {
    try {
      if (precisa) Location.setAccuracyToBest(); else Location.setAccuracyToTenMeters()
      const l = await Promise.race([Location.current(), esperar(precisa ? 8000 : 6000).then(() => { throw new Error("tiempo") })])
      if (l) ultYo = { lat: +l.latitude.toFixed(5), lon: +l.longitude.toFixed(5), t: Date.now() }
      if (abierto && hayPanel && l) await jsT("ponerYo(" + JSON.stringify({ lat: l.latitude, lon: l.longitude, prec: l.horizontalAccuracy, t: Date.now() }) + ")")
      // v53: nombre del sitio donde estás (para la pestaña Tiempo); se busca como mucho cada 10 min o si te has movido
      if (l && abierto && hayPanel && (!lugarYo || Date.now() - lugarYo.t > 600000 || distanciaKm([lugarYo.lat, lugarYo.lon], [l.latitude, l.longitude]) > 2)) {
        try { const g = await Promise.race([Location.reverseGeocode(l.latitude, l.longitude, "es_ES"), esperar(5000).then(() => null)]), q = g && g[0]; if (q) { lugarYo = { lat: l.latitude, lon: l.longitude, t: Date.now(), n: [q.locality || q.subLocality || q.name, q.administrativeArea].filter(Boolean).join(", ") } } } catch (e) {}
      }
      if (lugarYo && abierto && hayPanel) await jsT("typeof ponerYoLugar==='function'&&ponerYoLugar(" + JSON.stringify(lugarYo.n) + ")")
    } catch (e) { if (abierto && hayPanel) await jsT("yoError(" + JSON.stringify("No puedo ver dónde estás. Ajustes › Privacidad › Localización › Scriptable: «Al usar la app» y «Ubicación exacta».") + ")") }
  }

  // Estado de los collares y ubicación actual (cada 2 min con el panel abierto)
  let ultEstado = 0, estadoEnCurso = false
  // Pone nombre a los sitios donde se han quedado quietos (el iPhone busca qué hay en esa posición: un bar, una calle, un parque…)
  async function nombrarSitios() {
    const r = await js("typeof sitiosPendientes==='function'?sitiosPendientes():'[]'")
    let l = []; try { l = JSON.parse(r || "[]") } catch (e) {}
    if (!l.length) return
    const S = leerJSON(F_SITIOS, {}), nuevos = {}
    for (const k of l.slice(0, 6)) {
      if (S[k]) continue
      const [la, lo] = k.split(",").map(Number)
      try {
        const g = await Promise.race([Location.reverseGeocode(la, lo, "es_ES"), esperar(6000).then(() => null)])
        const p = g && g[0]
        if (!p) continue
        const sitio = (p.areasOfInterest && p.areasOfInterest[0]) || (p.name && !/^\d/.test(p.name) ? p.name : null) || [p.thoroughfare, p.subThoroughfare].filter(Boolean).join(" ")
        const zona = p.subLocality || p.locality || ""
        nuevos[k] = S[k] = [sitio, zona && zona !== sitio ? zona : ""].filter(Boolean).join(" · ") || "Sin nombre"
      } catch (e) {}
    }
    if (Object.keys(nuevos).length) { guardarJSON(F_SITIOS, S); if (abierto && hayPanel) await js("ponerSitios(" + JSON.stringify(nuevos) + ")") }
  }
  async function refrescarEstado() {
    if (estadoEnCurso || bloqueado() || vivo) return
    estadoEnCurso = true
    try {
      const tk = await login(), lista = await perrosCache(tk)
      const collares = await estadoCollares(tk, lista)
      let emp = []
      try { emp = (await revisarCollares(collares, lista)) || [] } catch (e) {}
      if (emp.length && !vivo && abierto && hayPanel) await js("typeof ofrecerPaseo==='function'&&ofrecerPaseo(" + JSON.stringify(emp) + ")")
      if (abierto && hayPanel) await js("ponerAhora(" + JSON.stringify({ t: Date.now(), collares }) + ")")
      if (abierto && hayPanel) await js("ponerTiempo(" + JSON.stringify(leerJSON(F_TIEMPO, null)) + ")")
    } catch (e) { if (e.limite) anotarLimite(e); if (e.auth) Keychain.remove(KC + "token") }
    await tuUbicacion(false)
    try { await nombrarSitios() } catch (e) {}
    ultEstado = Date.now(); estadoEnCurso = false
  }

  // Paseo en directo: activa el seguimiento en vivo de Tractive y manda distancia y velocidad cada ~12 s
  let seguirP = null, ultSeguir = 0, seguirEnCurso = false
  async function seguirTick() {
    if (!seguirP || seguirEnCurso) return
    seguirEnCurso = true
    try {
      const tk = await login(), lista = await perrosCache(tk), p = lista.find(q => q.id === seguirP.id)
      if (p && Date.now() - seguirP.live > 240000) { seguirP.live = Date.now(); vivoComando(tk, [p], true).catch(() => {}) }
      const q = p ? await get("/device_pos_report/" + p.id, tk, true) : null
      // Si te fuiste a Google Maps (u otra) y el perro se ha movido más de 200 m de donde te lleva, aviso para recalcular
      if (q && Array.isArray(q.latlong) && seguirP.dest && Date.now() - seguirP.avisado > 180000) {
        const d = distanciaKm(seguirP.dest, q.latlong) * 1000
        if (d > 200) {
          seguirP.avisado = Date.now()
          const la = q.latlong[0].toFixed(6), lo = q.latlong[1].toFixed(6)
          const url = seguirP.app === "apple" ? "maps://?daddr=" + la + "," + lo + "&dirflg=d" : seguirP.app === "waze" ? "waze://?ll=" + la + "," + lo + "&navigate=yes" : seguirP.app === "pie" ? "maps://?daddr=" + la + "," + lo + "&dirflg=w" : "comgooglemaps://?daddr=" + la + "," + lo + "&directionsmode=driving"
          try { const n = new Notification(); n.identifier = "pp_seguir"; n.title = "🐾 " + seguirP.nom + " se ha movido " + Math.round(d / 10) * 10 + " m"; n.body = "Toca para recalcular la ruta hasta donde está ahora"; n.sound = "default"; n.openURL = url; await n.schedule() } catch (e) {}
          if (abierto) await Promise.race([js("typeof seguirMovido==='function'&&seguirMovido(" + Math.round(d) + ")"), esperar(3000)])
        }
      }
      if (q && Array.isArray(q.latlong) && abierto) await Promise.race([js("typeof ponerSeguir==='function'&&ponerSeguir(" + JSON.stringify({ id: p.id, lat: q.latlong[0], lon: q.latlong[1], t: q.time, prec: q.pos_uncertainty }) + ")"), esperar(3000)])
      if (!ubicEnCurso) { ubicEnCurso = true; tuUbicacion(true).catch(() => {}).then(() => { ubicEnCurso = false }) }
    } catch (e) { if (e.limite) { ultSeguir = Date.now() + 25000; if (abierto) await js("typeof seguirAviso==='function'&&seguirAviso('Tractive pide ir más despacio: espero unos segundos')") } if (e.auth) Keychain.remove(KC + "token") }
    finally { seguirEnCurso = false }
  }
  let vivo = null, ultVivo = 0, ultRapido = 0, vivoEnCurso = false, pausaVivo = 0, fallosVivo = 0, ubicEnCurso = false
  const puedeVivo = () => vivo && !vivoEnCurso && Date.now() >= pausaVivo
  // Diagnóstico del directo: lo que va pasando, para verlo en el panel
  const diagV = { pos: {}, n: {}, err: "", tDatos: 0, tPos: 0 }
  async function mandarDiag() { if (abierto && vivo) await js("vivoDiag(" + JSON.stringify(Object.assign({}, diagV, { pausa: pausaVivo > Date.now() ? pausaVivo : 0, bloqueo: bloqueado() })) + ")") }
  // Tras un 429 se espera cada vez más (30 s, 1, 2, 4 y hasta 5 min): si se reintenta siempre a los 30 s, Tractive no levanta nunca el bloqueo
  async function limiteVivo(e) {
    fallosVivo++
    const ms = Math.min(300000, 30000 * Math.pow(2, Math.min(fallosVivo, 5) - 1))
    pausaVivo = Date.now() + Math.max(ms, (e.espera || 0) * 1000)
    if (vivo) vivo.liveOn = 0 // al acabar la espera se vuelve a pedir el modo en vivo a los collares
    if (abierto) await js("vivoAviso(" + JSON.stringify("⏳ Tractive pide ir más despacio · vuelvo a probar a las " + horaCorta(pausaVivo) + " (intento " + fallosVivo + ")") + ")")
  }
  // Cada ~4 s: solo la última posición de cada collar, para ir dibujando el recorrido como un GPS
  async function rapidoVivo() {
    if (!puedeVivo()) return
    vivoEnCurso = true
    try {
      const tk = await login(), lista = await perrosCache(tk), out = []
      // Los dos collares a la vez (antes uno detrás de otro)
      const qs = await Promise.all(lista.map(p => get("/device_pos_report/" + p.id, tk, true).catch(e => { if (e.auth || e.limite) throw e; diagV.err = "Posición de " + p.nombre + ": " + e.message; return null })))
      for (let ip = 0; ip < lista.length; ip++) {
        const p = lista[ip], q = qs[ip]
        if (!q || !Array.isArray(q.latlong) || !q.time) continue
        if (!diagV.pos[p.id] || q.time > diagV.pos[p.id]) { diagV.pos[p.id] = q.time; diagV.n[p.id] = (diagV.n[p.id] || 0) + 1 }
        const r = (vivo.rastro[p.id] = vivo.rastro[p.id] || [])
        if (q.time * 1000 >= vivo.inicio - 30000 && (!r.length || q.time > r[r.length - 1].time)) r.push({ time: q.time, latlong: q.latlong, pos_uncertainty: q.pos_uncertainty, sensor_used: q.sensor_used || null, alt: altDe(q) })
        out.push({ id: p.id, lat: q.latlong[0], lon: q.latlong[1], t: q.time, prec: q.pos_uncertainty, sensor: q.sensor_used || null, alt: altDe(q), rumbo: typeof q.course === "number" && q.course >= 0 ? q.course : null })
      }
      if (abierto && out.length) await js("ponerPos(" + JSON.stringify(out) + ")")
      diagV.tPos = Date.now(); fallosVivo = 0
      // Si los collares llevan 90 s sin mandar posiciones nuevas, se les vuelve a pedir el modo en vivo
      // (antes solo una vez al principio; si se les caía a mitad del paseo, ya no se recuperaba)
      for (const o of out) vivo.ultNueva = Math.max(vivo.ultNueva || 0, o.t * 1000)
      const silencio = Date.now() - Math.max(vivo.ultNueva || 0, vivo.inicio)
      if (silencio > 90000 && Date.now() - (vivo.ultReintento || 0) > 90000) {
        vivo.ultReintento = Date.now(); vivo.liveOn = 0; vivo.reintentos = (vivo.reintentos || 0) + 1
        diagV.err = "Sin posiciones nuevas desde hace " + Math.round(silencio / 60000) + " min: vuelvo a pedir el modo en vivo (" + vivo.reintentos + ")"
        traza("Directo: " + diagV.err)
      }
    } catch (e) {
      diagV.err = e.limite ? "Tractive pide ir más despacio" : e.auth ? "Sesión caducada, vuelvo a entrar" : e.message
      anotarError("Directo · posiciones", e)
      if (e.limite) await limiteVivo(e)
      if (e.auth) Keychain.remove(KC + "token")
    } finally { ultRapido = Date.now(); vivoEnCurso = false; try { await mandarDiag() } catch (e) {} }
  }
  async function tickVivo(final) {
    if (!vivo || vivoEnCurso || (!final && !puedeVivo())) return
    if (!final && !vivo.luz) luzAuto().catch(() => {})
    vivoEnCurso = true
    // Tractive apaga el modo en vivo pasado un rato: se le vuelve a pedir cada 4 min mientras dure el paseo
    if (Date.now() - (vivo.liveOn || 0) > 240000) {
      try {
        const tk = await login(); const ev = await vivoComando(tk, await perrosCache(tk), true); if (abierto) await js("vivoEstado(" + JSON.stringify(ev) + ")")
        vivo.liveOn = Date.now()
      } catch (e) {
        if (e.limite) { await limiteVivo(e); vivoEnCurso = false; return }
        vivo.liveOn = Date.now()
      }
    }
    if (!ubicEnCurso && Date.now() - (vivo.ultUbic || 0) > 10000) { vivo.ultUbic = Date.now(); ubicEnCurso = true; tuUbicacion(true).catch(() => {}).then(() => { ubicEnCurso = false }) } // en paralelo: antes cada recogida esperaba hasta 8 s al GPS del móvil
    try {
      const tk = await login(), lista = await perrosCache(tk)
      const pedir = final || Date.now() - (vivo.ultPedido || 0) > 20000
      const d = await vivoDatos(tk, lista, vivo.inicio, vivo.rastro, !pedir)
      if (pedir) vivo.ultPedido = Date.now()
      vivo.ultD = d
      if (abierto) await js("ponerVivo(" + JSON.stringify({ perros: d }) + ")")
      if (Date.now() - ultDirectoEscrito > 25000) {
        ultDirectoEscrito = Date.now()
        const u0 = leerUsr(), nomP = p => p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase()
        escribirDirecto({ por: u0.yoNombre || "Alguien", inicio: vivo.inicio, t: Date.now(), yo: ultYo, perros: d.map(x => { const p = lista.find(q => q.id === x.id); return { n: p ? nomP(p) : "", km: +(x.km || 0).toFixed(2), lat: x.ultimo ? x.ultimo.lat : null, lon: x.ultimo ? x.ultimo.lon : null } }) })
      }
      diagV.tDatos = Date.now(); fallosVivo = 0
    } catch (e) {
      diagV.err = e.limite ? "Tractive pide ir más despacio" : e.auth ? "Sesión caducada, vuelvo a entrar" : "Recorrido: " + e.message
      anotarError("Directo · recorrido", e)
      if (e.limite) await limiteVivo(e)
      if (e.auth) Keychain.remove(KC + "token")
    } finally { ultVivo = Date.now(); vivoEnCurso = false; try { await mandarDiag() } catch (e) {} }
  }
  // Si es de noche (desde 10 min antes de la puesta de sol) y estáis en directo, se encienden las luces de los collares
  async function luzAuto() {
    const u = leerUsr()
    if (u.avisos.luzAuto === false || !vivo || vivo.luz) return
    if (!esDeNoche()) return
    vivo.luz = true
    const tk = await login(), lista = await perrosCache(tk)
    let ok = 0
    await Promise.all(lista.map(async p => { try { await get("/tracker/" + p.id + "/command/led_control/on", tk, true); ok++ } catch (e) {} }))
    if (ok) await js("typeof luzAutoOn==='function'&&luzAutoOn()")
    else vivo.luz = false // si no se pudo, se vuelve a intentar en la siguiente recogida
  }
  let cadenaVivo = Promise.resolve()
  async function cambiarVivo(on, inicio) {
    if (!on) escribirDirecto({ fin: true, t: Date.now() })
    // Al terminar, lo primero es borrar la marca de «paseo en marcha»: si no, al cerrar la app antes de que
    // acabe de recoger los últimos datos (o si Tractive da error), la próxima vez el paseo se reanudaba solo
    if (!on) { try { if (fm.fileExists(F_VIVO)) fm.remove(F_VIVO) } catch (e) {} }
    try {
      if (on && !vivo) { vivo = { inicio: inicio || Date.now(), rastro: {}, liveOn: Date.now() }; VIVO_ON = true; ultRapido = 0; ultVivo = Date.now() - 10000 }
      const tk = await login(), lista = await perrosCache(tk)
      if (on) {
        if (!inicio || Date.now() - inicio < 120000) { try { const u0 = leerUsr(); if (u0.yoNombre) sincCompartido([{ t: Date.now(), por: u0.yoNombre, txt: u0.yoNombre + " ha empezado un paseo con " + lista.map(p => p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase()).join(" y "), det: "Está en directo ahora mismo" }]).catch(() => {}) } catch (e) {} }
        if (!vivo) vivo = { inicio: inicio || Date.now(), rastro: {}, liveOn: Date.now() }
        VIVO_ON = true; guardarJSON(F_VIVO, { inicio: vivo.inicio }); ultVivo = 0; ultRapido = 0; const ev = await vivoComando(tk, lista, true); await js("vivoEstado(" + JSON.stringify(ev) + ")")
        traza("Directo encendido")
        luzAuto().catch(e => anotarError("Luces", e)) }
      else if (vivo) { while (vivoEnCurso) await esperar(200); await tickVivo(true);
        try {
          const u0 = leerUsr(), ini = vivo.inicio, res = (vivo.ultD || []).map(x => { const p = lista.find(q => q.id === x.id); return p ? p.nombre.charAt(0) + p.nombre.slice(1).toLowerCase() + " " + x.km.toFixed(1).replace(".", ",") + " km" : null }).filter(Boolean)
          if (u0.yoNombre) {
            u0.sesiones = (u0.sesiones || []).concat([{ por: u0.yoNombre, ini: Math.round(ini / 1000), fin: Math.round(Date.now() / 1000) }]).slice(-300)
            u0._t = u0._t || {}; u0._t.sesiones = Date.now(); guardarUsr(u0)
            await sincCompartido([{ t: Date.now(), por: u0.yoNombre, txt: u0.yoNombre + " ha terminado el paseo", det: res.join(" · ") || "Paseo terminado" }])
            await js("ponerUsr(" + JSON.stringify(leerUsr()).replace(/</g, "\u003c") + ")")
          }
        } catch (e) {} if (vivo.luz) { await Promise.all(lista.map(p => get("/tracker/" + p.id + "/command/led_control/off", tk, true).catch(() => {}))) } vivo = null; VIVO_ON = false; pausaVivo = 0; fallosVivo = 0; try { if (fm.fileExists(F_VIVO)) fm.remove(F_VIVO) } catch (e) {} await vivoComando(tk, lista, false)
        if (recargaPendiente && guardado && abierto && modo === "archivo") { recargaPendiente = false; try { escribirDatosPanel(guardado); await js("recargarDatos()") } catch (e) {} }
        if (abierto) esperar(5000).then(() => { if (abierto && !vivo) sincronizar(true) }) }
    } catch (e) {
      diagV.err = "Al empezar: " + e.message
      if (!on) { // aunque falle algo al cerrar, el paseo queda terminado y se deja de preguntar a Tractive
        vivo = null; VIVO_ON = false; pausaVivo = 0; fallosVivo = 0
        try { if (fm.fileExists(F_VIVO)) fm.remove(F_VIVO) } catch (x) {}
        return
      }
      if (on && vivo) { vivo.liveOn = 0; try { guardarJSON(F_VIVO, { inicio: vivo.inicio }) } catch (x) {} } // se vuelve a pedir el modo en vivo de verdad, no se queda esperando
      if (e.limite) await limiteVivo(e)
      else { pausaVivo = Date.now() + 20000; await js("vivoAviso(" + JSON.stringify("No se pudo hablar con Tractive: " + e.message + " · lo reintento en 20 s") + ")") }
    }
  }

  // La actualización empieza un momento después, para que el panel se pueda tocar enseguida
  if (hayPanel) esperar(1500).then(() => { if (abierto) sincronizar(false) })
  else sincronizar(false)
  // Por detrás, sin hacer esperar: si en GitHub hay versión nueva se baja y se usa la próxima vez que abras la app
  // v61: la descarga empezó al abrir (ACT_P); aquí solo se avisa cuando termina
  if (ACT_P) ACT_P.then(v => { traza("Actualización: " + (v ? "bajada la versión " + v : "ya está al día")); if (v && abierto && hayPanel) { js("toast(" + JSON.stringify("⬇️ Versión " + v + " descargada: se usará la próxima vez que abras la app") + ")"); js("typeof verNueva==='function'&&verNueva(" + JSON.stringify(v) + ")") } }).catch(() => {})
  let reanudado = false
  let ultLatido = 0, ultPulso = Date.now(), fallosPulso = 0, recargando = false
  // v51: si sales a la pantalla de inicio sin cerrar con la X (y sin paseo en directo), al minuto la app se cierra sola:
  // así Scriptable termina y no se queda su símbolo girando arriba en la isla
  let tOculta = 0, ultOculta = 0, cierreFondo = false
  // Cuando la app se queda por detrás (vas a otra app o bloqueas el móvil), iOS a veces descarga la pantalla
  // para ahorrar memoria: al volver se veía todo en negro y no respondía. Ahora se comprueba cada 5 s y,
  // si no contesta dos veces seguidas, se vuelve a cargar sola con lo guardado (y el directo sigue donde iba).
  async function pulsoPantalla() {
    if (recargando || !abierto || !hayPanel || Date.now() - ultPulso < 5000) return
    ultPulso = Date.now()
    const r = await Promise.race([js("'vivo'"), esperar(4000).then(() => "tiempo")])
    if (r === "vivo") { fallosPulso = 0; return }
    if (++fallosPulso < 2 || !abierto) return
    recargando = true; fallosPulso = 0
    traza("La pantalla no responde (" + r + "): se vuelve a cargar sola")
    try {
      modo = await cargarPanel(wv, guardado, libsLocales() || libs, BASE)
      traza("Pantalla recargada (" + modo + ")")
      if (vivo && abierto) await js("typeof irTab==='function'&&irTab('directo');typeof reanudarVivo==='function'&&reanudarVivo(" + vivo.inicio + ")")
    } catch (e) { traza("Fallo al recargar la pantalla: " + e.message) }
    ultPulso = Date.now(); recargando = false
  }
  while (abierto) {
    await esperar(800)
    if (Date.now() - ultLatido > 2000) {
      ultLatido = Date.now()
      const x = leerJSON(F_INST, null)
      if (x && x.id !== INSTANCIA) {
        // Se ha abierto la app otra vez: esta se aparta para no dejar la pantalla en negro
        console.log("Hay una apertura nueva de la app: esta se cierra") // (no se escribe en el registro para no pisar el de la nueva)
        x.cerrada = INSTANCIA; guardarJSON(F_INST, x)
        abierto = false; PANEL_CERRADO = true; CANCELADO = true
        Script.complete()
        return
      }
      guardarJSON(F_INST, { id: INSTANCIA, t: Date.now() })
    }
    if (!abierto || !hayPanel) continue
    // v66: «Ir a por él» sigue preguntando aunque estés en Google Maps (mientras el iPhone deje a Scriptable funcionar por detrás)
    if (seguirP && !vivo && Date.now() - ultSeguir > (tOculta ? 10000 : 5000)) { ultSeguir = Date.now(); seguirTick() }
    if (vivo || VIVO_ON || seguirP) tOculta = 0
    else if (Date.now() - ultOculta > 3000) {
      ultOculta = Date.now()
      const oc = await Promise.race([js("document.hidden?'1':'0'"), esperar(3000).then(() => "?")])
      if (!abierto) break
      if (oc === "0") tOculta = 0
      else {
        if (!tOculta) tOculta = Date.now()
        if (Date.now() - tOculta > 60000) { traza("Un minuto en segundo plano: la app se cierra sola"); cierreFondo = true; abierto = false; PANEL_CERRADO = true; break }
        if (oc === "1") continue // oculta de verdad: no se comprueba la pantalla (si no, se recargaba sin motivo)
      }
    }
    await pulsoPantalla()
    if (!abierto || recargando) continue
    // Si cerraste la app con un paseo en directo sin terminar, sigue el mismo paseo (los datos están en Tractive)
    if (!reanudado) {
      reanudado = true
      const v = leerJSON(F_VIVO, null)
      if (v && v.inicio && Date.now() - v.inicio < 3 * 3600000) { traza("Hay un paseo a medias: se pregunta si seguirlo"); await js("typeof ofrecerReanudar==='function'?ofrecerReanudar(" + v.inicio + "):reanudarVivo(" + v.inicio + ")") }
      else if (v) { try { fm.remove(F_VIVO) } catch (e) {} }
    }
    try { await Promise.race([atender(), cerrado]) } catch (e) { anotarError("Panel ↔ app", e) }
    if (!abierto) break
    if (Date.now() - ultEstado > 120000) refrescarEstado()
    if (!vivo && Date.now() - ultDirectoLeido > 60000) { ultDirectoLeido = Date.now(); leerDirectoOtro().then(o => js("typeof ponerDirectoOtro==='function'&&ponerDirectoOtro(" + JSON.stringify(o) + ")")).catch(() => {}) }
    // Con la app abierta, en cuanto acaba la espera de Tractive (o pasan 5 min) vuelve a actualizar sola, sin tocar ↻
    if (!vivo && !sincronizando && Date.now() - ultIntentoSync > 60000 && !bloqueado() && (!guardado || Date.now() - guardado.generado > AJUSTES.minutosEntreSync * 60000)) { ultIntentoSync = Date.now(); sincronizar(false) }
    // Directo: posición de cada collar cada 8 s y km/velocidad del recorrido cada 20 s (los dos collares a la vez)
    // Los 3 primeros minutos del directo, el recorrido se recoge cada 12 s (luego cada 20 s): empieza a contar antes
    // v54: los km se recalculan cada 6 s con lo recogido (a Tractive se le pide el recorrido cada 20 s), y la posición
    // de cada collar se pide cada 5 s los 3 primeros minutos (luego cada 7 s): empieza a contar mucho antes
    if (vivo && Date.now() - ultVivo > 6000) tickVivo()
    else if (vivo && Date.now() - ultRapido > (Date.now() - vivo.inicio < 180000 ? 5000 : 7000)) rapidoVivo()
  }
  // Al cerrar con el directo puesto se avisa a Tractive, pero como mucho 6 s: si no, el script se quedaba colgado por detrás
  if (vivo) { try { await Promise.race([(async () => { const tk = await login(); await vivoComando(tk, await perrosCache(tk), false) })(), esperar(6000)]) } catch (e) {} }
  // Al cerrar el panel se corta todo lo pendiente: lo ya calculado queda guardado y lo demás se termina la próxima vez
  CANCELADO = true
  try { const x = leerJSON(F_INST, null); if (x && x.id === INSTANCIA) { x.t = 0; x.cerrada = INSTANCIA; guardarJSON(F_INST, x) } } catch (e) {}
  // v61: si se estaba bajando una versión nueva, se espera a que termine (como mucho 40 s) antes de cerrar del todo
  if (ACT_P) { try { await Promise.race([ACT_P, esperar(40000)]) } catch (e) {} }
  if (cierreFondo) { try { const s = leerJSON(F_SYNC, {}) || {}; s.rapidos = 0; s.arrancando = 0; guardarJSON(F_SYNC, s) } catch (e) {} Script.complete(); return }
  await cerrado
}

try {
  await principal()
} catch (e) {
  if (config.runsInWidget) Script.setWidget(widget(null, e.message))
  else if (!config.runsInApp || /^(hoy|\d+)$/.test(String(args.shortcutParameter || "").trim().toLowerCase())) Script.setShortcutOutput("Error: " + (e.limite ? mensajeLimite(e) : e.message))
  else {
    const a = new Alert()
    a.title = "Error"
    a.message = e.limite ? mensajeLimite(e) : e.message
    a.addAction("OK")
    await a.presentAlert()
  }
}
Script.complete()

