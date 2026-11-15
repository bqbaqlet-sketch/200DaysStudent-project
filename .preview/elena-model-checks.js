function runElenaModelChecks(){
 const model=buildElenaModel(),actor=model.root,g=model.mesh.geometry,p=g.attributes.position,weights=g.attributes.skinWeight,ids=g.attributes.skinIndex;
 const stage=new THREE.Group();stage.add(actor);actor.scale.set(1,1,1);
 const a=new THREE.Vector3(),b=new THREE.Vector3(),bounds=new THREE.Box3(),edges=[],seen=new Set();let weightError=0;
 for(let i=0;i<p.count;i++){bounds.expandByPoint(a.fromBufferAttribute(p,i));weightError=Math.max(weightError,Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1));}
 for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
  const x=g.index.getX(i+j),y=g.index.getX(i+(j+1)%3),key=Math.min(x,y)+':'+Math.max(x,y);
  if(seen.has(key))continue;seen.add(key);const length=a.fromBufferAttribute(p,x).distanceTo(b.fromBufferAttribute(p,y));if(length>.002)edges.push([x,y,length]);
 }
 let finite=true,stretch=0,plantError=0,minFoot=Infinity,maxFoot=-Infinity,handError=0,armStretch=0,seatedArmStretch=0,worstWalk=null,worstSeated=null;const previous=[null,null];
 for(let i=0;i<160;i++){
  const time=i*.025,distance=time*1.1;actor.position.z=distance;model.pose({height:model.standingHeight,walking:1,gait:distance/model.cycleLength,time});actor.updateMatrixWorld(true);
  model.motion.contacts.forEach((contact,j)=>{
   const point=model.names['foot'+(j?'R':'L')].getWorldPosition(a);minFoot=Math.min(minFoot,point.y);maxFoot=Math.max(maxFoot,point.y);
   if(contact.stance&&previous[j])plantError=Math.max(plantError,point.distanceTo(previous[j]));previous[j]=contact.stance?point.clone():null;
  });
  if(i%10===0){for(let v=0;v<p.count;v++){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));finite&&=a.toArray().every(Number.isFinite);}for(const [x,y,length]of edges){model.mesh.boneTransform(x,a.fromBufferAttribute(p,x));model.mesh.boneTransform(y,b.fromBufferAttribute(p,y));if(Math.abs((p.getX(x)+p.getX(y))/2)>.19&&(p.getY(x)+p.getY(y))/2>.70&&(p.getY(x)+p.getY(y))/2<1.35)armStretch=Math.max(armStretch,a.distanceTo(b)/length);if(a.distanceTo(b)/length>stretch){stretch=a.distanceTo(b)/length;worstWalk={x,y,sourceA:[p.getX(x),p.getY(x),p.getZ(x)],sourceB:[p.getX(y),p.getY(y),p.getZ(y)]};}}}
 }
 const target=new THREE.Vector3(.22,1.10,.25);
 for(let i=0;i<24;i++){actor.position.z=i*.025;model.pose({height:model.standingHeight,walking:1,gait:i/24,time:5+i*.05,gripTarget:target,grip:1});actor.updateMatrixWorld(true);const wrist=actor.worldToLocal(model.names.handR.getWorldPosition(a));handError=Math.max(handError,wrist.distanceTo(target.clone().add(new THREE.Vector3(0,.014,-.078))));}
 model.setSeatedAt(0);const hands=[5,11].map(bone=>{const vertices=[];for(let i=0;i<p.count;i++)for(const get of ['getX','getY','getZ','getW'])if(ids[get](i)===bone&&weights[get](i)>.75){vertices.push(i);break;}return vertices;});
 let tableContactMin=Infinity,tableContactMax=-Infinity,seatedStretch=0,blink=0;const modes=new Set();
 for(let t=0;t<47;t+=.25){
  model.pose({height:.54,sitting:1,walking:0,time:100+t});actor.updateMatrixWorld(true);blink=Math.max(blink,model.eyes.closed);modes.add(model.animation.mode);
  for(const vertices of hands){let minY=Infinity;for(const v of vertices){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));minY=Math.min(minY,a.y);}tableContactMin=Math.min(tableContactMin,minY);tableContactMax=Math.max(tableContactMax,minY);}
  if(Number.isInteger(t))for(const [x,y,length]of edges){model.mesh.boneTransform(x,a.fromBufferAttribute(p,x));model.mesh.boneTransform(y,b.fromBufferAttribute(p,y));if(Math.abs((p.getX(x)+p.getX(y))/2)>.19&&(p.getY(x)+p.getY(y))/2>.70&&(p.getY(x)+p.getY(y))/2<1.35)seatedArmStretch=Math.max(seatedArmStretch,a.distanceTo(b)/length);if(a.distanceTo(b)/length>seatedStretch){seatedStretch=a.distanceTo(b)/length;worstSeated={x,y,sourceA:[p.getX(x),p.getY(x),p.getZ(x)],sourceB:[p.getX(y),p.getY(y),p.getZ(y)]};}}
 }
 const eyeCanvas=model.eyes.eyes[0].material.map.image,eyePixel=()=>Array.from(eyeCanvas.getContext('2d').getImageData(384,192,1,1).data);
 model.eyes.sample(0);const openPixel=eyePixel();model.eyes.sample(5.7-1.67+.095);const eyeClosure={closed:model.eyes.closed,openPixel,closedPixel:eyePixel()};
 const w=activeWorld,e=w.elena110,anchor=e.root.parent,blocked=[];
 for(let t=0;t<e.schedule.sitAt;t+=.05){const s=e.sequence.sample(t,e.seated),point=new THREE.Vector3(s.x,0,s.z).applyMatrix4(anchor.matrixWorld),r=.18;
  if(w.colliders.some(box=>point.x>box[0]-r&&point.x<box[2]+r&&point.z>box[1]-r&&point.z<box[3]+r&&(box.length<6||(1.69>box[4]+.02&&0<box[5]-.02))))blocked.push({time:t,x:s.x,z:s.z});
 }
 const worldPoint=e.root.getWorldPosition(a),room=w.roomAt(worldPoint.x,worldPoint.z,0);
 return {height:bounds.max.y-bounds.min.y,triangles:g.index.count/3,vertices:p.count,bones:model.mesh.skeleton.bones.length,metadata:model.root.userData,weightError,finite,stretch,seatedStretch,armStretch,seatedArmStretch,worstWalk,worstSeated,plantError,minFoot,maxFoot,handError,tableContactMin,tableContactMax,blink,modes:[...modes],eyeClosure,routeBlocked:blocked,room,chair:e.chair.name};
}
