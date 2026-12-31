const { chromium } = require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const { startServer } = require('./http-server.cjs')
const path = require('path')
const root = path.resolve(__dirname, '..');
(async()=>{
  const server = await startServer(root)
  const browser = await chromium.launch({ channel:'chrome', headless:true })
  const page = await browser.newPage({ viewport:{width:390,height:844} })
  await page.goto(`${server.url}/museum/light/index.html?direct=1`, {waitUntil:'domcontentloaded'})
  await page.locator('#take').waitFor({timeout:30000})
  await page.locator('#take').click()
  await page.waitForFunction(()=>window.tour?.admissionStatus?.().admitted===true,{timeout:30000})
  await page.waitForTimeout(3000)
  const out=await page.evaluate(()=>{
    const root=window.__AL_DEBUG.model
    const objects=[]
    const roots=Object.values(root||{}).filter(o=>o?.traverse)
    roots.forEach(group=>group.traverse(o=>{
      if(!o.isMesh) return
      const m=Array.isArray(o.material)?o.material[0]:o.material
      objects.push({name:o.name, type:o.type, pos:[o.position.x,o.position.y,o.position.z], scale:[o.scale.x,o.scale.y,o.scale.z], material:m?.type, color:m?.color?.getHexString?.(), roughness:m?.roughness, metalness:m?.metalness, opacity:m?.opacity, transparent:m?.transparent, visible:o.visible, geometry:o.geometry?.type})
    }))
    return {sceneChildren:window.__AL_DEBUG.scene.children.map(o=>({name:o.name,type:o.type,visible:o.visible})), modelKeys:Object.keys(root||{}), objects:objects.slice(0,100), renderer:{pixelRatio:window.__AL_DEBUG.renderer.getPixelRatio(),width:window.__AL_DEBUG.renderer.domElement.width,height:window.__AL_DEBUG.renderer.domElement.height}, camera:{pos:window.__AL_DEBUG.camera.position.toArray(),fov:window.__AL_DEBUG.camera.fov,aspect:window.__AL_DEBUG.camera.aspect}}
  })
  console.log(JSON.stringify(out,null,2))
  await browser.close(); await server.close()
})().catch(e=>{console.error(e);process.exitCode=1})
