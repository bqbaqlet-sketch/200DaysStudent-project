let backpackGraphics=null;
function createBackpackModel(name='pepe-backpack'){
 if(!backpackGraphics){
  const asset=backpackAsset,bytes=Uint8Array.from(atob(asset.mesh),c=>c.charCodeAt(0));let offset=0;
  function read(Type,count){const value=new Type(bytes.buffer,offset,count);offset=Math.ceil((offset+value.byteLength)/4)*4;return value;}
  const geometry=new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(Float32Array.from(read(Int16Array,asset.vertices*3),v=>v/12000),3));
  geometry.setAttribute('normal',new THREE.BufferAttribute(read(Int8Array,asset.vertices*3),3,true));
  geometry.setAttribute('uv',new THREE.BufferAttribute(read(Uint16Array,asset.vertices*2),2,true));
  geometry.setIndex(new THREE.BufferAttribute(read(Uint16Array,asset.indexCount),1));geometry.computeBoundingBox();geometry.computeBoundingSphere();
  const image=document.createElement('img'),map=new THREE.Texture(image);map.flipY=false;map.anisotropy=4;image.onload=()=>map.needsUpdate=true;image.src=asset.color;
  backpackGraphics={geometry,material:new THREE.MeshStandardMaterial({map,roughness:.8,metalness:0,side:THREE.DoubleSide,emissive:0x141414,emissiveMap:map})};
 }
 const root=new THREE.Group();root.name=name;
 const mesh=new THREE.Mesh(backpackGraphics.geometry,backpackGraphics.material);mesh.name=name+'-mesh';root.add(mesh);return root;
}
function createApartmentBackpack(scene,livingRoot,colliders){
 scene.updateMatrixWorld(true);
 const television=scene.getObjectByName('apartment-television-screen'),position=television.getWorldPosition(new THREE.Vector3());
 position.y=1.98;position.z-=.14;livingRoot.worldToLocal(position);
 const root=createBackpackModel('home-pepe-backpack');root.position.copy(position);root.rotation.y=Math.PI;livingRoot.add(root);
 const shelf=new THREE.Mesh(new THREE.BoxGeometry(.65,.035,.49),new THREE.MeshStandardMaterial({color:0xa88662,roughness:.82}));
 shelf.name='backpack-shelf-above-tv';shelf.position.copy(position);shelf.position.y-=.0175;livingRoot.add(shelf);
 const supportMaterial=new THREE.MeshStandardMaterial({color:0x52615c,roughness:.65,metalness:.2});
 for(const x of [-.23,.23]){const support=new THREE.Mesh(new THREE.BoxGeometry(.025,.11,.20),supportMaterial);support.position.copy(position).add(new THREE.Vector3(x,-.08,.12));livingRoot.add(support);}
 const hitbox=new THREE.Mesh(new THREE.BoxGeometry(.51,.48,.43),new THREE.MeshBasicMaterial({transparent:true,opacity:0,depthWrite:false}));
 hitbox.name='home-backpack-hitbox';hitbox.position.set(0,.23,0);root.add(hitbox);
 function refresh(){root.visible=!playerInventory.backpackEquipped;}
 refresh();return {root,shelf,hitbox,refresh,position:root.position.clone()};
}
function installPlayerBackpack(){
 const root=createBackpackModel('equipped-pepe-backpack'),body=playerAvatar.model.names.body;
 // The GLB contains a second primitive, Shoulder_straps, fitted to a different torso.
 // Leave the shelf model intact. Only the carried bag gets fitted webbing.
 const shell=root.children[0];
 shell.geometry=shell.geometry.clone();
 shell.geometry.setDrawRange(0,backpackAsset.shellIndexCount??5058);
 const worn=new THREE.Group(),hanging=new THREE.Group();
 root.add(worn,hanging);
 const webbing=new THREE.MeshStandardMaterial({color:0x35452c,roughness:.91});
 function band(group,points,side,width){
  const curve=new THREE.CatmullRomCurve3(points.map(([x,y,z])=>new THREE.Vector3(side*x,y,z)));
  const geometry=new THREE.TubeGeometry(curve,32,1,8,false);
  const position=geometry.attributes.position;
  for(let row=0;row<=32;row++){
   const t=row/32,centre=curve.getPointAt(t),tangent=curve.getTangentAt(t);
   const normal=new THREE.Vector3(0,tangent.z,-tangent.y).normalize();
   const across=tangent.clone().cross(normal);
   if(group===worn){
    // Tilt the webbing down towards the outside seam of the jacket.
    const slope=.36*THREE.MathUtils.smoothstep(centre.y,.48,.55);
    across.applyAxisAngle(tangent,side*slope);
    normal.applyAxisAngle(tangent,side*slope);
   }
   for(let j=0;j<=8;j++){
    const angle=j*Math.PI/4;
    const v=centre.clone().addScaledVector(across,width*Math.cos(angle)).addScaledVector(normal,.006*Math.sin(angle));
    position.setXYZ(row*9+j,v.x,v.y,v.z);
   }
  }
  geometry.computeVertexNormals();
  const strip=new THREE.Mesh(geometry,webbing);
  strip.name='backpack-strap';group.add(strip);
 }
 for(const side of [-1,1]){
  band(worn,[[.106,.35,.042],[.124,.421,.013],[.132,.481,.002],
   [.137,.529,-.038],[.141,.554,-.093],[.145,.556,-.155],[.148,.539,-.205],
   [.15,.502,-.27],[.153,.448,-.321],[.161,.369,-.354],[.177,.29,-.366],
   [.197,.224,-.343],[.212,.179,-.257],[.211,.133,-.11],[.107,.106,.064]],side,.024);
  // The top rail is 87.1 cm from the floor. Loop over it, then return
  // behind the lower rail through the opening in the backrest.
  band(hanging,[[.104,.357,.03],[.104,.407,-.044],[.102,.442,-.078],
   [.102,.447,-.119],[.102,.427,-.142],[.106,.374,-.152],[.115,.335,-.146],
   [.127,.308,-.101],[.136,.244,-.086],[.144,.111,-.067],[.1,.105,.075]],side,.022);
 }
 function place(chair){
  const parent=chair||body;
  if(root.parent===parent)return;
  parent.add(root);
  worn.visible=!chair;hanging.visible=!!chair;
  if(chair){
   root.position.set(-.312,.433,0);root.rotation.set(0,-Math.PI/2,0);
   root.scale.set(.82,1,.84);
  }else{
   root.position.set(0,-.09,-.191);root.rotation.set(-.062,Math.PI,0,'YXZ');
   root.scale.set(.88,1,.86);
  }
  root.traverse(object=>object.layers.set(chair?0:1));
  root.updateWorldMatrix(true,true);
 }
 root.onChair=()=>root.parent?.name==='egor-108-chair';
 root.place=place;place(null);
 const refresh=()=>{root.visible=playerInventory.backpackEquipped;locations.apartment?.livingRoom?.backpack?.refresh();};
 addEventListener('game:inventory-change',refresh);refresh();window.playerBackpack=root;
}
