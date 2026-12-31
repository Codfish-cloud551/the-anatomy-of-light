from pathlib import Path
def patch(file,*edits):
 s=(Path('work/radiance/before')/file).read_text(encoding='utf8')
 for a,b in edits:
  assert s.count(a)==1,a
  s=s.replace(a,b)
 Path(file).write_text(s,encoding='utf8')
patch('museum.js',('r.toneMappingExposure=1.04',r"""// Keep light counts constant during room fades. Skip disabled lights before sampling shadows.
T.ShaderChunk.lights_fragment_begin=T.ShaderChunk.lights_fragment_begin.replace(
 /get(?:Point|Spot|Directional)LightInfo\( (\w+),[\s\S]*?RE_Direct\([^;]+;/g,
 (block,light)=>`if (any(notEqual(${light}.color, vec3(0.)))) {
   ${block.replace('RE_Direct(', 'if (directLight.visible) RE_Direct(')}
 }`)
r.toneMappingExposure=1.04"""))
patch('exhibits.js',('vec2 along=vec2(alt*1.4,az*2.228+rad*.94);','''// Vary longitudinal grain per split, reducing the repeated transverse node marks.
        float phase=sin(az*5.+1.2)+.37*sin(az*9.);
        vec2 along=vec2(alt*.63+phase*.06,az*3.2+rad*.68);'''),('vec2 around=vec2(az*1.91,alt*2.2+rad*.73);','vec2 around=vec2(az*.955+.17*h,alt*3.4+rad*.62);'),('cane*=vec3(.87,.91,.96)*clamp(1.+1.87*(wood-.525),.66,1.26);','''float seam=4.*hoop*(1.-hoop);
        float grain=clamp(1.+2.15*(wood-.525),.64,1.26);
        cane*=vec3(.81,.87,.96)*grain*(1.-.12*seam);
        cane+=totalSpecular*vec3(.12,.09,.053)*grain;'''),('float fuzz=clamp((fleck+.55*pulp)*9.,-.42,.42);','''// Resolve the ragged pulp at close range and soften it with the texture mip chain.
        float strand=texture2D(stock,vec2(sheet.x*5.1+sheet.y*1.8,sheet.y*2.8)).r-.82;
        float fuzz=clamp((fleck+.55*pulp+strand*.92)*8.,-.46,.46);'''),('vec3 rim=vec3(.78,.28,.102)*(.85+fuzz)*(.61+.5*sc);\n        outgoingLight=mix(mix(cane,paperLit,pw),rim,edge*.36);','''float fringe=4.*pw*(1.-pw);
        float torn=clamp(.36+12.*strand+5.*fleck,0.,1.);
        vec3 rim=vec3(.83,.45,.20)*(.64+.6*sc)*fiber;
        vec3 base=mix(cane,paperLit,pw);
        outgoingLight=mix(base*(1.-.22*edge*(1.-pw)),rim,fringe*torn*.56);'''),('cinnabar-v6','cinnabar-v7'))
