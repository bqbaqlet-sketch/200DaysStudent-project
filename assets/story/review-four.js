// The paper register and the name picker use the same class list.
const classNames4=['Алексей','Алан','Андрей','Богдан','Борис','Валя','Влад','Денис','Дима','Ева','Егор','Илья','Кира','Ксюша','Маша','Миша','Саня','Соня'];
function createNotebookReview(ctx){
  const {story,actors,scene,desks,teacher,door,equipment,setMinute,go,guide}=ctx;
  const {wait,sequence,blackout}=scene,voice=continuationVoice,ease=characterEase;
  const w=activeWorld, V=THREE.Vector3;
  const entries=story.register4??={};
  const register=document.createElement('canvas');
  register.width=1000;register.height=1300;
  const g=register.getContext('2d'),map=new THREE.CanvasTexture(register);
  map.anisotropy=4;
  const group=new THREE.Group();group.scale.x=w.scene.scale.x;w.scene.add(group);
  const page=new THREE.Mesh(new THREE.PlaneGeometry(.257,.334),new THREE.MeshBasicMaterial({map,toneMapped:false}));
  page.name='group-108-register';page.rotation.set(-Math.PI/2,Math.PI/2,0,'YXZ');
  group.add(page);page.position.set(22.43,.782,-9.225);
  const pencil=desks.registerHand(teacher.names.handR.getObjectByName('marker-grip').material);
  pencil.visible=false;pencil.rotation.y=-Math.PI/2;group.add(pencil);
  const bookSpot=new V(22.425,.785,-9.575);
  const people=desks.students;
  const find=p=>people.find(a=>a.pupil===p);
  const andrey=find(w.andrey108);
  const pending=[['Алексей',find(w.alexey108),2,3,90],['Андрей',andrey,4,6,65],['Богдан',desks.bogdan,7,8,80]];
  let quiz,started=false,lastRender='';
  function draw(name='',amount=1){
    const frame=name+Math.round(amount*24)+Object.keys(entries).length;
    if(frame===lastRender)return;
    lastRender=frame;
    g.fillStyle='#fffdf4';g.fillRect(0,0,1000,1300);
    g.fillStyle='#163c48';g.fillRect(0,0,1000,142);
    g.fillStyle='#fbfcff';g.font='bold 50px Arial';g.fillText('Дизайн',54,72);
    g.font='32px Arial';g.fillText('TIMC    /    Кабинет 108',55,119);g.fillText('04 сентября',738,78);
    g.fillStyle='#476872';g.font='bold 28px Arial';
    g.fillText('№',47,197);g.fillText('СТУДЕНТ',150,197);g.fillText('КОНСПЕКТ',733,197);
    classNames4.forEach((n,i)=>{
      const y=220+i*58;
      g.fillStyle=n===name?'#ffe4a0':i%2?'#e7efeb':'#f8f7f0';g.fillRect(30,y,940,56);
      g.fillStyle='#6a7b82';g.font='30px Arial';g.fillText(String(i+1).padStart(2,'0'),52,y+40);
      g.fillStyle='#1b3747';g.font='600 37px Arial';g.fillText(n==='Егор'?'Егор Соколов':n,150,y+41);
      if(entries[n]!==undefined){
        g.save();g.beginPath();g.rect(747,y,n===name?148*amount:148,57);g.clip();
        g.fillStyle='#214c96';g.font='italic bold 45px Georgia';g.fillText(String(entries[n]),790,y+43);g.restore();
      }
    });
    map.needsUpdate=true;
  }
  function sit(s,amount=1,talking=false){
    equipment.teacher(false,s,amount,talking,false,teacher);
  }
  function face(t,s){
    sit(s,1,true);
    C.position.set(21.43,1.42,-8.51);actors.lookAtHead(teacher);pitch-=.067;
  }
  function overhead(p,dist){
    C.position.set(p.x+.019,p.y+dist,p.z);
    actors.lookAt(p.x,p.y,p.z);
  }
  function row(name,zoom=true){
    const i=classNames4.indexOf(name);
    const p=page.position.clone();
    if(zoom)p.x+=.000257*(249+58*i-650);
    if(!zoom)p.x+=.036;
    overhead(p,zoom?Math.max(.19,.227/C.aspect):.328);
  }
  function noteCam(){overhead(bookSpot,Math.max(.178,.27/C.aspect));}
  function mark(name,score){
    return {...wait(1.66,(t,s)=>{
      teacher.root.visible=false;
      const k=ease((t-.08)/.69);
      draw(name,k);row(name);
      const x=22.43+.000257*(249+58*classNames4.indexOf(name)-650);
      pencil.visible=t<.98;
      const lift=ease((t-.77)/.21);
      pencil.position.set(x+.004*Math.cos(k*19)+.12*lift,.783+.036*lift,page.position.z-.073-.012*k-.1*lift);
    }),start(){entries[name]=score;}};
  }
  function rise(pupil,k,s){
    const state=pupil.sequence.sample(THREE.MathUtils.lerp(pupil.schedule.duration,pupil.schedule.sitAt,k),pupil.seated);
    pupil.root.position.set(state.x,0,state.z);pupil.root.rotation.y=state.yaw;
    pupil.chair.position.x=state.chairPosition;pupil.model.pose({...state,time:s});
    pupil.root.updateWorldMatrix(true,true);
  }
  function hold(student,s){
    const m=student.pupil.model;
    const p=m.names.handL.getWorldPosition(new V());
    student.folder.position.copy(student.desk.worldToLocal(p)).add(new V(.033,-.045,-.05));
    student.folder.rotation.set(1.33,0,0);
  }
  function tour(student,back=false){
    const pupil=student.pupil,model=pupil.model;
    const start=student.origin, aisleX=start.x-.48;
    const path=[[start.x,start.z],[aisleX,start.z],[aisleX,-6.58],[21.58,-6.58],[21.58,-9.18],[21.98,-9.18]];
    const walk=wait(6.25,(t,s)=>{
      const step=back?1-t:t;
      sit(s);
      if(step<.167)rise(pupil,ease(step/.167),s);
      else{
        const a=(step-.167)/.833;
        actors.walk(model,back?path.slice().reverse():path,back?1-a:a,s,back?[start.x+1,start.z]:[23,-9.18]);
      }
      if(!back)hold(student,s);
      if(step<.26)C.position.set(start.x+1.48,1.52,start.z+.49);
      else if(step<.76)C.position.set(21.85,1.65,-5.69);
      else C.position.set(21.19,1.59,-8.06);
      actors.lookAtHead(model);pitch-=.17;
    });
    return walk;
  }
  function handover(student){
    const origin=new V();
    return {...wait(1.35,(t,s)=>{
      const u=ease(t);
      if(student.pupil){
        const m=student.pupil.model;
        m.pose({time:s,lean:.16*u,handTargets:[{x:-.09,y:.899,z:.423,weight:u},null]});
      }
      sit(s);
      const p=origin.clone().lerp(bookSpot,u);p.y+=.17*Math.sin(t*Math.PI);
      student.folder.position.copy(student.desk.worldToLocal(p));
      student.folder.rotation.set((1-u)*1.33,Math.PI*u,0);
      C.position.set(22.02,1.52,-8.42);actors.lookAt(22.39,.93,-9.18);
    }),start(){
      if(student.player)origin.set(22.04,1.17,-9.08);
      else student.folder.getWorldPosition(origin);
      student.folder.visible=true;
    }};
  }
  function grading(name,student,call,verdict,grade){
    const tasks=[{...voice(call,face),start(){draw(name);}},tour(student),handover(student),
      wait(student===andrey?2.3:8.45,(t,s)=>{
        sit(s);
        if(t<.38||t>.79)noteCam();
        else{C.position.set(21.69,1.39,-8.62);actors.lookAtHead(teacher);pitch-=.16;}
      })];
    if(student===andrey)tasks.push(voice(5,(t,s)=>{face(t,s);if(s<5.7)noteCam();}));
    tasks.push(voice(verdict,face),mark(name,grade),{...tour(student,true),start(){student.folder.visible=false;}});
    return tasks;
  }
  function closeDoor(){
    door.setOpen(false,true);
    andrey.draw(.125);
    draw('Егор');
  }
  function ready(){
    for(const [,student] of pending)student.folder.visible=false;
    desks.egor.folder.visible=false;
    actors.stand();closeDoor();sit(0);
  }
  function begin(){
    if(started)return;
    started=true;
    closeDoor();
    if(story.step==='submit4'){
      const spawn=C.position.clone();
      ready();
      if(spawn.x>17.5&&spawn.x<22.1&&spawn.z<-5.3)C.position.copy(spawn);
      return;
    }
    if(story.step==='mark4'){ready();return evaluate();}
    if(isQuiz4(story.step))return computing();
    draw();page.visible=false;
    sequence([
      wait(2.45,(t,s)=>{
        actors.walk(teacher,[[22.33,-6.71],[22.96,-7.73],[23.01,-8.93]],t,s,[17,-7.6]);
        C.position.set(20.64,1.57,-7.39);actors.lookAtHead(teacher);
      }),
      wait(1.19,(t,s)=>{sit(s,ease(t));C.position.set(21.27,1.5,-8.5);actors.lookAtHead(teacher);}),
      voice(1,(t,s)=>{
        face(t,s);
        if(s<2)return;
        page.visible=true;page.position.x=22.43+.30*(1-ease((s-2)/1.1));
        if(s>2.25)row('',false);
      }),
      ...pending.flatMap(args=>grading(...args)),
      wait(.56,t=>blackout(ease(t))),
      {...wait(.79,t=>{row('Егор');blackout(1-ease(t));}),start(){
        Object.assign(entries,{'Алан':75,'Борис':70,'Валя':85,'Влад':75,'Денис':65,'Дима':80,'Ева':85});
        draw('Егор');setMinute(518);
      }},
      wait(2.35,()=>row('Егор')),
      voice(9,face)
    ],()=>{ready();go('submit4');});
  }
  function update(){
    if(!started)begin();
    if(story.step!=='submit4'||scene.busy)return;
    closeDoor();sit(performance.now()/1000);
    guide.render({step:'submit4',route:{name:'Айнура',path:[[16.18,-7.94],[16.18,-6.61],[21.57,-6.61],[21.57,-9.1],[22.42,-9.16]],height:.91}},null,dayFourGoals.submit4);
  }
  function submit(){
    if(story.step!=='submit4'||!near())return;
    go('mark4');evaluate();
  }
  function near(){return currentLocation==='college1'&&Math.hypot(C.position.x-22.43,C.position.z+9.12)<1.42;}
  function evaluate(){
    const score=story.notes4.progress<.25?50:story.notes4.from==='bogdan'?90:75;
    sequence([handover(desks.egor),wait(3.26,(t,s)=>{sit(s);noteCam();}),
      voice(score===50?12:score===90?11:10,face),mark('Егор',score),
      wait(.45,t=>blackout(ease(t))),
      {...wait(.67,t=>blackout(1-ease(t))),start(){
        actors.sit();story.designScore4=score;setMinute(520);ctx.ring(false);
      }},
      voice(13,(t,s)=>{
        sit(s,1-ease(s/1.45),true);
        C.position.set(20.99,1.39,-8.48);actors.lookAtHead(teacher);
      }),
      wait(2.36,(t,s)=>{
        actors.walk(teacher,[[23.01,-8.93],[22.96,-7.73],[22.33,-6.71]],t,s,[17,-7.6]);
        C.position.set(20.62,1.55,-7.08);actors.lookAtHead(teacher);
      }),equipment.exit(false,teacher)
    ],()=>{actors.sit();go('computing4');computing();});
  }
  function computing(){
    group.visible=false;teacher.root.visible=false;
    for(const d of [...people,desks.egor])d.desk.visible=false;
    quiz=createClassQuiz(ctx,people.map(d=>d.pupil));quiz.start();
  }
  function dispose(){
    quiz?.dispose();group.parent?.remove(group);
    page.geometry.dispose();page.material.dispose();
    map.dispose();
  }
  return {update,begin,submit,near,dispose,suspend(){quiz?.suspend();}};
}
