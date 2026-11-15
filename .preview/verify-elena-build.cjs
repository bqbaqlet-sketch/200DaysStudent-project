const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
const backup=path.join(root,'.backups/before-elena-20261115'),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const before=hash(fs.readFileSync(path.join(root,file)));
for(const script of ['scripts/prepare-elena.mjs','scripts/fit-elena-eyes.cjs','scripts/sync-elena.mjs']){const r=spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.stdout||script);console.log(script+' passed');}
const html=fs.readFileSync(path.join(root,file),'utf8');assert.equal(hash(Buffer.from(html)),before,'Full Elena preparation must be deterministic');
const blocks=s=>new Map([...s.matchAll(/\/\/ BEGIN ([A-Z0-9_]+)\r?\n[\s\S]*?\/\/ END \1/g)].map(m=>[m[1],m[0]])),old=blocks(fs.readFileSync(path.join(backup,file),'utf8')),current=blocks(html);let preserved=0;
for(const [id,block]of old){if(id==='WORLD_COLLISION_AUDIO'){assert.equal(current.get(id),block.replace('world.denis108,world.alan108','world.elena110,world.denis108,world.alan108'));continue;}assert.equal(hash(current.get(id)),hash(block),'Unexpected previous block change: '+id);preserved++;}
assert(preserved>=39);assert(current.has('ELENA_110'));
for(const source of ['assets/characters/nvp-teacher/nvp-animation.js','assets/characters/students/classroom-traffic.js','assets/characters/shared/female-motion.js','.preview/college1-checks.json'])assert.equal(hash(fs.readFileSync(path.join(root,source))),hash(fs.readFileSync(path.join(backup,source))),source+' must remain unchanged');
console.log(JSON.stringify({deterministic:true,preservedBlocks:preserved,previousRoutinesPreserved:true,collegeReportPreserved:true,sha256:before}));
