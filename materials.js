import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'
import {lightGLSL, lotusMask} from './lightroom.js'
import {pbrTextures, prewarmPbrTexturesAsync} from './p7-textures.js'

import roomData from './assets/macro/room.js'
// Linear RGB diffuse return (sqrt encoded), alpha is local enclosure. One trilinear sample.
const roomBytes=Uint8Array.from(atob(roomData),c=>c.charCodeAt(0))
const grid=new T.Data3DTexture(roomBytes,64,12,64)
grid.minFilter=grid.magFilter=T.LinearFilter
grid.needsUpdate=true
export function roomBounce(m){
 const previous=m.onBeforeCompile,key=m.customProgramCacheKey()
 m.customProgramCacheKey=()=>key+'-volume'
 m.onBeforeCompile=(s,r)=>{
  previous.call(m,s,r)
  s.uniforms.galleryGrid={value:grid}
  s.vertexShader='varying vec3 probePoint;\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    probePoint=(modelMatrix*vec4(position+.58*normal,1.)).xyz;`)
  s.fragmentShader='varying vec3 probePoint;uniform highp sampler3D galleryGrid;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec4 gi=texture(galleryGrid,(probePoint+vec3(13.,.04,29.))/vec3(64.,12.,64.));
   vec3 energy=gi.rgb*gi.rgb;
   float occupied=1.-.46*gi.a;
   outgoingLight*=occupied;
   outgoingLight+=diffuseColor.rgb*energy*occupied*.63;
   #include <opaque_fragment>`)
 }
}
let noise
// Plan-space occlusion, shared by the floor and perpendicular wall returns.
let wallMask
function grain(){
  if (noise) return noise
  let seed = 821
  const bytes = new Uint8Array(256 * 256)
  for (let j = 0; j < bytes.length; j++) { seed = seed * 16807 % 2147483647; bytes[j] = seed % 256 }
  noise = new T.DataTexture(bytes, 256, 256, T.RedFormat)
  noise.wrapT = noise.wrapS = T.RepeatWrapping
  noise.magFilter = noise.minFilter = T.LinearFilter; noise.needsUpdate = true
  return noise
}

export function concrete(m,levels){
 m.onBeforeCompile=s=>{
  s.uniforms.grit={value:grain()}
  s.uniforms.study=levels.form;s.uniforms.focus=levels.focus
  s.uniforms.ignition=levels.lotus
  s.uniforms.lotusMask=lotusMask
  s.vertexShader='varying vec3 wp,wn;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nwp=(modelMatrix*vec4(position,1.)).xyz;wn=normalize(mat3(modelMatrix)*normal);')
  s.fragmentShader=`varying vec3 wp,wn;uniform sampler2D grit;uniform float focus,study;uniform float ignition;uniform sampler2D lotusMask;
 float n(vec2 p){return texture2D(grit,p/256.).r-.5;}
 float pool(vec2 q){return exp(-dot(q,q));}
 float boxDist(vec2 p,vec2 b){vec2 a=abs(p)-b;return length(max(a,0.))+min(max(a.x,a.y),0.);}
 float ao(float d){return 1.-.6*exp(-max(0.,d)*9.)-.32*exp(-max(0.,d)*1.9);}
 float vis(float index){return float(focus<0.||focus==index);}
 `+s.fragmentShader.replace('#include <opaque_fragment>',`
  vec2 p=wp.xz;
  float y=wp.y;
  vec2 uv=abs(wn.y)>.5?p:vec2(abs(wn.x)>.5?wp.z:wp.x,y);
  float grain=n(uv*137.)*.078+n(uv*43.)*.057+n(uv*10.)*.046+n(uv*2.4)*.061+n(uv*.83)*.083;
  vec2 tile=abs(fract((uv+.023)/vec2(3.6,2.4))-.5);
  float joint=smoothstep(.496,.5,max(tile.x,tile.y));
  float shade=(.56+.44*smoothstep(.0,1.9,y))*(.79+.21*smoothstep(.0,.23,y));
  float floorMask=step(.8,wn.y)*(1.-step(.015,y));
  vec3 L=outgoingLight;
  if(p.y>13.&&p.x<4.){
    float runner=pool(vec2(p.x*.55,0.))+.7*pool(vec2(p.x*.32,(p.y-14.)*.22));
    L*=.42+.58*runner;
    L+=vec3(.048,.037,.027)*(1.-smoothstep(.0,.9,y))*exp(-abs(abs(p.x)-3.49)*1.96)*pow(max(0.,cos((p.y-17.36)*1.025)),6.);
  }
  if(p.x>=21.9&&p.y>4.85){
    // Surface illumination relative to the lab's single roof opening and its beam spacing.
    vec2 q=p-vec2(31.5,17.8);
    float roofGap=q.x-2.87+y*.31;
    float windowLight=1.-smoothstep(1.28,2.14,abs(roofGap));
    float bay=abs(fract((q.y-1.07-.12*y)/5.1)-.5);
    float wash=pool(vec2(q.x*.197,(y-7.5)*.18));
    float sun=windowLight*smoothstep(.013,.11,bay);
    float deck=step(.8,wn.y);
    vec2 island=p-vec2(30.99,18.74);
    island=mat2(.98143,.191805,-.191805,.98143)*island;
    float run=clamp(island.x,-3.46,2.74);
    float foot=length(island-vec2(run,0.))-(.79+(run+3.46)*.09355);
    float pier=boxDist(p-vec2(44.63,13.34),vec2(1.14,.52));
    float endwall=boxDist(p-vec2(31.58,8.52),vec2(6.8,.23));
    float edge=min(min(p.x-22.,46.-p.x),min(p.y-5.,30.-p.y));
    float lightA=pool((p-vec2(27.24,14.87))*.33);
    float lightB=pool((p-vec2(33.75,18.15))*.41);
    float lightC=pool((p-vec2(39.11,13.08))*.29);
    float exhibit=.38*lightA+.75*lightB+(.2+.33*study)*lightC;
    float desk=pool(island*vec2(.21,.42));
    float north=pool(vec2((p.x-43.57)*.38,(y-5.)*.28));
    float vault=smoothstep(7.5,9.64,y);
    float bounce=pool(vec2((p.x-29.)*.24,(y-3.)*.25));
    float beam=.147+.38*wash+.42*north+.29*bounce+.31*sun+.166*desk+.85*exhibit;
    float grazing=pool(vec2((p.x-26.9+.42*(y-3.))*1.28,(y-4.6)*.26));
    L*=beam*mix(1.,.47,vault);
    L+=vec3(.115,.102,.086)*grazing*(1.-deck);
    if(abs(wn.x)>.9&&p.x>44.5)L*=.69;
    if(endwall<.04)L*=.48+.54*smoothstep(.0,6.6,y);
    L+=vec3(.042,.036,.029)*(wash+.52*sun+.51*bounce+.56*north+1.7*exhibit);
    L+=vec3(.08,.032,.012)*study*lightC;
    if(floorMask>.5){
     vec3 V=normalize(cameraPosition-wp);
     vec2 slope=V.xz/max(.12,V.y);
     float jitter=grain*.84;
     vec2 refl=p-slope*(3.12+jitter);
     float silk=pool((refl-vec2(33.75,18.15))*.41)*vis(1.);
     float glow=pool((p-slope*(5.83+jitter)-vec2(39.11,13.08))*.39)*vis(2.);
     float sky=pool(vec2((refl.x-31.5)*.4,(refl.y-15.)*.06));
     L+=(vec3(.14,.058,.021)*(silk+glow*(.35+.81*study))+vec3(.04)*sky)*(.86+1.65*grain);
     L*=ao(min(min(foot,pier),min(endwall,edge)))*(.74+.26*smoothstep(0.,1.1,foot));
    }
    if(y>.109&&y<.87&&foot<.06)L*=.48+.52*smoothstep(.09,.61,y);
    if(deck<.5){
     vec2 grid=abs(fract(uv/vec2(2.45,1.22))-.5);
     float hole=1.-smoothstep(.012,.024,length(abs(grid*vec2(2.45,1.22))-vec2(.92,.362)));
     joint=y>.87?1.24*smoothstep(.492,.5,max(grid.x,grid.y))+5.9*hole:0.;
     grain+=n(uv*vec2(27.,.8))*.062+n(uv*.52)*.13;
    }
    grain+=.12*n(uv*4.7)+.092*n(uv*26.5)+.099*n(uv*.76);
    L*=vec3(1.,.984,.965);
  }else if(p.x>13.7&&p.x<35.12&&p.y<-3.9){
    ${lightGLSL}
  }else if(p.x>35.){
   // Curated wall-washer pools and soft contact grounding; no extra realtime lights.
   float wall=1.-step(.72,abs(wn.y));
   float w1=pool((p-vec2(36.7,-3.0))*vec2(.38,.25));
   float w2=pool((p-vec2(42.8,-7.2))*vec2(.38,.25));
   float w3=pool((p-vec2(36.5,-12.2))*vec2(.52,.28));
   float w4=pool((p-vec2(42.9,-12.3))*vec2(.55,.32))*.55;
   float wash=w1*.92+w2+w3*.86+w4;
   L*= .73+.07*cos(p.y*.55)+wash*.26;
   L+=vec3(.042,.040,.036)*wash*(.34+.66*wall);
   if(floorMask>.5){
    vec2 d1=p-vec2(36.6,-3.2),d2=p-vec2(43.02,-7.15),d3=p-vec2(36.45,-12.2);
    float u1=d1.x*cos(.38)-d1.y*sin(.38),n1=d1.x*sin(.38)+d1.y*cos(.38);
    float u2=d2.x*cos(-.36)-d2.y*sin(-.36),n2=d2.x*sin(-.36)+d2.y*cos(-.36);
    float u3=d3.x*cos(.22)-d3.y*sin(.22),n3=d3.x*sin(.22)+d3.y*cos(.22);
    float c=min(min(boxDist(vec2(u1,n1),vec2(1.42,.23)),boxDist(vec2(u2,n2),vec2(1.47,.23))),boxDist(vec2(u3,n3),vec2(.86,.23)));
    L*=.88+.12*smoothstep(0.,.42,c);
   }
  }
  L*=mix(shade,1.,max(wn.y,0.));
  outgoingLight=L*(1.+grain-joint*.055)*vec3(1.,.99,.97);
  #include <opaque_fragment>`)
 }
}

function std(set, opts = {}) {
  const m = new T.MeshStandardMaterial({
    map: set?.map || null,
    normalMap: set?.normalMap || null,
    roughnessMap: set?.roughnessMap || null,
    roughness: opts.roughness ?? 1,
    metalness: opts.metalness ?? 0,
    color: opts.color ?? 0xffffff,
    envMapIntensity: opts.envMapIntensity ?? .35,
    side: opts.side ?? T.FrontSide,
  })
  if (set?.normalMap && opts.normalScale != null) m.normalScale.set(opts.normalScale, opts.normalScale)
  if (opts.name) m.name = opts.name
  return m
}

// Subtle physically-placed contact AO & corner darkening on diffuse albedo (preserves PBR specular response).
function addContactAO(m, opts = {}) {
  const strength = opts.strength ?? .45
  const prev = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    if (prev) prev(s, r)
    s.vertexShader = 'varying vec3 aoWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\naoWp=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = 'varying vec3 aoWp;\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      {
        float floorD = max(0., aoWp.y);
        float wallAo = mix(${(1 - strength).toFixed(3)}, 1., smoothstep(0., 1.15, floorD));
        diffuseColor.rgb *= wallAo;
      }`)
    if (m.name === 'fairWall' || m.name === 'fairWallWarm') {
      s.uniforms.wallMask = {value:wallMask}
      s.uniforms.warmPaper=opts.power
      s.fragmentShader = 'uniform float warmPaper;uniform sampler2D wallMask;\n'+s.fragmentShader
      s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
        float u = aoWp.x + aoWp.z;
        // Mineral aggregate and slab-to-slab variation, independent of mesh UV seams.
        vec2 slab=vec2(u,aoWp.y);
        vec3 pores=texture2D(map,slab*.84).rgb;
        float drift=fract(sin(floor(u/1.8+.5)*13.35)*924.62);
        outgoingLight*=clamp(1.+(pores.r-.209)*1.84+(drift-.5)*.094,.79,1.2);
        float y = aoWp.y;
        float joint = abs(fract(u / 1.8 + .5) - .5) * 1.8;
        float px = max(.002, fwidth(u));
        float reveal = 1. - smoothstep(.001, .004 + px, joint);
        float scallop = .5 + .5*cos(1.38*u+.43*sin(u*.68));
        float wash = exp(-.32*(y-3.45)*(y-3.45)) * (.62 + .38*scallop);
        wash *= aoWp.z > 13. && aoWp.x < 22. ? .24 : 1.;
        if(aoWp.x < 4. && aoWp.z > 13.) wash += .045;
        if(aoWp.x > 22. && aoWp.z > 5.) {
          float windowDist = abs(aoWp.x-31.5);
          vec3 delta=aoWp-vec3(39.11,3.56,13.08);
          outgoingLight+=warmPaper*vec3(.21,.099,.032)*exp(-.028*dot(delta,delta));
          outgoingLight += diffuseColor.rgb * vec3(.085,.098,.139) * exp(-.115*windowDist) * smoothstep(.1,5.8,y);
        }
        outgoingLight *= (1. - .46 * reveal * min(1.,.012/px)) * (.63 + .37*smoothstep(.15,1.8,y));
        outgoingLight += diffuseColor.rgb * vec3(.145,.116,.092) * wash;
        // Strip-light spill, vaulted falloff and bounce from the cinema screen.
        if(aoWp.x<13.1 && aoWp.z<13.1){
          float strip=abs(mod(aoWp.z+1.5,4.)-2.);
          outgoingLight+=diffuseColor.rgb*vec3(.35,.36,.37)*exp(-.29*abs(9.7-y))*(.46+.54*exp(-1.2*strip*strip));
        }
        if(aoWp.x>35. && aoWp.z<5.){
          float dy=mod(aoWp.z+1.4,2.9)-1.45;
          outgoingLight+=diffuseColor.rgb*vec3(.31,.26,.195)*exp(-dy*dy*.84-.53*(y-3.55)*(y-3.55));
        }
        float ceilingH=aoWp.x<4. && aoWp.z>13.1 ? 4.4 : aoWp.x>35. && aoWp.z<5. ? 6.2 : aoWp.x>22. ? 9.6 : 10.4;
        outgoingLight*=(.69+.31*smoothstep(0.,.85,y))*(.54+.46*smoothstep(0.,.92,ceilingH-y));
        vec2 inward = inverseTransformDirection(normal,viewMatrix).xz;
        float corner = texture2D(wallMask,(aoWp.xz+.84*inward+vec2(13.,29.))/64.).a;
        outgoingLight *= 1.-.75*corner;
        outgoingLight *= .46 + .54*smoothstep(.066,.081,y);
        outgoingLight *= .78 + .22*smoothstep(.08,.096,y);
        #include <opaque_fragment>`)
    }
  }
  m.customProgramCacheKey = () => (m.name || 'm') + '-ao' + strength
  return m
}

let libCache = null
export function prewarmMaterialsAsync(levels, shouldPause) {
  return prewarmPbrTexturesAsync(shouldPause).then(() => getMaterials(levels))
}
export function getMaterials(levels) {
  if (libCache) return libCache
  const t = pbrTextures()
  const lib = {}
  lib.fairWall = addContactAO(std(t.honedFloor, {normalScale:.065, envMapIntensity:.19, color:0xf3ece0, name:'fairWall'}), {strength:.3,power:levels.form})
  lib.fairWallWarm = addContactAO(std(t.honedFloor, {normalScale:.055, envMapIntensity:.19, color:0xf6e7cf, name:'fairWallWarm'}), {strength:.3,power:levels.form})
  lib.fairWall.roughnessMap = lib.fairWallWarm.roughnessMap = null
  lib.darkWall = addContactAO(std(t.fairConcrete, {normalScale:.44, envMapIntensity:.26, color:0x8c8983, roughness:.95, name:'darkWall'}), {strength:.38})
  lib.charcoalWall = addContactAO(std(t.fairConcrete, {normalScale:.34, envMapIntensity:.2, color:0x62635e, roughness:.95, name:'charcoalWall'}), {strength:.34})
  lib.floor = std(t.honedFloor, {normalScale:.23, envMapIntensity:.56, color:0xd4d0c8, roughness:.79, name:'honedFloor'})
  applyFloorLightEffects(lib.floor, levels)
  lib.floorDark = std(t.honedFloor, {normalScale:.18, envMapIntensity:.42, color:0x8f8c86, roughness:1, name:'darkFloor'})
  lib.plinth = addContactAO(std(t.fairConcrete, {normalScale:.24, envMapIntensity:.36, color:0xe2ded5, roughness:.96, name:'plinth'}), {strength:.45})
  lib.plinthTop = std(t.honedFloor, {normalScale:.12, envMapIntensity:.46, color:0xe8e4dc, roughness:1, name:'plinthTop'})
  lib.plinthDark = addContactAO(std(t.fairConcrete, {normalScale:.22, envMapIntensity:.3, color:0x8f8d86, roughness:.96, name:'plinthDark'}), {strength:.45})
  lib.ceiling = std(t.fairConcrete, {normalScale:.2, envMapIntensity:.28, color:0xc9c5bc, roughness:.95, name:'ceilingSoffit'})
  lib.ceilingBeam = std(t.fairConcrete, {normalScale:.24, envMapIntensity:.3, color:0xb4b0a7, roughness:.95, name:'ceilingBeam'})
  lib.ceiling.color.setHex(0x908c86)
  lib.ceilingBeam.color.setHex(0x82817e)
  for(const m of [lib.ceiling,lib.ceilingBeam]){
    m.onBeforeCompile = s => {
      s.vertexShader = 'varying vec3 soffit;\n'+s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nsoffit=(modelMatrix*vec4(position,1.)).xyz;')
      s.fragmentShader = 'varying vec3 soffit;\n'+s.fragmentShader.replace('#include <opaque_fragment>', `
        if(soffit.y>9. && soffit.x<13.){
          float d = abs(mod(soffit.z+1.5,4.)-2.);
          float rim=min(11.85-abs(soffit.x-1.),2.-d);
          outgoingLight*=.48+.52*smoothstep(.14,.76,rim);
          outgoingLight += vec3(1.,.935,.82)*(.024+.42*exp(-2.5*d))*(.45+.55*smoothstep(.04,.94,rim));
        } else if(soffit.y>9. && soffit.x>22. && soffit.z>5.){
          outgoingLight += vec3(.84,.93,1.)*(.034+.39*exp(-.58*max(0.,abs(soffit.x-31.5)-1.74)));
        } else if(soffit.x>35. && soffit.z<5.) outgoingLight+=vec3(.022,.02,.017)*(.52+.48*cos(soffit.x*1.42));
        #include <opaque_fragment>`)
    }
  }
  lib.plinth.color.setHex(0x66574c)
  lib.linen = new T.MeshPhysicalMaterial({map:t.linen.map, normalMap:t.linen.normalMap, roughnessMap:t.linen.roughnessMap, normalScale:new T.Vector2(.55,.55), color:0xc8c1b4, roughness:.96, metalness:0, sheen:.45, sheenRoughness:.85, sheenColor:new T.Color(0xeee7da), envMapIntensity:.24, name:'linenWall'})
  lib.linenWarm = std(t.linen, {normalScale:.38, envMapIntensity:.22, color:0xd2cbbd, name:'linenWarm'})
  lib.linenDark = std(t.linen, {normalScale:.45, envMapIntensity:.2, color:0x77766f, name:'linenDark'})
  lib.wood = std(t.timber, {normalScale:.35, envMapIntensity:.36, color:0xffffff, name:'ashWood'})
  lib.woodWarm = std(t.timber, {normalScale:.38, envMapIntensity:.34, color:0xe6d3b8, name:'warmTimber'})
  lib.bamboo = std(t.bamboo, {normalScale:.45, envMapIntensity:.42, color:0xffffff, name:'bambooCulm'})
  lib.paper = std(t.paper, {normalScale:.35, envMapIntensity:.22, color:0xfaf3e4, name:'paperIvory'})
  lib.paperKraft = std(t.paper, {normalScale:.4, envMapIntensity:.2, color:0xd8ba8c, name:'paperKraft'})
  lib.steel = std(t.steel, {roughness:1, metalness:.62, envMapIntensity:.7, color:0xd8d6d2, name:'darkSteel'})
  lib.steelBlack = new T.MeshStandardMaterial({color:0x2b2c29, metalness:.55, roughness:.52, envMapIntensity:.42})
  lib.steelBlack.name = 'blackSteel'
  lib.wire = new T.MeshStandardMaterial({color:0x3a3833, metalness:.28, roughness:.74, envMapIntensity:.25})
  lib.wire.name = 'oxidizedSuspensionWire'
  lib.aluminum = new T.MeshStandardMaterial({color:0x9a9c98, metalness:.85, roughness:.34, envMapIntensity:.85})
  lib.aluminum.name = 'aluminum'
  lib.brass = new T.MeshStandardMaterial({color:0xa28350, metalness:.82, roughness:.34, envMapIntensity:.9})
  lib.brass.name = 'brass'
  lib.feltA = std(t.paper, {normalScale:.7, envMapIntensity:.12, color:0x4d4e49, roughness:1, name:'feltA'})
  lib.feltB = std(t.paper, {normalScale:.65, envMapIntensity:.12, color:0x5d5e58, roughness:1, name:'feltB'})
  lib.feltA.roughnessMap = null; lib.feltB.roughnessMap = null
  lib.glass = new T.MeshPhysicalMaterial({color:0x849492, transparent:true, opacity:.065, roughness:.12, metalness:0, envMapIntensity:1.55, depthWrite:false, side:T.FrontSide})
  lib.glass.name = 'vitrineGlass'
  lib.glass.forceSinglePass = true
  lib.glass.onBeforeCompile = s => {
    s.fragmentShader = s.fragmentShader.replace('#include <opaque_fragment>', `
      {
        float fresG = pow(1. - abs(dot(normalize(normal), normalize(vViewPosition))), 3.);
        float specLum = dot(totalSpecular, vec3(.3333));
        diffuseColor.a = clamp(max(mix(.035, .32, fresG), specLum * 1.8), 0., .82);
      }
      #include <opaque_fragment>`)
  }
  lib.glass.customProgramCacheKey = () => 'lowiron-glass-fresnel-v2'

  const skyC = document.createElement('canvas'); skyC.width = skyC.height = 512
  const sg = skyC.getContext('2d')
  if (sg && typeof sg.createRadialGradient === 'function') {
    const skyGrad = sg.createRadialGradient(256, 236, 20, 256, 256, 370)
    if (skyGrad && skyGrad.addColorStop) {
      skyGrad.addColorStop(0, '#f5f9ff'); skyGrad.addColorStop(.55, '#e3edfc'); skyGrad.addColorStop(1, '#c7d5ec')
      sg.fillStyle = skyGrad; sg.fillRect(0, 0, 512, 512)
      for (let i = 0; i < 36; i++) {
        const px = (Math.sin(i * 12.9898) * 43758.5453 % 1 + 1) % 1 * 512, py = (Math.sin(i * 78.233) * 12345.678 % 1 + 1) % 1 * 512
        const rg = sg.createRadialGradient(px, py, 4, px, py, 70 + (i % 5) * 18)
        if (!rg || !rg.addColorStop) continue
        rg.addColorStop(0, i % 2 ? 'rgba(255,255,255,.10)' : 'rgba(176,196,226,.08)'); rg.addColorStop(1, 'rgba(255,255,255,0)')
        sg.fillStyle = rg; sg.fillRect(0, 0, 512, 512)
      }
    }
  }
  const skyTex = new T.CanvasTexture(skyC); skyTex.colorSpace = T.SRGBColorSpace
  lib.skylight = new T.MeshStandardMaterial({color:0xf0f5fd, map:skyTex, emissive:0xeaf2ff, emissiveMap:skyTex, emissiveIntensity:1.68, roughness:.62, metalness:0, envMapIntensity:.25, transparent:false})
  lib.skylight.name = 'skylightDiffuser'
  lib.lens = new T.MeshStandardMaterial({color:0x5a4e3c, emissive:0xffd8a8, emissiveIntensity:1.28, roughness:.35, metalness:0})
  lib.lens.name = 'lampLensAperture'
  lib.curtain = new T.MeshPhysicalMaterial({color:0x262724, roughness:.95, metalness:0, normalMap:t.paper.normalMap, normalScale:new T.Vector2(.32, .32), sheen:.38, sheenRoughness:.86, sheenColor:new T.Color(0x555650), envMapIntensity:.12, side:T.DoubleSide})
  lib.curtain.name = 'blackoutCurtain'
  // roughnessMap stays active everywhere; roughness property is a multiplier over the map
  const roughDefaults = [[lib.fairWall,.95],[lib.fairWallWarm,.95],[lib.darkWall,.95],[lib.charcoalWall,.95],[lib.plinth,.96],[lib.plinthDark,.95],[lib.ceiling,.95],[lib.ceilingBeam,.95],[lib.wood,.85],[lib.woodWarm,.84],[lib.bamboo,1],[lib.paper,.96],[lib.paperKraft,.96],[lib.steel,1]]
  for (const [m, rv] of roughDefaults) { m.roughness = rv }
  for(const m of [lib.floor,lib.floorDark,lib.fairWall,lib.fairWallWarm,lib.ceiling,lib.ceilingBeam,lib.woodWarm])roomBounce(m)
  libCache = lib
  return lib
}

const toneMatCache = new Map()
// Numeric tones from legacy helpers mapped onto a small curated PBR material palette (no per-tone material explosion).
export function matForTone(tone, levels) {
  const lib = getMaterials(levels)
  if (typeof tone !== 'number') return tone
  const bucket = tone >= 198 ? 'light' : tone >= 160 ? 'pale' : tone >= 125 ? 'mid' : tone >= 95 ? 'warm' : tone >= 65 ? 'dark' : 'black'
  const key = levels ? bucket + ':' + (tone === 144 ? 'lotusIn' : '') : bucket
  if (toneMatCache.has(key)) return toneMatCache.get(key)
  let m
  if (tone === 144) {
    // Only used for non-lining details if any
    m = lib.plinth
  } else if (bucket === 'light') m = lib.plinth
  else if (bucket === 'pale') m = lib.fairWallWarm
  else if (bucket === 'mid') m = lib.fairWall
  else if (bucket === 'warm') m = lib.darkWall
  else if (bucket === 'dark') m = lib.steel
  else m = lib.steelBlack
  toneMatCache.set(key, m)
  return m
}

export function legacyMatForTone(tone, levels) {
  const key = 'L' + tone
  if (toneMatCache.has(key)) return toneMatCache.get(key)
  const c = tone / 255
  const m = new T.MeshLambertMaterial({color:new T.Color().setRGB(c, c, c, T.SRGBColorSpace), side:T.DoubleSide})
  concrete(m, levels)
  toneMatCache.set(key, m)
  return m
}

const geoCache = new Map()
// Rounded bevel box with world-continuous planar UVs (tileMeters per texture repeat) so formwork seams & tie holes align across segments.
export function boxGeo(w, h, d, center = [0, 0, 0], opts = {}) {
  const tile = opts.tile ?? 2.4
  const bevel = Math.min(opts.bevel ?? .014, Math.min(w, h, d) * .24)
  const seg = opts.seg ?? 1
  // World offsets modulo tile period (rounded to mm) allow geometry sharing where alignment matches.
  const ox = ((center[0] % tile) + tile) % tile
  const oy = ((center[1] % tile) + tile) % tile
  const oz = ((center[2] % tile) + tile) % tile
  const key = `${w.toFixed(4)}|${h.toFixed(4)}|${d.toFixed(4)}|${bevel.toFixed(4)}|${tile.toFixed(3)}|${ox.toFixed(3)}|${oy.toFixed(3)}|${oz.toFixed(3)}`
  if (geoCache.has(key)) return geoCache.get(key)
  const g = bevel > .001 ? new RoundedBoxGeometry(w, h, d, seg, bevel) : new T.BoxGeometry(w, h, d)
  const p = g.attributes.position, n = g.attributes.normal, uv = g.attributes.uv
  for (let i = 0; i < p.count; i++) {
    const nx = Math.abs(n.getX(i)), ny = Math.abs(n.getY(i)), nz = Math.abs(n.getZ(i))
    const wx = p.getX(i) + center[0], wy = p.getY(i) + center[1], wz = p.getZ(i) + center[2]
    let u, v
    if (nx >= ny && nx >= nz) { u = wz / tile; v = wy / tile }
    else if (ny >= nx && ny >= nz) { u = wx / tile; v = wz / tile }
    else { u = wx / tile; v = wy / tile }
    uv.setXY(i, u, v)
  }
  uv.needsUpdate = true
  geoCache.set(key, g)
  return g
}

// World-metric box UVs for cloned GLB furniture whose original UVs mapped to baked screenshots.
export function applyWorldBoxUV(mesh, tile = 2.4) {
  let g = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
  mesh.geometry = g
  mesh.updateMatrix()
  const p = g.attributes.position, n = g.attributes.normal
  const a = new T.Vector3(), b = new T.Vector3(), c = new T.Vector3(), ab = new T.Vector3(), ac = new T.Vector3(), fn = new T.Vector3()
  const uv = new Float32Array(p.count * 2)
  for (let i = 0; i < p.count; i += 3) {
    a.fromBufferAttribute(p, i); b.fromBufferAttribute(p, i + 1); c.fromBufferAttribute(p, i + 2)
    ab.subVectors(b, a); ac.subVectors(c, a); fn.crossVectors(ab, ac).normalize()
    if (fn.lengthSq() < .5 && n) fn.set(n.getX(i), n.getY(i), n.getZ(i))
    const nx = Math.abs(fn.x), ny = Math.abs(fn.y), nz = Math.abs(fn.z)
    for (let k = 0; k < 3; k++) {
      const idx = i + k
      a.fromBufferAttribute(p, idx).applyMatrix4(mesh.matrix)
      let u, v
      if (nx >= ny && nx >= nz) { u = a.z / tile; v = a.y / tile }
      else if (ny >= nx && ny >= nz) { u = a.x / tile; v = a.z / tile }
      else { u = a.x / tile; v = a.y / tile }
      uv[idx * 2] = u; uv[idx * 2 + 1] = v
    }
  }
  g.setAttribute('uv', new T.BufferAttribute(uv, 2))
  g.computeBoundingSphere()
  return g
}

// Seam-free triplanar/biplanar concrete material for curved GLB shells (curved backdrop wall, curved plinths).
// Blends 3 world-axis projections for albedo + roughness and derives fine relief normal perturbation via screen-space derivatives.
export function worldConcrete(levels, opts = {}) {
  const t = opts.name === 'curvedPlinthConcrete' ? pbrTextures().honedFloor : pbrTextures().fairConcrete
  const tile = opts.tile ?? 2.4
  const name = opts.name || 'worldConcrete'
  const m = new T.MeshStandardMaterial({
    color: opts.color ?? 0xf2eee6,
    roughness: opts.roughness ?? .9,
    metalness: 0,
    envMapIntensity: opts.envMapIntensity ?? .34,
    side: T.DoubleSide,
  })
  m.name = name
  const invTile = (1 / tile).toFixed(6)
  m.onBeforeCompile = s => {
    s.vertexShader = 'varying vec3 triP, triN;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\ntriP=(modelMatrix*vec4(position,1.)).xyz;triN=normalize(mat3(modelMatrix)*normal);')
    s.fragmentShader = 'varying vec3 triP, triN;\n' + s.fragmentShader
      .replace('#include <map_fragment>', `
        float p7H = .5;
        {
          vec3 tw = pow(abs(normalize(triN)), vec3(8.0));
          tw /= max(tw.x + tw.y + tw.z, 1e-5);
          vec3 col = vec3(0.);
          float wx = tw.x > .01 ? tw.x : 0., wy = tw.y > .01 ? tw.y : 0., wz = tw.z > .01 ? tw.z : 0.;
          if (wx > 0.) col += texture2D(map, triP.zy * ${invTile}).rgb * wx;
          if (wy > 0.) col += texture2D(map, triP.xz * ${invTile}).rgb * wy;
          if (wz > 0.) col += texture2D(map, triP.xy * ${invTile}).rgb * wz;
          col /= max(wx + wy + wz, 1e-4);
          diffuseColor.rgb *= col;
          ${name === 'curvedPlinthConcrete' ? `
          float lip = (triP.x < 0. ? .758 : .948) - triP.y;
          float upper = 1. - smoothstep(.028,.036,lip);
          vec3 bronze = mix(vec3(.11,.098,.089),vec3(.94,.88,.77),upper);
          bronze *= .42 + .58*smoothstep(.004,.012,abs(lip-.043));
          bronze *= .28 + .72*smoothstep(.075,.085,triP.y);
          bronze*=.53+.47*smoothstep(.06,.55,triP.y);
          bronze*=1.-.39*exp(-64.*abs(lip-.052));
          diffuseColor.rgb = diffuse * bronze * (.52 + .48*col);
          ` : ''}
          p7H = dot(col, vec3(.3333));
        }`)
      .replace('#include <roughnessmap_fragment>', 'float roughnessFactor = roughness * (.92 + p7H * .16);')
      .replace('#include <normal_fragment_maps>', `#include <normal_fragment_maps>
        {
          vec3 surfPos = -vViewPosition;
          vec3 vSigmaX = dFdx(surfPos), vSigmaY = dFdy(surfPos);
          vec3 R1 = cross(vSigmaY, normal), R2 = cross(normal, vSigmaX);
          float fDet = dot(vSigmaX, R1);
          vec3 vGrad = sign(fDet) * (dFdx(p7H) * R1 + dFdy(p7H) * R2);
          normal = normalize(abs(fDet) * normal - ${(opts.bumpScale ?? .12).toFixed(4)} * vGrad);
        }`)
  }
  m.map = t.map
  m.customProgramCacheKey = () => name + '-tri-v2'
  if(name.startsWith('curved'))roomBounce(m)
  return m
}

// Combined honed-concrete floor light effects (zero extra render passes, zero extra lights):
// 1) Analytic ray-sphere mirror reflections of glowing 01 red lanterns on burnished concrete (01 hall mask).
// 2) Soft additive lotus petal transmission pool inside 05 drum from the real lotus transmission mask (pure additive, no dark ring seam).
function applyFloorLightEffects(m, levels) {
  const plan = document.createElement('canvas')
  plan.width=plan.height=1536
  wallMask=new T.CanvasTexture(plan)
  const ctx=plan.getContext('2d')
  m.wallShadow=(x,y,w,d)=>{
    for(const [radius,alpha] of [[13,.54],[2,.66]]){
      ctx.filter='blur('+radius+'px)'
      ctx.globalAlpha=alpha
      ctx.fillRect((13+x-w/2)*24,(35+y-d/2)*24,w*24,d*24)
    }
  }
  const mask = document.createElement('canvas')
  mask.width=mask.height=512
  const contact = new T.CanvasTexture(mask)
  m.islandContact = contact
  const archive = document.createElement('canvas')
  archive.width=512
  archive.height=1024
  const grounding = new T.CanvasTexture(archive)
  m.ground = (x,y,a,w,h,opacity,blur) => {
    if(typeof Path2D==='undefined')return
    const ctx=archive.getContext('2d')
    ctx.save()
    ctx.translate((x-34)*32,(y+5)*32)
    ctx.rotate(a)
    ctx.filter='blur('+blur+'px)'
    ctx.globalAlpha=opacity
    ctx.fillRect(-w*16,-h*16,w*32,h*32)
    ctx.restore()
    grounding.needsUpdate=true
  }
  m.onBeforeCompile = s => {
    s.uniforms.archiveAO = {value:grounding}
    s.uniforms.wallMask={value:wallMask}
    s.fragmentShader='uniform sampler2D wallMask;\n'+s.fragmentShader
    s.uniforms.paperOn = levels.form
    s.fragmentShader = 'uniform float paperOn;uniform sampler2D archiveAO;\n'+s.fragmentShader
    s.uniforms.islandContact = {value:contact}
    s.fragmentShader = 'uniform sampler2D islandContact;\n' + s.fragmentShader
    s.uniforms.reflectionLevel = levels.floorRefl
    s.uniforms.ignition = levels.lotus
    s.uniforms.lotusMask = lotusMask
    s.vertexShader = 'varying vec3 flWp;\n' + s.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nflWp=(modelMatrix*vec4(position,1.)).xyz;')
    s.fragmentShader = 'uniform float reflectionLevel;uniform float ignition;uniform sampler2D lotusMask;varying vec3 flWp;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      {
        float pyPlan = -flWp.z;
        if (flWp.x > 35. || flWp.x < 13. || pyPlan < -5.) {
          vec2 d = abs(fract(flWp.xz / 1.5 + .5) - .5)*1.5;
          vec2 fw = max(fwidth(flWp.xz), vec2(.001));
          vec2 grout = (1. - smoothstep(vec2(.001), fw+.003,d))*min(vec2(1.),.009/fw);
          float aggregate=texture2D(map,flWp.xz*.76).r-.209;
          outgoingLight *= (.84 - .19*max(grout.x,grout.y))*clamp(1.+aggregate*1.77,.81,1.21);
          if(flWp.x>35. && pyPlan>=-5.) outgoingLight *= 1.-texture2D(archiveAO,vec2((flWp.x-34.)/16.,1.-(pyPlan+5.)/32.)).a;
          if(flWp.x>22. && pyPlan < -5.) {
            float sky = exp(-.065*pow(abs(flWp.x-31.5),2.));
            outgoingLight += diffuseColor.rgb*vec3(.04,.058,.085)*sky;
            vec3 sight=flWp-cameraPosition;
            vec2 glass=flWp.xz+sight.xz*(10.47/max(.35,-sight.y));
            vec2 edge=abs(glass-vec2(31.5,16.2))-vec2(1.74,10.8);
            float reflection=(1.-smoothstep(-1.7,2.8,edge.x))*(1.-smoothstep(-2.,4.,edge.y));
            float mullion=abs(mod(glass.y-5.4,2.4)-1.2);
            outgoingLight+=vec3(.145,.19,.25)*reflection*(.81+.19*exp(-mullion*mullion*1.6));
            vec2 sunPatch=abs(flWp.xz-vec2(30.05,18.16));
            float aperture=(1.-smoothstep(1.17,2.26,sunPatch.x))*(1.-smoothstep(9.7,11.3,sunPatch.y));
            outgoingLight+=diffuseColor.rgb*vec3(.33,.32,.305)*aperture;
            vec2 offset=flWp.xz-vec2(39.11,13.08);
            vec2 frame=flWp.xz-vec2(27.24,14.87),halfLit=flWp.xz-vec2(33.75,18.15);
            outgoingLight *= 1.-.12*exp(-.36*dot(frame,frame))-.26*exp(-.28*dot(halfLit,halfLit))-.3*exp(-.22*dot(offset,offset));
            outgoingLight += paperOn*vec3(.19,.094,.034)*exp(-.092*dot(offset,offset));
          }
        }
        float hallMask = smoothstep(-12.6, -11.8, pyPlan) * (1. - smoothstep(20.2, 20.8, pyPlan)) * smoothstep(-10.7, -10.0, flWp.x) * (1. - smoothstep(12.2, 12.8, flWp.x));
        if (hallMask > .002 && reflectionLevel > .01) {
          vec3 V = normalize(cameraPosition - flWp);
          vec3 R = reflect(-V, vec3(0., 1., 0.));
          float fres = .05 + .95 * pow(1. - max(0., V.y), 4.);
          float gloss = 1. - clamp((roughnessFactor - .3) * 2.4, 0., .68);
          // Intersect the reflected ray with the seven real ceiling diffusers.
          vec2 ceilingHit=flWp.xz+R.xz*(10.36/max(.04,R.y));
          float distanceToStrip=abs(mod(ceilingHit.y+1.5,4.)-2.);
          float span=(1.-smoothstep(10.,13.,abs(ceilingHit.x-1.)))*(1.-smoothstep(12.,15.,abs(ceilingHit.y+3.5)));
          float smear=.48+.77*(1.-gloss);
          outgoingLight+=vec3(.21,.195,.17)*span*exp(-distanceToStrip*distanceToStrip/(smear*smear))*(.22+fres)*hallMask*reflectionLevel;
          vec3 reflCol = vec3(0.);
          vec3 C0 = vec3(0., 3.46, 0.), C1 = vec3(4.65, 5.19, -3.1), C2 = vec3(-6.28, 5.43, -2.45);
          for (int k = 0; k < 3; k++) {
            vec3 C = k == 0 ? C0 : (k == 1 ? C1 : C2);
            float rad = k == 0 ? 2.38 : (k == 1 ? 1.62 : .9);
            vec3 oc = flWp - C;
            float b = dot(oc, R), c = dot(oc, oc) - rad * rad;
            float h = b * b - c;
            if (b < 0.0) {
              vec3 tint = k == 0 ? vec3(1.0, .20, .08) : (k == 1 ? vec3(1.0, .46, .24) : vec3(.92, .62, .36));
              float hitSoft = smoothstep(-.35, .55, h);
                              vec2 relC = flWp.xz - vec2(C.x, C.z);
                              float rrC = length(relC) / rad, angC = atan(relC.y, relC.x);
                              float ringRib = smoothstep(.90, .99, abs(cos(rrC * 8.)));
                              float spokeRib = smoothstep(.93, .995, abs(cos(angC * 8.))) * smoothstep(.25, .85, rrC);
                              float ribMod = 1. - .32 * max(ringRib * .8, spokeRib);
              float halo = exp(-max(0., -h) * .14) * .15;
              float distFade = 1. / (1. + max(0., -b) * .04);
              reflCol += tint * (smoothstep(-2., 3., h) * (.16 + .09 * gloss) + halo * .26) * distFade * (k == 0 ? .8 : .32);
            }
          }
          vec2 dq = flWp.xz - vec2(0., 0.);
          float pool = exp(-dot(dq, dq) * .16) * .09;
          outgoingLight += (reflCol * (.12 + fres) * (.51 + .62*gloss) + vec3(1.0, .34, .12) * pool) * reflectionLevel * hallMask;
          outgoingLight *= 1.-.94*texture2D(islandContact,flWp.xz/28.+.5).a;
        }
        outgoingLight *= 1.-texture2D(wallMask,(flWp.xz+vec2(13.,29.))/64.).a;
        // 05 lotus floor light pool (purely additive, smooth radial fade -> zero floor material seam)
        if (ignition > .002) {
          vec2 q = flWp.xz - vec2(24.5, -15.4);
          float d = length(q);
          float inDrum = (1. - smoothstep(8.9, 9.8, d)) * smoothstep(1.12, 1.5, d);
          if (inDrum > .001) {
            float th = atan(q.y, q.x);
            vec2 dir = vec2(.5 + th * .15915494, .5 + atan(-1.96, max(d, .05)) * .31830989);
            float tr = textureLod(lotusMask, dir, .7).r;
            float petal = smoothstep(.24, .84, tr);
            float fall = exp(-pow(d / 6.4, 2.1));
            vec3 warm = mix(vec3(1.0, .15, .045), vec3(1.0, .48, .17), petal);
            outgoingLight += warm * petal * .95 * fall * inDrum * ignition;
          }
        }
      }
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'honed-floor-light-v3'
}

// 05 drum interior PBR fair-faced concrete lining + crisp lotus petal & bamboo-rib central projection (lightGLSL untouched).
export function drumLiningMaterial(levels) {
  const m = worldConcrete(levels, {color:0x8f8b83, tile:2.4, roughness:.95, name:'drumLiningConcrete', bumpScale:.1, envMapIntensity:.26})
  const prev = m.onBeforeCompile
  m.onBeforeCompile = (s, r) => {
    prev(s, r)
    s.uniforms.ignition = levels.lotus
    s.uniforms.lotusMask = lotusMask
    s.fragmentShader = 'uniform float ignition;uniform sampler2D lotusMask;\n' + s.fragmentShader.replace('#include <opaque_fragment>', `
      {
        vec2 q = triP.xz - vec2(24.5, -15.4);
        float d = max(length(q), .001);
        float h = triP.y - 1.96;
        float th = atan(q.y, q.x);
        vec2 dir = vec2(.5 + th * .15915494, .5 + atan(h, d) * .31830989);
        float mip = .32 + .42 * smoothstep(8.5, 10.5, d);
        float tr = textureLod(lotusMask, dir, mip).r;
        float petal = smoothstep(.44, .92, tr);
                float coreGlow = smoothstep(.68, 1.0, tr);
        float band = (1. - smoothstep(7.2, 11.7, triP.y)) * smoothstep(.0, .8, triP.y);
        float k = clamp(ignition, 0., 1.);
        outgoingLight *= mix(.96, .10, k);
        vec3 cinnabar = mix(vec3(.98, .12, .035), vec3(1.0, .50, .17), smoothstep(.35, .95, petal));
        outgoingLight += cinnabar * (petal * .46 + coreGlow * .62) * band * k * (.78 + .22 * d / 9.9);
      }
      #include <opaque_fragment>`)
  }
  m.customProgramCacheKey = () => 'drum-lining-proj-v3'
  return m
}
