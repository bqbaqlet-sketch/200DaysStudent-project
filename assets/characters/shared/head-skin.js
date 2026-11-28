// Keep the lower face with the head. Front-facing vertices need a higher head
// weight than the back of the neck at the same height.
function bindFaceToHead(positions,indices,weights,joints){
 const head=joints.findIndex(([name])=>name==='head');
 if(head<0)return;
 const [cx,cy,cz]=joints[head][2],body=joints[head][1],smooth=THREE.MathUtils.smoothstep;
 for(let vertex=0;vertex<positions.length;vertex+=3){
  const y=positions[vertex+1]-cy,z=positions[vertex+2]-cz;
  if(y<-.063||y>.112||z<.018)continue;
  const x=Math.abs(positions[vertex]-cx);
  const facialDepth=smooth(z,.033,.075);
  const jawLine=-.052+.019*smooth(x,.045,.083);
  const strength=facialDepth*smooth(y,jawLine,jawLine+.027)*(1-smooth(x,.080,.116));
  if(strength<=0)continue;
  const offset=vertex/3*4;
  let previous=0;
  for(let i=0;i<4;i++)if(indices[offset+i]===head)previous+=weights[offset+i];
  const corrected=Math.round(255*strength);
  if(corrected<=previous)continue;
  // The face only crosses the torso/head blend. The neck keeps its old
  // influences until the blend reaches the region immediately below the jaw.
  if(indices[offset]!==head&&indices[offset]!==body)continue;
  indices.set([head,body,0,0],offset);
  weights.set([corrected,255-corrected,0,0],offset);
 }
}
