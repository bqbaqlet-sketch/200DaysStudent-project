const schoolSteps5={
  reception5:'Дождись, пока Ирина передаст ключи Богдану.',
  follow5:'Иди за Богданом к кабинету 108.',
  door5:'Помоги Богдану открыть кабинет.',
  lock5:'Открой дверь кабинета 108.',
  enter5:'Заходи в кабинет 108.',
  chairs5:'Снимите стулья с парт.',
  beckon5:'Подожди Богдана у задних парт.',
  back5:'Подойди к Богдану у задних парт.',
  visitors5:'В аудиторию заходят студенты.',
  misha5:'Подойди к Мише за первой партой у двери.',
  talk5:'Познакомься с Мишей.',
  seat5:'Звонок! Сядь на своё место рядом с Богданом.',
  seated5:''
};
function createCollegeFive(story,layer,scene,actors,guide,go,interact,in108){
  const w=activeWorld,b=w.bogdan108,irina=w.irina,m=w.misha108;
  const pupils=pupils108(w),girls=[w.valya108,w.masha108];
  const door=w.interactiveClassroomDoors.find(d=>d.number==='108');
  const sheet=attendance108(w),V=THREE.Vector3;
  const {wait,sequence}=scene,voice=collegeVoice5,clamp=v=>Math.min(1,Math.max(0,v)),ease=v=>characterEase(clamp(v));
  const following=[[-2.87,4.94],[-2.32,4.94],[-.88,4.83],[-.83,6.42],[.82,7.05],[.85,8.975],
    [16.3,8.975],[16.3,-3.05],[21.31,-3.05],[21.31,-3.61]];
  const back=[14.57,-6.58],front=[21.32,-5.45],order=Object.keys(schoolSteps5);
  const atLeast=s=>order.indexOf(story.step)>=order.indexOf(s);
  const distance=(x,z)=>Math.hypot(C.position.x-x,C.position.z-z);
  const near=(spot,r)=>Math.abs(feetY)<.35&&distance(...spot)<r;
  const route=(name,path,height=1.35)=>({name,path,height});
  const sick=new Set(sickStudents108(gameTime.get().day));
  const rest=pupils.filter(p=>p!==b&&p!==m&&!girls.includes(p)&&!sick.has(p.name));
  let last=performance.now(),chairs,lock,follow=story.follow5??0,elapsed=0,studentTime=0;
  const key=new THREE.Group();key.name='key-108';key.visible=false;
  const gold=new THREE.MeshStandardMaterial({color:0xf6c362,metalness:.28,roughness:.31});
  const tag=new THREE.MeshStandardMaterial({color:0x246a7f,roughness:.5});
  const part=(geometry,material,x,y,z)=>{
    const mesh=new THREE.Mesh(geometry,material);mesh.position.set(x,y,z);key.add(mesh);
  };
  part(new THREE.TorusGeometry(.028,.004,8,22),gold,0,0,0);
  part(new THREE.BoxGeometry(.039,.06,.012),tag,.018,-.048,0);
  for(const offset of [-.014,.008]){
    part(new THREE.BoxGeometry(.009,.081,.007),gold,offset,-.063,.01);
    part(new THREE.BoxGeometry(.018,.013,.008),gold,offset+.004,-.097,.01);
  }
  w.scene.add(key);
  const originalOpen=door.open;
  function camera(x,y,z,tx,ty,tz){
    C.position.set(x,y,z);actors.lookAt(tx,ty,tz);
  }
  function restore(x,z,tx,tz,y=1.42){
    feetY=0;camera(x,1.7,z,tx,y,tz);C.updateMatrixWorld(true);last=performance.now();
  }
  function showKey(model,hand='handR'){
    key.visible=true;
    model.names[hand].getWorldPosition(key.position);
    const elbow=model.names[hand].parent.getWorldPosition(new V());
    key.position.addScaledVector(key.position.clone().sub(elbow).normalize(),.061);
    if(model===b.model)key.position.addScaledVector(new V(1,0,0).transformDirection(model.root.matrixWorld),.044);
    w.scene.worldToLocal(key.position);
    key.position.y-=.047;
    key.rotation.y=Math.PI*.21;
  }
  function shadow(a){
    if(!a.shadow)return;
    a.shadow.visible=a.root.visible;
    a.shadow.position.set(a.root.position.x,.009,a.root.position.z);
  }
  function sitIrina(s,reach=0){
    const {x,z,yaw,height}=irina.seated;
    irina.root.visible=true;irina.root.position.set(x-.32*reach,0,z+.69*reach);irina.root.rotation.set(0,yaw,0);
    irina.model.pose({time:s,height:height+.37*reach,sitting:1-reach,lean:.07+.14*reach,
      headPitch:-.13+.034*Math.sin(4*s),look:-.38+.27*reach,handTargets:[
        {x:-.19,y:.817,z:.43},{x:.06-.14*reach,y:.81+.59*reach,z:.44+.19*reach,flex:.12}
      ]});
    irina.root.updateWorldMatrix(true,true);shadow(irina);
  }
  function greet(){
    const counter=(k,s,turn=0)=>{
      const extend=ease(k/.44)*ease((1-k)/.38);
      sitIrina(s,extend);
      const angle=-Math.PI/2+2.92*turn;
      actors.face(b.model,-2.87,4.94,-2.87+Math.sin(angle),4.94+Math.cos(angle),s);
      const take=ease((k-.16)/.21)*ease((1-k)/.23);
      const across=ease((k-.34)/.17)*ease((.84-k)/.19);
      b.model.pose({time:s,lean:.09*take,look:.09*turn,headPitch:.15*(1-turn)+.02*Math.sin(4*s),
        handTargets:[null,{x:.14,y:1.42,z:.19+.325*across,weight:take,flex:.14}]});
      shadow(b);
      if(k>.17){
        showKey(irina.model);
        if(k>.49){
          const start=key.position.clone();
          showKey(b.model);
          key.position.lerp(start,1-ease((k-.49)/.09));
        }
      }
    };
    sequence([
      wait(.86,(t,s)=>{counter(0,s);camera(-1.09,1.69,5.61-.19*t,-3.51,1.32,4.66);}),
      voice(1,(t,s)=>{counter(0,s);camera(-3.19,1.68,4.37,-4.47,1.33,4.09);}),
      voice(2,(t,s)=>{counter(0,s);camera(-3.26,1.61,5.95,-2.87,1.5,4.94);}),
      wait(2.46,(t,s)=>{counter(t,s);camera(-3.27,1.64,6.15-.14*Math.sin(Math.PI*t),-3.55,1.35,4.85);}),
      voice(3,(t,s)=>{counter(1,s,ease(s/.81));camera(-1.58+.08*t,1.64,5.24,-2.88,1.46,4.94);})
    ],()=>{
      restore(.53,4.72,-2.85,4.94);
      go('follow5');
    });
  }
  function lead(dt,s){
    follow=clamp(follow+dt/18.6);
    actors.walk(b.model,following,follow,s,[21.25,-4.21]);shadow(b);showKey(b.model);
    if(Math.floor(follow*6)>Math.floor((story.follow5??0)*6)){story.follow5=follow;playerNeeds.save();}
    if(follow===1&&near([21.31,-3.61],2.13)){
      go('door5');tryDoor();return;
    }
    guide.render({step:'follow5',route:route('Кабинет 108',following.slice(1))},null,
      follow===1?'Богдан ждёт у двери кабинета 108.':schoolSteps5.follow5);
  }
  function tryDoor(){
    function handoff(t,s){
      const offer=ease(t*1.9);
      actors.face(b.model,21.27,-3.61,20.22,-3.14,s);
      b.model.pose({time:s,lean:.04*offer,headPitch:.06+.045*Math.sin(s*4),
        handTargets:[null,{x:.16,y:1.41,z:.46,weight:offer,flex:.15}]});
      shadow(b);showKey(b.model);
      camera(20.09+.06*offer,1.54,-3.01,21.26,1.47-.14*offer,-3.61);
    }
    sequence([wait(2.91,(t,s)=>{
      const effort=ease(s/.41)*ease((2.91-s)/.45),twist=Math.sin(s*9)*effort;
      actors.face(b.model,21.43,-3.59,21.41,-4.24,s);
      const handle=door.handlePosition(new V());handle.y-=.07;
      const reach=b.root.worldToLocal(handle);
      b.model.pose({time:s,lean:.19*effort,headPitch:.31*effort,torsoTurn:.06*twist,
        handTargets:[null,{x:reach.x,y:reach.y+.016*twist,z:reach.z+.055*twist,weight:effort,flex:.44*twist}]});
      shadow(b);showKey(b.model);key.rotation.z=.47*twist;
      camera(20.17+.12*t,1.56,-3.22,21.45,1.26,-3.98);
    })],()=>scene.ask('Ключ не поворачивается…',[[true,'Дай я открою'],[false,'Проигнорировать']],offer=>{
      story.keyOffered5=offer;
      const reply=offer?[voice(4,(_,s)=>handoff(0,s)),voice(5,handoff)]:[voice(6,(t,s)=>handoff(clamp((t-.63)/.37),s))];
      sequence([...reply,wait(.47,(t,s)=>{
        handoff(1,s);key.position.y-=.27*t;key.position.x+=.37*t;key.position.z+=.23*t;
      })],()=>{
        key.visible=false;restore(21.28,-3.11,21.23,-4.19,1.06);
        story.hasKey108=true;go('lock5');unlock();
      });
    },{seconds:10,fallback:false}));
  }
  function unlock(){
    actors.face(b.model,20.36,-3.07,21.28,-4.19,0);
    shadow(b);key.visible=false;
    lock=createLock108(layer,scene,()=>{
      lock=null;door.setOpen(true);
      sequence([wait(.83,(t,s)=>{
        door.seekOpening(s);camera(21.12,1.65,-3.04,21.63,1.28,-4.37);
      }),voice(7,(t,s)=>{
        actors.face(b.model,20.36,-3.07,21.58,-3.48,s,0,0,-.04,true);
        camera(21.52,1.59,-3.52,20.36,1.46,-3.07);
      })],()=>{
        restore(21.45,-2.91,21.63,-5.37);story.unlocked108=true;go('enter5');
      });
    });
  }
  function enter(dt,s){
    elapsed+=dt;
    const path=[[20.36,-3.07],[21.61,-3.4],[21.59,-5.69],[21.53,-6.58]];
    actors.walk(b.model,path,clamp(elapsed/2.7),s,[19,-6.6]);shadow(b);
    if(in108()&&elapsed>=2.7){go('chairs5');return;}
    guide.render({step:'enter5',route:route('Кабинет 108',path.slice(1))},null,schoolSteps5.enter5);
  }
  function callBack(){
    const [x,z]=story.helperSpot5??[21.53,-6.58];
    const path=[[x,z]];
    if(Math.abs(z+6.58)>.04)path.push([x,-6.58]);
    if(Math.abs(x-back[0])>.02)path.push(back);
    const time=(Math.abs(z+6.58)+Math.abs(x-back[0]))/1.96;
    const focus=[C.position.x,C.position.z];
    sequence([
      wait(Math.max(time,.3),(t,s)=>{
        if(path.length>1)actors.walk(b.model,path,t,s,focus);
        else actors.face(b.model,...back,...focus,s);
        shadow(b);actors.lookAtHead(b.model);
      }),
      voice(8,(t,s)=>{
        actors.face(b.model,...back,17,-6.57,s);
        b.model.pose({time:s,handTargets:[null,{x:.29,y:1.66,z:.32+.12*Math.sin(7*s),weight:Math.sin(Math.PI*t),flex:.2}]});
        camera(16.29,1.6,-6.68,back[0],1.44,back[1]);
      })
    ],()=>{
      restore(...focus,...back);go('back5');
    });
  }
  function student(a,time,s,turn=0,talking=false){
    const {schedule,sequence,seated,root}=a;
    if(time<0||sick.has(a.name)){root.visible=false;shadow(a);return;}
    const at=Math.min(schedule.duration,schedule.enterAt+time);
    const pose=sequence.sample(at,seated);
    root.visible=true;root.position.set(pose.x,0,pose.z);root.rotation.y=pose.yaw;
    a.chair.position.x=pose.chairPosition;
    const seatedNow=at===schedule.duration;
    a.state.phase=seatedNow?'seated':'arriving';
    a.model.pose({...pose,time:s,look:turn+.035*Math.sin(s*1.9),
      headPitch:seatedNow?-.11+(talking?.045:.012)*Math.sin(s*4):0});
    root.updateWorldMatrix(true,true);shadow(a);
  }
  function visitors(){
    const length=a=>a.schedule.duration-a.schedule.enterAt;
    const first=Math.max(length(girls[0]),length(girls[1])+1.25);
    const show=(s)=>{
      student(girls[0],s,s);student(girls[1],s-1.25,s);
      actors.face(b.model,...back,21.6,-4.65,s);
      shadow(b);
    };
    const entry=(t,s)=>camera(18.4+.13*t,1.66,-6.57,21.38,1.29,-4.95);
    sequence([
      wait(2.95,(t,s)=>{show(s);entry(t,s);}),
      voice(9,(t,s)=>{
        show(2.95+s);actors.face(b.model,...back,16,-6.67,s,0,0,.05,true);
        camera(15.96,1.59,-6.36,14.57,1.46,-6.58);
      }),
      wait(Math.max(.5,first-6.503),(t,s)=>{
        show(6.503+s);camera(16.21,1.55,-6.85,15.19,1.22,-5.38);
      }),
      wait(length(m)+.25,(t,s)=>{
        student(m,s,s);
        camera(18.98,1.56,-6.64,THREE.MathUtils.lerp(21.62,19.9,ease(t*1.65)),1.26,-5.19);
      }),
      voice(10,(t,s)=>{
        actors.face(b.model,...back,16,-6.66,s,0,0,.05,true);
        camera(16.02,1.56,-6.22,14.57,1.5,-6.58);
      })
    ],()=>{
      restore(15.95,-6.57,20,-5.23);go('misha5');elapsed=0;sheet.refresh(true);
    });
  }
  function atDesks(s){
    girls.forEach((a,i)=>student(a,Infinity,s+i));student(m,Infinity,s,-.07);
  }
  function approach(dt,s){
    elapsed+=dt;
    const path=[back,[21.32,-6.58],front];
    actors.walk(b.model,path,clamp(elapsed/4.51),s,[19.98,-5.21]);shadow(b);
    if(elapsed>=4.51&&in108()&&near([19.96,-5.18],1.91)){
      go('talk5');introduce();return;
    }
    guide.render({step:'misha5',route:route('Миша',[[15.52,-6.58],[19.65,-6.58],[19.94,-5.18]],1.47)},null,
      elapsed>=4.51?schoolSteps5.misha5:'Иди с Богданом к первой парте у двери.');
  }
  function introduce(){
    const helped=(story.choices?.mishaLunch?.answer??story.misha)==='helped';
    const together=(s,talkB=false,talkM=false)=>{
      actors.face(b.model,...front,19.99,-5.15,s,0,0,.13,talkB);shadow(b);
      student(m,Infinity,s,.35,talkM);
    };
    const toMisha=(t,s)=>{
      together(s,false,true);camera(21.04,1.52,-5.98,20.02,1.17,-5.18);
    };
    const toBogdan=(t,s)=>{
      together(s,true);camera(20.19,1.4,-6.36,21.33,1.46,-5.45);
    };
    const reaction=helped?[
      voice(12,toMisha),voice(13,toBogdan),
      wait(5,(t,s)=>{
        together(s);
        camera(20.63,1.44,-6.99+.23*t,20.59,1.32,-5.21);
      }),
      voice(14,toBogdan),voice(15,toMisha)
    ]:[voice(16,toMisha)];
    sequence([voice(11,(t,s)=>{
      together(s);camera(20.74,1.65,-6.51,20.04,1.23,-5.19);
    }),...reaction,{
      ...wait(1.75,(t,s)=>{together(s);}),
      start(){
        story.mishaJoined5=helped;
        if(gameTime.get().minuteOfDay<480)gameTime.set(5,8,0);
      },
      sound:'assets/audio/school-bells/classic-start.mp3',volume:.39,once:true
    }],()=>{
      restore(19.54,-6.58,16.16,-6.67);go('seat5');studentTime=0;
    });
  }
  function settle(dt,s){
    studentTime+=dt;
    const path=[front,[21.34,-6.58],[16.16,-6.58],[16.16,-7.36]];
    if(studentTime<3.6){
      actors.walk(b.model,path,studentTime/3.6,s,[17,-7.36]);shadow(b);
    }else student(b,b.schedule.sitAt-b.schedule.enterAt+studentTime-3.6,s);
    for(let i=0;i<rest.length;i++){
      const a=rest[i],t=studentTime-1.15-i*1.49;
      if(t<0||a.state.phase!=='seated'||!a.root.visible)student(a,t,s+i);
    }
    if(story.step==='seat5')guide.render({step:'seat'},null,schoolSteps5.seat5);
  }
  function resume(){
    const step=story.step;
    sheet.reset();
    last=performance.now();
    for(const a of pupils){a.root.visible=false;a.state.phase='absent';shadow(a);}
    if(w.campusCrowd)for(const a of w.campusCrowd.actors)a.root.visible=false;
    irina.pauseDialogue({discard:true});sitIrina(0);
    door.setOpen(atLeast('enter5'),true);
    chairs=prepareChairs108(w,story,actors,interact,guide);
    if(atLeast('beckon5')){chairs.dispose();chairs=null;}
    if(atLeast('misha5'))atDesks(0);
    if(step==='reception5')greet();
    if(step==='door5')tryDoor();
    if(step==='lock5')unlock();
    if(step==='beckon5')callBack();
    if(step==='visitors5')visitors();
    if(step==='talk5')introduce();
    if(step==='seated5'||step==='seat5'){
      studentTime=60;settle(0,0);
      if(step==='seated5')seat();
    }
    sheet.refresh(in108());
  }
  function seat(){
    actors.sit();guide.hide();
    document.getElementById('storyObjective').hidden=true;
    go('seated5');
  }
  function update(){
    if(currentLocation!=='college1'||scene.busy)return;
    const now=performance.now(),dt=Math.min(.4,Math.max(0,(now-last)/1000)),s=now/1000;
    last=now;
    if(story.step==='follow5')lead(dt,s);
    else if(story.step==='enter5')enter(dt,s);
    else if(story.step==='chairs5'){
      if(chairs.progress(dt,s)){
        chairs.dispose();chairs=null;go('beckon5');callBack();
      }
      shadow(b);
    }else if(story.step==='back5'){
      actors.face(b.model,...back,C.position.x,C.position.z,s);shadow(b);
      if(near(back,1.92)){go('visitors5');visitors();return;}
      guide.render({step:'back5',route:route('Богдан',[[C.position.x,-6.58],back])},null,schoolSteps5.back5);
    }else if(story.step==='misha5')approach(dt,s);
    else if(atLeast('seat5'))settle(dt,s);
  }
  function target(){
    if(currentLocation!=='college1')return null;
    if(story.step==='chairs5'&&in108())return chairs.target();
    if(story.step==='seat5'&&in108()&&near([16.665,-7.945],1.55))
      return interact('sit108','Сесть','Место рядом с Богданом');
    return null;
  }
  function handle(t){
    if(t.action==='lower108'&&story.step==='chairs5'){chairs.take(t.chairId);return true;}
    if(t.action==='sit108'&&story.step==='seat5'){seat();return true;}
    if(t.action==='exitCollege1'){
      showNotice(schoolSteps5[story.step],1800);return true;
    }
    return false;
  }
  function dispose(){
    lock?.dispose();chairs?.dispose();
    w.scene.remove(key);key.children.forEach(o=>o.geometry.dispose());gold.dispose();tag.dispose();
    door.setOpen(originalOpen,true);
    for(const a of pupils){a.root.visible=false;shadow(a);}
    w.irina.root.visible=w.irina.shadow.visible=false;
  }
  return {resume,update,target,handle,dispose,suspend(){lock?.blur();last=performance.now();}};
}
