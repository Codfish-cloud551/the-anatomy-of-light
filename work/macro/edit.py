from pathlib import Path
root=Path('work/macro/before')
def patch(name,*changes):
 s=(root/name).read_text('utf8')
 for a,b in changes:
  assert a in s,a
  s=s.replace(a,b,1)
 Path(name).write_text(s,'utf8')
patch('build.cjs',("const f = 'assets/' + k + '.glb'","const f = (k==='gallery'?'assets/':'assets/macro/') + k + '.glb'"))
patch('check-route.cjs',("fs.readFileSync('assets/'+key+'.glb')","fs.readFileSync((key==='gallery'?'assets/':'assets/macro/')+key+'.glb')"))
patch('paper.js',("  const lotus=n.name", """  if(n.name==='LASH'){
   n.castShadow=n.receiveShadow=true
   n.material=new T.MeshStandardMaterial({color:0xab8053,roughness:.94,side:T.DoubleSide})
   return
  }
  const lotus=n.name"""))
patch('exhibits.js',("if (!n.isMesh || n.name === 'BAMBOO_FRAME')", "if (!n.isMesh || n.name === 'BAMBOO_FRAME'||n.name==='LASH')"),
('export const groups =', 'export const groups ='),
('      root.add(o)\n    })\n  }\n}', '''      root.add(o)
    })
  }
  const done=new Set()
  root.traverse(node=>{
    if(!node.isMesh||!node.geometry.attributes._irr||done.has(node.material))return
    const mat=node.material,previous=mat.onBeforeCompile,key=mat.customProgramCacheKey()
    done.add(mat)
    const isSheet=node.name.startsWith('PAPER_'),isLit=i===5||i===3&&node.parent?.name==='C'
    mat.customProgramCacheKey=()=>key+'-irr-'+i+'-'+isSheet+'-'+isLit
    mat.onBeforeCompile=(s,r)=>{
      previous.call(mat,s,r)
      s.uniforms.lampLevel=i===5?levels.lotus:i===3&&isLit?levels.form:{value:0}
      s.vertexShader='attribute vec4 _irr; varying vec4 transfer;\\n'+s.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\\ntransfer=_irr;')
      s.fragmentShader='varying vec4 transfer; uniform float lampLevel;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
        float hidden=1.-transfer.r;
        vec3 bounce=transfer.b*vec3(.16,.148,.126)+transfer.g*vec3(.21,.119,.053);
        outgoingLight*=1.-hidden*${isSheet?'.52':'.67'};
        outgoingLight+=diffuseColor.rgb*bounce;
        outgoingLight*=1.-lampLevel*(1.-transfer.a)*${isSheet?'.26':'.14'};
        outgoingLight+=vec3(1.,.47,.18)*transfer.g*lampLevel*${isSheet?'.135':'.29'};
        #include <opaque_fragment>`)
    }
  })
}'''))
patch('materials.js',('let noise',"""import roomData from './assets/macro/room.js'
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
  s.vertexShader='varying vec3 probePoint;\\n'+s.vertexShader.replace('#include <begin_vertex>',`
    #include <begin_vertex>
    probePoint=(modelMatrix*vec4(position+.58*normal,1.)).xyz;`)
  s.fragmentShader='varying vec3 probePoint;uniform highp sampler3D galleryGrid;\\n'+s.fragmentShader.replace('#include <opaque_fragment>',`
   vec4 gi=texture(galleryGrid,(probePoint+vec3(13.,.04,29.))/vec3(64.,12.,64.));
   vec3 energy=gi.rgb*gi.rgb;
   float occupied=1.-.46*gi.a;
   outgoingLight*=occupied;
   outgoingLight+=diffuseColor.rgb*energy*occupied*.89;
   #include <opaque_fragment>`)
 }
}
let noise"""),('  libCache = lib','''  for(const m of [lib.floor,lib.floorDark,lib.fairWall,lib.fairWallWarm,lib.ceiling,lib.ceilingBeam,lib.woodWarm])roomBounce(m)
  libCache = lib'''),("  m.customProgramCacheKey = () => name + '-tri-v2'", """  m.customProgramCacheKey = () => name + '-tri-v2'
  if(name.startsWith('curved'))roomBounce(m)"""),
('vec3(.26,.204,.15) * wash','vec3(.145,.116,.092) * wash'),('vec3(.19,.225,.29) * exp','vec3(.085,.098,.139) * exp'),('vec3(.095,.115,.138)*sky','vec3(.04,.058,.085)*sky'),('vec3(.54,.53,.51)*exp','vec3(.35,.36,.37)*exp'))
patch('architecture.js',("import * as T from 'three'", "import * as T from 'three'\nimport {roomBounce} from './materials.js'"),('    box((a + c) / 2, (b + d) / 2, -.14','    if(i===2)roomBounce(finish)\n    box((a + c) / 2, (b + d) / 2, -.14'))
patch('museum.js',('[.23,.58,.29,.57*(1-.63*levels.form.value),.61,.62]','[.21,.48,.245,.45*(1-.63*levels.form.value),.56,.62]'))
