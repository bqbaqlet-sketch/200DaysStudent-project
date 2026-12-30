const LOCATION_LOADING = {
 college:['Территория TIMC','У зебры машины уступают. Перед выходом на дорогу дождись, пока они остановятся.','#e5c587'],
 college1:['Первый корпус TIMC','Кабинет 108 находится на первом этаже. Следи за номерами на дверях.','#c6d7ee'],
 college2:['Второй корпус TIMC','Столовая на первом этаже, а актовый зал — на третьем.','#e6baa5'],
 home:['Жилой двор','Ключ от подъезда лежит в тумбочке под телевизором. Возьми его перед выходом из дома.','#d4dca5'],
 entrance4:['Четвёртый подъезд','Квартира № 33 находится на втором этаже.','#cbd1da'],
 apartment:['Квартира №33','Форма висит в шкафу. Открой створку и удерживай кнопку действия на одежде.','#e2c391']
};
const BUS_LOADING = {
 home:['Автобус №1 · К дому','Когда автобус остановится, дождись открытия дверей и выйди на тротуар.','#cee3d8'],
 college:['Автобус №1 · К колледжу','В салоне можно выбрать свободное место. На остановке нажми кнопку действия, чтобы выйти.','#c6d7ee']
};
const sceneLoading = (()=>{
 let job=null, overlay, tripScreen, tripDestination;
 const frame=()=>new Promise(resolve=>{
  // Let the overlay paint before builders run. The fallback covers a throttled compositor.
  const timer=setTimeout(resolve,90);
  requestAnimationFrame(()=>requestAnimationFrame(()=>{clearTimeout(timer);resolve();}));
 });
 function createScreen(parent,isTransition){
  const root=document.createElement('div');root.className='loadingScreen';
  if(isTransition){root.id='sceneLoading';root.hidden=true;}
  root.innerHTML=`<img class="loadingPhoto" alt="" decoding="async">
   <div class="loadingMark" aria-hidden="true"><b>200</b> Days Student</div>
   <section class="loadingContent"><h2></h2><p class="loadingAdvice"><span>На заметку</span><span></span></p>
   <div class="loadingTrack" aria-hidden="true"></div><small class="loadingStatus"></small></section>`;
  const image=root.querySelector('img'),heading=root.querySelector('h2'),tip=root.querySelector('.loadingAdvice span:last-child');
  const status=root.querySelector('small');let retry=null;
  image.addEventListener('load',()=>{image.toggleAttribute('data-ready',image.naturalWidth>0);});
  if(isTransition){
   heading.id='sceneLoadingTitle';root.setAttribute('role','dialog');root.setAttribute('aria-modal','true');
   root.setAttribute('aria-labelledby',heading.id);status.setAttribute('role','status');
   retry=document.createElement('button');retry.type='button';retry.hidden=true;retry.textContent='Повторить';
   retry.onclick=()=>{if(job)void load(job);};root.querySelector('section').append(retry);
  }
  parent.append(root);
  return {root,image,heading,tip,status,retry};
 }
 function setScreen(screen,key,title,advice,accent){
  if(screen.root.dataset.location!==key){
   screen.root.dataset.location=key;
   screen.image.removeAttribute('data-ready');
   screen.image.src=`assets/rendering/loading/${key}.webp`;
  }
  screen.heading.textContent=title;screen.tip.textContent=advice;
  screen.root.style.setProperty('--loading-accent',accent);
 }
 function showBus(destination){
  if(tripDestination===destination)return;
  tripDestination=destination;
  tripScreen??=createScreen(document.getElementById('busFade'),false);
  setScreen(tripScreen,`bus-${destination}`,...BUS_LOADING[destination]);
  tripScreen.status.textContent='В пути…';
 }
 async function showBackdrop(image){
  if(image.complete||typeof image.decode!=='function')return;
  let timer;
  try{
   await Promise.race([image.decode().catch(()=>{}),new Promise(resolve=>{timer=setTimeout(resolve,160);})]);
  }finally{clearTimeout(timer);}
 }
 function checkGraphics(gl){
  if(gl.isContextLost())throw Error('Graphics context lost');
  const error=gl.getError();
  if(error!==gl.NO_ERROR)throw Object.assign(Error(`WebGL error ${error}`),{graphicsError:error});
 }
 async function readyToRender(){
  while(renderingRecovery.blocked||document.hidden)await new Promise(resolve=>setTimeout(resolve,100));
 }
 async function drawCompleteFrame(){
  const renderer=R,gl=renderer.getContext();
  checkGraphics(gl);applyGameLighting(activeWorld);
  renderer.render(activeWorld.scene,C);
  checkGraphics(gl);
  // This fence covers shaders, texture uploads and drawing of the first frame.
  if(typeof gl.fenceSync==='function'){
   const fence=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0);
   if(!fence)throw Error('Cannot create graphics fence');
   gl.flush();
   try{
    const deadline=performance.now()+25000;
    for(;;){
     if(renderer!==R)throw Error('Graphics renderer changed');
     checkGraphics(gl);
     const result=gl.clientWaitSync(fence,0,0);
     if(result===gl.ALREADY_SIGNALED||result===gl.CONDITION_SATISFIED)break;
     if(result===gl.WAIT_FAILED||performance.now()>deadline)throw Error('Graphics fence did not finish');
     await frame();
    }
   }finally{gl.deleteSync(fence);}
  }else gl.finish();
  checkGraphics(gl);await frame();
  if(renderer!==R)throw Error('Graphics renderer changed');
  checkGraphics(gl);
 }
 async function load(task){
  const {root,image,status,retry}=overlay;
  retry.hidden=true;root.removeAttribute('data-failed');
  status.textContent='Подготавливаем локацию…';
  try{
   await Promise.all([frame(),showBackdrop(image)]);await readyToRender();
   if(!task.entered){
    const destination=locations[task.destination]?.scene;
    if(destination!==activeWorld.scene)activeWorld.bathroomMirror?.dispose();
    const keep=[playerAvatar.root];if(destination)keep.push(destination);
    mobileGraphics.release([activeWorld.scene,...(frontEnd?.previews||[]).map(view=>view.scene)],keep,destination!==activeWorld.scene);
    if(mobileGraphics.mobile&&destination!==activeWorld.scene)await frame();
    task.changed=task.enter();task.entered=true;
   }else mobileGraphics.release([activeWorld.scene]);
   status.textContent='Загружаем текстуры…';
   const images=[...mobileGraphics.assets([activeWorld.scene,playerAvatar.root]).images];
   const batch=mobileGraphics.limited?2:mobileGraphics.mobile?4:12;
   let yielded=performance.now();
   for(let i=0;i<images.length;i+=batch){
    await Promise.all(images.slice(i,i+batch).map(([image,textures])=>mobileGraphics.prepareImage(image,textures)));
    // Ready textures need no extra animation frame. Yield when actual painting
    // or image decoding consumed this slice of the frame.
    if(performance.now()-yielded>10){await frame();yielded=performance.now();}
   }
   status.textContent='Проверяем первый кадр…';
   for(let attempt=0;;attempt++){
    await readyToRender();
    try{await drawCompleteFrame();break;}
    catch(error){
     if(attempt>0)throw error;
     const gl=R.getContext();
     if(error.graphicsError===gl.OUT_OF_MEMORY){
      status.textContent='Снижаем нагрузку на графику…';
      mobileGraphics.release([activeWorld.scene]);mobileGraphics.limitAfterLoss();resize();
     }else if(!renderingRecovery.blocked&&!gl.isContextLost())throw error;
     await frame();
    }
   }
   const focused=root.contains(document.activeElement);
   job=null;root.hidden=true;if(focused)document.activeElement.blur();
   resetInput();clockFrame=null;last=performance.now();
   task.resolve(task.changed);
  }catch(error){
   console.warn('Scene loading failed',error);
   status.textContent='Загрузка прервалась. Нажми «Повторить», чтобы продолжить.';
   root.setAttribute('data-failed','');retry.hidden=false;retry.focus({preventScroll:true});
  }
 }
 function run(destination,enter,{bus=false}={}){
  if(job)return Promise.resolve(false);
  if(!R.renderLists?.dispose)return Promise.resolve(enter());
  overlay??=createScreen(document.body,true);
  const [title,advice,accent]=bus?BUS_LOADING[destination]:LOCATION_LOADING[destination];
  setScreen(overlay,bus?`bus-${destination}`:destination,bus?'Автобус №1 · Прибытие':title,
   bus?'Дождись открытия дверей и выходи со стороны тротуара.':advice,accent);
  overlay.root.hidden=false;
  resetInput();clockFrame=null;gameAudio?.pause();
  return new Promise(resolve=>{job={destination,enter,resolve,entered:false,changed:false};void load(job);});
 }
 for(const type of ['keydown','keyup','pointerdown','pointerup','pointermove','touchstart','click']){
  addEventListener(type,event=>{
   if(!job||event.target===overlay.retry||event.target?.closest?.('#renderingRecovery'))return;
   if(event.cancelable)event.preventDefault();event.stopImmediatePropagation();
  },{capture:true,passive:false});
 }
 return {run,showBus,get active(){return !!job;}};
})();
window.sceneLoading=sceneLoading;
