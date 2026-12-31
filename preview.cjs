const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url')
const [prefix,...shots]=process.argv.slice(2),old=prefix==='before'
const work=path.resolve('work','preview-'+prefix)
fs.mkdirSync(work,{recursive:true})
for(const k of ['TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','XDG_CACHE_HOME'])process.env[k]=work
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const watchdog=setTimeout(()=>{console.error('preview watchdog timeout');process.exit(2)},120000)
async function run(){
 const width=1600
 const ctx=await chromium.launchPersistentContext(work+'/chrome',{channel:'chrome',headless:true,viewport:{width,height:width*9/16},args:['--disk-cache-dir='+work+'/cache']})
 try{
 const p=ctx.pages()[0]
 p.on('pageerror',e=>console.log(e.message))
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,2000))})
 await p.goto(pathToFileURL(path.resolve(old?'../AL_LANTERN_SURFACE_RECONSTRUCTION/index.html':'index.html')).href)
 await p.evaluate(()=>Promise.race([window.tour.ready,new Promise((_,r)=>setTimeout(()=>r(Error('tour.ready timeout')),45000))]))
 for(const k of shots){
  const png=await p.evaluate(async k=>{
   if(isNaN(+k))await tour.shot(k)
   else await tour.frame('walk',+k)
   return document.querySelector('canvas').toDataURL().split(',')[1]
  },k)
  const target=old?'proof/'+k+'-before.png':'proof/'+k+'.png'
  fs.writeFileSync(target,Buffer.from(png,'base64'))
  console.log(target)
 }
 }finally{clearTimeout(watchdog);await Promise.race([ctx.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{})}
}
run().catch(e=>{console.error(e);process.exitCode=1})
