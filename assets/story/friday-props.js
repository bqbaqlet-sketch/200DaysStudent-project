// The three outdoor bins share one lid model. The hinge sits on the rear wall.
function hingeLid5(scene,x,z,w,d,lid,trim){
  const group=new THREE.Group();group.name='bin-lid-'+x;group.position.set(x,1.13,z-d);scene.add(group);
  const part=(dx,y,dz,b,h,l,material)=>{
    const node=new THREE.Mesh(new THREE.BoxGeometry(b,h,l),material);
    node.position.set(dx,y,dz);group.add(node);
  };
  part(0,0,d,2*w+.074,.065,2*d+.056,lid);
  part(0,.05,d,2*w-.034,.042,2*d-.034,lid);
  for(let i=-2;i<=2;i++)part(.155*i,.081,d,.022,.023,2*d-.15,trim);
  part(0,.05,d*2+.045,.68,.037,.057,trim);
}
function rubbishProps5(){
  let lid,bag,bucket;
  const part=(parent,shape,tint,x,y,z)=>{
    const obj=new THREE.Mesh(shape,new THREE.MeshStandardMaterial({color:tint,roughness:.72}));
    parent.add(obj);obj.position.set(x,y,z);return obj;
  };
  function showBucket(sink){
    if(bucket)return;
    bucket=new THREE.Group();sink.add(bucket);
    bucket.position.set(0,.025,.376);
    part(bucket,new THREE.CylinderGeometry(.192,.145,.388,28),0x677879,0,.194,0);
    part(bucket,new THREE.CylinderGeometry(.201,.195,.056,28),0x273d41,0,.378,0);
    part(bucket,new THREE.CylinderGeometry(.18,.18,.012,28),0x132326,0,.407,0);
    for(const [i,c] of [0xb77b4a,0xf8efe2,0x508579,0xefe3cf].entries()){
      const k=i*Math.PI*.5;
      const trash=part(bucket,new THREE.DodecahedronGeometry(.081),c,.084*Math.sin(k),.419,.078*Math.cos(k));
      trash.rotation.set(k,.38,k*.41);
    }
  }
  function release(obj){
    if(!obj)return;
    obj.parent?.remove(obj);obj.traverse(node=>{node.geometry?.dispose();node.material?.dispose();});
  }
  function removeBucket(){release(bucket);bucket=null;}
  function toss({scene,actors,guide},done){
    const world=activeWorld.scene;
    const before=C.position.clone(),ry=yaw,rx=pitch;
    const x=[58.37,59.76,61.15].sort((a,b)=>Math.abs(a-before.x)-Math.abs(b-before.x))[0];
    lid=world.getObjectByName('bin-lid-'+x);
    bag=new THREE.Group();world.add(bag);guide.hide();
    const shape=new THREE.LatheGeometry([[0,-.23],[.18,-.2],[.235,-.12],[.221,.047],[.14,.166],[.037,.23],[.047,.265],[.098,.326],[0,.326]]
      .map(a=>new THREE.Vector2(...a)),28);
    const p=shape.attributes.position;
    for(let i=0;i<p.count;i++){
      const ripple=1+.076*Math.sin(8*Math.atan2(p.getX(i),p.getZ(i))+p.getY(i)*3);
      p.setXYZ(i,p.getX(i)*ripple,p.getY(i),p.getZ(i)*ripple);
    }
    shape.computeVertexNormals();
    part(bag,shape,0x203b3f,0,0,0);
    part(bag,new THREE.TorusGeometry(.045,.011,8,18),0xb4c48a,0,.239,0).rotation.x=Math.PI/2;
    scene.sequence([scene.wait(1.85,(t,s)=>{
      const clamp=v=>Math.min(1,Math.max(0,v)),u=clamp((s-.52)/.78);
      lid.rotation.x=-1.73*characterEase(clamp(s/.47))*characterEase(clamp((1.85-s)/.52));
      bag.position.set(x+.37*(1-u),1.09+.4*characterEase(clamp(s/.52))+1.92*u-2.85*u*u,-23.12-1.05*u);
      bag.rotation.z=.11*Math.sin(s*6);bag.rotation.x=-.44*u;
      C.position.set(x+.51,1.93,-22.28);actors.lookAt(x,1.16,-24.06);
    })],()=>{
      lid.rotation.x=0;lid=null;release(bag);bag=null;
      C.position.copy(before);yaw=ry;pitch=rx;C.rotation.set(rx,ry,0);done();
    });
  }
  return {toss,showBucket,removeBucket,dispose(){removeBucket();release(bag);if(lid)lid.rotation.x=0;}};
}
