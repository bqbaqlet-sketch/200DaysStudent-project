// On these desks local +X points to the student's left, +Z towards the board.
function createDesignDesks(world,actors){
  const V=THREE.Vector3;
  const room=new THREE.Group();room.name='design-notebooks';
  room.scale.x=world.scene.scale.x;world.scene.add(room);
  const inks=['#224576','#284684','#354d85'];
  const pupils=[world.student108,world.sanya108,world.alexey108,world.misha108,world.frontStudent108,
    world.kira108,world.ksyusha108,world.sonya108,world.valya108,world.masha108,world.eva108,
    world.boris108,world.andrey108,world.alan108,world.denis108,world.vlad108,world.bogdan108];
  const lines=gameTime.get().day===5?['5 сентября','Информатика','Бинарный поиск','Поиск в упорядоченном','массиве. Ставим левую','и правую границы.','Смотрим середину.','Сравниваем с целью.','Если они равны,','возвращаем индекс.','Если цель меньше,','ищем слева, иначе','справа. Каждый шаг','сокращает область','поиска вдвое.','Границы пересеклись.']:[
    '4 сентября     ·     Дизайн','Основы композиции','и визуальная иерархия',
    'Две секунды на главное.','Что увидит зритель?','1. Иерархия','Если выделено всё,',
    'не выделено ничего.','Порядок элементов','I   Заголовок, логотип,','главная картинка.',
    'II  Подзаголовок,','важная цифра, кнопка.','III  Обычный текст,','дата, мелкие подписи.','Главное → детали'
  ];
  const covers=[0x407674,0x396290,0x923f4e,0x536e4f,0x674e74];
  function piece(parent,geo,color){
    const obj=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color,roughness:.69}));
    parent.add(obj);return obj;
  }
  const tipGeo=new THREE.CylinderGeometry(.0045,.00055,.018,8);
  const tubeGeo=new THREE.CylinderGeometry(.0048,.0048,.111,8);
  const capGeo=new THREE.CylinderGeometry(.0058,.0058,.025,8);
  const coverGeo=new THREE.BoxGeometry(.355,.008,.237);
  const paperGeo=new THREE.PlaneGeometry(.348,.23);
  const hands=createWritingHands(),up=new V(0,1,0);
  const distance=.42;
  function book(pupil,i){
    const player=!pupil,friend=pupil===world.bogdan108;
    const pose=hands.fit(player?playerAvatar.model:pupil.model);
    const state=pupil?.sequence.sample(pupil.schedule.duration,pupil.seated);
    if(pupil){
      pupil.root.visible=true;
      pupil.root.position.set(state.x,0,state.z);
      pupil.root.rotation.y=state.yaw;
      pupil.chair.position.x=state.chairPosition;
      pupil.model.pose({...state,time:0});
    }
    const origin=player?actors.avatarPose.position.clone():pupil.root.getWorldPosition(new V());
    const desk=new THREE.Group();desk.name=friend?'bogdan-notes':player?'egor-notes':'student-notes-'+i;
    desk.rotation.y=Math.PI/2;
    desk.position.set(origin.x+distance,.775,origin.z);
    room.add(desk);
    const folder=new THREE.Group();desk.add(folder);
    const cover=piece(folder,coverGeo,covers[i%covers.length]);cover.position.y=-.004;
    const paper=document.createElement('canvas');
    paper.width=1044;paper.height=690;
    const g=paper.getContext('2d'),texture=new THREE.CanvasTexture(paper);
    const width=lines.map((line,n)=>{
      g.font=(n===5||n===8?'bold ':'')+'italic 39px Georgia, serif';
      const measured=g.measureText(line)?.width;
      return Math.min(434,Number.isFinite(measured)?measured:434);
    });
    if(friend||player)texture.anisotropy=4;
    else{texture.minFilter=THREE.LinearFilter;texture.generateMipmaps=false;}
    const sheet=piece(folder,paperGeo,0xffffff);
    sheet.material.map=texture;sheet.rotation.set(-Math.PI/2,0,Math.PI);sheet.position.y=.001;
    const pen=new THREE.Group();desk.add(pen);pen.name='blue-ballpoint';
    piece(pen,tipGeo,0x7f9294).position.y=.009;
    piece(pen,tubeGeo,0x284eab).position.y=.0735;
    piece(pen,capGeo,0x19284f).position.y=.141;
    let frame=-1;
    function draw(k){
      const next=Math.floor(k*(friend||player?200:24));
      if(frame===next)return;
      frame=next;
      g.fillStyle='#fffdf3';g.fillRect(0,0,1044,690);
      g.fillStyle='#c8ddeb';
      for(let x=0;x<1044;x+=23)g.fillRect(x,0,1.25,690);
      for(let y=0;y<690;y+=23)g.fillRect(0,y,1044,1.25);
      g.fillStyle='#e5a09b';g.fillRect(479,0,2,690);g.fillRect(565,0,2,690);
      const edge=g.createLinearGradient(477,0,567,0);
      edge.addColorStop(0,'#40341b00');edge.addColorStop(.5,'#40341b35');edge.addColorStop(1,'#40341b00');
      g.fillStyle=edge;g.fillRect(477,0,90,690);
      for(let n=0;n<lines.length&&n<k*16;n++){
        const x=n<8?27:586,y=77+n%8*76;
        g.save();g.beginPath();g.rect(x-4,y-52,(width[n]+14)*Math.min(1,k*16-n),68);g.clip();
        g.fillStyle=n===0||n===5||n===8?'#a33746':inks[i%3];
        g.font=(n===5||n===8?'bold ':'')+'italic 39px Georgia, serif';
        g.fillText(pupil===world.andrey108&&n===1?'Аудиторная работа':lines[n],x,y,434);g.restore();
      }
      texture.needsUpdate=true;
    }
    function writing(seconds,progress,action,covering,look=0){
      const write=action==='writing'&&covering===0,show=action!=='empty';
      folder.visible=show;pen.visible=show&&action!=='book';
      // Lift the nib at the end of a line and move over to the next margin.
      const n=Math.min(15,Math.floor(progress*16)),p=progress*16-n;
      const stroke=Math.min(1,p/.82),jump=n<15?characterEase((p-.82)/.18):0;
      if(show)draw((n+stroke)/16);
      const wave=seconds*21+i;
      const tilt=.053*Math.sin(wave*.34)+.14*(.5-p);
      const margin=line=>line<8?.165:-.0213;
      const lineZ=line=>.091-.02533*(line%8);
      const x=THREE.MathUtils.lerp(margin(n)-width[n]*stroke/3000,margin(n+1),jump);
      const forward=THREE.MathUtils.lerp(lineZ(n),lineZ(n+1),jump)+.0028*Math.sin(wave);
      if(write){
        pen.position.set(x+.0012*Math.cos(wave),.0015+.021*Math.sin(jump*Math.PI)+Math.abs(.0008*Math.sin(wave*1.7)),forward);
        pen.quaternion.setFromUnitVectors(up,hands.axis).premultiply(new THREE.Quaternion().setFromAxisAngle(up,tilt));
      }else{
        pen.position.set(-.198,.006,-.047);
        pen.rotation.set(Math.PI/2,0,0);
      }
      const lift=.066*Math.sin(covering*Math.PI);
      const shift=origin.z-desk.position.z;
      const drop=friend?-.919:player?-.876:-.524;
      const leftForward=new V(.14,-.03,1).lerp(new V(.94,-.11,.33),covering);
      const left={x:-.208+.121*covering+shift,y:.828+lift-.007*covering,z:(player?.213:.301)+.109*covering,
        rotation:aimPalm(handPalmFrame(-1,drop),leftForward,up),flex:0};
      const right={x:.183+shift*.45-.063*covering,y:.821+lift*.45,z:.282+.08*covering-.55*shift,
        rotation:aimPalm(handPalmFrame(1,drop),new V(-.29,-.09,1),up)};
      const lean=write?.16+.26*forward:.07;
      const grips=write?pose.write(pen.position.clone().add(new V(shift,.775,distance)),tilt,.004*Math.sin(seconds+i),shift):null;
      if(!write)pose.show(false);
      if(player){
        const a=actors.avatarPose;
        Object.assign(a,{hands:write?null:[left,right],grips,handProfile:write?'writing':null,
          height:write?.555:.535,lean,headPitch:write?.6:.12,look,torsoTurn:0});
      }else{
        const turn=friend?look:0;
        pupil.model.pose({...state,height:state.height+(write?.018:0),sitting:.999,time:seconds+i,lean:lean+.009*Math.sin(seconds*2+i),
          torsoTurn:.22*turn,look:.78*turn+(write?-.06+.08*Math.sin(seconds*1.3+i):0),
          headPitch:(write?.54:.065)+.025*Math.cos(wave*.13),handTargets:write?null:[left,right]});
        if(write)applyPlaygroundGrips(pupil.model,grips);
      }
    }
    draw(0);
    return {desk,pen,folder,writing,friend,player,origin,pupil,draw};
  }
  const students=pupils.filter(p=>!sickStudents108(gameTime.get().day).includes(p.name)).map(book),egor=book(null,17);
  const bogdan=students.find(a=>a.friend);
  function animate(time,k=0,mode='empty',cover=0,turn=0,working=true,playerProgress=0){
    students.forEach((student,i)=>{
      const progress=student.friend?k:Math.min(1,k*(.86+.014*(i%10)));
      const shared=student.friend&&student.desk.position.z!==student.origin.z;
      student.writing(time+i*.18,shared?1:progress,working&&!shared?'writing':'rest',student.friend?cover:0,student.friend?turn:0);
    });
    egor.writing(time,playerProgress,mode,0,0);
  }
  function dispose(){
    hands.dispose();
    room.parent?.remove(room);
    const released=new Set();
    room.traverse(o=>{
      for(const resource of [o.geometry,o.material?.map,o.material]){
        if(resource&&!released.has(resource)){resource.dispose();released.add(resource);}
      }
    });
  }
  return {students,egor,bogdan,animate,dispose,markerGrip:hands.fit,registerHand:hands.registerHand};
}
