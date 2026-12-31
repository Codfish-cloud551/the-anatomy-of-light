const fs = require('fs'), path = require('path'), net = require('net'), crypto = require('crypto'), assert = require('node:assert/strict')
const {spawn, execFileSync} = require('child_process')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)

const D = path.resolve(__dirname, '..')
const ZIP = 'D:/Codex/AL_PHASE07_Group-Experience.zip'
const EXTRACT_PARENT = path.join(D, 'work', 'member-verify-extract-p7')
const OUT_PROOF = path.join(D, 'proof', 'phase07-group-share')
fs.mkdirSync(OUT_PROOF, {recursive:true})

function sha256(p) { return crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex') }
function rmDir(p) { fs.rmSync(p, {recursive:true, force:true, maxRetries:3}) }
function freePort() {
  return new Promise((res, rej) => {
    const s = net.createServer()
    s.on('error', rej)
    s.listen(0, '127.0.0.1', () => { const p = s.address().port; s.close(() => res(p)) })
  })
}
const sleep = ms => new Promise(r => setTimeout(r, ms))

const report = {zip:ZIP, checks:[], lan:null, errors:[], result:'FAIL'}
let child = null

async function waitServer(url, port, timeoutMs = 25000) {
  const t0 = Date.now()
  while (Date.now() - t0 < timeoutMs) {
    if (child && child.exitCode !== null) throw Error('serve.ps1 exited early code=' + child.exitCode + ' log=' + report.serverLog)
    try {
      const r = await fetch(`http://127.0.0.1:${port}/__lan-info.json`, {cache:'no-store'})
      if (r.ok) return await r.json()
    } catch {}
    await sleep(150)
  }
  throw Error('PowerShell server did not become ready on port ' + port + ' log=' + report.serverLog)
}

;(async () => {
  rmDir(EXTRACT_PARENT)
  fs.mkdirSync(EXTRACT_PARENT, {recursive:true})
  execFileSync('powershell.exe', ['-NoProfile', '-Command', `Expand-Archive -LiteralPath '${ZIP}' -DestinationPath '${EXTRACT_PARENT}' -Force`], {timeout:120000, windowsHide:true})
  const ext = path.join(EXTRACT_PARENT, 'AL_PHASE07_Group-Experience')
  assertDir(ext)
  assert(fs.existsSync(path.join(ext, '启动体验.cmd')), 'Chinese launcher 启动体验.cmd missing after native Windows Expand-Archive')
  assert(fs.readFileSync(path.join(ext, '启动体验.cmd')).equals(fs.readFileSync(path.join(ext, 'Start-Experience.cmd'))), 'Two cmd launchers differ')
  const psBuf = fs.readFileSync(path.join(ext, 'serve.ps1'))
  assert(psBuf[0] === 0xEF && psBuf[1] === 0xBB && psBuf[2] === 0xBF, 'serve.ps1 missing UTF-8 BOM for PowerShell 5.1')
  const txt = fs.readFileSync(path.join(ext, 'README-体验说明.txt'), 'utf8')
  assert(txt.includes('光的骨骼') && !txt.includes('\uFFFD'), 'README txt Chinese encoding corrupted')
  report.checks.push('Native Windows PowerShell Expand-Archive preserves Chinese filenames, ASCII cmd launchers and UTF-8 BOM ps1/txt')

  // Manifest hash check on extracted files
  const {execFileSync: efs} = require('child_process')
  const manifestJson = JSON.parse(efs('python', ['-B', '-c', "import zipfile,json,sys;z=zipfile.ZipFile(sys.argv[1]);sys.stdout.buffer.write(z.read('AL_PHASE07_Group-Experience/GROUP-PACK-MANIFEST.json'))", ZIP], {encoding:'utf8', maxBuffer:20*1024*1024, env:{...process.env, PYTHONIOENCODING:'utf-8'}}))
  for (const [rel, info] of Object.entries(manifestJson.files)) {
    const p = path.join(ext, rel)
    assert(fs.existsSync(p), 'Missing extracted member file: ' + rel)
    assert(fs.statSync(p).size === info.bytes && sha256(p) === info.sha256, 'Member hash mismatch: ' + rel)
  }
  report.checks.push(`All ${Object.keys(manifestJson.files).length} extracted files match GROUP-PACK-MANIFEST SHA-256`)

  const port = await freePort()
  let serverLog = ''
  child = spawn('powershell.exe', ['-NoProfile', '-ExecutionPolicy', 'Bypass', '-STA', '-File', path.join(ext, 'serve.ps1'), '-Root', ext, '-Port', String(port)], {windowsHide:true, stdio:['ignore', 'pipe', 'pipe']})
  child.stdout.on('data', d => { serverLog += d.toString('utf8') })
  child.stderr.on('data', d => { serverLog += d.toString('utf8') })
  report.serverLog = ''
  const info = await waitServer(`http://127.0.0.1:${port}/START-HERE.html`, port)
  report.serverLog = serverLog
  report.lan = info
  console.log('PowerShell server ready, LAN info:', JSON.stringify(info))

  const base = `http://127.0.0.1:${port}`
  // HTTP Range & path traversal checks.
  const mp4Rel = 'museum/media/A.mp4'
  const mp4Path = path.join(ext, mp4Rel)
  assert(fs.existsSync(mp4Path), 'museum/media/A.mp4 missing in package')
  const fullSize = fs.statSync(mp4Path).size
  const r1 = await fetch(`${base}/${mp4Rel}`, {headers:{Range:'bytes=0-1023'}})
  const b1 = Buffer.from(await r1.arrayBuffer())
  assert.equal(r1.status, 206); assert.equal(b1.length, 1024)
  assert.equal(r1.headers.get('content-range'), `bytes 0-1023/${fullSize}`)
  assert(b1.equals(fs.readFileSync(mp4Path).subarray(0, 1024)), 'Range 0-1023 bytes mismatch')

  const r2 = await fetch(`${base}/${mp4Rel}`, {headers:{Range:'bytes=-100'}})
  const b2 = Buffer.from(await r2.arrayBuffer())
  assert.equal(r2.status, 206); assert.equal(b2.length, 100)
  assert(b2.equals(fs.readFileSync(mp4Path).subarray(fullSize - 100)), 'Suffix Range -100 bytes mismatch')

  const r3 = await fetch(`${base}/${mp4Rel}`, {headers:{Range:'bytes=999999999-'}})
  assert.equal(r3.status, 416)
  report.checks.push('MP4 video Range requests (0-1023, -100, invalid) return exact 206/416 bytes with Content-Range for mobile video seeking')

  const t = await fetch(`${base}/%2e%2e/README.md`)
  assert([403, 404].includes(t.status), 'Path traversal not blocked, status ' + t.status)
  await t.text()
  report.checks.push('Encoded path traversal returns 403/404 (server confined to member share root)')

  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const netErrors = []
  const pageErrors = []
  try {
    // Desktop context: guide + three full entrances.
    const ctx = await browser.newContext({viewport:{width:1440,height:900}, acceptDownloads:true})
    const p = await ctx.newPage(); p.setDefaultTimeout(35000)
    p.on('pageerror', e => pageErrors.push(e.message))
    p.on('console', m => { if (m.type() === 'error') pageErrors.push(m.text().slice(0, 200)) })
    p.on('response', r => { if (r.status() >= 400) netErrors.push('HTTP ' + r.status() + ' ' + r.url().slice(0, 160)) })
    const decodeImg = async (sel, minWidth = 1) => {
      await p.waitForFunction(([s, mw]) => { const img = document.querySelector(s); return !!(img && img.complete && img.naturalWidth >= mw) }, [sel, minWidth], {timeout:20000})
      await p.waitForTimeout(80)
      return p.locator(sel).evaluate(img => {
        const c = document.createElement('canvas'); c.width = 16; c.height = 16
        const g = c.getContext('2d'); g.drawImage(img, 0, 0, 16, 16)
        const d = g.getImageData(0, 0, 16, 16).data
        let nonZero = 0
        for (let i = 0; i < d.length; i += 4) if (d[i] || d[i+1] || d[i+2]) nonZero++
        if (!nonZero) throw Error('Canvas rasterization produced zero non-black pixels for ' + img.src.slice(0, 80))
        return {naturalWidth:img.naturalWidth, nonZero, srcPrefix:(img.currentSrc || img.src).slice(0, 30)}
      })
    }

    await p.goto(`${base}/START-HERE.html`)
    await p.locator('#qrBox svg').waitFor({timeout:10000})
    const qrDLen = await p.locator('#qrBox svg path').evaluateAll(els => els.reduce((n, e) => n + (e.getAttribute('d') || '').length, 0))
    assert(qrDLen > 400, 'QR svg path geometry too short: ' + qrDLen)
    assert.equal(await p.locator('#fileWarn.show').count(), 0)
    await p.screenshot({path:path.join(OUT_PROOF, 'guide-desktop.png')})
    report.checks.push('START-HERE.html renders offline QR SVG via /__lan-info.json on HTTP server')

    // Entrance A: museum visitor complete loop + GA ticket + MY VISIT.
    await p.click('a[href="museum/VISITOR.html"]')
    await p.locator('#enter:not([disabled])').waitFor({timeout:30000})
    await p.locator('#enter').click()
    await p.getByText('选择访问方式').waitFor()
    await p.locator('[data-go="hall"]').click()
    await p.locator('#door').waitFor({state:'visible'})
    assert.equal(await p.locator('#lift').count(), 0)
    await p.locator('#door').click()
    await p.locator('#showroom').waitFor({state:'attached'})
    await p.waitForFunction(() => document.getElementById('showroom')?.src.includes('/light/index.html?'))
    const hf = await (await p.locator('#showroom').elementHandle()).contentFrame()
    await hf.locator('#lift').waitFor({state:'visible'})
    await hf.locator('.stub').evaluate(async el => { await Promise.race([Promise.all(el.getAnimations({subtree:true}).map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 5000))]) })
    const lr = await hf.locator('#lift').boundingBox(), lx = lr.x + lr.width * .5, ly = lr.y + lr.height * .86
    await p.mouse.move(lx, ly); await p.mouse.down()
    for (let i = 1; i <= 12; i++) { await p.mouse.move(lx, ly - lr.height * .86 * i / 12); await p.waitForTimeout(20) }
    await p.mouse.up()
    await hf.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
    for (let i = 0; i < 6; i++) { await hf.locator('#chapter button').nth(i).click(); await hf.waitForFunction(i => document.getElementById('current').textContent.startsWith('0'+i), i) }
    await hf.locator('aside button').filter({hasText:'点亮'}).first().click()
    await hf.locator('#end').waitFor({state:'visible', timeout:20000})
    await hf.locator('#ticket').click(); await hf.locator('#visitTicket').waitFor()
    const dlP = p.waitForEvent('download', {timeout:15000})
    await hf.locator('#saveTicket').click(); await dlP
    await hf.locator('#dismiss').click()
    await hf.locator('#hall').click()
    await p.locator('#door').waitFor({state:'visible'}); await p.locator('#showroom').waitFor({state:'detached'})
    assert.equal(await p.locator('#lift').count(), 0)
    await p.locator('#collection').click(); await p.locator('#lift').waitFor({state:'visible'})
    await p.locator('#take').click()
    await p.locator('#search').waitFor({state:'visible', timeout:25000})
    await p.locator('#visit').click(); await p.locator('#passes figure').first().waitFor()
    assert.equal(await p.locator('#passes figure').count(), 2)
    await p.screenshot({path:path.join(OUT_PROOF, 'museum-my-visit-from-member-pack.png')})
    report.checks.push('Member pack Entrance A: museum Visitor + AL peel + 6 chapters + lotus + memorial PNG + hall return + GA ticket + 2 MY VISIT passes, zero 404')

    // Entrance B: internal full standalone, field original on-demand, C02, Reading.html 5 images.
    await p.goto(`${base}/index.html`)
    await p.locator('#take').waitFor(); await p.locator('#take').click()
    await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
    await p.locator('#chapter button').nth(2).click(); await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('02'))
    await p.locator('aside button').first().click(); await p.locator('dialog[data-kind="time"][open]').waitFor()
    await p.locator('.pair button').nth(1).click()
    await p.locator('.work .textlink').click(); await p.locator('dialog[data-kind="voice"][open]').waitFor()
    await p.locator('#back').click(); await p.locator('dialog[data-kind="time"][open]').waitFor()
    await p.locator('#dismiss').click(); await p.locator('dialog[open]').waitFor({state:'hidden'})
    await p.locator('aside button').filter({hasText:'比较案例'}).click(); await p.locator('dialog[data-kind="C02"][open]').waitFor()
    await p.keyboard.press('Escape')
    await p.locator('dialog[open]').waitFor({state:'hidden'})

    await p.locator('#chapter button').nth(3).click(); await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('03'))
    await p.locator('aside button').filter({hasText:'实物图录'}).click(); await p.locator('dialog[data-kind="album"][open]').waitFor()
    await decodeImg('.plate img')
    await p.waitForFunction(() => { const s = document.querySelector('.plate img')?.src || ''; return s.startsWith('data:image/webp') || s.startsWith('field/') }, null, {timeout:10000})
    const thumbSrc = await p.locator('.plate img').getAttribute('src')
    assert(thumbSrc && (thumbSrc.startsWith('data:image/') || thumbSrc.includes('field/')), 'Unexpected album image src: ' + String(thumbSrc).slice(0, 60))
    const origRespP = p.waitForResponse(r => /\/field\/\d+\.jpg/.test(r.url()), {timeout:20000})
    await p.locator('#viewOriginal').click()
    const origResp = await origRespP
    assert.equal(origResp.status(), 200)
    const origCheck = await decodeImg('.plate img', 1000)
    assert(origCheck.naturalWidth > 1000, 'Original high-res field JPEG not loaded')
    await p.screenshot({path:path.join(OUT_PROOF, 'internal-album-original-from-member-pack.png')})
    await p.locator('#dismiss').click(); await p.locator('dialog[open]').waitFor({state:'hidden'})

    await p.locator('#chapter button').nth(4).click(); await p.waitForFunction(() => document.getElementById('current').textContent.startsWith('04'))
    await p.locator('aside button').filter({hasText:'田野档案'}).click(); await p.locator('dialog[data-kind="field"][open]').waitFor()
    for (let i = 0; i < 5; i++) {
      await p.locator(`[data-photo="${i}"]`).click()
      const chk = await decodeImg('.plate img')
      assert(chk.naturalWidth > 0, 'Field image ' + i + ' failed')
    }
    await p.screenshot({path:path.join(OUT_PROOF, 'internal-04-folio-from-member-pack.png')})

    await p.goto(`${base}/Reading.html`)
    await p.evaluate(() => { for (const img of document.images) img.loading = 'eager' })
    await p.waitForFunction(() => [...document.images].every(i => i.complete && i.naturalWidth > 0), null, {timeout:20000})
    const rStats = await p.evaluate(() => {
      const bad = [...document.images].filter(img => { const c = document.createElement('canvas'); c.width = 8; c.height = 8; const g = c.getContext('2d'); g.drawImage(img, 0, 0, 8, 8); return g.getImageData(0, 0, 8, 8).data.every(v => v === 0) }).length
      return {imgs:document.images.length, broken:bad, articles:document.querySelectorAll('main section[id^="ch"] article').length}
    })
    assert.equal(rStats.imgs, 5); assert.equal(rStats.broken, 0); assert.equal(rStats.articles, 20)
    report.checks.push('Member pack Entrance B: internal 02/time/voice/C02, 03 album thumb -> original JPEG 200, 04 five field photos, Reading.html 20 articles + 5 images all load from member pack only')

    // Entrance C: standalone public build inside museum/light.
    await p.goto(`${base}/museum/light/index.html`)
    await p.locator('#take').waitFor(); await p.locator('#take').click()
    await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
    assert(await p.evaluate(() => window.catalog.length === 11 && window.catalog.every(r => r.public === true)))
    for (const idx of [2, 4]) {
      await p.locator('#chapter button').nth(idx).click(); await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0'+i), idx)
      await p.locator('aside button').first().click(); await p.locator('dialog[open]').waitFor()
      await p.locator('#dismiss').click(); await p.locator('dialog[open]').waitFor({state:'hidden'})
    }
    report.checks.push('Member pack Entrance C: standalone public build 11-item catalog and readers work')
    await ctx.close()

    // Mobile context over LAN IP URL: verify LAN bind reachable and touch peel works.
    if (info.lanIp) {
      const mctx = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:1})
      const mp = await mctx.newPage(); mp.setDefaultTimeout(35000)
      mp.on('pageerror', e => pageErrors.push('lan-mobile:' + e.message))
      mp.on('response', r => { if (r.status() >= 400) netErrors.push('lan-mobile HTTP ' + r.status() + ' ' + r.url()) })
      const lanBase = `http://${info.lanIp}:${port}`
      await mp.goto(`${lanBase}/START-HERE.html`)
      await mp.locator('#qrBox svg').waitFor()
      await mp.goto(`${lanBase}/index.html`)
      await mp.locator('#lift').waitFor({state:'visible'})
      await mp.locator('.stub').evaluate(async el => { await Promise.race([Promise.all(el.getAnimations({subtree:true}).map(a => a.finished.catch(() => {}))), new Promise(r => setTimeout(r, 5000))]) })
      const mr = await mp.locator('#lift').boundingBox(), mx = mr.x + mr.width * .5, my = mr.y + mr.height * .86
      const cdp = await mctx.newCDPSession(mp)
      for (let i = 0; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', {type:i === 0 ? 'touchStart' : 'touchMove', touchPoints:[{x:mx, y:my - mr.height * .86 * i / 12}]}); await mp.waitForTimeout(20) }
      await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]})
      await mp.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
      await mp.locator('#chapter button').nth(1).tap()
      await mp.waitForFunction(() => document.getElementById('current').textContent.startsWith('01'))
      await mp.screenshot({path:path.join(OUT_PROOF, 'mobile-over-lan-ip-url.png')})
      await mctx.close()
      report.checks.push(`LAN URL reachability verified via http://${info.lanIp}:${port} on mobile viewport with touch sticker peel and chapter tap`)
    }

    assert.deepEqual(netErrors, [], 'Network errors during member-pack browser runs: ' + netErrors.slice(0, 5).join('; '))
    assert.deepEqual(pageErrors, [], 'Page/console errors during member-pack browser runs: ' + pageErrors.slice(0, 5).join('; '))
    report.checks.push('Zero HTTP >=400 responses, zero page errors and zero console errors across all three entrances on extracted member pack')
    report.result = 'PASS'
  } finally {
    await Promise.race([browser.close(), new Promise(r => setTimeout(r, 10000))]).catch(() => {})
  }
})().catch(e => {
  report.result = 'FAIL'; report.errors.push(String(e.stack || e))
  console.error(e)
}).finally(async () => {
  if (child) {
    try { execFileSync('taskkill', ['/PID', String(child.pid), '/T', '/F'], {windowsHide:true, stdio:'ignore'}) } catch {}
  }
  rmDir(EXTRACT_PARENT)
  fs.writeFileSync(path.join(D, 'proof', 'phase07-group-share-verification.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log('MEMBER SHARE VERIFICATION:', report.result, 'checks=', report.checks.length)
  process.exit(report.result === 'PASS' ? 0 : 1)
})

function assertDir(p) { assert(fs.existsSync(p) && fs.statSync(p).isDirectory(), 'Missing directory: ' + p) }
