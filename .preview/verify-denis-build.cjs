const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
const backup=path.join(root,'.backups/before-denis-20261115-232709'),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const before=hash(fs.readFileSync(path.join(root,file)));
for(const script of ['scripts/prepare-denis.mjs','scripts/fit-denis-eyes.cjs','scripts/sync-denis.mjs']){const r=spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.stdout||script);console.log(script+' passed');}
const html=fs.readFileSync(path.join(root,file),'utf8');assert.equal(hash(Buffer.from(html)),before,'Full Denis preparation must be deterministic');
const blocks=s=>new Map([...s.matchAll(/\/\/ BEGIN ([A-Z0-9_]+)\r?\n[\s\S]*?\/\/ END \1/g)].map(m=>[m[1],m[0]])),old=blocks(fs.readFileSync(path.join(backup,file),'utf8')),current=blocks(html);let preserved=0;
for(const [id,block]of old){if(id==='WORLD_COLLISION_AUDIO')continue;assert.equal(hash(current.get(id)),hash(block),'Unexpected previous block change: '+id);preserved++;}
assert(preserved>35);assert(current.has('DENIS_108'));
for(const [name,source]of [['classroom-traffic.js','assets/characters/students/classroom-traffic.js'],['student-arrival-dependency.js','assets/characters/shared/student-arrival-dependency.js'],['college1-checks.json','.preview/college1-checks.json']])assert.equal(hash(fs.readFileSync(path.join(root,source))),hash(fs.readFileSync(path.join(backup,name))),name+' must remain unchanged');
console.log(JSON.stringify({deterministic:true,preservedBlocks:preserved,sharedRoutinesPreserved:true,collegeReportPreserved:true,sha256:before}));
