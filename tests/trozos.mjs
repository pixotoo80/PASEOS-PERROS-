// v173: una corrección hecha en un trozo de un paseo largo no debe convertir el paseo entero (ni el del otro perro). Uso: node tests/trozos.mjs
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
const guion = path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'PASEOS-PERROS.js'))
const any = new Proxy(function () {}, { get: (t, k) => k === Symbol.toPrimitive ? () => '' : k === 'then' ? undefined : any, apply: () => any, construct: () => any })
const F = {}; const fm = { documentsDirectory: () => '/l', libraryDirectory: () => '/l', joinPath: (a, b) => a + '/' + b, fileExists: f => f in F, readString: f => F[f], writeString: (f, v) => { F[f] = v }, isDirectory: () => true, createDirectory() {}, isFileDownloaded: () => true, listContents: () => [], remove: f => { delete F[f] }, downloadFileFromiCloud: async () => {}, modificationDate: () => new Date(), fileSize: () => 1 }
globalThis.FileManager = { local: () => fm, iCloud: () => fm }; globalThis.Timer = { schedule: (m, r, f) => setTimeout(f, 0) }
globalThis.Keychain = { contains: () => false, get: () => '', set() {}, remove() {} }
for (const k of ['Device', 'Alert', 'Script', 'Speech', 'Safari', 'ListWidget', 'Color', 'Font', 'Image', 'DrawContext', 'Size', 'Point', 'Rect', 'QuickLook', 'Pasteboard', 'WebView', 'Location', 'config', 'args', 'Notification', 'DateFormatter', 'LinearGradient', 'Request']) globalThis[k] = any
const D = '/l/tractive_km/'
let src = fs.readFileSync(guion, 'utf8'); const i = src.lastIndexOf('try {\n  await principal()')
src = src.slice(0, i).replace(/^function enDirecto\(t\) \{/m, 'function enDirecto(t) { if (globalThis.DIR_T) return globalThis.DIR_T(t);') + '\nglobalThis.T = { cerebro, aplicarCorr, partirRutasCoche, leerCorr }\n'
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pp-tr-')), 's.mjs'); fs.writeFileSync(tmp, src)
const log = console.log; console.log = () => {}; await import(tmp); const T = globalThis.T; let mal = 0
const mira = (t, ok, x) => { if (!ok) mal++; log((ok ? '✅ ' : '❌ ') + t + (x != null ? ' · ' + x : '')) }
const ahora = Math.floor(Date.now() / 1000), ini = ahora - 4 * 3600
const iso = t => { const d = new Date(t * 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
globalThis.DIR_T = t => t >= ini - 60 && t <= ini + 80 * 60
// paseo en directo de 72 min a ~14,5 km/h (corriendo detrás de la furgoneta), en un sitio inventado, ida y vuelta en zigzag
const largo = (perro, min, kmNo) => {
  const ruta = [], vr = [], N = 300
  for (let j = 0; j <= N; j++) { ruta.push([40 + 0.0001 * j * Math.cos(j / 25), -3 + 0.0001 * j * Math.sin(j / 25)]); vr.push(12 + 10 * Math.abs(Math.sin(j / 7))) }
  let km = 0; for (let j = 1; j <= N; j++) { const a = ruta[j - 1], b = ruta[j], dx = (b[1] - a[1]) * 111.32 * Math.cos(a[0] * Math.PI / 180), dy = (b[0] - a[0]) * 110.57; km += Math.hypot(dx, dy) }
  return { perro, inicio: ini, fin: ini + min * 60, dia: iso(ini), km: +km.toFixed(3), mov: min * 60, ruta, vr, n: 700, velMedia: 14.5, velMax: 28.4, kmNo, estado: 'ok' }
}
const corr = []
const c0 = largo('c', 72, 0.8), m0 = largo('m', 76, 0.55)
const tC = c0.inicio + 36 * 60 // trozo de 9 min justo en el centro del paseo de Choco
corr.push({ perro: 'c', inicio: tC, fin: tC + 9 * 60, estado: 'coche' })
F[D + 'correcciones.json'] = JSON.stringify(corr)
const l = [c0, m0]
T.partirRutasCoche(l); T.cerebro(l); T.aplicarCorr({ paseos: l }, T.leerCorr())
const C = l.filter(x => x.perro === 'c'), M = l.filter(x => x.perro === 'm')
const kmOk = a => a.filter(x => x.estado === 'ok').reduce((s, x) => s + x.km, 0), kmCo = a => a.filter(x => x.estado === 'coche').reduce((s, x) => s + x.km, 0)
mira('el trozo corregido sale aparte como coche (a mano)', C.some(x => x.estado === 'coche' && x.manual && x.fin - x.inicio < 15 * 60), C.map(x => x.estado + (x.manual ? '*' : '') + ' ' + Math.round((x.fin - x.inicio) / 60) + ' min ' + x.km.toFixed(2)).join(' | '))
mira('el resto del paseo de Choco sigue contando', kmOk(C) >= 0.8 * c0.km, kmOk(C).toFixed(2) + ' de ' + c0.km.toFixed(2) + ' · coche ' + kmCo(C).toFixed(2))
mira('el paseo de Moa por el mismo sitio sigue siendo paseo', M.length === 1 && M[0].estado === 'ok', M.map(x => x.estado + ' ' + (x.motivo || '')).join(' | '))
// un trayecto corregido entero sigue igual aunque cambie un poco de hora al recalcular
{ const x = largo('c', 20, 0); x.inicio += 3 * 3600; x.fin += 3 * 3600; F[D + 'correcciones.json'] = JSON.stringify([{ perro: 'c', inicio: x.inicio - 60, fin: x.fin - 120, estado: 'coche' }])
  const l2 = [x]; T.partirRutasCoche(l2); T.cerebro(l2); T.aplicarCorr({ paseos: l2 }, T.leerCorr()); mira('corrección del trayecto entero (hora movida 1-2 min): sigue valiendo', l2.length === 1 && l2[0].estado === 'coche' && l2[0].manual) }
log(mal ? '\nNO SUBIR' : '\nTodo bien'); process.exit(mal ? 1 : 0)
