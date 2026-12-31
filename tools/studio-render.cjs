const fs=require('fs'),path=require('path')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('./http-server.cjs')
async function main(){
 const base=path.resolve(__dirname,'..'),out=path.join(base,'proof/studio')
 fs.mkdirSync(out,{recursive:true})
 const previous=process.argv.includes('--previous')
 const server=await startServer(previous?path.resolve(base,'../AL_EXHIBITION_PHOTOREAL_20261230'):base)
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:2560,height:1600}})
 await p.goto(server.url+'/index.html')
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1800)
 const b=await p.locator('#lift').boundingBox()
 await p.mouse.move(b.x+b.width*.5,b.y+b.height*.86)
 await p.mouse.down()
 await p.mouse.move(b.x+b.width*.5,b.y,{steps:19})
 await p.mouse.up()
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:80000})
 await p.evaluate(()=>tour.setScale(1))
 for(const key of [...(previous?[]:['entry','master','hands','form','glow','archive','lit']),32.997,33.003]){
  await p.evaluate(k=>typeof k==='number'?tour.routeSeek(k):tour.shot(k),key)
  if(key==='hands')await p.evaluate(()=>__handsFilm.action('seek',8.4))
  await p.waitForTimeout(450)
  const data=await p.evaluate(()=>{
   const {r}=__sceneHandle
   let src
   const draw=r.render.bind(r)
   r.render=(s,c)=>{draw(s,c);src=r.domElement.toDataURL()}
   tour.setScale(1)
   r.render=draw
   return src.split(',')[1]
  })
  fs.writeFileSync(path.join(out,(previous?'old-':'')+key+'.png'),Buffer.from(data,'base64'))
  console.log(key,data.length)
 }
 }finally{await browser.close();await server.close()}
}
main().catch(e=>{console.error(e);process.exit(1)})
