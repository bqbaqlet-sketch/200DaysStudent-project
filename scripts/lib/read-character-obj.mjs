// Preserve separate OBJ corner normals and UV seams in one indexed mesh.
export function readCharacterObj(text,{wideIndices=false}={}){
 const positions=[],normals=[],uv=[],packedPositions=[],packedNormals=[],packedUv=[],indices=[],corners=new Map();
 const resolve=(raw,count)=>{const index=Number(raw);if(!Number.isInteger(index)||index===0)throw Error('Invalid OBJ index');const resolved=index>0?index-1:count+index;if(resolved<0||resolved>=count)throw Error('OBJ index out of bounds');return resolved;};
 for(const line of text.split(/\r?\n/)){
  const fields=line.trim().split(/\s+/),kind=fields.shift();
  if(['v','vn','vt'].includes(kind)){
   const width=kind==='vt'?2:3,values=fields.slice(0,width).map(Number);if(values.length!==width||!values.every(Number.isFinite))throw Error('Invalid OBJ attribute');
   (kind==='v'?positions:kind==='vn'?normals:uv).push(values);
  }else if(kind==='f'){
   if(fields.length<3)throw Error('Invalid OBJ face');
   const face=fields.map(corner=>{
    const parts=corner.split('/');if(parts.length!==3||!parts[1]||!parts[2])throw Error('Character OBJ requires UVs and normals');
    const p=resolve(parts[0],positions.length),t=resolve(parts[1],uv.length),n=resolve(parts[2],normals.length),key=[p,t,n].join('/');
    if(!corners.has(key)){corners.set(key,corners.size);packedPositions.push(...positions[p]);packedNormals.push(...normals[n]);packedUv.push(uv[t][0],1-uv[t][1]);}
    return corners.get(key);
   });
   for(let i=1;i<face.length-1;i++)indices.push(face[0],face[i],face[i+1]);
  }
 }
 const Index=wideIndices?Uint32Array:Uint16Array;
 if(!indices.length||(!wideIndices&&packedPositions.length/3>=65536))throw Error('Invalid packed character size');
 return {positions:Float32Array.from(packedPositions),normals:Float32Array.from(packedNormals),uv:Float32Array.from(packedUv),indices:Index.from(indices),sourceVertices:positions.length,sourceFaces:indices.length/3};
}
