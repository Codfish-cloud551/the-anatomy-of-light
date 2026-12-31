exec(open('tools/macro-bake.py',encoding='utf-8-sig').read())
read('rebuilt')
v,n,uv,f=fields(doc['meshes'][0]);a=np.degrees(np.arctan2(v[:,0],v[:,2]));e=np.degrees(np.arcsin(unit(v)[:,1]))
for t in [a,e]:
 h,b=np.histogram(t,bins=np.arange(-180,181,1));print(sorted([(i-180,int(x)) for i,x in enumerate(h) if x>np.percentile(h,85)]))
print(doc['scenes'])
read('lotusHero')
v,n,uv,f=fields(doc['meshes'][2]);print(uv[:12],f[:5])
