const fs = require('fs'), path = require('path')
const pwPath = 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(pwPath), {PNG} = require(pwPath + '/lib/utilsBundle')
const {startServer} = require('./http-server.cjs')

const D = path.resolve(__dirname, '..')
async function waitEntranceAnimations(scope) {
  const stub = scope.locator('.stub')
  if (await stub.count()) await stub.evaluate(async el => { await Promise.all(el.getAnimations().map(a => a.finished.catch(() => {}))) })
}
async function admitWithButton(page, scope = page) {
  await scope.locator('#take').waitFor({state:'visible'})
  await scope.locator('#take').click()
  try { await scope.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:20000}) }
  catch (e) { const state = await scope.evaluate(() => ({loading:document.querySelector('#loading')?.textContent, gate:document.querySelector('#admission')?.innerText.slice(0,180)})).catch(() => null); throw Error(e.message + ' | state=' + JSON.stringify(state)) }
}
function nonBlankPng(buffer, label) {
  const {width, height, data} = PNG.sync.read(buffer)
  let min = 255, max = 0, transparent = 0, sum = 0
  for (let i = 0; i < data.length; i += 16) {
    const v = data[i]
    min = Math.min(min, v); max = Math.max(max, v); sum += v
    if (data[i + 3] < 250) transparent++
  }
  if (width < 1200 || height < 700 || max - min < 30 || transparent > 10) throw Error('Invalid/cleared canvas capture ' + label + ': ' + JSON.stringify({width, height, min, max, transparent}))
  return {width, height, range:max - min, sampledMean:sum / Math.ceil(data.length / 16)}
}

async function captureSix(outName, serverRoot, outputDir) {
  const root = path.resolve(serverRoot || D)
  outName = outName || 'p0-six'
  const out = outputDir ? path.resolve(outputDir) : path.join(root, 'proof', outName)
  fs.mkdirSync(out, {recursive:true})
  const server = await startServer(root)
  const work = path.join(D, 'work', 'capture-six-' + outName.replaceAll(/[^a-zA-Z0-9_-]/g, '_'))
  fs.mkdirSync(work, {recursive:true})
  const ctx = await chromium.launchPersistentContext(path.join(work, 'chrome'), {
    channel:'chrome', headless:true, viewport:{width:1600,height:900}, deviceScaleFactor:1, acceptDownloads:true,
    args:['--disable-background-networking', '--disk-cache-dir=' + path.join(work, 'cache')]
  })
  const errors = [], pureCapture = {}
  const watchdog = setTimeout(() => { console.error('capture-six watchdog timeout'); process.exit(2) }, 180000)
  try {
    const p = ctx.pages()[0]
    p.setDefaultTimeout(30000)
    p.on('pageerror', e => errors.push(e.message))
    p.on('console', m => { if (m.type() === 'error') errors.push(m.text()) })
    p.on('response', r => { if (r.status() >= 400) errors.push('HTTP ' + r.status() + ' ' + r.url()) })
    await p.goto(server.url + '/index.html')
    if (await p.locator('#lift').count()) {
      await p.locator('#lift').waitFor()
      await waitEntranceAnimations(p)
      await p.screenshot({path:path.join(out, 'ticket.png')})
      await admitWithButton(p)
    } else await p.evaluate(() => Promise.race([window.tour.ready, new Promise((_, r) => setTimeout(() => r(Error('tour.ready timeout')), 45000))]))

    // Human-review screenshots use only normal chapter and light controls.
    for (let i = 0; i < 6; i++) {
      await p.locator('#chapter button').nth(i).click()
      await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), i)
      await p.waitForTimeout(220)
      await p.screenshot({path:path.join(out, 'ui-0' + i + '.jpg'), quality:94})
    }
    await p.locator('aside button').filter({hasText:'点亮'}).first().click()
    await p.locator('#end').waitFor({state:'visible', timeout:15000})
    await p.mouse.move(1500, 80)
    await p.waitForTimeout(100)
    await p.screenshot({path:path.join(out, 'ui-05-lit.jpg'), quality:94})

    // Pure WebGL pixel comparison uses the project's existing fixed-shot API and reads in the same JS task.
    const shots = [['entry', 'canvas-00.png'], ['master', 'canvas-01.png'], ['hands', 'canvas-02.png'], ['form', 'canvas-03.png'], ['archive', 'canvas-04.png'], ['dark', 'canvas-05.png'], ['lit', 'canvas-05-lit.png']]
    for (const [key, filename] of shots) {
      const b64 = await p.evaluate(async k => { await window.tour.shot(k); return document.querySelector('#hallView').toDataURL('image/png').split(',')[1] }, key)
      const buf = Buffer.from(b64, 'base64')
      pureCapture[filename] = nonBlankPng(buf, filename)
      fs.writeFileSync(path.join(out, filename), buf)
    }
    if (errors.length) throw Error(errors.join('\n'))
    fs.writeFileSync(path.join(out, 'capture.json'), JSON.stringify({ok:true, viewport:[1600,900], root, uiMethod:'normal #chapter and light controls; full-page compositor screenshots', purePixelMethod:'existing tour.shot() immediately followed by toDataURL in one task; non-blank checked', pureCapture, errors}, null, 2))
    console.log('Valid non-blank six captures saved to', out)
  } finally { clearTimeout(watchdog); await Promise.race([ctx.close(), new Promise(r => setTimeout(r, 10000))]).catch(() => {}); await server.close() }
}
if (require.main === module) captureSix(process.argv[2], process.argv[3], process.argv[4]).then(() => process.exit(0)).catch(e => {console.error(e); process.exit(1)})
module.exports = {captureSix, admitWithButton}
