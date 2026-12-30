const assert=require('node:assert/strict');
module.exports=function checkCollegeFive({w,d,run,tick,advance,verify,act,finish,position,pick,elapse,load,checkpoint}){
 const q=s=>d.querySelector(s);
 const step=(times=1)=>{for(let i=0;i<times;i++){elapse(355);advance();}};
 const access=()=>run("activeWorld.interactiveClassroomDoors.find(o=>o.number==='108').open");
 const start=structuredClone(checkpoint());
 const proto=w.HTMLMediaElement.prototype,play=proto.play,clips=[];
 proto.play=function(){
   const match=this.src.match(/day-five\/college\/(\d+)\.mp3/);
   if(match)clips.push([Number(match[1]),w.performance.now()]);
   if(this.src.endsWith('classic-start.mp3'))clips.push(['bell',w.performance.now()]);
   return play.call(this);
 };
 const played=()=>clips.map(c=>c[0]);
 const college=()=>run('activeWorld.roll108.today');
 const furniture=()=>run("activeWorld.bogdan108.root.parent.children.filter(o=>o.userData.desk108)");
 const branch=help=>{
 start.story.misha=help?'helped':'declined';
 start.story.choices={...start.story.choices,mishaLunch:{answer:start.story.misha,effect:help?'positive':'negative'}};
 clips.length=0;
 load(start);advance();finish();verify('follow5');
 assert.equal(furniture().length,24);
 assert(furniture().every(c=>c.position.y>1.21));
 assert(run("pupils108(activeWorld).filter(a=>a.root.visible).length===1"));
 assert(!run('activeWorld.campusCrowd?.actors.some(a=>a.root.visible)'));
 if(start.story.step==='reception5')assert.deepEqual(played(),[1,2,3]);
 position(21.2,-3.05);
 assert.notEqual(run("getInteractionTarget()?.door?.number"),'108');
 step(56);verify('door5');finish();
 assert(!access());assert(!q('.question').hidden);
 if(help)pick(0);
 else{elapse(9400);tick();assert(!q('.question').hidden);tick();assert(q('.question').hidden);}
 for(let i=0;i<12&&!q('.lock108');i++)tick();
 verify('lock5');assert(q('.lock108'));
 assert.equal(run('mainMenu.story.keyOffered5'),help);
 assert.deepEqual(played().slice(help?-2:-1),help?[4,5]:[6]);
 if(help){load(checkpoint());verify('lock5');assert.equal(d.querySelectorAll('.lock108').length,1);}
 for(let i=0;i<15;i++)q('.lock108 button').click();
 finish();verify('enter5');assert(access());
 position(21.45,-6.58);step(10);verify('chairs5');
 assert.equal(played().at(-1),7);
 const ledger=()=>run('mainMenu.story.chairs5');
 let reloaded=false;
 for(let i=0;i<66&&run('firstDay.step')==='chairs5';i++){
   const id=furniture().findIndex(c=>c.position.y>1.21);
   if(id>=0){
     const {x,z,side}=furniture()[id].userData.desk108;
     position(13.9+x-1.04,7.85-z-side*.285,-Math.PI/2);
     step();
     if(run('getInteractionTarget()?.action')==='lower108')act('lower108');
   }
   step(3);
   if(help&&!reloaded&&ledger().egor.length>=4){
     const before=ledger().egor.length+ledger().bogdan.length;
     load(checkpoint());advance();verify('chairs5');
     assert.equal(furniture().filter(c=>Math.abs(c.position.y)<1e-6).length,before);
     assert.equal(d.querySelectorAll('#pairProgress').length,1);reloaded=true;
   }
 }
 verify('beckon5');assert(!q('#pairProgress'));assert(ledger().egor.length&&ledger().bogdan.length);
 assert.equal(new Set([...ledger().egor,...ledger().bogdan]).size,24);
 assert(furniture().every(c=>Math.abs(c.position.y)<1e-6));
 finish();verify('back5');assert.equal(played().at(-1),8);
 position(15.87,-6.58);step();verify('visitors5');finish();verify('misha5');
 assert.deepEqual(played().slice(-2),[9,10]);
 for(const name of ['Валя','Маша','Богдан','Миша','Егор'])assert(college().here.includes(name),name);
 assert.equal(college().here.length,5);
 position(19.53,-6.54);step(16);verify('talk5');finish();verify('seat5');
 assert.deepEqual(played().slice(help?-6:-3),help?[11,12,13,14,15,'bell']:[11,16,'bell']);
 if(help)assert(clips.find(c=>c[0]===14)[1]-clips.find(c=>c[0]===13)[1]>=5000);
 assert.equal(run('mainMenu.story.mishaJoined5'),help);
 assert.equal(run('gameTime.get().minuteOfDay'),480);
 step(110);
 position(22.79,-7.68);step();act('readRoll108');
 assert(q('.rollView'));q('.rollView button').click();tick();
 assert.equal(college().here.length+college().sick.length,18);
 for(const name of college().sick)assert(!run("pupils108(activeWorld).find(a=>a.name==='"+name+"').root.visible"));
 assert(run('sickStudents108(5).join()!==sickStudents108(6).join()'));
 position(16.13,-7.94);step();act('sit108');verify('seated5');assert(run('firstDay.seated'));
 load(checkpoint());verify('seated5');assert(run('firstDay.seated'));
 console.log('PASS 108: '+(help?'help':'timeout')+', 24 chairs, register, Misha, bell and seat');
 };
 branch(true);branch(false);
 load(start);advance();finish();
 position(21.23,-3.07);step(55);finish();pick(1);tick();
 assert.equal(played().at(-1),6);
 assert.equal(run('mainMenu.story.keyOffered5'),false);
 load(start);
 proto.play=play;
};
