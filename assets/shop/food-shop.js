const FOOD_MENU=[
 {id:'bread',name:'Хлеб',prices:[50,50]},
 {id:'hot-dog',name:'Хот-дог',prices:[320,250]},
 {id:'pizza',name:'Кусок пиццы',prices:[350,280]},
 {id:'belyash',name:'Беляш',prices:[240,180]},
 {id:'samsa',name:'Самса',prices:[280,210]},
 {id:'bun',name:'Булочка',prices:[180,130]},
 {id:'sandwich',name:'Сэндвич',prices:[420,340]},
 {id:'tea',name:'Чай',prices:[140,100],drink:true},
 {id:'juice',name:'Сок',prices:[220,160],drink:true},
 {id:'water',name:'Вода',prices:[150,110],drink:true}
];
const FOOD_COUNTERS={
 college2:{id:'cafeteria',title:'Столовая TIMC',slot:0,person:[8.52,0,-6.66],counter:[8.52,.8,-7.43],yaw:Math.PI},
 college:{id:'kiosk',title:'Киоск у колледжа',slot:1,person:[51.23,.16,39.28],counter:[51.23,1.16,40.36],yaw:0}
};

// Shared drawings keep the item recognisable when it moves into a pocket.
function foodIllustration(id){
 const pastry={
  'hot-dog':'<rect x="5" y="19" width="54" height="28" rx="14" fill="#edac57"/><rect x="3" y="25" width="58" height="14" rx="7" fill="#c65439"/><path d="M10 34q6-9 11-2t11 0 11 0 11-1" stroke="#ffdb52" stroke-width="4" fill="none"/>',
  bread:'<rect x="5" y="15" width="54" height="34" rx="16" fill="#d98a3c"/><path d="m15 19 5 10m9-13 5 10m8-9 5 10" stroke="#ffe0a3" stroke-width="5"/>',
  pizza:'<path d="M9 14Q34 2 57 16L28 58Z" fill="#ffcc59"/><path d="M10 14Q34 2 57 16" stroke="#c97135" stroke-width="9"/><g fill="#d75033"><circle cx="24" cy="22" r="5"/><circle cx="42" cy="22" r="5"/><circle cx="30" cy="37" r="6"/></g>',
  sandwich:'<path d="M5 32 50 8l8 30-41 14Z" fill="#efac55"/><path d="M8 36 52 20l5 21-40 13Z" fill="#6e9947"/><path d="M8 42 53 26l4 18-39 12Z" fill="#cd5345"/><path d="M7 43 55 27l3 20-41 11Z" fill="#ffe3a4"/>',
  belyash:'<circle cx="32" cy="32" r="24" fill="#dd873b"/><circle cx="32" cy="32" r="12" fill="#f9c46a"/><circle cx="32" cy="32" r="7" fill="#875133"/>',
  samsa:'<path d="M6 48Q2 45 28 10q4-6 9 0l21 34q4 9-12 8Z" fill="#de8839"/><path d="M12 44 32 16 51 45" fill="#efac47"/><path d="m28 32 3-1m6 5-2 2m-9 2-2-1m8-14 1 2" stroke="#fff3c2" stroke-width="3"/>',
  bun:'<ellipse cx="32" cy="34" rx="27" ry="21" fill="#db833a"/><path d="M12 40Q4 24 25 18t25 12-19 15-11-14 14-2" fill="#f4b053" stroke="#ffdf9d" stroke-width="4"/>',
  water:'<path d="M25 10v7l-7 9v26q0 6 6 6h16q6 0 6-6V26l-7-9v-7" fill="#a3dce7"/><rect x="23" y="5" width="18" height="8" rx="2" fill="#217da6"/><path d="M18 31h28v15H18" fill="#278db8"/><path d="M32 32q-9 12 0 12t0-12" fill="white"/>',
  tea:'<path d="M42 25q20-5 15 10t-16 7" fill="none" stroke="#458574" stroke-width="5"/><path d="M8 22h40q0 34-20 32T8 22" fill="#6aab8b"/><ellipse cx="28" cy="22" rx="20" ry="6" fill="#a0532e" stroke="#e6f7da" stroke-width="3"/><path d="M23 13q-6-4 0-9m10 9q-5-6 0-10" fill="none" stroke="#74a598" stroke-width="2"/>',
  juice:'<path d="m34 25 6-19h11" stroke="#619e4d" fill="none" stroke-width="4"/><path d="M12 25l7-12h16l6 12v32H12Z" fill="#ffd669"/><path d="m35 13 15 4v36l-9 4V25" fill="#e89439"/><circle cx="26" cy="40" r="10" fill="#ef8425"/><path d="M26 32q0-9 10-6Z" fill="#5c9e53"/>'
 };
 return '<svg viewBox="0 0 64 64" aria-hidden="true" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="32" cy="55" rx="22" ry="4" fill="#55330a" opacity=".13"/><g transform="rotate('+(['hot-dog','bread'].includes(id)?-24:0)+' 32 32)">'+(pastry[id]||pastry.bun)+'</g></svg>';
}

function createFoodShop(){
 for(const item of FOOD_MENU){
  playerInventory.registerItem('food-'+item.id,{name:item.name,icon:item.drink?'drink':'food',useLabel:item.drink?'Выпить':'Съесть'});
 }
 const panel=document.createElement('section');panel.id='foodShop';panel.hidden=true;
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','foodShopTitle');
 panel.innerHTML=`<div class="foodSheet">
  <header class="foodHeader"><div><small>Меню</small><h2 id="foodShopTitle"></h2></div><div class="foodCash"></div><button type="button" class="foodClose" aria-label="Закрыть меню">×</button></header>
  <div class="foodCatalog"></div><div class="foodResult" role="status"></div>
 </div>`;
 document.body.append(panel);
 const title=panel.querySelector('h2'),cash=panel.querySelector('.foodCash'),catalog=panel.querySelector('.foodCatalog');
 const closeButton=panel.querySelector('.foodClose'),result=panel.querySelector('.foodResult');
 let opened=null,previousFocus=null,purchasing=false,bought=false;

 function counter(){
  const store=activeWorld.groceryStore;
  if(store?.inside(C.position.x,C.position.z))return store.checkout;
  return activeWorld.foodSeller?FOOD_COUNTERS[currentLocation]:null;
 }
 function target(){
  const shop=counter();if(!shop)return null;
  const [x,y,z]=shop.counter,dx=x-C.position.x,dz=z-C.position.z;
  const side=shop.yaw===0?1:-1;
  if(Math.abs(feetY)>.28||dz*side>-.08||Math.hypot(dx,dz)>1.7)return null;
  if(-Math.sin(yaw)*dx-Math.cos(yaw)*dz<=.33*Math.hypot(dx,dz)||Math.abs(pitch)>1.15)return null;
  return {id:'food-'+shop.id,action:'buyFood',allowed:true,caption:'Меню',hint:shop.title+' · Меню · E или кнопка'};
 }
 function refreshCash(){cash.textContent='Наличные: '+TIKK_FORMAT.format(gameCash.balance)+' ТИККов';}
 function buy(item){
  if(!opened||purchasing||document.hidden||renderingRecovery.blocked||opened!==counter())return;
  const lesson=window.firstDay?.step==='counter';
  const price=lesson?firstDay.tutorialPrice(item.id):item.prices[opened.slot];
  if(price===null)return;
  if(window.firstDay?.second?.savingFare&&gameCash.balance-price<BUS_ROUTE.fare){
   result.textContent='Оставь '+BUS_ROUTE.fare+' ТИККов на автобус до колледжа.';return;
  }
  if(gameCash.balance<price){result.textContent='Недостаточно наличных.';return;}
  if(!playerInventory.slots.includes(null)){result.textContent='В инвентаре нет свободных ячеек.';return;}
  purchasing=true;
  try{
   if(!gameCash.spend(price,'food-purchase'))return;
   if(!playerInventory.collect('food-'+item.id)){
    gameCash.credit(price,'food-refund');result.textContent='В инвентаре нет свободных ячеек.';return;
   }
   window.firstDay?.purchase(item.id);
   if(lesson)catalog.querySelector('[data-food-item="'+item.id+'"]').disabled=true;
   bought=true;
   result.textContent=item.id==='bread'&&window.firstDay?.step==='returnHome'?'Хлеб в рюкзаке. Отнеси его маме.':
    item.name+' в инвентаре. Закрой меню, нажми на рюкзак справа и выбери «'+item.name+'» → «'+(item.drink?'Выпить':'Съесть')+'».';
  }finally{purchasing=false;}
 }
 function close(){
  if(!opened)return;
  opened=null;panel.hidden=true;resetInput();clockFrame=null;
  if(bought){inventoryUI.expand(true);bought=false;}
  if(previousFocus?.isConnected&&previousFocus.getClientRects().length)previousFocus.focus({preventScroll:true});
  updateInteraction(performance.now());
 }
 function open(){
  if(opened||frontEnd?.phase!=='game'||!target())return false;
  opened=counter();previousFocus=document.activeElement;
  title.textContent=opened.title+(window.firstDay?.step==='counter'?' · Обед первокурсника':'');result.textContent='Нажми на цену, чтобы купить. Покупки попадут в инвентарь.';refreshCash();catalog.replaceChildren();catalog.scrollTop=0;
  if(opened.id==='grocery'&&currentLocation==='home'&&window.firstDay?.second?.savingFare){
   firstDay.second.shop(catalog,result,()=>{bought=true;});
  }
  for(const [label,drink] of [['Еда',false],['Напитки',true]]){
   const section=document.createElement('section'),heading=document.createElement('h3');heading.textContent=label;section.append(heading);
   for(const item of FOOD_MENU.filter(item=>!!item.drink===drink&&(item.id!=='bread'||opened.id==='grocery'))){
    const row=document.createElement('div'),name=document.createElement('span'),button=document.createElement('button');
    row.className='foodRow';name.textContent=item.name;button.type='button';button.dataset.foodItem=item.id;
    const amount=window.firstDay?.step==='counter'?firstDay.tutorialPrice(item.id):item.prices[opened.slot];
    if(amount===null)continue;
    const price=TIKK_FORMAT.format(amount)+' ТИККов';
    button.textContent=price;button.setAttribute('aria-label','Купить: '+item.name+' · '+price);
    const art=document.createElement('span'),detail=document.createElement('small');
    art.className='foodArt';art.innerHTML=foodIllustration(item.id);
    detail.textContent=item.id==='bread'?'Свежая выпечка':drink?'Вода +'+NEEDS_DRINKS[item.id]:'Сытость +'+NEEDS_FOOD[item.id];
    name.append(detail);row.append(art,name,button);section.append(row);inventoryUI.bindPress(button,()=>buy(item));
   }
   catalog.append(section);
  }
  resetInput();clockFrame=null;gameAudio?.pause();panel.hidden=false;updateInteraction(performance.now());closeButton.focus({preventScroll:true});
  return true;
 }
 inventoryUI.bindPress(closeButton,close);
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','wheel'])panel.addEventListener(type,event=>event.stopPropagation());
 addEventListener('keydown',event=>{
  if(!opened)return;
  event.stopImmediatePropagation();
  if(event.code==='Escape'){event.preventDefault();if(!event.repeat)close();}
  else if(event.code==='Tab'){
   event.preventDefault();const controls=[...panel.querySelectorAll('button')],index=controls.indexOf(document.activeElement);
   controls[(index+(event.shiftKey?-1:1)+controls.length)%controls.length]?.focus();
  }else if(!['Enter','Space','ArrowUp','ArrowDown','PageUp','PageDown'].includes(event.code))event.preventDefault();
 },true);
 addEventListener('keyup',event=>{if(opened)event.stopImmediatePropagation();},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close();});
 document.addEventListener('webglcontextlost',close,true);
 addEventListener('game:cash-change',()=>{if(opened)refreshCash();});
 return {open,close,target,get opened(){return !!opened;}};
}

function installFoodSeller(world,id){
 const counter=FOOD_COUNTERS[id];if(!counter||world.foodSeller)return;
 const asset=foodSellerAssets[counter.id];
 const model=mobileGraphics.buildCollege(()=>buildClassroomCharacter({...asset,armBindCorrection:true},'food-seller-'+counter.id,asset.joints[0][2][1],1.35));
 model.root.scale.x=1;
 model.root.position.set(...counter.person);
 model.root.position.z+=counter.yaw===0?.38:-.16;model.root.rotation.y=counter.yaw;
 model.root.userData={role:'Продавец',shop:counter.id};world.scene.add(model.root);
 const shadow=createClassroomCharacterShadow(world.scene);
 shadow.position.set(counter.person[0],counter.person[1]+.006,counter.person[2]);shadow.visible=true;
 world.foodSeller=model.root;
 const previous=world.updateCharacters,hit=world.dynamicHit;
  let lastPose=-Infinity;
  function pose(player,force=false){
  const time=clockElapsedMs/1000;
  if(!force&&Math.abs(time-lastPose)<.075)return;
  lastPose=time;
  const position=player??{x:C.position.x,z:C.position.z};
  const dx=position.x-counter.person[0],dz=position.z-counter.person[2],side=counter.yaw===0?1:-1;
  const near=dz*side>0&&Math.hypot(dx,dz)<4;
  const look=near?THREE.MathUtils.clamp(Math.atan2(side*dx,side*dz),-.58,.58):.14*Math.sin(time*.53);
  const move=Math.sin(time*.97)**8;
  const cafe=counter.id==='cafeteria',level=counter.counter[1]-counter.person[1]+.045;
  model.pose({time,look:look*.77,torsoTurn:look*.23,lean:.075,headPitch:near?0:.16+.08*move,
   handTargets:[{x:cafe?-.045:-.217,y:level+(cafe?.14:0),z:cafe?.32:.38,flex:.08},{x:.225,y:level+(cafe?.102:.018)+(near?.09:.05)*move,z:.39-.05*move,flex:.1}]});
  shadow.position.z=model.root.position.z;
 }
 world.updateCharacters=function(player,sync=false){
  const value=previous?.call(this,player,sync);pose(player,sync);
  return value;
 };
 if(id==='college2'){
  const update=world.update;
  world.update=function(dt,player){update.call(this,dt,player);pose(player);};
 }
 world.dynamicHit=(x,z,feet)=>!!hit?.call(world,x,z,feet)||Math.abs(feet-counter.person[1])<.35&&Math.hypot(x-counter.person[0],z-counter.person[2])<.49;
}
