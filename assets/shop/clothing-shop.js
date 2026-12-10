const TIKK_FORMAT=new Intl.NumberFormat('ru-RU');
const TESTER_STARTING_TIKK=5000;
const SELLER_PURCHASE_LINE='Отличный выбор, братан';
function formatTikk(amount){return TIKK_FORMAT.format(amount)+' $TIKK';}

function createClothingStore(){
 let balance=0,dialog=null,previousFocus=null;
 let balanceLabel,items,status,button,purchase=0;
 // The shop controller is initialized before the cameras are built.
 let screenPoint;
 const cost=product=>gameMode==='tester'?0:product.price;
 function target(){
  if(currentLocation!=='home')return null;
  const checkout=activeWorld.clothingShop?.checkout;
  if(!checkout||Math.abs(feetY-.12)>.23)return null;
  const [x,,z]=checkout,dx=C.position.x-x,dz=C.position.z-z;
  if(Math.abs(dx)>1.18||dz<-.86||dz>.30)return null;
  const open=activeWorld.clothingSeller?.state.working;
  return {id:'clothing-counter',action:'buyClothes',allowed:open,caption:'Купить',
   hint:open?'Магазин одежды · Нажмите E или кнопку «Купить»':'Магазин одежды · 06:00–22:00',
   restriction:'Магазин одежды закрыт. Часы работы 06:00–22:00.'};
 }
 function updateButton(interactionTarget){
  if(interactionTarget?.action!=='buyClothes'||!interactionTarget.allowed){
   if(button)button.hidden=true;
   return false;
  }
  C.updateMatrixWorld();
  screenPoint??=new THREE.Vector3();
  screenPoint.fromArray(activeWorld.clothingShop.checkout).project(C);
  if(screenPoint.z< -1||screenPoint.z>1||Math.abs(screenPoint.x)>.82||Math.abs(screenPoint.y)>.84){
   if(button)button.hidden=true;
   return false;
  }
  if(!button){
   button=document.createElement('button');button.type='button';button.id='clothingCheckout';
   button.textContent='Купить';
   button.addEventListener('pointerdown',event=>event.stopPropagation());
   button.addEventListener('keydown',event=>{if(event.code!=='KeyE')event.stopPropagation();});
   button.addEventListener('click',open);
   document.body.append(button);
  }
  const rect=R.domElement.getBoundingClientRect();
  button.style.left=rect.left+(screenPoint.x+1)*rect.width/2+'px';
  button.style.top=rect.top+(1-screenPoint.y)*rect.height/2+'px';
  button.hidden=false;
  return true;
 }
 function buy(product){
  const price=cost(product);
  if(!dialog?.open||!target()?.allowed||playerClothing.owned.has(product.id)||balance<price)return;
  playerClothing.slots.push(product.id);
  playerClothing.owned.add(product.id);
  balance-=price;
  const {root}=activeWorld.clothingSeller,world=activeWorld,ticket=++purchase;
  const position=root.position.clone();
  position.y+=1.6;
  gameAudio?.playWhenReady('shop-purchase-thanks',{position,range:15,volume:.95,ui:true},
   ()=>ticket===purchase&&activeWorld===world&&frontEnd?.phase==='game'&&!document.hidden);
  locations.apartment?.wardrobe.refreshClothes();
  render();
  status.textContent='«'+SELLER_PURCHASE_LINE+'!» Комплект уже на вешалке в шкафу дома.';
  dialog.querySelector('.shop-close').focus({preventScroll:true});
 }
 function render(){
  balanceLabel.textContent=formatTikk(balance);
  items.replaceChildren();
  for(const product of CLOTHING_PRODUCTS){
   const card=document.createElement('li'),detail=document.createElement('div');
   const name=document.createElement('strong'),price=document.createElement('div'),button=document.createElement('button');
   const owned=playerClothing.owned.has(product.id),amount=cost(product);
   name.textContent=product.name;
   price.className='shop-price';
   price.textContent=amount?formatTikk(amount):'Бесплатно в тестовом режиме';
   detail.append(name,price);
   button.type='button';
   button.textContent=owned?'Куплено':balance<amount?'Не хватает $TIKK':'Купить';
   button.disabled=owned||balance<amount;
   button.addEventListener('click',()=>buy(product));
   const preview=CLOTHING_PREVIEWS[product.id];
   if(preview){
    const image=document.createElement('img');
    image.src=preview;image.alt='';image.width=70;image.height=92;
    detail.prepend(image);
   }
   card.append(detail,button);
   items.append(card);
  }
 }
 function mount(){
  dialog=document.createElement('dialog');
  dialog.id='clothingShopDialog';
  dialog.setAttribute('aria-labelledby','clothingShopTitle');
  dialog.innerHTML=`<header>
   <div><h2 id="clothingShopTitle">Магазин одежды</h2><p>Баланс <strong class="shop-balance"></strong></p></div>
   <button type="button" class="shop-close" aria-label="Закрыть магазин" autofocus>×</button>
  </header>
  <ul aria-label="Комплекты одежды"></ul>
  <p class="shop-status" role="status"></p>`;
  document.body.append(dialog);
  balanceLabel=dialog.querySelector('.shop-balance');
  status=dialog.querySelector('.shop-status');
  items=dialog.querySelector('ul');
  dialog.querySelector('.shop-close').addEventListener('click',close);
  dialog.addEventListener('cancel',event=>{event.preventDefault();close();});
  for(const type of ['keydown','keyup'])dialog.addEventListener(type,event=>event.stopPropagation());
 }
 function open(){
  const interactionTarget=getInteractionTarget();
  if(dialog?.open||frontEnd?.blocking||interactionTarget?.action!=='buyClothes'||!interactionTarget.allowed)return;
  if(!dialog)mount();
  previousFocus=document.activeElement;
  status.textContent='';
  render();
  resetInput();closeDoorChoices();timeControls.close();gameAudio?.pause();
  dialog.showModal();
  clockFrame=null;
  updateInteraction(performance.now());
 }
 function close(){
  if(!dialog?.open)return;
  dialog.close();clockFrame=null;resetInput();
  updateInteraction(performance.now());
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 }
 function reset(){close();balance=gameMode==='tester'?TESTER_STARTING_TIKK:0;purchase++;}
 return {target,open,close,reset,updateButton,restoreBalance(value){if(Number.isSafeInteger(value)&&value>=0)balance=value;},
  get balance(){return balance;},get opened(){return !!dialog?.open}};
}
const clothingStore=createClothingStore();
