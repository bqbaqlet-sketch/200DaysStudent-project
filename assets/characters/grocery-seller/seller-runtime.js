function installGroceryStoreRuntime(world,store){
 if(world.groceryStore)return;
 world.groceryStore=store;
 const model=buildClassroomCharacter(grocerySellerAsset,'grocery-seller',grocerySellerAsset.joints[0][2][1],1.35);
 const mesh=model.mesh,weights=mesh.geometry.attributes.skinWeight;
 mesh.geometry.setAttribute('skinWeight',new THREE.Float32BufferAttribute(Float32Array.from(weights.array,v=>v/255),4));
 mesh.material.normalScale.set(.28,.28);mesh.material.metalness=.15;mesh.material.emissive.setHex(0x555555);
 model.root.position.set(2.65,store.floor,2.72);store.root.add(model.root);
 model.root.userData={characterId:'grocery-seller',role:'Продавец продуктового магазина',alwaysPresent:true};
 const shadow=createClassroomCharacterShadow(store.root);shadow.position.set(2.65,store.floor+.003,2.72);shadow.scale.set(.75,.65,1);
 store.seller={model,root:model.root,alwaysPresent:true};
 let lastTime=null;
 const previousUpdate=world.updateCharacters,previousHit=world.dynamicHit;
 world.updateCharacters=function(player=null,sync=false){
  const result=previousUpdate?.call(this,player,sync),now=clockElapsedMs/1000;
  const p=player??{x:C.position.x,z:C.position.z,feet:feetY};
  const dx=p.x-(64+2.65),dz=p.z-(34.75+2.72),near=Math.hypot(dx,dz)<4.5&&dz>-.15;
  const look=near?THREE.MathUtils.clamp(-Math.atan2(dx,dz),-.42,.42):.06*Math.sin(now*.26);
  model.pose({height:grocerySellerAsset.joints[0][2][1],time:now,walking:0,sitting:0,look,headPitch:near?-.025:0,
   handTargets:[{x:-.17,y:.945,z:.32,flex:0},{x:.17,y:.945,z:.32,flex:0}]});
  model.root.updateMatrixWorld(true);
  const dt=lastTime===null||sync?null:Math.max(0,Math.min(.1,now-lastTime));lastTime=now;
  store.updateDoors(p,dt);
  return result;
 };
 world.dynamicHit=(x,z,feet)=>!!previousHit?.(x,z,feet)||store.doorHit(x,z,feet)||
  (Math.abs(feet-store.floor)<.35&&Math.hypot(x-66.65,z-37.47)<.57);
 world.collisionMapping.surfaces.push({x1:64.15,z1:34.9,x2:77.10,z2:40.16,height:store.floor,name:'grocery-floor'});
 world.updateCharacters(null,true);
}
