const fs = require('fs'), path = require('path'), z = require('zlib'), crypto = require('crypto'), {spawnSync} = require('child_process')
process.chdir(__dirname)

const vendor = process.env.AL_NODE_MODULES || 'D:/Codex/CITY IN A SUITCASE/node_modules'
const icons = process.env.AL_LUCIDE_DIR || 'D:/Codex/tools/codex-weixin/runtime/node_modules/lucide'
const master = path.join(__dirname, 'vendor/master')
const read = f => fs.readFileSync(f, 'utf8')
const base = f => fs.readFileSync(f).toString('base64')
function put(file, content) {
  const data = Buffer.isBuffer(content) ? content : Buffer.from(String(content), 'utf8')
  fs.mkdirSync(path.dirname(file), {recursive:true})
  if (!fs.existsSync(file) || !fs.readFileSync(file).equals(data)) fs.writeFileSync(file, data)
}
function slice(s, from, to) {
  const i = s.indexOf(from), j = s.indexOf(to, i)
  if (i < 0 || j < i) throw Error(from)
  return s.slice(i, j)
}

if (fs.existsSync('field/01.jpg')) {
  const run = spawnSync(process.env.AL_PYTHON || 'python', ['-B', path.join(__dirname, 'tools/make_field_derivatives.py')], {cwd:__dirname, encoding:'utf8'})
  if (run.status !== 0) throw Error('Field display derivative step failed: ' + (run.stderr || run.stdout))
}

fs.mkdirSync('data', {recursive:true})
fs.mkdirSync('work', {recursive:true})
const keys = ['gallery', 'rib', 'bloom', 'caseR', 'core', 'frame', 'rebuilt', 'lotusHero']
const maps = ['room', 'floor', 'study', 'glass', 'bareGlass', 'coreColor', 'coreNormal']
const opt = require(path.join(vendor,'meshoptimizer')).MeshoptSimplifier
async function build() {
await opt.ready
for (const k of keys) {
  const f = 'assets/macro/' + k + '.glb'
  if (!fs.existsSync(f)) throw Error('Missing model: ' + f)
  put('data/' + k + '.js', 'window.alData(' + JSON.stringify(k) + ',' + JSON.stringify(z.gzipSync(require('./tools/exhibit-lod.cjs')(fs.readFileSync(f),opt), {level:9}).toString('base64')) + ')')
}
for (const k of maps) {
  const f = path.join(master, 'work', k + '.webp')
  if (!fs.existsSync(f)) throw Error('Missing optical texture: ' + f)
  put('data/' + k + '.js', 'window.alData(' + JSON.stringify(k) + ',' + JSON.stringify('data:image/webp;base64,' + base(f)) + ')')
}

const original = read(path.join(master, 'viewer.js')), slots = read(path.join(master, 'slots.js'))
const moduleText = `import * as T from 'three'
import views from '../assets/views.json'
const v=(x,y,z)=>new T.Vector3(x,z,-y)
const audit='',look='A',base=views.A
const cam=new T.PerspectiveCamera(55,16/9,.05,70)
${slice(original,'const A=v','function draw()')}
export ${slice(slots,'function lightPaper','async function hang').replace('function secondaryMaterial','export function secondaryMaterial').replace('function lining','export function lining')}
export function mount(s,model,images,r){
 const wire=false,room=baked(images[0]),floor=baked(images[1]),study=baked(images[2]),glassEnv=images.slice(3)
 glassEnv.forEach(t=>{t.colorSpace=T.SRGBColorSpace;t.wrapS=T.RepeatWrapping})
 ${slice(original,' model.scene.traverse',' s.background=')}
 ${slice(original,' s.add(model.scene',' r.shadowMap.enabled=')}
 return key
}`
put('work/optics.js', moduleText)

const commonInputs = [
  'museum.js', 'lens.js', 'p7-textures.js', 'assets/macro/room.js', 'architecture.js', 'exhibits.js', 'materials.js', 'paper.js', 'lotus.js', 'lab.js', 'lightroom.js',
  'facilities.js', 'reader.js', 'guide.js', 'observer.js', 'studio.js', 'admission-ticket.js', 'exhibition.css',
  'guide.css', 'observer.css', 'admission.css', 'admission-phase06.css', 'museography.css', 'shell.html', 'layout.json',
  'media.json', 'catalog.cjs', 'exhibition-media/poster-data.js', 'exhibition-media/ASSET-MANIFEST.json', 'exhibition-media/hands-interview-ai-illustration.mp4', 'hands-film.internal.js', 'hands-film.public.js', 'reading.cjs', 'build.cjs', 'questions.json', 'assets/slots.json', 'assets/secondary.json',
  'assets/views.json', ...[...keys, ...maps].map(k => 'data/' + k + '.js'),
]

const list = require('./catalog.cjs')
const {rooms, doors, route, shots} = require('./layout.json')
const styles = ['exhibition', 'guide', 'observer', 'museography', 'admission', 'admission-phase06'].map(f => read(f + '.css')).join('\n')

function sanitizeEmbedRecord(r) {
  const c = {...r}
  delete c.sourceFile
  delete c.sourceHash
  delete c.workbookHash
  c.media = (r.media || []).map(m => m.type === 'image' ? {...m, src: m.src.replace(/^field\//, 'field-web/').replace(/\.jpg$/i, '.webp')} : m)
  return c
}

function buildEdition(publicEdition, embedMode = false) {
  const editionModule = publicEdition ? 'field-display.public.js' : 'field-display.internal.js'
  const inputs = [...commonInputs, editionModule]
  if (!publicEdition && fs.existsSync('data/fieldThumbs.js')) inputs.push('data/fieldThumbs.js', 'tools/make_field_derivatives.py')
  const bundle = require(vendor + '/esbuild').buildSync({
    entryPoints: ['museum.js'], nodePaths: [vendor], bundle: true, write: false, minify: true,
    define: {HAS_LANTERN:'true', PUBLIC_EDITION: publicEdition ? 'true' : 'false', EMBED_EDITION: embedMode ? 'true' : 'false'},
    alias: {lucide:icons + '/dist/esm/lucide.js', 'al-field-view':path.resolve(__dirname, editionModule), 'al-hands-film':path.resolve(__dirname, publicEdition ? 'hands-film.public.js' : 'hands-film.internal.js')},
  }).outputFiles[0].text
  const records = publicEdition ? list.filter(r => r.display !== false && r.public === true) : (embedMode ? list.filter(r => r.display !== false).map(sanitizeEmbedRecord) : list.filter(r => r.display !== false))
  if (publicEdition && records.some(r => r.media.length)) throw Error('Public media allowlist violation')
  const recordsJson = JSON.stringify(records).replaceAll('<', '\\u003c')
  const digest = crypto.createHash('sha256')
  for (const f of [...inputs].sort()) { digest.update(f + '\0'); digest.update(fs.readFileSync(f)) }
  digest.update(embedMode ? 'embed-1' : publicEdition ? 'pub-1' : 'int-1').update(bundle).update(recordsJson)
  const buildId = digest.digest('hex').slice(0, 20)
  const html = read('shell.html')
    .replace('/*styles*/', () => styles)
    .replace('/*bundle*/', () => bundle.replaceAll('</script', '<\\/script'))
    .replaceAll('/*buildId*/', buildId)
    .replace('/*catalog*/', () => recordsJson)
  const readingRecords = publicEdition ? records : list
  return {buildId, html, reading: require('./reading.cjs')(embedMode ? records : readingRecords, rooms, {embed:embedMode}), records}
}

const internal = buildEdition(false), pub = buildEdition(true), embed = buildEdition(false, true)
for (const marker of ['research/internal-originals', 'field/01.jpg', 'field/02.jpg', 'D02_ai_minutes.docx', 'interview-index']) {
  if (embed.html.includes(marker) || embed.reading.includes(marker)) throw Error('Embed edition contains disallowed raw path/reference: ' + marker)
}
for (const marker of ['fieldThumbs.js', 'field/01.jpg', 'D02_ai_minutes.docx', 'interview-index.xlsx', 'C-curation-plan.docx', '__alFieldPayload']) {
  if (pub.html.includes(marker) || pub.reading.includes(marker)) throw Error('Public bundle contains internal-only reference: ' + marker)
}

fs.mkdirSync('media', {recursive:true})
for (const mf of ['hands-interview-ai-illustration.mp4', 'hands-interview-ai-poster.jpg']) put(path.join('media', mf), fs.readFileSync(path.join('exhibition-media', mf)))
// Local files have opaque origins. Supply a same-document source only to internal builds.
const localFilm = 'window.alLocalFilm("data:video/mp4;base64,' + fs.readFileSync('exhibition-media/hands-interview-ai-illustration.mp4').toString('base64') + '")'
put('media/local-film.js', localFilm)
put('index.html', internal.html)
put('Reading.html', internal.reading)
put('Registry.json', JSON.stringify(list, null, 2))
const cols = ['id', 'chapter', 'zh', 'en', 'question', 'body', 'type', 'source', 'date', 'exhibits', 'media', 'verification', 'rights', 'evidenceLevel', 'sourceHash', 'workbookHash', 'public']
const cell = v => '"' + String(typeof v === 'object' && v ? JSON.stringify(v) : v ?? '').replaceAll('"', '""') + '"'
put('Registry.csv', '\ufeff' + [cols.join(','), ...list.map(r => cols.map(k => cell(r[k])).join(','))].join('\r\n'))

fs.rmSync('public', {recursive:true, force:true})
fs.mkdirSync('public/data', {recursive:true})
for (const f of [...[...keys, ...maps].map(k => 'data/' + k + '.js'), 'Three-LICENSE.txt', 'Lucide-LICENSE.txt']) put(path.join('public', f), fs.readFileSync(f))
put('public/index.html', pub.html)
put('public/Reading.html', pub.reading)
put('guide.json', JSON.stringify({units:'m', axes:['east','north','up'], rooms, doors, route, shots, internalBuild:internal.buildId, publicBuild:pub.buildId, interpolation:'centripetal Catmull-Rom', api:'window.exhibitionMap.getState()', event:'al:visit'}, null, 2))

fs.rmSync('embed', {recursive:true, force:true})
fs.mkdirSync('embed/data', {recursive:true})
fs.mkdirSync('embed/field-web', {recursive:true})
fs.mkdirSync('embed/media', {recursive:true})
for (const mf of ['hands-interview-ai-illustration.mp4', 'hands-interview-ai-poster.jpg']) put(path.join('embed/media', mf), fs.readFileSync(path.join('exhibition-media', mf)))
for (const f of [...[...keys, ...maps].map(k => 'data/' + k + '.js'), 'Three-LICENSE.txt', 'Lucide-LICENSE.txt']) put(path.join('embed', f), fs.readFileSync(f))
put('embed/media/local-film.js',localFilm)
put('embed/index.html', embed.html)
put('embed/Reading.html', embed.reading)
const deriv = JSON.parse(fs.readFileSync('work/field-derivatives.json', 'utf8'))
const cleanPayload = {items: deriv.items.map(it => ({id: it.id, data: it.data, width: it.width, height: it.height}))}
put('embed/data/fieldThumbs.js', 'window.__alFieldPayload=' + JSON.stringify(cleanPayload) + ';\n')
for (const f of fs.readdirSync('field-web').filter(n => n.endsWith('.webp')).sort()) {
  put(path.join('embed/field-web', f), fs.readFileSync(path.join('field-web', f)))
}

const integrated = require('./tools/integrate-museum.cjs')()
console.log('Built internal, public and synchronized museum embed', {internalBuild:internal.buildId, publicBuild:pub.buildId, embedBuild:embed.buildId, museumRelease:integrated.release})
}
build().catch(error=>{ console.error(error); process.exitCode=1 })
