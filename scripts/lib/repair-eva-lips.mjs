import * as THREE from 'three';

// Tone down the highlight baked into the source lower lip. The mask is made
// in model space and rasterized into UV space, preserving the surrounding skin.
export function repairEvaLipHighlight(canvas,positions,uv,indices){
 const ctx=canvas.getContext('2d'),{width,height}=canvas,frame=ctx.getImageData(0,0,width,height),pixels=frame.data,original=pixels.slice();
 const geometry=new THREE.BufferGeometry().setAttribute('position',new THREE.BufferAttribute(positions,3)).setAttribute('uv',new THREE.BufferAttribute(uv,2));geometry.setIndex(new THREE.BufferAttribute(indices,1));
 const mesh=new THREE.Mesh(geometry,new THREE.MeshBasicMaterial({side:THREE.DoubleSide})),ray=new THREE.Raycaster();mesh.updateMatrixWorld();
 const sample=(x,y)=>{
  ray.set(new THREE.Vector3(x,y,.4),new THREE.Vector3(0,0,-1));const hit=ray.intersectObject(mesh)[0];if(!hit)return null;
  const i=(Math.round(hit.uv.y*(height-1))*width+Math.round(hit.uv.x*(width-1)))*4;return Array.from(original.subarray(i,i+3));
 };
 const columns=48,lower=[],upper=[];
 for(let i=0;i<=columns;i++){const x=(i/columns*2-1)*.028;lower.push(sample(x,1.452));upper.push(sample(x,1.464));}
 const done=new Uint8Array(width*height);let repairedPixels=0;
 for(let tri=0;tri<indices.length;tri+=3){
  const ids=Array.from(indices.subarray(tri,tri+3)),p=ids.map(i=>Array.from(positions.subarray(i*3,i*3+3)));
  if(p.some(v=>v[2]<.065)||Math.min(...p.map(v=>v[1]))>1.464||Math.max(...p.map(v=>v[1]))<1.452||Math.min(...p.map(v=>v[0]))>.028||Math.max(...p.map(v=>v[0]))<-.028)continue;
  const t=ids.map(i=>[uv[i*2]*(width-1),uv[i*2+1]*(height-1)]),den=(t[1][1]-t[2][1])*(t[0][0]-t[2][0])+(t[2][0]-t[1][0])*(t[0][1]-t[2][1]);if(Math.abs(den)<1e-5)continue;
  const x0=Math.max(0,Math.floor(Math.min(...t.map(v=>v[0])))),x1=Math.min(width-1,Math.ceil(Math.max(...t.map(v=>v[0])))),y0=Math.max(0,Math.floor(Math.min(...t.map(v=>v[1])))),y1=Math.min(height-1,Math.ceil(Math.max(...t.map(v=>v[1]))));
  for(let y=y0;y<=y1;y++)for(let x=x0;x<=x1;x++){
   const pixel=y*width+x;if(done[pixel])continue;const a=((t[1][1]-t[2][1])*(x-t[2][0])+(t[2][0]-t[1][0])*(y-t[2][1]))/den,b=((t[2][1]-t[0][1])*(x-t[2][0])+(t[0][0]-t[2][0])*(y-t[2][1]))/den,c=1-a-b;if(Math.min(a,b,c)<-1e-6)continue;
   const px=a*p[0][0]+b*p[1][0]+c*p[2][0],py=a*p[0][1]+b*p[1][1]+c*p[2][1],radius=Math.hypot(px/.027,(py-1.458)/.0055);if(radius>=1)continue;
   const column=THREE.MathUtils.clamp((px/.028+1)*columns/2,0,columns),j=Math.floor(column),next=Math.min(columns,j+1),u=column-j,v=THREE.MathUtils.clamp((py-1.452)/.012,0,1);if(!lower[j]||!lower[next]||!upper[j]||!upper[next])continue;
   const target=[0,1,2].map(k=>THREE.MathUtils.lerp(THREE.MathUtils.lerp(lower[j][k],lower[next][k],u),THREE.MathUtils.lerp(upper[j][k],upper[next][k],u),v)),i=pixel*4;
   const excess=(original[i]+original[i+1]+original[i+2]-target.reduce((s,n)=>s+n,0))/3,blend=.65*(1-THREE.MathUtils.smoothstep(radius,.6,1))*THREE.MathUtils.smoothstep(excess,10,40);if(blend<.005)continue;
   for(let k=0;k<3;k++)pixels[i+k]=Math.round(THREE.MathUtils.lerp(original[i+k],target[k],blend));done[pixel]=1;repairedPixels++;
  }
 }
 ctx.putImageData(frame,0,0);geometry.dispose();mesh.material.dispose();return repairedPixels;
}
