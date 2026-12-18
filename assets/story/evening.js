const eveningLines=[
 null,
 ['Лариса',15.883,[[.43,'Так, группа…'],[2.25,'Меня зовут Лариса. Я директор колледжа.'],
  [5.53,'К сожалению или к счастью, математичка ваша заболела.'],
  [10.47,'Так что сегодня мне придётся отпустить вас домой.'],[14.13,'Всего вам хорошего.']]],
 ['Мама',6.192,[[0,'Сына, там начинается мой любимый сериал.'],[3.23,'Будь добр и помой, пожалуйста, посуду.']]],
 ['Егор',3.031,'Хорошо, мам. Ничего трудного.'],
 ['Егор',5.408,[[0,'Нет, мам. Я мужчина…'],[2.61,'И таким заниматься не собираюсь!']]],
 ['Мама',4.99,[[0,'Настоящие мужчины помогают маме.'],[2.81,'Я тебя услышала, сынок.']]]
];
function eveningVoice(i,animate){
  return {id:'evening-'+i,file:'assets/story/evening/0'+i+'.mp3',dialogue:eveningLines[i],animate};
}

function createThirdEvening(story,layer,scene,actors,guide,go,phone,advance){
  const {wait,sequence,blackout}=scene;
  const stages=['return3','unpack3','casual3','dinner3','reply3','dishes3','chat3','alarm3','sleep3'];
  const heading=document.querySelector('#storyObjective span');
  const toast=document.createElement('div');
  toast.className='remember familyMemory';toast.setAttribute('role','status');toast.hidden=true;layer.append(toast);
  const ease=characterEase;
  const kitchen=createKitchenScene(actors);
  const dishes=createDishwashing(layer,story,scene);
  let fare=null;
  function start(){
    if(story.step==='dinner3'){
      activeWorld.dining.reset();
      activeWorld.updateCharacters(null,true);
    }
    if(story.step==='reply3')answer();
    if(story.step==='dishes3')wash();
  }
  function guideHome(){
    let text=dayThreeGoals.return3,route=null;
    const world=currentLocation;
    if(busTransit.aboard)text='Дождись остановки у дома и выйди из автобуса.';
    else if(world==='college'&&gameCash.balance<BUS_ROUTE.fare){
      if(!fare?.parent){
        fare=gameMoney.nearestDrop(activeWorld);
        for(const [x,z] of [[3.2,44.48],[8,44.48],[45.2,44.48],[63,50]]){
          if(fare)break;
          fare=gameMoney.dropFrom(activeWorld,world,{id:'return-fare',root:{position:{x,z}},heading:0})?.root;
        }
      }
      if(fare){
        text='Не хватает на проезд домой. Подбери купюру на тротуаре.';
        route={name:'Купюра',path:[[fare.position.x,fare.position.z]],height:.12};
      }
    }else if(world==='home'||world==='entrance4')text='Возвращайся в квартиру 33, подъезд 4.';
    heading.textContent='ПОСЛЕ ЗАНЯТИЙ';
    guide.render({step:'return',route},null,text);
  }
  function dinner(){
    guide.hide();
    sequence([wait(.52,blackout),{...wait(.36,()=>blackout(1)),start(){
      advance(1130);
      activeWorld.dining.reset();
      activeWorld.updateCharacters(null,true);
    }},wait(.63,t=>blackout(1-ease(t)))],()=>go('dinner3'));
  }
  function request(){
    guide.hide();
    kitchen.table();
    sequence([eveningVoice(2,(_,s)=>kitchen.talk(s,0))],()=>{
      scene.ask('Помыть посуду?',[[true,'Да'],[false,'Нет']],yes=>{
        story.choices={...story.choices,momDishes:{day:3,answer:yes?'help':'refuse',effect:yes?'positive':'negative'}};
        // Save from an accessible floor position. The conversation camera stays seated.
        activeWorld.dining.finishDinner();
        go('reply3');
        answer();
      });
    });
  }
  function answer(){
    const yes=story.choices.momDishes.answer==='help';
    kitchen.table();
    const response=eveningVoice(yes?3:4,(_,s)=>kitchen.talk(6.19+s,yes?0:ease((s-1.6)/1.4),true));
    const shots=[response];
    if(!yes)shots.push(eveningVoice(5,(_,s)=>kitchen.talk(11.6+s,1)));
    const memory=wait(2.36,(t,s)=>{
      kitchen.talk(yes?9.22+s:16.6+s,yes?0:1-ease(t),true);
      toast.style.opacity=ease(t*6)*ease((1-t)*6);
    });
    memory.start=()=>{toast.textContent='Мама это запомнила';toast.hidden=false;};
    shots.push(memory,wait(.55,t=>{toast.hidden=true;blackout(ease(t));}));
    if(!yes){
      shots.push(wait(.62,t=>{kitchen.approach(t*.25);blackout(1-ease(t));}),
        wait(1.86,t=>kitchen.approach(.25+t*.75)),
        wait(11.6,(_,s)=>kitchen.scrub(s)),wait(.53,t=>blackout(ease(t))));
    }
    sequence(shots,()=>{
      kitchen.clear();
      if(yes){
        kitchen.placePlayer();
        go('dishes3');
        wash();
      }else finishDishes();
    });
  }
  function wash(){
    advance(1159);
    activeWorld.updateCharacters(null,true);
    kitchen.placePlayer();
    sequence([wait(.75,t=>blackout(1-ease(t))),wait(.44),dishes.task()],()=>{
      dishes.close();
      sequence([wait(.45,t=>blackout(ease(t)))],finishDishes);
    });
  }
  function finishDishes(){
    const help=story.choices.momDishes.answer==='help';
    advance(1170);
    activeWorld.updateCharacters(null,true);
    if(help)kitchen.placePlayer();
    else{
      C.position.set(4.48,1.7,2.15);feetY=0;
      actors.lookAt(2.2,1,.38);
    }
    sequence([wait(.62,t=>blackout(1-ease(t)))],()=>{
      phone.evening();
      go('chat3');
    });
  }
  function readChat(){
    if(story.step!=='chat3')return;
    story.openedChat3=true;
    heading.textContent='БЕЗ КУРАТОРА';
    guide.render({step:'chat3'},null,phone.caughtUp?'Поставь будильник на завтра.':'В группе обсуждают выборы старосты.');
    playerNeeds.save();
  }
  function update(){
    if(story.step==='return3'){
      if(currentLocation!=='apartment')return guideHome();
      go(playerInventory.backpackEquipped?'unpack3':'casual3');
    }
    if(story.step==='unpack3'&&!playerInventory.backpackEquipped)go('casual3');
    if(story.step==='casual3'&&playerClothing.equipped==='casual'&&!inventoryUI.opened)return dinner();
    if(story.step==='dinner3'){
      const dining=activeWorld.dining;
      if(dining.occupied&&dining.state.progress===1)return request();
      if(dining.occupied){guide.hide();return;}
    }
    if(story.step==='chat3'&&story.openedChat3&&phone.caughtUp){
      advance(1320);
      go('alarm3');
    }
    const alarm=gamePhone.alarm.snapshot().enabled;
    if(story.step==='alarm3'&&alarm)go('sleep3');
    if(story.step==='sleep3'&&!alarm)go('alarm3');
    const step=story.step;
    const pointer=({unpack3:'unpack',casual3:'casual',dinner3:'dinner',sleep3:'sleep'})[step]||step;
    heading.textContent='ДОМА  ·  3 СЕНТЯБРЯ';
    const text=step==='chat3'&&story.openedChat3?'В «Без куратора» спорят о выборах. Дождись конца переписки.':dayThreeGoals[step];
    guide.render({step:pointer},null,text);
  }
  function handle({action,outfit}){
    const step=story.step;
    if(action==='sleepOnSofa'&&(step!=='sleep3'||!gamePhone.alarm.snapshot().enabled)||
       action==='exitApartment'||action==='equipBackpack'||action==='outfit'&&outfit!=='casual'||
       action==='diningSit'&&step!=='dinner3'||action==='diningExit'&&step==='dinner3'){
      showNotice(dayThreeGoals[step],2450);return true;
    }
    return false;
  }
  return {start,update,handle,readChat,
    get active(){return stages.includes(story.step);},
    get washing(){return dishes.active;},
    momTime(ms){
      if(!['dinner3','reply3'].includes(story.step))return ms;
      const day=1440*REAL_MS_PER_GAME_MINUTE;
      return Math.floor(ms/day)*day+Math.min(ms%day,1154*REAL_MS_PER_GAME_MINUTE);
    },
    clockLimit(){
      if(story.completed||busTransit.aboard)return Infinity;
      const i=stages.indexOf(story.step);
      const until=i<=2?1124:i<=4?1154:i<=6?1319:1439;
      return ((gameTime.get().day-1)*1440+until)*REAL_MS_PER_GAME_MINUTE;
    },
    suspend(){dishes.suspend();kitchen.suspend();},
    dispose(){toast.remove();kitchen.clear();dishes.close();}
  };
}
