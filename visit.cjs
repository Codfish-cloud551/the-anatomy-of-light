const fs=require('fs'),path=require('path'),assert=require('node:assert/strict'),{pathToFileURL}=require('url'),{spawn}=require('child_process'),{once}=require('events')
const work=path.resolve('work','visit')
fs.mkdirSync(work,{recursive:true})
for(const k of ['TEMP','TMP','TMPDIR','LOCALAPPDATA','APPDATA','XDG_CACHE_HOME'])process.env[k]=work
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const ff='D:/Codex/MeowGravity/Phase02B/work/node_modules/@ffmpeg-installer/win32-x64/ffmpeg.exe'
const closeBounded=async ctx=>{await Promise.race([ctx.close(),new Promise(r=>setTimeout(r,10000))]).catch(()=>{})}
async function record(){
 const ctx=await chromium.launchPersistentContext(work+'/chrome',{channel:'chrome',headless:true,viewport:{width:1280,height:720},acceptDownloads:true,args:['--disk-cache-dir='+work+'/cache']})
 const p=ctx.pages()[0],events=[],errors=[]
 p.on('pageerror',e=>errors.push(e.message))
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,200))})
 p.on('requestfailed',r=>errors.push(r.url().slice(0,150)))
 p.setDefaultTimeout(30000)
 const cdp=await ctx.newCDPSession(p)
 const encoder=spawn(ff,['-hide_banner','-loglevel','error','-y','-f','image2pipe','-framerate','24','-c:v','mjpeg','-i','-','-an','-c:v','libx264','-threads','4','-crf','17','-preset','veryfast','-pix_fmt','yuv420p','-movflags','+faststart','proof/visit.mp4'],{stdio:['pipe','ignore','inherit'],windowsHide:true})
 const done=once(encoder,'close')
 let prev,start,count=0,received=0,wall
 function flush(t){
  if(!prev)return
  while(count<Math.round((t-start)*24)){encoder.stdin.write(prev);count++}
 }
 cdp.on('Page.screencastFrame',e=>{
  cdp.send('Page.screencastFrameAck',{sessionId:e.sessionId}).catch(()=>{})
  const t=e.metadata.timestamp
  if(!start){start=t;wall=Date.now()}
  flush(t);prev=Buffer.from(e.data,'base64');received++
 })
 const wait=ms=>p.waitForTimeout(ms)
 const click=async(s,ms=1200)=>{await p.click(s);await p.mouse.move(46,580);await wait(ms)}
 const esc=async()=>{await p.keyboard.press('Escape');await wait(380)}
 const mark=async label=>{
  const data=await p.evaluate(()=>{const {current,position,progress}=exhibitionMap.getState();return {current,position,progress,assets:tour.loaded()}})
  console.log(label,data.current,((Date.now()-wall)/1000).toFixed(2))
  events.push({label,seconds:(Date.now()-wall)/1000,...data})
  assert(!errors.length,errors.join(' / '))
 }
 try{
  await p.goto(pathToFileURL(path.resolve('index.html')).href)
  await p.locator('#lift').waitFor()
  await cdp.send('Page.startScreencast',{format:'jpeg',quality:91,maxWidth:1280,maxHeight:720,everyNthFrame:1})
  await wait(900);await mark('ticket')
  {const r=await p.locator('#lift').boundingBox(),x=r.x+r.width/2,y=r.y+r.height*.86;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x,y-r.height*.86,{steps:16});await p.mouse.up()}
  await p.waitForFunction(()=>window.tour&&window.tour.admissionStatus().admitted,null,{timeout:45000})
  await wait(1400);await mark('arrival')
  await click('aside button:first-child',950)
  await p.mouse.move(550,350);await p.mouse.move(355,306,{steps:35});await p.mouse.move(573,333,{steps:39})
  await wait(780)
  for(let i=1;i<=5;i++){
   await click('#play',80)
   await p.waitForFunction(i=>{const s=exhibitionMap.getState();return s.progress>=s.stops[i]-0.0005&&s.current==='0'+i},i,{timeout:90000})
   if(i!==5)await click('#chapter button:nth-child('+(i+1)+')',950)
   else await wait(1300)
   await mark('room-'+i)
   if(i===1){await click('[data-pin=core]',2400);await esc()}
   if(i===2){await click('aside button:first-child',2000);await click('.pair button:last-child',2200);await click('.work .textlink',2200);await esc();await esc()}
   if(i===3){
    await click('aside button:first-child')
    await p.mouse.move(545,312);await p.mouse.down();await p.mouse.move(739,321,{steps:75});await p.mouse.up()
    await click('[data-obs=B]');await click('#obsIn')
    await click('#obsReset',350);await click('[data-obs=C]',900);await click('#obsLight',1600);await esc()
    await click('aside button:nth-child(2)',1600);await click('[data-photo="1"]',1600);await esc()
   }
   if(i===4){
    await click('#axon',1700);await esc()
    await click('aside button:first-child',2000)
    for(let j=1;j<5;j++){await click('[data-photo="'+j+'"]',2000);await p.locator('.plate img').evaluate(img=>Promise.race([img.decode(),new Promise((_,r)=>setTimeout(()=>r(Error('decode timeout')),10000))]))}
    await click('#related button',1350);await click('.spine button:nth-of-type(5)',1500);await esc();await esc()
   }
  }
  await click('aside button:first-child',300)
  await p.waitForSelector('#end:not([hidden])');await mark('light');await wait(1850)
  await click('#ticket',2000);const dl=p.waitForEvent('download');await click('#saveTicket',900);const saved=await dl;await saved.saveAs(path.resolve('proof/visit-ticket.png'));await esc()
  await click('#leave',1400)
  await mark('exit')
  await cdp.send('Page.stopScreencast')
  flush(start+(Date.now()-wall)/1000)
  assert(received>500)
  assert.equal(events.at(-1).progress,1)
 }finally{
  encoder.stdin.end()
  const [code]=await done
  fs.writeFileSync('proof/visit.json',JSON.stringify({events,errors,received,count,duration:count/24,code},null,2))
  await closeBounded(ctx)
  assert.equal(code,0)
 }
}
const watchdog=setTimeout(()=>{console.error('visit watchdog timeout');process.exit(2)},600000)
record().catch(e=>{console.error(e);process.exitCode=1}).finally(()=>{clearTimeout(watchdog);setTimeout(()=>process.exit(process.exitCode||0),800).unref()})
