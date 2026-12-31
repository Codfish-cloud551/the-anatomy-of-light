const fs = require('fs')
const path = require('path')
const { chromium } = require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const { startServer } = require('./http-server.cjs')
const root = path.resolve(__dirname, '..', 'work', 'phase07-v001')
const out = path.join(root, 'proof/phase07-baseline-v001')
const cases = [{name:'mobile-portrait',width:390,height:844},{name:'tablet',width:1024,height:768},{name:'desktop-wide',width:1920,height:1080}]
async function runCase(server, c) {
  const browser = await chromium.launch({channel:'chrome',headless:true})
  const ctx = await browser.newContext({viewport:{width:c.width,height:c.height}})
  const page = await ctx.newPage(); page.setDefaultTimeout(35000)
  const errors=[]
  page.on('pageerror',e=>errors.push(e.message)); page.on('console',m=>{if(m.type()==='error')errors.push(m.text())})
  await page.goto(`${server.url}/museum/light/index.html?direct=1`,{waitUntil:'domcontentloaded'})
  await page.locator('#take').waitFor(); await page.locator('#take').click()
  await page.waitForFunction(()=>window.tour?.admissionStatus?.().admitted===true,{timeout:35000})
  await page.waitForTimeout(1000)
  const screenshots=[]
  for (const i of [0,1,3,4,5]) {
    await page.locator('#chapter button').nth(i).click()
    await page.waitForFunction(index=>document.getElementById('current').textContent.startsWith(`0${index}`),i,{timeout:30000})
    await page.waitForTimeout(900)
    const file=`${c.name}-chapter-${String(i).padStart(2,'0')}.png`
    await page.locator('#hallView').screenshot({path:path.join(out,file)})
    screenshots.push(file)
  }
  const metrics=await page.evaluate(()=>({innerWidth,innerHeight,dpr:devicePixelRatio,bodyClass:document.body.className,canvas:document.querySelector('#hallView')?.getBoundingClientRect?.(),renderer:window.tour.stats?.()}))
  await ctx.close(); await browser.close()
  return {case:c,screenshots,metrics,errors}
}
(async()=>{const server=await startServer(root);const results=[];try{for(const c of cases) results.push(await runCase(server,c))}finally{await server.close()}fs.writeFileSync(path.join(out,'viewport-audit.json'),JSON.stringify(results,null,2));console.log(JSON.stringify(results,null,2))})().catch(e=>{console.error(e);process.exitCode=1})
