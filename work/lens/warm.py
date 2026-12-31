from pathlib import Path
p=Path('museum.js')
s=p.read_text('utf8').replace('const compileDummyGeo=', '''// Compile for linear offscreen output when the optical pass is active.
const warmTarget=renderLens?new T.WebGLRenderTarget(1,1):null
const compileDummyGeo=''').replace('  await r.compileAsync(g,eye,scene)','''  const previous=r.getRenderTarget()
  let ready
  try{
   if(warmTarget&&!iso)r.setRenderTarget(warmTarget)
   ready=r.compileAsync(g,eye,scene)
  }finally{r.setRenderTarget(previous)}
  await ready''')
p.write_text(s,'utf8')
