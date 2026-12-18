// Reuse the live panel from the first lesson. Cue 11.5 is the pause for ruling the columns.
function createEnglishNotes({pen,box,text,path,pixel}){
  const columns=[
    {cue:12,name:'Zero',label:'Железный факт',ink:'#126b5e',tint:'#d7f1e7',
      rows:['If + Present Simple,','Present Simple','If you heat ice,','it melts.']},
    {cue:14,name:'First',label:'Реальное будущее',ink:'#1856a5',tint:'#dfecff',
      rows:['If + Present Simple,','will + V1','If it rains tomorrow,','I will stay at home.']},
    {cue:18,name:'Second',label:'Мечты и фантазии',ink:'#854618',tint:'#ffead1',
      rows:['If + Past Simple,','would + V1','If I won a million dollars,','I would buy a car.']}
  ];
  return (cue,s)=>{
    let tip=null;
    const progress=(id,a,b)=>cue>id?1:cue<id?0:THREE.MathUtils.clamp((s-a)/(b-a),0,1);
    const ink=(value,x,y,width,size,color,f,style='italic 600')=>{
      if(f===0)return;
      pen.save();
      pen.beginPath();pen.rect(x-3,y-size-7,width*f+7,size+22);pen.clip();
      pen.font=style+' '+size+'px "Segoe UI", Arial, sans-serif';
      pen.textAlign='left';pen.fillStyle=color;pen.fillText(value,x,y,width);
      pen.restore();
      if(f<1)tip=pixel(x+width*f,y-size*.35+7*Math.sin(31*s));
    };
    box(0,0,1280,604,'#fffcf6');
    for(let x=16;x<1280;x+=32)for(let y=82;y<604;y+=32)box(x,y,2,2,'#cedcde');
    box(0,0,1280,55,'#16364c');
    text('Доска',36,37,28,'white');
    text('03.09.2025',1045,37,26,'#d3e4ed');
    text('2 / 2',1190,37,22,'#ffdda2');
    ink('Conditionals',36,131,375,62,'#183e56',progress(9,3,7));
    ink('if   =   если',826,126,285,44,'#17665c',progress(10,6,10));
    if(cue<11.5){
      ink('Если случится А,',145,297,510,55,'#17599b',progress(10,2.2,4.1));
      ink('произойдёт Б.',692,297,449,55,'#186959',progress(10,4.1,5.9));
      if(cue===11){
        ['Zero','First','Second'].forEach((name,i)=>{
          const x=274+i*360;
          if(s>=7.5+i*.76){
            box(x-136,372,272,93,columns[i].tint,18);
            text(name,x,435,49,columns[i].ink,'700','center');
          }
        });
      }
      return tip;
    }
    path([[32,159],[1248,159]],'#a5b9c1',3);
    for(let i=0;i<2;i++){
      const f=progress(11.5,i*1.38,i*1.38+1.05);
      if(f===0)continue;
      const x=433+414*i,y=174+398*f;
      path([[x,174],[x+1,y]],'#7397a1',4);
      if(f<1)tip=pixel(x,y);
    }
    for(const [i,col] of columns.entries()){
      const x=39+414*i;
      if(cue<col.cue)continue;
      const f=progress(col.cue,0,2.7);
      box(x-3,183,372*f,77,col.tint,12);
      ink(col.name+' Conditional',x+10,235,343,39,col.ink,f,'700');
      ink(col.label,x+9,302,345,32,col.ink,progress(col.cue,2.9,5.55),'600');
      const formula=col.cue+1;
      if(cue<formula)continue;
      const times=i===0?[[0,2.45],[2.45,3.9],[4.7,6.4],[6.4,7.89]]:[[0,3.27],[3.3,5.64],[6,8.35],[8.4,10.24]];
      col.rows.forEach((row,j)=>{
        const y=[369,415,498,544][j];
        ink(row,x+8,y,353,j<2?36:34,j<2?'#182e40':col.ink,progress(formula,...times[j]),j<2?'600':'italic 600');
      });
      if((cue===13&&s>14&&i===0)||(cue===24&&s>.6&&i===1)){
        path([[x+7,565],[x+351,562]],col.ink,6);
      }
      if(i===2&&(cue===20||cue===21)){
        const left=x+(cue===20?70:29),y=cue===20?508:554;
        path([[left,y],[left+70,y]],'#dc7e17',6);
      }
    }
    if(cue===16&&s>=13.7||cue===17){
      box(863,183,380,378,'#fff1e8',16);
      text('If it will rain',1053,274,47,'#9f3227','600','center');
      const strike=progress(17,0,.68);
      if(strike)path([[1006,252],[1006+88*strike,265]],'#d6372d',8);
      if(cue===17&&s>=3.8){
        text('If it rains,',1053,385,48,'#126b5e','700','center');
        if(s>=8.25){
          text('I will stay at home.',1053,452,38,'#126b5e','600','center');
          path([[927,465],[982,465]],'#126b5e',5);
        }
      }
    }
    return tip;
  };
}
