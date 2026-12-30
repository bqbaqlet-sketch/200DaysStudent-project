// Pharmacy on the same continuous street surface as the neighbouring shops.
function buildPharmacy5({scene,box,mat,label,walkSurfaces}){
  const pine=mat(0x155b58),foam=mat(0x91cab8),cream=mat(0xdfdbcc),oak=mat(0xc89462);
  const dark=mat(0x234144),tiles=mat(0xaabbb6);
  const gloss=new THREE.MeshBasicMaterial({color:0xfff8e6});
  const colors=[foam,mat(0xf9b767),mat(0x508aaf),mat(0xdb7878),mat(0x83b36b),pine];
  walkSurfaces.push([71.86,-24.44,80.04,-14.54,.128]);
  box(71.86,.121,-24.44,80.04,.126,-14.62,tiles);
  for(let i=0;i<10;i++)box(71.86,.126,-24.42+i,80.04,.128,-24.41+i,cream);
  for(let i=0;i<9;i++)box(71.96+i,.126,-24.4,71.97+i,.128,-14.62,cream);
  box(71.86,.128,-24.43,80.04,3.14,-24.35,pine);
  box(71.86,3.15,-24.44,80.04,3.22,-14.8,cream);
  for(const x of [73.25,75.95,78.65])for(const z of [-22.5,-19.4,-16.3]){
    box(x-.71,3.102,z-.175,x+.71,3.15,z+.175,foam);
    box(x-.67,3.09,z-.14,x+.67,3.11,z+.14,gloss);
  }
  for(let i=0;i<19;i++)box(74.75+i*.13,.14,-24.35,74.82+i*.13,3.13,-24.31,oak);
  box(74.7,2.29,-24.29,77.18,2.98,-24.24,pine);
  label('АПТЕКА',75.95,2.64,-24.22,1.76,.43,'#155b58','#fff7df');
  function rack(x,z,side,category,seed){
    const ledge=(x1,y1,z1,x2,y2,z2,m,solid=false)=>{
      if(!side)box(x+x1,y1,z+z1,x+x2,y2,z+z2,m,solid);
      else box(x+Math.min(side*z1,side*z2),y1,z+x1,x+Math.max(side*z1,side*z2),y2,z+x2,m,solid);
    };
    ledge(-1.18,.13,0,1.18,2.47,.09,foam);
    ledge(-1.18,.13,.01,1.18,.65,.47,pine,true);
    ledge(-1.18,2.12,.04,1.18,2.44,.46,pine);
    label(category,x+side*.47,2.28,z+(side?0:.47),1.87,.255,'#155b58','#fff7df',side*Math.PI/2);
    for(const a of [-1.18,1.13])ledge(a,.64,.04,a+.05,2.16,.45,cream);
    for(let i=0;i<4;i++){
      const h=.65+i*.37;
      ledge(-1.15,h,0,1.15,h+.047,.46,cream);
      for(let j=0;j<13;j++){
        if((seed+7*i+j)%16===2)continue;
        const a=-1.09+j*.168,k=(i+seed+Math.floor(j/3))%6;
        const b=h+.218+.031*(k%4);
        ledge(a,h+.047,.21,a+.147,b,.397,cream);
        ledge(a,h+.083,.397,a+.147,h+.141,.401,colors[k]);
        ledge(a+.019,b-.04,.397,a+.084,b-.026,.403,dark);
      }
    }
  }
  rack(73.44,-24.34,0,'УХОД',1);rack(78.46,-24.34,0,'ГИГИЕНА',3);
  rack(71.88,-20.85,1,'ДЛЯ ДОМА',2);rack(71.88,-18.26,1,'ПЕРВАЯ ПОМОЩЬ',4);
  rack(80.02,-20.85,-1,'ТОВАРЫ В ДОРОГУ',5);rack(80.02,-18.26,-1,'ВОДА',6);
  box(73.69,.13,-21.94,78.21,1.09,-21.12,pine,true);
  box(73.63,1.09,-21.97,78.27,1.146,-21.07,cream);
  box(73.72,.22,-21.12,78.18,.28,-21.095,oak);
  box(75.84,.359,-21.1,76.06,.946,-21.07,gloss);
  box(75.65,.558,-21.1,76.25,.75,-21.07,gloss);
  box(74.49,1.14,-21.69,74.54,1.43,-21.56,dark);
  box(74.21,1.33,-21.62,74.84,1.71,-21.55,dark);
  label('КАССА',74.53,1.51,-21.542,.48,.16,'#234144','#c5ffdc');
  box(75.28,1.145,-21.41,75.45,1.23,-21.19,dark);
  for(let i=0;i<5;i++)box(77+i*.17,1.145,-21.54,77.132+i*.17,1.39,-21.39,colors[i]);
  const unpack=s=>Uint8Array.from(atob(s),c=>c.charCodeAt(0)).buffer;
  const packed=new THREE.InterleavedBuffer(new Float32Array(unpack(pharmacistAsset.vertices)),5);
  const geo=new THREE.BufferGeometry();
  geo.setAttribute('position',new THREE.InterleavedBufferAttribute(packed,3,0));
  geo.setAttribute('uv',new THREE.InterleavedBufferAttribute(packed,2,3));
  geo.setIndex(new THREE.BufferAttribute(new Uint16Array(unpack(pharmacistAsset.faces)),1));
  geo.computeVertexNormals();
  const image=document.createElement('img'),map=new THREE.Texture(image);
  image.onload=()=>{map.needsUpdate=true;};image.src=pharmacistAsset.skin;
  const pharmacist=new THREE.Mesh(geo,new THREE.MeshLambertMaterial({map,side:THREE.DoubleSide}));
  pharmacist.name='pharmacist';pharmacist.position.set(75.95,.128,-22.17);scene.add(pharmacist);
  return function updatePharmacy(time,player){
    const dx=(player?.x??75.95)-75.95,dz=(player?.z??-10)+22.17;
    pharmacist.rotation.y=dz>0&&dz<4.7?THREE.MathUtils.clamp(Math.atan2(dx,dz),-.16,.16):0;
    pharmacist.scale.y=1+.002*Math.cos(time*.0027);
  };
}
function pharmacyCounter5(){
  return !busTransit.aboard&&currentLocation==='home'&&Math.abs(C.position.x-75.95)<2.51&&C.position.z>=-21.18&&C.position.z<-19.18;
}
const pharmacyStock5=[
  ['family','Тёплый лист',120,'Сюжетное лекарство'],
  ['tissues','Салфетки',25,'Карманная пачка'],
  ['water','Вода',110,'Бутылка без газа'],
  ['plaster','Пластыри',60,'Набор для рюкзака'],
  ['soap','Мыло',75,'Для ванной'],
  ['kit','Аптечка',240,'Дорожный набор']
];
function shopCounter5(ctx,done){
  const {scene,layer,story}=ctx,care=story?.care5??{};
  const day=gameTime.get().day;
  const panel=document.createElement('div');panel.className='shopPanel5';
  panel.innerHTML='<article><header><b>✚ &nbsp; Аптека</b><small></small><button type="button">Закрыть</button></header><main></main><footer>Выбери товар для покупки</footer></article>';
  const wallet=panel.querySelector('small'),message=panel.querySelector('footer'),grid=panel.querySelector('main');
  let close=false;
  panel.querySelector('button').onclick=()=>close=true;
  function draw(){
    wallet.textContent=gameCash.balance+' ТИКК';grid.replaceChildren();
    pharmacyStock5.forEach(([id,title,cost,note],i)=>{
      const special=id==='family',tag=special&&care.started&&!care.cured;
      const b=document.createElement('button');b.type='button';b.dataset.item=id;
      b.disabled=special&&(!tag||care.bought===day||care.given===day);
      const title5=tag?'[ДЛЯ МАМЫ]':note;
      b.innerHTML='<i></i><span><small>'+title5+'</small><b>'+title+'</b><strong>'+(b.disabled?(tag?'Куплено сегодня':'По заказу'):cost+' ТИКК')+'</strong></span>';
      b.onclick=()=>{
        if(close||b.disabled||!b.isConnected)return;
        if(!special&&!playerInventory.slots.includes(null)){message.textContent='Сначала освободи место в рюкзаке.';return;}
        if(ctx.reserve&&gameCash.balance-cost<ctx.reserve){message.textContent='Оставь деньги на дорогу.';return;}
        if(!gameCash.spend(cost,'pharmacy')){message.textContent='Недостаточно наличных.';return;}
        if(special)care.bought=day;
        else if(!playerInventory.collect(id==='water'?'food-water':'pharmacy-'+id)){
          gameCash.credit(cost,'pharmacy-refund');message.textContent='Товар не поместился.';return;
        }
        message.textContent=special?'Лекарство у тебя. Передай его маме сегодня.':'В инвентаре · '+title;
        draw();playerNeeds.save();
      };
      grid.append(b);
    });
  }
  layer.append(panel);draw();
  scene.sequence([{...scene.wait(Infinity),completed:()=>close,key(e){
    if(e.key==='Escape'||e.code==='KeyE')close=true;
    else if(!e.repeat&&/^[1-6]$/.test(e.key))grid.children[+e.key-1].click();
  }}],()=>{panel.remove();done();});
  return panel;
}
