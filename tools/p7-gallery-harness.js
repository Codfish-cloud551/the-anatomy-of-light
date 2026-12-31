import * as T from 'three'
import {GLTFLoader} from 'three/examples/jsm/loaders/GLTFLoader.js'

const S = new T.Scene()
const r = new T.WebGLRenderer({antialias:true, preserveDrawingBuffer:true})
r.setSize(1400, 1000)
r.toneMapping = T.ACESFilmicToneMapping
r.toneMappingExposure = 1.1
document.body.style.margin = '0'
document.body.appendChild(r.domElement)
S.add(new T.HemisphereLight(0xffffff, 0x555555, 2.2))
const d = new T.DirectionalLight(0xffffff, 1.5); d.position.set(20, 40, 15); S.add(d)
S.background = new T.Color(0xeeeeee)

async function boot() {
  const b64 = window.__payloads.gallery
  const zip = Uint8Array.fromBase64(b64)
  const buf = await new Response(new Blob([zip]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer()
  const gltf = await new GLTFLoader().parseAsync(buf, '')
  const root = gltf.scene
  const info = []
  const palette = [0xc9c3b8, 0x9aa5b1, 0xd1bfa3, 0xa8b5a0, 0xc4a5a5, 0x8fa6b8, 0xd8cfc0, 0xb7a6c9]
  let ci = 0
  root.traverse(o => {
    if (!o.isMesh) return
    const c = o.name.startsWith('Room_honed') ? 0xd5d5d0 : palette[ci++ % palette.length]
    info.push({name:o.name, pos:o.position.toArray(), scale:o.scale.toArray(), color:'#' + c.toString(16)})
    o.userData.origMat = o.material?.name || ''
    o.material = new T.MeshStandardMaterial({color:c, roughness:.85, side:T.DoubleSide})
  })
  S.add(root)
  S.updateMatrixWorld(true)
  root.traverse(o => {
    if (!o.isMesh) return
    const b = new T.Box3().setFromObject(o)
    const rec = info.find(x => x.name === o.name)
    if (rec) { rec.bmin = b.min.toArray().map(v => +v.toFixed(3)); rec.bmax = b.max.toArray().map(v => +v.toFixed(3)); rec.matName = o.userData.origMat }
  })
  window.__info = info
  window.__shotTop = () => {
    const c = new T.OrthographicCamera(-22, 22, 22, -22, .1, 200)
    c.position.set(0, 60, -4); c.up.set(0, 0, -1); c.lookAt(0, 0, -4); c.updateMatrixWorld()
    r.render(S, c); return r.domElement.toDataURL('image/png')
  }
  window.__shotPersp = (pos, look, fov = 60) => {
    const c = new T.PerspectiveCamera(fov, 1.4, .1, 200)
    c.position.set(pos[0], pos[1], pos[2]); c.lookAt(look[0], look[1], look[2]); c.updateMatrixWorld()
    r.render(S, c); return r.domElement.toDataURL('image/png')
  }
  window.__slice = (height, xmin, xmax, ymin, ymax, step) => {
    const meshes = []
    root.traverse(o => { if (o.isMesh && o.name.startsWith('Room') && !o.name.startsWith('Room_honed')) meshes.push(o) })
    const rc = new T.Raycaster()
    const rows = []
    const meta = {}
    for (const m of meshes) meta[m.uuid] = m.name
    const ny = Math.round((ymax - ymin) / step) + 1
    const nx = Math.round((xmax - xmin) / step) + 1
    for (let j = 0; j < ny; j++) {
      const row = []
      const py = ymin + j * step
      const wz = -py
      for (let i = 0; i < nx; i++) {
        const wx = xmin + i * step
        rc.set(new T.Vector3(wx, height, wz), new T.Vector3(0, -1, 0))
        const h = rc.intersectObjects(meshes, false).filter(x => x.point.y >= height - 0.01)
        // Instead of vertical rays, use 4-direction horizontal rays from just outside cell to find solid occupancy:
        let solid = false
        for (const d of [[1,0],[0,1]]) {
          const orig = new T.Vector3(wx - d[0]*0.3, height, wz - d[1]*0.3)
          rc.set(orig, new T.Vector3(d[0], 0, d[1]))
          const hits = rc.intersectObjects(meshes, false).filter(x => x.distance < 0.6)
          if (hits.length && hits[0].distance < 0.3) { solid = true; break }
        }
        row.push(solid ? 1 : 0)
      }
      rows.push(row)
    }
    return {nx, ny, xmin, ymin, step, rows}
  }
  window.__ready = true
}
boot().catch(e => console.error(e))
