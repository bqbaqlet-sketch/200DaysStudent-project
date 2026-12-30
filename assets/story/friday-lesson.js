const fridayGoals={
  greeting5:'Информатика · Кабинет 108',tools5:'Достань тетрадь и ручку.',topic5:'Запиши тему урока.',
  heading5:'Запиши дату и тему урока.',binary5:'Информатика · Бинарный поиск',notes5:'Закончи конспект.',
  curator5:'Выборы старосты',poll5:'Открой SmartClass на телефоне и проголосуй за старосту.',
  dismissal5:'Объявление куратора'
};
const fridaySpeech=[
 null,
 [9.483,[[0,'Добрый день, мой самый ненавистный класс.'],[4.77,'Как всегда, заполню таблицу.'],[7.1,'Пока сидите, отдохните от меня.']]],
 [5.643,[[0,'Итак, сегодняшняя тема — бинарный поиск.'],[4.15,'Записываем.']]],
 [14.107,[[0,'Так, рассаживаемся, закрыли вкладки с мемами!'],[5.18,'В прошлый раз мы затронули алгоритмы,'],[7.86,'а сегодня разберём один из самых красивых'],[10.8,'и полезных приёмов во всей информатике.']]],
 [20.611,[[0,'Представьте, вы открываете словарь на тысячу страниц'],[3.61,'и ищете слово на букву «С».'],[6.05,'Вы же не листаете с первой страницы по очереди.'],[9.09,'«А», «Аарон», «Аббат»…'],[12.28,'Вы открываете примерно середину.'],[14.56,'Видите «М» — значит, нужная страница правее.'],[18.19,'Левую половину выкидываете сразу.']]],
 [5.486,[[0,'Вот в этом и вся магия.'],[2.1,'На каждом шаге мы режем задачу пополам.']]],
 [42.763,[[0,'Массив обязательно должен быть отсортирован.'],[4.25,'Если числа перемешаны в хаосе, бинарный поиск вам соврёт.'],[8.6,'Алгоритм за четыре шага.'],[10.48,'Берём левую границу L — начало,'],[13.62,'и правую R — конец.'],[16.25,'Находим середину.'],[17.92,'mid = (L + R) // 2'],[21.67,'Сравниваем элемент в mid с тем, что ищем — target.'],[26.22,'Совпало? Ура, нашли! Возвращаем индекс.'],[29.6,'Target меньше — двигаем правую границу.'],[32.69,'R = mid − 1'],[34.2,'Target больше — двигаем левую границу.'],[37.52,'L = mid + 1'],[39.01,'Повторяем, пока L не больше R.']]],
 [8.438,[[0,'На миллионе элементов разница чудовищная.'],[3.59,'До миллиона шагов против примерно двадцати шагов.']]],
 [2.587,'Ну-ка, запишите…'],
 [2.848,'Добрый день, класс. Как спали?'],
 [3.318,'Извините, можете на пару минут выйти?'],
 [12.435,[[0,'Так, класс. Совсем забыла про старосту.'],[4.16,'Староста должна быть строгой, решительной, многозадачной.'],[8.83,'Как думаете, кто заслуживает стать старостой больше?']]],
 [1.881,'Миша заслуживает!'],[2.038,'Завали хлебало!'],
 [10.841,[[0,'Тише! Тише!'],[1.97,'Вот это мы сейчас и решим.'],[4.02,'В электронном дневнике теперь можно проголосовать за кого угодно.'],[7.86,'У кого больше голосов, тот и станет старостой.']]],
 [7.393,[[0,'Старосту объявим в понедельник.'],[3.3,'Сегодня не погода для физры, так что, думаю, вы пойдёте домой.']]],
 [5.565,[[.77,'Сына? Дома?'],[2.55,'Я немного приболела.'],[4.09,'Вынеси мусор.']]]
];
function fridayVoice(n,animate){
  const speaker=({12:'Богдан',13:'Миша',16:'Мама'})[n]||(n<=8?'Екатерина':'Айнура');
  return {id:'friday-'+n,file:'assets/story/day-five/friday/'+String(n).padStart(2,'0')+'.mp3',
    dialogue:[speaker,...fridaySpeech[n]],animate};
}
const fridayTopic='Пятое сентября\nИнформатика\nБинарный поиск';
const fridayNotes='Бинарный поиск работает в отсортированном массиве\nСначала отмечаем левую и правую границы и находим середину\nСравниваем средний элемент с искомым значением\nЕсли они равны возвращаем индекс\nЕсли цель меньше ищем слева иначе справа\nНа каждом шаге область поиска сокращается вдвое\nКогда границы пересеклись поиск окончен';
function fridayNotebook({scene,layer,story},isTitle,finish,animate){
  const body=isTitle?fridayTopic:fridayNotes;
  const goal=body.replace(/\n/g,' '),key=isTitle?'headingWritten5':'textWritten5';
  let pos=story[key]||0,left=story.noteSeconds5??180,last=0,finished=false;
  finished=pos>=goal.length;
  const panel=document.createElement('section');
  panel.className=isTitle?'copybook5 title5':'copybook5';
  panel.innerHTML=`<div class="paper5"><header><b>${isTitle?'Дата и тема':'Конспект'} · Информатика</b><time></time><strong></strong></header>
   <div class="inkTrack"><i></i></div><div class="inkSheet"><div class="inkText"></div></div>
   <footer><span>Печатай поверх светлых букв</span><button type="button">Клавиатура</button></footer>
   <input aria-label="Ввод текста в тетрадь" autocomplete="off" autocorrect="off" spellcheck="false" autocapitalize="off" inputmode="text"></div>`;
  layer.append(panel);
  const q=s=>panel.querySelector(s),input=q('input'),sheet=q('.inkSheet'),ink=q('.inkText');
  const letters=[];
  for(const word of body.split(/(\s)/u)){
    if(!word)continue;
    const chunk=document.createElement('span');chunk.className='inkWord';
    for(const ch of word){
      const letter=document.createElement('i');letter.textContent=/\s/.test(ch)?'\u00a0':ch;
      letters.push(letter);chunk.append(letter);
    }
    ink.append(chunk);
    if(word==='\n')ink.append(document.createElement('br'));
  }
  const status=q('footer span');
  function render(){
    const pct=Math.floor(100*pos/goal.length);
    q('strong').textContent=pct+'%';q('.inkTrack i').style.width=pct+'%';
    letters.forEach((c,i)=>c.className=i<pos?'written':i===pos?'next':'');
    const cursor=letters[pos];
    if(cursor){
      const y=cursor.offsetTop;
      if(y+cursor.offsetHeight>sheet.scrollTop+sheet.clientHeight-4||y<sheet.scrollTop)
        sheet.scrollTop=Math.max(0,y-sheet.clientHeight*.38);
    }
  }
  function type(ch){
    if(finished||pos===goal.length)return;
    if(ch==='Backspace'){pos=Math.max(0,pos-1);}
    else{
      const expected=goal[pos];
      if(ch.toLowerCase().replace('ё','е')!==expected.toLowerCase().replace('ё','е')){
        status.textContent=expected===' '?'Нажми пробел':'Следующая буква — «'+expected+'»';
        letters[pos].classList.add('miss');return;
      }
      pos++;status.textContent=goal[pos]===' '?'Пробел':'Продолжай писать';
    }
    story[key]=pos;render();
    if(pos===goal.length){finished=true;status.textContent='Записано';}
    if(pos%8===0||finished)playerNeeds.save();
  }
  const focus=()=>input.focus({preventScroll:true});
  panel.onclick=focus;
  input.onpaste=e=>e.preventDefault();input.ondrop=e=>e.preventDefault();
  input.onbeforeinput=e=>{
    if(e.inputType==='deleteContentBackward'){e.preventDefault();type('Backspace');}
  };
  input.oninput=e=>{
    if(e.isComposing)return;
    const value=input.value;input.value='';
    if(e.inputType==='insertFromPaste'||e.inputType==='insertFromDrop')return;
    for(const ch of value)type(ch);
  };
  input.onkeydown=e=>{
    e.stopPropagation();
    if(e.key==='Enter'||e.key==='Backspace'){e.preventDefault();type(e.key==='Enter'?' ':'Backspace');}
  };
  render();
  function clock(){
    const seconds=Math.ceil(left);
    q('time').textContent=isTitle?'Без таймера':Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');
  }
  clock();
  scene.sequence([{...scene.wait(Infinity,(_,s)=>{
    animate(s,pos/goal.length);
    if(isTitle||finished)return;
    const prev=left;left=Math.max(0,left-(s-last));last=s;story.noteSeconds5=left;
    if(Math.ceil(prev)!==Math.ceil(left))clock();
    if(Math.floor(prev/3)!==Math.floor(left/3))playerNeeds.save();
    if(!left){finished=true;status.textContent='Время вышло';}
  }),typing:true,key(e){
    if(e.ctrlKey||e.altKey||e.metaKey)return;
    if(e.key?.length===1||e.key==='Backspace')type(e.key);
    if(e.key==='Enter')type(' ');
  },completed:()=>finished}],()=>{
    if(!isTitle)story.notesPercent5=Math.floor(100*pos/goal.length);
    panel.remove();finish();
  });
  focus();
  return panel;
}
function paintSearch5(board,n,s){
  board.display(({box,text,path})=>{
    const dark='#173e47',green='#116e66',amber='#f6c16b';
    box(0,0,1280,604,'#fbf8ed');
    box(0,0,1280,78,dark);text('Бинарный поиск',46,54,43,'#fff6e5');
    text('05.09   /   ИНФОРМАТИКА',1226,49,24,'#b2e8d9','600','right');
    for(const [i,y] of [85,93].entries()){
      const end=45+393*THREE.MathUtils.clamp((n===3?s:18)-10-i,0,1);
      path([[45,y],[end,y]],'#b75036',5);
    }
    if(n===3)return;
    if(n===4){
      text('Словарь  ·  1000 страниц',57,176,45,dark);
      text('Ищем слово на букву «С»',57,235,35,green);
      const right=s>=14.48;
      for(const [i,k] of ['А','Б','В','Г','Д','И','К','М','Н','О','П','Р','С','Т','У'].entries()){
        const x=51+i*79;
        box(x,290,72,78,i===7&&s>=12?amber:i===12&&right?green:right&&i<7?'#dfdfd7':'#d2e8df',8);
        text(k,x+35,344,39,i===12&&right?'white':dark,'600','center');
      }
      if(right){text('«М» раньше «С»   →   ищем справа',636,470,36,green,'600','center');path([[48,328],[597,328]],'#b86154',4);}
      return;
    }
    const t=n<6?-1:n===6?s:44;
    for(const [i,a] of [2,5,8,12,16,23,38].entries()){
      if(n===5&&s<i*.34)continue;
      const middle=i===3&&(n>5||s>2.6),x=44+i*118;
      box(x,121,110,71,middle?amber:'#d7e9e3',8);
      text(String(a),x+55,172,43,dark,'700','center');
      text(['L','','','mid','','','R'][i],x+55,223,26,green,'600','center');
    }
    if(t<0)return;
    text('Массив отсортирован',43,273,33,green);
    const lines=[[10.4,'1    Задаём границы L и R'],[16,'2    mid = (L + R) // 2'],[21.45,'3    Сравниваем a[mid] и target'],[26,'      Равны   →   вернуть mid'],[29.5,'      target < a[mid]   →   R = mid − 1'],[34,'      target > a[mid]   →   L = mid + 1'],[39,'4    Повторяем, пока L ≤ R']];
    lines.forEach(([at,label],i)=>{if(t>=at)text(label,45,323+41*i,31,dark,'500');});
    if(t>=42.76){
      box(885,121,353,433,'#e7eee6',16);
      text('В худшем случае',905,172,29,green);
      for(const [i,l] of ['Линейный поиск','до N сравнений','Бинарный поиск','≈ log₂(N) сравнений'].entries())
        text(l,905,227+i*48,27,i%2?green:dark);
      if(n>6){text('N = 1 000 000',905,457,30,dark);text('1 000 000  /  ≈ 20',905,515,32,'#ac512a');}
    }
  });
}
