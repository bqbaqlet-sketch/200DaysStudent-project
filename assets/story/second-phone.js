const collegeWeek=[
 ['Понедельник','Графика','Информатика','Английский язык'],
 ['Вторник','Математика','Информатика','Физкультура'],
 ['Среда','Информатика','Английский язык','Математика','Графика'],
 ['Четверг','Дизайн','Информатика','Английский язык','НВП'],
 ['Пятница','Информатика','Физкультура','Математика','Дизайн']
];
function schoolTimes(day,weekday){
 if(weekday===0||weekday===6)return [];
 if(day<=5)return [[480,520],[530,570]];
 return [[480,560],[570,weekday===5?655:650],[665,745],[755,835]].slice(0,collegeWeek[weekday-1].length-1);
}
function createClassPhone(story,advance){
 const alert=document.createElement('button');alert.id='secondAlert';alert.hidden=true;
 document.body.append(alert);
 let last=0,delay=0,remaining=0,chat=null,app=null;
 const posts=[
  ['Кира','kira','Всем привет! Тут только мы, без куратора 👀'],
  ['Богдан','bogdan','У вас тоже оценки появились?'],
  ['Маша','masha','Да! 92 по инфе, я сейчас весь дом разбужу 😭'],
  ['Миша','cat1','У меня 68… Один вопрос до четвёрки. ОДИН.'],
  ['Дима','student','А я зря поменял ответ про биты. 84.'],
  ['Влад','vlad','76. После этих кругов вообще цифры плохо вижу'],
  ['Соня','sonya','96! А я думала, таблицу запорола'],
  ['Алексей','alexey','80. Кто помнит, что задали по математике?'],
  ['Валя','cat2','Логарифмы. У меня 48, я пока учу, где тут пересдача'],
  ['Богдан','bogdan','У меня 72. Егор, глянь свои в SmartClass → Оценки'],
  ['Илья','','Ребят, а 88 точно четвёрка?'],
  ['Ксюша','','Да, мне с 88 тоже четвёрку поставили 😭'],
  ['Денис','','А я на последней секунде успел галочку поставить. Ровно 52'],
  ['Алан','','У кого 100? Признавайтесь'],
  ['Ева','','У меня 92. Два раза всё перепроверила'],
  ['Андрей','','Я перепроверил и два правильных на неправильные поменял…'],
  ['Борис','','64. Мамке скажу, что первым узнал, сколько в байте бит'],
  ['Саня','','Зато двадцать пять кругов у всех зачёт 🏃'],
  ['Кира','kira','Завтра информатика первой, английский второй. Будильники поставьте 😅']
 ];
 function discussion(){
  const replies=[
   ['Кира','kira','Кто тоже успел решить все логарифмы, а потом зашла Лариса? 🙋‍♀️'],
   ['Алексей','alexey','Я у кабинета математики ещё минут десять стоял. Спасибо, что написали, кстати'],
   ['Маша','masha','Лёш, мы думали, ты с нами вышел 😭 Любовь заболела. Давайте ей открытку от группы отправим?'],
   ['Валя','cat2','Я нарисую. Только пусть это не считается моей заявкой в старосты'],
   ['Соня','sonya','А я как раз хотела спросить. Вы за кого завтра?'],
   ['Кира','kira','Голосуйте за меня! Сделаю одно сообщение с домашкой по всем парам и закреплю.'],
   ['Влад','vlad','И будешь менять закреп каждые три минуты, как сегодня?'],
   ['Ксюша','','Я тоже иду. Если выберете меня, буду узнавать про отмены ДО того, как мы в автобус сядем.'],
   ['Кира','kira','Ты сегодня сама про отмену у меня спросила 🙃'],
   ['Ксюша','','Потому что ты создала группу и решила, что уже победила?'],
   ['Соня','sonya','Так, стоп. По минуте каждой завтра. Потом голосуем, как куратор сказала.'],
   ['Миша','cat1',story.reputation>0?'Может, Егор соберёт голоса? Ему я бы доверил.':'Давайте лучше анонимно, а то сейчас ещё из-за голосов переругаемся.']
  ];
  if(story.choices?.bogdanQuestion?.answer==='asked')replies.push(
   ['Денис','','Только микрофон Богдану не давайте. А то опять начнётся «А у вас есть парень?» 😂'],
   ['Маша','masha','У Полины такое лицо было… я до сих пор хихикаю'],
   ['Богдан','bogdan','Между прочим, First Conditional тоже я сказал. Это вы почему-то забыли'],
   ['Влад','vlad','If you ask again, you will answer first. Вот тебе и домашка']
  );
  replies.push(
   ['Богдан','bogdan',story.choices?.bogdanGrades?.answer==='help'?'Егор, завтра до пары разберём алгоритмы? Я про твоё предложение помню.':'А по инфе все три вида алгоритмов учить?'],
   ['Кира','kira','Линейные, ветвящиеся, циклические. И условные по английскому. Всё, закрепила!'],
   ['Ксюша','','Ладно, за закреп спасибо. Завтра всё равно голосуйте за меня 😌'],
   ['Валя','cat2','Открытку дорисовала. Утром покажу. Всем спокойной ночи!']
  );
  return replies;
 }
 function evening(){
  if(Number.isInteger(story.chatStart3))return;
  story.group=true;
  story.chatStart3=story.messages=Math.min(posts.length,story.messages||0);
  posts.splice(story.chatStart3,posts.length,...discussion());
  delay=.6;
 }
 if(Number.isInteger(story.chatStart3))posts.splice(story.chatStart3,posts.length,...discussion());
 function notice(title,body,destination){
  app=destination;remaining=6;
  alert.replaceChildren();
  const b=document.createElement('b');b.textContent=title;alert.append(b,document.createTextNode(body));
  alert.hidden=gamePhone.opened;
  const context=gameAudio?.context;
  if(context?.state!=='running'||gameAudio.debug.muted||!context.createOscillator)return;
  const gain=context.createGain(),at=context.currentTime;
  gain.connect(context.destination);
  const level=.047*gameAudio.debug.volumes.sfx;
  for(const [delay,hz] of [[0,740],[.108,988]]){
   const note=context.createOscillator(),start=at+delay;
   note.frequency.value=hz;note.connect(gain);
   gain.gain.setValueAtTime(0,start);
   gain.gain.linearRampToValueAtTime(level,start+.009);
   gain.gain.linearRampToValueAtTime(0,start+.105);
   note.start(start);note.stop(start+.108);
  }
 }
 alert.onclick=()=>{alert.hidden=true;remaining=0;if(gamePhone.open()||gamePhone.opened)gamePhone.show(app);};
 function invite(){
  if(story.group)return;
  story.group=true;story.messages=1;story.gradesPosted=true;delay=6.5;
  notice('WhatsApp · Без куратора','Кира добавила вас в группу.','whatsapp');
 }
 function renderPost(i){
  if(i===story.chatStart3){
   const day=document.createElement('div');day.className='groupEvent';day.textContent='3 сентября';
   chat.append(day);
  }
  const [name,id,body]=posts[i];
  const row=document.createElement('div');row.className='groupRow';
  const cat=id.startsWith('cat');
  story.postTimes??=[];
  const {hour,minute}=gameTime.get();
  story.postTimes[i]??=i<story.chatStart3?'Вчера':String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
  const photo=id?'<img alt="" src="assets/story/day-two/'+id+(cat?'.jpg':'.webp')+'">':name[0];
  row.innerHTML='<span class="groupPhoto" style="background:hsl('+(i*83%360)+' 43% 34%)">'+photo+
   (cat?'<strong>'+(id==='cat1'?'ЧЕГО':'ОЙ')+'</strong>':'')+'</span><p><b>'+name+'</b>'+body+'<time>'+story.postTimes[i]+'</time></p>';
  chat.append(row);
 }
 function whatsapp(content){
  if(!story.group)return false;
  content.innerHTML='<div class="secondGroup"><header><b>Без куратора</b><small>18 участников</small></header><div class="groupEvent">Кира добавила вас в группу</div></div>';
  chat=content.firstChild;
  for(let i=0;i<story.messages;i++)renderPost(i);
  content.scrollTop=content.scrollHeight;
  delay=1.2;story.readGroup=true;remaining=0;alert.hidden=true;
  advance();return true;
 }
 function tick(now){
  const dt=last?Math.max(0,Math.min(1,(now-last)/1000)):0;last=now;
  if(frontEnd.phase!=='game'||document.hidden||!story.group){alert.hidden=true;return;}
  remaining-=dt;
  alert.hidden=remaining<=0||gamePhone.opened||inventoryUI.opened||document.documentElement.classList.contains('storyScene');
  if(story.messages>=posts.length)return;
  const watching=gamePhone.opened&&gamePhone.app==='whatsapp'&&chat?.isConnected;
  const tonight=Number.isInteger(story.chatStart3);
  if(!tonight&&!watching&&story.messages>=3)return;
  delay-=dt;
  if(delay>0)return;
  const i=story.messages++;
  delay=tonight?1.68+(i%3)*.32:watching?2.05+(i%3)*.42:8;
  if(tonight){
   const {hour,minute}=gameTime.get();
   story.postTimes??=[];
   story.postTimes[i]=String(hour).padStart(2,'0')+':'+String(minute).padStart(2,'0');
  }
  if(watching){
   const content=chat.parentElement,follow=content.scrollHeight-content.clientHeight-content.scrollTop<45;
   renderPost(i);
   if(follow)content.scrollTop=content.scrollHeight;
   if(!tonight&&i>=3&&!story.discussed){story.discussed=true;advance();}
  }else if(!tonight||(i-story.chatStart3)%5===0)notice('WhatsApp · Без куратора',posts[i][0]+'. '+posts[i][2],'whatsapp');
  if(tonight&&story.messages===posts.length&&story.openedChat3)advance();
  if(tonight&&(story.messages===posts.length||(i-story.chatStart3)%4===0))playerNeeds.save();
 }
 function diary(slot,tab){
  slot.className='electronicDiary';
  if(tab==='schedule'){
   const staff={'Графика':'Айнура','Математика':'Любовь','Информатика':'Екатерина','Английский язык':'Полина','Дизайн':'Елена','НВП':'Анатолий','Физкультура':'Станислав'};
   const time=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
   const render=first=>collegeWeek.map(([day,...lessons],i)=>{
    const times=schoolTimes(first?i+1:i+8,i+1);
    return '<h4>'+day+' · '+(i+(first?1:8))+' сентября</h4>'+times.map(([a,b],j)=>
     '<section><time>'+time(a)+' – '+time(b)+'</time><b>'+lessons[j]+'</b><small>'+staff[lessons[j]]+(first&&i===1?' · 108':'')+'</small></section>').join('')+
     (first&&i===1?'<section>После перемены · Сбор на поле<small>Станислав · Спортивная площадка</small></section>':'');
   }).join('');
   slot.innerHTML='<b>1–5 сентября · Короткие пары</b>'+render(true)+'<details><summary>8–12 сентября</summary>'+render(false)+'</details>';
  }else if(tab==='tasks'){
   const tasks=[];
   if(story.mathDone)tasks.push('<h4>Математика</h4><section>Повторить определение логарифма. <small>Любовь · к следующей паре</small></section>');
   if(story.algorithmsHomework)tasks.push('<h4>Информатика</h4><section>Изучить алгоритмы и три их основных типа. <small>Екатерина · 3 сентября</small></section>');
   if(story.englishHomework)tasks.push('<h4>Английский язык</h4><section>Повторить Zero, First и Second Conditional. На следующей паре — устный опрос. <small>Полина · 3 сентября</small></section>');
   slot.innerHTML=tasks.join('')||'Заданий пока нет.';
  }else if(story.gradesPosted&&Number.isInteger(story.score)){
   const score=story.score;
   slot.innerHTML='<h4>2 сентября · Информатика</h4><section class="result">Входная работа<strong>'+score+' / 100</strong>Оценка «'+schoolGrade(score)+'»<small>Верно '+story.correct+' из 25 · Екатерина</small></section><section>Каждый верный ответ даёт 4 балла.<small>0–50 · 2 &nbsp; 51–69 · 3<br>70–89 · 4 &nbsp; 90–100 · 5</small></section>';
   story.sawGrade=true;advance();
  }else slot.textContent='Оценок пока нет.';
 }
 return {tick,invite,evening,whatsapp,diary,get caughtUp(){return story.messages>=posts.length;},reset(){alert.remove();chat=null;}};
}
