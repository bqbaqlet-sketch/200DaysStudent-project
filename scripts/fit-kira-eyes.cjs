const fs=require('fs'),path=require('path'),THREE=require('three'),{createCanvas,loadImage}=require('@napi-rs/canvas');
(async()=>{
 const folder=path.resolve(__dirname,'../assets/characters/kira'),file=path.join(folder,'kira-asset.json'),asset=JSON.parse(fs.readFileSync(file)),bytes=Buffer.from(asset.mesh,'base64');let offset=0;
 const read=(Type,count)=>{const a=new Type(bytes.buffer,bytes.byteOffset+offset,count);offset=Math.ceil((offset+a.byteLength)/4)*4;return a;};
 const packed=read(Int16Array,asset.vertices*3),positions=Float32Array.from(packed,n=>n/12000),normals=read(Int8Array,asset.vertices*3),uv=Float32Array.from(read(Uint16Array,asset.vertices*2),n=>n/65535);read(Uint8Array,asset.vertices*4);read(Uint8Array,asset.vertices*4);const indices=read(Uint16Array,asset.indexCount);
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));geometry.setAttribute('normal',new THREE.Float32BufferAttribute(Float32Array.from(normals,n=>n/127),3));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));const face=[];for(let k=0;k<indices.length;k+=3){const tri=[indices[k],indices[k+1],indices[k+2]];if(tri.some(i=>positions[i*3+1]>1.50&&positions[i*3+1]<1.62&&Math.abs(positions[i*3])<.095&&positions[i*3+2]>.02))face.push(...tri);}geometry.setIndex(face);
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster();mesh.updateMatrixWorld();
 const hitAt=(x,y)=>{ray.set(new THREE.Vector3(x,y,.4),new THREE.Vector3(0,0,-1));const hit=ray.intersectObject(mesh)[0];if(!hit)throw Error('Missing Kira face at '+[x,y]);return hit;};
 const profile={columns:48,rows:36,halfWidth:.031,halfHeight:.025,eyeWidth:.0166,upper:.0072,lower:.0043,irisRadius:.0060,pupilRadius:.0019,centers:[[-.0375,1.5608,0],[.0370,1.5608,0]],depths:[],normals:[],skinTop:[],skinBottom:[],skinSurface:[]};
 // Remove the generated ridges inside the eyelid area, without moving brows or cheeks.
 if(!process.argv.includes('--profile-only'))for(const center of profile.centers){
  const corners=[[-1,-1],[1,-1],[-1,1],[1,1]].map(([x,y])=>hitAt(center[0]+x*.027,center[1]+(y<0?-.019:.014)).point.z);
  for(let i=0;i<asset.vertices;i++){
   const x=positions[i*3],y=positions[i*3+1],z=positions[i*3+2],u=(x-center[0])/.027,v=(y-center[1]+.002)/.018,r=u*u+v*v;if(r>=1||z<.035)continue;
   const a=(u+1)/2,b=(v+1)/2,bridge=THREE.MathUtils.lerp(THREE.MathUtils.lerp(corners[0],corners[1],a),THREE.MathUtils.lerp(corners[2],corners[3],a),b)+.001*(1-r),weight=THREE.MathUtils.smoothstep(1-r,0,.6);
   positions[i*3+2]=THREE.MathUtils.lerp(z,bridge,weight);packed[i*3+2]=Math.round(positions[i*3+2]*12000);
   const dx=THREE.MathUtils.lerp(corners[1]-corners[0],corners[3]-corners[2],b)/.054-.002*u/.027,dy=THREE.MathUtils.lerp(corners[2]-corners[0],corners[3]-corners[1],a)/.036-.002*v/.018,targetNormal=new THREE.Vector3(-dx,-dy,1).normalize(),oldNormal=new THREE.Vector3(normals[i*3]/127,normals[i*3+1]/127,normals[i*3+2]/127).lerp(targetNormal,weight).normalize();for(let k=0;k<3;k++)normals[i*3+k]=Math.round(oldNormal.getComponent(k)*127);
  }
 }
 geometry.attributes.position.copyArray(positions);geometry.attributes.position.needsUpdate=true;geometry.attributes.normal.copyArray(Float32Array.from(normals,n=>n/127));
 const image=await loadImage(Buffer.from(asset.maps.color.split(',')[1],'base64')),canvas=createCanvas(image.width,image.height),g=canvas.getContext('2d');g.drawImage(image,0,0);const pixels=g.getImageData(0,0,image.width,image.height).data;
 const colorAt=(x,y)=>{const hit=hitAt(x,y),xx=Math.round(hit.uv.x*(image.width-1)),yy=Math.round(hit.uv.y*(image.height-1)),i=(yy*image.width+xx)*4;return [pixels[i]/255,pixels[i+1]/255,pixels[i+2]/255];};
 for(const center of profile.centers){
  center[2]=hitAt(center[0],center[1]).point.z+.001;
  profile.skinTop.push(Array.from({length:profile.columns+1},(_,i)=>colorAt(center[0]+(i/profile.columns*2-1)*profile.halfWidth,center[1]+.015)));
  profile.skinBottom.push(Array.from({length:profile.columns+1},(_,i)=>colorAt(center[0]+(i/profile.columns*2-1)*profile.halfWidth,center[1]-.024)));
  const depths=[],eyeNormals=[],surface=[];for(let j=0;j<=profile.rows;j++)for(let i=0;i<=profile.columns;i++){
   const u=i/profile.columns*2-1,v=j/profile.rows*2-1,hit=hitAt(center[0]+u*profile.halfWidth,center[1]+v*profile.halfHeight);depths.push(hit.point.z+.0008);const pixel=(Math.round(hit.uv.y*(image.height-1))*image.width+Math.round(hit.uv.x*(image.width-1)))*4;surface.push(pixels[pixel]/255,pixels[pixel+1]/255,pixels[pixel+2]/255);
   const ids=[hit.face.a,hit.face.b,hit.face.c],vertices=ids.map(id=>new THREE.Vector3().fromBufferAttribute(geometry.attributes.position,id)),bary=THREE.Triangle.getBarycoord(hit.point,...vertices,new THREE.Vector3()),normal=new THREE.Vector3();ids.forEach((id,k)=>normal.addScaledVector(new THREE.Vector3().fromBufferAttribute(geometry.attributes.normal,id),bary.getComponent(k)));eyeNormals.push(...normal.normalize().toArray());
  }
  // Heal the original generated eye outlines before drawing larger eyelids.
  // Keep the surrounding skin at the patch boundary for an invisible join.
  const side=profile.skinTop.length-1;
  for(let j=0;j<=profile.rows;j++)for(let i=0;i<=profile.columns;i++){
   const x=(i/profile.columns*2-1)*profile.halfWidth,y=(j/profile.rows*2-1)*profile.halfHeight;
   const erase=(1-THREE.MathUtils.smoothstep(Math.abs(x),.021,.029))*(1-THREE.MathUtils.smoothstep(Math.abs(y+.003),.014,.022));
   const blend=THREE.MathUtils.clamp((y+.024)/.039,0,1),offset=(j*(profile.columns+1)+i)*3;
   for(let k=0;k<3;k++)surface[offset+k]=THREE.MathUtils.lerp(surface[offset+k],THREE.MathUtils.lerp(profile.skinBottom[side][i][k],profile.skinTop[side][i][k],blend),erase);
  }
  profile.depths.push(depths);profile.normals.push(eyeNormals);profile.skinSurface.push(surface);
 }
 asset.mesh=bytes.toString('base64');fs.writeFileSync(file,JSON.stringify(asset));fs.writeFileSync(path.join(folder,'eye-profile.json'),JSON.stringify(profile));console.log(JSON.stringify({centers:profile.centers,reference:'reference.jpg',eyeWidth:profile.eyeWidth*2,iris:'dark brown'}));
})().catch(e=>{console.error(e);process.exitCode=1});
