// The imported student rigs stop at the wrist. Keep their sleeves and skin
// weights, and fit the writing pose at the last joint only for this lesson.
function deskSleeves(source,joints,sides=['L','R']){
  const geometry=source.clone(),p=geometry.attributes.position;
  const bind=name=>new THREE.Vector3(...joints.find(j=>j[0]===name)[2]);
  const v=new THREE.Vector3();
  for(const side of sides){
    const wrist=bind('hand'+side),along=wrist.clone().sub(bind('elbow'+side)).normalize();
    for(let i=0;i<p.count;i++){
      v.fromBufferAttribute(p,i).sub(wrist);
      const d=v.dot(along);
      if(d<-.077||v.lengthSq()>.072)continue;
      // Blend the cuff into the wrist even on outfits offset from the bind pose.
      const k=THREE.MathUtils.smoothstep(d,-.077,.006);
      v.multiplyScalar(1-k).addScaledVector(along,k*Math.min(0,d)).add(wrist);
      p.setXYZ(i,v.x,v.y,v.z);
      for(const shape of geometry.morphAttributes.position||[])shape.setXYZ(i,v.x,v.y,v.z);
    }
  }
  return geometry;
}

function poseWritingArm(grip,side,arm,elbow,hand,inverse,bodyTurn){
  // Place the elbow behind the nib, within this student's half of the desk.
  // Work backwards from the wrist using the model's own forearm length.
  const {wrist}=grip,length=hand.position.length();
  const across=THREE.MathUtils.clamp(side*.214-wrist.x,-length*.68,length*.68);
  const height=.812+.018*THREE.MathUtils.smoothstep(wrist.z,.21,.39);
  const back=Math.sqrt(Math.max(0,length*length-across*across-(height-wrist.y)**2));
  const joint=new THREE.Vector3(wrist.x+across,height,wrist.z-back).applyMatrix4(inverse);
  const lower=wrist.clone().applyMatrix4(inverse).sub(joint),upper=joint.sub(arm.position);
  // Retarget the sleeve to the seated shoulder. show(false) restores the bind offset.
  elbow.position.copy(grip.bind).setLength(upper.length());
  arm.quaternion.setFromUnitVectors(grip.bind.clone().normalize(),upper.normalize());
  elbow.quaternion.setFromUnitVectors(hand.position.clone().normalize(),lower.normalize().applyQuaternion(arm.quaternion.clone().invert()));
  hand.quaternion.copy(arm.quaternion).multiply(elbow.quaternion).invert()
    .multiply(bodyTurn.clone().invert()).multiply(grip.orientation);
  shareWristTwist(elbow,hand);
}

function createWritingHands(){
  const V=THREE.Vector3,Q=THREE.Quaternion;
  // Coordinates in millimetres, relative to the nib. The thumb and index
  // meet across the barrel, the middle finger supports it from underneath.
  const wrist=new V(-101,38,-86);
  const axis=new V(-.43,.74,-.51).normalize();
  function surface(parts,origin){
    const vertices=[],faces=[],sides=12;
    for(const rings of parts){
      let lastNormal;
      const curve=new THREE.CatmullRomCurve3(rings.map(a=>new V(...a.slice(0,3))));
      const count=(rings.length-1)*2;
      for(let i=0;i<=count;i++){
        const t=i/count,at=curve.getPoint(t).sub(origin),forward=curve.getTangent(t);
        const a=rings[Math.floor(i/2)],b=rings[Math.ceil(i/2)];
        const width=(a[3]+b[3])/2,height=((a[4]??a[3])+(b[4]??b[3]))/2;
        const up=lastNormal||new V(0,1,0);
        const cross=up.clone().cross(forward).normalize();
        lastNormal=forward.clone().cross(cross);
        const row=vertices.length/3;
        for(let j=0;j<sides;j++){
          const r=j*2*Math.PI/sides;
          const v=at.clone().addScaledVector(cross,width*Math.cos(r)).addScaledVector(lastNormal,height*Math.sin(r));
          vertices.push(v.x*.001,v.y*.001,v.z*.001);
          if(i){
            const u=row+j,w=row+(j+1)%sides;
            faces.push(u-sides,w-sides,u,w-sides,w,u);
          }
        }
      }
    }
    const geometry=new THREE.BufferGeometry();
    geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));
    geometry.setIndex(faces);geometry.computeVertexNormals();
    return geometry;
  }
  const gripping=surface([
    [[-126,42,-113,0],[-118,41,-105,23,19],[-109,40,-95,28,21],[-98,38,-84,30,23],[-86,37,-72,34,26],
      [-74,37,-58,39,29],[-62,38,-43,39,30],[-56,39,-33,34,28],[-50,38,-26,26,21],[-46,36,-20,0]],
    [[-79,39,-70,10],[-64,41,-63,19],[-47,42,-54,16],[-30,38,-47,12],[-15,32,-36,11],[-9,29,-28,10],[-7,28,-22,7],[-7,28,-19,0]],
    [[-66,52,-45,10],[-53,60,-34,13],[-41,65,-23,11],[-30,61,-13,10],[-23,49,-11,9],[-20,37,-12,8],[-19,31,-13,5],[-19,29,-13,0]],
    [[-67,41,-40,11],[-53,46,-25,12],[-40,43,-10,10],[-30,31,-9,9],[-27,22,-17,9],[-22,19,-24,7],[-19,19,-28,0]],
    [[-74,31,-36,10],[-61,31,-20,11],[-47,26,-9,10],[-40,15,-14,9],[-39,11,-28,8],[-38,12,-39,6],[-38,12,-42,0]],
    [[-83,25,-40,8],[-73,17,-26,9],[-61,13,-18,8],[-54,10,-24,7],[-53,9,-36,7],[-54,11,-42,5],[-54,11,-45,0]]
  ],wrist);
  const open=surface([
    [[0,2,-33,0],[0,1,-23,24,18],[0,0,-12,28,19],[0,0,4,30,20],[0,-2,26,38,22],
      [0,-5,49,42,20],[0,-8,67,41,16],[0,-10,78,37,11],[0,-10,85,0]],
    [[-19,-4,11,11],[-30,-4,31,16],[-41,-9,48,12],[-55,-15,64,10],[-60,-19,79,9],[-62,-20,85,6],[-62,-20,88,0]],
    ...[146,154,145,124].map((z,i)=>{
      const x=20*i-30,splay=(i-1.5)*5;
      return [[x,-9,63,10],[x,-10,77,11],[x+splay*.45,-11,99,9],
        [x+splay*.85,-15,z-19,8],[x+splay,-20,z-8,7.7],[x+splay,-21,z-3,6],[x+splay,-21,z,0]];
    })
  ],new V());
  const contact=wrist.clone().multiplyScalar(.001);
  const used=[];
  const skinCache=new Map();
  function skin(model,joints){
    // Sample the character's own hand texture. Some rigs use a separate
    // uniform mesh, so read its UVs from the same mesh as the positions.
    const mesh=model===playerAvatar.model?playerAvatar.uniformMesh||model.mesh:model.mesh;
    const {uv,position}=mesh.geometry.attributes,map=mesh.material.map;
    const colours=[];
    if(map?.image?.width&&uv){
      const ctx=document.createElement('canvas').getContext('2d');
      const point=new V(),hand=new V(...joints.find(j=>j[0]==='handL')[2]);
      const along=hand.clone().sub(new V(...joints.find(j=>j[0]==='elbowL')[2])).normalize();
      for(let i=0;i<position.count&&colours.length<50;i++){
        point.fromBufferAttribute(position,i).sub(hand);
        if(point.lengthSq()>.032||point.dot(along)<.046)continue;
        const s=uv.normalized?65535:1;
        ctx.drawImage(map.image,map.image.width*uv.getX(i)/s,map.image.height*uv.getY(i)/s,2,2,colours.length,0,1,1);
        colours.push(i);
      }
      if(colours.length){
        const pixels=ctx.getImageData(0,0,colours.length,1).data;
        const valid=colours.map((_,i)=>pixels.slice(i*4,i*4+3)).filter(([r,g,b])=>r>85&&r>g&&g>=b);
        valid.sort((a,b)=>a[0]-b[0]);
        const tone=valid[Math.floor(valid.length*.6)];
        if(tone)return (tone[0]<<16)+(tone[1]<<8)+tone[2];
      }
    }
    return model===playerAvatar.model?0xe1bda8:0xd5a485;
  }
  function fit(model,marker=null,nibLength=0){
    const player=model===playerAvatar.model;
    const {bones,boneInverses}=model.mesh.skeleton;
    const joints=bones.map((bone,i)=>[bone.name,i,new V().setFromMatrixPosition(boneInverses[i].clone().invert()).toArray()]);
    const sides=marker?['R']:['L','R'];
    const original=model.mesh.geometry,short=player?null:deskSleeves(original,joints,sides);
    function handMaterial(){
      const tint=skin(model,joints);
      if(!skinCache.has(tint))skinCache.set(tint,new THREE.MeshStandardMaterial({color:tint,roughness:.78,emissive:0x110d0a}));
      return skinCache.get(tint);
    }
    const material=handMaterial();
    const hands=sides.map((suffix,i)=>{
      const bone=model.names['hand'+suffix];
      const frame=handPalmFrame(suffix==='R'?1:-1,Math.atan2(bone.position.y,Math.abs(bone.position.x)));
      const palm=aimPalm(frame,marker?new V(-.75,0,.8):i?new V(-.14,-.06,1):new V(.64,-.07,.77),new V(0,1,0));
      const hand=new THREE.Mesh(i?open:gripping,material);
      hand.name=marker?'marker-grip':i?'page-hand':'pen-grip';
      if(marker)hand.scale.x=-1;
      hand.quaternion.copy(palm).invert();
      if(player){hand.layers.set(1);hand.layers.enable(2);}
      hand.visible=false;bone.add(hand);
      const elbow=model.names['elbow'+suffix];
      return {hand,palm,profile:'writing',wrist:new V(),orientation:new Q(),elbow,bind:elbow.position.clone()};
    });
    const image=model.mesh.material.map?.image;
    function matchSkin(){
      const ready=handMaterial();
      for(const {hand} of hands)hand.material=ready;
    }
    if(image&&!image.width)image.addEventListener?.('load',matchSkin,{once:true});
    function show(visible){
      if(!player)model.mesh.geometry=visible?short:original;
      for(const {hand,elbow,bind} of hands){
        hand.visible=visible;
        if(!visible)elbow.position.copy(bind);
      }
    }
    function write(point,tilt,lift,shift){
      show(true);
      const [grip,page]=hands;
      grip.orientation.setFromAxisAngle(new V(0,1,0),tilt);
      grip.wrist.copy(contact).applyQuaternion(grip.orientation).add(point);
      grip.orientation.multiply(grip.palm);
      // The supporting palm rests on the outside margin, away from the nib.
      page.wrist.set(.177+shift,.808,.279+lift);
      page.orientation.copy(page.palm);
      return hands;
    }
    used.push(()=>{
      image?.removeEventListener?.('load',matchSkin);
      show(false);
      for(const {hand} of hands)hand.parent?.remove(hand);
      short?.dispose();
    });
    if(marker){
      // Mirror the pinch for the teacher's other hand and keep the nib fixed
      // to the same point between the fingers throughout the board stroke.
      const {palm,hand}=hands[0],offset=contact.clone().multiply(new V(-1,1,1));
      const back=axis.clone().multiply(new V(-1,1,1)).applyQuaternion(hand.quaternion);
      const nib=offset.clone().negate().applyQuaternion(hand.quaternion);
      const home=marker.position.clone(),rotation=marker.quaternion.clone();
      const gripTurn=new Q().setFromUnitVectors(new V(0,1,0),back);
      function hold(){
        show(true);
        marker.position.copy(nib).addScaledVector(back,nibLength);
        marker.quaternion.copy(gripTurn);
      }
      return {hold,release(){
        show(false);marker.position.copy(home);marker.quaternion.copy(rotation);
      },target(local){
        hold();
        const direction=new V(0,THREE.MathUtils.clamp(local.y-1.31,-.28,.7),.31).normalize();
        const turn=new Q().setFromUnitVectors(offset.clone().normalize().negate(),direction);
        const point=offset.clone().applyQuaternion(turn).add(local);
        return {...point,rotation:turn.multiply(palm),flex:0};
      }};
    }
    return {show,write};
  }
  function dispose(){
    for(const release of used)release();
    for(const m of skinCache.values())m.dispose();
    gripping.dispose();open.dispose();
  }
  // A close-up of the register looks straight down from above the nib.
  // Use the same wrist-to-tip frame as the classroom writing animation.
  function registerHand(material){
    const nib=new THREE.Group(),hand=new THREE.Mesh(gripping,material);
    hand.position.copy(contact);nib.add(hand);
    const pen=new THREE.Mesh(new THREE.CylinderGeometry(.005,.003,.155,10),
      new THREE.MeshStandardMaterial({color:0x244389}));
    pen.position.copy(axis).multiplyScalar(.0775);
    pen.quaternion.setFromUnitVectors(new V(0,1,0),axis);nib.add(pen);
    used.push(()=>{pen.geometry.dispose();pen.material.dispose();});
    return nib;
  }
  return {axis,fit,dispose,registerHand};
}
