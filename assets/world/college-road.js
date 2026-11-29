function makeCollegeRoadTexture(){
 const canvas=document.createElement('canvas');canvas.width=canvas.height=256;
 const g=canvas.getContext('2d');g.fillStyle='#858c90';g.fillRect(0,0,256,256);
 let seed=291126;const random=()=>{seed=(Math.imul(seed,1664525)+1013904223)>>>0;return seed/4294967296;};
 for(let i=0;i<18000;i++){
  g.fillStyle=i%2?'rgba(216,221,222,.20)':'rgba(79,87,91,.16)';
  g.fillRect(random()*256,random()*256,1,1);
 }
 return canvas;
}
