// Prueba del aprendiz (correcciones → modelo) y de la memoria de Claude, con trayectos inventados. Uso: node tests/aprende.mjs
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
src = src.slice(0, i).replace(/^function enDirecto\(t\) \{/m, 'function enDirecto(t) { if (globalThis.DIR_T) return globalThis.DIR_T(t);') + '\nglobalThis.T = { cerebro, aplicarCorr, aprPanel, recordarMemC, olvidarMemC, sistemaChat, leerCorr }\n'
const tmp = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'pp-ap-')), 's.mjs'); fs.writeFileSync(tmp, src)
const log = console.log; console.log = () => {}; await import(tmp); const T = globalThis.T; let mal = 0
const mira = (t, ok, x) => { if (!ok) mal++; log((ok ? '✅ ' : '❌ ') + t + (x != null ? ' · ' + x : '')) }
let sem = 5; const az = (a, b) => { sem = sem * 16807 % 2147483647; return a + (b - a) * sem / 2147483647 }
const ahora = Math.floor(Date.now() / 1000); let sitio = 0
const iso = t => { const d = new Date(t * 1000); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0') }
// cada trayecto en un sitio distinto: así las rutas aprendidas no ayudan y se prueba solo el modelo
const tray = (haceH, min, vm, estado, o) => { const ini = ahora - Math.round(haceH * 3600), km = vm * min / 60, la = 10 + (++sitio) * 0.3, zig = o && o.zig, ruta = []; for (let j = 0; j <= 40; j++) ruta.push(zig ? [la + 0.002 * Math.sin(j / 40 * 6.28), 10 + 0.002 * Math.cos(j / 40 * 6.28)] : [la + km * j / 40 / 111, 10]); return Object.assign({ perro: 'a', inicio: ini, fin: ini + min * 60, dia: iso(ini), km, mov: min * 60, velMedia: vm, velMax: vm * 1.4, n: Math.round(km * (zig ? 60 : 5)), kmNo: 0, ruta, estado, motivo: '' }, o || {}) }
const paseo = (h, e) => tray(h, az(20, 50), az(3, 8), e || 'ok', { zig: 1 }), coche = (h, e) => tray(h, az(8, 25), az(28, 55), e || 'coche', { kmNo: 3 })
const corrige = (l, por) => l.map(x => Object.assign({ perro: x.perro, inicio: x.inicio, fin: x.fin, estado: x.real }, por ? { por } : {}))
const pon = c => { F[D + 'correcciones.json'] = JSON.stringify(c) }
const base = () => { const l = []; for (let k = 0; k < 40; k++) { l.push(paseo(200 + k * 9)); l.push(coche(204 + k * 9)) } return l }
const pasa = l => { l.sort((a, b) => a.inicio - b.inicio); T.cerebro(l); T.aplicarCorr({ paseos: l }, T.leerCorr()) }
const limpia = () => { for (const k of Object.keys(F)) if (/modelo|correcciones/.test(k)) delete F[k] }
// 1) pocas correcciones: solo observa
{ const l = base(), m = l.slice(0, 4); m.forEach(x => x.real = x.estado); pon(corrige(m)); const r = tray(1, 12, 9, 'coche', { zig: 1 }); l.push(r); pasa(l); mira('con 4 correcciones no toca nada', r.estado === 'coche' && !T.aprPanel().listo) }
// 0) muchos juegos de datos: nunca se equivoca callado y casi siempre acierta solo
{ let sin = 0, bienP = 0, bienC = 0, malos = 0, N = 30
  for (let q = 1; q <= N; q++) { sem = q * 7919; limpia(); const l = base(), m = []
    for (let k = 0; k < 10; k++) { const x = tray(190 + k * 11, az(10, 20), az(11, 16), 'coche', { zig: 1 }); x.real = 'ok'; m.push(x) } for (let k = 0; k < 8; k++) { const x = tray(195 + k * 11, az(8, 15), az(18, 24), 'ok'); x.real = 'coche'; m.push(x) }
    pon(corrige(m)); const p = tray(0.6, 16, 9, 'coche', { zig: 1 }), c = tray(0.9, 12, 26, 'ok', { velMax: 45 }), n1 = tray(0.4, 10, 5, 'ok', { zig: 1 }), n2 = tray(0.95, 14, 45, 'coche', { kmNo: 4 })
    const t = l.concat(m, [p, c, n1, n2]); pasa(t); const A = T.aprPanel(); if (!A.listo) { sin++; continue }
    if (p.estado === 'ok') bienP++; if (c.estado === 'coche') bienC++; if (n1.estado !== 'ok' || n2.estado !== 'coche') malos++ }
  mira('30 juegos de datos: nunca estropea lo que estaba bien', malos === 0, malos + ' fallos'); mira('30 juegos de datos: acierta solo casi siempre', bienP >= 0.8 * N && bienC >= 0.8 * N, 'paseo ' + bienP + ', coche ' + bienC + ', sin decidir ' + sin + ' de ' + N); sem = 5 }
// 2) la app falla con carreras cortas de noche: paseos en zigzag que daba por coche
const escena = () => { const l = base(), m = []; for (let k = 0; k < 10; k++) { const x = tray(190 + k * 11, az(10, 20), az(11, 16), 'coche', { zig: 1 }); x.real = 'ok'; m.push(x) } for (let k = 0; k < 8; k++) { const x = tray(195 + k * 11, az(8, 15), az(18, 24), 'ok'); x.real = 'coche'; m.push(x) } return { l: l.concat(m), m } }
limpia(); { const { l, m } = escena(); pon(corrige(m))
  const nuevoP = tray(0.6, 16, 9, 'coche', { zig: 1 }), nuevoC = tray(0.9, 12, 26, 'ok', { velMax: 45 }), viejo = tray(50, 14, 13, 'coche', { zig: 1 })
  l.push(nuevoP, nuevoC, viejo); pasa(l); const A = T.aprPanel()
  mira('con 18 correcciones pasa el examen', A.listo, A.bien + ' de ' + A.n + ', choque ' + A.choque)
  const quieto = nuevoP.estado === 'coche', pregunta = A.duda && A.duda.id === 'a|' + nuevoP.inicio; mira('un paseo nuevo en un sitio nuevo: lo acierta o te pregunta', !quieto || pregunta, quieto ? 'pregunta' : nuevoP.motivo)
  mira('un coche nuevo en un sitio nuevo: lo acierta (o queda como estaba)', nuevoC.estado === 'coche' || !nuevoC.modelo, nuevoC.motivo)
  mira('lo anterior a empezar a decidir no cambia', viejo.estado === 'coche')
  const mal2 = l.filter(x => !m.includes(x) && x.modelo && x !== nuevoP && x !== nuevoC).length; mira('no toca los demás', mal2 === 0)
  const km1 = l.reduce((a, x) => a + (x.estado === 'ok' ? x.km : 0), 0); pasa(l); pasa(l); mira('repetir no cambia los km', Math.abs(km1 - l.reduce((a, x) => a + (x.estado === 'ok' ? x.km : 0), 0)) < 1e-9)
  pon(corrige(m).concat([{ perro: 'a', inicio: nuevoP.inicio, fin: nuevoP.fin, estado: 'coche' }])); pasa(l); mira('si lo corriges tú, mandas tú', nuevoP.estado === 'coche')
  pon(corrige(m)); const g = { paseos: l }; pasa(l); const mo = JSON.parse(F[D + 'modelo.json']); mo.w = null; mo.listo = false; F[D + 'modelo.json'] = JSON.stringify(mo); pasa(l); if (!quieto) mira('lo decidido se mantiene aunque el modelo cambie', nuevoP.estado === 'ok')
  if (!quieto) { nuevoP.fin -= 600; pasa(l); mira('si ese trayecto se parte distinto, no hereda lo decidido (v163)', nuevoP.estado === 'coche', nuevoP.motivo) } }
// 3) en directo nunca quita km (La Roda, detrás de la furgoneta)
limpia(); { const { l, m } = escena(); pon(corrige(m)); const x = tray(0.6, 30, 24, 'ok', { velMax: 30 }); l.push(x); globalThis.DIR_T = t => t >= x.inicio && t <= x.fin; pasa(l); globalThis.DIR_T = null; mira('corriendo en directo a 24 km/h sigue contando', T.aprPanel().listo && x.estado === 'ok') }
// 3b) v175: en directo y a paso de perro por una ruta conocida de coche, recta y sin zigzag: sigue siendo paseo (Moa 25/12 12:37)
limpia(); { const l = base(), c = tray(30, 10, 30, 'coche', { kmNo: 3 }); c.fuerte = 1; const x = tray(1, 40, 3.6, 'ok'); x.km = 2.37; x.ruta = c.ruta.slice(); x.n = 140; c.km = 2.4; l.push(c, x)
  globalThis.DIR_T = t => t >= x.inicio && t <= x.fin; pasa(l); globalThis.DIR_T = null; mira('en directo a 3,6 km/h por una ruta de coche sigue contando', x.estado === 'ok', x.motivo)
  pasa(l); mira('sin directo, esas pistas siguen valiendo', x.estado === 'coche', x.motivo) }
// 4) correcciones contradictorias: no se fía de sí mismo
limpia(); { const l = base(), m = l.filter((x, k) => k % 3 === 0); m.forEach((x, k) => x.real = az(0, 1) > 0.5 ? 'ok' : 'coche'); pon(corrige(m)); pasa(l); const A = T.aprPanel(); mira('con correcciones sin sentido no decide', !A.listo, A.bien + ' de ' + A.n) }
// 5) no aprende de lo que corrige Claude
limpia(); { const { l, m } = escena(); pon(corrige(m, 'claude')); pasa(l); mira('lo que corrige Claude no le enseña', T.aprPanel().n === 0) }
// 6) pregunta la duda y memoria
limpia(); { const { l, m } = escena(); pon(corrige(m.slice(0, 7).concat(m.slice(10, 12)))); const x = tray(3, 14, 13, 'coche', { zig: 1 }); l.push(x); pasa(l); const d = T.aprPanel().duda; mira('aún sin decidir, te pregunta la duda', !!d && d.id === 'a|' + x.inicio) }
mira('memoria: guarda', T.recordarMemC('Los domingos van a la playa') === 'recordado' && /Los domingos van a la playa/.test(T.sistemaChat()))
mira('memoria: no repite', T.recordarMemC('los domingos van a la playa') === 'ya lo sabía')
mira('memoria: sin coordenadas', /coordenadas/.test(T.recordarMemC('casa en 43.55123, -6.95123')))
T.olvidarMemC(T.aprPanel().mem[0].id); mira('memoria: olvida', !T.aprPanel().mem.length)
{ const x = Date.now(); const l = []; for (let k = 0; k < 400; k++) { l.push(paseo(10 + k * 22)); l.push(coche(14 + k * 22)) } const m = l.filter((q, k) => k % 8 === 0); m.forEach(q => q.real = q.estado); limpia(); pon(corrige(m)); const t = Date.now(); pasa(l); mira('rápido', Date.now() - t < 1500, (Date.now() - t) + ' ms con 800 trayectos y ' + m.length + ' correcciones') }
// 7) (v165: se probó un segundo modelo con cruces de datos y no mejoró nada: el sencillo ya acierta 120 de 120. No añadirlo) casos que no se separan con una línea recta: rápido en zigzag = paseo (carreras), despacio y recto = coche (atasco), y al revés
{ let bien = 0, tot = 0, malos = 0, listos = 0
  const curvo = (h, r) => r ? tray(h, az(10, 20), az(5, 8), 'ok') : tray(h, az(10, 20), az(5, 8), 'ok', { zig: 1 }), rap = (h, r) => r ? tray(h, az(8, 16), az(14, 19), 'coche') : tray(h, az(8, 16), az(14, 19), 'coche', { zig: 1 })
  for (let q = 1; q <= 30; q++) { sem = q * 15013; limpia(); const l = base(), m = []
    for (let k = 0; k < 9; k++) { const a = curvo(190 + k * 11, 1); a.real = 'coche'; const b = rap(193 + k * 11, 0); b.real = 'ok'; const c = curvo(196 + k * 11, 0); c.real = 'ok'; const d = rap(199 + k * 11, 1); d.real = 'coche'; m.push(a, b, c, d) }
    pon(corrige(m)); const nv = [curvo(0.3, 1), rap(0.5, 0), curvo(0.7, 0), rap(0.9, 1)], re = ['coche', 'ok', 'ok', 'coche'], n1 = tray(0.2, 30, 5, 'ok', { zig: 1 }), n2 = tray(0.95, 14, 45, 'coche', { kmNo: 4 })
    pasa(l.concat(m, nv, [n1, n2])); const A = T.aprPanel(); if (A.listo) listos++; nv.forEach((x, k) => { tot++; if (x.estado === re[k]) bien++; else if (x.modelo) malos++ }); if (n1.estado !== 'ok' || n2.estado !== 'coche') malos++ }
  mira('casos retorcidos: acierta más que sin aprender (50 %) y no estropea', bien / tot > 0.5 && malos <= 3, bien + ' de ' + tot + ', estropeados ' + malos + ', se fía en ' + listos + ' de 30') }
process.exit(mal ? 1 : 0)
