const fs = require('fs'), path = require('path')
const PW = process.env.AL_PLAYWRIGHT || 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(PW)
const {startServer} = require(path.resolve(__dirname, 'http-server.cjs'))
const D = path.resolve(__dirname, '..')

;(async () => {
  const server = await startServer(D, {cache:'aggressive'})
  const browser = await chromium.launch({channel:'chrome', headless:true, args:['--disable-background-networking']})
  const out = {}
  try {
    const p = await browser.newPage({viewport:{width:1440,height:900}})
    await p.goto(server.url + '/index.html')
    await p.locator('#take').waitFor(); await p.locator('#take').click()
    await p.waitForFunction(() => window.tour && window.tour.admissionStatus().admitted, null, {timeout:45000})

    const probes = [
      [0, '00 grey back patch center', .59, .57],
      [0, '00 left black slit', .462, .56],
      [0, '00 right dark strip', .715, .56],
      [0, '00 bright white bar left bottom', .16, .9],
      [0, '00 bright white bar top', .352, .325],
      [1, '01 black placeholder sign', .325, .495],
      [1, '01 ceiling white panel left', .315, .06],
      [1, '01 ceiling white panel right', .64, .06],
      [1, '01 red sphere flat patch', .53, .52],
      [1, '01 floor center', .5, .78],
      [3, '03 big left black rectangle upper', .04, .42],
      [3, '03 big left black rectangle mid', .06, .55],
      [3, '03 doorway floating white/black frame', .62, .55],
      [3, '03 glass lid grey slab', .25, .66],
      [4, '04 far doorway slit with white bar', .363, .385],
      [4, '04 ceiling luminous white panel', .4, .08],
      [4, '04 grey wall right', .95, .4],
    ]
    for (const [ch, label, u, v] of probes) {
      await p.locator('#chapter button').nth(ch).click()
      await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), ch)
      await p.waitForTimeout(200)
      const r = await p.evaluate(([u, v]) => window.tour.inspect.ray([[u, v]], {full:true})[0], [u, v])
      out[label] = {chapter:ch, u, v, hits:r.topHits}
      console.log('PROBE', ch, label, '->', r.topHits?.slice(0, 3).map(h => `${h.name} [${h.tag}] ${h.matType} col=${h.color} map=${h.hasMap} op=${h.opacity} d=${h.dist} pos=${JSON.stringify(h.pos)}`).join(' | '))
    }

    // Dark/black surface census across all 6 stops: sample 80x50 grid, find clusters where first hit has near-zero material brightness & basic/standard unlit or dark veil
    out.overlapsByStop = {}
    for (let ch = 0; ch < 6; ch++) {
      await p.locator('#chapter button').nth(ch).click()
      await p.waitForFunction(i => document.getElementById('current').textContent.startsWith('0' + i), ch)
      await p.waitForTimeout(200)
      out.overlapsByStop[ch] = await p.evaluate(() => window.tour.inspect.overlaps(.2))
    }
    fs.writeFileSync(path.join(D, 'proof/p7-baseline/probes.json'), JSON.stringify(out, null, 2))
    console.log('Saved probes.json; overlaps per stop:', Object.entries(out.overlapsByStop).map(([k, v]) => k + ':' + v.length).join(', '))
  } finally {
    await browser.close()
    await server.close()
  }
})().catch(e => { console.error(e); process.exit(1) })
