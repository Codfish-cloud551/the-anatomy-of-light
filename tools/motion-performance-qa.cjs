const fs = require('fs'), path = require('path'), assert = require('assert/strict')
const pwPath = 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(pwPath), {PNG} = require(pwPath + '/lib/utilsBundle')
const {startServer} = require('./http-server.cjs')

const D = path.resolve(__dirname, '..')
const outDir = path.join(D, 'proof/motion-performance')
fs.mkdirSync(outDir, {recursive:true})
const report = {checks:[], lightTransition:[], chapterSamples:[], performance:{}, result:'FAIL'}
const check = (name, ok, detail) => {
  if (!ok) throw new Error('ASSERT FAILED: ' + name + (detail ? ' | ' + JSON.stringify(detail) : ''))
  report.checks.push(name)
  console.log('MOTION/PERF PASS', name, detail !== undefined ? JSON.stringify(detail) : '')
}

function lumaStats(buf, box) {
  const im = PNG.sync.read(buf)
  const x0 = box ? box.x : 0, y0 = box ? box.y : 0, w = box ? box.width : im.width, h = box ? box.height : im.height
  const vals = []
  let s = 0, s2 = 0
  for (let y = y0; y < Math.min(im.height, y0 + h); y++) {
    for (let x = x0; x < Math.min(im.width, x0 + w); x++) {
      const i = (y * im.width + x) * 4
      const l = 0.2126 * im.data[i] + 0.7152 * im.data[i + 1] + 0.0722 * im.data[i + 2]
      vals.push(l); s += l; s2 += l * l
    }
  }
  const mean = s / vals.length, std = Math.sqrt(Math.max(0, s2 / vals.length - mean * mean))
  return {mean, std}
}

async function main() {
  const server = await startServer(D, {cache:'no-store'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  try {
    const ctx = await browser.newContext({viewport:{width:1440, height:900}, deviceScaleFactor:1})
    const p = await ctx.newPage(); p.setDefaultTimeout(60000)
    const errors = [], netBytes = {total:0}
    p.on('pageerror', e => errors.push('pageerror:' + e.message))
    p.on('console', m => { if (m.type() === 'error') errors.push('console:' + m.text().slice(0, 180)) })
    p.on('requestfinished', async req => { try { const s = await req.sizes(); netBytes.total += (s.responseBodySize || 0) + (s.responseHeadersSize || 0) } catch {} })
    await p.goto(server.url + '/index.html', {waitUntil:'domcontentloaded'})
    await p.locator('#lift').waitFor({state:'visible', timeout:25000})
    await p.locator('#take').click()
    await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted === true, null, {timeout:35000})
    await p.waitForTimeout(1000)
    await p.evaluate(() => window.tour.setScale(1))

    // --- 1. 05 real click light-up transition: frame-by-frame luminance & camera stability ---
    await p.evaluate(() => window.tour.shot('dark'))
    await p.waitForTimeout(300)
    const clip = {x:470, y:190, width:500, height:480}
    const darkBuf = await p.locator('#hallView').screenshot()
    const darkLuma = lumaStats(darkBuf, {x:200, y:80, width:1040, height:620}).mean
    await p.screenshot({path:path.join(outDir, 'transition-00-dark-start.png')})

    await p.evaluate(() => {
      const b = [...document.querySelectorAll('aside button')].find(x => /点亮一盏灯/.test(x.textContent))
      b.click()
    })
    const samples = []
    for (let i = 0; i < 30; i++) {
      await p.waitForTimeout(180)
      const b = await p.locator('#hallView').screenshot()
      const l = lumaStats(b, {x:200, y:80, width:1040, height:620})
      const st = await p.evaluate(() => {
        let pl = 0
        window.__sceneHandle.scene.traverse(o => { if (o.isPointLight && Math.abs(o.position.x - 24.5) < .1) pl = o.intensity })
        const e = window.__sceneHandle.eye.position
        return {pointIntensity:pl, cam:[e.x, e.y, e.z], label:document.querySelector('aside button')?.textContent || ''}
      })
      samples.push({i, tApproxMs:(i + 1) * 180, luma:+l.mean.toFixed(3), std:+l.std.toFixed(3), pointIntensity:+st.pointIntensity.toFixed(3), cam:st.cam.map(v => +v.toFixed(5)), label:st.label})
      if (i % 6 === 0 || i === 29) fs.writeFileSync(path.join(outDir, `light-ramp-frame-${String(i).padStart(2, '0')}.png`), b)
    }
    report.lightTransition = samples
    const lumas = samples.map(s => s.luma)
    const lumaDeltas = lumas.slice(1).map((v, i) => v - lumas[i])
    const pDeltas = samples.slice(1).map((s, i) => s.pointIntensity - samples[i].pointIntensity)
    const minLumaDrop = Math.min(...lumaDeltas), maxLumaStep = Math.max(...lumaDeltas)
    const minPDrop = Math.min(...pDeltas)
    const cam0 = samples[0].cam, camDrift = Math.max(...samples.map(s => Math.hypot(s.cam[0] - cam0[0], s.cam[1] - cam0[1], s.cam[2] - cam0[2])))
    check('05 lotus internal PointLight rises monotonically from dark to full', samples[0].pointIntensity < 1.0 && samples.at(-1).pointIntensity > 5.2 && minPDrop > -0.02, {start:samples[0].pointIntensity, end:samples.at(-1).pointIntensity, minPDrop})
    check('05 visual luminance rises without flicker dips or single-frame flash jumps', lumas.at(-1) > darkLuma + 35 && minLumaDrop > -2.5 && maxLumaStep < 24, {darkLuma:+darkLuma.toFixed(2), endLuma:+lumas.at(-1).toFixed(2), minLumaDrop:+minLumaDrop.toFixed(3), maxLumaStep:+maxLumaStep.toFixed(3)})
    const holdSamples = samples.filter(s => s.tApproxMs >= 1800)
    const holdCam0 = holdSamples[0].cam, holdDrift = Math.max(...holdSamples.map(s => Math.hypot(s.cam[0] - holdCam0[0], s.cam[1] - holdCam0[1], s.cam[2] - holdCam0[2])))
    const earlyCams = samples.filter(s => s.tApproxMs < 1800).map(s => s.cam)
    let maxSettleStep = 0
    for (let i = 1; i < earlyCams.length; i++) maxSettleStep = Math.max(maxSettleStep, Math.hypot(earlyCams[i][0]-earlyCams[i-1][0], earlyCams[i][1]-earlyCams[i-1][1], earlyCams[i][2]-earlyCams[i-1][2]))
    check('05 camera stays physically stationary during main 5.4s illumination and smooth during settle', holdDrift < 0.001 && maxSettleStep < 0.06, {holdCamDriftM:holdDrift, maxEarlySampleStepM:+maxSettleStep.toFixed(5), overallSampleDriftM:camDrift})
    check('05 after light-up button switches to extinguish state', samples.at(-1).label.includes('熄灭'))

    // Extinguish -> returns to dark without flash
    await p.evaluate(() => { const b = [...document.querySelectorAll('aside button')].find(x => /熄灭/.test(x.textContent)); if (b) b.click() })
    await p.waitForTimeout(500)
    const offBuf = await p.locator('#hallView').screenshot()
    const offLuma = lumaStats(offBuf, {x:200, y:80, width:1040, height:620}).mean
    check('05 extinguish returns to pre-light dark luminance cleanly', Math.abs(offLuma - darkLuma) < 3.0, {darkLuma, offLuma})

    // --- 2. Sequential chapter switches: no ticket, no black solid frames, finite camera ---
    for (let ch = 0; ch < 6; ch++) {
      await p.locator('#chapter button').nth(ch).click()
      await p.waitForFunction(c => document.getElementById('current').textContent.startsWith('0' + c), ch, {timeout:30000})
      await p.waitForTimeout(350)
      const buf = await p.locator('#hallView').screenshot()
      const st = lumaStats(buf, {x:150, y:110, width:1140, height:600})
      const camOk = await p.evaluate(() => { const e = window.__sceneHandle.eye.position; return Number.isFinite(e.x) && Number.isFinite(e.y) && Number.isFinite(e.z) })
      check(`chapter switch to 0${ch} keeps no ticket, finite camera and real scene pixels (std>2)`, await p.locator('#lift').count() === 0 && camOk && st.std > 2.0, {mean:+st.mean.toFixed(2), std:+st.std.toFixed(2)})
      report.chapterSamples.push({ch, mean:+st.mean.toFixed(2), std:+st.std.toFixed(2)})
    }

    // --- 3. Performance & budget metrics vs formal P7 baseline (same measurement protocol) ---
    const baselineDoc = JSON.parse(fs.readFileSync(path.join(D, 'docs/performance-baseline-p07.json'), 'utf8'))
    const base = baselineDoc.baseline
    report.performance.baselineReference = {package:baselineDoc.baselinePackage, baseline:base}
    report.performance.views = {}
    for (const [name, key] of [['01-master', 'master'], ['05-lit', 'lit']]) {
      await p.evaluate(k => window.tour.shot(k), key)
      await p.waitForTimeout(350)
      const m = await p.evaluate(() => {
        const {r, scene, eye} = window.__sceneHandle
        r.setPixelRatio(1); r.setSize(1440, 900, false)
        r.shadowMap.needsUpdate = false
        for (let i = 0; i < 4; i++) r.render(scene, eye)
        const gl = r.getContext(), px = new Uint8Array(4)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
        r.info.autoReset = false; r.info.reset()
        const t0 = performance.now()
        for (let i = 0; i < 20; i++) r.render(scene, eye)
        gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px)
        const batchMs = (performance.now() - t0) / 20
        const mainPass = {triangles:Math.round(r.info.render.triangles / 20), calls:Math.round(r.info.render.calls / 20)}
        r.info.autoReset = true; r.info.reset()
        r.shadowMap.needsUpdate = true; r.info.autoReset = false; r.info.reset()
        r.render(scene, eye)
        const withShadowPass = {triangles:r.info.render.triangles, calls:r.info.render.calls}
        r.info.autoReset = true; r.info.reset()
        r.shadowMap.needsUpdate = false
        return {mainPass, withShadowPass, amortizedRenderMsPerFrame:+batchMs.toFixed(2)}
      })
      m.budget = {
        maxCalls: base[name].mainPass.calls + 25,
        maxTriangles: Math.ceil(base[name].mainPass.triangles * 1.02),
        maxAmortizedMs: +(base[name].amortizedRenderMsPerFrame * 1.35).toFixed(2),
      }
      report.performance.views[name] = m
      check(`budget [${name}] triangles & draw calls vs P7 baseline`, m.mainPass.triangles <= m.budget.maxTriangles && m.mainPass.calls <= m.budget.maxCalls, {actual:m.mainPass, budget:m.budget})
      check(`budget [${name}] amortized render ms within 135% of P7 baseline`, m.amortizedRenderMsPerFrame <= m.budget.maxAmortizedMs, {amortizedRenderMsPerFrame:m.amortizedRenderMsPerFrame, baseline:base[name].amortizedRenderMsPerFrame, max:m.budget.maxAmortizedMs})
    }
    report.performance.entryHtmlBytes = fs.statSync(path.join(D, 'index.html')).size
    report.performance.embedHtmlBytes = fs.statSync(path.join(D, 'museum/light/index.html')).size
    report.performance.totalHttpTransferBytes = netBytes.total
    report.performance.methodNotes = baselineDoc.methodNotes

    // Fresh page moving walk rAF at normal adaptive scale:
    const p2 = await ctx.newPage(); p2.setDefaultTimeout(60000)
    await p2.goto(server.url + '/index.html', {waitUntil:'domcontentloaded'})
    await p2.locator('#lift').waitFor({state:'visible', timeout:25000})
    await p2.locator('#take').click()
    await p2.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted === true, null, {timeout:35000})
    await p2.waitForTimeout(800)
    await p2.evaluate(() => { document.getElementById('play').click() })
    await p2.waitForTimeout(300)
    const raf = await p2.evaluate(() => new Promise(resolve => {
      const ds = []; let prev = performance.now(), n = 0
      function f(t) { ds.push(t - prev); prev = t; if (++n < 150) requestAnimationFrame(f); else resolve(ds.slice(2)) }
      requestAnimationFrame(f)
    }))
    const sr = [...raf].sort((a, b) => a - b)
    report.performance.movingWalkRaf = {
      samples:sr.length, p50Ms:+sr[Math.floor(sr.length * .5)].toFixed(2), p95Ms:+sr[Math.floor(sr.length * .95)].toFixed(2), maxMs:+sr.at(-1).toFixed(2),
      renderScale:await p2.evaluate(() => window.__renderScaleInfo),
    }
    check('moving walk rAF P95 <= 55ms on test environment', report.performance.movingWalkRaf.p95Ms <= 55, report.performance.movingWalkRaf)
    await p2.close()

    check('zero page errors or console errors during motion/performance run', errors.length === 0, errors.slice(0, 3))
    report.result = 'PASS'
    await ctx.close()
  } finally {
    fs.writeFileSync(path.join(outDir, 'motion-performance.json'), JSON.stringify(report, null, 2), 'utf8')
    await browser.close()
    await server.close()
  }
}
const wd = setTimeout(() => { console.error('motion-performance watchdog'); process.exit(2) }, 240000)
main().then(() => { clearTimeout(wd); process.exit(0) }).catch(e => { clearTimeout(wd); console.error(e); process.exit(1) })
