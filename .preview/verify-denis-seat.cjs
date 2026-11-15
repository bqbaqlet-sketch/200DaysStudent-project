const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict'),{createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),backup=path.join(root,'.backups/before-denis-next-to-ilya-20261116'),file=fs.readdirSync(root).find(f=>f.endsWith('.html')&&f!=='index.html');
const current=fs.readFileSync(path.join(root,file),'utf8'),previous=fs.readFileSync(path.join(backup,file),'utf8'),hash=s=>createHash('sha256').update(s).digest('hex');
const pattern=/\/\/ BEGIN ([A-Z0-9_]+)\r?\n[\s\S]*?\/\/ END \1/g,blocks=s=>new Map([...s.matchAll(pattern)].map(m=>[m[1],m[0]])),old=blocks(previous),now=blocks(current);
const seatBefore='seat:{tableX:3.25,tableZ:15.51,side:-1}',seatAfter='seat:{tableX:6.65,tableZ:15.51,side:1}';
const routeBefore='seatSide:1,aisleOffset:.82,passingOffset:.285',routeAfter='seatSide:-1,aisleOffset:.82,passingOffset:.24';
let preserved=0;for(const [name,block]of old){let expected=block;if(name==='DENIS_108')expected=expected.replace(seatBefore,seatAfter);else if(block.includes('function buildFrontStudentRoutine('))expected=expected.replace(routeBefore,routeAfter);else preserved++;assert.equal(hash(now.get(name)),hash(expected),'Unexpected character block change: '+name);}
assert.equal(current.replace(pattern,''),previous.replace(pattern,''),'World layout and unrelated code must stay unchanged');
for(const [source,before,after]of [['assets/characters/denis/denis-runtime.js',seatBefore,seatAfter],['assets/characters/student-front108/student-runtime.js',routeBefore,routeAfter]])assert.equal(fs.readFileSync(path.join(root,source),'utf8'),fs.readFileSync(path.join(backup,source),'utf8').replace(before,after));
assert.equal(hash(fs.readFileSync(path.join(root,'.preview/college1-checks.json'))),hash(fs.readFileSync(path.join(backup,'.preview/college1-checks.json'))));
const report=JSON.parse(fs.readFileSync(path.join(__dirname,'denis-seat-qa/report.json')));assert.deepEqual(report.table,[6.65,15.51,1]);assert.deepEqual(report.ilya,[6.65,15.51,-1]);assert.deepEqual(report.offset.map(x=>Math.round(x*100)),[0,0,57]);
const arrivals=JSON.parse(fs.readFileSync(path.join(__dirname,'student-arrivals-qa/report.json')));for(const name of ['normal','slowFrames','hallBlocked','doorBlocked'])assert(arrivals[name].allSeated&&arrivals[name].minimum>.53);assert(arrivals.mobile.length===2&&arrivals.errors.length===0);
console.log(JSON.stringify({preservedBlocks:preserved,onlyDenisSeatAndIlyaApproachChanged:true,all16Routes:true,sameDesk:true,collegeReportPreserved:true}));
