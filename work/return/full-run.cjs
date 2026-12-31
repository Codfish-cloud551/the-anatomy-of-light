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
 await p.goto(process.argv[2]!=='http'?require('url').pathToFileURL('index.html').href:server.url+'/index.html')
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1800)
 await p.locator('#lift').press('Enter')
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})
 await p.evaluate(()=>{
  window.longTasks=[];new PerformanceObserver(obs=>longTasks.push(...obs.getEntries().map(e=>[e.startTime,e.duration]))).observe({type:"longtask"});window.track=[];window.drawTimes=[];window.err=[];window.sizeWH=[]
  function record(t){
   if(document.body.hasAttribute('data-moving')){
    const cv=__sceneHandle.r.domElement
    if(!track.length)sizeWH.push(cv.width,cv.height)
    track.push([t,exhibitionMap.getState().current,performance.now(),document.querySelector('video')?.currentTime])
   }
   requestAnimationFrame(record)
  }
  requestAnimationFrame(record)
 })
 await p.locator('#play').click()
 await p.waitForFunction(()=>track.length>30&&!document.body.hasAttribute('data-moving'),null,{timeout:180000})
 const stats=await p.evaluate(()=>{
  const d=track.slice(1).map(([t],i)=>t-track[i][0]).sort((a,b)=>a-b)
  const sections={}
  for(const id of new Set(track.map(r=>r[1]))){
   const ds=track.slice(1).map((r,i)=>r[1]===id?r[2]-track[i][2]:0).filter(v=>v>0).sort((a,b)=>a-b)
   sections[id]=[ds.length,ds[Math.floor(ds.length*.95)],ds.at(-1)]
  }
  const real=track.slice(1).map((r,i)=>r[2]-track[i][2]).sort((a,b)=>a-b)
  return {longTasks:longTasks.map(([t,d])=>[Math.round(t-track[0][0]),d]),slow:track.slice(1).flatMap(([t,id,now,film],i)=>now-track[i][2]>80?[[id,Math.round(now-track[i][2]),film]]:[]),build:document.querySelector('meta[name="al-build"]').content,sizeWH,sections,actualP95:real[Math.floor(real.length*.95)],actualMax:real.at(-1),frames:track.length,rooms:[...new Set(track.map(x=>x[1]))],scale:__renderScaleInfo,p50:d[Math.floor(d.length*.5)],p95:d[Math.floor(d.length*.95)],max:d.at(-1),stalls:track.slice(1).flatMap(([t,id],i)=>t-track[i][0]>90?[[t-track[0][0],id,t-track[i][0]]]:[]),gl:__sceneHandle.r.getContext().getError()}
 })
 console.log(stats)
 fs.writeFileSync(path.join(__dirname,'walk-'+process.argv[2]+'.json'),JSON.stringify(stats,null,2))
}finally{await browser.close();await server.close()}
})()


