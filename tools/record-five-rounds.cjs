const fs = require('fs')
const path = require('path')
const crypto = require('crypto')
const { chromium } = require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const { startServer } = require('./http-server.cjs')

const root = path.resolve(__dirname, '..')
let baseUrl = process.env.MUSEUM_URL || ''
const outDir = path.join(root, 'proof', 'live-five-rounds')
const videoDir = path.join(outDir, 'video-work')
fs.mkdirSync(videoDir, { recursive: true })
const release = JSON.parse(fs.readFileSync(path.join(root, 'museum', 'light-release.json'), 'utf8')).release
const expectedBuild = fs.readFileSync(path.join(root, 'museum', 'light', 'index.html'), 'utf8').match(/name="al-build" content="([^"]+)"/)[1]

const report = {
  startedAt: new Date().toISOString(),
  baseUrl,
  expectedMuseumRelease: release,
  expectedLightBuild: expectedBuild,
  visitor: [],
  hr: [],
  errors: [],
  result: 'NOT TESTED'
}

function recordErrors(page, label) {
  page.on('pageerror', error => report.errors.push(`${label} pageerror: ${error.message}`))
  page.on('console', message => {
    if (message.type() === 'error') report.errors.push(`${label} console: ${message.text().slice(0, 300)}`)
  })
  page.on('response', response => {
    if (response.status() >= 400) report.errors.push(`${label} HTTP ${response.status()}: ${response.url().slice(0, 240)}`)
  })
}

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

async function peel(page, scope) {
  const box = await scope.locator('#lift').boundingBox()
  if (!box) throw new Error('ticket lift is not visible')
  const x = box.x + box.width * 0.5
  const y = box.y + box.height * 0.86
  await page.mouse.move(x, y)
  await page.mouse.down()
  for (let i = 1; i <= 14; i++) await page.mouse.move(x, y - box.height * 0.86 * i / 14)
  await page.mouse.up()
  await waitAdmitted(scope)
}

async function enterVisitor(page) {
  await page.goto(`${baseUrl}/museum/VISITOR.html`, { waitUntil: 'domcontentloaded' })
  await page.locator('#enter:not([disabled])').waitFor({ timeout: 30000 })
  await page.locator('#enter').click()
  await page.getByText('选择访问方式').waitFor({ timeout: 15000 })
  await page.locator('#arrival').waitFor({ state: 'detached', timeout: 15000 })
  await page.locator('[data-go="hall"]').click()
  await page.locator('#door').waitFor({ state: 'visible', timeout: 30000 })
}

async function enterHr(page) {
  await page.goto(`${baseUrl}/museum/VISITOR.html`, { waitUntil: 'domcontentloaded' })
  await page.evaluate(() => { localStorage.clear(); sessionStorage.clear() })
  await page.reload({ waitUntil: 'domcontentloaded' })
  await page.locator('#enter:not([disabled])').waitFor({ timeout: 30000 })
  await page.locator('#hr').click()
  await page.locator('#museum-map').waitFor({ timeout: 30000 })
  await page.locator('#arrival').waitFor({ state: 'detached', timeout: 15000 })
}

async function visitAllChapters(frame) {
  const chapters = []
  for (let i = 0; i < 6; i++) {
    await frame.locator('#chapter button').nth(i).click()
    await frame.waitForFunction(index => document.getElementById('current').textContent.startsWith(`0${index}`), i, { timeout: 30000 })
    chapters.push(await frame.locator('#current').textContent())
  }
  return chapters
}

async function lightAndExit(page, frame) {
  await frame.locator('aside button').filter({ hasText: '点亮' }).first().click()
  await frame.locator('#end').waitFor({ state: 'visible', timeout: 18000 })
  await frame.locator('#hall').click()
  await page.locator('#showroom').waitFor({ state: 'detached', timeout: 20000 })
}

async function visitVisitor(page, round) {
  await page.locator('#door').click()
  const frame = await currentFrame(page)
  const iframeSrc = await page.locator('#showroom').getAttribute('src')
  await frame.locator('#lift').waitFor({ state: 'visible', timeout: 30000 })
  if (round === 1) await peel(page, frame)
  else { await frame.locator('#take').click(); await waitAdmitted(frame) }
  const build = await frame.evaluate(() => document.querySelector('meta[name="al-build"]')?.content || '')
  const chapters = await visitAllChapters(frame)
  await lightAndExit(page, frame)
  const item = { mode: 'Visitor', round, iframeSrc, build, chapters, iframeRemoved: await page.locator('#showroom').count() === 0 }
  report.visitor.push(item)
  return item
}

async function visitHr(page, round) {
  if (!await page.locator('#museum-map').count()) {
    await page.locator('#map').click()
    await page.locator('#museum-map').waitFor({ timeout: 20000 })
  }
  await page.locator('.map-destination[data-go="entry"]').click()
  const frame = await currentFrame(page)
  const iframeSrc = await page.locator('#showroom').getAttribute('src')
  await frame.locator('#lift').waitFor({ state: 'visible', timeout: 30000 })
  await frame.locator('#take').click()
  await waitAdmitted(frame)
  const build = await frame.evaluate(() => document.querySelector('meta[name="al-build"]')?.content || '')
  const chapters = await visitAllChapters(frame)
  await lightAndExit(page, frame)
  const item = { mode: 'HR', round, iframeSrc, build, chapters, iframeRemoved: await page.locator('#showroom').count() === 0 }
  report.hr.push(item)
  await page.locator('#map').click()
  await page.locator('#museum-map').waitFor({ timeout: 20000 })
  return item
}

async function main() {
  const server = await startServer(root)
  if (!baseUrl) baseUrl = server.url
  report.baseUrl = baseUrl
  const browser = await chromium.launch({ channel: 'chrome', headless: true, args: ['--disable-background-networking'] })
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
    acceptDownloads: true,
    recordVideo: { dir: videoDir, size: { width: 1440, height: 900 } }
  })
  const page = await context.newPage()
  page.setDefaultTimeout(35000)
  recordErrors(page, 'live')
  const video = page.video()
  try {
    await enterVisitor(page)
    for (let round = 1; round <= 5; round++) await visitVisitor(page, round)
    await enterHr(page)
    for (let round = 1; round <= 5; round++) await visitHr(page, round)
    const all = [...report.visitor, ...report.hr]
    const allBuildsCurrent = all.every(item => item.build === expectedBuild)
    const allIframesRemoved = all.every(item => item.iframeRemoved)
    const uniqueEntries = new Set(all.map(item => new URL(item.iframeSrc, baseUrl).searchParams.get('entry')))
    const chaptersComplete = all.every(item => item.chapters.length === 6 && item.chapters.every((label, index) => label.startsWith(`0${index}`)))
    report.checks = { visitorRounds: report.visitor.length === 5, hrRounds: report.hr.length === 5, allBuildsCurrent, allIframesRemoved, uniqueEntries: uniqueEntries.size === 10, chaptersComplete, noPageOrHttpErrors: report.errors.length === 0 }
    report.result = Object.values(report.checks).every(Boolean) ? 'PASS' : 'FAIL'
  } catch (error) {
    report.result = 'FAIL'
    report.errors.push(error.stack || String(error))
  } finally {
    await context.close()
    await browser.close()
    await server.close()
  }
  const tempVideo = await video.path()
  const finalVideo = path.join(outDir, 'visitor-hr-five-rounds.webm')
  fs.rmSync(finalVideo, { force: true })
  fs.renameSync(tempVideo, finalVideo)
  report.finishedAt = new Date().toISOString()
  report.video = { path: finalVideo, bytes: fs.statSync(finalVideo).size, sha256: crypto.createHash('sha256').update(fs.readFileSync(finalVideo)).digest('hex') }
  fs.writeFileSync(path.join(outDir, 'visitor-hr-five-rounds.json'), JSON.stringify(report, null, 2), 'utf8')
  console.log(JSON.stringify(report, null, 2))
  if (report.result !== 'PASS') process.exitCode = 1
}

main().catch(error => { console.error(error); process.exitCode = 1 })
