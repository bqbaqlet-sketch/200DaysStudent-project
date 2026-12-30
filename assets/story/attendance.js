// A student's status is a function of the school day, so a reload never rerolls the class.
// The first four days have already been written for the full group.
function sickStudents108(day){
  if(day<5)return [];
  const pool=classNames4.filter(name=>!['Егор','Богдан','Миша','Валя','Маша'].includes(name)||day>5&&name!=='Егор');
  const index=(day*7+Math.floor(day/3))%pool.length;
  return day%6===0?[]:day%4===1?[pool[index],pool[(index+5)%pool.length]]:[pool[index]];
}
function pupils108(w){
  return [w.student108,w.sanya108,w.alexey108,w.misha108,w.frontStudent108,w.kira108,
    w.ksyusha108,w.sonya108,w.valya108,w.masha108,w.eva108,w.boris108,w.andrey108,
    w.alan108,w.denis108,w.vlad108,w.bogdan108];
}
function attendance108(w){
  if(w.roll108)return w.roll108;
  const pupils=pupils108(w),canvas=document.createElement('canvas');
  canvas.width=1000;canvas.height=1240;
  const g=canvas.getContext('2d'),map=new THREE.CanvasTexture(canvas);
  map.anisotropy=4;
  const hook=new THREE.Group();
  hook.position.set(9.48,1.44,16.94);hook.scale.z=-1;
  w.bogdan108.root.parent.add(hook);
  const sheet=new THREE.Mesh(new THREE.PlaneGeometry(.46,.5704),new THREE.MeshBasicMaterial({map}));
  sheet.name='attendance-108';sheet.rotation.y=-Math.PI/2;
  hook.add(sheet);
  const pin=new THREE.Mesh(new THREE.SphereGeometry(.013,12,8),new THREE.MeshStandardMaterial({color:0xbc5032}));
  pin.position.set(-.006,.273,0);hook.add(pin);
  let day=0,stamp='',sick=[],here=new Set();
  function draw(){
    const present=classNames4.filter(n=>here.has(n));
    const waiting=classNames4.filter(n=>!here.has(n)&&!sick.includes(n));
    g.fillStyle='#fffaf0';g.fillRect(0,0,1000,1240);
    function text(body,x,y,size,ink='#253f4c',bold=600){
      g.font=bold+' '+size+'px Arial';g.fillStyle=ink;g.fillText(body,x,y);
    }
    text('TIMC    /    КАБИНЕТ 108',55,99,30,'#50746f',700);
    text(gameDate(day).label,605,99,31);
    text('Посещаемость',52,184,68);
    let y=219;
    for(const [label,names,ink] of [['Пришли',present,'#226c5f'],['Болеют',day===5?[...sick,'Ульяна']:sick,'#a04130'],['Ещё не пришли',waiting,'#647282']]){
      if(!names.length&&label==='Ещё не пришли')continue;
      g.fillStyle=ink;g.fillRect(55,y,890,54);
      text(label,77,y+39,34,'#fffaf0');text(String(names.length),864,y+39,34,'#fffaf0');
      y+=58;
      (names.length?names:['—']).forEach((name,i)=>{
        const x=65+448*(i%2),line=y+Math.floor(i/2)*67;
        text(name==='Егор'?'Егор Соколов':name,x+10,line+47,41,ink,500);
        g.fillStyle='#cfdbd5';g.fillRect(x,line+62,420,2);
      });
      y+=Math.max(1,Math.ceil(names.length/2))*67+18;
    }
    map.needsUpdate=true;
  }
  function refresh(egor=false){
    const today=gameTime.get().day;
    if(day!==today){
      day=today;sick=sickStudents108(day);here=new Set();stamp='';
    }
    if(egor)here.add('Егор');
    for(const a of pupils){
      if(a.root.visible&&!sick.includes(a.name)&&a.root.position.z>12.2&&a.root.position.x<9.55)here.add(a.name);
    }
    const key=day+'/'+here.size;
    if(stamp!==key){stamp=key;draw();}
  }
  return w.roll108={refresh,canvas,sheet,reset(){day=0;},get today(){return {day,sick:[...sick],here:[...here]};}};
}
function showAttendance108(layer,scene,roll){
  const hidden=layer.hidden;
  layer.hidden=false;
  const view=document.createElement('section');
  view.className='rollView';view.setAttribute('role','dialog');view.setAttribute('aria-label','Посещаемость');
  const button=document.createElement('button');
  button.type='button';button.textContent='×';button.setAttribute('aria-label','Закрыть список');
  view.append(roll.canvas,button);layer.append(view);
  let close=false;
  view.onclick=()=>close=true;
  scene.sequence([{...scene.wait(Infinity),completed:()=>close,key(e){
    if(!e.repeat&&['Enter','Space','KeyE','Escape'].includes(e.code))close=true;
  }}],()=>{view.remove();layer.hidden=hidden;});
  button.focus({preventScroll:true});
}
