function createEnglishLesson({story,go,actors,scene,layer,equipment,board,students,advance,ring,recess,finished}){
  const {wait,sequence}=scene;
  const voice=englishVoice;
  const {lerp,clamp}=THREE.MathUtils;
  const ease=characterEase;
  const world=activeWorld, polina=world.polina110.model, bogdan=world.bogdan108;
  const front=[22.33,-6.71],focus=[16.69,-7.65],desk=[23.01,-8.93];
  const aisle=[[23.76,-3.16],[21.61,-3.16],[21.61,-5.34],front];
  const {x,z}=board.centre;
  const boardSide=[x-.65,z+1.1];
  const door=world.interactiveClassroomDoors.find(d=>d.number==='108');
  const pen=new THREE.Group();
  pen.name='polina-marker';
  polina.names.handR.add(pen);
  for(const [radius,height,offset,color] of [[.009,.146,0,0xf9e2ae],[.010,.043,.073,0x1a4164],[.006,.023,-.083,0x203341]]){
    const part=new THREE.Mesh(new THREE.CylinderGeometry(radius,radius,height,10),
      new THREE.MeshStandardMaterial({color}));
    part.position.y=offset;
    pen.add(part);
  }
  pen.position.set(.072,-.006,.006);
  pen.rotation.z=-.22;
  pen.visible=false;
  const writingHands=createWritingHands();
  const grip=writingHands.fit(polina,pen,.0945);

  const replyBox=makeGameDialogue('englishStopTitle','А у вас есть парень?');
  replyBox.classList.add('quickReply');
  replyBox.hidden=true;
  // The question is already on screen as the current subtitle.
  replyBox.querySelector('.dialoguePrompt').hidden=true;
  const [stop]=dialogueButtons(replyBox,[[true,'Остановить Богдана']],scene.interrupt);
  stop.className='stopBogdan';
  stop.hidden=true;
  stop.setAttribute('aria-keyshortcuts','1 Space Enter E');
  const counter=document.createElement('time');
  counter.setAttribute('aria-hidden','true');stop.append(counter);
  const bar=document.createElement('div');bar.className='answerCountdown';
  bar.innerHTML='<i></i>';replyBox.querySelector('section').append(bar);
  stop.onpointerdown=e=>{if(e.button===0){e.preventDefault();scene.interrupt();}};
  layer.append(replyBox);
  function hideStop(){
    replyBox.hidden=stop.hidden=true;
    layer.classList.remove('stopping');
  }
  function dispose(){
    hideStop();
    replyBox.remove();
    writingHands.dispose();
    pen.parent?.remove(pen);
    for(const mesh of pen.children){mesh.geometry.dispose();mesh.material.dispose();}
  }

  function shot(model,from,offset=0){
    C.position.set(...from);
    const head=model.names.head.getWorldPosition(new THREE.Vector3());
    actors.lookAt(head.x,head.y+.045+offset,head.z);
  }
  function laptop(s,sit=1,talking=false){
    equipment.teacher(false,s,sit,talking,talking,polina);
  }
  function address(s,gesture=false){
    actors.face(polina,...front,...focus,s,0,0,0,!gesture);
    if(gesture){
      const wag=Math.sin(6*s);
      polina.pose({classroom:true,time:s,look:.14*Math.sin(s),lean:.04,headPitch:.045*Math.sin(4*s),
        handTargets:[null,{x:.22+.09*wag,y:1.43+.06*Math.cos(5*s),z:.31+.056*Math.sin(s*3),flex:.24}]});
    }
  }
  function talk(t,s){
    address(s);
    shot(polina,[20.72+.06*Math.sin(s*.44),1.44,-6.21],-.11);
  }
  function toClass(s){
    actors.face(polina,...boardSide,...focus,s,0,0,0,true);
    shot(polina,[20.88,1.5,-7.52+.06*Math.sin(s*.5)],-.09);
  }
  function display(column){
    const detail=Number.isInteger(column);
    const offset=detail?(column-1)*.345:0;
    const distance=Math.max(detail?.82:.99,(detail?.94:1.53)/C.aspect);
    C.position.set(x-distance,detail?1.676:1.77,z+offset);
    actors.lookAt(x,detail?1.56:1.604,z+offset);
    polina.root.visible=false;
  }
  function atBoard(cue,s,close=false,column){
    const target=board.english(cue,s);
    if(target){
      const side=target.z-z;
      const handZ=clamp(side+.25,-.68,.96);
      actors.face(polina,x-.267,z+handZ,x,z+handZ,s);
      const tip=polina.root.worldToLocal(target.clone());
      polina.pose({classroom:true,time:s,steady:true,look:.14,lean:.09,headPitch:clamp(.55*(1.5-target.y),-.34,.29),
        handTargets:[null,grip.target(tip)]});
      C.position.set(x-1.96,1.66,z-.33);
      actors.lookAt(x,1.51,z+.12);
    }else{
      grip.hold();
      toClass(s);
    }
    if(close||target?.y>1.872)display(column);
  }
  function warning(cue,s){
    grip.hold();
    if(cue===16&&s<1.45){
      actors.walk(polina,[boardSide,front],s/1.45,s,focus);
    }else address(s,true);
    shot(polina,[20.89+.075*Math.sin(s*.56),1.51,-6.61-.15*Math.cos(.71*s)],-.095);
    if(cue===16&&s>13.7||cue===17&&(s<1.3||s>4.1)){
      board.english(cue,s);
      display(2);
    }
  }
  function student(s,raise=0,turn=0){
    const model=bogdan.model;
    const state=bogdan.sequence.sample(bogdan.schedule.duration,bogdan.seated);
    const local=model.root.worldToLocal(actors.avatarPose.position.clone());
    const angle=clamp(Math.atan2(local.x,local.z),-1.44,1.44)*turn;
    model.pose({...state,time:s,sitting:.999,lean:.052+.016*Math.cos(s*2.4),
      torsoTurn:angle*.32,look:angle*.68,headPitch:.025*Math.sin(4*s),
      handTargets:[{x:-.15,y:.82,z:.27},{x:.15+.14*raise,y:.82+.72*raise,
        z:.27-.13*raise+.094*Math.sin(Math.PI*raise),flex:-1.37*raise}]});
    model.root.updateWorldMatrix(true,true);
  }
  function aside(s,raise=0,turn=1,wide=false){
    student(s,raise,turn);
    const head=bogdan.model.names.head.getWorldPosition(new THREE.Vector3());
    const pose=actors.avatarPose;
    pose.externalView=wide;
    pose.look=wide?-.68:0;
    C.position.copy(pose.position);
    C.position.x+=(wide?1.04:.25)+.017*Math.sin(s*1.2);
    C.position.y=wide?1.36:1.306;
    C.position.z+=Math.sign(C.position.z-head.z)*(wide?.275:.14);
    actors.lookAt(head.x+.018,head.y+(wide?.145:.064),head.z);
  }
  function chat(t,s){
    laptop(s);
    aside(s);
  }
  function introduce(){
    ring(true);
    sequence([
      wait(1.8,(t,s)=>{
        C.position.set(16.72,1.28,-7.94);
        actors.lookAt(22,1.45,-6.76+1.26*ease(t));
      }),
      wait(5.4,(t,s)=>{
        door.setOpen(true,true);
        actors.walk(polina,aisle,t,s,focus);
        shot(polina,[19.34,1.42,-6.77],-.19);
      }),
      wait(1.65,(t,s)=>{
        actors.face(polina,...front,...focus,s);
        shot(polina,[20.59,1.52,-6.15],-.11);
      }),
      voice(1,talk),
      wait(2.75,(t,s)=>{
        actors.walk(polina,[front,[22.96,-7.73],desk],t,s,focus);
        shot(polina,[20.23,1.55,-6.72],-.17);
      }),
      wait(2.24,(t,s)=>{
        laptop(s,ease(s/1.45));
        shot(polina,[21.57,1.38,-7.77],-.1);
      }),
      voice(2,(t,s)=>{laptop(s);aside(s,0,ease(s/.64));}),
      voice(3,(t,s)=>{
        if(s<2.13)chat(t,s);
        else{
          laptop(s,1,true);
          shot(polina,[21.59,1.36,-7.82]);
        }
      }),
      voice(4,(t,s)=>{
        laptop(s,1,true);student(s,0,1-ease(s/.72));
        shot(polina,[21.59,1.36,-7.82]);
      }),
      voice(5,(t,s)=>{laptop(s,1,true);aside(s,ease(s/.45),0,true);}),
      wait(1.12,(t,s)=>{
        laptop(s);
        aside(s,1-ease(s/.54),ease((s-.41)/.61),true);
      }),
      voice(6,chat),voice(7,chat),
      voice(8,(t,s)=>{
        student(s,0,1-ease(s/.58));
        laptop(s,1-ease((s-2.94)/1.49),true);
        shot(polina,[21.3,1.51,-7.77],-.12);
      }),
      ...lecture(9,11)
    ],()=>{go('englishNotes');examples();});
  }
  function examples(){
    sequence([...lecture(12,21),wait(3.5,()=>{
      board.english(22);
      display();
    })],()=>{go('englishCheck');check();});
  }
  function lecture(from,to){
    const lines=[];
    const minutes={9:535,12:540,14:546,16:551,18:556,20:561};
    for(let n=from;n<=to;n++){
      const task=voice(n,(t,s)=>{
        if(n===9&&s<3){
          actors.walk(polina,[desk,[22.68,-7.94],[x-.46,z-.08]],s/3,s,[x,z]);
          shot(polina,[20.48,1.53,-7.32],-.13);
        }else if(n===16||n===17)warning(n,s);
        else if(n===18&&s<1.07){
          board.english(n,s);
          actors.walk(polina,[front,boardSide],s/1.07,s,[x,z]);
          shot(polina,[20.48,1.53,-7.32],-.13);
        }else{
          const col=n<=13?0:n<=15?1:2;
          const example=[13,15,19].includes(n);
          const close=n===9&&s>6.95&&s<11||n===10&&s>3.8||n===11&&s>7.2||
            example&&s>1.44&&(s<11||s>14.4)||n===20&&s<8||n===21&&s>2.7||
            [12,14,18].includes(n)&&s>2.63&&s<6.76;
          atBoard(n,s,close,example||n>=20?col:null);
        }
      });
      task.start=()=>{
        if(minutes[n])advance(minutes[n]);
        grip.hold();
        pen.visible=true;
      };
      lines.push(task);
      if(n===11)lines.push(wait(2.64,(t,s)=>atBoard(11.5,s,s>1)));
    }
    return lines;
  }
  function check(){
    advance(565);
    grip.hold();
    pen.visible=true;
    board.english(22);
    sequence([
      voice(22,(t,s)=>{
        if(s<1.45)actors.walk(polina,[boardSide,front],s/1.45,s,focus);
        else address(s);
        shot(polina,[20.1+.21*t,1.52,-7.29],-.16);
        if(s>5&&s<9.5){
          C.position.set(21.93,1.84,-6.32);
          actors.lookAt(16.7,1.28,-7.58+.23*Math.cos(s*.7));
        }
        if(s>11)student(s,ease((s-11)/.72));
      }),
      voice(23,(t,s)=>{address(s);aside(s,ease((s+.54)/.72),0,true);}),
      voice(24,(t,s)=>{
        student(s,1-ease(s/.68));talk(t,s);
        board.english(24,s);
        if(s>1.57&&s<3.64)display(1);
      })
    ],()=>{go('englishQuestion');question();});
  }
  function question(){
    advance(568);
    grip.release();
    pen.visible=false;
    board.english(25);
    let stopped=false;
    const during=s=>s>=englishStopAt&&s<englishStopAt+englishStopWindow;
    const ask=voice(26,(t,s)=>{
      address(s);
      aside(s,ease(s/.32)*(1-ease((s-.58)/.44)),0,true);
      if(!during(s)){hideStop();return;}
      const left=englishStopAt+englishStopWindow-s;
      layer.classList.add('stopping');
      replyBox.hidden=stop.hidden=false;
      bar.firstChild.style.transform='scaleX('+left/englishStopWindow+')';
      counter.textContent=(Math.ceil(left*10)/10).toFixed(1).replace('.',',')+' с';
    });
    ask.interrupt=s=>{
      if(stop.hidden||!during(s))return false;
      stopped=true;
      return true;
    };
    sequence([voice(25,talk),wait(.48,talk),ask],()=>{
      hideStop();
      story.choices={...story.choices,bogdanQuestion:{day:3,answer:stopped?'stopped':'asked'}};
      go('englishReply');
      reply();
    });
  }
  function cover(s,strength){
    student(s,0,.13*ease((s-.42)/.51)+.64*ease((s-1.78)/.78));
    coverBogdan(actors,bogdan.model,s,strength);
  }
  function laugh(t,s){
    const target=bogdan.model.names.head.getWorldPosition(new THREE.Vector3());
    const player=actors.avatarPose;
    player.look=.85*Math.sign(player.position.z-target.z);
    for(const [i,a] of students.entries()){
      if(a===bogdan)continue;
      const p=a.root.worldToLocal(target.clone());
      const turn=Math.atan2(p.x,p.z);
      const amount=ease((s-.035*(i%8))/.53)*(1-ease((s-3.15)/.7));
      const angle=turn*amount,burst=amount*Math.sin(16.5*s+i*1.4);
      const {body,head}=a.model.names;
      body.rotation.y=clamp(angle*.48,-1.14,1.14);
      head.rotation.y=clamp(angle-body.rotation.y,-1.22,1.22);
      head.rotation.x=-.14*amount+.091*burst;
      body.rotation.x=.06+.085*burst;
      body.scale.y=1+.021*burst;
    }
    student(s,0,.75*ease(s/1.34));
    if(s<2.52){
      C.position.set(21.81,1.96,-6.53-.33*t);
      actors.lookAt(16.5,1.22,-7.32-.65*t);
    }else{
      shot(bogdan.model,[18.7,1.51,-8.47],-.08);
    }
  }
  function reply(){
    grip.release();
    pen.visible=false;
    address(0);
    board.english(29);
    const stopped=story.choices.bogdanQuestion.answer==='stopped';
    const reaction=stopped?[
      wait(.48,(t,s)=>cover(s,ease(t))),
      voice(27,(t,s)=>cover(s+.48,1-ease((s-1.12)/.69)))
    ]:[{...wait(3.89,laugh),sound:'assets/story/english/class-laugh.mp3',volume:.97,once:true}];
    const assignment=voice(stopped?29:28,talk);
    assignment.start=()=>{actors.sit();student(0);};
    const end=wait(1.93,(t,s)=>{
      actors.face(polina,...front,...focus,s);
      shot(polina,[20.59,1.43,-6.32],-.16);
    });
    end.start=()=>{advance(570);ring(false);recess.start();};
    sequence([...reaction,assignment,recess.noisy(end,0),recess.noisy(equipment.exit(false,polina),end.duration)],finished);
  }
  function start(){
    actors.sit();
    door.setOpen(true,true);
    for(const a of students){
      const state=a.sequence.sample(a.schedule.duration,a.seated);
      a.root.visible=true;
      a.root.position.set(state.x,0,state.z);
      a.root.rotation.y=state.yaw;
      a.chair.position.x=state.chairPosition;
      a.model.pose({...state,time:0});
    }
    student(0);
    if(story.step==='englishReply')reply();
    else if(story.step==='englishQuestion')question();
    else if(story.step==='englishCheck')check();
    else if(story.step==='englishNotes')examples();
    else introduce();
  }
  return {start,dispose};
}
