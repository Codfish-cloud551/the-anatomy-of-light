import {pbrTextures} from './p7-textures.js'
import * as T from 'three'
// Position is local to each object. The same program is used in the studio and exhibition.
export function dress(o,stage,power){
 o.traverse(n=>{
  if(!n.isMesh)return
  if(n.name==='LASH'){
   n.castShadow=n.receiveShadow=true
   n.material=new T.MeshStandardMaterial({color:0xab8053,roughness:.94,side:T.DoubleSide})
   n.material.onBeforeCompile=s=>{
    s.vertexShader='varying vec4 winding;\n'+s.vertexShader.replace('#include <begin_vertex>',`
     #include <begin_vertex>
     vec2 angle=6.2831853*uv;
     winding=vec4(cos(angle),sin(angle));`)
    s.fragmentShader='varying vec4 winding;\n'+s.fragmentShader.replace('#include <color_fragment>',`
     #include <color_fragment>
     float twist=atan(winding.z,winding.x)*54.+atan(winding.w,winding.y)*3.;
     float strand=cos(twist);
     float fade=1.-smoothstep(1.1,3.,fwidth(twist));
     diffuseColor.rgb*=.98+fade*(.23*strand-.08*cos(twist*2.));
     `)
   }
   return
  }
  const lotus=n.name==='LOTUS',rib=n.name==='BAMBOO_FRAME'
  n.visible=rib||lotus||stage===2||stage===1&&n.name==='PAPER_B'
  const m=n.material=n.material.clone()
  n.castShadow=n.receiveShadow=true
  m.roughness=.87;m.metalness=0;m.side=T.DoubleSide
  if(m.map)m.map.anisotropy=4
  if(rib){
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
     vec2 a=meridian*vec2(1.5,4.35),b=hoop*vec2(1.667,4.35);
     float pores=mix(texture2D(culm,a).r,texture2D(culm,b).r,1.-smoothstep(.014,.046,ring));
     diffuseColor.rgb=mix(diffuseColor.rgb,vec3(.36,.218,.101),.61)*clamp(.97+1.85*(g-.526)+1.12*(pores-.526),.63,1.28);
    `)
   }
   return
  }
  if(!lotus){
   // Dither only the shadow pass so thin sheets attenuate the beam without hiding rib shadows.
   n.customDepthMaterial=new T.MeshDepthMaterial({depthPacking:T.RGBADepthPacking,side:T.FrontSide})
   n.customDepthMaterial.onBeforeCompile=s=>{s.fragmentShader=s.fragmentShader.replace('#include <clipping_planes_fragment>',`
    #include <clipping_planes_fragment>
    if(fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711,.005837))))>.24)discard;`)}
  }
  m.customProgramCacheKey=()=>lotus?'lotusPaper':'spherePaper'
  m.onBeforeCompile=s=>{
   s.uniforms.power=power
   s.uniforms.stock={value:pbrTextures().paper.map}
   s.vertexShader='varying vec3 localP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\nlocalP=position;')
   s.fragmentShader='uniform sampler2D stock;uniform float power;varying vec3 localP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
    vec3 p=localP;
    vec2 sheet=p.xy+vec2(.67,-.45)*p.z;
    float pulp=texture2D(stock,sheet*.88).r-.82;
    float strand=texture2D(stock,sheet*2.6).r-.82;
    float weight=clamp(1.+pulp*1.92+strand*1.48,.71,1.24);
    vec3 base=diffuseColor.rgb*weight;
    float view=abs(dot(normal,normalize(vViewPosition)));
    float noise=fract(sin(dot(floor(p*382.),vec3(17.,91.,63.)))*3517.);
    ${lotus?`
    float d=length((p-vec3(.0,-.26,.0))*vec3(.30,.45,.30));
    float front=smoothstep(0.,.53,power-.45*smoothstep(.28,1.2,d));
    float white=smoothstep(.094,.68,base.g);
    float strength=front*(.135+1.36*exp(-1.64*d*d))*(.41+.59*view);
    vec3 lit=mix(vec3(1.,.48,.22),vec3(1.,.82,.57),smoothstep(.14,.91,strength));
    vec3 transmission=mix(base*vec3(1.26,.99,.65),lit*(.52+.62*base.g),white);
    outgoingLight=outgoingLight*(.41-.25*front)+base*(.018+.047*power)+strength*transmission*(.965+.07*noise);
    `:`
    vec3 q=p-vec3(.48,.03,1.23);
    float spot=exp(-dot(q,q)*1.27);
    float w=(.205+.89*spot+.24*view)*power;
    outgoingLight=outgoingLight*(.72-.52*power)*weight+base*(.052+mix(vec3(1.12,.58,.37),vec3(1.14,.8,.61),spot)*w);
    `}
    vec3 over=max(outgoingLight-.74,vec3(0.));
    outgoingLight=min(outgoingLight,vec3(.74))+over/(1.+4.2*over);
    #include <opaque_fragment>`)
  }
 })
}
