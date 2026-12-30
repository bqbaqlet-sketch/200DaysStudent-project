const homeGoals5={
  return5:'Занятия закончились. Возвращайся домой на автобусе № 1.',
  bedroom5:'Загляни в спальню к маме.',request5:'Поговори с мамой.',
  trash5:'Забери мусор под кухонной раковиной.',pack5:'Собери мусор в пакет.',
  carry5:'Отнеси пакет к контейнерам на торговой улице.',
  free5:'Свободное время до полуночи.',care5:'Выходные'
};
function packRubbish5({story,layer,scene},done){
  const items=['Стакан','Коробка','Газета','Бутылка','Банка','Салфетка'];
  const packed=story.packed5??=[];
  const panel=document.createElement('div');panel.className='packing5';
  panel.innerHTML='<article><header><b>Под раковиной</b><strong></strong></header><main><div></div><button class="bag5" type="button"><i></i><b></b></button></main><footer>Перетащи предметы в пакет или нажми на них по очереди</footer></article>';
  layer.append(panel);
  const tray=panel.querySelector('main div'),bag=panel.querySelector('.bag5');
  let finished=false;
  function refresh(){
    bag.style.setProperty('--fill',String(.65+packed.length*.056));
    panel.querySelector('strong').textContent=packed.length+' / '+items.length;
    bag.disabled=packed.length!==items.length;
    bag.querySelector('b').textContent=bag.disabled?'Пакет':'Завязать пакет';
    if(!bag.disabled)panel.querySelector('footer').textContent='Завяжи пакет · Enter';
  }
  function put(i){
    if(packed.includes(i))return;
    packed.push(i);tray.children[i].style.visibility='hidden';
    refresh();playerNeeds.save();
  }
  items.forEach((name,i)=>{
    const cell=document.createElement('button');cell.type='button';
    cell.innerHTML='<i></i><span>'+name+'</span>';tray.append(cell);
    if(packed.includes(i))cell.style.visibility='hidden';
    let drag;
    cell.onpointerdown=e=>{
      if(!e.isPrimary)return;
      cell.setPointerCapture(e.pointerId);drag=[e.clientX,e.clientY];cell.style.zIndex='3';
    };
    cell.onpointermove=e=>{
      if(drag)cell.style.transform=`translate(${e.clientX-drag[0]}px,${e.clientY-drag[1]}px)`;
    };
    const stop=()=>{drag=null;cell.style.transform='';cell.style.zIndex='';};
    cell.onpointercancel=stop;
    cell.onpointerup=e=>{
      if(!drag)return;
      const r=bag.getBoundingClientRect();
      if(Math.hypot(e.clientX-drag[0],e.clientY-drag[1])<12||
        e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom)put(i);
      stop();
    };
    cell.onclick=e=>{if(!e.detail)put(i);};
  });
  bag.onclick=()=>{if(!bag.disabled)finished=true;};
  refresh();
  scene.sequence([{...scene.wait(Infinity),completed:()=>finished,key(e){
    if(e.repeat)return;
    if(/^[1-6]$/.test(e.key))put(+e.key-1);
    if(e.code==='Enter'||e.code==='Space')bag.click();
  }}],()=>{panel.remove();done();});
  return panel;
}
function createFridayHome(ctx){
  const {story,scene,guide,interact,heading,go,actors,phone}=ctx;
  const care=story.care5??={streak:0};
  const props=rubbishProps5();
  const cough=new Audio('assets/story/day-five/friday/cough.mp3');
  let fare,shopping,panel,lastCough=-Infinity,curfew=false;
  const free=()=>['free5','care5'].includes(story.step);
  const sick=()=>!care.cured;
  const near=(x,z,d)=>Math.hypot(C.position.x-x,C.position.z-z)<d;
  const sink=()=>activeWorld.kitchenSink.root.getWorldPosition(new THREE.Vector3());
  const bedroom=()=>currentLocation==='apartment'&&C.position.x>1.56&&C.position.z<-1.29;
  const bins=()=>currentLocation==='home'&&[58.37,59.76,61.15].some(x=>near(x,-24.17,2.44));
  const sleepReady=()=>gameTime.get().minuteOfDay>=1320;
  const goBed=()=>({name:'Мама',path:[[0,-.62],[.16,-2.22],[2.62,-2.22],[2.8,-4.98],[3.79,-6.04]],height:.94});
  const pharmacy=()=>({name:'Аптека',path:[[59.76,-11.54],[75.95,-11.54],[75.95,-16.7],[75.95,-20.45]],height:1.21});
  function resume(){
    document.getElementById('storyObjective').hidden=false;
    if(story.step==='pack5')return pack();
    if(story.step==='request5')return request();
    if(currentLocation==='apartment')activeWorld.updateCharacters(null,true);
    update();
  }
  function returnHome(){
    const where=currentLocation;
    let text=homeGoals5.return5,route;
    if(busTransit.aboard)text='Дождись остановки у дома и выйди из автобуса.';
    else if(where==='college'&&gameCash.balance<BUS_ROUTE.fare){
      if(!fare?.parent){
        fare=gameMoney.nearestDrop(activeWorld);
        for(const [x,z] of [[3.2,44.48],[8,44.48],[45.2,44.48],[63,50]]){
          if(fare)break;
          fare=gameMoney.dropFrom(activeWorld,'college',{id:'return-day-five',root:{position:{x,z}},heading:0})?.root;
        }
      }
      if(fare){
        text='На проезд нужно 100 ТИККов. Подбери купюру.';
        route={name:'Купюра',path:[[fare.position.x,fare.position.z]],height:.12};
      }
    }else if(where==='home'||where==='entrance4')text='Возвращайся в квартиру 33, подъезд 4.';
    heading.textContent='ПОСЛЕ ЗАНЯТИЙ';
    guide.render({step:'return',route},null,text);
  }
  function request(){
    go('request5');guide.hide();cough.pause();
    const before=C.position.clone(),ry=yaw,rx=pitch;
    const mom=activeWorld.mom;
    activeWorld.updateCharacters(null,true);
    scene.sequence([fridayVoice(16,(t,s)=>{
      C.position.set(2.65+.06*t,1.55-.09*t,-5.08);
      actors.lookAtHead(mom.model);pitch-=.105;
      mom.eyes.sample(s,s<.78?1:0);
    })],()=>{
      C.position.copy(before);yaw=ry;pitch=rx;C.rotation.set(pitch,yaw,0);
      if(!care.started){
        care.started=gameTime.get().day;
        gameCash.credit(360,'family-budget');showNotice('Мама оставила на аптеку 360 ТИККов.',3300);
      }
      lastCough=performance.now();go('trash5');update();
    });
  }
  function pack(){
    guide.hide();props.removeBucket();go('pack5');
    panel=packRubbish5(ctx,()=>{panel=null;go('carry5');update();});
  }
  function give(){
    const day=gameTime.get().day;
    if(!sick()||care.bought!==day||care.given===day||!bedroom())return;
    care.streak=care.given===day-1?care.streak+1:1;
    care.given=day;care.cured=care.streak===3;
    if(care.cured){cough.pause();activeWorld.updateCharacters(null,true);}
    showNotice(care.cured?'Маме стало лучше. Она снова здорова!':'Мама приняла лекарство · '+care.streak+' из 3 дней',3500);
    playerNeeds.save();update();
  }
  function update(){
    if(scene.busy)return;
    if(story.step==='return5'){
      if(currentLocation!=='apartment')return returnHome();
      go('bedroom5');activeWorld.updateCharacters(null,true);
    }
    const {day,minuteOfDay}=gameTime.get();
    if(care.given!=null&&care.given<day-1&&!care.cured)care.streak=0;
    if(free()&&day>=8&&story.ballot5?.closed)story.ballot5.released=true;
    heading.textContent=free()?day===5?'ПЯТНИЦА · СВОБОДНОЕ ВРЕМЯ':'ДЕНЬ '+day+' · ДОМА':'ПРОСЬБА МАМЫ';
    let text=homeGoals5[story.step],route,step;
    if(story.step==='bedroom5'){
      if(bedroom())return request();
      route=goBed();
    }
    if(story.step==='trash5'&&currentLocation==='apartment'){
      props.showBucket(activeWorld.kitchenSink.root);
      const {x,z}=sink();route={name:'Под раковиной',path:[[.03,-1.64],[0,2.05],[2.04,2.05],[2.7,1.54],[x,z]],height:.46};
    }
    if(story.step==='carry5'){
      if(currentLocation==='apartment')step='leave';
      if(currentLocation==='entrance4')step='stairs';
      if(currentLocation==='home')route={name:'Контейнеры',path:[[14.8,8.5],[38.2,8.5],[38.2,-10.7],[59.76,-11.61],[59.76,-22.9]],height:1.12};
    }
    if(free()){
      text=sleepReady()?'Можно лечь на диван. В полночь пора спать.':'Отдыхай до полуночи. Сон на диване с 22:00.';
      const needsDose=sick()&&care.given!==day;
      if(needsDose){
        const held=care.bought===day;
        const resting=currentLocation!=='apartment'||activeWorld.mom?.state.activity==='sleep';
        text=(held?resting?'Передай лекарство маме в спальне.':'Подожди, пока мама вернётся в спальню.':'Зайди в аптеку за лекарством для мамы.')+' '+care.streak+'/3 · '+(sleepReady()?'Можно спать.':'Сон с 22:00.');
        if(currentLocation==='home'&&!held)route=pharmacy();
        if(currentLocation==='apartment'&&held&&resting)route=goBed();
        if(held&&['home','entrance4'].includes(currentLocation))step='return';
        if(!held&&currentLocation==='apartment')step='leave';
        if(!held&&currentLocation==='entrance4')step='stairs';
      }else if(sick())text='Мама · '+care.streak+'/3. '+text;
      if(clockElapsedMs>=day*1440*REAL_MS_PER_GAME_MINUTE-1&&!curfew)return midnight();
    }
    guide.render({step,route},null,text);
  }
  function target(){
    if(scene.busy||busTransit.aboard)return;
    if(pharmacyCounter5())return interact('pharmacy5','Купить','Аптека');
    if(currentLocation==='apartment'){
      if(free()&&!sleepReady()&&near(-4.43,-4.05,1.5))return interact('waitEvening5','Отдохнуть','Дождаться 22:00');
      if(story.step==='trash5'){
        const {x,z}=sink();if(near(x,z,1.63))return interact('takeTrash5','Взять мусор','Под раковиной');
      }
      if(bedroom()&&sick()&&care.bought===gameTime.get().day&&care.given!==care.bought&&
        activeWorld.mom.state.activity==='sleep'&&near(3.82,-6.04,2.36))
        return interact('give5','Передать лекарство','Мама');
    }
    if(story.step==='carry5'&&bins())return interact('bin5','Выбросить пакет','Контейнер');
  }
  function handle({action}){
    if(action==='pharmacy5'&&pharmacyCounter5()){
      shopping=true;panel=shopCounter5(ctx,()=>{panel=null;shopping=false;playerNeeds.save();update();});return true;
    }
    if(action==='takeTrash5'&&story.step==='trash5'){pack();return true;}
    if(action==='bin5'&&bins()&&story.step==='carry5'){
      props.toss(ctx,()=>{
        story.trashDone5=true;phone.fridayChat();go('free5');update();
      });return true;
    }
    if(action==='give5'){give();return true;}
    if(action==='waitEvening5'){
      scene.ask('Отдохнуть до десяти вечера?',[[true,'Дождаться 22:00'],[false,'Вернуться']],yes=>{
        if(!yes)return;
        scene.sequence([scene.wait(.65,t=>scene.blackout(characterEase(t)))],()=>{
          gameTime.set(gameTime.get().day,22,0,{survival:true});
          if(!playerNeeds.stopped){update();playerNeeds.save();}
        });
      });return true;
    }
    if(action==='exitApartment'&&['bedroom5','trash5'].includes(story.step)||
       action==='sleepOnSofa'&&(!free()||!sleepReady())||
       action==='busBoard'&&!canBoard(currentLocation)){
      showNotice(homeGoals5[story.step],2400);return true;
    }
    return false;
  }
  function slept(){
    const first=!story.finishedDay5;
    story.finishedDay5=true;curfew=false;
    go('care5');activeWorld.updateCharacters(null,true);update();playerNeeds.save();
    showNotice(first?'Пятый день завершён. Наступили выходные.':'Доброе утро! День '+gameTime.get().day,3000);
    return true;
  }
  function midnight(){
    if(sceneLoading.active)return;
    curfew=true;guide.hide();
    scene.sequence([scene.wait(1.2,t=>scene.blackout(characterEase(t)))],()=>{
      if(busTransit.aboard)busTransit.finishDay();
      if(activeWorld.playground?.occupied)activeWorld.playground.resetRider();
      if(activeWorld.dining?.occupied)activeWorld.dining.reset();
      if(currentLocation!=='apartment')switchLocation('apartment',{fresh:true});
      C.position.set(-3.5,1.7,-4.8);feetY=0;actors.lookAt(-2.36,1.42,-4.24);
      gameTime.set(gameTime.get().day+1,7,0,{survival:true});
      if(!playerNeeds.stopped)slept();
    });
  }
  function frame(now){
    if(scene.busy||document.hidden||currentLocation!=='apartment'||!sick()||gamePhone.opened||frontEnd.phase!=='game'){
      if(!cough.paused)cough.pause();return;
    }
    if(activeWorld.mom.state?.activity==='sleep'&&now-lastCough>31000){
      lastCough=now;cough.volume=(gameWeather.audio.volume??.25)*(bedroom()?1:.46);
      cough.currentTime=0;cough.play()?.catch(()=>{});
    }
  }
  function canBoard(origin){return story.step==='return5'&&origin==='college'||free();}
  return {resume,update,handle,target,frame,slept,canBoard,get sick(){return sick();},get shopping(){return shopping;},
    momTime(ms){
      const dayMs=1440*REAL_MS_PER_GAME_MINUTE;
      return care.started?ms:Math.floor(ms/dayMs)*dayMs+5*60*REAL_MS_PER_GAME_MINUTE+ms%30000;
    },
    clockLimit(){return gameTime.get().day*1440*REAL_MS_PER_GAME_MINUTE-1;},
    suspend(){cough.pause();},dispose(){props.dispose();cough.pause();panel?.remove();}};
}
