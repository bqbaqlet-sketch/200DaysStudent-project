function createPlayerStatus(){
 const panel=document.getElementById('hudPanel'),clock=document.getElementById('gameClock'),hud=document.getElementById('hud'),weather=document.getElementById('weatherBadge');
 const context=document.createElement('div');context.id='statusContext';panel.prepend(context);context.append(hud);if(weather)context.append(weather);
 const status=document.createElement('div');status.id='playerStatusHUD';status.setAttribute('aria-label','Баланс и время');context.after(status);
 const wallet=document.createElement('div');wallet.id='walletHUD';wallet.setAttribute('role','status');wallet.setAttribute('aria-label','Баланс в ТИККах');
 wallet.innerHTML='<span class="statusGlyph moneyGlyph" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"><path d="M5 6h17a2 2 0 0 1 2 2v13H5a3 3 0 0 1-3-3V8a3 3 0 0 1 3-3h15"/><path d="M24 11h-7v6h7M6 9h13"/><circle cx="19.5" cy="14" r=".8" fill="currentColor"/></svg></span><div class="statusReading"><span class="statusLabel">НАЛИЧНЫЕ</span><span class="moneyAmount"><strong id="moneyBalance">0</strong><span class="moneyUnit">ТИКК</span></span></div><span id="moneyGain" role="status" hidden></span>';
 const reading=document.createElement('span');reading.className='statusReading';reading.append(document.getElementById('clockTime'),document.getElementById('clockPhase'));
 const glyph=document.createElement('span');glyph.className='statusGlyph clockGlyph';glyph.setAttribute('aria-hidden','true');glyph.innerHTML='<svg viewBox="0 0 28 28" fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"><circle cx="14" cy="14" r="10"/><path d="M14 8v7l4 2"/></svg>';
 clock.prepend(glyph,reading);status.append(wallet,clock);
 let timer=null;
 function refresh(){document.getElementById('moneyBalance').textContent=TIKK_FORMAT.format(gameCash.balance);wallet.setAttribute('aria-label','Наличные: '+TIKK_FORMAT.format(gameCash.balance)+' ТИККов');}
 addEventListener('game:cash-change',event=>{
  refresh();const gain=document.getElementById('moneyGain');clearTimeout(timer);wallet.classList.remove('moneyReceived');gain.hidden=true;
  if(event.detail.reason==='pickup'){gain.textContent='+'+TIKK_FORMAT.format(event.detail.delta);gain.hidden=false;void wallet.offsetWidth;wallet.classList.add('moneyReceived');timer=setTimeout(()=>{gain.hidden=true;wallet.classList.remove('moneyReceived');},2200);}
 });
 refresh();playerInventory.updateClock();return {refresh};
}
