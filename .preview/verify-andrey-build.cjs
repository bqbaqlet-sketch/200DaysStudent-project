const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto'),{spawnSync}=require('node:child_process');
const root=path.resolve(__dirname,'..'),file=fs.readdirSync(root).find(f=>f!=='index.html'&&f.endsWith('.html'));
const backup=path.join(root,'.backups/before-andrey-20261115-215508'),hash=bytes=>createHash('sha256').update(bytes).digest('hex');
const before=hash(fs.readFileSync(path.join(root,file)));
for(const script of ['scripts/prepare-andrey.mjs','scripts/fit-andrey-eyes.cjs','scripts/sync-andrey.mjs']){
 const r=spawnSync(process.execPath,[script],{cwd:root,encoding:'utf8'});if(r.status!==0)throw Error(r.stderr||r.stdout||script);console.log(script+' passed');
}
const html=fs.readFileSync(path.join(root,file),'utf8');assert.equal(hash(Buffer.from(html)),before,'Full OBJ preparation must be deterministic');
const blocks=s=>new Map([...s.matchAll(/\/\/ BEGIN ([A-Z0-9_]+)\r?\n[\s\S]*?\/\/ END \1/g)].map(m=>[m[1],m[0]]));
const old=blocks(fs.readFileSync(path.join(backup,file),'utf8')),current=blocks(html);let preserved=0;
for(const [id,block]of old){if(id==='WORLD_COLLISION_AUDIO')continue;assert.equal(hash(current.get(id)),hash(block),'Previous block changed: '+id);preserved++;}
assert(preserved>30);assert(current.has('ANDREY_108'));
assert.equal(hash(fs.readFileSync(path.join(root,'.preview/college1-checks.json'))),hash(fs.readFileSync(path.join(backup,'college1-checks.json'))),'Existing local college report must stay unchanged');
console.log(JSON.stringify({deterministic:true,preservedBlocks:preserved,collegeReportPreserved:true,sha256:before}));
