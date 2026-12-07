for(const asset of yardChildAssets){
 const id='yard-'+asset.id;pedestrianAssetsById.set(id,asset);PEDESTRIAN_PROFILES[id]={motion:'natural',speed:.96,stride:.95};
}
function createYardChild(id,anchor){
 const asset=yardChildAssets.find(a=>a.id===id),model=createPedestrianCharacter('yard-'+id),scale=asset.height/asset.referenceHeight;
 model.root.scale.set(-scale,scale,scale);model.root.userData={role:'Ребёнок',child:id};anchor.add(model.root);model.root.remove(model.shadow);anchor.add(model.shadow);model.shadow.scale.multiplyScalar(scale);
 const chainHands=id==='child1'?createYardChainHands(model.mesh.geometry,asset):null;
 return {model,scale,chainHands,height:asset.height,hip:model.standingHeight*scale,stride:model.cycleLength*scale,anchor,
  groundPose(state,ground){if(chainHands)model.mesh.geometry=chainHands.open;model.shadow.visible=true;model.pose({...state,groundAt:(x,z)=>ground.sample(x,z).height});model.shadow.position.y=.012;},
  rawPose(state){model.root.position.y=0;model.shadow.visible=false;model.rawPose(state);model.root.updateWorldMatrix(true,false);model.mesh.updateMatrixWorld(true);}
 };
}
function yardChildIK(child,type,side,target,weight=1,poleHint){
 if(weight<=0)return;const names=child.model.names,upper=names[(type==='arm'?'arm':'thigh')+side],lower=names[(type==='arm'?'elbow':'shin')+side],end=names[(type==='arm'?'hand':'foot')+side];
 child.model.root.updateWorldMatrix(true,false);child.model.mesh.updateMatrixWorld(true);
 const local=target.clone().applyMatrix4(upper.parent.matrixWorld.clone().invert()).sub(upper.position),a=lower.position.clone(),b=end.position.clone(),l1=a.length(),l2=b.length(),distance=THREE.MathUtils.clamp(local.length(),Math.abs(l1-l2)+.0002,l1+l2-.0002),direction=local.normalize(),sign=side==='L'?-1:1,pole=poleHint?.clone()||(type==='arm'?new THREE.Vector3(sign*.45,-1,-.2):new THREE.Vector3(sign*.04,.02,1));
 pole.addScaledVector(direction,-pole.dot(direction)).normalize();const along=(l1*l1+distance*distance-l2*l2)/(2*distance),elbow=direction.clone().multiplyScalar(along).addScaledVector(pole,Math.sqrt(Math.max(0,l1*l1-along*along))),tip=direction.clone().multiplyScalar(distance).sub(elbow);
 const qa=new THREE.Quaternion().setFromUnitVectors(a.normalize(),elbow.normalize()),qb=new THREE.Quaternion().setFromUnitVectors(b.normalize(),tip.normalize().applyQuaternion(qa.clone().invert()));upper.quaternion.slerp(qa,weight);lower.quaternion.slerp(qb,weight);
 const qe=type==='arm'?new THREE.Quaternion().setFromEuler(new THREE.Euler(.08,sign*.025,0)):qa.clone().multiply(qb).invert();end.quaternion.slerp(qe,weight);
 child.model.mesh.updateMatrixWorld(true);
}
function yardChildTargets(child,{hands,feet},weight=1){
 if(hands){yardChildIK(child,'arm','L',hands[0],weight);yardChildIK(child,'arm','R',hands[1],weight);}
 if(feet){yardChildIK(child,'leg','L',feet[0],weight);yardChildIK(child,'leg','R',feet[1],weight);}
}
function yardChildRoute(points){
 if(!points||points.length<2)return null;const distances=[0];for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z));const length=distances.at(-1);
 return {points,length,sample(distance){const at=THREE.MathUtils.clamp(distance,0,length);let lo=0,hi=distances.length-1;while(lo+1<hi){const mid=lo+hi>>1;if(distances[mid]<=at)lo=mid;else hi=mid;}const a=points[lo],b=points[hi],t=(at-distances[lo])/Math.max(.0001,distances[hi]-distances[lo]);return {x:THREE.MathUtils.lerp(a.x,b.x,t),y:THREE.MathUtils.lerp(a.y,b.y,t),z:THREE.MathUtils.lerp(a.z,b.z,t),yaw:Math.atan2(b.x-a.x,b.z-a.z)};}};
}
