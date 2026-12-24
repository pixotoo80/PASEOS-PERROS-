// Prueba de la copia en iCloud y de qué se sube a Strava, con todo simulado (datos inventados). Uso: node tests/copia-strava.mjs [script.js]
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const guion = path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'PASEOS-PERROS.js'))
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any, apply: () => any, construct: () => any })
const disco = (raiz, falla) => { const F = {}, M = {}; let reloj = 1; return { F, falla, documentsDirectory: () => raiz, libraryDirectory: () => raiz, joinPath: (a, b) => a + '/' + b, fileExists: f => f in F || Object.keys(F).some(k => k.startsWith(f + '/')), readString: f => { if (!(f in F)) throw new Error('no existe ' + f); return F[f] }, writeString(f, v) { if (this.falla) throw new Error('sin sitio en iCloud'); F[f] = v; M[f] = reloj++ }, isDirectory: () => true, createDirectory() {}, isFileDownloaded: () => true, isFileStoredIniCloud: () => false, listContents: d => [...new Set(Object.keys(F).filter(k => k.startsWith(d + '/')).map(k => k.slice(d.length + 1).split('/')[0]))], fileSize: f => (F[f] || '').length, modificationDate: f => new Date(M[f] || 0), remove: f => { delete F[f] }, bookmarkExists: () => false, downloadFileFromiCloud: async () => {}, read: f => F[f], write: (f, v) => { F[f] = v } } }
const L = disco('/l'), C = disco('/c')
globalThis.FileManager = { local: () => L, iCloud: () => C }
globalThis.Timer = { schedule: (ms, r, f) => setTimeout(f, 0) }
const KC = {}; globalThis.Keychain = { contains: k => k in KC, get: k => KC[k], set: (k, v) => { KC[k] = v }, remove: k => { delete KC[k] } }
for (const k of ['Device', 'Alert', 'Script', 'Speech', 'Safari', 'ListWidget', 'Color', 'Font', 'Image', 'DrawContext', 'Size', 'Point', 'Rect', 'QuickLook', 'Pasteboard', 'WebView', 'Location', 'config', 'args', 'Notification', 'DateFormatter', 'LinearGradient']) globalThis[k] = any
globalThis.Data = { fromString: s => s }
const subidas = []
globalThis.Request = class { constructor(u) { this.url = u; this.c = {} } addParameterToMultipart(k, v) { this.c[k] = v } addFileDataToMultipart(d) { this.gpx = d } async loadString() { throw new Error('sin red') } async loadJSON() { this.response = { statusCode: 200, headers: {} }; if (/api\/v3\/uploads$/.test(this.url)) { subidas.push(this); return { id: 100 + subidas.length } } if (/uploads\/77$/.test(this.url)) return { id: 77, activity_id: 7777 }; return {} } }
const D = '/l/tractive_km/'
L.writeString(D + 'usuario.json', JSON.stringify({ cartilla: { a: { peso: [{ v: 9 }] } } }))
for (const f of ['ultimo', 'correcciones', 'lugares', 'salud', 'sitios']) L.writeString(D + f + '.json', f === 'correcciones' || f === 'lugares' ? '[]' : '{}')
for (let i = 0; i < 400; i++) L.writeString(D + (i % 2 ? 'a' : 'b') + (i % 4 < 2 ? '_s_' : '_a_') + '20' + (10 + i % 15) + '-01-' + String(1 + i % 28).padStart(2, '0') + '.json', '[]')
const nSem = L.listContents('/l/tractive_km').length
let src = fs.readFileSync(guion, 'utf8'); const i = src.lastIndexOf('try {\n  await principal()'); if (i < 0) throw new Error('no encuentro principal()')
src = src.slice(0, i) + '\nglobalThis.T = { espejoICloud, leerUsr, guardarUsr, stravaSubir, textoCopia: null, DIR, copia: typeof copiaPanel === "function" ? copiaPanel : () => { const u = leerUsr(); return { ok: u.copiaOk || 0, faltan: 0, err: "" } } }\n'
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pp-cs-')), 's.mjs'); fs.writeFileSync(tmp, src)
const log = console.log; console.log = () => {}
await import(tmp); const T = globalThis.T; let mal = 0
const mira = (t, ok, x) => { if (!ok) mal++; log((ok ? '✅ ' : '❌ ') + t + (x != null ? ' · ' + x : '')) }
// --- copia
const viejo = T.leerUsr(); await T.espejoICloud()
mira('copia: tras una pasada hay copia', T.copia().ok > 0, nSem + ' archivos')
mira('copia: la cartilla está en iCloud', !!C.F['/c/Copia paseos/usuario.json'] && /peso/.test(C.F['/c/Copia paseos/usuario.json']))
T.guardarUsr(viejo); mira('copia: no se olvida si otra tarea guarda ajustes viejos', T.copia().ok > 0)
for (let k = 0; k < 9; k++) await T.espejoICloud()
mira('copia: todo el historial arriba', C.listContents('/c/Copia paseos').filter(a => /_(s|a)_/.test(a)).length === L.listContents('/l/tractive_km').filter(a => /_(s|a)_/.test(a)).length)
C.falla = true; try { await T.espejoICloud({ forzar: true }) } catch (e) {} ; mira('copia: si iCloud falla, se dice', /sin sitio/.test(T.copia().err)); C.falla = false
await T.espejoICloud(); mira('copia: se recupera sola', !T.copia().err)
// v164: al acabar la copia se repinta Hoy con el día que se está viendo, no con todo el historial
{ const todo = fs.readFileSync(guion, 'utf8'), fn = n => { const i = todo.indexOf('function ' + n + '('); let j = todo.indexOf('{', i), d = 0; for (;; j++) { if (todo[j] === '{') d++; if (todo[j] === '}' && !--d) break } return todo.slice(i, j + 1) }
  const i = todo.indexOf('window.ponerCopia = '), linea = todo.slice(i, todo.indexOf('\n', i))
  const r = new Function(`var window = {}, D = {}, S = { tipo: 'dia', off: 0 }, TAB = 'hoy', visto = null, HOY = new Date(2026, 11, 24), PRIMERO = new Date(2024, 0, 1);
    function pintarCopiaLin() {} function pintarPerrosDia(r) { visto = r; } function iso(d) { return d.toDateString(); } function sumarDias(d, n) { var x = new Date(d); x.setDate(x.getDate() + n); return x; } function lunes(d) { return d; }
    ${fn('rango')}\n${linea}\nwindow.ponerCopia({}); return visto.dias.length`)()
  mira('copia: al acabar repinta solo el día de hoy', r === 1, r + ' días') }
// --- strava
const h = Math.floor(Date.now() / 1000) - 30 * 3600;
const P = (perro, m0, min, kmh, o) => { const ini = h + m0 * 60, fin = ini + min * 60, ruta = []; const n = Math.round(min * 6); for (let j = 0; j <= n; j++) ruta.push([10 + (perro === 'b' ? 0.0001 : 0) + m0 * 0.01 + kmh * (j * 10 / 3600) / 111.195, 10]); return Object.assign({ perro, inicio: ini, fin, km: kmh * min / 60, mov: min * 60, velMedia: kmh, velMax: kmh * 1.3, estado: 'ok', n, kmNo: 0, ruta, dia: '2026-01-01' }, o) }
const caso = async (t, paseos, espera, st) => {
  subidas.length = 0; L.writeString(D + 'strava.json', JSON.stringify(st || {})); const k = fs.readFileSync(guion, 'utf8').match(/const KC = "([^"]+)"/)[1] + 'strava'
  KC[k] = JSON.stringify({ id: '1', refresh: 'r', access: 'a', expira: Date.now() / 1000 + 9999, desde: 0 })
  await T.stravaSubir({ perros: [{ id: 'a', nombre: 'UNO' }, { id: 'b', nombre: 'DOS' }], paseos }, 9)
  mira('strava: ' + t, subidas.length === espera, subidas.length + ' subidos, tocaban ' + espera); return JSON.parse(L.F[D + 'strava.json'])
}
await caso('paseo normal de los dos juntos', [P('a', 0, 40, 5), P('b', 0, 40, 5)], 1)
await caso('detrás de la furgoneta (16 km/h, 1 h)', [P('a', 0, 60, 16, { kmNo: 1.6 }), P('b', 0, 60, 15, { kmNo: 1.5 })], 0)
await caso('viaje marcado coche', [P('a', 0, 20, 50, { estado: 'coche' })], 0)
await caso('un perro «ok» y el otro en coche a la vez', [P('a', 0, 20, 10), P('b', 0, 20, 10, { estado: 'coche' })], 0)
await caso('trozo de atasco entre dos viajes', [P('a', 0, 10, 50, { estado: 'coche' }), P('a', 10, 5, 8), P('a', 15, 10, 50, { estado: 'coche' })], 0)
await caso('llegar en coche, pasear 40 min y volver', [P('a', 0, 10, 50, { estado: 'coche' }), P('a', 10, 40, 5), P('a', 50, 10, 50, { estado: 'coche' })], 1)
mira('strava: sin puntos del viaje', !!subidas[0] && (subidas[0].gpx.match(/<trkpt/g) || []).length <= 241)
await caso('en bici a 18 km/h', [P('a', 0, 40, 18, { bici: 1 })], 1)
await caso('recién terminado (30 min): espera', [Object.assign(P('a', 0, 40, 5), { inicio: Date.now() / 1000 - 4200, fin: Date.now() / 1000 - 1800 })], 0)
await caso('ya subido y recalculado en trozos: no se repite', [P('a', 5, 20, 5), P('a', 26, 14, 5)], 0, { subidos: { x: -1 }, rangos: [['a', h, h + 2400]] })
const x = P('a', 0, 60, 16, { kmNo: 1.6 }), st = await caso('lo subido que era coche sale en la lista', [x], 0, { subidos: { ['a|' + x.inicio]: 77 } })
mira('strava: lista con su enlace', (st.malos || []).length === 1 && st.malos[0].act === 7777)
process.exit(mal ? 1 : 0)
