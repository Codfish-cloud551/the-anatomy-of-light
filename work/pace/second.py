from pathlib import Path
p=Path('museum.js')
s=Path('work/pace/first.js').read_text()
i=s.index('const compileDummyGeo')
j=s.index('const roots=',i)
s=s[:i]+"""// Compile real geometry, including the screen's video material, against the lens target.
async function compileMaterialsAsync(root){
 const previous=r.getRenderTarget()
 let ready
 try{
  if(warmTarget&&!iso)r.setRenderTarget(warmTarget)
  ready=r.compileAsync(root,eye,scene)
 }finally{r.setRenderTarget(previous)}
 await ready
}
"""+s[j:]
i=s.index('  const __tc=')
j=s.index(' pending.set(k,p)',i)
s=s[:i]+"""  labelsDirty=true
  resolvedSet.add(k)
  r.shadowMap.needsUpdate=true;lastVisKey=''
  return group
 })
"""+s[j:]
s=s.replace('prepare(k,gapMs=0)','prepare(k)').replace('prepare(1,0)','prepare(1)').replace('photos.then(()=>compileMaterialsAsync(scene))','photos').replace(" marks.archCompile="," await compileMaterialsAsync(scene)\n marks.archCompile=").replace('frame:frame,shot:shot,loaded,jump:jump,routeSeek:routeSeek','frame,shot,loaded,jump,routeSeek')
p.write_text(s)
