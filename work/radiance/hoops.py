import json,struct,numpy as np
b=open('assets/macro/core.glb','rb').read();end=20+struct.unpack_from('<I',b,12)[0];j=json.loads(b[20:end])
def attr(idx,dtype,n):
 a=j['accessors'][idx];return np.frombuffer(b,dtype,a['count']*n,end+8+j['bufferViews'][a['bufferView']].get('byteOffset',0)).reshape((-1,n))
xyz=attr(0,'f',3)
h=5.86-4.820418-xyz[:,2]*4.03329
mask=attr(5,'B',1).ravel()<32
bins=np.arange(1,5.9,.01)
hist=np.histogram(h[mask],bins)[0]
sm=np.convolve(hist,np.ones(8),'same')
for i in np.argsort(-sm)[:]:
 if sm[i]<2000:continue
 print(round(bins[i],3),int(sm[i]))
 sm[max(i-12,0):i+12]=0

