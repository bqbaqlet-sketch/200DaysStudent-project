const PE_TEACHER=Object.freeze({id:'pe-teacher',name:'Учитель физкультуры',opens:8*60,closes:18*60,speed:1.32});

function buildPeTeacherModel(asset){
 const bytes=Uint8Array.from(atob(asset.mesh),c=>c.charCodeAt(0)),geometry=new THREE.BufferGeometry();
 let offset=0;
 function read(Type,count){
  const view=new Type(bytes.buffer,offset,count);
  offset=Math.ceil((offset+view.byteLength)/4)*4;
  return view;
 }
 const count=asset.vertices;
 geometry.setAttribute('position',new THREE.Float32BufferAttribute(Float32Array.from(read(Int16Array,count*3),v=>v/12000),3));
 geometry.setAttribute('normal',new THREE.BufferAttribute(read(Int8Array,count*3),3,true));
 geometry.setAttribute('uv',new THREE.BufferAttribute(read(Uint16Array,count*2),2,true));
 geometry.setAttribute('skinIndex',new THREE.BufferAttribute(read(Uint8Array,count*4),4));
 geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(read(Uint8Array,count*4),v=>v/255),4));
 geometry.setIndex(new THREE.BufferAttribute(read(Uint16Array,asset.indexCount),1));
 function texture(source){
  const image=document.createElement('img'),map=new THREE.Texture(image);
  map.flipY=false;map.anisotropy=4;
  image.onload=()=>{map.needsUpdate=true};image.src=source;
  return map;
 }
 const color=texture(asset.maps.color),surface=texture(asset.maps.surface);
 const material=new THREE.MeshStandardMaterial({map:color,normalMap:texture(asset.maps.normal),normalScale:new THREE.Vector2(.55,.55),
  roughnessMap:surface,metalnessMap:surface,roughness:1,metalness:.5,skinning:true,emissive:0x101010,emissiveMap:color});
 const mesh=new THREE.SkinnedMesh(geometry,material),root=new THREE.Group(),jointSet=new Set(asset.skin);
 root.name=PE_TEACHER.id;root.userData={characterId:PE_TEACHER.id,role:PE_TEACHER.name};
 mesh.name=PE_TEACHER.id+'-imported-mesh';mesh.frustumCulled=false;
 const nodes=asset.nodes.map((source,i)=>{
  const node=source.mesh!==undefined?mesh:jointSet.has(i)?new THREE.Bone():new THREE.Object3D();
  if(node!==mesh)node.name=source.name;
  if(source.translation)node.position.fromArray(source.translation);
  if(source.rotation)node.quaternion.fromArray(source.rotation);
  if(source.scale)node.scale.fromArray(source.scale);
  return node;
 });
 for(const [i,node]of asset.nodes.entries())for(const child of node.children??[])nodes[i].add(nodes[child]);
 for(const index of asset.roots)root.add(nodes[index]);
 const decode=value=>new Float32Array(Uint8Array.from(atob(value),c=>c.charCodeAt(0)).buffer);
 const inverses=decode(asset.inverseBind),bones=asset.skin.map(i=>nodes[i]);
 root.updateMatrixWorld(true);
 mesh.bind(new THREE.Skeleton(bones,bones.map((_,i)=>new THREE.Matrix4().fromArray(inverses,i*16))),new THREE.Matrix4());
 mesh.skeleton.pose();
 const names=Object.fromEntries(bones.map(bone=>[bone.name,bone]));
 const makeSamplers=clip=>clip.tracks.map(({node,path,times,values})=>{
  const rotation=path==='rotation',Track=rotation?THREE.QuaternionKeyframeTrack:THREE.VectorKeyframeTrack;
  return {bone:nodes[node],rotation,interpolant:new Track(path,decode(times),decode(values)).createInterpolant()};
 });
 const idle=makeSamplers(asset.idle),walk=makeSamplers(asset.walk),turn=new THREE.Quaternion(),point=new THREE.Vector3();
 const headTurn=new THREE.Euler(),wristLinks=['Left','Right'].map(side=>[names[side+'ForeArm'],names[side+'Hand'],names[side+'Hand'].quaternion.clone()]);
 const standingHeight=names.Hips.position.y;
 function pose({time,gait=0,walking=0,look=0,turning}){
  // The clip ends in the supplied resting stance with both feet planted.
  const restingTime=asset.idle.duration-.10-.61*(1-Math.cos(time*.81))*.5;
  for(const {bone,rotation,interpolant}of idle){
   const value=interpolant.evaluate(restingTime);
   if(rotation)bone.quaternion.fromArray(value).normalize();else bone.position.fromArray(value);
  }
  const blend=Math.max(walking,turning?.progress!==undefined?.32*Math.sin(turning.progress*Math.PI):0);
  if(blend>0){
   const phase=((gait+(turning?.progress??0)*.48)%1+1)%1;
   for(const {bone,rotation,interpolant}of walk){
    const value=interpolant.evaluate(phase*asset.walk.duration);
    if(rotation)bone.quaternion.slerp(turn.fromArray(value),blend);
    else bone.position.lerp(point.fromArray(value),blend);
   }
  }
  names.Neck.quaternion.multiply(turn.setFromEuler(headTurn.set(0,look*.35,0)));
  names.Head.quaternion.multiply(turn.setFromEuler(headTurn.set(0,look*.65,0)));
  for(const [elbow,hand,bind]of wristLinks)shareWristTwist(elbow,hand,.60,bind);
 }
 return {root,mesh,names,standingHeight,cycleLength:asset.stride,pose};
}

function createPeTeacherRoutine(world){
 const model=buildPeTeacherModel(peTeacherAsset),{root,mesh,standingHeight,cycleLength}=model;
 world.scene.add(root);
 const shadow=createClassroomCharacterShadow(world.scene);
 const post={x:-18.57,z:22.42,yaw:-Math.PI/2,height:standingHeight,gait:0};
 const route=[[post.x,post.z],[-18.55,21.50],[-15.95,21.50],[-15.95,36],[-13.4,37.4],[-2.32,37.4],[-1.48,40.2],[-1.48,44.8]];
 const leave=buildClassroomSequence(post,cycleLength,standingHeight,true,1);
 leave.turn(Math.atan2(route[1][0]-post.x,route[1][1]-post.z));
 leave.walkRoute(route.slice(1),PE_TEACHER.speed,.32);
 const end=leave.state();
 const arrive=buildClassroomSequence({...end,yaw:Math.PI},cycleLength,standingHeight,true,1);
 arrive.walkRoute(route.slice(0,-1).reverse(),PE_TEACHER.speed,.32);arrive.turn(post.yaw);
 const state={phase:'off-duty',waiting:false,working:false,elapsed:0};
 let lastClock=null,mode='',delay=0,attention=0;
 const ground=(x,z)=>Math.max(world.walkGroundAt?.(x,z,null)??0,z>=18.51&&z<=24.49&&x>=-19.38&&x<=-16.75?.054:0);
 function update(clockMs,player,sync=false){
  const now=clockMs/1000,dayTime=clockMs%(GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE);
  const fromOpen=(dayTime-PE_TEACHER.opens*REAL_MS_PER_GAME_MINUTE)/1000;
  const fromClose=(dayTime-PE_TEACHER.closes*REAL_MS_PER_GAME_MINUTE)/1000;
  const seek=sync||lastClock===null||clockMs<lastClock||clockMs-lastClock>1500;
  const dt=seek?0:Math.min(.10,(clockMs-lastClock)/1000);lastClock=clockMs;
  const phase=fromClose>=0?'leaving':fromOpen>=0?'working':fromOpen+arrive.duration>=-1e-7?'arriving':'off-duty';
  if(seek||mode!==phase){delay=0;attention=0;mode=phase;}
  const moving=phase==='arriving'||phase==='leaving',sequence=phase==='arriving'?arrive:leave;
  let elapsed=Math.max(0,phase==='arriving'?fromOpen+arrive.duration:fromClose-delay);
  let sample=moving?sequence.sample(elapsed,phase==='arriving'?post:end):post;
  state.waiting=false;
  if(phase==='leaving'&&dt>0&&sample.walking>.01&&player&&Math.abs(player.feet-root.position.y)<.65){
   const distance=Math.hypot(player.x-sample.x,player.z-sample.z);
   if(distance<.79&&distance<Math.hypot(player.x-root.position.x,player.z-root.position.z)){
    delay+=dt;elapsed=Math.max(0,fromClose-delay);sample={...sequence.sample(elapsed,end),walking:0};state.waiting=true;
   }
  }
  const visible=phase!=='off-duty'&&!(phase==='leaving'&&elapsed>=leave.duration);
  Object.assign(state,{phase:visible?phase:'off-duty',working:phase==='working',elapsed:moving?elapsed:0});
  root.visible=shadow.visible=visible;
  if(!visible)return;
  const y=ground(sample.x,sample.z);
  root.position.set(sample.x,y,sample.z);root.rotation.y=sample.yaw;
  let target=0;
  if(state.working&&player&&Math.abs(player.feet-y)<.7&&Math.hypot(player.x-post.x,player.z-post.z)<4.1){
   const angle=Math.atan2(player.x-post.x,player.z-post.z)-post.yaw;
   const signed=Math.atan2(Math.sin(angle),Math.cos(angle));
   if(Math.abs(signed)<1.36)target=THREE.MathUtils.clamp(signed,-.46,.46);
  }
  attention=seek?target:THREE.MathUtils.lerp(attention,target,1-Math.exp(-dt*3.4));
  model.pose({...sample,time:now,look:state.working?attention:sample.look});
  const opacity=phase==='leaving'?1-characterEase((elapsed-(leave.duration-.65))/.65):
   phase==='arriving'?characterEase(elapsed/.65):1;
  if(mesh.material.transparent!==(opacity<.999)){
   mesh.material.transparent=opacity<.999;mesh.material.needsUpdate=true;
  }
  mesh.material.opacity=shadow.material.opacity=opacity;
  shadow.position.set(sample.x,y+.006,sample.z);
 }
 function blocks(x,z,feet){
  const p=root.position;
  return root.visible&&mesh.material.opacity>.5&&feet<p.y+1.87&&feet+1.65>p.y&&Math.hypot(x-p.x,z-p.z)<.61;
 }
 return {root,model,post,route,state,update,blocks,schedule:{opens:PE_TEACHER.opens,closes:PE_TEACHER.closes,arriveDuration:arrive.duration,leaveDuration:leave.duration}};
}
