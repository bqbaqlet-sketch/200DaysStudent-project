const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
const backup=path.join(root,'.backups/before-alan-20261115-222720'),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const before=hash(fs.readFileSync(path.join(root,file)));
for(const script of ['scripts/prepare-alan.mjs','scripts/fit-alan-eyes.cjs','scripts/sync-alan.mjs']){const r=spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.stdout||script);console.log(script+' passed');}
const html=fs.readFileSync(path.join(root,file),'utf8');assert.equal(hash(Buffer.from(html)),before,'Full Alan preparation must be deterministic');
const blocks=s=>new Map([...s.matchAll(/\/\/ BEGIN ([A-Z0-9_]+)\r?\n[\s\S]*?\/\/ END \1/g)].map(m=>[m[1],m[0]])),old=blocks(fs.readFileSync(path.join(backup,file),'utf8')),current=blocks(html);let preserved=0;
for(const [id,block]of old){
 if(id==='WORLD_COLLISION_AUDIO')continue;
 if(id==='BORIS_108'){const prefix=s=>s.slice(0,s.indexOf('function buildBorisRoutine('));assert.equal(hash(prefix(current.get(id))),hash(prefix(block)),'Boris geometry, eyes and model animations must stay unchanged');continue;}
 let expected=block;
 if(id==='ANDREY_108')expected=expected.replace('arrivalMinute:7*60+12','arrivalMinute:7*60+2');
 if(id==='STUDENT_LOCOMOTION')expected=expected.replace("const radius=other.userData.routinePhase==='seated'?.53:.64;","const radius=(other.userData.routinePhase==='seated'||root.userData.chairManeuver||other.userData.chairManeuver) ? .53 : .64;");
 assert.equal(hash(current.get(id)),hash(expected),'Unexpected previous block change: '+id);preserved++;
}
assert(preserved>30);assert(current.has('ALAN_108')&&current.has('STUDENT_ARRIVAL_DEPENDENCY'));assert(html.includes('root.userData.chairManeuver=next>='));
assert.equal(hash(fs.readFileSync(path.join(root,'.preview/college1-checks.json'))),hash(fs.readFileSync(path.join(backup,'college1-checks.json'))));
console.log(JSON.stringify({deterministic:true,verifiedPreviousBlocks:preserved,borisModelPreserved:true,collegeReportPreserved:true,sha256:before}));
