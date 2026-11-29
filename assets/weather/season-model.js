// The calendar begins on 1 September 2025. All weather is deterministic in
// game time, so visiting another location or seeking time never resets a storm.
const SEASON_NAMES={autumn:'Осень',winter:'Зима',spring:'Весна',summer:'Лето'};
const WEATHER_NAMES={clear:'Ясно',cloudy:'Облачно',rain:'Дождь',snow:'Снег'};
function seasonHash(value){let x=Math.imul(value^0x6d2b79f5,0x45d9f3b);x=Math.imul(x^(x>>>16),0x45d9f3b);return ((x^(x>>>16))>>>0)/4294967296;}
function seasonalDate(day){
 const date=new Date(Date.UTC(2025,8,Math.floor(day))),month=date.getUTCMonth(),year=date.getUTCFullYear();
 const season=month===11||month<2?'winter':month<5?'spring':month<8?'summer':'autumn';
 const startMonth={winter:11,spring:2,summer:5,autumn:8}[season],startYear=season==='winter'&&month<2?year-1:year;
 const start=Date.UTC(startYear,startMonth,1),end=Date.UTC(startYear,startMonth+3,1);
 return {date,month,year,season,seasonDay:1+(date-start)/86400000,seasonDays:(end-start)/86400000};
}
function seasonalRain(day){
 const calendar=seasonalDate(day),chance={autumn:.76,winter:.27,spring:.47,summer:.24}[calendar.season];
 if(calendar.season==='winter'&&calendar.seasonDay<=2)return null;
 if(seasonHash(day*31+7)>chance)return null;
 const start=(day-1)*1440+300+Math.floor(seasonHash(day*13+81)*860),duration=80+Math.floor(seasonHash(day*19+3)*210);
 return {start,end:start+duration,intensity:.38+seasonHash(day*7+14)*.62};
}
function seasonalState(absoluteMinute){
 const clamp=value=>Math.max(0,Math.min(1,value)),day=Math.floor(absoluteMinute/1440)+1,fraction=absoluteMinute%1440/1440;
 const calendar=seasonalDate(day),{season,seasonDay,seasonDays}=calendar,progress=(seasonDay-1+fraction)/seasonDays;
 const snowCover=season==='winter'?clamp((seasonDay-1+fraction)/2)*clamp((seasonDays-(seasonDay-1+fraction))/17):0;
 const openingSnow=season==='winter'&&seasonDay<=2;
 const rain=seasonalRain(day),raining=!!rain&&absoluteMinute>=rain.start&&absoluteMinute<rain.end;
 const type=openingSnow?'snow':raining?'rain':seasonHash(day*9+6)>.46?'cloudy':'clear';
 let lastRainEnd=-Infinity;
 for(let previous=Math.max(1,day-4);previous<=day;previous++){const event=seasonalRain(previous);if(event&&event.end<=absoluteMinute)lastRainEnd=Math.max(lastRainEnd,event.end);}
 const puddles=raining?1:clamp(1-(absoluteMinute-lastRainEnd)/(3*1440));
 const temperature=Math.round(({winter:-8,spring:5+progress*15,summer:25,autumn:18-progress*20}[season])+Math.sin(fraction*Math.PI*2-2)*3+(seasonHash(day*67)-.5)*8+(raining&&season==='winter'?10:0));
 const holiday=season==='winter'?clamp((seasonDay-5+fraction)/15)*clamp((63-seasonDay-fraction)/22):0;
 const snowmen=season==='winter'&&seasonDay>=10?clamp((seasonDay-9+fraction)/5)*snowCover:0;
 const flowers=season==='spring'?clamp((progress-.1)*1.5):season==='summer'?.9:0;
 return {...calendar,day,fraction,progress,absoluteMinute,type,description:WEATHER_NAMES[type],temperature,
  intensity:type==='snow'?.72:raining?rain.intensity:0,snowCover,puddles,lastRainEnd,holiday,snowmen,flowers,
  foliage:season==='winter'?.09:season==='spring'?.14+.86*clamp(progress*1.9):season==='summer'?1:1-.86*progress,
  ice:season==='winter'&&snowCover>.18&&temperature<=0?Math.min(1,.35+snowCover*.65):0,
  ended:calendar.date.getTime()>=Date.UTC(2026,6,15)};
}
