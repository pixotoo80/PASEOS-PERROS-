// Prueba del paseo en directo con reloj, pantalla y Tractive simulados (posiciones inventadas). Uso: node tests/directo.mjs [script.js]
// Comprueba que los km siguen contando con el móvil bloqueado, tras un corte (429) y tras dormirse la app, sin cerrarla y abrirla.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
const yo = new URL(import.meta.url).pathname
const CASOS = ['normal', 'bloqueado', 'corte', 'dormida', 'cortefinal', 'finrecarga']
if (!process.env.CASO) {
  const guion = path.resolve(process.argv[2] || path.join(path.dirname(yo), '..', 'PASEOS-PERROS.js')); let mal = 0
  for (const c of CASOS) { let t; try { t = execFileSync(process.execPath, [yo], { env: { ...process.env, CASO: c, GUION: guion }, timeout: 120000, stdio: ['ignore', 'pipe', 'pipe'] }).toString().trim().split('\n').pop() } catch (e) { t = 'MAL ' + String(e.stdout || '').slice(-300) + String(e.stderr || e.message).slice(0, 500) } if (!/^OK/.test(t)) mal++; console.log(c.padEnd(11) + t) }
  process.exit(mal ? 1 : 0)
}
const CASO = process.env.CASO, MIN = 60000
const RD = Date; let now = new RD(2026, 5, 10, 12, 0, 0).getTime(); const T0 = now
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
let cola = [{ t: ini, m: { tipo: 'vivo', on: true, inicio: ini } }], VIVO = 0, km = null, nPos = 0, ult429 = 0
const bloq = () => CASO === 'finrecarga' ? now > T0 + 70.05 * MIN && now < T0 + 70.7 * MIN : CASO !== 'normal' && now > T0 + 4 * MIN && now < T0 + 60 * MIN // finrecarga: la pantalla se recarga mientras recoge lo último tras terminar
const corta = () => (CASO === 'corte' && now > T0 + 5 * MIN && now < T0 + 8 * MIN) || (CASO === 'cortefinal' && now > T0 + 69.5 * MIN && now < T0 + 72 * MIN) || (CASO === 'finrecarga' && now > T0 + 69.9 * MIN && now < T0 + 74 * MIN)
const pos = t => { const s = Math.floor((t - ini) / 4000) * 4; return { time: Math.floor(ini / 1000) + s, latlong: [10 + s * 1.2 / 111195, 10], pos_uncertainty: 5, sensor_used: 'GPS' } } // recto a 1,2 m/s
globalThis.WebView = class {
  loadHTML() { if (bloq()) return nunca; VIVO = 0; return Promise.resolve() } loadFile() { if (bloq()) return nunca; VIVO = 0; return Promise.resolve() } present() { return nunca }
  evaluateJavaScript(c) {
    if (bloq()) return nunca
    let r = 'ok', m
    if (c === "'vivo'") r = 'vivo'
    else if (/window\.DATOS==='object'/.test(c)) r = 'si'
    else if (/reanudarVivo!=='function'/.test(c)) r = VIVO ? String(VIVO) : 'no'
    else if (/sacarCola\(\)/.test(c)) { const l = cola.filter(x => x.t <= now); cola = cola.filter(x => x.t > now); for (const x of l) VIVO = x.m.on ? x.m.inicio : 0; r = JSON.stringify(l.map(x => x.m)) }
    else if (/document\.hidden/.test(c)) r = '0'
    else if ((m = c.match(/reanudarVivo\((\d+)/))) { if (!VIVO) cola.push({ t: now, m: { tipo: 'vivo', on: true, inicio: +m[1] } }); VIVO = +m[1] } // como abrirVivo() del panel: pide empezar ese paseo
    if ((m = c.match(/^ponerVivo\((.*)\)$/s))) km = JSON.parse(m[1]).perros.map(x => x.km)
    return Promise.resolve(r)
  }
}
globalThis.Request = class {
  constructor(u) { this.url = u }
  async loadString() { throw new Error('sin red') } async load() { throw new Error('sin red') }
  loadJSON() {
    return new Promise((ok, no) => poner(300, () => {
      if (!/tractive/.test(this.url)) return no(new Error('sin red'))
      if (corta()) { ult429 = now; this.response = { statusCode: 429, headers: {} }; return ok({}) }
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
cola.push({ t: T0 + 70 * MIN, m: { tipo: 'vivo', on: false } })
while (now < T0 + 80 * MIN) {
  await aire(); await aire()
  if (!q.length) { now += 100; for (const [k, m] of [['a', 10], ['b', 59], ['c', 61], ['d', 69], ['e', 77]]) marca(k, m); continue } // cola vacía = app parada del todo
  q.sort((a, b) => a.t - b.t || a.n - b.n)
  if (CASO === 'dormida' && !dormi && now > T0 + 10 * MIN) { dormi = true; now = T0 + 59 * MIN } // iOS duerme la app 49 min
  const o = q.shift(); now = Math.max(now, o.t); o.f()
  marca('a', 10); marca('b', 59); marca('c', 61); marca('d', 69); marca('e', 77)
}
const real = m => (m * MIN - MIN) / 1000 * 1.2 / 1000, k = nota.c.km || 0, fin = km ? Math.min(...km) : 0
const durante = nota.b.nPos - nota.a.nPos, bien = k > real(61) * 0.93 && fin > real(70) * 0.95 && fin < real(70) * 1.02 && (CASO === 'dormida' || durante > 100) && nPos - nota.e.nPos <= 4 // tras terminar (fuera del directo la app solo mira la posición cada 2 min) no se vuelve a preguntar a Tractive (el paseo terminado no revive)
process.stdout.write((bien ? 'OK ' : 'MAL ') + 'posiciones pedidas con el móvil guardado: ' + durante + ' · 1 min tras mirarlo: ' + k.toFixed(2) + ' de ' + real(61).toFixed(2) + ' km · al terminar: ' + fin.toFixed(2) + ' de ' + real(70).toFixed(2) + ' km' + (nPos - nota.e.nPos > 4 ? ' · EL PASEO TERMINADO HA VUELTO A EMPEZAR' : '') + '\n')
process.exit(bien ? 0 : 1)
