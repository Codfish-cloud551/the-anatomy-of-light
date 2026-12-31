const fs = require('fs'), path = require('path'), assert = require('node:assert/strict')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {startServer} = require(path.resolve(__dirname, 'tools/http-server.cjs'))

const D = __dirname
const report = {result:'FAIL', errors:[], links:[], images:{}, videos:[], viewports:[], checks:[]}

async function bounded(promise, ms, label) {
  let t
  try {
    return await Promise.race([promise, new Promise((_, rej) => { t = setTimeout(() => rej(Error(label + ' timed out after ' + ms + 'ms')), ms) })])
  } finally { clearTimeout(t) }
}

;(async () => {
  const server = await startServer(D) // default no-store supports HTTP Range for video seek
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking', '--autoplay-policy=no-user-gesture-required']})
  try {
    const ctx = await browser.newContext({viewport:{width:1440,height:900}})
    const p = await ctx.newPage(); p.setDefaultTimeout(30000)
    p.on('pageerror', e => report.errors.push('pageerror: ' + e.message))
    p.on('console', m => { if (m.type() === 'error') report.errors.push('console: ' + m.text().slice(0, 200)) })
    p.on('response', r => { if (r.status() >= 400) report.errors.push('HTTP ' + r.status() + ' ' + r.url().slice(0, 120)) })

    await p.goto(server.url + '/Review.html', {waitUntil:'load'})
    assert(await p.locator('.alert').innerText().then(t => t.includes('内审专用')), 'Internal-only warning banner missing')

    const hrefs = await p.evaluate(() => [...document.querySelectorAll('a[href]')].map(a => a.getAttribute('href')))
    assert(hrefs.length >= 40, 'Expected rich review link set, got ' + hrefs.length)
    for (const h of hrefs) {
      assert(h && !/^(https?:|javascript:|data:)/i.test(h), 'External or non-local link in Review.html: ' + h)
      const rel = decodeURIComponent(h.split('#')[0].split('?')[0])
      if (!rel) continue
      const full = path.resolve(D, rel)
      assert(full.startsWith(D + path.sep), 'Link escapes project root: ' + h)
      assert(fs.existsSync(full) && fs.statSync(full).isFile(), 'Broken local link file: ' + h)
      const res = await fetch(server.url + '/' + rel.split('/').map(encodeURIComponent).join('/'))
      assert.equal(res.status, 200, 'Link not served with HTTP 200: ' + h)
      report.links.push(h)
    }
    report.checks.push(`${hrefs.length} links are local-only, exist on disk inside root, and return HTTP 200`)

    const imgsInfo = await bounded(p.evaluate(async () => {
      for (const img of document.images) img.loading = 'eager'
      window.scrollTo(0, document.body.scrollHeight)
      await new Promise(r => setTimeout(r, 600))
      window.scrollTo(0, 0)
      await Promise.all([...document.images].map(img => Promise.race([
        img.decode(),
        new Promise((_, rej) => setTimeout(() => rej(Error('img decode timeout: ' + img.src)), 15000)),
      ])))
      return {count:document.images.length, broken:[...document.images].filter(i => !i.complete || i.naturalWidth <= 0).map(i => i.getAttribute('src'))}
    }), 30000, 'image decode')
    assert(imgsInfo.count >= 18, 'Expected review image gallery, got ' + imgsInfo.count)
    assert.deepEqual(imgsInfo.broken, [])
    report.images = imgsInfo
    report.checks.push(`${imgsInfo.count} gallery images all decode with naturalWidth > 0`)

    const vmeta = JSON.parse(fs.readFileSync(path.join(D, 'proof/videos/video-verification.json'), 'utf8')).videos
    const vids = await p.locator('video').all()
    assert.equal(vids.length, 3, 'Review must embed exactly three verification videos')
    for (let i = 0; i < vids.length; i++) {
      const src = await vids[i].getAttribute('src')
      const name = path.basename(src, '.mp4')
      const meta = vmeta.find(v => v.name === name)
      assert(meta, 'No verification metadata for video ' + name)
      const stat = await bounded(vids[i].evaluate(async (v, expectedDur) => {
        const until = (fn, label) => new Promise((res, rej) => {
          const timer = setTimeout(() => rej(Error('video ' + label + ' timeout')), 20000)
          fn(() => { clearTimeout(timer); res() })
        })
        v.muted = true
        if (v.readyState < 2) await until(cb => { v.onloadeddata = () => cb(); v.onerror = () => cb() }, 'loadeddata')
        if (v.readyState < 2) throw Error('Video failed to reach readyState>=2: ' + src)
        await v.play()
        await new Promise(r => setTimeout(r, 450))
        const playedDuringPlay = !v.paused
        const target = Math.min(v.duration - 0.3, Math.max(0.5, v.duration * 0.35))
        await new Promise((res, rej) => {
          const to = setTimeout(() => rej(Error('video seek timeout')), 15000)
          v.onseeked = () => { clearTimeout(to); res() }
          v.currentTime = target
        })
        v.pause()
        const c = document.createElement('canvas'); c.width = 320; c.height = 180
        const g = c.getContext('2d'); g.drawImage(v, 0, 0, 320, 180)
        const d = g.getImageData(0, 0, 320, 180).data
        let sum = 0, sum2 = 0
        for (let k = 0; k < d.length; k += 4) { const l = (d[k] + d[k+1] + d[k+2]) / 3; sum += l; sum2 += l * l }
        const n = d.length / 4, mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean))
        return {src:v.getAttribute('src'), duration:+v.duration.toFixed(2), width:v.videoWidth, height:v.videoHeight, playedDuringPlay, mean:+mean.toFixed(1), std:+std.toFixed(1), currentTime:+v.currentTime.toFixed(2)}
      }, meta.duration), 30000, 'video decode ' + name)
      assert.equal(stat.width, 1280, name + ' videoWidth')
      assert.equal(stat.height, 720, name + ' videoHeight')
      assert(Math.abs(stat.duration - meta.duration) < 1.5, name + ' duration mismatch ' + stat.duration)
      assert(stat.playedDuringPlay, name + ' did not actually play')
      assert(stat.std > 8, name + ' seek frame too dark/flat: ' + JSON.stringify(stat))
      report.videos.push(stat)
    }
    report.checks.push('All 3 embedded MP4s load over HTTP, play, seek, and decode non-black pixels in Review.html itself')

    const viewports = [{name:'desktop', width:1440, height:900}, {name:'tablet', width:768, height:1024}, {name:'mobile', width:390, height:844}, {name:'narrow-320', width:320, height:800}]
    for (const vp of viewports) {
      await p.setViewportSize({width:vp.width, height:vp.height})
      await p.evaluate(() => window.scrollTo(0, 0))
      await p.waitForTimeout(250)
      const ov = await p.evaluate(() => ({doc:document.documentElement.scrollWidth - innerWidth, body:document.body.scrollWidth - innerWidth}))
      assert(ov.doc <= 1 && ov.body <= 1, `Horizontal overflow at ${vp.width}px: ` + JSON.stringify(ov))
      await p.screenshot({path:path.join(D, `proof/review-${vp.name}.png`)})
      report.viewports.push({...vp, overflow:ov})
    }
    report.checks.push('Zero horizontal overflow at 1440, 768, 390 and 320px widths')
    assert.deepEqual(report.errors, [], 'Browser errors recorded: ' + report.errors.join(' | '))
    report.result = 'PASS'
  } finally {
    await bounded(browser.close(), 10000, 'browser.close').catch(() => {})
    await server.close()
    fs.writeFileSync(path.join(D, 'proof/review-qa.json'), JSON.stringify(report, null, 2), 'utf8')
  }
  if (report.result !== 'PASS') process.exit(1)
  console.log('REVIEW QA PASS', JSON.stringify({links:report.links.length, images:report.images.count, videos:report.videos.length, checks:report.checks.length}))
})().catch(e => {
  report.result = 'FAIL'; report.errors.push(String(e.stack || e))
  fs.writeFileSync(path.join(D, 'proof/review-qa.json'), JSON.stringify(report, null, 2), 'utf8')
  console.error(e)
  process.exit(1)
})
