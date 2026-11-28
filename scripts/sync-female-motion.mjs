import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),file=path.join(root,fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html')));
let html=fs.readFileSync(file,'utf8');const nl=html.includes('\r\n')?'\r\n':'\n';
function embed(begin,end,source,anchor){
 const block=[begin,source.trim(),end,''].join('\n').replace(/\r?\n/g,nl);
 if(html.includes(begin)){const a=html.indexOf(begin),b=html.indexOf(end,a);if(b<a)throw Error('Missing '+end);html=html.slice(0,a)+block+html.slice(b+end.length).replace(/^\r?\n/,'');}
 else{if(html.split(anchor).length!==2)throw Error('Ambiguous motion anchor');html=html.replace(anchor,block+nl+anchor);}
}
const shared=name=>fs.readFileSync(path.join(root,'assets/characters/shared',name),'utf8').trim();
embed('// BEGIN FEMALE_MOTION','// END FEMALE_MOTION','const femaleMotionClips='+shared('female-fbx-motion.json')+';\n'+shared('female-motion.js'),'function buildClassroomCharacter(');
embed('// BEGIN HAND_MOTION','// END HAND_MOTION',shared('hand-motion.js'),'// BEGIN FEMALE_MOTION');
embed('// BEGIN HEAD_SKIN','// END HEAD_SKIN',shared('head-skin.js'),'function buildClassroomCharacter(');
function hook(before,after){
 before=before.replace(/\n/g,nl);after=after.replace(/\n/g,nl);
 if(html.includes(after))return;
 if(html.split(before).length!==2)throw Error('Missing or ambiguous motion hook: '+before.slice(0,100));
 html=html.replace(before,()=>after);
}
hook(" geometry.setAttribute('skinIndex',new THREE.BufferAttribute(read(Uint8Array,vertices*4),4));\n const skinWeights=read(Uint8Array,vertices*4);",
 " const skinIndices=read(Uint8Array,vertices*4),skinWeights=read(Uint8Array,vertices*4);\n bindFaceToHead(positions,skinIndices,skinWeights,joints);\n geometry.setAttribute('skinIndex',new THREE.BufferAttribute(skinIndices,4));");
hook('const {x,y,z,flex,weight=1}=point;','const {x,y,z,flex=0,weight=1,rotation}=point;');
hook('  const bodyFromModel=new THREE.Matrix4().multiplyMatrices(hips.matrix,body.matrix).invert();',
 '  const bodyMatrix=new THREE.Matrix4().multiplyMatrices(hips.matrix,body.matrix);\n  const bodyRotation=new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().extractRotation(bodyMatrix));\n  const bodyFromModel=bodyMatrix.clone().invert();');
hook('   const wristTurn=upperTurn.clone().multiply(lowerTurn).invert().multiply(palm);',
 '   if(rotation)palm.copy(bodyRotation.clone().invert().multiply(rotation));\n   const wristTurn=upperTurn.clone().multiply(lowerTurn).invert().multiply(palm);');
const lap='  else if(restHandsInLap&&sitting>0)placeHands(sitting**3,sign=>({x:sign*.108,y:.627,z:.168,flex:.06}));';
hook(lap+'\n }',lap+'\n  for(const {elbow,hand} of limbs)shareWristTwist(elbow,hand);\n }');
hook('const model=buildClassroomCharacter(asset,id,standingHeight,cycleLength,{y:keyboard.y+.022,z:keyboard.z-restZ-wristOffset});',
 'const model=applyFemaleMotion(buildClassroomCharacter(asset,id,standingHeight,cycleLength,{y:keyboard.y+.022,z:keyboard.z-restZ-wristOffset}),asset,\'irina\');');

function syncCharacterRuntime(folder,script,start,end){
 const first=html.indexOf(start),last=html.indexOf(end,first);
 if(first<0||last<first)throw Error('Missing '+folder+' runtime');
 const runtime=fs.readFileSync(path.join(root,'assets/characters',folder,script),'utf8').trim().replace(/\r?\n/g,nl);
 html=html.slice(0,first)+runtime+nl+nl+html.slice(last);
}
syncCharacterRuntime('nvp-teacher','nvp-animation.js','const NVP_TEACHER=','// END NVP_TEACHER');
syncCharacterRuntime('medvedev','medvedev-animation.js','const MEDVEDEV=','// END MEDVEDEV_CHARACTER');
syncCharacterRuntime('bus-driver','driver-animation.js','// Driver pose is sampled from route time','// END BUS_DRIVER');
const larisa=fs.readFileSync(path.join(root,'assets/characters/larisa/larisa-runtime.js'),'utf8');
if(!html.includes('// BEGIN LARISA_ROUTINE')){const a=html.indexOf('function buildDirector110Routine('),b=html.indexOf('// BEGIN NVP_TEACHER',a);if(a<0||b<a)throw Error('Missing Larisa routine');html=html.slice(0,a)+'// BEGIN LARISA_ROUTINE'+nl+larisa.trim().replace(/\r?\n/g,nl)+nl+'// END LARISA_ROUTINE'+nl+nl+html.slice(b);}
else embed('// BEGIN LARISA_ROUTINE','// END LARISA_ROUTINE',larisa,'// BEGIN NVP_TEACHER');
new vm.Script(html.match(/<script>([\s\S]*?)<\/script>/)[1]);fs.writeFileSync(file,html);
// Retain each character's editable runtime as the source for its HTML block.
await import('./sync-kira.mjs');
await import('./sync-irina.mjs');
await import('./sync-clothing-seller.mjs');
await import('./sync-player-runtime.mjs');
await import('./prepare-mom.mjs');
console.log('Updated female walk cycles, wrist joints and kitchen grips');
