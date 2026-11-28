const CAMPUS_CROWD_LAYOUT={
 college:{
  groups:[
   ['КПП',[1.2,37.2,0],['focused','suit']],
   ['Площадка у первого корпуса',[-5.85,-2.55,0],['happy','smiling']],
   ['Галерея второго корпуса',[5.6,-5.6,0],['cheerful','hoodie']],
   ['Дорожка вдоль поля',[-18.06,27.1,0],['hoodie','focused']],
   ['Яблоневый сад',[-29.1,2.55,0],['happy','cheerful']],
   ['Сквер',[28.9,1.2,0],['smiling','suit']],
   ['Площадь с фонтаном',[28.65,-20.8,0],['focused','happy']],
   ['Восточный сад',[28.8,17.0,0],['cheerful','smiling']],
   ['Киоски',[57.1,41.1,0],['hoodie']],
  ],
  walkers:[
   ['Двор','suit',[-2.8,21.8],[1.3,28.3],0],
   ['Сад','hoodie',[27.2,10.75],[30.15,10.75],0],
   ['Футбольное поле','focused',[-21.1,25.8],[-24.4,25.8],0],
  ],
  corridors:[[0,[[-15.95,6.5],[-15.95,36]]],[0,[[-22.2,6.5],[-22.2,10],[-27.5,16]]]]
 },
 college1:{
  groups:[
   ['Вестибюль',[-3.85,1.95,0],['happy','cheerful']],
   ['Фойе',[4.6,9.6,0],['smiling','hoodie']],
   ['Коридор',[11.5,8.42,0],['focused']],
   ['Коридор',[-11.2,8.45,0],['suit']],
   ['Верхний холл',[-4.8,11.25,3.74],['cheerful','happy']],
  ],
  walkers:[],
  corridors:[[0,[[0,1.8],[0,8.98]]],[0,[[-15,8.98],[15,8.98]]]]
 },
 college2:{
  groups:[
   ['Холл',[-2.1,-2.05,0],['happy','hoodie']],
   ['Зона ожидания',[5.9,-3.55,0],['smiling','cheerful']],
   ['Фотовыставка',[-1.8,-9.6,0],['focused']],
   ['Холл с кубками',[-4.5,-28.74,0],['suit','cheerful']],
   ['Второй этаж',[1.25,-12.5,3.552],['hoodie']],
   ['Актовый зал',[12.5,-18.0,7.104],['smiling']],
  ],
  walkers:[],
  corridors:[[0,[[0,-1.04],[.25,-2.6],[.25,-5.5],[.6,-8],[.6,-27.85],[-8.1,-27.85]]]]
 }
};

const campusCrowdModels=new Map();
const CROWD_SKIN_NAMES=['base','chest','head','hipL','kneeL','ankleL','hipR','kneeR','ankleR','armL','elbowL','handL','armR','elbowR','handR'];
const CROWD_SKIN_PARENTS=[-1,0,1,0,3,4,0,6,7,1,9,10,1,12,13];
// Shoulder, elbow and wrist centers measured in each scan's standing pose.
const CROWD_ARMS={
 suit:[[[-.141,1.39,.057],[-.155,1.14,.090],[-.165,.883,.120]],[[.176,1.38,.038],[.268,1.176,-.181],[.272,.994,-.085]]],
 happy:[[[-.177,1.377,.024],[-.235,1.108,-.021],[-.125,1.119,.170]],[[.088,1.347,.040],[.143,1.126,.060],[.197,1.209,.207]]],
 cheerful:[[[-.199,1.397,.073],[-.227,1.168,.042],[-.163,1.214,.185]],[[.119,1.397,.083],[.214,1.170,.066],[.205,1.240,.257]]],
 smiling:[[[-.173,1.369,.029],[-.258,1.113,.031],[-.296,1.159,.247]],[[.143,1.371,.005],[.195,1.093,-.002],[.035,1.136,.194]]],
 hoodie:[[[-.113,1.410,.108],[-.145,1.095,.170],[-.125,.836,.209]],[[.240,1.375,.113],[.266,1.087,.163],[.271,.837,.212]]],
};
// The scans stand asymmetrically, so their shoes and knees need separate
// dividing lines from their torso centers.
const CROWD_LEG_DIVIDE={
 suit:[-.068,.041],happy:[.008,.022],cheerful:[.019,.026],
 smiling:[-.012,.033],hoodie:[-.073,.049],focused:[-.112,.015],
};
const campusCrowdClips=new WeakMap();
function sampleCrowdClip(clip,phase){
 if(!campusCrowdClips.has(clip))campusCrowdClips.set(clip,new Int16Array(Uint8Array.from(atob(clip.at),c=>c.charCodeAt(0)).buffer));
 const values=campusCrowdClips.get(clip),frame=((phase%1+1)%1)*clip.frameCount,i=Math.floor(frame);
 const a=i*clip.channels,b=a+clip.channels,mix=frame-i;
 return k=>(values[a+k]+(values[b+k]-values[a+k])*mix)/10000;
}
const CROWD_STRIDE=.78;
const CROWD_ACTIVITY_RADIUS=44;

function campusCrowdMesh(asset){
 if(campusCrowdModels.has(asset.id))return campusCrowdModels.get(asset.id);
 const decode=(s,T)=>new T(Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer);
 const maps=asset.maps.map(source=>{
  const map=new THREE.Texture(),image=document.createElement('img');
  map.image=image;map.flipY=false;map.anisotropy=4;
  image.onload=()=>{map.needsUpdate=true;};image.src=source;return map;
 });
 const height=asset.height,points=asset.meshes.map(part=>decode(part.position,Int16Array));
 const smooth=THREE.MathUtils.smoothstep,lerp=THREE.MathUtils.lerp;
 const [divideAtFloor,divideAtThigh]=CROWD_LEG_DIVIDE[asset.id];
 const divide=y=>lerp(divideAtFloor,divideAtThigh,THREE.MathUtils.clamp((y-.06)/.59,0,1));
 function centerAt(sign,min,max,fallback){
  const xs=[],zs=[];
  for(const positions of points)for(let i=0;i<positions.length;i+=3){
   const x=positions[i]/12000,y=positions[i+1]/12000,z=positions[i+2]/12000;
   if(y<height*min||y>height*max||sign&&sign*(x-divide(y))<=0)continue;
   xs.push(x);zs.push(z);
  }
  const median=values=>values.sort((a,b)=>a-b)[Math.floor(values.length/2)];
  return xs.length?[median(xs),median(zs)]:fallback;
 }
 const [headX,headZ]=centerAt(0,.883,.972,[0,0]);
 const [bodyX,bodyZ]=centerAt(0,.49,.63,[0,0]);
 const joints=[[0,0,0],[bodyX,height*.57,bodyZ],[headX,height*.85,headZ]];
 for(const sign of [-1,1]){
  const [ax,az]=centerAt(sign,.025,.075,[sign*.125,0]),[kx,kz]=centerAt(sign,.234,.292,[ax,az]);
  const [hx,hz]=centerAt(sign,.386,.435,[bodyX+sign*.1,bodyZ]);
  joints.push([lerp(hx,divide(height*.45)+sign*.085,.48),height*.493,lerp(hz,bodyZ,.55)],
   [kx,height*.259,kz],[ax,height*.049,az-.015]);
 }
 const armPoints=CROWD_ARMS[asset.id];
 for(const side of armPoints??[
  [[-.11,1.38,-.149],[-.17,1.14,-.10],[.04,1.16,.05]],
  [[.19,1.37,-.149],[.21,1.15,-.08],[.18,1.21,.13]],
 ])joints.push(...side);
 const pos=new THREE.Vector3(),projected=new THREE.Vector3(),relative=new THREE.Vector3();
 const armSegments=armPoints?.map((chain,i)=>{
  const [shoulder,elbow,wrist]=chain.map(p=>new THREE.Vector3(...p)),index=9+i*3;
  const reach=asset.id==='hoodie'||asset.id==='suit'?.148:.105;
  const extend=wrist.clone().addScaledVector(wrist.clone().sub(elbow).normalize(),reach);
  const segment=(start,end,bone)=>({start,direction:end.clone().sub(start),bone,length:start.distanceToSquared(end)});
  return [segment(shoulder,elbow,index),segment(elbow,wrist,index+1),segment(wrist,extend,index+2)];
 }).flat();
 function armInfluence(x,y,z,bareHand){
  if(!armSegments||y<height*.366||y>height*.878)return null;
  pos.set(x,y,z);
  let nearest=null,error=Infinity,along=0;
  for(const segment of armSegments){
   const delta=relative.copy(pos).sub(segment.start);
   const amount=THREE.MathUtils.clamp(delta.dot(segment.direction)/segment.length,0,1);
   const distance=delta.distanceToSquared(projected.copy(segment.direction).multiplyScalar(amount));
   if(distance<error){nearest=segment;error=distance;along=amount;}
  }
  const bone=nearest.bone,part=(bone-9)%3,armDepth=nearest.start.z+along*nearest.direction.z;
  const upperBody=1-smooth(Math.abs(x-bodyX),.09,.203);
  const torsoZ=THREE.MathUtils.lerp(bodyZ,headZ,THREE.MathUtils.clamp((y-height*.58)/(.31*height),0,1));
  const inTorso=upperBody*(1-smooth(z-torsoZ,.051,.135));
  const behindSleeve=1-smooth(armDepth-z,.051,.116);
  let value=(1-smooth(Math.sqrt(error),part===0?.056:.045,part===0?.112:.095))*behindSleeve;
  value*=smooth(y,height*.366,height*.412);
  value*=1-inTorso*.96;
  if(part===0)value*=smooth(along,.015,.43);
  if(bareHand)value=1;
  if(value<.01)return null;
  const nearJoint=part===0?smooth(along,.69,1)*.5:
   part===1?(1-smooth(along,0,.28))*.5+smooth(along,.68,1)*.5:(1-smooth(along,0,.35))*.5;
  const other=part===0?bone+1:part===2||along<.5?bone-1:bone+1;
  return {bone,other,nearJoint,value};
 }
 const meshes=asset.meshes.map((part,index)=>{
  const geometry=new THREE.BufferGeometry(),position=Float32Array.from(points[index],v=>v/12000);
  const si=new Uint8Array(part.vertices*4),sw=new Float32Array(part.vertices*4);
  for(let i=0;i<part.vertices;i++){
   const x=position[i*3],y=position[i*3+1]/height,z=position[i*3+2],side=x-divide(position[i*3+1]),bone=side<0?3:6;
   const suit=asset.id==='suit',bareHand=suit&&part.map===5&&y*height<1.24;
   const arm=suit&&!bareHand&&y*height<.80?null:armInfluence(x,y*height,z,bareHand);
   let indices,weights;
   if(arm){
    const {bone,other,nearJoint,value}=arm;
    const belowHip=y<.5,underArm=belowHip?(side<0?3:6):1;
    const support=belowHip?1-smooth(y,.40,.50):smooth(y,.52,.705);
    indices=[bone,other,underArm,0];
    weights=[value*(1-nearJoint),value*nearJoint,(1-value)*support,(1-value)*(1-support)];
   }else if(y<.505){
    const hips=1-smooth(y,.40,.50),knee=1-smooth(y,.216,.30),ankle=1-smooth(y,.055,.106);
    if(y>=.248){
     const width=lerp(.004,.087,smooth(y,.248,.421)),right=smooth(side,-width,width);
     if(y<.30){
      const left=1-right;
      indices=[3,4,6,7];weights=[left*(1-knee),left*knee,right*(1-knee),right*knee];
     }else{
      indices=[0,3,6,0];weights=[1-hips,hips*(1-right),hips*right,0];
     }
    }else{
     indices=[0,bone,bone+1,bone+2];
     weights=[1-hips,hips*(1-knee),hips*knee*(1-ankle),hips*knee*ankle];
    }
   }else{
    const chest=smooth(y,.52,.705),front=smooth(z-headZ,-.025,.033);
    const head=smooth(y,.836-.032*front,.908-.045*front)*(1-smooth(Math.abs(x-headX),.131,.19));
    indices=[0,1,2,0];weights=[1-chest,chest*(1-head),chest*head,0];
   }
   si.set(indices,i*4);sw.set(weights,i*4);
  }
  geometry.setAttribute('position',new THREE.BufferAttribute(position,3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(decode(part.normal,Int8Array),3,true));
  geometry.setAttribute('uv',new THREE.BufferAttribute(decode(part.uv,Uint16Array),2,true));
  geometry.setAttribute('color',new THREE.BufferAttribute(decode(part.color,Uint8Array),3,true));
  geometry.setAttribute('skinIndex',new THREE.BufferAttribute(si,4));
  geometry.setAttribute('skinWeight',new THREE.BufferAttribute(sw,4));
  geometry.setIndex(new THREE.BufferAttribute(decode(part.indices,Uint16Array),1));geometry.computeBoundingSphere();
  // Three r128 culls against the bind mesh, including when limbs are animated.
  geometry.boundingSphere.radius+=.32;
  const material=new THREE.MeshStandardMaterial({map:maps[part.map]??null,vertexColors:true,roughness:.92,metalness:0,
   side:part.doubleSided?THREE.DoubleSide:THREE.FrontSide,
   transparent:part.alpha<1,opacity:part.alpha,alphaTest:part.cutout?.38:0,depthWrite:part.alpha>=1,skinning:true});
  return {geometry,material};
 });
 const template={joints,meshes};campusCrowdModels.set(asset.id,template);return template;
}

function buildCampusExtra(asset){
 const data=campusCrowdMesh(asset),root=new THREE.Group();
 const bones=data.joints.map((joint,i)=>{
  const bone=new THREE.Bone();bone.name=CROWD_SKIN_NAMES[i];bone.position.set(...joint);return bone;
 });
 for(const [i,parent]of CROWD_SKIN_PARENTS.entries()){
  if(parent<0)root.add(bones[i]);
  else{bones[i].position.sub(new THREE.Vector3(...data.joints[parent]));bones[parent].add(bones[i]);}
 }
 root.updateMatrixWorld(true);
 const skeleton=new THREE.Skeleton(bones);
 for(const {geometry,material}of data.meshes){
  const mesh=new THREE.SkinnedMesh(geometry,material);root.add(mesh);mesh.bind(skeleton,new THREE.Matrix4());
 }
 const lerp=THREE.MathUtils.lerp,clamp=THREE.MathUtils.clamp,neutral=new THREE.Quaternion();
 const pole=new THREE.Vector3(),upper=new THREE.Vector3(),lower=new THREE.Vector3(),desired=new THREE.Vector3(),offset=new THREE.Vector3();
 const upperTurn=new THREE.Quaternion(),lowerTurn=new THREE.Quaternion(),inverse=new THREE.Quaternion();
 const limbs=new Map([3,6,9,12].map(index=>{
  const [first,second,end]=bones.slice(index,index+3);
  const a=second.position.length(),b=end.position.length();
  return [index,{first,second,end,a,b,upperBind:second.position.clone().normalize(),lowerBind:end.position.clone().normalize(),
   endBind:second.position.clone().add(end.position)}];
 }));
 const chestY=bones[1].position.y;
 function solveLimb({first,second,a,b,upperBind,lowerBind},weight){
  const distance=clamp(desired.length(),Math.abs(a-b)+.001,a+b-.001);
  desired.normalize();
  pole.addScaledVector(desired,-pole.dot(desired)).normalize();
  const along=(a*a+distance*distance-b*b)/(2*distance);
  upper.copy(desired).multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,a*a-along*along))).normalize();
  lower.copy(desired).multiplyScalar(distance).addScaledVector(upper,-a).normalize();
  upperTurn.setFromUnitVectors(upperBind,upper);
  lowerTurn.setFromUnitVectors(lowerBind,lower.applyQuaternion(inverse.copy(upperTurn).invert()));
  first.quaternion.copy(neutral).slerp(upperTurn,weight);
  second.quaternion.copy(neutral).slerp(lowerTurn,weight);
 }
 function pose(seconds,seed,walk=0,gait=0,notice=0,speech=null){
  const sway=Math.sin(seconds*.85+seed),nod=Math.sin(seconds*1.73+seed*.63);
  const walking=walk>.001,clip=walking?campusCrowdMotion.walk:speech?.clip;
  const weight=walking?walk:speech?.weight??0;
  const capture=clip?sampleCrowdClip(clip,walking?gait+clip.offset:speech.time/clip.duration):()=>0;
  const torso=weight*(walking?.42:.58),head=weight*(walking?.40:.56),idle=1-weight*.85;
  bones[1].position.y=chestY+clamp(capture(0)*torso,-.014,.014);
  bones[1].rotation.set(.015*nod*idle+capture(1)*torso,.044*sway*idle+capture(2)*torso,.016*sway*idle+capture(3)*torso,'YXZ');
  bones[2].rotation.set(.027*nod*idle+capture(4)*head,notice+.074*Math.sin(seconds*.37+seed)*idle+capture(5)*head,
   .024*sway*idle+capture(6)*head,'YXZ');
  for(const index of [3,6]){
   const leg=limbs.get(index),{first:thigh,second:shin,end:ankle,endBind}=leg;
   if(!walking){thigh.quaternion.identity();shin.quaternion.identity();ankle.quaternion.identity();continue;}
   const phase=((gait+(index===3?0:.5))%1+1)%1,planted=phase<.61,swing=THREE.MathUtils.clamp((phase-.61)/.39,0,1);
   const step=planted?(.305-phase)*CROWD_STRIDE:(characterEase(swing)-.5)*.61*CROWD_STRIDE;
   const lift=capture(index===3?19:20);
   const height=Math.sin(swing*Math.PI)*clamp(.05+lift*.30,.038,.105);
   desired.copy(endBind);
   desired.z+=step;desired.y+=height;
   pole.set(index===3?-.09:.09,0,1);solveLimb(leg,walk);
   ankle.quaternion.copy(thigh.quaternion).multiply(shin.quaternion).invert();
   if(!planted)ankle.rotateX(lerp(-.09,.115,characterEase(swing))*walk);
  }
  if(!CROWD_ARMS[asset.id])return;
  for(let side=0;side<2;side++){
   const arm=limbs.get(9+side*3),{first,second,end,endBind,a,b}=arm;
   if(weight<=.001){first.quaternion.identity();second.quaternion.identity();end.quaternion.identity();continue;}
   const strength=(a+b)*(walking?.60:.73)*(asset.id==='hoodie'&&side===0?.55:1),channel=7+side*6;
   offset.set(capture(channel+3),capture(channel+4),capture(channel+5)).multiplyScalar(strength).clampLength(0,walking?.068:.106);
   desired.copy(endBind).add(offset);
   offset.set(capture(channel),capture(channel+1),capture(channel+2)).multiplyScalar(strength).clampLength(0,.077);
   pole.copy(second.position).add(offset);
   if(pole.clone().cross(desired).lengthSq()<.00001)pole.set(side===0?-1:1,-.4,-.2);
   solveLimb(arm,weight);
   inverse.copy(first.quaternion).multiply(second.quaternion).invert();
   end.quaternion.copy(neutral).slerp(inverse,.32);
  }
 }
 return {root,pose};
}

function installCampusCrowd(world,id){
 const layout=CAMPUS_CROWD_LAYOUT[id];
 if(!layout||world.campusCrowd)return;
 const container=new THREE.Group();container.name='campus-crowd-'+id;world.scene.add(container);
 const actors=[],assets=new Map(campusCrowdAssets.map(asset=>[asset.id,asset]));
 const shadow=createClassroomCharacterShadow(container);
 shadow.position.y=.009;
 const spawn=world.spawn;
 const ground=(x,z,floor)=>world.groundAt?world.groundAt(x,z,floor):world.walkGroundAt?.(x,z,null,floor)??floor;
 function clear(x,z,floor,radius=.38){
  const feet=ground(x,z,floor);
  if(world.contains&&!world.contains(x,z)||feet===null||Math.hypot(x-spawn[0],z-spawn[2])<1.3)return false;
  if(world.peTeacher&&Math.hypot(x-world.peTeacher.post.x,z-world.peTeacher.post.z)<1.3)return false;
  if(world.interactiveClassroomDoors?.some(door=>Math.abs(door.floorY-feet)<.4&&Math.hypot(x-door.x,z-door.z)<1.35))return false;
  for(const [level,points]of layout.corridors){
   if(Math.abs(level-feet)>.35)continue;
   for(let i=1;i<points.length;i++){
    const [a,b]=points[i-1],[c,d]=points[i],dx=c-a,dz=d-b;
    const t=THREE.MathUtils.clamp(((x-a)*dx+(z-b)*dz)/(dx*dx+dz*dz),0,1);
    if(Math.hypot(x-a-t*dx,z-b-t*dz)<.67)return false;
   }
  }
  return !world.colliders.some(([x1,z1,x2,z2,bottom=-Infinity,top=Infinity])=>
   x>x1-radius&&x<x2+radius&&z>z1-radius&&z<z2+radius&&feet+1.72>bottom+.025&&feet<top-.025);
 }
 function discover(x,z,floor,spread=1.35,check=()=>true){
  if(clear(x,z,floor)&&check(x,z))return [x,z];
  for(let r=.30;r<=spread+.001;r+=.30)for(let i=0;i<12;i++){
   const a=i*Math.PI/6,px=x+Math.cos(a)*r,pz=z+Math.sin(a)*r;
   if(clear(px,pz,floor)&&check(px,pz))return [px,pz];
  }
  return null;
 }
 function add(model,name,x,z,floor,yaw,sequence=null){
  const asset=assets.get(model),instance=buildCampusExtra(asset),number=actors.length;
  instance.root.name='campus-extra-'+id+'-'+number;
  instance.root.userData={model,area:name,role:'Массовка'};
  instance.root.position.set(x,ground(x,z,floor),z);instance.root.rotation.y=yaw;container.add(instance.root);
  const contact=shadow.clone();contact.visible=true;instance.root.add(contact);
  const seed=number*2.391+id.length*1.27;
  actors.push({...instance,asset,location:[x,z],floor,yaw,seed,sequence,phase:seed*6,lastClock:null,
   start:7*60+15+(number%6)*3,end:16*60+15+(number%5)*21});
 }
 function keepsDistance(x,z,floor){
  return actors.every(a=>Math.abs(a.floor-floor)>.5||Math.hypot(a.location[0]-x,a.location[1]-z)>.86);
 }
 for(const [name,[x,z,floor],models]of layout.groups){
  const first=actors.length;
  for(const [i,model] of models.entries()){
   const angle=(actors.length%5)*.72+i*Math.PI,radius=models.length===1?0:.66;
   const position=discover(x+Math.cos(angle)*radius,z+Math.sin(angle)*radius,floor,1.5,
    (x,z)=>keepsDistance(x,z,floor));
   if(position)add(model,name,...position,floor,Math.atan2(x-position[0],z-position[1])+.27);
  }
  if(actors.length-first===2){
   const [a,b]=actors.slice(-2),dx=b.location[0]-a.location[0],dz=b.location[1]-a.location[1];
   a.yaw=Math.atan2(dx,dz)+.27;b.yaw=a.yaw+Math.PI-.49;
   const offset=a.seed*.83;
   a.conversation={clip:campusCrowdMotion.talk[0],offset,start:0};
   b.conversation={clip:campusCrowdMotion.talk[1],offset,start:a.conversation.clip.duration+.46};
  }
 }
 for(const [name,model,from,to,floor] of layout.walkers){
  const [x,z]=from,[tx,tz]=to;
  const clearPath=Array.from({length:31},(_,i)=>i/30).every(t=>{
   const px=THREE.MathUtils.lerp(x,tx,t),pz=THREE.MathUtils.lerp(z,tz,t);
   return clear(px,pz,floor,.43)&&keepsDistance(px,pz,floor);
  });
  if(!clearPath)continue;
  const yaw=Math.atan2(tx-x,tz-z);
  const route=buildClassroomSequence({x,z,yaw},CROWD_STRIDE,1,true,1);
  const pause=()=>{const at=route.state();route.clip(2.4,()=>at);};
  route.walk(tx,tz,.76);pause();route.walk(x,z,.76);pause();route.turn(yaw);
  add(model,name,x,z,floor,yaw,route);
 }
 container.remove(shadow);
 const conversationDuration=campusCrowdMotion.talk.reduce((total,clip)=>total+clip.duration,1.16);
 function update(clockMs,player,sync=false){
  const seconds=clockMs/1000,minute=clockMs/REAL_MS_PER_GAME_MINUTE%GAME_DAY_MINUTES;
  for(const actor of actors){
   const {root,sequence,location,seed}=actor;
   if(minute<actor.start||minute>=actor.end){root.visible=false;actor.lastClock=null;continue;}
   const near=!player||Math.abs(player.feet-root.position.y)<4.1&&
    Math.hypot(player.x-location[0],player.z-location[1])<CROWD_ACTIVITY_RADIUS;
   if(!near){root.visible=false;continue;}
   root.visible=true;
   const seek=sync||actor.lastClock===null||clockMs<actor.lastClock||clockMs-actor.lastClock>1500;
   if(sequence){
    let phase=seek?seconds+seed*6:actor.phase+(clockMs-actor.lastClock)/1000;
    let sample=sequence.sample(phase%sequence.duration,sequence.state());
    if(!seek&&player&&Math.abs(player.feet-root.position.y)<.55&&Math.hypot(player.x-sample.x,player.z-sample.z)<.84&&
     Math.hypot(player.x-sample.x,player.z-sample.z)<Math.hypot(player.x-root.position.x,player.z-root.position.z)){
     phase=actor.phase;sample={...sequence.sample(phase%sequence.duration,sequence.state()),walking:0};
    }
    actor.phase=phase;root.position.set(sample.x,ground(sample.x,sample.z,actor.floor),sample.z);root.rotation.y=sample.yaw;
    root.userData.motion=sample.walking>.001?campusCrowdMotion.walk.source:'idle';
    actor.pose(seconds,seed,sample.walking,sample.gait);
   }else{
    root.rotation.y=actor.yaw;
    let notice=0;
    if(player&&Math.abs(player.feet-root.position.y)<.6&&Math.hypot(player.x-root.position.x,player.z-root.position.z)<2.1){
     const angle=Math.atan2(player.x-root.position.x,player.z-root.position.z)-actor.yaw;
     const turn=Math.atan2(Math.sin(angle),Math.cos(angle));
     if(Math.abs(turn)<1.1)notice=THREE.MathUtils.clamp(turn,-.30,.30);
    }
    actor.notice=seek?notice:THREE.MathUtils.lerp(actor.notice??0,notice,1-Math.exp(-(clockMs-actor.lastClock)/390));
    let speech=null;
    if(actor.conversation){
     const {start,offset,clip}=actor.conversation,time=(seconds+offset)%conversationDuration-start;
     if(time>=0&&time<clip.duration){
      const weight=characterEase(Math.min(time/.40,(clip.duration-time)/.42,1));
      speech={clip,time,weight};
     }
    }
    root.userData.motion=speech?.clip.source??'idle';
    actor.pose(seconds,seed,0,0,actor.notice,speech);
   }
   actor.lastClock=clockMs;
  }
 }
 const syncBefore=world.updateCharacters,updateBefore=world.update,collideBefore=world.dynamicHit;
 world.updateCharacters=function(player=null,sync=false){
  const result=syncBefore?.call(this,player,sync);
  if(sync)update(clockElapsedMs,player??{x:C.position.x,z:C.position.z,feet:feetY},true);
  return result;
 };
 world.update=function(dt,player){updateBefore?.call(this,dt,player);update(clockElapsedMs,player);};
 world.dynamicHit=(x,z,feet)=>collideBefore?.(x,z,feet)||actors.some(({root})=>root.visible&&
  Math.abs(feet-root.position.y)<.46&&Math.hypot(x-root.position.x,z-root.position.z)<.47);
 world.campusCrowd={container,actors,update};
}
