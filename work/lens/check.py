from pathlib import Path
s=Path('work/lens/walk.cjs').read_text('utf-8-sig')
s=s[:s.index(" for(const k of")] +s[s.index('}finally'):]
s=s.replace("'walk.json'","'walk-repeat.json'").replace("max:d.at(-1)","max:d.at(-1),stalls:track.slice(1).flatMap(([t,id],i)=>t-track[i][0]>90?[[t-track[0][0],id,t-track[i][0]]:[])")
Path('work/lens/repeat.cjs').write_text(s,'utf8')
s=Path('work/lens/contact.py').read_text('utf-8-sig').replace('work/photo/contact.jpg','work/lens/clean.jpg').replace('archive lit','archive lit detail')
Path('work/lens/contact.py').write_text(s,'utf8')
