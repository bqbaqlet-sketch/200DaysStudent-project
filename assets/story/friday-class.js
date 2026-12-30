// Students vote once. Store the individual ballots so reopening the diary never rerolls the result.
function beginElection5(){
  const names=[...classNames4,'Ульяна'];
  const mix=list=>{for(let i=list.length-1;i>0;i--){
    const j=Math.floor(Math.random()*(i+1));[list[j],list[i]]=[list[i],list[j]];
  }return list;};
  const voters=mix(names.filter(x=>x!=='Егор'&&x!=='Богдан'));
  const others=mix(names.filter(x=>x!=='Ульяна'));
  const slips=voters.map((v,i)=>[v,i<7?'Ульяна':others[i-7]]);
  slips.push(['Богдан','Миша']);
  return {seconds:60,slips:mix(slips),mine:null};
}
function ballotClock5(p){
  const sec=Math.ceil(p.seconds),count=p.slips.filter((_,i)=>60-p.seconds>=(i+1)*55/p.slips.length).length;
  return (sec===60?'1:00':'0:'+String(sec).padStart(2,'0'))+' · '+(count+Number(!!p.mine))+' из '+(p.slips.length+1);
}
function renderBallot5(slot,story){
  const p=story.ballot5;
  const card=document.createElement('div');card.className='leader5';
  card.innerHTML='<h3>Выборы старосты</h3><b></b><div></div>';
  card.querySelector('b').textContent=p.closed?'Итоги объявят в понедельник':ballotClock5(p);
  const grid=card.lastChild;
  if(p.mine||p.closed)grid.textContent=p.mine?'Твой голос · '+p.mine:'Голосование завершено';
  else for(const name of [...classNames4,'Ульяна']){
    const button=document.createElement('button');button.type='button';button.textContent=name;
    button.onclick=()=>{
      if(p.mine||p.closed||p.seconds<=0)return;
      p.mine=name;playerNeeds.save();card.remove();renderBallot5(slot,story);
    };
    grid.append(button);
  }
  slot.prepend(card);
}
function createFridayLesson(ctx,leave){
  const {story,layer,scene,actors,go,guide}=ctx;
  const {wait,sequence}=scene;
  const w=activeWorld,teacher=w.visitor110.model,curator=w.teacher110.model;
  const door=w.interactiveClassroomDoors.find(d=>d.number==='108');
  const equipment=createTuesdayClass(actors,scene,story,()=>{},()=>{});
  const focus=[17,-7.6],front=[22.33,-6.71];
  const route=[[23.43,-3.17],[21.61,-3.17],[21.61,-5.48],front];
  const sick=sickStudents108(5);
  let panel,desks,board,last,disposed=false,painted;
  document.getElementById('storyObjective').hidden=true;
  const hint=document.createElement('div');hint.className='classHint';hint.hidden=true;layer.append(hint);
  actors.sit();guide.hide();
  for(const a of pupils108(w)){
    const pose=a.sequence.sample(a.schedule.duration,a.seated);
    a.root.visible=!sick.includes(a.name);a.root.position.set(pose.x,0,pose.z);a.root.rotation.y=pose.yaw;
    a.chair.position.x=pose.chairPosition;a.model.pose({...pose,time:0});
    a.state.phase='seated';a.root.updateWorldMatrix(true,true);
    if(a.shadow)a.shadow.visible=a.root.visible;
  }
  attendance108(w).refresh(true);equipment.showDesk(true);
  teacher.root.visible=curator.root.visible=false;
  function step(next){go(next);resume();}
  function shot(model,x=20.48,y=1.57,z=-7.23){
    C.position.set(x,y,z);actors.lookAtHead(model);pitch-=.075;
  }
  function frontTalk(model,s,look=focus,talk=true){
    actors.face(model,...front,...look,s,0,0,0,talk);
  }
  function walkIn(model){
    return {...wait(4.35,(t,s)=>{
      actors.walk(model,route,t,s,focus);shot(model,19.26,1.48,-6.81);
    }),start(){door.setOpen(true,true);}};
  }
  function walkOut(model,path){
    return {...wait(4.65,(t,s)=>{
      actors.walk(model,path,t,s,[25,-3.17]);shot(model,19.17,1.53,-6.53);
    }),start(){door.setOpen(true,true);}};
  }
  function need(){
    const kind=story.bookOut5?'pen':'book';
    const matches=id=>id==='school-'+kind||id==='class-'+kind;
    const loan=!playerInventory.items.some(matches);
    return {kind,matches,loan,prompt:kind==='book'?'Достань тетрадь.':'Теперь достань ручку.',
      take(id){
        if(story.step!=='tools5'||story.penOut5||!inventoryUI.opened||kind!==need().kind)return;
        if(loan?id!==null:!matches(id)||!playerInventory.has(id))return;
        story[kind==='book'?'bookOut5':'penOut5']=id||'loan-'+kind;
        inventoryUI.close();playerNeeds.save();
      }};
  }
  function tools(){
    for(const kind of ['book','pen'])if(!playerInventory.has('school-'+kind)&&!playerInventory.owns('class-'+kind))
      playerInventory.packSupply('class-'+kind);
    sequence([{duration:Infinity,start(){
      inventoryUI.expand(true);hint.hidden=false;
    },key(e){if(!e.repeat&&['KeyE','KeyI','Enter','Space'].includes(e.code))inventoryUI.open();},
    animate(t,s){
      equipment.teacher(false,s,1,false);desks.animate(s,0,story.bookOut5?'book':'empty',0,0,false);
      C.position.set(17.49,1.51,-8.73);actors.lookAt(16.77,1.03,-7.28);
      actors.avatarPose.externalView=true;
      const stage=story.bookOut5?'2':'1';
      if(hint.dataset.stage!==stage){
        hint.dataset.stage=stage;
        hint.innerHTML='<b>РЮКЗАК · '+stage+' ИЗ 2</b>Открой рюкзак справа или нажми E.<br>'+need().prompt;
      }
    },completed:()=>!!story.penOut5}],()=>{
      hint.hidden=true;inventoryUI.close(true);actors.avatarPose.externalView=false;step('topic5');
    });
  }
  function showBoard(n,s){
    if(!board){board=createAlgorithmsBoard(w);board.connect(1);}
    const key=n*1000+Math.floor(s*12);
    if(key!==painted){paintSearch5(board,n,s);painted=key;}
  }
  function boardView(){
    const {x,y,z}=board.centre;
    const distance=Math.max(.425*1.37,.902*1.1/C.aspect)/Math.tan(C.fov*Math.PI/360);
    C.position.set(x-distance,y-.078,z);actors.lookAt(x,y-.078,z);
  }
  function lecture(n){
    return fridayVoice(n,(t,s)=>{
      const writing=n===3&&s>9||n===5||n===6&&s>9;
      actors.face(teacher,22.89,-6.19,...(writing?[23.35,-7.05]:focus),s,0,0,0,!writing);
      if(writing)teacher.pose({time:s,handTargets:[null,{x:.15+.14*Math.sin(s*3),y:1.48+.07*Math.sin(6*s),z:.5,weight:1,flex:.08}]});
      showBoard(n,s);
      if(n===3&&s<9||n===4&&s<6||n===6&&s<6||n===8)shot(teacher,20.67,1.6,-6.57);
      else boardView();
    });
  }
  function election(){
    const p=story.ballot5??=beginElection5();
    frontTalk(curator,0,focus,false);actors.sit();
    hint.hidden=false;
    inventoryUI.expand(true);last=performance.now();
    if(!p.closed&&gamePhone.open())gamePhone.show('smartclass');
    hint.textContent=fridayGoals.poll5;
    playerNeeds.save();
  }
  function frame(now){
    if(story.step!=='poll5')return;
    const p=story.ballot5;
    const delta=Math.max(0,(now-last)/1000);last=now;
    if(!p||document.hidden||frontEnd.phase!=='game'||sw<sh||renderingRecovery.blocked)return;
    const prev=Math.ceil(p.seconds);p.seconds=Math.max(0,p.seconds-delta);
    if(prev!==Math.ceil(p.seconds)&&prev%3===0)playerNeeds.save();
    const label=ballotClock5(p);
    if(hint.dataset.label!==label){
      hint.dataset.label=label;hint.innerHTML='<b>SMARTCLASS · '+label+'</b>'+(p.mine?'Голос принят. Ждём остальных.':'Открой дневник на телефоне.');
      const b=document.querySelector('.leader5 b');if(b)b.textContent=label;
    }
    if(p.seconds>0){if(!gamePhone.opened)frontTalk(curator,now/1000,focus,false);return;}
    const votes={};
    for(const [,name] of [...p.slips,['Егор',p.mine]])if(name)votes[name]=(votes[name]||0)+1;
    p.totals=votes;p.winner=Object.keys(votes).sort((a,b)=>votes[b]-votes[a])[0];p.closed=true;
    gamePhone.close();hint.hidden=true;step('dismissal5');
  }
  function resume(){
    const current=story.step;
    if(current!=='greeting5')desks??=createDesignDesks(w,actors);
    if(!['greeting5','tools5'].includes(current))desks.animate(0,current==='topic5'?0:.19,'rest',0,0,false,.19);
    if(['notes5','curator5','poll5','dismissal5'].includes(current))showBoard(8,0);
    switch(current){
      case 'greeting5':
        sequence([walkIn(teacher),fridayVoice(1,(t,s)=>{
          door.setOpen(false,true);frontTalk(teacher,s);shot(teacher);
        }),wait(2,(t,s)=>{
          actors.walk(teacher,[front,[22.94,-7.68],[23.01,-8.93]],t,s,focus);shot(teacher,20.62,1.57,-7.83);
        }),wait(.88,(t,s)=>{equipment.teacher(false,s,characterEase(t),false);shot(teacher,20.62,1.42,-7.83);})],()=>step('tools5'));break;
      case 'tools5':tools();break;
      case 'topic5':
        sequence([fridayVoice(2,(t,s)=>{
          equipment.teacher(false,s,1,true);shot(teacher,20.75,1.35,-8.28);desks.animate(s,.12*t,'rest');
        })],()=>step('heading5'));break;
      case 'heading5':case 'notes5':{
        const title=current==='heading5';
        if(title)equipment.teacher(false,0,1,false);else{actors.face(teacher,22.89,-6.19,...focus,0);boardView();}
        panel=fridayNotebook(ctx,title,()=>step(title?'binary5':'curator5'),(s,k)=>{
          desks.animate(s,title?.14:.19+.81*k,'writing',0,0,true,title?.19*k:.19+.81*k);
        });break;
      }
      case 'binary5':
        sequence([wait(.78,(t,s)=>{equipment.teacher(false,s,1-characterEase(t),false);shot(teacher,20.75,1.43,-8.28);}),
          wait(2.34,(t,s)=>{actors.walk(teacher,[[23.01,-8.93],[22.74,-7.61],[22.89,-6.19]],t,s,focus);shot(teacher);}),
          ...[3,4,5,6].map(lecture),wait(3.25,()=>{showBoard(6,43);boardView();}),lecture(7),lecture(8)
        ],()=>step('notes5'));break;
      case 'curator5':
        actors.face(teacher,22.89,-6.19,21.59,-4,0);
        sequence([walkIn(curator),fridayVoice(9,(t,s)=>{
          door.setOpen(false,true);frontTalk(curator,s);shot(curator,20.08,1.61,-7.38);
        }),fridayVoice(10,(t,s)=>{
          frontTalk(curator,s,[22.89,-6.19]);actors.face(teacher,22.89,-6.19,...front,s);
          C.position.set(21.15,1.6,-5.55);actors.lookAt(22.6,1.46,-6.53);
        }),walkOut(teacher,[[22.89,-6.19],[21.66,-5.34],[21.61,-3.17],[23.6,-3.17]]),
        fridayVoice(11,(t,s)=>{
          door.setOpen(false,true);teacher.root.visible=false;frontTalk(curator,s);shot(curator);
        }),...[12,13].map(n=>fridayVoice(n,(t,s)=>{
          const a=n===12?w.bogdan108:w.misha108;
          a.model.pose({...a.sequence.sample(a.schedule.duration,a.seated),time:s,torsoTurn:n===12?.04:.53,look:n===12?.22:.76,headPitch:-.16+.035*Math.sin(s*6)});
          shot(a.model,...(n===12?[17.69,1.38,-8.07]:[20.92,1.39,-5.84]));
        })),fridayVoice(14,(t,s)=>{frontTalk(curator,s);shot(curator);})],()=>step('poll5'));break;
      case 'poll5':election();break;
      case 'dismissal5':
        sequence([fridayVoice(15,(t,s)=>{frontTalk(curator,s);shot(curator);}),
          {...walkOut(curator,[...route].reverse()),sound:'assets/audio/school-bells/classic-end.mp3',once:true}
        ],()=>{
          gameTime.set(5,8,40);dispose();actors.stand();leave();
        });break;
    }
  }
  function dispose(){
    if(disposed)return;disposed=true;
    panel?.remove();hint.remove();equipment.reset();desks?.dispose();board?.dispose();
    teacher.root.visible=curator.root.visible=false;door.setOpen(true,true);
  }
  return {resume,frame,dispose,get stationery(){return need();},suspend(){last=performance.now();}};
}
