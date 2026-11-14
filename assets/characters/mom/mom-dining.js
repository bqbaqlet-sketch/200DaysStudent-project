function createApartmentDining(scene,floorScale,chairs,colliders,groundAt){
 const anchor=new THREE.Group();anchor.name='kitchen-dining';anchor.scale.set(1/floorScale,1,1/floorScale);scene.add(anchor);
 const seat=new THREE.Vector3(3.70,0,2.26),facing=0,table={x1:3.1625,x2:4.0725,z1:2.627,z2:3.347,height:.79};
 const meals=[{id:'breakfast',from:440,to:495,label:'Завтракать',done:'Вы позавтракали'},{id:'lunch',from:750,to:780,label:'Обедать',done:'Вы пообедали'},{id:'dinner',from:1125,to:1155,label:'Ужинать',done:'Вы поужинали'}];
 const completed=new Set(),state={phase:'standing',progress:0,meal:null,completed:[]};let rider=null,lastServing=null;
 const plate=new THREE.Group();plate.name='player-meal';plate.position.set(3.77,.79,2.88);anchor.add(plate);
 const mesh=(parent,geometry,color,x,y,z)=>{const part=new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color,roughness:.65}));part.position.set(x,y,z);parent.add(part);return part;};
 mesh(plate,new THREE.CylinderGeometry(.135,.113,.022,28),0xeeeae1,0,.012,0);
 const rim=mesh(plate,new THREE.TorusGeometry(.123,.006,8,28),0xd7d4c9,0,.024,0);rim.rotation.x=-Math.PI/2;
 const food=new THREE.Group();plate.add(food);const serving=mesh(food,new THREE.SphereGeometry(.084,14,9),0xae7848,0,.035,0);serving.scale.y=.35;
 for(let i=0;i<8;i++){const a=i*2.4;mesh(food,new THREE.SphereGeometry(.014,7,5),i%2?0x748b49:0xca8e51,Math.cos(a)*.077,.038,Math.sin(a)*.065).scale.y=.7;}
 mesh(plate,new THREE.CylinderGeometry(.042,.036,.083,18),0xcedcd7,.21,.045,0);
 const spoon=new THREE.Group();spoon.name='player-dinner-spoon';anchor.add(spoon);
 mesh(spoon,new THREE.CylinderGeometry(.006,.006,.15,9),0xbfc3c1,0,.075,0);mesh(spoon,new THREE.SphereGeometry(.023,12,8),0xc7cac7,0,0,0).scale.set(.72,1.25,.34);
 function info(){const day=Math.floor(clockElapsedMs/(GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE))+1,minute=clockElapsedMs/REAL_MS_PER_GAME_MINUTE%GAME_DAY_MINUTES,meal=meals.find(item=>minute>=item.from&&minute<item.to);return {day,meal,key:meal?day+':'+meal.id:null};}
 function clearAt(x,z){return groundAt(x,z,0)===0&&!colliders.some(b=>b[5]>.03&&b[4]<1.65&&x+.35>b[0]&&x-.35<b[2]&&z+.35>b[1]&&z-.35<b[3]);}
 function freeExit(){return [[4.48,2.15],[4.48,3.82],[4.65,2.16],[4.45,1.95]].find(([x,z])=>clearAt(x,z));}
 function target(){
  if(rider)return {id:'kitchen-player-chair',action:'diningExit',allowed:true,caption:'Встать',hint:(state.phase==='eating'?'Вы едите · '+Math.round(state.progress*100)+'% · ':'')+'Встать · E или кнопка'};
  if(Math.abs(feetY)>.2||C.position.x<seat.x+.62||Math.hypot(C.position.x-seat.x,C.position.z-seat.z)>1.30)return null;
  const {meal,key}=info(),ready=meal&&!completed.has(key);
  return {id:'kitchen-player-chair',action:'diningSit',allowed:true,caption:ready?meal.label:'Сесть',hint:(ready?meal.label:'Сесть за стол')+' · E или кнопка'};
 }
 function act(action){
  if(action==='diningExit'){
   if(!rider||state.phase==='standing-up')return;
   const exit=freeExit();if(!exit){showNotice('У стула пока нет свободного прохода');return;}
   rider.from=rider.position.clone();rider.to=new THREE.Vector3(exit[0],0,exit[1]);rider.elapsed=0;rider.fromHeight=rider.height;rider.fromSit=rider.sitting;state.phase='standing-up';return;
  }
  if(rider||!target())return;const {day,meal,key}=info();
  rider={day,meal:meal&&!completed.has(key)?meal:null,key,position:new THREE.Vector3(C.position.x-Math.sin(playerAvatar.state.bodyYaw)*PLAYER_CHARACTER.eyeForward,0,C.position.z-Math.cos(playerAvatar.state.bodyYaw)*PLAYER_CHARACTER.eyeForward),from:null,to:seat.clone(),elapsed:0,height:playerAvatar.model.standingHeight,sitting:0,yaw:playerAvatar.state.bodyYaw,fromYaw:playerAvatar.state.bodyYaw,fromCameraYaw:yaw,fromPitch:pitch,hands:null,eatingTime:0};
  rider.from=rider.position.clone();state.phase='sitting-down';state.progress=0;state.meal=rider.meal?.id||null;food.scale.setScalar(1);resetInput();
 }
 function update(dt){
  const available=info(),served=rider?.meal||available.meal;
  if(available.key!==lastServing){lastServing=available.key;food.scale.setScalar(1);}
  plate.visible=!!served;food.visible=!!served&&!completed.has(rider?.key||available.key);spoon.visible=!!rider&&state.phase==='eating';
  if(!rider)return;
  const r=rider;r.elapsed+=dt;
  if(state.phase==='seated'&&!r.meal&&available.meal&&!completed.has(available.key)){r.meal=available.meal;r.key=available.key;r.day=available.day;state.meal=r.meal.id;state.phase='eating';state.progress=0;}
  if(state.phase==='sitting-down'){
   const k=characterEase(r.elapsed/.95);r.position.lerpVectors(r.from,r.to,k);r.sitting=k;r.height=THREE.MathUtils.lerp(playerAvatar.model.standingHeight,.565,k);
   const turn=Math.atan2(Math.sin(facing-r.fromYaw),Math.cos(facing-r.fromYaw));r.yaw=r.fromYaw+turn*k;
   const cameraTarget=facing+Math.PI-.40,delta=Math.atan2(Math.sin(cameraTarget-r.fromCameraYaw),Math.cos(cameraTarget-r.fromCameraYaw));yaw=r.fromCameraYaw+delta*k;pitch=THREE.MathUtils.lerp(r.fromPitch,-.42,k);
   if(k===1){state.phase=r.meal?'eating':'seated';r.elapsed=0;}
  }else if(state.phase==='standing-up'){
   const k=characterEase(r.elapsed/.85);r.position.lerpVectors(r.from,r.to,k);r.height=THREE.MathUtils.lerp(r.fromHeight,playerAvatar.model.standingHeight,k);r.sitting=r.fromSit*(1-k);
   if(k===1){C.position.set(r.to.x,1.7,r.to.z);feetY=0;rider=null;state.phase='standing';spoon.visible=false;resetInput();return;}
  }
  const eating=state.phase==='eating';if(eating){r.eatingTime+=dt;state.progress=Math.min(1,r.eatingTime/14);}
  const t=r.eatingTime%3.4,lift=eating?characterEase((t-.45)/.70)*(1-characterEase((t-1.9)/.78)):0;
  r.hands=[{x:-.18,y:.815,z:.46,flex:.06},{x:THREE.MathUtils.lerp(.115,.10,lift),y:THREE.MathUtils.lerp(.845,1.03,lift),z:THREE.MathUtils.lerp(.40,.30,lift),flex:THREE.MathUtils.lerp(.10,-.12,lift)}];
  r.grips=null;r.handRotations=null;
  if(eating){
   const tip=new THREE.Vector3(THREE.MathUtils.lerp(.07,.025,lift),THREE.MathUtils.lerp(.825,1.16,lift),THREE.MathUtils.lerp(.62,.18,lift)),center=new THREE.Vector3(r.hands[1].x,r.hands[1].y,r.hands[1].z+.07),axis=center.clone().sub(tip).normalize();
   r.grips=[null,{profile:'spoon',center,axis,normal:new THREE.Vector3(0,1,0)}];
   const frame=playerGripFrame(-1,'spoon'),source=new THREE.Matrix4().makeBasis(frame.forward,frame.normal,frame.width.clone().negate()),destination=new THREE.Matrix4().makeBasis(new THREE.Vector3(0,0,1),new THREE.Vector3(0,1,0),new THREE.Vector3(-1,0,0));
   r.handRotations=[new THREE.Quaternion().setFromRotationMatrix(destination.multiply(source.invert())),null];
  }
  if(eating){
   const tip=new THREE.Vector3(THREE.MathUtils.lerp(.07,.025,lift),THREE.MathUtils.lerp(.825,1.16,lift),THREE.MathUtils.lerp(.62,.18,lift)),grip=new THREE.Vector3(r.hands[1].x,r.hands[1].y,r.hands[1].z+.07),axis=grip.clone().sub(tip);
   spoon.scale.y=axis.length()/.15;spoon.position.copy(tip).applyAxisAngle(new THREE.Vector3(0,1,0),r.yaw).add(r.position);spoon.quaternion.setFromUnitVectors(new THREE.Vector3(0,1,0),axis.normalize());spoon.quaternion.premultiply(new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0,1,0),r.yaw));
   const amount=1-.8*state.progress;food.scale.set(amount,amount,amount);
   if(state.progress===1){completed.add(r.key);state.completed=[...completed];state.phase='seated';food.visible=false;spoon.visible=false;showNotice(r.meal.done,3500);dispatchEvent(new CustomEvent('game:meal-complete',{detail:{day:r.day,meal:r.meal.id}}));}
  }else if(!r.meal)food.scale.setScalar(1);
  const eyeHeight=PLAYER_CHARACTER.eyeHeight-playerAvatar.model.standingHeight+r.height;
  C.position.copy(r.position).add(new THREE.Vector3(Math.sin(r.yaw)*PLAYER_CHARACTER.eyeForward,eyeHeight,Math.cos(r.yaw)*PLAYER_CHARACTER.eyeForward));feetY=0;C.rotation.set(pitch,yaw,0);
 }
 function reset(){rider=null;completed.clear();Object.assign(state,{phase:'standing',progress:0,meal:null,completed:[]});food.scale.setScalar(1);spoon.visible=false;}
 addEventListener('keydown',event=>{if(event.code==='Escape'&&!event.repeat&&rider&&frontEnd?.phase==='game'){event.preventDefault();event.stopImmediatePropagation();act('diningExit');}},true);
 return {chairs,seat,table,plate,food,spoon,state,update,act,target,reset,freeExit,clearAt,
  get occupied(){return !!rider;},get avatarPose(){return rider?{position:rider.position,yaw:rider.yaw,height:rider.height,sitting:rider.sitting,lean:.035,hands:rider.hands,grips:rider.grips,handProfile:rider.grips?'spoon':null,handRotations:rider.handRotations}:null;}};
}
