// Prueba del Instinto (v165): horarios, predicción de km y hallazgos, con paseos inventados. Uso: node tests/instinto.mjs
import fs from 'node:fs'
import path from 'node:path'
import vm from 'node:vm'
const src = fs.readFileSync(path.resolve(process.argv[2] || path.join(path.dirname(new URL(import.meta.url).pathname), '..', 'PASEOS-PERROS.js')), 'utf8')
const a = src.indexOf('// ---------- v165: Instinto'), b = src.indexOf('// ---------- v165: la escena de Hoy'), cod = src.slice(a, b)
let mal = 0; const mira = (t, ok, x) => { if (!ok) mal++; console.log((ok ? '✅ ' : '❌ ') + t + (x != null ? ' (' + x + ')' : '')) }
let sem = 1; const az = () => { sem = sem * 16807 % 2147483647; return (sem - 1) / 2147483646 }, nor = () => Math.sqrt(-2 * Math.log(az() + 1e-12)) * Math.cos(6.2832 * az())
const util = `function parse(s){var p=s.split('-');return new Date(+p[0],+p[1]-1,+p[2])}function iso(d){return d.getFullYear()+'-'+('0'+(d.getMonth()+1)).slice(-2)+'-'+('0'+d.getDate()).slice(-2)}function sumarDias(d,n){var r=new Date(d);r.setDate(r.getDate()+n);return r}function fmt(n,d){return (+n).toFixed(d==null?1:d).replace('.',',')}function nomC(p){return p.nombre}function esc(s){return s}function dur(s){return Math.round(s/60)+' min'}function saludDia(p,d){var o=(D.salud||{})[p];return o?o[d]:null}function kmDia(){return 0}var CORR=[],VIVO_V=0,VIVO=null,PERROS={},COLA=[],TAB='x';function setTimeout(){}function toast(){}function pintarApr(){}`
// g(i, fecha) → [{h, km:[choco, moa], vel, min}] ; i = días hacia atrás
function monta(n, g, sal) {
  const ctx = vm.createContext({ console }); vm.runInContext(util, ctx)
  const hoy = new Date(); hoy.setHours(0, 0, 0, 0); const paseos = [], salud = { a: {}, b: {} }
  for (let i = n; i >= 0; i--) { const d = new Date(hoy); d.setDate(d.getDate() - i); const s = vm.runInContext('iso', ctx)(d); if (i) for (const x of g(i, d)) ['a', 'b'].forEach((id, k) => paseos.push({ perro: id, dia: s, estado: 'ok', inicio: d.getTime() / 1000 + x.h * 3600, fin: d.getTime() / 1000 + x.h * 3600 + (x.min || 45) * 60, km: x.km[k], velMedia: x.vel || 5 + nor() * 0.5 })); if (sal) for (const id of ['a', 'b']) { const v = new Date(d); v.setDate(v.getDate() - 1); const sv = vm.runInContext('iso', ctx)(v); salud[id][s] = { noche: sal(paseos.filter(x => x.perro === id && x.dia === sv).reduce((q, x) => q + x.km, 0)) } } }
  ctx.D = { perros: [{ id: 'a', nombre: 'Choco', color: '#E5484D' }, { id: 'b', nombre: 'Moa', color: '#3B82F6' }], paseos, salud, generado: Math.random(), usr: {} }
  vm.runInContext(cod, ctx); return { r: e => vm.runInContext(e, ctx), ctx }
}
// 1) horarios
{ sem = 11; const M = monta(70, (i, d) => { const f = d.getDay() % 6 === 0; return (f ? [10.5, 18] : [7.5, 14, 19]).filter(() => az() > 0.1).map(h => ({ h: h + nor() * 0.3, km: [4, 4] })) })
  const e = M.r('instHorasDe(instBase(iso(new Date())).dias.slice(0,-1), false).map(x=>x.m/60)'), f = M.r('instHorasDe(instBase(iso(new Date())).dias.slice(0,-1), true).map(x=>x.m/60)')
  mira('encuentra las horas entre semana', e.length === 3 && [7.5, 14, 19].every((h, k) => Math.abs(e[k] - h) < 0.4), e.map(x => x.toFixed(1)).join(', '))
  mira('y las del fin de semana, que son otras', f.length >= 2 && [10.5, 18].every(h => f.some(x => Math.abs(x - h) < 0.6)), f.map(x => x.toFixed(1)).join(', '))
  const H = M.r('instHoras()'); mira('se examina con salidas que no había visto', H.n > 30 && H.ok / H.n > 0.85, H.ok + ' de ' + H.n) }
{ sem = 5; const M = monta(60, () => [{ h: 6 + az() * 17, km: [4, 4] }]); const l = M.r('instHoras().l'); mira('sin costumbre no se inventa una hora', l.length === 0, l.length) }
{ sem = 9; const M = monta(70, i => [{ h: (i > 25 ? 8 : 10.5) + nor() * 0.2, km: [4, 4] }]); const l = M.r('instHoras().l'); mira('si cambiáis de horario se entera', l.some(x => Math.abs(x.m / 60 - 10.5) < 0.4), l.map(x => (x.m / 60).toFixed(1) + ' h al ' + Math.round(x.p * 100) + ' %').join(', ')) }
// 2) km: nunca mucho peor que la media del mes, y mejor cuando hay algo que aprender
{ let g = 0, p = 0; for (let k = 1; k <= 20; k++) { sem = k * 7919; const M = monta(110, (i, d) => { const f = d.getDay() % 6 === 0; return [{ h: 9, km: [Math.max(0.5, (f ? 13 : 7) + nor() * 1.5), 7] }] }); const r = M.r("instKm('a',0)"); g += r.mae; p += r.mae0 } mira('aprende que el finde es distinto', g < p * 0.85, 'falla ' + (g / 20).toFixed(2) + ' km, la media del mes ' + (p / 20).toFixed(2)) }
{ let g = 0, p = 0; for (let k = 1; k <= 20; k++) { sem = k * 104729 % 2147483647; const M = monta(110, i => [{ h: 9, km: [Math.max(0.5, (i > 40 ? 5 : 10) + nor()), 7] }]); const r = M.r("instKm('a',0)"); g += r.mae; p += r.mae0 } mira('se adapta rápido a un cambio', g < p * 0.85, 'falla ' + (g / 20).toFixed(2) + ', la media ' + (p / 20).toFixed(2)) }
{ let g = 0, p = 0; for (let k = 1; k <= 30; k++) { sem = k * 611953; const M = monta(110, () => [{ h: 9, km: [Math.max(0.5, 8 + nor() * 2), 7] }]); const r = M.r("instKm('a',0)"); g += r.mae; p += r.mae0 } mira('sin nada que aprender no empeora', g < p * 1.05, (g / p * 100 - 100).toFixed(1) + ' %') }
{ sem = 3; const M = monta(110, () => [{ h: 9, km: [5, 5] }, { h: 19, km: [3, 3] }]); const r = [0, 720, 1380].map(m => M.r("instKm('a'," + m + ").km")); mira('lo que queda baja según pasa el día', Math.abs(r[0] - 8) < 0.1 && Math.abs(r[1] - 3) < 0.1 && r[2] < 0.05, r.map(x => x.toFixed(1)).join(' → ')) }
{ const M = monta(12, () => [{ h: 9, km: [5, 5] }]); mira('con pocos días no opina', M.r("instKm('a',0)") === null && M.r('instHallazgos().length') === 0) }
// 3) hallazgos: con puro azar casi nunca habla; con algo de verdad, sí
{ let n = 0, N = 60; for (let k = 1; k <= N; k++) { sem = k * 48271; const M = monta(100, () => [{ h: 8.5 + nor() * 0.5, km: [6 + nor() * 2, 6 + nor() * 2].map(v => Math.max(0.5, v)) }, { h: 18.5 + nor() * 0.5, km: [6 + nor() * 2, 6 + nor() * 2].map(v => Math.max(0.5, v)) }], () => 540 + nor() * 40); n += M.r('instHallazgos().length') } mira('con datos al azar casi nunca «descubre» nada', n <= N * 0.1, n + ' en ' + N + ' juegos') }
{ let n = 0; for (let k = 1; k <= 20; k++) { sem = k * 7907; const M = monta(100, (i, d) => [{ h: (i <= 14 ? 9.5 : 8) + nor() * 0.4, km: [d.getDay() % 6 === 0 ? 11 : 7, 7].map(v => Math.max(0.5, v + nor() * 1.5)) }], y => 480 + y * 12 + nor() * 25); const t = M.r('instHallazgos().map(h=>h.tipo).join()'); if (/primera/.test(t) && /sueno_a/.test(t) && /finde/.test(t)) n++ } mira('lo que sí se repite lo encuentra', n >= 17, n + ' de 20') }
// 4) aprende qué te interesa
{ sem = 21; const M = monta(100, (i, d) => [{ h: (i <= 14 ? 9.5 : 8) + nor() * 0.4, km: [d.getDay() % 6 === 0 ? 11 : 7, 7].map(v => Math.max(0.5, v + nor())) }]); M.r('function pintarPlan(){}'); const n = M.r('instElegidos().length'); M.r("instVota('finde',-1);instVota('finde',-1)"); const t = M.r('instElegidos().map(h=>h.tipo).join()'); M.r("instVota('primera',1)"); mira('deja de enseñar lo que no te interesa y pone delante lo que sí', n >= 2 && !/finde/.test(t) && M.r('instElegidos()[0].tipo') === 'primera', t) }
{ sem = 2; const M = monta(130, () => [8, 14, 19].map(h => ({ h: h + nor() * 0.3, km: [4 + nor(), 4 + nor()].map(v => Math.max(0.4, v)) })), () => 540 + nor() * 30); const t = Date.now(); M.r("instHallazgos();instHoras();instKm('a',0);instKm('b',0)"); mira('rápido', Date.now() - t < 900, (Date.now() - t) + ' ms') }
process.exit(mal ? 1 : 0)
