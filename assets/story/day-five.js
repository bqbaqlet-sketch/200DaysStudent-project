const fifthDream=[
  ['','Она была шокирована этими словами.'],
  ['','Объяснила мне, что в мире всё устроено не так. И что люди сторонятся беспорядочных связей.'],
  ['','Она похвалила меня за смелость.'],
  ['','Но после ответила, что мы не можем быть вместе.'],
  ['','И тогда я ушёл. Сел в Porsche GT и начал плакать.'],
  ['','Мне не хотелось запачкать салон автомобиля своими слезами. Но я оказался не готов к жестокости этого мира.'],
  ['Но тут…','Она заметила меня внутри машины. И побежала мне навстречу…'],
  ['','Её глаза были наполнены эмоциями. Она вот-вот собиралась мне что-то сказать.'],
  ['','Я уже представил счастливую жизнь рядом с ней.'],
  ['','И когда она наконец добежала, она сказала мне…'],
  ['','Ты…'],
  ['','Ты что, дурачок? Вылазь из моей машины!']
];
const dayFiveGoals={
  dream5:'',ring5:'Ответь на звонок Богдана.',call5:'Поговори с Богданом.',
  shower5:'Прими душ в ванной.',dress5:'Надень форму из шифонера.',bag5:'Возьми рюкзак с полки над телевизором.',
  leave5:'Выходи из квартиры. Богдан ждёт у колледжа к 07:00.',
  commute5:'Садись на автобус № 1. Встреча у колледжа в 07:00.',
  meet5:'Войди в первый корпус. Богдан ждёт у стойки.',arrival5:'Войди в первый корпус.',
  ...schoolSteps5,...fridayGoals,...homeGoals5
};
function createFifthDay(story,layer,scene,actors,guide,go,interact,in108){
  const {sequence,wait}=scene;
  const phone=createClassPhone(story,()=>{});
  const heading=document.querySelector('#storyObjective span');
  const path='assets/story/day-five/';
  const fatigue=document.createElement('div');
  fatigue.className='morningFatigue';fatigue.setAttribute('aria-hidden','true');fatigue.hidden=true;
  document.body.append(fatigue);
  let contact,thought,prompt,banknote,school,lesson,evening,seatedAt;
  const ctx={story,layer,scene,actors,guide,go,interact,phone,heading};
  function classTime(){
    school?.dispose();school=null;
    fatigue.hidden=true;
    if(story.step==='seated5')go('greeting5');
    lesson=createFridayLesson(ctx,()=>{
      lesson=null;
      go('return5');homeTime();
    });
    lesson.resume();
  }
  function homeTime(){
    fatigue.hidden=true;
    evening=createFridayHome(ctx);evening.resume();
  }
  function placeCamera(k){
    C.position.set(-3.70,1.34+.36*k,-4.94);feetY=0;
    actors.lookAt(-2.36,1.25+.21*k,-4.24);
  }
  function contactCard(){
    if(contact)return;
    contact=document.createElement('div');contact.className='earlyCall';
    contact.innerHTML='<img src="assets/story/day-two/bogdan.webp" alt=""><div><small>06:00 · ВХОДЯЩИЙ ВЫЗОВ</small><b>Богдан</b></div>'+
      '<i aria-hidden="true"><em></em><em></em><em></em><em></em><em></em></i>';
    thought=document.createElement('div');thought.hidden=true;thought.className='egorThought';
    thought.textContent='«6 утра… Какие знакомства? Какие репетиции?»';
    layer.append(contact,thought);
  }
  function clearCall(){
    prompt?.remove();contact?.remove();thought?.remove();
    prompt=contact=thought=null;
  }
  function incoming(){
    scene.reset();go('ring5');
    contactCard();contact.dataset.phase='ring';
    let answered=false;
    prompt=makeGameDialogue('pickUpTitle','Богдан звонит');
    prompt.classList.add('pickUp');prompt.hidden=true;
    const accept=()=>{if(!prompt.hidden){answered=true;prompt.hidden=true;}};
    const [button]=dialogueButtons(prompt,[[true,'Ответить на звонок']],accept);
    button.setAttribute('aria-keyshortcuts','1 Enter Space E');
    layer.append(prompt);
    sequence([{
      ...wait(Infinity,(_,seconds)=>{
        const k=characterEase(Math.min(1,seconds/1.52));
        placeCamera(k);
        scene.eyelids(k*(1-.41*Math.exp(-((seconds-.87)**2)/.023)));
        if(!answered&&seconds>=.72&&prompt.hidden){
          prompt.hidden=false;
          prompt.focus({preventScroll:true});
        }
      }),
      sound:path+'incoming.mp3',volume:.53,completed:()=>answered,
      key(e){if(e.repeat)return;
        if(['Enter','Space','KeyE','Digit1','Numpad1'].includes(e.code))accept();
        else if(e.code==='Tab')button.focus();
      }
    }],()=>{prompt.remove();prompt=null;go('call5');conversation();});
  }
  function conversation(){
    placeCamera(1);contactCard();contact.dataset.phase='live';
    const label=contact.querySelector('small');
    const timer=seconds=>{label.textContent='НА ЛИНИИ  ·  00:'+String(Math.floor(seconds)).padStart(2,'0');};
    const voice=(id,seconds,captions,animate)=>({id:'call5-'+id,file:path+id+'.mp3',dialogue:['Богдан',seconds,captions],animate});
    sequence([
      voice('01',6.270,[[0,'Егорик, здаров!'],[1.93,'Погнали познакомимся со всеми в аудитории?'],[4.66,'Порепетируем немного.']],(_,s)=>{
        timer(s);thought.hidden=s<4.68;
      }),
      wait(2.25,(_,s)=>{timer(6.27+s);thought.hidden=false;}),
      voice('02',5.486,[[0,'Давай в семь уже быть у колледжа.'],[2.2,'Будем встречать всех, кто придёт.'],[4.42,'Жду тебя!']],(_,s)=>{
        timer(8.52+s);thought.hidden=true;
      }),
      wait(1.12,t=>{
        contact.dataset.phase='ended';label.textContent='ВЫЗОВ ЗАВЕРШЁН';
        contact.style.opacity=String(1-characterEase(Math.max(0,(t-.56)/.44)));
      })
    ],()=>{
      clearCall();story.answered5=true;go(morning());update();
    });
  }
  function morning(){
    if(!story.showerDone5)return 'shower5';
    if(playerClothing.equipped!=='uniform')return 'dress5';
    return playerInventory.backpackEquipped?'leave5':'bag5';
  }
  function enterCollege(){
    fatigue.hidden=true;
    heading.textContent='5 СЕНТЯБРЯ  ·  КАБИНЕТ 108';
    if(!Object.hasOwn(schoolSteps5,story.step)){
      story.arrivalMinute5??=gameTime.get().minuteOfDay;
      story.onTime5=story.arrivalMinute5<=420;
      go('reception5');
    }
    school=createCollegeFive(story,layer,scene,actors,guide,go,interact,in108);
    school.resume();
  }
  function update(){
    const world=currentLocation;
    const riding=busTransit.aboard;
    if(evening)return evening.update();
    if(lesson)return;
    if(story.step==='seated5'){
      seatedAt??=performance.now();
      if(performance.now()-seatedAt>=2800)return classTime();
    }
    if(school)return school.update();
    if(world==='college1')return enterCollege();
    fatigue.hidden=!riding&&!['home','entrance4','college'].includes(world)||story.step==='arrival5';
    heading.textContent='5 СЕНТЯБРЯ  ·  ВСТРЕЧА В 07:00';
    let pointer,notice,drop;
    if(world==='apartment'){
      go(morning());
      pointer=({shower5:'shower',dress5:'dress',bag5:'bag',leave5:'leave'})[story.step];
    }else if(world==='entrance4'){
      go('commute5');pointer='stairs';notice='Спустись на первый этаж и выйди во двор.';
    }else if(riding){
      go('commute5');notice='Дождись остановки у колледжа и выйди из автобуса.';
    }else if(world==='home'){
      go('commute5');pointer='bus';
      if(gameCash.balance<BUS_ROUTE.fare){
        pointer='cash';notice='Подбери купюру на тротуаре. Билет стоит 100 ТИККов.';
        if(!banknote?.parent)banknote=gameMoney.nearestDrop(activeWorld);
        for(const [x,z] of [[14.8,8.5],[16.8,8.5],[23,8.5]]){
          if(banknote)break;
          banknote=gameMoney.dropFrom(activeWorld,'home',{id:'fare-five',root:{position:{x,z}},heading:0})?.root;
        }
        drop=banknote?.position;
      }
    }else if(world==='college'){
      if(story.step!=='arrival5')go('meet5');
      pointer='college';
    }else{
      go('meet5');pointer='return';notice='Богдан ждёт у стойки в первом корпусе.';
    }
    guide.render({step:pointer},drop,notice||dayFiveGoals[story.step]);
  }
  function start(){
    if(story.step==='dream5')scene.beginDream(incoming,fifthDream);
    else if(story.step==='ring5')incoming();
    else if(story.step==='call5')conversation();
    else if(Object.hasOwn(homeGoals5,story.step))homeTime();
    else if(Object.hasOwn(fridayGoals,story.step))classTime();
    else if(currentLocation==='college1')enterCollege();
  }
  function handle(target) {
    if(evening)return evening.handle(target);
    if(lesson)return true;
    if(school)return school.handle(target);
    const {action,outfit}=target;
    if(action==='sleepOnSofa'||action==='outfit'&&outfit!=='uniform'||
       action==='exitApartment'&&morning()!=='leave5'||action==='busBoard'&&!canBoard(currentLocation)){
      showNotice(dayFiveGoals[story.step],2300);return true;
    }
    return false;
  }
  function canBoard(origin){if(evening)return evening.canBoard(origin);return origin==='home'&&morning()==='leave5';}
  return {start,handle,phone,canBoard,update,
    get testing(){return ['heading5','tools5','notes5','poll5','pack5'].includes(story.step)||!!evening?.shopping;},
    get stationery(){return lesson?.stationery;},
    get momSick(){return !!evening?.sick;},
    slept(){return evening?.slept()||false;},
    get owns108(){return !evening&&currentLocation==='college1';},
    get emptyCampus(){return !lesson&&!evening&&!['seat5','seated5'].includes(story.step);},
    showered(){if(!evening&&story.step!=='arrival5'){story.showerDone5=true;update();}playerNeeds.save();},
    target(){return evening?.target()||school?.target();},momTime(ms){return evening?.momTime(ms)??ms;},
    clockLimit(){if(evening)return evening.clockLimit();if(lesson)return clockElapsedMs;return school?(4*1440+(story.mishaJoined5===undefined?479:480))*REAL_MS_PER_GAME_MINUTE:Infinity;},
    frame(now){phone.tick(now);lesson?.frame(now);evening?.frame(now);return false;},
    suspend(){school?.suspend();lesson?.suspend();evening?.suspend();},
    reset(){clearCall();fatigue.remove();phone.reset();school?.dispose();lesson?.dispose();evening?.dispose();}
  };
}
