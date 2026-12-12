// Playwright fixture for independent feature tests. The new game path through the
// dream, allowance, bus and lessons is exercised separately in check-day-one.
module.exports=function storyCheckpoint({step='complete',cash=500,time=415}={}) {
  mainMenu.start('story');
  mainMenu.start('story',false,{
    version:1,location:'apartment',time,cash,bank:0,
    story:{chapter:1,dayOne:true,step,completed:step==='complete',allowance:cash>=500},
    needs:{readings:{hunger:100,thirst:100,toilet:100},digestion:0},
    inventory:playerInventory.snapshot(),alarm:gamePhone.alarm.snapshot(),
    clothes:{equipped:'casual',slots:[...playerClothing.slots],owned:[...playerClothing.owned]}
  });
};
