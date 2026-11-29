import fs from 'node:fs';
import path from 'node:path';

export function synchronizePhone(original,root,nl){
 let html=original;
 const normalize=value=>value.replace(/\r?\n/g,nl),read=name=>fs.readFileSync(path.join(root,name),'utf8').trim();
 function replace(before,after){
  before=normalize(before);after=normalize(after);if(html.includes(after))return;
  if(html.split(before).length!==2)throw Error('Missing or ambiguous phone hook: '+before.slice(0,100));html=html.replace(before,()=>after);
 }
 function embed(begin,end,source,anchor){
  const block=normalize([begin,source,end].join('\n')),first=html.indexOf(begin);
  if(first<0){replace(anchor,block+nl+anchor);return;}
  const last=html.indexOf(end,first);if(last<first)throw Error('Missing '+end);html=html.slice(0,first)+block+html.slice(last+end.length);
 }
 embed('/* BEGIN PHONE_STYLE */','/* END PHONE_STYLE */',read('assets/phone/phone.css'),'</style>');
 embed('// BEGIN PHONE_RUNTIME','// END PHONE_RUNTIME',[
  read('assets/phone/phone-camera.js'),read('assets/phone/phone-runtime.js'),
  'const gamePhone=createGamePhone();window.gamePhone=gamePhone;'
 ].join('\n'),'// BEGIN MAIN_MENU_RUNTIME');
 // Retain the embedded outfit pictures while refreshing the shared wallet getter.
 const shopFirst=html.indexOf('const TIKK_FORMAT='),shopEnd=html.indexOf('// END CLOTHING_SHOP',shopFirst);
 if(shopFirst<0||shopEnd<shopFirst)throw Error('Missing clothing wallet runtime');
 html=html.slice(0,shopFirst)+normalize(read('assets/shop/clothing-shop.js'))+nl+html.slice(shopEnd);
 replace(' if(window.inventoryUI?.opened)return null;',
  ' if(window.gamePhone?.opened)return null;\n if(window.inventoryUI?.opened)return null;');
 replace(' if(window.inventoryUI?.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}',
  ' if(window.gamePhone?.opened){playerSprint.update(0,false,false);clockFrame=null;gamePhone.render(t);return;}\n if(window.inventoryUI?.opened){playerSprint.update(0,false,false);clockFrame=null;R.render(activeWorld.scene,C);return;}');
 replace(" clothingStore.close();\n if(currentLocation==='apartment')momFamily.leave(clockElapsedMs,activeWorld.mom);",
  " clothingStore.close();window.gamePhone?.close();\n if(currentLocation==='apartment')momFamily.leave(clockElapsedMs,activeWorld.mom);");
 return html;
}
