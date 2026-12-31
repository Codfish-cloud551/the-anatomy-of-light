const fs = require('fs'), path = require('path'), {performance} = require('perf_hooks')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {startServer} = require(path.resolve(__dirname, 'http-server.cjs'))

const D = path.resolve(__dirname, '..')
const baselineRoot = path.resolve(process.env.AL_BASELINE_ROOT || 'D:/Codex/AL_PHASE06_AUDIT_CANDIDATE')
const outRoot = path.join(D, 'proof/performance')
fs.mkdirSync(outRoot, {recursive:true})

const stats = arr => {
  if (!arr.length) return {n:0, p50:null, p95:null, max:null, mean:null}
  const a = [...arr].sort((x, y) => x - y), sum = a.reduce((x, y) => x + y, 0)
  const pct = p => +a[Math.min(a.length - 1, Math.ceil(a.length * p) - 1)].toFixed(2)
  return {n:a.length, p50:pct(.5), p95:pct(.95), max:+a.at(-1).toFixed(2), mean:+(sum/a.length).toFixed(2)}
}
async function readyNoTicket(p) {
  await p.evaluate(() => Promise.race([
    window.tour && window.tour.ready ? window.tour.ready : Promise.resolve(),
    new Promise((_, r) => setTimeout(() => r(Error('tour.ready timeout after 45000ms')), 45000)),
  ]))
}
async function admitIfPresent(p, touch = false) {
  const lift = p.locator('#lift')
  if (!(await lift.count())) { await readyNoTicket(p); return {ticketToWorldReadyMs:0, hasTicket:false} }
  await lift.waitFor({state:'visible', timeout:15000})
  await p.locator('.stub').evaluate(async el => Promise.race([
    Promise.all(el.getAnimations({subtree:true}).map(a => a.finished.catch(() => {}))),
    new Promise(r => setTimeout(r, 5000)),
  ]))
  const t0 = performance.now()
  if (touch) {
    const r = await lift.boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * .86
    const cdp = await p.context().newCDPSession(p)
    for (let i = 0; i <= 12; i++) {
      await cdp.send('Input.dispatchTouchEvent', {type:i ? 'touchMove' : 'touchStart', touchPoints:[{x, y:y - r.height * .86 * i / 12}]})
      await p.waitForTimeout(20)
    }
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]})
  } else await p.locator('#take').click()
  const tAdmitClick = performance.now()
  await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
  const admittedMs = performance.now()
  await p.waitForFunction(() => !document.getElementById('loading'), null, {timeout:15000}).catch(() => {})
  const t1 = performance.now()
  return {
    hasTicket:true,
    peelGestureMs:Math.round(tAdmitClick - t0),
    ticketToWorldReadyMs:Math.round(t1 - t0),
    note:'ticketToWorldReadyMs covers peel gesture, glide/confirm timer, lazy model load and shader compilation up to admitted state',
  }
}
async function jump(p, i, touch = false) {
  const t0 = performance.now()
  if (touch) await p.locator('#chapter button').nth(i).tap(); else await p.locator('#chapter button').nth(i).click()
  await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i, {timeout:45000})
  await p.waitForTimeout(120)
  return {ms:Math.round(performance.now() - t0), loaded:await p.evaluate(() => tour.loaded()), render:await p.evaluate(() => tour.stats())}
}
async function sampleRaf(page, durationMs) {
  await page.evaluate(() => {
    window.__rafSample = []
    let last = performance.now(), active = true
    window.__stopRafSample = () => { active = false }
    const tick = now => { if (!active) return; window.__rafSample.push(now - last); last = now; requestAnimationFrame(tick) }
    requestAnimationFrame(tick)
  })
  await page.waitForTimeout(durationMs)
  const raw = await page.evaluate(() => { window.__stopRafSample(); return window.__rafSample.slice(2) })
  return {rawCount:raw.length, ...stats(raw), note:'rAF interval in ms, NOT GPU frame time; includes browser compositor and main-thread scheduling'}
}
async function dragMainHall(p, touch, box) {
  const x0 = box.x + box.width * .5, y0 = box.y + box.height * .45
  if (!touch) {
    await p.mouse.move(x0, y0); await p.mouse.down()
    for (let s = 0; s < 28; s++) { await p.mouse.move(x0 + Math.sin(s * .45) * box.width * .16, y0 + Math.cos(s * .3) * 35); await p.waitForTimeout(85) }
    await p.mouse.up()
  } else {
    const cdp = await p.context().newCDPSession(p)
    await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[{x:x0, y:y0, id:0}]})
    for (let s = 1; s <= 28; s++) {
      await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[{x:x0 + Math.sin(s * .45) * box.width * .16, y:y0 + Math.cos(s * .3) * 35, id:0}]})
      await p.waitForTimeout(85)
    }
    await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]})
  }
}
async function runProfile(label, root, viewport, touch, iterations = 2, cacheMode = process.env.AL_HTTP_CACHE || 'no-store') {
  const server = await startServer(root, {cache:cacheMode})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const ctx = await browser.newContext({viewport, isMobile:touch, hasTouch:touch, deviceScaleFactor:1, acceptDownloads:true})
  const p = await ctx.newPage(); p.setDefaultTimeout(45000)
  const errors = []
  p.on('pageerror', e => errors.push(e.message))
  p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
  const out = {label, root, viewport, touch, errors, chapters:[], mainDragSamples:[], lotusActiveSamples:[], fullLightMs:[], heap:[]}
  try {
    const navStart = performance.now()
    await p.goto(server.url + '/index.html')
    await p.locator('#lift').waitFor({timeout:8000}).catch(() => {})
    out.ticketReadyMs = Math.round(performance.now() - navStart)
    out.indexHtmlDiskBytes = fs.statSync(path.join(root, 'index.html')).size
    out.preAdmission = await p.evaluate(() => ({
      navEncodedBytes:performance.getEntriesByType('navigation')[0]?.encodedBodySize || null,
      resourceEncodedBytes:performance.getEntriesByType('resource').reduce((n, r) => n + (r.encodedBodySize || 0), 0),
      resourceTransferBytes:performance.getEntriesByType('resource').reduce((n, r) => n + (r.transferSize || 0), 0),
      resourceCount:performance.getEntriesByType('resource').length,
    }))
    out.admission = await admitIfPresent(p, touch)
    out.postAdmissionResources = await p.evaluate(() => ({
      resourceEncodedBytes:performance.getEntriesByType('resource').reduce((n, r) => n + (r.encodedBodySize || 0), 0),
      resourceCount:performance.getEntriesByType('resource').length,
    }))
    out.initialLoaded = await p.evaluate(() => tour.loaded())
    out.initialRender = await p.evaluate(() => tour.stats())
    out.httpCacheMode = cacheMode
  out.gpu = await p.evaluate(() => { const gl = document.querySelector('canvas').getContext('webgl2'), e = gl.getExtension('WEBGL_debug_renderer_info'); return {renderer:e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER), version:gl.getParameter(gl.VERSION), drawingBuffer:[gl.drawingBufferWidth, gl.drawingBufferHeight], dpr:devicePixelRatio} })
    for (let i = 1; i <= 5; i++) {
      out.chapters.push({chapter:i, ...await jump(p, i, touch)})
      const cdp = await ctx.newCDPSession(p)
      await cdp.send('Performance.enable').catch(() => {})
      const metrics = await cdp.send('Performance.getMetrics').catch(() => ({metrics:[]}))
      out.heap.push({chapter:i, jsHeapUsed:metrics.metrics.find(m => m.name === 'JSHeapUsedSize')?.value || null})
    }
    for (let k = 0; k < iterations; k++) {
      await jump(p, 1, touch)
      const box = await p.locator('#hallView').boundingBox()
      const samplePromise = sampleRaf(p, 2900)
      await dragMainHall(p, touch, box)
      out.mainDragSamples.push(await samplePromise)
      out.mainDragRenderStats = await p.evaluate(() => tour.stats())
      await jump(p, 5, touch)
      const rStart = performance.now(), sPromise = sampleRaf(p, 5250)
      if (touch) await p.locator('aside button').first().tap(); else await p.locator('aside button').first().click()
      await p.locator('#end').waitFor({state:'visible', timeout:20000})
      out.fullLightMs.push(Math.round(performance.now() - rStart))
      out.lotusActiveSamples.push(await sPromise)
    }
    out.lotusRenderStats = await p.evaluate(() => tour.stats())
    out.loadedAfterTour = await p.evaluate(() => tour.loaded())
    out.finalResources = await p.evaluate(() => {
      const res = performance.getEntriesByType('resource')
      return {
        resourceEncodedBytes:res.reduce((n, r) => n + (r.encodedBodySize || 0), 0),
        resourceTransferBytes:res.reduce((n, r) => n + (r.transferSize || 0), 0),
        resourceCount:res.length,
        largest:res.slice().sort((a, b) => b.encodedBodySize - a.encodedBodySize).slice(0, 14).map(r => ({path:new URL(r.name).pathname, encodedBytes:r.encodedBodySize})),
      }
    })
    if (errors.length) throw Error(errors.join(' | '))
    out.result = 'PASS'
  } catch (e) { out.result = 'FAIL'; out.failure = String(e.stack || e); throw e }
  finally {
    fs.writeFileSync(path.join(outRoot, label + '.json'), JSON.stringify(out, null, 2))
    if (process.env.AL_PERF_TAG) fs.writeFileSync(path.join(outRoot, process.env.AL_PERF_TAG + '-' + label + '.json'), JSON.stringify(out, null, 2))
    await Promise.race([browser.close(), new Promise(r => setTimeout(r, 12000))]).catch(() => {})
    await server.close()
  }
  return out
}
const watchdog = setTimeout(() => { console.error('performance watchdog timeout after 600s'); process.exit(2) }, 600000)
;(async() => {
  if (!fs.existsSync(path.join(baselineRoot, 'index.html'))) throw Error('Baseline root missing: ' + baselineRoot)
  const modes = [
    ['baseline-desktop', baselineRoot, {width:1440,height:900}, false],
    ['phase06-desktop', D, {width:1440,height:900}, false],
    ['phase06-mobile', D, {width:390,height:844}, true],
  ]
  const results = []
  if (process.env.AL_EXTRA_HTTPCACHE === '1') modes.push(['phase06-desktop-httpcache', D, {width:1440,height:900}, false])
  const only = process.env.AL_ONLY || ''
  for (const m of modes) {
    if (only && m[0] !== only) continue
    console.log('PERF START', m[0]); results.push(await runProfile(...m)); console.log('PERF DONE', m[0])
  }
  const summary = {createdAt:new Date().toISOString(), tag:process.env.AL_PERF_TAG || 'latest', environmentNote:'Same-machine sequential runs; headless Chrome on local CPU/GPU. rAF intervals are not GPU timings. All repetitions retained.', baselineRoot, results}
  if (!process.env.AL_NO_SUMMARY) fs.writeFileSync(path.join(outRoot, 'summary.json'), JSON.stringify(summary, null, 2))
  if (summary.tag !== 'latest') fs.writeFileSync(path.join(outRoot, summary.tag + '-summary.json'), JSON.stringify(summary, null, 2))
  console.log('All three performance profiles complete')
})().then(() => { clearTimeout(watchdog); process.exit(0) }).catch(e => { clearTimeout(watchdog); console.error(e); process.exit(1) })
