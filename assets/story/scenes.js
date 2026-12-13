function createDayScenes(layer) {
  const dream=layer.querySelector('.dream'), page=dream.querySelector('.page');
  const shade=layer.querySelector('.shade'), subtitle=layer.querySelector('.subtitle');
  const question=layer.querySelector('.question'), answers=question.querySelector('.answers');
  const retry=layer.querySelector('.soundRetry');
  const root=document.documentElement;
  let tasks=[], current=null, elapsed=0, audio=null, paused=false, unavailable=false;
  let pages=marchDream,pageIndex=0, lastTurn=0, finish=null, answer=null;
  let lastTick=0;
  const line=(id,animate,cutAt)=>({id,animate,cutAt});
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
      if(!current?.sound&&error.name==='NotAllowedError')retry.hidden=false;
      else unavailable=true;
    });
  }
  retry.onclick=play;
  function reset() {
    clearSound();
    current=answer=finish=null;
    tasks=[];
    question.hidden=dream.hidden=shade.hidden=true;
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
    gameAudio?.pause();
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
    if(current.sound) {
      audio=new Audio(current.sound);
      audio.loop=true;
      audio.volume=.62*(window.gameAudio?.debug?.volumes?.sfx??1);
      play();
    } else if(current.id) {
      const [name,duration,captions]=current.dialogue||firstDayLines[current.id];
      current.duration=duration;
      subtitle.querySelector('strong').textContent=name;
      current.captions=typeof captions==='string'?[[0,captions]]:captions;
      audio=new Audio(current.file||'assets/story/day-one/'+String(current.id).padStart(2,'0')+'.mp3');
      audio.volume=current.id===1 ? .60 : .94;
      audio.onerror=()=>{unavailable=true;};
      play();
    }
    current.animate?.(0,0);
  }
  function sequence(steps,done) {
    lock();
    tasks=steps;
    finish=done;
    next();
  }
  function dreamPage() {
    clearSound();
    const [title,body,clip]=pages[pageIndex];
    if(clip){audio=new Audio(secondVoice(clip).file);play();}
    const fading=pages===marchDream&&pageIndex>=9;
    page.querySelector('em').textContent=title;
    page.querySelector('span').textContent=body;
    dream.dataset.fading=String(fading);
    dream.querySelector('.turn').hidden=fading;
    page.animate?.([{opacity:.18,transform:'translateY(6px)'},{opacity:1,transform:'translateY(0)'}],{duration:420,easing:'ease-out'});
    lastTurn=performance.now();
  }
  function advancePage() {
    if(dream.hidden||performance.now()-lastTurn<(audio?1050:240))return;
    if(++pageIndex<pages.length)dreamPage();
    else {
      dream.hidden=true;
      const awake=finish;
      finish=null;
      awake();
    }
  }
  dream.onclick=advancePage;
  function beginDream(done,storyPages=marchDream) {
    pages=storyPages;
    dream.toggleAttribute('data-september',pages!==marchDream);
    lock();
    pageIndex=0;
    dream.hidden=false;
    finish=done;
    dreamPage();
    dream.focus({preventScroll:true});
  }
  function ask(message,options,done) {
    lock();
    answer=done;
    question.hidden=false;
    question.querySelector('p').textContent=message;
    answers.replaceChildren();
    for(const [value,label,disabled] of options) {
      const button=document.createElement('button');
      button.type='button';
      button.textContent=label;
      button.disabled=!!disabled;
      button.onclick=()=>{
        if(!answer||button.disabled)return;
        const callback=answer;
        reset();
        callback(value);
      };
      answers.append(button);
    }
    answers.querySelector('button:enabled')?.focus({preventScroll:true});
  }
  for(const type of ['pointerdown','pointerup','pointermove','pointercancel','click']) {
    layer.addEventListener(type,event=>event.stopPropagation());
  }
  addEventListener('keydown',event=>{
    if(!root.classList.contains('storyScene'))return;
    if(layer.querySelector('#computingPaper:not([hidden])'))return;
    event.stopImmediatePropagation();
    if(!dream.hidden&&['Space','Enter','KeyE','ArrowRight'].includes(event.code)) {
      event.preventDefault();
      if(!event.repeat)advancePage();
    } else if(answer&&['Digit1','Digit2'].includes(event.code)) {
      if(!event.repeat)answers.children[event.code==='Digit1'?0:1]?.click();
    } else if(event.code==='Tab') {
      event.preventDefault();
      const controls=[...layer.querySelectorAll('button:enabled')].filter(b=>b.getClientRects().length);
      controls[(controls.indexOf(document.activeElement)+1)%controls.length]?.focus();
    } else if(!['Space','Enter'].includes(event.code)||!layer.contains(event.target)) event.preventDefault();
  },true);

  function suspend() {
    lastTick=0;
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
    if(!dream.hidden) {
      if(paused){paused=false;play();}
      if(pages===marchDream&&pageIndex>=9&&now-lastTurn>1150)advancePage();
      return true;
    }
    if(!current)return true;
    if(paused){paused=false;play();}
    elapsed+=delta;
    if(!retry.hidden){elapsed=0;return true;}
    if(audio&&!unavailable&&elapsed>current.duration+6)unavailable=true;
    const clock=!current.sound&&audio&&!unavailable?audio.currentTime:elapsed;
    if(current.captions) {
      const text=current.captions.findLast(([at])=>at<=clock)?.[1]||'';
      const body=subtitle.querySelector('span');
      if(body.textContent!==text)body.textContent=text;
      subtitle.hidden=!text;
    }
    current.animate?.(Math.min(1,clock/current.duration),clock);
    const done=!current.sound&&audio&&!unavailable?audio.ended:elapsed>=current.duration;
    if((done || (current.cutAt && clock>=current.cutAt)) && retry.hidden) {
      current.animate?.(1,current.cutAt??current.duration);
      next();
    }
    if(!shade.classList.contains('solid') || shade.style.opacity!=='1') {
      C.rotation.set(pitch,yaw,0);
      R.render(activeWorld.scene,C);
    }
    return true;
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
  return {reset,tick,ask,beginDream,sequence,wait,line,blackout,eyelids,suspend,
    get busy(){return root.classList.contains('storyScene');}};
}
