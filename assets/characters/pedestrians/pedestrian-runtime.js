const PEDESTRIAN_PROFILES={man:{motion:'natural',speed:1.22,stride:1.35},woman1:{motion:'female',speed:1.08,stride:1.22},woman2:{motion:'walk',speed:1.18,stride:1.18},grandpa:{motion:'grandpa',speed:.78,stride:2.34}};
const pedestrianResources=new Map(),pedestrianAssetsById=new Map(pedestrianAssets.map(asset=>[asset.id,asset]));
let pedestrianSharedShadow=null,pedestrianSerial=0;
function createPedestrianCharacter(id){
 const asset=pedestrianAssetsById.get(id),profile=PEDESTRIAN_PROFILES[id],clip=profile.motion==='natural'?studentWalkMotion:pedestrianMotions[profile.motion],cached=pedestrianResources.get(id);
 const data=cached?{...asset,...pedestrianRigStub,joints:asset.joints}:asset;
 const model=buildClassroomCharacter(data,'pedestrian-'+id+'-'+(++pedestrianSerial),asset.joints[0][2][1],profile.stride,undefined,{clip,bodySway:id==='grandpa'?.76:.85,armSwing:id==='grandpa'?.72:.83});
 if(cached){
  const material=model.mesh.material;model.mesh.geometry.dispose();for(const key of ['map','normalMap','roughnessMap','metalnessMap','emissiveMap'])if(material[key]&&!cached.textures.has(material[key])){material[key].image.onload=null;material[key].dispose();}material.dispose();model.mesh.geometry=cached.geometry;model.mesh.material=cached.material;
 }else{model.mesh.material.normalScale.set(.55,.55);pedestrianResources.set(id,{geometry:model.mesh.geometry,material:model.mesh.material,textures:new Set(['map','normalMap','roughnessMap','metalnessMap','emissiveMap'].map(k=>model.mesh.material[k]))});}
 model.root.userData={role:'Прохожий',model:id,walkSource:clip.sourceClip||clip.source};
 if(!pedestrianSharedShadow){const temporary=new THREE.Group();pedestrianSharedShadow=createClassroomCharacterShadow(temporary);temporary.remove(pedestrianSharedShadow);}
 const shadow=pedestrianSharedShadow.clone();shadow.position.y=.012;model.root.add(shadow);
 const geometry=model.mesh.geometry,positions=geometry.attributes.position;
 if(!geometry.userData.pedestrianSoles){
  const selected=new Set();
  for(const sign of [-1,1]){
   const candidates=[];for(let i=0;i<positions.count;i++)if(positions.getY(i)<.075&&positions.getX(i)*sign>0)candidates.push(i);
   for(const vertical of [.15,1,4,20])for(let angle=0;angle<8;angle++){let best=-Infinity,index=-1;const x=Math.cos(angle*Math.PI/4),z=Math.sin(angle*Math.PI/4);for(const i of candidates){const projection=positions.getX(i)*x+positions.getZ(i)*z-positions.getY(i)*vertical;if(projection>best){best=projection;index=i;}}if(index>=0)selected.add(index);}
   if(candidates.length)selected.add(candidates.reduce((a,b)=>positions.getY(a)<positions.getY(b)?a:b));
  }
  geometry.userData.pedestrianSoles=[...selected];
 }
 const pose=model.pose,point=new THREE.Vector3(),worldPoint=new THREE.Vector3();model.rawPose=pose;model.shadow=shadow;
 model.pose=function(state){
  model.root.position.y=0;pose(state);model.root.updateWorldMatrix(true,false);model.mesh.updateMatrixWorld(true);
  let lift=0;
  for(const i of geometry.userData.pedestrianSoles){
   model.mesh.boneTransform(i,point.fromBufferAttribute(positions,i));
   if(state.groundAt){worldPoint.copy(point).applyMatrix4(model.mesh.matrixWorld);lift=Math.max(lift,state.groundAt(worldPoint.x,worldPoint.z)+.008-worldPoint.y);}
   else lift=Math.max(lift,.008-point.y);
  }
  model.root.position.y=lift;shadow.position.y=.012-lift;model.root.userData.groundLift=lift;model.root.updateMatrixWorld(true);
 };
 model.pose({height:model.standingHeight,walking:0,time:0});return model;
}
