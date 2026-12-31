from pathlib import Path
p=Path('tools/room-bounce.py')
s=p.read_text().replace('single diffuse bounce','four diffuse bounces').replace('for ri,room', '''# Quantize by position and face orientation so opposite sides of walls stay separate.
def patch(p,n):
 axis=max(range(3),key=lambda a:abs(n[a]))
 return (round(p.x*2),round(p.y*2),round(p.z*2),axis,n[axis]>0)
for ri,room''').replace(' x0,z0',' patches={}; points=[]; probe=[]; hits=[]\n x0,z0')
s=s[:s.index('     # Nearest')]+'''     key=patch(p,n)
     if key not in patches:
      patches[key]=len(points);points.append((p,n))
     probe.append((iz*12+iy)*64+ix);hits.append(patches[key])
    grid[iz,iy,ix,3]=distance/N
 # Cast form factors once, then propagate outgoing radiance in linear RGB.
 direct=np.zeros((len(points),3));rows=[];cols=[];weights=[]
 for i,(p,n) in enumerate(points):
  rho=.33 if n.y>.8 else .54 if n.y<-.8 else .46
  albedo=np.array((1.,.966,.915) if ri!=2 else (.52,.46,.41))*rho
  start=p+n*.012
  for q,power,tint in sources[ri]:
   l=q-p;ll=l.length_squared
   if ll>156 or ll<.01:continue
   cosine=l.dot(n)/math.sqrt(ll)
   if cosine<.02 or cast(start,l,math.sqrt(ll)-.08)[2] is not None:continue
   direct[i]+=np.array(tint)*albedo*(power*cosine/(ll+3))
  for d in dirs:
   cos=n.dot(d)
   if cos<=0:continue
   q,m,j,_=cast(start,d,30)
   if j is None:continue
   if m.dot(d)>0:m.negate()
   k=patch(q,m)
   if k not in patches:continue
   rows.append(i);cols.append(patches[k]);weights.append(albedo*(4*cos/N))
 rows=np.array(rows);cols=np.array(cols);weights=np.array(weights)
 flux=direct.copy();total=flux.copy();means=[flux.mean()]
 for b in range(3):
  energy=flux[cols]*weights
  flux=np.stack([np.bincount(rows,weights=w,minlength=len(points)) for w in energy.T],1)
  total+=flux;means.append(flux.mean())
 print(ri,len(points),means,flush=True)
 idx=np.unique(probe)
 for c in range(3):
  v=np.bincount(probe,weights=total[hits,c])
  grid.reshape(-1,4)[idx,c]=v[idx]/N
'''+s[s.index('# Normalized'):]
p.write_text(s)

