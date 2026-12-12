function buildGroceryStore(home=null){
 const root=new THREE.Group(),direction=home?-1:1;
 const [originX,originZ]=home?[95.25,3.61]:[64,34.75];
 const X=x=>originX+direction*x,Z=z=>originZ+direction*z;
 const localX=x=>direction*(x-originX),localZ=z=>direction*(z-originZ);
 root.name=home?'home-grocery-store':'college-grocery-store';
 root.position.set(originX,0,originZ);root.rotation.y=home?Math.PI:0;
 (home?.scene??S).add(root);
 const floor=.14,width=13.25,depth=5.33,doorX=6.625,doorZ=5.36;
 const colliders=[],fixtures=[],batches=new Map(),dummy=new THREE.Object3D(),cube=new THREE.BoxGeometry(1,1,1);
 let seed=291126;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 const canvas=(w,h,draw)=>{const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;};
 const texture=c=>{const map=new THREE.CanvasTexture(c);map.anisotropy=4;return map;};
 const material=(color,options={})=>new THREE.MeshLambertMaterial({color:new THREE.Color(color).multiplyScalar(.65),emissive:new THREE.Color(color).multiplyScalar(.18),...options});
 const p={white:material(0xf1f0e8),tile:material(0xf2eee5),dark:material(0x282d2b),metal:material(0x87908c),
  black:material(0x171d1c),wood:material(0xc49b6c),green:material(0x254a39),frame:material(0x395653),
  trim:material(0xb4bdb8),counter:material(0x363c38),cream:material(0xe6dfca),roof:material(0x273b45),
  led:new THREE.MeshBasicMaterial({color:0xfff9e9}),orange:material(0xf1932b),red:material(0xb9472e),
  apple:material(0x99ab43),yellow:material(0xe4c348),brown:material(0xb59154)};
 p.white=new THREE.MeshBasicMaterial({color:0xe9e7dd});
 const glass=new THREE.MeshPhongMaterial({color:0xd4e8e8,transparent:true,opacity:.12,shininess:75,depthWrite:false,side:THREE.DoubleSide});
 function batch(geometry,mt,x,y,z,sx,sy,sz,rx=0,ry=0){
  dummy.position.set(x,y,z);dummy.scale.set(sx,sy,sz);dummy.rotation.set(rx,ry,0);dummy.updateMatrix();
  const key=geometry.uuid+mt.uuid;let entry=batches.get(key);if(!entry){entry={geometry,material:mt,matrices:[]};batches.set(key,entry);}entry.matrices.push(dummy.matrix.clone());
 }
 function box(x1,y1,z1,x2,y2,z2,mt){batch(cube,mt,(x1+x2)/2,(y1+y2)/2,(z1+z2)/2,x2-x1,y2-y1,z2-z1);}
 function solid(x1,z1,x2,z2,y1=floor,y2=2.5,label='grocery-fixture'){
  const bounds=[Math.min(X(x1),X(x2)),Math.min(Z(z1),Z(z2)),Math.max(X(x1),X(x2)),Math.max(Z(z1),Z(z2)),y1,y2];
  bounds.label=label;(home?.colliders??cols).push(bounds);colliders.push(bounds);
 }
 function sign(x,y,z,w,h,title,subtitle='',ry=0){
  const map=texture(canvas(1024,192,(g,cw,ch)=>{
   g.fillStyle='#262e2a';g.fillRect(0,0,cw,ch);g.fillStyle='#f4f1e7';g.textAlign='center';g.textBaseline='middle';
   g.font='600 '+(subtitle?72:82)+'px Arial';g.fillText(title,cw/2,subtitle?68:ch/2,cw-56);
   if(subtitle){g.font='36px Arial';g.fillStyle='#d1dccc';g.fillText(subtitle,cw/2,146,cw-48);}
  }));
  const panel=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({map}));panel.position.set(x,y,z);panel.rotation.y=ry;root.add(panel);
 }
 // The existing pavilion keeps its footprint, roof line and street entrance.
 box(0,0,0,width,floor,depth,p.trim);
 box(0,floor,0,width,3.52,.16,p.cream);solid(0,0,width,.16,floor,3.52,'grocery-back-wall');
 for(const x of [0,width-.16]){box(x,floor,.16,x+.16,3.52,depth,p.cream);solid(x,.16,x+.16,depth,floor,3.52,'grocery-side-wall');}
 box(.16,floor,.16,width-.16,3.42,.18,p.white);
 box(.16,floor,.18,.18,3.42,depth,p.white);box(width-.18,floor,.18,width-.16,3.42,depth,p.white);
 box(-.17,3.52,-.20,width+.17,4.18,depth+.17,p.roof);
 box(-.15,3.71,depth+.17,width+.15,4.06,depth+.23,p.frame);
 box(.12,2.73,depth-.10,width-.12,2.95,depth+.74,p.frame);
 box(.12,2.69,depth,width-.12,2.74,depth+.74,p.roof);
 for(const [x1,x2]of [[.16,5.40],[7.85,width-.16]]){
  box(x1,floor,depth-.08,x2,.46,depth+.04,p.cream);
  box(x1,2.66,depth-.08,x2,3.52,depth+.04,p.cream);
  solid(x1,depth-.08,x2,depth+.06,floor,3.52,'grocery-front-window');
  box(x1,.46,depth+.01,x2,2.65,depth+.035,glass);
  for(let x=x1;x<x2-.03;x+=1.75)box(x,.46,depth+.04,x+.055,2.66,depth+.09,p.trim);
  for(const y of [.46,2.61])box(x1,y,depth+.04,x2,y+.05,depth+.09,p.trim);
 }
 box(5.34,2.66,depth-.08,7.91,3.52,depth+.04,p.cream);
 box(5.30,.101,depth-.02,7.95,.14,depth+.35,p.trim);
 for(const x of [.18,width-.34])box(x,.35,depth+.04,x+.15,3.69,depth+.12,p.frame);
 sign(doorX,3.84,depth+.245,4.25,.52,'ПРОДУКТЫ','ОТКРЫТО КРУГЛОСУТОЧНО · 24/7');
 sign(8.65,1.85,depth+.11,1.0,.42,'24/7','БЕЗ ВЫХОДНЫХ');
 if(!home)collegeFlightObstacles.push([64,34.75,77.25,40.08,4.25]);
 const tileMap=texture(canvas(256,256,(g,w,h)=>{
  g.fillStyle='#f0ede5';g.fillRect(0,0,w,h);g.fillStyle='#e7e4dd';g.fillRect(1,1,126,126);g.fillRect(129,129,126,126);
  g.strokeStyle='#bdbdb6';g.lineWidth=1.3;for(const v of [0,128,256]){g.beginPath();g.moveTo(v,0);g.lineTo(v,h);g.moveTo(0,v);g.lineTo(w,v);g.stroke();}
 }));tileMap.wrapS=tileMap.wrapT=THREE.RepeatWrapping;tileMap.repeat.set(width/1.2,depth/1.2);
 const floorMesh=new THREE.Mesh(new THREE.PlaneGeometry(width-.32,depth-.16),new THREE.MeshBasicMaterial({map:tileMap,color:0xece9e1}));
 floorMesh.name='grocery-tile-floor';floorMesh.rotation.x=-Math.PI/2;floorMesh.position.set(width/2,floor+.001,depth/2);root.add(floorMesh);
 const footprint=[X(.16),Z(.16),X(width-.16),Z(depth+.08)];
 const bounds=home?[X(width-.16),Z(depth+.08),X(.16),Z(.16)]:footprint;
 (home?.stepSurfaces??collegeStepSurfaces).push([...bounds,floor,'tile']);
 box(.16,3.42,.16,width-.16,3.48,depth,p.white);
 // Ceiling tiles and warm-white LED tracks reproduce the bright reference.
 for(let x=.6;x<width;x+=.6)box(x-.006,3.411,.16,x+.006,3.422,depth,p.trim);
 for(let z=.65;z<depth;z+=.6)box(.16,3.411,z-.006,width-.16,3.422,z+.006,p.trim);
 for(const x of [2.1,6.6,11.1])for(const z of [1.2,3.8]){
  box(x-.48,3.392,z-.27,x+.48,3.412,z+.27,p.trim);box(x-.45,3.382,z-.24,x+.45,3.393,z+.24,p.led);
 }
 for(const x of [3,10.3]){const light=new THREE.PointLight(0xfff6df,.75,8.5,2);light.position.set(x,3.05,2.7);root.add(light);}
 for(const [x1,x2]of [[.18,3.45],[3.65,8.50],[8.70,13.07]]){
  box(x1,2.65,.17,x2,3.36,.21,p.dark);box(x1,2.56,.17,x2,2.68,.30,p.wood);
 }
 sign(1.82,2.98,.22,2.65,.40,'НАПИТКИ');sign(6.1,3.0,.22,4.20,.43,'БАКАЛЕЯ · СЛАДОСТИ');sign(10.85,2.99,.22,3.50,.43,'МОЛОЧНЫЕ ПРОДУКТЫ');
 sign(width-.17,2.95,2.9,3.3,.42,'ОВОЩИ И ФРУКТЫ','',-Math.PI/2);
 box(width-.31,2.58,1.4,width-.17,2.69,4.6,p.wood);
 const colors=['#d79b34','#416e87','#9d4737','#487d4b','#e0bf66','#e6dcc0','#c55b4a','#4a7771'];
 const words=['КРУПА','МОЛОКО','СОК','ЧАЙ','ПЕЧЕНЬЕ','МАКАРОНЫ','ХЛОПЬЯ','КОФЕ'];
 const packageMap=texture(canvas(1024,1024,(g)=>{
  for(let row=0;row<8;row++)for(let col=0;col<8;col++){
   const x=col*128,y=row*128,id=(row+col)%8;
   const gradient=g.createLinearGradient(x,y,x+128,y);gradient.addColorStop(0,colors[id]);gradient.addColorStop(.5,colors[(id+row)%8]);gradient.addColorStop(1,colors[id]);g.fillStyle=gradient;g.fillRect(x,y,128,128);
   g.fillStyle='#f5edd9';g.fillRect(x+8,y+19,112,35);g.fillRect(x+9,y+115,110,4);
   g.fillStyle='#293d32';g.font='bold 16px Arial';g.textAlign='center';g.fillText(words[id],x+64,y+43,104);
   g.fillStyle=['#d8b84c','#b6b275','#deab51','#9cb95d'][row%4];g.beginPath();g.ellipse(x+64,y+84,31,22,-.25,0,Math.PI*2);g.fill();
   g.strokeStyle='#fff4c5';g.lineWidth=3;g.beginPath();g.arc(x+64,y+82,23,.2,2.3);g.stroke();
  }
 }));
 const packMaterial=new THREE.MeshBasicMaterial({map:packageMap});
 const packageGeometries=Array.from({length:16},(_,i)=>{
  const geometry=new THREE.BoxGeometry(1,1,1),uv=geometry.attributes.uv,col=i%8,row=Math.floor(i/8)*3;
  for(let k=0;k<uv.count;k++)uv.setXY(k,(col+.015+uv.getX(k)*.97)/8,1-(row+.015+(1-uv.getY(k))*.97)/8);
  return geometry;
 });
 const cylinder=new THREE.CylinderGeometry(1,1,1,8),capMaterial=material(0xe0d6bc);
 function goods(x,y,z,id=0,bottle=false,turn=0){
  if(bottle){
   const mt=[p.green,p.orange,p.yellow,p.white][id%4];batch(cylinder,mt,x,y+.12,z,.055,.24,.055);
   batch(cylinder,mt,x,y+.275,z,.023,.07,.023);batch(cylinder,capMaterial,x,y+.316,z,.026,.016,.026);
   batch(packageGeometries[id%16],packMaterial,x,y+.13,z,.109,.14,.109,0,turn);
  }else batch(packageGeometries[id%16],packMaterial,x,y+.12,z,.13+(id%3)*.02,.24+(id%2)*.05,.12,0,turn);
 }
 function priceRail(x1,x2,y,z){
  box(x1,y,z,x2,y+.046,z+.015,p.white);
  for(let x=x1+.05;x<x2-.08;x+=.29)box(x,y+.012,z+.016,x+.055,y+.018,z+.018,p.metal);
 }
 function shelves(x1,x2,z1,z2,levels=5,twoSided=false){
  const height=levels===5?2.35:1.65;
  box(x1,floor,z1,x2,floor+.15,z2,p.black);box(x1,floor+.12,(z1+z2)/2-.025,x2,height,(z1+z2)/2+.025,p.dark);
  solid(x1,z1,x2,z2,floor,height,'grocery-shelf');
  for(const x of [x1,x2-.035])box(x,floor,z1,x+.035,height,z2,p.dark);
  for(let row=0;row<levels;row++){
   const y=floor+.20+row*(levels===5?.405:.345);box(x1,y-.028,z1,x2,y,z2,p.dark);priceRail(x1,x2,y,z2+.008);
   if(twoSided)priceRail(x1,x2,y,z1-.023);
   for(let x=x1+.10,i=0;x<x2-.06;x+=.18,i++){
    goods(x,y+.006,z2-.10,(i+row*3)%16,row%3===0);
    if(twoSided)goods(x,y+.006,z1+.10,(i+row*3+7)%16,row%3===0,Math.PI);
   }
  }
  fixtures.push({kind:'shelf',bounds:[x1,z1,x2,z2]});
 }
 shelves(3.70,8.48,.24,.82);
 shelves(5.25,8.20,2.03,2.76,4,true);shelves(8.30,9.60,2.03,2.76,4,true);
 // Left wall shelves face the aisle; packs remain actual 3D objects.
 box(.18,floor,1.25,.81,.30,4.67,p.black);solid(.18,1.25,.81,4.67,floor,2.4,'grocery-side-shelf');
 box(.18,.30,1.25,.23,2.40,4.67,p.dark);
 for(let row=0;row<5;row++){
  const y=.34+row*.40;box(.18,y-.03,1.25,.81,y,4.67,p.dark);
  for(let z=1.37,i=0;z<4.60;z+=.19,i++)goods(.67,y+.01,z,(row*4+i)%16,row===4,Math.PI/2);
  box(.81,y,1.25,.83,y+.05,4.67,p.white);
 }
 function refrigerators(x1,x2,z){
  const count=Math.round((x2-x1)/1.08),bay=(x2-x1)/count;
  box(x1,floor,z,x2,2.51,z+.08,p.dark);box(x1,floor,z,x2,.30,z+.83,p.dark);box(x1,2.47,z,x2,2.51,z+.83,p.dark);
  for(const x of [x1,x2-.04])box(x,floor,z,x+.04,2.51,z+.83,p.dark);
  solid(x1,z,x2,z+.83,floor,2.51,'grocery-refrigerator');
  for(let k=0;k<count;k++){
   const a=x1+k*bay,b=a+bay;
   box(a+.045,.34,z+.10,b-.045,2.43,z+.13,p.white);
   for(let row=0;row<5;row++){
    const y=.38+row*.38;box(a+.05,y-.025,z+.12,b-.05,y,z+.76,p.trim);
    for(let x=a+.14,i=0;x<b-.09;x+=.17,i++)goods(x,y+.008,z+.59,(row+i+k)%16,row%2===0);
    priceRail(a+.06,b-.06,y,z+.765);
   }
   box(a+.025,.29,z+.805,b-.025,2.46,z+.815,glass);
   for(const x of [a+.02,b-.05])box(x,.28,z+.82,x+.03,2.47,z+.855,p.trim);
   box(a+.055,.32,z+.80,a+.073,2.43,z+.81,p.led);
   box(b-.13,1.00,z+.86,b-.105,1.57,z+.89,p.trim);
   for(let y=.18;y<.30;y+=.025)box(a+.08,y,z+.84,b-.08,y+.009,z+.86,p.black);
  }
  fixtures.push({kind:'refrigerators',doors:count});
 }
 refrigerators(.32,3.43,.24);refrigerators(8.71,12.93,.24);
 const fruit=new THREE.SphereGeometry(1,8,6);
 for(let level=0;level<3;level++){
  const y=.42+level*.47;
  box(11.93,y-.15,1.45,12.99,y,4.73,p.dark);
  for(let z=1.46,bin=0;z<4.7;z+=.81,bin++){
   box(11.97,y, z,12.92,y+.12,z+.75,p.green);
   for(let a=0;a<4;a++)for(let b=0;b<3;b++){
    const mt=[p.orange,p.apple,p.red,p.yellow,p.brown][(level+bin)%5];
    batch(fruit,mt,12.09+a*.205,y+.16+random()*.035,z+.12+b*.21,.095,level===2?.072:.09,.09);
   }
  }
  box(11.92,y-.015,1.45,11.95,y+.044,4.73,p.white);
 }
 solid(11.93,1.45,12.99,4.73,floor,1.75,'grocery-produce');fixtures.push({kind:'produce',levels:3});
 // The cash register has no shopping interaction in this version.
 box(1.25,floor,3.12,4.13,1.055,3.88,p.dark);box(1.21,1.055,3.08,4.17,1.10,3.92,p.counter);
 solid(1.21,3.08,4.17,3.92,floor,1.1,'grocery-checkout');
 box(1.30,.31,3.91,4.04,.37,3.94,p.wood);box(1.30,.83,3.91,4.04,.89,3.94,p.wood);
 for(let row=0;row<2;row++)for(let x=1.4,i=0;x<3.9;x+=.19,i++)goods(x,.37+row*.28,3.99,i+row*6);
 box(1.66,1.1,3.21,2.47,1.116,3.78,p.black);
 box(2.88,1.1,3.35,3.38,1.14,3.73,p.trim);box(3.09,1.14,3.48,3.16,1.43,3.55,p.black);
 batch(cube,p.black,3.12,1.48,3.52,.51,.36,.045,.10,0);
 box(3.65,1.1,3.46,3.82,1.17,3.70,p.black);
 sign(3.12,1.48,3.55,.43,.26,'КАССА');
 box(9.85,floor,4.00,11.24,.91,4.78,p.white);box(9.81,.91,3.96,11.28,.98,4.82,p.trim);
 box(9.87,.981,4.02,11.22,.99,4.76,glass);solid(9.81,3.96,11.28,4.82,floor,.99,'grocery-freezer');
 sign(10.53,.60,4.791,1.0,.24,'МОРОЖЕНОЕ');
 const leaves=[];
 for(const side of [-1,1]){
  const leaf=new THREE.Group(),center=doorX+side*.6125;leaf.position.set(center,0,doorZ);root.add(leaf);
  const add=(x,y,z,w,h,d,mt)=>{const mesh=new THREE.Mesh(cube,mt);mesh.position.set(x,y,z);mesh.scale.set(w,h,d);leaf.add(mesh);};
  add(0,1.40,0,1.18,2.50,.025,glass);
  for(const x of [-.6025,.6025])add(x,1.40,.025,.035,2.52,.055,p.trim);
  for(const y of [.16,2.65])add(0,y,.025,1.24,.035,.055,p.trim);
  add(-side*.45,1.17,.075,.025,.33,.035,p.trim);leaves.push({root:leaf,side,center});
 }
 for(const {geometry,material,matrices}of batches.values()){
  const mesh=new THREE.InstancedMesh(geometry,material,matrices.length);matrices.forEach((m,i)=>mesh.setMatrixAt(i,m));mesh.frustumCulled=false;root.add(mesh);
 }
 let openness=0;
 const store={root,floor,colliders,fixtures,leaves,alwaysOpen:true,bounds,localX,localZ,
  checkout:{id:'grocery',title:'Продукты · 24/7',slot:1,counter:[X(2.65),1.08,Z(3.92)],yaw:root.rotation.y},openingHours:'24/7',
  get openness(){return openness;},
  inside:(x,z)=>x>bounds[0]&&x<bounds[2]&&z>bounds[1]&&z<bounds[3],
  updateDoors(player,dt){
   const closeToDoor=Math.abs(player.x-X(doorX))<2.65&&Math.abs(player.z-Z(doorZ))<3.05&&Math.abs((player.feet||0)-floor)<.4;
   const target=closeToDoor?1:0;
   openness=dt===null?target:THREE.MathUtils.clamp(openness+Math.sign(target-openness)*dt/.60,0,1);
   for(const leaf of leaves)leaf.root.position.x=leaf.center+leaf.side*1.27*openness;
  },
  doorHit(x,z,feet){
   if(feet>2.65||feet+1.65<floor||Math.abs(z-Z(doorZ))>.385)return false;
   return leaves.some(leaf=>Math.abs(x-X(leaf.root.position.x))<.965);
  }
 };
 root.userData={kind:'grocery-store',openingHours:'24/7',purchases:true,reference:'интерьер.webp',floor,fixtures};
 return store;
}
