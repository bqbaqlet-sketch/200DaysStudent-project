const PEDESTRIAN_LAYOUT={
 // Public street only. The fenced campus ends at Z=42.4, including its gate.
 college:{regions:[[-106,43.2,118,50.5],[-106,66.65,118,70.1],[70.15,49.5,73.45,67.3]],
  plans:[
   {name:'Тротуар у колледжа · запад',count:6,points:[[-100,48.3],[-39,48.3],[-39,49.5],[-100,49.5]]},
   {name:'Тротуар у колледжа · остановки',count:5,points:[[-37,48.3],[58,48.3],[58,49.6],[-37,49.6]]},
   {name:'Противоположный тротуар',count:6,points:[[-98,67.5],[108,67.5],[108,69.2],[-98,69.2]]},
   {name:'Пешеходный переход колледжа',count:4,points:[[66.5,49.4],[71,49.4],[71,68.2],[77,68.2],[72.5,68.2],[72.5,49.4],[78,49.4]]},
  ]},
 home:{regions:[[-46,7.15,57,14.1],[37.3,-13,39.3,8.5],[37.3,-12.2,58.2,-5.4],[57.1,-13.8,112.2,-2.1],[112.35,-42,115.7,26],[134.3,-42,138.25,26],[115.1,-11.87,135,-9.6]],
  plans:[
   {name:'Тротуары у жилого дома',count:8,points:[[-35,7.9],[35,7.9],[35,13],[-35,13]]},
   {name:'Дорожка от дома к торговой зоне',count:3,points:[[38.2,6.5],[38.2,-10.8],[56,-10.8],[62,-8.5],[60,-6.5],[39.5,-6.5],[39.5,7.8]]},
   {name:'Тротуар перед магазинами',count:8,points:[[62,-12.6],[109,-12.6],[109,-3],[62,-3]]},
   {name:'Торговая улица · тротуар до остановки',count:2,points:[[113.4,-37],[115,-37],[115,-22],[113.4,-22]]},
   {name:'Торговая улица · тротуар после остановки',count:2,points:[[113.4,-10],[115,-10],[115,22],[113.4,22]]},
   {name:'Торговая улица · дальний тротуар',count:4,points:[[135.1,-38],[137.4,-38],[137.4,23],[135.1,23]]},
   {name:'Пешеходный переход у магазинов',count:4,points:[[110,-10.8],[114.5,-10.8],[136.5,-10.8],[136.5,-10],[114.5,-10],[110,-10]]},
  ]}
};
function createPedestrianNavigation(world,id){
 const layout=PEDESTRIAN_LAYOUT[id],step=.5,radius=.28,nodes=new Map(),patches=[],bounds=new THREE.Box3(),size=new THREE.Vector3(),matrix=new THREE.Matrix4(),local=new THREE.Matrix4();
 const inRect=(x,z,[a,b,c,d])=>x>=a&&x<=c&&z>=b&&z<=d;
 const pitch=world.scene.getObjectByName('college-sports-courtyard')?.userData.pitch?.bounds;
 function allowed(x,z){
  // Enforce the campus boundary for route searches and sidesteps, even if a
  // future waypoint or region is accidentally placed behind the fence.
  if(id==='college'&&z<43.2)return false;
  if(!layout.regions.some(rect=>inRect(x,z,rect))||!world.contains(x,z))return false;
  if(id==='college'&&z>50.8&&z<66.3&&(x<70.1||x>73.5))return false;
  if(id==='home'&&x>115.8&&x<134.1&&(z< -12.1||z> -9.37))return false;
  if(pitch&&inRect(x,z,[pitch[0]-.5,pitch[1]-.5,pitch[2]+.5,pitch[3]+.5]))return false;
  return true;
 }
 world.scene.updateMatrixWorld(true);
 world.scene.traverse(object=>{
  if(!object.isMesh||object.isSkinnedMesh||!['BoxGeometry','PlaneGeometry'].includes(object.geometry?.type))return;
  const material=Array.isArray(object.material)?object.material[0]:object.material;
  if(material.transparent||material.depthWrite===false)return;
  if(!object.geometry.boundingBox)object.geometry.computeBoundingBox();
  for(let i=0;i<(object.isInstancedMesh?object.count:1);i++){
   if(object.isInstancedMesh){object.getMatrixAt(i,local);matrix.multiplyMatrices(object.matrixWorld,local);}else matrix.copy(object.matrixWorld);
   bounds.copy(object.geometry.boundingBox).applyMatrix4(matrix);bounds.getSize(size);
   if(size.x<.55||size.z<.55||size.y>.3||bounds.max.y>.24||bounds.min.y<-.4)continue;
   const x=(bounds.min.x+bounds.max.x)/2,z=(bounds.min.z+bounds.max.z)/2,y=bounds.max.y;
   const grass=world.stepSurfaces?.some(([a,b,c,d,h,kind])=>kind==='grass'&&Math.abs(h-y)<.006&&x>=a&&x<=c&&z>=b&&z<=d);
   patches.push([bounds.min.x,bounds.min.z,bounds.max.x,bounds.max.z,y,!!grass]);
  }
 });
 function surface(x,z){
  let height=world.walkGroundAt?.(x,z,null,0)??0,grass=getPlayerStepSurfaceBase(world,x,z,height)==='grass',top=-Infinity;
  for(const [a,b,c,d,y,isGrass]of patches)if(x>=a&&x<=c&&z>=b&&z<=d&&y>=top){top=y;grass=isGrass;height=Math.max(height,y);}
  return {height,grass};
 }
 function clear(x,z){
  if(!allowed(x,z))return false;
  const {height,grass}=surface(x,z);if(grass||height>.65)return false;
  return !world.colliders.some(([a,b,c,d,bottom=-Infinity,top=Infinity])=>x>a-radius&&x<c+radius&&z>b-radius&&z<d+radius&&height+1.7>bottom+.025&&height<top-.025);
 }
 const key=(x,z)=>x+','+z;
 for(const [a,b,c,d]of layout.regions)for(let x=Math.ceil(a/step);x<=Math.floor(c/step);x++)for(let z=Math.ceil(b/step);z<=Math.floor(d/step);z++){
  const k=key(x,z);if(nodes.has(k))continue;
  if(clear(x*step,z*step))nodes.set(k,{x:x*step,z:z*step,y:surface(x*step,z*step).height,ix:x,iz:z,key:k});
 }
 function nearest(x,z){let best=null,error=Infinity;for(let r=0;r<=8&&!best;r++)for(let a=-r;a<=r;a++)for(let b=-r;b<=r;b++){
  if(r&&Math.abs(a)!==r&&Math.abs(b)!==r)continue;const node=nodes.get(key(Math.round(x/step)+a,Math.round(z/step)+b));if(!node)continue;const distance=Math.hypot(node.x-x,node.z-z);if(distance<error){error=distance;best=node;}
 }return best;}
 function path(from,to){
  if(from.key===to.key)return [from];
  const scores=new Map([[from.key,0]]),parents=new Map(),closed=new Set(),heap=[];
  function push(node,score){heap.push({node,score});for(let i=heap.length-1;i>0;){const p=(i-1)>>1;if(heap[p].score<=heap[i].score)break;[heap[i],heap[p]]=[heap[p],heap[i]];i=p;}}
  function pop(){const first=heap[0],last=heap.pop();if(heap.length){heap[0]=last;for(let i=0;;){let j=i*2+1;if(j>=heap.length)break;if(j+1<heap.length&&heap[j+1].score<heap[j].score)j++;if(heap[i].score<=heap[j].score)break;[heap[i],heap[j]]=[heap[j],heap[i]];i=j;}}return first.node;}
  push(from,0);
  while(heap.length){const node=pop();if(closed.has(node.key))continue;if(node.key===to.key){const route=[node];while(parents.has(route[0].key))route.unshift(parents.get(route[0].key));return route;}closed.add(node.key);
   for(const [dx,dz]of [[1,0],[-1,0],[0,1],[0,-1],[1,1],[-1,1],[1,-1],[-1,-1]]){
    const next=nodes.get(key(node.ix+dx,node.iz+dz));if(!next||closed.has(next.key)||Math.abs(next.y-node.y)>.235)continue;
    if(dx&&dz&&(!nodes.has(key(node.ix+dx,node.iz))||!nodes.has(key(node.ix,node.iz+dz))))continue;
    const distance=scores.get(node.key)+Math.hypot(dx,dz)*step;if(distance>=(scores.get(next.key)??Infinity))continue;
    scores.set(next.key,distance);parents.set(next.key,node);push(next,distance+Math.hypot(next.x-to.x,next.z-to.z));
   }
  }return null;
 }
 function simplify(points){const result=[points[0]];for(let i=1;i<points.length-1;i++){const a=result[result.length-1],b=points[i],c=points[i+1],ax=b.x-a.x,az=b.z-a.z,bx=c.x-b.x,bz=c.z-b.z;if(Math.abs(ax*bz-az*bx)>.0001||Math.abs(b.y-a.y)>.02)result.push(b);}result.push(points.at(-1));return result;}
 const routes=[],failures=[];
 for(const plan of layout.plans){
  const hubs=plan.points.map(([x,z])=>nearest(x,z));if(hubs.some(node=>!node)){failures.push({name:plan.name,reason:'no sidewalk near waypoint'});continue;}
  let points=[],valid=true;
  for(let i=0;i<hubs.length;i++){const segment=path(hubs[i],hubs[(i+1)%hubs.length]);if(!segment){failures.push({name:plan.name,reason:'disconnected sidewalk',from:plan.points[i],to:plan.points[(i+1)%hubs.length]});valid=false;break;}points.push(...segment.slice(i?1:0));}
  if(!valid)continue;points=simplify(points);
  const distances=[0];for(let i=1;i<points.length;i++)distances.push(distances.at(-1)+Math.hypot(points[i].x-points[i-1].x,points[i].z-points[i-1].z));const length=distances.at(-1);if(length<4)continue;
  const route={...plan,points,distances,length};
  route.sample=distance=>{let at=((distance%length)+length)%length,lo=0,hi=distances.length-1;while(lo+1<hi){const mid=(lo+hi)>>1;if(distances[mid]<=at)lo=mid;else hi=mid;}const a=points[lo],b=points[hi],t=(at-distances[lo])/Math.max(.0001,distances[hi]-distances[lo]);return {x:THREE.MathUtils.lerp(a.x,b.x,t),z:THREE.MathUtils.lerp(a.z,b.z,t),y:THREE.MathUtils.lerp(a.y,b.y,t),dx:b.x-a.x,dz:b.z-a.z};};
  routes.push(route);
 }
 return {routes,failures,clear,surface,allowed,get nodeCount(){return nodes.size;},debugNodes:()=>[...nodes.values()].map(n=>[n.x,n.z,n.y])};
}
