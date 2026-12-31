from pathlib import Path
p=Path('work/pace/test.cjs')
s=p.read_text().replace("const r=__sceneHandle.r, render=r.render.bind(r)","""const r=__sceneHandle.r, render=r.render.bind(r)
  window.ops=[];window.frames=[]
  const gl=r.getContext()
  for(const key of ['drawElements','drawArrays','drawElementsInstanced','useProgram','shaderSource','uniformMatrix4fv','bindBuffer','bindTexture','texSubImage2D','texImage2D','bufferData','bufferSubData','generateMipmap','blitFramebuffer','getProgramParameter','clear','bindVertexArray','bindFramebuffer','viewport','getUniformLocation','enable','disable','uniform1f','uniform3f']){
   const fn=gl[key].bind(gl)
   gl[key]=(...args)=>{const t=performance.now();const out=fn(...args);const ms=performance.now()-t;if(ms>6)ops.push([Math.round(t-begin),key,Math.round(ms)]);return out}
  }""").replace("const start=performance.now(),shadow=", "if(o.isScene)frames.push(performance.now());const start=performance.now(),shadow=").replace('return {eventsLog,','''const actual=frames.slice(1).map((t,i)=>t-frames[i]).sort((a,b)=>a-b)
  return {startup:__startMs,ops,rendered:[frames.length,actual[Math.floor(actual.length*.95)],actual.at(-1),actual.filter(dt=>dt>33.4).length],eventsLog,''')
Path('work/pace/trace.cjs').write_text(s)
