const dayThreeGoals = {
  dream3: '',
  shower3: 'Прими душ в ванной.',
  dress3: 'Надень школьную форму.',
  bag3: 'Возьми рюкзак с полки над телевизором.',
  leave3: 'Выходи из квартиры. Первая пара в 08:00.',
  commute3: 'Езжай на автобусе № 1 в TIMC.',
  computing3: 'Иди в кабинет 108. Первая пара — информатика.',
  algorithms: 'Информатика · Алгоритмы',
  restroom3: 'Сходи в туалет на первом этаже.',
  return108: 'Вернись в кабинет 108.',
  back108: 'Английский язык · Conditionals',
  englishNotes: 'Английский язык · Условные предложения',
  englishCheck: 'Английский язык · Устный опрос',
  englishQuestion: 'Английский язык · Вопросы',
  englishReply: 'Английский язык · Конец пары',
  afterEnglish: 'Вернись в кабинет 108.',
  return3: 'Математику отменили. Возвращайся домой на автобусе № 1.',
  unpack3: 'Поставь рюкзак на полку над телевизором.',
  casual3: 'Переоденься в домашнюю одежду.',
  dinner3: 'Поужинай с мамой. Сядь на свободный стул за столом на кухне.',
  reply3: 'Ответь маме.',
  dishes3: 'Помой две тарелки и две ложки.',
  chat3: 'Открой группу «Без куратора» в WhatsApp.',
  alarm3: 'Поставь будильник на завтра.',
  sleep3: 'Пора спать. Ложись на диван в гостиной.',
  complete: ''
};

function createThirdDay(story,layer,scene,actors,guide,go,in108) {
  const phone=createClassPhone(story,()=>evening.readChat());
  const heading=document.querySelector('#storyObjective span');
  const {sequence,wait,blackout}=scene;
  const classroom=createWednesdayClass(story,layer,scene,actors,go,restart);
  const evening=createThirdEvening(story,layer,scene,actors,guide,go,phone,classroom.advance);
  const morning=['shower3','dress3','bag3','leave3','commute3','computing3'];
  let retryOffered=false;
  let fareNote=null;
  function findFare() {
    if(fareNote?.parent)return fareNote;
    fareNote=gameMoney.nearestDrop(activeWorld);
    if(fareNote||story.foundFare3)return fareNote;
    // Early buses run before pedestrians appear. Leave one lost note on the walk from entrance 4.
    for(const [x,z] of [[14.8,8.5],[16.8,8.5],[23,8.5]]){
      const source={id:'morning-fare',root:{position:{x,z}},heading:0};
      const note=gameMoney.dropFrom(activeWorld,'home',source);
      if(note){fareNote=note.root;break;}
    }
    return fareNote;
  }
  function pickedUp(event) {
    if(fareNote&&!fareNote.parent&&event.detail.reason==='pickup'){
      story.foundFare3=true;
      playerNeeds.save();
    }
  }
  addEventListener('game:cash-change',pickedUp);

  function restart() {
    const checkpoint=story.dayThreeStart;
    // Use the original pockets, wallet, previous choices and wake time, including in tester mode.
    frontEnd.start('story',true,checkpoint);
  }
  function wake() {
    const mother=offset=>(t,seconds)=>actors.mom(true,offset+seconds);
    const first=thirdVoice(1,(t,seconds)=>{
      actors.mom(true,seconds);
      scene.eyelids(characterEase(t*1.3)*(.81+.19*Math.cos(t*4*Math.PI)));
    });
    first.start=()=>gamePhone.alarm.ring(story.tone||gamePhone.alarm.snapshot().tone);
    sequence([
      first,thirdVoice(2,mother(1.31)),thirdVoice(3,mother(4.86)),
      wait(.44,blackout),
      wait(.4,()=>{
        blackout(1);
        activeWorld.updateCharacters(null,true);
        C.position.set(-3.7,1.7,-4.94);
        feetY=0;
        actors.lookAt(-2.36,1.46,-4.24);
      }),
      wait(.74,t=>blackout(1-characterEase(t)))
    ],()=>go('shower3'));
  }
  function start() {
    if(story.completed)return;
    if(story.step==='dream3') {
      // Take the snapshot before attaching it to the story to avoid recursive saves.
      story.dayThreeStart=JSON.parse(JSON.stringify(playerNeeds.capture({...story})));
      scene.beginDream(wake,thirdDream);
    }
    if(story.step==='algorithms')classroom.teach();
    if(story.algorithmsHomework&&currentLocation==='college1')classroom.restoreBoard();
    if(story.step==='afterEnglish'&&currentLocation==='college1')classroom.dismissal();
    if(evening.active)evening.start();
    if(['back108','englishNotes','englishCheck','englishQuestion','englishReply'].includes(story.step)){
      if(currentLocation==='college1')classroom.english();
      else go('return108');
    }
  }
  function taskAtHome() {
    if(!story.showered3)return 'shower3';
    if(playerClothing.equipped!=='uniform')return 'dress3';
    if(!playerInventory.backpackEquipped)return 'bag3';
    return 'leave3';
  }
  function route() {
    const step=story.step;
    let pointer=step, text=dayThreeGoals[step];
    const world=currentLocation;
    if(world==='apartment'){
      pointer=({shower3:'shower',dress3:'dress',bag3:'bag',leave3:'leave'})[step];
    } else if(world==='entrance4'){
      pointer='stairs';
      text='Спустись на первый этаж и выйди из подъезда.';
    } else if(busTransit.aboard) {
      text='Дождись остановки у колледжа и выйди из автобуса.';
    } else if(world==='home'){
      const short=gameCash.balance<BUS_ROUTE.fare;
      pointer=short?'cash':'bus';
      if(short)text='Не хватает денег на проезд. Осмотрись на тротуаре и подбери купюру.';
    } else if(world==='college2'){
      pointer='return';
      text='Выйди из второго корпуса и иди в первый.';
    } else if(world==='college1'){
      if(step==='computing3')pointer='to108';
      if(step==='restroom3')pointer='restroom';
    }
    heading.textContent=morning.includes(step)?'ТРЕТЬЕ СЕНТЯБРЯ':'ПЕРЕМЕНА';
    guide.render({step:pointer},pointer==='cash'?findFare()?.position:null,text);
  }
  function update() {
    const world=currentLocation;
    if(evening.active)return evening.update();
    if(story.step==='afterEnglish'&&in108())return classroom.dismissal();
    if(irinaAttendance.blocked()&&world==='college'&&!collegeAdmission.pending){
      if(!retryOffered){
        retryOffered=true;
        guide.hide();
        scene.ask(irinaAttendance.restriction(),[[true,'Начать третий день заново']],restart);
      }
      return;
    }
    if(morning.includes(story.step)){
      if(world==='apartment')go(taskAtHome());
      else if(world==='home'||world==='entrance4'||busTransit.aboard)go('commute3');
      else go('computing3');
      if(in108()){
        guide.hide();
        classroom.enter();
        return;
      }
    }
    if(story.step==='restroom3'&&world==='college1'&&playerNeeds.readings.toilet===100)go('return108');
    if(story.step==='return108'&&in108()){
      go('back108');
      classroom.english();
      return;
    }
    if(!scene.busy)route();
  }
  function handle(target) {
    if(story.completed)return false;
    if(evening.active)return evening.handle(target);
    if(target.action==='sleepOnSofa'){
      showNotice(dayThreeGoals[story.step],2800);
      return true;
    }
    if(target.action==='exitCollege1'&&['return108','restroom3'].includes(story.step)){
      showNotice(dayThreeGoals[story.step],2700);
      return true;
    }
    return false;
  }
  return {
    start,update,handle,phone,
    target(){return null;},
    showered(){story.showered3=true;update();playerNeeds.save();},
    momTime(ms){return evening.momTime(ms);},
    get testing(){return evening.washing;},
    frame(now){phone.tick(now);classroom.animateClass(now);return false;},
    clockLimit(){return evening.clockLimit();},
    canBoard(origin){return story.completed||(evening.active?story.step==='return3'&&origin==='college':origin==='home');},
    suspend(){classroom.suspend();evening.suspend();},
    reset(){removeEventListener('game:cash-change',pickedUp);phone.reset();classroom.reset();evening.dispose();}
  };
}
