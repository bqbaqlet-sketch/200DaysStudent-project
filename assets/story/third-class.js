function createWednesdayClass(story,layer,scene,actors,go,restart) {
  const {sequence,wait,ask,askName}=scene;
  const {lerp,clamp}=THREE.MathUtils;
  const voice=thirdVoice;
  const front=[22.33,-6.71], focus=[17.2,-7.6];
  const toLaptop=[front,[22.96,-7.73],[23.01,-8.93]];
  const equipment=createTuesdayClass(actors,scene,story,advance,ring);
  const recess=createClassRecess(layer,scene,actors,()=>students);
  const remembered=document.createElement('div');
  remembered.className='remember';
  remembered.setAttribute('role','status');
  remembered.hidden=true;
  layer.append(remembered);
  let board=null,bell=null,students=[],lesson=null;
  const teacher=()=>activeWorld.visitor110.model;
  const door=()=>activeWorld.interactiveClassroomDoors.find(item=>item.number==='108');

  // An arrival after the scheduled end still gets the story, without rewinding the player's clock.
  function advance(minute) {
    if(gameTime.get().minuteOfDay>=minute)return;
    clockElapsedMs=((gameTime.get().day-1)*1440+minute)*REAL_MS_PER_GAME_MINUTE;
    clockFrame=null;
    publishGameClock();
    applyGameLighting(activeWorld);
  }
  function ring(start) {
    bell?.pause();
    bell=new Audio('assets/audio/school-bells/classic-'+(start?'start':'end')+'.mp3');
    bell.volume=.42*(window.gameAudio?.debug?.volumes?.sfx??1);
    bell.play().catch(()=>{});
  }
  function camera(position,model) {
    C.position.set(...position);
    actors.lookAtHead(model);
  }
  function speaking(t,seconds) {
    const model=teacher();
    actors.face(model,...front,21.6,-4.9,seconds,0,0,0,true);
    camera([20.96,1.58,-5.33],model);
  }
  function prepareClass() {
    const w=activeWorld;
    students=[w.student108,w.sanya108,w.alexey108,w.misha108,w.frontStudent108,
      w.kira108,w.ksyusha108,w.sonya108,w.valya108,w.masha108,w.eva108,w.boris108,
      w.andrey108,w.alan108,w.denis108,w.vlad108,w.bogdan108];
    equipment.showDesk(true);
  }
  function greeting() {
    // Reverse each student's own chair and hip animation. The offsets keep the class in sync
    // with the command without making all seventeen students move on the same frame.
    function stand(amount,seconds) {
      students.forEach((student,i)=>{
        const {sequence,seated,schedule,root,model,chair}=student;
        const rise=characterEase((amount-(i*7%17)*.01)/.84);
        const state=sequence.sample(lerp(schedule.duration,schedule.sitAt,rise),seated);
        root.visible=true;
        root.position.set(state.x,0,state.z);
        root.rotation.y=state.yaw;
        chair.position.x=state.chairPosition;
        model.pose({...state,time:seconds+i*.52,look:.06*Math.sin(seconds+i)});
      });
    }
    function classroom(seconds) {
      C.position.set(21.96,1.96,-6.78);
      actors.lookAt(16.55,1.27,-7.12-.30*Math.sin(seconds*.6));
    }
    sequence([
      voice(7,(t,s)=>{
        speaking(t,s);
        stand((s-.4)/1.65,s);
        if(s>.5)classroom(s);
      }),
      voice(8,(t,s)=>{
        stand((s+1.25)/1.65,s+1.65);
        speaking(t,s);
        if(s<4.4)classroom(s+1.65);
      }),
      voice(9,(t,s)=>{
        stand(1-(s-2.16)/1.7,s+11);
        speaking(t,s);
        if(s>1.95&&s<4.48)classroom(s);
      })
    ],takeSeat);
  }
  function giveName(value) {
    const normalized=value.normalize('NFKC').toLocaleLowerCase('ru').trim().replace(/\s+/gu,' ');
    const words=normalized.split(/[^\p{L}\p{N}]+/u);
    if(words.some(word=>['голда','коч','кобилджон','кабелджон'].includes(word))){
      sequence([voice(5,speaking)],restart);
      return;
    }
    story.rollCallName=value;
    story.toldTruth=normalized==='егор соколов';
    if(story.toldTruth)takeSeat();
    else sequence([voice(6,speaking)],takeSeat);
  }
  function rollCall() {
    ask('Как представиться Екатерине?',[
      ['truth','Егор Соколов'],['custom','Свой вариант']
    ],choice=>{
      if(choice==='truth')giveName('Егор Соколов');
      else askName(giveName,rollCall);
    });
  }
  function enter() {
    story.arrival108=gameTime.get().minuteOfDay;
    story.late3=story.arrival108>480;
    advance(480);
    activeWorld.updateCharacters(null,true);
    door().setOpen(true,true);
    prepareClass();
    if(story.late3)sequence([voice(4,speaking)],rollCall);
    else {
      ring(true);
      greeting();
    }
  }
  function atLaptop(seconds,sitting=1) {
    const model=equipment.teacher(false,seconds,sitting,false);
    if(sitting===1){
      model.names.head.rotation.y=.07*Math.sin(seconds*1.2);
      model.names.head.rotation.x=.29+.056*Math.sin(seconds*1.6);
      for(const [i,hand] of [model.names.handL,model.names.handR].entries()){
        hand.rotation.x+=.105*Math.sin(11*seconds+i*2.7);
      }
    }
    return model;
  }
  function talkToBogdan(t,seconds) {
    atLaptop(seconds);
    actors.bogdan(1,seconds);
    actors.lookAtHead(activeWorld.bogdan108.model);
  }
  function takeSeat() {
    // Travel down the clear aisle in first person, then lower the view onto Egor's chair.
    const path=[[21.6,-5.2],[21.6,-6.6],[16.18,-6.6],[16.18,-7.92]];
    const eye=PLAYER_CHARACTER.eyeHeight-playerAvatar.model.standingHeight+.535;
    sequence([
      wait(5.36,(t,s)=>{
        if(s<2.45)actors.walk(teacher(),toLaptop,s/2.45,s,focus);
        else atLaptop(s,characterEase((s-2.45)/1.32));
        const p=t*8.14;
        const i=p<1.4?0:p<6.82?1:2;
        const f=(p-[0,1.4,6.82][i])/[1.4,5.42,1.32][i];
        const [x,z]=path[i], [endX,endZ]=path[i+1];
        C.position.set(lerp(x,endX,f),1.68+.018*Math.sin(s*10),lerp(z,endZ,f));
        actors.lookAt(16.18,1.24,-6.6-1.55*characterEase((t-.53)/.28));
      }),
      wait(1.32,(t,s)=>{
        const sit=characterEase(t);
        C.position.set(lerp(16.18,16.665+PLAYER_CHARACTER.eyeForward,sit),lerp(1.68,eye,sit),-7.945);
        actors.lookAt(16.9+3.9*sit,1.17,-8.2+.9*sit);
        atLaptop(s+5.36);
      }),
      {...wait(2.12,(_,s)=>camera([21.67,1.37,-7.78],atLaptop(s+6.68))),start:actors.sit}
    ],()=>{
      actors.sit();
      advance(484);
      sequence([voice(10,talkToBogdan),voice(11,talkToBogdan),voice(12,talkToBogdan)],()=>{
        ask('Что ответить Богдану?',[
          ['help','Я тебе помогу с оценками.'],
          ['refuse','Не мешай. Каждый сам за себя.']
        ],choice=>{
          story.choices={...story.choices,bogdanGrades:{day:3,answer:choice,
            effect:choice==='help'?'positive':'negative'}};
          go('algorithms');
          teach();
        });
      });
    });
  }
  function restoreBoard() {
    board??=createAlgorithmsBoard(activeWorld);
    board.connect(1);
    if(story.englishHomework)board.english(29);
    else board.write(56);
  }
  function english() {
    if(!board)restoreBoard();
    advance(530);
    activeWorld.updateCharacters(null,true);
    prepareClass();
    lesson=createEnglishLesson({story,go,actors,scene,layer,equipment,board,students,advance,ring,recess,
      finished(){
        lesson.dispose();
        lesson=null;
        story.englishHomework=true;
        go('afterEnglish');
        dismissal();
      }});
    lesson.start();
  }
  function dismissal(){
    const replay=!students.length;
    if(replay){
      restoreBoard();
      prepareClass();
      actors.sit();
      ring(false);
      recess.start();
    }
    door().setOpen(true,true);
    recess.announcement(()=>{
      students=[];
      equipment.reset();
      actors.stand();
      story.mathCancelled=true;
      go('return3');
    },replay);
  }
  function touchScreen(position,seconds,strength=1,crouch=0) {
    const model=teacher();
    const {x,z}=board.centre;
    const lateral=clamp(position.z-z+.31,-.58,.92);
    actors.face(model,x-.415,z+lateral,x,z+lateral,seconds);
    const wrist=model.root.worldToLocal(position.clone());
    wrist.z-=.065;
    const lean=crouch*.72;
    model.pose({classroom:true,time:seconds,height:model.standingHeight-.32*crouch,
      lean,headPitch:.48*crouch-.38*(position.y-1.48),look:.13,
      handTargets:[null,{x:wrist.x,y:wrist.y,z:wrist.z,weight:strength,flex:-.16}]});
  }
  function boardView() {
    const {x,y,z}=board.centre;
    const distance=Math.max(.99,1.53/C.aspect);
    C.position.set(x-distance,y+.05,z);
    actors.lookAt(x,y-.117,z);
  }
  function write(time) {
    const {x,z}=board.centre;
    const tip=board.write(time);
    if(tip)touchScreen(tip,time);
    else actors.face(teacher(),x-.53,z+1.02,...focus,time,0,0,0,true);
    // Cut to the display itself for small text, keeping its bottom edge above the subtitles.
    const close=time>=8.8&&time<20.8||time>=26.8;
    if(close){
      teacher().root.visible=false;
      boardView();
    } else {
      C.position.set(x-1.78,1.67,z-.31);
      actors.lookAt(x,1.48,z+.09);
    }
  }
  function animateClass(now) {
    if(currentLocation!=='college1'||!scene.busy)return;
    for(const [i,student] of students.entries()){
      if(!student.root.visible||student===activeWorld.bogdan108)continue;
      const time=now/1000+i*1.51;
      const {head,body}=student.model.names;
      head.rotation.y=.13*Math.sin(time*.83)+.05*Math.cos(time*1.7);
      head.rotation.x=.05*Math.sin(time*1.22);
      body.scale.y=1+.003*Math.sin(time*1.68);
    }
  }
  function plugIn() {
    const {x,z}=board.centre;
    return [
      wait(2.2,(t,s)=>{
        actors.walk(teacher(),[[23.01,-8.93],[22.92,-7.83],[x-.415,z+.265]],t,s,[x,z+.265]);
        C.position.set(20.75,1.49,-6.78);
        actors.lookAt(x-.46,1.22,z);
      }),
      wait(2.65,(t,s)=>{
        const bend=characterEase(t/.32)*characterEase((1-t)/.33);
        const plug=board.connect(characterEase((t-.33)/.26));
        touchScreen(plug,s,bend,bend);
        C.position.set(x-1.41,.86,z-.98);
        actors.lookAt(x-.19,.73,z);
        if(t>.64)board.desktop();
      }),
      wait(2.58,(t,s)=>{
        const press=characterEase((t-.3)/.37)*characterEase((1-t)/.23);
        touchScreen(board.app,s,press);
        C.position.set(x-1.44,1.71,z-.55);
        actors.lookAt(x,1.59,z);
        if(t>.73)board.write(0);
      })
    ];
  }
  function visitors() {
    const curator=activeWorld.teacher110.model;
    const route=[[23.3,-3.17],[21.6,-3.17],[21.6,-5.18],[21.84,-6.17]];
    function address(t,s) {
      actors.face(curator,21.84,-6.17,...focus,s,0,0,0,true);
      camera([19.94,1.55,-6.84],curator);
    }
    const entrance=voice(18,(t,s)=>{
      actors.walk(curator,route,t,s,focus);
      camera(t<.48?[19.98,1.55,-3.4]:[19.6,1.52,-6.52],curator);
    });
    entrance.start=()=>{
      advance(517);
      door().setOpen(true,true);
      actors.face(teacher(),22.71,-7.94,21.6,-5.1,0);
    };
    const announcement=voice(19,address);
    announcement.start=()=>{story.electionAnnounced=true;};
    const bellTask=wait(2.18,(t,s)=>{
      actors.face(teacher(),22.71,-7.94,...focus,s);
      camera([20.47,1.5,-7.33],teacher());
    });
    bellTask.start=()=>{
      advance(520);
      ring(false);
      playerNeeds.tutorial('toilet');
    };
    return [
      entrance,announcement,voice(20,address),
      wait(4.1,(t,s)=>{
        actors.walk(curator,route.slice().reverse(),t,s,[24,-3.17]);
        camera([19.72,1.56,-6.31],curator);
        if(t===1)curator.root.visible=false;
      }),
      bellTask,
      voice(21,(t,s)=>{
        actors.face(teacher(),lerp(22.71,front[0],t),lerp(-7.94,front[1],t),...focus,s,0,0,0,true);
        camera([20.32,1.53,-6.65],teacher());
      }),
      equipment.exit(false)
    ];
  }
  function teach() {
    board??=createAlgorithmsBoard(activeWorld);
    if(!students.length)prepareClass();
    actors.sit();
    const reply=story.choices.bogdanGrades.answer==='help'?13:14;
    sequence([
      voice(reply,talkToBogdan),
      {...wait(2.46,(t,s)=>{
        talkToBogdan(t,s);
        remembered.style.opacity=String(characterEase(t*6)*characterEase((1-t)*5));
      }),start:()=>{
        remembered.hidden=false;
        remembered.textContent='Богдан запомнил это';
      }},
      {...voice(15,(t,s)=>{
        const sit=1-characterEase(s/1.44);
        const model=equipment.teacher(false,s,sit,true);
        camera([20.89,1.54,-7.67],model);
      }),start:()=>{
        remembered.hidden=true;
        actors.bogdan(0,0);
        advance(490);
      }},
      ...plugIn(),
      wait(5,(_,s)=>write(s)),
      voice(16,(_,s)=>write(5+s)),
      {...voice(17,(_,s)=>write(21.04+s)),start:()=>advance(501)},
      ...visitors()
    ],()=>{
      actors.stand();
      students=[];
      equipment.reset();
      story.algorithmsHomework=true;
      go('restroom3');
    });
  }
  return {
    enter,teach,english,restoreBoard,animateClass,dismissal,advance,
    suspend(){bell?.pause();recess.suspend();},
    reset(){bell?.pause();recess.dispose();lesson?.dispose();equipment.reset();board?.dispose();remembered.remove();}
  };
}
