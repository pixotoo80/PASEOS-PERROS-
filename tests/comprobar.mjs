// Comprobación automática de PASEOS-PERROS.js antes de subir una versión (ver REPARAR.md, paso 6).
// Uso:  node tests/comprobar.mjs            (desde la carpeta del repositorio)
// 1) Comprobaciones básicas: sintaxis del script y del panel (JS_PANEL), Script.complete() al final, tamaño, «TRACTIVE KM».
// 2) Abre el panel con datos INVENTADOS (ninguna ubicación real) en un iPhone simulado (Playwright + Chromium) y mira:
//    que no haya errores de JavaScript, que nada se salga del ancho en ninguna pestaña, que el Duelo salga en Hoy y en
//    Actividad, y que la ficha de un perro se abra.
// Si falta Playwright o no se pueden bajar Leaflet/Chart.js de npm, la parte 2 se salta y se avisa (no cuenta como fallo).
// Sale con código 1 si algo falla.
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { execFileSync } from 'node:child_process'
import { createRequire } from 'node:module'

const RAIZ = path.resolve(path.dirname(new URL(import.meta.url).pathname), '..')
const SCRIPT = path.join(RAIZ, 'PASEOS-PERROS.js')
const TMP = fs.mkdtempSync(path.join(os.tmpdir(), 'pp-comprobar-'))
const fallos = [], avisos = []
const mal = t => { fallos.push(t); console.log('❌ ' + t) }
const bien = t => console.log('✅ ' + t)

// ---------- 1) básicas ----------
const src = fs.readFileSync(SCRIPT, 'utf8')
function sintaxis(nombre, codigo) {
  const f = path.join(TMP, nombre)
  fs.writeFileSync(f, codigo)
  try { execFileSync(process.execPath, ['--check', f], { stdio: 'pipe' }); bien('sintaxis ' + nombre) }
  catch (e) { mal('sintaxis ' + nombre + ': ' + String(e.stderr || e.message).split('\n').slice(0, 5).join(' ')) }
}
sintaxis('script.mjs', src)
// v186: nombre del sitio: manda el callejero oficial; el de Apple con «(otro municipio)» no se usa nunca
try {
  const z = src.slice(src.indexOf('const NOMBRE_USO ='), src.indexOf('// ---------- v183: peligros de la zona')) + src.slice(src.indexOf('const PUEBLOS ='), src.indexOf('const RE_PELIGRO'))
  const hace = (ign, ap) => new Function('Request', 'Location', 'esperar', 'distanciaKm', z + ';return nombreDe')(class { async loadJSON() { if (!ign) throw new Error('x'); return ign } }, { reverseGeocode: async () => { if (!ap) throw new Error('x'); return [ap] } }, () => new Promise(() => {}), (a, b) => Math.hypot((a[0] - b[0]) * 111, (a[1] - b[1]) * 80))
  const mal2 = { subLocality: 'Sitio (Ribadeo)', locality: 'Ribadeo', administrativeArea: 'Galicia', areasOfInterest: ['Sitio (Ribadeo)'] }, v = o => o && [o.pob, o.muni, o.prov, o.aoi].join('|'), casos = [
    [await hace({ poblacion: 'As Figueras', muni: 'Castropol', province: 'Asturias', lat: 43.531, lng: -7.031 }, mal2)(43.53, -7.03), 'Figueras|Castropol|Asturias|'],
    [await hace({ poblacion: 'X', muni: 'Castropol', province: 'Asturias', lat: 43.6, lng: -7.02 }, null)(43.5, -7.02), '|Castropol|Asturias|'],
    [await hace(null, mal2)(43.53, -7.03), 'Castropol|||'],
    [await hace({ poblacion: 'XIXÓN/GIJÓN', muni: 'Gijón/Xixón', province: 'Asturias', lat: 43.54, lng: -5.66 }, { areasOfInterest: ['Playa de San Lorenzo'] })(43.54, -5.66), null],
    [await hace(null, null)(43, -5), null]]
  const f = []; casos.forEach((c, i) => { if (i === 3) { if (!/\|Gijón\|Asturias\|Playa de San Lorenzo$/.test(v(c[0]))) f.push(i + ': ' + v(c[0])) } else if (v(c[0]) !== c[1]) f.push(i + ': ' + v(c[0])) })
  if (f.length) mal('nombre del sitio: ' + f.join(', ')); else bien('el nombre del sitio respeta el municipio (v186)')
} catch (e) { mal('nombre del sitio: ' + e.message) }
// v193: lector de registros de lobo (datos inventados)
try {
  const z = src.slice(src.indexOf('function leerLobo('), src.indexOf('// v193: lobos para el mapa')), lee = new Function(z + ';return leerLobo')(), b = { decimalLatitude: 43.1234, decimalLongitude: -5.4321, acceptedTaxonKey: 5219173, eventDate: '2025-03-02T10:00/2025-04-01', basisOfRecord: 'HUMAN_OBSERVATION' }, f = [], ok = (n, x, y) => { if (JSON.stringify(x) !== JSON.stringify(y)) f.push(n + ': ' + JSON.stringify(x)) }
  ok('normal', lee(b), [43.1234, -5.4321, '2025-03-02', 'visto o rastro', '', 0]); ok('perro', lee({ ...b, acceptedTaxonKey: 6164210 }), null); ok('borroso', lee({ ...b, coordinateUncertaintyInMeters: 27505 }), null)
  ok('cámara', lee({ ...b, decimalLatitude: 43.11, decimalLongitude: -5.48, basisOfRecord: 'MACHINE_OBSERVATION', locality: 'Pico <b>; Otro' }), [43.11, -5.48, '2025-03-02', 'cámara trampa', 'Pico b', 1])
  ok('corregida', lee({ ...b, occurrenceRemarks: 'Las coordenadas son 43.376/ -5.3203' }).slice(0, 2), [43.376, -5.3203]); ok('ganado', lee({ ...b, occurrenceRemarks: 'Predación al ganado oficialmente verificada' })[3], 'ataque al ganado')
  if (f.length) mal('lobos: ' + f.join(', ')); else bien('lobos: sin perros ni sitios borrosos (v193)')
} catch (e) { mal('lobos: ' + e.message) }
// v183: lector de prensa y sitios
try {
  const z = src.slice(src.indexOf('const PUEBLOS ='), src.indexOf('// v193: un registro de GBIF'))
  const { leerRSS } = new Function(z + ';return { leerRSS }')(), h = new Date('2026-12-25T12:00:00Z'), it = (t, d, f) => '<item><title><![CDATA[' + t + ']]></title><link>https://x.es/' + encodeURIComponent(t).slice(0, 20) + '</link><description><![CDATA[<p>' + (d || '') + '</p>]]></description><pubDate>' + (f || 'Thu, 24 Dec 2026 10:00:00 +0000') + '</pubDate></item>'
  const l = leerRSS('<rss><channel><title>Lobos</title>' + it('Una manada de lobos mata 3 ovejas en Navia') + it('Juan Lobo dimite en Gijón') + it('Dos mastines matan al perro de unos senderistas', 'Fue en Caso, junto a Laviana') + it('En todo caso, jabalíes en la playa') + it('Lobos viejos', '', 'Mon, 22 Sep 2025 10:00:00 +0000') + it('El alcalde inaugura un parque') + it('Hallan cebos con veneno en Santander &amp; Camargo') + it('Detenidos por una agresión sexual en manada en Gijón') + it('Batida de vecinos para buscar a un desaparecido en Tineo') + '</channel></rss>', 'X', +h)
  const v = l.map(n => n.pl.map(p => p[0]).join('+')).join(',')
  if (l.length !== 4 || v !== 'Navia,Laviana+Caso,,Santander+Camargo') mal('prensa: ' + l.length + ' ' + v); else bien('prensa: solo peligros recientes, con su sitio')
} catch (e) { mal('prensa: ' + e.message) }

const iP = src.indexOf('JS_PANEL'), jP = src.indexOf('String.raw`', iP) + 'String.raw`'.length, kP = src.indexOf('`', jP)
if (iP < 0 || jP < 11 || kP < 0) mal('no encuentro JS_PANEL'); else sintaxis('panel.js', src.slice(jP, kP))
if (!/Script\.complete\(\)\s*$/.test(src.trim() + '\n')) mal('no acaba en Script.complete()'); else bien('acaba en Script.complete()')
if (src.length <= 200000) mal('mide menos de 200000 caracteres'); else bien('tamaño ' + src.length)
if (/\brango\(\)/.test(src)) mal('hay un rango() sin periodo: usa rango(S.tipo, S.off)'); else bien('ningún rango() sin periodo')
if (src.indexOf('TRACTIVE KM') < 0) mal('falta «TRACTIVE KM»'); else bien('contiene «TRACTIVE KM»')
const vApp = (src.match(/const VERSION_APP = "(\d+)"/) || [])[1], vTxt = fs.readFileSync(path.join(RAIZ, 'version.txt'), 'utf8').trim()
if (vApp !== vTxt) mal('VERSION_APP (' + vApp + ') no coincide con version.txt (' + vTxt + ')'); else bien('versión ' + vApp)
try { JSON.parse(fs.readFileSync(path.join(RAIZ, 'arreglos.json'), 'utf8')); bien('arreglos.json válido') } catch (e) { mal('arreglos.json no es JSON válido') }

// ---------- 2) el panel en un iPhone simulado ----------
async function panel() {
  let pw
  try { pw = createRequire(import.meta.url)('playwright') } catch (e) { try { pw = createRequire(path.join(os.homedir(), 'x.js'))('playwright') } catch (e2) {} }
  if (!pw) { try { pw = createRequire('/usr/lib/node_modules/')('playwright') } catch (e) {} }
  if (!pw) { try { pw = createRequire(path.join(execFileSync('npm', ['root', '-g']).toString().trim(), 'x.js'))('playwright') } catch (e) {} }
  if (!pw) { try { pw = createRequire('/opt/npm-tools/x.js')('playwright') } catch (e) {} }
  if (!pw) { avisos.push('sin Playwright: no se ha probado el panel'); return }
  // Leaflet y Chart.js de npm (como los que usa la app)
  const libs = {}
  try {
    execFileSync('npm', ['pack', 'leaflet@1.9.4', 'chart.js@4', '--silent'], { cwd: TMP, stdio: 'pipe' })
    for (const f of fs.readdirSync(TMP).filter(f => f.endsWith('.tgz'))) { const d = path.join(TMP, f.replace(/\.tgz$/, '')); fs.mkdirSync(d); execFileSync('tar', ['xzf', path.join(TMP, f), '-C', d]) }
    const dir = n => path.join(TMP, fs.readdirSync(TMP).find(f => f.startsWith(n) && !f.endsWith('.tgz')), 'package', 'dist')
    libs['lib_leaflet.css'] = fs.readFileSync(path.join(dir('leaflet'), 'leaflet.css'), 'utf8')
    libs['lib_leaflet.js'] = fs.readFileSync(path.join(dir('leaflet'), 'leaflet.js'), 'utf8')
    libs['lib_chart.js'] = fs.readFileSync(path.join(dir('chart.js'), 'chart.umd.min.js'), 'utf8')
  } catch (e) { // sin internet: se prueba con los sustitutos, para no saltarse nunca las pantallas
    const m = await import('./libs-prueba.mjs'); libs['lib_leaflet.css'] = m.leafletCss; libs['lib_leaflet.js'] = m.leafletJs; libs['lib_chart.js'] = m.chartJs
    avisos.push('sin internet: el panel se prueba con mapas y gráficas de pega') }
  fs.writeFileSync(path.join(TMP, 'libs.json'), JSON.stringify(libs))

  // Se ejecuta el script de verdad con Scriptable simulado y se para justo antes de arrancar, para generar el panel
  const stub = `const _files={};
const _fm={documentsDirectory:()=>"/d",libraryDirectory:()=>"/d",joinPath:(a,b)=>a+"/"+b,fileExists:f=>f in _files,readString:f=>_files[f],writeString:(f,v)=>{_files[f]=v},isDirectory:()=>true,createDirectory:()=>{},isFileStoredIniCloud:()=>false,isFileDownloaded:()=>true,listContents:()=>[],fileSize:()=>0,remove:f=>{delete _files[f]},downloadFileFromiCloud:async()=>{},modificationDate:()=>new Date(),copy:()=>{},move:()=>{}};
globalThis.FileManager={local:()=>_fm,iCloud:()=>_fm};
const _any=new Proxy(function(){},{get:(t,k)=>k===Symbol.toPrimitive?()=>"":_any,apply:()=>_any,construct:()=>_any});
for (const k of ["Keychain","Device","Request","Notification","Alert","WebView","Script","config","args","Timer","Location","Speech","Safari","ListWidget","Color","Font","Image","DrawContext","Size","Point","Rect","QuickLook","UITable","UITableRow","Pasteboard","URLScheme","Photos","Calendar","CalendarEvent","Reminder","Data","LinearGradient"]) if(!(k in globalThis)) globalThis[k]=_any;
`
  const prueba = `
;(function(){
  const fs=process.getBuiltinModule('fs'), libs=JSON.parse(fs.readFileSync(${JSON.stringify(path.join(TMP, 'libs.json'))},'utf8'));
  const dias=[], paseos=[]; const hoy=new Date(); hoy.setHours(0,0,0,0);
  let seed=7; const rnd=()=>{seed=(seed*16807)%2147483647; return seed/2147483647;};
  for(let i=60;i>=0;i--){const d=new Date(hoy); d.setDate(d.getDate()-i); const dia=isoDia(d); dias.push(dia);
    for(const h of [8,13,19]){ if(i===0 && h>new Date().getHours()) continue; const ini=d.getTime()/1000+h*3600+rnd()*1800, min=20+rnd()*50;
      for(const id of ['choco','moa']){ const km=+(min/60*(3.5+rnd()*2.5)).toFixed(3); const ruta=[]; let la=40.0, lo=-3.0; for(let k=0;k<40;k++){la+=(rnd()-0.4)*0.0008; lo+=(rnd()-0.45)*0.0009; ruta.push([+la.toFixed(5),+lo.toFixed(5)])}
        paseos.push({perro:id,dia,inicio:Math.round(ini),fin:Math.round(ini+min*60),mov:Math.round(min*50),km,velMax:+(12+rnd()*16).toFixed(1),velMedia:+(km/(min*50/3600)).toFixed(1),estado:'ok',n:40,carr:Math.round(rnd()*120),nCarr:2,carrMax:20,ruta}); } } }
  _files[F_USR]=JSON.stringify({avisos:{semanal:false,mensual:false}}); // sin PDF automáticos (en la prueba no hay iPhone que los haga y su pantalla se queda encima)
  const datos={generado:Date.now(),rr:REGLAS_RECIENTES,version:VERSION_ANALISIS,ajustes:AJUSTES,perros:[{id:'choco',nombre:'CHOCO',color:'#E5484D'},{id:'moa',nombre:'MOA',color:'#3B82F6'}],dias,paseos,salud:{},saludMed:{},saludCrudo:{},lugares:[]};
  // dos trayectos que la app tomó por coche y se corrigieron a paseo en el mismo sitio: la app debe proponer una zona de correr
  datos.correcciones=[]; datos.paseos.slice(-12).filter(x=>x.perro==='choco').slice(0,2).forEach(x=>{x.estado0='coche'; datos.correcciones.push({perro:x.perro,inicio:x.inicio,fin:x.fin,estado:'ok'})});
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'panel.html'))}, htmlPanel(datos, libs));
  let sem=''; try { sem=textoSemana(datos); } catch(e) { sem='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'semana.txt'))}, sem);
  let mes=''; try { mes=textoDueloMes(datos, new Date()); } catch(e) { mes='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'mes.txt'))}, mes);
  let ex=''; try { const lp=new Date(); lp.setHours(0,0,0,0); lp.setDate(lp.getDate()-((lp.getDay()+6)%7)-7); ex=textoExactitudSemana(datos, lp); } catch(e) { ex='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'exact.txt'))}, ex);
  // collar congelado: Choco sin moverse (mismo punto) y Moa andando a su lado → aviso; los dos andando → nada
  let cg=''; try { const t0=1e9, quieto=[], anda=[], anda2=[]; for(let k=0;k<60;k++){ const t=t0+k*4; quieto.push({time:t,latlong:[40,-3]}); anda.push({time:t,latlong:[40+k*0.00005,-3]}); anda2.push({time:t,latlong:[40+k*0.00005,-3.0001]}); }
    const a=congeladoVivo(quieto,anda,t0+236), b=congeladoVivo(anda2,anda,t0+236); cg=(a&&a.congelado?'si':'no')+','+(b&&b.congelado?'si':'no'); } catch(e) { cg='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'congelado.txt'))}, cg);
  // pasos cortos: quieto con temblor de 6 m → casi 0 km; andando despacio (0,9 m/s, 30 min) en línea con curvas suaves → casi todo
  let pc=''; try { let sd=3; const r=()=>{sd=(sd*16807)%2147483647; return sd/2147483647-0.5;}; const t0=1.7e9, ky=1/110540, kx=1/(111320*Math.cos(40*Math.PI/180));
    const quieto=[], anda=[]; let x=0,y=0,ang=0, real=0;
    for(let k=0;k<450;k++){ const t=t0+k*4; quieto.push({time:t,latlong:[40+r()*12*ky,-3+r()*12*kx],pos_uncertainty:8});
      ang+=r()*0.25; const dx=Math.cos(ang)*3.6, dy=Math.sin(ang)*3.6; x+=dx; y+=dy; real+=3.6; anda.push({time:t,latlong:[40+(y+r()*4)*ky,-3+(x+r()*4)*kx],pos_uncertainty:8}); }
    const km=l=>analizar(l,800).filter(z=>z.estado==='ok').reduce((a,z)=>a+z.km,0);
    pc=km(quieto).toFixed(3)+','+km(anda).toFixed(3)+','+(real/1000).toFixed(3); } catch(e) { pc='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'pasos.txt'))}, pc);
  let qd=''; try { const l=[{perro:'a',inicio:0,fin:1000,n:50},{perro:'b',inicio:10,fin:990,n:40},{perro:'a',inicio:20,fin:990,n:60},{perro:'a',inicio:2000,fin:3000,n:5}]; const nq=quitarDobles(l); qd=nq+':'+l.map(x=>x.perro+x.n).join(','); } catch(e) { qd='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'dobles.txt'))}, qd);
  let sz=''; try { const ps=[]; const d0=Date.now()/1000; for(let i=0;i<6;i++){ const ini=d0-86400*(i+1), dia=isoDia(new Date(ini*1000)), r=[[40,-3],[40.01,-3]]; ps.push({perro:'choco',dia,inicio:ini,fin:ini+3600,km:2.1,estado:'ok',ruta:r},{perro:'moa',dia,inicio:ini+60,fin:ini+3600,km:3.0,estado:'ok',ruta:r}); }
    const S=sesgoCollaresS({perros:[{id:'choco',nombre:'CHOCO'},{id:'moa',nombre:'MOA'}],paseos:ps},14); sz=S.n+':'+(S.menos&&S.menos.id)+':'+S.pc; } catch(e) { sz='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'sesgo.txt'))}, sz);
  // punta: andando con saltos del GPS (se va 150 m en 15 s y vuelve poco a poco) → no llega a 25; con un sprint real de 27 km/h durante 30 s → sí
  let vp=''; try { const t0=1.7e9, ky=1/110540, kx=1/(111320*Math.cos(40*Math.PI/180)); const pmax=l=>analizar(l,800).filter(z=>z.estado==='ok').reduce((m,z)=>Math.max(m,z.velMax||0),0);
    const salto=[], sprint=[]; let x=0,t=t0;
    for(let k=0;k<240;k++){ t+=15; x+=1.4*15; const f=k%20, des=f>=10&&f<16?150*(1-(f-10)/6):0; salto.push({time:t,latlong:[40+des*ky,-3+x*kx],pos_uncertainty:10}); }
    x=0; t=t0; for(let k=0;k<120;k++){ t+=10; x+=1.4*10; sprint.push({time:t,latlong:[40,-3+x*kx],pos_uncertainty:8}); }
    for(let k=0;k<10;k++){ t+=3; x+=7.5*3; sprint.push({time:t,latlong:[40,-3+x*kx],pos_uncertainty:6}); }
    for(let k=0;k<120;k++){ t+=10; x+=1.4*10; sprint.push({time:t,latlong:[40,-3+x*kx],pos_uncertainty:8}); }
    const pc2=l=>analizar(l,800).filter(z=>z.estado==='ok').reduce((m,z)=>m+(z.carr||0),0); vp=pmax(salto).toFixed(1)+','+pmax(sprint).toFixed(1)+','+pc2(salto)+','+pc2(sprint); } catch(e) { vp='ERROR '+e.message; }
  fs.writeFileSync(${JSON.stringify(path.join(TMP, 'punta.txt'))}, vp);
  process.exit(0);
})();
`
  const marca = 'let MODO_SEGURO = false\n', k = src.indexOf(marca)
  if (k < 0) { mal('no encuentro «let MODO_SEGURO = false» para generar el panel'); return }
  const gen = path.join(TMP, 'gen.mjs')
  fs.writeFileSync(gen, stub + src.slice(0, k + marca.length) + prueba + src.slice(k + marca.length))
  try { execFileSync(process.execPath, [gen], { stdio: 'pipe', timeout: 120000 }) } catch (e) { mal('no se ha podido generar el panel: ' + String(e.stderr || e.message).split('\n').slice(0, 6).join(' ')); return }
  bien('panel generado')
  // Resumen del domingo: debe llevar el Duelo de la semana (en la prueba los dos pasean cada día; un lunes de madrugada aún no hay nada)
  const sem = fs.readFileSync(path.join(TMP, 'semana.txt'), 'utf8')
  if (/^ERROR/.test(sem)) mal('el resumen del domingo falla: ' + sem)
  else if (new Date().getDay() === 1 && new Date().getHours() < 9) bien('resumen del domingo (lunes temprano: sin duelo aún)')
  else if (!/Duelo de la semana/.test(sem) || !/Reto de la semana/.test(sem)) mal('el resumen del domingo no trae el Duelo')
  else bien('resumen del domingo con el Duelo')
  const mes = fs.readFileSync(path.join(TMP, 'mes.txt'), 'utf8')
  if (/^ERROR/.test(mes) || !/Duelo/.test(mes)) mal('el Duelo del mes falla: ' + mes); else bien('Duelo del mes')
  const ex = fs.readFileSync(path.join(TMP, 'exact.txt'), 'utf8')
  if (/^ERROR/.test(ex) || !/La semana pasada/.test(ex)) mal('el informe de exactitud falla: ' + ex); else bien('informe de exactitud')
  const pc = fs.readFileSync(path.join(TMP, 'pasos.txt'), 'utf8').split(',').map(Number)
  if (!(pc[0] < 0.05 && pc[1] > 0.85 * pc[2] && pc[1] < 1.1 * pc[2])) mal('pasos cortos: quieto ' + pc[0] + ' km, andando ' + pc[1] + ' de ' + pc[2] + ' km'); else bien('pasos cortos: quieto ' + pc[0] + ' km · andando despacio ' + pc[1] + ' de ' + pc[2] + ' km')
  const sz = fs.readFileSync(path.join(TMP, 'sesgo.txt'), 'utf8')
  if (sz !== '6:choco:30') mal('comparar los dos collares falla: ' + sz); else bien('detecta el collar que cuenta menos yendo juntos')
  const qd = fs.readFileSync(path.join(TMP, 'dobles.txt'), 'utf8')
  if (qd !== '1:b40,a60,a5') mal('quitar trayectos repetidos falla: ' + qd); else bien('un mismo rato no cuenta dos veces')
  const vp = fs.readFileSync(path.join(TMP, 'punta.txt'), 'utf8').split(',').map(Number)
  if (!(vp[2] === 0 && vp[3] >= 20)) mal('carreras: con saltos del GPS ' + vp[2] + ' s, con sprint real ' + vp[3] + ' s'); else bien('carreras: los saltos del GPS no cuentan como carrera (' + vp[2] + ' s) y el sprint real sí (' + vp[3] + ' s)')
  if (!(vp[0] < 25 && vp[1] >= 23 && vp[1] <= 31)) mal('velocidad punta: con saltos del GPS ' + vp[0] + ' km/h, con sprint real ' + vp[1] + ' km/h'); else bien('punta: un salto del GPS no da «Rayo» (' + vp[0] + ' km/h) y un sprint real sí (' + vp[1] + ' km/h)')
  const cg = fs.readFileSync(path.join(TMP, 'congelado.txt'), 'utf8')
  if (cg !== 'si,no') mal('el aviso de collar congelado en el directo falla: ' + cg); else bien('aviso de collar congelado en el directo')

  const b = await pw.chromium.launch().catch(() => pw.chromium.launch({ executablePath: '/usr/bin/google-chrome' }))
  try {
    const ctx = await b.newContext({ ...pw.devices['iPhone 13'], deviceScaleFactor: 1 })
    const p = await ctx.newPage(), errs = []
    p.on('pageerror', e => errs.push(e.message))
    await ctx.route(/^https?:/, r => r.abort()) // sin internet: los mapas y el tiempo no se piden
    await p.goto('file://' + path.join(TMP, 'panel.html')); await p.waitForTimeout(2000)
    await p.evaluate(() => { const g = document.getElementById('guia'); if (g) g.classList.remove('on') })
    // v212: editar con el dedo en el mapa de verdad: la lista, la salida verde, arrastrar, una actualización en medio y «falta el principio»
    if (/leaflet|1\.9\.4/.test(libs['lib_leaflet.js']) && !/version='prueba'/.test(libs['lib_leaflet.js'])) {
 const p = await ctx.newPage(); p.on('pageerror', x => errs.push(x.message)); await p.goto('file://' + path.join(TMP, 'panel.html')); await p.waitForTimeout(1500); await p.evaluate(() => { const g = document.getElementById('guia'); if (g) g.classList.remove('on') })
 const R = [], cdp = await ctx.newCDPSession(p), W = ms => p.waitForTimeout(ms)
 const tira = async (a, b2, n = 12) => { await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: a[0], y: a[1] }] }); await W(60); for (let i = 1; i <= n; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: a[0] + (b2[0] - a[0]) * i / n, y: a[1] + (b2[1] - a[1]) * i / n }] }); await W(25) } await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] }); await W(400) }
 const S0 = async () => R.push(await p.evaluate(() => ({ e: !!EDIT, modo: EDIT && EDIT.modo, km: EDIT && +(kmEdit()).toFixed(2), ini: EDIT && EDIT.x.inicio, fr: !!FR })))
 await p.evaluate(() => { const a = D.perros[0].id, b = D.perros[1].id, dia = iso(HOY), d0 = HOY.getTime() / 1000, t = h => d0 + h * 3600
  const R = (la, n, dx) => Array.from({ length: n }, (_, i) => [+(la + i * 0.0003).toFixed(6), +(-6.9 + (dx || 0) + Math.sin(i / 6) * 0.0006).toFixed(6)])
  const T = (perro, h, m, km, ruta, e) => ({ perro, dia, inicio: t(h), fin: t(h) + m * 60, km, velMedia: 10, velMax: 20, mov: m * 50, estado: e || 'ok', ruta })
  D.paseos = D.paseos.filter(x => x.dia !== dia).concat([T(a, 8.75, 13, 2.2, R(43.50, 60)), T(b, 8.75, 20, 2.1, R(43.5002, 60)), T(a, 9, 8, 2.2, R(43.52, 50)), T(a, 9.1, 6, 1.55, R(43.535, 40)), T(a, 9.2, 16, 8.3, R(43.55, 90), 'coche'), T(b, 9.2, 16, 8.4, R(43.55, 90), 'coche'), T(a, 9.65, 30, 0.25, R(43.548, 9)), T(b, 9.65, 25, 0.19, R(43.548, 8))]); irTab('rutas'); S.tipo = 'dia'; S.off = 0; todo(); mapaGrande(true) })
 await W(900); await p.evaluate(() => document.getElementById('edDiaBtn').click()); await W(700); await S0('1 lista'); const pt = async f => p.evaluate(f)

 const pos = (x, k) => p.evaluate(([h, k]) => { const y = D.paseos.find(z => z.dia === iso(HOY) && z.estado === 'ok' && Math.abs(z.inicio - HOY.getTime() / 1000 - h * 3600) < 5 && z.perro === D.perros[0].id), q = mapa.latLngToContainerPoint(y.ruta[k]), r = mapa.getContainer().getBoundingClientRect(); return [q.x + r.left, q.y + r.top] }, [x, k])
 const centra = (h, k) => p.evaluate(([h, k]) => { const y = D.paseos.find(z => z.dia === iso(HOY) && Math.abs(z.inicio - HOY.getTime() / 1000 - h * 3600) < 5); mapa.setView(y.ruta[k], 15, { animate: false }); mapa.panBy([0, 150], { animate: false }) }, [h, k])
 const abre = () => p.evaluate(() => { if (EDIT) salirEdicion(); cerrarFichaR(); document.getElementById('edDiaBtn').click() })
 await centra(8.75, 0); await W(300); let q = await pos(8.75, 0); await p.touchscreen.tap(...q); await W(1000); await S0('2 lista abierta, toco la salida verde ' + q.map(Math.round))
 const hx = () => pt(() => { const r = [...document.querySelectorAll('.hExt')][0].getBoundingClientRect(); return [r.left + 20, r.top + 20] })
 let h = await hx(); await tira(h, [h[0] + 45, h[1] - 8]); await S0('3 arrastro Salida hacia fuera'); await p.evaluate(() => actualizar(JSON.parse(JSON.stringify(D)))); await W(600); h = await hx(); await tira(h, [h[0] - 30, h[1] - 20]); await S0('4 actualización y arrastro otra vez')
 h = await hx(); await p.touchscreen.tap(...h); await W(900); await S0('5 toco Salida sin arrastrar'); h = await hx(); await tira(h, [h[0] + 30, h[1] - 30]); await S0('6 arrastro Salida nueva'); await p.evaluate(() => document.getElementById('atSi').click()); await W(500); await S0('7 guardo'); const gu = await pt(() => COLA.filter(m => m.tipo === 'edicion').map(m => [m.ed.perro, m.ed.km, m.ed.mas]).join(' | '))
 await abre(); await W(200); await centra(9, 25); await W(300); await p.touchscreen.tap(...(await pos(9, 25))); await W(900); await S0('8 lista abierta, toco la línea'); await p.evaluate(() => salirEdicion()); await W(200)
 await centra(9, 25); await W(200); await p.touchscreen.tap(...(await pos(9, 20))); await W(900); await S0('9 sin lista, toco la línea: ficha')

      const q1 = (n, c) => { if (!c) mal('editar con el dedo: ' + n + ' ' + JSON.stringify(R)) }, n0 = fallos.length
      q1('tocar la salida con la lista abierta no edita', R[1].e && !R[1].fr); q1('arrastrar la salida no alarga', R[2].km > R[1].km + 0.2); q1('tras una actualización no se puede arrastrar', R[3].e && R[3].km !== R[2].km); q1('tocar Salida no abre «falta el principio»', R[4].modo === 'atras'); q1('no se guarda a los dos: ' + gu, !R[6].e && gu.split('|').length === 2); q1('tocar la línea con la lista abierta no edita', R[7].e && !R[7].fr); q1('sin lista, tocar la línea no abre la ficha', R[8].fr && !R[8].e)
      if (fallos.length === n0) bien('editar con el dedo en el mapa: lista, salida, arrastrar y guardar (v212)'); await p.close()
    }
    const ancho = () => p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)
    const tabs = await p.evaluate(() => [...document.querySelectorAll('.tabbar button[data-tab]')].filter(b => b.offsetParent).map(b => b.getAttribute('data-tab')))
    if (tabs.length > 5) mal('hay ' + tabs.length + ' pestañas abajo (como mucho 5)'); else bien(tabs.length + ' pestañas abajo')
    for (const t of ['hoy', 'tiempo', 'paseos', 'mapa', 'directo', 'llamar', 'salud', 'collares']) {
      await p.evaluate(t => irTab(t), t); await p.waitForTimeout(900)
      const a = await ancho(); if (a > 1) mal('pestaña ' + t + ': algo se sale ' + a + ' px por la derecha'); else bien('pestaña ' + t + ' cabe en el ancho')
    }
    await p.evaluate(() => irTab('hoy')); await p.waitForTimeout(800)
    if (!(await p.evaluate(() => { const c = document.getElementById('dueloCard'); return !!(c && c.offsetParent) }))) mal('el Duelo no sale en Hoy'); else bien('Duelo en Hoy')
    if (!(await p.evaluate(() => { const c = document.getElementById('exCard'); return !!(c && c.offsetParent && document.querySelectorAll('#exC .exD').length) }))) mal('«¿Cuadran los km?» no sale en Hoy'); else bien('¿Cuadran los km? en Hoy')
    // Directo: los km de Hoy y el Duelo de hoy tienen que subir solos con cada dato del directo
    const vivoOk = await p.evaluate(() => {
      // los paseos de prueba que empiecen dentro del rato del directo se sustituyen por él: se quitan antes de medir (si no, la prueba depende de la hora)
      const ini0 = Date.now() - 20 * 60000; D.paseos = D.paseos.filter(x => x.inicio < ini0 / 1000 - 60); todo();
      irTab('hoy'); const km0 = parseFloat(document.querySelector('.hoyHero .big').textContent.replace(',', '.'));
      VIVO = { activo: true, inicio: ini0, trazo: {}, ult: {}, datos: null };
      try { ponerVivo({ perros: [{ id: 'choco', km: 2.4, mov: 900, velMax: 24, ruta: [], n: 90 }, { id: 'moa', km: 2.1, mov: 880, velMax: 27, ruta: [], n: 88 }] }); } catch (e) {}
      const km1 = parseFloat(document.querySelector('.hoyHero .big').textContent.replace(',', '.')), du = document.getElementById('dueloSub').textContent;
      D.paseos = D.paseos.filter(x => !x.vivo); VIVO = null; VIVO_V++; todo();
      return km1 > km0 + 4 && /directo/.test(du) ? 'ok' : 'km ' + km0 + ' → ' + km1 + ', duelo «' + du + '»';
    })
    if (vivoOk !== 'ok') mal('Hoy no se actualiza en vivo con el directo: ' + vivoOk); else bien('Hoy y el Duelo en vivo con el directo')
    // Volver a la app tras cerrarse en segundo plano a mitad de paseo: los marcadores no pueden volver a cero
    const volverOk = await p.evaluate(() => {
      irTab('hoy'); const base = JSON.parse(JSON.stringify(D)), km0 = parseFloat(document.querySelector('.hoyHero .big').textContent.replace(',', '.'));
      VIVO = null; VIVO_PREV = null;
      actualizar(Object.assign({}, base, { generado: Date.now() - 30 * 60000, vivoPrev: { inicio: Date.now() - 25 * 60000, t: Date.now() - 60000, perros: [{ id: 'choco', km: 3.1, mov: 1200, velMax: 25, n: 100 }, { id: 'moa', km: 2.9, mov: 1180, velMax: 27, n: 98 }] } }));
      const km1 = parseFloat(document.querySelector('.hoyHero .big').textContent.replace(',', '.'));
      // y cuando llegan los datos calculados después, se quita (no se cuenta dos veces)
      actualizar(Object.assign({}, base, { generado: Date.now(), vivoPrev: null }));
      const km2 = parseFloat(document.querySelector('.hoyHero .big').textContent.replace(',', '.'));
      return km1 > km0 + 5.5 && Math.abs(km2 - km0) < 0.05 ? 'ok' : km0 + ' → ' + km1 + ' → ' + km2;
    })
    if (volverOk !== 'ok') mal('al volver a la app los km de hoy no se conservan: ' + volverOk); else bien('al volver a la app se conservan los km del directo')
    if (!(await p.evaluate(() => /Zona de correr/.test((document.getElementById('exC') || {}).textContent || '')))) mal('no propone la zona de correr'); else bien('propone zona de correr')
    await p.evaluate(() => irTab('paseos')); await p.waitForTimeout(600)
    await p.click('button[data-t="semana"]', { force: true }); await p.waitForTimeout(1000)
    if (!(await p.evaluate(() => { const c = document.getElementById('duelo2Card'); return !!(c && c.offsetParent) }))) mal('el Duelo no sale en Actividad (semana)'); else bien('Duelo en Actividad')
    if (await p.evaluate(() => typeof abrirFicha === 'function')) {
      await p.evaluate(() => abrirFicha(D.perros[0].id)); await p.waitForTimeout(600)
      if (!(await p.evaluate(() => { const f = document.getElementById('ficha'); return !!(f && f.classList.contains('on') && f.textContent.length > 50) }))) mal('la ficha del perro no se abre'); else bien('ficha del perro')
      await p.evaluate(() => cerrarFicha())
    }
    // v144: una tarjeta plegada no se calcula hasta abrirla, y al abrirla sale igual que si no se hubiera plegado
    const plegOk = await p.evaluate(() => {
      irTab('hoy'); PLEG.cargaCard = false; todo(); const antes = document.getElementById('carga').innerHTML;
      PLEG.cargaCard = true; document.getElementById('carga').innerHTML = ''; todo();
      const vacia = document.getElementById('carga').innerHTML === '' && !!PEND.cargaCard;
      document.querySelector('#cargaCard > h2').click();
      const despues = document.getElementById('carga').innerHTML;
      return vacia && antes.length > 20 && despues === antes ? 'ok' : 'vacía al plegar: ' + vacia + ', igual al abrir: ' + (despues === antes);
    })
    if (plegOk !== 'ok') mal('tarjetas plegadas: ' + plegOk); else bien('las tarjetas plegadas se calculan al abrirlas y salen igual')
    // v144: GPX con todos los paseos del día (solo los «ok»)
    const gpxOk = await p.evaluate(() => {
      const ok = D.paseos.filter(x => x.estado === 'ok' && x.ruta && x.ruta.length >= 2), por = {}
      ok.forEach(x => { const k = x.perro + x.dia; por[k] = (por[k] || 0) + 1 })
      const x = ok.find(y => por[y.perro + y.dia] > 1); if (!x) return 'sin día con 2 paseos en los datos de prueba'
      const l = paseosDiaGpx(x); return l.length === por[x.perro + x.dia] && l.every(y => y.estado === 'ok' && y.perro === x.perro && y.dia === x.dia) ? 'ok' : 'salen ' + l.length
    })
    if (gpxOk !== 'ok') mal('GPX del día: ' + gpxOk); else bien('GPX del día junta solo los paseos de ese perro y día')
    // v148: esta semana frente a la anterior y costumbres, en Actividad › semana
    await p.evaluate(() => { irTab('paseos'); S.tipo = 'semana'; S.off = 0; todo(); }); await p.waitForTimeout(400)
    const semOk = await p.evaluate(() => { const c = document.getElementById('semVsCard'), h = document.getElementById('habCard'); return (c && c.offsetParent && document.querySelectorAll('#semVsC .cmpR').length === D.perros.length ? 'ok' : 'semana vs anterior no sale') + (h && h.offsetParent && document.getElementById('habC').textContent.length > 20 ? '' : ' · costumbres no sale') })
    if (semOk !== 'ok') mal(semOk); else bien('Actividad: esta semana frente a la anterior y costumbres')
    // v167: consultas a Tractive y límite aprendido, en vivo en el directo y en Más
    const petOk = await p.evaluate(() => {
      const V0 = VIVO; let r = 'ok'
      try {
        VIVO = { activo: true, inicio: Date.now() - 600000, trazo: {}, ult: {}, vel: {}, est: {}, caidoVoz: {} }
        vivoDiag({ pos: {}, n: {}, err: '', tDatos: 0, tPos: 0, pets: { n: 321, cortes: 3, min: 7, ayer: null, dias: { '2026-12-24': { n: 900, c: 12 }, '2026-12-23': { n: null, c: 4 } }, lim: { sep: 4500, tope: 24, bien: 45, gaps: { '2.5': [9, 3], '4.5': [80, 0], '10': [40, 0] }, mins: {} } } })
        const t = document.getElementById('vDiag').textContent; pintarCopiaLin(); const m = (document.getElementById('copiaLin') || {}).textContent || ''
        if (!/321/.test(t) || !/4,5 s/.test(t) || !/12 por minuto/.test(t)) r = 'directo «' + t + '»'; else if (!/321/.test(m) || !/4,5 s/.test(m) || /Historial de consultas/.test(m)) r = 'Más «' + m + '»'
      } catch (e) { r = e.message }
      VIVO = V0; PETS_V = null; return r
    })
    if (petOk !== 'ok') mal('consultas a Tractive: ' + petOk); else bien('consultas a Tractive y límite aprendido, en vivo en el directo y en Más')
    // v169: con los datos del directo abiertos nada se monta
    const detOk = await p.evaluate(async () => {
      const V0 = VIVO, v = document.getElementById('vivo'), T0 = TAB; let r = 'ok'
      try {
        irTab('directo'); abrirVivo(Date.now() - 110000); if (!v.classList.contains('det')) document.getElementById('vDet').click()
        vivoDiag({ pos: {}, n: {}, err: '', tDatos: 0, tPos: 0, pets: { n: 321, cortes: 3, min: 7, lim: { sep: 4500, tope: 24, bien: 45 } } })
        await new Promise(o => setTimeout(o, 300)); ajustaDet()
        const id = D.perros[1].id, u0 = VIVO.ult[id]; ponerPos([{ id, lat: 10, lon: 10, t: Date.now() / 1000 - 660, prec: 1, sensor: 'GPS' }]); await new Promise(o => setTimeout(o, 200)); pintarVivo()
        const vg = document.getElementById('vGrid').textContent
        if (/Excelente/.test(vg) || !/ninguna · su collar no envía desde hace 11 min/.test(vg)) return 'un collar mudo sale con señal: ' + vg.slice(0, 300)
        const c = q => document.querySelector(q).getBoundingClientRect(), t = c('#vTop'), h = c('#vivo .vHoja')
        if (!t.height || !h.height) r = 'no se ve'; else if (h.top < t.bottom) r = 'tapa el cronómetro (' + Math.round(t.bottom - h.top) + ' px)'
        if (c('#vivo .vBotones').height || c('#biciFab').height) r += ' · botones a la vista'
      } catch (e) { r = e.message }
      return r
    })
    if (process.env.FOTO) await p.screenshot({ path: process.env.FOTO })
    await p.evaluate(() => { try { document.getElementById('vDet').click(); VIVO = null; COLA.length = 0; irTab('hoy') } catch (e) {} })
    if (detOk !== 'ok') mal('datos del directo abiertos: ' + detOk); else bien('datos del directo abiertos: ni tapan el reloj ni se montan con los botones')
    // v178: la escena cambia cada día, se repite igual para un mismo día y no lleva valores rotos; postales y descanso
    const escOk = await p.evaluate(async () => {
      const f = [], l = D.perros.map((x, i) => ({ id: x.id, color: x.color, f: 0.4 + i * 0.4 })), vistos = new Set(), lim = s => s.replace(/escC\d+/g, ''); let ant = ''
      for (let i = 0; i < 2860; i++) { const E = escDia(new Date(2026, 11, 25 + i, 12)), k = [E.sitio, E.animal, E.flor, E.cielo].join('|'); if (vistos.has(k)) { f.push('se repite a los ' + i + ' días'); break } vistos.add(k) }
      for (let i = 0; i < 400; i++) { const d = new Date(2026, 11, 25 + i, (i * 5) % 24, 20), s = lim(escena(l, d, true)); if (/undefined|NaN|null/.test(s)) { f.push('valor roto el ' + iso(d)); break } if (s === ant) f.push('dos días iguales'); ant = s; if (s !== lim(escena(l, d, true))) { f.push('no sale igual dos veces'); break } if (new DOMParser().parseFromString(s, 'image/svg+xml').querySelector('parsererror')) { f.push('dibujo mal escrito ' + iso(d)); break } }
      irTab('hoy'); todo(); await new Promise(r => setTimeout(r, 300))
      abreHoja('postalCard') // v181: Postales es una tecla y se calcula al abrirla
      if (document.querySelectorAll('#postales [data-post]').length !== 8) f.push('postales')
      verPostal(1); if (!document.querySelector('#postVer.on svg')) f.push('postal en grande'); document.querySelector('#postVer [data-pv=x]').click(); if (document.querySelector('#postVer.on')) f.push('la postal no se cierra')
      COLA.length = 0; compartirPostal(0); for (let i = 0; i < 40 && !COLA.some(m => m.tipo === 'postal'); i++) await new Promise(r => setTimeout(r, 100))
      const m = COLA.find(x => x.tipo === 'postal'); if (!m || !(m.n > 5000) || (window.POSTAL_B64 || '').length !== m.n) f.push('compartir la postal'); COLA.length = 0
      const P0 = D.paseos, hoy = iso(HOY), id = D.perros[0].id; D.paseos = P0.filter(x => x.dia !== hoy && x.perro === id).map(x => Object.assign({}, x, { km: 1 })).concat([{ perro: id, dia: hoy, inicio: Date.now() / 1000 - 3600, fin: Date.now() / 1000, km: 20, estado: 'ok' }])
      if (!/más del doble/.test(descansoTxt())) f.push('descanso: «' + descansoTxt() + '»'); D.paseos = D.paseos.filter(x => x.dia !== hoy); if (descansoTxt()) f.push('descanso sin motivo'); D.paseos = P0; todo()
      return f.join(', ') || 'ok'
    })
    if (escOk !== 'ok') mal('escena del día: ' + escOk); else bien('la escena cambia cada día sin repetirse en 2860; postales, compartir y descanso')
    // v179: perro con otra persona, ver a todos y álbum
    const apOk = await p.evaluate(async () => {
      const f = [], V0 = VIVO, Y0 = YO, N0 = Date.now, a = D.perros[0].id, b = D.perros[1].id, hab = re => COLA.filter(m => m.tipo === 'hablar' && re.test(m.txt)).length; let av = 0
      try {
        Date.now = () => N0() + av; irTab('directo'); abrirVivo(Date.now() - 60000); await new Promise(r => setTimeout(r, 300)); if (document.getElementById('vivo').classList.contains('det')) document.getElementById('vDet').click()
        const paso = lat => { const t = Date.now() / 1000; YO = { lat: 40, lon: -3, t: Date.now() }; [[a, 40], [b, lat]].forEach(z => { VIVO.ult[z[0]] = { id: z[0], lat: z[1], lon: -3, t, prec: 5 } }); ponerVivo({ perros: [{ id: a, km: 0.2, ruta: [] }, { id: b, km: 0.2, ruta: [] }] }); pintarMapaVivo() }
        COLA.length = 0; for (let i = 0; i < 30; i++) { paso(40.017); av += 60000 } // media hora a 1,9 km
        const nom = nomC(D.perros[1]), re = new RegExp(nom + ' está a 1,9 kilómetros'), n = hab(re); if (n < 4 || n > 7) f.push('avisos de lejos en 30 min: ' + n)
        const w = document.documentElement.scrollWidth - document.documentElement.clientWidth; if (w > 1) f.push('se sale ' + w + ' px')
        if (!document.getElementById('vTodos').offsetParent) f.push('no sale «Ver a todos»'); document.getElementById('vTodos').click(); if (seguirV) f.push('ver a todos no suelta el mapa')
        const bt = () => document.querySelector('#vCompacto [data-aparte="' + b + '"]'); if (!bt() || document.querySelector('#vCompacto [data-aparte="' + a + '"]')) f.push('botón de aparte'); for (let k = 0; k < 2; k++) { const B = bt().getBoundingClientRect(), K = bt().closest('.vcP').querySelector('.vcKm').getBoundingClientRect(); if (B.right > K.left + 1) f.push('el botón pisa los km ' + Math.round(B.right - K.left) + ' px'); if (!k) bt().click() } if (VIVO.sigue === b) f.push('el botón mueve el mapa')
        COLA.length = 0; for (let i = 0; i < 30; i++) { paso(40.017); av += 60000 } if (hab(/está a/)) f.push('sigue avisando aparte'); if (!bt()) f.push('no se puede quitar')
        paso(40.0002); if (esAparte(b) || !hab(/ya está cerca/)) f.push('al volver no se quita'); if (bt()) f.push('botón estando cerca'); if (document.getElementById('vTodos').offsetParent) f.push('ver a todos estando juntos')
      } catch (e) { f.push(e.message) }
      Date.now = N0; YO = Y0; VIVO = V0; COLA.length = 0; localStorage.removeItem('pp_aparte'); document.getElementById('vivo').classList.remove('on'); D.paseos = D.paseos.filter(x => !x.vivo); irTab('hoy'); await new Promise(r => setTimeout(r, 300))
      const H0 = HOY, P0 = D.paseos; HOY = new Date(2027, 0, 20); D.paseos = []; for (let i = 0; i < 27; i++) if (i % 2) D.paseos.push({ perro: a, dia: iso(new Date(2026, 11, 25 + i)), km: 5, estado: 'ok' }); const A = album(); if (A.dias !== 13 || !A.nS || !A.nA) f.push('álbum ' + JSON.stringify([A.dias, A.nS, A.nA])); HOY = H0; D.paseos = P0
      verAlbum(); if (document.querySelectorAll('#postVer .alC').length !== 24) f.push('álbum sin casillas'); document.querySelector('#postVer .pvX').click()
      return f.join(', ') || 'ok'
    })
    if (apOk !== 'ok') mal('v179: ' + apOk); else bien('perro con otra persona, ver a todos y álbum')
    // v176: sin un directo en marcha la app no habla sola
    const vozOk = await p.evaluate(() => {
      const V0 = VIVO, n = () => COLA.filter(m => m.tipo === 'hablar').length, f = []; COLA.length = 0
      const caso = (v, forzar, espera, nom) => { VIVO = v; COLA.length = 0; hablar('x', forzar); if (n() !== espera) f.push(nom) }
      caso(null, false, 0, 'habla sin directo'); caso({ activo: false }, false, 0, 'habla con el paseo terminado'); caso({ activo: true, pausa: 1 }, false, 0, 'habla en pausa')
      caso({ activo: true }, false, 1, 'calla en el directo'); caso(null, true, 1, 'calla lo que pide un botón')
      COLA.length = 0; VIVO = V0; return f.join(', ') || 'ok'
    })
    if (vozOk !== 'ok') mal('voz: ' + vozOk); else bien('fuera del directo la app no habla sola')
    const hablan = src.split('\n').filter(l => /Speech\.speak\(/.test(l)).length
    if (hablan !== 3) mal('hay ' + hablan + ' sitios del script que hablan y deben ser 3 (resumen del domingo, frases del panel y final del paseo)'); else bien('ningún aviso del script habla por su cuenta')
    // v174: tocar a un perro lleva el mapa a él y le sigue; mover el mapa lo suelta; luz y pitido no lo mueven
    const verOk = await p.evaluate(async () => {
      const V0 = VIVO, cv = centroVisible, f = [], es = m => new Promise(o => setTimeout(o, m)); let r
      try {
        irTab('directo'); abrirVivo(Date.now() - 110000); await es(400); if (document.getElementById('vivo').classList.contains('det')) document.getElementById('vDet').click()
        const [a, b] = D.perros.map(x => x.id), t = Date.now() / 1000; let fin = null
        centroVisible = ll => { fin = ll; return ll }
        ponerPos([{ id: a, lat: 40, lon: -3, t, prec: 5 }, { id: b, lat: 40.02, lon: -3, t, prec: 5 }]); if (!fin || Math.abs(fin[0] - 40) > 1e-6) f.push('sin tocar no sigue al primero')
        const fila = id => document.querySelector('#vCompacto [data-ver="' + id + '"]'), en = la => Math.abs(mapaV.getCenter().lat - la) < 1e-6
        fila(b).querySelector('.vcN b').click(); if (!en(40.02) || VIVO.sigue !== b) f.push('no va al segundo')
        if (!/2B|rgba/.test(fila(b).getAttribute('style') || '')) f.push('sin marcar')
        fin = null; ponerPos([{ id: a, lat: 40.00001, lon: -3, t: t + 5, prec: 5 }]); if (!fin || Math.abs(fin[0] - 40.02) > 1e-6) f.push('no le sigue')
        if (!/Seguir a /.test(document.getElementById('vCentrar').textContent)) f.push('botón Seguir')
        fila(a).querySelector('button').click(); if (VIVO.sigue !== b) f.push('la luz mueve el mapa')
        fila(a).click(); if (VIVO.sigue !== a || !en(40.00001) && !en(40)) f.push('no vuelve al primero')
        seguirV = false; fin = null; pintarMapaVivo(); if (fin) f.push('no se suelta')
        document.getElementById('vDet').click(); document.querySelector('#vGrid [data-ver="' + b + '"]').click(); if (document.getElementById('vivo').classList.contains('det') || !en(40.02)) f.push('con todos los datos abiertos')
        delete VIVO.ult[b]; VIVO.sigue = a; verPerro(b); if (VIVO.sigue !== a) f.push('sin posición')
        document.getElementById('vivo').classList.remove('on'); VIVO = null; const A0 = AHORA; AHORA = { collares: [{ id: b, pos: { lat: 40.03, lon: -3, t } }] }; pintarDirInicio()
        document.querySelector('#dirInicio [data-ver="' + b + '"]').click(); if (!en(40.03)) f.push('antes de salir'); AHORA = A0
        r = f.join(', ') || 'ok'
      } catch (e) { r = e.message }
      centroVisible = cv; COLA.length = 0; document.getElementById('vivo').classList.remove('on'); VIVO = V0; for (const k in KFV) delete KFV[k]; irTab('hoy'); return r
    })
    if (verOk !== 'ok') mal('tocar a un perro en el directo: ' + verOk); else bien('tocar a un perro lleva el mapa a él y le sigue')
    // v214: el directo se abre donde estás tú, nunca en un sitio fijo
    const iniOk = await p.evaluate(async () => {
      const V0 = VIVO, A0 = AHORA, Y0 = YO, G0 = TY.guardado, P0 = D.paseos, f = [], es = m => new Promise(o => setTimeout(o, m)), lejos = (la, lo) => distM([mapaV.getCenter().lat, mapaV.getCenter().lng], [la, lo]); let r
      try {
        irTab('hoy'); VIVO = null; AHORA = null; YO = null; TY.guardado = null; D.paseos = []; if (sitioInicio()) f.push('inventa sitio')
        D.paseos = P0; yoGuardado({ lat: 41, lon: -4, t: Date.now() - 3600000 }); irTab('directo'); await es(150); if (lejos(41, -4) > 1500) f.push('no va a lo último guardado')
        AHORA = { collares: [{ id: D.perros[0].id, pos: { lat: 42, lon: -5, t: Date.now() / 1000 } }] }; pintarDirInicio(); await es(150); if (lejos(41, -4) > 1500) f.push('se va al perro')
        ponerYo({ lat: 41.5, lon: -4.5, prec: 10, t: Date.now() }); await es(150); if (lejos(41.5, -4.5) > 1500) f.push('no va a ti al llegar tu posición')
        mapaV.setView([41.6, -4.6], 15, { animate: false }); ponerYo({ lat: 41.5001, lon: -4.5, prec: 10, t: Date.now() + 1 }); await es(150); if (lejos(41.6, -4.6) > 50) f.push('se mueve solo después')
        irTab('hoy'); YO = null; irTab('directo'); await es(150); mapaV.fire('dragstart'); mapaV.setView([41.6, -4.6], 15, { animate: false }); ponerYo({ lat: 41.5, lon: -4.5, prec: 10, t: Date.now() }); await es(150); if (lejos(41.6, -4.6) > 50) f.push('pisa lo que has movido tú')
        AHORA.collares[0].pos.t -= 7200; ponerYo({ lat: 41.5, lon: -4.5, prec: 10, t: Date.now() }); abrirVivo(Date.now()); await es(400); if (lejos(41.5, -4.5) > 1500) f.push('al empezar no va a ti')
        ponerPos([{ id: D.perros[0].id, lat: 41.51, lon: -4.5, t: Date.now() / 1000, prec: 5 }]); await es(1200); if (lejos(41.51, -4.5) > 600) f.push('en marcha no sigue al perro')
        r = f.join(', ') || 'ok'
      } catch (e) { r = e.message }
      COLA.length = 0; document.getElementById('vivo').classList.remove('on'); clearInterval(tReloj); VIVO = V0; AHORA = A0; YO = Y0; TY.guardado = G0; D.paseos = P0; for (const k in KFV) delete KFV[k]; irTab('hoy'); return r
    })
    if (iniOk !== 'ok') mal('dónde se abre el directo: ' + iniOk); else bien('el directo se abre donde estás tú (v214)')
    // v170: quietos (con el baile del GPS y ±1 m declarado) no hay velocidad; andando y dando vueltas cerca, sí
    const velOk = await p.evaluate(() => {
      const V0 = VIVO, id = D.perros[0].id; let sem = 7; const az = () => (sem = sem * 16807 % 2147483647) / 2147483647, g = () => Math.sqrt(-2 * Math.log(az())) * Math.cos(6.2832 * az())
      const prueba = (fn, paso) => { let con = 0, n = 0, suma = 0, ex = 0, ey = 0; const f = Math.exp(-paso / 40), h = Math.sqrt(1 - f * f) * 5, t0 = Date.now() / 1000 - 3600
        VIVO = { activo: true, inicio: t0 * 1000, trazo: {}, ult: {}, vel: {}, rumbo: {}, est: {}, caidoVoz: {} }; for (const k in KFV) delete KFV[k]
        for (let s = 0; s < 3000; s += paso) { ex = ex * f + g() * h; ey = ey * f + g() * h; const c = fn(s); try { ponerPos([{ id, lat: 43 + (c[1] + ey) / 110540, lon: -7 + (c[0] + ex) / 81400, t: t0 + s, prec: 1, sensor: 'GPS' }]) } catch (e) { return 'error ' + e.message } if (s > 120) { n++; if (VIVO.vel[id]) { con++; suma += VIVO.vel[id] } } }
        return [con / n, con ? suma / con : 0] }
      const r = []; for (const paso of [4, 20]) r.push(prueba(() => [0, 0], paso), prueba(s => [3 / 3.6 * s, 0], paso), prueba(s => [20 * Math.cos(s * 0.06), 20 * Math.sin(s * 0.06)], paso))
      VIVO = V0; for (const k in KFV) delete KFV[k]
      const txt = r.map(x => typeof x === 'string' ? x : Math.round(x[0] * 100) + ' % a ' + x[1].toFixed(1)).join(' · ')
      return (r.every(x => typeof x !== 'string') && r[0][0] < 0.08 && r[3][0] < 0.08 && r[1][0] > 0.9 && r[4][0] > 0.9 && r[2][0] > 0.8 ? 'ok ' : 'mal ') + txt
    })
    if (!/^ok/.test(velOk)) mal('velocidad con los perros quietos: ' + velOk); else bien('quietos no marcan velocidad y andando sí · ' + velOk.slice(3))
    // v148: resumen al terminar el directo, con los km de cada uno (sin igualar) y compartir sin mapa
    const resOk = await p.evaluate(() => {
      const V0 = VIVO; VIVO = { activo: false, inicio: Date.now() - 40 * 60000, fin: Date.now(), trazo: {}, ult: {}, vel: {}, alt2: {}, datos: { perros: [{ id: D.perros[0].id, km: 2.4, mov: 1800, velMax: 20, velMedia: 4.8 }, { id: D.perros[1].id, km: 2.1, mov: 1750, velMax: 18, velMedia: 4.3 }] } }
      try { pintarVivo() } catch (e) {}
      const t = (document.getElementById('vResumen') || {}).textContent || '', n0 = COLA.length
      try { document.getElementById('vrComp').click() } catch (e) {}
      const m = COLA[COLA.length - 1]; VIVO = V0
      return /2,40 km/.test(t) && /2,10 km/.test(t) && /tiró más/.test(t) && COLA.length === n0 + 1 && m.sinMapa && !m.rutas ? 'ok' : 'texto «' + t.slice(0, 120) + '»'
    })
    if (resOk !== 'ok') mal('resumen al terminar el directo: ' + resOk); else bien('resumen al terminar el directo (sin mapa al compartir)')
    // v149: Salud con resumen arriba y el detalle plegado; la gráfica de peso se pinta al desplegarla
    const saludOk = await p.evaluate(() => {
      irTab('descanso'); const r = !!document.getElementById('saludRes').offsetParent, n = document.querySelectorAll('#saludResC .srP').length
      irTab('cartilla'); const cr = document.getElementById('cartRes'), pa = document.querySelector('#cartPesoAct > h2')
      let graf = true; if (pa && PLEG.cartPesoAct) { pa.click(); graf = !PEND.cartPesoAct }
      return r && n === D.perros.length && cr && cr.offsetParent && graf ? 'ok' : 'resumen ' + n + ', cartilla ' + !!(cr && cr.offsetParent) + ', gráfica ' + graf
    })
    if (saludOk !== 'ok') mal('Salud: ' + saludOk); else bien('Salud: resumen de cada perro arriba y detalle plegado')
    // v150: copia de iCloud en Hoy (verde al día, roja vieja o sin copia)
    const copiaOk = await p.evaluate(() => {
      const c0 = D.copia, txt = () => { irTab('hoy'); todo(); return (document.getElementById('perrosDia') || document.body).textContent }
      D.copia = { ok: Date.now() - 3600000 }; const a = /Copia en iCloud al día/.test(txt())
      D.copia = { ok: Date.now() - 5 * 86400000 }; const b = /Hace 5 días que no se hace la copia/.test(txt())
      D.copia = {}; const c = /Todavía no hay copia en iCloud/.test(txt())
      D.copia = c0; todo(); return a && b && c ? 'ok' : 'al día ' + a + ', vieja ' + b + ', ninguna ' + c
    })
    if (copiaOk !== 'ok') mal('copia de iCloud en Hoy: ' + copiaOk); else bien('copia de iCloud en Hoy: al día, vieja y sin copia')
    // v165: escena, plan del día, bici sin tapar nada y pestaña de arriba marcada
    const nuevo = await p.evaluate(async () => {
      irTab('hoy'); todo(); await new Promise(r => setTimeout(r, 400)); const f = []
      if (document.querySelectorAll('.escS .escP').length !== D.perros.length) f.push('faltan perros en la escena')
      if (!/km/.test((document.getElementById('planC') || {}).textContent || '')) f.push('plan vacío')
      if (!document.querySelector('.acciones #biciFab')) f.push('la bici flota encima')
      if (document.querySelectorAll('#subSeg button.on').length !== 1) f.push('Hoy/Tiempo sin marcar')
      if (getComputedStyle(document.querySelector('.cab .top > div')).position !== 'fixed') f.push('cabecera no fija')
      irTab('collares'); if (!/fallé por/.test(document.getElementById('aprC').textContent)) f.push('sin boletín del Instinto'); if (mdChat('**a**\n- b') !== '<b>a</b><ul><li>b</li></ul>') f.push('chat: ' + mdChat('**a**\n- b'))
      if (/<img/.test(mdChat('<img src=x>'))) f.push('chat sin escapar'); return f.join(', ') || 'ok'
    })
    if (nuevo !== 'ok') mal('v165: ' + nuevo); else bien('escena, plan del día, bici, cabecera y chat (v165)')
    // v181: cada tarjeta plegada es una tecla; al tocarla sube como hoja, y al cerrar vuelve a ser tecla (sin quedarse abierta al guardar)
    const teclasOk = await p.evaluate(async () => {
      const f = [], esp = ms => new Promise(r => setTimeout(r, ms))
      for (const t of ['hoy', 'paseos', 'descanso', 'cartilla', 'collares']) {
        irTab(t); if (t === 'paseos') { S.tipo = 'semana'; todo() } await esp(400)
        const caja = document.getElementById('tk_' + t); if (!caja) { f.push(t + ': sin teclas'); continue }
        for (const id of [...caja.querySelectorAll('[data-tk]')].map(b => b.getAttribute('data-tk'))) {
          const b = caja.isConnected ? document.querySelector('#tk_' + t + ' [data-tk="' + id + '"]') : document.querySelector('[data-tk="' + id + '"]')
          if (!b) { f.push(id + ': la tecla desaparece'); continue }
          b.click(); await esp(60); const c = document.getElementById(id), T = document.getElementById('hojaT')
          if (!c || !c.classList.contains('enHoja') || !T || c.offsetHeight < 80) f.push(id + ': no se abre')
          else if (c.scrollWidth > c.clientWidth + 1) f.push(id + ': se sale ' + (c.scrollWidth - c.clientWidth) + ' px')
          if (HOJA && !JSON.parse(localStorage.getItem('pp_pleg'))[id]) f.push(id + ': se guarda abierta')
          cierraHoja(true); if (HOJA || document.getElementById('hojaT') || (document.getElementById(id) && !document.getElementById(id).classList.contains('pleg'))) f.push(id + ': no se cierra')
        }
      }
      irTab('cartilla'); await esp(200); abreHoja('cartVac'); pintarCartilla(); await esp(50); if (!document.querySelector('#cartVac.enHoja')) f.push('la hoja se pierde al apuntar algo en la Cartilla'); cierraHoja(true)
      const mudo = [...document.querySelectorAll('.tk,.refresh,.vmini,.biciFab')].filter(b => !b.querySelector('svg')); if (mudo.length) f.push(mudo.length + ' teclas sin dibujo')
      irTab('hoy'); return f.join(', ') || 'ok'
    })
    if (teclasOk !== 'ok') mal('teclas y hojas: ' + teclasOk); else bien('teclas y hojas: todas se abren, caben y se cierran (v181)')
    // v182: la cabecera de Hoy es la bandera de Asturias; la cruz no pisa el título ni las esquinas (la X de Scriptable) y solo sale en Hoy
    const astOk = await p.evaluate(() => {
      const f = [], a = document.getElementById('astur'), t = document.getElementById('act'), v = t.innerHTML; irTab('hoy')
      for (const x of [v, 'Actualizado hace 12 min']) { t.innerHTML = x; const A = a.getBoundingClientRect(), r = document.createRange(); r.selectNodeContents(t); const B = r.getBoundingClientRect(); if (!A.width) f.push('no se ve'); if (A.right > B.left) f.push('pisa el título'); if (A.left < 60 || B.right > innerWidth - 60) f.push('en la esquina de la X') }
      t.innerHTML = v; if (/NaN|undefined/.test(a.innerHTML)) f.push('dibujo roto'); irTab('salud'); if (a.offsetWidth) f.push('sale fuera de Hoy'); irTab('hoy'); return f.join(', ') || 'ok'
    })
    if (astOk !== 'ok') mal('bandera de Asturias: ' + astOk); else bien('la bandera de Asturias está en la cabecera de Hoy, sin pisar nada')
    // v183: la voz dice la zona y los peligros cercanos, sin repetirse; tarjeta «Por la zona» ordenada por cercanía
    const zonOk = await p.evaluate(async () => {
      const f = [], V0 = VIVO, Y0 = YO, L0 = LUG, N0 = Date.now, U0 = D.usr, dichas = []; let av = 0; localStorage.removeItem('pp_peligros')
      const saca = () => { COLA.filter(m => m.tipo === 'hablar').forEach(m => dichas.push(m.txt)); COLA.length = 0 }
      try {
        Date.now = () => N0() + av; D.usr = Object.assign({}, D.usr, { zonas: [] }); LUG = [{ nombre: 'La Roda', lat: 40, lon: -3, r: 300, tipo: 'si' }, { nombre: 'Casa', lat: 40.1, lon: -3, r: 100, tipo: 'casa' }]; ZGEO = null
        VIVO = { activo: true, inicio: Date.now(), ult: {}, trazo: {}, vel: {}, rumbo: {}, yoTrazo: [] }
        const paso = (lat, n, g) => { for (let i = 0; i < n; i++) { av += 10000; YO = { lat, lon: -3, t: Date.now(), prec: 10 }; if (g) ZGEO = { lat, lon: -3, aoi: '', sub: g[0], loc: g[1] }; zonaPaso(); peligroPaso(); saca() } }
        PZ = { lobos: [[40.05, -3, '2025-05-03']], noticias: [{ id: 'lejos', t: Date.now(), ti: 'Lobos lejos', src: 'X', url: '', pl: [['Lejos', 40.9, -3]] }, { id: 'sin', t: Date.now(), ti: 'Lobos en la región', src: 'X', url: '', pl: [] }, { id: 'cerca', t: Date.now(), ti: 'Perros sueltos <b>', src: 'X', url: 'https://x.es/a', pl: [['Lejos', 40.9, -3], ['Aquí', 40.03, -3]] }], fuentes: [] }
        paso(40, 40, ['', 'Tapia']); paso(40.02, 40, ['Serantes', 'Tapia']); paso(40, 20, ['', 'Tapia']); paso(40.02, 10, ['Serantes', 'Tapia'])
        const d = dichas.join(' | '), n = re => dichas.filter(t => re.test(t)).length
        if (n(/^Estás por la zona de La Roda, en Tapia\.$/) !== 1) f.push('no dice la primera zona'); if (n(/^Ahora estás por la zona de Serantes, en Tapia\.$/) !== 1) f.push('no dice el cambio')
        if (n(/zona de lobo.*mayo de 2025/) !== 1) f.push('lobos ' + n(/zona de lobo/)); if (n(/prensa/) !== 1 || n(/en Aquí, a 3 kilómetros/) !== 1) f.push('prensa'); if (dichas.length > 6) f.push('habla demasiado')
        if (f.length) f.push(d); dichas.length = 0; paso(40.1, 30, ['X', 'Y']); if (dichas.some(t => /casa/i.test(t))) f.push('dice casa'); VIVO.pausa = 1; dichas.length = 0; paso(40.02, 200, ['Otra', 'Tapia']); if (dichas.length) f.push('habla en pausa')
        VIVO = null; irTab('hoy'); YO = { lat: 40.02, lon: -3, t: Date.now(), prec: 10 }; ZGEO = { lat: 40.02, lon: -3, aoi: '', sub: 'Oficial', loc: 'Tapia' }; abreHoja('zonaCard'); pintarPorZona(); document.getElementById('pzNomEd').click(); document.getElementById('pzNom').value = 'El nuestro'; document.getElementById('pzNomOk').click(); if (zonaAhora().n !== 'El nuestro') f.push('no cambia el nombre'); cierraHoja(true)
        YO = { lat: 40, lon: -3, t: Date.now(), prec: 10 }; pintarPorZona(); abreHoja('zonaCard'); const T = [...document.querySelectorAll('#porZona .pzF b')].map(b => b.textContent)
        if (T.indexOf('Perros sueltos <b>') < 0 || T.indexOf('Perros sueltos <b>') > T.indexOf('Lobos en la región') || T.indexOf('Lobos lejos') >= 0) f.push('orden: ' + T.join('/')); if (document.getElementById('zonaCard').scrollWidth > innerWidth) f.push('se sale'); cierraHoja(true)
      } catch (e) { f.push(e.message) }
      Date.now = N0; VIVO = V0; YO = Y0; LUG = L0; D.usr = U0; PZ = null; ZGEO = null; COLA.length = 0; localStorage.removeItem('pp_peligros'); pintarPorZona(); return f.join(', ') || 'ok'
    })
    if (zonOk !== 'ok') mal('zona y peligros: ' + zonOk); else bien('la voz dice la zona y los peligros cercanos, sin repetirse (v183)')
    // v184: lo nuevo de la versión sale siempre en Más, y el punto avisa hasta que se ve
    const nueOk = await p.evaluate(async () => {
      const f = [], A0 = D.app, b = document.querySelector('.tabbar button[data-tab="collares"]'); D.app = '900'; localStorage.removeItem('pp_visto_v'); irTab('hoy')
      ponerArreglos([{ fecha: '2026-12-25', v: '901', que: 'Aún no' }, { fecha: '2026-12-25', v: '900', que: 'Mejora <uno>' }, { fecha: '2026-12-24', v: '899', que: 'Anterior' }])
      if (!b || !b.classList.contains('hayNuevo')) f.push('no sale el punto'); irTab('collares'); await new Promise(r => setTimeout(r, 200)); const c = document.getElementById('nuevoV')
      if (!c.offsetHeight || !/versión 900/.test(c.textContent) || !/Mejora <uno>/.test(c.textContent) || /Aún no|Anterior(?!es)/.test(c.textContent)) f.push('contenido: ' + c.textContent); if (b.classList.contains('hayNuevo')) f.push('el punto no se quita')
      document.getElementById('nvMas').click(); if (!/Versión 899/.test(c.textContent)) f.push('no salen las anteriores'); document.getElementById('nvMas').click(); const d = document.getElementById('tk_collares'); if (d && d.getBoundingClientRect().top < c.getBoundingClientRect().bottom) f.push('las teclas quedan encima')
      D.app = A0; MEJ = []; localStorage.removeItem('pp_mejoras'); localStorage.removeItem('pp_visto_v'); pintarNuevo(); irTab('hoy'); return f.join(', ') || 'ok'
    })
    if (nueOk !== 'ok') mal('lo nuevo en Más: ' + nueOk); else bien('lo nuevo de cada versión sale en Más (v184)')
    if (!JSON.parse(fs.readFileSync(path.join(RAIZ, 'arreglos.json'), 'utf8')).some(a => a.v === fs.readFileSync(path.join(RAIZ, 'version.txt'), 'utf8').trim())) mal('arreglos.json no cuenta nada de esta versión: en Más no saldría lo nuevo')
    // v194: Mi mapa: lo que se pone ahí sale en todos los mapas
    const miOk = await p.evaluate(async () => {
      const f = [], esp = ms => new Promise(r => setTimeout(r, ms)), U0 = JSON.stringify(D.usr || {}), R0 = D.tramosRes, $q = i => document.getElementById(i)
      try {
        D.usr = JSON.parse(U0); D.usr.marcas = []; D.usr.tramos = []; irTab('hoy'); await esp(200)
        const tk = document.querySelector('#tk_hoy .tkMapa'); if (!tk) return 'sin tecla en Hoy'; tk.click(); await esp(200); const c = $q('miMapa'); if (!c || !c.offsetHeight) return 'no se abre'
        const alto = parseFloat(getComputedStyle(document.querySelector('.cab .top>div')).height) || 0, W = innerWidth
        const libres = donde => { const l = [...c.querySelectorAll('button,input')]; l.forEach(b => { const r = b.getBoundingClientRect(); if (r.width && (r.left < 0 || r.right > W || r.top < alto || r.bottom > innerHeight)) f.push(donde + ': fuera ' + (b.id || b.textContent)); l.forEach(o => { if (o === b) return; const q = o.getBoundingClientRect(); if (r.width && q.width && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1) f.push(donde + ': se pisan ' + (b.id || b.textContent) + ' y ' + (o.id || o.textContent)) }) }) }
        libres('abierto'); if (c.querySelectorAll('[data-mm]').length !== 10) f.push('paleta')
        c.querySelector('[data-mm=lobo]').click(); if (MM.sel !== 'lobo') f.push('no se elige'); mmToca([40.01, -3.01]); if (marcas().length !== 1 || marcas()[0].tipo !== 'lobo' || MM.sel) f.push('no se pone'); libres('puesto')
        $q('mmNota').value = 'junto al río'; $q('mmNota').onchange(); if (marcas()[0].nota !== 'junto al río') f.push('nota'); mmMover(MM.foco, [40.02, -3.02]); if (marcas()[0].lat !== 40.02 || marcas()[0].nota !== 'junto al río') f.push('mover'); $q('mmOk').click()
        mmToca([40.03, -3.03]); if (!MM.fant) f.push('no pregunta qué poner'); c.querySelector('[data-mm=agua]').click(); if (marcas().length !== 2 || marcas()[1].tipo !== 'agua' || MM.fant) f.push('al revés no se pone'); $q('mmQ').click(); if (marcas().length !== 1) f.push('quitar'); $q('mmDes').click(); if (marcas().length !== 2) f.push('deshacer'); $q('mmOk').click()
        const x = D.paseos.find(y => y.estado === 'ok' && y.ruta.length > 20 && y.dia === iso(new Date(HOY - 86400000))), A = x.ruta[2], B = x.ruta[20]
        COLA.length = 0; mmElige('inicio'); mmToca([A[0] + 0.0001, A[1]]); if (MM.sel !== 'final' || !$q('mmCirc')) f.push('no pide el final'); libres('inicio'); mmToca(B); await esp(400)
        const t = tramos()[0]; if (!t || tramos().length !== 1 || marcas().some(m => m.tipo === 'inicio' || m.tipo === 'final')) f.push('no une inicio y final'); else { if (!COLA.some(m => m.tipo === 'tramos')) f.push('no pide los tiempos'); $q('mmNom').value = 'Prueba'; $q('mmNom').onchange(); if (tramos()[0].nombre !== 'Prueba') f.push('nombre'); if (misPuntos().length !== 4) f.push('puntos ' + misPuntos().length); ponerTramos({ [t.id]: [{ perro: D.perros[0].id, dia: x.dia, ini: x.inicio, t: 300, km: 0.5, vmax: 10 }] }); if (!/1 pasada, la mejor/.test($q('mmCarta').textContent)) f.push('tiempos: ' + $q('mmCarta').textContent) } libres('ruta')
        const pg = mmPegar([A[0] + 0.0001, A[1]]); if (distM(pg, A) > 60) f.push('pegar'); if (distM(mmPegar([41, -4]), [41, -4]) > 1) f.push('pega lejos')
        mmElige('final'); mmToca([40.05, -3.05]); mmElige('inicio'); mmToca([40.06, -3.06]); if (tramos().length !== 2 || Math.abs(tramos()[1].a[0] - 40.06) > 1e-3) f.push('final antes que inicio')
        mmElige('inicio'); mmToca([40.07, -3.07]); $q('mmCirc').click(); if (tramos().length !== 3 || misPuntos().filter(q => q.tr === tramos()[2]).length !== 1) f.push('vuelta entera')
        irTab('mapa'); await esp(150); irTab('directo'); await esp(150); if (MAPAS_P.length < 4) f.push('mapas vinculados: ' + MAPAS_P.length)
        let n = 0; const M0 = L.marker; L.marker = function () { n++; return M0.apply(L, arguments) }; guardarMarcas(marcas()); L.marker = M0; if (n < misPuntos().length * MAPAS_P.length) f.push('no sale en todos: ' + n)
        abrirMiMapa('m|' + marcas()[0].t + '|lobo'); if (!/Vi un lobo/.test($q('mmCarta').textContent)) f.push('cambiar desde otro mapa'); cerrarMiMapa(); if (c.offsetHeight || document.body.classList.contains('conMM')) f.push('no se cierra')
        const B2 = $q('miMapaB').getBoundingClientRect(); if (!B2.height) f.push('sin tecla en el directo'); else for (const e of document.querySelectorAll('#capaB,#biciFab,#vTop,#vCentrar,#vTodos')) { const q = e.getBoundingClientRect(); if (q.width && q.left < B2.right && q.right > B2.left && q.top < B2.bottom && q.bottom > B2.top) f.push('choca con ' + (e.id || e.className)) }
        irTab('paseos'); await esp(100); if (!document.querySelector('#tk_paseos .tkMapa')) f.push('sin tecla en Actividad'); { const l = [...document.querySelectorAll('.cab .acciones button')].map(b => b.getBoundingClientRect()).filter(r => r.width); if (l.some((r, i) => l.some((q, j) => j > i && r.left < q.right - 1 && q.left < r.right - 1 && r.top < q.bottom - 1 && q.top < r.bottom - 1))) f.push('se pisan las teclas de arriba en Actividad') } if (!document.querySelector('.mdPie [data-mimapa]')) f.push('sin tecla en el mapa del día')
      } catch (e) { f.push(e.message) }
      D.usr = JSON.parse(U0); D.tramosRes = R0; COLA.length = 0; localStorage.removeItem('mmVista'); repintarPropias(); irTab('hoy'); return f.join(', ') || 'ok'
    })
    if (miOk !== 'ok') mal('Mi mapa: ' + miOk); else bien('Mi mapa: poner, mover, quitar, inicio y final, y sale en todos los mapas (v194)')
    if (process.env.FOTOMM) { await p.evaluate(() => irTab('hoy')); await p.waitForTimeout(500); await p.screenshot({ path: process.env.FOTOMM + '1.png' }); await p.evaluate(() => abrirMiMapa()); await p.waitForTimeout(400); await p.screenshot({ path: process.env.FOTOMM + '2.png' }); await p.evaluate(() => { cerrarMiMapa(); irTab('paseos'); document.getElementById('tk_paseos').scrollIntoView({ block: 'center' }) }); await p.waitForTimeout(500); await p.screenshot({ path: process.env.FOTOMM + '3.png' }); await p.evaluate(() => { irTab('mapa'); document.querySelector('.mdPie').scrollIntoView({ block: 'center' }) }); await p.waitForTimeout(500); await p.screenshot({ path: process.env.FOTOMM + '4.png' }); await p.evaluate(() => irTab('hoy')) }
    // v193: lobos en los mapas
    const lobOk = await p.evaluate(async () => {
      const f = [], L0 = LOBOS, l = [[43.1, -5.1, '2025-03-02', 'cámara trampa', 'Pico', 1], [43.1, -5.1, '2024-03-02', 'visto', 'Pico', 1], [43.4, -5.4, '2019', 'huellas', '', 0]], g = juntarLobos(l, q => ({ x: q[1] * 1000, y: q[0] * 1000 }), 36)
      if (g.length !== 2 || g[0].l.length !== 2 || g[0].l[0][2] !== '2025-03-02') f.push('juntar'); if (juntarLobos(l, () => ({ x: 0, y: 0 }), 36).length !== 1) f.push('juntar de lejos')
      const h = htmlLobo(g[0].l); if (!/Lobo en Pico/.test(h) || !/marzo de 2025, cámara trampa/.test(h) || !/marzo de 2024, visto/.test(h) || !/aproximado/.test(h)) f.push('texto: ' + h)
      MAPAS_L.forEach(m => m.setView([43.1, -5.1], 10, { animate: false })); let n = 0; const M0 = L.marker; L.marker = function () { n++; return M0.apply(L, arguments) }; ponerLobos(l); const con = n; n = 0; verLobos(false); const sin = n; verLobos(true); L.marker = M0
      if (!MAPAS_L.length || con < 1) f.push('no se pintan (' + MAPAS_L.length + ')'); if (sin) f.push('no se ocultan'); if (!document.getElementById('zLobo')) f.push('sin tecla'); localStorage.removeItem('verLobos'); LOBOS = L0; MAPAS_L.forEach(pintarLobos)
      if (!ICO_MARCA.lobo || !document.querySelector('[data-mk="lobo"]')) f.push('marca propia'); return f.join(', ') || 'ok'
    })
    if (lobOk !== 'ok') mal('lobos en el mapa: ' + lobOk); else bien('los sitios de lobos salen en los mapas y se ocultan (v193)')
    // v187: mapa del IGN con respaldo de Esri, y km y velocidad en el bocadillo
    const mapOk = await p.evaluate(async () => {
      const f = [], X0 = L.TileLayer.extend, T0 = TileLocal, G0 = L.layerGroup; TileLocal = null
      L.TileLayer.extend = pr => { const C = function (u, o) { this._url = u; this.options = o }; Object.assign(C.prototype, pr, { _getZoomForUrl() { return 16 + (this.options.zoomOffset || 0) }, getTileUrl(c) { return this._url.replace('{z}', this._getZoomForUrl()).replace('{x}', c.x).replace('{y}', c.y) }, _tileOnLoad() {}, _tileOnError() {} }); return C }
      L.layerGroup = l => l; const url = c => Array.isArray(c) ? c.find(q => q.options.foto) || c[0] : c
      for (const [n, re] of [['mapa', /ign\.es.*MTN/], ['oscuro', /ign\.es.*MTN/], ['sat', /ign\.es.*Orthoimage/], ['relieve', /World_Street_Map/]]) if (!re.test(url(nuevaCapa(n))._url)) f.push('capa ' + n)
      const T = (z, la, lo) => { const n = 2 ** z, r = la * Math.PI / 180; return [z, Math.floor((lo + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(r)) / Math.PI) / 2 * n)] }
      if (!enEspana(...T(16, 43.5, -6.9)) || !enEspana(...T(16, 28.1, -15.4)) || enEspana(...T(16, 41.1, -8.6)) || enEspana(...T(16, 48.8, 2.3))) f.push('límites de España')
      const c = topoIGN(); let ok = 0; const img = c.createTile({ x: 31500, y: 23954, z: 16 }, () => ok++), s1 = img.src; img.onerror(); const s2 = img.src
      if (!/ign\.es.*TileMatrix=16&TileCol=31500&TileRow=23954/.test(s1)) f.push('dirección: ' + s1); if (!/arcgisonline.*World_Street_Map.*16\/23954\/31500/.test(s2)) f.push('respaldo: ' + s2)
      // v192: el mar sin foto del IGN (negro morado liso) se pinta de azul y sigue en el trozo de al lado; la tierra y las sombras no se tocan
      { const W = 256, px = fn => { const d = new Uint8ClampedArray(W * W * 4); for (let y = 0; y < W; y++) for (let x = 0; x < W; x++) { const c = fn(x, y), k = (y * W + x) * 4; d[k] = c[0]; d[k + 1] = c[1]; d[k + 2] = c[2]; d[k + 3] = 255 } return d }, tierra = (x, y) => [70 + (x * 7 + y * 3) % 40, 90 + (x * 5) % 30, 60], nada = [33, 27, 38]
        const sT = sinFoto(px(tierra), W), sM = sinFoto(px((x, y) => y < 128 ? nada : [30, 60, 92]), W), sS = sinFoto(px((x, y) => x < 160 && y < 160 ? [20 + (x * 7 + y * 3) % 9, 27 + (x + y) % 7, 26] : tierra(x, y)), W), op = opacidadMar((a, b) => a || b ? null : sM)
        if (sT) f.push('mar: toca la tierra'); if ((sinFoto(px((x, y) => y < 128 ? [0, 0, 0] : tierra(x, y)), W) || {}).n !== 512) f.push('mar: no ve el negro puro'); if (!sM || sM.n !== 512) f.push('mar: no ve lo que falta'); if (opacidadMar((a, b) => a || b ? null : sS)) f.push('mar: toca una sombra')
        if (!op || op[0] !== 255 || op[31 * 32] !== 0 || !(op[20 * 32] > 0 && op[20 * 32] < 255)) f.push('mar: difuminado')
        const op2 = opacidadMar((a, b) => a === 1 && !b ? sinFoto(px(() => nada), W) : null); if (!op2 || op2[31] < 200 || op2[0] !== 0) f.push('mar: no sigue en el vecino')
        const sat = nuevaCapa('sat'); if (!/eox/.test(sat[0]._url) || sat[1].options.minZoom < 13) f.push('mar: de lejos')
        const it = sat[1].createTile({ x: 31500, y: 23954, z: 16 }, () => {}); if (!it.crossOrigin) f.push('mar: sin permiso de píxeles'); it.onerror(); if (it.crossOrigin || !/ign\.es/.test(it.src) || /mar=1/.test(it.src)) f.push('mar: respaldo sin permiso'); it.onerror(); if (!/arcgisonline/.test(it.src)) f.push('mar: respaldo Esri') }
      L.TileLayer.extend = X0; TileLocal = T0; L.layerGroup = G0
      const P = D.perros[0], h = (k, v, s) => { const d = document.createElement('div'); d.innerHTML = htmlBoc(P, k, v, s); return d.textContent }
      if (!/1,25 km5,3 km\/h/.test(h(1.254, 5.31, ''))) f.push('bocadillo ' + h(1.254, 5.31, '')); if (!/quieto0,40 km0,0 km\/h/.test(h(0.4, 0.3, 'quieto'))) f.push('quieto'); if (!/0,00 km– km\/h/.test(h(null, null, 'hace 3 h'))) f.push('sin señal')
      return f.join(', ') || 'ok'
    })
    if (mapOk !== 'ok') mal('mapa y bocadillos: ' + mapOk); else bien('mapa del IGN con respaldo, mar sin huecos (v192), y km y velocidad en el bocadillo (v187)')
    // v188: la bandera se toca y se abre; nada que se toque queda debajo de la barra de Scriptable (108 px)
    const banOk = await p.evaluate(async () => {
      const f = [], esp = ms => new Promise(r => setTimeout(r, ms)), t0 = temaActual(), U0 = D.usr, st = document.createElement('style'); st.textContent = ':root{--alto:108px!important}'; document.head.appendChild(st)
      for (const q of ['asturias', 'costa']) { guardarTema(Object.assign(temaActual(), { t: q })); aplicarTema(); for (const t of ['hoy', 'tiempo', 'paseos', 'salud', 'cartilla', 'collares', 'llamar']) { irTab(t); scrollTo(0, 0); await esp(60); const m = [...document.querySelectorAll('button,[role=button],input,a')].filter(b => { const r = b.getBoundingClientRect(); return r.width && r.height && b.offsetParent && !b.closest('#guia,.leaflet-container') && r.top + r.height / 2 < 106 && r.bottom > 0 }); if (m.length) f.push(t + ': ' + m.length + ' botones bajo la barra (' + (m[0].id || m[0].className) + ')') } }
      irTab('hoy'); await esp(100); const b = document.querySelector('.hoyHero .astur'), T = TAB; if (!b) f.push('sin bandera'); else {
        const R = b.getBoundingClientRect(), H = b.closest('.hoyHero').getBoundingClientRect(); if (R.right > H.right + 14 || R.top < H.top) f.push('se sale del paisaje'); COLA.length = 0
        b.querySelector('rect').dispatchEvent(new MouseEvent('click', { bubbles: true, cancelable: true })); await esp(50); if (!document.getElementById('asturV')) f.push('no se abre'); if (TAB !== T) f.push('abre el mapa'); if (!COLA.some(m => m.tipo === 'hablar' && /Puxa/.test(m.txt))) f.push('no habla')
        document.getElementById('asTema').click(); if (temaActual().t !== 'asturias' || !document.body.classList.contains('t-astur')) f.push('no viste la app'); await esp(320); if (document.getElementById('asturV')) f.push('no se cierra'); asturVer(); document.getElementById('asTema').click(); if (temaActual().t !== 'costa') f.push('no vuelve'); await esp(320) }
      st.remove(); D.usr = U0; guardarTema(t0); aplicarTema(); COLA.length = 0; return f.join(', ') || 'ok'
    })
    if (banOk !== 'ok') mal('bandera: ' + banOk); else bien('la bandera se toca y se abre; ningún botón bajo la barra de Scriptable (v188)')
    // v189: el mapa se puede cambiar antes de empezar y durante el paseo, y la elección se recuerda
    const capOk = await p.evaluate(async () => {
      const f = [], esp = ms => new Promise(r => setTimeout(r, ms)), g0 = localStorage.getItem('capaMapa4'), V0 = VIVO, N0 = nuevaCapa, pedidas = []; localStorage.removeItem('capaMapa4'); if (capaGuardada() !== 'sat') f.push('de fábrica no es satélite')
      nuevaCapa = n => { pedidas.push(n); return N0(n) }
      const toca = async donde => { const b = document.getElementById('capaB'), R = b.getBoundingClientRect(), e = document.elementFromPoint(R.left + 24, R.top + 24); if (!R.height || !e || !e.closest('#capaB')) return f.push(donde + ': tecla tapada'); b.click(); const l = [...document.querySelectorAll('#capaM [data-cv]')]; if (!document.getElementById('capaLobo')) f.push(donde + ': falta la tecla de lobos'); if (l.length !== 4) f.push(donde + ': menú'); for (const x of l) { const q = x.getBoundingClientRect(), z = document.elementFromPoint(q.left + q.width / 2, q.top + q.height / 2); if (!z || z.closest('#capaM button') !== x) f.push(donde + ': opción tapada ' + x.textContent) } return l }
      irTab('directo'); await esp(300); let l = await toca('antes de salir'); if (l) { l[1].click(); if (pedidas.indexOf('mapa') < 0 || capaGuardada() !== 'mapa' || document.getElementById('capaM').classList.contains('on')) f.push('no cambia antes de salir') }
      const h0 = document.getElementById('dirInicio').offsetHeight; document.querySelector('.diAsa').click(); if (!(document.getElementById('dirInicio').offsetHeight < h0 - 60) || !document.getElementById('diGo').offsetHeight) f.push('la ficha no se encoge'); document.querySelector('.diAsa').click()
      abrirVivo(Date.now() - 60000); await esp(300); if (document.getElementById('vivo').classList.contains('det')) document.getElementById('vDet').click(); document.head.insertAdjacentHTML('beforeend', '<style id="stIp">body.tab-directo>.biciFab{top:240px!important}#vTop{top:122px!important}</style>'); await esp(1700); // como en su iPhone: la X y la hora bajan todo
      { const B = document.getElementById('capaB').getBoundingClientRect(); for (const x of document.querySelectorAll('.vBotones button,#biciFab,#vTop,#vCentrar,#vTodos')) { const q = x.getBoundingClientRect(); if (q.width && q.left < B.right && q.right > B.left && q.top < B.bottom && q.bottom > B.top) f.push('choca con ' + (x.id || x.className)) } }
      l = await toca('en el paseo'); document.getElementById('stIp').remove(); if (l) { l[0].click(); if (capaGuardada() !== 'sat') f.push('no cambia en el paseo') }
      nuevaCapa = N0; VIVO = V0; COLA.length = 0; document.getElementById('vivo').classList.remove('on'); D.paseos = D.paseos.filter(x => !x.vivo); if (g0) localStorage.setItem('capaMapa4', g0); else localStorage.removeItem('capaMapa4'); irTab('hoy'); return f.join(', ') || 'ok'
    })
    if (capOk !== 'ok') mal('cambiar el mapa: ' + capOk); else bien('el mapa se cambia antes y durante el paseo, y se recuerda (v189)')
    // v211: «me falta el principio»: los km del cuentakilómetros, por el camino de otros paseos, a los dos perros
    const atOk = await p.evaluate(async () => {
      const f = [], esp = ms => new Promise(r => setTimeout(r, ms)), a = D.perros[0].id, b = D.perros[1].id, dia = iso(HOY), t0 = Date.now() / 1000 - 90000, P0 = D.paseos, C0 = COLA.slice()
      const g = (i, lo) => [+(43.5 + i * 0.0002).toFixed(6), lo || -3.3] // ~22 m por punto hacia el norte
      const rec = (i, j, lo) => { const r = []; for (let k = i; i < j ? k <= j : k >= j; k += i < j ? 1 : -1) r.push(g(k, lo)); return r }
      const T = (o) => Object.assign({ perro: a, dia, inicio: t0, fin: t0 + 1200, km: 2, velMedia: 8, velMax: 15, mov: 900, estado: 'ok' }, o)
      const x = T({ ruta: rec(100, 190) }), y = T({ perro: b, inicio: t0 + 40, km: 1.9, ruta: rec(101, 190) }), v1 = T({ inicio: t0 - 864e3, fin: t0 - 863e3, ruta: rec(20, 190) }), v2 = T({ perro: b, inicio: t0 - 1728e3, fin: t0 - 1727e3, ruta: rec(10, 180) })
      const inv = T({ inicio: t0 - 2592e3, fin: t0 - 2591e3, ruta: rec(190, 30) }), cruza = T({ inicio: t0 - 3e6, fin: t0 - 2.99e6, ruta: Array.from({ length: 60 }, (_, k) => [43.52, -3.31 + k * 0.0004]) })
      D.paseos = [x, y, v1, v2, inv, cruza]; COLA.length = 0; irTab('rutas'); mapaGrande(true); await esp(200); editarTrayecto(x, false); document.getElementById('edAtras').click()
      let L = kmDe(EDIT.cam.l); if (Math.abs(L - 1) > 0.02) f.push('1 km dibuja ' + L.toFixed(3)); if (EDIT.cam.l[EDIT.cam.l.length - 1][0] > 43.512) f.push('no va hacia atrás'); if (EDIT.cam.n < 2) f.push('no junta los paseos iguales: ' + EDIT.cam.n)
      const n = document.getElementById('atN'); n.value = '1,3'; n.oninput(); await esp(600); if (Math.abs(kmDe(EDIT.cam.l) - 1.3) > 0.02) f.push('1,3 km dibuja ' + kmDe(EDIT.cam.l).toFixed(3)); if (document.getElementById('edKmN').textContent !== '3,30 km') f.push('total: ' + document.getElementById('edKmN').textContent)
      window.ALTO_AT = document.getElementById('editForm').offsetHeight; { const q = document.getElementById('atSi').getBoundingClientRect(), w = document.getElementById('editForm').getBoundingClientRect(); if (q.bottom > w.bottom + 1 || q.height < 30) f.push('Guardar no se ve entero') } document.getElementById('atSi').click()
      const e = COLA.filter(m => m.tipo === 'edicion').map(m => m.ed); if (e.length !== 2) f.push('no se guarda a los dos: ' + e.length); else { if (Math.abs(e.find(z => z.perro === a).km - 3.3) > 0.005 || Math.abs(e.find(z => z.perro === b).km - 3.2) > 0.005) f.push('km guardados ' + e.map(z => z.km)); if (e.some(z => z.mas !== 1.3)) f.push('sin «mas»'); if (e.some(z => z.ruta[0][0] > 43.51)) f.push('la ruta no empieza antes') }
      if (Math.abs(x.velMedia - 8) > 0.05) f.push('cambia la velocidad media: ' + x.velMedia); if (EDIT) f.push('no sale del editor')
      // sin camino conocido: a toques y solo los km; y el trayecto de justo antes
      const z = T({ km: 1, ruta: rec(100, 145, -4.4) }), pre = T({ inicio: t0 - 400, fin: t0 - 60, km: 0.9, estado: 'coche', ruta: rec(60, 99, -4.4) }); D.paseos = [z, pre, v1]; COLA.length = 0; editarTrayecto(z, false); document.getElementById('edAtras').click()
      if (EDIT.cam.l.length > 1) f.push('inventa un camino'); if (!/Toca el mapa/.test(document.getElementById('atTxt').textContent)) f.push('no pide tocar'); if (!document.getElementById('atEra')) f.push('no avisa del trayecto de antes'); if (document.getElementById('atOtro')) f.push('ofrece un perro que no iba')
      edTocaAtras({ lat: 43.515, lng: -4.4 }); edTocaAtras({ lat: 43.51, lng: -4.4 }); if (Math.abs(EDIT.atKm - 1.11) > 0.02) f.push('toques: ' + EDIT.atKm); document.getElementById('atBorra').click(); if (EDIT.toca.length !== 1) f.push('no quita el toque'); document.getElementById('atNo').click(); if (!document.getElementById('edSi')) f.push('Volver no vuelve'); if (Math.abs(kmEdit() - 1) > 0.001) f.push('Volver deja km'); document.getElementById('edAtras').click(); document.getElementById('atEra').click(); if (pre.estado !== 'ok' && !CORR.some(c => c.inicio === pre.inicio && c.estado === 'ok')) f.push('no cuenta el de antes'); if (EDIT) f.push('sigue el editor')
      CORR = CORR.filter(c => c.inicio !== pre.inicio); cerrarFichaR(); mapaGrande(false); D.paseos = P0; COLA.length = 0; C0.forEach(m => COLA.push(m)); DESHACER = null; irTab('hoy'); return f.join(', ') || 'ok ' + window.ALTO_AT
    })
    if (!/^ok/.test(atOk)) mal('falta el principio: ' + atOk); else bien('«me falta el principio»: km exactos, por el camino de otros paseos y a los dos (v211) · alto ' + atOk.slice(3) + ' px')
    // v190: ficha baja del recorrido y play
    const frOk = await p.evaluate(async () => {
      const f = [], esp = ms => new Promise(r => setTimeout(r, ms)), a = D.perros[0].id, b = D.perros[1].id, dia = iso(HOY), t0 = Date.now() / 1000 - 90000, r = [], vr = []
      for (let i = 0; i < 60; i++) { r.push([40 + i * 0.0003, -3]); vr.push(i < 30 ? 5 : 20) }
      const x = { perro: a, dia, inicio: t0, fin: t0 + 900, km: 2.5, velMedia: 10, velMax: 21, estado: 'ok', ruta: r, vr, par: [[r[30][0], -3, 200, t0 + 500]] }, y = { perro: b, dia, inicio: t0 + 30, fin: t0 + 930, km: 2.2, velMedia: 9, velMax: 19, estado: 'ok', ruta: r.map(q => [q[0], -3.0001]) }, P = pistaDe(x)
      if (Math.abs(P.T[P.T.length - 1] - x.fin) > 1 || Math.abs(P.K[P.K.length - 1] - 2.5) > 0.001) f.push('no cuadra el final'); for (let i = 1; i < P.T.length; i++) if (P.T[i] < P.T[i - 1] - 1e-6 || P.K[i] < P.K[i - 1] - 1e-9 || P.A[i] < P.A[i - 1]) { f.push('va hacia atrás'); break }
      const m1 = enPista(P, 'T', x.inicio + 100), m2 = enPista(P, 'T', x.fin - 20); if (Math.abs(m1.v - 5) > 0.2 || Math.abs(m2.v - 20) > 0.2 || !(m2.km > m1.km)) f.push('velocidad ' + m1.v + '/' + m2.v); if (P.V.filter(v => v === 0).length !== 2) f.push('sin parada'); if (enPista(pistaDe(y), 'T', y.inicio + 100).v !== null) f.push('inventa la velocidad')
      const P0 = D.paseos; D.paseos = D.paseos.concat([x, y]); irTab('rutas'); mapaGrande(true); await esp(250); fichaTrayecto(x); await esp(100); const c = document.getElementById('fichaR')
      if (!c.offsetHeight || c.offsetHeight > innerHeight * 0.34) f.push('alto ' + c.offsetHeight + ' de ' + innerHeight); if (c.scrollWidth > c.clientWidth + 1) f.push('se sale'); if (FR.todas.length !== 2) f.push('falta el compañero')
      document.getElementById('frPlay').click(); await esp(500); if (!FR.anda || !(FR.a > 0)) f.push('el play no anda'); const v = document.getElementById('frC').textContent; if (!/km\/h/.test(v)) f.push('sin velocidad'); document.getElementById('frPlay').click(); const a1 = FR.a; await esp(150); if (FR.a !== a1) f.push('no para')
      const R = document.getElementById('frR'); R.value = 1000; R.oninput(); if (!/2,50/.test(document.getElementById('frB').textContent)) f.push('la barra no llega al final: ' + document.getElementById('frB').textContent); R.value = 100; R.oninput(); if (FR.todas[0].hecho > 20) f.push('no vuelve atrás')
      document.getElementById('frMas').click(); if (document.querySelectorAll('#fichaR .frO button').length < 7 || !document.querySelector('.frO button').offsetHeight || c.scrollWidth > c.clientWidth + 1 || parseFloat(getComputedStyle(c).borderTopLeftRadius) > 40 || /%/.test(getComputedStyle(c).borderTopLeftRadius)) f.push('opciones'); const B = c.querySelector('[data-acc=borrar]'); B.click(); if (!FR || !/Seguro/.test(B.textContent)) f.push('borra sin preguntar')
      document.getElementById('zCapas').click(); if (!document.querySelector('.capasMapa').offsetHeight) f.push('no salen los mapas'); document.getElementById('zCapas').click(); document.getElementById('frX').click(); if (FR || c.offsetHeight) f.push('no se cierra'); { // v209: la última ruta se guarda a la vista y se cierra con un botón
        const C0 = CORR.slice(), A0 = D.usr && D.usr.aciertos, L2 = [x, y].map(claveT), pon = () => { REV_L = L2.slice(); REV_TAB = 'hoy' }; pon(); fichaTrayecto(x); document.getElementById('frOk').click()
        if (!FR || claveT(FR.x) !== L2[1]) f.push('no pasa a la siguiente'); document.getElementById('frCoche').click(); await esp(50)
        const t = (c.querySelector('.frFin') || {}).textContent || '', q = D.paseos.find(z => claveT(z) === L2[1]); if (!/Guardada como coche/.test(t) || !/Repaso terminado/.test(t)) f.push('en la última no dice que está guardada: ' + t); if (!q || !q.manual || q.estado !== 'coche') f.push('la última no se guarda'); if (!CORR.some(z => z.perro === q.perro && z.inicio === q.inicio && z.estado === 'coche')) f.push('la última no se manda a guardar')
        window.FOTO_FIN = c.offsetHeight; document.getElementById('frCierra').click(); if (FR || document.body.classList.contains('mapaGrande') || TAB !== 'hoy') f.push('Cerrar no cierra'); CORR = C0; if (D.usr) D.usr.aciertos = A0; aplicarCorr(); irTab('rutas'); mapaGrande(true); await esp(250)
        REV_L = L2.slice(); fichaTrayecto(y); document.getElementById('frSig').click(); if (!/Te quedan? \d/.test(c.textContent)) f.push('no avisa de las que faltan: ' + c.textContent.slice(-90)); document.getElementById('frFalta').click(); if (!FR || c.querySelector('.frFin')) f.push('no va a la que falta'); REV_L = null; cerrarFichaR() } fichaTrayecto(x); mapaGrande(false); if (FR || document.body.classList.contains('conFR')) f.push('sigue abierta al salir'); mapaGrande(true); await esp(200); for (const z of ['zCalor', 'zVel']) { fichaTrayecto(x); document.getElementById(z).click(); if (FR || document.body.classList.contains('conFR')) f.push(z + ' con la ficha abierta no se ve (v191)'); document.getElementById(z).click() } mapaGrande(false); D.paseos = P0; COLA.length = 0; irTab('hoy'); return f.join(', ') || 'ok'
    })
    if (frOk !== 'ok') mal('ficha del recorrido: ' + frOk); else bien('ficha baja del recorrido, y play con km y velocidad de los dos (v190)')
    // v150: cuánto tarda en pintarse cada pestaña (solo informativo)
    const tiempos = await p.evaluate(() => ['hoy', 'paseos', 'descanso', 'cartilla'].map(t => { const t0 = performance.now(); irTab(t); return t + ' ' + Math.round(performance.now() - t0) + ' ms' }).join(' · '))
    bien('tiempo en pintar: ' + tiempos)
    if (errs.length) mal('errores de JavaScript en el panel: ' + errs.slice(0, 5).join(' | ')); else bien('sin errores de JavaScript')
  } finally { await b.close() }
}
try { await panel() } catch (e) { mal('prueba del panel: ' + e.message) }

for (const a of avisos) console.log('⚠️ ' + a)
if (process.env.PP_DEJAR) console.log('Archivos de la prueba en ' + TMP); else try { fs.rmSync(TMP, { recursive: true, force: true }) } catch (e) {}
console.log(fallos.length ? '\n' + fallos.length + ' fallo(s): NO SUBIR' : '\nTodo bien')
process.exit(fallos.length ? 1 : 0)
