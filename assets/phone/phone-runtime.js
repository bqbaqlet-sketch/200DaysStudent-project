function createGamePhone(){
 const paths={
  close:'<path d="m7 7 18 18M25 7 7 25"/>',back:'<path d="m19 7-9 9 9 9"/>',
  handset:'<path d="m8 5 5 6-3 4c2 4 3 5 7 7l4-3 6 5c-3 8-11 6-18-1S0 8 8 5Z"/>',
  camera:'<path d="m10 9 2-4h8l2 4h6v18H4V9Z"/><circle cx="16" cy="18" r="6"/>',
  gallery:'<rect x="3" y="5" width="26" height="22" rx="3"/><circle cx="11" cy="12" r="3"/><path d="m4 23 7-6 6 5 6-9 6 10"/>',
  flip:'<path d="M5 12a12 12 0 0 1 21-3m1-5v6h-6M27 20a12 12 0 0 1-21 3m-1 5v-6h6"/>',
  weather:'<circle cx="12" cy="12" r="6" fill="#ffc857" stroke="none"/><path d="M12 1v3M12 21v3M1 12h3M21 12h3M4 4l2 2M19 4l-2 2" stroke="#ffc857"/><path d="M11 27a6 6 0 0 1-1-12 8 8 0 0 1 15 2 5 5 0 0 1-1 10Z" fill="#eef8ff" stroke="#b7d8ed"/>',
  school:'<path d="m3 11 13-6 13 6-13 6Z"/><path d="M8 14v9c5 4 11 4 16 0v-9M29 12v11"/>',
  whatsapp:'<path d="M6 25 3 30l7-2a13 13 0 1 0-4-3Z"/><path d="m11 9 3 4-2 2 5 5 2-2 4 3c-3 5-8 1-12-3s-5-7 0-9Z"/>',
  tiktok:'<path d="M18 6v16a6 6 0 1 1-5-6m5-10c1 5 4 6 8 6"/>',
  bank:'<path d="M9 7h15M10 7v19h9a6 6 0 0 0 0-12h-9"/>',
  erase:'<path d="m11 7-9 9 9 9h18V7ZM16 12l8 8m0-8-8 8"/>'
 };
 const svg=(name)=>'<svg viewBox="0 0 32 32" aria-hidden="true" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+paths[name]+'</svg>';
 const colors={whatsapp:'#22b96b',tiktok:'#11151e',camera:'#b7c8d4',bank:'#236c61',calls:'#2ab96c',weather:'#4399cf',smartclass:'#6059bc'};
 const iconNames={calls:'handset',smartclass:'school'};
 function appIcon(id){
  const shape=paths[iconNames[id]||id];
  return '<svg viewBox="0 0 44 44" aria-hidden="true"><rect width="44" height="44" rx="11" fill="'+colors[id]+'"/>'+
   (id==='tiktok'?'<g transform="translate(4.5 7)" fill="none" stroke="#39d7df" stroke-width="3" stroke-linecap="round">'+shape+'</g><g transform="translate(7.5 5)" fill="none" stroke="#f55a7a" stroke-width="3" stroke-linecap="round">'+shape+'</g>':'')+
   '<g transform="translate(6 6)" fill="none" stroke="'+(id==='camera'?'#283d50':'white')+'" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">'+shape+'</g></svg>';
 }
 const names={whatsapp:'Ватсап',tiktok:'Тикток',camera:'Камера',bank:'Б-Банк',calls:'Телефон',weather:'Погода',smartclass:'SmartClass',gallery:'Фотографии',photo:'Фотография'};
 const panel=document.createElement('section');panel.id='gamePhonePanel';panel.hidden=true;panel.setAttribute('role','dialog');panel.setAttribute('aria-modal','true');panel.setAttribute('aria-label','Игровой телефон');
 panel.innerHTML='<div class="phoneBody"><div class="phoneScreen"><div class="phoneStatus"><span id="phoneStatusTime"></span><span class="phoneNotch" aria-hidden="true"></span><span class="phoneBattery" aria-label="Заряд батареи"></span></div><div class="phoneNavigation" hidden><button id="phoneBack" type="button" aria-label="Назад">'+svg('back')+'</button><span id="phoneAppTitle"></span></div><div id="phoneContent"></div><button id="phoneHomeButton" type="button" aria-label="Главный экран телефона"></button></div></div><button id="phoneClose" type="button" aria-label="Закрыть телефон" title="Закрыть телефон (Esc)">'+svg('close')+'</button>';
 document.body.append(panel);
 const content=panel.querySelector('#phoneContent'),navigation=panel.querySelector('.phoneNavigation'),camera=createPhoneCamera();
 const press=inventoryUI.bindPress,photos=[];
 let opened=false,app='home',previousFocus=null,photoId=0,selectedPhoto=null,schoolTab='schedule',number='',forecast=null,gesture=null;
 const time=()=>{const t=gameTime.get();return String(t.hour).padStart(2,'0')+':'+String(t.minute).padStart(2,'0');};
 function bind(selector,fn){for(const button of content.querySelectorAll(selector))press(button,()=>fn(button));}
 function text(selector,value){const node=content.querySelector(selector);if(node)node.textContent=value;}
 function empty(icon,title,description,style=''){
  content.innerHTML='<div class="phonePage phoneEmpty '+style+'">'+appIcon(icon)+'<strong></strong><p></p></div>';text('strong',title);text('p',description);
 }
 function home(){
  content.innerHTML='<div class="phoneHome"><div><div class="phoneClock"></div><div class="phoneDate"></div></div><div class="phoneApps">'+Object.keys(colors).map(id=>'<button type="button" class="phoneAppButton" data-app="'+id+'" aria-label="'+names[id]+'">'+appIcon(id)+'<span class="phoneAppLabel">'+names[id]+'</span></button>').join('')+'</div></div>';
  text('.phoneClock',time());text('.phoneDate',gameDate().label);bind('[data-app]',button=>show(button.dataset.app));
 }
 function bank(){
  content.innerHTML='<div class="phonePage"><div class="phoneBankCard"><div class="phoneBankBrand">Б-Банк</div><small>Онлайн-счёт</small><div class="phoneBankBalance"></div><span class="phoneBankCurrency">$TIKK</span></div><h3>История операций</h3><div class="phoneBankNote">Начисления, переводы и история операций появятся по сюжету.</div></div>';
  text('.phoneBankBalance',TIKK_FORMAT.format(clothingStore.balance));
 }
 function calls(){
  content.innerHTML='<div class="phonePage"><div class="phoneDialNumber" aria-live="polite"></div><div class="phoneDialGrid">'+[1,2,3,4,5,6,7,8,9,'*',0,'#'].map(key=>'<button type="button" data-key="'+key+'">'+key+'</button>').join('')+'</div><div class="phoneDialFooter"><button type="button" aria-label="Позвонить" title="Звонки появятся по сюжету" disabled>'+svg('handset')+'</button><button type="button" id="phoneErase" aria-label="Удалить цифру">'+svg('erase')+'</button></div><p class="phoneCaption">Контакты и звонки появятся по сюжету.</p></div>';
  text('.phoneDialNumber',number||'Набрать номер');bind('[data-key]',button=>{if(number.length<16)number+=button.dataset.key;text('.phoneDialNumber',number);});
  bind('#phoneErase',()=>{number=number.slice(0,-1);text('.phoneDialNumber',number||'Набрать номер');});
 }
 function weather(){
  content.innerHTML='<div class="phonePage phoneWeather">'+svg('weather')+'<div class="phoneWeatherPlace"></div><div class="phoneWeatherTemp"></div><p id="phoneWeatherDescription"></p><div class="phoneWeatherDays"></div></div>';
  text('.phoneWeatherPlace',forecast?.place||'Рядом с колледжем');text('.phoneWeatherTemp',Number.isFinite(forecast?.temperature)?Math.round(forecast.temperature)+'°':'—°');
  text('#phoneWeatherDescription',forecast?.description||'Прогноз появится вместе с системой погоды.');
  for(const day of (forecast?.days||[]).slice(0,5)){
   const row=document.createElement('div');row.className='phoneForecastDay';const label=document.createElement('span'),value=document.createElement('span');label.textContent=day.label+(day.description?' · '+day.description:'');value.textContent=Number.isFinite(day.temperature)?Math.round(day.temperature)+'°':'—°';row.append(label,value);content.querySelector('.phoneWeatherDays').append(row);
  }
 }
 function school(){
  const tabs={schedule:'Расписание',grades:'Оценки',tasks:'Задания'};
  content.innerHTML='<div class="phonePage"><div class="phoneSchoolHead"><strong>SmartClass</strong><span>Твой колледж в телефоне</span></div><div class="phoneSchoolTabs">'+Object.entries(tabs).map(([key,label])=>'<button type="button" data-school-tab="'+key+'" aria-pressed="'+(schoolTab===key)+'">'+label+'</button>').join('')+'</div><div class="phoneSchoolEmpty"></div></div>';
  text('.phoneSchoolEmpty',{schedule:'Расписание ещё не добавлено.',grades:'Оценок пока нет.',tasks:'Задания пока не добавлены.'}[schoolTab]);bind('[data-school-tab]',button=>{schoolTab=button.dataset.schoolTab;school();});
 }
 function cameraScreen(){
  content.innerHTML='<div class="phoneCamera"><div class="phoneCameraView"><canvas id="phoneViewfinder" aria-label="Видоискатель игровой камеры"></canvas><span class="phoneCameraBadge"></span><div class="phoneCameraFlash"></div></div><div class="phoneCameraTools"><button type="button" id="phoneGallery" aria-label="Открыть фотографии">'+svg('gallery')+'</button><button type="button" id="phoneShutter" aria-label="Сделать фото"></button><button type="button" id="phoneFlip" aria-label="Переключить на селфи">'+svg('flip')+'</button></div><div class="phoneCameraStatus" role="status">Проведите по кадру, чтобы повернуть камеру</div></div>';
  function updateMode(){text('.phoneCameraBadge',camera.selfie?'СЕЛФИ':'ФОТО');content.querySelector('#phoneFlip').setAttribute('aria-label',camera.selfie?'Переключить на основную камеру':'Переключить на селфи');}
  bind('#phoneFlip',()=>{camera.flip();updateMode();camera.draw(content.querySelector('canvas'));});
  bind('#phoneShutter',capture);bind('#phoneGallery',()=>show('gallery'));updateMode();
  const view=content.querySelector('canvas');
  view.addEventListener('pointerdown',event=>{if(event.button!==0)return;gesture={id:event.pointerId,x:event.clientX,y:event.clientY};view.setPointerCapture(event.pointerId);});
  view.addEventListener('pointermove',event=>{if(gesture?.id!==event.pointerId)return;camera.pan(event.clientX-gesture.x,event.clientY-gesture.y);gesture.x=event.clientX;gesture.y=event.clientY;camera.preview(view);});
  for(const type of ['pointerup','pointercancel','lostpointercapture'])view.addEventListener(type,()=>{gesture=null;});
  camera.draw(view);
 }
 function capture(){
  if(!opened||app!=='camera'||renderingRecovery.blocked)return null;
  if(photos.length>=12){text('.phoneCameraStatus','Альбом заполнен (12 фото). Удалите ненужный снимок.');return null;}
  const data=camera.capture();if(!data){text('.phoneCameraStatus','Камера восстанавливается…');return null;}
  const record={id:++photoId,data,selfie:camera.selfie,day:gameTime.get().day,time:time()};photos.push(record);
  text('.phoneCameraStatus','Фото сохранено · '+photos.length+' / 12');
  const flash=content.querySelector('.phoneCameraFlash');flash.dataset.flash='true';setTimeout(()=>{flash.dataset.flash='false';},110);
  return {...record};
 }
 function gallery(){
  if(!photos.length){empty('camera','Пока нет фотографий','Сделайте первый снимок в камере.');return;}
  content.innerHTML='<div class="phonePage"><div class="phoneGalleryGrid"></div><p class="phoneCaption">'+photos.length+' / 12 · Альбом текущей игры</p></div>';
  const grid=content.querySelector('.phoneGalleryGrid');
  for(const photo of [...photos].reverse()){
   const button=document.createElement('button');button.type='button';button.dataset.photo=photo.id;button.setAttribute('aria-label',(photo.selfie?'Селфи':'Фото')+' · День '+photo.day+' · '+photo.time);
   const img=document.createElement('img');img.src=photo.data;img.alt=button.getAttribute('aria-label');button.append(img);grid.append(button);press(button,()=>{selectedPhoto=photo.id;show('photo');});
  }
 }
 function photo(){
  const item=photos.find(photo=>photo.id===selectedPhoto);if(!item){show('gallery');return;}
  content.innerHTML='<div class="phonePage phonePhoto"><img alt="Игровая фотография"><p class="phoneCaption"></p><div class="phonePhotoActions"><button type="button" id="phoneSavePhoto">Сохранить</button><button type="button" id="phoneDeletePhoto">Удалить</button></div></div>';
  content.querySelector('img').src=item.data;text('.phoneCaption','День '+item.day+' · '+item.time+(item.selfie?' · Селфи':''));
  bind('#phoneSavePhoto',()=>{const link=document.createElement('a');link.href=item.data;link.download='200DaysStudent-photo-'+item.id+'.jpg';document.body.append(link);link.click();link.remove();});
  bind('#phoneDeletePhoto',()=>{photos.splice(photos.indexOf(item),1);selectedPhoto=null;show('gallery');});
 }
 function show(next){
  if(!opened||!['home',...Object.keys(names)].includes(next))return false;
  app=next;gesture=null;panel.dataset.app=app;navigation.hidden=app==='home';content.scrollTop=0;
  panel.querySelector('#phoneAppTitle').textContent=names[app]||'';
  if(app==='home')home();
  if(app==='whatsapp')empty('whatsapp','Пока нет чатов','Сообщения появятся по сюжету.','phoneWhatsApp');
  if(app==='tiktok')empty('tiktok','Лента пока пуста','Видео появятся позже.','phoneTikTok');
  if(app==='bank')bank();if(app==='calls')calls();if(app==='weather')weather();if(app==='smartclass')school();
  if(app==='camera')cameraScreen();if(app==='gallery')gallery();if(app==='photo')photo();
  return true;
 }
 function close(){
  if(!opened)return;opened=false;panel.hidden=true;gesture=null;document.documentElement.classList.remove('phoneOpen');
  playerInventory.updateClock();
  document.getElementById('phoneLauncher').setAttribute('aria-expanded','false');resetInput();clockFrame=null;last=performance.now();updateInteraction(performance.now());
  if(previousFocus?.isConnected&&previousFocus.getClientRects().length)previousFocus.focus({preventScroll:true});
 }
 function open(){
  if(opened||frontEnd?.phase!=='game'||document.hidden||sw<sh||renderingRecovery.blocked||clothingStore.opened||gameCalendar.opened||timeControls.opened)return false;
  inventoryUI.close();previousFocus=document.activeElement;resetInput();cancelInteraction();closeDoorChoices();gameAudio?.pause();momFamily.pause();if(!activeWorld.playground)activeWorld.pauseMedia?.();
  opened=true;panel.hidden=false;document.documentElement.classList.add('phoneOpen');document.getElementById('phoneLauncher').setAttribute('aria-expanded','true');clockFrame=null;
  playerInventory.updateClock();
  panel.querySelector('#phoneStatusTime').textContent=time();show('home');updateInteraction(performance.now());panel.querySelector('#phoneClose').focus({preventScroll:true});return true;
 }
 press(panel.querySelector('#phoneClose'),close);
 press(panel.querySelector('#phoneHomeButton'),()=>show('home'));
 press(panel.querySelector('#phoneBack'),()=>show(app==='photo'?'gallery':app==='gallery'?'camera':'home'));
 for(const type of ['pointerdown','pointermove','pointerup','pointercancel','click','dblclick','contextmenu','wheel'])panel.addEventListener(type,event=>event.stopPropagation());
 addEventListener('pointerdown',event=>{if(opened&&event.target===R.domElement){event.preventDefault();event.stopImmediatePropagation();}},true);
 addEventListener('keydown',event=>{
  if(!opened||renderingRecovery.blocked)return;event.stopImmediatePropagation();
  if(event.code==='Escape'){event.preventDefault();if(!event.repeat)close();return;}
  if(event.code==='Tab'){
   event.preventDefault();const buttons=[...panel.querySelectorAll('button')].filter(button=>!button.disabled&&button.getClientRects().length),index=buttons.indexOf(document.activeElement);
   buttons[(index+(event.shiftKey?-1:1)+buttons.length)%buttons.length]?.focus({preventScroll:true});return;
  }
  if(!['Enter','Space'].includes(event.code))event.preventDefault();
 },true);
 addEventListener('keyup',event=>{if(opened&&!renderingRecovery.blocked)event.stopImmediatePropagation();},true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)close();});
 addEventListener('game:timechange',()=>{if(opened){panel.querySelector('#phoneStatusTime').textContent=time();if(app==='home'){text('.phoneClock',time());text('.phoneDate',gameDate().label);}}});
 return {
  open,close,show,capture,
  render(now){if(!opened)return;if(app==='camera'){const view=content.querySelector('canvas');if(view)camera.preview(view,now);}R.render(activeWorld.scene,C);},
  reset(){close();photos.length=0;photoId=0;selectedPhoto=null;forecast=null;number='';schoolTab='schedule';camera.reset();},
  setWeather(value){forecast=value?{...value,days:(value.days||[]).map(day=>({...day}))}:null;if(opened&&app==='weather')weather();},
  get opened(){return opened;},get app(){return app;},get photos(){return photos.map(photo=>({...photo}));},get selfie(){return camera.selfie;}
 };
}
