const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url')
process.chdir(__dirname)
const work=path.resolve('work/public-qa')
fs.mkdirSync(work,{recursive:true})
for(const k of ['TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','XDG_CACHE_HOME'])process.env[k]=work
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const all=require('./catalog.cjs'),internal=all.filter(r=>r.display!==false),cleared=internal.filter(r=>r.public===true)
const shared=['Three-LICENSE.txt','Lucide-LICENSE.txt',...'gallery rib bloom caseR core frame rebuilt lotusHero room floor study glass bareGlass coreColor coreNormal'.split(' ').map(k=>'data/'+k+'.js')]
const allowed=['Reading.html','index.html',...shared].sort()
const url=f=>pathToFileURL(path.resolve(f)).href
const report={files:[],checks:[],publicRequests:[],pixels:{},errors:[]}
function audit(){
 const files=[]
 for(const entry of fs.readdirSync('public',{recursive:true})){
  const full=path.join('public',entry),st=fs.lstatSync(full)
  assert(!st.isSymbolicLink(),'Unexpected public link')
  if(st.isDirectory())assert.equal(entry,'data')
  else files.push(entry.split(path.sep).join('/'))
 }
 report.files=files.sort()
 assert.deepEqual(report.files,allowed)
 for(const f of shared)assert(fs.readFileSync(f).equals(fs.readFileSync('public/'+f)),f+' differs')
 report.checks.push('19 permitted files, 15 model and texture bundles and both licenses match the internal edition')
 const read=f=>fs.readFileSync(f,'utf8')
 const index=read('public/index.html'),book=read('public/Reading.html')
const catalog=s=>{
  const start=s.indexOf('window.catalog=')
  assert(start>=0,'catalog assignment missing')
  const open=s.indexOf('[',start)
  let depth=0,inStr=false,esc=false
  for(let i=open;i<s.length;i++){
    const ch=s[i]
    if(inStr){if(esc)esc=false;else if(ch==='\\')esc=true;else if(ch==='"')inStr=false;continue}
    if(ch==='"'){inStr=true;continue}
    if(ch==='[')depth++
    else if(ch===']'&&--depth===0)return JSON.parse(s.slice(open,i+1))
  }
  throw Error('catalog array not closed')
}
 assert.deepEqual(catalog(index),cleared)
 assert.deepEqual(catalog(read('index.html')),internal)
 assert(cleared.every(r=>!r.media.length))
 assert.equal(book,require('./reading.cjs')(cleared,require('./layout.json').rooms))
 const combined=(index+book).replace(/\\u([0-9a-f]{4})/gi,(_,code)=>String.fromCharCode(parseInt(code,16)))
 for(const r of all.filter(r=>!r.public)){
  for(const token of [r.zh,r.body,r.source,r.subject,r.place,r.date,r.url,...r.media.map(m=>m.src)]){
   if(token)assert(!combined.includes(token),'Private record fragment '+r.id+' token='+JSON.stringify(String(token).slice(0,80)))
  }
 }
 assert(!/(?<!\d|\d\.)1[3-9]\d{9}(?!\d)|[\w.+-]+@[\w.-]+\.[a-z]{2,}|field\/\d+\.jpg/i.test(combined),'Possible private contact or image path')
 report.catalog={internal:internal.length,public:cleared.length}
 report.checks.push('Catalog parity, private text, image paths, phone and email patterns')
}
async function browse(fallback){
 const mode=fallback?'noGL':'webGL'
 const ctx=await chromium.launchPersistentContext(path.join(work,mode),{channel:'chrome',headless:true,
  viewport:{width:1366,height:820},args:['--disk-cache-dir='+path.join(work,'cache'+mode),...(fallback?['--disable-webgl']:[])]})
 try{
  const p=ctx.pages()[0]
  p.setDefaultTimeout(25000)
  report.chrome=ctx.browser().version()
  p.on('pageerror',e=>report.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')report.errors.push(m.text().slice(0,220))})
  p.on('requestfailed',r=>report.errors.push('Request failed '+r.url().slice(0,140)))
  const base=url('public')+'/'
  let isPublic=true
  p.on('request',r=>{
   const u=r.url()
   if(!isPublic||/^(data:|blob:)/.test(u))return
   const rel=u.slice(base.length).split('?')[0]
   if(u.startsWith(base))for(const key of new URL(u).searchParams.keys())if(key!=='v')report.errors.push('Unexpected public query key '+key)
   if(!u.startsWith(base)||!allowed.includes(rel))report.errors.push('Unexpected public request '+u.slice(0,140))
   else if(!report.publicRequests.includes(rel))report.publicRequests.push(rel)
  })
  const shot=name=>p.screenshot({path:'proof/public-'+name+'.png'})
  async function pixels(name){
   const box=await p.locator('#hallView').boundingBox()
   const clip={x:box.x+.15*box.width,y:box.y+.3*box.height,width:box.width*.7,height:box.height*.4}
   const sample=async()=>p.evaluate(async src=>{
    const image=new Image()
    image.src='data:image/png;base64,'+src
    await image.decode()
    const canvas=document.createElement('canvas')
    canvas.width=100;canvas.height=50
    const g=canvas.getContext('2d')
    g.drawImage(image,0,0,100,50)
    return Array.from(g.getImageData(0,0,100,50).data.filter((_,n)=>n%4===1))
   },(await p.screenshot({clip})).toString('base64'))
   const before=await sample()
   await p.mouse.move(clip.x+clip.width/2,clip.y+clip.height/2)
   await p.mouse.down()
   await p.mouse.move(clip.x+clip.width*.77,clip.y+clip.height/2,{steps:5})
   await p.mouse.up()
   const after=await sample()
   const range=Math.max(...before)-Math.min(...before)
   const changed=before.filter((v,i)=>Math.abs(v-after[i])>3).length
   report.pixels[name]={range,changed,total:before.length}
   assert(range>24&&changed>100,'Check hall framing and drag in '+name)
  }
  if(fallback){
   for(const folder of ['public/','']){
    isPublic=!!folder
    const rows=isPublic?cleared:internal
    await p.goto(url(folder+'index.html'),{waitUntil:'commit'})
    await p.waitForURL(url(folder+'Reading.html'))
    assert(await p.evaluate(()=>!document.createElement('canvas').getContext('webgl2')))
    assert.equal(await p.locator('main section[id^="ch"] article').count(),rows.length)
    assert.equal(await p.locator('#appendix article').count(),isPublic?0:2)
    assert.equal(await p.locator('img').count(),isPublic?0:5)
    assert.equal(await p.locator('section[id^=ch]').count(),6)
    await p.locator('nav a[href="#ch04"]').click()
    assert.equal(await p.evaluate(()=>location.hash),'#ch04')
    if(isPublic)await shot('no-webgl')
    else{
     for(const img of await p.locator('img').all()){
      await img.scrollIntoViewIfNeeded()
      await img.evaluate(el=>Promise.race([el.decode(),new Promise((_,r)=>setTimeout(()=>r(Error('img decode timeout')),10000))]))
     }
    }
    await p.setViewportSize({width:390,height:844})
    await p.locator('nav a[href="#credits"]').click()
    assert.equal(await p.evaluate(()=>location.hash),'#credits')
    assert(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth))
    if(isPublic)await shot('mobile-credits')
    await p.setViewportSize({width:1366,height:820})
    report.checks.push((isPublic?'Public':'Internal')+' WebGL disabled, automatic reader, six chapters, media, credits, mobile width')
   }
  }else{
   await p.goto(url('public/index.html'))
   assert.equal(await p.locator('#lift').isVisible(),true,'public entry requires ticket before WebGL')
   await p.locator('#take').click()
   await p.waitForFunction(()=>window.tour&&window.tour.admissionStatus().admitted&&!document.getElementById('loading'),null,{timeout:45000})
   assert(await p.evaluate(()=>!!document.querySelector('canvas').getContext('webgl2')))
   for(const [room,id] of [['02','labor'],['04','network']]){
    await p.click('#axon')
    await p.click('[data-go="'+room+'"]')
    await p.waitForFunction(c=>document.querySelector('#current').textContent.startsWith(c),room)
    const actions=p.locator('aside button')
    assert.equal(await actions.count(),1)
    await shot(room+'-room')
    await actions.first().click()
    await p.waitForSelector('dialog[data-kind="'+id+'"][open]')
    assert.equal(await p.locator('dialog h2').textContent(),cleared.find(r=>r.id===id).zh)
    if(room==='04'){
     await p.locator('.spine button').last().click()
     assert.equal(await p.locator('.telling').textContent(),cleared.find(r=>r.id===id).relations.at(-1)[1])
    }
    await shot(room)
    await p.keyboard.press('Escape')
    await p.waitForSelector('dialog',{state:'hidden'})
    await pixels('desktop-'+room)
    report.checks.push('Public map to '+room+', '+id+' panel and keyboard close')
   }
   await p.click('#axon')
   assert.equal(await p.locator('[data-go][aria-current=location]').getAttribute('data-go'),'04')
   assert.deepEqual(await p.evaluate(()=>window.exhibitionMap.getState().visited),['00','02','04'])
   await shot('map')
   await p.setViewportSize({width:390,height:844})
   await shot('mobile-map')
   await p.click('[data-room="02"]')
   await p.waitForFunction(()=>document.querySelector('#current').textContent.startsWith('02'))
   await shot('mobile-02')
   await pixels('mobile-02')
   report.checks.push('Current location, visited records, mobile map room jump')
  }
 }finally{await Promise.race([ctx.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{})}
}
const watchdog=setTimeout(()=>{report.errors.push('public-qa watchdog timeout after 180s');try{fs.writeFileSync('proof/public.json',JSON.stringify({...report,ok:false},null,2))}catch{}process.exit(2)},180000)
async function run(){
 audit()
 await browse(true)
 await browse(false)
 assert(!report.errors.length)
}
run().catch(e=>{process.exitCode=1;report.errors.push(e.stack.slice(0,600))}).finally(()=>{
 report.ok=!report.errors.length
 clearTimeout(watchdog)
 fs.writeFileSync('proof/public.json',JSON.stringify(report,null,2))
 console.log(JSON.stringify({ok:report.ok,checks:report.checks.length,errors:report.errors},null,2))
 setTimeout(()=>process.exit(process.exitCode||0),800).unref()
})
