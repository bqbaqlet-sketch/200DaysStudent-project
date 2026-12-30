function createInventoryInterface(){
 const icons={
  notebook:'<rect x="5" y="3" width="23" height="26" rx="3" fill="#68bcb2" stroke="#a4e4d6"/><path d="M9 4v24" stroke="#216c72"/><rect x="12" y="8" width="13" height="8" rx="1" fill="#fffbe9" stroke="none"/><path d="M14 11h8m-8 2h6" stroke="#445464" stroke-width=".9"/>',
  ballpen:'<path d="m4 28 2-7L23 4q2-2 5 1l-1 4L10 26Z" fill="#589ae4" stroke="#bddffc"/><path d="m18 6 4 4m-15 11 4 4M4 28l3-3" stroke="#fff"/>',
  food:'<path d="M3 18h26m-24 4h22l-2 5H7zM5 14a11 8 0 0 1 22 0zM11 10h1m7-2h1"/>',
  drink:'<path d="M6 10h20l-3 18H9zm-1 0h22M17 10l3-7h6"/>',
  inventory:'<path d="M9 10V8a7 7 0 0 1 14 0v2M8 10h16l3 5v14H5V15zM9 21h14v8M9 15h14"/>',
  phone:'<rect x="8" y="2" width="16" height="28" rx="3"/><path d="M13 6h6M14 26h4"/>',
  key:'<circle cx="11" cy="11" r="6"/><path d="m15 15 12 12m-3-3 3-3m-7-1 3-3"/>',
  watch:'<path d="M12 8V2h8v6m-8 16v6h8v-6"/><circle cx="16" cy="16" r="10"/><path d="M16 10v7l4 2"/>',
  item:'<path d="m4 9 12-6 12 6v14l-12 6-12-6zm0 0 12 7 12-7M16 16v13M10 6l12 7"/>',
  backpack:'<path d="M8 10V7a8 8 0 0 1 16 0v3" fill="none" stroke="#bcd7aa"/><rect x="5" y="7" width="22" height="23" rx="7" fill="#6d984b" stroke="#c4d6ae"/><circle cx="11" cy="10" r="4" fill="#f5f0dc"/><circle cx="21" cy="10" r="4" fill="#f5f0dc"/><circle cx="12" cy="10" r="1.5" fill="#26372c"/><circle cx="22" cy="10" r="1.5" fill="#26372c"/><path d="M9 19q7 5 14-1M9 25h14" fill="none" stroke="#263d2b"/>'
 };
 const svg=(name,filled=false)=>'<svg viewBox="0 0 32 32" aria-hidden="true" fill="'+(filled?'currentColor':'none')+'" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">'+(icons[name]||icons.item)+'</svg>';
 const dock=document.createElement('nav');dock.id='utilityDock';dock.setAttribute('aria-label','Игровая панель');dock.dataset.expanded='false';dock.dataset.inventoryOpen='false';
 dock.innerHTML='<div id="utilityActions" class="utilityActions" hidden><button id="inventoryLauncher" type="button" aria-label="Инвентарь" aria-controls="inventoryPanel" aria-expanded="false">'+svg('inventory')+'</button><button id="phoneLauncher" type="button" aria-label="Телефон" aria-controls="gamePhonePanel" aria-expanded="false">'+svg('phone')+'</button></div><button id="utilityHandle" type="button" aria-label="Открыть игровую панель" aria-expanded="false" aria-controls="utilityActions"><svg viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 5-7 7 7 7"/></svg></button>';
 const panel=document.createElement('section');panel.id='inventoryPanel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-labelledby','inventoryTitle');
 panel.innerHTML='<header class="inventoryHeading"><h2 id="inventoryTitle">Инвентарь</h2><span id="inventoryCount" aria-live="polite"></span><button id="inventoryClose" type="button" aria-label="Закрыть инвентарь">×</button></header><div class="backpackEquipment">'+svg('backpack')+'<div class="backpackEquipmentText"><strong id="backpackLabel">Рюкзак дома</strong><span id="backpackStatus">На полке над телевизором</span></div><button id="removeBackpack" type="button" hidden>Снять рюкзак</button></div><div id="inventorySlots" role="group" aria-label="Ячейки инвентаря"></div><div id="inventoryHelp" role="status"></div>';
 document.body.append(dock,panel);
 const handle=document.getElementById('utilityHandle'),launcher=document.getElementById('inventoryLauncher'),actions=dock.querySelector('.utilityActions');
 const slots=document.getElementById('inventorySlots'),count=document.getElementById('inventoryCount'),help=document.getElementById('inventoryHelp');
 const remove=document.getElementById('removeBackpack'),bagLabel=document.getElementById('backpackLabel'),bagStatus=document.getElementById('backpackStatus');
 let expanded=false,opened=false,selected=null,previousFocus=null,gesture=null,ignoreClickUntil=0,pendingClick=null;
 function ignoreCompatibilityClick(event){
  if(event.pointerType!=='mouse')pendingClick={id:event.pointerId,x:event.clientX,y:event.clientY,until:performance.now()+700};
 }
 // Handle direct touch taps too: a cancelled edge swipe can suppress the next
 // compatibility click even though its pointerdown/pointerup both arrived.
 function press(button,callback){
  let pointer=null,ignoreUntil=0;
  button.addEventListener('pointerdown',event=>{
   if(button.disabled||event.pointerType==='mouse'||event.button!==0)return;
   pointer={id:event.pointerId,x:event.clientX,y:event.clientY};button.setPointerCapture(event.pointerId);
  });
  button.addEventListener('pointerup',event=>{
   if(!pointer||pointer.id!==event.pointerId)return;
   const tap=Math.hypot(event.clientX-pointer.x,event.clientY-pointer.y)<9;pointer=null;
   if(tap&&!button.disabled){ignoreUntil=performance.now()+500;ignoreCompatibilityClick(event);event.preventDefault();callback(event);}
  });
  for(const type of ['pointercancel','lostpointercapture'])button.addEventListener(type,()=>{pointer=null;});
  button.addEventListener('click',event=>{if(button.disabled||performance.now()<ignoreUntil){event.preventDefault();return;}callback(event);});
 }
 function available(){return frontEnd?.phase==='game'&&!document.hidden&&sw>=sh&&!renderingRecovery.blocked;}
 function refresh(){
  const data=playerInventory.slots,equipped=playerInventory.backpackEquipped;
  const lesson=['tools4','tools5'].includes(window.firstDay?.step)?firstDay.second.stationery:null;
  if(selected!==null&&(selected>=data.length||!data[selected]))selected=null;
  panel.dataset.capacity=String(data.length);count.textContent=data.filter(Boolean).length+' / '+data.length;
  bagLabel.textContent=!equipped?'Рюкзак дома':window.playerBackpack?.onChair()?'Рюкзак на спинке стула':'Рюкзак надет';
  bagStatus.textContent=equipped?'5 карманов + 15 ячеек рюкзака':playerInventory.storedItems.length?'На полке · Внутри: '+playerInventory.storedItems.length:'На полке над телевизором';
  remove.hidden=!equipped;remove.disabled=currentLocation!=='apartment';remove.title=remove.disabled?'Снять рюкзак можно только в квартире':'Вернуть рюкзак на полку вместе с его содержимым';
  slots.replaceChildren();
  data.forEach((id,index)=>{
   const button=document.createElement('button');button.type='button';button.className='inventorySlot';button.dataset.inventorySlot=String(index);button.dataset.empty=String(!id);button.dataset.bag=String(index>=5);
   button.setAttribute('aria-pressed',String(selected===index));
   const item=id?playerInventory.describe(id):null;button.setAttribute('aria-label','Ячейка '+(index+1)+': '+(item?.name||'пусто'));
   if(lesson){
    button.disabled=!lesson.matches(id);
    button.dataset.take=String(!button.disabled);
   }
   const number=document.createElement('span');number.className='inventorySlotNumber';number.textContent=String(index+1);button.append(number);
   if(item){const image=document.createElement('span');button.dataset.item=id;image.innerHTML=id.startsWith('food-')?foodIllustration(id.slice(5)):svg(item.icon);const name=document.createElement('span');name.className='inventorySlotName';name.textContent=id==='intercomKey'?'Ключ':item.name;button.append(image,name);button.title=item.name;}
   button.draggable=!lesson&&!!id&&!item.fixed;
   press(button,()=>{
    if(lesson){if(lesson.matches(id)){selected=index;refresh();}return;}
    if(selected===null){if(!id)return;selected=index;refresh();}
    else if(selected===index){selected=null;refresh();}
    else{const from=selected;selected=null;if(!playerInventory.move(from,index))refresh();}
    slots.querySelector('[data-inventory-slot="'+index+'"]')?.focus({preventScroll:true});
   });
   button.addEventListener('dragstart',event=>{if(!button.draggable){event.preventDefault();return;}selected=index;button.setAttribute('aria-pressed','true');event.dataTransfer.setData('application/x-student-inventory',String(index));event.dataTransfer.effectAllowed='move';event.stopPropagation();});
   button.addEventListener('dragover',event=>{if(event.dataTransfer.types.includes('application/x-student-inventory'))event.preventDefault();});
   button.addEventListener('drop',event=>{event.preventDefault();event.stopPropagation();const from=Number(event.dataTransfer.getData('application/x-student-inventory'));selected=null;if(event.dataTransfer.types.includes('application/x-student-inventory')&&!playerInventory.move(from,index))refresh();});
   slots.append(button);
  });
  if(selected!==null){const item=playerInventory.describe(data[selected]);help.textContent=item.useLabel?item.name:item.name+(item.fixed?' · Всегда при вас.':' · Выберите ячейку для перемещения.');
   if(item.id==='watch'){const toggle=document.createElement('button');toggle.id='inventoryWatchToggle';toggle.type='button';toggle.textContent=playerInventory.watchEquipped?'Снять часы':'Надеть часы';press(toggle,()=>{if(playerInventory.watchEquipped)playerInventory.unequipWatch();else playerInventory.equipWatch();slots.querySelector('[data-inventory-slot="'+selected+'"]')?.focus();});help.append(toggle);}
  }
  else help.textContent=window.firstDay?.step==='eat'?'Выбери булочку или воду. Здесь появится кнопка действия.':equipped?'Последние 15 ячеек останутся в рюкзаке, если его снять.':'Нажмите на предмет, затем на ячейку, чтобы переместить его.';
  const item=selected===null?null:playerInventory.describe(data[selected]);
  if(lesson){
   const ready=lesson.matches(item?.id);
   help.textContent=ready?item.description:lesson.prompt;
   if(ready||lesson.loan){
    const take=document.createElement('button');
    take.type='button';take.className='inventoryUseItem';take.dataset.supply=lesson.kind;
    take.textContent=lesson.loan?'Взять со стола':'Достать';
    press(take,()=>{selected=null;lesson.take(ready?item.id:null);refresh();});
    help.append(take);
   }
   return;
  }
  if(item?.useLabel){
   const use=document.createElement('button'),slot=selected;use.type='button';use.className='inventoryUseItem';use.textContent=item.useLabel;
   press(use,()=>{if(playerInventory.use(slot))slots.querySelector('[data-inventory-slot="'+slot+'"]')?.focus({preventScroll:true});});help.append(use);
  }
 }
 function close(collapse=false){
  if(collapse)window.gamePhone?.close();
  const wasOpen=opened;opened=false;panel.hidden=true;selected=null;dock.dataset.inventoryOpen='false';launcher.setAttribute('aria-expanded','false');document.documentElement.classList.remove('inventoryOpen');
  if(wasOpen){clockFrame=null;resetInput();updateInteraction(performance.now());if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});}
  if(collapse){expanded=false;dock.dataset.expanded='false';actions.hidden=true;handle.setAttribute('aria-expanded','false');handle.setAttribute('aria-label','Открыть игровую панель');}
 }
 function expand(value){
  if(!available())return;
  if(!value)close(true);
  else{expanded=true;dock.dataset.expanded='true';actions.hidden=false;handle.setAttribute('aria-expanded','true');handle.setAttribute('aria-label','Свернуть игровую панель');}
 }
 function open(){
  if(opened||!available()||gameCalendar.opened||clothingStore.opened||timeControls.opened)return false;
  window.gamePhone?.close();
  expand(true);previousFocus=document.activeElement;resetInput();cancelInteraction();closeDoorChoices();gameAudio?.pause();momFamily.pause();
  if(!activeWorld.playground)activeWorld.pauseMedia?.();
  opened=true;selected=null;panel.hidden=false;dock.dataset.inventoryOpen='true';launcher.setAttribute('aria-expanded','true');document.documentElement.classList.add('inventoryOpen');clockFrame=null;refresh();updateInteraction(performance.now());document.getElementById('inventoryClose').focus({preventScroll:true});return true;
 }
 handle.addEventListener('pointerdown',event=>{if(event.button!==0||gesture)return;gesture={id:event.pointerId,x:event.clientX,y:event.clientY};handle.setPointerCapture(event.pointerId);});
 handle.addEventListener('pointerup',event=>{
  if(!gesture||gesture.id!==event.pointerId)return;
  const dx=event.clientX-gesture.x,dy=event.clientY-gesture.y;gesture=null;
  if(Math.abs(dx)>24&&Math.abs(dx)>Math.abs(dy)*1.3){ignoreCompatibilityClick(event);expand(dx<0);ignoreClickUntil=performance.now()+500;}
  else if(event.pointerType!=='mouse'&&Math.hypot(dx,dy)<9){ignoreCompatibilityClick(event);expand(!expanded);ignoreClickUntil=performance.now()+500;event.preventDefault();}
 });
 for(const type of ['pointercancel','lostpointercapture'])handle.addEventListener(type,()=>{gesture=null;});
 handle.addEventListener('click',()=>{if(performance.now()>=ignoreClickUntil)expand(!expanded);});
 press(launcher,open);press(document.getElementById('inventoryClose'),()=>close());
 press(document.getElementById('phoneLauncher'),()=>window.gamePhone?.open());
 press(remove,()=>{if(playerInventory.unequipBackpack()){selected=null;refresh();showNotice('Рюкзак оставлен на полке над телевизором. Вещи внутри сохранены.',3000);document.getElementById('inventoryClose').focus({preventScroll:true});}});
 for(const surface of [dock,panel])for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','contextmenu'])surface.addEventListener(type,event=>event.stopPropagation());
 // A tap can rebuild the slot grid or hide the launcher. Its later native
 // click must not land on a different button now occupying that position.
 addEventListener('pointerdown',()=>{pendingClick=null;},true);
 addEventListener('pointercancel',()=>{pendingClick=null;},true);
 addEventListener('click',event=>{
  const pending=pendingClick;if(!pending)return;
  const touch=event.pointerId===pending.id||event.pointerType==='touch'||event.pointerType==='pen'||event.sourceCapabilities?.firesTouchEvents;
  if(touch&&performance.now()<pending.until&&Math.hypot(event.clientX-pending.x,event.clientY-pending.y)<10){pendingClick=null;event.preventDefault();event.stopImmediatePropagation();}
 },true);
 addEventListener('pointerdown',event=>{if(opened&&event.target===R.domElement){event.preventDefault();event.stopImmediatePropagation();close();}},true);
 addEventListener('keydown',event=>{
  if(!opened||renderingRecovery.blocked)return;
  event.stopImmediatePropagation();
  if(event.code==='Escape'){event.preventDefault();if(!event.repeat)close();return;}
  if(event.code==='Tab'){
   const buttons=[...panel.querySelectorAll('button')].filter(button=>!button.disabled&&!button.hidden),index=buttons.indexOf(document.activeElement);
   event.preventDefault();buttons[(index+(event.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus();return;
  }
  if(!['Enter','Space'].includes(event.code))event.preventDefault();
 },true);
 addEventListener('keyup',event=>{if(opened&&!renderingRecovery.blocked)event.stopImmediatePropagation();},true);
 addEventListener('game:inventory-change',event=>{if(event.detail.reset)close(true);refresh();});
 document.addEventListener('visibilitychange',()=>{gesture=null;if(document.hidden)close();});
 refresh();return {open,close,expand,refresh,bindPress:press,get opened(){return opened;},get expanded(){return expanded;}};
}
