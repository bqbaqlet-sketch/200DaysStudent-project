import './sync-backpack-inventory.mjs';
import './sync-pedestrians.mjs';
import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';
import {fileURLToPath} from 'node:url';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'..'),folder=path.join(root,'assets/items/currency'),file=path.join(root,fs.readdirSync(root).find(n=>n!=='index.html'&&n.endsWith('.html'))),original=fs.readFileSync(file,'utf8'),nl=original.includes('\r\n')?'\r\n':'\n',read=f=>fs.readFileSync(path.join(folder,f),'utf8').trim();let html=original;
const normalize=s=>s.replace(/\r?\n/g,nl);
function replace(before,after){before=normalize(before);after=normalize(after);if(html.includes(after))return;if(html.split(before).length!==2)throw Error('Missing currency hook: '+before.slice(0,100));html=html.replace(before,()=>after);}
function embed(begin,end,source,anchor){const a=html.indexOf(begin),block=normalize([begin,source,end].join('\n'));if(a<0)replace(anchor,block+'\n'+anchor);else{const b=html.indexOf(end,a);if(b<a)throw Error('Incomplete currency block');html=html.slice(0,a)+block+html.slice(b+end.length);}}
embed('/* BEGIN PLAYER_STATUS_STYLE */','/* END PLAYER_STATUS_STYLE */',read('player-status.css'),'</style>');
embed('// BEGIN TIKK_CURRENCY','// END TIKK_CURRENCY',[
 'const currencyAsset='+read('currency-asset.json')+';',read('cash-wallet.js'),read('currency-runtime.js'),read('player-status.js'),
 'const gameCash=createCashWallet();window.gameCash=gameCash;',
 'const gameMoney=createMoneyPickups();window.gameMoney=gameMoney;',
 'const playerStatus=createPlayerStatus();window.playerStatus=playerStatus;'
].join('\n'),'// BEGIN MAIN_MENU_RUNTIME');
replace(' if(busTransit?.aboard)return busTransit.target();',' if(busTransit?.aboard)return busTransit.target();\n const moneyTarget=window.gameMoney?.target();if(moneyTarget)return moneyTarget;');
replace('function completeInteraction(target){',"function completeInteraction(target){\n if(target.action==='pickupMoney'){cancelInteraction();window.gameMoney?.collect(target);updateInteraction(performance.now());return;}");
replace(' if(activeWorld.update)activeWorld.update(dt,{x:C.position.x,z:C.position.z,feet:feetY});',' if(activeWorld.update)activeWorld.update(dt,{x:C.position.x,z:C.position.z,feet:feetY});\n window.gameMoney?.update(dt);');
for(const script of html.matchAll(/<script\b[^>]*>([\s\S]*?)<\/script>/g))if(script[1].trim())new vm.Script(script[1]);
if(html!==original){const temporary=file+'.currency.tmp';fs.writeFileSync(temporary,html);for(let n=0;;n++){try{fs.renameSync(temporary,file);break;}catch(error){if(n===10)throw error;Atomics.wait(new Int32Array(new SharedArrayBuffer(4)),0,0,150);}}}
const index=path.join(root,'index.html');fs.writeFileSync(index,fs.readFileSync(index,'utf8').replace(/\?v=\d{8}-[a-z-]+/g,'?v=20261207-surface-contact'));
console.log('Synchronized rare cash pickups, separate cash wallet, watch gating and compact player HUD.');
