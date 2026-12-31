from pathlib import Path
p=Path('build.cjs')
s=p.read_text()
i=s.index("put('index.html'")
s=s[:i]+"""// Local files have opaque origins. Supply a same-document source only to internal builds.
const localFilm = 'window.alLocalFilm("data:video/mp4;base64,' + fs.readFileSync('exhibition-media/hands-interview-ai-illustration.mp4').toString('base64') + '")'
put('media/local-film.js', localFilm)
"""+s[i:]
s=s.replace("put('embed/index.html'", "put('embed/media/local-film.js',localFilm)\nput('embed/index.html'")
p.write_text(s)
p=Path('hands-film.internal.js')
s=p.read_text().replace("const canUseGLVideo = location.protocol !== 'file:'","const local = location.protocol === 'file:'").replace('canUseGLVideo && ','').replace('    if (!canUseGLVideo) return\n','').replace("!canUseGLVideo ? 'poster-file-protocol' : (vtex ? 'video' : 'poster-loading')","videoReady ? 'video' : 'poster-loading'").replace('src:fv.currentSrc || fv.src','src:local ? "local-film" : fv.currentSrc || fv.src')
s=s.replace('    smat.map = vtex;', '    smat.needsUpdate = true\n    smat.map = vtex;').replace('if (smat.map !== posterTex) {','if (smat.map !== posterTex) { smat.needsUpdate = true;')
s=s.replace('  const syncPlay = () => {','''  let loading = false
  const syncPlay = () => {''').replace('    if (should && fv.paused) fv.play().catch(() => {})','''    if (should && local && !fv.hasAttribute('src')) {
      if (loading) return
      loading = true
      const script = document.createElement('script')
      window.alLocalFilm = url => { fv.src = url; syncPlay() }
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
    })''')
s=s[:s.index('  // On file://')]+"""  if (!local) fv.src = './media/hands-interview-ai-illustration.mp4'
  setTimeout(updateRoom, 0)
}
"""
s=s.replace('    else { pumpActive = false; renderVideoFrame() }','    else renderVideoFrame()').replace("  fv.addEventListener('play',", "  if (!fv.requestVideoFrameCallback) fv.addEventListener('timeupdate', pumpStep)\n  fv.addEventListener('play',")
p.write_text(s)
p=Path('tools/hands-film-qa.cjs')
s=p.read_text().replace('poster fallback in WebGL','live local WebGL video')
i=s.index("      const st = await p.evaluate",s.index('// C. file:'))
s=s[:i]+"""      await p.waitForFunction(()=> __handsFilm.state().ready && __handsFilm.state().playing && __handsFilm.state().currentTime>1)
      const a=await p.locator('#hallView').screenshot()
      await p.waitForFunction(()=> __handsFilm.state().currentTime>=8.5)
      const b=await p.locator('#hallView').screenshot()
      const mad=meanAbsDiff(a,b,{x:505,y:265,width:430,height:230})
      check('file:// live WebGL screen advances without manual redraw',mad>5,{mad})
      fs.writeFileSync(path.join(out,'local-a.png'),a)
      fs.writeFileSync(path.join(out,'local-b.png'),b)
"""+s[s.index("      await p.locator('aside button')",i):]
p.write_text(s.replace('file:// fallback run','file:// local run'))

