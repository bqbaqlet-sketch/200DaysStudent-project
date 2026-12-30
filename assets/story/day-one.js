function createFirstDay() {
  const layer=document.createElement('div');
  layer.id='firstDay';
  layer.hidden=true;
  layer.innerHTML=`
    <div class="beacon" hidden><i></i><span></span></div>
    <button class="dream" type="button" hidden>
      <span class="snow"></span>
      <span class="page"><em></em><span></span></span>
      <span class="turn">Дальше</span>
    </button>
    <div class="shade" hidden></div>
    <div class="subtitle" role="status" hidden><strong></strong><span></span></div>
    <button class="soundRetry" hidden>Включить звук</button>`;
  const question=makeGameDialogue('storyQuestion');
  question.classList.add('question');
  question.querySelector('.dialogueButtons').classList.add('answers');
  question.hidden=true;
  layer.append(question);
  document.body.append(layer);
  const scene=createDayScenes(layer);
  const actors=createDayActors();
  const guide=createDayGuide(layer);
  const {line,wait,sequence,blackout,eyelids}=scene;
  const heading=document.querySelector('#storyObjective span');
  let earlyShop=null,second=null,story=null,drop=null,phoneShown=false,waitingForDinner=false;
  const distance=(x,z)=>Math.hypot(x-C.position.x,z-C.position.z);
  const in108=()=>currentLocation==='college1'&&/108/.test(activeWorld.roomAt(C.position.x,C.position.z,feetY));
  const door108=()=>activeWorld.interactiveClassroomDoors?.find(door=>door.number==='108');
  const steps=Object.keys(dayOneGoals);
  const isBefore=step=>!!story&&steps.indexOf(story.step)<steps.indexOf(step);
  const lesson=()=>story&&['restroom','cafeteria','queue','counter','eat','restroom3'].includes(story.step);
  const setTime=(hour,minute)=>gameTime.set(gameTime.get().day,hour,minute);

  let sleepPose=null,bedtimeView=null;
  function restoreView() {
    if(!bedtimeView)return;
    C.layers.mask=bedtimeView.mask;
    C.position.copy(bedtimeView.position);
    yaw=bedtimeView.yaw;
    pitch=bedtimeView.pitch;
    C.rotation.set(pitch,yaw,0);
    sleepPose=bedtimeView=null;
  }
  function bedtime(wake) {
    if(scene.busy)return;
    guide.hide();
    layer.hidden=false;
    const {mom}=activeWorld, state=mom.state;
    const start=state.action==='sleep'?state.elapsed:0;
    const standing=playerAvatar.model.standingHeight;
    const prep=second?.momSick?0:state.action==='tv'||(state.action==='sleep'&&!state.settled)?Math.max(0,4.85-start):0;
    const mix=THREE.MathUtils.lerp;
    const ease=x=>characterEase(THREE.MathUtils.clamp(x,0,1));
    bedtimeView={position:C.position.clone(),mask:C.layers.mask,yaw,pitch};
    // Sample the regular TV → bedroom routine without advancing the simulation.
    const moveMom=seconds=>!second?.momSick&&mom.bedtime(start+seconds);
    const shots=[];
    if(prep>0)shots.push(wait(prep,(t,s)=>{
      moveMom(s);
      C.position.set(-2.63,1.49,-5.14);
      const p=mom.model.root.position;
      actors.lookAt(p.x,1.05+.18*t,p.z);
      blackout(ease((s-prep+.38)/.38));
    }));
    shots.push(wait(5.2,(_,s)=>{
      moveMom(prep+s);
      C.layers.disable(2);
      C.layers.enable(1);
      const sit=ease(s/1.43), swivel=ease((s-1.32)/1.6), rest=ease((s-1.65)/2.05);
      const breath=Math.sin(s*1.72);
      const yaw=(1-swivel)*Math.PI/2, pitch=-rest*Math.PI/2;
      const height=mix(standing,.644,sit*(1-rest));
      // Rotate around the hips, keeping the pelvis on the sofa cushion.
      const pelvis=new THREE.Vector3(mix(-4.17,-4.59,sit)+.11*swivel,mix(standing,.644,sit),-4.02+.045*swivel);
      const axis=new THREE.Vector3(0,height,0).applyEuler(new THREE.Euler(pitch,yaw,0,'YXZ'));
      sleepPose={position:pelvis.sub(axis),yaw,pitch,height,sitting:sit*(1-rest),
        lean:.23*Math.sin(Math.PI*sit)+.05*Math.sin(Math.PI*rest)+rest*(.012+.009*breath),
        palmRest:rest,look:.31*swivel,headPitch:.1*sit-.07*rest,sleeping:ease((s-3.25)/.84),
        hands:[{x:-.205,y:height+.075,z:.23-.18*rest,flex:.035,weight:sit},
          {x:.14-.065*rest,y:height+.095+.085*rest,z:.24-.08*rest+.006*rest*breath,flex:.06,weight:sit}]};
      C.position.set(-2.27-.18*rest,1.59+.25*rest,-4.97-.07*rest);
      actors.lookAt(-4.47,1.14-.46*rest,-4.02-.19*rest);
      blackout(1-ease(s/.42)+ease((s-4.22)/.98));
    }),{...wait(second?.momSick?5:15,()=>blackout(1)),sound:second?.momSick?'assets/story/day-five/friday/snore.mp3':apartmentMomSnore});
    sequence(shots,()=>{
      restoreView();
      wake();
    });
  }


  function reset() {
    earlyShop?.remove();earlyShop=null;
    layer.querySelector('.rollView')?.remove();
    restoreView();
    second?.reset();second=null;
    scene.reset();
    actors.reset();
    story=drop=null;
    delete document.documentElement.dataset.dayOne;
    phoneShown=waitingForDinner=false;
    guide.hide();
    layer.hidden=true;
  }
  function nextDay(tone){
    if(story.chapter!==2) {
      Object.assign(story,{chapter:2,completed:false,tone,dayOne:true});
      go('tanya');
    }
    document.documentElement.dataset.dayOne=story.step;
    second=createSecondDay(story,layer,scene,actors,guide,interact,go,in108,distance);
    second.start();
    return story;
  }
  function thirdDay(tone) {
    second?.reset();
    if(story.chapter!==3) {
      Object.assign(story,{chapter:3,completed:false,tone});
      go('dream3');
    }
    document.documentElement.dataset.dayOne=story.step;
    second=createThirdDay(story,layer,scene,actors,guide,go,in108);
    second.start();
    return story;
  }
  function fourthDay(tone){
    second?.reset();
    if(story.chapter!==4){
      Object.assign(story,{chapter:4,completed:false,tone});
      go('dream4');
    }
    document.documentElement.dataset.dayOne=story.step;
    second=createFourthDay(story,layer,scene,actors,guide,go,in108);
    second.start();
    return story;
  }
  function fifthDay(){
    second?.reset();
    if(story.chapter!==5){
      gamePhone.alarm.restore({...gamePhone.alarm.snapshot(),enabled:false});
      Object.assign(story,{chapter:5,completed:false,finishedDay4:true});
      go('dream5');
    }
    document.documentElement.dataset.dayOne=story.step;
    second=createFifthDay(story,layer,scene,actors,guide,go,interact,in108);
    second.start();
    return story;
  }
  function start(saved) {
    reset();
    layer.hidden=false;
    story={chapter:1,dayOne:true,step:'dream',rodeBus:false,completed:false,...saved};
    updateReputation();
    if(story.chapter===5)return fifthDay();
    if(story.chapter===4)return fourthDay(story.tone);
    if(story.chapter===3)return thirdDay(story.tone);
    if(story.chapter===2||(story.step==='complete'&&currentLocation==='apartment'&&gameTime.get().day===2))return nextDay();
    if(saved&&!saved.dayOne) {
      // Existing players already received their starting cash in the older chapter.
      story.dayOne=true;
      story.allowance=true;
      story.completed=false;
      if(currentLocation==='college1')story.step=in108()?'seat':'knock';
      else if(currentLocation==='college2')story.step='backToFirst';
      else if(currentLocation==='college')story.step='college';
      else if(currentLocation==='home')story.step='bus';
      else if(currentLocation==='entrance4')story.step='stairs';
      else story.step=playerClothing.equipped==='uniform'?'bag':'dress';
    }
    document.documentElement.dataset.dayOne=story.step;
    if(story.step==='knock'&&currentLocation==='college1')door108().setOpen(false,true);
    if(story.step==='meet')actors.sit();
    if(story.step==='enter'&&currentLocation==='college1')door108().setOpen(true,true);
    if(story.step==='complete')document.getElementById('storyObjective').hidden=true;
    if(story.step==='dream')scene.beginDream(wakeUp);
    return story;
  }
  function updateReputation(){
    // Derive from unique decisions, including older saves. Replays cannot farm points.
    if(story.misha&&!story.choices?.mishaLunch)story.choices={...story.choices,
      mishaLunch:{day:1,answer:story.misha,effect:story.misha==='helped'?'positive':'negative'}};
    story.reputation=Object.values(story.choices||{}).reduce((sum,c)=>
      sum+(c.effect==='positive'?1:c.effect==='negative'?-1:0),0);
  }
  function go(next) {
    if(!story||story.step===next)return;
    const previous=story.step;
    story.step=next;
    updateReputation();
    document.documentElement.dataset.dayOne=next;
    story.completed=next==='complete';
    story.rodeBus=false;
    story.dayOne=true;
    guide.hide();
    if(next==='complete')document.getElementById('storyObjective').hidden=true;
    dispatchEvent(new CustomEvent('game:story-step',{detail:{chapter:story.chapter,previous,current:next}}));
  }
  function wakeUp() {
    const blink=(time)=>{
      const keys=[[0,0],[.42,0],[1.13,.73],[1.48,.02],[2.32,1],[3.02,1],[3.18,0],[3.54,1],[10,1]];
      const index=keys.findIndex(([at])=>at>time);
      if(index<1)return 1;
      const [a,x]=keys[index-1],[b,y]=keys[index];
      return THREE.MathUtils.lerp(x,y,characterEase((time-a)/(b-a)));
    };
    const waking=(time)=>{actors.mom(true,time);eyelids(blink(time));};
    sequence([
      line(1,(_,t)=>waking(t)),
      line(2,(_,t)=>waking(2.16+t)),
      line(4,(_,t)=>{actors.mom(true,t+9.32);eyelids(1-characterEase(Math.min(1,t/1.7)));}),
      wait(.46,()=>{
        blackout(1);
        activeWorld.updateCharacters(null,true);
        C.position.set(-3.7,1.7,-4.94);
        actors.lookAt(-2.36,1.46,-4.24);
      }),
      wait(.7,t=>blackout(1-t))
    ],()=>go('shower'));
  }
  function shower() {
    layer.hidden=false;
    scene.ask('Данное действие занимает 5 игровых минут. Вы согласны?',[[true,'Да'],[false,'Нет']],accept=>{
      if(!accept)return;
      sequence([wait(.28,blackout),line('shower',()=>blackout(1)),wait(.45,t=>blackout(1-t))],()=>{
        gameTime.shift(5);
        if(second)second.showered();
        else if(story?.step==='shower')go('dress');
        else window.playerNeeds?.save();
      });
    });
  }
  function allowance() {
    sequence([line(3,(_,t)=>actors.mom(false,t))],()=>{
      activeWorld.updateCharacters(null,true);
      if(!story.allowance) {
        gameCash.credit(500,'day-one-allowance');
        story.allowance=true;
      }
      actors.lookAt(0,1.5,3.6);
      go('leave');
      showNotice('Мама дала 500 ТИККов. Нажми на выход ещё раз.',3800);
    });
  }
  function knock(door) {
    if(story?.step!=='knock'||door?.number!=='108')return false;
    sequence([wait(.73),line(5)],()=>{door.setOpen(true);go('enter');});
    return true;
  }
  function introduction() {
    const focus=(_,seconds)=>actors.lookAtHead(actors.teacher(true,seconds));
    sequence([line(6,focus),line(7,focus),line(8,focus)],()=>go('seat'));
  }
  function takeSeat() {
    actors.sit();
    sequence([line(9,(_,seconds)=>actors.teacher(true,seconds)),
      wait(4.6,(t,s)=>actors.teacherWalk(true,false,t,s))],()=>{
      activeWorld.updateCharacters(null,true);
      go('meet');
    });
  }
  function lessonTalk() {
    const teacher=(_,s)=>actors.lookAtHead(actors.teacher(false,s));
    const friend=(_,s)=>{actors.bogdan(1,s);actors.lookAtHead(activeWorld.bogdan108.model);};
    const answer=(_,s)=>{actors.bogdan(0,s);actors.lookAtHead(activeWorld.bogdan108.model);};
    sequence([
      line(10,(_,s)=>{actors.bogdan(characterEase(Math.min(1,s/1.1)),s);actors.lookAtHead(activeWorld.bogdan108.model);}),
      line(11,friend),line(12,friend),line(13,friend),
      wait(4.6,(t,s)=>{
        actors.bogdan(1-Math.min(1,t*4),s);
        actors.teacherWalk(false,true,t,s);
        actors.lookAtHead(activeWorld.visitor110.model);
      }),
      line(14,teacher),line(15,teacher),wait(5,teacher),line(16,teacher),
      line(17,answer),line(18,teacher),line(19,answer),line(20,teacher),line(21,teacher),
      wait(4.6,(t,s)=>actors.teacherWalk(false,false,t,s))
    ],()=>{
      actors.stand();
      if(gameTime.get().minuteOfDay<660)setTime(11,0);
      playerNeeds.tutorial('toilet');
      go('restroom');
    });
  }
  function joinQueue() {
    guide.hide();
    actors.showQueue(0);
    const from=C.position.clone();
    sequence([wait(2.4,(t,s)=>actors.join(t,s,from)),wait(2.5,actors.approach),
      line(22,(_,s)=>actors.approach(1,s))],()=>{
      scene.ask('Мише не хватает 50 ТИККов на обед.\nУ тебя '+gameCash.balance+' ТИККов.',[
        [true,'Дать 50',gameCash.balance<50],[false,'Отказать']
      ],give=>{
        const helped=give&&gameCash.spend(50,'help-misha');
        story.misha=helped?'helped':'declined';
        sequence([line(helped?23:24,(_,s)=>actors.approach(1,s)),wait(11,actors.waitInLine)],()=>{
          go('counter');
        });
      });
    });
  }
  function backHome() {
    setTime(18,0);
    const mom=(_,seconds)=>actors.mom(false,seconds);
    sequence([line(25,mom),line(26,mom),line(27,mom)],()=>{
      activeWorld.updateCharacters(null,true);
      go(playerInventory.backpackEquipped?'shelve':'casual');
    });
  }
  function endWalk() {
    setTime(18,45);
    go('dinner');
    activeWorld.updateCharacters(null,true);
  }
  function phoneTutorial() {
    phoneShown=true;
    scene.ask('В «Камере» можно сделать снимок и открыть галерею. В «Тиктоке» листай видео, в «Погоде» смотри прогноз. Б-Банк показывает баланс счёта. В SmartClass будут расписание, оценки и задания. Чаты и звонки откроются по сюжету.',[[true,'Дальше']],()=>{
      scene.ask('Завтра начинаются пары. Открой приложение «Будильник», выбери время, например 06:30, и мелодию. Включи переключатель. Надпись «Сработает в…» подтвердит время.',[[true,'Открыть телефон']],()=>{
        go('alarm');
        gamePhone.open();
      });
    });
  }
  function startWalkLesson() {
    const nearby=activeWorld.pedestrians?.actors.filter(a=>a.active&&a.root.visible)
      .sort((a,b)=>a.root.position.distanceToSquared(C.position)-b.root.position.distanceToSquared(C.position));
    for(const actor of nearby||[]) {
      if(distance(actor.root.position.x,actor.root.position.z)>23)break;
      const money=gameMoney.dropFrom(activeWorld,'home',actor);
      if(!money)continue;
      drop=money.root;
      actors.lookAt(actor.root.position.x,.89,actor.root.position.z);
      return;
    }
    drop=gameMoney.nearestDrop(activeWorld);
  }
  function onMeal(event) {
    if(story?.step==='dinner'&&event.detail.meal==='dinner')waitingForDinner=true;
  }
  addEventListener('game:meal-complete',onMeal);
  addEventListener('game:cash-change',event=>{
    if(story?.step==='cash'&&event.detail.reason==='pickup') {
      drop=null;
      go('shops');
    }
  });
  addEventListener('game:item-used',event=>{
    if(!story||!['counter','eat'].includes(story.step))return;
    if(event.detail.id==='food-bun')story.ate=true;
    if(event.detail.id==='food-water')story.drank=true;
    // Let the needs handler apply the same item before recording inventory and gauges.
    queueMicrotask(()=>window.playerNeeds?.save());
  });
  function instruction() {
    const step=story.step;
    if(irinaAttendance.blocked())return irinaAttendance.restriction();
    if(busTransit.aboard)return 'Проезд оплачен. Дождись своей остановки, подойди к открытой двери и выбери «Выйти».';
    if(['return','home'].includes(step)) {
      if(currentLocation==='home')return 'Иди к подъезду № 4. Домофон откроется ключом.';
      if(currentLocation==='entrance4')return 'Поднимись на второй этаж. У двери квартиры 33 удерживай E, затем выбери «Зайти».';
    }
    if(step==='stroll'&&currentLocation==='entrance4')return dayOneGoals.stairs;
    if(step==='essentials'&&playerInventory.has('intercomKey'))return 'Часы лежат в средней секции под телевизором. Возьми их, чтобы следить за временем.';
    if(step==='dinner'&&waitingForDinner)return 'Ужин окончен. Нажми «Встать» или E.';
    if(step==='cafeteria'&&currentLocation==='college2'&&distance(11.58,-7.96)>=6)return 'В первом коридоре справа — столовая. Открой дверь и иди в конец очереди.';
    if(step==='restroom'&&distance(-16.3,8.9)<4)return 'Здесь лестница на верхние этажи. Оставайся на первом этаже и иди по коридору к кабинету 116.';
    if(step==='restroom'&&distance(-22.3,-.35)<4)return 'Открой дверь мужского туалета. Зайди в свободную кабинку и нажми E.';
    if(step==='restroom'&&distance(8.1,7.87)<4)return 'Здесь учительская 110. Перед входом к директору постучи дважды. Туалет дальше по коридору.';
    if(step==='restroom'&&distance(0,8.8)<4)return 'Отсюда через турникеты можно выйти во двор. Сейчас иди прямо, к лестничному холлу.';
    if(step==='eat'&&!story.ate&&!story.drank)return (inventoryUI.expanded?'Нажми на рюкзак справа. ':'Справа нажми ‹, затем значок рюкзака. ')+'Выбери булочку и нажми «Съесть».';
    if(step==='eat'&&story.ate)return 'Осталось выпить воду. Выбери её в инвентаре и нажми «Выпить».';
    if(step==='eat'&&story.drank)return 'Осталось поесть. Выбери булочку в инвентаре и нажми «Съесть».';
    if(step==='cafeteria'&&currentLocation==='college2'&&distance(11.58,-7.96)<6)return 'Займи место за последним студентом. Вместе с очередью ты подойдёшь к кассе.';
    if(step==='counter'&&story.bun)return 'Купи воду у той же кассы. Обед появится в инвентаре.';
    if(step==='counter'&&story.water)return 'Купи булочку у той же кассы. Обед появится в инвентаре.';
    return dayOneGoals[step];
  }

  function update() {
    if(!story||story.completed||scene.busy||frontEnd.phase!=='game'||sceneLoading.active)return;
    if(currentLocation==='college1')attendance108(activeWorld).refresh(in108());
    const step=story.step;
    if(second)return second.update();
    const world=currentLocation, time=performance.now()/1000;
    if(world==='college1'&&['knock','enter','seat'].includes(step))actors.teacher(true,time);
    if(step==='dress'&&playerClothing.equipped==='uniform')go('bag');
    if(story.step==='bag'&&playerInventory.backpackEquipped)go('essentials');
    if(story.step==='essentials'&&playerInventory.has('intercomKey')&&playerInventory.has('watch'))go(story.allowance?'leave':'money');
    if(step==='leave'&&world==='entrance4')go('stairs');
    if(step==='stairs'&&world==='home')go('bus');
    if(step==='bus'&&busTransit.rider?.origin==='home')story.rodeBus=true;
    if(step==='bus'&&world==='college'&&!busTransit.aboard&&story.rodeBus)go('college');
    if(step==='backToFirst'&&world==='college')go('college');
    if(step==='college'&&world==='college1'&&!irinaAttendance.blocked()) {
      door108().setOpen(false,true);
      go('knock');
    }
    if(step==='enter'&&in108())return introduction();
    if(step==='restroom'&&currentLocation==='college1'&&playerNeeds.readings.toilet===100) {
      playerNeeds.tutorial('lunch');
      go('cafeteria');
    }
    if(world==='college2'&&['counter','eat','return'].includes(step))actors.seatedLunch(time);
    if(step==='cafeteria'&&world==='college2') {
      actors.showQueue(time);
      if(distance(11.58,-7.96)<.86)go('queue');
    }
    if(step==='queue'&&world==='college2')return joinQueue();
    if(step==='counter'&&story.bun&&story.water){
      go('eat');showNotice('Открой панель справа → Инвентарь → Булочка → Съесть. Затем выпей воду.',6000);
    }
    if(step==='eat'&&story.ate&&story.drank)go('return');
    if(step==='return'&&world==='apartment')return backHome();
    if(step==='shelve'&&!playerInventory.backpackEquipped)go('casual');
    if(step==='casual'&&playerClothing.equipped==='casual')go('stroll');
    if(step==='stroll'&&world==='home')go('cash');
    if(step==='cash'&&world==='home'&&!drop?.parent)startWalkLesson();
    if(step==='shops'&&distance(84,-12)<5) {
      showNotice('В магазине одежды платят со счёта Б-Банка. Напротив — круглосуточные «Продукты». За еду на кассе платят наличными.',6500);
      go('playground');
    }
    if(step==='playground'&&distance(46,31.95)<6) {
      showNotice('Качели и горка здесь, спортивная площадка — на другой стороне двора.',5500);
      go('home');
    }
    if(step==='home'&&world==='apartment')endWalk();
    if(step==='dinner'&&waitingForDinner&&!activeWorld.dining.occupied) {
      waitingForDinner=false;
      setTime(22,0);
      go('phone');
    }
    if(step==='alarm'&&gamePhone.alarm.snapshot().enabled)go('sleep');
    if(step==='sleep'&&!gamePhone.alarm.snapshot().enabled)go('alarm');
    const title=lesson()?'ЭКСКУРСИЯ ПО TIMC':isBefore('knock')?'ПЕРВОЕ СЕНТЯБРЯ':isBefore('return')?'КАБИНЕТ 108':'ПОСЛЕ ЗАНЯТИЙ';
    if(heading.textContent!==title)heading.textContent=title;
    if(!scene.busy&&!story.completed)guide.render(story,drop?.position,instruction());
  }

  const icons={
    shower:'<path d="M5 28V10a6 6 0 0 1 12 0M11 16a7 7 0 0 1 14 0H11zm1 4-1 2m7-2v2m6-2 1 2m-12 3-1 2m6-2v2m5-2 1 2"/>',
    meetBogdan:'<path d="M5 21a11 11 0 0 1-1-5C4 9 9 5 16 5s12 4 12 11-5 11-12 11a13 13 0 0 1-6-1l-6 2zM10 16h1m5 0h1m5 0h1"/>',
    daySeat:'<path d="M9 15V5h14v10M7 15h18v6H7zM9 21v7m14-7v7"/>'
  };
  function interact(action,caption,hint) {
    return {id:'day-one-'+action,action,icon:icons[action]||(action==='washFace'?icons.shower:icons.daySeat),caption,hint:hint+' · E или кнопка',allowed:true};
  }
  function target() {
    if(currentLocation==='apartment'&&playerInventory.backpackEquipped&&['shelve','unpack','unpack3','unpack4'].includes(story?.step)&&distance(-3.19,-.46)<1.72)
      return interact('putBag','Положить','Оставить рюкзак на полке над телевизором');
    const custom=second?.target();if(custom)return custom;
    if(pharmacyCounter5())return interact('pharmacy5','Купить','Аптека');
    if(in108()&&!actors.avatarPose&&distance(23.38,-9.09)<2.15)
      return interact('readRoll108','Прочитать','Лист посещаемости за учительским стулом');
    if(currentLocation==='apartment'&&activeWorld.roomAt(C.position.x,C.position.z)==='Ванная'&&
       C.position.z<2.35&&C.position.x< -1.85&&(C.position.z<1.95||pitch<-.24)&&Math.cos(yaw)>.05) {
      return interact('shower','Душ','Принять душ');
    }
    if(!story||story.completed)return null;
    if(story.step==='seat'&&in108()&&distance(16.665,-7.945)<1.56)return interact('daySeat','Сесть','Место рядом с Богданом');
    if(story.step==='meet')return interact('meetBogdan','Познакомиться','Заговорить с Богданом');
    return null;
  }
  function handle(target) {
    if(scene.busy)return true;
    if(target.action==='pharmacy5'&&pharmacyCounter5()&&!story?.care5){
      const hidden=layer.hidden;
      layer.hidden=false;
      earlyShop=shopCounter5({scene,layer,story,reserve:story&&!story.completed?BUS_ROUTE.fare:0},()=>{
        earlyShop=null;layer.hidden=hidden;playerNeeds.save();
      });return true;
    }
    if(target.action==='readRoll108'){
      const sheet=attendance108(activeWorld);
      sheet.refresh(true);
      showAttendance108(layer,scene,sheet);return true;
    }
    if(target.action==='shower'){shower();return true;}
    if(target.action==='putBag'){
      playerInventory.unequipBackpack();showNotice('Рюкзак на полке над телевизором.',2300);update();return true;
    }
    if(target.action==='equipBackpack'&&['casual','stroll','dinner','phone','alarm','sleep','cleanUp','chat','grade','alarm2','night'].includes(story?.step)){
      showNotice('Рюкзак понадобится утром.',2400);return true;
    }
    if(second)return second.handle(target);
    if(!story||story.completed)return false;
    const step=story.step;
    function stop(text) {showNotice(text,3000);return true;}
    switch(target.action) {
      case 'daySeat': takeSeat(); return true;
      case 'meetBogdan': lessonTalk(); return true;
      case 'outfit':
        if(isBefore('dress'))return stop('Сначала прими душ.');
        if(isBefore('casual')&&target.outfit!=='uniform')return stop('В колледж нужна форма.');
        if(step==='stroll'&&target.outfit!=='casual')return stop('На прогулку надень домашнюю одежду.');
        break;
      case 'exitApartment':
        if(step==='money') {
          if(!playerInventory.backpackEquipped)return stop('Надень рюкзак в гостиной.');
          if(playerClothing.equipped!=='uniform')return stop(dayOneGoals.dress);
          allowance();return true;
        }
        if(step==='leave'&&!playerInventory.backpackEquipped)return stop('Сначала надень рюкзак.');
        if(!['leave','stroll'].includes(step))return stop(instruction());
        break;
      case 'enter':
        if(!['return','home'].includes(step))return stop(instruction());
        break;
      case 'exit':
        if(!['stairs','stroll'].includes(step))return stop(instruction());
        break;
      case 'buyFood':
        if(step!=='counter'&&isBefore('casual'))return stop(instruction());
        break;
      case 'busBoard':
        if(!this.canBoard(currentLocation))return stop(instruction());
        break;
      case 'enterCollege2':
        if(step!=='cafeteria')return stop('Сейчас нужен первый корпус. В столовую пойдём после занятий.');
        break;
      case 'enterCollege1':
        if(step!=='college')return stop(instruction());
        break;
      case 'exitCollege1':
        if(step!=='cafeteria')return stop(instruction());
        break;
      case 'exitCollege2':
        if(step!=='return'&&step!=='backToFirst')return stop(instruction());
        break;
      case 'sleepOnSofa':
        if(step!=='sleep'||!gamePhone.alarm.snapshot().enabled)return stop('Сначала поставь будильник в телефоне.');
        break;
    }
    return false;
  }
  function tutorialPrice(id) {
    if(story?.step!=='counter')return null;
    if(id==='bun'&&!story.bun)return 120;
    if(id==='water'&&!story.water)return 80;
    return null;
  }
  function purchase(id) {
    if(story?.step!=='counter')return;
    story[id]=true;
    playerNeeds.save();
  }
  function frame(now) {
    if(!story&&currentLocation==='college1'&&frontEnd.phase==='game')attendance108(activeWorld).refresh(in108());
    if(second?.frame(now))return true;
    if(scene.busy)return scene.tick(now);
    if(story&&frontEnd.phase==='game'&&gamePhone.opened&&story.step==='phone'&&!phoneShown) {
      phoneTutorial();
      return true;
    }
    if(gamePhone.opened||inventoryUI.opened||foodShop.opened)guide.hide();
    return false;
  }
  function clockLimit() {
    if(second)return second.clockLimit();
    if(!story||story.completed||busTransit.aboard)return Infinity;
    if(isBefore('casual'))return Infinity;
    const limit=isBefore('dinner')?1124:story.step==='dinner'?1152:1439;
    return ((gameTime.get().day-1)*1440+limit)*REAL_MS_PER_GAME_MINUTE;
  }
  return {reset,start,update,frame,bedtime,target,handle,knock,tutorialPrice,purchase,clockLimit,
    get busy(){return scene.busy;}, get seated(){return !!actors.avatarPose||!!second?.auto;},
    get second(){return second;},get testing(){return !!second?.testing;},
    get avatarPose(){return sleepPose||actors.avatarPose;}, get lesson(){return !!lesson();},
    get step(){return story?.step;}, get active(){return !!story&&!story.completed;},
    get needsKnock(){return story?.step==='knock';},
    canBoard(origin) {
      if(second)return second.canBoard(origin);
      return !story||story.completed||(story.step==='bus'&&origin==='home')||(story.step==='return'&&origin==='college');
    },
    slept(wake){
      if(story?.step==='sleep'){nextDay(wake.tone);return true;}
      if(story?.step==='night'){thirdDay(wake.tone);return true;}
      if(story?.step==='sleep3'){fourthDay(wake.tone);return true;}
      if(story?.chapter===5)return second.slept();
      if(story?.step==='sleep4'){fifthDay();return true;}
      return false;
    },
    suspend(){scene.suspend();second?.suspend();}};
}
