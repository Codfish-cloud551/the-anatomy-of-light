const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('./http-server.cjs')
const path=require('path')
async function check(){
 const server=await startServer(path.resolve(__dirname,'..'))
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 await p.goto(server.url+'/index.html')
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1900)
 const b=await p.locator('#lift').boundingBox()
 await p.mouse.move(b.x+b.width*.5,b.y+b.height*.86)
 await p.mouse.down()
 await p.mouse.move(b.x+b.width*.5,b.y,{steps:19})
 await p.mouse.up()
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:80000})
 await p.locator('#chapter button').last().click()
 await p.getByRole('button',{name:'点亮一盏灯'}).click()
 await p.locator('#leave').click()
 await p.locator('.fw-team').waitFor()
 for(const [width,height] of [[1440,900],[375,812]]){
  await p.setViewportSize({width,height})
  await p.waitForTimeout(650)
  const names=await p.locator('.fw-team span').allTextContents()
  console.log(width,names,await p.locator('.fw-team').boundingBox())
  if(names.join(' ')!=='匿名成员 匿名成员 匿名成员 匿名成员 匿名成员 匿名成员 匿名成员')throw Error('order')
  await p.screenshot({path:'proof/studio/team'+width+'.png'})
 }
 await p.locator('.fw-close').click()
 await p.locator('#leave').waitFor()
 }finally{await browser.close();await server.close()}
}
check().catch(e=>{console.error(e);process.exitCode=1})
