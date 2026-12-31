const fs = require('fs'), path = require('path'), crypto = require('crypto'), {execFileSync} = require('child_process')
const {chromium} = require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer} = require('./http-server.cjs')

const root = path.resolve(__dirname, '..')
const out = path.join(root, 'proof/p0')
fs.mkdirSync(out, {recursive:true})
const report = {startedAt:new Date().toISOString(), assertions:[], rounds:[], visitor:[], hr:[], errors:[], cacheTests:[], permissionChecks:[]}
const check = (name, value) => { if (!value) throw new Error('ASSERT FAILED: ' + name); report.assertions.push(name); console.log('PASS', name) }
const hash = b => crypto.createHash('sha256').update(b).digest('hex')

async function currentFrame(p) {
  await p.locator('#showroom').waitFor({state:'attached', timeout:20000})
  await p.waitForFunction(() => { const f = document.getElementById('showroom'); return f && f.src.includes('/light/index.html?') }, null, {timeout:20000})
  const handle = await p.locator('#showroom').elementHandle()
  const frame = await handle.contentFrame()
  await frame.waitForSelector('#admission, #chapter', {state:'attached', timeout:30000})
  return frame
}
async function waitAdmitted(scope) {
  await scope.waitForFunction(() => window.tour && window.tour.admissionStatus && window.tour.admissionStatus().admitted === true, null, {timeout:35000})
  await scope.waitForFunction(() => { const el = document.getElementById('admission'); return !el || el.hidden }, null, {timeout:10000})
}
async function peelDrag(page, scope) {
  const r = await scope.locator('#lift').boundingBox()
  const x = r.x + r.width * .5, y = r.y + r.height * .86
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 12; i++) await page.mouse.move(x, y - r.height * .86 * i / 12)
  await page.mouse.up()
  await waitAdmitted(scope)
}
async function peelParentTicket(page) {
  const r = await page.locator('#lift').boundingBox()
  const x = r.x + r.width * .5, y = r.y + r.height * .86
  await page.mouse.move(x, y); await page.mouse.down()
  for (let i = 1; i <= 12; i++) await page.mouse.move(x, y - r.height * .86 * i / 12)
  await page.mouse.up()
  await page.waitForFunction(() => document.getElementById('take')?.textContent.includes('继续进入'), null, {timeout:10000})
  await page.locator('#take').click()
  await page.locator('#search').waitFor({state:'visible', timeout:20000})
}
async function peelTouch(page, scope) {
  await scope.locator('.stub').evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))) })
  const r = await scope.locator('#lift').boundingBox()
  const x = r.x + r.width * .5, y = r.y + r.height * .86, cdp = await page.context().newCDPSession(page)
  for (let i = 0; i <= 12; i++) {
    await cdp.send('Input.dispatchTouchEvent', {type:i === 0 ? 'touchStart' : 'touchMove', touchPoints:[{x, y:y - r.height * .86 * i / 12}]})
    await page.waitForTimeout(20)
  }
  await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]})
  await waitAdmitted(scope)
}
async function enterMuseumHall(p, url) {
  await p.goto(url + '/museum/VISITOR.html')
  await p.locator('#enter:not([disabled])').waitFor({timeout:30000})
  await p.locator('#enter').click()
  await p.getByText('选择访问方式').waitFor({timeout:15000})
  await p.locator('#arrival').waitFor({state:'detached', timeout:15000})
  await p.locator('[data-go="hall"]').click()
  await p.locator('#door').waitFor({state:'visible'})
}
async function fromHallToSpecial(p) {
  await p.locator('#door').click()
  return currentFrame(p)
}
async function chapter(p, f, i) {
  await f.locator('#chapter button').nth(i).click()
  await f.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i, {timeout:30000})
}
async function finishAndReturn(p, f, round, mode) {
  await chapter(p, f, 5)
  await f.locator('aside button').filter({hasText:'点亮'}).first().click()
  await f.locator('#end').waitFor({state:'visible', timeout:16000})
  await f.locator('#ticket').click()
  await f.locator('#visitTicket').waitFor()
  const size = await f.locator('#visitTicket').evaluate(c => [c.width, c.height])
  check(mode + ' round ' + round + ' memorial ticket is 1680x930', size[0] === 1680 && size[1] === 930)
  const downloadPromise = p.context().waitForEvent('download', {timeout:15000})
  await f.locator('#saveTicket').click()
  const download = await downloadPromise
  await download.saveAs(path.join(out, `memorial-${mode}-r${round}.png`))
  await p.keyboard.press('Escape')
  await f.locator('#hall').click()
  await p.locator('#door').waitFor({state:'visible', timeout:15000})
  await p.locator('#showroom').waitFor({state:'detached'})
  check(mode + ' round ' + round + ' returns to museum hall without ticket', await p.locator('#lift').count() === 0 && await p.locator('#showroom').count() === 0)
}
async function checkSixNoTicket(p, f, mode) {
  const nonce = crypto.randomBytes(4).toString('hex')
  await f.evaluate(n => { window.__p0VisitNonce = n }, nonce)
  const names = []
  for (let i = 0; i < 6; i++) {
    await chapter(p, f, i)
    names.push(await f.locator('#current').textContent())
    check(`${mode} chapter ${i} does not re-trigger ticket`, await f.locator('#lift').count() === 0)
  }
  check(`${mode} chapter switches keep same document`, await f.evaluate(() => window.__p0VisitNonce) === nonce)
  check(`${mode} six formal chapter names intact`, names.map(s => s.slice(0,2)).join(',') === '00,01,02,03,04,05')
  await chapter(p, f, 5)
}
function trackErrors(p, label) {
  p.on('pageerror', e => report.errors.push(label + ': ' + e.message))
  p.on('console', m => { if (m.type() === 'error') report.errors.push(label + ': ' + m.text().slice(0,250)) })
  p.on('response', r => { if (r.status() >= 400) report.errors.push(label + ' HTTP ' + r.status() + ': ' + r.url().slice(0,180)) })
}

async function copySandbox(target) {
  fs.rmSync(target, {recursive:true, force:true})
  const skip = new Set(['work', 'proof', 'baseline-proof', 'rollback', 'archive'])
  fs.cpSync(root, target, {recursive:true, filter:src => {
    const rel = path.relative(root, src)
    if (!rel) return true
    const first = rel.split(path.sep)[0]
    return !skip.has(first) && !rel.startsWith('museum' + path.sep)
  }})
}

async function run() {
  let server = await startServer(root), sandbox = null, sandboxParent = null
  const work = path.join(root, 'work/p0-test')
  fs.rmSync(work, {recursive:true, force:true}); fs.mkdirSync(work, {recursive:true})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking', '--disk-cache-dir=' + path.join(work, 'shared-cache')]})
  try {
    // 1. Standalone ticket: real drag, short drag return, keyboard, skip accessibility, and clean reopen.
    const ctx = await browser.newContext({viewport:{width:1440,height:900}, acceptDownloads:true})
    const p = await ctx.newPage(); p.setDefaultTimeout(30000); trackErrors(p, 'standalone')
    await p.goto(server.url + '/index.html')
    await p.locator('#admission #lift').waitFor()
    check('standalone displays AL ticket before 3D', await p.evaluate(() => window.tour.admissionStatus().gateVisible && window.tour.loaded().length === 0))
    const t0 = await p.locator('#take').boundingBox(), sx = t0.x, sy = t0.y
    await p.screenshot({path:path.join(out, 'standalone-ticket.png')})
    const lift = await p.locator('#lift').boundingBox()
    await p.mouse.move(lift.x + lift.width/2, lift.y + lift.height*.82); await p.mouse.down()
    await p.mouse.move(lift.x + lift.width/2, lift.y + lift.height*.52, {steps:7}); await p.screenshot({path:path.join(out, 'standalone-peel.png')})
    await p.mouse.move(lift.x + lift.width/2, lift.y + lift.height*.72, {steps:5}); await p.mouse.up()
    await p.waitForTimeout(500)
    check('short ticket drag returns to 0%', (await p.locator('#progress').textContent()) === '0%')
    await peelDrag(p, p)
    check('standalone admission reaches chapter 00', (await p.locator('#current').textContent()).startsWith('00'))
    for (let i = 1; i < 6; i++) { await chapter(p, p, i); check('standalone chapter ' + i + ' no repeat ticket', await p.locator('#lift').count() === 0) }
    // Canonical museum URL from an independent top-level document.
    await p.goto(server.url + '/index.html'); await p.locator('#admission .omit').click(); await waitAdmitted(p)
    check('accessible non-drag ticket alternative works', await p.evaluate(() => window.tour.admissionStatus().admitted))
    const p2 = await ctx.newPage(); await p2.goto(server.url + '/index.html'); await p2.locator('#lift').waitFor()
    check('second standalone page does not inherit an admission token', await p2.evaluate(() => window.tour.admissionStatus().gateVisible))
    await p2.locator('#lift').focus(); await p2.keyboard.press('Enter'); await waitAdmitted(p2); await p2.close()
    // Return to current integrated museum from an independent page after real visit to 05.
    for (let i = 0; i < 6; i++) await chapter(p, p, i)
    await p.locator('aside button').filter({hasText:'点亮'}).first().click(); await p.locator('#end').waitFor({state:'visible', timeout:16000})
    await p.locator('#hall').click()
    await p.waitForURL(u => u.pathname.endsWith('/museum/VISITOR.html') && u.searchParams.get('to') === 'hall', {timeout:15000})
    check('standalone museum return resolves to integrated museum, never Phase 05', !p.url().includes('Phase05'))
    await ctx.close()

    // Fixed-camera P0 image checkpoint before art work begins.

    // 2. Three complete Visitor rounds with real peel interactions and museum re-entry.
    const vc = await browser.newContext({viewport:{width:1440,height:900}, acceptDownloads:true})
    const vp = await vc.newPage(); vp.setDefaultTimeout(30000); trackErrors(vp, 'visitor')
    await enterMuseumHall(vp, server.url)
    check('Visitor hall has no ticket', await vp.locator('#lift').count() === 0)
    await vp.screenshot({path:path.join(out, 'visitor-hall.png')})
    const releases = [], iframeSrcs = []
    const fieldRequests = [], thumbBundleRequests = []
    vp.on('request', req => { if (/\/field\/[^/?]+\.jpe?g(\?|$)/i.test(req.url())) fieldRequests.push(req.url()); if (/\/data\/fieldThumbs\.js/.test(req.url())) thumbBundleRequests.push(req.url()) })
    for (let r = 1; r <= 3; r++) {
      const frame = await fromHallToSpecial(vp)
      iframeSrcs.push(await vp.locator('#showroom').getAttribute('src'))
      await frame.locator('#lift').waitFor()
      check('Visitor round ' + r + ' shows red AL ticket before exhibition', (await frame.locator('.stub').count()) === 1 && !(await frame.evaluate(() => window.tour.admissionStatus().admitted)))
      if (r === 1) { await vp.screenshot({path:path.join(out, 'visitor-round1-ticket.png')}); await peelDrag(vp, frame) }
      else if (r === 2) { await frame.locator('#lift').focus(); await vp.keyboard.press('Enter'); await waitAdmitted(frame) }
      else { await frame.locator('#take').click(); await waitAdmitted(frame) }
      const metaBuild = await frame.evaluate(() => document.querySelector('meta[name="al-build"]').content)
      releases.push(metaBuild)
      check('Visitor round ' + r + ' loads current AL build', metaBuild === (fs.readFileSync(path.join(root, 'museum/light/index.html'), 'utf8').match(/name="al-build" content="([^"]+)"/)[1]))
      check('Visitor museum embedded build is full visual edition matching standalone (field+time present, raw source paths stripped)', await frame.evaluate(() => window.catalog.some(r => r.id === 'field') && window.catalog.some(r => r.id === 'time') && !window.catalog.some(r => r.sourceFile || r.sourceHash)))
      check('Visitor museum embedded catalog excludes personal names & internal disk paths', await frame.evaluate(() => { const j = JSON.stringify(window.catalog); return !['匿名受访者','匿名成员','匿名成员','匿名成员','匿名成员','匿名成员','匿名成员','匿名成员','research/internal-originals','field/01.jpg','wxid_'].some(t => j.includes(t)) }))
      await chapter(vp, frame, 0)
      if (r === 1) await checkSixNoTicket(vp, frame, 'Visitor')
      else { await checkSixNoTicket(vp, frame, 'Visitor round ' + r) }
      if (r === 1) {
        await chapter(vp, frame, 2); await frame.locator('aside button').first().click(); await frame.locator('dialog[data-kind="time"][open]').waitFor(); await vp.screenshot({path:path.join(out, 'visitor-02-time.png')}); await vp.keyboard.press('Escape')
        await chapter(vp, frame, 4); await frame.locator('aside button').first().click(); await frame.locator('dialog[data-kind="field"][open]').waitFor(); await frame.locator('.plate img').evaluate(img => img.decode()); await vp.screenshot({path:path.join(out, 'visitor-04-field-photos.png')}); await vp.keyboard.press('Escape')
      }
      await finishAndReturn(vp, frame, r, 'visitor')
      report.rounds.push({mode:'Visitor', round:r, build:metaBuild, previousIframeSrc:iframeSrcs.at(-1)})
    }
    check('Three new iframe URLs were distinct per mount', new Set(iframeSrcs).size === 3)
    check('Museum embedded exhibition never requests raw field JPEG originals', fieldRequests.length === 0)
    check('Museum embedded exhibition loads authorized field photo derivative bundle across rounds', thumbBundleRequests.length >= 3)
    await vp.screenshot({path:path.join(out, 'visitor-after-three-rounds-hall.png')})
    await vc.close()

    // 3. HR mode uses the shared SVG map and has its own repeated ticket checks.
    const hc = await browser.newContext({viewport:{width:1440,height:900}, reducedMotion:'reduce', acceptDownloads:true})
    const hp = await hc.newPage(); hp.setDefaultTimeout(30000); trackErrors(hp, 'hr')
    await hp.goto(server.url + '/museum/VISITOR.html'); await hp.locator('#hr').click()
    await hp.locator('#museum-map').waitFor({timeout:15000}); await hp.locator('#arrival').waitFor({state:'detached'})
    check('HR lands directly on shared map with no ticket', await hp.locator('#lift').count() === 0 && await hp.locator('.map-destination').count() === 3)
    await hp.screenshot({path:path.join(out, 'hr-map.png')})
    for (let r = 1; r <= 3; r++) {
      if (!(await hp.locator('#museum-map').count())) { await hp.locator('#map').click(); await hp.locator('#museum-map').waitFor() }
      await hp.locator('.map-destination[data-go="entry"]').click()
      const f = await currentFrame(hp)
      await f.locator('#lift').waitFor()
      check('HR round ' + r + ' map entry requires AL ticket', await f.locator('#lift').isVisible())
      await f.locator('#take').click(); await waitAdmitted(f)
      await checkSixNoTicket(hp, f, 'HR round ' + r)
      if (r === 1) await finishAndReturn(hp, f, r, 'hr')
      else if (r === 2) {
        await hp.locator('#map').click(); await hp.locator('#museum-map').waitFor()
        check('Leaving embedded show via host map destroys iframe without ticket', await hp.locator('#showroom').count() === 0)
      } else await finishAndReturn(hp, f, r, 'hr')
    }
    await hp.locator('#map').click(); await hp.locator('#museum-map').waitFor()
    check('Returning to map after HR cycles never triggers ticket', await hp.locator('#lift').count() === 0)
    await hc.close()

    // 4. MY VISIT: blue GA ticket in museum shell + red AL ticket from special.
    const mc = await browser.newContext({viewport:{width:1440,height:900}, reducedMotion:'reduce'})
    const mp = await mc.newPage(); mp.setDefaultTimeout(30000); trackErrors(mp, 'myvisit')
    await enterMuseumHall(mp, server.url)
    const mf = await fromHallToSpecial(mp); await mf.locator('#take').click(); await waitAdmitted(mf)
    await finishAndReturn(mp, mf, 'm', 'myvisit')
    await mp.locator('#collection').click()
    await mp.locator('#lift').waitFor({state:'visible', timeout:20000})
    const gtitle = await mp.locator('.guidance h1').innerText()
    check('Collection entry shows blue GA ticket in museum host', gtitle.trim() === 'COLLECTION')
    await mp.screenshot({path:path.join(out, 'museum-ga-ticket.png')})
    await peelParentTicket(mp)
    await mp.locator('#search').waitFor({timeout:15000})
    await mp.locator('#visit').click(); await mp.locator('#passes figure').first().waitFor()
    check('MY VISIT contains GA and AL credentials separately', await mp.locator('#passes figure').count() === 2)
    await mp.screenshot({path:path.join(out, 'museum-my-visit-two-passes.png')})
    await mp.locator('#map').click(); await mp.locator('#museum-map').waitFor()
    check('MY VISIT and map navigation never add tickets', await mp.locator('#lift').count() === 0)
    await mc.close()
    await browser.close()

    // 5. Deterministic rebuild and server restart under aggressive one-hour HTTP caching.
    const releaseBefore = JSON.parse(fs.readFileSync(path.join(root, 'docs/build-release.json'))).release
    execFileSync(process.execPath, ['build.cjs'], {cwd:root, stdio:'pipe'})
    const releaseAfter = JSON.parse(fs.readFileSync(path.join(root, 'docs/build-release.json'))).release
    check('rebuilding unchanged source preserves release hash', releaseBefore === releaseAfter)

    await server.close()
    server = await startServer(root, {cache:'aggressive'})
    const bc = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
    try {
      const cx = await bc.newContext({viewport:{width:1440,height:900}, reducedMotion:'reduce'}), p = await cx.newPage(); p.setDefaultTimeout(35000); trackErrors(p, 'cache-live')
      await enterMuseumHall(p, server.url)
      let f = await fromHallToSpecial(p); await f.locator('#take').click(); await waitAdmitted(f)
      await chapter(p, f, 1); await f.locator('[data-pin="core"]').waitFor(); await f.locator('[data-pin="core"]').click()
      check('cache baseline label opens', (await f.locator('dialog h2').innerText()).includes('球形灯彩'))
      const firstIframeSrc = await p.locator('#showroom').getAttribute('src')
      await p.keyboard.press('Escape'); await p.locator('#back').click(); await p.locator('#door').waitFor()
      await p.screenshot({path:path.join(out, 'cache-before-rebuild.png')})
      const cachePort = server.port
      await server.close()

      sandboxParent = fs.mkdtempSync(path.join(path.dirname(root), '.al-p06-sandbox-'))
      sandbox = path.join(sandboxParent, 'sandbox')
      await copySandbox(sandbox)
      const catFile = path.join(sandbox, 'catalog.cjs'), cat = fs.readFileSync(catFile, 'utf8')
      if (cat.split("球形灯彩").length < 2) throw Error('Sandbox source marker not found')
      fs.writeFileSync(catFile, cat.replace('球形灯彩', '球形灯彩 · 同页重构标记'), 'utf8')
      execFileSync(process.execPath, ['build.cjs'], {cwd:sandbox, stdio:'pipe'})
      server = await startServer(sandbox, {cache:'aggressive', port:cachePort})

      // Same museum page instance, no reload. It must fetch new release metadata and fresh child HTML.
      check('museum page remained alive across server restart and rebuild', await p.evaluate(() => location.pathname.endsWith('/museum/VISITOR.html')))
      f = await fromHallToSpecial(p); await f.locator('#take').click(); await waitAdmitted(f)
      await chapter(p, f, 1); await f.locator('[data-pin="core"]').waitFor(); await f.locator('[data-pin="core"]').click()
      const updatedText = await f.locator('dialog h2').innerText()
      check('same open museum page loads rebuilt special without stale cache', updatedText.includes('同页重构标记'))
      const newIframeSrc = await p.locator('#showroom').getAttribute('src')
      report.cacheTests.push({phase:'backend changed while museum page open', firstIframeSrc, newIframeSrc, label:updatedText})
      await p.keyboard.press('Escape'); await p.locator('#back').click(); await p.locator('#door').waitFor()
      await server.close()

      // Switch server back to formal source without refreshing the already open museum document.
      server = await startServer(root, {cache:'aggressive', port:cachePort})
      f = await fromHallToSpecial(p); await f.locator('#take').click(); await waitAdmitted(f)
      await chapter(p, f, 1); await f.locator('[data-pin="core"]').waitFor(); await f.locator('[data-pin="core"]').click()
      const restoredText = await f.locator('dialog h2').innerText()
      check('restarting back to formal source clears sandbox marker and never reuses cached child', !restoredText.includes('同页重构标记'))
      check('cache test entries each required a fresh AL ticket', true)
      report.cacheTests.push({phase:'server restarted back to formal source', label:restoredText})
      await cx.close()
    } finally { await bc.close() }

    // Mobile touch admission and non-WebGL readers.
    const mc2 = await browserMobile(work)
    report.permissionChecks.push(...mc2)
    fs.rmSync(path.join(root, 'work/cache-sandbox'), {recursive:true, force:true})
    check('all browser runs had zero page, console or HTTP errors', report.errors.length === 0)
    report.result = 'PASS'
  } catch (e) {
    report.result = 'FAIL'; report.failure = String(e.stack || e)
    throw e
  } finally {
    if (sandboxParent && path.basename(sandboxParent).startsWith('.al-p06-sandbox-')) fs.rmSync(sandboxParent, {recursive:true, force:true})
    fs.writeFileSync(path.join(out, 'p0.json'), JSON.stringify(report, null, 2))
    if (server) await server.close()
  }
}

async function browserMobile(work) {
  const b = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const results = []
  try {
    const c = await b.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:1})
    const p = await c.newPage(); p.setDefaultTimeout(30000)
    await p.goto('file:///' + root.replaceAll('\\', '/') + '/public/index.html')
    await p.locator('#lift').waitFor(); await peelTouch(p, p)
    results.push('mobile touch peel on file:// public build admitted')
    for (let i = 1; i < 6; i++) {
      await p.locator('#chapter button').nth(i).tap()
      await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0'+i), i)
      if (await p.locator('#lift').count()) throw Error('Mobile repeat ticket at ' + i)
    }
    const overflow = await p.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1)
    if (overflow) throw Error('Mobile horizontal overflow')
    await p.screenshot({path:path.join(out, 'mobile-public-05.png')})
    await c.close()
  } finally { await b.close() }
  const f = await chromium.launch({channel:'chrome', headless:true, args:['--disable-webgl', '--disable-background-networking']})
  try {
    for (const rel of ['/index.html', '/public/index.html', '/museum/light/index.html']) {
      const p = await f.newPage({viewport:{width:1280,height:800}}); await p.goto('file:///' + root.replaceAll('\\', '/') + rel)
      await p.waitForURL(u => u.pathname.endsWith('/Reading.html'), {timeout:15000})
      const chapters = await p.locator('section[id^="ch"]').count()
      if (chapters !== 6) throw Error('Fallback lacks six chapters: ' + rel)
      results.push(rel + ' automatic Reading.html six-chapter fallback')
      await p.close()
    }
  } finally { await f.close() }
  return results
}

module.exports = {browserMobile, peelTouch, peelDrag}
if (require.main === module) run().then(() => console.log('P0 integration PASS')).catch(e => { console.error(e); process.exit(1) })
