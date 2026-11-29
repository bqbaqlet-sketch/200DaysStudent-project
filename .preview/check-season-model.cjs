const fs=require('fs'),vm=require('vm'),assert=require('node:assert/strict');
const sandbox={Date,Math};vm.createContext(sandbox);vm.runInContext(fs.readFileSync('assets/weather/season-model.js','utf8'),sandbox);
const minute=(month,date,hour=0)=>Math.round((Date.UTC(month<8?2026:2025,month,date,hour)-Date.UTC(2025,8,1))/60000);
const state=(month,date,hour)=>sandbox.seasonalState(minute(month,date,hour));
assert.equal(state(11,1).type,'snow');assert.equal(state(11,1).snowCover,0);assert.equal(state(11,2).type,'snow');assert.equal(state(11,2).snowCover,.5);assert.notEqual(state(11,3).type,'snow');assert.equal(state(11,3).snowCover,1);
assert.equal(state(11,9).snowmen,0);assert(state(11,10).snowmen>0);assert(state(11,20).holiday>state(11,7).holiday);
assert(state(1,10).snowCover>state(1,20).snowCover&&state(1,20).snowCover>state(1,28).snowCover);assert.equal(state(2,1).snowCover,0);
assert.equal(state(2,1).season,'spring');assert(state(4,1).flowers>state(2,1).flowers);assert.equal(state(5,1).season,'summer');assert.equal(state(8,1).season,'autumn');
const autumn=Array.from({length:90},(_,i)=>sandbox.seasonalRain(i+1)).filter(Boolean).length,summer=Array.from({length:90},(_,i)=>sandbox.seasonalRain(274+i)).filter(Boolean).length;assert(autumn>summer*1.7);
// Exact three-day lifetime for an isolated rain, unaffected by intervening clear days.
let isolated=null;for(let day=1;day<310;day++){const rain=sandbox.seasonalRain(day);if(rain&&[1,2,3,4].every(shift=>!sandbox.seasonalRain(day+shift))){isolated=rain;break;}}
assert(isolated);assert.equal(sandbox.seasonalState(isolated.end).puddles,1);assert(Math.abs(sandbox.seasonalState(isolated.end+1440).puddles-2/3)<1e-8);assert.equal(sandbox.seasonalState(isolated.end+4320).puddles,0);
assert.equal(state(6,14,23).ended,false);assert.equal(state(6,15).ended,true);console.log('PASS seasonal calendar, snow timeline, thaw, props, flowers, rain frequency, 72-hour puddles and summer ending');
