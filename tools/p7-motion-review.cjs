// Phase 07 step 3/4 review: real user gestures (peel drag, buttons, dialogs, drags, wheel, touch) +
// dense frame-by-frame flicker / luminance continuity analysis on real Chrome WebGL screenshots.
const fs = require('fs'), path = require('path'), assert = require('assert/strict')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {PNG} = require(PW + '/lib/utilsBundle')
const {startServer} = require('./http-server.cjs')
const D = path.resolve(__dirname, '..')
const out = path.join(D, 'proof', 'p7-motion')
fs.mkdirSync(out, {recursive:true})

const CLIP = {x:0, y:64, width:1440, height:740}

function analyzePng(buf) {
  const p = PNG.sync.read(buf), n = p.width * p.height
  let lum = 0
  for (let i = 0; i < p.data.length; i += 4) lum += (p.data[i] * .299 + p.data[i+1] * .587 + p.data[i+2] * .114)
  return {w:p.width, h:p.height, data:p.data, lum:+(lum / n).toFixed(3)}
}
function diffStats(a, b) {
  if (!a || !b || a.w !== b.w || a.h !== b.h) return {meanDiff:null, pct30:null}
  let sum = 0, over30 = 0
  const n = a.w * a.h
  for (let i = 0; i < a.data.length; i += 4) {
    const d = Math.max(Math.abs(a.data[i] - b.data[i]), Math.abs(a.data[i+1] - b.data[i+1]), Math.abs(a.data[i+2] - b.data[i+2]))
    sum += d
    if (d > 30) over30++
  }
  return {meanDiff:+(sum / n).toFixed(3), pct30:+(100 * over30 / n).toFixed(2)}
}
const median = arr => { const s = arr.slice().sort((a,b)=>a-b); return s.length ? s[Math.floor(s.length/2)] : 0 }

async function withTimeout(p, ms, label) {
  let t
  try { return await Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(Error('timeout ' + label)), ms) })]) }
  finally { clearTimeout(t) }
}

;(async () => {
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const report = {errors:[], hardFails:[], peel:{}, walkDense:{}, playRun:{}, ignition:{}, interactions:{}, mobile:{}, contextLoss:{}}
  const fail = (msg, e) => { report.hardFails.push(msg + (e ? ': ' + (e.message || e) : '')); console.log('HARD FAIL', msg, e ? (e.message || e) : '') }

  try {
    // ================= Desktop context =================
    const ctx = await browser.newContext({viewport:{width:1440,height:900}, deviceScaleFactor:1, acceptDownloads:true})
    const p = await ctx.newPage(); p.setDefaultTimeout(45000)
    p.on('pageerror', e => { report.errors.push('pageerror: ' + e.message); console.log('PAGEERR', e.message) })
    p.on('console', m => { if (m.type() === 'error') { report.errors.push('console: ' + m.text().slice(0, 300)); console.log('CONSOLE ERR', m.text().slice(0, 300)) } })

    await p.goto(server.url + '/index.html')
    await p.locator('#lift').waitFor({state:'visible'})
    await p.locator('.stub').evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))) })
    await p.evaluate(() => { window.__peelGaps = []; let pr = performance.now(); window.__peelOn = true; const f = t => { window.__peelGaps.push(t - pr); pr = t; if (window.__peelOn) requestAnimationFrame(f) }; requestAnimationFrame(f) })
    const tPeel0 = Date.now()
    {
      const r = await p.locator('#lift').boundingBox(), x = r.x + r.width/2, y = r.y + r.height*.86
      await p.mouse.move(x, y); await p.mouse.down()
      for (let i = 1; i <= 16; i++) { await p.mouse.move(x, y - r.height*.88*i/16); await p.waitForTimeout(25) }
      await p.mouse.up()
    }
    report.peel.maxRafGapMs = Math.round(await p.evaluate(() => { window.__peelOn = false; return Math.max(...window.__peelGaps) }))
    await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted && !document.getElementById('loading'), null, {timeout:60000})
    report.peel.admitAfterDragMs = Date.now() - tPeel0
    report.peel.renderScale = await p.evaluate(() => window.__renderScaleInfo)
    console.log('PEEL', JSON.stringify(report.peel))

    // Dense deterministic route sweep (121 samples)
    let prevImg = null
    const lumArr = [], diffArr = [], pctArr = [], bgSet = new Set(), progSeq = []
    let lastProgCount = await p.evaluate(() => window.__sceneHandle.r.info.programs.length)
    for (let i = 0; i <= 120; i++) {
      const t = +(i / 120).toFixed(5)
      await p.evaluate(t => window.tour.frame('walk', t), t)
      const buf = await p.screenshot({clip:CLIP})
      const img = analyzePng(buf)
      const d = diffStats(prevImg, img)
      lumArr.push(img.lum); diffArr.push(d.meanDiff ?? 0); pctArr.push(d.pct30 ?? 0)
      const meta = await p.evaluate(() => ({bg:window.tour.inspect.summary().bg, progs:window.tour.inspect.summary().programs, active:window.tour.inspect.summary().active, prog:window.tour.inspect.summary().progress}))
      bgSet.add(meta.bg); progSeq.push({t, progs:meta.progs})
      prevImg = img
      if (i % 10 === 0 || d.meanDiff > 28) fs.writeFileSync(path.join(out, `walk-${String(i).padStart(3,'0')}.png`), buf)
    }
    const nonZeroDiffs = diffArr.slice(1)
    const medDiff = median(nonZeroDiffs)
    const spikes = []
    for (let i = 1; i < diffArr.length; i++) {
      const neighbors = [diffArr[i-1], diffArr[Math.min(diffArr.length-1, i+1)]].filter(v => v > 0)
      const localBase = neighbors.length ? Math.max(.4, (neighbors[0] + neighbors[1]) / 2) : medDiff
      if (diffArr[i] > Math.max(12, localBase * 3.2)) spikes.push({i, t:+(i/120).toFixed(4), meanDiff:diffArr[i], localBase:+localBase.toFixed(2), pct30:pctArr[i]})
    }
    const bigLumJumps = []
    for (let i = 1; i < lumArr.length; i++) if (Math.abs(lumArr[i] - lumArr[i-1]) > 12) bigLumJumps.push({i, t:+(i/120).toFixed(4), from:lumArr[i-1], to:lumArr[i]})
    report.walkDense = {samples:lumArr.length, medianStepDiff:+medDiff.toFixed(3), maxStepDiff:Math.max(...diffArr), bgSet:[...bgSet], lumMin:Math.min(...lumArr), lumMax:Math.max(...lumArr), spikes, bigLumJumps, programsMax:Math.max(...progSeq.map(s=>s.progs)), programsEnd:progSeq.at(-1).progs, progsChangedAt:progSeq.filter((s,idx)=>idx&&s.progs!==progSeq[idx-1].progs)}
    console.log('WALK DENSE', JSON.stringify({medianStepDiff:report.walkDense.medianStepDiff, maxStepDiff:report.walkDense.maxStepDiff, bgSet:report.walkDense.bgSet, spikes, bigLumJumps, progsChangedAt:report.walkDense.progsChangedAt}))

    // Continuous real-time play from start: monotonic progress & rAF stats
    await p.evaluate(() => window.tour.jump(0))
    await p.waitForTimeout(300)
    await p.evaluate(() => { window.__pg = []; let prev = null; window.__pgOn = true; const f = () => { const pr = window.tour.inspect.summary().progress; if (prev !== null) window.__pg.push(pr - prev); prev = pr; if (window.__pgOn) requestAnimationFrame(f) }; requestAnimationFrame(f) })
    await p.click('#play')
    await p.waitForTimeout(12000)
    await p.click('#play')
    report.playRun = await p.evaluate(() => { window.__pgOn = false; const deltas = window.__pg.filter(v => v !== 0); const back = deltas.filter(v => v < -0.00001).length; return {samples:deltas.length, backsteps:back, minStep:Math.min(...deltas), maxStep:Math.max(...deltas)} })
    console.log('REAL PLAY 12s', JSON.stringify(report.playRun))

    // Real 05 ignition button ritual
    await p.locator('#chapter button').nth(5).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('05'))
    await p.waitForTimeout(300)
    fs.writeFileSync(path.join(out, 'ign-00-before.png'), await p.screenshot({clip:CLIP}))
    const ignBtn = p.locator('aside button').filter({hasText:'点亮一盏灯'})
    await ignBtn.click()
    const ignLum = [], ignDiff = [], ignImgs = []
    const realT0 = Date.now()
    let prevI = null
    for (let k = 1; k <= 16; k++) {
      await p.waitForTimeout(280)
      const buf = await p.screenshot({clip:CLIP})
      const im = analyzePng(buf)
      const meta = await p.evaluate(() => ({ign:window.tour.inspect.summary().ignition, endHidden:document.getElementById('end').hidden}))
      ignLum.push({ms:Date.now() - realT0, ign:meta.ign, endHidden:meta.endHidden, lum:im.lum})
      if (prevI) ignDiff.push(diffStats(prevI, im).meanDiff)
      prevI = im
      fs.writeFileSync(path.join(out, `ign-${String(k).padStart(2,'0')}.png`), buf)
      ignImgs.push(`ign-${String(k).padStart(2,'0')}.png`)
    }
    await p.locator('#end').waitFor({state:'visible', timeout:15000})
    const rampFrames = ignLum.filter(x => x.ign < .999)
    const inversions = []
    for (let i = 1; i < rampFrames.length; i++) if (rampFrames[i].lum < rampFrames[i-1].lum - .8) inversions.push({a:rampFrames[i-1], b:rampFrames[i]})
    report.ignition = {lumSeries:ignLum, stepDiffs:ignDiff, rampInversions:inversions, endVisible:true}
    console.log('05 IGNITION ramp', JSON.stringify(ignLum.map(x=>({ms:x.ms,ign:x.ign,lum:x.lum}))), 'rampInversions', inversions.length)

    // Exit corridor screenshots moved AFTER ticket/repeat checks so routeSeek reset() does not hide #end before click.

    // Ticket dialog & repeat ritual via real buttons
    await p.click('#ticket')
    await p.locator('dialog[open]').waitFor()
    await p.click('#dismiss')
    await p.locator('dialog[open]').waitFor({state:'hidden'})
    await p.click('#repeat') // toggle off via end ritual repeat control (label depends on state)
    await p.waitForTimeout(200)
    report.interactions.ticketDialogOk = true
    for (const kk of [38, 39, 40, 41, 42]) {
      await p.evaluate(k => window.tour.routeSeek(k), kk)
      await p.waitForTimeout(80)
      await p.screenshot({path:path.join(out, `exit-k${kk}.png`), clip:CLIP})
    }

    // 00 real button & drag
    await p.locator('#chapter button').nth(0).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('00'))
    await p.locator('aside button').filter({hasText:'打开手电'}).click()
    await p.mouse.move(600, 400); await p.mouse.down(); await p.mouse.move(950, 380, {steps:10}); await p.mouse.up()
    await p.waitForTimeout(120)
    const torchOn = await p.evaluate(() => window.tour.inspect.summary().torch)
    report.interactions.torchOnAfterRealDrag = torchOn
    await p.locator('aside button').filter({hasText:'进入主厅'}).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('01'))
    report.interactions.noTicketOnEnterHall = (await p.locator('#lift').count()) === 0

    // 01 pin & guide map
    await p.locator('[data-pin="core"]').click()
    await p.locator('dialog[open]').waitFor()
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({state:'hidden'})
    await p.click('#axon')
    await p.locator('dialog[data-kind="guide"][open]').waitFor()
    await p.click('[data-go="02"]')
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('02'))
    report.interactions.mapJumpTo02Ok = true
    report.interactions.noTicketAfterMapJump = (await p.locator('#lift').count()) === 0

    // 03 stages visual distinctness via real buttons + observer
    await p.locator('#chapter button').nth(3).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('03'))
    const stageHashes = []
    for (const txt of ['A 裸骨', 'B 覆纸', 'C 成灯']) {
      await p.locator('aside button', {hasText:txt}).first().click()
      await p.waitForTimeout(120)
      const buf = await p.screenshot({clip:CLIP})
      stageHashes.push(buf.length)
      fs.writeFileSync(path.join(out, `stage-${txt[0]}.png`), buf)
    }
    report.interactions.stageFrameByteSizes = stageHashes
    report.interactions.stagesVisuallyDistinct = new Set(stageHashes).size >= 2
    await p.locator('aside button', {hasText:'点亮'}).first().click()
    await p.waitForTimeout(120)
    fs.writeFileSync(path.join(out, 'stage-C-lit.png'), await p.screenshot({clip:CLIP}))
    await p.locator('aside button', {hasText:'细节'}).first().click()
    await p.waitForTimeout(120)
    await p.locator('aside button', {hasText:'结构观察'}).first().click()
    await p.locator('dialog[data-kind="observe"][open]').waitFor()
    await p.locator('[data-obs="B"]').click()
    const box = await p.locator('#obsCanvas').boundingBox()
    await p.mouse.move(box.x + box.width*.4, box.y + box.height*.5); await p.mouse.down()
    await p.mouse.move(box.x + box.width*.65, box.y + box.height*.45, {steps:10}); await p.mouse.up()
    await p.locator('[data-obs="C"]').click()
    await p.locator('#obsLight').click()
    await p.waitForTimeout(150)
    await p.screenshot({path:path.join(out, 'observer-lit-c.png')})
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({state:'hidden'})

    // 04 field album & wheel walk
    await p.locator('#chapter button').nth(4).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('04'))
    await p.mouse.move(800, 400)
    for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 90); await p.waitForTimeout(70) }
    report.interactions.wheelIn04Stays04 = (await p.locator('#current').innerText()).startsWith('04')
    await p.locator('aside button', {hasText:'田野档案'}).first().click()
    await p.locator('dialog[data-kind="field"][open]').waitFor()
    const src0 = await p.locator('.plate img').getAttribute('src')
    await p.locator('[data-photo="1"]').click()
    const src1 = await p.locator('.plate img').getAttribute('src')
    report.interactions.albumDistinct = src0 !== src1
    await p.keyboard.press('Escape')
    await ctx.close()

    // ================= Mobile real touch context =================
    const mc = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:1})
    const mp = await mc.newPage(); mp.setDefaultTimeout(45000)
    mp.on('pageerror', e => report.errors.push('mobile pageerror: ' + e.message))
    mp.on('console', m => { if (m.type() === 'error') report.errors.push('mobile console: ' + m.text().slice(0,200)) })
    await mp.goto(server.url + '/index.html')
    await mp.locator('#lift').waitFor()
    await mp.locator('.stub').evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))) })
    {
      const r = await mp.locator('#lift').boundingBox(), x = r.x + r.width/2, y = r.y + r.height*.86
      const cdp = await mc.newCDPSession(mp)
      for (let i = 0; i <= 14; i++) { await cdp.send('Input.dispatchTouchEvent', {type:i ? 'touchMove' : 'touchStart', touchPoints:[{x, y:y - r.height*.88*i/14}]}); await mp.waitForTimeout(22) }
      await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]})
    }
    await mp.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted && !document.getElementById('loading'), null, {timeout:45000})
    // Touch drag on canvas triggers flashlight & moves aim
    {
      const cdp = await mc.newCDPSession(mp)
      const pts = Array.from({length:10}, (_, i) => ({x:220 - i*8, y:400 - i*3}))
      await cdp.send('Input.dispatchTouchEvent', {type:'touchStart', touchPoints:[pts[0]]})
      for (let i = 1; i < pts.length; i++) { await cdp.send('Input.dispatchTouchEvent', {type:'touchMove', touchPoints:[pts[i]]}); await mp.waitForTimeout(20) }
      await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]})
      await mp.waitForTimeout(250)
    }
    report.mobile.touchDragActivatesTorch = await mp.evaluate(() => window.tour.inspect.summary().torch)
    await mp.locator('aside button', {hasText:'进入主厅'}).tap()
    await mp.waitForFunction(() => document.getElementById('current').textContent.startsWith('01'))
    await mp.waitForTimeout(200)
    report.mobile.pinCount = await mp.locator('#pins button:visible').count()
    await mp.screenshot({path:path.join(out, 'mobile-01-tap.png')})
    await mp.locator('#chapter button').nth(5).tap()
    await mp.waitForFunction(() => document.getElementById('current').textContent.startsWith('05'))
    await mp.locator('aside button', {hasText:'点亮一盏灯'}).tap()
    await mp.waitForTimeout(2800)
    await mp.screenshot({path:path.join(out, 'mobile-05-mid-ignite.png')})
    report.mobile.lotusIgniting = await mp.evaluate(() => window.tour.inspect.summary().ignition)
    report.mobile.horizontalOverflow = await mp.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
    await mc.close()

    // Summary assertions (only hard behavior invariants; visual metrics inspected separately)
    assert(report.peel.admitAfterDragMs > 0, 'drag peel admits')
    assert(report.peel.maxRafGapMs < 1200, 'peel not frozen >1.2s, got ' + report.peel.maxRafGapMs)
    assert.deepEqual(report.walkDense.bgSet, ['#171512'], 'no scene background leak during full route walk')
    assert.equal(report.playRun.backsteps, 0, 'continuous play progress never steps backward')
    assert(report.interactions.torchOnAfterRealDrag && report.interactions.noTicketOnEnterHall && report.interactions.mapJumpTo02Ok)
    assert(report.interactions.stagesVisuallyDistinct && report.interactions.wheelIn04Stays04 && report.interactions.albumDistinct)
    assert(report.mobile.touchDragActivatesTorch && report.mobile.pinCount === 4 && !report.mobile.horizontalOverflow)
    assert.equal(report.errors.length, 0, 'zero browser/page errors: ' + report.errors.slice(0, 3).join(' | '))
    report.result = 'PASS'
  } catch (e) {
    report.result = 'FAIL'; report.failure = String(e.stack || e)
    console.error('MOTION REVIEW FAILED', e.message)
  } finally {
    fs.writeFileSync(path.join(out, 'motion-review.json'), JSON.stringify(report, null, 2))
    await withTimeout(browser.close(), 8000, 'close').catch(()=>{})
    await withTimeout(server.close(), 3000, 'srv').catch(()=>{})
    process.exit(report.result === 'PASS' ? 0 : 1)
  }
})()
