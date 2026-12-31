const fs = require('fs'), path = require('path'), assert = require('node:assert/strict')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {startServer} = require(path.resolve(__dirname, 'http-server.cjs'))

const D = path.resolve(__dirname, '..')
const overlap = (a, b) => Math.max(0, Math.min(a.right, b.right) - Math.max(a.left, b.left)) * Math.max(0, Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top))
const alphaOf = bg => { const m = bg.match(/rgba?\([^,]+,[^,]+,[^,]+(?:,([^)]+))?\)/); return m && m[1] !== undefined ? parseFloat(m[1]) : 1 }

async function checkIntro(scope, label) {
  const m = await scope.evaluate(() => {
    const el = document.getElementById('intro')
    if (!el) return null
    const r = el.getBoundingClientRect(), aside = document.querySelector('#ui aside')?.getBoundingClientRect(), footer = document.querySelector('#ui footer')?.getBoundingClientRect()
    const toObj = x => x ? {left:x.left, top:x.top, right:x.right, bottom:x.bottom, width:x.width, height:x.height} : null
    return {intro:toObj(r), aside:toObj(aside), footer:toObj(footer), bg:getComputedStyle(el).backgroundColor, pe:getComputedStyle(el).pointerEvents}
  })
  assert(m, label + ': #intro missing on chapter 00')
  assert(alphaOf(m.bg) >= .85, label + ': #intro placard background not opaque enough: ' + m.bg)
  assert.equal(m.pe, 'none', label + ': #intro must not block pointer gestures')
  if (m.aside) assert.equal(overlap(m.intro, m.aside), 0, label + ': #intro overlaps aside controls')
  if (m.footer) assert.equal(overlap(m.intro, m.footer), 0, label + ': #intro overlaps footer navigation')
  assert(m.intro.left >= -1 && m.intro.right <= m.intro.width + 1200 + 100, label + ': intro sanity')
  return m
}

;(async () => {
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const report = {checks:[], errors:[]}
  try {
    const b = await browser.newContext({viewport:{width:1280,height:720}, reducedMotion:'no-preference'})
    const p = await b.newPage(); p.setDefaultTimeout(35000)
    p.on('pageerror', e => report.errors.push(e.message))
    await p.goto(server.url + '/museum/VISITOR.html')
    await p.locator('#enter:not([disabled])').waitFor({timeout:30000})
    await p.locator('#enter').click()
    await p.getByText('选择访问方式').waitFor()
    await p.locator('[data-go="hall"]').click()
    await p.locator('#door').waitFor({state:'visible'})

    // GA ticket accessible alternative entry (.omit) issues GA credential without peel.
    await p.locator('#collection').click()
    await p.locator('#lift').waitFor({state:'visible'})
    assert.equal((await p.locator('.omit').innerText()).trim(), '无障碍入场')
    await p.locator('.omit').click()
    await p.locator('#search').waitFor({state:'visible', timeout:20000})
    assert.equal(await p.locator('#passes, #lift').count(), 0)
    report.checks.push('GA ticket accessible .omit entry is labeled 无障碍入场 and admits on fresh session without preloading guide.js')

    // Enter special via shared map, assert AL .omit label, peel normally, then return hall.
    await p.locator('#map').click()
    await p.locator('#museum-map').waitFor()
    await p.locator('.map-destination[data-go="entry"]').click()
    await p.locator('#showroom').waitFor({state:'attached'})
    await p.waitForFunction(() => document.getElementById('showroom')?.src.includes('/light/index.html?'))
    const hf = await (await p.locator('#showroom').elementHandle()).contentFrame()
    await hf.locator('#lift').waitFor({state:'visible'})
    assert.equal((await hf.locator('.omit').innerText()).trim(), '无障碍入场')
    await hf.locator('#take').click()
    await hf.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
    await hf.waitForFunction(() => document.getElementById('admission')?.hidden)

    // 00 placard inside museum iframe at 1280x720 (iframe height 664px).
    const mInfo = await checkIntro(hf, 'museum-00-1280')
    await p.screenshot({path:path.join(D, 'proof/ui-polish-00-placard-museum.png')})
    report.checks.push('00 intro placard in museum iframe opaque, non-blocking, clear of controls')

    await p.locator('#map').click()
    await p.locator('#museum-map').waitFor({timeout:15000})
    await p.locator('#showroom').waitFor({state:'detached', timeout:15000})
    assert.equal(await p.locator('#lift').count(), 0)
    report.checks.push('Persistent museum host map button unmounts embedded exhibition to shared map without ticket')
    await p.locator('.map-destination[data-go="hall"]').click()
    await p.locator('#door').waitFor({state:'visible', timeout:15000})
    assert.equal(await p.locator('#lift').count(), 0)
    report.checks.push('Map hall destination returns to museum hall with no ticket')
    await p.locator('#visit').click()
    await p.locator('#passes figure').first().waitFor()

    for (const vp of [{width:1280,height:720}, {width:1024,height:768}, {width:1440,height:900}]) {
      await p.setViewportSize(vp)
      await p.waitForTimeout(250)
      await p.locator('#visit').click().catch(() => {})
      if (!(await p.locator('#passes figure').count())) { await p.locator('#visit').click(); await p.locator('#passes figure').first().waitFor() }
      const layout = await p.evaluate(async () => {
        const mv = document.querySelector('.myvisit'), figs = [...document.querySelectorAll('#passes figure')]
        const r = e => { const x = e.getBoundingClientRect(); return {left:x.left, right:x.right, top:x.top, bottom:x.bottom, width:x.width, height:x.height} }
        const before = figs.map(r), mvRect = r(mv)
        figs.at(-1).scrollIntoView({block:'nearest'})
        await new Promise(r => setTimeout(r, 60))
        const after = figs.map(r)
        return {count:figs.length, before, after, mv:mvRect, mvOverflowY:mv.scrollHeight - mv.clientHeight}
      })
      assert.equal(layout.count, 2, 'MY VISIT should hold 2 credentials at ' + JSON.stringify(vp))
      assert.equal(overlap(layout.after[0], layout.after[1]), 0, 'passes overlap at ' + JSON.stringify(vp))
      for (const f of layout.after) {
        assert(f.left >= layout.mv.left - 1 && f.right <= layout.mv.right + 1, 'pass outside drawer horizontally at ' + JSON.stringify(vp) + ' ' + JSON.stringify({f, mv:layout.mv}))
      }
      await p.screenshot({path:path.join(D, `proof/ui-polish-myvisit-${vp.width}x${vp.height}.png`)})
      report.checks.push(`MY VISIT 2 passes non-overlapping and horizontally inside drawer at ${vp.width}x${vp.height}`)
    }
    await b.close()

    // Fresh Visitor session entering permanent collection FIRST (guide.js never preloaded) via real drag peel.
    const fc = await browser.newContext({viewport:{width:1280,height:720}, reducedMotion:'no-preference'})
    const fp = await fc.newPage(); fp.setDefaultTimeout(35000)
    fp.on('pageerror', e => report.errors.push('fresh-GA-peel:' + e.message))
    await fp.goto(server.url + '/museum/VISITOR.html')
    await fp.locator('#enter:not([disabled])').waitFor({timeout:30000})
    await fp.locator('#enter').click()
    await fp.getByText('选择访问方式').waitFor()
    await fp.locator('[data-go="hall"]').click()
    await fp.locator('#door').waitFor({state:'visible'})
    await fp.locator('#collection').click()
    await fp.locator('#lift').waitFor({state:'visible'})
    const gr = await fp.locator('#lift').boundingBox(), gx = gr.x + gr.width * .5, gy = gr.y + gr.height * .86
    await fp.mouse.move(gx, gy); await fp.mouse.down()
    for (let i = 1; i <= 14; i++) { await fp.mouse.move(gx, gy - gr.height * .86 * i / 14); await fp.waitForTimeout(20) }
    await fp.mouse.up()
    await fp.locator('#search').waitFor({state:'visible', timeout:20000})
    report.checks.push('Fresh session clicking 馆藏 first then dragging GA sticker open lands on collection rooms without gallery load error')
    await fc.close()

    // Standalone and mobile 00 placard checks.
    const s = await browser.newContext({viewport:{width:1440,height:900}})
    const sp = await s.newPage(); sp.setDefaultTimeout(35000)
    await sp.goto(server.url + '/index.html')
    await sp.locator('#take').waitFor()
    await sp.locator('#take').click()
    await sp.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
    await checkIntro(sp, 'standalone-00-1440')
    await sp.screenshot({path:path.join(D, 'proof/ui-polish-00-placard-standalone.png')})
    await s.close()

    const mc = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true})
    const mp = await mc.newPage(); mp.setDefaultTimeout(35000)
    await mp.goto(server.url + '/index.html')
    await mp.locator('.omit').waitFor()
    await mp.locator('.omit').tap()
    await mp.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})
    await checkIntro(mp, 'mobile-00-390')
    assert(await mp.evaluate(() => document.documentElement.scrollWidth <= innerWidth + 1), 'mobile horizontal overflow')
    await mp.screenshot({path:path.join(D, 'proof/ui-polish-00-placard-mobile.png')})
    report.checks.push('00 placard on mobile 390x844 clear of controls with no horizontal overflow')
    await mc.close()

    assert.deepEqual(report.errors, [])
    report.result = 'PASS'
    fs.writeFileSync(path.join(D, 'proof/ui-polish.json'), JSON.stringify(report, null, 2))
    console.log('UI POLISH VERIFICATION PASS', report.checks.length, 'checks')
  } catch (e) {
    report.result = 'FAIL'; report.failure = String(e.stack || e)
    fs.writeFileSync(path.join(D, 'proof/ui-polish.json'), JSON.stringify(report, null, 2))
    throw e
  } finally {
    await Promise.race([browser.close(), new Promise(r => setTimeout(r, 10000))]).catch(() => {})
    await server.close()
  }
})().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1) })
