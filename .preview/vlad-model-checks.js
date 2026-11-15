function runVladModelChecks(){
  const model=buildVladModel(),actor=model.root,g=model.mesh.geometry,p=g.attributes.position,weights=g.attributes.skinWeight,bounds=new THREE.Box3(),point=new THREE.Vector3();
  let weightError=0;for(let i=0;i<p.count;i++){bounds.expandByPoint(point.fromBufferAttribute(p,i));weightError=Math.max(weightError,Math.abs(weights.getX(i)+weights.getY(i)+weights.getZ(i)+weights.getW(i)-1));}
  const height=bounds.max.y-bounds.min.y;
  const edges=[],seen=new Set();
  for(let i=0;i<g.index.count;i+=3)for(let j=0;j<3;j++){
   const a=g.index.getX(i+j),b=g.index.getX(i+(j+1)%3),x=Math.abs((p.getX(a)+p.getX(b))/2),y=(p.getY(a)+p.getY(b))/2;
   if(x<.20||y<.80||y>1.50)continue;const key=Math.min(a,b)+':'+Math.max(a,b);if(seen.has(key))continue;seen.add(key);
   const length=new THREE.Vector3().fromBufferAttribute(p,a).distanceTo(new THREE.Vector3().fromBufferAttribute(p,b));if(length>.002)edges.push([a,b,length]);
  }
  actor.scale.set(1,1,1);actor.rotation.set(0,0,0);const stage=new THREE.Group();stage.add(actor);
  let finite=true,stretch=0,plantError=0,minFoot=Infinity,maxFoot=-Infinity,handError=0;
  const a=new THREE.Vector3(),b=new THREE.Vector3(),stancePrevious=[null,null];
  for(let i=0;i<160;i++){
   const time=i*.025,distance=time*1.10;actor.position.z=distance;model.pose({height:model.standingHeight,walking:1,gait:distance/model.cycleLength,time});actor.updateMatrixWorld(true);
   for(const [j,side]of ['L','R'].entries()){const foot=model.names['foot'+side].getWorldPosition(a);minFoot=Math.min(minFoot,foot.y);maxFoot=Math.max(maxFoot,foot.y);const grounded=foot.y<.101;if(grounded&&stancePrevious[j])plantError=Math.max(plantError,foot.distanceTo(stancePrevious[j]));stancePrevious[j]=grounded?foot.clone():null;}
   if(i%10===0){for(let v=0;v<p.count;v++){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));finite&&=a.toArray().every(Number.isFinite);}for(const [v,u,len]of edges){model.mesh.boneTransform(v,a.fromBufferAttribute(p,v));model.mesh.boneTransform(u,b.fromBufferAttribute(p,u));stretch=Math.max(stretch,a.distanceTo(b)/len);}}
  }
  const target=new THREE.Vector3(.22,1.10,.25);
  for(let i=0;i<24;i++){actor.position.z=i*.025;model.pose({height:model.standingHeight,walking:1,gait:i/24,time:5+i*.05,gripTarget:target,grip:1});actor.updateMatrixWorld(true);const wrist=actor.worldToLocal(model.names.handR.getWorldPosition(a)),expected=target.clone().add(new THREE.Vector3(0,.014,-.078));handError=Math.max(handError,wrist.distanceTo(expected));}
  const vertex=(i,target)=>{const source=new THREE.Vector3().fromBufferAttribute(p,i).lerp(new THREE.Vector3().fromBufferAttribute(g.morphAttributes.position[0],i),model.mesh.morphTargetInfluences[0]).applyMatrix4(model.mesh.bindMatrix);target.set(0,0,0);for(const get of ['getX','getY','getZ','getW'])if(weights[get](i))target.addScaledVector(source.clone().applyMatrix4(new THREE.Matrix4().multiplyMatrices(model.mesh.skeleton.bones[g.attributes.skinIndex[get](i)].matrixWorld,model.mesh.skeleton.boneInverses[g.attributes.skinIndex[get](i)])),weights[get](i));return target.applyMatrix4(model.mesh.bindMatrixInverse);};
  // Check actual deformed fingertips through the whole seated idle cycle.
  model.setSeatedAt(0);const handIndices=g.attributes.skinIndex,handVertices=[5,11].map(bone=>{
   const vertices=[];for(let i=0;i<p.count;i++)if(p.getY(i)<1.05)for(const get of ['getX','getY','getZ','getW'])if(handIndices[get](i)===bone&&weights[get](i)>.5){vertices.push(i);break;}return vertices;
  });let tableContactMin=Infinity,tableContactMax=-Infinity,seatedStretch=0;
  for(let t=0;t<=42;t++){
   model.pose({height:.535,sitting:1,walking:0,time:100+t});actor.updateMatrixWorld(true);
   for(const vertices of handVertices){let minY=Infinity;for(const v of vertices){vertex(v,a);minY=Math.min(minY,a.y);}tableContactMin=Math.min(tableContactMin,minY);tableContactMax=Math.max(tableContactMax,minY);}for(const [v,u,len]of edges)if(Math.abs(p.getX(v))>.46&&Math.abs(p.getX(u))>.46){vertex(v,a);vertex(u,b);seatedStretch=Math.max(seatedStretch,a.distanceTo(b)/len);}
  }
  model.pose({height:model.standingHeight,walking:1,gait:.2,time:0});const walkingHandRestored=model.mesh.morphTargetInfluences[0]===0;
  const eyeCanvas=model.eyes.eyes[0].material.map.image,eyePixel=()=>Array.from(eyeCanvas.getContext('2d').getImageData(384,192,1,1).data);
  model.eyes.sample(0);const openPixel=eyePixel();model.eyes.sample(5.25-1.83+.095);const eyeClosure={closed:model.eyes.closed,openPixel,closedPixel:eyePixel()};

 const w=activeWorld,s=w.vlad108,d=w.student108,seat=w.student108Seats.find(a=>a.id===VLAD.id),dima=w.student108Seats.find(a=>a.id==='student-108');
 const previousSeats=w.student108Seats.filter(a=>a.id!==VLAD.id).map(a=>({id:a.id,tableX:a.tableX,tableZ:a.tableZ,side:a.side}));
 const relative={name:s.name,tableX:seat.tableX,tableZ:seat.tableZ,side:seat.side,dima:[dima.tableX,dima.tableZ,dima.side],offset:s.root.position.clone().sub(d.root.position).toArray()};
 const pathBlocked=[];for(let t=0;t<s.schedule.enterAt;t+=.1){const state=s.sequence.sample(t,s.seated),point=s.root.parent.localToWorld(new THREE.Vector3(state.x,0,state.z)),r=.26;if(w.colliders.some(b=>point.x>b[0]-r&&point.x<b[2]+r&&point.z>b[1]-r&&point.z<b[3]+r&&(b.length<6||(1.84>b[4]+.02&&0<b[5]-.02))))pathBlocked.push(t);}
 return {height,triangles:g.index.count/3,vertices:p.count,bones:model.mesh.skeleton.bones.length,metadata:actor.userData,weightError,finite,stretch,motion:{plantError,minFoot,maxFoot,handError,tableContactMin,tableContactMax,seatedStretch,walkingHandRestored},eyeClosure,relative,previousSeats,pathBlocked};
}
