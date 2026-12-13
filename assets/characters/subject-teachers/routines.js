const LYUBOV=Object.freeze({id:'lyubov-110',characterName:'Любовь',subject:'Математика',arrivalMinute:7*60+14,
 walkSpeed:1.12,stride:.95,aisleOffset:-.355,motion:'larisa',blinkPeriod:5.4,blinkPhase:1.15});
const POLINA=Object.freeze({id:'polina-110',characterName:'Полина',subject:'Английский язык',arrivalMinute:7*60+26,
 walkSpeed:1.23,stride:1.04,aisleOffset:-.355,motion:'irina',blinkPeriod:4.8,blinkPhase:2.6});

function buildMathNotebook(anchor,seatX){
 const book=new THREE.Group();book.name='lyubov-110-notebook';
 book.position.set(seatX,.769,2.597);anchor.add(book);
 const paper=document.createElement('canvas');paper.width=768;paper.height=512;
 const g=paper.getContext('2d');g.fillStyle='#fffcf2';g.fillRect(0,0,768,512);
 g.lineWidth=1;g.strokeStyle='#b5d4e3';g.beginPath();
 for(let i=0;i<768;i+=12){g.moveTo(i,0);g.lineTo(i,512);g.moveTo(0,i);g.lineTo(768,i);}
 g.stroke();g.fillStyle='#efb0af';g.fillRect(320,0,2,512);g.fillRect(704,0,2,512);
 g.fillStyle='#c9c2b8';g.fillRect(381,0,6,512);
 g.font='italic 28px Georgia';g.fillStyle='#264988';
 ['1 сентября','(a + b)² = a² + 2ab + b²','3x + 12 = 27','x = 5','2(x − 4) = 10','x = 9',
  'Уравнения','x² − 5x + 6 = 0','D = 25 − 24 = 1','x₁ = 2,  x₂ = 3'].forEach((s,i)=>g.fillText(s,34+384*Math.floor(i/6),65+(i%6)*72));
 g.fillStyle='#b63942';g.font='italic 42px Georgia';g.fillText('✓',275,285);g.fillText('✓',275,425);
 const cover=new THREE.Mesh(new THREE.BoxGeometry(.392,.009,.265),new THREE.MeshStandardMaterial({color:0x375157}));
 cover.position.y=.0045;book.add(cover);
 const page=new THREE.Mesh(new THREE.PlaneGeometry(.385,.258),new THREE.MeshStandardMaterial({map:new THREE.CanvasTexture(paper)}));
 page.position.y=.0095;page.rotation.set(-Math.PI/2,0,Math.PI);book.add(page);
 const pen=new THREE.Group();pen.position.set(.112,.014,.015);pen.rotation.x=-Math.PI/2;pen.name='lyubov-110-pen';book.add(pen);
 for(const [top,bottom,length,y,color] of [[.004,.0006,.015,.0075,0x555761],[.0048,.0048,.109,.0695,0xbb2431],[.005,.005,.017,.1325,0x781a24]]){
  const part=new THREE.Mesh(new THREE.CylinderGeometry(top,bottom,length,8),new THREE.MeshStandardMaterial({color}));
  part.position.y=y;pen.add(part);
 }
 return pen;
}

function staffActivity(t,from,to,ramp=.75){
 return characterEase(THREE.MathUtils.clamp(Math.min(t-from,to-t)/ramp,0,1));
}
function markExercises(t,attention,pen,weight){
 const cycle=t%38,aside=staffActivity(cycle,13,18),review=staffActivity(cycle,26,32);
 const write=staffActivity(cycle,0,12)+staffActivity(cycle,19,25)+staffActivity(cycle,32,38);
 const stroke=write*Math.sin(9*t),lift=write*Math.cos(18*t);
 const x=.112+.035*write*Math.sin(1.18*t)+.006*stroke,z=.015+.037*write*Math.sin(.54*t)+.006*lift;
 // The tip stays on the checked page, lifting with the wrist between strokes.
 pen.position.set(x,.014+weight*(.023*(1-write)+.003*lift),z);
 pen.rotation.set(-Math.PI/2+weight*(1.02+.05*stroke),0,-.36*weight);
 return {mode:aside>.1?'look-at-colleagues':write>.1?'mark-exercises':'review',
  lean:.12+.035*write-.07*aside,leanSide:-.033*write,look:attention-.105*write+.27*aside+.12*review,
  torsoTurn:-.05*write+.075*aside,headPitch:.40+.027*Math.sin(2.4*t)-.38*aside-.11*review,
  handTargets:[{x:-x-.103,y:pen.position.y+.812,z:.345+z,
    rotation:new THREE.Quaternion().setFromEuler(new THREE.Euler(.13,Math.PI/2,.41,'ZXY')),weight},
   {x:.148,y:.82,z:.341+.022*review,flex:.065,weight}]};
}
function workOnLaptop(t,attention,weight){
 const cycle=t%43,aside=staffActivity(cycle,18,23),read=staffActivity(cycle,6,11)+staffActivity(cycle,34,40);
 const trackpad=staffActivity(cycle,8,11)+staffActivity(cycle,31,35);
 const type=(1-aside)*(1-read)*(1-trackpad);
 const handTargets=[-1,1].map(sign=>{
  const tap=type*Math.max(0,Math.sin(t*(sign===1?9.7:11.2)+sign*1.8))**4;
  const point=sign<0?trackpad:0;
  return {x:sign*(.093+.016*type*Math.sin(3*t+sign)-.076*point),
   y:.837-.014*tap+.006*point,z:.338+.018*type*Math.cos(t*2.3+sign)-.096*point,
   flex:.072+.1*tap-.025*point,weight};
 });
 return {mode:aside>.1?'look-at-colleagues':trackpad>.1?'trackpad':read>.1?'read-screen':'typing',
  lean:.077+.035*read-.046*aside,leanSide:.009*Math.sin(.7*t),torsoTurn:-.062*aside,look:attention-.32*aside+.042*read*Math.sin(1.85*t),
  headPitch:.226+.07*type-.22*aside+.025*Math.sin(1.4*t),handTargets};
}

function buildSubjectTeacher110(anchor,chair,crossing,config,asset){
 const teacher={...config,role:'преподавательница',room:'110'};
 const model=applyFemaleMotion(buildClassroomCharacter(asset,teacher.id,asset.joints[0][2][1],teacher.stride),asset,teacher.motion);
 const {root,mesh,names,pose}=model;
 const pen=teacher.id===LYUBOV.id?buildMathNotebook(anchor,chair.position.x):null;
 mesh.material.normalScale.set(.24,.24);
 root.scale.x=1;root.updateMatrixWorld(true);
 const p=asset.eyes;
 const eyes=buildFittedCharacterEyes(model,p,{id:teacher.id,width:p.eyeWidth,upper:p.upper,lower:p.lower,
  irisRadius:p.irisRadius,pupilRadius:p.pupilRadius,centerOffset:.0003,blinkPhase:teacher.blinkPhase,
  blinkPeriod:teacher.blinkPeriod,naturalLids:true,fadeVertical:true,corneaBulge:.00065,catchlightScale:1.4,
  outerTilt:.0004,softMakeup:true,irisColors:pen?['#382a20','#534032','#2e231b','#17130e']:['#34271f','#61462e','#35251c','#19110d'],
  scleraColors:['#d8c7ba','#b9a99a','#998878']});
 root.scale.x=-1;
 root.userData={characterId:teacher.id,characterName:teacher.characterName,role:teacher.role,subject:teacher.subject,
  room:teacher.room,height:asset.height,locomotion:model.motion.style};
 let seatedAt=Infinity,attention=0;
 const animation={mode:'idle',closed:0,look:0};
 model.setSeatedAt=seconds=>seatedAt=seconds;
 model.setAttention=value=>attention=value;
 model.animation=animation;model.eyes=eyes;
 model.pose=state=>{
  const time=state.time||0,sitting=state.sitting||0;
  let sample=state;
  if(!state.classroom&&sitting>.999&&time>=seatedAt){
   const t=time-seatedAt,weight=characterEase(Math.min(1,t/1.18))*THREE.MathUtils.smoothstep(state.z,1.78,2.14);
   const work=pen?markExercises(t,attention,pen,weight):workOnLaptop(t,attention,weight);
   sample={...state,handTargets:work.handTargets};
   for(const key of ['lean','leanSide','look','headPitch','torsoTurn'])sample[key]=THREE.MathUtils.lerp(state[key]||0,work[key],weight);
   animation.mode=work.mode;
  }else{
   if(pen){pen.position.set(.112,.014,.015);pen.rotation.set(-Math.PI/2,0,0);}
   animation.mode=state.walking>.05?'walk':state.grip>.05?'door':sitting>0?'sit-down':state.reach>.05?'pull-chair':'idle';
  }
  pose(sample);
  for(const side of ['L','R']){
   const hem=names['skirt'+side],thigh=names['thigh'+side];
   hem.quaternion.copy(thigh.quaternion);
   hem.scale.z=1-.42*sitting;hem.position.z=thigh.position.z+.015*sitting;hem.position.y=thigh.position.y+.018*sitting;
  }
  eyes.sample(time,THREE.MathUtils.clamp((sample.look||0)*1.4,-1,1));
  animation.closed=eyes.closed;animation.look=sample.look||0;
 };
 const routine=buildStaff110Routine(anchor,chair,crossing,teacher,model);
 if(pen){
  const update=routine.update;
  routine.update=(...args)=>{
   const present=root.visible;update(...args);
   if(present&&!root.visible){pen.position.set(.112,.014,.015);pen.rotation.set(-Math.PI/2,0,0);}
  };
 }
 return routine;
}
