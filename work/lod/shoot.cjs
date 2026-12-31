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
 for(const k of 'entry master hands form detail glow archive dark lit'.split(' ')){
  const img=await p.evaluate(async k=>{
   await tour.shot(k)
   if(k==='hands')await window.__handsFilm.action('seek',8.4)
   tour.setScale(1.5)
   return __sceneHandle.r.domElement.toDataURL().split(',')[1]
  },k)
  console.log(k,await p.evaluate(()=>{const {r,scene}=__sceneHandle;let count=0;scene.traverseVisible(o=>{if(o.geometry?.attributes._irr)count++});return [r.getContext().getError(),r.info.render.triangles,count]}))
  fs.writeFileSync(path.join(dir,k+'.png'),Buffer.from(img,'base64'))
 }
}finally{await browser.close();await server.close()}
})()
