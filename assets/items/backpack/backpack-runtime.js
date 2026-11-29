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
 const root=createBackpackModel('equipped-pepe-backpack');root.position.set(0,-.11,-.20);root.rotation.y=Math.PI;
 root.traverse(object=>object.layers.set(1));playerAvatar.model.names.body.add(root);
 const refresh=()=>{root.visible=playerInventory.backpackEquipped;locations.apartment?.livingRoom?.backpack?.refresh();};
 addEventListener('game:inventory-change',refresh);refresh();window.playerBackpack=root;
}
