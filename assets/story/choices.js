// Layout shared by story conversations and confirmations. The caller owns the clock.
function makeGameDialogue(titleId,title=''){
  const box=document.createElement('div');
  box.className='gameDialogue';
  box.setAttribute('role','dialog');
  box.setAttribute('aria-modal','true');
  box.setAttribute('aria-labelledby',titleId);
  box.tabIndex=-1;
  box.innerHTML='<section><p class="dialoguePrompt"></p><div class="dialogueButtons"></div></section>';
  const prompt=box.querySelector('.dialoguePrompt');
  prompt.id=titleId;prompt.textContent=title;
  return box;
}
function dialogueButtons(box,options,select){
  const row=box.querySelector('.dialogueButtons');
  row.replaceChildren();
  box.dataset.count=String(options.length);
  const numeric=options.every(([,label])=>/^\d$/.test(label));
  box.dataset.numeric=String(numeric);
  return options.map(([value,label,disabled],i)=>{
    const button=document.createElement('button');
    button.type='button';
    button.dataset.key=numeric?label:String(i+1);
    button.setAttribute('aria-keyshortcuts',button.dataset.key);
    button.setAttribute('aria-label',label);
    const words=document.createElement('span');
    words.textContent=label;button.append(words);
    button.disabled=!!disabled;
    button.onclick=()=>{
      if(!button.disabled&&!button.hidden&&!box.hidden&&row.contains(button))select(value);
    };
    row.append(button);
    return button;
  });
}
function gameDialogueKey(box,event){
  const {code}=event;
  if(event.isComposing||event.altKey||event.metaKey||event.ctrlKey)return;
  const buttons=[...box.querySelectorAll('.dialogueButtons button:enabled:not([hidden])')];
  if(!buttons.length)return;
  if(/^(Digit|Numpad)\d$/.test(code)){
    event.preventDefault();
    if(!event.repeat)buttons.find(b=>b.dataset.key===code.slice(-1))?.click();
  }else if(['Tab','ArrowRight','ArrowLeft','ArrowDown','ArrowUp'].includes(code)){
    event.preventDefault();
    const at=buttons.indexOf(document.activeElement);
    const next=code==='Tab'?!event.shiftKey:code==='ArrowRight'||code==='ArrowDown';
    const i=at<0?(next?0:buttons.length-1):(at+(next?1:-1)+buttons.length)%buttons.length;
    buttons[i].focus();
  }else if(event.target===box&&['Space','Enter'].includes(code)){
    event.preventDefault();
    if(!event.repeat)buttons[0].focus();
  }
}
