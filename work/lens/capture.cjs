const fs=require('fs'),path=require('path')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('../../tools/http-server.cjs')
;(async()=>{
const server=await startServer(process.cwd()),browser=await chromium.launch({channel:'chrome',headless:true})
try{
const p=await browser.newPage({viewport:{width:1440,height:900}})
p.on('pageerror',console.error)
p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1400))})
await p.goto(server.url+'/index.html')
await p.locator('#lift').waitFor()
await p.waitForTimeout(1800)
await p.locator('#lift').press('Enter')
await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})
const dir=path.join(__dirname,process.argv[2])
fs.mkdirSync(dir,{recursive:true})
for(const k of 'entry master hands form glow archive dark lit'.split(' ')){
await p.evaluate(async k=>{await tour.shot(k);if(k==='hands')await window.__handsFilm?.action('seek',8.4);tour.setScale(1)},k)
await p.waitForTimeout(500)
await p.locator('#hallView').screenshot({path:path.join(dir,k+'.png')})
console.log(k,await p.evaluate(()=>[__sceneHandle.r.info.render.calls,__sceneHandle.r.getContext().getError(),__renderScaleInfo.gpuMsAtFull]))
}
}finally{await browser.close();await server.close()}
})()

