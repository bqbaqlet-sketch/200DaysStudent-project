const dayFourGoals={
  dream4:'',shower4:'Прими душ в ванной.',dress4:'Надень форму из шифонера.',
  bag4:'Возьми рюкзак с полки над телевизором.',leave4:'Выходи из квартиры. К первой паре нужны 4 тетради и ручка.',
  supplies4:'Купи 4 тетради и ручку в «Продуктах» по пути на остановку.',
  commute4:'Садись на автобус № 1 до колледжа. Первая пара в 08:00.',
  toDesign4:'Иди в кабинет 108. В 08:00 начнётся дизайн.',
  design4:'Основы композиции',hierarchy4:'Визуальная иерархия',
  tools4:'Достань тетрадь и ручку.',chooseNotes4:'Откуда списывать?',
  refusal4:'Богдан закрыл тетрадь.',copy4:'Перепиши конспект.',returned4:'Айнура вернулась в кабинет.',
  submit4:'Подойди к столу Айнуры и сдай тетрадь.',mark4:'Проверка конспекта.',
  computing4:'Информатика',hint4:'Подсказать Сане?',sanya4:'Ответ Сани',answer4:'Ответь Екатерине.',verdict4:'Результат опроса',
  return4:'Возвращайся домой на автобусе № 1.',hall4:'Мама ждёт в прихожей.',
  unpack4:'Повесь рюкзак на полку над телевизором.',casual4:'Переоденься в домашнюю одежду.',
  bath4:'Прими душ в ванной.',call4:'Мама зовёт тебя.',bedroom4:'Зайди в спальню к маме.',
  help4:'Поможешь маме?',reply4:'Сложи одежду.',fold4:'Сложи одежду и убери её в шифонер.',
  news4:'В телефоне новые оценки и сообщения.',sleep4:'Ложись спать на диван в гостиной.',complete:'Четвёртый день завершён.'
};
const schoolSupplies=[
  {id:'school-book',name:'Тетрадь',detail:'24 листа в клетку',count:4,price:40},
  {id:'school-pen',name:'Ручка',detail:'Синяя, 0,7 мм',count:1,price:30}
];
function createFourthDay(story,layer,scene,actors,guide,go,in108){
  const phone=createClassPhone(story,()=>{});
  const heading=document.querySelector('#storyObjective span');
  const {sequence,wait,blackout}=scene;
  const lesson=createDesignLesson(story,layer,scene,actors,go,guide);
  const evening=createFourthEvening({story,scene,actors,layer,guide,go,phone,heading});
  const reviewing=()=>['returned4','submit4','mark4'].includes(story.step)||isQuiz4(story.step);
  const school=()=>reviewing()||['design4','hierarchy4','tools4','chooseNotes4','refusal4','copy4'].includes(story.step);
  let fare=null;
  function wake(){
    const open=wait(1.98,t=>{
      C.position.set(-3.7,1.68,-4.94);feetY=0;
      actors.lookAt(-2.36,1.46,-4.24);
      scene.eyelids(characterEase(t*1.32)*(.84+.16*Math.cos(4*Math.PI*t)));
    });
    open.start=()=>gamePhone.alarm.ring(story.tone||'classic');
    sequence([open,wait(.31,blackout),wait(.44,t=>blackout(1-characterEase(t)))],()=>go('shower4'));
  }
  function start(){
    if(story.completed){document.getElementById('storyObjective').hidden=true;return;}
    if(evening.active)return evening.start();
    if(story.step==='dream4')scene.beginDream(wake,fourthDream);
    else if(school()){
      if(currentLocation==='college1')lesson.start();
      else go('toDesign4');
    }
  }
  // Prices and the fare share one wallet. The fare is reserved even on a partial purchase.
  function order(){
    const bag=playerInventory.backpackContents;
    const missing=schoolSupplies.map(item=>Math.max(0,item.count-bag.filter(id=>id===item.id).length));
    const pockets=playerInventory.slots.slice(0,5);
    const loose=schoolSupplies.map(item=>pockets.filter(id=>id===item.id).length);
    const total=missing.reduce((sum,n,i)=>sum+Math.max(0,n-loose[i])*schoolSupplies[i].price,0);
    const space=bag.filter(id=>!id).length;
    const count=missing[0]+missing[1];
    return {missing,total,loose,space,count,required:count>0&&gameCash.balance>=BUS_ROUTE.fare+total&&space>=count};
  }
  function shop(catalog,result,done){
    const section=document.createElement('section');
    section.className='supplyShelf';
    section.innerHTML='<h3>Канцтовары</h3>';
    catalog.append(section);
    const buttons=schoolSupplies.map((item,i)=>{
      const row=document.createElement('div');row.className='foodRow';
      const art=i===0?'<rect x="10" y="5" width="42" height="53" rx="4" fill="#347d83"/><path d="M16 5V58" stroke="#bce0d9" stroke-width="2"/><rect x="21" y="15" width="26" height="15" rx="2" fill="#fff9e8"/><path d="M25 20h16m-16 4h12" stroke="#53858a"/>':
        '<path d="M8 56L12 43 48 6Q58 4 58 14L21 52Z" fill="#2b64ac"/><path d="M13 43L22 52 8 56Z" fill="#c6b498"/><path d="M31 16L47 2 53 9" stroke="#2689ad" stroke-width="4" fill="none"/>';
      row.innerHTML='<span class="foodArt"><svg viewBox="0 0 64 64">'+art+'</svg></span><span>'+item.name+'<small>'+item.detail+'</small></span>';
      const button=document.createElement('button');button.type='button';
      button.dataset.stationery=item.id;
      row.append(button);section.append(row);
      inventoryUI.bindPress(button,()=>{
        const {missing,space,loose}=order();
        if(!foodShop.opened||currentLocation!=='home'||!missing[i]||!space)return;
        if(loose[i]){
          const index=playerInventory.slots.indexOf(item.id);
          if(!playerInventory.move(index,5+playerInventory.backpackContents.indexOf(null)))return;
        }else{
          if(gameCash.balance<item.price+BUS_ROUTE.fare||!gameCash.spend(item.price,'stationery'))return;
          if(!playerInventory.packSupply(item.id)){
            gameCash.credit(item.price,'stationery-refund');return;
          }
        }
        done();render();playerNeeds.save();
      });
      return button;
    });
    function render(){
      const {missing,total,space,loose,count}=order();
      buttons.forEach((button,i)=>{
        const item=schoolSupplies[i];
        button.disabled=!missing[i]||!space||(!loose[i]&&gameCash.balance<item.price+BUS_ROUTE.fare);
        button.textContent=!missing[i]?'В рюкзаке ✓':loose[i]?'В рюкзак':item.price+' ТИККов';
        button.setAttribute('aria-label',item.name+' · '+button.textContent);
        button.parentElement.querySelector('small').textContent=item.detail+' · '+(item.count-missing[i])+' из '+item.count;
      });
      result.textContent=!count?'В рюкзаке 4 тетради и ручка. Пора на автобус.':
        space<count?'В рюкзаке мало места. В кабинете есть запасные принадлежности.':
        !total?'Переложи канцтовары из карманов в рюкзак.':
        gameCash.balance<total+BUS_ROUTE.fare?'На весь комплект не хватает. Можно ехать в колледж.':
        'Нажми на цену, чтобы купить и убрать в рюкзак. На проезд останется '+(gameCash.balance-total)+' ТИККов.';
    }
    render();
  }
  function morning(){
    if(!story.showerDone4)return 'shower4';
    if(playerClothing.equipped!=='uniform')return 'dress4';
    if(!playerInventory.backpackEquipped)return 'bag4';
    return 'leave4';
  }
  function pocketMoney(){
    guide.hide();
    scene.ask('Мама оставила на тумбочке 400 ТИККов на дорогу и канцтовары.',[[true,'Взять'],[false,'Оставить']],take=>{
      if(take&&!story.allowance4)gameCash.credit(400,'day-four-allowance');
      story.allowance4=take?'taken':'left';
      playerNeeds.save();
    });
  }
  function fareNote(){
    if(!fare?.parent)fare=gameMoney.nearestDrop(activeWorld);
    if(!fare){
      for(const [x,z] of [[14.8,8.5],[16.8,8.5],[23,8.5]]){
        fare=gameMoney.dropFrom(activeWorld,'home',{id:'fare-four',root:{position:{x,z}},heading:0})?.root;
        if(fare)break;
      }
    }
    return fare?.position;
  }
  function update(){
    if(evening.active)return evening.update();
    if(school()){
      if(reviewing()){
        heading.textContent='ДИЗАЙН  ·  4 СЕНТЯБРЯ';
        lesson.followUp();
      }
      return;
    }
    let pointer,notice,drop;
    const world=currentLocation;
    heading.textContent='ЧЕТВЁРТОЕ СЕНТЯБРЯ';
    if(world==='apartment'){
      go(morning());pointer=({shower4:'shower',dress4:'dress',bag4:'bag',leave4:'leave'})[story.step];
      if(story.step==='leave4'&&!story.allowance4)return pocketMoney();
    }else if(world==='entrance4'){
      go('commute4');pointer='stairs';notice='Спустись на первый этаж и выйди из подъезда.';
    }else if(busTransit.aboard){
      go('commute4');notice='Выходи на остановке у колледжа.';
    }else if(world==='home'){
      const {total,missing,required}=order();
      go(required?'supplies4':'commute4');
      if(gameCash.balance<BUS_ROUTE.fare){
        pointer='cash';drop=fareNote();notice='На автобус нужно 100 ТИККов. Подбери купюру на тротуаре.';
      }else if(required){
        pointer='supplies4';notice=total?'«Продукты» 24/7 · В рюкзаке '+(4-missing[0])+'/4 тетрадей, '+(1-missing[1])+'/1 ручка. Осталось на '+total+' ТИККов.':
          'Переложи канцтовары из карманов в рюкзак.';
      }else{
        pointer='bus';
        if(total)notice='Канцтовары можно пропустить. Садись на автобус № 1 до колледжа.';
      }
    }else{
      go('toDesign4');
      pointer=world==='college2'?'return':'to108';
      if(world==='college2')notice='Выйди из второго корпуса и иди в первый.';
      if(in108()){
        story.designArrival=gameTime.get().minuteOfDay;
        story.late4=story.designArrival>=480;
        guide.hide();go('design4');lesson.start();return;
      }
    }
    guide.render({step:pointer},drop,notice||dayFourGoals[story.step]);
  }
  function handle(target){
    if(story.completed)return false;
    if(evening.active)return evening.handle(target);
    const action=target.action;
    if(action==='submitNotebook'){lesson.submit();return true;}
    if(story.step==='submit4'&&['classroomDoor','directDoor','exitCollege1'].includes(action)){
      showNotice(dayFourGoals.submit4,2000);return true;
    }
    if(action==='sleepOnSofa'||action==='exitApartment'&&morning()!=='leave4'||
       action==='outfit'&&target.outfit!=='uniform'||action==='busBoard'&&!canBoard(currentLocation)){
      showNotice(dayFourGoals[story.step],2500);return true;
    }
    return false;
  }
  function canBoard(origin){return story.completed||(evening.active?story.step==='return4'&&origin==='college':origin==='home'&&!order().required);}
  return {start,update,phone,handle,canBoard,shop,
    get savingFare(){return currentLocation==='home'&&!busTransit.aboard&&!school()&&!evening.active&&!story.completed;},
    get stationery(){return lesson.stationery;},
    get testing(){return story.step==='tools4'||story.step==='fold4';},
    target(){
      if(story.step==='submit4'&&lesson.near())return {id:'notebook-108',action:'submitNotebook',allowed:true,
        icon:'<path d="M3 6h9l4 3 4-3h9v21h-9l-4 2-4-2H3zM16 9v20M7 12h5m-5 5h5m8-5h5m-5 5h5"/>',
        caption:'Сдать',hint:'Передать тетрадь Айнуре · E или кнопка'};
      return null;
    },
    showered(){
      if(evening.active)return evening.showered();
      story.showerDone4=true;update();playerNeeds.save();
    },
    momTime(ms){return ms;},
    clockLimit(){return evening.active?evening.clockLimit():school()?clockElapsedMs:Infinity;},
    frame(now){phone.tick(now);return false;},
    suspend(){lesson.suspend();},
    reset(){phone.reset();lesson.dispose();evening.dispose();}
  };
}
