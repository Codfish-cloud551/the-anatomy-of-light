const fs = require('fs'), path = require('path'), {pathToFileURL} = require('url')
const {createHash} = require('crypto')
const work = path.join(__dirname, 'work', 'frozen')
fs.mkdirSync(work, {recursive:true})
for (const k of ['TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','XDG_CACHE_HOME']) process.env[k] = work
const pw = 'D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core'
const {chromium} = require(pw), {PNG} = require(pw+'/lib/utilsBundle')
const old = path.resolve(__dirname,'../AL_LIGHT_05_HERO'), current = __dirname
const hash = b => createHash('sha256').update(b).digest('hex')
const viewport = {width:1600,height:900}
const shots = ['entry','master','form','dark','lit']
function read(png) {
  const {width,height,data} = PNG.sync.read(png)
  return {width,height,data,pngSHA256:hash(png),rgbaSHA256:hash(data)}
}
function diff(a,b) {
  if (!a || !b) return null
  if (a.width!==b.width || a.height!==b.height) return {differentSize:true}
  let count=0, overOne=0, max=0, sum=0, x0=a.width, y0=a.height, x1=-1, y1=-1
  for (let i=0;i<a.data.length;i+=4) {
    let d=0
    for (let k=i;k<i+4;k++) {
      const delta=Math.abs(a.data[k]-b.data[k])
      d=Math.max(d,delta)
      sum+=delta
    }
    if (d) count++
    if (d>1) {
      overOne++
      const x=i/4%a.width, y=Math.floor(i/4/a.width)
      x0=Math.min(x0,x); y0=Math.min(y0,y); x1=Math.max(x1,x); y1=Math.max(y1,y)
    }
    max=Math.max(max,d)
  }
  return {pixels:a.width*a.height,changedPixels:count,overOne,overOneBounds:overOne?[x0,y0,x1,y1]:null,maxDelta:max,meanAbsoluteRGBA:sum/a.data.length}
}
const files=['layout.json','master.js','architecture.js','exhibits.js','materials.js','paper.js','lotus.js','lab.js','lightroom.js','textures/transmission.js',...fs.readdirSync(old+'/assets').map(s=>'assets/'+s)]
const sha256 = files.map(file=>{
  const before = hash(fs.readFileSync(path.join(old,file))), after = hash(fs.readFileSync(path.join(current,file)))
  return {file,before,after,equal:before===after}
})
const watchdog=setTimeout(()=>{console.error('frozen-qa watchdog timeout');process.exit(2)},240000)
async function run(){
  const ctx=await chromium.launchPersistentContext(work+'/chrome',{channel:'chrome',headless:true,viewport,args:['--disk-cache-dir='+work+'/cache']})
  const report={viewport,sha256,errors:[],frames:{},browser:ctx.browser()?.version()}
  try {
    const p=ctx.pages()[0]
    p.on('pageerror',e=>report.errors.push(e.message))
    const captures={}
    for (const [label,dir] of [['baseline',old],['current',current],['baselineRepeat',old]]) {
      await p.goto(pathToFileURL(path.join(dir,'index.html')).href)
      if(label==='current'){await p.locator('#lift').waitFor({timeout:20000});await p.locator('#take').click();await p.waitForFunction(()=>window.tour&&window.tour.admissionStatus().admitted,null,{timeout:45000})}
      else await p.evaluate(()=>Promise.race([window.tour.ready,new Promise((_,r)=>setTimeout(()=>r(Error('tour.ready timeout')),45000))]))
      report[label]=await p.evaluate(()=>{
        const gl=document.querySelector('canvas').getContext('webgl2')
        const ext=gl.getExtension('WEBGL_debug_renderer_info')
        return {renderer:ext?gl.getParameter(ext.UNMASKED_RENDERER_WEBGL):gl.getParameter(gl.RENDERER),dpr:devicePixelRatio,ua:navigator.userAgent}
      })
      for (const key of shots) {
        const b64=await p.evaluate(async k=>{
          await tour.shot(k)
          return document.querySelector('canvas').toDataURL().split(',')[1]
        },key)
        const frame=read(Buffer.from(b64,'base64'))
        if(frame.width!==viewport.width||frame.height!==viewport.height||frame.data.every((v,i)=>i%4===3||v===0)) throw Error('Unexpected canvas '+key)
        const set=captures[key]??={}
        set[label]=frame
        const stored=path.join(dir,'proof',key+'.png')
        if(label!=='baselineRepeat' && fs.existsSync(stored)) set[label+'Proof']=read(fs.readFileSync(stored))
      }
    }
    for(const [key,set] of Object.entries(captures)){
      const {baseline,current,baselineProof,currentProof}=set
      report.frames[key]={
        images:Object.fromEntries(Object.entries(set).map(([name,{data,...info}])=>[name,info])),
        fresh:diff(baseline,current),stored:diff(baselineProof,currentProof),repeat:diff(baseline,set.baselineRepeat),
        baselineRerender:diff(baselineProof,baseline),currentRerender:diff(currentProof,current)
      }
      console.log(key,JSON.stringify(report.frames[key].fresh),JSON.stringify(report.frames[key].baselineRerender))
    }
    fs.writeFileSync(path.join(current,'proof','frozen.json'),JSON.stringify(report,null,2))
    console.log('Changed files:',sha256.filter(s=>!s.equal).map(s=>s.file),'Errors:',report.errors)
  } finally {clearTimeout(watchdog);await Promise.race([ctx.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{})}
}
run().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{setTimeout(()=>process.exit(process.exitCode||0),800).unref()})
