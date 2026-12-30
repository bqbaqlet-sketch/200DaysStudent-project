const mobileGraphics = (()=>{
 const lowMemory = navigator.deviceMemory>0 && navigator.deviceMemory<=4;
 const mobile = lowMemory || navigator.maxTouchPoints>0 && (window.matchMedia?.('(pointer: coarse)').matches || /Android|iPhone|iPad/i.test(navigator.userAgent));
 const limited = mobile && (lowMemory || navigator.hardwareConcurrency<=4);
 const frustum = new THREE.Frustum(), projection = new THREE.Matrix4();
 const bounds = new THREE.Box3(), matrix = new THREE.Matrix4(), center = new THREE.Vector3();
 const lights = new WeakMap(), reducedImages = new WeakMap();
 const characterImages = new WeakMap(), textureQueue = [];
 const staticPaint = new WeakMap(), decoded = new WeakMap();
 let decoding = 0, collegeAssets = false;
 let maximum = mobile ? 1 : 1.5;
 let quality = 1, frameAverage = 0, measuredFrames = 0, lastChange = -Infinity;

 function limitAfterLoss(){maximum=1;quality=Math.min(quality,.76);}

 // Avoid the temporary array of boxed numbers created by Array.from on an iterator.
 function bytes(source){
  if(typeof Uint8Array.fromBase64==='function')return Uint8Array.fromBase64(source);
  const data=atob(source),out=new Uint8Array(data.length);
  for(let i=0;i<data.length;i++)out[i]=data.charCodeAt(i);
  return out;
 }
 function scaled(input,divisor){
  const out=new Float32Array(input.length);
  for(let i=0;i<input.length;i++)out[i]=input[i]/divisor;
  return out;
 }

 function pixelRatio(width,height,college=false){
  const budget = limited ? (college ? 210000 : 330000) : mobile ? (college ? 260000 : 430000) : 2550000;
  return Math.min(window.devicePixelRatio||1,maximum,Math.sqrt(budget/(width*height)))*quality;
 }
 function buildCollege(builder){
  collegeAssets=mobile;
  try{return builder();}finally{collegeAssets=false;}
 }
 function pinCanvas(canvas){staticPaint.delete(canvas);return canvas;}
 function paintCanvas(canvas,width,height,draw){
  pinCanvas(canvas);
  renderCanvas(canvas,width,height,draw);
 }
 function renderCanvas(canvas,width,height,draw){
  // Avoid caching a GPU backing texture twice (Canvas2D + WebGL) on phones.
  const context=canvas.getContext('2d',mobile?{willReadFrequently:true}:undefined);
  context.save();context.scale(canvas.width/width,canvas.height/height);
  try{draw(context,width,height);}finally{context.restore();}
 }
 function surface(width,height,draw,areaSide,longSide,canSleep){
  const canvas=document.createElement('canvas');
  const scale=Math.min(1,areaSide/Math.sqrt(width*height),longSide/Math.max(width,height));
  canvas.width=Math.max(1,Math.floor(width*scale));canvas.height=Math.max(1,Math.floor(height*scale));
  const start=canSleep?performance.now():0;
  renderCanvas(canvas,width,height,draw);
  // Only the college's procedural decorations are reproducible. Never park a
  // notebook, mirror, board, face, photo atlas, or any other live surface.
  if(canSleep && canvas.width*canvas.height>=16384 && performance.now()-start<2){
   staticPaint.set(canvas,{width,height,draw,w:canvas.width,h:canvas.height,parked:false});
  }
  return canvas;
 }
 function collegeCanvas(width,height,draw){
  return surface(width,height,draw,limited?208:mobile?256:640,limited?448:mobile?640:1536,mobile);
 }
 function sceneryCanvas(width,height,draw){
  return surface(width,height,draw,limited?256:mobile?320:1024,mobile?768:2048,false);
 }
 function characterTexture(source,compact=collegeAssets,side=compact?(limited?256:384):512){
  const image=new Image(),map=new THREE.Texture(image);
  map.flipY=false;map.anisotropy=4;
  if(!mobile){
   image.onload=()=>{map.needsUpdate=true;};image.src=source;
   return map;
  }
  const asset={source,image,map,side,loading:null};
  characterImages.set(image,asset);
  void enqueueTexture(asset).catch(()=>{});
  return map;
 }
 function enqueueTexture(asset){
  if(!asset.loading){
   asset.loading=new Promise((resolve,reject)=>{textureQueue.push({asset,resolve,reject});});
   startTextureDecodes();
  }
  return asset.loading;
 }
 function startTextureDecodes(){
  while(decoding<(limited?1:2)&&textureQueue.length){
   const {asset,resolve,reject}=textureQueue.shift();decoding++;
   decodeTexture(asset).then(resolve,error=>{asset.loading=null;reject(error);}).finally(()=>{
    decoding--;startTextureDecodes();
   });
  }
 }
 async function decodeTexture({source,image,map,side}){
  // Assign sources only when a decoder is available. Keep the smaller copy for later visits.
  const load=typeof image.decode==='function'?null:new Promise((resolve,reject)=>{
   image.onload=resolve;image.onerror=()=>reject(Error('Cannot load character texture'));
  });
  image.src=source;
  try{
   await (load??image.decode());
   const canvas=document.createElement('canvas');
   const scale=Math.min(1,side/Math.max(image.naturalWidth,image.naturalHeight));
   canvas.width=Math.max(1,Math.round(image.naturalWidth*scale));
   canvas.height=Math.max(1,Math.round(image.naturalHeight*scale));
   canvas.getContext('2d',{willReadFrequently:true}).drawImage(image,0,0,canvas.width,canvas.height);
   map.image=canvas;map.anisotropy=2;map.needsUpdate=true;
  }finally{image.onload=image.onerror=null;image.removeAttribute('src');}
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
   if(!texture?.isTexture||resources.textures.has(texture))return;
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
 function release(scenes, keep=[], leaving=false){
  const previous=assets(scenes), retained=assets(keep);
  for(const kind of ['instances','geometries','materials','textures']){
   for(const resource of previous[kind])if(!retained[kind].has(resource))resource.dispose();
  }
  if(leaving&&mobile){
   for(const image of previous.images.keys()){
    const recipe=staticPaint.get(image);
    if(!recipe||recipe.parked||retained.images.has(image))continue;
    image.width=1;image.height=1;recipe.parked=true;
   }
  }
  R.renderLists?.dispose();
 }
 async function prepareImage(image,textures){
  const recipe=staticPaint.get(image);
  if(recipe?.parked){
   image.width=recipe.w;image.height=recipe.h;
   renderCanvas(image,recipe.width,recipe.height,recipe.draw);
   for(const texture of textures)texture.needsUpdate=true;
   recipe.parked=false;
  }
  const characterImage=characterImages.get(image);
  if(characterImage){await enqueueTexture(characterImage);return;}
  if(typeof image.decode==='function'){
   if(!image.src)return;
   if(!image.complete||decoded.get(image)!==image.src){
    const src=image.src;
    await image.decode();
    decoded.set(image,src);
   }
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
   copy.getContext('2d',{willReadFrequently:true}).drawImage(image,0,0,copy.width,copy.height);
   reducedImages.set(image,copy);
  }
  for(const texture of textures){
   // Canvas-based atlases and live surfaces can be updated by their controllers.
   // Lower their upload size only when the image is a decoded, immutable file.
   if(texture.image!==image)continue;
   texture.image=copy;texture.needsUpdate=true;
  }
 }
 return {mobile,limited,bytes,scaled,pinCanvas,sceneryCanvas,get collegeAssets(){return collegeAssets},pixelRatio,frame,buildCollege,paintCanvas,collegeCanvas,
  characterTexture,partition,prepareView,updateLights,assets,release,prepareImage,limitAfterLoss};
})();
