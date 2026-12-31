import {pbrTextures} from './p7-textures.js'
import * as T from 'three'

// Three.js r183 / WebGLRenderer. GLTFLoader keeps the vertex coordinates in asset space.
// The uniform can be animated without recompiling or editing the geometry.
export function dressLotus(root, power = {value: 1}) {
  const done = new Set()
  root.traverse(mesh=>{
    if(!mesh.isMesh) return
    const paper=mesh.name.startsWith('PAPER_')
    const mat=mesh.material
    if(done.has(mat))return
    done.add(mat)
    mat.metalness=0
    mat.roughness=paper?.91:.78
    if(mat.map)mat.map.anisotropy=4
    if(!paper){
      mat.onBeforeCompile=s=>{
        s.uniforms.core=power
        s.fragmentShader='uniform float core;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
          float wrap=.24+.76*abs(dot(normal,normalize(vViewPosition)));
          outgoingLight+=diffuseColor.rgb*vec3(.46,.32,.19)*(.044+core)*wrap;
          #include <opaque_fragment>`)
      }
      return
    }
    mat.side=T.DoubleSide
    mat.transparent=true
    mat.forceSinglePass=true
    mat.depthWrite=true
    mat.opacity=.908
    mat.customProgramCacheKey=()=> 'lotus-stock-01'
    mat.onBeforeCompile=s=>{
      s.uniforms.core=power
      s.uniforms.stock={value:pbrTextures().paper.map}
      s.vertexShader='varying vec3 petalP;\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\npetalP = position;')
      s.fragmentShader='uniform sampler2D stock;uniform float core; varying vec3 petalP;\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        vec3 pos=petalP;
        vec3 base=diffuseColor.rgb;
        float dye=1.-smoothstep(.04,.51,base.g);
        base+=vec3(.16,.074,.044)*dye;
        float k=clamp(core,0.,1.);
        float radial=length(pos.xz);
        float facing=abs(dot(normal,normalize(vViewPosition)));
        float face=.67+.33*facing;
        float t=(.992-vMapUv.y)/.983;
        float gap=min(abs(t-.36),abs(t-.68));
        float rib=1.-smoothstep(.004,.011+fwidth(t),gap);
        float fall=length(vec2(radial*.52,(pos.y-1.91)*.79));
        float heart=exp(-fall*fall);
        vec3 delta=pos-vec3(0.,1.99,1.57);
        float spot=exp(-dot(delta,delta)*1.85);
        float stain=smoothstep(.025,.63,base.g);
        float strength=(.14+1.18*heart+.88*spot)*(.54+.46*stain)*face;
        float phase=smoothstep(.0,.88,k-.23*smoothstep(.8,3.4,radial)+.11*heart);
        float contact=smoothstep(0.,1.1,pos.y);
        vec3 filterColor=mix(vec3(1.22,.654,.35),vec3(1.49,.918,.89),smoothstep(.32,1.42,strength));
        vec3 reflected=(outgoingLight*.36+base*(.009+.235*phase))*(.76+.24*contact);
        float density=texture2D(stock,vMapUv*vec2(2.7,3.8)).r-.82;
        vec3 transmitted=base*clamp(1.+1.86*density,.77,1.19)*filterColor*strength*mix(k,phase,.68);
        outgoingLight=reflected+transmitted+vec3(.038,.016,.008)*dye*phase;
        outgoingLight*=1.-(.157+.146*k)*rib;
        vec3 roll=max(outgoingLight-.72,vec3(0.));
        outgoingLight=min(outgoingLight,vec3(.72))+roll/(1.+3.82*roll);
        #include <opaque_fragment>`)
    }
    mat.needsUpdate=true
  })
  return power
}
