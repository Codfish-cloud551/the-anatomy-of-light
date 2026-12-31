// Keep the original GLB attributes and full index intact. Only append distant indices.
module.exports = function addLOD(src, opt) {
  const end = 20 + src.readUInt32LE(12)
  const doc = JSON.parse(src.subarray(20,end))
  const chunks = [src.subarray(end+8)]
  let size = chunks[0].length
  function array(id, n) {
    const a = doc.accessors[id], v = doc.bufferViews[a.bufferView]
    const Type = {5121:Uint8Array,5123:Uint16Array,5125:Uint32Array,5126:Float32Array}[a.componentType]
    if(v.byteStride) throw Error('Expected packed exhibition mesh')
    return new Type(src.buffer,src.byteOffset+end+8+(v.byteOffset||0)+(a.byteOffset||0),a.count*n)
  }
  for(const mesh of doc.meshes) for(const p of mesh.primitives){
    const a = p.attributes
    if(a._IRR == null || doc.accessors[p.indices].count < 90000) continue
    const idx = array(p.indices,1), pos = array(a.POSITION,3)
    const normals = array(a.NORMAL,3), uv = array(a.TEXCOORD_0,2), light = array(a._IRR,4)
    const scale = opt.getScale(pos,3)
    const sheet = a._SHEET == null ? null : array(a._SHEET,1)
    const attrs = new Float32Array(pos.length/3*10)
    for(let i=0,j=0;i<pos.length/3;i++){
      for(let k=0;k<3;k++) attrs[j++] = normals[i*3+k]
      for(let k=0;k<2;k++) attrs[j++] = uv[i*2+k]
      for(let k=0;k<4;k++) attrs[j++] = light[i*4+k]/255
      attrs[j++] = sheet ? sheet[i]/255 : 0
    }
    const [low,error] = opt.simplifyWithAttributes(idx,pos,3,attrs,10,
      [.012,.012,.012,.06,.06,.03,.03,.03,.04,.15],null,Math.floor(idx.length/12)*3,.0015,['LockBorder'])
    if(low.length > idx.length*.8) continue
    const bufferView = doc.bufferViews.push({buffer:0,byteOffset:size,byteLength:low.byteLength,target:34963})-1
    const accessor = doc.accessors.push({bufferView,componentType:doc.accessors[p.indices].componentType,count:low.length,type:'SCALAR'})-1
    p.extras = {...p.extras, distant:{accessor,error:scale*Math.max(error,.0005)}}
    chunks.push(Buffer.from(low.buffer,low.byteOffset,low.byteLength))
    size += low.byteLength
    if(size%4){chunks.push(Buffer.alloc(2));size+=2}
  }
  if(chunks.length===1) return src
  doc.buffers[0].byteLength = size
  const json = Buffer.from(JSON.stringify(doc))
  const padded = Math.ceil(json.length/4)*4
  const head = Buffer.alloc(28+padded,32)
  src.copy(head,0,0,20)
  head.writeUInt32LE(head.length+size,8)
  head.writeUInt32LE(padded,12)
  json.copy(head,20)
  head.writeUInt32LE(size,20+padded)
  head.writeUInt32LE(0x004e4942,24+padded)
  return Buffer.concat([head,...chunks])
}
