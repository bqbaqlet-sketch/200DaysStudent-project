const TIKK_DROP_RULES=Object.freeze({amount:100,probability:.15,walkingMeters:10,observerRange:28,maxPerWorld:8});
function createMoneyPickups(){
 const worlds=new Map(),projected=new THREE.Vector3(),ray=new THREE.Ray(),box=new THREE.Box3(),intersection=new THREE.Vector3();
 let walkers=new WeakMap(),resources=null,serial=0;
 const onRoad=(id,x,z)=>id==='college'?z>50.8&&z<66.3:id==='home'&&x>115.8&&x<134.1;
 function ensureResources(){
  if(resources)return resources;
  const bytes=Uint8Array.from(atob(currencyAsset.mesh),c=>c.charCodeAt(0));let offset=0;
  const read=(Type,count)=>{const a=new Type(bytes.buffer,offset,count);offset=Math.ceil((offset+a.byteLength)/4)*4;return a;};
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(Float32Array.from(read(Int16Array,currencyAsset.vertices*3),v=>v/12000),3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(read(Int8Array,currencyAsset.vertices*3),3,true));
  geometry.setAttribute('uv',new THREE.BufferAttribute(read(Uint16Array,currencyAsset.vertices*2),2,true));geometry.setIndex(new THREE.BufferAttribute(read(Uint16Array,currencyAsset.indexCount),1));
  const maps={};for(const [key,source]of Object.entries(currencyAsset.maps)){const image=new Image(),texture=new THREE.Texture(image);texture.flipY=false;texture.anisotropy=4;image.onload=()=>texture.needsUpdate=true;image.src=source;maps[key]=texture;}
  const material=new THREE.MeshStandardMaterial({map:maps.color,normalMap:maps.normal,normalScale:new THREE.Vector2(.3,.3),roughness:.92,metalness:.02,side:THREE.DoubleSide,emissive:0x131b12,emissiveMap:maps.color});
  resources={geometry,material,haloGeometry:new THREE.RingGeometry(.17,.18,32),haloMaterial:new THREE.MeshBasicMaterial({color:0xe3cd8c,transparent:true,opacity:.23,depthWrite:false,side:THREE.DoubleSide})};return resources;
 }
 function record(world,id){
  if(!worlds.has(world)){const group=new THREE.Group();group.name='dropped-tikk-'+id;world.scene.add(group);worlds.set(world,{world,id,group,drops:new Map()});}return worlds.get(world);
 }
 function remove(row,drop){row.drops.delete(drop.id);row.group.remove(drop.root);}
 function dropFrom(world,id,actor){
  const nav=world.pedestrians?.navigation,p=actor.root.position,heading=actor.heading;
  if(!nav||onRoad(id,p.x,p.z))return null;
  let floor=null;
  for(const [back,side]of [[.56,.10],[.72,-.12],[.38,-.2],[0,0]]){
   const x=p.x-Math.sin(heading)*back+Math.cos(heading)*side,z=p.z-Math.cos(heading)*back-Math.sin(heading)*side;
   if(onRoad(id,x,z)||!nav.clear(x,z))continue;
   let clear=true;for(let i=1;i<4;i++)if(!nav.clear(THREE.MathUtils.lerp(p.x,x,i/4),THREE.MathUtils.lerp(p.z,z,i/4)))clear=false;
   if(clear){floor={x,z,y:nav.surface(x,z).height+.012};break;}
  }
  if(!floor)return null;
  const row=record(world,id);
  if(row.drops.size>=TIKK_DROP_RULES.maxPerWorld){const old=[...row.drops.values()].find(d=>Math.hypot(d.root.position.x-C.position.x,d.root.position.z-C.position.z)>40);if(!old)return null;remove(row,old);}
  const data=ensureResources(),root=new THREE.Group(),mesh=new THREE.Mesh(data.geometry,data.material),halo=new THREE.Mesh(data.haloGeometry,data.haloMaterial);
  root.name='dropped-tikk-'+(++serial);root.position.set(floor.x,floor.y,floor.z);mesh.rotation.y=heading+.3;mesh.position.y=.8;root.add(mesh);halo.rotation.x=-Math.PI/2;halo.position.y=.002;halo.visible=false;root.add(halo);row.group.add(root);
  const drop={id:root.name,root,mesh,halo,age:0,settled:false,from:actor.id,amount:TIKK_DROP_RULES.amount};root.userData={kind:'money',amount:drop.amount,from:actor.id};row.drops.set(drop.id,drop);return drop;
 }
 function onWalk(world,id,actor,moved){
  if(!['college','home'].includes(id)||world!==activeWorld||frontEnd?.phase!=='game'||!world.pedestrians?.actors.includes(actor)||!actor.active||!actor.root.visible||!Number.isFinite(moved)||moved<=0||moved>.3)return;
  if(Math.hypot(actor.root.position.x-C.position.x,actor.root.position.z-C.position.z)>TIKK_DROP_RULES.observerRange)return;
  const day=gameTime.get().day;let state=walkers.get(actor);
  if(!state||state.day!==day){state={day,meters:0,dropped:false};walkers.set(actor,state);}
  if(state.dropped)return;state.meters+=moved;
  while(state.meters>=TIKK_DROP_RULES.walkingMeters){state.meters-=TIKK_DROP_RULES.walkingMeters;
   if(Math.random()<TIKK_DROP_RULES.probability&&dropFrom(world,id,actor)){state.dropped=true;break;}
  }
 }
 function update(dt){
  if(!Number.isFinite(dt)||dt<=0)return;
  const row=worlds.get(activeWorld);if(!row)return;
  for(const drop of row.drops.values()){
   drop.age+=Math.min(dt,.1);drop.root.visible=Math.hypot(drop.root.position.x-C.position.x,drop.root.position.z-C.position.z)<65;
   if(!drop.settled){const t=drop.age;drop.mesh.position.y=Math.max(0,.8+.2*t-4.9*t*t);drop.mesh.rotation.x=Math.sin(t*9)*.32*(drop.mesh.position.y/.8);
    if(!drop.mesh.position.y){drop.settled=true;drop.mesh.rotation.x=0;drop.halo.visible=true;}
   }else{const pulse=.88+.12*Math.sin(drop.age*2.3);drop.halo.scale.setScalar(pulse);}
  }
 }
 function unobstructed(drop){
  const end=drop.root.position.clone().add(new THREE.Vector3(0,.035,0)),direction=end.clone().sub(C.position),distance=direction.length();ray.set(C.position,direction.normalize());
  for(const [a,b,c,d,bottom=0,top=3.5]of activeWorld.colliders){box.min.set(a,bottom,b);box.max.set(c,top,d);const hit=ray.intersectBox(box,intersection);if(hit&&C.position.distanceTo(hit)<distance-.04)return false;}return true;
 }
 function target(){
  const row=worlds.get(activeWorld);if(!row||fly||busTransit?.aboard)return null;
  C.updateMatrixWorld();let best=null,distance=1.8;
  for(const drop of row.drops.values()){
   const p=drop.root.position,d=Math.hypot(C.position.x-p.x,C.position.z-p.z);
   if(!drop.settled||!drop.root.visible||Math.abs(feetY-p.y)>.32||d>=distance)continue;
   projected.copy(p).add(new THREE.Vector3(0,.025,0)).project(C);
   if(projected.z< -1||projected.z>1||Math.abs(projected.x)>.9||Math.abs(projected.y)>.94||!unobstructed(drop))continue;
   best=drop;distance=d;
  }
  return best?{id:best.id,action:'pickupMoney',pickup:best,allowed:true,caption:'Подобрать',hint:'100 ТИККов · Подобрать · E или кнопка'}:null;
 }
 function collect(action){
  const row=worlds.get(activeWorld),live=getInteractionTarget();
  if(!row||live?.action!=='pickupMoney'||live.id!==action.id||live.pickup!==action.pickup)return false;
  const drop=row.drops.get(action.id);if(!drop||drop!==action.pickup)return false;
  // Remove before publishing the balance event, so repeated input cannot pay twice.
  remove(row,drop);
  if(!gameCash.credit(TIKK_DROP_RULES.amount,'pickup')){row.group.add(drop.root);row.drops.set(drop.id,drop);return false;}
  gameAudio?.play('cloth',{volume:.23,ui:true});showNotice('Вы подобрали 100 ТИККов',2200);return true;
 }
 function reset(){for(const row of worlds.values())row.world.scene.remove(row.group);worlds.clear();walkers=new WeakMap();}
 addEventListener('game:cash-change',event=>{if(event.detail.reason==='reset')reset();});
 function nearestDrop(world){
  const row=worlds.get(world);
  if(!row)return null;
  const drops=[...row.drops.values()];
  drops.sort((a,b)=>a.root.position.distanceToSquared(C.position)-b.root.position.distanceToSquared(C.position));
  return drops[0]?.root||null;
 }
 return {onWalk,update,target,collect,reset,dropFrom,nearestDrop,rules:TIKK_DROP_RULES,get debug(){return [...worlds.values()].map(r=>({location:r.id,drops:[...r.drops.values()].map(d=>({id:d.id,position:d.root.position.toArray(),settled:d.settled,from:d.from,amount:d.amount}))}));}};
}
