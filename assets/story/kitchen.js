// All dimensions below are in metres, independent of the apartment floor scale.
function buildKitchenSink(scene,scale,counter){
  const V=THREE.Vector3;
  const root=new THREE.Group();
  root.name='kitchen-sink';root.scale.set(1/scale,1,1/scale);
  root.position.set(1.42,0,.36/scale);scene.add(root);
  const material=(color,shine=15)=>new THREE.MeshPhongMaterial({color,shininess:shine,specular:0x777777});
  const steel=material(0x9daeb3,82),rim=material(0xc3cfd1,94),graphite=material(0x263238,67);
  const ceramic=material(0xfbf9ef,44),blue=material(0x278492),soap=material(0x3cad89),yellow=material(0xffbd47);
  const water=new THREE.MeshBasicMaterial({color:0xbfeaff,transparent:true,opacity:.67,depthWrite:false});
  function mesh(group,geometry,mat,x,y,z){
    const item=new THREE.Mesh(geometry,mat);
    item.position.set(x,y,z);group.add(item);return item;
  }
  const box=(x,y,z,w,h,d,mat,parent=root)=>mesh(parent,new THREE.BoxGeometry(w,h,d),mat,x,y,z);
  const round=(x,y,z,r,h,mat,parent=root)=>mesh(parent,new THREE.CylinderGeometry(r,r,h,24),mat,x,y,z);
  function tube(points,r,mat){
    const path=new THREE.CatmullRomCurve3(points.map(p=>new V(...p)));
    return mesh(root,new THREE.TubeGeometry(path,32,r,10,false),mat,0,0,0);
  }
  // The cut-out runs through the stone, down to the drain.
  const left=(1.03-1.42)*scale,right=(2.02-1.42)*scale;
  box((left-.34)/2,.845,-.0175,-.34-left,.05,.51,counter);
  box((right+.34)/2,.845,-.0175,right-.34,.05,.51,counter);
  box(0,.845,-.21125,.68,.05,.1225,counter);
  box(0,.845,.21375,.68,.05,.0475,counter);
  box(0,.686,.02,.69,.016,.35,steel);
  for(const k of [-1,1]){
    box(k*.34,.781,.02,.012,.184,.35,steel);
    box(0,.781,.02+k*.17,.68,.184,.012,steel);
    box(k*.35,.873,.02,.03,.009,.386,rim);
    box(0,.873,.02+k*.18,.68,.009,.026,rim);
  }
  round(0,.696,0,.052,.006,graphite);round(0,.701,0,.037,.005,rim);
  for(let i=-2;i<=2;i++)box(.011*i,.704,0,.004,.001,.047,graphite);
  round(0,.882,-.208,.047,.027,steel);
  tube([[0,.89,-.208],[0,1.21,-.208],[0,1.29,-.174],[0,1.31,-.083],[0,1.28,-.014],[0,1.19,.015]],.019,graphite);
  round(0,1.185,.015,.022,.047,steel);
  round(.046,.93,-.208,.02,.05,graphite);
  box(.075,.951,-.207,.109,.014,.02,rim);
  round(-.437,.953,-.123,.048,.164,soap);
  round(-.437,.95,-.123,.0487,.081,ceramic);
  round(-.437,1.05,-.123,.025,.034,graphite);
  box(-.412,1.077,-.123,.086,.016,.023,graphite);
  const sponge=new THREE.Group();root.add(sponge);
  box(0,.003,0,.094,.03,.067,yellow,sponge);box(0,-.015,0,.094,.009,.067,soap,sponge);
  // Ribbed drainage mat and slotted rack.
  box(.627,.877,.014,.444,.013,.38,blue);
  for(let i=0;i<8;i++)box(.439+i*.053,.887,.01,.01,.008,.352,steel);
  for(let i=0;i<5;i++){
    const x=.49+i*.058;
    tube([[x,.893,.153],[x,.97,.125],[x,.974,-.121],[x,.893,-.15]],.004,rim);
  }
  const items=[];
  for(let i=0;i<4;i++){
    const item=new THREE.Group();root.add(item);items.push(item);
    if(i<2){
      const dish=mesh(item,new THREE.LatheGeometry([[0,0],[.074,0],[.103,.008],[.128,.024],[.132,.021],[.108,.002],[.075,-.007],[0,-.007]].map(p=>new THREE.Vector2(...p)),40),ceramic,0,0,0);
      dish.material.side=THREE.DoubleSide;
      mesh(item,new THREE.TorusGeometry(.125,.0026,6,48),blue,0,.023,0).rotation.x=Math.PI/2;
    }else{
      box(.015,0,0,.145,.006,.014,rim,item);
      mesh(item,new THREE.SphereGeometry(.024,16,12),steel,-.079,0,0).scale.set(1.4,.34,1);
    }
  }
  const flow=round(0,0,.015,.008,1,water);
  const foam=new THREE.Group();root.add(foam);
  const bead=new THREE.SphereGeometry(.008,7,5);
  for(let i=0;i<25;i++)mesh(foam,bead,i%3?water:ceramic,0,0,0);
  function reset(){
    flow.visible=foam.visible=false;
    sponge.position.set(-.446,.895,.104);sponge.rotation.set(0,.13,0);
    for(const item of items)item.visible=false;
  }
  reset();
  function scrub(seconds){
    const index=Math.min(3,Math.floor(seconds/2.9)),part=Math.min(1,seconds/2.9-index);
    const plate=index<2,rinse=characterEase((part-.55)/.26),lift=characterEase(part/.16);
    const place=characterEase((part-.81)/.19);
    items.forEach((item,i)=>{
      item.visible=true;
      const at=i===index;
      const up=i<index?1:at?place:0;
      const raised=i<index?1:at?lift:0;
      const reach=i<2?.519+.058*i:.757+(i-2)*.034;
      item.position.set(THREE.MathUtils.lerp(-.15+i*.071,-.042,raised)+up*(reach+.042),
        .716+i*.018+raised*(.957-.716-i*.018)+up*(i<2?.056:-.049)+.08*Math.sin(Math.PI*up),.098-.075*up);
      item.rotation.set(.18*raised*(1-up),i<2?0:up*Math.PI/2,i<2?.12*raised-1.48*up:0);
    });
    const item=items[index];
    const a=seconds*10;
    sponge.position.set(-.045+.046*Math.sin(a)-.142*rinse,.996+.009*Math.cos(a),.097+.041*Math.cos(a));
    sponge.rotation.set(.19,.22*Math.sin(a),.11);
    flow.visible=foam.visible=part>.06&&part<.91;
    const level=.776+.181*lift*(1-place);
    flow.scale.y=1.16-level;flow.position.y=(1.16+level)/2;
    foam.children.forEach((drop,i)=>{
      const t=(seconds*3.6+i*.24)%1;
      drop.position.set(.083*Math.cos(i*7.3)*t,level+.06*Math.sin(t*Math.PI),.015+.081*Math.sin(i*7.3)*t);
      drop.scale.setScalar(.35+.64*(1-t));
    });
    // In root space the mother faces -Z. Her left hand supports the rim, her right hand scrubs.
    return {left:item.position.clone().add(new V(plate?.105:.073,0,.016)),right:sponge.position.clone()};
  }
  return {root,scrub,reset,items,flow};
}

function sinkSound(){
  let node=null;
  function stop(){if(node){node.stop();node.disconnect();node=null;}}
  function play(duration=.8,gain=.038){
    stop();
    const audio=window.gameAudio,c=audio?.context;
    if(!c?.createBufferSource||c.state!=='running'||audio.debug.muted)return;
    const sr=c.sampleRate,buffer=c.createBuffer(1,Math.ceil(sr*duration),sr),x=buffer.getChannelData(0);
    let low=0;
    for(let i=0;i<x.length;i++){
      const t=i/sr;
      low=low*.84+.16*(2*Math.random()-1);
      x[i]=gain*audio.debug.volumes.sfx*(3*low+.22*(Math.random()-.5))*
        Math.min(1,t*18,(duration-t)*7)*(.83+.12*Math.sin(t*17)+.05*Math.sin(t*39));
    }
    node=c.createBufferSource();node.buffer=buffer;node.connect(c.destination);node.start();
  }
  return {play,stop};
}

function createKitchenScene(actors){
  let mother=null,sink=null,base=null,stern=null;
  const running=sinkSound();
  // Lower the inner brows and pull down the corners of the mouth on the original textured mesh.
  function frown(){
    const geo=base.clone(),p=geo.attributes.position;
    const eyes=apartmentMomEyeProfile.centers;
    const mid=eyes[0].map((v,i)=>(v+eyes[1][i])*.5);
    for(let i=0;i<p.count;i++){
      const x=Math.abs(p.getX(i)-mid[0]),y=p.getY(i)-mid[1],z=p.getZ(i)-mid[2];
      if(x>.069||y>.053||y<-.097||z<-.023)continue;
      const brow=Math.exp(-(((y-.021)/.013)**2+((x-.021)/.023)**2));
      const mouth=Math.exp(-(((y+.064)/.014)**2+((x-.026)/.012)**2));
      p.setY(i,p.getY(i)+brow*(x-.043)*.27-.006*mouth);
    }
    p.needsUpdate=true;
    return geo;
  }
  function table(){
    mother=activeWorld.mom;sink=activeWorld.kitchenSink;
    const {model,props}=mother;
    base=model.mesh.geometry;
    props.spoon.visible=false;
    const seat=mother.stations.eat.seat;
    model.root.position.set(seat.x,0,seat.z);
    model.root.rotation.set(0,seat.yaw,0);
    C.position.set(3.71,1.342,2.42);feetY=0;
  }
  function talk(s,anger,listening=false){
    const {model,eyes}=mother;
    if(anger>.26&&!stern)stern=frown();
    model.mesh.geometry=anger>.26?stern:base;
    const breath=Math.sin(s*2.12);
    model.pose({sitting:1,time:s,height:.593,lean:.026+.05*anger+.01*breath,
      headPitch:.033+.09*anger+(listening?.008:.034)*Math.sin(s*3.52),
      torsoTurn:.19,look:.396+.044*Math.sin(s*1.3)+anger*.064*Math.sin(5.3*s),
      handTargets:[{x:-.145,y:.806,z:.297,flex:.08},
        {x:.163,y:.805+(listening?0:.074*Math.max(0,breath)),z:.34,flex:.05}]});
    eyes.sample(s);
    actors.lookAtHead(model);pitch-=.082;
  }
  function approach(t){
    const {model,props}=mother;
    model.mesh.geometry=base;
    props.meal.visible=false;activeWorld.dining.plate.visible=false;
    actors.walk(model,[[2.7925,2.39],[2.65,1.76],[2.201,1.25],[2.201,.939]],t,t*2.48,[2.201,.25]);
    C.position.set(3.72,1.53,2.57);
    actors.lookAtHead(model);pitch-=.17;
  }
  function scrub(s){
    if(s===0)running.play(11.6);
    const {model,eyes}=mother;
    const {left,right}=sink.scrub(s);
    function grip(point,side){
      const forward=new THREE.Vector3(-side*.14,-.37,1);
      const q=aimPalm(handPalmFrame(side,-.524),forward,new THREE.Vector3(0,side===1?1:-1,0));
      const wrist=model.root.worldToLocal(sink.root.localToWorld(point)).addScaledVector(forward.normalize(),-.077);
      wrist.y+=side===1?.022:-.013;
      return {x:wrist.x,y:wrist.y,z:wrist.z,rotation:q,flex:0};
    }
    model.pose({time:s,lean:.22+.019*Math.sin(s*5),headPitch:.59,look:.09*Math.sin(s*2),
      handTargets:[grip(left,-1),grip(right,1)]});
    eyes.sample(s);
    if(s<3.1||s>9.4){
      C.position.set(3.56,1.53,1.57);
      actors.lookAt(2.22,1.18,.66);
    }else{
      C.position.set(2.83,1.372,.788);
      actors.lookAt(2.22,.955,.39);
    }
  }
  function clear(){
    running.stop();sink?.reset();
    if(mother&&base)mother.model.mesh.geometry=base;
    stern?.dispose();mother=sink=base=stern=null;
  }
  function placePlayer(){
    C.position.set(2.201,1.7,1.14);feetY=0;
    actors.lookAt(2.201,.906,.35);
  }
  return {table,talk,approach,scrub,placePlayer,clear,suspend:running.stop};
}
