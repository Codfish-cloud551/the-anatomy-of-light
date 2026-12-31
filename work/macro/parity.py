from pathlib import Path
s=Path('tools/selected-target-qa.cjs').read_text('utf8')
s=s.replace('./http-server.cjs','../../tools/http-server.cjs').replace("path.resolve(__dirname, '..')","process.cwd()").replace('proof/selected-target-qa','work/macro/parity').replace('selected-target-qa','embed-parity')
s='\n'.join(l for l in s.splitlines() if 'golden parity' not in l)
Path('work/macro/parity.cjs').write_text('// Only standalone vs museum, historic deviations logged separately.\n'+s,'utf8')


