const fs=require('fs')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
;(async()=>{
 const browser=await chromium.launch({channel:'chrome',headless:true})
 try{
 const p=await browser.newPage({viewport:{width:1440,height:900}})
 p.on('pageerror',console.error)
 await p.goto(require('url').pathToFileURL('index.html').href)
 await p.locator('#lift').waitFor()
 await p.waitForTimeout(1800)
 await p.locator('#lift').press('Enter')
 await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})
 console.log(await p.evaluate(()=>{
   const {r,scene,eye}=__sceneHandle,render=r.render.bind(r),gl=r.getContext()
   const full=new Map()
   scene.traverse(o=>{if(o.geometry?.userData.distant)full.set(o,o.geometry)})
   let last='',film,frame=0,probe=false,tris
   window.samples=[]
   const pixels=()=>{const data=new Uint8Array(gl.drawingBufferWidth*gl.drawingBufferHeight*4)
    gl.readPixels(0,0,gl.drawingBufferWidth,gl.drawingBufferHeight,gl.RGBA,gl.UNSIGNED_BYTE,data);return data}
   r.render=(o,c)=>{
    render(o,c)
    if(!document.body.hasAttribute('data-moving'))return
    if(o===scene){
     film=r.getRenderTarget()
     const key=[...full].map(([n,g])=>n.geometry===g?0:1).join('')
     frame++;probe=last!==key||frame%60===0
     last=key
     tris=r.info.render.triangles
    }else if(probe&&!r.getRenderTarget()){
     probe=false
     const a=pixels(),stash=[]
     for(const [n,g] of full){stash.push([n,n.geometry]);n.geometry=g}
     r.setRenderTarget(film);r.info.reset();render(scene,eye)
     const orig=r.info.render.triangles
     r.setRenderTarget(null);render(o,c)
     const b=pixels()
     for(const [n,g] of stash)n.geometry=g
     let sum=0,big=0,max=0
     for(let i=0;i<a.length;i+=4){
      let d=0
      for(let j=i;j<i+3;j++){const v=Math.abs(a[j]-b[j]);sum+=v;d=Math.max(d,v)}
      max=Math.max(max,d);if(d>10)big++
     }
     samples.push({frame,room:exhibitionMap.getState().current,last,tris,orig,mad:sum*4/(3*a.length),big,max})
    }
   }
   const raf=requestAnimationFrame
   let t=performance.now(),prev=-1
   window.requestAnimationFrame=f=>raf(now=>{if(now!==prev){prev=now;t+=34}f(t)})
   window.restored=()=>[...full].every(([n,g])=>n.geometry===g)
   return full.size
 }))
 await p.locator('#play').click()
 await p.waitForFunction(()=>samples.length>3&&!document.body.hasAttribute('data-moving'),null,{timeout:150000})
 const s=await p.evaluate(()=>({samples,restored:restored(),gl:__sceneHandle.r.getContext().getError()}))
 fs.writeFileSync(__dirname+'/samples.json',JSON.stringify(s,null,2))
 console.log(s.restored,s.gl,s.samples.length,s.samples.sort((a,b)=>b.mad-a.mad).slice(0,2))
 }finally{await browser.close()}
})()
