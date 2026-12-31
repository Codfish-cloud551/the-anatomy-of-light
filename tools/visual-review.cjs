const fs = require('fs'), path = require('path'), assert = require('assert/strict')
const pwPath = 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(pwPath), {PNG} = require(pwPath + '/lib/utilsBundle')
const {startServer} = require('./http-server.cjs')
const D = path.resolve(__dirname, '..'), out = path.join(D, 'proof/visual-review')
fs.mkdirSync(out, {recursive:true})

async function settledTicket(scope) {
  await scope.locator('#lift').waitFor()
  await scope.locator('.stub').evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))) })
}
async function dragPeel(page, scope) {
  await settledTicket(scope)
  const r = await scope.locator('#lift').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * .86
  await page.mouse.move(x, y); await page.mouse.down(); await page.mouse.move(x, y - r.height * .86, {steps:14}); await page.mouse.up()
  await scope.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:35000})
}
async function touchPeel(page, scope) {
  await settledTicket(scope)
  const r = await scope.locator('#lift').boundingBox(), x = r.x + r.width / 2, y = r.y + r.height * .86
  const cdp = await page.context().newCDPSession(page)
  for (let i = 0; i <= 12; i++) { await cdp.send('Input.dispatchTouchEvent', {type:i ? 'touchMove' : 'touchStart', touchPoints:[{x, y:y - r.height * .86 * i / 12}]}); await page.waitForTimeout(20) }
  await cdp.send('Input.dispatchTouchEvent', {type:'touchEnd', touchPoints:[]})
  await scope.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:35000})
}
async function go(page, i, frame) {
  const s = frame || page
  await s.locator('#chapter button').nth(i).click()
  await s.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i)
  await page.waitForTimeout(180)
}
async function esc(page) { await page.keyboard.press('Escape'); await page.waitForTimeout(100) }
function overlapArea(a, b) {
  return Math.max(0, Math.min(a.x + a.width, b.x + b.width) - Math.max(a.x, b.x)) * Math.max(0, Math.min(a.y + a.height, b.y + b.height) - Math.max(a.y, b.y))
}

async function run() {
  const server = await startServer(D)
  const work = path.join(D, 'work/visual-review')
  fs.mkdirSync(work, {recursive:true})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking', '--disk-cache-dir=' + path.join(work, 'cache')]})
  const report = {checks:[], errors:[], images:[], rawRequests:[], mobile:{}, public:{}}
  const check = (name, ok) => { assert(ok, name); report.checks.push(name); console.log('VISUAL PASS', name) }
  const snap = async (page, name) => { const p = path.join(out, name + '.jpg'); await page.screenshot({path:p, quality:94}); report.images.push(name + '.jpg') }
  try {
    const ctx = await browser.newContext({viewport:{width:1440,height:900}, acceptDownloads:true})
    const p = await ctx.newPage(); p.setDefaultTimeout(35000)
    p.on('pageerror', e => report.errors.push(e.message)); p.on('console', m => { if (m.type()==='error') report.errors.push(m.text()) })
    p.on('request', r => { if (/\/field\/0\d\.jpg/.test(r.url())) report.rawRequests.push(r.url()) })
    await p.goto(server.url + '/index.html')
    await settledTicket(p); await p.screenshot({path:path.join(out, 'al-ticket-settled.png')})
    await dragPeel(p, p)

    await go(p, 1); await p.locator('[data-pin="core"]').click(); await p.locator('dialog[open]').waitFor(); await snap(p, '01-core-research-label'); await esc(p)

    await go(p, 2); await snap(p, '02-screening-room')
    await p.mouse.move(780, 430); await p.mouse.down(); await p.mouse.move(1050, 430, {steps:14}); await p.mouse.up(); await p.waitForTimeout(150); await snap(p, '02-left-acoustic-panels')
    await p.mouse.move(820, 430); await p.mouse.down(); await p.mouse.move(410, 430, {steps:16}); await p.mouse.up(); await p.waitForTimeout(150); await snap(p, '02-right-acoustic-panels')
    await p.evaluate(() => window.tour.shot('hands')); await p.waitForTimeout(150)
    await p.locator('aside button').first().click(); await p.locator('dialog[data-kind="time"][open]').waitFor()
    await p.locator('.pair button').last().click(); const t2 = await p.locator('.telling').innerText(); await p.locator('.pair button').first().click(); const t1 = await p.locator('.telling').innerText()
    check('time comparison two scopes produce distinct explanatory text', t1 !== t2 && t1.includes('完整制作'))
    check('time comparison keeps explicit dual-screen note and has no fake video tag inside time dialog', await p.locator('.screen-status').count() === 1 && await p.locator('dialog[open] video').count() === 0)
    await snap(p, '02-time-research-interface')
    await p.locator('.screen-status').evaluate(el => el.scrollIntoView({block:'center'})); await p.waitForTimeout(100); await snap(p, '02-time-future-screen-slots')
    await p.locator('.work .textlink').click(); await p.locator('dialog[data-kind="voice"][open]').waitFor()
    await p.locator('.theme-list button').nth(1).click(); await snap(p, '02-oral-history-themes')
    await p.locator('.theme-list button').nth(2).click(); check('oral history states unreviewed audio limit', (await p.locator('.essay .telling').innerText()).includes('未回听'))
    await esc(p); await esc(p)
    await p.locator('aside button').filter({hasText:'比较案例'}).click(); await p.locator('dialog[data-kind="C02"][open]').waitFor()
    check('C02 is explicitly labelled as non-lantern evidence', (await p.locator('#page').innerText()).includes('不属于灯彩工艺证据'))
    await snap(p, '02-comparative-case-C02'); await esc(p)

    await go(p, 3)
    await p.locator('aside button').filter({hasText:'B 覆纸'}).click(); await p.locator('aside button').filter({hasText:'细节'}).click(); await p.waitForTimeout(150)
    await snap(p, '03-paper-and-bamboo-detail')
    await p.locator('aside button').filter({hasText:'实物图录'}).click(); await p.locator('dialog[data-kind="album"][open]').waitFor()
    const beforeRaw = report.rawRequests.length
    await p.locator('#viewOriginal').click(); await p.waitForFunction(() => document.querySelector('.plate img')?.getAttribute('src')?.includes('field/'))
    check('explicit original-file action loads an unmodified source JPEG', report.rawRequests.length > beforeRaw)
    await snap(p, '03-original-registered-photo')
    await esc(p)

    await go(p, 4); await snap(p, '04-field-entrance-installation')
    // Walk forward through real wheel input to reveal more of the exhibition installations.
    await p.mouse.move(800, 390)
    for (let i = 0; i < 3; i++) { await p.mouse.wheel(0, 90); await p.waitForTimeout(80) }
    await p.waitForTimeout(450)
    check('walking with real wheel input stays inside chapter 04 for interior view', (await p.locator('#current').innerText()).startsWith('04'))
    await snap(p, '04-field-walked-installations')
    await go(p, 4)
    await p.locator('aside button').first().click(); await p.locator('dialog[data-kind="field"][open]').waitFor()
    const photoUrls = []
    for (let i = 0; i < 5; i++) { if (i) await p.locator(`[data-photo="${i}"]`).click(); photoUrls.push(await p.locator('.plate img').getAttribute('src')) }
    check('five photo plates use five distinct lightweight display derivatives initially', new Set(photoUrls).size === 5 && photoUrls.every(u => u.startsWith('data:image/webp')))
    await p.locator('[data-photo="0"]').click(); await snap(p, '04-photo-folio-contact-strip')
    await esc(p)
    await p.locator('aside button').filter({hasText:'谁在支撑'}).click(); await p.locator('dialog[data-kind="network"][open]').waitFor()
    const boxes = await p.locator('.spine button').evaluateAll(els => els.map(e => { const r = e.getBoundingClientRect(); return {x:r.x,y:r.y,width:r.width,height:r.height} }))
    let overlaps = 0; for (let i=0;i<boxes.length;i++) for (let j=i+1;j<boxes.length;j++) if (overlapArea(boxes[i],boxes[j]) > 0) overlaps++
    check('desktop relationship map nodes do not overlap', overlaps === 0)
    await p.locator('.spine button').nth(4).click(); await snap(p, '04-research-network-layout'); await esc(p)
    await ctx.close()

    // Public standalone: only rights-cleared plates and records.
    const pc = await browser.newContext({viewport:{width:1440,height:900}})
    const pp = await pc.newPage(); pp.setDefaultTimeout(35000)
    pp.on('pageerror', e => report.errors.push('public:' + e.message))
    const publicPrivateRequests = []
    pp.on('request', r => { if (/\/field\/|fieldThumbs/.test(r.url())) publicPrivateRequests.push(r.url()) })
    await pp.goto(server.url + '/public/index.html'); await dragPeel(pp, pp)
    await go(pp, 2); await pp.locator('aside button').first().click(); await pp.locator('dialog[data-kind="labor"][open]').waitFor(); await snap(pp, 'public-02-research-label'); await esc(pp)
    await go(pp, 4); await snap(pp, 'public-04-typographic-plates')
    await pp.locator('aside button').first().click(); await pp.locator('dialog[data-kind="network"][open]').waitFor(); await snap(pp, 'public-04-network'); await esc(pp)
    check('public standalone never requests field images or internal thumb bundle', publicPrivateRequests.length === 0)
    const pubText = await pp.evaluate(() => document.body.innerText)
    check('public DOM contains no field-restricted names or location', !['匿名受访者', '匿名地点', '[date withheld]', '光的生产现场', '被隐藏的结构'].some(s => pubText.includes(s)))
    report.public = {privateRequests:publicPrivateRequests.length}
    await pc.close()

    // Mobile portrait: no letterbox bars, touch ticket, non-overlapping pins and readable folio.
    const mc = await browser.newContext({viewport:{width:390,height:844}, isMobile:true, hasTouch:true, deviceScaleFactor:1})
    const mp = await mc.newPage(); mp.setDefaultTimeout(35000)
    mp.on('pageerror', e => report.errors.push('mobile:' + e.message))
    await mp.goto(server.url + '/index.html'); await touchPeel(mp, mp)
    await go(mp, 1); await mp.waitForTimeout(250)
    const mobileInfo = await mp.evaluate(() => ({portrait:document.body.classList.contains('portrait-render'), canvasHeight:document.querySelector('#hallView').getBoundingClientRect().height, pins:[...document.querySelectorAll('#pins button:not([hidden])')].map(e=>{const r=e.getBoundingClientRect();return {x:r.x,y:r.y,width:r.width,height:r.height}}), overflow:document.documentElement.scrollWidth>innerWidth+1}))
    report.mobile = mobileInfo
    check('mobile portrait renders full viewport without letterbox bars', mobileInfo.portrait && mobileInfo.canvasHeight >= 800)
    check('mobile main hall shows four non-overlapping pins without horizontal overflow', mobileInfo.pins.length === 4 && !mobileInfo.overflow)
    let pinOverlap = 0; for (let i=0;i<mobileInfo.pins.length;i++) for (let j=i+1;j<mobileInfo.pins.length;j++) if (overlapArea(mobileInfo.pins[i], mobileInfo.pins[j]) > 0) pinOverlap++
    check('mobile pin hit areas do not overlap', pinOverlap === 0)
    await snap(mp, 'mobile-portrait-main-no-bars')
    const mobilePng = PNG.sync.read(await mp.screenshot({type:'png'})), vals = []
    for (let y=100;y<235;y+=2) for (let x=20;x<370;x+=2) vals.push(mobilePng.data[(y*mobilePng.width+x)*4])
    const mean = vals.reduce((a,b)=>a+b,0)/vals.length, std = Math.sqrt(vals.reduce((a,b)=>a+(b-mean)**2,0)/vals.length)
    check('mobile upper scene band contains real architecture pixels, not a solid letterbox bar', std > 4)
    await go(mp, 2); await mp.locator('aside button').first().tap(); await mp.locator('dialog[data-kind="time"][open]').waitFor(); await snap(mp, 'mobile-time-reader')
    await esc(mp); await go(mp, 4); await snap(mp, 'mobile-portrait-hands-to-04'); await go(mp, 4)
    await mp.locator('aside button').first().tap(); await mp.locator('dialog[data-kind="field"][open]').waitFor(); await mp.locator('.plate img').evaluate(img => img.decode()); await snap(mp, 'mobile-field-folio')
    check('mobile folio fits viewport without horizontal overflow', await mp.evaluate(() => document.querySelector('#page').scrollWidth <= document.querySelector('#page').clientWidth + 1))
    await mc.close()

    check('all visual review runs have zero browser/page errors', report.errors.length === 0)
    report.result = 'PASS'
  } catch (e) {
    report.result = 'FAIL'; report.failure = String(e.stack || e); throw e
  } finally {
    fs.writeFileSync(path.join(out, 'visual-review.json'), JSON.stringify(report, null, 2))
    await browser.close(); await server.close()
  }
}
run().then(() => console.log('Visual review checks PASS')).catch(e => {console.error(e); process.exit(1)})
