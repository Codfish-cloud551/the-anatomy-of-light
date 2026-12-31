from pathlib import Path
p=Path('work/radiance/bench.cjs')
s=p.read_text().replace("  const d=[]","  const d=[],queries=[],ext=gl.getExtension('EXT_disjoint_timer_query_webgl2')").replace('   tour.setScale(1)','''   const q=gl.createQuery()
   if(i>=4){queries.push(q);gl.beginQuery(ext.TIME_ELAPSED_EXT,q)}
   tour.setScale(1)
   if(i>=4)gl.endQuery(ext.TIME_ELAPSED_EXT)''').replace('  d.sort','''  for(let i=0;i<100&&!gl.getQueryParameter(queries.at(-1),gl.QUERY_RESULT_AVAILABLE);i++)await new Promise(r=>setTimeout(r,10))
  const gpu=queries.map(q=>gl.getQueryParameter(q,gl.QUERY_RESULT)/1e6).sort((a,b)=>a-b)
  if(gl.getParameter(ext.GPU_DISJOINT_EXT))throw Error("timer disjoint")
  d.sort''').replace('return {ms:', 'return {gpu,ms:').replace('results[key].timer','results[key].gpu[9]')
p.write_text(s)
