// The model importers also occur in generated character blocks. Reapply these
// conversions after regenerating a model without touching any of its data.
export function optimizeLoaders(html){
 return html
  .replace(/Uint8Array\.from\(atob\(([\w.]+)\),(\w+)=>\2\.charCodeAt\(0\)\)/g,'mobileGraphics.bytes($1)')
  .replace(/Float32Array\.from\((read\(\w+,[\w.*]+\)|[\w.]+|points\[index\]|new Int16Array\(bytes.buffer,p.position,p.vertices\*3\)),(\w+)=>\2\/(\d+)\)/g,'mobileGraphics.scaled($1,$3)')
  .replace(/Float32Array\.from\(([\w.]+),\s*(\w+)\s*=>\s*([\w.]+)\.normalized\s*\?\s*\2\s*\/\s*127\s*:\s*\2\)/g,'mobileGraphics.scaled($1,$3.normalized?127:1)')
  .replaceAll('new THREE.Float32BufferAttribute(mobileGraphics.scaled(','new THREE.BufferAttribute(mobileGraphics.scaled(')
  .replace(/const (canvas|cnv)=\(w,h,(draw|f)\)=>\{const c=document\.createElement\('canvas'\);c.width=w;c.height=h;\2\(c.getContext\('2d'\)(?:,w,h)?\);return c;?\};/g,'const $1=mobileGraphics.sceneryCanvas;')
  .replace("function canvas(w,h,draw){const c=document.createElement('canvas');c.width=w;c.height=h;draw(c.getContext('2d'),w,h);return c;}","function canvas(w,h,draw){return mobileGraphics.sceneryCanvas(w,h,draw);}")
  .replace("const compact=mobileGraphics.collegeAssets;","const compact=mobileGraphics.mobile;")
  .replace("mobileGraphics.characterTexture(source,compact||name.startsWith('player-'))","mobileGraphics.characterTexture(source,compact&&!name.startsWith('player-'))")
  .replace("asset.maps.map(source=>mobileGraphics.characterTexture(source,true))","asset.maps.map(source=>mobileGraphics.characterTexture(source,true,256))")
  .replace("const raw=atob(data.slice(data.indexOf(',')+1)),bytes=new Uint8Array(raw.length);for(let i=0;i<raw.length;i++)bytes[i]=raw.charCodeAt(i);","const bytes=mobileGraphics.bytes(data.slice(data.indexOf(',')+1));")
  .replace('p.counter=material(0xffffff,counterMap);p.blind=', 'p.counter=material(0xffffff,counterMap);mobileGraphics.pinCanvas(counterMap.image);p.blind=')
  // These callbacks overlay a second image after the procedural background.
  .replaceAll("surface.getContext('2d').drawImage(","mobileGraphics.pinCanvas(surface).getContext('2d').drawImage(")
  .replace("map.image.getContext('2d').drawImage(artImage","mobileGraphics.pinCanvas(map.image).getContext('2d').drawImage(artImage")
  .replace("atlas.image.getContext('2d').drawImage(reference,0,0);","atlas.image.getContext('2d').drawImage(reference,0,0,atlas.image.width,atlas.image.height);")
  .replace("bannerMap.image.getContext('2d').drawImage(bannerImage,0,0);","bannerMap.image.getContext('2d').drawImage(bannerImage,0,0,bannerMap.image.width,bannerMap.image.height);");
}
