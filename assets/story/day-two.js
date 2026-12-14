const dayTwoGoals={
 tanya:'Досмотри сон.',
 wash:'Умойся у раковины в ванной. Это займёт 3 игровые минуты.',
 dress2:'Надень форму из шифонера.',
 bag2:'Надень рюкзак у телевизора.',
 door2:'Пора выходить. Подойди к двери квартиры.',
 breakfast:'Позавтракай с мамой. Сядь у кухонного окна.',
 commute:'Иди на остановку и садись в автобус № 1 до колледжа.',
 toMath:'В 08:00 математика в кабинете 108. Займи место рядом с Богданом.',
 recess:'Перемена до 08:50. Можно прогуляться. На информатику возвращайся в 108-й.',
 test:'Входная работа по информатике.',
 field:'Пары закончились. После перемены в 09:40 сбор на поле. Встань в строй.',
 laps:'Пробеги 10 кругов внутри поля.',
 bread:'Купи маме хлеб за 50 ТИККов в «Продуктах» у колледжа или по дороге домой.',
 returnHome:'Хлеб куплен. Садись в автобус № 1 и возвращайся домой.',
 casual2:'Дома переоденься в домашнюю одежду.',
 unpack:'Положи рюкзак на полку над телевизором.',
 cleanUp:'Прими душ после тренировки.',
 chat:'Открой WhatsApp и почитай, что пишут в группе «Без куратора».',
 grade:'Посмотри свою оценку по информатике в SmartClass → Оценки.',
 alarm2:'Включи будильник на завтра в телефоне.',
 night:'Будильник включён. Пора спать на диване в гостиной.',
 complete:'Второй день завершён.'
};
function createSecondDay(story,layer,scene,actors,guide,interact,go,in108,distance){
 const {sequence,wait,blackout}=scene;
 let breakfastStart=null;
 const minute=()=>gameTime.get().minuteOfDay;
 const heading=document.querySelector('#storyObjective span');
 const morning=['wash','dress2','bag2','door2'];
 const ordered=Object.keys(dayTwoGoals);
 const fieldPath=[[-6.9,-7],[0,-7],[0,23.98],[-15.95,23.98],[-15.95,21.5],[-19.9,21.5],[-33.9,21]];
 const sidewalk=[...fieldPath.slice(2).reverse(),[0,33],[3,40],[3,44.48],[45.2,44.48]];
 const grocery=[[70.625,44.48],[70.625,40.11],[70.625,39.55],[66.65,39.55],[66.65,38.67]];
 const before=key=>ordered.indexOf(story.step)<ordered.indexOf(key);
 const homeward=()=>['bread','returnHome'].includes(story.step);
 const hasBread=()=>playerInventory.has('food-bread');
 let bell=null,drop=null,warning=false;
 function clock(value){
  clockElapsedMs=(1440+value)*REAL_MS_PER_GAME_MINUTE;
  clockFrame=null;publishGameClock();applyGameLighting(activeWorld);
 }
 function ring(start){
  bell?.pause();
  bell=new Audio('assets/audio/school-bells/classic-'+(start?'start':'end')+'.mp3');
  bell.volume=.35*(window.gameAudio?.debug?.volumes?.sfx??1);
  bell.play().catch(()=>{});
 }
 const room=createTuesdayClass(actors,scene,story,clock,ring);
 const sport=createClassRun(story,actors,scene,go,clock);
 const phone=createClassPhone(story,evening);
 const test=createComputingTest(layer,story,()=>{
  room.collect(()=>{
   go('field');
   showNotice('До сбора на спортивном поле 10 минут. После тренировки можно домой.',5500);
  });
 });
 function start(){
  const step=story.step;
  if(step==='complete'){document.getElementById('storyObjective').hidden=true;return;}
  if(step==='laps'&&story.laps>=10)story.laps=10;
  if(step==='tanya'){
   if(playerInventory.backpackEquipped)playerInventory.unequipBackpack();
   if(minute()>420||gameTime.get().day!==2){story.earlyWake=true;clock(420);}
   scene.beginDream(()=>{
    C.position.set(-3.7,1.7,-4.94);actors.lookAt(-2.36,1.46,-4.24);
    sequence([{...wait(2.62,t=>scene.eyelids(Math.min(1,t*1.4)*(.78+.22*Math.cos(4*Math.PI*t)))),
      start:()=>gamePhone.alarm.ring(story.tone||gamePhone.alarm.snapshot().tone)}],()=>{
     go('wash');activeWorld.updateCharacters(null,true);
     showNotice(story.earlyWake?'2 сентября. Сегодня ранний подъём в 07:00, чтобы успеть к первой паре.':'2 сентября. На этот раз успею.',4200);
    });
   },tanyaDream);
  }else if(step==='test'){room.testDesk();test.open();}
  else if(step==='breakfast')activeWorld.dining.reset();
 }
 function momTime(ms){
  if(story.completed)return ms;
  const local=ms/REAL_MS_PER_GAME_MINUTE;
  if(morning.includes(story.step)||story.step==='tanya')return (1440+436+local%3)*REAL_MS_PER_GAME_MINUTE;
  if(story.step==='breakfast'){
   breakfastStart??=ms;
   return (1440+440)*REAL_MS_PER_GAME_MINUTE+Math.min(145000,Math.max(0,ms-breakfastStart));
  }
  return ms;
 }
 function wash(){
  scene.ask('Умыться? Это займёт 3 игровые минуты.',[[true,'Да'],[false,'Нет']],yes=>{
   if(!yes)return;
   sequence([wait(.25,blackout),secondVoice('sink',()=>blackout(1)),wait(.38,t=>blackout(1-t))],()=>{
    gameTime.shift(3);
    if(story.step==='wash')go('dress2');
   });
  });
 }
 function breakfast(){
  sequence([secondVoice(2,(_,t)=>actors.mom(false,t))],()=>{
   activeWorld.dining.reset();go('breakfast');
   breakfastStart=clockElapsedMs;
   const cam=C.position.clone(),az=yaw,el=pitch;
   sequence([wait(6.85,(t,s)=>{
    activeWorld.mom.update(clockElapsedMs+s*1000,null,true);
    C.position.set(4.64,1.55,1.93);actors.lookAtHead(activeWorld.mom.model);
   })],()=>{
    breakfastStart-=6850;C.position.copy(cam);yaw=az;pitch=el;activeWorld.updateCharacters(null,true);
   });
  });
 }
 function eat(){
  const dining=activeWorld.dining,state=dining.state;
  if(state.phase==='eating'&&state.progress>=.12&&!story.reminded){
   let elapsed=0;
   const atTable=(t,s)=>{
    const dt=Math.min(.3,Math.max(0,s-elapsed));elapsed=t===1?0:s;
    dining.update(dt);
    activeWorld.mom.update(clockElapsedMs+s*1000,null,true);
    actors.lookAtHead(activeWorld.mom.model);
   };
   sequence([secondVoice(3,atTable),secondVoice(4,atTable)],()=>{story.reminded=true;});
  }
  if(!dining.occupied&&state.progress===1&&story.reminded)go('commute');
 }
 function classStart(){
  if(story.step==='toMath')room.math(()=>{
   go('recess');showNotice('Перемена! В 08:50 информатика в 108-м. Сегодня звонок тебя дождётся.',6000);
  });
  else room.computing(()=>{go('test');room.testDesk();test.open();});
 }
 function backHome(){
  clock(1080);
  const mother=(_,s)=>actors.mom(false,s);
  sequence([secondVoice(31,mother),secondVoice(32,mother),secondVoice(33,mother)],()=>{
   playerInventory.use(playerInventory.slots.indexOf('food-bread'));
   go('casual2');activeWorld.updateCharacters(null,true);
  });
 }
 function evening(){
  if(story.step==='chat'&&story.discussed)go('grade');
  if(story.step==='grade'&&story.sawGrade){
   clock(1320);go('alarm2');
  }
  if(story.group&&!scene.busy)playerNeeds.save();
 }
 function canBoard(origin){
  return story.completed||story.step==='commute'&&origin==='home'||homeward()&&origin==='college';
 }
 function clockLimit(){
  if(story.completed||busTransit.aboard)return Infinity;
  const limit=before('commute')?438:story.step==='toMath'?480:story.step==='recess'?530:
   story.step==='field'?580:story.step==='laps'?619:homeward()?1079:before('alarm2')?1319:1439;
  return (1440+limit)*REAL_MS_PER_GAME_MINUTE;
 }
 function needCash(){
  if(busTransit.aboard)return false;
  if(currentLocation==='home')return gameCash.balance<(story.step==='commute'?BUS_ROUTE.fare:story.step==='bread'?50:0);
  return currentLocation==='college'&&homeward()&&gameCash.balance<BUS_ROUTE.fare+(hasBread()?0:50);
 }
 function findMoney(){
  if(drop?.parent?.parent===activeWorld.scene&&drop.visible)return;
  drop=gameMoney.nearestDrop(activeWorld);
  if(drop)return;
  const pedestrians=activeWorld.pedestrians?.actors.filter(a=>a.active&&a.root.visible)
   .sort((a,b)=>a.root.position.distanceToSquared(C.position)-b.root.position.distanceToSquared(C.position));
  for(const person of pedestrians||[]){
   if(distance(person.root.position.x,person.root.position.z)>23)break;
   const money=gameMoney.dropFrom(activeWorld,currentLocation,person);
   if(money){drop=money.root;break;}
  }
 }
 function target(){
  if(currentLocation==='apartment'&&activeWorld.roomAt(C.position.x,C.position.z)==='Ванная'&&distance(-3.64,1.88)<1.76&&Math.sin(yaw)>.5)
   return interact('washFace','Умыться','Умыться у раковины');
  if(['toMath','recess'].includes(story.step)&&in108()&&distance(16.665,-7.945)<1.6)
   return interact('classSeat','Сесть','Сесть за парту и дождаться звонка');
  if(currentLocation==='college'){
   if(story.step==='field'&&distance(...sport.lineup)<1.4)return interact('lineup','В строй','Встать на своё место');
   if(story.step==='laps')return interact('autoRun',sport.auto?'Вручную':'Автобег',sport.auto?'Выключить автобег':'Бежать по меткам');
  }
  return null;
 }
 function handle(target){
  const action=target.action,step=story.step;
  function stop(message){showNotice(message||dayTwoGoals[story.step],3500);return true;}
  if(action==='washFace'){wash();return true;}
  if(story.completed)return false;
  if(action==='classSeat'){classStart();return true;}
  if(action==='lineup'){sport.begin();return true;}
  if(action==='autoRun'){
   const {x,z}=C.position;
   if(!sport.auto&&(z<8.5||z>34||x< -35||x> -19.85))return stop('Вернись на поле, чтобы включить автобег.');
   sport.toggle();return true;
  }
  if(action==='diningSit'&&morning.includes(step))return stop();
  if(action==='diningExit'&&step==='breakfast'&&activeWorld.dining.state.progress<1)return stop('Сначала доешь завтрак.');
  if(action==='outfit'&&before('casual2')&&target.outfit!=='uniform')return stop('В колледж нужна форма.');
  if(action==='exitApartment'){
   if(step==='door2'||step==='commute'){
    if(!playerInventory.backpackEquipped)return stop(dayTwoGoals.bag2);
    if(playerClothing.equipped!=='uniform')return stop(dayTwoGoals.dress2);
    if(step==='door2'){breakfast();return true;}
    return false;
   }
   return stop();
  }
  if(action==='enter'&&!hasBread())return stop(step==='bread'?dayTwoGoals.bread:null);
  if(action==='sleepOnSofa'&&(step!=='night'||!gamePhone.alarm.snapshot().enabled))return stop();
  if(action==='busBoard'&&!canBoard(currentLocation))return stop();
  if(action==='enterCollege2'&&step==='toMath')return stop();
  if(action==='exitCollege1'&&step==='toMath')return stop();
  if((action==='enterCollege1'||action==='enterCollege2')&&step==='laps')return stop();
  return false;
 }
 function showRoute(){
  const step=story.step,world=currentLocation;
  let text=dayTwoGoals[step],route=null;
  let mapped=({dress2:'dress',bag2:'bag',door2:'money',commute:world==='apartment'?'leave':world==='entrance4'?'stairs':'bus',
   casual2:'casual',cleanUp:'shower',night:'sleep',returnHome:'return'})[step]||step;
  const via=(name,path,height=1)=>route={name,path,height};
  if(busTransit.aboard)text='Дождись своей остановки и выйди из автобуса.';
  else if(needCash()){
   if(world==='college'&&(C.position.x<0||C.position.z<38))via('К выходу',sidewalk);
   else findMoney();
   text='Не хватает наличных. Подбери деньги, которые роняют прохожие.';
   if(route)text='Выйди к тротуару у колледжа. Подбери деньги на проезд и хлеб.';
   else if(drop)via('100 ТИККов',[[drop.position.x,drop.position.z]],.2);
   else if(world==='home')mapped='cash';
   else via('Тротуар',sidewalk);
  }else if(step==='breakfast'){
   if(activeWorld.dining.occupied)text=activeWorld.dining.state.progress===1?'Встань из-за стола. Пора в колледж.':'Позавтракай с мамой.';
  }else if(step==='commute'&&world==='apartment')text='Выйди из квартиры. Не забудь про хлеб на обратном пути.';
  else if(step==='toMath'||step==='recess'){
   if(step==='recess'&&minute()>=528)text='Скоро звонок! Возвращайся в кабинет 108. Сегодня опоздать невозможно.';
   if(world==='college1')mapped=in108()?'seat':activeWorld.interactiveClassroomDoors.find(d=>d.number==='108')?.open?'to108':'knock';
   if(world==='college2')mapped='return';
  }else if(step==='field'){
   if(world==='college2')mapped='return';
   if(world==='college')via('Построение',fieldPath);
  }else if(step==='laps'){
   text='Круги · '+story.laps+' из 10. '+(sport.auto?'Автобег включён.':'Беги по меткам или включи автобег.');
   via(story.gate?'Поворот':'Старт', [sport.point()],.35);
  }else if(step==='bread'){
   if(world==='college')via('Продукты',[...sidewalk,...grocery]);
   if(world==='home')via('Продукты',[[135,-18],[135,-10.7],[88.625,-10.7],[88.625,-1.75],[88.625,-1.2],[92.6,-1.2],[92.6,-.31]]);
  }else if(step==='returnHome'){
   if(world==='college'){
    const fromShop=[[66.65,39.55],[70.625,39.55],[70.625,41],[70.625,44.48]];
    const path=C.position.x<60?[...sidewalk,[70.625,44.48]]:fromShop;
    via('Автобус домой',[...path,[71.7,49.6],[71.7,67.6],[62.7,66.7]]);
   }
   if(world==='home'||world==='entrance4')text='Отнеси хлеб маме в квартиру 33.';
   if(world==='home'&&activeWorld.groceryStore?.inside(C.position.x,C.position.z))
    via('К выходу',[[92.6,-1.2],[88.625,-1.2],[88.625,-3.4]]);
  }
  if(world==='college1'&&homeward())mapped='field';
  if(world==='college2'&&homeward())mapped='return';
  const title=before('toMath')?'ВТОРОЕ СЕНТЯБРЯ':before('field')?'КАБИНЕТ 108':before('bread')?'ФИЗКУЛЬТУРА':'ПОСЛЕ ЗАНЯТИЙ';
  if(heading.textContent!==title)heading.textContent=title;
  guide.render({step:mapped,route},null,text);
 }
 function update(){
  if(story.completed)return;
  const step=story.step,w=currentLocation;
  if(step==='dress2'&&playerClothing.equipped==='uniform')go('bag2');
  if(story.step==='bag2'&&playerInventory.backpackEquipped)go('door2');
  if(step==='breakfast')eat();
  if(step==='commute'&&w==='college'&&!busTransit.aboard){
   clock(Math.max(465,Math.min(minute(),474)));go('toMath');
  }
  if(w==='college1'){room.corridor(story.step);room.animateClass(performance.now());}
  if(step==='recess'&&minute()>=528&&!warning){
   warning=true;showNotice('Через две минуты информатика. Возвращайся в 108-й.',4300);
  }
  if((step==='toMath'&&minute()>=480||step==='recess'&&minute()>=530)&&in108())return classStart();
  if(step==='field'&&w==='college'&&distance(...sport.lineup)<40){
   sport.line(performance.now()/1000);
   if(distance(...sport.lineup)<.67)return sport.begin();
  }
  if(step==='laps'&&w==='college')sport.run(performance.now());
  if(homeward()&&!busTransit.aboard){
   if(step!=='laps'&&w==='college'&&story.departed!=null&&distance(...sport.lineup)<45)sport.run(performance.now());
   if(hasBread()){
    go('returnHome');
    if(w==='apartment')return backHome();
   }else go('bread');
  }
  if(step==='casual2'&&playerClothing.equipped==='casual'){
   phone.invite();go('unpack');
  }
  if(story.step==='unpack'&&!playerInventory.backpackEquipped)go('cleanUp');
  if(step==='alarm2'&&gamePhone.alarm.snapshot().enabled)go('night');
  if(step==='night'&&!gamePhone.alarm.snapshot().enabled)go('alarm2');
  if(!scene.busy)showRoute();
 }
 return {start,update,phone,momTime,target,handle,clockLimit,canBoard,
  get auto(){return sport.auto;},get testing(){return test.active;},
  frame(now){
   phone.tick(now);
   if(scene.busy&&!test.active)room.animateClass(now);
   if(test.active){test.tick(now);return true;}
   return false;
  },
  showered(){if(story.step==='cleanUp'){
   go('chat');evening();
  }},
  suspend(){test.suspend();sport.pause();bell?.pause();},
  reset(){test.close();layer.querySelector('#computingPaper')?.remove();phone.reset();room.reset();sport.reset();bell?.pause();}
 };
}
