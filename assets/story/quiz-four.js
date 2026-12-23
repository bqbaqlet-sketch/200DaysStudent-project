const isQuiz4=step=>['computing4','hint4','sanya4','answer4','verdict4'].includes(step);
function createClassQuiz(ctx,pupils){
  const {story,actors,scene,board,equipment,door,layer,setMinute,ring,go,leave}=ctx;
  const {sequence,wait,ask}=scene,voice=continuationVoice;
  const {clamp,lerp}=THREE.MathUtils,ease=characterEase;
  const w=activeWorld,teacher=w.visitor110.model;
  const recess=createClassRecess(layer,scene,actors,()=>pupils);
  const front=[22.33,-6.71],focus=[16.7,-7.7];
  const desk=[front,[22.96,-7.73],[23.01,-8.93]];
  const names=classNames4,arc=2*Math.PI/names.length;
  const students=pupils.map(p=>({p,origin:p.root.getWorldPosition(new THREE.Vector3())}));
  const egor=actors.avatarPose.position.clone();
  let background=null,lastFrame='',angle=0;
  function project(label,rotation=angle,result='',pressed=false){
    const frame=[label,Math.round(rotation*1200),result,pressed].join('/');
    if(lastFrame===frame)return;
    lastFrame=frame;
    board.display(({pen:g,box,text,path})=>{
      box(0,0,1280,604,'#102735');
      if(label==='desktop'){
        text('04 сентября   /   Четверг',66,100,32,'#cfebdf');
        ['Файлы','Доска','Рулетка обвала'].forEach((app,i)=>{
          const x=230+410*i;
          box(x-72,207,144,137,['#f1b663','#6ad8c8','#e46547'][i],25);
          if(i===2)for(let j=0;j<8;j++){
            g.beginPath();g.moveTo(x,275);g.arc(x,275,49,j*Math.PI/4,(j+1)*Math.PI/4);
            g.fillStyle=j%2?'#ffdc80':'#fbf6e5';g.fill();
          }else box(x-41,244,82,63,'#fff7df',8);
          text(app,x,413,36,'#f5faf8',600,'center');
        });
        return;
      }
      box(0,0,1280,65,'#183c49');
      text('Рулетка обвала',43,45,36,'#fff7e4',700);
      text('108   /   Информатика',1232,43,28,'#b9dfd7',500,'right');
      const cx=302,cy=333,r=248;
      g.save();g.translate(cx,cy);g.rotate(rotation);
      names.forEach((name,i)=>{
        g.beginPath();g.moveTo(0,0);g.arc(0,0,r,-arc/2,arc/2);g.closePath();
        g.fillStyle=name===result?'#ffcb67':['#28776f','#305477','#a4473c','#226072','#6c4867','#36636a'][i%6];g.fill();
        g.strokeStyle='#102735';g.lineWidth=2;g.stroke();
        text(name,r-16,9,26,name===result?'#362b1e':'#fff9e9','bold','right');
        g.rotate(arc);
      });
      g.restore();
      g.beginPath();g.arc(cx,cy,40,0,2*Math.PI);g.fillStyle='#fff1cc';g.fill();
      g.beginPath();g.moveTo(531,cy);g.lineTo(577,cy-24);g.lineTo(577,cy+24);g.fillStyle='#ffcb67';g.fill();
      text(label,906,182,30,'#9ee0d4','600','center');
      text(result||names[(Math.round(-rotation/arc)%18+18)%18],906,299,87,'#fff8e9',700,'center');
      box(734,361,344,86,pressed?'#28776f':'#f9cd7b',43);
      text(pressed?'Выбираем…':'Крутить',906,418,39,pressed?'#fff':'#24383d',700,'center');
      text('18 студентов',906,519,28,'#b6cbd1',500,'center');
    });
  }
  function screen(){
    teacher.root.visible=false;
    const {x,y,z}=board.centre;
    C.position.set(x-Math.max(.93,1.54/C.aspect),y+.025,z);actors.lookAt(x,y-.035,z);
  }
  function press(x,y,t,s){
    const target=board.app.clone().add(new THREE.Vector3(0,(302-y)*.85/604,(x-640)*1.803/1280));
    actors.face(teacher,target.x-.432,target.z+.236,target.x,target.z+.236,s);
    const local=teacher.root.worldToLocal(target.clone());local.z-=.056;
    teacher.pose({classroom:true,time:s,headPitch:.09,handTargets:[null,{...local,weight:ease(t*2.2),flex:-.2}]});
    C.position.set(target.x-1.59,1.69,target.z-.8);actors.lookAt(target.x,1.62,target.z);
  }
  function spin(n,name){
    let initial,goal;
    return {...wait(5.55,(t,s)=>{
      if(s<.71){press(906,402,s/.71,s);return;}
      const k=clamp((s-.71)/3.58,0,1);
      angle=lerp(initial,goal,1-(1-k)**3);
      project('ВОПРОС   '+n+' / 3',angle,k===1?name:'',k<1);
      screen();
    }),start(){
      initial=angle;
      const end=-names.indexOf(name)*arc;
      goal=end+Math.PI*2*(4+Math.ceil((angle-end)/(Math.PI*2)));
      setMinute([0,542,553,564][n]);
      project('ВОПРОС   '+n+' / 3',initial);
    }};
  }
  function pose(k,s,who=null){
    const target=who==='Егор'?egor:students.find(a=>a.p===who)?.origin;
    students.forEach(({p,origin},i)=>{
      const up=who?(p===who?k:0):clamp((k-.007*((i*7)%17))/.88,0,1);
      const state=p.sequence.sample(lerp(p.schedule.duration,p.schedule.sitAt,up),p.seated);
      const turn=target&&p!==who?clamp(Math.atan2(origin.z-target.z,target.x-origin.x),-1.45,1.45)*k:0;
      p.root.visible=true;p.root.position.set(state.x,0,state.z);p.root.rotation.y=state.yaw;
      p.chair.position.x=state.chairPosition;
      p.model.pose({...state,time:s+i*.23,torsoTurn:.36*turn,look:.64*turn+.04*Math.sin(s+i),headPitch:.025*Math.cos(s*1.9+i)});
    });
    const stand=!who||who==='Егор'?k:0;
    const turn=target&&who!=='Егор'?clamp(Math.atan2(egor.z-target.z,target.x-egor.x),-1.45,1.45)*k:0;
    Object.assign(actors.avatarPose,{height:lerp(.535,playerAvatar.model.standingHeight,stand),sitting:1-stand,
      position:egor.clone().add(new THREE.Vector3(.064*stand,0,0)),externalView:true,look:.71*turn,torsoTurn:.29*turn,
      lean:.06*(1-stand),hands:null,grips:null,headPitch:0});
  }
  function wide(){
    C.position.set(21.88,1.86,-6.74);actors.lookAt(16.68,1.27,-7.46);
  }
  function talk(t,s){
    actors.face(teacher,...front,...focus,s,0,0,0,true);
    C.position.set(20.99,1.53,-7.23);actors.lookAtHead(teacher);pitch-=.108;
  }
  function student(who,k,s,side=.37){
    pose(k,s,who);
    const p=who==='Егор'?egor:students.find(a=>a.p===who).origin;
    C.position.set(p.x+1.24,1.44+.13*k,p.z+side);
    if(who==='Егор')actors.lookAt(p.x,1.17+.375*k,p.z);
    else{actors.lookAtHead(who.model);pitch-=.13;}
  }
  function bogdan(t,s){
    const friend=w.bogdan108;
    friend.model.pose({...friend.sequence.sample(friend.schedule.duration,friend.seated),time:s,
      sitting:.999,torsoTurn:.28,look:.84,headPitch:story.step==='sanya4'?-.28:0,lean:.086});
    C.position.set(17.94,1.44,-7.85);actors.lookAtHead(friend.model);pitch-=.093;
  }
  function stopBackground(){background?.pause();background=null;}
  function rollCall(t,s){
    equipment.teacher(false,s,1,false);
    actors.avatarPose.look=-.91;actors.avatarPose.torsoTurn=-.16;
    if(background?.paused&&!background.ended&&s<9.6)background.play().catch(()=>{});
    const v=w.vlad108;
    v.model.pose({...v.sequence.sample(v.schedule.duration,v.seated),time:s,look:.86,torsoTurn:.21});
    bogdan(t,s);
    if(s>4.8&&s<7.59)wide();
  }
  function start(){
    door.setOpen(true,true);actors.sit();equipment.showDesk(true);
    if(story.step!=='computing4'){
      project('ВОПРОС   2 / 3',-names.indexOf('Саня')*arc,'Саня');
      talk(0,0);student(w.sanya108,1,0);
      if(story.step==='hint4')return hint();
      if(story.step==='sanya4')return respond();
      project('ВОПРОС   3 / 3',-names.indexOf('Егор')*arc,'Егор');
      student('Егор',1,0);
      if(story.step==='answer4')return answer();
      return verdict();
    }
    teacher.root.visible=false;
    recess.start();
    sequence([
      wait(8.4,(t,s)=>{recess.chatter(s);wide();}),
      {...wait(4.68,(t,s)=>{
        actors.walk(teacher,[[23.75,-3.16],[21.61,-3.16],[21.61,-5.34],front],t,s,focus);
        pose(ease((s-1.7)/1.73),s);
        if(s>1.88)wide();else{C.position.set(19.76,1.57,-5.57);actors.lookAtHead(teacher);}
      }),start(){recess.stop();setMinute(530);ring(true);}},
      voice(14,(t,s)=>{talk(t,s);pose(1-ease((s-1.72)/1.53),s);if(s>1.73)wide();}),
      voice(15,(t,s)=>{
        pose(0,s);
        if(s<3.4)actors.walk(teacher,desk,s/3.4,s,focus);
        else equipment.teacher(false,s,ease((s-3.4)/1.58));
        C.position.set(20.83,1.5,-7.41);actors.lookAtHead(teacher);
      }),
      {...voice(17,rollCall),start(){
        background=new Audio(voice(16).file);background.volume=.23;
        background.play().catch(()=>{});
      }},
      {...voice(18,(t,s)=>{
        if(s<2.8)equipment.teacher(false,s,1-ease((s-1.1)/1.7),true);
        else actors.walk(teacher,desk.slice().reverse(),Math.min(1,(s-2.8)/3.3),s,focus);
        C.position.set(20.64,1.53,-7.28);actors.lookAtHead(teacher);
        if(s>6.2)talk(t,s);
      }),start(){stopBackground();pose(0,0);}},
      wait(1.1,(t,s)=>press(1238,46,t,s)),
      wait(1.84,(t,s)=>{project('desktop');if(t<.6)screen();else press(1050,282,(t-.6)*2.5,s);}),
      voice(19,(t,s)=>{project('ВОПРОС   1 / 3');if(s<4.7||s>11)screen();else talk(t,s);}),
      voice(20,talk),spin(1,'Влад'),
      voice(21,(t,s)=>{talk(t,s);pose(ease(s/1.42),s,w.vlad108);if(s<2)wide();else if(s<5.6)student(w.vlad108,1,s);}),
      voice(22,(t,s)=>student(w.vlad108,1,s)),
      voice(23,(t,s)=>{talk(t,s);pose(1-ease((s-5.95)/1.56),s,w.vlad108);if(s>5.85)wide();}),
      voice(24,talk),spin(2,'Саня'),
      voice(25,(t,s)=>{talk(t,s);pose(ease((s-2.52)/1.2),s,w.sanya108);}),
      voice(26,(t,s)=>student(w.sanya108,ease((s+.95)/1.2),s)),
      wait(1.47,(_,s)=>student(w.sanya108,1,s+2.59)),
      voice(27,(t,s)=>student(w.sanya108,1,s+4))
    ],()=>{story.vladScore4=90;go('hint4');hint();});
  }
  function hint(){
    ask('Подсказать Сане, где живёт алгоритм?',[
      ['code','В коде, математике и быту.'],['home','Дома и в детской площадке.'],['quiet','Промолчать']
    ],answer=>{
      story.hint4=answer;story.choices={...story.choices,sanyaHint:{day:4,answer,effect:answer==='code'?'positive':answer==='home'?'negative':'neutral'}};
      go('sanya4');respond();
    },{seconds:10,fallback:'timeout'});
  }
  function respond(){
    const a=story.hint4,ok=a==='code';
    const tasks=[];
    if(ok||a==='home')tasks.push(
      voice(ok?'28a':'28b',(t,s)=>{student('Егор',0,s,-.4);actors.avatarPose.look=-.91;actors.avatarPose.lean=.155;}),
      voice(ok?29:30,(t,s)=>student(w.sanya108,1,s))
    );
    else tasks.push(wait(.86,(t,s)=>student(w.sanya108,1,s)));
    tasks.push(voice(ok?32:31,(t,s)=>{
      talk(t,s);const k=1-ease((t-.74)/.26);
      pose(k,s,w.sanya108);if(t>.77)wide();
    }),voice(a==='timeout'?'33-long':33,talk),spin(3,'Егор'),
    wait(1.44,(t,s)=>student('Егор',ease(t),s)),
    voice(34,talk),voice('34b',(t,s)=>{bogdan(t,s);actors.avatarPose.headPitch=.36;}));
    sequence(tasks,()=>{story.sanyaScore4=ok?80:null;go('answer4');answer();});
  }
  function answer(){
    C.position.set(18.29,1.53,-7.92);actors.lookAt(16.72,1.39,-7.90);
    actors.avatarPose.headPitch=.03;
    ask('Сколько основных типов алгоритмов по структуре построения?',[[3,'3'],[4,'4'],[2,'2']],n=>{
      story.answer4=n;story.computingScore4=n===3?90:65;
      go('verdict4');verdict();
    });
  }
  function verdict(){
    const n=story.answer4;
    const tasks=[voice(({3:35,4:36,2:37})[n],(t,s)=>student('Егор',1,s)),voice(n===3?39:38,talk),
      wait(1.36,(t,s)=>student('Егор',1-ease(t),s))];
    if(n===4)tasks.push(voice(40,bogdan));
    tasks.push({...equipment.exit(false,teacher),start(){setMinute(570);ring(false);recess.start();},
      animate(t,s){
        actors.walk(teacher,[front,[21.61,-5.34],[21.61,-3.16],[23.75,-3.16]],t,s,[25,-3.16]);
        recess.chatter(s);wide();if(t===1)teacher.root.visible=false;
      }});
    sequence(tasks,()=>{recess.stop();actors.stand();leave();});
  }
  return {start,suspend(){recess.suspend();background?.pause();},dispose(){stopBackground();recess.dispose();}};
}
