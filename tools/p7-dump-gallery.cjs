const fs=require('fs'),path=require('path')
const {chromium}=require('D:/Codex/deliveries/Ruins-of-an-Ideal-Life/GitHub-Public/web/node_modules/playwright-core')
const {startServer}=require('./http-server.cjs')
;(async()=>{
 const out=path.resolve('proof/p7-gallery-shell');fs.mkdirSync(out,{recursive:true})
 const srv=await startServer(process.cwd(),{cache:'aggressive'})
 const b=await chromium.launch({channel:'chrome',headless:true,args:['--disable-background-networking']})
 const p=await b.newPage({viewport:{width:1400,height:1000}})
 p.on('pageerror',e=>console.error('pageerror',e.message))
 await p.goto(srv.url+'/index.html')
 // Load gallery via internal module script? Easier: use a dedicated blank page that loads data/gallery.js and Three from data? Three isn't global.
 // Instead run inside the exhibition page via dynamic import of bundled? Bundled code is inline. Use existing scene by jumping to 01 and overriding materials at runtime via inspect? We didn't expose scene mutation.
 // Alternative: use the exhibition's own read('gallery') indirectly by loading index.html and calling tour internals — add temporary export not needed if we use window.tour.inspect + a custom evaluate on scene via THREE from renderer? Expose scene in inspect temporarily? We'll use a small standalone HTML harness built on the fly with esbuild!
 await b.close();await srv.close()
})()
