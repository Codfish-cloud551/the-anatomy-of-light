const fs=require('fs'),path=require('path')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('./http-server.cjs')
const dir=path.resolve(__dirname,'../proof/studio')
fs.mkdirSync(dir,{recursive:true})
async function main(){
 const server=await startServer(path.resolve(__dirname,'..'))
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:960,height:600}})
 p.on('pageerror',e=>console.error(e))
 await p.goto(server.url+'/index.html')
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1800)
 const b=await p.locator('#lift').boundingBox()
 await p.mouse.move(b.x+b.width*.5,b.y+b.height*.86)
 await p.mouse.down()
 await p.mouse.move(b.x+b.width*.5,b.y,{steps:19})
 await p.mouse.up()
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:80000})
 await p.evaluate((timingOnly)=>{
  const {r,eye}=window.__sceneHandle,draw=r.render.bind(r)
  const c=document.createElement('canvas'); c.width=96;c.height=60
  const ctx=c.getContext('2d',{willReadFrequently:true})
  let prev,at=eye.position.clone(),q=eye.quaternion.clone()
  window.framesLog=[]
  r.render=(s,cam)=>{
    draw(s,cam)
    if(cam!==eye||r.getRenderTarget()||!document.body.hasAttribute('data-moving'))return
    if(timingOnly){
     framesLog.push([performance.now(),document.querySelector('#current').textContent.slice(0,2)])
     return
    }
    ctx.drawImage(r.domElement,0,0,96,60)
    const a=ctx.getImageData(0,0,96,60).data
    let sum=0,d=0
    for(let i=0;i<a.length;i+=4){sum+=a[i+1];if(prev)d+=Math.abs(prev[i+1]-a[i+1])}
    framesLog.push([performance.now(),document.querySelector('#current').innerText.slice(0,2),sum/5760,d/5760,at.distanceTo(eye.position),q.angleTo(eye.quaternion),r.info.render.triangles,r.info.programs.length,r.info.memory.textures,eye.position.toArray()])
    prev=a;at.copy(eye.position);q.copy(eye.quaternion)
  }
 },process.argv.includes('--timing'))
 await p.locator('#play').click()
 await p.waitForFunction(()=>framesLog.length>20&&!document.body.hasAttribute('data-moving'),null,{timeout:240000})
 const rows=await p.evaluate(()=>framesLog)
 if(process.argv.includes('--timing')){
  fs.writeFileSync(path.join(dir,'timing.json'),JSON.stringify(rows))
  const ds=rows.slice(1).map((x,i)=>x[0]-rows[i][0]).sort((a,b)=>a-b)
  console.log(rows.length,ds[Math.floor(ds.length*.95)],ds.at(-1))
  return
 }
 fs.writeFileSync(path.join(dir,'trace.json'),JSON.stringify(rows))
 console.log(rows.length,[...new Set(rows.map(r=>r[1]))],rows[rows.length-1])
 for(const i of [3,4,5])console.log(i,rows.reduce((x,y)=>x[i]>y[i]?x:y))
 console.log('flashes',rows.filter((r,i)=>i&&i<rows.length-1&&Math.abs(r[2]-(rows[i-1][2]+rows[i+1][2])/2)>8).length)
 }finally{await browser.close();await server.close()}
}
main().catch(e=>{console.error(e);process.exit(1)})
