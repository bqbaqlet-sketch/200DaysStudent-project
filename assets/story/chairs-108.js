// All 12 double desks have two movable chairs, including the six spare seats.
function prepareChairs108(w,story,actors,interact,guide){
  const friend=w.bogdan108,anchor=friend.root.parent;
  const chairs=anchor.children.filter(c=>c.userData.desk108).map((obj,id)=>{
    const {x,z,side,home}=obj.userData.desk108;
    const spot=anchor.localToWorld(new THREE.Vector3(x,0,z+side*.285));
    return {obj,id,x,home,spot,aisle:[spot.x-1.04,spot.z]};
  });
  const total=chairs.length;
  const ledger=story.chairs5??={egor:[],bogdan:[]};
  const done=new Set([...ledger.egor,...ledger.bogdan]);
  const mix=THREE.MathUtils.lerp,clamp=x=>Math.min(1,Math.max(0,x)),ease=x=>characterEase(clamp(x));
  const distance=c=>Math.hypot(C.position.x-c.spot.x,C.position.z-c.spot.z);
  const busy=c=>done.has(c.id)||c===mine?.chair||c===his?.chair;
  const bar=document.createElement('div');bar.id='pairProgress';bar.innerHTML='<i></i>';
  bar.setAttribute('role','progressbar');bar.setAttribute('aria-label','Стулья на полу');
  bar.setAttribute('aria-valuemax',total);
  let mine=null,his=null,at=story.helperSpot5??[21.53,-6.58],turn=0;
  function pose(c,t){
    // Lift clear of the top, pull back into the aisle, turn about the seat and lower.
    const lift=ease(t/.24),pull=ease((t-.11)/.32),flip=ease((t-.33)/.38),land=ease((t-.64)/.36);
    const angle=(1-flip)*Math.PI,center=.436;
    const height=.784+.18*lift-.528*land;
    c.obj.rotation.x=angle;
    c.obj.position.set(mix(mix(c.x-.135,c.x-.59,pull),c.home,land),
      height-center*Math.cos(angle),c.obj.userData.desk108.z+c.obj.userData.desk108.side*.285-center*Math.sin(angle));
    c.obj.updateWorldMatrix(true,true);
  }
  for(const c of chairs)pose(c,done.has(c.id)?1:0);
  function nearest(reachable){
    let best=Infinity,result;
    for(const c of chairs){
      if(busy(c))continue;
      const d=distance(c);
      if(reachable&&d>1.61)continue;
      const alignment=(-Math.sin(yaw)*(c.spot.x-C.position.x)-Math.cos(yaw)*(c.spot.z-C.position.z))/Math.max(.01,d);
      if(reachable&&alignment<.12)continue;
      const score=d+(reachable?.78:.22)*(1-alignment);
      if(score<best){best=score;result=c;}
    }
    return result;
  }
  function target(){
    if(mine||Math.abs(feetY)>.3)return null;
    const c=nearest(true);if(!c)return null;
    return {...interact('lower108','Снять стул','Поставить на пол'),id:'lower108-'+c.id,chairId:c.id};
  }
  function take(id){
    const chair=chairs[id];
    if(chair&&!mine&&!busy(chair)&&distance(chair)<1.7)mine={chair,t:0};
  }
  function place(job,who,dt){
    job.t=clamp(job.t+dt/(who==='egor'?.94:1.62));pose(job.chair,job.t);
    if(job.t<1)return false;
    done.add(job.chair.id);ledger[who].push(job.chair.id);
    if(who==='bogdan')story.helperSpot5=at;
    playerNeeds.save();return true;
  }
  function assign(){
    if(his||ledger.bogdan.length>=Math.ceil(total/2))return;
    // Work down the window row first. Reserve a chair only while carrying it.
    const options=chairs.filter(c=>!busy(c));
    const cost=c=>Math.abs(at[1]-c.aisle[1])+Math.abs(at[0]-c.aisle[0])*3+
      (c.spot.z>-6?4:0)+(distance(c)<1.45?8:0);
    options.sort((a,b)=>cost(a)-cost(b));
    const c=options[0];if(!c)return;
    const path=[at];
    const add=(x,z)=>{if(Math.hypot(x-path.at(-1)[0],z-path.at(-1)[1])>.01)path.push([x,z]);};
    if(Math.abs(c.aisle[0]-at[0])>.12){add(at[0],-6.58);add(c.aisle[0],-6.58);}
    add(...c.aisle);
    const duration=path.slice(1).reduce((t,[x,z],i)=>t+Math.hypot(x-path[i][0],z-path[i][1])/1.68,0);
    his={chair:c,path,duration,walk:0,t:0};
  }
  function progress(dt,s){
    if(mine&&place(mine,'egor',dt))mine=null;
    assign();
    if(his){
      const c=his.chair;
      if(his.walk<his.duration){
        his.walk+=dt;
        actors.walk(friend.model,his.path,clamp(his.walk/his.duration),s,[c.spot.x,c.spot.z]);
      }else{
        at=c.aisle;
        actors.face(friend.model,...at,c.spot.x,c.spot.z,s);
        const t=his.t,k=ease(t/.12)*ease((1-t)/.16),bend=ease((t-.57)/.36)*k;
        friend.model.pose({time:s,lean:.25*k+.28*bend,headPitch:.26*k,
          height:friend.model.standingHeight-.24*bend,sitting:.35*bend,
          handTargets:[-1,1].map(side=>({x:side*.176,y:1.14-.48*bend+.10*Math.sin(t*Math.PI),
            z:.61-.2*Math.sin(t*Math.PI),weight:k,flex:.26}))});
        if(place(his,'bogdan',dt))his=null;
      }
    }else{
      turn+=dt;
      actors.face(friend.model,...at,C.position.x,C.position.z,s,0,0,.04*Math.sin(turn));
    }
    if(done.size===total){bar.remove();return true;}
    const next=nearest(true)??nearest(false);
    const route=next?{name:'Стул',path:[[next.spot.x-.14,next.spot.z]],height:1.45}:null;
    guide.render({step:'chairs5',route},null,'Снимите стулья с парт · '+done.size+' / '+total+
      '  —  Егор '+ledger.egor.length+', Богдан '+ledger.bogdan.length);
    if(!bar.parentNode)document.getElementById('storyObjective').append(bar);
    bar.firstChild.style.transform='scaleX('+done.size/total+')';bar.setAttribute('aria-valuenow',done.size);
    return false;
  }
  return {progress,target,take,get at(){return at;},dispose(){
    bar.remove();
    for(const c of chairs)pose(c,1);
  }};
}
