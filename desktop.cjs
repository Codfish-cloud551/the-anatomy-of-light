const fs=require('fs'),path=require('path'),assert=require('assert/strict'),{pathToFileURL}=require('url')
const work=path.resolve('work','desktop')
fs.mkdirSync(work,{recursive:true})
for(const k of ['TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','XDG_CACHE_HOME'])process.env[k]=work
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
async function admitTicket(page,scope=page,touch=false){
 await scope.locator('#lift').waitFor({state:'visible',timeout:20000})
 if(touch){await scope.locator('.stub').evaluate(async el=>{await Promise.race([Promise.all(el.getAnimations({subtree:true}).map(a=>a.finished.catch(()=>{}))),new Promise(r=>setTimeout(r,5000))])});const r=await scope.locator('#lift').boundingBox(),x=r.x+r.width/2,y=r.y+r.height*.86,c=await page.context().newCDPSession(page);for(let i=0;i<=12;i++){await c.send('Input.dispatchTouchEvent',{type:i?'touchMove':'touchStart',touchPoints:[{x,y:y-r.height*.86*i/12}]});await page.waitForTimeout(20)}await c.send('Input.dispatchTouchEvent',{type:'touchEnd',touchPoints:[]})}
 else await scope.locator('#take').click()
 await scope.waitForFunction(()=>window.tour&&window.tour.admissionStatus().admitted,null,{timeout:35000})
}
async function boundedEval(p, fn, ms=45000){return p.evaluate(({src,ms})=>{const f=eval('('+src+')');return Promise.race([Promise.resolve().then(f),new Promise((_,r)=>setTimeout(()=>r(Error('evaluate timeout '+ms+'ms')),ms))])},{src:fn.toString(),ms})}
let qa={}
async function main(){
 const watchdog=setTimeout(()=>{console.error('desktop watchdog timeout');try{fs.writeFileSync('proof/desktop.json',JSON.stringify({...qa,watchdogTimeout:true},null,2))}catch{}process.exit(2)},300000)
 const ctx=await chromium.launchPersistentContext(work+'/chrome',{channel:'chrome',headless:true,acceptDownloads:true,downloadsPath:work,viewport:{width:1440,height:900},args:['--disk-cache-dir='+work+'/cache']})
 const p=ctx.pages()[0],errors=[];qa={errors,steps:[],photos:[],chapters:[],fit:[]}
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,300))})
 const verified=require('./tools/local-film-check.cjs')(p,errors)
 p.on('request',r=>{if(r.url().includes('/field/'))qa.photos.push(r.url().split('/').pop())})
 p.setDefaultTimeout(7000)
 const click=s=>p.locator(s).click(),act=n=>click('aside button:nth-child('+n+')'),esc=()=>p.keyboard.press('Escape')
 const snap=async n=>{
  if(await p.locator('.plate img').count())await p.locator('.plate img').evaluate(img=>Promise.race([img.decode(),new Promise((_,r)=>setTimeout(()=>r(Error('img decode timeout')),10000))]))
  await p.waitForTimeout(125)
  await p.screenshot({path:'proof/'+n+'.png'})
  qa.steps.push(n)
  if(await p.locator('dialog[open]').count())qa.fit.push([n,await p.locator('#page').evaluate(el=>[el.scrollWidth-el.clientWidth,el.scrollHeight-el.clientHeight])])
  console.log(n);assert.equal(errors.length,0,errors.join('\n'))
 }
 const jump=async i=>{
  await click('#chapter button:nth-child('+(i+1)+')')
  await p.waitForFunction(i=>document.getElementById('current').textContent.startsWith('0'+i),i)
  assert.equal(await p.locator('#lift').count(),0,'chapter switch repeated ticket')
  qa.chapters.push(await p.evaluate(()=>[exhibitionMap.getState().current,tour.loaded(),tour.stats()]))
 }
 try{
  const start=Date.now()
  await p.goto(pathToFileURL(path.resolve('index.html')).href)
  await p.locator('#lift').waitFor();await p.screenshot({path:'proof/admission-ticket.png'});await admitTicket(p)
  await p.waitForFunction(()=>window.tour&&window.tour.admissionStatus().admitted&&!document.getElementById('loading'),null,{timeout:45000});qa.ticketPeelIncluded=true
  qa.entryMs=Date.now()-start
  qa.firstAssets=await p.evaluate(()=>tour.loaded())
  assert(!qa.photos.length)
  await snap('welcome');await act(1);await snap('torch-ui')
  await jump(1);await snap('pins')
  for(const key of ['core','rib','bloom','caseR']){
   await click('[data-pin='+key+']');await snap('label-'+key);await esc()
  }
  await jump(2);await snap('screen');await act(1);await snap('day');await click('.pair button:last-child');await snap('minutes')
  await click('.work .textlink');await snap('oral');await esc()
  assert.equal(await p.locator('.pair button:last-child').getAttribute('aria-pressed'),'true');await esc()
  await jump(3);await act(1)
  await snap('obs-a')
  await p.mouse.move(690,430);await p.mouse.down();await p.mouse.move(845,510,{steps:14});await p.mouse.up()
  await click('[data-obs=B]');await snap('obs-b')
  await click('#obsIn');await snap('obs-detail')
  await click('#obsReset');await click('[data-obs=C]');await click('#obsLight');await snap('obs-c')
  await esc();await act(2);await snap('album');await click('[data-photo="1"]');await snap('underside');await esc()
  await jump(4);await click('#axon');await snap('map')
  fs.writeFileSync('proof/route.svg',await p.locator('#routeMap').evaluate(el=>el.outerHTML))
  await click('[data-go="04"]');await p.waitForFunction(()=>document.getElementById('current').textContent.startsWith('04'))
  await act(1)
  for(let i=0;i<5;i++){await click('[data-photo="'+i+'"]');await snap('field-0'+(i+1))}
  await click('#related button');await snap('network');await esc();await esc()
  await jump(5);await snap('night')
  await p.evaluate(()=>{window.delays=[];let prev=performance.now();function frame(t){delays.push(t-prev);prev=t;if(delays.length<1000)requestAnimationFrame(frame)}requestAnimationFrame(frame)})
  const t=Date.now();await act(1);await p.waitForTimeout(2650);await snap('lighting')
  await p.locator('#end').waitFor({state:'visible',timeout:13000});qa.endMs=Date.now()-t
  qa.raf=await p.evaluate(()=>{let a=delays.slice(1).sort((x,y)=>x-y);return {frames:a.length,fps:1000*a.length/a.reduce((n,b)=>n+b,0),p95:a[Math.floor(a.length*.95)],max:a.at(-1)}})
  await snap('final');await click('#ticket');await snap('ticket')
  const download=p.waitForEvent('download')
  await click('#saveTicket');await (await download).saveAs(path.resolve('proof/ticket-download.png'))
  await esc();await click('#repeat');await snap('again')
  await act(1);await p.locator('#end').waitFor({state:'visible',timeout:13000});qa.repeat=true
  await click('#continue');await click('[data-go="01"]')
  await p.waitForFunction(()=>document.querySelector('[data-pin=core]'))
  qa.endVisited=await p.evaluate(()=>exhibitionMap.getState().visited)
  assert.equal(qa.endVisited.length,6)
  await click('#help');await snap('help');await esc();await click('#home');await p.waitForSelector('#intro')
  await p.goto(pathToFileURL(path.resolve('Reading.html')).href);await snap('reader')
  await p.goto(pathToFileURL(path.resolve('Reading.html')).href+'#credits');await snap('sources')
  await verified();assert(!errors.length)
 }finally{fs.writeFileSync('proof/desktop.json',JSON.stringify(qa,null,2));clearTimeout(watchdog);await Promise.race([ctx.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{})}
 setTimeout(()=>process.exit(process.exitCode||0),800).unref()
}
main().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{setTimeout(()=>process.exit(process.exitCode||0),1000).unref()})

