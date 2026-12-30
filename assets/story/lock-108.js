// Three gestures. The dialogue scene owns pause, input and the game clock.
function createLock108(layer,scene,opened){
  const box=document.createElement('section');
  box.className='lock108';box.setAttribute('role','dialog');
  box.setAttribute('aria-label','Дверь кабинета 108');
  box.innerHTML=`
    <div class="lockTitle"><small>КАБИНЕТ 108</small><strong aria-live="polite"></strong></div>
    <svg viewBox="0 0 640 220" aria-hidden="true">
      <defs>
        <linearGradient id="steel108" x2=".13" y2="1">
          <stop stop-color="#939da7"/><stop offset=".23" stop-color="#f3f1e8"/><stop offset=".47" stop-color="#98a6b2"/><stop offset=".72" stop-color="#54616c"/><stop offset="1" stop-color="#b3bcc0"/>
        </linearGradient>
        <linearGradient id="brass108" x2=".25" y2="1">
          <stop stop-color="#a06b30"/><stop offset=".36" stop-color="#ffe7a2"/><stop offset=".65" stop-color="#daa14d"/><stop offset="1" stop-color="#865227"/>
        </linearGradient>
      </defs>
      <rect x="246" y="-12" width="148" height="244" rx="34" fill="#141b22"/>
      <rect x="256" y="-15" width="128" height="250" rx="24" fill="url(#steel108)" stroke="#b0b6b4"/>
      <circle cx="320" cy="144" r="46" fill="#182329"/>
      <circle cx="320" cy="144" r="41" stroke="#dfdfcb" stroke-width="2" fill="url(#brass108)"/>
      <rect x="314" y="123" width="12" height="42" rx="5" fill="#271d1b"/>
      <g class="handle">
        <circle cx="320" cy="49" r="33" fill="#35444e"/>
        <circle cx="320" cy="49" r="29" fill="url(#steel108)"/>
        <rect x="305" y="32" width="228" height="36" rx="16" fill="url(#steel108)" stroke="#59636c"/>
        <path d="M326 37H515" stroke="#fff" opacity=".8" stroke-width="2"/>
      </g>
      <path class="insertArrow" d="M159 106h67l-12 10m12-10-12-10" fill="none" stroke="#ffda91" stroke-width="4" stroke-linecap="round"/>
      <g class="key108" fill="url(#brass108)">
        <path class="teeth" d="M0-9H171L184 0L171 13H155L148 6L140 13H128L120 5L113 12H99V7H0Z" stroke="#6d4b26" stroke-width="2"/>
        <path d="M-37-28Q-43-48-19-48H23Q37-48 37-31V31Q37 48 23 48H-19Q-43 48-37 28Z" stroke="#77522c" stroke-width="3"/>
        <rect x="-29" y="-39" width="58" height="78" rx="12" fill="#24404a" stroke="#e6bd74" stroke-width="2"/>
        <text x="0" y="8" font-size="24" font-weight="bold" fill="#ffe2a3" text-anchor="middle">108</text>
      </g>
      <path class="turnArrow" d="M320 79A65 65 0 0 1 385 144l-10-11m10 11 9-13" fill="none" stroke="#ffda91" stroke-width="4"/>
    </svg>
    <div class="lockFooter"><span></span><div class="lockMeter"><i></i></div>
      <button type="button"></button></div>`;
  layer.append(box);
  const q=s=>box.querySelector(s),key=q('.key108'),button=q('button'),svg=q('svg');
  let phase=0,k=0,drag=null,pressed=false,pressedPhase=0,held=null,last=0;
  const labels=['Вставь ключ','Поверни ключ вправо','Опусти ручку','Открыто'];
  function draw(){
    box.dataset.phase=phase;
    key.setAttribute('transform','translate('+(phase?320:68+252*k)+' 144) rotate('+(phase===0?0:phase===1?k*90:90)+')');
    q('.teeth').setAttribute('transform','scale('+(phase?0:Math.min(1,(1-k)*1.37))+' 1)');
    q('.handle').setAttribute('transform','rotate('+(phase<2?0:phase===2?24*k:24)+' 320 49)');
    q('.lockMeter i').style.transform='scaleX('+((phase+k)/3)+')';
  }
  function stage(){
    drag=pressed=held=null;
    q('strong').textContent=labels[phase];
    q('span').textContent=phase===3?'Готово':'Шаг '+(phase+1)+' из 3';
    button.textContent=['Вставить →','Повернуть ↻','Нажать ↓','Готово'][phase];
    button.disabled=phase===3;
    draw();
  }
  function increase(v){
    if(phase===3)return;
    k=THREE.MathUtils.clamp(v,0,1);
    if(k>=.998){phase++;k=0;stage();}else draw();
  }
  const point=e=>new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
  svg.onpointerdown=e=>{
    if(phase===3||drag)return;
    const p=point(e);
    if(phase===0&&Math.hypot(p.x-(68+252*k),p.y-144)>97||
       phase===1&&Math.hypot(p.x-320,p.y-144)>113||
       phase===2&&(p.x<285||p.x>570||p.y>154))return;
    svg.setPointerCapture(e.pointerId);
    drag={id:e.pointerId,p,k};
  };
  svg.onpointermove=e=>{
    if(drag?.id!==e.pointerId)return;
    const p=point(e),dx=p.x-drag.p.x,dy=p.y-drag.p.y;
    increase(drag.k+(phase===0?dx/244:phase===1?(dx+dy)/114:dy/66));
  };
  svg.onlostpointercapture=()=>drag=null;
  button.onpointerdown=e=>{button.setPointerCapture(e.pointerId);pressedPhase=phase;pressed=true;};
  button.onlostpointercapture=()=>pressed=false;
  button.onclick=e=>{if(!e.detail||pressedPhase===phase)increase(k+.24);};
  function release(e){if(held===e.code)held=null;}
  function blur(){pressed=held=drag=null;}
  function dispose(){
    removeEventListener('keyup',release);removeEventListener('blur',blur);box.remove();
  }
  addEventListener('keyup',release);addEventListener('blur',blur);
  stage();button.focus({preventScroll:true});
  scene.sequence([{
    ...scene.wait(Infinity,(_,s)=>{
      const delta=Math.min(.09,s-last);last=s;
      if(phase===3){if(!box.doneAt)box.doneAt=s;return;}
      if(pressed||held)increase(k+delta*1.17);
    }),
    key(e){
      if(e.repeat||phase===3)return;
      if(['Enter','Space','KeyE',phase===2?'ArrowDown':'ArrowRight'].includes(e.code)){
        held=e.code;increase(k+.2);
      }
    },completed:()=>box.doneAt&&last-box.doneAt>.39
  }],()=>{dispose();opened();});
  return {dispose,blur};
}
