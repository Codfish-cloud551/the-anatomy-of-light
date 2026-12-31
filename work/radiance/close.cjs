const fs=require('fs'),path=require('path')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('../../tools/http-server.cjs')
;(async()=>{
const server=await startServer(process.cwd()),browser=await chromium.launch({channel:'chrome',headless:true})
try{
 const dir=path.join(__dirname,process.argv[2])
 fs.mkdirSync(dir,{recursive:true})
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.on('pageerror',console.error)
 p.on('console',m=>{if(m.type()==='error')console.error(m.text().slice(0,1300))})
 await p.goto(server.url+(process.argv[2]==='before'?'/work/macro/baseline':'')+'/index.html')
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1800)
 await p.locator('#lift').press('Enter')
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})
 for(const k of 'detail lit master glow'.split(' ')){
  const img=await p.evaluate(async k=>{
   await tour.shot(k)
   if(k==='hands')await window.__handsFilm.action('seek',8.4)
   const {eye}=__sceneHandle
   const [x,y]=({detail:[.55,.32],master:[.5,.43],lit:[.5,.51],glow:[.5,.4]})[k]
   eye.setViewOffset(6480,4050,x*6480-1080,y*4050-675,2160,1350)
   tour.setScale(1.5)
   return __sceneHandle.r.domElement.toDataURL().split(',')[1]
  },k)
  console.log(k,await p.evaluate(()=>{const {r,scene}=__sceneHandle;let count=0;scene.traverseVisible(o=>{if(o.geometry?.attributes._irr)count++});return [r.getContext().getError(),r.info.render.triangles,count]}))
  fs.writeFileSync(path.join(dir,k+'-close.png'),Buffer.from(img,'base64'))
 }
}finally{await browser.close();await server.close()}
})()
