function createDishwashing(layer,story,scene){
  const water=sinkSound();
  let view=null,svg,art,foam,tool,soap,rinse,progress,message,mode,spots,previous,held,clock,until;
  const count=()=>story.washed3||0;
  const plate=()=>count()<2;
  const plateArt=`
    <circle r="190" fill="url(#porcelain)" stroke="#c6d9d8" stroke-width="3"/>
    <circle r="181" fill="none" stroke="#227b8e" stroke-width="5"/>
    <circle r="171" fill="none" stroke="#529a9e" stroke-dasharray="1 14.35" stroke-width="5" stroke-linecap="round"/>
    <circle r="161" fill="none" stroke="#78b5b6" stroke-width="1.4"/>
    <circle r="148" fill="url(#rimShade)"/><circle r="132" fill="#fffcf3"/>
    <path d="M-129 -68 A146 146 0 0 1 43 -139" fill="none" stroke="white" stroke-width="6" stroke-linecap="round"/>`;
  const spoonArt=`
    <g transform="rotate(22)"><path d="M-11 -43 C-16 -67 -74 -67 -74 -132 C-74 -184 -36 -211 0 -211 C40 -211 74 -178 74 -132 C74 -65 16 -67 11 -43 Q11 65 22 169 C29 229 -29 229 -22 169 Q-11 65 -11 -43Z"
     fill="url(#silver)" stroke="#e1efef" stroke-width="3"/>
    <ellipse cy="-136" rx="64" ry="65" fill="url(#metalBowl)"/>
    <path d="M-41 -177 Q-75 -119 -13 -85 M-12 188 Q-7 165 -5 78" fill="none" stroke="#fff" opacity=".64" stroke-linecap="round" stroke-width="4"/></g>`;
  const defs=`<defs>
    <linearGradient id="porcelain" x1="0" y1="0" x2=".7" y2="1">
      <stop stop-color="#fff"/><stop offset=".57" stop-color="#f4f4ec"/><stop offset="1" stop-color="#cfdddb"/></linearGradient>
    <linearGradient id="rimShade" x2=".15" y2="1">
      <stop stop-color="#b9cece"/><stop offset=".4" stop-color="#e7ece7"/><stop offset="1" stop-color="#fffef9"/></linearGradient>
    <linearGradient id="silver"><stop stop-color="#98b6c0"/><stop offset=".17" stop-color="white"/>
      <stop offset=".28" stop-color="#c2d2d3"/><stop offset=".7" stop-color="#7b939f"/><stop offset="1" stop-color="#f3feff"/></linearGradient>
    <linearGradient id="metalBowl" x1=".2" y1="0" x2=".76" y2="1">
      <stop stop-color="#546b77"/><stop offset=".48" stop-color="#b5c7cb"/><stop offset=".7" stop-color="#f4fdff"/><stop offset="1" stop-color="#94b0b7"/></linearGradient>
    <radialGradient id="suds" cx=".33" cy=".27" r=".8">
      <stop stop-color="#fff"/><stop offset=".18" stop-color="#fdffff"/><stop offset=".52" stop-color="#c4f1f9" stop-opacity=".8"/><stop offset="1" stop-color="#fff"/></radialGradient>
    <g id="smear"><path d="M-31 -10 Q-22 -26 -1 -14 T31 0 Q40 16 15 22 T-15 10 T-31 -10" fill="#bc5e23" opacity=".77"/>
      <path d="M-20 -7 Q-7 6 19 9" fill="none" stroke-width="5" stroke-linecap="round" stroke="#f7ab43"/>
      <circle fill="#b86929" cx="18" cy="-17" r="5"/><circle fill="#8c4924" cx="-18" cy="21" r="4"/>
      <path fill="#6c8b2d" d="M3 11 Q13 -11 21 -2 Q22 7 3 11Z"/></g>
    </defs>`;
  function show(){
    view=document.createElement('section');view.className='washGame';
    view.setAttribute('aria-label','Мытьё посуды');
    view.innerHTML=`<div class="washBench">
      <svg class="crockery" viewBox="-240 -240 480 480" aria-label="Грязная посуда">${defs}
       <g class="dishArt"></g><g class="suds"></g>
       <g class="jet"><path d="M-73 -262 Q-93 -83 -27 58 M-44 -252 Q-66 -73 -2 71 M-17 -248 Q-25 -81 28 39"
        fill="none" stroke="#a5e6fa" stroke-width="21" stroke-linecap="round" opacity=".83"/></g>
       <g class="washTool"><g transform="rotate(-24)">
        <rect x="-48" y="-29" width="96" height="68" rx="15" fill="#19765d"/>
        <rect x="-48" y="-38" width="96" height="66" rx="15" fill="#ffc33f" stroke="#ffdc76" stroke-width="3"/>
        <path d="M-33 -16H22M-15 4H34M-34 17H0" stroke="#e79323" stroke-width="5" stroke-linecap="round" stroke-dasharray="1 12"/>
        <g fill="url(#suds)"><circle cx="-40" cy="-31" r="16"/><circle cx="-22" cy="-34" r="11"/><circle cx="-36" cy="-48" r="9"/></g>
       </g></g>
      </svg></div>
      <aside><div class="washCount"></div><h2></h2><div class="washMeter"><i></i></div>
      <p role="status"></p>
      <div class="washActions">
       <button type="button" class="detergent"><svg viewBox="0 0 64 64"><path d="M27 13V5H50V9H35V13" fill="#dafbf4"/>
        <rect x="23" y="12" width="16" height="8" rx="2" fill="#ffcf67"/>
        <path d="M23 19H39L47 28L49 53Q49 59 44 59H19Q14 59 14 53L16 28Z" fill="#43cca2"/>
        <path d="M17 31Q29 24 46 31L47 47Q32 52 16 47Z" fill="#fff9e7"/><path d="M31 31Q18 45 31 45Q44 45 31 31" fill="#139572"/></svg>Средство</button>
       <button type="button" class="rinse"><svg viewBox="0 0 64 64"><path d="M31 3Q28 10 14 30A21 21 0 1 0 49 30Q42 21 31 3Z" fill="#63d1ff"/>
       <path d="M20 34Q15 45 27 50" fill="none" stroke="white" stroke-width="4" stroke-linecap="round"/></svg>Смыть</button>
      </div><small>Пробел или E</small></aside>`;
    layer.append(view);
    const q=s=>view.querySelector(s);
    svg=q('.crockery');art=q('.dishArt');foam=q('.suds');tool=q('.washTool');
    soap=q('.detergent');rinse=q('.rinse');progress=q('.washMeter i');message=q('p');
    soap.onclick=apply;
    rinse.onclick=flush;
    svg.onpointerdown=e=>{
      if(mode!=='scrub'||!e.isPrimary||e.button!==0)return;
      held=e.pointerId;svg.setPointerCapture?.(held);move(e);
    };
    svg.onpointermove=e=>{if(held===e.pointerId)move(e);};
    svg.onlostpointercapture=svg.onpointercancel=svg.onpointerup=()=>{held=previous=null;};
    clock=0;
    prepare();
  }
  function stage(next,text){
    mode=next;view.dataset.mode=next;message.textContent=text;
    soap.disabled=next!=='soap';rinse.disabled=next!=='rinse';
    held=previous=null;
  }
  function prepare(){
    const i=count(),flip=i%2?-1:1;
    view.querySelector('.washCount').textContent='Чисто   ·   '+i+' из 4';
    view.querySelector('h2').textContent=(plate()?'Тарелка ':'Ложка ')+(i%2+1);
    const layout=plate()?[[-72,-77],[33,-84],[92,-14],[2,6],[-87,29],[-18,92],[63,65]]:
      [[39,-149],[73,-113],[31,-101],[6,-21],[-24,60],[-58,145]];
    spots=layout.map(([x,y],j)=>({x:plate()?x*flip:x,y,r:plate()?43:30,clean:false,
      art:'<use href="#smear" transform="translate('+(plate()?x*flip:x)+' '+y+') rotate('+(plate()?j*61+i*30:112)+') scale('+
        (plate()?1:j<3?.67:.43)+')"/>'}));
    art.innerHTML=(plate()?plateArt:spoonArt)+spots.map(a=>a.art).join('');
    foam.replaceChildren();progress.style.width='0%';
    stage('soap','Нанеси средство на губку.');
  }
  function apply(){
    if(mode!=='soap')return;
    stage('scrub','Проведи губкой по пятнам.');
    tool.setAttribute('transform','translate(140 123)');
    water.play(.16,.023);
  }
  function move(e){
    const box=svg.getBoundingClientRect();
    if(!box.width)return;
    wipe((e.clientX-box.left)*480/box.width-240,(e.clientY-box.top)*480/box.height-240);
  }
  function wipe(x,y){
    tool.setAttribute('transform','translate('+x+' '+y+')');
    const dx=x-(previous?.x??x),dy=y-(previous?.y??y);
    let changed=false;
    spots.forEach((spot,i)=>{
      if(spot.clean)return;
      const rx=x-spot.x,ry=y-spot.y;
      const k=THREE.MathUtils.clamp((rx*dx+ry*dy)/(dx*dx+dy*dy||1),0,1);
      if(Math.hypot(rx-dx*k,ry-dy*k)>spot.r)return;
      changed=spot.clean=true;
      art.querySelectorAll('use')[i].style.display='none';
      let suds='';
      for(let n=0;n<20;n++){
        const a=n*2.399,d=spot.r*Math.sqrt(n/19)*.93;
        suds+='<circle fill="url(#suds)" cx="'+(spot.x+Math.cos(a)*d)+'" cy="'+(spot.y+Math.sin(a)*d)+'" r="'+(6+n%9)+'"/>';
      }
      foam.insertAdjacentHTML('beforeend',suds);
    });
    previous={x,y};
    if(!changed)return;
    water.play(.22,.019);
    const clean=spots.filter(a=>a.clean).length;
    progress.style.width=(clean/spots.length*100)+'%';
    if(clean===spots.length)stage('rinse','Пятен больше нет. Смой пену.');
  }
  function flush(){
    if(mode!=='rinse')return;
    stage('water','Смываем пену…');until=clock+1.04;water.play(1.02,.062);
  }
  function frame(t,s){
    clock=s;
    if(mode==='water'&&s>=until){
      story.washed3=count()+1;
      if(count()<4){
        prepare();playerNeeds.save();
      }else{
        view.querySelector('.washCount').textContent='Чисто   ·   4 из 4';
        stage('done','Вся посуда чистая!');until=s+.84;
        foam.replaceChildren();
      }
    }
  }
  function key(e){
    if(e.repeat||!['Space','Enter','KeyE'].includes(e.code))return;
    if(mode==='soap')apply();
    else if(mode==='scrub'){
      const spot=spots.find(a=>!a.clean);
      if(spot){previous=null;wipe(spot.x,spot.y);}
    }else if(mode==='rinse')flush();
  }
  return {get active(){return !!view;},suspend:water.stop,
    task(){return {duration:Infinity,start:show,animate:frame,key,completed:()=>mode==='done'&&clock>=until};},
    close(){water.stop();view?.remove();view=null;}};
}
