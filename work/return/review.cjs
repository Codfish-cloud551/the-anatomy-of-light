const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
;(async()=>{
const b=await chromium.launch({channel:'chrome'})
try{
const p=await b.newPage()
await p.goto(require('url').pathToFileURL('近景对照.html').href)
for(const width of [1440,390]){
 await p.setViewportSize({width,height:900})
 for(const t of await p.locator('nav button').all()){
  await t.click()
  await p.evaluate(async()=>{await Promise.all([...document.images].map(i=>i.decode()));if([...document.images].some(i=>i.naturalWidth!==2160||i.naturalHeight!==1350)||document.documentElement.scrollWidth>innerWidth)throw Error('layout')})
 }
 await p.locator('nav button').nth(0).click()
 await p.locator('main').click()
 await p.locator('#zooms button').last().click(); await p.locator('#zooms button').first().click()
 await p.locator('input').press('End')
 await p.locator('input').press('Home')
 console.log(width,await p.evaluate(()=>[document.images[1].style.transform,document.querySelector('#mask').style.clipPath]))
 if(width===1440){
  await p.locator('input').evaluate(el=>{el.value=37;el.dispatchEvent(new Event('input'))})
  await p.locator('main').screenshot({path:'work/return/inspect.png'})
  for(let k=0;k<4;k++){
   await p.locator('nav button').nth(k).click()
   await p.evaluate(async()=>{await Promise.all([...document.images].map(x=>x.decode()))})
   await p.locator('main').screenshot({path:'work/return/split'+k+'.png'})
  }
 }
}
}finally{await b.close()}
})()
