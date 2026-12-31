from pathlib import Path
def edit(name):
 return (Path('work/return/before')/name).read_text()
s=edit('exhibits.js').replace('    s.uniforms.stock=',r"""    s.uniforms.stalk={value:pbrTextures().bamboo.map}
    s.vertexShader='attribute float _sheet;varying float sheetWeight;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nsheetWeight=_sheet;')
    s.fragmentShader='uniform sampler2D stalk;varying float sheetWeight;\n'+s.fragmentShader
    s.uniforms.stock=""")
s=s.replace('float pw = smoothstep(.14, .72, paper);','float pw = smoothstep(.21,.72,max(smoothstep(.28,.83,sheetWeight),paper*.95));')
s=s.replace('        outgoingLight = mix(cane, paperLit, pw);',"""        // Tangents of latitude hoops and split vertical strips on the master globe.
        vec3 pos=worldP-vec3(0.,3.45,0.);
        float az=atan(pos.x,pos.z), alt=atan(pos.y,length(pos.xz));
        float h=worldP.y;
        vec4 band=abs(vec4(h)-vec4(1.82,2.63,3.49,4.34));
        float nearBand=min(min(band.x,band.y),min(band.z,band.w));
        nearBand=min(nearBand,min(abs(h-5.14),abs(h-5.55)));
        float hoop=1.-smoothstep(.033,.095,nearBand);
        float rad=length(pos);
        vec2 along=vec2(alt*1.4,az*2.228+rad*.94);
        vec2 around=vec2(az*1.91,alt*2.2+rad*.73);
        float wood=mix(texture2D(stalk,along).r,texture2D(stalk,around).r,hoop);
        cane*=vec3(.87,.91,.96)*clamp(1.+1.87*(wood-.525),.66,1.26);
        // Retain torn, translucent stock at the boundary, with broken fibres in world space.
        float edge=4.*pw*(1.-pw);
        float lip=smoothstep(.53,.94,sheetWeight)*(1.-smoothstep(.14,.68,paper));
        paperLit=mix(paperLit,vec3(.79,.145,.046)*fiber,lip*.37);
        float fuzz=clamp((fleck+.55*pulp)*9.,-.42,.42);
        pw=clamp(pw+edge*fuzz,0.,1.);
        vec3 rim=vec3(.78,.28,.102)*(.85+fuzz)*(.61+.5*sc);
        outgoingLight=mix(mix(cane,paperLit,pw),rim,edge*.36);""")
Path('exhibits.js').write_text(s)
s=edit('p7-textures.js')
i=s.index('    const fib =',s.index("key:'bamboo'"))
j=s.index('    return {h:',i)
s=s[:i]+"""    // Tile continuous fibres. A bamboo node crosses the grain.
    const warp = v + .003*(fbm(u,v,4,2,3411)-.5)
    const fibre = (x,y,seed) => vnoise(x*u,warp*y,y,seed)*(1-u)+vnoise(x*(u-1),warp*y,y,seed)*u
    const fib = fibre(6,128,4409)*.58 + fibre(14,384,4513)*.42
    const nodeDist = Math.abs(u-.29-.012*(fbm(u,v,6,2,413)-.5))
    const node = Math.exp(-Math.pow(nodeDist / .003, 2))
    const nodeRidge = Math.exp(-Math.pow((nodeDist - .005) / .004, 2))
    const tone = 182 + (fib - .5)*67 + (fibre(3,32,357)-.5)*19 - node*22 + nodeRidge*10
"""+s[j:]
Path('p7-textures.js').write_text(s)
s=edit('paper.js')
i=s.index('     float across=')
j=s.index('    `)',i)
s=s[:i]+"""     vec2 a=meridian*vec2(1.5,4.35),b=hoop*vec2(1.667,4.35);
     float pores=mix(texture2D(culm,a).r,texture2D(culm,b).r,1.-smoothstep(.014,.046,ring));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.218,.101),.61)*clamp(.97+1.85*(g-.526)+1.12*(pores-.526),.63,1.28);
"""+s[j:]
Path('paper.js').write_text(s)
Path('materials.js').write_text(edit('materials.js').replace('energy*occupied*.89','energy*occupied*.63'))
s=edit('近景对照.html').replace("(k.endsWith('-close')?'work/macro/before/':'work/lens/clean/')","'work/return/before/'").replace('work/macro/after/','work/return/after/').replace('nav.children[0].click()','nav.children[3].click()')
Path('近景对照.html').write_text(s)
Path('work/return/review.cjs').write_text(Path('work/macro/review.cjs').read_text().replace("path:'work/macro/","path:'work/return/"))

p=Path('work/return/full-run.cjs')
s=Path('work/macro/full-run.cjs').read_text().replace("server.url+(process.argv[2]==='before'?'/work/macro/baseline':'')+'/index.html'","process.argv[2]==='local'?require('url').pathToFileURL('index.html').href:server.url+'/index.html'")
p.write_text(s)
p=Path('build.cjs')
s=p.read_text().replace("'museum.js', 'lens.js', 'assets/macro/room.js'", "'museum.js', 'lens.js', 'p7-textures.js', 'assets/macro/room.js'")
p.write_text(s)
p=Path('tools/hands-film-qa.cjs')
s=p.read_text().replace("r.url().endsWith('.mp4')","/\\.mp4|local-film\\.js/.test(r.url())")
p.write_text(s)

