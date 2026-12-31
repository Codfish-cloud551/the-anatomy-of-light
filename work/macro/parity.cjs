// Only standalone vs museum, historic deviations logged separately.
const fs = require('fs'), path = require('path'), assert = require('assert/strict')
const pwPath = 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(pwPath), {PNG} = require(pwPath + '/lib/utilsBundle')
const {startServer} = require('../../tools/http-server.cjs')

const D = process.cwd()
const out = path.join(D, 'work/macro/parity')
fs.mkdirSync(out, {recursive:true})
const G_DIR = path.join(D, 'baseline-proof/selected-golden')
const G = JSON.parse(fs.readFileSync(path.join(G_DIR, 'GOLDEN-MANIFEST.json'), 'utf8'))

const report = {checks:[], golden:[], embedCompare:[], errors:[], result:'FAIL'}
const check = (name, ok, detail) => {
  if (!ok) throw new Error('ASSERT FAILED: ' + name + (detail ? ' | ' + JSON.stringify(detail) : ''))
  report.checks.push(name)
  console.log('SELECTED PASS', name, detail !== undefined ? JSON.stringify(detail) : '')
}

function pngOf(buf) { return PNG.sync.read(Buffer.isBuffer(buf) ? buf : Buffer.from(buf)) }
function regionMAD(a, b, box) {
  assert.equal(a.width, b.width); assert.equal(a.height, b.height)
  const x0 = box ? box.x : 0, y0 = box ? box.y : 0, x1 = box ? box.x + box.width : a.width, y1 = box ? box.y + box.height : a.height
  let sum = 0, n = 0
  for (let y = y0; y < y1; y++) {
    let idx = (y * a.width + x0) * 4
    for (let x = x0; x < x1; x++, idx += 4) {
      sum += Math.abs(a.data[idx] - b.data[idx]) + Math.abs(a.data[idx + 1] - b.data[idx + 1]) + Math.abs(a.data[idx + 2] - b.data[idx + 2])
      n += 3
    }
  }
  return sum / n
}
const SCENE_BOX = {x:120, y:100, width:1200, height:620}
const IFRAME_BOXES = [{name:'centerRight', x:480, y:80, width:920, height:620}, {name:'leftUpper', x:80, y:80, width:380, height:310}]

async function admitPeel(page, scope = page) {
  await scope.locator('#lift').waitFor({state:'visible', timeout:25000})
  await scope.locator('.stub').evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))) }).catch(() => {})
  const r = await scope.locator('#lift').boundingBox()
  const x = r.x + r.width * .5, y = r.y + r.height * .86
  await page.mouse.move(x, y); await page.mouse.down()
  for (let i = 1; i <= 14; i++) await page.mouse.move(x, y - r.height * .86 * i / 14)
  await page.mouse.up()
  await scope.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted === true, null, {timeout:35000})
  await scope.waitForFunction(() => { const el = document.getElementById('admission'); return !el || el.hidden }, null, {timeout:10000})
}

async function doRealLight(page, scope) {
  await scope.evaluate(() => window.tour.shot('dark'))
  await page.waitForTimeout(200)
  await scope.evaluate(() => {
    const b = [...document.querySelectorAll('aside button, button')].find(x => /点亮一盏灯/.test(x.textContent))
    if (b) b.click()
  })
  await page.waitForTimeout(6000)
}

async function shotAtFullScale(page, scope, key) {
  await scope.evaluate(() => window.tour.setScale(1))
  await scope.evaluate(k => window.tour.shot(k), key)
  if (key === 'hands') await scope.evaluate(async () => { if (window.__handsFilm) await window.__handsFilm.action('seek', 8.4) })
  await scope.evaluate(() => window.tour.setScale(1))
  await page.waitForTimeout(200)
  return scope.locator('#hallView').screenshot()
}

async function main() {
  const server = await startServer(D, {cache:'no-store'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  try {
    for (const [f, meta] of Object.entries(G.files)) {
      const fsHash = require('crypto').createHash('sha256').update(fs.readFileSync(path.join(G_DIR, f))).digest('hex')
      check('golden reference untouched: ' + f, fsHash === meta.sha256)
    }

    // 1. Standalone root index.html vs goldens
    const stBufs = {}
    {
      const ctx = await browser.newContext({viewport:{width:1440, height:900}, deviceScaleFactor:1})
      const p = await ctx.newPage(); p.setDefaultTimeout(60000)
      p.on('pageerror', e => report.errors.push('standalone pageerror: ' + e.message))
      p.on('console', m => { if (m.type() === 'error') report.errors.push('standalone console: ' + m.text().slice(0, 200)) })
      await p.goto(server.url + '/index.html', {waitUntil:'domcontentloaded'})
      await admitPeel(p, p)
      check('standalone chapter 00 after real AL peel, six chapter buttons present', await p.evaluate(() => document.getElementById('current').textContent.startsWith('00') && document.querySelectorAll('#chapter button').length === 6))

      for (const key of ['entry', 'torch', 'master', 'hands', 'form', 'b', 'glow', 'archive']) {
        const buf = await shotAtFullScale(p, p, key)
        fs.writeFileSync(path.join(out, `standalone_${key}.png`), buf)
        const mad = regionMAD(pngOf(buf), pngOf(fs.readFileSync(path.join(G_DIR, `golden_${key}.png`))))
        report.golden.push({view:key, scope:'full', mad:+mad.toFixed(4)})
      }
      stBufs.dark = await shotAtFullScale(p, p, 'dark')
      stBufs.lit = await shotAtFullScale(p, p, 'lit')
      await doRealLight(p, p)
      stBufs.real05 = await p.locator('#hallView').screenshot()
      fs.writeFileSync(path.join(out, 'standalone_dark.png'), stBufs.dark)
      fs.writeFileSync(path.join(out, 'standalone_lit.png'), stBufs.lit)
      fs.writeFileSync(path.join(out, 'standalone_real05.png'), stBufs.real05)
      for (const key of ['dark', 'lit', 'real05']) {
        const mad = regionMAD(pngOf(stBufs[key]), pngOf(fs.readFileSync(path.join(G_DIR, `golden_${key}.png`))), SCENE_BOX)
        report.golden.push({view:key, scope:'scene3D (HUD excluded)', mad:+mad.toFixed(4)})
      }

      // 2. Mother museum Visitor flow -> iframe -> pixel parity with standalone + real photos
      const mctx = await browser.newContext({viewport:{width:1440, height:900}, deviceScaleFactor:1})
      const mp = await mctx.newPage(); mp.setDefaultTimeout(60000)
      const iframeHttpErrors = [], rawFieldRequests = []
      mp.on('pageerror', e => report.errors.push('museum host pageerror: ' + e.message))
      mp.on('response', r => { if (r.status() >= 400 && r.url().includes('/museum/')) iframeHttpErrors.push(`${r.status()} ${r.url()}`) })
      mp.on('request', r => { if (/\/field\/[^/?]+\.jpe?g(\?|$)/i.test(r.url())) rawFieldRequests.push(r.url()) })

      await mp.goto(server.url + '/museum/VISITOR.html')
      await mp.locator('#enter:not([disabled])').waitFor({timeout:30000})
      await mp.locator('#enter').click()
      await mp.getByText('选择访问方式').waitFor({timeout:15000})
      await mp.locator('[data-go="hall"]').click()
      await mp.locator('#door').waitFor({state:'visible', timeout:20000})
      check('museum hall before special has no AL ticket and no iframe', await mp.locator('#lift').count() === 0 && await mp.locator('#showroom').count() === 0)
      await mp.locator('#door').click()
      await mp.locator('#showroom').waitFor({state:'attached', timeout:20000})
      await mp.waitForFunction(() => { const f = document.getElementById('showroom'); return f && f.src.includes('/light/index.html?') }, null, {timeout:20000})
      const handle = await mp.locator('#showroom').elementHandle()
      const f = await handle.contentFrame()
      await f.locator('#lift').waitFor({state:'visible', timeout:30000})
      check('entering special from museum triggers red AL ticket inside iframe', await f.locator('.stub').count() === 1 && !(await f.evaluate(() => window.tour.admissionStatus().admitted)))
      await admitPeel(mp, f)
      check('after AL peel inside iframe chapter 00 shown without re-ticket', await f.evaluate(() => document.getElementById('current').textContent.startsWith('00') && document.querySelectorAll('#lift').length === 0))

      const embedBuild = await f.evaluate(() => document.querySelector('meta[name="al-build"]').content)
      const diskEmbedBuild = fs.readFileSync(path.join(D, 'museum/light/index.html'), 'utf8').match(/name="al-build" content="([^"]+)"/)[1]
      check('iframe runs current formal museum/light build (no stale embed)', embedBuild === diskEmbedBuild, {embedBuild})
      // Compensate host top bar (44px) during pixel-comparison test so iframe canvas is exact 1440x900 like standalone.
      const box0 = await f.locator('#hallView').boundingBox()
      await mp.setViewportSize({width:1440, height:Math.round(900 + (900 - box0.height))})
      await mp.waitForTimeout(300)
      const box1 = await f.locator('#hallView').boundingBox()
      check('test harness normalized iframe canvas to exact 1440x900 for pixel parity check', Math.round(box1.width) === 1440 && Math.round(box1.height) === 900, {box1})

      for (const [key, stKey] of [['entry','entry'],['torch','torch'],['master','master'],['hands','hands'],['form','form'],['b','b'],['archive','archive'],['dark','dark'],['lit','lit']]) {
        const buf = await shotAtFullScale(mp, f, key)
        fs.writeFileSync(path.join(out, `iframe_${key}.png`), buf)
        const stStandalone = key === 'dark' || key === 'lit' ? stBufs[stKey] : fs.readFileSync(path.join(out, `standalone_${key}.png`))
        const mads = IFRAME_BOXES.map(bx => ({box:bx.name, mad:+regionMAD(pngOf(buf), pngOf(stStandalone), bx).toFixed(4)}))
        report.embedCompare.push({view:key, mads})
        check(`museum iframe matches standalone pure 3D pixels [${key}] MAD < 0.5 on all clean regions`, mads.every(m => m.mad < 0.5), mads)
      }
      await doRealLight(mp, f)
      const realIframeBuf = await f.locator('#hallView').screenshot()
      fs.writeFileSync(path.join(out, 'iframe_real05.png'), realIframeBuf)
      const realMads = IFRAME_BOXES.map(bx => ({box:bx.name, mad:+regionMAD(pngOf(realIframeBuf), pngOf(stBufs.real05), bx).toFixed(4)}))
      report.embedCompare.push({view:'real05', mads:realMads})
      check('museum iframe real-click lotus light matches standalone real05 pure 3D pixels MAD < 0.5', realMads.every(m => m.mad < 0.5), realMads)

      // Verify 04 real photos rendered on 3D frames inside iframe & folio works
      await shotAtFullScale(mp, f, 'archive')
      await f.waitForFunction(() => {
        let total = 0, lit = 0
        window.__sceneHandle.scene.traverse(o => { if (o.isMesh && o.userData.fieldFrame !== undefined) { total++; if (o.userData.hasPhoto && o.visible && o.material && o.material.map) lit++ } })
        return total >= 5 && lit === total
      }, null, {timeout:25000})
      const photoStats = await f.evaluate(() => {
        let total = 0, lit = 0
        window.__sceneHandle.scene.traverse(o => { if (o.isMesh && o.userData.fieldFrame !== undefined) { total++; if (o.userData.hasPhoto && o.visible) lit++ } })
        return {total, lit}
      })
      check('04 real field photos visible on 3D exhibition frames inside museum iframe', photoStats.lit === photoStats.total && photoStats.total >= 5, photoStats)
      await f.locator('aside button').filter({hasText:'田野档案'}).first().click()
      await f.locator('dialog[data-kind="field"][open]').waitFor()
      await f.locator('.plate img').evaluate(img => img.decode())
      check('04 field photo folio opens with WebP derivative image inside iframe', await f.locator('.plate img').evaluate(img => img.naturalWidth > 0 && (img.src.startsWith('data:image/webp') || img.src.includes('field-web/'))))
      await f.locator('#dismiss').click(); await f.waitForTimeout(200); await mp.locator('body').click({position:{x:20,y:20}}).catch(()=>{})

      check('museum iframe made zero raw field JPEG requests and zero museum HTTP errors', rawFieldRequests.length === 0 && iframeHttpErrors.length === 0, {rawFieldRequests:rawFieldRequests.length, iframeHttpErrors})

      // Return to museum hall and re-enter -> fresh AL ticket, same build & 05 lit
      await chapterJump(f, 5)
      await f.locator('aside button').filter({hasText:'点亮'}).first().click()
      await f.locator('#end').waitFor({state:'visible', timeout:20000})
      await f.locator('#hall').click()
      await mp.locator('#door').waitFor({state:'visible', timeout:15000})
      await mp.locator('#showroom').waitFor({state:'detached'})
      check('returning to museum hall unmounts iframe with no ticket', await mp.locator('#lift').count() === 0)
      await mp.locator('#door').click()
      await mp.locator('#showroom').waitFor({state:'attached', timeout:20000})
      const handle2 = await mp.locator('#showroom').elementHandle()
      const f2 = await handle2.contentFrame()
      await f2.locator('#lift').waitFor({state:'visible', timeout:30000})
      const embedBuild2 = await f2.evaluate(() => document.querySelector('meta[name="al-build"]').content)
      check('re-entering museum special triggers fresh AL ticket and same current build', !(await f2.evaluate(() => window.tour.admissionStatus().admitted)) && embedBuild2 === diskEmbedBuild)

      await ctx.close(); await mctx.close()
    }
    check('all browser runs completed with zero page or console errors', report.errors.length === 0, report.errors.slice(0, 3))
    report.result = 'PASS'
  } finally {
    fs.writeFileSync(path.join(out, 'embed-parity.json'), JSON.stringify(report, null, 2), 'utf8')
    await browser.close()
    await server.close()
  }
}
async function pageOrScopeShot(p) { return p.screenshot() }
async function chapterJump(f, i) {
  await f.locator('#chapter button').nth(i).click()
  await f.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i, {timeout:30000})
}
const wd = setTimeout(() => { console.error('embed-parity watchdog'); process.exit(2) }, 300000)
main().then(() => { clearTimeout(wd); console.log('embed-parity PASS'); process.exit(0) }).catch(e => { clearTimeout(wd); console.error(e); process.exit(1) })