import * as T from 'three'

export const fieldFrames = []
let payloadPromise, payload, loadingPromise
const textures = new Map(), materials = new Map(), thumbCache = new Map()

export function registerFieldFrame(mesh, index, isPublic) {
  mesh.userData.fieldFrame = index
  fieldFrames.push({mesh, index, isPublic})
  mesh.visible = false
}

function loadPayload() {
  if (payloadPromise) return payloadPromise
  payloadPromise = new Promise((resolve, reject) => {
    const release = document.querySelector('meta[name="al-build"]')?.content || ''
    const script = document.createElement('script')
    script.src = './data/fieldThumbs.js' + (release ? '?v=' + encodeURIComponent(release) : '')
    script.onload = () => {
      const value = window.__alFieldPayload
      delete window.__alFieldPayload
      script.remove()
      if (!value?.items?.length) reject(Error('内部摄影显示副本缺失'))
      else resolve(value)
    }
    script.onerror = () => { script.remove(); reject(Error('内部摄影显示副本无法读取')) }
    document.head.append(script)
  })
  payloadPromise = payloadPromise.then(data => { for (const item of data.items) thumbCache.set(item.id, item.data); return data })
  return payloadPromise
}

export function cachedFieldThumb(id) { return thumbCache.get(id) || null }

export async function ensureFieldPayload() {
  if (!window.catalog.some(r => r.id === 'field')) return null
  return loadPayload()
}

export async function fieldThumbUrl(id) {
  const data = await ensureFieldPayload()
  if (!data) return null
  return data.items.find(x => x.id === id)?.data || null
}

export function loadFieldArt() {
  if (!window.catalog.some(r => r.id === 'field')) {
    setFieldVisibility(false)
    return Promise.resolve(0)
  }
  if (loadingPromise) return loadingPromise
  loadingPromise = loadPayload().then(async data => {
    payload = data
    await Promise.all(fieldFrames.filter(f => !f.isPublic).map(async f => {
      const item = data.items[f.index]
      if (!item) return
      if (!textures.has(item.id)) {
        const tex = await new T.TextureLoader().loadAsync(item.data)
        tex.colorSpace = T.SRGBColorSpace
        tex.anisotropy = 4
        textures.set(item.id, tex)
        materials.set(item.id, new T.MeshStandardMaterial({map:tex, roughness:.88, metalness:0, emissive:0xffffff, emissiveMap:tex, emissiveIntensity:.09}))
      }
      f.mesh.material = materials.get(item.id)
      f.mesh.userData.hasPhoto = true
    }))
    setFieldVisibility(wantVisible)
    return data.items.length
  }).catch(e => { loadingPromise = null; throw e })
  return loadingPromise
}

let wantVisible = false
export function setFieldVisibility(show) {
  wantVisible = !!show
  for (const f of fieldFrames) f.mesh.visible = wantVisible && (f.isPublic || !!f.mesh.userData.hasPhoto)
}
