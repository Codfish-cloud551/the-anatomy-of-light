exec(open('tools/macro-bake.py').read().split('from mathutils')[0])
from PIL import Image
read('macro/core')
v,n,u,f=fields(doc['meshes'][0])
im=np.array(Image.open('vendor/master/work/coreColor.webp'))
print(im.shape)
r,g,b=im[tuple((u[:,::-1]*im.shape[:2]).astype(int).clip(0,len(im)-1).T),:3].T if False else im[(u[:,1]*len(im)).astype(int)%len(im),(u[:,0]*im.shape[1]).astype(int)%im.shape[1],:3].T
th=np.load('work/return/th.npy')
for mask in [b>170,b<95,(b>=95)&(b<=170)]:
 print(mask.sum(),np.percentile(th[mask],[1,10,25,50,75,90,99]))
 print(np.histogram(th[mask],np.arange(0,.16,.005))[0])
