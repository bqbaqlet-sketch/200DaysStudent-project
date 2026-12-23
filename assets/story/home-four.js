// The bedroom uses world coordinates. The apartment's floor plan is scaled in X and Z.
function createFourthEvening({story,scene,actors,layer,guide,go,phone,heading}){
  const {sequence,wait,ask,blackout}=scene,voice=continuationVoice,ease=characterEase;
  const stages=['return4','hall4','unpack4','casual4','bath4','call4','bedroom4','help4','reply4','fold4','news4','sleep4'];
  const active=()=>stages.includes(story.step);
  let fare,clothes,game;
  const advance=minute=>{
    if(gameTime.get().minuteOfDay>=minute)return;
    clockElapsedMs=(4320+minute)*REAL_MS_PER_GAME_MINUTE;
    clockFrame=null;publishGameClock();applyGameLighting(activeWorld);
  };
  function homeRoute(){
    const where=currentLocation;
    let text=dayFourGoals.return4,route;
    if(busTransit.aboard)text='Дождись остановки у дома и выйди из автобуса.';
    else if(where==='college'&&gameCash.balance<BUS_ROUTE.fare){
      if(!fare?.parent){
        fare=gameMoney.nearestDrop(activeWorld);
        for(const [x,z] of [[3.2,44.48],[8,44.48],[45.2,44.48],[63,50]]){
          if(fare)break;
          fare=gameMoney.dropFrom(activeWorld,'college',{id:'return-day-four',root:{position:{x,z}},heading:0})?.root;
        }
      }
      if(fare){
        text='Нужно 100 ТИККов на автобус. Подбери купюру.';
        route={name:'Купюра',path:[[fare.position.x,fare.position.z]],height:.12};
      }
    }else if(where==='home'||where==='entrance4')text='Возвращайся в квартиру 33, подъезд 4.';
    heading.textContent='ПОСЛЕ ЗАНЯТИЙ';
    guide.render({step:'return',route},null,text);
  }
  function mother(){
    const mom=activeWorld.mom;
    for(const p of Object.values(mom.props||{}))if(p?.isObject3D)p.visible=false;
    return mom.model;
  }
  function hall(){
    const mom=mother();
    const here=()=>{C.position.set(.01,1.63,3.29);feetY=0;actors.lookAtHead(mom);pitch-=.095;};
    sequence([
      wait(2.14,(t,s)=>{actors.walk(mom,[[-1.63,-1.64],[0,-.7],[0,1.86]],t,s,[.01,3.29]);here();}),
      voice(41,(t,s)=>{actors.face(mom,0,1.86,.01,3.29,s,0,0,0,true);here();}),
      wait(3.25,(t,s)=>{actors.walk(mom,[[0,1.86],[.9,1.46],[2.27,1.33],[3.77,1.09]],t,s,[3.77,0]);here();}),
      wait(.56,t=>blackout(ease(t))),
      {...wait(.68,t=>blackout(1-ease(t))),start(){
        advance(1088);activeWorld.updateCharacters(null,true);
        C.position.set(0,1.7,2.77);actors.lookAt(0,1.38,-2.2);
      }}],()=>go(playerInventory.backpackEquipped?'unpack4':'casual4'));
  }
  function table(){
    if(clothes)return clothes;
    const group=new THREE.Group(),scale=activeWorld.scene.scale;
    group.name='folding-clothes';group.scale.set(1/scale.x,1,1/scale.z);activeWorld.scene.add(group);
    const shirt=new THREE.Group();group.add(shirt);shirt.name='shirt-in-hands';
    const bed=activeWorld.scene.userData.laundryBed;
    const base=new THREE.Vector3(bed.left+.324,bed.top+.013,bed.foot-.392);
    function cloth(parent,x,y,z,w,h,d,color){
      const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d,4,2,4),new THREE.MeshStandardMaterial({color,roughness:.96}));
      const p=mesh.geometry.attributes.position;
      for(let i=0;i<p.count;i++){
        const u=p.getX(i),v=p.getZ(i);
        p.setY(i,p.getY(i)+.002*Math.sin(33*u+v*13)+.002*Math.sin(v*30));
        if(Math.abs(u)>.48*w&&Math.abs(v)>.48*d){p.setX(i,u*.93);p.setZ(i,v*.93);}
      }
      mesh.geometry.computeVertexNormals();mesh.position.set(x,y,z);parent.add(mesh);return mesh;
    }
    const body=cloth(shirt,0,0,-.096,.278,.021,.218,0x60989d);
    const hem=new THREE.Group();hem.position.set(0,.019,.012);shirt.add(hem);
    cloth(hem,0,-.019,.104,.278,.020,.21,0x60989d);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(.048,.007,8,20,Math.PI),
      new THREE.MeshStandardMaterial({color:0xd1e1db}));
    collar.position.set(0,.013,-.185);collar.rotation.x=Math.PI/2;shirt.add(collar);
    const sleeves=[-1,1].map(side=>{
      const hinge=new THREE.Group();hinge.position.set(side*.135,.009,-.092);shirt.add(hinge);
      cloth(hinge,side*.058,0,0,.121,.021,.152,0x599196);return hinge;
    });
    const shade=new THREE.Mesh(new THREE.PlaneGeometry(.314,.447),
      new THREE.MeshBasicMaterial({color:0x192d2c,transparent:true,opacity:.19,depthWrite:false}));
    shade.rotation.x=-Math.PI/2;shade.position.copy(base);shade.position.y=bed.top+.002;group.add(shade);
    for(let i=0;i<3;i++){
      const piece=cloth(group,bed.left+.91,bed.top+.019+i*.036,bed.foot-.36,.343,.038,.263,[0xc7795f,0xe5b76d,0x455f8a][i]);
      piece.name='laundry-stack-'+i;piece.rotation.y=(i-1)*.06;
    }
    return clothes={group,body,shirt,sleeves,base,bed,shade,collar,hem};
  }
  function foldPose(t,s,look=0){
    const {shirt,sleeves,hem,bed,base,shade,collar}=table(),mom=mother(),wardrobe=activeWorld.wardrobe;
    const V=THREE.Vector3,mix=THREE.MathUtils.lerp;
    const phase=(a,b)=>ease(THREE.MathUtils.clamp((t-a)/(b-a),0,1));
    const fold=phase(.254,.345),lift=phase(.364,.448),rise=phase(.434,.554);
    const walk=phase(.55,.857),reach=phase(.858,.95),free=phase(.95,1);
    const seated=1-rise;
    const x=mix(bed.left+.071,bed.left-.34,rise)+.224*walk;
    const z=bed.foot-.852+.305*rise+3.754*walk;
    const turn=-2.18*look-1.12*seated;
    actors.face(mom,x,z,x+Math.sin(turn),z+Math.cos(turn),s);
    wardrobe.openSide=t>.74?1:null;
    wardrobe.leaves[0].progress=0;
    wardrobe.leaves[1].progress=phase(.74,.868);
    wardrobe.update(0);
    const folds=[phase(.038,.139),phase(.133,.235)];
    hem.rotation.x=-Math.PI*fold;
    collar.visible=fold<.87;
    sleeves.forEach((sleeve,i)=>{
      sleeve.rotation.z=(i?1:-1)*3.06*folds[i];
    });
    // Contact on the bed, then a two-handed lift, then contact on the centre shelf.
    const carried=new V(x+.132*seated,.974+.158*rise,z+.335);
    shirt.position.copy(base).lerp(carried,lift).lerp(new V(3.57,1.128,-.804),reach);
    shirt.position.z+=.096*lift;
    shade.visible=lift<.8;shade.scale.y=1-.48*fold;shade.position.z=base.z-.1*fold;shade.material.opacity=.19*(1-lift);
    const targets=[-1,1].map((side,i)=>{
      const p=folds[i],curl=Math.sin(p*Math.PI);
      const offset=new V(side*(.214-.171*p),.029+.016*p+.105*curl,-.093);
      offset.lerp(new V(side*.098,.03+.153*Math.sin(fold*Math.PI)+.035*fold,.012+.145*Math.cos(fold*Math.PI)),phase(.224,.255));
      offset.lerp(new V(side*.122,.008,-.096),phase(.34,.405));
      const local=mom.root.worldToLocal(offset.add(shirt.position));
      const forward=new V(-side*.36,-.28+.26*lift,1).normalize().applyAxisAngle(new V(0,1,0),1.52*seated);
      local.addScaledVector(forward,-.074);
      const up=new V(0,1-2*lift,side*.94*Math.sin(Math.PI*lift));
      const rotation=aimPalm(handPalmFrame(side,-.524),forward,up);
      return {...local,rotation,flex:0,weight:1-free};
    });
    const steps=phase(.537,.61)*(1-phase(.81,.874));
    // Turn toward the work surface before leaning. Keep the knees facing off the bed.
    const spine=mom.names.body.rotation,order=spine.order;
    spine.order='YXZ';
    mom.pose({time:s,sitting:seated,height:mix(.792,mom.standingHeight,rise),
      torsoTurn:1.52*seated,lean:.052+.78*(1-lift)+.24*Math.sin(rise*Math.PI)+.18*reach*(1-free),
      headPitch:.49*seated+.14*rise-.125*look,handTargets:targets,walking:steps+.31*Math.sin(look*Math.PI),gait:walk*3.26+look,look:.09*look+.035*seated});
    spine.reorder(order);
    if(seated>0){
      const feet=[-1,1].map(side=>[side*.10,.089+(.235+side*.009)*seated,.015+(.354+side*.023)*seated]);
      applyApartmentMomFeet(mom,mom.root,feet,turn);
    }
    activeWorld.mom.eyes?.sample(s);
    return mom;
  }
  function laundryShot(t,s){
    foldPose(t,s);
    if(t<.148){
      C.position.set(2.12+.22*t,1.48,-4.19);actors.lookAt(3.75,1.024,-5.411);
    }else if(t<.402){
      C.position.set(3.21,1.42,-4.94);actors.lookAt(3.811,.778,-5.208);
    }else if(t<.787){
      C.position.set(1.78,1.44,-3.072);
      const k=ease((t-.546)/.311);
      actors.lookAt(3.42,1.062+.19*k,-5.24+3.77*k);
    }else{
      C.position.set(2.05,1.54,-2.82);actors.lookAt(3.48,1.20,-1.29);
    }
  }
  function call(){
    sequence([voice(42,()=>foldPose(.01,0))],()=>go('bedroom4'));
  }
  function bedroom(){
    sequence([
      wait(10.64,laundryShot),
      wait(.93,(t,s)=>{foldPose(1,s,ease(t));C.position.set(2.05,1.54,-2.82);actors.lookAt(3.48,1.20,-1.29);}),
      voice(43,(t,s)=>{const m=foldPose(1,s,1);C.position.set(2.26,1.54,-2.46);actors.lookAtHead(m);pitch-=.128;})
    ],()=>ask('Поможешь маме сложить одежду?',[[true,'Да, я закончу'],[false,'Отказаться']],yes=>{
      story.choices={...story.choices,momClothes:{day:4,answer:yes?'help':'refuse',effect:yes?'positive':'negative'}};
      go('reply4');reply();
    }));
  }
  function reply(){
    const yes=story.choices.momClothes.answer==='help';
    const tasks=[voice(yes?44:45,(t,s)=>{
      const m=foldPose(1,s,1);C.position.set(2.26,1.54,-2.46);actors.lookAtHead(m);pitch-=.128;
    })];
    if(yes)tasks.push({...wait(3.5,(t,s)=>{
      actors.walk(mother(),[[3.44,-1.59],[2.75,-2.34],[0,-2.31],[0,1.56]],t,s,[3,1.42]);
      C.position.set(2.86,1.56,-3.16);actors.lookAt(1.08,1.39,-2.29);
    }),start(){
      if(!story.paid4){story.paid4=true;gameCash.credit(1000,'fold-clothes');}
    }});
    else tasks.push(wait(.48,t=>blackout(ease(t))),{...wait(9.8,(t,s)=>{
      laundryShot(t,s);blackout(1-ease(t*9));
    }),start(){
      const {group,shirt,collar}=table();
      const stack=group.getObjectByName('laundry-stack-2');
      stack.position.set(3.57,1.134,-.804);stack.material.color.setHex(0x60989d);
      shirt.traverse(part=>{if(part.isMesh&&part!==collar)part.material.color.setHex(0x455f8a);});
    }});
    tasks.push(wait(.53,t=>blackout(ease(t))));
    sequence(tasks,()=>{
      C.position.set(2.38,1.7,-2.52);feetY=0;actors.lookAt(3.37,.86,-3.76);
      if(yes){go('fold4');foldGame();}
      else finish();
    });
  }
  function foldGame(){
    advance(1111);
    activeWorld.updateCharacters(null,true);
    const items=[['Футболка','#da8469','Верхняя полка'],['Свитер','#e6b864','Средняя полка'],['Толстовка','#527ca3','Нижняя полка']];
    const actions=['Загни левый рукав','Загни правый рукав','Подогни низ','Убери в шифонер'];
    const panel=game=document.createElement('div');panel.className='foldGame';layer.append(panel);
    story.folds4??=0;
    if(story.folds4>=12){panel.remove();game=null;finish();return;}
    let complete=false;
    const part=()=>story.folds4%4,number=()=>Math.floor(story.folds4/4);
    function move(k){
      if(complete||game!==panel)return;
      const good=part()===3?k===3+number():part()===k;
      if(!good){panel.querySelector('p').textContent=part()===3?'Нужна другая полка. '+items[number()][2]+'.':actions[part()];return;}
      story.folds4++;
      if(story.folds4===12){complete=true;panel.hidden=true;return;}
      render();playerNeeds.save();
    }
    function render(){
      const i=number(),step=part(),[name,color,shelf]=items[i];
      if(!step){
        panel.innerHTML='<section><header><span>ШИФОНЕР &nbsp; / &nbsp; '+(i+1)+' ИЗ 3</span><b>+1 000 ТИККов</b></header><h2>'+name+'</h2><p></p>'+
         '<div class="foldLayout"><div class="foldShirt"><div class="collar"></div><button class="arm left" aria-label="Левый рукав"></button><button class="arm right" aria-label="Правый рукав"></button><button class="hem" aria-label="Низ"></button></div>'+
         '<div class="shelves">'+items.map(([n,c,title],j)=>'<button style="--cloth:'+c+'" aria-label="'+title+'"><i></i>'+title+'</button>').join('')+'</div></div></section>';
        panel.style.setProperty('--cloth',color);
        panel.dataset.item=String(i);
        panel.querySelectorAll('button').forEach((b,k)=>{b.onclick=()=>move(k);});
      }
      panel.dataset.fold=String(step);
      panel.querySelector('p').textContent=actions[step]+(step===3?' · '+shelf:'');
      panel.querySelectorAll('button').forEach((b,k)=>{
        b.classList.toggle('ready',step<3&&step===k);
        b.disabled=step===3?k<3:k>=3;
      });
    }
    sequence([{duration:Infinity,start:render,key(e){
      if(!e.repeat&&/^Digit[123]$/.test(e.code))move(Number(e.code.at(-1))-1+(part()===3?3:0));
    },completed:()=>complete}],()=>{panel.remove();game=null;finish();});
  }
  function finish(){
    clear();advance(1200);
    activeWorld.wardrobe.openSide=null;activeWorld.wardrobe.update(.78);
    activeWorld.updateCharacters(null,true);
    C.position.set(2.38,1.7,-2.52);feetY=0;actors.lookAt(.12,1.55,-2.29);
    sequence([wait(.69,t=>blackout(1-ease(t)))],()=>{phone.news();go('news4');});
  }
  function start(){
    if(story.step==='hall4')hall();
    if(story.step==='call4')call();
    if(story.step==='help4')bedroom();
    if(story.step==='reply4')reply();
    if(story.step==='fold4')foldGame();
    if(story.step==='news4')phone.news();
  }
  function update(){
    const where=currentLocation;
    if(story.step==='return4'){
      if(where!=='apartment')return homeRoute();
      go('hall4');return hall();
    }
    if(story.step==='unpack4'&&!playerInventory.backpackEquipped)go('casual4');
    if(story.step==='casual4'&&playerClothing.equipped==='casual'&&!inventoryUI.opened)go('bath4');
    if(story.step==='bedroom4'){
      if(C.position.x>1.56&&C.position.z<-1.29&&C.position.z>-4.88){
        go('help4');return bedroom();
      }
      foldPose(.026,performance.now()/1000);
    }
    if(story.step==='news4'&&story.newsDone4&&!gamePhone.opened&&!inventoryUI.opened){
      advance(1320);go('sleep4');
    }
    const step=story.step;
    const pointer=({unpack4:'unpack',casual4:'casual',bath4:'shower',sleep4:'sleep'})[step]||step;
    const route=step==='bedroom4'?{name:'Спальня',path:[[-2.55,2.05],[0,2.05],[0,-2.25],[2.57,-2.26]],height:1.4}:null;
    heading.textContent='ДОМА  ·  4 СЕНТЯБРЯ';
    guide.render({step:pointer,route},null,dayFourGoals[step]);
  }
  function handle({action,outfit}){
    if(action==='exitApartment'||action==='equipBackpack'||action==='outfit'&&outfit!=='casual'||
       action==='diningSit'||action==='sleepOnSofa'&&story.step!=='sleep4'){
      showNotice(dayFourGoals[story.step],2400);return true;
    }
    return false;
  }
  function clear(){
    game?.remove();game=null;
    if(!clothes)return;
    clothes.group.parent?.remove(clothes.group);
    clothes.group.traverse(o=>{o.geometry?.dispose();o.material?.dispose();});
    clothes=null;
  }
  return {start,update,handle,dispose:clear,get active(){return active();},
    showered(){
      if(story.step==='bath4'){go('call4');call();}
    },
    clockLimit(){
      if(busTransit.aboard)return Infinity;
      const i=stages.indexOf(story.step);
      return (4320+(i<2?1080:i<10?1189:1439))*REAL_MS_PER_GAME_MINUTE;
    }};
}
