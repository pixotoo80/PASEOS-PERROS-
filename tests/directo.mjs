// Prueba del paseo en directo con reloj, pantalla y Tractive simulados (posiciones inventadas). Uso: node tests/directo.mjs [script.js]
// Comprueba que los km siguen contando con el móvil bloqueado, tras un corte (429) y tras dormirse la app, sin cerrarla y abrirla.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const yo = new URL(import.meta.url).pathname
const CASOS = ['normal', 'bloqueado', 'corte', 'dormida', 'cortefinal', 'finrecarga', 'rafaga', 'cupo', 'solovivo', 'aprende', 'aprende2', 'reabrir', 'arranque', 'retomar', 'luces', 'luzfuera', 'botones']
if (!process.env.CASO) {
  const guion = path.resolve(process.argv[2] || path.join(path.dirname(yo), '..', 'PASEOS-PERROS.js')); let mal = 0
  for (const c of CASOS) { let t; try { t = execFileSync(process.execPath, [yo], { env: { ...process.env, CASO: c, GUION: guion }, timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() } catch (e) { t = 'MAL ' + String(e.stdout || '').slice(-300) + String(e.stderr || e.message).slice(0, 500) } if (!/^OK/.test(t)) mal++; console.log(c.padEnd(11) + t) }
  process.exit(mal ? 1 : 0)
}
const CASO = process.env.CASO, MIN = 60000
const RD = Date; let now = new RD(2026, 5, 10, /^luces$/.test(process.env.CASO) ? 23 : 12, 0, 0).getTime(); const T0 = now
globalThis.Date = class extends RD { constructor(...a) { if (a.length) super(...a); else super(now) } static now() { return now } }
const q = []; let nq = 0
const poner = (ms, f) => { const o = { t: now + ms, n: nq++, f }; q.push(o); return o }
globalThis.Timer = { schedule: (ms, r, f) => { const o = poner(ms, f); o.invalidate = () => { o.f = () => {} }; return o } }
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any, apply: () => any, construct: () => any })
const F = {}
const fm = { documentsDirectory: () => '/d', libraryDirectory: () => '/d', joinPath: (a, b) => a + '/' + b, fileExists: f => f in F, readString: f => F[f], writeString: (f, v) => { F[f] = v }, isDirectory: () => true, createDirectory: () => {}, isFileStoredIniCloud: () => false, isFileDownloaded: () => true, listContents: () => [], fileSize: f => (F[f] || '').length, remove: f => { delete F[f] }, downloadFileFromiCloud: async () => {}, modificationDate: () => new Date(), creationDate: () => new Date(), copy: () => {}, move: () => {} }
globalThis.FileManager = { local: () => fm, iCloud: () => fm }
const KC = {}; globalThis.Keychain = { contains: k => /token$/.test(k) || /email$|clave$/.test(k) && !/claude|gh/i.test(k) || k in KC, get: k => /token$/.test(k) ? JSON.stringify({ user_id: 'u', access_token: 'x', expires_at: T0 / 1000 + 1e6 }) : 'x', set: () => {}, remove: () => {} }
for (const k of ['Device', 'Alert', 'Script', 'Speech', 'Safari', 'ListWidget', 'Color', 'Font', 'Image', 'DrawContext', 'Size', 'Point', 'Rect', 'QuickLook', 'Pasteboard', 'ShareSheet', 'Calendar', 'CalendarEvent', 'Reminder', 'Data', 'LinearGradient', 'DateFormatter']) globalThis[k] = any
globalThis.Notification = class { async schedule() {} static async allPending() { return [] } static async removePending() {} static async removeDelivered() {} static async allDelivered() { return [] } }
globalThis.config = { runsInApp: true }; globalThis.args = { queryParameters: {} }; globalThis.module = { filename: '/d/x.js' }
globalThis.Location = { setAccuracyToBest() {}, setAccuracyToTenMeters() {}, setAccuracyToKilometer() {}, current: async () => { throw new Error('x') }, reverseGeocode: async () => [] }
const nunca = new Promise(() => {}); const ini = T0 + MIN
let cola = [{ t: ini, m: { tipo: 'vivo', on: true, inicio: CASO === 'retomar' ? ini - 600000 : ini } }], LED = { a: 0, b: 0 }, ledS = { a: 0, b: 0 }, ledT = 0, ledN = 0, VIVO = 0, km = null, nPos = 0, ult429 = 0
const bloq = () => CASO === 'finrecarga' ? now > T0 + 70.05 * MIN && now < T0 + 70.7 * MIN : !/^(normal|rafaga|cupo|solovivo|aprende|aprende2|reabrir|arranque|retomar)$/.test(CASO) && now > T0 + 4 * MIN && now < T0 + 60 * MIN // finrecarga: la pantalla se recarga mientras recoge lo último tras terminar
const corta = () => (CASO === 'corte' && now > T0 + 5 * MIN && now < T0 + 8 * MIN) || (CASO === 'cortefinal' && now > T0 + 69.5 * MIN && now < T0 + 72 * MIN) || (CASO === 'finrecarga' && now > T0 + 69.9 * MIN && now < T0 + 74 * MIN)
const pos = t => { const s = Math.floor((t - ini) / 4000) * 4; return { time: Math.floor(ini / 1000) + s, latlong: [10 + s * 1.2 / 111195, 10], pos_uncertainty: 5, sensor_used: 'GPS' } } // recto a 1,2 m/s
// v166: collar de verdad: sin el modo en vivo (dura 5 min) solo manda una posición cada 190 s. Y Tractive corta por ráfagas (dos preguntas en menos de 2 s: v166, la causa del 0,00),
// por cupo (más de 12 por minuto) o solo la orden del modo en vivo durante los 3 primeros minutos
const REAL = /^(rafaga|cupo|solovivo|aprende|aprende2|reabrir|arranque|retomar)$/.test(CASO), vivoDe = {}, guardadas = { a: [], b: [] }, HP = []; let tPos = 0, hist0 = [], ultCorte = 0, cortes = 0, vivoT = 0
const cortaReal = u => { while (HP.length && HP[0] < now - 60000) HP.shift(); const r = CASO === 'solovivo' ? /live_tracking\/on/.test(u) && now < T0 + 4 * MIN : /cupo|aprende2/.test(CASO) ? HP.length >= +(process.env.CUPO || (CASO === 'cupo' ? 12 : 8)) : HP.some(t => t > now - +(process.env.RAF || (CASO === 'aprende' ? 5200 : 2000))); if (r) { cortes++; ultCorte = now } else HP.push(now); return r }
let ultC = ini; const collar = () => { for (; ultC <= now; ultC += 4000) for (const id of ['a', 'b']) { const l = guardadas[id], u = l.length ? l[l.length - 1] : null; if ((vivoDe[id] || 0) > ultC || !u || pos(ultC).time - u.time >= 190) l.push(pos(ultC)) } }
// v208: collar de verdad: la luz se apaga sola a los 2 min. «luzfuera»: sin directo, se enciende en Llamar, app en segundo plano, y se apaga a los 40 min
const mirarLuz = () => { for (; ledT + 1000 <= now; ledT += 1000) if (ledT > T0 + 3 * MIN && ledT < T0 + (CASO === 'luces' ? 69 : 39) * MIN) for (const k of ['a', 'b']) if (LED[k] > ledT) ledS[k]++ }
ledT = T0
if (CASO === 'luzfuera') cola = [['a', 1, true], ['b', 1.1, true], ['a', 40, false], ['b', 40.1, false]].map(([id, m, on]) => ({ t: T0 + m * MIN, m: { tipo: 'cmd', id, cmd: 'led', on } }))
globalThis.WebView = class {
  loadHTML() { if (bloq()) return nunca; VIVO = 0; return Promise.resolve() } loadFile() { if (bloq()) return nunca; VIVO = 0; return Promise.resolve() } present() { return nunca }
  evaluateJavaScript(c) {
    if (bloq()) return nunca
    let r = 'ok', m
    if (c === "'vivo'") r = 'vivo'
    else if (/window\.DATOS==='object'/.test(c)) r = 'si'
    else if (/reanudarVivo!=='function'/.test(c)) r = VIVO ? String(VIVO) : 'no'
    else if (/sacarCola\(\)/.test(c)) { const l = cola.filter(x => x.t <= now); cola = cola.filter(x => x.t > now); for (const x of l) VIVO = x.m.on ? x.m.inicio : 0; r = JSON.stringify(l.map(x => x.m)) }
    else if (/document\.hidden/.test(c)) r = CASO === 'luzfuera' && now > T0 + 2 * MIN ? '1' : '0'
    else if ((m = c.match(/reanudarVivo\((\d+)/))) { if (!VIVO) cola.push({ t: now, m: { tipo: 'vivo', on: true, inicio: +m[1] } }); VIVO = +m[1] } // como abrirVivo() del panel: pide empezar ese paseo
    if (/^ponerPos\(/.test(c) && !tPos) tPos = now
    if ((m = c.match(/^ponerVivo\((.*)\)$/s))) km = JSON.parse(m[1]).perros.map(x => x.km)
    return Promise.resolve(r)
  }
}
// v209: «botones»: paseo en directo pulsando luz y pitido de los dos sin parar. Ninguna pregunta a menos de 4 s de la anterior ni más de 12 en un minuto
const HT = []; if (CASO === 'botones') for (let m = 3; m < 65; m += 2) for (const id of ['a', 'b']) for (const cmd of ['led', 'buzzer']) cola.push({ t: T0 + m * MIN, m: { tipo: 'cmd', id, cmd, on: m % 4 === 3 } })
globalThis.Request = class {
  constructor(u) { this.url = u; }
  async loadString() { throw new Error('sin red') } async load() { throw new Error('sin red') }
  loadJSON() {
    if (/tractive/.test(this.url)) HT.push(now)
    return new Promise((ok, no) => poner(300, () => {
      if (!/tractive/.test(this.url)) return no(new Error('sin red'))
      const lz = this.url.match(/tracker\/([ab])\/command\/led_control\/(on|off)/); if (lz) { mirarLuz(); ledN++; LED[lz[1]] = lz[2] === 'on' ? now + 2 * MIN : 0 }
      if (corta()) { ult429 = now; this.response = { statusCode: 429, headers: {} }; return ok({}) }
      if (REAL) {
        if (now >= ini) collar()
        if (cortaReal(this.url)) { this.response = { statusCode: 429, headers: {} }; return ok({}) }
        this.response = { statusCode: 200, headers: {} }
        if (now >= ini && now < ini + 90000) hist0.push(Math.round((now - ini) / 1000) + 's ' + this.url.split('?')[0].split('/').slice(4).join('/'))
        const id = (this.url.match(/\/(?:tracker|device_pos_report|device_hw_report)\/([ab])\b/) || [])[1], w = this.url.match(/time_from=(\d+)&time_to=(\d+)/)
        if (/live_tracking\/on/.test(this.url)) { vivoDe[id] = now + 5 * MIN; if (!vivoT && vivoDe.a && vivoDe.b) vivoT = now; return ok({ pending: true }) }
        if (/device_pos_report/.test(this.url)) { nPos++; return ok(guardadas[id][guardadas[id].length - 1] || pos(ini)) }
        if (w) return ok([guardadas[id].filter(x => x.time >= +w[1] && x.time <= +w[2])])
      }
      this.response = { statusCode: 200, headers: {} }
      const v = this.url.match(/time_from=(\d+)&time_to=(\d+)/)
      if (/device_pos_report/.test(this.url)) { nPos++; return ok(pos(Math.max(ini, now))) }
      if (v) { const l = []; for (let t = Math.max(ini, +v[1] * 1000); t <= Math.min(now, +v[2] * 1000); t += 4000) l.push(pos(t)); return ok([l]) }
      if (/device_hw_report/.test(this.url)) return ok({ time: now / 1000, battery_level: 80 })
      ok({})
    }))
  }
}
const D = '/d/tractive_km/', lista = ['a', 'b'].map((id, i) => ({ id, nombre: ['UNO', 'DOS'][i], petId: null, color: '#f00' }))
F[D + 'perros.json'] = JSON.stringify({ t: T0, lista: lista.map(p => ({ ...p, petId: 'p' + p.id })) })
for (const f of ['lib_leaflet.css', 'lib_leaflet.js', 'lib_chart.js']) F[D + f] = ' '.repeat(2000)
if (/arranque|retomar/.test(CASO)) { F[D + 'limites_tractive.json'] = JSON.stringify({ sep: 4500, sepMalo: 4000, tope: 8, topeMalo: 9, t: T0 }); F[D + 'consultas_ultimas.json'] = JSON.stringify([30, 20, 10].map(x => ini - x * 1000)) } // límite real aprendido y la app recién abierta actualizando: la primera posición debe salir enseguida
if (CASO === 'reabrir') { F[D + 'consultas_ultimas.json'] = JSON.stringify([T0 - 1000]); HP.push(T0 - 1000) } // la app se cerró hace 1 s con una consulta recién hecha: no debe haber ningún corte
let src = fs.readFileSync(process.env.GUION, 'utf8')
src = src.replace('let guardado = leerGuardado()', 'let guardado = { generado: Date.now() + 9e9, perros: ' + JSON.stringify(lista) + ', dias: [], paseos: [] }').replace('  const js = async c =>', '  VIGIA = null; const js = async c =>')
src = src.replace('async function sincronizar(forzar, todoHist) {', 'async function sincronizar(forzar, todoHist) { return;')
const f = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pp-dir-')), 's.mjs'); fs.writeFileSync(f, src)
if (!process.env.VER) console.log = () => {}
import(f).catch(e => { process.stderr.write(String(e.stack)); process.exit(2) })
process.on('unhandledRejection', e => process.stderr.write('RECHAZO ' + (e && e.stack) + '\n'))
const aire = () => new Promise(r => setImmediate(r))
for (let i = 0; i < 40; i++) await new Promise(r => setTimeout(r, 25))
const nota = {}; let dormi = false
const marca = (k, min) => { if (now >= T0 + min * MIN && !(k in nota)) nota[k] = { nPos, km: km && Math.min(...km) } }
if (CASO !== 'luzfuera') cola.push({ t: T0 + 70 * MIN, m: { tipo: 'vivo', on: false } })
while (now < T0 + 80 * MIN) {
  await aire(); await aire()
  if (!q.length) { now += 100; for (const [k, m] of [['a', 10], ['b', 59], ['c', 61], ['d', 69], ['e', 77]]) marca(k, m); continue } // cola vacía = app parada del todo
  q.sort((a, b) => a.t - b.t || a.n - b.n)
  if (CASO === 'dormida' && !dormi && now > T0 + 10 * MIN) { dormi = true; now = T0 + 59 * MIN } // iOS duerme la app 49 min
  const o = q.shift(); now = Math.max(now, o.t); o.f()
  marca('a', 10); marca('b', 59); marca('c', 61); marca('d', 69); marca('e', 77)
}
if (process.env.TABLA) process.stderr.write(F['/d/tractive_km/limites_tractive.json'] + '\n' + F['/d/tractive_km/consultas_historial.json'] + '\n' + F['/d/tractive_km/peticiones.json'] + '\n')
const sepMin = Math.min(...HT.slice(1).map((t, i) => t - HT[i])), porMin = Math.max(...HT.map((t, i) => HT.slice(i).filter(x => x < t + MIN).length))
if (CASO === 'botones' || sepMin < 3950 || porMin > 12) { const kmf = km ? Math.min(...km) : 0, ok = sepMin >= 3950 && porMin <= 12 && (CASO !== 'botones' || (ledN >= 60 && kmf > 4.7)); if (!ok || CASO === 'botones') { process.stdout.write((ok ? 'OK ' : 'MAL ') + 'separación mínima real ' + (sepMin / 1000).toFixed(1) + ' s · máximo en un minuto ' + porMin + ' · órdenes de luz ' + ledN + ' · km ' + kmf.toFixed(2) + ' · preguntas ' + HT.length + '\n'); process.exit(ok ? 0 : 1) } }
if (/^luces|^luzfuera/.test(CASO)) {
  mirarLuz(); const tot = ((CASO === 'luces' ? 69 : 39) - 3) * 60, pc = Math.round(Math.min(ledS.a, ledS.b) / tot * 100), apag = LED.a === 0 && LED.b === 0, ok = pc >= 98 && apag && ledN < 100
  process.stdout.write((ok ? 'OK ' : 'MAL ') + 'luz encendida el ' + pc + ' % del tiempo en segundo plano · al acabar ' + (apag ? 'apagadas' : 'ENCENDIDAS') + ' · órdenes de luz: ' + ledN + (km ? ' · km ' + Math.min(...km).toFixed(2) : '') + '\n'); process.exit(ok ? 0 : 1)
}
const real = m => (m * MIN - MIN) / 1000 * 1.2 / 1000, k = nota.c.km || 0, fin = km ? Math.min(...km) : 0
const durante = nota.b.nPos - nota.a.nPos, bien = k > real(61) * 0.93 && fin > real(70) * 0.95 && fin < real(70) * 1.02 && (CASO === 'dormida' || durante > 75) && nPos - nota.e.nPos <= 4 // tras terminar (fuera del directo la app solo mira la posición cada 2 min) no se vuelve a preguntar a Tractive (el paseo terminado no revive)
if (REAL) {
  const seg = vivoT ? Math.round((vivoT - ini) / 1000) : -1, n10 = guardadas.a.filter(x => x.time * 1000 < ini + 60 * MIN).length, L = JSON.parse(F['/d/tractive_km/limites_tractive.json'] || '{}'), apr = /aprende/.test(CASO), bienR = seg >= 0 && seg <= (CASO === 'solovivo' || apr ? 330 : 60) && (!apr || cortes <= 15) && (CASO !== 'reabrir' || cortes === 0) && (!/arranque|retomar/.test(CASO) || tPos - ini < 25000) && k > real(61) * 0.93 && fin > real(70) * 0.95 && n10 > (CASO === 'solovivo' || apr ? 750 : 820) && nota.a.km > real(10) * 0.75
  if (process.env.TABLA) process.stderr.write(hist0.join('\n') + '\n')
  process.stdout.write((bienR ? 'OK ' : 'MAL ') + 'primera posición a los ' + Math.round((tPos - ini) / 1000) + ' s · los dos en vivo a los ' + seg + ' s · posiciones del collar en 60 min: ' + n10 + ' · cortes: ' + cortes + ' (último a los ' + Math.round((ultCorte ? ultCorte - ini : 0) / MIN) + ' min) · aprendido: cada ' + (L.sep / 1000) + ' s y ' + L.tope + '/min' + ' · a los 9 min: ' + (nota.a.km || 0).toFixed(2) + ' de ' + real(10).toFixed(2) + ' km · al terminar: ' + fin.toFixed(2) + ' de ' + real(70).toFixed(2) + '\n'); process.exit(bienR ? 0 : 1)
}
process.stdout.write((bien ? 'OK ' : 'MAL ') + 'posiciones pedidas con el móvil guardado: ' + durante + ' · 1 min tras mirarlo: ' + k.toFixed(2) + ' de ' + real(61).toFixed(2) + ' km · al terminar: ' + fin.toFixed(2) + ' de ' + real(70).toFixed(2) + ' km' + (nPos - nota.e.nPos > 4 ? ' · EL PASEO TERMINADO HA VUELTO A EMPEZAR' : '') + '\n')
process.exit(bien ? 0 : 1)
