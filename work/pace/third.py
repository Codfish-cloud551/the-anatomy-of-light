from pathlib import Path
p=Path('hands-film.internal.js')
s=Path('work/pace/before/hands-film.internal.js').read_text()
s=s.replace('  let vtex = null, videoReady = false,',"""  // Both material variants must exist before compileAsync, even when decode is late.
  const vtex = new T.VideoTexture(fv)
  vtex.colorSpace = T.SRGBColorSpace
  const projection = screenMesh.clone()
  projection.material = smat.clone()
  projection.material.map = projection.material.emissiveMap = vtex
  projection.material.emissiveIntensity = .77
  projection.visible = false
  high.add(projection)
  let videoReady = false,""")
i=s.index('    if (!vtex)')
j=s.index('    renderVideoFrame()',i)
s=s[:i]+"""    videoReady = projection.visible = true
    screenMesh.visible = false
"""+s[j:]
i=s.index('    videoReady = false')
j=s.index('  })',i)
s=s[:i]+"""    videoReady = projection.visible = false
    screenMesh.visible = true
    renderVideoFrame()
"""+s[j:]
s=s.replace('if (vtex) vtex.needsUpdate = true','if (videoReady) vtex.needsUpdate = true')
p.write_text(s)
