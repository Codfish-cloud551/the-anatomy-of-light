const fs = require('fs'), path = require('path')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {startServer} = require(path.resolve(__dirname, 'http-server.cjs'))

const D = path.resolve(__dirname, '..')
const names = process.argv.slice(2).length ? process.argv.slice(2) : ['visitor-reentry', 'hr-reentry', 'full-six-internal']
const frameDir = path.join(D, 'proof/videos/frames')
fs.mkdirSync(frameDir, {recursive:true})

;(async () => {
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking', '--autoplay-policy=no-user-gesture-required']})
  const p = await browser.newPage({viewport:{width:1280, height:720}})
  p.setDefaultTimeout(30000)
  const out = []
  for (const name of names) {
    const jsonPath = path.join(D, 'proof/videos', name + '.json')
    const meta = JSON.parse(fs.readFileSync(jsonPath, 'utf8'))
    const entry = {name, file:'proof/videos/' + name + '.mp4', internalRestricted:!!meta.internalRestricted, checks:[]}
    await p.goto(server.url + '/guide.json')
    await p.evaluate(() => { document.body.innerHTML = '<video id="v" preload="auto" style="width:1280px;height:720px;display:block"></video>'; document.body.style.margin = '0'; document.body.style.background = '#111' })
    await p.evaluate(src => { document.getElementById('v').src = src }, server.url + '/proof/videos/' + name + '.mp4')
    await p.evaluate(() => new Promise((res, rej) => {
      const v = document.getElementById('v')
      v.onloadedmetadata = () => res()
      v.onerror = () => rej(Error('video load error ' + (v.error && v.error.message)))
    }))
    const info = await p.evaluate(() => { const v = document.getElementById('v'); return {duration:v.duration, width:v.videoWidth, height:v.videoHeight} })
    entry.duration = +info.duration.toFixed(2)
    entry.width = info.width; entry.height = info.height
    entry.checks.push({width:info.width === 1280, height:info.height === 720, durationPositive:info.duration > 20, expectedDuration:meta.durationSeconds, durationClose:Math.abs(info.duration - meta.durationSeconds) < 1.5})
    if (entry.checks.some(c => Object.entries(c).some(([k, v]) => k !== 'expectedDuration' && typeof v === 'boolean' && !v))) throw Error(name + ' metadata mismatch ' + JSON.stringify(entry.checks))

    const evs = meta.events || []
    const picks = []
    const pickLabels = name === 'visitor-reentry'
      ? ['visit-mode-choice-no-ticket', 'visitor-r1-al-ticket', 'visitor-r1-six-chapters', 'visitor-r1-lotus-lit', 'my-visit-ga-and-al-passes']
      : name === 'hr-reentry'
        ? ['hr-direct-shared-map-no-ticket', 'hr-r1-map-entry-al-ticket', 'hr-public-04-network', 'hr-r1-lotus-lit', 'hr-final-map-no-ticket']
        : ['ticket', '00-torch-explore', '01-core-label', '02-time-pair-half-hour', '03-stage-B-partial-paper', '04-field-evidence-layers', 'light', 'memorial-ticket-downloaded']
    for (const label of pickLabels) {
      const ev = evs.find(e => e.label === label)
      if (ev) picks.push({label, t:Math.min(info.duration - 0.2, Math.max(0, ev.seconds + 0.15))})
    }
    for (const frac of [0.35, 0.72]) picks.push({label:'t' + Math.round(frac * 100), t:info.duration * frac})

    entry.samples = []
    for (const s of picks) {
      const stat = await p.evaluate(async t => {
        const v = document.getElementById('v')
        await new Promise((res, rej) => { const to = setTimeout(() => rej(Error('seek timeout')), 12000); v.onseeked = () => { clearTimeout(to); res() }; v.currentTime = t })
        await new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))
        const c = document.createElement('canvas'); c.width = 320; c.height = 180
        const g = c.getContext('2d'); g.drawImage(v, 0, 0, 320, 180)
        const d = g.getImageData(0, 0, 320, 180).data
        let sum = 0, sum2 = 0, n = d.length / 4
        for (let i = 0; i < d.length; i += 4) { const l = (d[i] + d[i+1] + d[i+2]) / 3; sum += l; sum2 += l * l }
        const mean = sum / n, std = Math.sqrt(Math.max(0, sum2 / n - mean * mean))
        return {mean:+mean.toFixed(1), std:+std.toFixed(1), currentTime:+v.currentTime.toFixed(2)}
      }, s.t)
      const file = path.join(frameDir, `${name}-${s.label}.jpg`)
      await p.screenshot({path:file, quality:90})
      entry.samples.push({label:s.label, requestedTime:+s.t.toFixed(2), ...stat, file:'proof/videos/frames/' + path.basename(file)})
      if (stat.std < 8) throw Error(name + ' black/low-variance frame at ' + s.label + ' ' + JSON.stringify(stat))
    }
    entry.pass = true
    out.push(entry)
    console.log('VIDEO VERIFIED', name, info.duration.toFixed(2) + 's', info.width + 'x' + info.height, 'samples:', entry.samples.length)
  }
  const vfPath = path.join(D, 'proof/videos/video-verification.json')
  const prev = fs.existsSync(vfPath) ? JSON.parse(fs.readFileSync(vfPath, 'utf8')) : {videos:[]}
  const merged = (prev.videos || []).filter(v => !out.some(n => n.name === v.name)).concat(out)
  fs.writeFileSync(vfPath, JSON.stringify({verifiedAt:new Date().toISOString(), method:'Chrome HTMLVideoElement seek + canvas pixel variance check on real MP4 over HTTP', videos:merged}, null, 2))
  await browser.close()
  await server.close()
})().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
