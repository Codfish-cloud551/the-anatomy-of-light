// Fast visual capture for iteration loop: real Chrome WebGL, zero synthetic renders.
const fs = require('fs'), path = require('path')
const {chromium} = require(process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer} = require('./http-server.cjs')

const D = path.resolve(__dirname, '..')
const tag = process.argv[2] || 'quick'
const out = path.join(D, 'proof', tag)
fs.mkdirSync(out, {recursive:true})
const mode = process.argv[3] || 'all'

async function withTimeout(p, ms, label) {
  let t
  try { return await Promise.race([p, new Promise((_, rej) => { t = setTimeout(() => rej(Error('timeout ' + label)), ms) })]) }
  finally { clearTimeout(t) }
}

;(async () => {
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const report = {tag, errors:[], stops:[], extra:[], stats:{}}
  const flush = () => fs.writeFileSync(path.join(out, tag + '-report.json'), JSON.stringify(report, null, 2))
  try {
    const ctx = await browser.newContext({viewport:{width:1440,height:900}, deviceScaleFactor:1})
    const p = await ctx.newPage()
    p.setDefaultTimeout(35000)
    p.on('pageerror', e => { report.errors.push('pageerror: ' + e.message); console.log('PAGEERROR', e.message.slice(0, 300)) })
    p.on('console', m => {
      if (m.type() === 'error') { report.errors.push('console: ' + m.text().slice(0, 500)); console.log('CONSOLE ERR', m.text().slice(0, 500)) }
    })
    const t0 = Date.now()
    await p.goto(server.url + '/index.html')
    await p.locator('#take').waitFor({state:'visible'})
    await p.screenshot({path:path.join(out, 'ticket.png')})
    await p.locator('#take').click()
    await withTimeout(p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted && !document.getElementById('loading'), null, {timeout:40000}), 45000, 'admission')
    report.entryMs = Date.now() - t0
    report.renderScale = await p.evaluate(() => window.__renderScaleInfo || null)
    console.log('Admitted in', report.entryMs, 'ms', 'scale', JSON.stringify(report.renderScale))

    const shot = async (name, opts = {}) => {
      await p.waitForTimeout(opts.wait ?? 160)
      await p.screenshot({path:path.join(out, name + (opts.jpg ? '.jpg' : '.png')), ...(opts.jpg ? {type:'jpeg', quality:90} : {})})
      const s = await p.evaluate(() => {
        const st = window.tour.stats()
        return {active:window.tour.inspect.summary().active, calls:st.calls, triangles:st.triangles, geometries:st.geometries, textures:st.textures, programs:window.tour.inspect.summary().programs, fov:+window.tour.inspect.summary().eye.fov.toFixed(1), hFov:window.tour.inspect.summary().eye.hFov}
      })
      report.extra.push({name, ...s})
      console.log(name, JSON.stringify(s))
    }

    await shot('00-stop', {wait:250})
    // 00 with torch on & aimed at fish
    await p.evaluate(() => window.tour.shot('torch'))
    await shot('00-torch', {wait:200})
    await shot('00-stop-clean', {wait:100})

    for (let i = 1; i < 6; i++) {
      await p.locator('#chapter button').nth(i).click()
      await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i)
      await shot('0' + i + '-stop', {wait:250})
      report.stops.push({chapter:i, summary:await p.evaluate(() => { const s = window.tour.inspect.summary(); return {eye:s.eye, canvas:s.canvas, lightsOn:s.lights.filter(l=>l.intensity>0.01).length, loaded:s.loaded} })})
    }

    // 05 ignition stages via frame('light') (t is normalized 0..1 fraction of 16s sequence: ramp .1875 -> .525)
    await p.evaluate(() => window.tour.frame('light', 0.02))
    await shot('05-dark-ritual', {wait:150})
    await p.evaluate(() => window.tour.frame('light', 0.34))
    await shot('05-mid-ignition', {wait:150})
    await p.evaluate(() => window.tour.frame('light', 1.0))
    await shot('05-fully-lit', {wait:150})

    // 03 stage comparisons via buttons
    await p.locator('#chapter button').nth(3).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('03'))
    for (const [label, name] of [['A 裸骨', '03-A-bare'], ['B 覆纸', '03-B-paper'], ['C 成灯', '03-C-full']]) {
      await p.locator('aside button', {hasText:label}).first().click()
      await shot(name, {wait:180})
    }
    await p.locator('aside button', {hasText:'全景'}).first().click()
    await shot('03-panorama', {wait:180})

    // 01 material detail close views via real mouse look drag
    await p.locator('#chapter button').nth(1).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('01'))
    // Look left toward fish & plinths
    await p.mouse.move(720, 450); await p.mouse.down(); await p.mouse.move(1180, 450, {steps:12}); await p.mouse.up()
    await shot('01-look-left-fish', {wait:120})
    await p.mouse.move(720, 450); await p.mouse.down(); await p.mouse.move(280, 450, {steps:12}); await p.mouse.up()
    // Look right toward pier & bloom
    await p.mouse.move(720, 450); await p.mouse.down(); await p.mouse.move(260, 430, {steps:12}); await p.mouse.up()
    await shot('01-look-right-pier', {wait:120})
    // Back to center then look down toward plinths & floor
    await p.mouse.move(720, 450); await p.mouse.down(); await p.mouse.move(1180, 600, {steps:12}); await p.mouse.up()
    await shot('01-look-down-plinths', {wait:120})

    // 3D cutaway axon via shot('axon'), then guide map dialog via real #axon button, then restore via Escape.
    await p.evaluate(() => window.tour.shot('axon'))
    await p.waitForTimeout(200)
    await shot('axon-3d-cutaway', {wait:50})
    await p.locator('#chapter button').nth(4).click()
    await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('04'))
    report.bgAfterAxon = await p.evaluate(() => window.tour.inspect.summary().bg)
    await shot('04-after-axon', {wait:200})
    await p.click('#axon')
    await p.locator('dialog[data-kind="guide"][open]').waitFor()
    await shot('guide-map-dialog', {wait:120})
    await p.keyboard.press('Escape')
    await p.waitForSelector('dialog[open]', {state:'hidden'})
    // North-facing-back view in 04 (look back toward entrance to verify reverse side of panels is clean too)
    await p.mouse.move(720, 450); await p.mouse.down(); await p.mouse.move(60, 450, {steps:14}); await p.mouse.up()
    await shot('04-look-left', {wait:120})

    // Walk viewpoints across route (screenshots only, fast)
    if (mode === 'all') {
      for (const t of [0.06, 0.12, 0.2, 0.3, 0.38, 0.46, 0.54, 0.62, 0.7, 0.78, 0.86, 0.94]) {
        await p.evaluate(t => window.tour.frame('walk', t), t)
        await shot('walk-' + Math.round(t * 100), {jpg:true, wait:60})
      }
    }

    // Mobile portrait quick pass
    await p.setViewportSize({width:390,height:844})
    await p.waitForTimeout(200)
    for (const ch of [0, 1, 2, 3, 4, 5]) {
      await p.locator('#chapter button').nth(ch).click()
      await p.waitForFunction(ch => document.getElementById('current').textContent.startsWith('0' + ch), ch)
      await shot(`m390-ch${ch}`, {jpg:true, wait:200})
    }
    await ctx.close()
    report.result = report.errors.length ? 'ERRORS' : 'PASS'
    flush()
    console.log('QUICKSHOTS DONE', report.result, 'errors:', report.errors.length)
  } catch (e) {
    report.result = 'FAIL'; report.failure = String(e.stack || e)
    flush()
    console.error('QUICKSHOTS FAILED', e.message)
  } finally {
    await withTimeout(browser.close(), 8000, 'browser.close').catch(() => {})
    await withTimeout(server.close(), 3000, 'server.close').catch(() => {})
    process.exit(report.result === 'FAIL' ? 1 : 0)
  }
})()
