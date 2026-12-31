# Offline four diffuse bounces on the gallery shell. Blender Python, world metres (y up).
from mathutils.bvhtree import BVHTree
from mathutils import Vector
import numpy as np, json,math,base64
from pathlib import Path
v=np.fromfile('work/macro/shell.bin','f').reshape(-1,3)
tree=BVHTree.FromPolygons(v.tolist(),np.arange(len(v)).reshape(-1,3).tolist(),all_triangles=True)
cast=tree.ray_cast
rooms=json.loads(Path('layout.json').read_text('utf8'))['rooms']
# Radiance proxies for ceiling diffusion, paper lanterns, screen and skylight.
sources=[
 [(-1.15,3.83,22.4,4.5,(1,.76,.48)),(0,2.6,13.9,5,(1,.61,.32))],
 [(0,3.5,0,18,(1,.145,.042)),(4.65,5.19,-3.1,6,(1,.48,.24)),(-5,7.9,2.6,20,(.85,.94,1))]+[(x,9.65,z,14,(1,.92,.79)) for z in [8.5,.5,-7.5,-15.5] for x in [-6,1,8]],
 [(13.2,2.7,27,11,(1,.76,.58)),(13.2,4.6,19.5,3,(.69,.8,1))],
 [(31.5,9.2,z,46,(.71,.87,1)) for z in [7,11,15,19,23,26]]+[(39,7,14,14,(1,.81,.6))],
 [(38.4,5.55,-.6,10,(1,.87,.63)),(41.9,5.55,-4.3,10,(1,.87,.63)),(37.6,5.5,-11,7,(1,.9,.74))],[]]
sources=[[(Vector((x,y,z)),c,Vector(rgb)) for x,y,z,c,rgb in r] for r in sources]
N=96
dirs=[]
for i in range(N):
 y=(i+.5)*2/N-1;r=math.sqrt(1-y*y)
 dirs.append(Vector((r*math.cos(i*2.399963),y,r*math.sin(i*2.399963))))
grid=np.zeros((64,12,64,4),'f')
# Quantize by position and face orientation so opposite sides of walls stay separate.
def patch(p,n):
 axis=max(range(3),key=lambda a:abs(n[a]))
 return (round(p.x*2),round(p.y*2),round(p.z*2),axis,n[axis]>0)
for ri,room in enumerate(rooms[:5]):
 patches={}; points=[]; probe=[]; hits=[]
 x0,z0,x1,z1=room['box']
 for iz in range(64):
  z=iz-28.5
  if not -z1<=z<=-z0:continue
  for ix in range(64):
   x=ix-12.5
   if not x0<=x<=x1:continue
   for iy in range(round(room['height'])):
    origin=Vector((x,iy+.46,z))
    color=Vector();distance=0
    for d in dirs:
     p,n,idx,dist=cast(origin,d,20)
     if idx is None:continue
     if n.dot(d)>0:n.negate()
     distance+=1/(1+dist*dist*.43)
     key=patch(p,n)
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
# Normalized filter only inside measured volume to keep wall-edge samples stable.
mask=(grid.sum(3,keepdims=True)>0).astype('f')
for axis in [0,1,2]:
 for field in (grid,mask):field[:]=.5*field+.25*(np.roll(field,1,axis)+np.roll(field,-1,axis))
grid/=np.maximum(mask,.001)
grid[:,:,:,:3]=np.sqrt(grid[:,:,:,:3]*.84)
print(np.percentile(grid[mask[:,:,:,0]>.49],[1,25,50,90,99],axis=0))
raw=np.clip(np.rint(grid*255),0,255).astype('B').tobytes()
Path('assets/macro/room.js').write_text("export default '"+base64.b64encode(raw).decode()+"'\n",'utf8')
