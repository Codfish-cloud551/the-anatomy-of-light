from pathlib import Path
p=Path('work/radiance')
s=(p/'shoot.cjs').read_text(encoding='utf8')
(p/'bench.cjs').write_text(s[:s.index(' for(const k')]+"""
 const results={}
 for(const key of ['entry','master','detail','archive','lit']){
 results[key]=await p.evaluate(async key=>{
  await tour.shot(key)
  const {r,scene}=__sceneHandle,gl=r.getContext(),pixel=new Uint8Array(4)
  const lights=[]
  scene.traverse(o=>{if(o.isLight)lights.push(o.intensity)})
  const d=[]
  for(let i=0;i<22;i++){
   const t=performance.now()
   tour.setScale(1)
   gl.readPixels(0,0,1,1,gl.RGBA,gl.UNSIGNED_BYTE,pixel)
   if(i>=4)d.push(performance.now()-t)
  }
  d.sort((a,b)=>a-b)
  return {ms:d[9],d,lights,gl:gl.getError(),timer:!!gl.getExtension('EXT_disjoint_timer_query_webgl2')}
 },key)
 console.log(key,results[key].ms,results[key].gl,results[key].timer)
 }
 fs.writeFileSync(path.join(__dirname,process.argv[2]+'.json'),JSON.stringify(results))
"""+s[s.index('}finally'):],encoding='utf8')
