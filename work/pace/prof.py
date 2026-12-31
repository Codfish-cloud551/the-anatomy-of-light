from pathlib import Path
s=Path('work/pace/trace.cjs').read_text()
i=s.index('for(const key of [')
j=s.index('const fn=gl',i)
s=s[:i]+"""for(const key of new Set([...Object.getOwnPropertyNames(WebGL2RenderingContext.prototype),...Object.getOwnPropertyNames(WebGLRenderingContext.prototype)])){
   if(key==='constructor'||typeof gl[key]!=='function')continue
   """+s[j:]
s=s.replace('window.ops=[];',"""window.ops=[];
  for(const key of ['renderBufferDirect','setRenderTarget']){
   const f=r[key].bind(r)
   r[key]=(...args)=>{const t=performance.now();const out=f(...args);const ms=performance.now()-t;if(ms>10)ops.push([Math.round(t-begin),key,Math.round(ms),args[4]?.name,args[3]?.type]);return out}
  }
  """)
s=s.replace("await p.locator('#play').click()", """const c=await p.context().newCDPSession(p)
 await c.send('Profiler.enable')
 await p.locator('#play').click()
 await p.waitForTimeout(14700)
 await c.send('Profiler.start')
 await p.waitForTimeout(7000)
 const {profile}=await c.send('Profiler.stop')
 fs.writeFileSync('work/pace/profile.json',JSON.stringify(profile))
 console.log(await p.evaluate(()=>[ops.filter(x=>x[2]>15),longTasks,eventsLog.filter(x=>x[1]>30)]))
 return""")
Path('work/pace/prof.cjs').write_text(s)
