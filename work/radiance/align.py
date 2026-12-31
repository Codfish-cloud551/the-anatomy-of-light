from pathlib import Path
p=Path('exhibits.js')
s=p.read_text(encoding='utf8').replace('vec4(1.82,2.63,3.49,4.34)','vec4(1.83,2.66,3.44,4.23)').replace('nearBand=min(nearBand,min(abs(h-5.14),abs(h-5.55)));','''// Peak heights of the unpapered hoop vertices in core.glb, in world metres.
        band=abs(vec4(h)-vec4(1.14,1.31,5.12,5.35));
        nearBand=min(nearBand,min(min(band.x,band.y),min(band.z,band.w)));
        nearBand=min(nearBand,abs(h-5.73));''').replace('smoothstep(.033,.095,nearBand)','smoothstep(.041,.087,nearBand)').replace('az*.955+.17*h','az*.955+.065*h')
p.write_text(s,encoding='utf8')

