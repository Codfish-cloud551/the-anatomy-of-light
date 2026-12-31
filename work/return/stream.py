from pathlib import Path
p=Path('hands-film.internal.js')
s=p.read_text()
assert 'fv.src = url; syncPlay()' in s
Path('work/return/data-url.js').write_text(s)
s=s.replace('window.alLocalFilm = url => { fv.src = url; syncPlay() }',"""window.alLocalFilm = url => {
        // Keep the decoder on a seekable binary source, outside the render loop.
        const encoded = url.slice(url.indexOf(',') + 1)
        const bytes = Uint8Array.fromBase64 ? Uint8Array.fromBase64(encoded) : Uint8Array.from(atob(encoded), c => c.charCodeAt(0))
        fv.src = URL.createObjectURL(new Blob([bytes], {type:'video/mp4'}))
        syncPlay()
      }""")
p.write_text(s)
p=Path('work/return/full-run.cjs')
s=p.read_text().replace("process.argv[2]==='local'","process.argv[2]!=='http'").replace("track.push([t,exhibitionMap.getState().current,performance.now()])","track.push([t,exhibitionMap.getState().current,performance.now(),document.querySelector('video')?.currentTime])").replace("return {build:","return {slow:track.slice(1).flatMap(([t,id,now,film],i)=>now-track[i][2]>80?[[id,Math.round(now-track[i][2]),film]]:[]),build:")
p.write_text(s)
