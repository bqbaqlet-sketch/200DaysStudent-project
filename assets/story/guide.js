const dayOneGoals = {
  dream: 'Восьмое марта',
  shower: 'Зайди в ванную. Нажми на ванну или выбери «Душ».',
  dress: 'В комнате открой левую створку шифонера. Удерживай E или палец на форме.',
  bag: 'Надень рюкзак в гостиной. Он над телевизором.',
  essentials: 'Открой две левые дверцы под телевизором. Возьми ключ и часы.',
  money: 'Собрался? Выйди из квартиры.',
  leave: 'Мама дала тебе 500 ТИККов. Теперь выходи в подъезд.',
  stairs: 'Спустись на первый этаж и выйди во двор.',
  bus: 'Иди на остановку «Дом». Дождись автобуса № 1 и войди в открытую дверь. Проезд — 100 ТИККов.',
  backToFirst: 'Выйди из второго корпуса и иди к главному входу первого корпуса.',
  college: 'Пройди через ворота TIMC к главному входу первого корпуса. Удерживай E или кнопку входа.',
  knock: 'Найди кабинет 108. Нажми E у двери и выбери «Постучать».',
  enter: 'Тебя ждут. Заходи в кабинет 108.',
  seat: 'Сядь на свободное место рядом с Богданом.',
  meet: 'Повернись к соседу по парте и нажми «Познакомиться».',
  restroom: 'Туалет у кабинета 116. Чтобы бежать, удерживай Shift или кнопку бега во время движения.',
  cafeteria: 'За едой — во второй корпус. Выйди через главный холл и следуй указателю.',
  queue: 'Встань за последним студентом и дождись своей очереди.',
  counter: 'У кассы нажми «Меню». Купи булочку и воду. Оставь 100 ТИККов на автобус.',
  eat: 'Открой инвентарь на правой панели. Выбери булочку и нажми «Съесть», затем выпей воду.',
  return: 'Пора домой. Выйди из корпуса, перейди дорогу по зебре и сядь в автобус № 1.',
  shelve: 'Положи рюкзак на полку над телевизором. Утром он понадобится снова.',
  casual: 'Переоденься в домашнюю одежду. Она висит в шифонере на месте формы.',
  stroll: 'Выйди во двор. До ужина есть время прогуляться.',
  cash: 'Прохожие иногда роняют деньги. Подойди к купюре, посмотри вниз и нажми «Подобрать».',
  shops: 'Пройди к витринам. Здесь есть аптека, одежда и техника. Напротив — продукты.',
  playground: 'Во дворе есть качели, карусель и горка. Подойди к площадке. Нажми E, чтобы покататься.',
  home: 'Пора на ужин. Возвращайся домой через четвёртый подъезд.',
  dinner: 'Сядь на стул у кухонного окна и поужинай вместе с мамой.',
  phone: 'Открой панель справа и нажми на телефон.',
  alarm: 'Открой «Будильник», выбери время и мелодию, включи сигнал и закрой телефон.',
  sleep: 'Будильник включён. Подойди к дивану в гостиной и выбери «Спать».',
  complete: 'Первый день завершён.'
};

function createDayGuide(layer) {
  const objective = document.getElementById('storyObjectiveText');
  const beacon = layer.querySelector('.beacon');
  const arrow = beacon.querySelector('i');
  const label = beacon.querySelector('span');
  const outdoors = [[14.8,2],[14.8,8],[38.2,8],[38.2,-10.7],[55,-10.7],[64,-10],[110,-10]];
  const campus = [[63,50.3],[55,47.2],[45.2,44.48],[3,44.48],[3,40],[0,33],[0,-7],[-6.9,-7]];
  const stairs = [[-1.9,1.32],[1.75,1.32],[1.75,-3.8],[-1.75,-3.8],[-1.75,1.32],[.4,2.9],[.4,4.98]];
  const hall = [[.55,1.7],[.55,3.48],[.85,4.28],[.85,8.975]];
  const classroom = [...hall,[16.3,8.975],[16.3,-3.05],[21.6,-3.05],[21.6,-4.2],[21.6,-6.63],[16.18,-6.63],[16.18,-7.94]];
  const restroom = [[.85,8.975],[-16.3,8.975],[-16.3,-1.5],[-22.3,-1.5],[-22.3,.45],[-23.75,.45],[-23.75,1.81],[-22.61,1.81]];
  const lunch = [[0,-1.3],[.85,-8.08],[2.057,-8.08],[2.77,-8.08],[4.58,-10.31],[11.58,-10.31],[11.58,-7.96],[8.52,-7.96]];
  const second = [[-6.8,-7],[0,-7],[0,16],[11.55,16],[11.55,12.8],[11.55,10.75]];
  const backBus = [[11.55,10.95],[11.55,16],[0,16],[4.4,35.6],[3.2,41.8],[3.2,44.48],[45.2,44.48],[55,47.2],[63,50],[71.7,49.6],[71.7,67.6],[62.7,66.7]];
  const bath = [[-3.7,-4.94],[-2.36,-4.94],[-2.36,-2.25],[0,-2.25],[0,2.05],[-1.24,2.05],[-2.55,2.05],[-2.95,.52]];
  const wardrobe = [[0,2.05],[0,-2.25],[2.15,-2.25],[2.15,-.95]];
  const tv = [[2.15,-2.25],[0,-2.25],[-3.19,-2],[-3.19,-.46]];
  const exitFlat = [[-3.2,-1.7],[0,-2.2],[0,2.9]];
  const reverse = points => points.slice().reverse();
  const tail = (points, count) => points.slice(0, -count);
  const via = (name, path, height=1) => ({name, path, height});
  const point = (name, x, z, height) => via(name, [[x,z]], height);
  const door = name => activeWorld.interactiveClassroomDoors?.find(item => item.name === name);
  const distance = (x,z) => Math.hypot(C.position.x-x,C.position.z-z);

  function guide(story, drop) {
    const step = story.step;
    if (busTransit.aboard) return null;
    if (story.route) return story.route;
    if (currentLocation==='apartment'&&step==='wash') return via('Раковина',[...tail(bath,1),[-3.64,1.88]],.93);
    if (currentLocation==='apartment'&&step==='breakfast') return via('Завтрак',[[0,2.05],[2.04,2.05],[2.7,1.54],[4.61,1.54],[4.61,2.27],[3.7,2.26]],.78);
    if (currentLocation==='college1'&&step==='to108') return via('Кабинет 108',tail(classroom,2));
    if (currentLocation==='college1'&&step==='return108') return via('Кабинет 108',[...reverse(restroom),...classroom.slice(4,-2)]);
    if (currentLocation==='college1'&&step==='field') return via('Выход на поле',[...reverse(classroom),[0,.3]]);
    if (currentLocation==='college1'&&step==='return') return via('Выход из колледжа',[...reverse(classroom),[0,.3]]);
    if (currentLocation === 'entrance4') {
      const inward = step === 'return' || step === 'home';
      // The landings overlap in plan view. Only consider the flight under Egor's feet.
      if (inward) return via('Квартира 33', feetY<1.35 ? reverse(stairs.slice(3)) :
        feetY>1.65 ? [...reverse(stairs.slice(0,3)),[-2.85,1.32]] : reverse(stairs.slice(1,4)));
      return via('Выход', feetY>1.65 ? stairs.slice(0,3) : feetY<1.35 ? stairs.slice(3) : stairs.slice(2,5));
    }
    if (currentLocation === 'apartment') {
      if (step === 'shower') {
        if (activeWorld.roomAt(C.position.x,C.position.z) === 'Ванная') return point('Душ',-3,.49,.55);
        return via('Ванная',tail(bath,2));
      }
      if (step === 'dress' || step === 'casual') {
        const route = step === 'dress' ? [...reverse(bath.slice(4)),...wardrobe.slice(1)] : wardrobe;
        return via('Шифонер',route,1.5);
      }
      if (step === 'bag') return via('Рюкзак',tv,1.98);
      if (step === 'shelve'||step==='unpack') return via('Полка над ТВ',[[0,2.5],[0,-2.18],[-3.19,-2],[-3.19,-.46]],1.98);
      if (step === 'essentials') return point(playerInventory.has('intercomKey')?'Часы':'Ключ',playerInventory.has('intercomKey')?-3.245:-3.735,-.48,.3);
      if (step === 'dinner') return via('Ужин',[[0,2.05],[2.04,2.05],[2.7,1.54],[4.61,1.54],[4.61,2.27],[3.7,2.26]],.78);
      if (step === 'sleep') return via('Диван',[[4.57,1.67],[2.3,1.6],[0,2.05],[0,-2.25],[-2.57,-2.25],[-2.57,-4.93],[-3.91,-4.93],[-4.48,-4.04]],.65);
      if (['money','leave','stroll'].includes(step)) return via('Выход',step==='stroll'?[...reverse(wardrobe),[0,3.3]]:exitFlat);
    }
    if (currentLocation === 'home') {
      if(step==='supplies4')return via('Канцтовары · 24/7',[...outdoors.slice(0,6),[88.625,-10.7],[88.625,-1.75],[88.625,-1.2],[92.6,-1.2],[92.6,-.31]]);
      if(step==='bus'&&activeWorld.groceryStore?.inside(C.position.x,C.position.z))
        return via('К выходу',[[92.6,-1.2],[88.625,-1.2],[88.625,-3.4]]);
      if (step === 'bus') return via('Автобус № 1',[...outdoors,[114.4,-10.7],[114.4,-19.5],[115.45,-19.5]]);
      if (step === 'cash') return drop ? point('100 ТИККов',drop.x,drop.z,.14) : point('Тротуар',14.8,8);
      if (step === 'shops') return via('Магазины',[...tail(outdoors,1),[84,-12]]);
      if (step === 'playground') return via('Качели',[...reverse(outdoors.slice(2)),[38,17.6],[46,21],[46,31.95]]);
      if (step === 'return') return via('Подъезд 4',[[135,-18],[135,-10.7],...reverse(outdoors)]);
      return via('Подъезд 4',[[46,31.95],[38,17.6],[14.8,14],[14.8,2]]);
    }
    if (currentLocation === 'college') {
      if (step === 'return') return via('Автобус домой',backBus);
      if (step === 'cafeteria') return via('Корпус 2',second);
      return via('Корпус 1',campus);
    }
    if (currentLocation === 'college1') {
      if (step === 'knock') return via('Кабинет 108',tail(classroom,3));
      if (step === 'enter') return point('Войти',21.6,-5.74);
      if (step === 'seat') return via('Место у Богдана',classroom.slice(-4),.8);
      if (step === 'restroom') {
        const path = [...reverse(classroom.slice(3)),...restroom.slice(1)];
        return door('Мужской туалет')?.open ? via('Кабинка 1',path,.75) : via('Туалет',tail(path,4));
      }
      if (step === 'cafeteria') return via('Выход',[...reverse(restroom),...reverse(hall),[0,.3]]);
    }
    if (currentLocation === 'college2') {
      if (step==='return'||step==='backToFirst') return via('Выход',[[8.52,-7.96],[7.07,-7.96],[7.07,-10.31],...reverse(lunch.slice(0,5))]);
      if (step==='cafeteria') return door('Столовая')?.open ? via('Конец очереди',tail(lunch,1)) : via('Столовая',lunch.slice(0,3));
      if (step==='queue') return point('Очередь',11.58,-7.96);
      if (step==='counter') return point('Касса',8.52,-7.43);
    }
    return null;
  }

  // Project onto the closest leg so a missed turn or a restored save can rejoin the route.
  function nextPoint(path) {
    let best = Infinity, next = 0;
    for (let i=1;i<path.length;i++) {
      const [x,z]=path[i-1], dx=path[i][0]-x, dz=path[i][1]-z;
      const fraction=THREE.MathUtils.clamp(((C.position.x-x)*dx+(C.position.z-z)*dz)/(dx*dx+dz*dz || 1),0,1);
      const offset=distance(x+fraction*dx,z+fraction*dz);
      if (offset<=best) {
        best=offset;
        next=fraction===0 && distance(x,z)>1 ? i-1 : i;
      }
    }
    const tolerance=activeWorld.groundAt ? .46 : 2.1;
    while(next<path.length-1 && distance(...path[next])<tolerance) next++;
    return path[next];
  }

  function render(story, drop, instruction) {
    if (objective.textContent!==instruction) objective.textContent=instruction;
    const target=guide(story,drop);
    beacon.hidden=!target;
    if (!target) return;
    const [x,z]=nextPoint(target.path);
    const meters=distance(x,z);
    if(meters<.48){beacon.hidden=true;return;}
    const angle=Math.atan2(x-C.position.x,C.position.z-z)+yaw;
    const projection=new THREE.Vector3(x,feetY+target.height,z).project(C);
    const visible=Math.cos(angle)>.1 && Math.abs(projection.x)<.79 && Math.abs(projection.y)<.67;
    const left=visible ? 50+projection.x*50 : 50+Math.sin(angle)*38;
    let top=visible ? 50-projection.y*50 : 49-Math.cos(angle)*32;
    if(left*sw/100 < Math.min(390,sw*.53) && top*sh/100 < 245) {
      top=Math.max(top,Math.min(80,24500/sh));
    }
    // Leave the current interaction hint and the run button unobstructed.
    const interactionTop=sh-(sh<=450 ? 124 : 146);
    if(left*sw/100>Math.max(sw-365,Math.min(390,sw*.53)) && top*sh/100>interactionTop-44 && interactionUI.style.display==='block') {
      top=Math.min(top,(interactionTop-65)*100/sh);
    }
    beacon.style.left=THREE.MathUtils.clamp(left,13,87)+'%';
    beacon.style.top=THREE.MathUtils.clamp(top,16,81)+'%';
    arrow.style.transform='rotate('+(visible?Math.PI:angle)+'rad)';
    const message=target.name+(meters>2?' · '+Math.round(meters)+' м':'');
    if (label.textContent!==message) label.textContent=message;
  }
  return {render, hide(){beacon.hidden=true;}};
}
