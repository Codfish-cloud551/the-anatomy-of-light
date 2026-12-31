const fs = require('fs'), path = require('path'), assert = require('assert/strict')
const {chromium} = require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer} = require(path.resolve('tools/http-server.cjs'))
const D = path.resolve(__dirname, '..')
const shared = ['gallery', 'rib', 'bloom', 'caseR', 'core', 'frame', 'rebuilt', 'lotusHero', 'room', 'floor', 'study', 'glass', 'bareGlass', 'coreColor', 'coreNormal']
const publicAllowed = new Set(['index.html', 'Reading.html', ...shared.map(k => 'data/' + k + '.js')])
const embedAllowed = new Set([...publicAllowed, 'data/fieldThumbs.js', ...[1,2,3,4,5].map(i => `field-web/0${i}.webp`), 'media/hands-interview-ai-illustration.mp4', 'media/hands-interview-ai-poster.jpg'])
const publicForbidden = ['匿名受访者', '匿名地点', '[date withheld]', '光的生产现场', '被隐藏的结构', 'fieldThumbs.js', 'field/01.jpg']
const personalForbidden = ['匿名受访者', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员', '匿名成员', 'wxid_', 'research/internal-originals', 'interview-index', 'D02_ai_minutes']

async function admit(scope) {
  await scope.locator('#lift').waitFor({state:'visible', timeout:20000})
  await scope.locator('#take').click()
  await scope.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:35000})
}

function monitorRequests(p, basePrefix, allowedSet) {
  const bad = [], list = []
  p.on('request', r => {
    if (r.frame() === p.mainFrame() || r.url().startsWith('data:') || r.url().startsWith('blob:')) return
    const u = new URL(r.url())
    list.push({url:u.pathname + u.search, allowedPrefix:u.pathname.startsWith(basePrefix)})
    if (!u.pathname.startsWith(basePrefix)) { bad.push('child escaped base: ' + u.pathname); return }
    const rel = u.pathname.slice(basePrefix.length)
    if (!allowedSet.has(rel)) bad.push('child non-allowlisted request: ' + rel)
    for (const k of u.searchParams.keys()) {
      const allowedKey = k === 'v' || k === 'request' || (rel === 'index.html' && (k === 'release' || k === 'entry'))
      if (!allowedKey) bad.push('unexpected query key: ' + k + ' on ' + rel)
    }
    const release = u.searchParams.get('release'), entry = u.searchParams.get('entry')
    if (release !== null && !/^[0-9a-f]{8,40}$/.test(release)) bad.push('malformed release param on ' + rel)
    if (entry !== null && !/^\d{10,20}$/.test(entry)) bad.push('malformed entry param on ' + rel)
  })
  return {bad, list}
}

async function assertPublicClean(scope, label) {
  const text = await scope.evaluate(() => document.body.innerText)
  for (const token of publicForbidden) assert(!text.includes(token), label + ' DOM leaked ' + token)
  assert(await scope.evaluate(() => window.catalog.every(r => r.public === true)), label + ' catalog not public-only')
}

async function assertEmbedPrivacy(scope, label) {
  const s = await scope.evaluate(() => document.body.innerText + '\n' + JSON.stringify(window.catalog))
  for (const token of [...personalForbidden, 'field/01.jpg', 'field/02.jpg', 'field/03.jpg', 'field/04.jpg', 'field/05.jpg']) {
    assert(!s.includes(token), label + ' leaked protected token ' + token)
  }
  assert(!/(?<!\d)1[3-9]\d{9}(?!\d)/.test(s), label + ' phone pattern leaked')
  assert(await scope.evaluate(() => window.catalog.every(r => !r.sourceFile && !r.sourceHash)), label + ' catalog contains sourceFile/sourceHash fields')
  assert(await scope.evaluate(() => window.__alFieldPayload === undefined), label + ' field payload global not cleaned up')
}

async function run() {
  const report = {checks:[], errors:[], scopes:{}, technicalIsolationPass:false}
  const ok = name => { report.checks.push(name); console.log('RIGHTS RUNTIME PASS', name) }
  const server = await startServer(D)
  try {
    const b = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
    try {
      // A1. Public standalone external export: unchanged original public contract.
      const p = await b.newPage({viewport:{width:1366,height:820}}); p.setDefaultTimeout(30000)
      p.on('pageerror', e => report.errors.push(e.message))
      const requests = monitorRequests(p, new URL(server.url + '/public/').pathname, publicAllowed)
      const directUrls = []; p.on('request', r => { if (!r.url().startsWith('data:') && !r.url().startsWith('blob:')) directUrls.push(r.url()) })
      await p.goto(server.url + '/public/index.html'); await admit(p)
      for (let i = 1; i < 6; i++) {
        await p.locator('#chapter button').nth(i).click()
        await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0'+i), i)
        if (i === 2) {
          await p.locator('aside button').first().click()
          await p.locator('dialog[data-kind="labor"][open]').waitFor()
          await assertPublicClean(p, 'public-standalone-labor-dialog')
          await p.keyboard.press('Escape')
          await p.locator('dialog[open]').waitFor({state:'detached'})
        }
      }
      await assertPublicClean(p, 'public-standalone-final')
      for (const raw of directUrls) {
        const u = new URL(raw)
        assert(u.origin === new URL(server.url).origin, 'External public request: ' + raw)
        const rel = u.pathname.replace(/^\/public\//, '')
        assert(publicAllowed.has(rel), 'Direct public non-allowlisted request: ' + raw)
      }
      assert.equal(requests.bad.length, 0)
      report.scopes.publicStandalone = {requests:directUrls.length}
      ok('public/ external standalone six chapters strictly allowlisted with zero field/private leakage')
      await p.close()

      // A2. Visitor museum embedded exhibition: new authorized full-edition contract.
      const mc = await b.newContext({viewport:{width:1440,height:900}})
      const mp = await mc.newPage(); mp.setDefaultTimeout(40000)
      const httpErrs = []
      mp.on('response', r => { if (r.status() >= 400) httpErrs.push(`${r.status()} ${r.url()}`) })
      const mr = monitorRequests(mp, new URL(server.url + '/museum/light/').pathname, embedAllowed)
      const rawFieldReqs = []
      mp.on('request', r => { if (/\/field\/[^/?]+\.jpe?g(\?|$)/i.test(r.url())) rawFieldReqs.push(r.url()) })

      await mp.goto(server.url + '/museum/VISITOR.html?to=hall'); await mp.locator('#door').waitFor()
      await mp.locator('#map').click(); await mp.locator('#museum-map').waitFor()
      assert.equal(await mp.locator('#lift').count(), 0)
      await mp.locator('.map-destination[data-go="entry"]').click()
      await mp.locator('#showroom').waitFor()
      await mp.waitForFunction(() => document.getElementById('showroom')?.src.includes('/light/index.html?'), null, {timeout:20000})
      const handle = await mp.locator('#showroom').elementHandle(), f = await handle.contentFrame()
      await f.locator('#lift').waitFor(); await admit(f)

      for (let i = 1; i < 6; i++) {
        await f.locator('#chapter button').nth(i).click()
        await f.waitForFunction(i => document.getElementById('current').textContent.startsWith('0'+i), i)
        if (i === 2) {
          await f.locator('aside button').first().click()
          await f.locator('dialog[data-kind="time"][open]').waitFor()
          await assertEmbedPrivacy(f, 'museum-iframe-time-dialog')
          await f.locator('#dismiss').click()
          await f.locator('dialog[open]').waitFor({state:'detached'})
          // Verify film dialog plays the AI-disclosed interview-audio film cleanly inside museum iframe:
          await f.locator('aside button').filter({hasText:'影院看片'}).first().click()
          await f.locator('dialog[data-kind="film"][open]').waitFor()
          assert(await f.locator('.video-ai-notice').count() === 1, 'film AI disclosure notice missing')
          assert((await f.locator('.video-ai-notice').innerText()).includes('非传承人工艺过程实拍'))
          const playback = await f.locator('video.record-video').evaluate(async vid => {
            vid.muted = true
            await vid.play()
            const t0 = vid.currentTime
            await new Promise(r => setTimeout(r, 1200))
            const advanced = vid.currentTime - t0
            vid.pause()
            return {advanced, readyState:vid.readyState, duration:vid.duration}
          })
          assert(playback.advanced > 0.3 && playback.duration > 40, 'museum iframe film video did not advance: ' + JSON.stringify(playback))
          assert(await f.evaluate(() => !window.__handsFilm.state().playing), '3D screen film should pause while cinema dialog is open')
          await assertEmbedPrivacy(f, 'museum-iframe-film-dialog')
          await f.locator('#dismiss').click()
          await f.locator('dialog[open]').waitFor({state:'detached'})
        }
        if (i === 4) {
          // Verify 3D real photos present and visible on frames:
          await f.waitForFunction(() => {
            let total = 0, lit = 0
            window.__sceneHandle.scene.traverse(o => { if (o.isMesh && o.userData.fieldFrame !== undefined) { total++; if (o.userData.hasPhoto && o.visible) lit++ } })
            return total >= 5 && lit === total
          }, null, {timeout:20000})
          await f.locator('aside button').filter({hasText:'田野档案'}).first().click()
          await f.locator('dialog[data-kind="field"][open]').waitFor()
          await f.locator('.plate img').evaluate(img => img.decode())
          assert(await f.locator('.plate img').evaluate(img => img.naturalWidth > 0))
          assert(await f.locator('#viewOriginal').isHidden(), 'embed original-file button must be hidden')
          await assertEmbedPrivacy(f, 'museum-iframe-field-dialog')
          await f.locator('#dismiss').click()
          await f.locator('dialog[open]').waitFor({state:'detached'})
        }
      }
      await assertEmbedPrivacy(f, 'museum-special-iframe')
      assert.equal(mr.bad.length, 0, mr.bad.slice(0, 5).join('; '))
      assert.equal(rawFieldReqs.length, 0, 'raw field JPEG requested in museum iframe: ' + rawFieldReqs.join(','))
      assert.equal(httpErrs.length, 0, 'HTTP errors in museum session: ' + httpErrs.slice(0, 3).join('; '))
      report.scopes.museumIframe = {childRequests:mr.list.length, escaped:mr.bad, httpErrors:httpErrs.length}
      ok('museum iframe shows full E12 view + 5 real photos while strictly blocking raw originals, personal names and escaping requests')
      await mc.close()
    } finally { await b.close() }

    // A3. Non-WebGL accessible readers: public AND museum/light fallback both work cleanly.
    const fb = await chromium.launch({channel:'chrome', headless:true, args:['--disable-webgl', '--disable-background-networking']})
    try {
      const p = await fb.newPage(); await p.goto(server.url + '/public/index.html'); await p.waitForURL(u => u.pathname.endsWith('/Reading.html'))
      assert.equal(await p.locator('main section[id^="ch"] article').count(), 11)
      assert.equal(await p.locator('img').count(), 0)
      const text = await p.evaluate(() => document.body.innerText)
      assert(publicForbidden.every(t => !text.includes(t)))
      ok('public non-WebGL reader shows 11 cleared articles and zero field images (unchanged)')

      const ep = await fb.newPage({viewport:{width:390, height:844}}); await ep.goto(server.url + '/museum/light/index.html'); await ep.waitForURL(u => u.pathname.endsWith('/Reading.html'))
      assert.equal(await ep.locator('section[id^="ch"]').count(), 6)
      assert.equal(await ep.locator('img').count(), 5)
      for (const img of await ep.locator('img').all()) {
        await img.scrollIntoViewIfNeeded()
        await img.evaluate(el => el.decode())
        assert(await img.evaluate(el => el.naturalWidth > 0))
      }
      const et = await ep.evaluate(() => document.body.innerText)
      assert([...personalForbidden].every(t => !et.includes(t)), 'embed Reading.html leaked personal names/tokens')
      assert(await ep.evaluate(() => document.documentElement.scrollWidth <= innerWidth), 'embed Reading.html mobile horizontal overflow')
      ok('museum/light non-WebGL reader renders 6 chapters with 5 accessible WebP photos, zero personal names, no mobile overflow')
    } finally { await fb.close() }

    report.technicalIsolationPass = report.errors.length === 0
    assert(report.technicalIsolationPass)
  } catch (e) { report.errors.push(String(e.stack || e)); throw e }
  finally {
    fs.writeFileSync(path.join(D, 'proof/rights-runtime.json'), JSON.stringify(report, null, 2))
    await server.close()
  }
}
const watchdog = setTimeout(() => { console.error('rights-runtime watchdog timeout'); process.exit(2) }, 200000)
run().then(() => { clearTimeout(watchdog); console.log('Rights runtime PASS'); process.exit(0) }).catch(e => { clearTimeout(watchdog); console.error(e); process.exit(1) })
