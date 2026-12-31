from pathlib import Path
p=Path('tools/rights_audit.py')
s=p.read_text()
Path('work/return/before/rights_audit.py').write_text(s)
s=s.replace("'media/hands-interview-ai-poster.jpg']","'media/hands-interview-ai-poster.jpg', 'media/local-film.js']").replace("27-file","{len(embed_allowed)}-file")
s=s.replace("        if ep.read_bytes() != (D / 'exhibition-media' / f.split('/')[-1]).read_bytes():", """        if f == 'media/local-film.js':
            verified = (D / 'exhibition-media/hands-interview-ai-illustration.mp4').read_bytes()
            expected = b'window.alLocalFilm("data:video/mp4;base64,' + base64.b64encode(verified) + b'")'
        else:
            expected = (D / 'exhibition-media' / f.split('/')[-1]).read_bytes()
        if ep.read_bytes() != expected:""")
s=s.replace("    if hashlib.sha256(p.read_bytes()).hexdigest() not in media_sha_expected:", """    payload = p.read_bytes()
    if p.name == 'local-film.js':
        payload = base64.b64decode(payload.split(b',',1)[1][:-2],validate=True)
    if hashlib.sha256(payload).hexdigest() not in media_sha_expected:""")
p.write_text(s)
