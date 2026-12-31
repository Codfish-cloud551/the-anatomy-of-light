exec(open('tools/macro-bake.py').read().split('def adjacency')[0])
read('macro/core')
v,n,u,f=fields(doc['meshes'][0])
tree=BVHTree.FromPolygons(v.tolist(),f.tolist(),all_triangles=True)
th=np.array([tree.ray_cast(Vector(p-.0001*a),Vector(-a),.05)[3] or .05 for p,a in zip(v,n)])*4.033
np.save('work/return/th.npy',th)
