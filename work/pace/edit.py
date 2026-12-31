from pathlib import Path
p=Path('museum.js')
s=Path('work/pace/before/museum.js').read_text()
s=s.replace(',bgWarm=null','').replace("const afterWarm=fn=>async(...a)=>{if(bgWarm){try{await bgWarm}catch{}}return fn(...a)}\n","")
for fn in ['frame','shot','jump','routeSeek']:s=s.replace('afterWarm('+fn+')',fn)
s=s.replace(' await Promise.all([compileMaterialsAsync(scene,0),prepare(0,0)])',""" // Decode the remaining exhibits while the entrance and its materials are prepared.
 const photos=PUBLIC_EDITION?Promise.resolve():loadFieldArt().then(()=>{fieldReady=true}).catch(()=>{})
 await Promise.all([prepare(0),prepare(1),prepare(3),prepare(5),photos.then(()=>compileMaterialsAsync(scene))])""")
i=s.index(' reportStage?.(\'正在点亮序厅')
j=s.index('   // Upload static',i)
k=s.index('   if(!playing)',j)
l=s.index('function museumHomeUrl',k)
s=s[:i]+""" reportStage?.('正在准备动线和灯光…',.82)
"""+'\n'.join(line[2:] for line in s[j:k].splitlines())+"""
 reportStage?.('正在点亮序厅…',.94)
 await calibrateRenderScale()
 await jump(0)
 marks.jump0=+(performance.now()-t0).toFixed(1);marks.end=marks.jump0;window.__startMs=marks
 window.__warmDone=true
 $('#loading')?.remove()
}
"""+s[l:]
s=s.replace(" let last=performance.now()"," let last=0,carry=0").replace('  const dt=Math.min(.08,Math.max(0,(now-last)*.001));last=now',"""  // Spread brief timing spikes across frames. Never jump forward after a hidden tab.
  const elapsed=last?Math.max(0,now-last):0
  last=now
  if(elapsed>180)carry=0
  const budget=Math.min(50,elapsed)+carry
  const stepMs=Math.min(34,budget*.55)
  carry=Math.min(42,budget-stepMs)
  const dt=stepMs*.001""")
p.write_text(s)

