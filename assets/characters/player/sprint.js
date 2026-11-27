const PLAYER_SPRINT = Object.freeze({
 duration: 8,
 cooldown: 5,
 restDelay: .75,
 restDuration: 4.5,
 indoorSpeed: 4.6,
 outdoorSpeed: 7
});

function createPlayerSprint(button, progress) {
 let stamina = 1;
 let recovery = 0;
 let rest = 0;
 let running = false;
 let pointer = null;
 let lastPercent = -1;
 let lastStatus = '';

 function release() {
  const id = pointer;
  pointer = null;
  if (id !== null && button.hasPointerCapture(id)) button.releasePointerCapture(id);
 }

 button.addEventListener('pointerdown', event => {
  event.preventDefault();
  event.stopPropagation();
  if (event.button !== 0 || pointer !== null || recovery > 0) return;
  pointer = event.pointerId;
  button.setPointerCapture(pointer);
 });
 for (const type of ['pointerup', 'pointercancel', 'lostpointercapture']) {
  button.addEventListener(type, event => {
   event.stopPropagation();
   if (event.pointerId === pointer) release();
  });
 }
 button.addEventListener('click', event => event.stopPropagation());
 button.addEventListener('pointermove', event => event.stopPropagation());
 button.addEventListener('contextmenu', event => event.preventDefault());
 addEventListener('blur', release);
 document.addEventListener('visibilitychange', () => { if (document.hidden) release(); });

 function paint(available) {
  const percent = Math.round(stamina * 100);
  if (percent !== lastPercent) {
   progress.setAttribute('stroke-dashoffset', String(100 - percent));
   button.dataset.full = String(percent === 100);
   lastPercent = percent;
  }
  const status = recovery > 0 ? 'recovering' : running ? 'running' : 'ready';
  if (status !== lastStatus) {
   button.dataset.state = status;
   button.setAttribute('aria-disabled', String(recovery > 0));
   lastStatus = status;
  }
  button.hidden = !available;
 }

 return {
  wantsRun(keyHeld, movement, available) {
   return available && recovery <= 0 && stamina > 0 && movement > .12 && (keyHeld || pointer !== null);
  },
  update(dt, actualRun, available) {
   running = actualRun;
   let justExhausted = false;
   if (recovery > 0) {
    recovery = Math.max(0, recovery - dt);
    stamina = 1 - recovery / PLAYER_SPRINT.cooldown;
   } else if (running) {
    rest = PLAYER_SPRINT.restDelay;
    stamina = Math.max(0, stamina - dt / PLAYER_SPRINT.duration);
    if (stamina <= 1e-8) {
     stamina = 0;
     recovery = PLAYER_SPRINT.cooldown;
     rest = 0;
     running = false;
     justExhausted = true;
    }
   } else if (rest > 0) {
    rest = Math.max(0, rest - dt);
   } else {
    stamina = Math.min(1, stamina + dt / PLAYER_SPRINT.restDuration);
   }
   if (!available) release();
   paint(available);
   return justExhausted;
  },
  clearInput() {
   release();
   running = false;
  },
  reset() {
   release();
   running = false;
   stamina = 1;
   recovery = rest = 0;
   paint(false);
  },
  get stamina() { return stamina; },
  get running() { return running; },
  get exhausted() { return recovery > 0; },
  get recoverySeconds() { return recovery; }
 };
}
