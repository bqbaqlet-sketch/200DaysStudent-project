// Room 108 faces east. Use the same wall panel and power point as the room builder.
function createAlgorithmsBoard(world) {
  const group = new THREE.Group();
  group.name = 'algorithms-board';
  // The school scene mirrors its local plan. All prop positions below are in world space.
  group.scale.x = world.scene.scale.x;
  world.scene.add(group);
  const anchor = world.student108.root.parent;
  const centre = anchor.localToWorld(new THREE.Vector3(9.442, 1.721, 15.195));
  const socket = anchor.localToWorld(new THREE.Vector3(9.452, .4, 15.24));
  const canvas = document.createElement('canvas');
  canvas.width = 1280;
  canvas.height = 604;
  const pen = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.minFilter = THREE.LinearFilter;
  texture.generateMipmaps = false;
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(1.803, .85),
    new THREE.MeshBasicMaterial({map: texture, toneMapped: false}));
  screen.name = 'algorithms-screen';
  screen.position.copy(centre);
  screen.rotation.y = -Math.PI / 2;
  screen.visible = false;
  group.add(screen);

  function block(w, h, d, color) {
    const part = new THREE.Mesh(new THREE.BoxGeometry(w, h, d),
      new THREE.MeshStandardMaterial({color}));
    group.add(part);
    return part;
  }
  const plug = block(.074, .065, .062, 0x303846);
  const cable = block(.012, .83, .012, 0x252e37);
  const led = block(.009, .012, .035, 0x42c493);
  led.position.set(centre.x, 1.276, centre.z + .79);
  led.material.emissive.setHex(0x15865c);
  led.visible = false;
  const jack = new THREE.Vector3(socket.x, 1.27, socket.z);
  function connect(amount) {
    plug.position.copy(socket);
    plug.position.x -= .031 + .17 * (1 - amount);
    plug.position.y += .033 * (1 - amount);
    cable.position.copy(plug.position).lerp(jack, .5);
    cable.rotation.z = -Math.atan2(jack.x-plug.position.x, jack.y-plug.position.y);
    cable.scale.y = jack.distanceTo(plug.position) / .83;
    return plug.position;
  }
  connect(0);
  function pixel(x,y) {
    return new THREE.Vector3(centre.x, centre.y + (.5-y/604)*.85, centre.z + (x/1280-.5)*1.803);
  }
  function box(x,y,w,h,fill,r=0) {
    pen.fillStyle=fill;
    pen.beginPath();
    if (r && pen.roundRect) pen.roundRect(x,y,w,h,r);
    else pen.rect(x,y,w,h);
    pen.fill();
  }
  function text(value,x,y,size,color='#183a54',font='600',align='left') {
    pen.fillStyle=color;
    pen.textAlign=align;
    pen.font=font+' '+size+'px "Segoe UI", Arial, sans-serif';
    pen.fillText(value,x,y);
  }
  function path(points,color,width=5) {
    pen.beginPath();
    points.forEach(([x,y],i)=>i ? pen.lineTo(x,y) : pen.moveTo(x,y));
    pen.strokeStyle=color;
    pen.lineJoin=pen.lineCap='round';
    pen.lineWidth=width;
    pen.stroke();
  }
  function desktop() {
    screen.visible=led.visible=true;
    const bg=pen.createLinearGradient(0,0,1280,604);
    bg.addColorStop(0,'#102545');
    bg.addColorStop(1,'#217c93');
    box(0,0,1280,604,bg);
    text('Среда, 3 сентября',640,144,38,'#d9f6fe','400','center');
    ['Файлы','Доска','Браузер'].forEach((name,i)=>{
      const x=404+i*236;
      box(x-64,240,128,128,['#f5bb62','#f5fffb','#3e81d9'][i],30);
      if (i===0) {
        box(x-40,280,38,20,'#a86329',5);
        box(x-40,290,80,48,'#ffefbc',7);
      } else if (i===1) {
        path([[x-42,325],[x-19,284],[x-13,314],[x+21,283],[x+9,321],[x+40,306]],'#197e7b',9);
      } else {
        pen.beginPath();pen.arc(x,304,37,0,Math.PI*2);pen.strokeStyle='white';pen.lineWidth=5;pen.stroke();
        path([[x-34,304],[x+34,304]],'white');
        path([[x,267],[x-15,304],[x,341],[x+15,304],[x,267]],'white',4);
      }
      text(name,x,427,36,'#ffffff','600','center');
    });
    box(536,564,208,8,'#accdda',4);
    texture.needsUpdate=true;
  }
  // Draw ink from left to right. Each cue has its own writing interval in the recording.
  const rows=[
    [0,1.6,74,139,372,'03.09.2025',49],
    [1.7,4.5,528,144,545,'Алгоритмы',65],
    [5,8.8,74,228,1084,'Алгоритм — точная последовательность действий,',43],
    [8.8,13,74,287,1100,'которая за конечное число шагов решает задачу.',43],
    [13.5,18.2,74,355,922,'Исполнитель: человек, программа или устройство.',37]
  ];
  const types=[
    [25, 'Линейный', 'Шаг за шагом', '#1661b0'],
    [33.3, 'Ветвящийся', 'Дождь? Зонт или кепка', '#087659'],
    [44.45, 'Циклический', 'Повтор по условию', '#954617']
  ];
  function diagram(i,x,ink) {
    const arrow=(a,b)=>path([[a,490],[b,490],[b-10,481],[b,490],[b-10,499]],ink,4);
    if(i===0){
      for(let j=-1;j<=1;j++){
        box(x+j*92-21,470,42,40,ink,7);
        text(String(j+2),x+j*92,499,26,'white','600','center');
      }
      arrow(x-65,x-30);arrow(x+27,x+62);
    } else if(i===1) {
      path([[x-36,490],[x,461],[x+36,490],[x,519],[x-36,490]],ink,4);
      text('?',x,501,30,ink,'700','center');
      path([[x-36,490],[x-97,490]],ink,4);
      path([[x+36,490],[x+97,490]],ink,4);
      text('да',x-126,499,26,ink,'600','center');
      text('нет',x+132,499,26,ink,'600','center');
    } else {
      box(x-33,473,66,34,ink,6);
      path([[x+39,490],[x+84,490],[x+84,462],[x-84,462],[x-84,490],[x-44,490],[x-54,481],[x-44,490],[x-54,499]],ink,4);
    }
  }
  let lastFrame=-1,tip=null;
  function write(time) {
    // Avoid uploading a full texture on every display refresh.
    const frame=Math.floor(time*16);
    if (lastFrame===frame) return tip;
    lastFrame=frame;
    screen.visible=led.visible=true;
    box(0,0,1280,604,'#fcfbf6');
    for(let x=20;x<1280;x+=32)for(let y=76;y<604;y+=32)box(x,y,2,2,'#d4e0e2');
    box(0,0,1280,57,'#16364c');
    text('Доска',34,39,29,'white');
    text('Перо',930,37,24,'#d6e4ee');
    ['#87baff','#5dd4a4','#f9b871'].forEach((color,i)=>box(1015+45*i,15,27,27,color,14));
    text('1 / 1',1190,37,23,'white');
    tip=null;
    for (const [a,b,x,y,width,value,size] of rows) {
      if(time<a)continue;
      const f=Math.min(1,(time-a)/(b-a));
      const edge=width*f;
      pen.save();pen.beginPath();pen.rect(x-4,y-size-8,edge+5,size+24);pen.clip();
      pen.font='italic 600 '+size+'px "Segoe UI", Arial, sans-serif';
      pen.fillStyle=y<200?'#175998':'#203c51';
      pen.textAlign='left';
      pen.fillText(value,x,y,width);
      pen.restore();
      if(f<1)tip=pixel(x+edge,y-size*.35+Math.sin(time*33)*9);
    }
    if(time>4.5)path([[528,158],[867,161],[924,157]],'#e39a42',5);
    types.forEach(([start,title,example,ink],i)=>{
      if(time<start)return;
      const x=234+406*i, f=Math.min(1,(time-start)/4.7);
      pen.save();pen.beginPath();pen.rect(x-198,384,396*f,216);pen.clip();
      box(x-193,389,386,191,['#e3effc','#ddf3e9','#fcebd9'][i],18);
      text(title,x,440,38,ink,'700','center');
      diagram(i,x,ink);
      text(example,x,556,30,ink,'600','center');
      pen.restore();
      if(f<1)tip=pixel(x-188+376*f,431+Math.sin(time*25)*8);
    });
    if(tip && time<55)box((tip.z-centre.z)/1.803*1280+634,(centre.y-tip.y)/.85*604+296,12,12,'#347bb9',6);
    texture.needsUpdate=true;
    return tip;
  }
  function dispose(){
    world.scene.remove(group);
    group.traverse(part=>{part.geometry?.dispose();part.material?.dispose();});
    texture.dispose();
  }
  const notes=createEnglishNotes({pen,box,text,path,pixel});
  function english(cue,seconds=0) {
    const frame=cue+':'+Math.floor(seconds*16);
    if(lastFrame===frame)return tip;
    lastFrame=frame;
    screen.visible=led.visible=true;
    tip=notes(cue,seconds);
    texture.needsUpdate=true;
    return tip;
  }
  let designNotes;
  function design(cue,seconds=0){
    const frame='design-'+cue+':'+Math.floor(seconds*20);
    if(frame===lastFrame)return tip;
    lastFrame=frame;
    designNotes??=createDesignNotes({pen,box,text,path,pixel});
    screen.visible=led.visible=true;
    tip=designNotes(cue,seconds);
    texture.needsUpdate=true;
    return tip;
  }
  function display(paint){
    screen.visible=led.visible=true;
    lastFrame=null;
    pen.save();paint({pen,box,text,path,pixel});pen.restore();
    texture.needsUpdate=true;
  }
  return {centre,socket,connect,desktop,write,english,design,display,dispose,app:pixel(640,304)};
}
