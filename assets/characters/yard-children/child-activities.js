// Activity targets use world metres. The imported, unrigged meshes have child-sized
// skeletons; no adult activity animation or root motion is applied to them.
function createYardActivities(world,ground,season){
 const root=new THREE.Group();root.name='yard-child-toys';world.scene.add(root);
 const clamp=THREE.MathUtils.clamp,mix=THREE.MathUtils.lerp,ease=t=>{t=clamp(t,0,1);return t*t*(3-2*t);};
 const vector=(x,y,z)=>new THREE.Vector3(x,y,z),material=color=>new THREE.MeshLambertMaterial({color});
 function mesh(geo,color,name){const object=new THREE.Mesh(geo,material(color));object.name=name;object.visible=false;root.add(object);return object;}
 const ball=mesh(new THREE.SphereGeometry(.14,20,14),0xf2eee0,'yard-football');
 const patches=new THREE.Group(),vertices=[],indices=[];
 for(let i=0;i<12;i++){
  const y=1-(i+.5)/6,r=Math.sqrt(1-y*y),theta=i*2.39996323,n=vector(Math.cos(theta)*r,y,Math.sin(theta)*r),u=vector(0,1,0).cross(n).normalize(),v=n.clone().cross(u),base=vertices.length/3;
  vertices.push(...n.clone().multiplyScalar(.141).toArray());for(let j=0;j<5;j++){const a=j*Math.PI*2/5;vertices.push(...n.clone().multiplyScalar(.137).addScaledVector(u,Math.cos(a)*.044).addScaledVector(v,Math.sin(a)*.044).toArray());}
  for(let j=0;j<5;j++)indices.push(base,base+1+j,base+1+(j+1)%5);
 }
 const patchGeo=new THREE.BufferGeometry();patchGeo.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));patchGeo.setIndex(indices);patchGeo.computeVertexNormals();patches.add(new THREE.Mesh(patchGeo,material(0x293339)));ball.add(patches);
 const snowball=mesh(new THREE.SphereGeometry(.105,14,10),0xeaf4fa,'yard-building-snowball'),chalk=mesh(new THREE.CylinderGeometry(.012,.012,.065,7),0x81cfe3,'yard-chalk');
 const chalkVertices=[],chalkColors=[],colors=[0xf5d76a,0xc598cc,0x8bd3de,0xe69c9d],drawX=-12.8,drawZ=6.45;
 function stroke(points,color){const c=new THREE.Color(color);for(let i=1;i<points.length;i++)for(const p of [points[i-1],points[i]]){const x=drawX+p[0],z=drawZ+p[1];chalkVertices.push(x,ground.sample(x,z).height+.009,z);chalkColors.push(c.r,c.g,c.b);}}
 for(let j=0;j<3;j++){const cx=(j-1)*.40,cz=j%2*.30;stroke(Array.from({length:33},(_,i)=>[cx+Math.cos(i*Math.PI/16)*.15,cz+Math.sin(i*Math.PI/16)*.15]),colors[j]);if(j===0)for(let a=0;a<8;a++){const t=a*Math.PI/4;stroke([[cx+Math.cos(t)*.19,cz+Math.sin(t)*.19],[cx+Math.cos(t)*.26,cz+Math.sin(t)*.26]],colors[0]);}else{stroke([[cx,cz+.17],[cx,cz+.48]],0x95c080);for(let a=0;a<5;a++){const t=a*Math.PI*2/5;stroke(Array.from({length:17},(_,i)=>[cx+Math.cos(t)*.14+Math.cos(i*Math.PI/8)*.08,cz+Math.sin(t)*.14+Math.sin(i*Math.PI/8)*.08]),colors[j]);}}}
 const drawingGeo=new THREE.BufferGeometry();drawingGeo.setAttribute('position',new THREE.Float32BufferAttribute(chalkVertices,3));drawingGeo.setAttribute('color',new THREE.Float32BufferAttribute(chalkColors,3));drawingGeo.setDrawRange(0,0);const drawing=new THREE.LineSegments(drawingGeo,new THREE.LineBasicMaterial({vertexColors:true,transparent:true,opacity:.83}));drawing.name='yard-chalk-drawing';root.add(drawing);
 const sand=world.playground.scenery.find(u=>u.id==='play-sandbox');
 function local(a,x,y,z){const c=Math.cos(a.root.rotation.y),s=Math.sin(a.root.rotation.y);return vector(a.root.position.x+c*x+s*z,a.root.position.y+y,a.root.position.z-s*x+c*z);}
 function feet(a,forward=0){return [1,-1].map(side=>local(a,side*.085,.064,forward));}
 function base(a,height,options={}){a.child.rawPose({height:height/a.child.scale,time:a.time,walking:0,...options});a.stepActive=false;}
 function swing(a,time,blend=1,stopping=false){
  const unit=a.swing,omega=Math.sqrt(9.81/unit.length),ramp=ease(time/3),amplitude=.26*ramp,theta=stopping?(a.stopTheta||0)*(1-ease(time/1.6)):Math.sin(time*omega)*amplitude;
  world.playground.drive(unit.id,a,theta,Math.cos(time*omega)*amplitude*omega);const sample=unit.sample(),seat=sample.seat;
  const front=seat.clone().add(vector(Math.sin(sample.yaw)*.38,0,Math.cos(sample.yaw)*.38));front.y=ground.sample(front.x,front.z).height;
  a.root.rotation.y=sample.yaw;a.root.position.copy(front).lerp(seat,blend);a.root.position.y=mix(front.y,seat.y+.105-a.child.hip,blend);
  base(a,a.child.hip,{sitting:blend,lean:theta*.12,headPitch:-.04});
  // The swing's chains are ordered in the equipment frame. The mirrored avatar
  // faces the other way, so pair them in its own frame to keep each hand on its side.
  a.root.updateWorldMatrix(true,false);const grips=sample.grips?.slice().sort((left,right)=>a.root.worldToLocal(right.center.clone()).x-a.root.worldToLocal(left.center.clone()).x);
  const handGrips=grips?.map((grip,index)=>{
   // Fixed distances along the moving chains keep the palms from sliding
   // when the seat tilts at the ends of its arc.
   const gripHeight=a.child.height*.415-index*.012;
   const along=gripHeight-grip.center.clone().sub(seat).dot(grip.axis);
   return {...grip,center:grip.center.clone().addScaledVector(grip.axis,along)};
  });
  let hands;
  if(handGrips&&a.child.chainHands)hands=yardChildHoldChains(a.child,handGrips,blend);
  else{hands=[1,-1].map(side=>local(a,side*.18,a.child.hip+.22,.18));yardChildTargets(a.child,{hands},ease(blend));}
  const targetFeet=[1,-1].map(side=>{const p=seat.clone().add(vector(Math.cos(sample.yaw)*side*.085+Math.sin(sample.yaw)*(.25+.035*Math.sin(time*omega)),mix(.064,seat.y-.18,blend)-seat.y,-Math.sin(sample.yaw)*side*.085+Math.cos(sample.yaw)*(.25+.035*Math.sin(time*omega))));return p;});
  if(blend<1){const planted=feet(a,.10);targetFeet.forEach((p,i)=>p.lerp(planted[i],1-blend));}
  yardChildTargets(a.child,{feet:targetFeet},ease(blend));a.targets={hands,feet:targetFeet};a.handGrips=handGrips;
 }
 function sandPlay(a,time,blend=1){
  a.root.rotation.y=0;const y=ground.sample(31.5,38.05).height;a.root.position.set(31.5,y,38.05);base(a,mix(a.child.hip,.24,blend),{sitting:.85*blend,lean:.60*blend,headPitch:.42*blend});
  const phase=time%7,push=phase<3.5?Math.sin(phase/3.5*Math.PI):Math.sin((phase-3.5)/3.5*Math.PI),hands=[local(a,.16,.22+.10*(phase<3.5?push:0),.29),local(a,-.15,.22+.10*(phase>=3.5?push:0),.30)];
  const targetFeet=feet(a,.10);yardChildTargets(a.child,{hands,feet:targetFeet},blend);a.targets={hands,feet:targetFeet};sand.build=clamp(time/100,0,1);sand.render();
 }
 function chalkPlay(a,time,blend=1){
  a.root.position.set(drawX,ground.sample(drawX,drawZ-.5).height,drawZ-.5);a.root.rotation.y=0;base(a,mix(a.child.hip,.18,blend),{sitting:.9*blend,lean:1.22*blend,headPitch:.76*blend});
  const phase=time%9,draw=phase<6.7,angle=time*1.7;const hands=[local(a,.15,.22,.10),local(a,-.13+Math.cos(angle)*.08,draw?.055:.24,draw?.29+Math.sin(angle)*.045:.18)],targetFeet=feet(a,.06);
  yardChildTargets(a.child,{hands,feet:targetFeet},blend);a.targets={hands,feet:targetFeet};chalk.visible=draw&&blend>.9;chalk.position.copy(hands[1]);chalk.rotation.set(.2,0,-.65);drawingGeo.setDrawRange(0,Math.floor(clamp(time/160,0,1)*chalkVertices.length/6)*2);
 }
 function ballPlay(a,time){
  const half=Math.floor(time/8),t=time%8,direction=half%2?-1:1,start=-19-direction*1.5,end=-19+direction*1.5,y=ground.sample(-19,34).height,k=ease((t-.65)/3.0),x=mix(start,end,k),chase=ease((t-1.2)/4.4),turn=ease((t-6)/2),facing=direction*Math.PI/2-direction*Math.PI*turn;
  const childX=mix(start-direction*.34,end-direction*.34,chase)+direction*.34*(1-Math.cos(turn*Math.PI)),childZ=34+Math.sin(turn*Math.PI)*.34;
  a.root.position.set(childX,ground.sample(childX,childZ).height,childZ);a.root.rotation.y=facing;
  const walking=t>1.2&&t<5.6||t>6;a.stepActive=walking;a.child.groundPose({height:a.child.model.standingHeight,time:a.time,gait:(half*3+chase*3+turn*.7)/a.child.stride,walking:walking?1:0,look:0},ground);
  if(t<1.3){const kick=Math.sin(clamp((t-.1)/1.1,0,1)*Math.PI),targetFeet=feet(a,0);targetFeet[1]=local(a,-.085,.064+.12*kick,.02+.32*kick);yardChildTargets(a.child,{feet:targetFeet},Math.sin(clamp(t/1.3,0,1)*Math.PI));a.targets={feet:targetFeet};}
  ball.visible=true;ball.position.set(x,y+.14+(k>0&&k<1?.12*Math.abs(Math.sin(k*Math.PI*3))*(1-k):0),34);ball.rotation.z=-direction*k*3/.14;
 }
 function snowPlay(a,time,progress,blend=1){
  const site=season.snowmanSite,phase=time%9,gather=phase<2.3?Math.sin(phase/2.3*Math.PI):0,carry=phase>=2.3&&phase<5,pat=phase>=5&&phase<7.3;
  a.root.position.set(site.x,ground.sample(site.x,site.z+.60).height,site.z+.60);a.root.rotation.y=Math.PI;
  const layer=progress<.32?.29:progress<.60?.62:progress<.80?.94:1.15,place=ease((phase-3)/2),work=carry?place:pat?1:phase>7.3?1-ease((phase-7.3)/1):0,crouch=Math.max(gather,(layer<.4?.75:layer<.8?.15:0)*work)*blend;
  base(a,mix(a.child.hip,.17,crouch),{sitting:crouch*.8,lean:.74*crouch+.24*blend,headPitch:.58*crouch});
  const handY=carry?mix(.60,layer,place):pat?layer+.025*Math.sin(time*8):mix(.65,.12,gather),forward=carry?mix(.22,.33,place):pat?.31:mix(.14,.28,gather),hands=[1,-1].map(side=>local(a,side*(carry?.08:.13),handY,forward)),targetFeet=feet(a,.025);
  yardChildTargets(a.child,{hands,feet:targetFeet},blend);a.targets={hands,feet:targetFeet};snowball.visible=carry&&progress<.995&&blend>.9;snowball.position.copy(hands[0]).lerp(hands[1],.5);snowball.position.y-=.015;
 }
 return {root,ball,snowball,chalk,drawing,sand,local,feet,swing,sandPlay,chalkPlay,ballPlay,snowPlay,
  beginFrame(){ball.visible=snowball.visible=chalk.visible=false;},
  reset(){ball.visible=snowball.visible=chalk.visible=false;drawingGeo.setDrawRange(0,0);if(sand){sand.build=0;sand.render();}}
 };
}
