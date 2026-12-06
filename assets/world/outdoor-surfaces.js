// Shared visible-ground sampling for feet, navigation and weather decals.
function createOutdoorSurfaceSampler(world,id){
 if(world.outdoorSurfaces)return world.outdoorSurfaces;
 const patches=[],cells=new Map(),cell=4,box=new THREE.Box3(),size=new THREE.Vector3(),matrix=new THREE.Matrix4(),instance=new THREE.Matrix4(),normalMatrix=new THREE.Matrix3();
 const grassMaterials=new Set(id==='college'&&typeof m!=='undefined'?[m.grass,m.field]:(world.seasonalMaterials?.grass||[]));
 world.scene.updateMatrixWorld(true);
 function add(poly,normal,grassy){
  if(Math.abs(normal.y)<.75)return;
  const origin=poly[0],a=Math.min(...poly.map(p=>p.x)),b=Math.min(...poly.map(p=>p.z)),c=Math.max(...poly.map(p=>p.x)),d=Math.max(...poly.map(p=>p.z));
  if(c-a<.035||d-b<.035)return;
  const patch={poly,normal,origin,a,b,c,d,grassy};patches.push(patch);
  for(let x=Math.floor(a/cell);x<=Math.floor(c/cell);x++)for(let z=Math.floor(b/cell);z<=Math.floor(d/cell);z++){const key=x+','+z;if(!cells.has(key))cells.set(key,[]);cells.get(key).push(patch);}
 }
 world.scene.traverse(object=>{
  if(!object.isMesh||object.isSkinnedMesh)return;
  for(let p=object;p;p=p.parent)if(p.userData.weather||p.userData.kind==='money'||p.name?.startsWith('outdoor-pedestrians-'))return;
  const geometry=object.geometry;if(!['BoxGeometry','PlaneGeometry','CylinderGeometry','CircleGeometry','ShapeGeometry','ExtrudeGeometry','BufferGeometry'].includes(geometry?.type))return;
  const materials=Array.isArray(object.material)?object.material:[object.material],material=materials[0];if(!material||material.transparent||material.depthWrite===false)return;
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const local=geometry.boundingBox;
  for(let i=0;i<(object.isInstancedMesh?object.count:1);i++){
   if(object.isInstancedMesh){object.getMatrixAt(i,instance);matrix.multiplyMatrices(object.matrixWorld,instance);}else matrix.copy(object.matrixWorld);
   box.copy(local).applyMatrix4(matrix);box.getSize(size);
   if(size.x<.035||size.z<.035||box.max.y>.7||box.min.y<-.6)continue;
   const cx=(box.min.x+box.max.x)/2,cz=(box.min.z+box.max.z)/2,native=world.walkGroundAt?.(cx,cz,null,0)??0;
   // Thin pavement tiles count; seats and low furniture do not become ground.
   if(box.max.y>.28&&box.max.y>native+.045&&size.x*size.z<4)continue;
   const color=material.color,grassy=materials.some(mat=>grassMaterials.has(mat))||!!color&&color.g>color.r*1.2&&color.g>color.b*1.3;
   normalMatrix.getNormalMatrix(matrix);
   if(geometry.type==='BoxGeometry'){
    const normal=new THREE.Vector3(0,1,0).applyMatrix3(normalMatrix).normalize();
    const poly=[[local.min.x,local.min.z],[local.max.x,local.min.z],[local.max.x,local.max.z],[local.min.x,local.max.z]].map(([x,z])=>new THREE.Vector3(x,local.max.y,z).applyMatrix4(matrix));add(poly,normal,grassy);
   }else if(geometry.type==='PlaneGeometry'){
    const normal=new THREE.Vector3(0,0,1).applyMatrix3(normalMatrix).normalize();
    const poly=[[local.min.x,local.min.y],[local.max.x,local.min.y],[local.max.x,local.max.y],[local.min.x,local.max.y]].map(([x,y])=>new THREE.Vector3(x,y,0).applyMatrix4(matrix));add(poly,normal,grassy);
   }else{
    const positions=geometry.attributes.position,index=geometry.index,count=index?index.count:positions.count;
    for(let j=0;j<count;j+=3){const poly=[0,1,2].map(k=>new THREE.Vector3().fromBufferAttribute(positions,index?index.getX(j+k):j+k).applyMatrix4(matrix)),normal=poly[1].clone().sub(poly[0]).cross(poly[2].clone().sub(poly[0])).normalize();if(normal.y>.75)add(poly,normal,grassy);}
   }
  }
 });
 function inside(poly,x,z){let sign=0;for(let i=0;i<poly.length;i++){const a=poly[i],b=poly[(i+1)%poly.length],cross=(b.x-a.x)*(z-a.z)-(b.z-a.z)*(x-a.x);if(Math.abs(cross)<1e-7)continue;const next=Math.sign(cross);if(sign&&next!==sign)return false;sign=next;}return true;}
 function sample(x,z){
  let height=world.walkGroundAt?.(x,z,null,0)??0,grassy=false;
  for(const p of cells.get(Math.floor(x/cell)+','+Math.floor(z/cell))||[]){
   if(x<p.a-1e-6||x>p.c+1e-6||z<p.b-1e-6||z>p.d+1e-6||!inside(p.poly,x,z))continue;
   const y=p.origin.y-(p.normal.x*(x-p.origin.x)+p.normal.z*(z-p.origin.z))/p.normal.y;
   if(y>=height-1e-5){height=Math.max(height,y);grassy=p.grassy;}
  }
  return {height,grass:grassy};
 }
 return world.outdoorSurfaces={sample,get patches(){return patches.length;}};
}
