const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
const backup=path.join(root,'.backups/before-eva-20261115-181713');
const hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const before=hash(fs.readFileSync(path.join(root,file)));
for(const script of ['scripts/prepare-eva.mjs','scripts/fit-eva-eyes.cjs','scripts/sync-eva.mjs']){
 const r=spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.stdout||script);console.log(script+' passed');
}
const html=fs.readFileSync(path.join(root,file),'utf8');assert.equal(hash(Buffer.from(html)),before,'Full Eva preparation must be deterministic');
const blocks=s=>new Map([...s.matchAll(/\/\/ BEGIN ([A-Z0-9_]+)\r?\n[\s\S]*?\/\/ END \1/g)].map(m=>[m[1],m[0]]));
const old=blocks(fs.readFileSync(path.join(backup,file),'utf8')),current=blocks(html);let preserved=0;
for(const [id,block]of old){
 if(id==='WORLD_COLLISION_AUDIO')continue;
 const expected=id==='KSYUSHA_108'?block.replace('arrivalMinute:7*60+46','arrivalMinute:7*60+22'):block;
 assert.equal(hash(current.get(id)),hash(expected),'Previous block changed: '+id);preserved++;
}
assert(preserved>25);assert(current.has('EVA_108'));
console.log(JSON.stringify({deterministic:true,preservedBlocks:preserved,ksyushaChange:'07:46 to 07:22 only',sha256:before}));
