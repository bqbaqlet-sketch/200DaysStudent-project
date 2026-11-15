const fs=require('node:fs'),path=require('node:path'),{spawnSync}=require('node:child_process');
const names=['college1-checks.json','apartment-door-checks.json','courtyard-geometry-checks.json'];
const saved=names.map(name=>{const file=path.join(__dirname,name);return [file,fs.existsSync(file)?fs.readFileSync(file):null];});
try{const r=spawnSync(process.execPath,[path.join(__dirname,'run-checks.cjs')],{encoding:'utf8'});console.log(r.stdout);if(r.status!==0)throw Error(r.stderr||'Core checks failed');}
finally{for(const [file,bytes]of saved)if(bytes)fs.writeFileSync(file,bytes);}
