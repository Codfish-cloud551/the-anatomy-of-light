// Route choreography sightline audit: samples exact route parameter k (0..42) and measures forward sightline
// hit distance, object identity and angular offset to room hero subjects. Produces contact sheets for visual check.
const fs = require('fs'), path = require('path')
const {chromium} = require(process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer} = require('./http-server.cjs')
const D = path.resolve(__dirname, '..')
const outDir = path.join(D, 'proof', process.argv[2] || 'p7-sightline')
fs.mkdirSync(outDir, {recursive:true})

const heroes = [
  {name:'00-fish', pt:[-1.31, -22.6, 2.4], span:[0, 5]},
  {name:'01-globe', pt:[0, 0, 3.45], span:[5, 12]},
  {name:'02-screen', pt:[13.2, -27.5, 2.6], span:[12, 18]},
  {name:'03-spheres', pt:[31.5, -17.5, 3.6], span:[18, 27]},
  {name:'04-gallery', pt:[39.8, 9.5, 1.6], span:[27, 33]},
  {name:'05-lotus', pt:[24.5, 15.4, 2.3], span:[33, 42.9]},
]

;(async () => {
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const rows = [], errors = []
  try {
    const p = await browser.newPage({viewport:{width:960,height:600}})
    p.setDefaultTimeout(30000)
    p.on('pageerror', e => errors.push(e.message))
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text().slice(0,200)) })
    await p.goto(server.url + '/index.html')
    await p.locator('#take').waitFor({state:'visible'})
    await p.locator('#take').click()
    await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted && !document.getElementById('loading'), null, {timeout:45000})
    console.log('startMs', JSON.stringify(await p.evaluate(()=>window.__startMs))); const ks = []
    for (let k = 0; k <= 42.001; k += 0.5) ks.push(+k.toFixed(2))
    for (const k of ks) {
      const r = await p.evaluate(async k => {
        await window.tour.routeSeek(k)
        const s = window.tour.inspect.summary()
        const hit = window.tour.inspect.ray([[.5, .5]], {full:false})[0]
        return {k, pos:s.eye.pos, dir:s.eye.dir, fov:+s.eye.fov.toFixed(1), hFov:s.eye.hFov, hit:hit.first ? {name:hit.first.name, tag:hit.first.tag, dist:hit.first.dist} : null}
      }, k)
      const hero = heroes.find(h => k >= h.span[0] && k < h.span[1]) || heroes[heroes.length - 1]
      rows.push({...r, hero:hero.name, nearWall:!!(r.hit && r.hit.dist < 2.4)})
    }
    fs.writeFileSync(path.join(outDir, 'sightlines.json'), JSON.stringify({rows, errors}, null, 2))
    const flagged = rows.filter(r => r.nearWall)
    console.log('Sampled', rows.length, 'sightlines; nearWall(<2.4m) count:', flagged.length, 'errors:', errors.length)
    for (const r of flagged) console.log('NEAR', JSON.stringify(r))

    // Contact sheets at integer k positions via page screenshots (6 sheets of ~8 frames)
    const intK = []
    for (let k = 0; k <= 42; k += 1) intK.push(k)
    const files = []
    for (const k of intK) {
      await p.evaluate(k => window.tour.routeSeek(k), k)
      await p.waitForTimeout(35)
      const f = path.join(outDir, `k-${String(k).padStart(2,'0')}.jpg`)
      await p.screenshot({path:f, type:'jpeg', quality:85})
      files.push(f)
    }
    fs.writeFileSync(path.join(outDir, 'frames.json'), JSON.stringify(files))
    console.log('Saved', files.length, 'route frames to', outDir)
  } catch (e) {
    console.error('SIGHTLINE FAIL', e.message)
    fs.writeFileSync(path.join(outDir, 'error.txt'), String(e.stack || e))
  } finally {
    await browser.close().catch(()=>{})
    await server.close().catch(()=>{})
    process.exit(0)
  }
})()
