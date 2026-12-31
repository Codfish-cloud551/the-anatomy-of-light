const fs = require('fs')
const path = require('path')
const { chromium } = require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const { startServer } = require('./http-server.cjs')

const root = path.resolve(__dirname, '..', 'work', 'phase07-v001')
const out = path.join(root, 'proof', 'phase07-baseline-v001')
fs.mkdirSync(out, { recursive: true })

async function currentFrame(page) {
  await page.locator('#showroom').waitFor({ state: 'attached', timeout: 30000 })
  await page.waitForFunction(() => document.querySelector('#showroom')?.src.includes('/light/index.html?'), null, { timeout: 30000 })
  const handle = await page.locator('#showroom').elementHandle()
  const frame = await handle.contentFrame()
  await frame.waitForSelector('#admission, #chapter', { state: 'attached', timeout: 30000 })
  return frame
}

async function waitAdmitted(scope) {
  await scope.waitForFunction(() => window.tour?.admissionStatus?.().admitted === true, null, { timeout: 35000 })
  await scope.waitForFunction(() => !document.getElementById('admission') || document.getElementById('admission').hidden, null, { timeout: 12000 })
}

async function captureChapter(frame, index, file) {
  await frame.locator('#chapter button').nth(index).click()
  await frame.waitForFunction(i => document.getElementById('current').textContent.startsWith(`0${i}`), index, { timeout: 30000 })
  await frame.waitForTimeout(1400)
  await frame.locator('#hallView').screenshot({ path: path.join(out, file) })
  return await frame.locator('#current').textContent()
}

async function main() {
  const server = await startServer(root)
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-networking'] })
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 } })
  const page = await ctx.newPage()
  page.setDefaultTimeout(35000)
  const errors = []
  page.on('pageerror', e => errors.push(`pageerror: ${e.message}`))
  page.on('console', m => { if (m.type() === 'error') errors.push(`console: ${m.text()}`) })
  page.on('response', r => { if (r.status() >= 400) errors.push(`HTTP ${r.status()}: ${r.url()}`) })
  const report = { viewport: { width: 1440, height: 900 }, chapters: [], errors }
  try {
    await page.goto(`${server.url}/museum/VISITOR.html`, { waitUntil: 'domcontentloaded' })
    await page.locator('#enter:not([disabled])').waitFor()
    await page.locator('#enter').click()
    await page.getByText('选择访问方式').waitFor()
    await page.locator('#arrival').waitFor({ state: 'detached' })
    await page.locator('[data-go="hall"]').click()
    await page.locator('#door').waitFor({ state: 'visible' })
    await page.locator('#door').click()
    const frame = await currentFrame(page)
    await frame.locator('#take').waitFor({ state: 'visible' })
    await frame.locator('#take').click()
    await waitAdmitted(frame)
    for (let i = 0; i < 6; i++) report.chapters.push(await captureChapter(frame, i, `chapter-${String(i).padStart(2, '0')}.png`))
    await frame.locator('aside button').filter({ hasText: '点亮' }).first().click()
    await frame.locator('#end').waitFor({ state: 'visible', timeout: 18000 })
    await frame.locator('#hall').click()
    await page.locator('#showroom').waitFor({ state: 'detached', timeout: 20000 })
    const sizes = await page.evaluate(() => ({ innerWidth, innerHeight, dpr: devicePixelRatio, canvas: document.querySelector('#hallView')?.getBoundingClientRect?.() || null }))
    report.sizes = sizes
  } finally {
    await ctx.close()
    await browser.close()
    await server.close()
  }
  fs.writeFileSync(path.join(out, 'baseline.json'), JSON.stringify(report, null, 2))
  console.log(JSON.stringify(report, null, 2))
}
main().catch(e => { console.error(e); process.exitCode = 1 })
