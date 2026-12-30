function createApartmentLivingRoom(scene,floorScale,p,colliders){
 const root=new THREE.Group();root.name='apartment-tv-cabinets';root.position.set(-2.1,0,-.1);root.scale.set(1/floorScale,1,1/floorScale);scene.add(root);
 const boxGeometry=new THREE.BoxGeometry(1,1,1),rodGeometry=new THREE.CylinderGeometry(1,1,1,16);
 const mesh=(parent,geometry,material,position,scale)=>{const object=new THREE.Mesh(geometry,material);object.position.set(...position);object.scale.set(...scale);parent.add(object);return object;};
 const box=(parent,material,x,y,z,w,h,d)=>mesh(parent,boxGeometry,material,[x,y,z],[w,h,d]);
 const metal=new THREE.MeshStandardMaterial({color:0xa4abb0,metalness:.65,roughness:.3}),dark=new THREE.MeshStandardMaterial({color:0x20333a,roughness:.55});
 // A real hollow cabinet: back, floor, top, sides and dividers. The previous
 // solid decorative box would conceal the objects even with open doors.
 box(root,p.beige,.005,.635,-.295,1.49,.04,.49);box(root,p.beige,.005,.105,-.295,1.49,.05,.49);
 box(root,p.beige,.005,.37,-.065,1.49,.50,.035);
 for(const x of [-.725,-.235,.255,.735])box(root,p.beige,x,.37,-.295,.035,.50,.46);
 for(const x of [-.66,.67])for(const z of [-.48,-.11])box(root,p.dark,x,.055,z,.055,.08,.055);
 const unitCenter=new THREE.Vector3(-2.1*floorScale,0,-.1*floorScale);
 colliders.push([unitCenter.x-.75,unitCenter.z-.55,unitCenter.x+.76,unitCenter.z-.045,0,.66]);
 const cabinets=[];
 for(let i=0;i<3;i++){
  const hinge=new THREE.Group();hinge.position.set(-.71+i*.49,.38,-.545);root.add(hinge);
  const door=box(hinge,p.trim,.23,0,0,.46,.48,.025);door.name='tv-cabinet-door-'+i;
  const handle=box(hinge,metal,.38,0,-.027,.065,.016,.025);handle.name=door.name;
  const inside=box(root,p.wood,-.48+i*.49,.24,-.29,.44,.025,.42);
  const hitbox=box(root,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),-.48+i*.49,.38,-.31,.43,.46,.43);
  const cabinet={id:i,hinge,door,handle,inside,open:0,target:0,objects:[door,handle,hitbox],item:null};cabinets.push(cabinet);
 }
 function item(id,index){
  const group=new THREE.Group();group.name='pickup-'+id;group.position.set(-.48+index*.49,.255,-.32);root.add(group);
  if(id==='intercomKey'){
   const fob=new THREE.Mesh(new THREE.SphereGeometry(1,20,12),dark);fob.scale.set(.04,.012,.056);fob.rotation.y=-.35;fob.position.z=.018;group.add(fob);
   const ring=new THREE.Mesh(new THREE.TorusGeometry(.026,.004,8,24),metal);ring.rotation.x=Math.PI/2;ring.position.set(.01,.012,-.045);group.add(ring);
   box(group,metal,0,.014,.017,.025,.003,.025);
  }else{
   box(group,dark,0,.009,0,.052,.016,.18);
   const face=mesh(group,rodGeometry,metal,[0,.026,0],[.037,.025,.037]);
   const dial=mesh(group,rodGeometry,p.cream,[0,.041,0],[.031,.006,.031]);
   box(group,dark,0,.046,-.009,.003,.002,.022);box(group,dark,.009,.047,0,.022,.002,.003);
   face.name=dial.name=group.name;
  }
  const hitbox=box(group,new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}),0,.04,0,.23,.16,.24);
  hitbox.name=group.name;const result={id,root:group,hitbox,cabinet:index};cabinets[index].item=result;return result;
 }
 const items=[item('intercomKey',0),item('watch',1)];
 // The third compartment remains useful as an independently opening cabinet.
 for(let i=0;i<3;i++)box(root,[p.blue,p.burgundy,p.cream][i],.50+i*.012,.265+i*.021,-.28,.28,.018,.24);
 const side=new THREE.Group();side.name='sofa-calendar-cabinet';side.position.set(-4.88/floorScale,0,-5.60/floorScale);side.scale.set(1/floorScale,1,1/floorScale);scene.add(side);
 box(side,p.beige,0,.33,0,.48,.53,.50);box(side,p.trim,0,.61,0,.51,.045,.53);
 for(const y of [.22,.45]){box(side,p.trim,.248,y,0,.018,.205,.44);box(side,metal,.269,y,0,.025,.014,.115);}
 for(const x of [-.19,.19])for(const z of [-.20,.20])box(side,p.dark,x,.045,z,.045,.09,.045);
 colliders.push([-5.145,-5.88,-4.615,-5.32,0,.64]);
 const calendarCanvas=document.createElement('canvas');calendarCanvas.width=1024;calendarCanvas.height=900;
 const calendarTexture=new THREE.CanvasTexture(calendarCanvas);calendarTexture.anisotropy=4;
 const calendarRoot=new THREE.Group();calendarRoot.name='living-room-calendar';calendarRoot.position.set(.025,.80,0);calendarRoot.rotation.y=Math.PI/2;side.add(calendarRoot);
 const paper=new THREE.Mesh(new THREE.PlaneGeometry(.37,.32),new THREE.MeshLambertMaterial({map:calendarTexture,side:THREE.DoubleSide}));paper.rotation.x=-.30;calendarRoot.add(paper);
 const back=new THREE.Mesh(new THREE.PlaneGeometry(.37,.32),p.beige);back.rotation.x=.38;back.position.z=-.105;calendarRoot.add(back);
 box(side,p.brown,.015,.642,0,.29,.012,.41);
 for(const x of [-.13,-.065,0,.065,.13]){const ring=new THREE.Mesh(new THREE.TorusGeometry(.009,.002,6,12),metal);ring.position.set(x,.157,-.049);calendarRoot.add(ring);}
 let calendarDay=null,calendarState=null;
 function updateCalendar(){
  const day=gameTime.get().day;if(calendarDay===day)return;calendarDay=day;
  const date=gameDate(day),g=calendarCanvas.getContext('2d'),W=calendarCanvas.width,H=calendarCanvas.height;
  g.fillStyle='#f5f0e5';g.fillRect(0,0,W,H);g.fillStyle='#293c36';g.fillRect(0,0,W,165);
  g.fillStyle='#faf5e9';g.textAlign='center';g.font='600 64px Georgia';g.fillText(date.title,W/2,110);
  const columns=['ПН','ВТ','СР','ЧТ','ПТ','СБ','ВС'],left=46,top=265,cw=(W-92)/7,ch=86;
  g.font='500 34px sans-serif';columns.forEach((label,i)=>{g.fillStyle=i>4?'#a33831':'#68756d';g.fillText(label,left+(i+.5)*cw,225);});
  for(let number=1;number<=date.days;number++){
   const slot=date.offset+number-1,x=left+(slot%7+.5)*cw,y=top+Math.floor(slot/7)*ch;
   g.fillStyle='#29352f';g.font='46px sans-serif';g.fillText(String(number),x,y+26);
   if(number<date.date){g.strokeStyle='#ba352f';g.lineWidth=5;g.beginPath();g.moveTo(x-27,y-20);g.lineTo(x+27,y+33);g.moveTo(x+27,y-20);g.lineTo(x-27,y+33);g.stroke();}
   if(number===date.date){g.strokeStyle='#ba352f';g.lineWidth=6;g.beginPath();g.ellipse(x,y+8,42,37,-.1,0,Math.PI*2);g.stroke();}
  }
  g.fillStyle='#7a493f';g.font='30px sans-serif';g.fillText('Сегодня '+date.label,W/2,H-53);
  calendarTexture.needsUpdate=true;calendarState={...date,current:date.date,crossed:Array.from({length:date.date-1},(_,i)=>i+1)};
 }
 const backpack=createApartmentBackpack(scene,root,colliders);
 const sofa=box(scene,p.sofa,-2.89,.48,-2.605,.88,.94,2.46);sofa.visible=false;sofa.name='apartment-sofa-sleep';
 const canSleep=({hour,minuteOfDay})=>hour>=22||minuteOfDay<6*60+55;
 const nextWake=time=>window.firstDay?.step==='sleep4'
  ?{day:5,hour:6,minute:0,label:'06:00',tone:null}
  :['free5','care5'].includes(window.firstDay?.step)&&gamePhone.alarm.wakeTime(time).day===time.day
   ?{day:time.day+1,hour:7,minute:0,label:'07:00',tone:null}
   :gamePhone.alarm.wakeTime(time);
 function refreshItems(){for(const item of items)item.root.visible=!playerInventory.owns(item.id);backpack.refresh();}
 function reset(){for(const cabinet of cabinets){cabinet.open=cabinet.target=0;cabinet.hinge.rotation.y=0;}refreshItems();}
 const ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),position=new THREE.Vector3();
 function prepareRay(pointer){
  const rect=R.domElement.getBoundingClientRect();
  ndc.set(pointer?(pointer.x-rect.left)/rect.width*2-1:0,pointer?1-(pointer.y-rect.top)/rect.height*2:0);
  scene.updateMatrixWorld(true);C.updateMatrixWorld();ray.setFromCamera(ndc,C);ray.far=2.7;
 }
 function near(object){object.getWorldPosition(position);return Math.abs(feetY)<.2&&Math.hypot(C.position.x-position.x,C.position.z-position.z)<1.65;}
 function target(pointer=null){
  if(gameCalendar.opened)return null;prepareRay(pointer);
  if(backpack.root.visible&&near(backpack.root)&&ray.intersectObject(backpack.hitbox).length)
   return {id:'home-pepe-backpack',action:'equipBackpack',allowed:true,caption:'Надеть',hint:'Надеть рюкзак · 20 ячеек · E или кнопка'};
  for(const item of items)if(item.root.visible&&cabinets[item.cabinet].open>.88&&near(item.root)&&ray.intersectObject(item.hitbox).length){
   const name=item.id==='watch'?'часы':'домофонный ключ';return {id:item.root.name,action:'pickupItem',item:item.id,allowed:true,caption:'Взять',hint:'Взять '+name+' · E или кнопка'};
  }
  if(near(calendarRoot)&&ray.intersectObject(paper).length)return {id:calendarRoot.name,action:'readCalendar',allowed:true,caption:'Календарь',hint:'Посмотреть календарь · E или кнопка'};
  for(const cabinet of cabinets){
   // The open interior remains selectable, so it can also be closed while
   // looking into an empty compartment after taking its item.
   const selectable=[...cabinet.objects,cabinet.inside];
   if(near(cabinet.hinge)&&ray.intersectObjects(selectable).length)return {id:'tv-cabinet-'+cabinet.id,action:'livingCabinet',cabinet:cabinet.id,allowed:true,open:cabinet.target===1,caption:cabinet.target?'Закрыть':'Открыть',hint:'Тумбочка '+(cabinet.id+1)+' · '+(cabinet.target?'Закрыть':'Открыть')+' · E или кнопка'};
  }
  const time=gameTime.get();
  if(canSleep(time)&&near(sofa)&&ray.intersectObject(sofa).length){
   const wake=nextWake(time);
   const hint=window.firstDay?.step==='sleep4'?'Лечь спать':wake.tone?'Спать до '+wake.label:'Спать 8 часов';
   return {id:sofa.name,action:'sleepOnSofa',allowed:true,caption:'Спать',hint:hint+' · E или кнопка'};
  }
  return null;
 }
 function act(action){
  if(action.action==='sleepOnSofa'){
   const time=gameTime.get();
   if(currentLocation!=='apartment'||!canSleep(time)||!near(sofa))return;
   resetInput();closeDoorChoices();gameAudio?.pause();activeWorld.pauseMedia?.();
   const wake=nextWake(time);
   window.firstDay.bedtime(()=>{
    gameTime.set(wake.day,wake.hour,wake.minute,{survival:true});
    if(window.playerNeeds?.stopped)return;
    if(window.firstDay?.slept(wake))return;
    if(wake.tone)gamePhone.alarm.ring(wake.tone);
    window.playerNeeds?.save();
    const fade=document.createElement('div');fade.setAttribute('aria-hidden','true');
    fade.style.cssText='position:fixed;inset:0;z-index:80;background:#080c13;pointer-events:none';document.body.append(fade);
    const animation=fade.animate?.([{opacity:1},{opacity:1,offset:.36},{opacity:0}],700);
    if(animation)void animation.finished.finally(()=>fade.remove()).catch(()=>{});else fade.remove();
    showNotice((window.firstDay?.step==='complete'&&time.day===2?'Второй день завершён. ':'')+(wake.tone?'Будильник · ':'')+'Вы проснулись в '+wake.label+'. День '+wake.day+'.',2500);
   });
   return;
  }
  if(action.action==='equipBackpack'){
   if(backpack.root.visible&&near(backpack.root)&&playerInventory.equipBackpack())showNotice('Рюкзак надет. Теперь в инвентаре 20 ячеек.',2600);
   return;
  }
  if(action.action==='readCalendar'){if(near(calendarRoot))gameCalendar.open();return;}
  if(action.action==='livingCabinet'){
   const cabinet=cabinets[action.cabinet];if(cabinet&&near(cabinet.hinge))cabinet.target=1-cabinet.target;return;
  }
  if(action.action==='pickupItem'){
   const item=items.find(item=>item.id===action.item);
   if(!item||!item.root.visible||cabinets[item.cabinet].open<.88||!near(item.root))return;
   if(playerInventory.collect(item.id))showNotice(item.id==='watch'?'Вы взяли часы. Теперь вы видите время.':'Вы взяли домофонный ключ.',2600);
   else if(!playerInventory.owns(item.id))showNotice('В инвентаре нет свободных ячеек.',2500);
  }
 }
 const collisionPoint=new THREE.Vector3();
 function leafHit(cabinet,x,z,feet){
  if(feet>.63||feet+1.65<.14)return false;
  cabinet.hinge.updateWorldMatrix(true,false);cabinet.hinge.worldToLocal(collisionPoint.set(x,feet,z));
  const dx=collisionPoint.x-THREE.MathUtils.clamp(collisionPoint.x,0,.46),dz=collisionPoint.z-THREE.MathUtils.clamp(collisionPoint.z,-.02,.02);
  return dx*dx+dz*dz<.34*.34;
 }
 function blocks(x,z,feet){return cabinets.some(cabinet=>cabinet.open>.01&&leafHit(cabinet,x,z,feet));}
 function update(dt,player={x:C.position.x,z:C.position.z,feet:feetY}){
  for(const cabinet of cabinets){
   const step=Math.min(1,Math.max(0,dt)*3.2),next=THREE.MathUtils.clamp(cabinet.open+Math.sign(cabinet.target-cabinet.open)*Math.min(Math.abs(cabinet.target-cabinet.open),step),0,1),previous=cabinet.hinge.rotation.y;
   cabinet.hinge.rotation.y=1.47*characterEase(next);
   if(leafHit(cabinet,player.x,player.z,player.feet))cabinet.hinge.rotation.y=previous;else cabinet.open=next;
  }
  refreshItems();updateCalendar();
 }
 reset();updateCalendar();
 return {root,side,cabinets,items,backpack,calendarRoot,calendarCanvas,calendarTexture,calendarPaper:paper,target,act,update,blocks,refreshItems,reset,updateCalendar,get calendarState(){return calendarState}};
}
// Direct taps use the same actions as E and the action button. A drag starting
// over furniture becomes camera movement instead of opening a door on release.
let livingRoomPointer=null;
addEventListener('pointerdown',event=>{
 if(event.target!==R.domElement||currentLocation!=='apartment'||frontEnd?.blocking||gameCalendar.opened||fly||document.hidden||sh>sw||(event.button!==undefined&&event.button!==0))return;
 const target=activeWorld.livingRoom?.target({x:event.clientX,y:event.clientY});if(!target)return;
 livingRoomPointer={id:event.pointerId,x:event.clientX,y:event.clientY,target};event.preventDefault();event.stopImmediatePropagation();
});
addEventListener('pointermove',event=>{
 const tap=livingRoomPointer;if(tap?.id!==event.pointerId)return;
 if(Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>7){livingRoomPointer=null;ptr[event.pointerId]={t:'l',x:tap.x,y:tap.y};}
});
addEventListener('pointerup',event=>{
 const tap=livingRoomPointer;if(tap?.id!==event.pointerId)return;livingRoomPointer=null;
 if(currentLocation!=='apartment'||Math.hypot(event.clientX-tap.x,event.clientY-tap.y)>7)return;
 const target=activeWorld.livingRoom?.target({x:event.clientX,y:event.clientY});
 if(target?.id===tap.target.id){event.preventDefault();event.stopImmediatePropagation();completeInteraction(target);}
});
addEventListener('pointercancel',()=>{livingRoomPointer=null;});
