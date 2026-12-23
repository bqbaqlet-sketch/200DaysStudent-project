// One answer per question. The last column is the zero-based answer key.
const computingQuestions=[
 ['Сколько бит в одном байте?',['2','8','16','1024'],1],
 ['Какое устройство выводит изображение?',['Микрофон','Мышь','Монитор','Сканер'],2],
 ['Что выполняет команды программы?',['Процессор','Принтер','Клавиатура','Роутер'],0],
 ['Какой файл обычно содержит фотографию?',['plan.txt','work.xlsx','song.mp3','park.jpg'],3],
 ['Для чего нужна оперативная память?',['Печатать документы','Хранить данные работающих программ','Охлаждать процессор','Подключать сеть'],1],
 ['Чему равно двоичное число 101 в десятичной системе?',['3','4','5','6'],2],
 ['Сколько байтов в одном кибибайте (КиБ)?',['1024','1000','128','8'],0],
 ['Какое значение нельзя записать одной двоичной цифрой?',['0','1','2','Все можно'],2],
 ['Сколько различных значений можно закодировать тремя битами?',['3','6','9','8'],3],
 ['Что такое пиксель?',['Элемент растрового изображения','Единица времени','Вид архива','Команда печати'],0],
 ['Какая программа служит для просмотра веб-страниц?',['Архиватор','Калькулятор','Браузер','Текстовый редактор'],2],
 ['Какая комбинация клавиш в Windows копирует выделенный текст?',['Ctrl + V','Ctrl + C','Ctrl + Z','Ctrl + X'],1],
 ['Куда обычно попадает файл при обычном удалении с рабочего стола Windows?',['В загрузки','В буфер обмена','На флешку','В корзину'],3],
 ['Для чего нужна папка?',['Упорядочивать файлы','Увеличивать экран','Ускорять сеть','Запускать принтер'],0],
 ['Какой из адресов выглядит как адрес электронной почты?',['site.kz','egor@mail.kz','mail.kz/egor','192.168.1.1'],1],
 ['Как записывается адрес ячейки столбца C и строки 7?',['7C','C:7','C7','7:C'],2],
 ['С какого знака обычно начинается формула в Excel?',['#','?','&','='],3],
 ['В A1 записано 3, в B1 записано 4. Чему равно =A1+B1*2?',['11','14','10','24'],0],
 ['Как называют пересечение строки и столбца таблицы?',['Диапазон','Ячейка','Лист','Книга'],1],
 ['Какая диаграмма удобна для отображения долей одного целого?',['График','Точечная','Круговая','Поверхность'],2],
 ['Как называется точная последовательность действий для решения задачи?',['Драйвер','Папка','Шрифт','Алгоритм'],3],
 ['Какая конструкция позволяет повторить действие несколько раз?',['Цикл','Ветвление','Ввод','Комментарий'],0],
 ['Что напечатает команда Python print(2 ** 3)?',['6','8','9','23'],1],
 ['В каком случае выражение «А И Б» истинно?',['Только А истинно','Хотя бы одно истинно','Оба истинны','Оба ложны'],2],
 ['В переменную x записали 2. Три раза выполнили x = x + 2. Чему равен x?',['4','6','10','8'],3]
];
function schoolGrade(score){return score<51?2:score<70?3:score<90?4:5;}
function createComputingTest(layer,story,finish){
 const form=document.createElement('section');
 form.id='computingPaper';form.hidden=true;
 form.setAttribute('role','dialog');form.setAttribute('aria-label','Входной тест по информатике');
 layer.append(form);
 let page=0,last=null,remaining=900,confirm=null;
 form.onkeydown=event=>{
  event.stopPropagation();
  if(!confirm)return;
  if(event.code==='Escape'){event.preventDefault();dismiss();}
  else gameDialogueKey(confirm,event);
 };
 const count=()=>story.answers.filter(x=>x!=null).length;
 function timer(){
  const n=Math.ceil(remaining),text=[Math.floor(n/60),n%60].map(x=>String(x).padStart(2,'0')).join(':');
  const el=form.querySelector('time');if(!el)return;
  if(el.textContent!==text)el.textContent=text;
  el.classList.toggle('urgent',n<=60);
 }
 function draw(){
  const markup=computingQuestions.slice(page*5,page*5+5).map(([q,options],i)=>{
   const k=page*5+i;
   return '<fieldset><legend><b>'+(k+1)+'.</b> '+q+'</legend>'+options.map((a,j)=>
    '<label><input type="radio" name="q'+k+'" data-index="'+k+'" value="'+j+'" '+(story.answers[k]===j?'checked':'')+'><span>'+a+'</span></label>').join('')+'</fieldset>';
  }).join('');
  form.innerHTML='<header><b>Информатика</b><span id="answerCount">'+count()+' из 25</span><time></time><button data-submit>Сдать</button></header>'+
   '<div class="paperScroll"><article><small>TIMC &nbsp; / &nbsp; 1 курс <span>02.09.2025 &nbsp; · &nbsp; Лист '+(page+1)+' из 5</span></small>'+
   '<h2>Входная контрольная работа</h2><p>Студент <i>Егор Соколов</i> &emsp; Вариант 1</p><p>Отметьте один ответ на каждый вопрос.</p>'+markup+'</article></div>'+
   '<nav aria-label="Листы">'+[0,1,2,3,4].map(n=>'<button data-page="'+n+'" aria-pressed="'+(page===n)+'">'+(n+1)+'<small>'+story.answers.slice(n*5,n*5+5).filter(v=>v!=null).length+'/5</small></button>').join('')+
   (page<4?'<button data-page="'+(page+1)+'">Далее →</button>':'<button data-submit>Сдать</button>')+'</nav>';
  timer();
 }
 function askSubmit(){
  confirm=makeGameDialogue('submitTitle','Сдать работу?');
  confirm.classList.add('submitPaper');
  const detail=document.createElement('p');
  detail.className='dialogueDetail';detail.id='submitDetails';
  detail.textContent='Отвечено '+count()+' из 25. '+(count()<25?'За пропуски вы получите 0 баллов.':'Изменить ответы уже не получится.');
  confirm.querySelector('.dialoguePrompt').after(detail);
  confirm.setAttribute('aria-describedby',detail.id);
  const [back,done]=dialogueButtons(confirm,[[false,'Проверить'],[true,'Сдать']],yes=>yes?submit():dismiss());
  back.dataset.back='';done.dataset.done='';
  const trigger=document.activeElement;
  if(form.contains(trigger))confirm.returnFocus=trigger;
  for(const part of form.children)part.inert=true;
  form.append(confirm);confirm.focus({preventScroll:true});
 }
 function dismiss(){
  const trigger=confirm.returnFocus;
  confirm.remove();confirm=null;
  for(const part of form.children)part.inert=false;
  (trigger||form.querySelector('[data-submit]')).focus({preventScroll:true});
 }
 function close(){
  form.hidden=true;form.replaceChildren();last=confirm=null;
  document.documentElement.classList.remove('storyScene');
 }
 function submit(){
  if(form.hidden)return;
  story.correct=computingQuestions.reduce((n,q,i)=>n+Number(story.answers[i]===q[2]),0);
  story.score=4*story.correct;
  close();finish();
 }
 form.onchange=e=>{
  const i=Number(e.target.dataset.index);
  if(confirm||!Number.isInteger(i))return;
  story.answers[i]=Number(e.target.value);
  form.querySelector('#answerCount').textContent=count()+' из 25';
  form.querySelector('[aria-pressed=true] small').textContent=story.answers.slice(page*5,page*5+5).filter(x=>x!=null).length+'/5';
  checkpoint();
 };
 form.onclick=e=>{
  const b=e.target.closest('button');if(!b)return;
  if(confirm||!form.contains(b))return;
  if(b.dataset.page!=null){page=Number(b.dataset.page);draw();}
  if(b.hasAttribute('data-submit'))askSubmit();
  checkpoint();
 };
 function checkpoint(){
  story.testSeconds=remaining;story.sheet=page;
  window.playerNeeds?.save();
 }
 return {
  open(){
   resetInput();gamePhone.close();clockFrame=null;
   story.answers??=Array(25).fill(null);remaining=story.testSeconds??900;
   page=story.sheet??0;last=performance.now();confirm=null;
   document.documentElement.classList.add('storyScene');form.hidden=false;draw();checkpoint();
  },
  tick(now){
   clockFrame=null;
   if(document.hidden||sh>sw||renderingRecovery.blocked||frontEnd.phase!=='game'){last=null;return;}
   const old=remaining;
   remaining=Math.max(0,remaining-(last===null?0:Math.max(0,now-last)/1000));last=now;
   if(Math.floor(old/5)!==Math.floor(remaining/5)){
    clockElapsedMs=(1440+545+(900-remaining)/60)*REAL_MS_PER_GAME_MINUTE;publishGameClock();checkpoint();
   }
   timer();if(!remaining)submit();
  },
  suspend(){last=null;},close,get active(){return !form.hidden;}
 };
}
