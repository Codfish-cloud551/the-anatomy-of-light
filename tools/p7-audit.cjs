const fs = require('fs'), path = require('path')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {startServer} = require(path.resolve(__dirname, 'http-server.cjs'))

const D = path.resolve(__dirname, '..')
const out = path.join(D, 'proof', process.argv[2] || 'p7-baseline')
fs.mkdirSync(out, {recursive:true})
const tag = process.argv[3] || 'baseline'

function gridUV(nx = 40, ny = 28) {
  const pts = []
  for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) pts.push([+(((i + .5) / nx).toFixed(4)), +(((j + .5) / ny).toFixed(4))])
  return pts
}

;(async () => {
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const report = {tag, gpu:null, stops:[], walk:[], viewports:[], axonLeak:null, errors:[]}
  try {
    const ctx = await browser.newContext({viewport:{width:1440,height:900}, deviceScaleFactor:1})
    const p = await ctx.newPage(); p.setDefaultTimeout(40000)
    p.on('pageerror', e => report.errors.push('pageerror: ' + e.message))
    p.on('console', m => { if (m.type() === 'error') report.errors.push('console: ' + m.text().slice(0, 200)) })
    await p.goto(server.url + '/index.html')
    await p.locator('#take').waitFor({state:'visible'})
    await p.locator('#take').click()
    await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
    report.gpu = await p.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'); const e = gl.getExtension('WEBGL_debug_renderer_info'); return e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER) })
    const pts = gridUV(40, 28)

    // Test axon() -> seek restore path for scene.background leak.
    await p.evaluate(() => window.tour.shot('axon'))
    await p.waitForTimeout(200)
    const bgAxon = await p.evaluate(() => ({bg:window.tour.inspect.summary().bg, iso:window.tour.inspect.summary().iso}))
    await p.screenshot({path:path.join(out, 'axon-map.png')})
    await p.locator('#chapter button').nth(1).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('01'))
    await p.waitForTimeout(200)
    const bgAfterChapter = await p.evaluate(() => ({bg:window.tour.inspect.summary().bg, iso:window.tour.inspect.summary().iso}))
    report.axonLeak = {bgAxon, bgAfterChapter}
    console.log('AXON bg test:', JSON.stringify(report.axonLeak))
    if (bgAfterChapter.bg !== bgBeforeVal(report)) {}

    for (let i = 0; i < 6; i++) {
      await p.locator('#chapter button').nth(i).click()
      await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i)
      await p.waitForTimeout(350)
      const s = await p.evaluate(() => window.tour.inspect.summary())
      const rays = await p.evaluate(pts => window.tour.inspect.ray(pts), pts)
      const misses = rays.filter(r => !r.first)
      const coplanar = rays.filter(r => r.coplanar)
      const tagCounts = {}
      for (const r of rays) if (r.first) tagCounts[r.first.tag] = (tagCounts[r.first.tag] || 0) + 1
      const missPts = misses.map(m => [m.u, m.v])
      await p.screenshot({path:path.join(out, `stop-${i}-1440x900.png`)})
      const overlaps = await p.evaluate(() => window.tour.inspect.overlaps(.3).slice(0, 60))
      report.stops.push({chapter:i, label:await p.locator('#current').textContent(), summary:s, rayCount:rays.length, missCount:misses.length, missSample:missPts.slice(0, 16), coplanarCount:coplanar.length, coplanarSample:coplanar.slice(0, 6), tagCounts, overlaps})
      console.log('STOP', i, 'bg', s.bg, 'fov', s.eye.fov, 'hFov', s.eye.hFov, 'miss', misses.length, 'coplanar', coplanar.length, 'tagCounts', JSON.stringify(tagCounts), 'overlaps', overlaps.length)
    }

    for (let k = 0; k <= 40; k++) {
      const t = +(k / 40).toFixed(4)
      await p.evaluate(t => window.tour.frame('walk', t), t)
      await p.waitForTimeout(30)
      const s = await p.evaluate(() => window.tour.inspect.summary())
      const rays = await p.evaluate(pts => window.tour.inspect.ray(pts), pts)
      const misses = rays.filter(r => !r.first)
      const coplanar = rays.filter(r => r.coplanar)
      if (misses.length > 0 || coplanar.length > 6 || k % 4 === 0) {
        await p.screenshot({path:path.join(out, `walk-t${String(Math.round(t * 1000)).padStart(4, '0')}.jpg`), type:'jpeg', quality:88})
      }
      report.walk.push({t, activeIdx:s.active, progress:s.progress, miss:misses.length, coplanar:coplanar.length, missUV:misses.slice(0, 6).map(m => [m.u, m.v]), bg:s.bg, camPos:s.eye.pos})
    }
    console.log('WALK misses total:', report.walk.reduce((n, w) => n + w.miss, 0), 'maxMiss:', Math.max(...report.walk.map(w => w.miss)), 'maxCoplanar:', Math.max(...report.walk.map(w => w.coplanar)), 'bg after walk:', report.walk.at(-1).bg)

    const vps = [[1440,900],[1920,1080],[2560,1440],[2560,1080],[1024,768],[768,1024],[390,844],[320,800]]
    for (const [w, h] of vps) {
      await p.setViewportSize({width:w, height:h})
      await p.waitForTimeout(250)
      const vRow = {viewport:[w,h], chapters:[]}
      for (const ch of [1, 3]) {
        await p.locator('#chapter button').nth(ch).click()
        await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), ch)
        await p.waitForTimeout(250)
        const info = await p.evaluate(ch => {
          const s = window.tour.inspect.summary()
          const sph = ch === 1
            ? window.tour.inspect.spherePlan(2.45, 0, 3.54, 1.85)
            : window.tour.inspect.spherePlan(27.24, -14.87, 2.84, 1.5)
          return {eye:s.eye, canvas:s.canvas, sph}
        }, ch)
        await p.screenshot({path:path.join(out, `vp-${w}x${h}-ch0${ch}.jpg`), type:'jpeg', quality:90})
        vRow.chapters.push({ch, eye:info.eye, canvas:info.canvas, sph:info.sph})
      }
      console.log('VP', w, h, JSON.stringify(vRow.chapters.map(c => ({ch:c.ch, fov:c.eye.fov, hFov:c.eye.hFov, sphAspect:c.sph.aspectRatio, canvas:c.canvas}))))
      report.viewports.push(vRow)
    }
    await ctx.close()
    fs.writeFileSync(path.join(out, `${tag}-audit.json`), JSON.stringify(report, null, 2))
    console.log('AUDIT SAVED to', path.join(out, `${tag}-audit.json`), 'errors:', report.errors.length)
  } finally {
    await browser.close()
    await server.close()
  }
})().catch(e => { console.error(e); process.exit(1) })
function bgBeforeVal(r) { return '0x171512' }
