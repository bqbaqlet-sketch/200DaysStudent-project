// Dimensions are in metres. All three bodies face +Z and sit at ground level.
const STREET_CAR_SPECS = {
 sedan: {length:4.55,width:1.82,height:1.44,axle:1.34,cabin:[-1.46,-.64,.46,1.11],deck:.92},
 hatchback: {length:4.07,width:1.77,height:1.51,axle:1.25,cabin:[-1.82,-1.39,.53,1.04],deck:.95},
 wagon: {length:4.63,width:1.86,height:1.54,axle:1.37,cabin:[-2.02,-1.58,.50,1.11],deck:.97}
};
const streetCarModelCache = new Map();
const streetCarPaints = new Map();
let streetCarMaterials;

function streetCarGroundTexture(headlight){
 const size=48, data=new Uint8Array(size*size*4);
 for(let y=0;y<size;y++)for(let x=0;x<size;x++){
  const u=(x+.5)/size*2-1, v=(y+.5)/size*2-1;
  const spread=.23+(v+1)*.22, fromLamp=Math.min(Math.abs(u-.22),Math.abs(u+.22));
  const alpha=headlight?Math.max(0,1-(fromLamp/spread)**2)**2*Math.max(0,1-v*v)**2*(1-.33*v):
   Math.max(0,1-u**4-v**4)**2;
  const i=(y*size+x)*4;data[i]=data[i+1]=data[i+2]=255;data[i+3]=Math.round(255*Math.min(1,alpha));
 }
 const texture=new THREE.DataTexture(data,size,size,THREE.RGBAFormat);
 texture.magFilter=texture.minFilter=THREE.LinearFilter;texture.needsUpdate=true;
 return texture;
}

function buildStreetCarParts(type){
 const spec = STREET_CAR_SPECS[type];
 const {length,width,height,axle,cabin,deck} = spec;
 const nose = length/2, side = width/2, wheelRadius = .32, wheelY = wheelRadius;
 const paint = [], detail = [], glass = [], lights = [], wheel = [];
 const lerp = THREE.MathUtils.lerp;
 const widthAt = z => side * (1 - .115 * Math.pow(Math.abs(z/nose),8));
 const shoulderAt = z => deck - (z > .8 ? .125 * ((z-.8)/(nose-.8)) ** 1.3 : 0)
  - (z < -nose+.42 ? .055 * ((-z-nose+.42)/.42) ** 2 : 0);
 function flank(z){
  const top=shoulderAt(z), fromAxle=Math.abs(Math.abs(z)-axle);
  const arch=fromAxle<.411?.255+Math.sqrt(.411**2-fromAxle**2):.255;
  return [[arch,.87],[arch+.035,.978],[Math.max(arch+.024,top-.20),1],
   [top-.072,.986],[top-.016,.91],[top+.016,.68]];
 }
 function sidePoint(sign,z,y,offset=.007){
  const ribs=flank(z), next=ribs.findIndex(([height])=>height>=y), i=next<0?ribs.length-1:next;
  const lower=ribs[Math.max(0,i-1)], upper=ribs[i];
  const x=i<1?upper[1]:lerp(lower[1],upper[1],(y-lower[0])/(upper[0]-lower[0]));
  return [sign*(widthAt(z)*x+offset),y,z];
 }

 function panel(target, rows, color, close = false){
  const points = rows.flat(), stride = rows[0].length, indices = [];
  for(let row=1;row<rows.length;row++)for(let i=0;i<stride-1;i++){
   const a=(row-1)*stride+i, b=row*stride+i;
   indices.push(a,a+1,b,b,a+1,b+1);
  }
  if(close) for(let i=1;i<stride-2;i++){
   const end=(rows.length-1)*stride;
   indices.push(0,i+1,i,end,end+i,end+i+1);
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position',new THREE.Float32BufferAttribute(points.flat(),3));
  geometry.setIndex(indices);
  geometry.computeVertexNormals();
  target.push({geometry,color});
 }
 function shape(target, geometry, color, x, y, z, sx=1, sy=1, sz=1, turn=0){
  geometry.scale(sx,sy,sz).rotateZ(turn).translate(x,y,z);
  target.push({geometry,color});
 }
 function tube(target, points, radius, color){
  const path = new THREE.CatmullRomCurve3(points.map(p=>new THREE.Vector3(...p)));
  target.push({geometry:new THREE.TubeGeometry(path,Math.max(4,points.length*2),radius,5),color});
 }
 function merge(parts, tint=true){
  const positions=[], normals=[], colors=[], indices=[];
  for(const {geometry,color} of parts){
   const p=geometry.attributes.position, n=geometry.attributes.normal, start=positions.length/3;
   const tintAt=typeof color==='function'?color:()=>color;
   for(let i=0;i<p.count;i++){
    positions.push(p.getX(i),p.getY(i),p.getZ(i));
    normals.push(n.getX(i),n.getY(i),n.getZ(i));
    if(tint){const c=new THREE.Color(tintAt(p.getY(i),p.getZ(i)));colors.push(c.r,c.g,c.b);}
   }
   if(geometry.index)for(const index of geometry.index.array)indices.push(start+index);
   else for(let i=0;i<p.count;i++)indices.push(start+i);
   geometry.dispose();
  }
  const result=new THREE.BufferGeometry();
  result.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
  result.setAttribute('normal',new THREE.Float32BufferAttribute(normals,3));
  if(tint)result.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));
  result.setIndex(indices);
  return result;
 }

 const rows=[];
 for(let i=0;i<=76;i++){
  const z=lerp(-nose,nose,i/76), half=widthAt(z), top=shoulderAt(z);
  const endTaper=Math.pow(Math.abs(z/nose),12);
  const edge=flank(z).map(([y,x],n)=>[half*x,y,z-Math.sign(z)*endTaper*[.14,.12,.105,.10,.09,.064][n]]);
  rows.push([[-edge[0][0],edge[0][1],edge[0][2]],...edge,[0,top+.027,z],
   ...edge.slice().reverse().map(([x,y,z])=>[-x,y,z])]);
 }
 panel(paint,rows,0xffffff,true);

 // Curved roof and sloped glass are continuous across the windshield and pillars.
 function cabinRow(z,y,half,crown=.035){
  return [-1,-.92,-.72,-.40,0,.40,.72,.92,1].map(x=>[-x*half,y+crown*(1-x*x),z]);
 }
 const [back,roofBack,roofFront,front]=cabin, roofY=height-.052;
 const roofRows = [];
 for(let i=0;i<=12;i++){
  const t=i/12;
  roofRows.push(cabinRow(lerp(roofBack,roofFront,t),roofY+.013*Math.sin(t*Math.PI),lerp(side*.713,side*.68,t),.039));
 }
 panel(paint,roofRows,0xffffff);
 const shade = y => new THREE.Color(0x526778).lerp(new THREE.Color(0xa1b6c0),Math.max(0,Math.min(1,(y-deck)/.75)));
 // Vertex colours describe broad sky reflections in the glass without a texture.
 function windowColor(y){return shade(y);}
 for(const [foot,topZ,halfTop] of [[back,roofBack,side*.713],[front,roofFront,side*.68]]){
  const slope=[];
  for(let i=0;i<=10;i++){
   const t=i/10;
   const y=lerp(shoulderAt(foot)+.01,roofY,t)+.012*Math.sin(Math.PI*t);
   slope.push(cabinRow(lerp(foot,topZ,t),y,lerp(side*.867,halfTop,t),.018+t*.021));
  }
  if(foot>topZ)slope.reverse();
  panel(glass,slope,windowColor);
  for(const k of [0,8])tube(paint,slope.map(row=>row[k]),.029,0xffffff);
 }
 for(const sign of [-1,1]){
  const atSide=(x,y,z)=>[sign*x,y,z];
  const baseZs=[back+.035,lerp(back,roofBack,.50),roofBack,-.10,roofFront,lerp(roofFront,front,.53),front-.035];
  const tops=[0,.53,1,1,1,.51,0];
  const lower=baseZs.map(z=>atSide(side*.872,shoulderAt(z)+.004,z));
  const upper=baseZs.map((z,i)=>atSide(lerp(side*.872,side*(i<4?.714:.68),tops[i]),lerp(shoulderAt(z)+.013,roofY+.005,tops[i]),z));
  const sideRows=lower.map((p,i)=>sign<0?[p,upper[i]]:[upper[i],p]);
  panel(glass,sideRows,windowColor);
  tube(detail,lower,.013,0x202831);
  tube(detail,upper,.012,0xb0b7bc);
  tube(detail,[atSide(side*.871,shoulderAt(-.17),-.17),atSide(side*.803,height-.25,-.15),atSide(side*.704,height-.053,-.16)],.025,0x252c33);
  if(type!=='sedan')tube(detail,[atSide(side*.870,deck,-1.00),atSide(side*.711,height-.053,-1.08)],.018,0x252c33);
  const doorBack=-axle+.47, doorFront=axle-.46, belt=-.17, sill=.391;
  const heights=[.063,.104,.16,.26,.41,.55];
  for(const [z,lean] of [[doorBack,.038],[belt,0],[doorFront,-.034]]){
   const top=shoulderAt(z);
   const seam=heights.map((drop,i)=>sidePoint(sign,z+lean*i/(heights.length-1),Math.max(sill,top-drop)));
   tube(detail,seam,.005,0x2c333b);
  }
  tube(detail,Array.from({length:9},(_,i)=>sidePoint(sign,lerp(doorBack+.038,doorFront-.034,i/8),sill)),.005,0x2c333b);
  for(const z of [doorBack+.25,belt+.24]){
   const spot=sidePoint(sign,z,shoulderAt(z)-.116,.012);
   shape(detail,new THREE.SphereGeometry(1,10,6),0xadb6ba,...spot,.012,.015,.085);
  }
  shape(detail,new THREE.SphereGeometry(1,12,7),0x292f35,sign*side*.94,deck+.09,.71,.125,.032,.045);
  shape(paint,new THREE.SphereGeometry(1,14,8),0xffffff,sign*side*1.058,deck+.102,.70,.111,.054,.085);
  shape(detail,new THREE.SphereGeometry(1,10,7),0x8b9ca8,sign*side*1.059,deck+.102,.627,.088,.042,.013);
 }

 // Grille, lamps, unbranded number plates and sculpted bumpers.
 for(const sign of [-1,1]){
  const z=sign*(nose-.013), frontEnd=sign>0, y=frontEnd?.57:.65;
  shape(detail,new THREE.SphereGeometry(1,20,8),0x242b31,0,.405,sign*(nose-.056),side*.82,frontEnd?.067:.057,.111);
  shape(detail,new THREE.BoxGeometry(.418,.112,.026),0x212830,0,.481,z+sign*.048);
  shape(detail,new THREE.BoxGeometry(.394,.091,.022),0xc4cdd0,0,.482,z+sign*.059);
  for(let i=0;i<6;i++)shape(detail,new THREE.BoxGeometry(.023,.044,.008),0x3e464e,(i-2.5)*.043,.482,z+sign*.073);
  for(const x of [-1,1]){
   shape(detail,new THREE.SphereGeometry(1,14,8),0x242c32,x*side*.657,y,z-sign*.025,.225,.089,.09);
   shape(lights,new THREE.SphereGeometry(1,14,8),frontEnd?0xe2edf1:0xb82025,x*side*.66,y+.006,z+sign*.025,.187,.058,.049);
   shape(detail,new THREE.SphereGeometry(1,12,6),frontEnd?0xa2aeb7:0xf1b093,x*side*.73,y+.008,z+sign*.067,.077,.018,.011);
  }
 }
 const grilleWidth=type==='hatchback'?.54:type==='wagon'?.69:.65;
 shape(detail,new THREE.SphereGeometry(1,16,7),0x22292f,0,.631,nose-.039,grilleWidth*.54,.086,.077);
 for(const y of [.586,.619,.652,.681])shape(detail,new THREE.BoxGeometry(grilleWidth,.010,.021),0x939da1,0,y,nose+.027);

 // Axle points stay fixed. The tire, alloy and spokes spin together.
 const tireProfile = [[0,-.112],[.207,-.112],[.270,-.105],[.303,-.080],[.32,-.047],
  [.32,.047],[.309,.084],[.279,.11],[.236,.118],[.193,.118],[.179,.097],[0,.097]];
 shape(wheel,new THREE.LatheGeometry(tireProfile.map(p=>new THREE.Vector2(...p)),24),0x22262a,0,0,0,1,1,1,-Math.PI/2);
 shape(wheel,new THREE.CylinderGeometry(.189,.189,.024,24),0x4b535a,.102,0,0,1,1,1,-Math.PI/2);
 shape(wheel,new THREE.TorusGeometry(.188,.012,6,24),0xc4c9cd,.121,0,0,1,1,1,0);
 // The torus is in XY by default. Rotate it onto the outside face of the wheel.
 wheel.at(-1).geometry.translate(-.121,0,0).rotateY(Math.PI/2).translate(.121,0,0);
 for(let i=0;i<5;i++){
  const theta=i*Math.PI*2/5;
  const spoke=new THREE.BoxGeometry(.020,.147,.031);
  spoke.translate(.124,.098,0).rotateX(theta);
  wheel.push({geometry:spoke,color:0xbec4c9});
 }
 shape(wheel,new THREE.CylinderGeometry(.048,.048,.032,14),0xb8c0c6,.126,0,0,1,1,1,-Math.PI/2);
 const wheelGeometry=merge(wheel);
 const parkedWheels=[];
 for(const x of [-1,1])for(const z of [-axle,axle]){
  const geometry=wheelGeometry.clone();
  if(x<0)geometry.rotateY(Math.PI);
  geometry.translate(x*(side-.105),wheelY,z);
  parkedWheels.push(geometry);
 }
 const trimGeometry=merge(detail);
 const parkedTrim=merge([trimGeometry.clone(),...parkedWheels].map(geometry=>({geometry,color:0xffffff})),false);
 const colorValues=[...trimGeometry.attributes.color.array];
 for(let i=0;i<4;i++)colorValues.push(...wheelGeometry.attributes.color.array);
 parkedTrim.setAttribute('color',new THREE.Float32BufferAttribute(colorValues,3));
 return {paint:merge(paint,false),detail:trimGeometry,parkedTrim,glass:merge(glass),lamps:merge(lights),wheel:wheelGeometry,wheelRadius};
}

function createStreetCar(type,color,moving=false){
 const spec=STREET_CAR_SPECS[type];
 if(!streetCarModelCache.has(type))streetCarModelCache.set(type,buildStreetCarParts(type));
 const parts=streetCarModelCache.get(type);
 if(!streetCarPaints.has(color))streetCarPaints.set(color,new THREE.MeshPhongMaterial({color,specular:0x525b64,shininess:60}));
 if(!streetCarMaterials)streetCarMaterials={
  trim:new THREE.MeshPhongMaterial({vertexColors:true,shininess:24}),
  glass:new THREE.MeshPhongMaterial({vertexColors:true,shininess:105,specular:0x9faab5,side:THREE.DoubleSide}),
  lamps:new THREE.MeshPhongMaterial({vertexColors:true,shininess:75}),
  head:new THREE.MeshBasicMaterial({color:0xfff7df}), tail:new THREE.MeshBasicMaterial({color:0xe33226}),
  brake:new THREE.MeshBasicMaterial({color:0xff3629}), glow:new THREE.SphereGeometry(1,10,6),
  ground:new THREE.PlaneGeometry(1,1).rotateX(-Math.PI/2),
  shade:new THREE.MeshBasicMaterial({color:0x1b2225,map:streetCarGroundTexture(false),transparent:true,opacity:.43,depthWrite:false}),
  spill:new THREE.MeshBasicMaterial({color:0xffe9bc,map:streetCarGroundTexture(true),transparent:true,opacity:.25,
   blending:THREE.AdditiveBlending,depthWrite:false})
 };
 const materials=streetCarMaterials;
 const root=new THREE.Group(),wheels=[];
 root.userData.streetCar=type;
 function add(geometry,material){const mesh=new THREE.Mesh(geometry,material);root.add(mesh);return mesh;}
 add(parts.paint,streetCarPaints.get(color));add(moving?parts.detail:parts.parkedTrim,materials.trim);
 add(parts.glass,materials.glass);add(parts.lamps,materials.lamps);
 const shadow=add(materials.ground,materials.shade);
 shadow.position.y=.005;shadow.scale.set(spec.width*1.32,1,spec.length*1.10);
 const head=new THREE.Group(),tail=new THREE.Group(),brakes=new THREE.Group();
 if(moving){
  for(const x of [-1,1])for(const z of [-spec.axle,spec.axle]){
   const wheel=new THREE.Group(),mesh=new THREE.Mesh(parts.wheel,materials.trim);
   if(x<0)mesh.rotation.y=Math.PI;
   wheel.position.set(x*(spec.width/2-.105),parts.wheelRadius,z);wheel.add(mesh);root.add(wheel);wheels.push(wheel);
  }
  for(const x of [-1,1])for(const [group,material,y,z,width] of [
   [head,materials.head,.584,spec.length/2+.054,.142],
   [tail,materials.tail,.651,-spec.length/2-.054,.12],
   [brakes,materials.brake,.677,-spec.length/2-.055,.142]
  ]){
   const lamp=new THREE.Mesh(materials.glow,material);
   lamp.position.set(x*spec.width*.33,y,z);lamp.scale.set(width,.025,.016);group.add(lamp);
  }
  const spill=new THREE.Mesh(materials.ground,materials.spill);
  spill.position.set(0,.047,spec.length/2+3.05);spill.scale.set(4.3,1,6.5);head.add(spill);
  root.add(head,tail,brakes);
 }
 return {root,wheels,head,tail,brakes,wheelRadius:parts.wheelRadius,halfLength:spec.length/2+.07,halfWidth:spec.width/2+.16};
}

function placeParkedStreetCar(scene,colliders,x,y,z,color,yaw){
 const styles=Object.keys(STREET_CAR_SPECS);
 const type=styles[Math.abs(Math.round(x*11+z*17))%styles.length];
 const {root,halfLength,halfWidth}=createStreetCar(type,color);
 root.name='parked-street-car';root.position.set(x,y,z);
 root.rotation.y=yaw+(Math.abs(Math.round(x*31-z*3))%5===0?Math.PI:0);scene.add(root);
 const dx=Math.abs(Math.sin(yaw))*halfLength+Math.abs(Math.cos(yaw))*halfWidth;
 const dz=Math.abs(Math.cos(yaw))*halfLength+Math.abs(Math.sin(yaw))*halfWidth;
 colliders.push([x-dx,z-dz,x+dx,z+dz,y,y+STREET_CAR_SPECS[type].height]);
}
