const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage({viewport:{width:1440,height:900}})
const t=Date.now()
for(const e of ['request','requestfinished','requestfailed'])p.on(e,r=>{if(r.url().startsWith('blob:'))console.log(Date.now()-t,e,r.resourceType(),r.failure(),r.headers().range)})
await p.goto(require('url').pathToFileURL('index.html').href)
await p.locator('#take').click()
await p.waitForFunction(()=>window.__warmDone)
for(const i of [2,3,2,0]){
 await p.locator('#chapter button').nth(i).click()
 await p.waitForTimeout(2300)
 console.log(Date.now()-t,i, await p.evaluate(()=>{const v=document.querySelector('video');return [v.currentTime,v.readyState,v.networkState,v.buffered.length?v.buffered.end(0):0,v.error?.message]}))
}
await p.waitForTimeout(16000)
console.log(Date.now()-t,'end')
}finally{await b.close()}
})()
