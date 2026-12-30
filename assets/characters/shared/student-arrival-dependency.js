function gateStudentArrivalAfter(routine,predecessor,afterSeconds){
 if(!predecessor)return routine;
 const sourceStart=routine.arrivalMinute*REAL_MS_PER_GAME_MINUTE;
 const nominalStart=predecessor.arrivalMinute*REAL_MS_PER_GAME_MINUTE+predecessor.sequence.duration*1000+afterSeconds*1000;
 const update=routine.update,dependency={characterId:predecessor.root.name,phase:'seated',releasedAt:null,day:-1};
 let lastClock=null,day=-1;
 routine.arrivalMinute=nominalStart/REAL_MS_PER_GAME_MINUTE;routine.schedule.arrivalMinute=routine.arrivalMinute;
 routine.update=(clockMs,player,sync=false)=>{
  const dayMs=GAME_DAY_MINUTES*REAL_MS_PER_GAME_MINUTE,currentDay=Math.floor(clockMs/dayMs),dayBase=currentDay*dayMs;
  const reset=day!==currentDay||lastClock===null||clockMs<lastClock,seek=reset||sync||clockMs-lastClock>1500;
  if(reset){dependency.releasedAt=null;dependency.day=currentDay;day=currentDay;}
  lastClock=clockMs;
  if(predecessor.root.userData.sick108)dependency.releasedAt=dayBase+nominalStart;
  if(dependency.releasedAt===null&&predecessor.state.phase==='seated')dependency.releasedAt=seek?dayBase+nominalStart:clockMs+afterSeconds*1000;
  const waiting=dependency.releasedAt===null||clockMs<dependency.releasedAt;
  update(dayBase+sourceStart+(waiting?-1:clockMs-dependency.releasedAt),player,waiting||seek);
  if(waiting){routine.state.waitingFor=dependency.characterId;routine.root.userData.waitingFor=dependency.characterId;}
 };
 routine.dependency=dependency;return routine;
}
