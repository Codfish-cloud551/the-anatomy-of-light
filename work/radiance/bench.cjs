const fs=require('fs'),path=require('path')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('../../tools/http-server.cjs')
;(async()=>{
const server=await startServer(process.cwd()),browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const dir=path.join(__dirname,'after')
 fs.mkdirSync(dir,{recursive:true})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1300))})
 await p.goto(server.url+'/index.html')
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1800)
 await p.locator('#lift').press('Enter')
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})

 const results={}
 for(const key of ['entry','master','detail','archive','lit']){
 results[key]=await p.evaluate(async key=>{
  await tour.shot(key)
  const {r,scene}=__sceneHandle,gl=r.getContext(),pixel=new Uint8Array(4)
  const lights=[]
  scene.traverse(o=>{if(o.isLight)lights.push(o.intensity)})
  const d=[],queries=[],ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')
  for(let i=0;i<22;i++){
   const t=performance.now()
   const q=gl.createQuery()
   if(i>=4){queries.push(q);gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
   tour.setScale(1)
   if(i>=4)gl.endQuery(ext.TIME_ELAPSED_EXT)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   if(i>=4)d.push(performance.now()-t)
  }
  for(let i=0;i<100&&!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(r=>setTimeout(r,10))
  const gpu=queries.map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6).sort((a,b)=>a-b)
  if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error("timer disjoint")
  d.sort((a,b)=>a-b)
  return {gpu,ms:d[9],d,lights,gl:gl.getError(),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')}
 },key)
 console.log(key,results[key].ms,results[key].gl,results[key].gpu[9])
 }
 fs.writeFileSync(path.join(__dirname,process.argv[2]+'.json'),JSON.stringify(results))
}finally{await browser.close();await server.close()}
})()
