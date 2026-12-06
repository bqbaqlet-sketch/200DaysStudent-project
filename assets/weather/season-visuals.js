function createSeasonVisuals(world,id){
 if(!['college','home'].includes(id))return null;
 const root=new THREE.Group();root.name='seasonal-world';root.userData.weather=true;
 const refs=id==='college'?{ground:[m.grass,m.asph,m.field],grass:[m.grass,m.field],evergreen:[m.leaf],deciduous:[]}:world.seasonalMaterials;
 const ground=new Set(refs?.ground||[]),deciduous=new Set(refs?.deciduous||[]),evergreen=new Set(refs?.evergreen||[]);
 const originals=new Map(),materials=[],leaves=[],shelters=[],caps=[],point=new THREE.Vector3(),size=new THREE.Vector3(),box=new THREE.Box3(),matrix=new THREE.Matrix4(),local=new THREE.Matrix4(),dummy=new THREE.Object3D(),sampleColor=new THREE.Color(),support=createOutdoorSurfaceSampler(world,id);
 world.scene.updateMatrixWorld(true);const objects=[];world.scene.traverse(object=>{if(object.isMesh&&!object.isSkinnedMesh&&!object.userData.weather)objects.push(object);});
 function materialFor(original,kind){
  if(originals.has(original))return originals.get(original);
  const material=original.clone(),snow={value:0};
  if(kind==='ground'){
   material.onBeforeCompile=shader=>{
    shader.uniforms.seasonSnow=snow;shader.vertexShader='varying vec3 seasonWorld;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <worldpos_vertex>','#include <worldpos_vertex>\n vec4 seasonVertex=vec4(transformed,1.0);\n #ifdef USE_INSTANCING\n seasonVertex=instanceMatrix*seasonVertex;\n #endif\n seasonWorld=(modelMatrix*seasonVertex).xyz;');
    shader.fragmentShader='uniform float seasonSnow;\nvarying vec3 seasonWorld;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n float snowGrain=fract(sin(dot(floor(seasonWorld.xz*25.0),vec2(12.9898,78.233)))*43758.5453);\n diffuseColor.rgb=mix(diffuseColor.rgb,vec3(0.84,0.90,0.96)*(0.94+0.06*snowGrain),seasonSnow);');
   };
   material.customProgramCacheKey=()=> 'season-ground-v2';
  }
  materials.push({material,base:original.color.clone(),kind,snow,grassy:refs?.grass?.includes(original)});originals.set(original,material);return material;
 }
 for(const object of objects){
  const list=Array.isArray(object.material)?object.material:[object.material];
  let canopy=false;
  if(['SphereGeometry','IcosahedronGeometry','ConeGeometry'].includes(object.geometry?.type)){
   if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();matrix.copy(object.matrixWorld);
   if(object.isInstancedMesh&&object.count){object.getMatrixAt(0,local);matrix.multiply(local);}
   box.copy(object.geometry.boundingBox).applyMatrix4(matrix);box.getSize(size);canopy=size.y>.8&&box.max.y>2.6;
  }
  let isLeaf=false;
  const mapped=list.map(material=>{
   if(object.instanceColor)object.getColorAt(0,sampleColor);else sampleColor.copy(material.color||new THREE.Color());
   const vegetation=canopy&&material.color&&sampleColor.g>.18&&sampleColor.b<Math.max(sampleColor.r,sampleColor.g)*.9;
   const kind=ground.has(material)?'ground':deciduous.has(material)?'deciduous':evergreen.has(material)?'evergreen':vegetation?(object.geometry.type==='ConeGeometry'?'evergreen':'deciduous'):null;
   if(kind==='deciduous')isLeaf=true;
   return kind?materialFor(material,kind):material;
  });
  object.material=Array.isArray(object.material)?mapped:mapped[0];
  if(isLeaf||object.userData.seasonalFlowers)leaves.push({object,scale:object.scale.clone(),matrices:object.isInstancedMesh?object.instanceMatrix.array.slice():null,colors:object.instanceColor?.array.slice(),flower:!!object.userData.seasonalFlowers});
  if(!['BoxGeometry','PlaneGeometry'].includes(object.geometry?.type))continue;
  if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
  const instances=object.isInstancedMesh?object.count:1;let flatGround=0;
  for(let i=0;i<instances;i++){
   if(object.isInstancedMesh){object.getMatrixAt(i,local);matrix.multiplyMatrices(object.matrixWorld,local);}else matrix.copy(object.matrixWorld);
   box.copy(object.geometry.boundingBox).applyMatrix4(matrix);box.getSize(size);box.getCenter(point);
   if(size.x>.8&&size.z>.8&&size.y<.55&&box.max.y<.7&&box.min.y>-.4)flatGround++;
   if(size.x>1.2&&size.z>1.2&&size.y<.7&&box.max.y>2.4){
    shelters.push([box.min.x,box.min.z,box.max.x,box.max.z,box.max.y]);
    if(caps.length<140)caps.push({x:point.x,z:point.z,y:box.max.y+.016,w:size.x,d:size.z});
   }
   // Individually drawn pavement planes have their own textured material.
   if(!object.isInstancedMesh&&object.geometry.type==='PlaneGeometry'&&size.y<.02&&box.max.y<.7&&size.x>.8&&size.z>.8&&!originals.has(list[0]))object.material=materialFor(list[0],'ground');
  }
  if(flatGround===instances&&!isLeaf&&!list.some(material=>ground.has(material)||evergreen.has(material))){const changed=list.map(material=>materialFor(material,'ground'));object.material=Array.isArray(object.material)?changed:changed[0];}
 }
 const snowMaterial=new THREE.MeshLambertMaterial({color:0xe7f1f7,transparent:true,opacity:0,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-1});
 const roofSnow=new THREE.InstancedMesh(new THREE.PlaneGeometry(1,1),snowMaterial,caps.length);
 caps.forEach((cap,index)=>{dummy.position.set(cap.x,cap.y,cap.z);dummy.rotation.set(-Math.PI/2,0,0);dummy.scale.set(cap.w,cap.d,1);dummy.updateMatrix();roofSnow.setMatrixAt(index,dummy.matrix);});roofSnow.frustumCulled=false;root.add(roofSnow);
 function sheltered(x,z,y=1.7){return shelters.some(([a,b,c,d,top])=>x>a&&x<c&&z>b&&z<d&&y<top+.05);}
 function terrain(x,z){return support.sample(x,z).height;}
 function clearSite(x,z,margin=.55){
  if(!world.contains(x,z)||sheltered(x,z))return false;
  if(world.dynamicHit?.(x,z,0))return false;
  if(world.colliders.some(([a,b,c,d,low=0,top=3])=>top>.3&&low<1.6&&x>a-margin&&x<c+margin&&z>b-margin&&z<d+margin))return false;
  return terrain(x,z)<.5;
 }
 const sites=[];const bounds=id==='college'?[-34,-30,38,74]:[-60,2,61,73];
 for(let i=0;i<560&&sites.length<65;i++){
  const x=bounds[0]+seasonHash(i*173+(id==='college'?5:11))*(bounds[2]-bounds[0]),z=bounds[1]+seasonHash(i*37+61)*(bounds[3]-bounds[1]);
  if(clearSite(x,z))sites.push({x,z,y:terrain(x,z)});
 }
 // Stable footprints make visible water, contact sounds and slippery patches agree.
 const puddles=sites.slice(0,32).map((p,i)=>({...p,rx:.55+seasonHash(i+503)*1.3,rz:.4+seasonHash(i+607)*.8}));
 const ice=sites.slice(32,48).map((p,i)=>({...p,rx:.85+seasonHash(i+130)*.9,rz:.65+seasonHash(i+390)*.8}));
 const waterMaterial=new THREE.MeshPhongMaterial({color:0x688c9d,transparent:true,opacity:.5,shininess:145,specular:0xb9dfeb,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-2});
 const iceMaterial=new THREE.MeshPhongMaterial({color:0xa1d6df,transparent:true,opacity:.76,shininess:180,specular:0xf3ffff,depthWrite:false,polygonOffset:true,polygonOffsetFactor:-3});
 function patches(points,material,height,name){
  const vertices=[],indices=[],rings=6,sectors=32;
  for(const p of points){
   const base=vertices.length/3,levels=[];
   function vertex(x,z){const y=terrain(x,z);levels.push(y);vertices.push(x,y+height,z);}
   vertex(p.x,p.z);
   for(let ring=1;ring<=rings;ring++)for(let sector=0;sector<sectors;sector++){const angle=sector*Math.PI*2/sectors;vertex(p.x+Math.cos(angle)*p.rx*ring/rings,p.z+Math.sin(angle)*p.rz*ring/rings);}
   function triangle(a,b,c){
    if(Math.max(levels[a],levels[b],levels[c])-Math.min(levels[a],levels[b],levels[c])>=.035)return;
    const x=(vertices[(base+a)*3]+vertices[(base+b)*3]+vertices[(base+c)*3])/3,z=(vertices[(base+a)*3+2]+vertices[(base+b)*3+2]+vertices[(base+c)*3+2])/3;
    if(terrain(x,z)>(levels[a]+levels[b]+levels[c])/3+.003)return;
    indices.push(base+a,base+b,base+c);
   }
   for(let sector=0;sector<sectors;sector++)triangle(0,1+(sector+1)%sectors,1+sector);
   for(let ring=1;ring<rings;ring++)for(let sector=0;sector<sectors;sector++){
    const a=1+(ring-1)*sectors+sector,b=1+(ring-1)*sectors+(sector+1)%sectors,c=a+sectors,d=b+sectors;triangle(a,b,c);triangle(b,d,c);
   }
  }
  const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.setIndex(indices);geometry.computeVertexNormals();geometry.computeBoundingSphere();
  material.side=THREE.DoubleSide;material.polygonOffsetUnits=-2;
  const mesh=new THREE.Mesh(geometry,material);mesh.name=name;mesh.frustumCulled=false;mesh.renderOrder=name==='season-water'?2:3;root.add(mesh);return mesh;
 }
 const waterMesh=patches(puddles,waterMaterial,.009,'season-water'),iceMesh=patches(ice,iceMaterial,.014,'season-ice');
 // Each material/geometry is one instanced draw call for the seasonal props.
 const batches=new Map(),solids=[];
 const geometries={ball:new THREE.SphereGeometry(1,12,8),cone:new THREE.ConeGeometry(1,1,10),box:new THREE.BoxGeometry(1,1,1),cylinder:new THREE.CylinderGeometry(1,1,1,12)};
 const propMaterials={snow:new THREE.MeshLambertMaterial({color:0xeaf4fa}),dark:new THREE.MeshLambertMaterial({color:0x27313a}),orange:new THREE.MeshLambertMaterial({color:0xed8d35}),fir:new THREE.MeshLambertMaterial({color:0x234c3b}),trunk:new THREE.MeshLambertMaterial({color:0x655044}),red:new THREE.MeshLambertMaterial({color:0xb94244}),gold:new THREE.MeshPhongMaterial({color:0xe4b85b,emissive:0x6e4712,shininess:60}),light:new THREE.MeshBasicMaterial({color:0xffe5aa}),flower:new THREE.MeshLambertMaterial({color:0xe6a4b6}),stem:new THREE.MeshLambertMaterial({color:0x507b37}),leaf:new THREE.MeshLambertMaterial({color:0xb4803d})};
 let snowmanBuild=null;
 function part(geometry,material,x,y,z,sx,sy,sz,kind,index,rz=0,rx=0){
  const key=geometry+':'+material;if(!batches.has(key))batches.set(key,{geometry:geometries[geometry],material:propMaterials[material],parts:[]});
  const site=kind==='snowman'&&id==='home'&&index===0?propSites[0]:null;
  if(site){x=site.x+(x-site.x)*.78;y=site.y+(y-site.y)*.78;z=site.z+(z-site.z)*.78;sx*=.78;sy*=.78;sz*=.78;}
  dummy.position.set(x,y,z);dummy.rotation.set(rx,0,rz);dummy.scale.set(sx,sy,sz);dummy.updateMatrix();batches.get(key).parts.push({matrix:dummy.matrix.clone(),kind,index,layer:site?(geometry==='ball'&&material==='snow'?(sy>.30?0:sy>.20?1:2):3):-1});
 }
 const propSites=sites.filter(p=>getPlayerStepSurfaceBase(world,p.x,p.z,p.y)==='grass').slice(0,12);
 if(propSites.length<8)for(const p of sites.slice(48))if(!propSites.includes(p))propSites.push(p);
 if(id==='home'){const p=[[24,46],[17,46],[29,46],[22,48]].find(([x,z])=>clearSite(x,z,.8));if(p)propSites[0]={x:p[0],z:p[1],y:terrain(...p)};}
 propSites.slice(0,5).forEach((p,index)=>{
  part('ball','snow',p.x,p.y+.40,p.z,.42,.43,.42,'snowman',index);part('ball','snow',p.x,p.y+.94,p.z,.30,.32,.30,'snowman',index);part('ball','snow',p.x,p.y+1.36,p.z,.22,.23,.22,'snowman',index);
  for(const side of [-1,1])part('ball','dark',p.x+side*.075,p.y+1.41,p.z+.204,.025,.025,.025,'snowman',index);
  part('cone','orange',p.x,p.y+1.34,p.z+.25,.045,.20,.045,'snowman',index,0,Math.PI/2);
  part('cylinder','dark',p.x,p.y+1.6,p.z,.24,.05,.24,'snowman',index);part('cylinder','dark',p.x,p.y+1.72,p.z,.15,.20,.15,'snowman',index);
  part('cylinder','red',p.x,p.y+1.16,p.z,.25,.09,.25,'snowman',index);solids.push({...p,radius:.44,kind:'snowman',index});
 });
 propSites.slice(4,12).forEach((p,index)=>{
  part('cylinder','trunk',p.x,p.y+.35,p.z,.11,.7,.11,'holiday',index);
  for(let layer=0;layer<3;layer++)part('cone','fir',p.x,p.y+.95+layer*.58,p.z,.86-layer*.19,1.4,.86-layer*.19,'holiday',index);
  part('ball','gold',p.x,p.y+2.55,p.z,.12,.17,.12,'holiday',index);
  for(let j=0;j<12;j++){const angle=j*2.4,r=.65*(1-j/17);part('ball',j%2?'light':'red',p.x+Math.sin(angle)*r,p.y+.85+j*.105,p.z+Math.cos(angle)*r,.055,.055,.055,'holiday',index);}
  for(let j=0;j<2;j++){part('box',j?'gold':'red',p.x+.35+j*.3,p.y+.14,p.z+.25,.25,.28,.25,'holiday',index);part('box','light',p.x+.35+j*.3,p.y+.14,p.z+.25,.04,.29,.26,'holiday',index);}
  solids.push({...p,radius:.42,kind:'holiday',index});
 });
 sites.slice(0,40).forEach((p,index)=>{
  if(getPlayerStepSurfaceBase(world,p.x,p.z,p.y)!=='grass')return;
  for(let j=0;j<3;j++){const x=p.x+Math.sin(j*2.1)*.26,z=p.z+Math.cos(j*2.1)*.26;
   part('cylinder','stem',x,p.y+.13,z,.015,.26,.015,'flower',index);
   for(let petal=0;petal<5;petal++)part('ball','flower',x+Math.sin(petal*1.257)*.065,p.y+.29,z+Math.cos(petal*1.257)*.065,.055,.025,.055,'flower',index);
   part('ball','gold',x,p.y+.30,z,.028,.028,.028,'flower',index);
  }
 });
 // Leaf litter stays on lawns and paths rather than covering indoor floors.
 sites.slice(0,55).forEach((p,index)=>{for(let j=0;j<3;j++)part('ball','leaf',p.x+(j-1)*.17,p.y+.026,p.z+Math.sin(j)*.25,.10,.012,.055,'litter',index);});
 for(const batch of batches.values()){
  batch.mesh=new THREE.InstancedMesh(batch.geometry,batch.material,batch.parts.length);batch.mesh.frustumCulled=false;root.add(batch.mesh);
 }
 const count=sw<900?250:520,positions=new Float32Array(count*3),rainPositions=new Float32Array(count*6),flakes=new THREE.BufferGeometry(),rainGeometry=new THREE.BufferGeometry();
 flakes.setAttribute('position',new THREE.BufferAttribute(positions,3));rainGeometry.setAttribute('position',new THREE.BufferAttribute(rainPositions,3));
 const sprite=document.createElement('canvas');sprite.width=sprite.height=32;const ctx=sprite.getContext('2d'),gradient=ctx.createRadialGradient(16,16,0,16,16,15);gradient.addColorStop(0,'#fff');gradient.addColorStop(.25,'#fff');gradient.addColorStop(1,'rgba(255,255,255,0)');ctx.fillStyle=gradient;ctx.fillRect(0,0,32,32);
 const flakeMaterial=new THREE.PointsMaterial({color:0xedf6ff,size:.14,map:new THREE.CanvasTexture(sprite),transparent:true,opacity:.8,depthWrite:false});
 const snow=new THREE.Points(flakes,flakeMaterial),rain=new THREE.LineSegments(rainGeometry,new THREE.LineBasicMaterial({color:0xb5d1e1,transparent:true,opacity:.45,depthWrite:false}));snow.frustumCulled=rain.frustumCulled=false;root.add(snow,rain);
 const leafCount=36,leafPositions=new Float32Array(leafCount*3),leafGeometry=new THREE.BufferGeometry();leafGeometry.setAttribute('position',new THREE.BufferAttribute(leafPositions,3));
 const leafCanvas=document.createElement('canvas');leafCanvas.width=leafCanvas.height=32;const leafCtx=leafCanvas.getContext('2d');leafCtx.fillStyle='#e3b66d';leafCtx.beginPath();leafCtx.moveTo(16,1);leafCtx.bezierCurveTo(29,10,30,22,17,28);leafCtx.bezierCurveTo(2,25,3,11,16,1);leafCtx.fill();leafCtx.strokeStyle='#6d4927';leafCtx.lineWidth=1.2;leafCtx.beginPath();leafCtx.moveTo(14,31);leafCtx.lineTo(18,10);leafCtx.stroke();
 const fallingLeaves=new THREE.Points(leafGeometry,new THREE.PointsMaterial({color:0xdca35b,size:.20,map:new THREE.CanvasTexture(leafCanvas),transparent:true,opacity:.85,depthWrite:false}));fallingLeaves.frustumCulled=false;root.add(fallingLeaves);
 const fireflies=new THREE.Points(leafGeometry.clone(),new THREE.PointsMaterial({color:0xf9df80,size:.095,map:flakeMaterial.map,transparent:true,opacity:.8,depthWrite:false,blending:THREE.AdditiveBlending}));fireflies.frustumCulled=false;root.add(fireflies);
 world.scene.add(root);let lastKey='',seconds=0,state=null;
 function refresh(next){
  state=next;const key=[next.season,next.day,next.fraction.toFixed(2),next.type,next.snowCover.toFixed(2)].join(':');if(key===lastKey)return;lastKey=key;
  for(const entry of materials){
   const {material,base,kind}=entry;material.color.copy(base);
   if(kind==='ground'){entry.snow.value=next.snowCover;const green=next.season==='spring'?0x72a652:next.season==='summer'?0x628f42:0x8e8250;if(entry.grassy)material.color.lerp(new THREE.Color(green),.65);}
   if(kind==='evergreen')material.color.lerp(new THREE.Color(0xc2d4db),next.snowCover*.6);
   if(kind==='deciduous'){
    const color=next.season==='autumn'?new THREE.Color(next.progress<.55?0xd5ad49:0xa86536):new THREE.Color(next.season==='winter'?0x8b7863:0x56863f);
    material.color.lerp(color,next.season==='autumn'?Math.min(1,next.progress*1.9):.8);
   }
  }
  for(const entry of leaves){
   const factor=entry.flower?(next.season==='autumn'?Math.max(0,1-next.progress*1.5):next.flowers):Math.max(.1,Math.sqrt(next.foliage));
   if(entry.matrices){for(let i=0;i<entry.object.count;i++){matrix.fromArray(entry.matrices,i*16);matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);dummy.scale.multiplyScalar(factor);dummy.updateMatrix();entry.object.setMatrixAt(i,dummy.matrix);}entry.object.instanceMatrix.needsUpdate=true;}
   else entry.object.scale.copy(entry.scale).multiplyScalar(factor);
   if(entry.colors&&!entry.flower){
    entry.object.material.color.set(0xffffff);const tint=new THREE.Color(next.season==='autumn'?(next.progress<.55?0xd5ad49:0xa86536):next.season==='winter'?0x897662:0x5a8c40);
    for(let i=0;i<entry.object.count;i++){sampleColor.fromArray(entry.colors,i*3).lerp(tint,next.season==='autumn'?Math.min(1,next.progress*1.9):.9);entry.object.setColorAt(i,sampleColor);}entry.object.instanceColor.needsUpdate=true;
   }
  }
  roofSnow.visible=next.snowCover>.01;snowMaterial.opacity=next.snowCover;
  waterMesh.visible=next.puddles>0;waterMaterial.opacity=next.puddles*(next.ice>.01?.7:.52);waterMaterial.color.set(next.ice>.01?0xa1d6df:0x688c9d);
  iceMesh.visible=next.ice>.01;iceMaterial.opacity=next.ice*.68;
  for(const batch of batches.values()){
   batch.parts.forEach((part,index)=>{
    const controlled=part.layer>=0&&snowmanBuild!==null,ranges=[[0,.32],[.32,.60],[.60,.80],[.80,1]],range=ranges[part.layer];
    const visibility=controlled?(next.season==='winter'?Math.min(1,next.snowCover*3)*THREE.MathUtils.clamp((snowmanBuild-range[0])/(range[1]-range[0]),0,1):0):part.kind==='snowman'?Math.max(0,Math.min(1,next.snowmen*5-part.index)):part.kind==='holiday'?Math.max(0,Math.min(1,next.holiday*8-part.index)):part.kind==='flower'?next.flowers:next.season==='autumn'?Math.min(1,next.progress*1.5):0;
    matrix.copy(part.matrix);matrix.decompose(dummy.position,dummy.quaternion,dummy.scale);
    const origin=part.kind==='snowman'?propSites[part.index]:part.kind==='holiday'?propSites[part.index+4]:sites[part.index];
    if(origin){point.set(origin.x,origin.y,origin.z);if(controlled){point.y=part.layer===0?origin.y:part.layer===1?origin.y+.62*.78:part.layer===2?origin.y+1.13*.78:dummy.position.y;}dummy.position.sub(point).multiplyScalar(visibility).add(point);}
    dummy.scale.multiplyScalar(visibility);dummy.updateMatrix();batch.mesh.setMatrixAt(index,dummy.matrix);
   });batch.mesh.instanceMatrix.needsUpdate=true;
  }
 }
 function animate(dt,next){
  refresh(next);seconds+=dt;const underRoof=sheltered(C.position.x,C.position.z,C.position.y)||busTransit?.aboard;
  snow.visible=next.type==='snow';rain.visible=next.type==='rain';fallingLeaves.visible=next.season==='autumn'&&next.progress>.18;
  const night=next.fraction<.22||next.fraction>.83;fireflies.visible=next.season==='summer'&&night;
  for(let i=0;i<count;i++){
   const x=C.position.x+(seasonHash(i*7+71)-.5)*44+Math.sin(seconds*.3+i)*.4,z=C.position.z+(seasonHash(i*13+4)-.5)*44;
   let y=C.position.y+15-((seasonHash(i+111)*24+seconds*(next.type==='rain'?15:1.15))%22);
   if(sheltered(x,z,y)||underRoof&&Math.hypot(x-C.position.x,z-C.position.z)<2)y=-100;
   positions.set([x,y,z],i*3);rainPositions.set([x,y,z,x-.09,y-.55,z+.03],i*6);
  }
  flakes.attributes.position.needsUpdate=rainGeometry.attributes.position.needsUpdate=true;
  for(let i=0;i<leafCount;i++){const x=C.position.x+(seasonHash(i*11+30)-.5)*28+Math.sin(seconds+i)*.8,z=C.position.z+(seasonHash(i*29+43)-.5)*28,y=8-((i*.431+seconds*.55)%8);leafPositions.set([x,sheltered(x,z,y)?-100:y,z],i*3);}
  leafGeometry.attributes.position.needsUpdate=true;
  const fire=fireflies.geometry.attributes.position;for(let i=0;i<leafCount;i++)fire.setXYZ(i,C.position.x+(seasonHash(i*11+30)-.5)*25,.7+Math.sin(i+seconds*.7)*.4,C.position.z+(seasonHash(i*29+43)-.5)*25);fire.needsUpdate=true;
 }
 function surface(x,z,feet,base){
  if(!state||feet>.7||sheltered(x,z,feet+1.5))return base;
  const inPatch=patch=>Math.abs(feet-terrain(x,z))<.3&&((x-patch.x)/patch.rx)**2+((z-patch.z)/patch.rz)**2<1;
  if(state.ice>.01&&ice.some(inPatch))return 'ice';
  if(state.puddles>0&&puddles.some(inPatch))return state.ice>.01?'ice':'water';
  if(state.snowCover>.24)return 'snow';return base;
 }
 const originalHit=world.dynamicHit;world.dynamicHit=(x,z,feet=0)=>!!originalHit?.(x,z,feet)||!!state&&Math.abs(feet)<.5&&solids.some(p=>{
  const controlled=id==='home'&&p.kind==='snowman'&&p.index===0&&snowmanBuild!==null,amount=controlled?(state.season==='winter'?Math.min(1,state.snowCover*3,snowmanBuild/.32):0):Math.max(0,Math.min(1,(p.kind==='snowman'?state.snowmen*5:state.holiday*8)-p.index));return amount>.05&&Math.hypot(x-p.x,z-p.z)<p.radius*amount*(controlled?.78:1)+.23;
 });
 return {root,refresh,animate,surface,sheltered,puddles,ice,sites,materials,
  get snowmanSite(){return id==='home'?{...propSites[0],scale:.78}:null;},get snowmanBuild(){return snowmanBuild;},
  setSnowmanBuild(value){value=THREE.MathUtils.clamp(value,0,1);if(snowmanBuild!==null&&Math.abs(snowmanBuild-value)<.003)return;snowmanBuild=value;lastKey='';if(state)refresh(state);},
  get debug(){return {puddles:waterMesh.visible?puddles.length:0,ice:iceMesh.visible?ice.length:0,snowmen:Math.ceil((state?.snowmen||0)*5),holidayTrees:Math.ceil((state?.holiday||0)*8),rain:rain.visible,snow:snow.visible,flowers:state?.flowers||0,drawCalls:root.children.length,roofCaps:caps.length};}};
}
