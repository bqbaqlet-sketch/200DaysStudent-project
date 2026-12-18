function createSeasonAudio(){
 let volume=.26,focused=true,current=null,currentSeason=null,fade=0,duckUntil=0,attempt=null,blocked=false;
 const voices=new Set(),tracks={};
 try{const saved=JSON.parse(localStorage.getItem('200daysstudent.settings')||'{}');if(Number.isFinite(saved.seasonMusicVolume))volume=THREE.MathUtils.clamp(saved.seasonMusicVolume,0,1);}catch{}
 for(const season of ['winter','spring','summer','autumn']){const audio=new Audio('assets/weather/music/'+season+'.mp3');audio.loop=true;audio.preload='none';audio.volume=0;tracks[season]=audio;}
 const NativeAudio=window.Audio;
 // Detached dialogue Audio elements do not bubble media events to document.
 // Observe their actual playback, including pauses/retries, rather than subtitle timers.
 window.Audio=new Proxy(NativeAudio,{construct(target,args){
  const audio=Reflect.construct(target,args);
  if(/^(data:audio\/|assets\/(story\/day-|voices\/))/.test(String(args[0]||''))){
   const clear=()=>{voices.delete(audio);duckUntil=Math.max(duckUntil,performance.now()+450);};
   audio.addEventListener('playing',()=>{if(audio.loop)return;voices.add(audio);apply(true);});
   for(const event of ['pause','ended','error','emptied'])audio.addEventListener(event,clear);
  }return audio;
 }});
 function allowed(){return !document.documentElement.classList.contains('storyScene')&&focused&&!document.hidden&&sw>=sh&&frontEnd?.phase==='game'&&!window.playerNeeds?.stopped&&!renderingRecovery.blocked&&!timeControls.opened&&!gameCalendar.opened&&!clothingStore.opened&&!window.inventoryUI?.opened&&!window.gamePhone?.opened&&!window.gameWeather?.ending;}
 function apply(immediate=false){
  const scene=document.documentElement.classList.contains('storyScene');
  const ducked=voices.size>0||performance.now()<duckUntil;
  window.gameAudio?.duck?.(ducked);
  const target=volume*(scene?0:ducked?.065:1)*fade;
  if(current)current.volume=THREE.MathUtils.clamp(immediate?Math.min(current.volume,target):target,0,1);
 }
 function pause(){for(const track of Object.values(tracks))track.pause();fade=0;apply();}
 function refresh(){const input=document.getElementById('seasonMusicVolume'),output=document.getElementById('seasonMusicValue');if(input)input.value=Math.round(volume*100);if(output)output.value=output.textContent=Math.round(volume*100)+'%';}
 function setVolume(value){volume=THREE.MathUtils.clamp(Number(value)||0,0,1);try{localStorage.setItem('200daysstudent.settings',JSON.stringify({...JSON.parse(localStorage.getItem('200daysstudent.settings')||'{}'),seasonMusicVolume:volume}));}catch{}refresh();if(!volume)pause();else apply();}
 document.getElementById('seasonMusicVolume')?.addEventListener('input',event=>setVolume(event.target.value/100));refresh();
 function tick(dt,season){
  if(season!==currentSeason){pause();currentSeason=season;current=tracks[season]||null;attempt=null;blocked=false;}
  if(!allowed()||!volume||!current){pause();return;}
  if(current.paused&&!attempt&&!blocked){
   const track=current;
   attempt=Promise.resolve(track.play()).catch(()=>{blocked=true;}).finally(()=>{
    attempt=null;
    if(track!==current||!document?.documentElement||!allowed())track.pause();
   });
  }
  fade=Math.min(1,fade+Math.max(0,dt)*.65);apply();
 }
 const wake=()=>{blocked=false;if(window.gameWeather)tick(.02,gameWeather.state.season);};
 addEventListener('pointerdown',wake,true);addEventListener('keydown',wake,true);
 document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();});addEventListener('blur',()=>{focused=false;pause();});addEventListener('focus',()=>{focused=true;});
 return {tick,pause,setVolume,get volume(){return volume;},get speaking(){return voices.size>0||performance.now()<duckUntil;},duck(seconds){duckUntil=Math.max(duckUntil,performance.now()+seconds*1000+400);apply(true);},
  reset(){pause();voices.clear();duckUntil=0;for(const track of Object.values(tracks))try{track.currentTime=0;}catch{}},
  get debug(){return {season:currentSeason,volume,actual:current?.volume||0,playing:!!current&&!current.paused,ducked:voices.size>0||performance.now()<duckUntil,voices:voices.size,source:current?.getAttribute('src')||null};}};
}
