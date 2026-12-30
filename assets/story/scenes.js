function showSpokenLine(text,ms){showNotice(text,ms,true);}

function createDayScenes(layer) {
  const dream=layer.querySelector('.dream'), page=dream.querySelector('.page');
  const shade=layer.querySelector('.shade'), subtitle=layer.querySelector('.subtitle');
  const question=layer.querySelector('.question'), answers=question.querySelector('.answers');
  const retry=layer.querySelector('.soundRetry');
  const root=document.documentElement;
  let tasks=[], current=null, elapsed=0, audio=null, paused=false, unavailable=false;
  let pages=marchDream,pageIndex=0, lastTurn=0, finish=null, answer=null;
  let lastTick=0,dreamMusic=null,lastMediaTime=-1,stalled=0,retries=0,deadline=null;
  const upcoming=new Map();
  const automaticPage=()=>pages===marchDream&&pageIndex>=9 || pages===thirdDream&&pageIndex>=pages.length-2 ||
    pages===fourthDream&&pageIndex===pages.length-1 ||
    pages===fifthDream&&pageIndex>=pages.length-2;
  const pageDelay=()=>pages===fifthDream?(pageIndex===pages.length-1?3100:1360):1150;
  const source=task=>task.file||'assets/story/day-one/'+String(task.id).padStart(2,'0')+'.mp3';
  function prime(){
    for(const task of tasks.filter(item=>item.id).slice(0,2)){
      const file=source(task);
      if(!upcoming.has(file)){
        const clip=new Audio(file);clip.preload='auto';upcoming.set(file,clip);
      }
    }
  }
  function startMusic(){
    if(!dreamMusic||document.hidden)return;
    if(dreamMusic.paused)dreamMusic.play().catch(()=>{});
  }
  function stopMusic(){
    if(!dreamMusic)return;
    dreamMusic.pause();dreamMusic=null;
  }
  function retrySound(){
    if(!audio||paused||unavailable)return;
    if(++retries>2){unavailable=true;audio.pause();elapsed=Math.max(0,lastMediaTime);return;}
    const resume=Math.max(0,audio.currentTime||lastMediaTime||0);
    stalled=0;const item=audio;
    if(resume>.05)item.addEventListener('loadedmetadata',()=>{if(item===audio)item.currentTime=resume;},{once:true});
    item.load();play();
  }
  function monitorPlayback(delta){
    if(unavailable||audio.ended)return;
    if(audio.currentTime>lastMediaTime){stalled=0;lastMediaTime=audio.currentTime;}
    else if((stalled+=delta)>9)retrySound();
  }
  const line=(id,animate)=>({id,animate});
  const wait=(duration,animate)=>({duration,animate});

  function clearSound() {
    if(audio) {
      audio.pause();
      audio.onended=audio.onerror=null;
      audio=null;
    }
    retry.hidden=true;
    subtitle.hidden=true;
    paused=false;
    unavailable=false;
  }
  function play() {
    const clip=audio;
    if(!clip)return;
    retry.hidden=true;
    Promise.resolve(clip.play()).catch(error=>{
      if(audio!==clip || paused)return;
      if(error.name==='NotAllowedError')retry.hidden=false;
      else if(!clip.error)retrySound();
    });
  }
  retry.onclick=play;
  function reset() {
    clearSound();
    stopMusic();upcoming.clear();
    current=answer=finish=null;
    deadline?.bar.remove();deadline=null;
    tasks=[];
    question.hidden=dream.hidden=shade.hidden=true;
    question.querySelector('input')?.remove();
    question.classList.remove('writingName');
    shade.classList.remove('solid');
    shade.style.opacity='';
    if(root.classList.contains('storyScene'))resetInput();
    root.classList.remove('storyScene');
    lastTick=0;
  }
  function lock() {
    resetInput();
    closeDoorChoices();
    clockFrame=null;
    root.classList.add('storyScene');
    inventoryUI.close();
    gamePhone.close();
    momFamily.pause();
    gameWeather.audio.pause();
    gameAudio?.pause();
    gameAudio?.lunchAmbience();
    lastTick=performance.now();
  }
  function next() {
    clearSound();
    current=tasks.shift();
    elapsed=0;
    if(!current) {
      const done=finish;
      reset();
      done?.();
      return;
    }
    current.start?.();
    retries=stalled=0;lastMediaTime=-1;
    if(current.sound) {
      audio=new Audio(current.sound);
      audio.loop=!current.once;
      audio.volume=(current.volume??.62)*(window.gameAudio?.debug?.volumes?.sfx??1);
      play();
    } else if(current.id) {
      const [name,duration,captions]=current.dialogue||firstDayLines[current.id];
      current.duration=duration;
      subtitle.querySelector('strong').textContent=name;
      current.captions=typeof captions==='string'?[[0,captions]]:captions;
      const file=source(current);
      audio=upcoming.get(file)||new Audio(file);
      upcoming.delete(file);
      audio.volume=current.id===1 ? .60 : .94;
      audio.onerror=retrySound;
      if(audio.error)retrySound();else play();
    }
    prime();current.animate?.(0,0);
  }
  function sequence(steps,done) {
    lock();
    tasks=steps;
    finish=done;
    next();
  }
  // Read the media clock again on input. A slow render must not extend a timed choice.
  function interrupt(){
    if(!current?.interrupt||document.hidden||sw<sh||frontEnd.phase!=='game'||
      renderingRecovery.blocked||paused||!retry.hidden)return;
    const clock=audio&&!unavailable?audio.currentTime:elapsed;
    if(!current.interrupt(clock))return;
    tasks=[];
    next();
  }
  function dreamPage() {
    clearSound();
    const [title,body,clip]=pages[pageIndex];
    dream.dataset.punchline=String(pages===fifthDream&&pageIndex===pages.length-1);
    if(clip){retries=stalled=0;lastMediaTime=-1;audio=new Audio(pages===fourthDream?fourthVoice(clip).file:secondVoice(clip).file);audio.onerror=retrySound;play();}
    startMusic();
    const fading=automaticPage();
    page.querySelector('em').textContent=title;
    page.querySelector('span').textContent=body;
    dream.dataset.fading=String(fading);
    dream.querySelector('.turn').hidden=fading;
    page.animate?.([{opacity:.18,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,easing:'ease-out'});
    lastTurn=performance.now();
  }
  function advancePage() {
    const minimum=pages===fifthDream&&automaticPage()?pageDelay():(audio?1050:240);
    if(dream.hidden||performance.now()-lastTurn<minimum)return;
    if(audio&&!audio.ended&&!unavailable)return;
    if(++pageIndex<pages.length)dreamPage();
    else {
      stopMusic();dream.hidden=true;
      const awake=finish;
      finish=null;
      awake();
    }
  }
  dream.onclick=advancePage;
  function beginDream(done,storyPages=marchDream) {
    const track=storyPages===fifthDream?'dream-5':storyPages===fourthDream?'dream-4':storyPages===thirdDream?'dream-3':storyPages===tanyaDream?'dream-2':'dream';
    dreamMusic=new Audio('assets/story/'+track+'.mp3');
    dreamMusic.volume=0;
    dreamMusic.loop=true;
    pages=storyPages;
    dream.toggleAttribute('data-september',pages!==marchDream);
    dream.dataset.fourth=String(pages===fourthDream);
    dream.dataset.fifth=String(pages===fifthDream);
    lock();
    pageIndex=0;
    dream.hidden=false;
    finish=done;
    dreamPage();
    dream.focus({preventScroll:true});
  }
  function ask(message,options,done,timer=null) {
    lock();
    answer=done;
    question.hidden=false;
    question.querySelector('p').textContent=message;
    if(timer){
      const bar=document.createElement('div');
      bar.className='answerCountdown';bar.innerHTML='<i></i>';
      answers.after(bar);
      deadline={...timer,bar,left:timer.seconds};
    }
    dialogueButtons(question,options,value=>{
      if(!answer)return;
      const expired=deadline&&lastTick&&deadline.left<=(performance.now()-lastTick)/1000;
      const selection=expired?deadline.fallback:value;
      const callback=answer;
      reset();
      callback(selection);
    });
    question.focus({preventScroll:true});
  }
  function askName(done,back) {
    const input=document.createElement('input');
    input.type='text';
    input.autocomplete='off';
    input.enterKeyHint='done';
    input.setAttribute('aria-labelledby','storyQuestion');
    ask('Имя и фамилия',[[true,'Ответить',true],[false,'Назад']],submit=>{
      if(submit)done(input.value.trim().replace(/\s+/gu,' '));
      else back();
    });
    question.classList.add('writingName');
    answers.before(input);
    input.oninput=()=>{answers.firstChild.disabled=!input.value.trim();};
    input.focus({preventScroll:true});
  }
  for(const type of ['pointerdown','pointerup','pointermove','pointercancel','click']) {
    layer.addEventListener(type,event=>event.stopPropagation());
  }
  addEventListener('keydown',event=>{
    if(!root.classList.contains('storyScene'))return;
    if(current?.typing&&event.target.closest?.('.copybook5 input'))return;
    if(current?.key){event.stopImmediatePropagation();event.preventDefault();current.key(event);return;}
    if(layer.querySelector('#computingPaper:not([hidden])'))return;
    event.stopImmediatePropagation();
    if(current?.interrupt&&['Space','Enter','KeyE','Digit1','Numpad1'].includes(event.code)){
      event.preventDefault();
      if(!event.repeat)interrupt();
      return;
    }
    if(question.classList.contains('writingName')){
      if(event.isComposing)return;
      if(event.code==='Escape'){event.preventDefault();answers.lastChild.click();}
      else if(event.key==='Enter'&&event.target.tagName==='INPUT'){
        event.preventDefault();
        if(!event.repeat)answers.firstChild.click();
      }
      return;
    }
    if(!dream.hidden&&['Space','Enter','KeyE','ArrowRight'].includes(event.code)) {
      event.preventDefault();
      if(!event.repeat)advancePage();
    } else if(answer){
      gameDialogueKey(question,event);
    } else if(event.code==='Tab') {
      event.preventDefault();
      const controls=[...layer.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
      controls[(controls.indexOf(document.activeElement)+1)%controls.length]?.focus();
    } else if(!['Space','Enter'].includes(event.code)||!layer.contains(event.target)) event.preventDefault();
  },true);

  function suspend() {
    lastTick=0;
    dreamMusic?.pause();
    if(audio&&!audio.paused){audio.pause();paused=true;}
  }
  document.addEventListener('visibilitychange',()=>{if(document.hidden)suspend();});
  function tick(now) {
    if(!root.classList.contains('storyScene'))return false;
    clockFrame=null;
    if(document.hidden||sw<sh||renderingRecovery.blocked||frontEnd.phase!=='game') {
      suspend();
      return true;
    }
    const delta=lastTick?Math.max(0,now-lastTick)/1000:0;
    lastTick=now;
    if(window.firstDay?.step==='queue'){
      gameAudio?.lunchAmbience();
      gameAudio?.duck(gameWeather.audio.speaking);
    }
    if(!dream.hidden) {
      if(audio&&!paused&&retry.hidden)monitorPlayback(delta);
      if(paused){paused=false;play();}
      if(dreamMusic?.paused)startMusic();
      if(dreamMusic){
        const talking=audio&&!audio.ended&&!unavailable;
        const ending=automaticPage()&&pageIndex===pages.length-1;
        const gain=(gameWeather.audio.volume??.25)*(talking?.13:.82);
        const target=ending?gain*characterEase(1-(now-lastTurn)/1000):gain;
        dreamMusic.volume+=(target-dreamMusic.volume)*(1-Math.exp(-delta*(talking?14:4)));
      }
      if(automaticPage()&&now-lastTurn>=pageDelay())advancePage();
      return true;
    }
    if(deadline&&answer){
      deadline.left-=delta;
      deadline.bar.firstChild.style.transform='scaleX('+Math.max(0,deadline.left/deadline.seconds)+')';
      if(deadline.left<=0){
        const done=answer,value=deadline.fallback;reset();done(value);
      }
      return true;
    }
    if(!current)return true;
    if(paused){paused=false;play();}
    elapsed+=delta;
    if(!retry.hidden){elapsed=0;return true;}
    // Buffered speech follows media time. A network stall never trims a spoken ending.
    if(audio&&!current.sound)monitorPlayback(delta);
    const clock=!current.sound&&audio&&!unavailable?audio.currentTime:elapsed;
    if(current.captions) {
      const text=current.captions.findLast(([at])=>at<=clock)?.[1]||'';
      const body=subtitle.querySelector('span');
      if(body.textContent!==text)body.textContent=text;
      subtitle.hidden=!text;
    }
    current.animate?.(Math.min(1,clock/current.duration),clock);
    const done=!current.sound&&audio&&!unavailable?audio.ended:elapsed>=current.duration;
    if((done||current.completed?.()) && retry.hidden) {
      if(done)current.animate?.(1,Math.max(current.duration,clock));
      next();
    }
    if(!shade.classList.contains('solid') || shade.style.opacity!=='1') {
      C.rotation.set(pitch,yaw,0);
      const mask=C.layers.mask;
      if(currentLocation==='apartment'&&window.firstDay?.step==='reply3')C.layers.disable(2);
      if(actorsInView()){
        C.layers.disable(2);C.layers.enable(1);
      }
      try{R.render(activeWorld.scene,C);}finally{C.layers.mask=mask;}
    }
    return true;
  }
  function actorsInView(){
    const seat=window.firstDay?.avatarPose;
    return !!seat&&currentLocation==='college1'&&(seat.externalView||seat.sitting===1&&C.position.distanceToSquared(seat.position)>2.85);
  }
  function blackout(amount) {
    shade.hidden=false;
    shade.classList.add('solid');
    shade.style.opacity=String(amount);
  }
  function eyelids(amount) {
    shade.hidden=false;
    shade.classList.remove('solid');
    shade.style.opacity='';
    shade.style.setProperty('--eyes',String(amount));
  }
  return {reset,tick,ask,askName,interrupt,beginDream,sequence,wait,line,blackout,eyelids,suspend,
    get busy(){return root.classList.contains('storyScene');}};
}
