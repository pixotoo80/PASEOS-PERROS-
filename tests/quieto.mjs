// MEDIDA (no bloquea: el baile es inventado) de los km de un perro quieto frente a perro andando, con el baile real del GPS (el collar declara ±1 m). Uso: node tests/quieto.mjs
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const guion = path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'PASEOS-PERROS.js'))
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any, apply: () => any, construct: () => any })
const F = {}; const fm = { documentsDirectory: () => '/l', libraryDirectory: () => '/l', joinPath: (a, b) => a + '/' + b, fileExists: f => f in F, readString: f => F[f], writeString: (f, v) => { F[f] = v }, isDirectory: () => true, createDirectory() {}, isFileDownloaded: () => true, listContents: () => [], fileSize: () => 1, modificationDate: () => new Date(), remove: f => { delete F[f] }, bookmarkExists: () => false }
globalThis.FileManager = { local: () => fm, iCloud: () => fm }; globalThis.Timer = { schedule: (m, r, f) => setTimeout(f, 0) }
globalThis.Keychain = { contains: () => false, get: () => '', set() {}, remove() {} }
for (const k of ['Device', 'Alert', 'Script', 'Speech', 'Safari', 'ListWidget', 'Color', 'Font', 'Image', 'DrawContext', 'Size', 'Point', 'Rect', 'QuickLook', 'Pasteboard', 'WebView', 'Location', 'config', 'args', 'Notification', 'DateFormatter', 'LinearGradient', 'Request']) globalThis[k] = any
const D = '/l/tractive_km/'
let src = fs.readFileSync(guion, 'utf8'); const i = src.lastIndexOf('try {\n  await principal()')
for (const [a, b] of JSON.parse(process.env.CAMBIO || '[]')) { if (!src.includes(a)) throw new Error('no está: ' + a); src = src.replace(a, b) }
src = src.slice(0, i).replace(/^function enDirecto\(t\) \{/m, 'function enDirecto(t) { if (globalThis.DIR_T) return globalThis.DIR_T(t);') + '\nglobalThis.T = { vivoDatos }\n'
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pp-ap-')), 's.mjs'); fs.writeFileSync(tmp, src)
const log = console.log; console.log = () => {}; await import(tmp); let sem = 7
const az = () => (sem = sem * 16807 % 2147483647) / 2147483647, gau = () => Math.sqrt(-2 * Math.log(az())) * Math.cos(6.2832 * az())
// baile del GPS: error que va cambiando despacio (sd metros, se renueva cada tau segundos) más un poco de ruido suelto
const recorrido = (fn, min, sd, tau) => { const ini = Math.floor(Date.now() / 1000) - min * 60, r = []; let ex = gau() * sd, ey = gau() * sd; const f = Math.exp(-4 / tau), g = Math.sqrt(1 - f * f) * sd
  for (let s = 0; s <= min * 60; s += 4) { ex = ex * f + gau() * g; ey = ey * f + gau() * g; const [x, y] = fn(s); r.push({ time: ini + s, latlong: [10 + (y + ey + gau() * 0.7) / 110540, 10 + (x + ex + gau() * 0.7) / 109640], pos_uncertainty: 1, sensor_used: 'GPS' }) }
  return { ini: ini * 1000, r } }
const zigzag = (v, l) => s => { const d = v / 3.6 * s, k = Math.floor(d / l), u = d % l; return [k % 2 ? l - u : u, k * 3] }
const vuelta = (v, R) => s => [R * Math.cos(v / 3.6 * s / R), R * Math.sin(v / 3.6 * s / R)]
const CASOS = { 'quieto, baile 3 m': [() => [0, 0], 0, 3], 'quieto, baile 5 m': [() => [0, 0], 0, 5], 'quieto, baile 8 m': [() => [0, 0], 0, 8],
  'recto a 4 km/h': [s => [4 / 3.6 * s, 0], 4, 4], 'recto a 2 km/h': [s => [2 / 3.6 * s, 0], 2, 4], 'zigzag 40 m a 4': [zigzag(4, 40), 4, 4], 'círculo 20 m a 5': [vuelta(5, 20), 5, 4],
  'anda 3 min, para 4, anda 3': [s => [4 / 3.6 * (s < 180 ? s : s < 420 ? 180 : s - 240), 0], 2.4, 4] }
let mal = 0
for (const [n, [fn, v, sd]] of Object.entries(CASOS)) { let km = 0, N = 12; for (let i = 0; i < N; i++) { const { ini, r } = recorrido(fn, 10, sd, 40); km += (await globalThis.T.vivoDatos({}, [{ id: 'a' }], ini, { a: r }, true))[0].km / N }
  const real = v / 6, bien = v ? km > real * (/zigzag|círculo/.test(n) ? 0.7 : 0.88) && km < real * 1.12 : km < 0.02; if (!bien) mal++
  log((bien ? '✅ ' : '❌ ') + n.padEnd(28) + km.toFixed(3) + ' km · real ' + real.toFixed(3)) }
process.exit(0)
