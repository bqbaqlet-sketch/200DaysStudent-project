const TIKK_FORMAT=new Intl.NumberFormat('ru-RU');
const STARTING_TIKK=5000;
function formatTikk(amount){return TIKK_FORMAT.format(amount)+' $TIKK';}

function createClothingStore(){
 let balance=STARTING_TIKK,dialog=null,previousFocus=null;
 let balanceLabel,items,status;
 const cost=product=>gameMode==='tester'?0:product.price;
 function target(){
  if(currentLocation!=='home')return null;
  const counter=activeWorld.clothingShop?.counter;
  if(!counter||Math.abs(feetY-.12)>.23)return null;
  const dx=C.position.x-counter.x,dz=C.position.z-counter.z;
  if(Math.abs(dx)>1.18||dz<.60||dz>1.72)return null;
  const open=activeWorld.clothingSeller?.state.working;
  return {id:'clothing-counter',action:'buyClothes',allowed:open,caption:'Одежда',
   hint:open?'Одежда · Нажмите E или кнопку':'Магазин одежды · 06:00–22:00',
   restriction:'Магазин одежды закрыт. Часы работы 06:00–22:00.'};
 }
 function buy(product){
  const price=cost(product);
  if(!dialog?.open||!target()?.allowed||playerClothing.owned.has(product.id)||balance<price)return;
  playerClothing.slots.push(product.id);
  playerClothing.owned.add(product.id);
  balance-=price;
  locations.apartment?.wardrobe.refreshClothes();
  render();
  status.textContent='«'+product.name+'» уже на вешалке в шкафу дома.';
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
  if(dialog?.open||frontEnd?.blocking||!target()?.allowed)return;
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
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 }
 function reset(){close();balance=STARTING_TIKK;}
 return {target,open,close,reset,get opened(){return !!dialog?.open}};
}
const clothingStore=createClothingStore();
