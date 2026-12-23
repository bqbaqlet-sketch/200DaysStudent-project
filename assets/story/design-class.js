function createDesignLesson(story,layer,scene,actors,go,guide){
  const {sequence,wait,ask}=scene;
  const ease=characterEase,{clamp}=THREE.MathUtils;
  const voice=fourthVoice;
  const front=[22.33,-6.71],focus=[16.69,-7.65];
  const aisle=[[23.76,-3.16],[21.61,-3.16],[21.61,-5.34],front];
  const hint=document.createElement('div'),meter=document.createElement('div');
  hint.className='classHint';hint.setAttribute('role','status');
  meter.className='noteProgress';meter.innerHTML='<time></time><span></span><div><i></i></div>';
  hint.hidden=meter.hidden=true;
  layer.append(hint,meter);
  const equipment=createTuesdayClass(actors,scene,story);
  let teacher,board,desks,bell,phone,marker,markerGrip,door;
  let timeOnPage=0,shown=0,lastStroke=null;
  let review,disposed=false;
  const stop=document.createElement('button');
  stop.type='button';stop.className='finishNotes';stop.textContent='Закончить раньше';stop.hidden=true;layer.append(stop);
  function ring(start){
    bell?.pause();
    bell=new Audio('assets/audio/school-bells/classic-'+(start?'start':'end')+'.mp3');
    bell.volume=.36*(gameAudio?.debug.volumes.sfx??1);
    bell.play().catch(()=>{});
  }
  function followUp(){
    review??=createNotebookReview({story,actors,layer,scene,desks,teacher,board,equipment,door,guide,go,setMinute,ring,
      leave(){dispose();go('return4');}});
    review.update();
  }
  function setMinute(minute){
    const absolute=4320+minute;
    if(clockElapsedMs>=absolute*REAL_MS_PER_GAME_MINUTE)return;
    clockElapsedMs=absolute*REAL_MS_PER_GAME_MINUTE;clockFrame=null;publishGameClock();
  }
  function closeUp(model,where,offset=-.088){
    C.position.set(...where);actors.lookAtHead(model);pitch+=offset;
  }
  function viewBoard(){
    const {x,y,z}=board.centre;
    C.position.set(x-Math.max(1.04,1.62/C.aspect),y+.055,z);
    actors.lookAt(x,y-.083,z);
    teacher.root.visible=false;
  }
  function props(){
    marker=new THREE.Group();marker.name='design-stylus';
    teacher.names.handR.add(marker);
    const part=(parent,geo,color,y=0)=>{
      const mesh=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({color}));
      mesh.position.y=y;parent.add(mesh);
    };
    part(marker,new THREE.CylinderGeometry(.008,.008,.15,10),0x293446);
    part(marker,new THREE.CylinderGeometry(.008,.001,.025,10),0xc35530,-.087);
    part(marker,new THREE.CylinderGeometry(.009,.009,.032,10),0xee7444,.066);
    marker.position.set(.069,-.012,0);marker.visible=false;
    phone=new THREE.Group();phone.name='ainura-phone';
    teacher.names.handR.add(phone);
    part(phone,new THREE.BoxGeometry(.076,.153,.011),0x293949);
    part(phone,new THREE.BoxGeometry(.064,.132,.012),0x416979);
    phone.position.set(.056,-.03,.007);phone.visible=false;
  }
  function start(){
    const spawn=C.position.clone();
    story.late4=story.designArrival>=480;
    teacher=activeWorld.teacher110.model;
    door=activeWorld.interactiveClassroomDoors.find(d=>d.number==='108');
    door.setOpen(true,true);
    actors.sit();
    equipment.showDesk(false);
    board=createAlgorithmsBoard(activeWorld);board.connect(1);board.design(0);
    props();
    desks=createDesignDesks(activeWorld,actors);
    markerGrip=desks.markerGrip(teacher,marker,.0995);
    teacher.root.visible=false;
    if(story.step==='design4')return introduction();
    if(story.step==='hierarchy4')return lecture();
    board.design(9);
    if(story.step==='tools4')return tools();
    if(story.step==='chooseNotes4')return choose();
    if(story.step==='refusal4')return refusal();
    if(story.step==='copy4')return copy();
    rest();
    if(story.step==='submit4')C.position.copy(spawn);
    if(story.step!=='returned4')followUp();
  }
  function arrival(t,s){
    actors.walk(teacher,aisle,t,s,focus);
    closeUp(teacher,t<.49?[19.84,1.46,-4.6]:[19.34,1.46,-6.65]);
  }
  function overview(t){
    C.position.set(21.88,1.82,-6.34-.73*t);
    actors.lookAt(16.74,1.18,-7.43);
  }
  function introduction(){
    const tasks=[];
    if(story.late4){
      tasks.push(voice(2,(t,s)=>{
        equipment.teacher(false,s,1,true,true,teacher);
        closeUp(teacher,[21.55,1.41,-7.95],-.067);
      }),wait(1.31,(t,s)=>{
        equipment.teacher(false,s,1-ease(t),false,false,teacher);
        closeUp(teacher,[21.22,1.41,-7.74]);
      }),wait(2.5,(t,s)=>{
        actors.walk(teacher,[[23.01,-8.93],[22.96,-7.73],front],t,s,focus);
        closeUp(teacher,[20.26,1.48,-7.45]);
      }));
    }else{
      tasks.push({...wait(2.85,t=>overview(t)),start(){
        setMinute(480);
        bell=new Audio('assets/audio/school-bells/classic-start.mp3');
        bell.volume=.32*(gameAudio?.debug.volumes.sfx??1);
        bell.play().catch(()=>{});
        hint.hidden=false;hint.innerHTML='<b>08:00  ·  КАБИНЕТ 108</b>Звонок уже был. Где Айнура?';
      }},{...wait(4.75,arrival),start(){
        setMinute(482);hint.innerHTML='<b>08:02</b>';bell?.pause();
      }}, {...voice(3,(t,s)=>{
        actors.face(teacher,...front,...focus,s,0,0,0,true);
        if(s>4.26&&s<7.9)overview(t);
        else closeUp(teacher,[20.7,1.54,-6.78]);
      }),start(){hint.hidden=true;}});
    }
    const {x,z}=board.centre;
    tasks.push(wait(1.79,(t,s)=>{
      actors.walk(teacher,[front,[x-.394,z-.41]],t,s,[x,z-.41]);
      C.position.set(x-2.68,1.59,z+.35);actors.lookAt(x,1.55,z);
    }));
    sequence(tasks,()=>{go('hierarchy4');lecture();});
  }
  function write(id,t,s){
    const point=board.design(id,s),{x,y,z}=board.centre;
    if(point)lastStroke={id,s,point};
    // Keep the same shot during the short lifts between the four squares.
    const target=point||(lastStroke?.id===id&&s-lastStroke.s<.3?lastStroke.point:null);
    const detail=id===4||(id===5&&s>10)||(id===6&&s>5.25)||(id===7&&(s<2.75||s>6.67));
    if(detail){viewBoard();return;}
    marker.visible=!!target;
    if(!target)markerGrip.release();
    if(target){
      const side=clamp(target.z-z+.219,-.75,.88);
      actors.face(teacher,x-.278,z+side,x,z+side,s);
      const local=teacher.root.worldToLocal(target.clone());
      teacher.pose({classroom:true,time:s,steady:true,lean:.08,headPitch:clamp(.51*(1.5-target.y),-.42,.36),
        handTargets:[null,markerGrip.target(local)]});
      C.position.set(x-1.63,y+.038,z-.49);actors.lookAt(x,1.61,z-.105);
    }else if(id===6&&s>3.65||id===7&&s>2.75){
      viewBoard();
    }else{
      actors.face(teacher,x-.64,z+.99,...focus,s,0,0,0,true);
      closeUp(teacher,[x-2.25,1.47,z+.56],-.094);
    }
  }
  function call(s,weight){
    const {x,z}=board.centre;
    actors.face(teacher,x-.64,z+.99,...focus,s);
    const lift=ease((s-.57)/1.16)*weight;
    phone.visible=lift>.01;
    if(lift>.01){
      const pocket=new THREE.Vector3(.245,.831,.092);
      const ear=teacher.root.worldToLocal(teacher.names.head.getWorldPosition(new THREE.Vector3()));
      const p=pocket.lerp(ear.add(new THREE.Vector3(.117,.043,.022)),lift);
      p.z+=.225*Math.sin(Math.PI*lift);
      const rotation=aimPalm(handPalmFrame(1,-.524),new THREE.Vector3(0,1,.1),new THREE.Vector3(1,0,0));
      teacher.pose({classroom:true,time:s,look:.09*lift,headPitch:.15*lift+.034*Math.sin(4*s),
        handTargets:[null,{...p,rotation,flex:0}]});
      const upright=new THREE.Quaternion().setFromEuler(new THREE.Euler(-.15,1.51,.1));
      phone.quaternion.copy(rotation).invert().multiply(upright);
    }
    closeUp(teacher,[x-1.9,1.52,z+.42],-.06);
  }
  function lecture(){
    const steps=[4,5,6,7].map(i=>voice(i,(t,s)=>write(i,t,s)));
    steps[1].start=()=>setMinute(485);
    steps[3].start=()=>setMinute(488);
    const exit=equipment.exit(false,teacher);
    sequence([...steps,
      {...wait(4.28,(_,s)=>call(s,1)),start(){marker.visible=false;markerGrip.release();},sound:'assets/story/day-four/phone.mp3',once:true,volume:.83},
      voice(8,(_,s)=>{
        call(4.28+s,1-ease(s/1.04));
        if(s>2.74){desks.animate(s,(s-2.74)*.052);overview((s-2.74)/3.29);}
      }),
      {...exit,animate(t,s){desks.animate(s+6.03,.171+.15*t);exit.animate(t,s);}}
    ],()=>{
      setMinute(490);
      story.designStart=gameTime.get().minuteOfDay;
      go('tools4');tools();
    });
  }
  function needed(){
    const kind=story.bookOut4?'pen':'book';
    const matches=id=>id==='school-'+kind||id==='class-'+kind;
    const loan=!playerInventory.items.some(matches);
    const prompt=kind==='book'?'Выбери тетрадь и нажми «Достать».':'Теперь выбери ручку и нажми «Достать».';
    return {kind,matches,loan,prompt:loan?'Возьми запасную '+(kind==='book'?'тетрадь.':'ручку.'):prompt,
      take(id){
        if(story.step!=='tools4'||story.penOut4||!inventoryUI.opened||kind!==needed().kind)return;
        if(loan?id!==null:!matches(id)||!playerInventory.has(id))return;
        if(kind==='book')story.bookOut4=id||'loan-book';
        else story.penOut4=id||'loan-pen';
        inventoryUI.close();playerNeeds.save();
      }};
  }
  function deskView(target){
    const {x,z}=target.desk.position;
    C.position.set(x-.145,1.112,z-.047);
    actors.lookAt(x+.011,.775,z);
  }
  function tools(){
    if(!playerInventory.owns('class-book'))playerInventory.packSupply('class-book');
    if(!playerInventory.has('school-pen')&&!playerInventory.owns('class-pen'))playerInventory.packSupply('class-pen');
    sequence([{duration:Infinity,start(){
      inventoryUI.expand(true);hint.hidden=false;
      document.getElementById('inventoryLauncher').focus({preventScroll:true});
    },key(e){
      if(!e.repeat&&['KeyE','KeyI','Enter','Space'].includes(e.code))inventoryUI.open();
    },animate(t,s){
      timeOnPage=s;
      desks.animate(s+10.83,Math.min(.89,.32+s*.039),story.penOut4?'rest':story.bookOut4?'book':'empty');
      if(story.bookOut4)deskView(desks.egor);
      else if(s<2.2&&playerBackpack.visible){
        const t=ease(s/2.2);
        C.position.set(15.61+.08*t,1.23-.048*t,-8.39+.09*t);
        actors.lookAt(16.54,.85,-7.877);
        actors.avatarPose.externalView=true;
      }
      else if(s<2.2)overview(s/2.2);
      else{
        C.position.set(17.41,1.37,-7.925);
        actors.lookAt(16.938,1.041,-7.4);
        actors.avatarPose.externalView=true;
      }
      const stage=story.bookOut4?2:1;
      if(shown!==stage){
        shown=stage;
        hint.innerHTML='<b>РЮКЗАК   ·   '+stage+' ИЗ 2</b>Открой рюкзак справа или нажми E.<br>'+needed().prompt;
      }
    },completed:()=>!!story.penOut4}],()=>{
      hint.hidden=true;inventoryUI.close(true);actors.avatarPose.externalView=false;
      go('chooseNotes4');choose();
    });
  }
  function choose(){
    desks.animate(timeOnPage+11,.89,'rest');
    deskView(desks.egor);
    ask('Откуда переписать конспект?',[
      ['board','Списывать с доски (10 минут)'],['bogdan','Списать у Богдана (5 минут)']
    ],from=>{
      story.noteRequest4=from;
      if(from==='bogdan'&&story.choices?.bogdanGrades?.answer==='refuse'){
        story.bogdanRefused4=true;go('refusal4');refusal();
      }else beginCopy(from);
    });
  }
  function refusal(){
    sequence([wait(.65,(t,s)=>cover(t,s)),voice(9,(t,s)=>cover(1,s+.65))],()=>{
      ask('Богдан закрыл тетрадь.',[['board','Списывать с доски (10 минут)']],()=>beginCopy('board'));
    });
  }
  function cover(amount,s){
    desks.animate(s+11,.94,'rest',ease(amount),1.26*ease(amount));
    const p=desks.bogdan.origin;
    actors.avatarPose.externalView=true;
    actors.avatarPose.look=-.84*ease(amount);
    actors.avatarPose.headPitch=.12+.07*ease(amount);
    C.position.set(p.x+.919,1.47,p.z-.344);
    actors.lookAt(p.x+.226,.982,p.z+.035);
  }
  function beginCopy(from){
    story.notes4={from,progress:0,minutes:0};
    go('copy4');copy();
  }
  function copy(){
    const helped=story.notes4.from==='bogdan';
    let ratio=helped?1:.5,progress=0,finished=false;
    const start=story.designStart;
    actors.avatarPose.externalView=false;
    const tasks=[];
    if(helped)tasks.push(wait(1.85,(t,s)=>{
      desks.animate(s+11,.965+.035*t,'rest',0,1.1*Math.sin(t*Math.PI));
      desks.bogdan.desk.position.z=desks.bogdan.origin.z-.155*ease(t);
      C.position.set(16.99,1.32,-7.865);actors.lookAt(17.01,.867,-7.542);
    }));
    const writing=wait(10,(t,s)=>{
      progress=t*ratio;
      const minutes=Math.min(5,Math.floor(t*5));
      setMinute(start+minutes);
      meter.querySelector('time').textContent=String(Math.floor((start+minutes)/60)%24).padStart(2,'0')+':'+String((start+minutes)%60).padStart(2,'0');
      meter.querySelector('span').textContent='Конспект · '+Math.floor(t*ratio*100)+'%';
      meter.querySelector('i').style.width=(t*ratio*100)+'%';
      desks.animate(13+s,.94+.06*t,'writing',story.bogdanRefused4?1-ease(s/2):0,0,true,t*ratio);
      const p=desks.bogdan;
      if(helped)p.desk.position.z=p.origin.z-.155;
      if(s<1.54||s>4.26&&s<5.65){
        if(helped)deskView(p);else viewBoard();
      }else if(s>6&&s<7.9)overview((s-6)/1.9);
      else deskView(desks.egor);
    });
    writing.start=()=>{
      meter.hidden=stop.hidden=false;
      stop.onclick=()=>{if(!finished){finished=true;ratio=progress;stop.hidden=true;}};
    };
    writing.completed=()=>finished;
    tasks.push(writing,{...wait(4.75,(t,s)=>{
      arrival(t,s);
      desks.animate(23+s,1,'rest',0,0,true,ratio);
      if(helped)desks.bogdan.desk.position.z=desks.bogdan.origin.z-.155*(1-ease(t*2));
    }),start(){
      meter.hidden=stop.hidden=true;stop.onclick=null;
      story.notes4.progress=ratio;story.notes4.minutes=5;
      setMinute(start+5);
    }});
    sequence(tasks,()=>{
      actors.sit();
      go('returned4');
      rest();
    });
  }
  function rest(){
    actors.face(teacher,...front,...focus,performance.now()/1000);
    door.setOpen(true,true);
    desks.animate(29,1,'rest',0,0,false,story.notes4.progress);
  }
  function dispose(){
    if(disposed)return;
    disposed=true;review?.dispose();stop.remove();
    bell?.pause();hint.remove();meter.remove();equipment.reset();board?.dispose();desks?.dispose();
    for(const prop of [marker,phone]){
      prop?.parent?.remove(prop);
      prop?.traverse(n=>{n.geometry?.dispose();n.material?.dispose();});
    }
  }
  return {start,rest,dispose,followUp,submit(){review?.submit();},near(){return review?.near();},
    suspend(){bell?.pause();review?.suspend();},get stationery(){return needed();}};
}
