from pathlib import Path
s=Path('work/return/full-run.cjs').read_text().replace("await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})","""await p.waitForFunction(()=>window.tour?.admissionStatus().admitted && !document.querySelector('#loading'))
 if(process.argv[2].includes('warm'))await p.waitForFunction(()=>window.__warmDone,null,{timeout:90000})""").replace("window.longTasks=[]","""window.eventsLog=[];window.begin=performance.now();window.longTasks=[]
  const r=__sceneHandle.r, render=r.render.bind(r)
  r.render=(o,c)=>{
   const start=performance.now(),shadow=r.shadowMap.needsUpdate
   render(o,c)
   const ms=performance.now()-start
   if(ms>12||shadow) eventsLog.push([Math.round(start-begin),+ms.toFixed(1),shadow,r.info.render.triangles,!!window.__warmDone])
  }
  """).replace("return {longTasks:","return {eventsLog,delay:track[0][2]-begin,compile:window.__compileTrace,over33:real.filter(x=>x>33.4).length,over50:real.filter(x=>x>50).length,longTasks:").replace("console.log(stats)","console.log(stats.actualP95,stats.actualMax,stats.frames,stats.over33,stats.over50,stats.delay,stats.slow.slice(0,6))")
Path('work/pace/test.cjs').write_text(s)
