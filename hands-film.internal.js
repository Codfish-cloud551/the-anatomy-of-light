import * as T from 'three'
import {filmPosterDataUrl} from './exhibition-media/poster-data.js'

// ==================== 02 FILM CONTROLLER (interview original audio + AI visual essay) ====================
// Public external export (PUBLIC_EDITION=true) never loads this interview-audio video.
// Internal standalone and museum/light embed share the exact same player & visual state.
let filmController = null
let onFramePresent = null
export function setHandsFilmFrameCallback(cb) { onFramePresent = cb }
export function handsFilmState() {
  if (!filmController) return {available:false, playing:false, sound:false, ready:false, mode:'uninitialized'}
  return filmController.state()
}
export function setHandsFilmAction(action, value) {
  if (!filmController) return false
  return filmController.action(action, value)
}

export function setupHandsFilmScreen({scx, scz, screenW, screenH, high, vec}) {
  const PI = Math.PI
  // Matte black cinema masking wings behind the exact 16:9 projection surface (never stretches 16:9 onto ultra-wide masking).
  const backMat = new T.MeshBasicMaterial({color:0x040404, toneMapped:false})
  const backPlane = new T.Mesh(new T.PlaneGeometry(screenW, screenH), backMat)
  backPlane.position.copy(vec(scx, -27.486, scz)); backPlane.rotation.y = PI
  backPlane.castShadow = false; backPlane.receiveShadow = false
  high.add(backPlane)

  const filmW = screenH * (16 / 9)
  const posterTex = new T.TextureLoader().load(filmPosterDataUrl)
  posterTex.colorSpace = T.SRGBColorSpace; posterTex.minFilter = T.LinearFilter; posterTex.magFilter = T.LinearFilter; posterTex.generateMipmaps = false
  const smat = new T.MeshStandardMaterial({map:posterTex, roughness:.92, metalness:0, color:0x494949, emissive:0xffffff, emissiveMap:posterTex, emissiveIntensity:.8})
  const screenMesh = new T.Mesh(new T.PlaneGeometry(filmW, screenH), smat)
  screenMesh.position.copy(vec(scx, -27.476, scz)); screenMesh.rotation.y = PI
  screenMesh.castShadow = false; screenMesh.receiveShadow = false
  high.add(screenMesh)

  const fv = document.createElement('video')
  fv.playsInline = true
  fv.setAttribute('playsinline', ''); fv.setAttribute('webkit-playsinline', '')
  fv.muted = true; fv.loop = true; fv.preload = 'auto'
  fv.style.cssText = 'position:fixed;left:-20px;top:-20px;width:4px;height:4px;opacity:0;pointer-events:none;z-index:-1'
  document.body.appendChild(fv)

  // Both material variants must exist before compileAsync, even when decode is late.
  const vtex = new T.VideoTexture(fv)
  vtex.colorSpace = T.SRGBColorSpace
  const projection = screenMesh.clone()
  projection.material = smat.clone()
  projection.material.map = projection.material.emissiveMap = vtex
  projection.material.emissiveIntensity = .77
  // Cell culling owns mesh visibility. Keep the two materials mutually exclusive.
  projection.material.visible = false
  high.add(projection)
  let videoReady = false, userPlay = true, soundOn = false, inRoom = false, dialogOpen = false
  const local = location.protocol === 'file:'
  const shouldPresent = () => userPlay && inRoom && !dialogOpen && document.visibilityState !== 'hidden'
  let rVFCId = 0, pumpActive = false
  const renderVideoFrame = () => {
    if (videoReady) vtex.needsUpdate = true
    if (onFramePresent) { try { onFramePresent() } catch {} }
  }
  const pumpStep = () => {
    if (!pumpActive || !shouldPresent() || fv.paused) { stopPump(); return }
    renderVideoFrame()
    if (fv.requestVideoFrameCallback) rVFCId = fv.requestVideoFrameCallback(pumpStep)
  }
  const startPump = () => {
    if (pumpActive || !shouldPresent() || fv.paused) return
    pumpActive = true
    if (fv.requestVideoFrameCallback) rVFCId = fv.requestVideoFrameCallback(pumpStep)
    else renderVideoFrame()
  }
  const stopPump = () => {
    pumpActive = false
    if (rVFCId && fv.cancelVideoFrameCallback) { try { fv.cancelVideoFrameCallback(rVFCId) } catch {} }
    rVFCId = 0
  }
  let loading = false
  const syncPlay = () => {
    const should = shouldPresent()
    if (local && !fv.hasAttribute('src')) {
      if (loading) return
      loading = true
      const script = document.createElement('script')
      window.alLocalFilm = url => {
        // Keep the decoder on a seekable binary source, outside the render loop.
        const encoded = url.slice(url.indexOf(',') + 1)
        const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
        fv.src = URL.createObjectURL(new Blob([bytes], {type:'video/mp4'}))
        syncPlay()
      }
      script.src = './media/local-film.js'
      script.onload = script.onerror = () => {
        delete window.alLocalFilm
        script.remove()
        loading = false
      }
      document.head.append(script)
      return
    }
    if (should && fv.paused) fv.play().catch(() => {
      if (shouldPresent() && fv.paused) { userPlay = false; emitFilmState() }
    })
    else if (!should && !fv.paused) { fv.pause(); stopPump() }
    if (should && !fv.paused) startPump()
  }
  const updateRoom = () => {
    const txt = document.getElementById('current')?.textContent || ''
    inRoom = txt.trim().startsWith('02')
    const dlg = document.querySelector('dialog')
    dialogOpen = !!(dlg && dlg.open)
    syncPlay()
  }
  fv.addEventListener('loadeddata', () => {
    videoReady = projection.material.visible = true
    smat.visible = false
    renderVideoFrame()
    syncPlay()
  })
  let filmEventPending = false
  const emitFilmState = () => {
    if (filmEventPending) return
    filmEventPending = true
    requestAnimationFrame(() => { filmEventPending = false; try { window.dispatchEvent(new Event('al-hands-film-state')) } catch {} })
  }
  if (!fv.requestVideoFrameCallback) fv.addEventListener('timeupdate', pumpStep)
  fv.addEventListener('play', () => { emitFilmState(); startPump() })
  fv.addEventListener('pause', () => { stopPump(); emitFilmState(); renderVideoFrame() })
  fv.addEventListener('volumechange', emitFilmState)
  fv.addEventListener('error', () => {
    videoReady = projection.material.visible = false
    smat.visible = true
    renderVideoFrame()
  })
  try {
    const mo1 = new MutationObserver(updateRoom)
    const cur = document.getElementById('current')
    if (cur) mo1.observe(cur, {subtree:true, childList:true, characterData:true})
    const mo2 = new MutationObserver(updateRoom)
    mo2.observe(document.body, {subtree:true, attributes:true, attributeFilter:['open']})
    document.addEventListener('visibilitychange', updateRoom)
    window.addEventListener('pagehide', () => { stopPump(); try { fv.pause() } catch {} }, {once:true})
  } catch {}

  filmController = {
    state: () => ({
      available:true,
      playing:!fv.paused && !fv.ended,
      userPlay, sound:soundOn, ready:videoReady,
      mode: videoReady ? 'video' : 'poster-loading',
      currentTime:fv.currentTime, duration:fv.duration || 0,
      src:local ? "local-film" : fv.currentSrc || fv.src, inRoom, dialogOpen,
    }),
    action: (action, value) => {
      if (action === 'toggle') { userPlay = !userPlay; syncPlay(); return userPlay }
      if (action === 'play') { userPlay = true; syncPlay(); return true }
      if (action === 'pause') { userPlay = false; syncPlay(); return true }
      if (action === 'sound') {
        soundOn = !soundOn; fv.muted = !soundOn
        if (soundOn) userPlay = true
        syncPlay()
        return soundOn
      }
      if (action === 'seek' && typeof value === 'number') {
        userPlay = false
        fv.pause()
        return new Promise(resolve => {
          let finished = false
          const done = () => { if (!finished) { finished = true; setTimeout(() => { updateRoom(); renderVideoFrame(); resolve(true) }, 60) } }
          const doSeek = () => {
            fv.addEventListener('seeked', done, {once:true})
            fv.currentTime = value
            setTimeout(done, 1800)
          }
          if (fv.readyState >= 1) doSeek()
          else { fv.addEventListener('loadedmetadata', doSeek, {once:true}); setTimeout(done, 3500) }
        })
      }
      return false
    },
  }
  if (local) syncPlay() // Prepare the first frame alongside the gallery assets before walking.
  else fv.src = './media/hands-interview-ai-illustration.mp4'
  setTimeout(updateRoom, 0)
}


