const fs = require('fs'), path = require('path'), assert = require('assert/strict')
const pwPath = 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(pwPath), {PNG} = require(pwPath + '/lib/utilsBundle')
const {startServer} = require('./http-server.cjs')

const D = path.resolve(__dirname, '..')
const out = path.join(D, 'proof/hands-film-qa')
fs.mkdirSync(out, {recursive:true})
const report = {checks:[], captures:{}, errors:[], result:'FAIL'}
const check = (name, ok, detail) => {
  if (!ok) throw new Error('ASSERT FAILED: ' + name + (detail ? ' | ' + JSON.stringify(detail) : ''))
  report.checks.push(name)
  console.log('HANDS FILM PASS', name, detail !== undefined ? JSON.stringify(detail) : '')
}
const meanAbsDiff = (b1, b2, box) => {
  const a = PNG.sync.read(b1), b = PNG.sync.read(b2)
  assert.equal(a.width, b.width); assert.equal(a.height, b.height)
  const x0 = box.x, y0 = box.y, x1 = box.x + box.width, y1 = box.y + box.height
  let s = 0, n = 0
  for (let y = y0; y < y1; y++) for (let x = x0; x < x1; x++) {
    const i = (y * a.width + x) * 4
    s += Math.abs(a.data[i] - b.data[i]) + Math.abs(a.data[i+1] - b.data[i+1]) + Math.abs(a.data[i+2] - b.data[i+2]); n += 3
  }
  return s / n
}

async function admit(page) {
  await page.locator('#lift').waitFor({state:'visible', timeout:30000})
  await page.locator('#take').click()
  await page.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted === true, null, {timeout:35000})
  await page.waitForTimeout(900)
}

async function main() {
  const server = await startServer(D, {cache:'no-store'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  try {
    // A. Standalone internal HTTP: live 3D screen video, sound toggle, pause, leave-chapter pause, cinema dialog, time bridge
    {
      const ctx = await browser.newContext({viewport:{width:1440, height:900}, deviceScaleFactor:1})
      const p = await ctx.newPage(); p.setDefaultTimeout(60000)
      const errs = []
      p.on('pageerror', e => errs.push('pageerror:' + e.message))
      p.on('console', m => { if (m.type() === 'error') errs.push('console:' + m.text().slice(0, 180)) })
      await p.goto(server.url + '/index.html', {waitUntil:'domcontentloaded'})
      await admit(p)
      await p.locator('#chapter button').nth(2).click()
      await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('02'))
      await p.waitForTimeout(1500)

      const st1 = await p.evaluate(() => window.__handsFilm.state())
      check('02 entry: film controller available and auto-playing muted (browser-friendly), using VideoTexture', st1.available && st1.playing && st1.sound === false && st1.ready === true && st1.mode === 'video', st1)
      const fsBtns = await p.locator('aside button').allInnerTexts()
      check('02 controls expose cinema, play/pause and interview-audio buttons (time first)', fsBtns.some(t => t.includes('影院看片')) && fsBtns.some(t => /暂停放映|继续放映/.test(t)) && fsBtns.some(t => t.includes('开启访谈原声')), {buttons:fsBtns})

      const ct1 = await p.evaluate(() => window.__handsFilm.state().currentTime)
      await p.waitForTimeout(1300)
      const ct2 = await p.evaluate(() => window.__handsFilm.state().currentTime)
      check('3D film video playback position advances in real time while in 02', ct2 - ct1 > 0.5, {ct1:+ct1.toFixed(2), ct2:+ct2.toFixed(2)})
      // CRITICAL: do NOT call setScale/shot/render between samples — verify on-demand engine + rVFC drives screen itself:
      const liveShotA = await p.locator('#hallView').screenshot()
      const lumaOf = b => { const im = PNG.sync.read(b); let s=0,n=0; for (let y=270;y<495;y+=3) for (let x=520;x<960;x+=3) { const i=(y*im.width+x)*4; s+=0.2126*im.data[i]+0.7152*im.data[i+1]+0.0722*im.data[i+2]; n++ } return s/n }
      const brightA = lumaOf(liveShotA)
      await p.waitForFunction(() => window.__handsFilm.state().currentTime >= 8.5, null, {timeout:20000})
      const liveShotB = await p.locator('#hallView').screenshot()
      await p.screenshot({path:path.join(out, '02-hands-film-natural-playing.png')})
      const brightB = lumaOf(liveShotB)
      const screenMAD = meanAbsDiff(liveShotA, liveShotB, {x:505, y:265, width:430, height:230})
      check('3D screen self-refreshes under on-demand render via rVFC without manual shot/scale calls (no black/stale frame freeze)', brightA > 60 && brightB > 40 && screenMAD > 5.0, {brightA:+brightA.toFixed(1), brightB:+brightB.toFixed(1), screenMAD:+screenMAD.toFixed(3)})
      report.captures.screenChangeMAD = screenMAD
      await p.evaluate(() => window.__handsFilm.action('play'))
      await p.waitForTimeout(300)

      // Sound toggle via real user button click
      await p.locator('aside button').filter({hasText:'开启访谈原声'}).click()
      await p.waitForTimeout(300)
      const stSound = await p.evaluate(() => window.__handsFilm.state())
      check('clicking 开启访谈原声 unmutes interview audio and keeps playing', stSound.sound === true && stSound.playing === true, {sound:stSound.sound, playing:stSound.playing})
      await p.locator('aside button').filter({hasText:'关闭访谈原声'}).click()

      // Pause button via real click
      await p.locator('aside button').filter({hasText:'暂停放映'}).click()
      await p.waitForTimeout(250)
      check('clicking 暂停放映 pauses 3D screen film and updates button label to 继续放映', !(await p.evaluate(() => window.__handsFilm.state().playing)) && (await p.locator('aside button').filter({hasText:'继续放映'}).count() === 1))
      await p.locator('aside button').filter({hasText:'继续放映'}).click()
      await p.waitForTimeout(250)

      // Time reader bridge button opens film dialog with native <video> and explicit AI disclosure
      await p.locator('aside button').first().click()
      await p.locator('dialog[data-kind="time"][open]').waitFor()
      check('time research reader keeps labor comparison pairs and offers film bridge button', await p.locator('.pair button').count() === 2 && await p.locator('#openHandsFilm').count() === 1)
      await p.locator('#openHandsFilm').click()
      await p.locator('dialog[data-kind="film"][open]').waitFor()
      const notice = await p.locator('.video-ai-notice').innerText()
      check('film reader displays explicit AI illustration / non-documentary disclosure', notice.includes('AI 艺术示意') && notice.includes('非传承人工艺过程实拍'), {notice})
      const vp = await p.locator('video.record-video').evaluate(async vid => {
        vid.muted = true
        await vid.play()
        const t0 = vid.currentTime
        await new Promise(r => setTimeout(r, 1300))
        const dt = vid.currentTime - t0
        vid.pause()
        return {dt, dur:vid.duration, w:vid.videoWidth, h:vid.videoHeight}
      })
      check('cinema <video> decodes H.264 1280x720 stream with intact duration and advances playback', vp.w === 1280 && vp.h === 720 && vp.dur > 46 && vp.dur < 49 && vp.dt > 0.4, vp)
      await p.screenshot({path:path.join(out, 'film-reader-playing.png')})
      check('3D screen film stays paused while cinema dialog video plays (no double-audio overlap)', !(await p.evaluate(() => window.__handsFilm.state().playing)))
      await p.locator('#dismiss').click()
      await p.locator('dialog[open]').waitFor({state:'detached'})

      // Leaving chapter 02 pauses 3D video (resource budget discipline)
      await p.locator('#chapter button').nth(1).click()
      await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('01'))
      await p.waitForTimeout(400)
      check('leaving chapter 02 pauses 3D screen video decoding', !(await p.evaluate(() => window.__handsFilm.state().playing)))
      await p.locator('#chapter button').nth(2).click()
      await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('02'))
      await p.waitForTimeout(400)
      check('returning to chapter 02 resumes 3D screen film when userPlay is active', await p.evaluate(() => window.__handsFilm.state().playing))

      // Capture deterministic 8.4s paused frame for golden review reference
      await p.evaluate(async () => { await window.tour.shot('hands'); await window.__handsFilm.action('seek', 8.4); window.tour.setScale(1) })
      await p.waitForTimeout(250)
      await p.screenshot({path:path.join(out, '02-hands-deterministic-8_4s.png')})
      await p.locator('#hallView').screenshot().then(b => fs.writeFileSync(path.join(out, '02-hands-film-scene-8_4s.png'), b))

      check('standalone HTTP film run has zero console or page errors', errs.length === 0, errs.slice(0, 5))
      await ctx.close()
    }

    // B. Museum embed iframe over HTTP: same live video available inside mother museum
    {
      const ctx = await browser.newContext({viewport:{width:1440, height:900}})
      const p = await ctx.newPage(); p.setDefaultTimeout(60000)
      const errs = []
      p.on('pageerror', e => errs.push('pageerror:' + e.message))
      p.on('console', m => { if (m.type() === 'error') errs.push('console:' + m.text().slice(0, 180)) })
      await p.goto(server.url + '/museum/VISITOR.html?to=hall'); await p.locator('#door').waitFor({timeout:30000})
      await p.locator('#door').click()
      await p.locator('#showroom').waitFor()
      await p.waitForFunction(() => document.getElementById('showroom')?.src.includes('/light/index.html?'), null, {timeout:20000})
      const f = await (await p.locator('#showroom').elementHandle()).contentFrame()
      await f.locator('#lift').waitFor({state:'visible', timeout:30000})
      await f.locator('#take').click()
      await f.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted === true, null, {timeout:35000})
      await f.locator('#chapter button').nth(2).click()
      await f.waitForFunction(() => document.getElementById('current').textContent.startsWith('02'))
      await f.waitForTimeout(1500)
      const st = await f.evaluate(() => window.__handsFilm.state())
      check('museum embed iframe 02 also plays the same interview+AI film on screen', st.available && st.playing && st.ready && st.src.includes('hands-interview-ai-illustration.mp4'), {playing:st.playing, ready:st.ready, src:st.src})
      await f.locator('aside button').filter({hasText:'开启访谈原声'}).click()
      await f.waitForTimeout(300)
      check('museum embed user can enable interview original audio with real click', await f.evaluate(() => window.__handsFilm.state().sound === true))
      await p.screenshot({path:path.join(out, 'museum-iframe-02-film-playing.png')})
      check('museum iframe film run has zero page or console errors', errs.length === 0, errs.slice(0, 5))
      await ctx.close()
    }

    // C. file:// standalone direct-open compatibility: live local WebGL video (no security error) + native <video> plays
    {
      const ctx = await browser.newContext({viewport:{width:1440, height:900}})
      const p = await ctx.newPage(); p.setDefaultTimeout(60000)
      const errs = []
      p.on('pageerror', e => errs.push('pageerror:' + e.message))
      p.on('console', m => { if (m.type() === 'error') errs.push('console:' + m.text().slice(0, 180)) })
      await p.goto('file:///' + path.join(D, 'index.html').replace(/\\/g, '/'), {waitUntil:'domcontentloaded'})
      await admit(p)
      await p.locator('#chapter button').nth(2).click()
      await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('02'))
      await p.waitForTimeout(1200)
      await p.waitForFunction(()=> __handsFilm.state().ready && __handsFilm.state().playing && __handsFilm.state().currentTime>1)
      const a=await p.locator('#hallView').screenshot()
      await p.waitForFunction(()=> __handsFilm.state().currentTime>=8.5)
      const b=await p.locator('#hallView').screenshot()
      const mad=meanAbsDiff(a,b,{x:505,y:265,width:430,height:230})
      check('file:// live WebGL screen advances without manual redraw',mad>5,{mad})
      fs.writeFileSync(path.join(out,'local-a.png'),a)
      fs.writeFileSync(path.join(out,'local-b.png'),b)
      await p.locator('aside button').filter({hasText:'影院看片'}).click()
      await p.locator('dialog[data-kind="film"][open]').waitFor()
      const vp = await p.locator('video.record-video').evaluate(async vid => {
        vid.muted = true
        await vid.play()
        await new Promise(r => setTimeout(r, 1200))
        const t = vid.currentTime
        vid.pause()
        return {t, dur:vid.duration}
      })
      check('file:// cinema native <video> still plays the local MP4 with sound controls available', vp.t > 0.4 && vp.dur > 40, vp)
      check('file:// local run has zero console or page errors', errs.length === 0, errs.slice(0, 5))
      await ctx.close()
    }

    // D. Public external export public/: video strictly NOT loaded, controls hidden
    {
      const ctx = await browser.newContext({viewport:{width:1366, height:820}})
      const p = await ctx.newPage(); p.setDefaultTimeout(60000)
      const mp4Reqs = []
      p.on('request', r => { if (/\.mp4|local-film\.js/.test(r.url())) mp4Reqs.push(r.url()) })
      await p.goto(server.url + '/public/index.html')
      await admit(p)
      await p.locator('#chapter button').nth(2).click()
      await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('02'))
      await p.waitForTimeout(600)
      const st = await p.evaluate(() => window.__handsFilm.state())
      check('public/ external edition keeps film disabled and requests zero MP4 files', st.available === false && mp4Reqs.length === 0, {available:st.available, mp4Requests:mp4Reqs.length})
      check('public/ 02 aside buttons do not expose internal interview-audio film controls', await p.locator('aside button').filter({hasText:'影院看片'}).count() === 0 && await p.locator('aside button').filter({hasText:'访谈原声'}).count() === 0)
      await ctx.close()
    }

    report.result = 'PASS'
  } finally {
    fs.writeFileSync(path.join(out, 'hands-film-qa.json'), JSON.stringify(report, null, 2), 'utf8')
    await browser.close()
    await server.close()
  }
}
const wd = setTimeout(() => { console.error('hands-film-qa watchdog'); process.exit(2) }, 220000)
main().then(() => { clearTimeout(wd); console.log('hands-film-qa PASS'); process.exit(0) }).catch(e => { clearTimeout(wd); console.error(e); process.exit(1) })
