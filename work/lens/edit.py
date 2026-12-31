from pathlib import Path
def edit(file,*pairs):
 p=Path(file)
 s=(Path('work/lens/before')/p).read_text('utf8')
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b,1)
 p.write_text(s,'utf8')
edit('museum.js',("import * as T from 'three'","import * as T from 'three'\nimport {makeLens} from './lens.js'"),('const orth=new','const renderLens=makeLens(r,eye,T.ShaderChunk.tonemapping_fragment)\nconst orth=new'),(' r.render(scene,eye)',' if(renderLens)renderLens(scene,target)\n else r.render(scene,eye)'))
edit('build.cjs',("'museum.js', 'architecture.js'","'museum.js', 'lens.js', 'architecture.js'"))

edit('museum.js',("import * as T from 'three'","import * as T from 'three'\nimport {makeLens} from './lens.js'"),('const orth=new','const renderLens=makeLens(r,eye,T.ShaderChunk.tonemapping_fragment)\nconst orth=new'),(' r.render(scene,eye)',' if(renderLens)renderLens(scene,target)\n else r.render(scene,eye)'),('fixedScale=1,active','walkScale=1,fixedScale=1,active'),('1.5)*fixedScale','1.5)*(playing?walkScale:fixedScale)'),('fixedScale=Math.max(.65,Math.min(1,Math.floor(sc*20)/20))','walkScale=Math.max(.65,Math.min(1,Math.floor(sc*20)/20))\n fixedScale=Math.min(1,Math.max(walkScale,Math.sqrt(52/Math.max(1,estMs))))'),('fixedScale:fixedScale','walkScale,fixedScale:fixedScale'),('3840*2160*.68','2560*1440'))
edit('exhibits.js',("import slots", "import {pbrTextures} from './p7-textures.js'\nimport slots"),
('prev(s, r)','''prev(s, r)
    s.uniforms.stock={value:pbrTextures().paper.map}
    s.fragmentShader='uniform sampler2D stock;\\n'+s.fragmentShader'''),
('float fiber = clamp(.73 + .57 * dye.g, .72, 1.22);','''vec2 sheet=vec2(worldP.x+.51*worldP.z,worldP.y-.29*worldP.z);
        float pulp=texture2D(stock,sheet*.64).r-.82;
        float fleck=texture2D(stock,sheet*2.4).r-.82;
        float fiber = clamp(.68 + .61*dye.g + 2.65*pulp + 1.55*fleck,.57,1.27);'''),
('vec3(.54, .036, .015)','vec3(.46,.025,.011)'),('vec3(.98, .145, .040)','vec3(1.10,.112,.026)'),
('vec3(.81,.75,.71)','vec3(.55,.48,.41)*(.84+.22*smoothstep(.25,.77,dye.r))'),('.46*max(cane.r-.32','.73*max(cane.r-.32'),
('color.multiplyScalar(1.06)','color.multiplyScalar(.63)'),('diffuseColor.rgb * .2 + vec3(.018, .016, .013)','diffuseColor.rgb * .123 + vec3(.009, .007, .005)'))
edit('paper.js',('import * as T', "import {pbrTextures} from './p7-textures.js'\nimport * as T"),('1.13,.98,.81','.92,.79,.64'),('s.uniforms.power=power','s.uniforms.power=power\n   s.uniforms.stock={value:pbrTextures().paper.map}'),('uniform float power;','uniform sampler2D stock;uniform float power;'),('vec3 base=diffuseColor.rgb;','''vec2 sheet=p.xy+vec2(.67,-.45)*p.z;
    float pulp=texture2D(stock,sheet*.88).r-.82;
    float strand=texture2D(stock,sheet*2.6).r-.82;
    float weight=clamp(1.+pulp*1.92+strand*1.48,.71,1.24);
    vec3 base=diffuseColor.rgb*weight;'''),('outgoingLight*(.72-.52*power)','outgoingLight*(.72-.52*power)*weight'))
edit('lotus.js',('import * as T',"import {pbrTextures} from './p7-textures.js'\nimport * as T"),("s.vertexShader='varying vec3 petalP;", "s.uniforms.stock={value:pbrTextures().paper.map}\n      s.vertexShader='varying vec3 petalP;"),('uniform float core; varying vec3 petalP;', 'uniform sampler2D stock;uniform float core; varying vec3 petalP;'),('vec3 transmitted=base*filterColor','''float density=texture2D(stock,vMapUv*vec2(2.7,3.8)).r-.82;
        vec3 transmitted=base*clamp(1.+1.86*density,.77,1.19)*filterColor'''))
edit('materials.js',('float u = aoWp.x + aoWp.z;', '''float u = aoWp.x + aoWp.z;
        // Mineral aggregate and slab-to-slab variation, independent of mesh UV seams.
        vec2 slab=vec2(u,aoWp.y);
        vec3 pores=texture2D(map,slab*.84).rgb;
        float drift=fract(sin(floor(u/1.8+.5)*13.35)*924.62);
        outgoingLight*=clamp(1.+(pores.r-.209)*1.84+(drift-.5)*.094,.79,1.2);'''),
('outgoingLight *= .84 - .19*max(grout.x,grout.y);','''float aggregate=texture2D(map,flWp.xz*.76).r-.209;
          outgoingLight *= (.84 - .19*max(grout.x,grout.y))*clamp(1.+aggregate*1.77,.81,1.21);'''))
s=Path('work/lens/hdr.js').read_text('utf-8-sig').replace('gl.RGBA16F','gl.R11F_G11F_B10F').replace('type:T.HalfFloatType','type:T.UnsignedInt101111Type,format:T.RGBFormat').replace('i<16','i<12').replace('.5)/16.', '.5)/12.').replace('sum*.112','sum*.135').replace('renderer.render(quad,camera)','''const reset=renderer.info.autoReset
  renderer.info.autoReset=false
  renderer.render(quad,camera)
  renderer.info.autoReset=reset''')
Path('lens.js').write_text(s,'utf8')
edit('architecture.js',('38.6,6.8,5.75, 36.5,6.8,1.8, 0xfff6e9, .79, .9, 77','38.4,.6,5.55, 36.6,3.2,1.7, 0xfff2dd, .57, .94, 39'),('41.4,1.0,5.75, 42.6,4.6,1.65, 0xfff6e9, .73, .86, 122','41.9,4.3,5.55, 43.02,7.15,1.55, 0xfff4e5, .6, .93, 53'),('const beam = new T.Mesh(beamGeo, lib.wood)','const beam = new T.Mesh(beamGeo, lib.woodWarm)'),('vec3(.024,.022,.019)*exp(-.13*q.x*q.x-.058*pow(abs(seatP.z-25.),2.))','vec3(.053,.044,.035)*exp(-.083*q.x*q.x-.15*pow(abs(seatP.z-26.6),2.))'),('0xdce6ff, .94, .94, 32','0xe0e7ff, .94, .94, 22'))
edit('facilities.js',('const cushions = [], backs', '''// Velvet pile has a brighter grazing lobe and a darker seam around the padded back.
  seatMat.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 cushion;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\n cushion=position;')
    s.fragmentShader='varying vec3 cushion;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      float seam=min(.29-abs(cushion.x),.32-abs(cushion.y));
      float glint=pow(clamp(1.-abs(dot(normal,normalize(vViewPosition))),0.,1.),2.);
      outgoingLight+=diffuseColor.rgb*(.062+.54*glint)*smoothstep(-.36,.32,cushion.y);
      outgoingLight*=1.-.47*exp(-210.*abs(seam-.034));
      #include <opaque_fragment>`)
  }
  const cushions = [], backs'''),
('const capItems = [], stileItems', '''// Soft shadow below each projecting metal profile. Calculate in panel coordinates.
  const frameShade=[]
  lib.linen.onBeforeCompile=s=>{
    s.vertexShader='varying vec3 linenP;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\nlinenP=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader='varying vec3 linenP;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
      outgoingLight*=.63+.37*smoothstep(.02,1.65,linenP.y);
      ${frameShade.join('\\n')}
      #include <opaque_fragment>`)
  }
  const capItems = [], stileItems'''),
('const artLift = (botMat - topMat) * .5','''const artLift = (botMat - topMat) * .5
    const [fx,fy]=panelFrontPoint(p,u,.07,zc)
    frameShade.push(`{
      vec3 d=linenP-vec3(${fx},${zc},${-fy});
      vec2 q=vec2(dot(d.xz,vec2(${Math.cos(p.angle)},${-Math.sin(p.angle)})),d.y+.036);
      float edge=length(max(abs(q)-vec2(${W/2},${H/2}),0.));
      if(dot(d,d)<2.)outgoingLight*=1.-.49*exp(-edge*28.);
    }`)'''))
edit('hands-film.internal.js',('color:0xffffff, emissive:0xffffff','color:0x494949, emissive:0xffffff'),('smat.emissiveIntensity = .9','smat.emissiveIntensity = .77'))
p=Path('architecture.js')
s=p.read_text('utf8').replace('.57, .94, 39','.57, .94, 27').replace('.6, .93, 53','.6, .93, 37')
p.write_text(s,'utf8')
p=Path('museum.js')
s=p.read_text('utf8').replace('T.ShaderChunk.tonemapping_fragment=`\n#ifdef TONE_MAPPING','const response=`').replace('\n#endif`\nr.toneMappingExposure',"`\nT.ShaderChunk.tonemapping_fragment=`#ifdef TONE_MAPPING\n${response}\n#endif`\nr.toneMappingExposure").replace('makeLens(r,eye,T.ShaderChunk.tonemapping_fragment)','makeLens(r,eye,response)')
p.write_text(s,'utf8')
p=Path('lens.js')
s=p.read_text('utf8').replace("curve.replace('#ifdef TONE_MAPPING','').replace('#endif','').replaceAll","curve.replaceAll").replace("if(!renderer.extensions.has('EXT_color_buffer_float')||","if(!renderer.extensions.has('EXT_color_buffer_float')||").replace("!gl.getInternalformatParameter(gl.RENDERBUFFER,gl.R11F_G11F_B10F,gl.SAMPLES).includes(4)","!gl.getInternalformatParameter(gl.RENDERBUFFER,gl.R11F_G11F_B10F,gl.SAMPLES)?.includes(4)")
p.write_text(s,'utf8')
