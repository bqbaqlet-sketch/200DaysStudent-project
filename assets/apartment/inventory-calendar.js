const playerInventory=createPlayerInventory();
const gameCalendar=createGameCalendar();
const APARTMENT_KEY_HINT='Возьмите домофонный ключ в тумбочке под телевизором.';
const needsFirstDayKey=()=>gameMode==='story'&&gameTime.get().day===1&&!playerInventory.has('intercomKey');
function createPlayerInventory(){
 const pockets=Array(5).fill(null),backpackStorage=Array(15).fill(null);
 const definitions=new Map([
  ['intercomKey',{name:'Домофонный ключ',description:'Открывает дверь четвёртого подъезда.',icon:'key',fixed:true}],
  ['watch',{name:'Часы',description:'Показывают игровое время.',icon:'watch'}],
  ['school-book',{name:'Тетрадь',description:'Тетрадь в клетку, 24 листа.',icon:'notebook'}],
  ['class-book',{name:'Тетрадь',description:'Учебная тетрадь от колледжа.',icon:'notebook'}],
  ['school-pen',{name:'Ручка',description:'Синяя шариковая ручка.',icon:'ballpen'}],
  ...[['tissues','Салфетки'],['plaster','Пластыри'],['soap','Мыло'],['kit','Дорожная аптечка']].map(([id,name])=>
    ['pharmacy-'+id,{name,description:'Покупка из аптеки.',icon:'item',useLabel:'Использовать'}]),
  ['class-pen',{name:'Ручка',description:'Запасная ручка из кабинета.',icon:'ballpen'}]
 ]);
 let equipped=false,watchWorn=false;
 const carried=()=>equipped?[...pockets,...backpackStorage]:[...pockets];
 const has=id=>id==='backpack'?equipped:carried().includes(id);
 const owns=id=>id==='backpack'||pockets.includes(id)||backpackStorage.includes(id);
 function updateClock(){
  const button=document.getElementById('gameClock'),time=document.getElementById('clockTime'),known=(watchWorn&&has('watch'))||!!window.gamePhone?.opened;
  button.style.display=known?'':'none';button.setAttribute('aria-hidden',String(!known));
  const state=gameTime.get();
  time.textContent=known?String(state.hour).padStart(2,'0')+':'+String(state.minute).padStart(2,'0'):'';
  if(known)time.dateTime=time.textContent;else time.removeAttribute('datetime');
 }
 function refresh(reset=false){
  updateClock();locations.apartment?.livingRoom?.refreshItems();
  dispatchEvent(new CustomEvent('game:inventory-change',{detail:{capacity:equipped?20:5,equipped,reset}}));
 }
 function locationFor(index){return index<5?[pockets,index]:[backpackStorage,index-5];}
 return {
  has,owns,updateClock,
  get watchEquipped(){return watchWorn&&has('watch');},
  equipWatch(){if(!has('watch')||watchWorn)return false;watchWorn=true;refresh();return true;},
  unequipWatch(){if(!watchWorn)return false;watchWorn=false;refresh();return true;},
  get items(){return carried().filter(Boolean);},get slots(){return carried();},
  get capacity(){return equipped?20:5;},get backpackEquipped(){return equipped;},
  get storedItems(){return equipped?[]:backpackStorage.filter(Boolean);},
  get backpackContents(){return [...backpackStorage];},
  packSupply(id){
   if(!equipped||!['school-book','school-pen','class-book','class-pen'].includes(id))return false;
   if(id!=='school-book'&&owns(id))return false;
   const slot=backpackStorage.indexOf(null);
   if(slot<0)return false;
   backpackStorage[slot]=id;refresh();
   dispatchEvent(new CustomEvent('game:item-collected',{detail:{id}}));
   return true;
  },
  snapshot(){return {pockets:[...pockets],backpack:[...backpackStorage],equipped,watchWorn};},
  restore(saved){
   for(let i=0;i<pockets.length;i++){const id=saved.pockets?.[i];pockets[i]=definitions.has(id)?id:null;}
   for(let i=0;i<backpackStorage.length;i++){const id=saved.backpack?.[i];backpackStorage[i]=definitions.has(id)&&!definitions.get(id).fixed?id:null;}
   equipped=saved.equipped===true;watchWorn=saved.watchWorn===true;refresh();
  },
  describe(id){return {id,...(definitions.get(id)||{name:'Предмет',description:'',icon:'item'})};},
  registerItem(id,definition){
   if(typeof id!=='string'||!id||id==='backpack'||!definition?.name)return false;
   definitions.set(id,{name:String(definition.name),description:String(definition.description||''),icon:definition.icon||'item',useLabel:definition.useLabel});return true;
  },
  collect(id){
   const item=definitions.get(id);if(!item||(!item.useLabel&&owns(id)))return false;
   const index=(definitions.get(id).fixed?pockets:carried()).indexOf(null);if(index<0)return false;
   const [array,slot]=locationFor(index);array[slot]=id;if(id==='watch')watchWorn=true;refresh();dispatchEvent(new CustomEvent('game:item-collected',{detail:{id}}));return true;
  },
  use(index){
   if(!Number.isInteger(index)||index<0||index>=(equipped?20:5))return false;
   const [array,slot]=locationFor(index),item=definitions.get(array[slot]);
   if(!item?.useLabel)return false;
   if(array[slot]==='food-bread'&&window.firstDay?.step==='returnHome'&&currentLocation!=='apartment'){
    showNotice('Этот хлеб для мамы.',2500);return false;
   }
   const id=array[slot];array[slot]=null;refresh();dispatchEvent(new CustomEvent('game:item-used',{detail:{id}}));return true;
  },
  move(from,to){
   const limit=equipped?20:5;
   if(![from,to].every(i=>Number.isInteger(i)&&i>=0&&i<limit)||from===to)return false;
   const [a,i]=locationFor(from),[b,j]=locationFor(to);
   if(!a[i]||definitions.get(a[i])?.fixed||definitions.get(b[j])?.fixed)return false;
   [a[i],b[j]]=[b[j],a[i]];refresh();return true;
  },
  equipBackpack(){if(equipped||currentLocation!=='apartment')return false;equipped=true;refresh();return true;},
  unequipBackpack(){if(!equipped||currentLocation!=='apartment')return false;equipped=false;refresh();return true;},
  reset(mode='story'){
   equipped=false;watchWorn=false;pockets.fill(null);backpackStorage.fill(null);
   if(mode==='tester'){pockets[0]='intercomKey';pockets[1]='watch';watchWorn=true;}
   refresh(true);locations.apartment?.livingRoom?.reset();gameCalendar.close();
  }
 };
}
function gameDate(day=gameTime.get().day){
 // UTC arithmetic keeps the fictional date independent of the device timezone.
 const value=new Date(Date.UTC(2025,8,day)),year=value.getUTCFullYear(),month=value.getUTCMonth(),date=value.getUTCDate();
 const monthNames=['Январь','Февраль','Март','Апрель','Май','Июнь','Июль','Август','Сентябрь','Октябрь','Ноябрь','Декабрь'];
 const genitive=['января','февраля','марта','апреля','мая','июня','июля','августа','сентября','октября','ноября','декабря'];
 const weekdays=['воскресенье','понедельник','вторник','среда','четверг','пятница','суббота'];
 return {year,month,date,weekday:value.getUTCDay(),title:monthNames[month]+' '+year,label:date+' '+genitive[month]+' '+year,
  weekdayLabel:weekdays[value.getUTCDay()],offset:(new Date(Date.UTC(year,month,1)).getUTCDay()+6)%7,days:new Date(Date.UTC(year,month+1,0)).getUTCDate()};
}
function createGameCalendar(){
 let opened=false,panel=null,lastDay=null,previousFocus=null;
 function ensurePanel(){
  if(panel)return;
  const css=document.createElement('style');css.textContent=`
   #calendarPanel[hidden]{display:none}#calendarPanel{position:fixed;inset:0;z-index:90;display:grid;place-items:center;padding:12px;box-sizing:border-box;background:#06101bd9;touch-action:manipulation}
   #calendarSheet{width:min(100%,490px);max-height:100%;overflow:auto;box-sizing:border-box;background:#f5f0e5;color:#29332f;border-radius:6px;padding:18px 22px;font:16px/1.3 system-ui;box-shadow:0 12px 60px #0008}
   #calendarHeading{display:flex;align-items:center;justify-content:space-between;gap:12px}#calendarTitle{margin:0;font-size:26px}#calendarClose{min-width:44px;min-height:44px;border:0;background:transparent;color:#29332f;font-size:28px;cursor:pointer}
   #calendarToday{margin:4px 0 18px;color:#7a322c}#calendarWeek,#calendarGrid{display:grid;grid-template-columns:repeat(7,1fr);text-align:center;gap:4px}
   #calendarWeek{font-size:13px;font-weight:600;color:#6e756c;margin-bottom:6px}#calendarGrid .date{position:relative;display:grid;place-items:center;min-height:42px;isolation:isolate}
   #calendarGrid .today:before{content:'';position:absolute;width:34px;height:34px;border:3px solid #bf352e;border-radius:50%;transform:rotate(-8deg)}
   #calendarGrid .past:before,#calendarGrid .past:after{content:'';position:absolute;width:31px;height:2px;background:#bf352e;transform:rotate(38deg);opacity:.8}#calendarGrid .past:after{transform:rotate(-38deg)}
   #calendarLegend{font-size:12px;color:#6a6d62;margin:16px 0 0}@media(max-height:420px){#calendarSheet{width:min(100%,450px);padding:10px 18px}#calendarTitle{font-size:21px}#calendarToday{margin:0 0 6px;font-size:13px}#calendarGrid .date{min-height:28px}#calendarGrid .today:before{width:24px;height:24px;border-width:2px}#calendarLegend{margin-top:8px}}
  `;document.head.append(css);
  panel=document.createElement('div');panel.id='calendarPanel';panel.hidden=true;
  panel.innerHTML='<section id="calendarSheet" role="dialog" aria-modal="true" aria-labelledby="calendarTitle"><div id="calendarHeading"><h2 id="calendarTitle"></h2><button id="calendarClose" type="button" aria-label="Закрыть календарь">×</button></div><p id="calendarToday"></p><div id="calendarWeek" aria-hidden="true"><span>ПН</span><span>ВТ</span><span>СР</span><span>ЧТ</span><span>ПТ</span><span>СБ</span><span>ВС</span></div><div id="calendarGrid"></div><p id="calendarLegend">Красный круг — сегодня · Красный крест — прошедший день</p></section>';
  document.body.append(panel);document.getElementById('calendarClose').onclick=close;
  panel.addEventListener('click',event=>{if(event.target===panel)close();});
  for(const type of ['pointerdown','pointermove','pointerup','pointercancel'])panel.addEventListener(type,event=>event.stopPropagation());
 }
 function refreshDate(){
  if(!panel||lastDay===gameTime.get().day)return;lastDay=gameTime.get().day;
  const date=gameDate(),grid=document.getElementById('calendarGrid');
  document.getElementById('calendarTitle').textContent=date.title;
  document.getElementById('calendarToday').textContent='Сегодня '+date.label+' · '+date.weekdayLabel;
  grid.replaceChildren();
  for(let i=0;i<date.offset;i++)grid.append(document.createElement('span'));
  for(let number=1;number<=date.days;number++){
   const cell=document.createElement('span');cell.className='date'+(number===date.date?' today':number<date.date?' past':'');cell.textContent=number;cell.dataset.date=number;
   cell.setAttribute('aria-label',number+(number===date.date?' — сегодня':number<date.date?' — прошедший день':''));if(number===date.date)cell.setAttribute('aria-current','date');grid.append(cell);
  }
 }
 function open(){
  if(opened||frontEnd?.blocking||document.hidden||sh>sw)return;
  window.inventoryUI?.close();
  window.gamePhone?.close();
  ensurePanel();previousFocus=document.activeElement;resetInput();closeDoorChoices();timeControls.close();gameAudio?.pause();activeWorld.pauseMedia?.();
  opened=true;clockFrame=null;refreshDate();panel.hidden=false;document.getElementById('calendarClose').focus({preventScroll:true});
 }
 function close(){
  if(!opened)return;opened=false;panel.hidden=true;clockFrame=null;resetInput();
  if(previousFocus?.isConnected)previousFocus.focus({preventScroll:true});
 }
 addEventListener('keydown',event=>{
  if(!opened||renderingRecovery.blocked)return;event.preventDefault();event.stopImmediatePropagation();
  if(event.code==='Escape'||event.code==='KeyE'||['Enter','Space'].includes(event.code)&&event.target===document.getElementById('calendarClose')){if(!event.repeat)close();}
  else if(event.code==='Tab')document.getElementById('calendarClose').focus({preventScroll:true});
 },true);
 addEventListener('keyup',event=>{if(opened)event.stopImmediatePropagation();},true);
 return {open,close,refreshDate,get opened(){return opened}};
}
