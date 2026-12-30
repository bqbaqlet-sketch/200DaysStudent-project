// Release format. Leave the editable, single-file game usable by all story
// and character tools. Classic scripts also work in a locally unzipped game.
const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..');
const engineURL='https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js';

function buildGame(dest,{offline=false,three,pages=false}={}){
 const filename=fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html'));
 const source=fs.readFileSync(path.join(root,filename),'utf8');
 if(!source.includes(engineURL)||source.split('<script>').length!==2)throw Error('Game entry point changed');
 if(!pages&&path.resolve(dest)===root)throw Error('Build to a separate folder');
 fs.mkdirSync(path.join(dest,'assets/packed'),{recursive:true});
 function emit(data,ext){
  const id=createHash('sha256').update(data).digest('hex').slice(0,20);
  const key='assets/packed/'+id+'.'+ext;
  fs.writeFileSync(path.join(dest,key),data);
  return key;
 }
 // On HTTP the browser can fetch a map only when an actor requests it, and
 // never downloads the unused normal maps on mobile. file: requires data
 // URLs for WebGL uploads in browsers with opaque local origins.
 function externalize(obj){
  if(!obj||typeof obj!=='object')return;
  if(obj.maps && typeof obj.maps==='object'){
   for(const [key,data] of Object.entries(obj.maps)){
    if(typeof data!=='string')continue;
    const match=/^data:image\/(webp|jpeg|png);base64,/.exec(data);
    if(match)obj.maps[key]=emit(Buffer.from(data.slice(match[0].length),'base64'),match[1]);
   }
  }
  for(const child of Object.values(obj))if(child&&typeof child==='object')externalize(child);
 }
 let block='',count=0;
 const scripts=[];
 function flush(){
  if(!block)return;
  new vm.Script(block);
  scripts.push('<script src="'+emit(block,'js')+'"></script>');
  block='';
 }
 // Separate the large ASCII literals from Cyrillic game code. The HTML
 // parser no longer has to keep all the assets in its inline script node.
 const body=source.split('\n').map(line=>{
  if(line.length<12000||!line.startsWith('const '))return line;
  const def=/^const (\w+)=(.*);\s*$/.exec(line);
  if(!def)return line;
  let value;
  try{value=JSON.parse(def[2]);}catch{return line;}
  if(!offline)externalize(value);
  const json=JSON.stringify(value).replace(/[^\x00-\x7f]/g,ch=>'\\u'+ch.charCodeAt(0).toString(16).padStart(4,'0'));
  if(block.length+json.length>4*1024*1024)flush();
  const id='studentData'+count++;
  block+='const '+id+'='+json+';\n';
  return 'const '+def[1]+'='+id+';'+(line.endsWith('\r')?'\r':'');
 }).join('\n');
 flush();
 if(!count||body.length>source.length/2)throw Error('Missing asset blocks');
 new vm.Script(body.match(/<script>([\s\S]*?)<\/script>/)[1]);
 let html=body.replace('<script>',()=>scripts.join('\n')+'\n<script>');
 if(pages){
  // GitHub Pages publishes main at the repo root. Keep the editable HTML
  // and the original relative paths used by the story, phone and audio.
  const output=path.join(dest,'assets/packed');
  if(!three||!html.includes('<head>'))throw Error('Missing player or document head');
  const engine=emit(fs.readFileSync(path.join(three,'build/three.min.js')),'js');
  fs.copyFileSync(path.join(three,'LICENSE'),path.join(output,'three.LICENSE.txt'));
  html=html.replace(engineURL,engine).replace('<head>','<head><base href="../../">');
  fs.writeFileSync(path.join(output,'play.html'),html);
  console.log('Pages build:',output,'HTML bytes:',Buffer.byteLength(html));
  return;
 }
 if(three){
  fs.mkdirSync(path.join(dest,'vendor'),{recursive:true});
  fs.copyFileSync(path.join(three,'build/three.min.js'),path.join(dest,'vendor/three.min.js'));
  fs.copyFileSync(path.join(three,'LICENSE'),path.join(dest,'vendor/three.LICENSE.txt'));
  html=html.replace(engineURL,'./vendor/three.min.js');
 }
 for(const folder of ['menu','story','audio/school-bells','rendering/loading','phone/clips','weather/music','voices']){
  fs.cpSync(path.join(root,'assets',folder),path.join(dest,'assets',folder),{
   recursive:true,filter:file=>fs.statSync(file).isDirectory()||/\.(mp4|mp3|wav|jpe?g|webp|png|ogg|txt|woff2)$/i.test(file)
  });
 }
 for(const file of ['audio/RECORDINGS.md','audio/player-movement/CREDITS.md','characters/campus-crowd/CREDITS.md','story/day-two/CREDITS.md','television/credits.txt']){
  const target=path.join(dest,'assets',file);
  fs.mkdirSync(path.dirname(target),{recursive:true});
  fs.copyFileSync(path.join(root,'assets',file),target);
 }
 fs.writeFileSync(path.join(dest,filename),html);
 fs.copyFileSync(path.join(root,'index.html'),path.join(dest,'index.html'));
 console.log('Build:',dest,'HTML bytes:',Buffer.byteLength(html),'data blocks:',count,'scripts:',scripts.length);
}
module.exports={buildGame};
if(require.main===module){
 const pages=process.argv.includes('--pages');
 buildGame(pages?root:path.join(root,'dist'),{pages,three:path.dirname(require.resolve('three/package.json'))});
}
