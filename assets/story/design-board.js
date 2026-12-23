// Cues use the voice recording's time. Return the nib in room coordinates.
function createDesignNotes({pen:g,box,text,path,pixel}){
  const ink='#20384b',green='#086e69',coral='#c64732',quiet='#5f7680';
  return function render(cue,s){
    let tip=null;
    const at=(id,start,duration)=>cue>id?1:cue<id?0:THREE.MathUtils.clamp((s-start)/duration,0,1);
    function stroke(points,t,color,width){
      if(t<=0)return;
      const lengths=points.slice(1).map(([x,y],i)=>Math.hypot(x-points[i][0],y-points[i][1]));
      let left=lengths.reduce((a,b)=>a+b,0)*t;
      const line=[points[0]];
      for(const [i,d] of lengths.entries()){
        const u=Math.min(1,left/d);
        line.push(points[i].map((v,j)=>THREE.MathUtils.lerp(v,points[i+1][j],u)));
        left-=d;if(left<=0)break;
      }
      path(line,color,width);
      if(t<1)tip=pixel(...line.at(-1));
    }
    function reveal(line,x,y,w,size,t,color,weight='600'){
      if(!t)return;
      g.save();g.beginPath();g.rect(x-3,y-size-6,(w+9)*t,size+21);g.clip();
      text(line,x,y,size,color,weight);
      g.restore();
      if(t<1)tip=pixel(x+w*t,y-6);
    }
    box(0,0,1280,604,'#faf9f2');
    for(let x=26;x<1280;x+=28)for(let y=35;y<604;y+=28)box(x,y,2,2,'#dae5e1');
    box(0,0,1280,52,ink);
    text('04.09    /    ДИЗАЙН',36,36,25,'#f4e4ba','700');
    text('Айнура     ·     108',1244,35,24,'#deebe7','500','right');
    if(cue<4)return null;
    text('Основы композиции',49,122,39,ink,'700');
    text('и визуальная иерархия',524,122,39,ink,'700');
    stroke([[482,78],[45,78],[25,88],[27,132],[45,145],[465,142],[488,130],[490,92],[478,77]],at(4,.15,1.62),green,8);
    stroke([[1020,82],[522,77],[504,90],[505,130],[522,143],[997,145],[1032,133],[1035,95],[1018,80]],at(4,1.8,1.78),green,8);
    for(let i=0;i<3;i++){
      const x=1090+46*i;
      stroke([[x+9,78],[x,119]],at(4,3.65+i*.41,.24),coral,12);
      if(at(4,3.94+i*.41,.1))box(x-8,131,13,13,coral,6);
    }
    if(cue>=5){
      const k=at(5,10.53,1.55);
      if(k){box(35,167,1210*k,61,'#ffdf95',10);
        reveal('2 секунды',56,210,210,36,k,ink,'800');}
      reveal('Что здесь главное?     Что второстепенное?',306,208,866,34,at(5,12.12,3.12),ink);
    }
    for(let i=0;i<4;i++){
      const x=43+i*129,y=264,t=at(6,3.67+i*.85,.78);
      stroke([[x,y],[x+99,y],[x+99,y+99],[x,y+99],[x,y]],t,i?quiet:green,6);
      if(i===0&&cue>=7){
        box(x+5,y+5,89,89,green);
        text('1',x+48,334,57,'white','700','center');
      }
    }
    if(cue>=7){
      reveal('Визуальная иерархия',39,427,485,39,at(7,.15,2.38),green,'700');
      reveal('Если выделено всё,',39,485,433,34,at(7,3.19,1.5),ink);
      reveal('не выделено ничего.',39,528,438,34,at(7,5,1.77),ink);
      const levels=[
        [10.02,15.52,'Заголовок','Главная картинка, логотип',45,green],
        [16.02,20.39,'Подзаголовок','Важная цифра, кнопка',38,'#235886'],
        [20.62,24.49,'Обычный текст','Дата, мелкие подписи',31,quiet]
      ];
      levels.forEach(([a,b,title,detail,size,color],i)=>{
        const y=264+i*105,k=at(7,a,.35);
        if(k){
          box(591,y,56,55,color,11);
          text(String(i+1),619,y+40,34,'#fff','700','center');
        }
        reveal(title,672,y+39,380,size,at(7,a+.32,(b-a)*.4),color,'700');
        reveal(detail,672,y+80,523,29,at(7,a+(b-a)*.48,(b-a)*.5),ink,'500');
      });
    }
    if(tip)box((tip.z-pixel(0,0).z)/1.803*1280-5,(pixel(0,0).y-tip.y)/.85*604-5,11,11,coral,5);
    return tip;
  };
}
