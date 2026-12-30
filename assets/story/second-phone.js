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
 function fridayChat(){
  if(story.chatStart5==null){
    story.group=true;story.chatStart5=story.messages=posts.length;delay=.6;
  }
  posts.splice(story.chatStart5,posts.length,...[
    ['Кира','У всех дневник закрыл голосование? Я в последнюю секунду нажала'],
    ['Саня','Я вообще только фамилии успел прочитать'],
    ['Маша','Ставлю на Ульяну. Она даже пока болеет расписание раньше всех узнаёт'],
    ['Ульяна','Так вот почему за утро 34 сообщения 😭'],
    ['Валя','Если ты староста, первое задание — узнать, когда физра В ЗАЛЕ'],
    ['Богдан','У меня был другой кандидат'],
    ['Миша','Я тебя заблокирую'],
    ['Илья','Кстати по инфе. У кого последняя строчка есть?'],
    ['Алексей','Границы пересеклись — дальше искать нечего'],
    ['Дима','А если массив изначально вперемешку?'],
    ['Ксюша','Тогда сначала сортируй. Она два раза сказала'],
    ['Борис','У меня за три минуты почерк стал как у врача'],
    ['Денис','Дайте угадаю, на следующей паре тест'],
    ['Соня','Давайте хоть до понедельника про тесты забудем'],
    ['Ева','Я за. И пускай староста напомнит про сменку'],
    ['Андрей','Мы ещё даже не знаем кто это 😂'],
    ['Алан','В понедельник Айнура скажет'],
    ['Влад','Ладно, всем хороших выходных!']
  ].map(([name,msg])=>[name,name==='Богдан'?'bogdan':'',msg]));
 }
 if(story.chatStart5!=null)fridayChat();
 const messages4=()=>[
   ['Айнура','Группа, посмотрела оценки. У всех есть слабые места, а у некоторых совсем плохие баллы. Пожалуйста, исправьте их.'],
   ['Андрей','А конспект ещё можно донести? Я сегодня только дату успел написать.'],
   ['Айнура','Допиши и принеси на следующую пару. Остальные тетради тоже проверю.'],
   ['Кира','Могу скинуть фото доски. Только скажите, кому нужно.'],
   ['Саня',story.hint4==='code'?'Я теперь даже в рецепте вижу алгоритм. Спасибо за подсказку, Егор!':
     story.hint4==='home'?'Так, про детскую площадку забудьте, пожалуйста 😭':'А где всё-таки живёт алгоритм?'],
   ['Влад','В коде, математике и быту. Дим, я тебе ещё примеры отправил.'],
   ['Богдан',story.answer4===4?'Егор, извини за четвёрку. Я типы алгоритмов с четырьмя принципами дизайна перепутал.':
     story.answer4===3?'Егор, хорошо, что ты меня не послушал. Их всё-таки три 😅':'Три типа. Теперь я это на всю жизнь запомнил.']
 ];
 let official=false,newsDelay=0;
 function news(){
   story.group=true;
   story.newsIndex4??=0;
   newsDelay=0;
 }
 function switchChat(content,timc){
   official=timc;
   content.innerHTML='<div class="secondGroup"><header><nav><button type="button">Без куратора</button><button type="button">Группа TIMC</button></nav><small></small></header></div>';
   chat=content.firstChild;
   chat.querySelectorAll('button').forEach((b,i)=>{
     b.setAttribute('aria-pressed',String(!!i===timc));
     b.onclick=()=>switchChat(content,!!i);
   });
   chat.querySelector('small').textContent=timc?'19 участников · Айнура, куратор':story.chatStart5==null?'18 участников':'19 участников';
   if(timc){
     chat.insertAdjacentHTML('beforeend','<div class="groupEvent">4 сентября · Айнура добавила вас в группу</div>');
     messages4().slice(0,story.timc4).forEach(([name,body],i)=>{
       const face=name==='Айнура'?'#24665e':'#425d88';
       chat.insertAdjacentHTML('beforeend','<div class="groupRow"><span class="groupPhoto" style="background:'+face+'">'+name[0]+'</span><p><b>'+name+'</b>'+body+'<time>20:0'+i+'</time></p></div>');
     });
   }else{
     chat.insertAdjacentHTML('beforeend','<div class="groupEvent">Кира добавила вас в группу</div>');
     for(let i=0;i<Math.min(story.messages,posts.length);i++)renderPost(i);
   }
   content.scrollTop=content.scrollHeight;
 }
 function newsTick(dt){
   if(story.newsIndex4==null||story.newsDone4||document.hidden||frontEnd.phase!=='game'||window.firstDay?.busy)return;
   if((newsDelay-=dt)>0)return;
   const i=story.newsIndex4++;
   const messages=messages4();
   if(i<2){
     const title=i?'Информатика':'Дизайн';
     notice('SmartClass · '+title,(i?story.computingScore4:story.designScore4)+' из 100 · '+(i?'Устный опрос':'Конспект'),'smartclass');
     const slot=document.querySelector('#phoneContent .electronicDiary');
     if(slot&&gamePhone.opened&&gamePhone.app==='smartclass'&&document.querySelector('[data-school-tab="grades"][aria-pressed="true"]')){
       diary(slot,'grades');
     }
     newsDelay=4;
   }else{
     story.timc4=i-1;
     const [author,body]=messages[i-2];
     if(gamePhone.opened&&gamePhone.app==='whatsapp'&&chat?.isConnected){
       if(official||i===2)switchChat(chat.parentElement,true);
     }else if(i===2||i===5||i===8)notice('WhatsApp · Группа TIMC',i===2?'Айнура добавила вас в группу.':author+' · '+body,'whatsapp');
     newsDelay=2.5;
     if(story.timc4>=messages.length)story.newsDone4=true;
   }
   playerNeeds.save();
 }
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
  if(i===story.chatStart5){
   const day=document.createElement('div');day.className='groupEvent';day.textContent='5 сентября';chat.append(day);
  }else if(i===story.chatStart3){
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
  if(story.timc4||story.chatStart5!=null){switchChat(content,story.chatStart5==null);remaining=0;alert.hidden=true;return true;}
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
  newsTick(dt);
  alert.hidden=remaining<=0||gamePhone.opened||inventoryUI.opened||document.documentElement.classList.contains('storyScene');
  if(story.messages>=posts.length)return;
  const watching=gamePhone.opened&&gamePhone.app==='whatsapp'&&chat?.isConnected;
  const tonight=story.chatStart5!=null||Number.isInteger(story.chatStart3);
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
  }else if(!tonight||(i-(story.chatStart5??story.chatStart3))%5===0)notice('WhatsApp · Без куратора',posts[i][0]+'. '+posts[i][2],'whatsapp');
  if(tonight&&story.messages===posts.length&&story.openedChat3)advance();
  if(tonight&&(story.messages===posts.length||(i-(story.chatStart5??story.chatStart3))%4===0))playerNeeds.save();
 }
 function diary(slot,tab){
  slot.className='electronicDiary';
  if(tab==='schedule'){
   const staff={'Графика':'Айнура','Математика':'Любовь','Информатика':'Екатерина','Английский язык':'Полина','Дизайн':'Елена','НВП':'Анатолий','Физкультура':'Станислав'};
   const time=t=>String(Math.floor(t/60)).padStart(2,'0')+':'+String(t%60).padStart(2,'0');
   const render=first=>collegeWeek.map(([day,...lessons],i)=>{
    const times=schoolTimes(first?i+1:i+8,i+1);
    return '<h4>'+day+' · '+(i+(first?1:8))+' сентября</h4>'+times.map(([a,b],j)=>
     '<section><time>'+time(a)+' – '+time(b)+'</time><b>'+lessons[j]+'</b><small>'+(first&&i===3&&j===0?'Айнура · 108':staff[lessons[j]]+(first&&i===1?' · 108':''))+'</small></section>').join('')+
     (first&&i===1?'<section>После перемены · Сбор на поле<small>Станислав · Спортивная площадка</small></section>':'');
   }).join('');
   slot.innerHTML='<b>1–5 сентября · Короткие пары</b>'+render(true)+'<details><summary>8–12 сентября</summary>'+render(false)+'</details>';
  }else if(tab==='tasks'){
   const tasks=[];
   if(story.mathDone)tasks.push('<h4>Математика</h4><section>Повторить определение логарифма. <small>Любовь · к следующей паре</small></section>');
   if(story.algorithmsHomework)tasks.push('<h4>Информатика</h4><section>Изучить алгоритмы и три их основных типа. <small>Екатерина · 3 сентября</small></section>');
   if(story.englishHomework)tasks.push('<h4>Английский язык</h4><section>Повторить Zero, First и Second Conditional. На следующей паре — устный опрос. <small>Полина · 3 сентября</small></section>');
   slot.innerHTML=tasks.join('')||'Заданий пока нет.';
  }else if((story.gradesPosted&&Number.isInteger(story.score))||story.newsIndex4>0){
   const score=story.score;
   const result=(subject,name,score,teacher)=>'<h4>4 сентября · '+subject+'</h4><section class="result">'+name+'<strong>'+score+' / 100</strong>Оценка «'+schoolGrade(score)+'»<small>'+teacher+'</small></section>';
   slot.innerHTML=(story.newsIndex4>0?result('Дизайн','Конспект',story.designScore4,'Айнура'):'')+
     (story.newsIndex4>1?result('Информатика','Устный опрос',story.computingScore4,'Екатерина'):'')+
     (Number.isInteger(score)?'<h4>2 сентября · Информатика</h4><section class="result">Входная работа<strong>'+score+' / 100</strong>Оценка «'+schoolGrade(score)+'»<small>Верно '+story.correct+' из 25 · Екатерина</small></section><section>Каждый верный ответ даёт 4 балла.<small>0–50 · 2 &nbsp; 51–69 · 3<br>70–89 · 4 &nbsp; 90–100 · 5</small></section>':'');
   story.sawGrade=true;advance();
  }else slot.textContent='Оценок пока нет.';
  if(story.ballot5){
    renderBallot5(slot,story);
    if(story.ballot5.released)slot.querySelector('.leader5 b').textContent='Староста · '+story.ballot5.winner;
  }
 }
 return {tick,invite,evening,fridayChat,news,whatsapp,diary,get caughtUp(){return story.messages>=posts.length;},reset(){alert.remove();chat=null;}};
}
