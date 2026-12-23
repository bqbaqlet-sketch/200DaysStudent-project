// The school bell and Polina's exit overlap the first six seconds of recess.
function createClassRecess(layer,scene,actors,classmates){
  const route=[[23.6,-3.16],[21.61,-3.16],[21.61,-5.34],[22.16,-6.42]];
  const {wait}=scene;
  const bubble=document.createElement('div');
  bubble.className='recessTalk';bubble.hidden=true;layer.append(bubble);
  let room=null,director=null,seats=[];
  function start(){
    seats=classmates().map(a=>{
      const pose=a.sequence.sample(a.schedule.duration,a.seated);
      a.root.visible=true;
      a.root.position.set(pose.x,0,pose.z);
      a.root.rotation.y=pose.yaw;
      a.chair.position.x=pose.chairPosition;
      return pose;
    });
    room=new Audio('assets/story/evening/recess.mp3');
    room.loop=true;
    room.volume=0;
    room.play().catch(()=>{});
  }
  function chatter(s,strength=1){
    if(room){
      room.volume=.65*characterEase(s/.9)*strength*(gameAudio?.debug.volumes.sfx??1);
      if(room.paused&&strength>0)room.play().catch(()=>{});
    }
    classmates().forEach((a,i)=>{
      const side=i%2?1:-1;
      const wave=s*(3.3+i%4)+i*1.4,active=strength*(.62+.38*Math.sin(wave*.49));
      const arms=[null,null];
      arms[i%2]={x:side*(.21+.082*Math.cos(wave)),y:1+.09*Math.sin(wave),z:.32,
        weight:active*(i%3?.84:.16),flex:-.11};
      a.model.pose({...seats[i],time:s+i*.43,sitting:.999,
        lean:.063+.048*active*Math.sin(wave),torsoTurn:side*.47*strength,
        look:side*(.46+.21*Math.cos(wave*.63))*strength,headPitch:.08*Math.sin(wave)*strength,handTargets:arms});
    });
    const words=s<.52?'':s<2.7?'Эй, верни пенал!':s<4.8?'Да у тебя под тетрадкой!':
      s<6.72?'А кто мне на парте нарисовал?!':s<8.85?'Сам же рисовал на первой паре!':'';
    bubble.hidden=!words;
    if(bubble.textContent!==words)bubble.textContent=words;
  }
  function wide(t){
    C.position.set(21.8,1.86,-6.6-.43*t);
    actors.lookAt(16.57,1.19,-7.52);
  }
  function noisy(task,offset){
    return {...task,animate(t,s){
      task.animate(t,s);
      chatter(offset+s);
      if(!offset||t>.6)wide(t);
    }};
  }
  function announcement(done,replay=false){
    director=activeWorld.director110;
    director.carry(false);
    director.shadow.visible=false;
    const model=director.model;
    function follow(x,z){
      C.position.set(x,1.52,z);
      actors.lookAtHead(model);
      pitch-=.085;
    }
    scene.sequence([
      ...(replay?[noisy(wait(6.73,wide),0)]:[]),
      wait(4.56,(t,s)=>{
        chatter(6.73+s,1-characterEase((s-2.94)/1.62));
        actors.walk(model,route,t,s,[16.7,-7.6]);
        if(s<.86)wide(1);
        else if(t<.6)follow(19.62,-3.65);
        else follow(19.46,-6.53);
      }),
      {...eveningVoice(1,(t,s)=>{
        actors.face(model,22.16,-6.42,16.7,-7.6+.81*Math.sin(.88*s),s,0,0,.02,true);
        if(s>8.06&&s<10.54){
          wide(.56);
          chatter(20+s,Math.sin((s-8.06)*Math.PI/2.48)*.61);
        }else follow(20.21+.15*t,-6.99);
      }),start(){chatter(19,0);room.pause();room=null;}},
      wait(4.42,(t,s)=>{
        actors.walk(model,route.slice().reverse(),t,s,[24.4,-3.16]);
        follow(19.2,-6.16);
        if(t===1)model.root.visible=false;
      })
    ],()=>{director.shadow.visible=true;director=null;done();});
  }
  return {start,noisy,announcement,chatter,stop(){room?.pause();room=null;bubble.hidden=true;},suspend(){room?.pause();},dispose(){
    room?.pause();bubble.remove();if(director)director.shadow.visible=true;
  }};
}
