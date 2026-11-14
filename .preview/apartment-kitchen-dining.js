 // BEGIN APARTMENT_DINING_GEOMETRY
 startDetail(3.15,1.94);
 const tableShiftX=-.7;
 box(2.13+tableShiftX,.72,1.56,3.04+tableShiftX,.79,2.28,p.marble,true);
 for(const x of [2.18+tableShiftX,2.96+tableShiftX])for(const z of [1.62,2.2])box(x-.035,0,z-.035,x+.035,.72,z+.035,p.white);
 function kitchenChair(x,z,ry,id){
  const chair=new THREE.Group();chair.name=id;chair.position.set(x,0,z);chair.rotation.y=ry;scene.add(chair);
  const part=(a,b,c,w,h,d,material)=>{const mesh=new THREE.Mesh(boxGeo,material);mesh.name=id;mesh.position.set(a,b,c);mesh.scale.set(w,h,d);chair.add(mesh);};
  for(const a of [-.19,.19])for(const c of [-.17,.17])part(a,.23,c,.045,.46,.045,p.white);
  part(0,.435,0,.45,.06,.43,p.white);part(0,.485,0,.46,.055,.44,p.dark);
  for(const a of [-.20,.20])part(a,.74,-.245,.035,.49,.035,p.white);
  part(0,.79,-.25,.43,.29,.045,p.dark);
  furniture.push({kind:'kitchenChair',id,room:'Кухня',position:[x,0,z],seatY:.485,upsideDown:false});
  colliders.push([x-.28,z-.28,x+.28,z+.28,0,1.02]);return chair;
 }
 const kitchenChairs={mom:kitchenChair(1.06,1.94,Math.PI/2,'kitchen-mom-chair'),player:kitchenChair(1.9675,1.193,0,'kitchen-player-chair')};
 endDetail();
 // END APARTMENT_DINING_GEOMETRY
