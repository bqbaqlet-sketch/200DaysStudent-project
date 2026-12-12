const NEEDS_DAY=1440;
const NEEDS_LIMITS={hunger:30*NEEDS_DAY,thirst:3*NEEDS_DAY};
const NEEDS_WARNINGS=[20,15,10,5];
const NEEDS_NAMES={hunger:'Голод',thirst:'Жажда',toilet:'Туалет'};
const NEEDS_CAUSES={hunger:'Герой погиб от истощения.',thirst:'Герой погиб от обезвоживания.',toilet:'Герой не успел воспользоваться туалетом.'};
const NEEDS_FOOD={
 'hot-dog':20,pizza:22,belyash:16,samsa:18,bun:10,sandwich:25,meal:36
};
const NEEDS_DRINKS={water:38,tea:28,juice:32};

function createNeedsState(){
 const readings={hunger:100,thirst:100,toilet:100};
 let digestion=0;
 const range=value=>Math.max(0,Math.min(100,value));
 function consume(name){
  if(Object.hasOwn(NEEDS_FOOD,name)){
   const meal=NEEDS_FOOD[name];readings.hunger=range(readings.hunger+meal);
   // Only food adds to the rate budget. Once it is digested, the gauge stops falling.
   digestion=Math.min(200,digestion+meal*1.75);
   if(name==='meal')readings.thirst=range(readings.thirst+22);
  }else if(Object.hasOwn(NEEDS_DRINKS,name))readings.thirst=range(readings.thirst+NEEDS_DRINKS[name]);
 }
 function advance(minutes){
  const before={...readings},toiletRate=100/(2*NEEDS_DAY);
  const remaining={hunger:before.hunger*NEEDS_LIMITS.hunger/100,thirst:before.thirst*NEEDS_LIMITS.thirst/100,
   toilet:digestion>=before.toilet?before.toilet/toiletRate:Infinity};
  const limit=Math.min(...Object.values(remaining)),time=Math.min(minutes,limit);
  const breakdown=minutes>=limit-1e-7?Object.keys(remaining).find(key=>remaining[key]===limit):null;
  for(const key of Object.keys(NEEDS_LIMITS))readings[key]=range(before[key]-time*100/NEEDS_LIMITS[key]);
  const processed=Math.min(digestion,time*toiletRate);digestion=Math.max(0,digestion-processed);
  readings.toilet=range(before.toilet-processed);
  if(breakdown)readings[breakdown]=0;
  const warnings=[];
  for(const level of NEEDS_WARNINGS)for(const key of Object.keys(readings)){
   if(before[key]>level&&readings[key]<=level)warnings.push({key,level});
  }
  return {time,breakdown,warnings};
 }
 function restore(saved){
  for(const key of Object.keys(readings))readings[key]=range(saved?.readings[key]??100);
  digestion=saved?.digestion??0;
 }
 function tutorial(kind){
  digestion=0;
  if(kind==='toilet')readings.toilet=0;
  if(kind==='lunch')readings.hunger=readings.thirst=0;
 }
 function useToilet(){readings.toilet=100;digestion=0;}
 return {consume,advance,restore,useToilet,tutorial,snapshot:()=>({readings:{...readings},digestion})};
}

function validNeedsState(value,lesson=false){
 return !!value?.readings&&Number.isFinite(value.digestion)&&value.digestion>=0&&value.digestion<=200&&
  Object.keys(NEEDS_NAMES).every(key=>Number.isFinite(value.readings[key])&&(lesson?value.readings[key]>=0:value.readings[key]>0)&&value.readings[key]<=100);
}
