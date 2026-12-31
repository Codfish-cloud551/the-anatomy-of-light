const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage()
await p.goto(require('url').pathToFileURL('材质与光影对照.html').href)
for(const width of [1440,390]){
 await p.setViewportSize({width,height:900})
 for(const t of await p.locator('button').all()){
 await t.click()
 await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));const box=document.querySelector('main').getBoundingClientRect();if(box.width>innerWidth||Math.abs(box.width/box.height-1.6)>.01)throw Error('aspect')})
 }
 await p.locator('input').press('End')
 console.log(width,await p.locator('#fresh').evaluate(e=>e.style.clipPath))
}
}finally{await b.close()}
})()

