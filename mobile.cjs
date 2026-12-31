const fs=require('fs'),path=require('path'),{pathToFileURL}=require('url'),assert=require('node:assert/strict')
process.chdir(__dirname)
const work=path.resolve('work/mobile'), viewport={width:390,height:844}
fs.mkdirSync(work,{recursive:true})
for(const k of ['TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','XDG_CACHE_HOME'])process.env[k]=work
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const result={viewport,device:'Chrome mobile emulation with touch, no physical device',errors:[],frames:[],passed:[]}
const watchdog=setTimeout(()=>{result.error='mobile watchdog timeout after 300s';console.error(result.error);try{fs.writeFileSync('proof/mobile.json',JSON.stringify(result,null,2))}catch{}process.exit(2)},300000)
const closeBounded=async ctx=>{await Promise.race([ctx.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{})}
async function run(){
 const ctx=await chromium.launchPersistentContext(work+'/chrome',{
  channel:'chrome',headless:true,viewport,isMobile:true,hasTouch:true,deviceScaleFactor:1,acceptDownloads:true,
  downloadsPath:work,args:['--disk-cache-dir='+work+'/cache']
 })
 try{
  const p=ctx.pages()[0],cdp=await ctx.newCDPSession(p)
  p.setDefaultTimeout(18000)
  p.on('pageerror',e=>result.errors.push(e.message))
  p.on('console',m=>{if(m.type()==='error')result.errors.push(m.text().slice(0,300))})
  const verified=require('./tools/local-film-check.cjs')(p,result.errors)
  result.chrome=(await cdp.send('Browser.getVersion')).product
  const tap=s=>p.locator(s).tap(),pass=s=>{result.passed.push(s);console.log(s)}
  const hall=async i=>{
   try{await p.waitForFunction(id=>window.exhibitionMap.getState().current===id&&document.querySelector('#current').innerText.startsWith(id),i)}
   catch(e){
    result.observed=await p.evaluate(()=>({current:window.exhibitionMap.getState().current,label:document.querySelector('#current').textContent}))
    await capture('issue')
    throw e
   }
  }
  const jump=async i=>{await tap('#chapter button:nth-child('+(i+1)+')');await hall('0'+i);assert.equal(await p.locator('#lift').count(),0,'mobile repeat ticket')}
  const capture=async key=>{
   if(key!=='00-torch')await p.waitForTimeout(300)
   const frame=await p.evaluate(name=>{
    const el=document.querySelector('dialog[open] #page')||document.documentElement
    const view=document.querySelector('dialog[open] canvas')||document.querySelector('#hallView')
    const {x,y,width,height}=view.getBoundingClientRect()
    return {name,width:el.clientWidth,height:el.clientHeight,overflowX:el.scrollWidth-el.clientWidth,
     canvas:[x,y,width,height].map(Math.round),chapter:window.exhibitionMap.getState().current}
   },key)
   result.frames.push(frame)
   return p.screenshot({path:'proof/mobile-'+key+'.png'})
  }
  const gesture=async points=>{
   for(let i=0;i<points.length;i++){
    const type=i===0?'touchStart':'touchMove'
    await cdp.send('Input.dispatchTouchEvent',{type,touchPoints:points[i].map(([x,y],id)=>({x,y,id}))})
    await p.waitForTimeout(20)
   }
   await cdp.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})
   await p.waitForTimeout(550)
  }
  const drag=(x,y,endX,endY)=>gesture(Array.from({length:9},(_,i)=>[[x+(endX-x)*i/8,y+(endY-y)*i/8]]))
  const image=async()=>{await p.locator('.plate img').evaluate(img=>Promise.race([img.decode(),new Promise((_,r)=>setTimeout(()=>r(Error('img decode timeout')),10000))]));return p.locator('.plate img').evaluate(img=>{const s=img.currentSrc||img.src;return {key:s.slice(0,48)+'|'+s.length+'|'+s.slice(-64),alt:img.alt,counter:document.querySelector('.plate-counter')?.textContent||''}})}
  const dismiss=()=>tap('#dismiss')
  await p.goto(pathToFileURL(path.resolve('index.html')).href)
  await p.locator('#lift').waitFor()
  await p.locator('.stub').evaluate(async el=>{await Promise.race([Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))),new Promise(r=>setTimeout(r,5000))])})
  {const r=await p.locator('#lift').boundingBox(),x=r.x+r.width/2,y=r.y+r.height*.86;await drag(x,y,x,y-r.height*.86)}
  await p.waitForFunction(()=>window.tour&&window.tour.admissionStatus().admitted,null,{timeout:35000})
  await hall('00')
  const entry=await capture('00')
  await drag(238,439,155,410)
  assert(!entry.equals(await capture('00-torch')))
  await p.locator('aside button[aria-pressed=true]').waitFor()
  pass('00 flashlight drag')
  await tap('aside button:has-text("进入主厅")')
  await hall('01')
  pass('00 first tap after drag enters hall')
  await capture('01')
  const pins=p.locator('#pins button:visible')
  assert.equal(await pins.count(),4)
  result.labels=[]
  for(let i=0;i<4;i++){
   await pins.nth(i).tap()
   result.labels.push(await p.locator('dialog h2').innerText())
   if(i===0)await capture('01-label')
   await dismiss()
  }
  assert.equal(new Set(result.labels).size,4)
  pass('01 all four labels')
  await tap('#axon')
  await capture('map')
  assert.equal(await p.locator('[aria-current=location]').getAttribute('data-go'),'01')
  await tap('[data-go="02"]')
  await hall('02')
  pass('map marker and jump')
  await capture('02-hall')
  await tap('aside button:first-child')
  await capture('02')
  const text=await p.locator('.telling').innerText()
  await tap('.pair button:last-child')
  assert.notEqual(await p.locator('.telling').innerText(),text)
  await capture('02-work')
  await tap('.work .textlink')
  await capture('02-voice')
  await tap('#back')
  assert.equal(await p.locator('.pair button:last-child').getAttribute('aria-pressed'),'true')
  await dismiss()
  pass('02 both durations, interview reader and back')
  await jump(3)
  await capture('03')
  await tap('aside button:has-text("结构观察")')
  await capture('03-frame')
  await tap('[data-obs=B]')
  const partial=await capture('03-paper')
  await drag(110,460,253,391)
  const rotated=await capture('03-rotate')
  assert(!partial.equals(rotated))
  await gesture(Array.from({length:8},(_,i)=>[[155-i*8,390],[235+i*8,390]]))
  assert(!rotated.equals(await capture('03-pinch')))
  await tap('#obsReset')
  await tap('[data-obs=C]')
  await tap('#obsLight')
  assert.equal(await p.locator('#obsLight').getAttribute('aria-pressed'),'true')
  await capture('03-lit')
  await dismiss()
  await tap('aside button:has-text("实物图录")')
  const first=await image()
  await tap('[aria-label="下一幅"]')
   assert.notEqual((await image()).key,first.key)
  await capture('03-album')
  await dismiss()
  pass('03 stages, touch rotation, pinch, reset, illumination and photo catalog')
  await jump(4)
  await capture('04-hall')
  await tap('aside button:first-child')
  result.photos=[]
  for(let i=0;i<5;i++){
   if(i)await tap('[aria-label="下一幅"]')
   result.photos.push((await image()).key)
   await capture('04-'+(i+1))
  }
  assert.equal(new Set(result.photos).size,5)
  await drag(302,656,287,252)
  await p.waitForFunction(()=>document.querySelector('#page').scrollTop>20)
  await capture('04-read')
  await tap('#related button')
  await tap('.spine button:last-child')
  await capture('04-network')
  await tap('#back')
  assert.equal((await image()).key,result.photos[4])
  await dismiss()
  pass('04 five distinct photos, scrolling and network reader')
  await jump(5)
  await capture('05-dark')
  const start=Date.now()
  await tap('aside button:first-child')
  await p.locator('#ticket').waitFor()
  result.conclusionMs=Date.now()-start
  await capture('05-lit')
  await tap('#ticket')
  await capture('ticket')
  const download=p.waitForEvent('download')
  await tap('#saveTicket')
  const png=await download
  const bytes=fs.readFileSync(await png.path())
  result.ticket=[bytes.readUInt32BE(16),bytes.readUInt32BE(20)]
  assert.deepEqual(result.ticket,[1680,930])
  result.visited=await p.evaluate(()=>window.exhibitionMap.getState().visited)
  assert.equal(result.visited.length,6)
  await dismiss()
  await tap('#repeat')
  await p.locator('aside button:has-text("点亮")').waitFor()
  pass('05 conclusion, visit ticket PNG download and reset')
  await verified();assert.deepEqual(result.errors,[])
  assert.deepEqual(result.frames.filter(f=>f.overflowX>1),[])
  result.ok=true
 }finally{await closeBounded(ctx)}
}
run().catch(e=>{result.error=e.message;console.error(e);process.exitCode=1})
 .finally(()=>{clearTimeout(watchdog);fs.writeFileSync('proof/mobile.json',JSON.stringify(result,null,2));setTimeout(()=>process.exit(process.exitCode||0),800).unref()})

