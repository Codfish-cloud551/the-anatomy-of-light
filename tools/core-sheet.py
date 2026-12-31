# Blender Python. Run after macro-bake.py on the core derivative.
exec(open('tools/macro-bake.py').read().split('def adjacency')[0])
read('macro/core')
a=doc['meshes'][0]['primitives'][0]['attributes']
assert '_SHEET' not in a
v,n,u,f=fields(doc['meshes'][0])
scale=doc['nodes'][0]['scale'][0]
pos,inv=np.unique(v,axis=0,return_inverse=True);inv=inv.ravel()
norm=np.zeros_like(pos);np.add.at(norm,inv,n);norm=unit(norm)
tri=inv[f]
tree=BVHTree.FromPolygons(pos.tolist(),tri.tolist(),all_triangles=True)
th=np.array([tree.ray_cast(Vector(p-.00008*d),Vector(-d),.05)[3] or .05 for p,d in zip(pos,norm)])*scale
sheet=np.clip((.047-th)/.017,0,1)
i=tri.ravel();j=np.roll(tri,1,1).ravel()
deg=np.maximum(1,np.bincount(i,minlength=len(pos)))
for _ in range(2):sheet=.5*(sheet+np.bincount(i,weights=sheet[j],minlength=len(pos))/deg)
# Only thin vertices connected to the dyed stock. Exclude thin bamboo splinters.
import bpy
tex=bpy.data.images.load(str(Path('vendor/master/work/coreColor.webp').resolve()))
w,h=tex.size
rgb=np.empty(w*h*4,'f')
tex.pixels.foreach_get(rgb)
blue=rgb.reshape(h,w,4)[h-1-(u[:,1]*h).astype(int)%h,(u[:,0]*w).astype(int)%w,2]
del rgb
stock=np.zeros(len(pos))
np.maximum.at(stock,inv,(blue>.42).astype(float))
for _ in range(3):np.maximum.at(stock,i,stock[j])
print('confirmed thin stock',sum((sheet>.75)&(stock>0)))
sheet*=stock
# Pull opposing faces towards the midplane, limiting travel on very thin or folded edges.
travel=np.maximum(0,np.minimum(.008,(th-.005)*.4))*sheet
def crosses(p):
 x,y,z=p[tri].transpose(1,0,2)
 return np.cross(y-x,z-x)
base=crosses(pos)
for step in range(24):
 new=pos-norm*(travel/scale)[:,None]
 bad=(base*crosses(new)).sum(1)<.23*(base*base).sum(1)
 if not bad.any():break
 travel[np.unique(tri[bad])]*=.5
assert not bad.any()
print('sheet verts, median reduction m, inverted triangles',sum(sheet>.75),2*np.median(travel[sheet>.75]),bad.sum())
arr(a['POSITION'])[:]=new[inv]
weighted=np.zeros_like(pos)
for corner in tri.T:np.add.at(weighted,corner,crosses(new))
updated=unit(weighted)[inv]
mix=(.57*sheet[inv]*(np.sum(n*updated,axis=1)>.55))[:,None]
arr(a['NORMAL'])[:]=unit(n*(1-mix)+updated*mix)
a['_SHEET']=attribute(np.rint(sheet[inv,None]*255).astype('B'))
save('core')
