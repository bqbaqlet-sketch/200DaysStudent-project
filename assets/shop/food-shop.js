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

function createFoodShop(){
 for(const item of FOOD_MENU){
  playerInventory.registerItem('food-'+item.id,{name:item.name,icon:item.drink?'drink':'food',useLabel:item.drink?'Выпить':'Съесть'});
 }
 const panel=document.createElement('section');panel.id='foodShop';panel.hidden=true;
 panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','foodShopTitle');
 panel.innerHTML=`<div class="foodSheet">
  <header class="foodHeader"><div><h2 id="foodShopTitle"></h2><div class="foodCash"></div></div><button type="button" class="foodClose" aria-label="Закрыть меню">×</button></header>
  <div class="foodCatalog"></div><div class="foodResult" role="status"></div>
 </div>`;
 document.body.append(panel);
 const title=panel.querySelector('h2'),cash=panel.querySelector('.foodCash'),catalog=panel.querySelector('.foodCatalog');
 const closeButton=panel.querySelector('.foodClose'),result=panel.querySelector('.foodResult');
 let opened=null,previousFocus=null,purchasing=false;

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
   result.textContent=item.name+' · в инвентаре';
  }finally{purchasing=false;}
 }
 function close(){
  if(!opened)return;
  opened=null;panel.hidden=true;resetInput();clockFrame=null;
  if(previousFocus?.isConnected&&previousFocus.getClientRects().length)previousFocus.focus({preventScroll:true});
  updateInteraction(performance.now());
 }
 function open(){
  if(opened||frontEnd?.phase!=='game'||!target())return false;
  opened=counter();previousFocus=document.activeElement;
  title.textContent=opened.title+(window.firstDay?.step==='counter'?' · Обед первокурсника':'');result.textContent='';refreshCash();catalog.replaceChildren();catalog.scrollTop=0;
  for(const [label,drink] of [['Еда',false],['Напитки',true]]){
   const section=document.createElement('section'),heading=document.createElement('h3');heading.textContent=label;section.append(heading);
   for(const item of FOOD_MENU.filter(item=>!!item.drink===drink&&(item.id!=='bread'||opened.id==='grocery'))){
    const row=document.createElement('div'),name=document.createElement('span'),button=document.createElement('button');
    row.className='foodRow';name.textContent=item.name;button.type='button';button.dataset.foodItem=item.id;
    const amount=window.firstDay?.step==='counter'?firstDay.tutorialPrice(item.id):item.prices[opened.slot];
    if(amount===null)continue;
    const price=TIKK_FORMAT.format(amount)+' ТИККов';
    button.textContent=price;button.setAttribute('aria-label','Купить: '+item.name+' · '+price);
    row.append(name,button);section.append(row);inventoryUI.bindPress(button,()=>buy(item));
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
 const model=mobileGraphics.buildCollege(()=>buildClassroomCharacter(asset,'food-seller-'+counter.id,asset.joints[0][2][1],1.35));
 model.root.position.set(...counter.person);model.root.rotation.y=counter.yaw;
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
  const look=near?THREE.MathUtils.clamp(-Math.atan2(side*dx,side*dz),-.48,.48):0;
  model.pose({time,look});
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
