from pathlib import Path
p=Path('build.cjs')
s=p.read_text('utf8').replace("(k==='gallery'?'assets/':'assets/macro/') + k","'assets/macro/' + k")
s=s.replace("'museum.js', 'lens.js',", "'museum.js', 'lens.js', 'assets/macro/room.js',")
p.write_text(s,'utf8')
p=Path('check-route.cjs')
p.write_text(p.read_text('utf8').replace("(key==='gallery'?'assets/':'assets/macro/')+key","'assets/macro/'+key"),'utf8')
