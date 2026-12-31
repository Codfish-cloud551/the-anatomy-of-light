from pathlib import Path
p=Path('tools/macro-bake.py')
s=p.read_text()
s=s.replace('point=Vector(xyz);d=(light-point).normalized()\n    _,_,idx,dist=cast(point+d*.006,d,(light-point).length)\n    if idx is not None:source=.18 if kind[idx]<int(key==\'lotusHero\')+1 else .54','''point=Vector(xyz)
    source=0
    for delta in D[::4]:
     L=light+delta*.19-point;d=L.normalized()
     _,_,idx,dist=cast(point+d*.006,d,L.length)
     source+=(1. if idx is None else .18 if kind[idx]<int(key=='lotusHero')+1 else .54)/10''')
s=s.replace('  avg=adjacency(f,len(v))','''  avg=adjacency(f,len(v))
  if key=='lotusHero' and mi>=2:
   for _ in range(3):out=.54*out+.46*avg(out)''')
s=s.replace('    base=len(V)\n','')
p.write_text(s)
p=Path('exhibits.js')
s=p.read_text().replace("node.parent?.name==='C'","(node.parent?.name==='C'||node.parent?.parent?.name==='C')").replace("  const done=new Set()\n  root.traverse", "  root.traverse").replace("export function installChapter", "const done=new WeakSet()\nexport function installChapter")
s=s.replace("const done=new WeakSet()", "const bakedMaterials=new WeakSet()").replace("done.has(node.material)","bakedMaterials.has(node.material)").replace("done.add(mat)","bakedMaterials.add(mat)")
s=s.replace('vec3(1.95, 1.12, .38) * (.16 + .92 * spot)','vec3(1.52, .79, .28) * (.13 + .84 * spot)')
p.write_text(s)
p=Path('paper.js')
s=p.read_text().replace('if(rib){m.color.setRGB(.92,.79,.64);return}',r"""if(rib){
   m.color.setRGB(.92,.79,.64)
   m.customProgramCacheKey=()=>'split-cane'
   m.onBeforeCompile=s=>{
    s.uniforms.culm={value:pbrTextures().bamboo.map}
    s.vertexShader='varying vec3 caneP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\ncaneP=position;')
    s.fragmentShader='uniform sampler2D culm;varying vec3 caneP;\n'+s.fragmentShader.replace('#include <map_fragment>',`
     #include <map_fragment>
     vec3 dir=normalize(caneP);
     float lat=asin(clamp(dir.y,-1.,1.));
     float lon=atan(dir.x,dir.z);
     float ring=min(min(abs(lat+.814),abs(lat+.336)),min(abs(lat-.135),abs(lat-.69)));
     float radius=length(caneP);
     vec2 meridian=vec2(.52*lat,lon*.955+radius*1.21);
     vec2 hoop=vec2(lon*.477,lat*1.8+radius*1.34);
     float g=mix(texture2D(culm,meridian).r,texture2D(culm,hoop).r,1.-smoothstep(.014,.046,ring));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.38,.224,.105),.32)*clamp(.98+1.84*(g-.526),.68,1.22);
    `)
   }
   return
  }""")
p.write_text(s)
p=Path('lotus.js')
s=p.read_text().replace('outgoingLight+=diffuseColor.rgb*vec3(.43,.31,.18)*(.044+core);','''float wrap=.24+.76*abs(dot(normal,normalize(vViewPosition)));
          outgoingLight+=diffuseColor.rgb*vec3(.46,.32,.19)*(.044+core)*wrap;''')
p.write_text(s)
