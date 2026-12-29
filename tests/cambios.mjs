// Prueba del paso de cambios entre iPhone y PC (v201), con trayectos inventados. Uso: node tests/cambios.mjs
import fs from 'node:fs'
const s = fs.readFileSync(process.argv[2] || new URL('../PASEOS-PERROS.js', import.meta.url), 'utf8')
const trozo = (a, b) => { const i = s.indexOf(a), j = s.indexOf(b, i); if (i < 0 || j < 0) throw new Error('No encuentro ' + a); return s.slice(i, j) }
const cod = trozo('function leerCorr()', '// ------------------------- TUS AJUSTES Y AVISOS')
let NUBE = {}, T = 1800000000000, mal = 0
const mira = (q, ok, x) => { console.log((ok ? '✅ ' : '❌ ') + q + (x ? ' · ' + x : '')); if (!ok) mal++ }
function aparato(modelo) {
  const F = {}, rel = { now: () => T }, D = Object.assign(function () {}, rel)
  const fm = { joinPath: (a, b) => a + '/' + b }, leerJSON = (f, d) => F[f] ? JSON.parse(F[f]) : d, guardarJSON = (f, v) => { F[f] = JSON.stringify(v) }
  const FileManager = { iCloud: () => ({ documentsDirectory: () => 'n', joinPath: (a, b) => a + '/' + b, fileExists: f => f in NUBE || f === 'n/Cambios entre aparatos', createDirectory() {}, listContents: () => Object.keys(NUBE).map(f => f.split('/').pop()), downloadFileFromiCloud: async () => {}, readString: f => NUBE[f], writeString: (f, t) => { NUBE[f] = t } }) }
  const R = [[43.5, -7], [43.501, -7], [43.502, -7]], g = { paseos: [0, 1, 2, 3].map(i => ({ perro: 'a', inicio: 1000 + i * 10000, fin: 4000 + i * 10000, mov: 1800, km: 2, ruta: R, estado: i === 3 ? 'coche' : 'ok' })) }
  const api = new Function('fm', 'DIR', 'F_CORR', 'F_EDIC', 'F_ULTIMO', 'leerJSON', 'guardarJSON', 'FileManager', 'Device', 'Date', 'esperar', 'traza', 'cerebro', 'guardarResumenWidget', 'leerGuardado', 'let TROZOS_COCHE=null;' + cod + ';return {cambiosAparatos,leerCorr,leerEdic,aplicarCorr,aplicarEdic}')(fm, 'd', 'c', 'e', 'u', leerJSON, guardarJSON, FileManager, { model: () => modelo }, D, () => new Promise(() => {}), t => { if (/Cambios entre/.test(t)) mira(t, false) }, () => {}, () => {}, () => leerJSON('u', null))
  guardarJSON('u', g)
  const o = { ...api, F, g: () => leerJSON('u'), p: i => leerJSON('u').paseos[i], pone: (f, l) => { T += 60000; guardarJSON(f, l); const q = leerJSON('u'); api.aplicarEdic(q); guardarJSON('u', api.aplicarCorr(q, api.leerCorr())) } /* como hace la app al pulsar */, sinc: (libre, poner) => { T += 1000; return api.cambiosAparatos(libre, poner) } }
  return o
}
const c = (i, estado, d = 0, x = {}) => ({ perro: 'a', inicio: 1000 + i * 10000 + d, fin: 4000 + i * 10000 + d, estado, ...x }), e = (i, km) => ({ perro: 'a', inicio: 1000 + i * 10000, fin: 4000 + i * 10000, ruta: [[43.5, -7], [43.51, -7.01]], km })
const pc = aparato('PC'), ip = aparato('iPhone 15')
pc.pone('c', [c(0, 'coche', 20, { por: 'iphone' }), c(1, 'coche')]); ip.pone('c', [c(0, 'ok')])
await pc.sinc(); await ip.sinc(); await pc.sinc()
mira('primera vez: se juntan los dos', ip.p(1).estado === 'coche' && pc.p(0).estado === 'ok' && ip.p(0).estado === 'ok' && pc.leerCorr().length === 2 && ip.leerCorr().length === 2, JSON.stringify([pc.leerCorr().length, ip.leerCorr().length]))
pc.pone('c', pc.leerCorr().concat(c(2, 'coche'))); await pc.sinc(); let puesto = null; await ip.sinc(null, async q => { puesto = q })
mira('PC → iPhone: «en coche»', ip.p(2).estado === 'coche' && puesto && puesto.corr.length === 3)
pc.pone('e', [e(3, 1.2)]); await pc.sinc(); puesto = null; await ip.sinc(null, async q => { puesto = q })
mira('PC → iPhone: ruta editada', ip.p(3).km === 1.2 && ip.p(3).editado === 1 && ip.p(3).ruta.length === 2 && puesto.ed.length === 1)
ip.pone('e', [e(3, 0.8)]); await ip.sinc(); await pc.sinc()
mira('iPhone → PC: la misma ruta, otra vez', pc.p(3).km === 0.8 && pc.leerEdic().length === 1)
pc.pone('e', []); await pc.sinc(); puesto = null; await ip.sinc(null, async q => { puesto = q }); await pc.sinc()
mira('«Original» en el PC también en el iPhone', ip.p(3).km === 2 && !ip.p(3).editado && ip.p(3).ruta.length === 3 && !ip.leerEdic().length && puesto.ed.length === 1 && !pc.leerEdic().length)
ip.pone('c', ip.leerCorr().filter(q => q.inicio !== 21000)); await ip.sinc(); await pc.sinc(); await ip.sinc()
mira('deshacer en el iPhone no resucita', pc.p(2).estado === 'ok' && ip.p(2).estado === 'ok')
pc.pone('c', pc.leerCorr().filter(q => q.inicio !== 1000).concat(c(0, 'coche'))); ip.pone('c', ip.leerCorr().filter(q => q.inicio !== 1000).concat(c(0, 'borrado')))
await pc.sinc(); T += 5000; await ip.sinc(); await pc.sinc(); await ip.sinc()
mira('los dos a la vez: acaban iguales', pc.p(0).estado === ip.p(0).estado, pc.p(0).estado)
pc.pone('c', pc.leerCorr().filter(q => q.inicio !== 11000).concat(c(1, 'borrado', 45))); await pc.sinc(); await ip.sinc(); await pc.sinc()
mira('mismo trayecto con horas algo distintas: gana el último', ip.p(1).estado === 'borrado' && ip.leerCorr().length === pc.leerCorr().length, ip.p(1).estado)
pc.pone('c', pc.leerCorr().concat(c(3, 'ok'))); await pc.sinc(); await ip.sinc(async () => false); const a1 = ip.p(3).estado; await ip.sinc(async () => true)
mira('mientras editas no cambia nada; después sí', a1 === 'coche' && ip.p(3).estado === 'ok')
let ig = 0; for (let i = 0; i < 6; i++) { ig += await ip.sinc(); ig += await pc.sinc() }
mira('en reposo no hay vaivén', ig === 0)
const antes = JSON.stringify(ip.leerCorr()); NUBE['n/PC-roto1.json'] = '{"reg":{"corr|a|1|2":{"tipo":"corr","t":5}'; NUBE['n/Cambios entre aparatos/PC-roto2.json'] = '{mal'; NUBE['n/Cambios entre aparatos/PC-raro3.json'] = JSON.stringify({ reg: { 'corr|a|1000|4000': { tipo: 'corr', perro: 'a', inicio: 1000, fin: 4000, t: T, v: { perro: 'a', inicio: 1000, fin: 4000, estado: 'x' } }, 'edic|a|1000|4000': { tipo: 'edic', perro: 'a', inicio: 1000, fin: 4000, t: T, v: { perro: 'a', inicio: 1000, fin: 4000, km: 3, ruta: 'no' } } } })
await ip.sinc(); mira('archivos rotos: no estropean nada', JSON.stringify(ip.leerCorr()) === antes && !ip.leerEdic().length)
const nu = aparato('iPhone 17'); await nu.sinc(); mira('un iPhone nuevo recibe todo', nu.leerCorr().length === ip.leerCorr().length)
console.log(mal ? '\nNO SUBIR' : '\nTodo bien'); process.exit(mal ? 1 : 0)
