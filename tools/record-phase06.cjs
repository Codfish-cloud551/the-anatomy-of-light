const fs = require('fs'), path = require('path'), {spawn} = require('child_process'), {once} = require('events')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {startServer} = require(path.resolve(__dirname, 'http-server.cjs'))

const D = path.resolve(__dirname, '..')
const FF = process.env.AL_FFMPEG || 'D:/Codex/MeowGravity/Phase02B/work/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const OUT = path.join(D, 'proof/videos')
fs.mkdirSync(OUT, {recursive:true})

// Non-interactive pointer indicator for headless recordings (production code never includes this).
const cursorOverlay = () => {
  const mount = () => {
    if (document.getElementById('__recCursor') || !document.body) return
    const el = document.createElement('div')
    el.id = '__recCursor'
    el.style.cssText = 'position:fixed;left:0;top:0;width:24px;height:24px;margin:-12px 0 0 -12px;border-radius:50%;border:2px solid rgba(24,24,22,.9);box-shadow:0 0 0 2px rgba(255,255,255,.9),0 2px 8px rgba(0,0,0,.28);pointer-events:none;z-index:2147483647;opacity:0;transition:transform .12s ease,background .12s ease,opacity .12s ease'
    document.body.append(el)
    addEventListener('pointermove', e => { el.style.left = e.clientX + 'px'; el.style.top = e.clientY + 'px'; el.style.opacity = '1' }, true)
    addEventListener('pointerdown', () => { el.style.transform = 'scale(.78)'; el.style.background = 'rgba(166,34,27,.2)' }, true)
    addEventListener('pointerup', () => { el.style.transform = 'scale(1)'; el.style.background = 'transparent' }, true)
    document.addEventListener('mouseleave', () => { el.style.opacity = '0' })
    addEventListener('blur', () => { el.style.opacity = '0' })
    document.addEventListener('pointerout', e => { if (!e.relatedTarget || e.relatedTarget.tagName === 'IFRAME') el.style.opacity = '0' }, true)
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', mount, {once:true})
  else mount()
}

async function currentFrame(p) {
  await p.locator('#showroom').waitFor({state:'attached', timeout:20000})
  await p.waitForFunction(() => { const f = document.getElementById('showroom'); return f && f.src.includes('/light/index.html?') }, null, {timeout:20000})
  const handle = await p.locator('#showroom').elementHandle()
  const frame = await handle.contentFrame()
  await frame.waitForSelector('#admission, #chapter', {state:'attached', timeout:30000})
  return frame
}
async function waitAdmitted(scope) {
  await scope.waitForFunction(() => window.tour && window.tour.admissionStatus && window.tour.admissionStatus().admitted === true, null, {timeout:45000})
  await scope.waitForFunction(() => { const el = document.getElementById('admission'); return !el || el.hidden }, null, {timeout:15000})
}
async function settleStub(scope) {
  await scope.locator('.stub').evaluate(async el => Promise.race([
    Promise.all(el.getAnimations({subtree:true}).map(a => a.finished.catch(() => {}))),
    new Promise(r => setTimeout(r, 5000)),
  ]))
}
async function peelByDrag(page, scope) {
  await settleStub(scope)
  const r = await scope.locator('#lift').boundingBox(), x = r.x + r.width * .5, y = r.y + r.height * .86
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 18; i++) { await page.mouse.move(x, y - r.height * .86 * i / 18); await page.waitForTimeout(24) }
  await page.mouse.up()
}
async function closeDialog(page, scope) {
  await scope.locator('#dismiss').click()
  await scope.locator('dialog[open]').waitFor({state:'hidden', timeout:15000})
}
async function chapter(f, i) {
  await f.locator('#chapter button').nth(i).click()
  await f.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i, {timeout:45000})
}

async function recordSession(name, fn, extra = {}) {
  const work = path.join(D, 'work', 'record-' + name)
  fs.mkdirSync(work, {recursive:true})
  for (const k of ['TEMP', 'TMP', 'TMPDIR']) process.env[k] = work
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const ctx = await browser.newContext({viewport:{width:1280,height:720}, deviceScaleFactor:1, acceptDownloads:true, reducedMotion:'no-preference'})
  await ctx.addInitScript(cursorOverlay)
  const p = await ctx.newPage(); p.setDefaultTimeout(45000)
  const errors = [], events = []
  p.on('pageerror', e => errors.push(name + ' pageerror: ' + e.message))
  p.on('console', m => { if (m.type() === 'error') errors.push(name + ' console: ' + m.text().slice(0, 200)) })
  p.on('response', r => { if (r.status() >= 400) errors.push(name + ' HTTP ' + r.status() + ' ' + r.url().slice(0, 120)) })

  const mp4Path = path.join(OUT, name + '.mp4')
  const encoder = spawn(FF, ['-hide_banner', '-loglevel', 'error', '-y', '-f', 'image2pipe', '-framerate', '24', '-c:v', 'mjpeg', '-i', '-', '-an', '-c:v', 'libx264', '-threads', '4', '-crf', '19', '-preset', 'veryfast', '-pix_fmt', 'yuv420p', '-movflags', '+faststart', mp4Path], {stdio:['pipe', 'ignore', 'inherit'], windowsHide:true})
  const encDone = once(encoder, 'close')
  const cdp = await ctx.newCDPSession(p)
  let prev = null, start = 0, wallStart = 0, lastT = 0, written = 0, received = 0, recording = false
  function flushTo(t) {
    if (!prev || !recording) return
    const target = Math.round((t - start) * 24)
    while (written < target) { encoder.stdin.write(prev); written++ }
  }
  cdp.on('Page.screencastFrame', e => {
    cdp.send('Page.screencastFrameAck', {sessionId:e.sessionId}).catch(() => {})
    if (!recording) return
    const t = e.metadata.timestamp
    if (!start) { start = t; wallStart = Date.now() }
    lastT = t
    flushTo(t)
    prev = Buffer.from(e.data, 'base64')
    received++
  })
  const elapsed = () => start ? lastT - start : (Date.now() - wallStart) / 1000
  const wait = ms => p.waitForTimeout(ms)
  const mark = async label => {
    let state = {current:'museum-host'}
    try {
      const ef = p.frames().find(fr => fr !== p.mainFrame() && fr.url().includes('/light/index.html'))
      if (ef) state = await ef.evaluate(() => window.exhibitionMap ? window.exhibitionMap.getState() : {current:'exhibition-loading'})
      else state = await p.evaluate(() => window.exhibitionMap ? window.exhibitionMap.getState() : {current:'museum-host'})
    } catch {}
    const ev = {label, seconds:+elapsed().toFixed(2), chapter:state.current, progress:state.progress}
    events.push(ev)
    console.log('[' + name + ']', label, ev.seconds + 's', ev.chapter || '')
    if (errors.length) throw Error('Recorded session errors so far: ' + errors.join(' | '))
  }

  const report = {name, viewport:[1280, 720], fps:24, codec:'H.264 / yuv420p / CRF 19 / faststart / no audio track', captureMethod:'Chrome CDP Page.screencast real browser frames; pointer ring overlay injected only in recording context', internalRestricted:name === 'full-six-internal', errors, events}
  let failed = null
  try {
    await p.goto(server.url + (extra.path || '/index.html'))
    await cdp.send('Page.startScreencast', {format:'jpeg', quality:90, maxWidth:1280, maxHeight:720, everyNthFrame:1})
    recording = true; start = 0; lastT = 0; wallStart = Date.now()
    await wait(400)
    let stepTimer
    await Promise.race([fn({p, ctx, mark, wait}), new Promise((_, rej) => { stepTimer = setTimeout(() => rej(Error('session step timeout after 480s')), 480000) })]).finally(() => clearTimeout(stepTimer))
    await cdp.send('Page.stopScreencast')
    recording = false
    if (start) {
      const endT = start + (Date.now() - wallStart) / 1000
      if (prev) {
        const target = Math.round((endT - start) * 24)
        while (written < target) { encoder.stdin.write(prev); written++ }
      }
    }
    encoder.stdin.end()
    const [code] = await encDone
    report.ffmpegExit = code
    report.encodedFrames = written
    report.receivedFrames = received
    report.durationSeconds = +(written / 24).toFixed(2)
    report.bytes = fs.existsSync(mp4Path) ? fs.statSync(mp4Path).size : 0
    if (code !== 0) throw Error('ffmpeg exited with ' + code)
    if (received < 100 || written < 100) throw Error('Insufficient captured frames: received=' + received + ' written=' + written)
    if (errors.length) throw Error(errors.join(' | '))
    report.result = 'PASS'
  } catch (e) {
    failed = e
    report.result = 'FAIL'
    report.failure = String(e.stack || e)
    try { await cdp.send('Page.stopScreencast') } catch {}
    recording = false
    encoder.stdin.end()
    await Promise.race([encDone, new Promise(r => setTimeout(r, 8000))]).catch(() => {})
  } finally {
    fs.writeFileSync(path.join(OUT, name + '.json'), JSON.stringify(report, null, 2))
    if (name === 'full-six-internal') fs.writeFileSync(path.join(D, 'proof/visit.json'), JSON.stringify({...report, sourceVideo:'proof/videos/full-six-internal.mp4'}, null, 2))
    await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 10000))]).catch(() => {})
    await Promise.race([browser.close(), new Promise(r => setTimeout(r, 10000))]).catch(() => {})
    await server.close()
  }
  if (failed) throw failed
  return report
}

async function runVisitor() {
  return recordSession('visitor-reentry', async ({p, ctx, mark, wait}) => {
    const serverBase = new URL(p.url()).origin
    await p.locator('#enter:not([disabled])').waitFor({timeout:30000})
    await mark('museum-home-visitor-button')
    await p.locator('#enter').click()
    await p.getByText('选择访问方式').waitFor({timeout:15000})
    await wait(1200)
    await mark('visit-mode-choice-no-ticket')
    await p.locator('[data-go="hall"]').click()
    await p.locator('#door').waitFor({state:'visible', timeout:20000})
    await wait(1400)
    await mark('museum-hall-no-ticket')

    // Show shared map without ticket, then enter special via the hall door.
    await p.locator('#map').click()
    await p.locator('#museum-map').waitFor({timeout:15000})
    await wait(2200)
    await mark('visitor-shared-map-no-ticket')
    await p.locator('#back').click().catch(() => {})
    if (!(await p.locator('#door').isVisible().catch(() => false))) {
      await p.locator('[data-go="hall"]').first().click().catch(() => {})
      await p.locator('#door').waitFor({state:'visible', timeout:15000})
    }
    await wait(800)

    for (let r = 1; r <= 3; r++) {
      await p.locator('#door').click()
      const f = await currentFrame(p)
      await f.locator('#lift').waitFor({state:'visible'})
      await wait(1100)
      await mark('visitor-r' + r + '-al-ticket')
      if (r === 1) await peelByDrag(p, f)
      else if (r === 2) { await settleStub(f); await f.locator('#lift').focus(); await p.keyboard.press('Enter'); await waitAdmitted(f) }
      else { await f.locator('#take').click(); await waitAdmitted(f) }
      await wait(700)
      await mark('visitor-r' + r + '-admitted')

      for (let i = 0; i < 6; i++) {
        await chapter(f, i)
        await wait(i === 0 ? 1300 : 1900)
        if (i === 1 && r === 1) {
          await f.locator('[data-pin="core"]').click()
          await f.locator('dialog[open]').waitFor()
          await wait(1800)
          await mark('visitor-label-core')
          await closeDialog(p, f)
        }
      }
      await mark('visitor-r' + r + '-six-chapters')

      await chapter(f, 5)
      await f.locator('aside button').filter({hasText:'点亮'}).first().click()
      await f.locator('#end').waitFor({state:'visible', timeout:20000})
      await wait(1600)
      await mark('visitor-r' + r + '-lotus-lit')
      await f.locator('#ticket').click()
      await f.locator('#visitTicket').waitFor({timeout:15000})
      await wait(1600)
      const dlP = p.waitForEvent('download', {timeout:20000})
      await f.locator('#saveTicket').click()
      const dl = await dlP
      await dl.saveAs(path.join(OUT, `visitor-memorial-r${r}.png`))
      await mark('visitor-r' + r + '-memorial-downloaded')
      await closeDialog(p, f)
      await wait(500)
      await f.locator('#hall').click()
      await p.locator('#door').waitFor({state:'visible', timeout:20000})
      await p.locator('#showroom').waitFor({state:'detached', timeout:15000})
      await wait(1400)
      await mark('visitor-r' + r + '-back-in-hall-no-ticket')
    }

    // Blue GA ticket from permanent collection, then MY VISIT holds both GA and AL credentials.
    await p.locator('#collection').click()
    await p.locator('#lift').waitFor({state:'visible', timeout:20000})
    await wait(1300)
    await mark('museum-ga-blue-ticket')
    await peelByDrag(p, p)
    await p.waitForFunction(() => document.getElementById('take')?.textContent.includes('继续进入'), null, {timeout:10000}).catch(() => {})
    if (await p.locator('#take').isVisible().catch(() => false)) await p.locator('#take').click()
    await p.locator('#search').waitFor({state:'visible', timeout:20000})
    await wait(1200)
    await mark('collection-opened-ga-admitted')
    await p.locator('#visit').click()
    await p.locator('#passes figure').first().waitFor({timeout:15000})
    await wait(2500)
    await mark('my-visit-ga-and-al-passes')
    await p.locator('#map').click()
    await p.locator('#museum-map').waitFor()
    await wait(1800)
    await mark('visitor-final-map-no-ticket')
  }, {path:'/museum/VISITOR.html'})
}

async function runHr() {
  return recordSession('hr-reentry', async ({p, ctx, mark, wait}) => {
    await p.locator('#hr').waitFor({timeout:30000})
    await p.locator('#hr').click()
    await p.locator('#museum-map').waitFor({timeout:20000})
    await p.locator('#arrival').waitFor({state:'detached', timeout:20000})
    await wait(2200)
    await mark('hr-direct-shared-map-no-ticket')

    for (let r = 1; r <= 3; r++) {
      if (!(await p.locator('#museum-map').count())) {
        await p.locator('#map').click()
        await p.locator('#museum-map').waitFor({timeout:15000})
      }
      await p.locator('.map-destination[data-go="entry"]').click()
      const f = await currentFrame(p)
      await f.locator('#lift').waitFor({state:'visible'})
      await wait(1100)
      await mark('hr-r' + r + '-map-entry-al-ticket')
      if (r === 1) await peelByDrag(p, f)
      else if (r === 2) { await settleStub(f); await f.locator('#lift').focus(); await p.keyboard.press('Enter'); await waitAdmitted(f) }
      else { await f.locator('#take').click(); await waitAdmitted(f) }
      await wait(600)
      await mark('hr-r' + r + '-admitted')
      for (let i = 0; i < 6; i++) { await chapter(f, i); await wait(1650) }
      if (r === 2) {
        await chapter(f, 4)
        await f.locator('aside button').first().click()
        await f.locator('dialog[data-kind="network"][open]').waitFor({timeout:15000})
        await wait(2200)
        await mark('hr-public-04-network')
        await closeDialog(p, f)
      }
      await chapter(f, 5)
      await f.locator('aside button').filter({hasText:'点亮'}).first().click()
      await f.locator('#end').waitFor({state:'visible', timeout:20000})
      await wait(1200)
      await mark('hr-r' + r + '-lotus-lit')
      if (r === 1 || r === 3) {
        await f.locator('#ticket').click()
        await f.locator('#visitTicket').waitFor({timeout:15000})
        await wait(1700)
        const dlP = p.waitForEvent('download', {timeout:20000})
        await f.locator('#saveTicket').click()
        const dl = await dlP
        await dl.saveAs(path.join(OUT, `hr-memorial-r${r}.png`))
        await closeDialog(p, f)
        await wait(400)
        await f.locator('#hall').click()
        await p.locator('#door').waitFor({state:'visible', timeout:20000})
        await p.locator('#showroom').waitFor({state:'detached', timeout:15000})
        await wait(1000)
        await mark('hr-r' + r + '-returned-hall-no-ticket')
      } else {
        await p.locator('#map').click()
        await p.locator('#museum-map').waitFor({timeout:15000})
        await p.locator('#showroom').waitFor({state:'detached', timeout:15000})
        await wait(1500)
        await mark('hr-r' + r + '-host-map-unmounts-no-ticket')
      }
    }
    await p.locator('#map').click()
    await p.locator('#museum-map').waitFor({timeout:15000})
    await wait(2000)
    await mark('hr-final-map-no-ticket')
  }, {path:'/museum/VISITOR.html'})
}

async function runFull() {
  return recordSession('full-six-internal', async ({p, ctx, mark, wait}) => {
    await p.locator('#lift').waitFor({state:'visible', timeout:20000})
    await wait(1200)
    await mark('ticket')
    await peelByDrag(p, p)
    await waitAdmitted(p)
    await wait(1400)
    await mark('arrival')

    // 00: torch exploration on unlit fish skeleton.
    await p.mouse.move(640, 360); await p.mouse.down()
    await p.mouse.move(470, 290, {steps:24}); await wait(700)
    await p.mouse.move(810, 330, {steps:30}); await wait(700)
    await p.mouse.up()
    await mark('00-torch-explore')

    for (let i = 1; i <= 5; i++) {
      await chapter(p, i)
      await wait(1700)
      await mark('room-' + i)
      if (i === 1) {
        await p.mouse.move(640, 380); await p.mouse.down(); await p.mouse.move(740, 360, {steps:20}); await p.mouse.up()
        await p.locator('[data-pin="core"]').click()
        await p.locator('dialog[open]').waitFor()
        await wait(3000)
        await mark('01-core-label')
        await closeDialog(p, p)
        await p.locator('[data-pin="rib"]').click()
        await p.locator('dialog[open]').waitFor({timeout:15000})
        await wait(2200)
        await closeDialog(p, p)
      }
      if (i === 2) {
        await p.locator('aside button').first().click()
        await p.locator('dialog[data-kind="time"][open]').waitFor()
        await wait(2200)
        await p.locator('.pair button').nth(1).click()
        await wait(2400)
        await mark('02-time-pair-half-hour')
        await p.locator('.work .textlink').click()
        await p.locator('dialog[data-kind="voice"][open]').waitFor()
        await p.locator('.theme-list button').nth(1).click()
        await wait(2600)
        await mark('02-voice-themes')
        await p.locator('#back').click()
        await p.locator('dialog[data-kind="time"][open]').waitFor()
        await closeDialog(p, p)
        await p.locator('aside button').filter({hasText:'比较案例'}).click()
        await p.locator('dialog[data-kind="C02"][open]').waitFor()
        await wait(2600)
        await mark('02-comparative-non-evidence-note')
        await closeDialog(p, p)
      }
      if (i === 3) {
        await p.locator('aside button').filter({hasText:'结构观察'}).click()
        await p.locator('dialog[data-kind="observe"][open]').waitFor()
        await wait(1000)
        const b = await p.locator('#obsCanvas').boundingBox()
        await p.mouse.move(b.x + b.width * .4, b.y + b.height * .5); await p.mouse.down()
        await p.mouse.move(b.x + b.width * .64, b.y + b.height * .44, {steps:26}); await p.mouse.up()
        await p.locator('[data-obs="A"]').click(); await wait(2000)
        await mark('03-stage-A-bare-frame')
        await p.locator('[data-obs="B"]').click(); await wait(2200)
        await mark('03-stage-B-partial-paper')
        await p.locator('#obsIn').click(); await wait(1600)
        await p.locator('[data-obs="C"]').click(); await p.locator('#obsLight').click(); await wait(2400)
        await mark('03-stage-C-lit')
        await p.locator('#obsReset').click(); await wait(600)
        await closeDialog(p, p)
        await p.locator('aside button').filter({hasText:'实物图录'}).click()
        await p.locator('dialog[data-kind="album"][open]').waitFor()
        await p.locator('[data-photo="1"]').click()
        await p.locator('.plate img').evaluate(img => Promise.race([img.decode(), new Promise((_, r) => setTimeout(() => r(Error('decode timeout')), 10000))]))
        await wait(2600)
        await mark('03-photo-album')
        await closeDialog(p, p)
      }
      if (i === 4) {
        await wait(1800)
        await p.mouse.move(620, 360); await p.mouse.down(); await p.mouse.move(480, 370, {steps:20}); await p.mouse.up()
        await wait(1500)
        await p.locator('aside button').filter({hasText:'田野档案'}).click()
        await p.locator('dialog[data-kind="field"][open]').waitFor()
        for (const idx of [1, 3, 4]) {
          await p.locator('[data-photo="' + idx + '"]').click()
          await p.locator('.plate img').evaluate(img => Promise.race([img.decode(), new Promise((_, r) => setTimeout(() => r(Error('decode timeout')), 10000))]))
          await wait(2300)
        }
        await mark('04-field-evidence-layers')
        await p.locator('#related button').click()
        await p.locator('.spine button').nth(4).click()
        await wait(2600)
        await mark('04-network-research')
        await closeDialog(p, p)
      }
    }

    await p.locator('aside button').filter({hasText:'点亮'}).first().click()
    await p.locator('#end').waitFor({state:'visible', timeout:20000})
    await wait(2200)
    await mark('light')
    await p.locator('#ticket').click()
    await p.locator('#visitTicket').waitFor({timeout:15000})
    await wait(2200)
    const dlP = p.waitForEvent('download', {timeout:20000})
    await p.locator('#saveTicket').click()
    const dl = await dlP
    await dl.saveAs(path.join(D, 'proof/visit-ticket.png'))
    await mark('memorial-ticket-downloaded')
    await closeDialog(p, p)
    await wait(700)
    await p.locator('#leave').click()
    await wait(2600)
    await mark('exit')
    await p.locator('#continue').click()
    await p.locator('dialog[data-kind="guide"][open]').waitFor({timeout:15000})
    await wait(2600)
    await mark('exit-guide-map')
  }, {path:'/index.html'})
}

const tasks = {visitor:runVisitor, hr:runHr, full:runFull}
const which = process.argv[2] || 'all'
const order = which === 'all' ? ['visitor', 'hr', 'full'] : which.split(',').map(s => s.trim()).filter(Boolean)
;(async () => {
  for (const key of order) {
    if (!tasks[key]) throw Error('Unknown record mode: ' + key)
    if (!fs.existsSync(FF)) throw Error('ffmpeg not found: ' + FF)
    console.log('RECORDING START', key)
    const r = await tasks[key]()
    console.log('RECORDING DONE', key, r.durationSeconds + 's', (r.bytes / 1048576).toFixed(1) + 'MB')
  }
})().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
