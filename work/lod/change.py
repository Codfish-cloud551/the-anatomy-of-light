from pathlib import Path
def edit(name,*changes):
 s=(Path('work/lod/before')/name).read_text(encoding='utf8')
 for a,b in changes:
  assert s.count(a)==1,a
  s=s.replace(a,b)
 Path(name).write_text(s,encoding='utf8')
edit('build.cjs',("for (const k of keys) {","""const opt = require(path.join(vendor,'meshoptimizer')).MeshoptSimplifier
async function build() {
await opt.ready
for (const k of keys) {"""),('z.gzipSync(fs.readFileSync(f),',"z.gzipSync(require('./tools/exhibit-lod.cjs')(fs.readFileSync(f),opt),"),('museumRelease:integrated.release})','museumRelease:integrated.release})\n}\nbuild().catch(error=>{ console.error(error); process.exitCode=1 })'))
edit('exhibits.js',('const loader =',"""const distantMeshes = new WeakMap()
export function collectDetail(root, list) {
  root.updateMatrixWorld(true)
  root.traverse(node => {
    const full = node.geometry, low = distantMeshes.get(full)
    if (!low) return
    const bounds = full.boundingSphere.clone().applyMatrix4(node.matrixWorld)
    const error = full.userData.distant.error * node.matrixWorld.getMaxScaleOnAxis()
    list.push({node,full,low,bounds,error})
  })
}
const loader ="""),('    const t3 =',"""    const indices = []
    gltf.scene.traverse(({geometry:g}) => {
      const lod = g?.userData.distant
      if (!lod || distantMeshes.has(g)) return
      const low = new T.BufferGeometry()
      for (const [name,attr] of Object.entries(g.attributes)) low.setAttribute(name,attr)
      low.boundingSphere = g.boundingSphere
      low.boundingBox = g.boundingBox
      distantMeshes.set(g,low)
      indices.push(gltf.parser.getDependency('accessor',lod.accessor).then(index=>low.setIndex(index)))
    })
    await Promise.all(indices)
    const t3 ="""))
edit('museum.js',('import {sites,','import {collectDetail,sites,'),('let innerCoreLights=[]',"""// Static exhibit bounds. Hysteresis prevents toggling at the screen-error threshold.
const details=[]
let distantShadows=false
function updateDetail(moving){
 const focal=.5*r.domElement.height*eye.projectionMatrix.elements[5]
 let distant=false
 for(const {node,full,low,bounds,error} of details){
  const distance=eye.position.distanceTo(bounds.center)-bounds.radius
  const useLow=moving && distance>Math.max(node.geometry===low?2.5:3,error*focal/(node.geometry===low?.48:.38))
  node.geometry=useLow?low:full
  distant ||= useLow
 }
 if(!moving && distantShadows)r.shadowMap.needsUpdate=true
 if(r.shadowMap.needsUpdate)distantShadows=distant
}
let innerCoreLights=[]""".replace('low?.48','low ? .48')),('  scene.add(group)','  scene.add(group)\n  collectDetail(group,details)'),(' updateLabels(ac)\n',' updateLabels(ac)\n updateDetail(playing && !iso && !target && fixed<0)\n'))

