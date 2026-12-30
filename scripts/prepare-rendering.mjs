import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {optimizeLoaders} from './lib/optimize-loaders.mjs';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..');
const file=path.join(root,fs.readdirSync(root).find(name=>name!=='index.html'&&name.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n';
const source=fs.readFileSync(path.join(root,'assets/rendering/rendering-runtime.js'),'utf8').trim().replace(/\r?\n/g,nl);
const begin='// BEGIN RENDERING_RECOVERY',end='// END RENDERING_RECOVERY';
if(html.includes(begin)){
 const first=html.indexOf(begin),last=html.indexOf(end,first);
 if(last<first||html.indexOf(begin,first+begin.length)!==-1)throw Error('Ambiguous rendering block');
 html=html.slice(0,first)+source+html.slice(last+end.length);
}else{
 const original=["const R=new THREE.WebGLRenderer({antialias:true, powerPreference:'high-performance'});",'R.setPixelRatio(Math.min(window.devicePixelRatio||1,1.5));',"R.domElement.setAttribute('aria-label','3D-игра');",'document.body.prepend(R.domElement);'].join(nl);
 if(html.split(original).length!==2)throw Error('Original renderer initialization missing');
 html=html.replace(original,source);
}
function embed(name,open,close,anchor){
 const code=fs.readFileSync(path.join(root,'assets/rendering',name),'utf8').trim().replace(/\r?\n/g,nl);
 const block=[open,code,close].join(nl),first=html.indexOf(open),last=html.indexOf(close,first);
 if(first>=0&&last>=0)html=html.slice(0,first)+block+html.slice(last+close.length);
 else{
  if(html.split(anchor).length!==2)throw Error('Missing rendering insertion point: '+anchor);
  html=html.replace(anchor,block+nl+anchor);
 }
}
embed('mobile-performance.js','// BEGIN MOBILE_PERFORMANCE','// END MOBILE_PERFORMANCE',begin);
embed('scene-loading.js','// BEGIN SCENE_LOADING','// END SCENE_LOADING',begin);
embed('scene-loading.css','/* BEGIN SCENE_LOADING_STYLE */','/* END SCENE_LOADING_STYLE */','</style>');
// Preserve the existing avatar when rebuilding only the renderer.
const runtimeFile=path.join(root,'assets/characters/player/player-runtime.js');
const old="function installPlayerRendering(){\n const avatar=createPlayerAvatar(),render=R.render.bind(R);C.layers.enable(2);";
const updated="function installPlayerRendering(avatar=createPlayerAvatar()){\n const render=R.render.bind(R);C.layers.enable(2);";
let runtime=fs.readFileSync(runtimeFile,'utf8').replace(/\r\n/g,'\n');
if(runtime.includes(old)){runtime=runtime.replace(old,updated);fs.writeFileSync(runtimeFile,runtime);}
if(!runtime.includes(updated))throw Error('Player renderer hook missing');
if(html.includes(old.replace(/\n/g,nl)))html=html.replace(old.replace(/\n/g,nl),updated.replace(/\n/g,nl));
if(!html.includes(updated.replace(/\n/g,nl)))throw Error('Embedded player hook missing');
html=optimizeLoaders(html);
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);
fs.writeFileSync(file,html);
console.log('Updated rendering recovery without resetting game state.');
