const fs=require('fs'),path=require('path')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('../../tools/http-server.cjs')
;(async()=>{
const server=await startServer(process.cwd()),browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const dir=path.join(__dirname,'clean')
 fs.mkdirSync(dir,{recursive:true})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,500))})
 await p.goto(server.url+'/index.html')
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1800)
 await p.locator('#lift').press('Enter')
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})
 await p.evaluate(()=>{
  window.track=[]
  function record(t){
   if(document.body.hasAttribute('data-moving'))track.push([t,exhibitionMap.getState().current])
   requestAnimationFrame(record)
  }
  requestAnimationFrame(record)
 })
 await p.locator('#play').click()
 await p.waitForFunction(()=>track.length>30&&!document.body.hasAttribute('data-moving'),null,{timeout:180000})
 const stats=await p.evaluate(()=>{
  const d=track.slice(1).map(([t],i)=>t-track[i][0]).sort((a,b)=>a-b)
  return {frames:track.length,rooms:[...new Set(track.map(x=>x[1]))],scale:__renderScaleInfo,p50:d[Math.floor(d.length*.5)],p95:d[Math.floor(d.length*.95)],max:d.at(-1),gl:__sceneHandle.r.getContext().getError()}
 })
 console.log(stats)
 fs.writeFileSync(path.join(__dirname,'walk.json'),JSON.stringify(stats,null,2))
 for(const k of 'entry master hands form detail glow archive dark lit'.split(' ')){
  const img=await p.evaluate(async k=>{
   await tour.shot(k)
   if(k==='hands')await window.__handsFilm.action('seek',8.4)
   tour.setScale(1.5)
   return __sceneHandle.r.domElement.toDataURL().split(',')[1]
  },k)
  fs.writeFileSync(path.join(dir,k+'.png'),Buffer.from(img,'base64'))
 }
}finally{await browser.close();await server.close()}
})()
