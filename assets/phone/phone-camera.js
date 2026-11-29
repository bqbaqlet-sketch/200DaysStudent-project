function createPhoneCamera(){
 const camera=new THREE.PerspectiveCamera(58,3/4,.04,1200),targets=new Map();
 const position=new THREE.Vector3(),head=new THREE.Vector3(),front=new THREE.Vector3();
 const rotation=new THREE.Euler(0,0,0,'YXZ'),offset=new THREE.Quaternion();
 let selfie=false,pan=0,tilt=0,lastPreview=-Infinity;
 function dispose(){for(const entry of targets.values())entry.target.dispose();targets.clear();lastPreview=-Infinity;}
 // The graphics recovery system may replace the renderer. Never retain its GL resources.
 document.addEventListener('webglcontextlost',dispose,true);
 function aim(){
  playerAvatar.update(0);activeWorld.scene.updateMatrixWorld(true);C.updateMatrixWorld();
  camera.layers.set(0);
  if(selfie){
   camera.layers.enable(1);
   playerAvatar.model.names.head.getWorldPosition(head);
   const heading=playerAvatar.state.bodyYaw+pan;
   front.set(Math.sin(heading),0,Math.cos(heading));
   camera.position.copy(head).addScaledVector(front,.86);camera.position.y+=.08+tilt*.35;
   position.copy(head);position.y-=.09;camera.lookAt(position);
  }else{
   camera.position.copy(C.position);camera.quaternion.copy(C.quaternion);
   rotation.set(tilt,pan,0,'YXZ');offset.setFromEuler(rotation);camera.quaternion.multiply(offset);
  }
  camera.updateMatrixWorld(true);
 }
 function draw(canvas,width=192,height=256){
  if(renderingRecovery.blocked||!activeWorld?.scene)return false;
  aim();const key=width+'x'+height;
  let entry=targets.get(key);
  if(!entry){
   const target=new THREE.WebGLRenderTarget(width,height,{minFilter:THREE.LinearFilter,magFilter:THREE.LinearFilter});
   target.texture.encoding=R.outputEncoding;
   entry={target,pixels:new Uint8Array(width*height*4),image:new ImageData(width,height)};targets.set(key,entry);
  }
  const previous=R.getRenderTarget(),viewport=R.getViewport(new THREE.Vector4()),scissor=R.getScissor(new THREE.Vector4());
  const scissorTest=R.getScissorTest(),xr=R.xr.enabled,shadows=R.shadowMap.autoUpdate;
  try{
   R.xr.enabled=false;R.shadowMap.autoUpdate=false;R.setRenderTarget(entry.target);R.setViewport(0,0,width,height);R.setScissorTest(false);
   R.clear();R.render(activeWorld.scene,camera);R.readRenderTargetPixels(entry.target,0,0,width,height,entry.pixels);
  }finally{
   R.setRenderTarget(previous);R.setViewport(viewport);R.setScissor(scissor);R.setScissorTest(scissorTest);R.xr.enabled=xr;R.shadowMap.autoUpdate=shadows;
  }
  const stride=width*4;
  for(let row=0;row<height;row++)entry.image.data.set(entry.pixels.subarray((height-1-row)*stride,(height-row)*stride),row*stride);
  if(canvas.width!==width||canvas.height!==height){canvas.width=width;canvas.height=height;}
  canvas.getContext('2d').putImageData(entry.image,0,0);return true;
 }
 return {
  draw,dispose,
  preview(canvas,now=performance.now()){if(now-lastPreview<240)return;lastPreview=now;draw(canvas);},
  capture(){const canvas=document.createElement('canvas');return draw(canvas,720,960)?canvas.toDataURL('image/jpeg',.9):null;},
  flip(){selfie=!selfie;pan=0;tilt=0;lastPreview=-Infinity;return selfie;},
  pan(dx,dy){pan=THREE.MathUtils.clamp(pan-dx*.008,-1.15,1.15);tilt=THREE.MathUtils.clamp(tilt-dy*.006,-.65,.65);lastPreview=-Infinity;},
  reset(){selfie=false;pan=0;tilt=0;lastPreview=-Infinity;},
  get selfie(){return selfie;}
 };
}
