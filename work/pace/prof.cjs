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
 await p.waitForFunction(()=>window.tour?.admissionStatus().admitted && !document.querySelector('#loading'))
 if(process.argv[2].includes('warm'))await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})
 await p.evaluate(()=>{
  window.eventsLog=[];window.begin=performance.now();window.longTasks=[]
  const r=__sceneHandle.r, render=r.render.bind(r)
  window.ops=[];
  for(const key of ['renderBufferDirect','setRenderTarget']){
   const f=r[key].bind(r)
   r[key]=(...args)=>{const t=performance.now();const out=f(...args);const ms=performance.now()-t;if(ms>10)ops.push([Math.round(t-begin),key,Math.round(ms),args[4]?.name,args[3]?.type,args[3]?.map?.isVideoTexture,args[4]?.position?.toArray(),args[3]?.name]);return out}
  }
  window.frames=[]
  const gl=r.getContext()
  for(const key of new Set([...Object.getOwnPropertyNames(WebGL2RenderingContext.prototype),...Object.getOwnPropertyNames(WebGLRenderingContext.prototype)])){
   if(key==='constructor'||typeof gl[key]!=='function')continue
   const fn=gl[key].bind(gl)
   gl[key]=(...args)=>{const t=performance.now();const out=fn(...args);const ms=performance.now()-t;if(ms>6)ops.push([Math.round(t-begin),key,Math.round(ms)]);return out}
  }
  r.render=(o,c)=>{
   if(o.isScene)frames.push(performance.now());const start=performance.now(),shadow=r.shadowMap.needsUpdate
   render(o,c)
   const ms=performance.now()-start
   if(ms>12||shadow) eventsLog.push([Math.round(start-begin),+ms.toFixed(1),shadow,r.info.render.triangles,!!window.__warmDone])
  }
  ;new PerformanceObserver(obs=>longTasks.push(...obs.getEntries().map(e=>[e.startTime,e.duration]))).observe({type:"longtask"});window.track=[];window.drawTimes=[];window.err=[];window.sizeWH=[]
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
 const c=await p.context().newCDPSession(p)
 await c.send('Profiler.enable')
 await p.locator('#play').click()
 await p.waitForTimeout(14700)
 await c.send('Profiler.start')
 await p.waitForTimeout(7000)
 const {profile}=await c.send('Profiler.stop')
 fs.writeFileSync('work/pace/profile.json',JSON.stringify(profile))
 console.log(await p.evaluate(()=>[ops.filter(x=>x[2]>15),longTasks,eventsLog.filter(x=>x[1]>30)]))
 return
 await p.waitForFunction(()=>track.length>30&&!document.body.hasAttribute('data-moving'),null,{timeout:180000})
 const stats=await p.evaluate(()=>{
  const d=track.slice(1).map(([t],i)=>t-track[i][0]).sort((a,b)=>a-b)
  const sections={}
  for(const id of new Set(track.map(r=>r[1]))){
   const ds=track.slice(1).map((r,i)=>r[1]===id?r[2]-track[i][2]:0).filter(v=>v>0).sort((a,b)=>a-b)
   sections[id]=[ds.length,ds[Math.floor(ds.length*.95)],ds.at(-1)]
  }
  const real=track.slice(1).map((r,i)=>r[2]-track[i][2]).sort((a,b)=>a-b)
  const actual=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b)
  return {startup:__startMs,ops,rendered:[frames.length,actual[Math.floor(actual.length*.95)],actual.at(-1),actual.filter(dt=>dt>33.4).length],eventsLog,delay:track[0][2]-begin,compile:window.__compileTrace,over33:real.filter(x=>x>33.4).length,over50:real.filter(x=>x>50).length,longTasks:longTasks.map(([t,d])=>[Math.round(t-track[0][0]),d]),slow:track.slice(1).flatMap(([t,id,now,film],i)=>now-track[i][2]>80?[[id,Math.round(now-track[i][2]),film]]:[]),build:document.querySelector('meta[name="al-build"]').content,sizeWH,sections,actualP95:real[Math.floor(real.length*.95)],actualMax:real.at(-1),frames:track.length,rooms:[...new Set(track.map(x=>x[1]))],scale:__renderScaleInfo,p50:d[Math.floor(d.length*.5)],p95:d[Math.floor(d.length*.95)],max:d.at(-1),stalls:track.slice(1).flatMap(([t,id],i)=>t-track[i][0]>90?[[t-track[0][0],id,t-track[i][0]]]:[]),gl:__sceneHandle.r.getContext().getError()}
 })
 console.log(stats.actualP95,stats.actualMax,stats.frames,stats.over33,stats.over50,stats.delay,stats.slow.slice(0,6))
 fs.writeFileSync(path.join(__dirname,'walk-'+process.argv[2]+'.json'),JSON.stringify(stats,null,2))
}finally{await browser.close();await server.close()}
})()



