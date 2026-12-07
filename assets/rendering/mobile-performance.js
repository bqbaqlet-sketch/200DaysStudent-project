const mobileGraphics = (()=>{
 const mobile = navigator.maxTouchPoints>0 && window.matchMedia?.('(pointer: coarse)').matches;
 const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
 const bounds = new THREE.Box3(), matrix = new THREE.Matrix4(), center = new THREE.Vector3();
 const lights = new WeakMap(), reducedImages = new WeakMap();
 let maximum = mobile ? 1 : 1.5;
 let quality = 1, frameAverage = 0, measuredFrames = 0, lastChange = -Infinity;

 function limitAfterLoss(){maximum=1;if(mobile)quality=Math.min(quality,.8);}

 function pixelRatio(width,height){
  const budget = mobile ? 430000 : 2550000;
  return Math.min(window.devicePixelRatio||1,maximum,Math.sqrt(budget/(width*height)))*quality;
 }
 function frame(milliseconds,time){
  if(!mobile||milliseconds<4)return;
  frameAverage+= (Math.min(milliseconds,110)-frameAverage)/(measuredFrames<40?++measuredFrames:40);
  if(measuredFrames<40||time-lastChange<4500)return;
  const next = frameAverage>32 ? Math.max(.68,quality-.12) : frameAverage<19 ? Math.min(1,quality+.06) : quality;
  if(next===quality)return;
  quality=next;lastChange=time;resize();
 }
 function partition(scene, geometry, material, transforms){
  // r128 frustum-tests only the source geometry of an InstancedMesh. Store real
  // instance bounds per block and test them ourselves, without expanding the geometry.
  const cells=new Map();
  if(!geometry.boundingBox)geometry.computeBoundingBox();
  const cellSize=mobile?6:12;
  for(const transform of transforms){
   center.setFromMatrixPosition(transform);
   const key=transforms.length<24?'single':[Math.floor(center.x/cellSize),Math.floor((center.y+.18)/3.7),Math.floor(center.z/cellSize)].join(',');
   if(!cells.has(key))cells.set(key,{transforms:[],box:new THREE.Box3()});
   const cell=cells.get(key);cell.transforms.push(transform);
   cell.box.union(bounds.copy(geometry.boundingBox).applyMatrix4(transform));
  }
  const records=scene.performanceBatches??=[];
  for(const cell of cells.values()){
   const mesh=new THREE.InstancedMesh(geometry,material,cell.transforms.length);
   cell.transforms.forEach((transform,i)=>mesh.setMatrixAt(i,transform));
   mesh.frustumCulled=false;scene.add(mesh);
   records.push({mesh,local:cell.box,world:null});
  }
 }
 function prepareView(scene,camera){
  if(!scene.performanceBatches)return;
  camera.updateMatrixWorld();
  if(!scene.performanceBatches[0]?.world)scene.updateMatrixWorld();
  frustum.setFromProjectionMatrix(projection.multiplyMatrices(camera.projectionMatrix,camera.matrixWorldInverse));
  for(const record of scene.performanceBatches){
   record.world??=record.local.clone().applyMatrix4(record.mesh.matrixWorld);
   const {world,mesh}=record;
   if(!frustum.intersectsBox(world)){mesh.visible=false;continue;}
   const eye=camera.position;
   // Away from stairways, nearby floors hide the objects on other storeys.
   // Keep adjacent batches around the player so the stairwell remains visible.
   const anotherFloor=world.min.y>eye.y+1.85||world.max.y<eye.y-2.35;
   mesh.visible=!mobile||world.distanceToPoint(eye)<(anotherFloor?10:32);
  }
 }
 function updateLights(scene,position){
  let state=lights.get(scene);
  if(!state){
   const points=scene.children.filter(light=>light.isPointLight).map(light=>({light,position:light.getWorldPosition(new THREE.Vector3()),distance:0}));
   state={points,origin:new THREE.Vector3(Infinity,Infinity,Infinity)};
   lights.set(scene,state);
  }
  if(state.origin.distanceToSquared(position)<.25)return;
  state.origin.copy(position);
  for(const point of state.points)point.distance=point.position.distanceToSquared(position);
  state.points.sort((a,b)=>a.distance-b.distance);
  const limit=mobile?3:6;
  state.points.forEach(({light},index)=>{light.visible=index<limit;});
 }
 function assets(scenes){
  const resources={geometries:new Set(),materials:new Set(),textures:new Set(),instances:new Set(),images:new Map()};
  function track(texture){
   if(!texture?.isTexture)return;
   resources.textures.add(texture);
   const image=texture.image;
   if(!image||texture.isVideoTexture||texture.isRenderTargetTexture)return;
   if(!resources.images.has(image))resources.images.set(image,[]);
   resources.images.get(image).push(texture);
  }
  for(const scene of scenes){
   track(scene.background);
   for(const image of scene.loadingImages||[])if(!resources.images.has(image))resources.images.set(image,[]);
   scene.traverse(object=>{
    if(object.geometry)resources.geometries.add(object.geometry);
    if(object.isInstancedMesh)resources.instances.add(object);
    track(object.skeleton?.boneTexture);
    for(const material of object.material?[].concat(object.material):[]){
     if(resources.materials.has(material))continue;
     resources.materials.add(material);
     for(const value of Object.values(material))track(value);
    }
   });
  }
  return resources;
 }
 function release(scenes, keep=[]){
  const previous=assets(scenes), retained=assets(keep);
  for(const kind of ['instances','geometries','materials','textures']){
   for(const resource of previous[kind])if(!retained[kind].has(resource))resource.dispose();
  }
  R.renderLists?.dispose();
 }
 async function prepareImage(image,textures){
  if(typeof image.decode==='function'){
   if(!image.src)return;
   await image.decode();
  }
  for(const texture of textures){
   if(typeof image.decode==='function'&&texture.image===image&&texture.version===0)texture.needsUpdate=true;
   if(mobile)texture.anisotropy=Math.min(texture.anisotropy,2);
  }
  if(!mobile||image.tagName!=='IMG'||!textures.length||Math.max(image.width,image.height)<=512)return;
  let copy=reducedImages.get(image);
  if(!copy){
   const ratio=512/Math.max(image.width,image.height);copy=document.createElement('canvas');
   copy.width=Math.max(1,Math.round(image.width*ratio));copy.height=Math.max(1,Math.round(image.height*ratio));
   copy.getContext('2d').drawImage(image,0,0,copy.width,copy.height);
   reducedImages.set(image,copy);
  }
  for(const texture of textures){
   // Canvas-based atlases and live surfaces can be updated by their controllers.
   // Lower their upload size only when the image is a decoded, immutable file.
   if(texture.image!==image)continue;
   texture.image=copy;texture.needsUpdate=true;
  }
 }
 return {mobile,pixelRatio,frame,partition,prepareView,updateLights,assets,release,prepareImage,limitAfterLoss};
})();
