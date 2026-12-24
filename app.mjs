import {cats,baseline,build,buildTopic,shuffle,freePrompts} from './bank.mjs';
import {lessons,sources} from './learn.mjs';
const app=document.querySelector('#app');const nav=document.querySelector('#nav');const $=s=>document.querySelector(s);
const esc=v=>String(v??'').replace(/[&<>"']/g,m=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[m]));
const catmap=Object.fromEntries(cats.map(c=>[c.id,c]));const get=(key,def)=>{try{return JSON.parse(localStorage.getItem(key))??def}catch{return def}};
const put=(key,val)=>{try{localStorage.setItem(key,JSON.stringify(val));return true}catch{return false}};
let history=get('ef1g-history-v1',[]),session=get('ef1g-active-v1',null),page='home',timer=null,lastResult=null,reviewFilter='wrong',free=null,storageFailed=false;
let studied=get('ef1g-studied-v2',{}),lessonId=null,expanded=false,learnFilter='all',guide=null;
const localDay=dt=>[dt.getFullYear(),String(dt.getMonth()+1).padStart(2,'0'),String(dt.getDate()).padStart(2,'0')].join('-');
let defaultGoal=new Date();defaultGoal.setDate(defaultGoal.getDate()+14);let goalDate=get('ef1g-goal-v2',localDay(defaultGoal));put('ef1g-goal-v2',goalDate);
const lessonMap=Object.fromEntries(lessons.map(x=>[x.id,x]));
const dayDiff=()=>Math.max(0,Math.round((new Date(goalDate+'T00:00:00')-new Date(localDay(new Date())+'T00:00:00'))/86400000));
const fmt=s=>Math.floor(Math.max(s,0)/60)+':'+String(Math.floor(Math.max(s,0)%60)).padStart(2,'0');
const pct=(a,b)=>b?Math.round(a/b*100):0;
const avg=(a)=>a.length?a.reduce((x,y)=>x+y,0)/a.length:0;
const catStats=(records)=>cats.map(c=>{let entries=records.flatMap(r=>r.items).filter(i=>i.q.cat===c.id);return {...c,total:entries.length,right:entries.filter(i=>i.ok).length,avg:avg(entries.filter(i=>i.answer!==null&&i.answer!=='').map(i=>i.seconds)),seen:entries.filter(i=>i.answer!==null&&i.answer!=='').length}}).filter(x=>x.total);
const getStats=()=>{let items=history.flatMap(r=>r.items);let done=items.filter(i=>i.answer!==null&&i.answer!=='');return {sessions:history.length,questions:done.length,rate:pct(items.filter(i=>i.ok).length,items.length),speed:avg(done.map(i=>i.seconds)),best:history.length?Math.max(...history.map(r=>pct(r.correct,r.items.length))):0}};
const modeNames={base:'ウォームアップ',quick:'クイック模試',standard:'標準模試',full:'30分模試',drill:'分野別演習',review:'苦手復習',adaptive:'弱点集中10問',speed:'スピード演習',guided:'解法トレーニング'};
function show(p){
 page=p;clearInterval(timer);timer=null;nav.style.visibility='visible';
 document.querySelectorAll('.nav-link').forEach(x=>x.classList.toggle('active',x.dataset.page===(p==='lesson'?'learn':p)));
 if(p==='home')home();if(p==='practice')practice();if(p==='history')historyPage();if(p==='learn')learnPage();if(p==='lesson')lessonPage();
 window.scrollTo(0,0);
}
function navigate(p){
 if(page==='guide'&&guide){if(!confirm('解法演習を終了して移動しますか？'))return;guide=null}
 if(page==='free'&&!free?.finished){if(!confirm('発想力演習を終了して移動しますか？'))return;free=null}
 if(page==='exam'&&session){if(!confirm('試験を中断して移動しますか？ 制限時間は進み続けます。'))return;commitTime();saveActive()}
 show(p);
}
function metric(label,val){return '<div class="metric"><span>'+label+'</span><strong>'+val+'</strong></div>'}
function categories(){const stats=catStats(history);return cats.map(c=>{let s=stats.find(x=>x.id===c.id);return '<button class="card category" data-drill="'+c.id+'" style="--c:'+c.color+'"><span class="cat-icon">'+c.icon+'</span><span><strong>'+c.name+'</strong><small>'+(s?'正答率 '+pct(s.right,s.total)+'%':'10問 · 時間制限なし')+'</small></span><span class="cat-next">›</span></button>'}).join('')}
function mode(m,title,meta,desc,button){return '<article class="card mode"><div class="mode-details">'+meta.map(x=>'<span class="pill">'+x+'</span>').join('')+'</div><h3>'+title+'</h3><p>'+desc+'</p><button class="btn outline" data-start="'+m+'">'+button+'</button></article>'}
function heading(label,title,desc){return '<div class="page-heading"><div><div class="eyebrow">'+label+'</div><h1>'+title+'</h1><p>'+desc+'</p></div></div>'}
function home(){const s=getStats();app.innerHTML=heading('PRACTICE DASHBOARD','本番に向けて、準備しよう。','処理速度と正確性を鍛える、eF-1G能力検査対策。')+
 '<div class="hero"><section class="feature"><div class="eyebrow">'+(session?'IN PROGRESS':'RECOMMENDED PRACTICE')+'</div><h2>'+(session?'模擬試験を再開する':'まずは10問から。')+'</h2><p>'+(session?'中断した試験を再開できます。制限時間は中断中も進みます。':'2分40秒で、規則性・空間認識・記号照合などの現在地をチェック。')+'</p><button class="btn white" data-start="'+(session?'resume':'base')+'">'+(session?'試験を再開する':'ウォームアップを開始')+'</button></section>'+
 '<section class="card stats"><h2>学習サマリー</h2><div class="metrics">'+metric('演習回数',s.sessions+'回')+metric('解答数',s.questions+'問')+metric('累計正答率',s.sessions?s.rate+'%':'—')+metric('平均解答時間',s.questions?s.speed.toFixed(1)+'秒':'—')+'</div><button class="btn outline minor" data-page="history">成績を見る</button></section></div>'+
 dailyMission()+
 '<div class="section-heading"><h2>模擬試験</h2><p>問題をランダム生成</p></div><div class="modes">'+
 mode('quick','クイック模試',['10問','2分40秒'],'短時間でスピードと正確性を確認。','10問に挑戦')+
 mode('standard','標準模試',['30問','8分'],'分野を横断して、安定した処理能力を鍛える。','30問に挑戦')+
 mode('full','本番時間チャレンジ',['114問','30分'],'本番と同じ問題数と時間で、持久力をチェック。','114問に挑戦')+'</div>'+
 '<div class="section-heading"><h2>短期集中トレーニング</h2></div><div class="modes">'+
 mode('adaptive','弱点集中10問',['10問','時間無制限'],'直近の正答率・解答時間から、優先分野を自動選択。','弱点を鍛える')+
 '<article class="card mode"><div class="mode-details"><span class="pill">30→20→15秒</span></div><h3>速度トレーニング</h3><p>10問ずつ、目標ペースを段階的に短縮。時間切れも記録します。</p><div class="speed-options"><button class="btn outline" data-speed="30">30秒</button><button class="btn outline" data-speed="20">20秒</button><button class="btn outline" data-speed="15">15秒</button></div></article>'+
 '<article class="card mode"><div class="mode-details"><span class="pill">全14教材</span></div><h3>解き方を学ぶ</h3><p>図解・手順・時短のコツから、類題5問の演習へ。</p><button class="btn outline" data-page="learn">解法を学ぶ</button></article></div>'+
 '<div class="section-heading"><h2>分野別に鍛える</h2><button class="btn minor secondary" data-page="practice">すべての演習</button></div><div class="category-grid">'+categories()+'</div><p class="footnote">公式の問題構成・出題順・採点基準を再現したものではありません。練習用の独自問題です。成績はこのブラウザに保存します。</p>'}

function weakPlan(){const stats=catStats(history.slice(0,12));const ranked=cats.map(c=>{const st=stats.find(x=>x.id===c.id);const difficulty=st?0.75*(1-(st.right+1)/(st.total+2))+0.25*Math.min(1,st.avg/24):0.55;return {...c,score:difficulty,total:st?.total||0,accuracy:st?pct(st.right,st.total):null,seconds:st?.avg||0}}).sort((a,b)=>b.score-a.score);return ranked;}
function adaptiveQuestions(){let a=weakPlan();if(!history.length)return build(10);return shuffle([...build(4,a[0].id),...build(3,a[1].id),...build(2,a[2].id),...build(1,a[3].id)]);}
function dailyMission(){let d=dayDiff();let phase=d>=12?'診断・解法の基礎':d>=8?'解法の定着':d>=4?'処理速度の改善':d>=2?'本番形式で確認':'最終確認';let memo=d>=12?'最初に10問の模試で弱点を見つける。解法は弱点から学ぶ。':d>=8?'空間認識・記号照合・言語連想を優先。解法教材と類題練習を組み合わせる。':d>=4?'苦手分野を反復し、20秒→15秒の目標ペースに近づける。':d>=2?'30分模試を行い、時間不足と誤答の原因を確認。':'基本の解法と過去の誤答を軽く振り返る。';let action=d>=12?(history.length?'learn':'base'):d>=8?'learn':d>=4?'speed':d>=2?'full':'practice';let counter=d===0?'目標日':'あと '+d+' 日';return '<section class="card mission"><div class="mission-head"><div><div class="eyebrow">受検日までの学習計画</div><h2>'+counter+' <span class="muted"> / '+phase+'</span></h2></div><label class="date-label">目標日<input type="date" id="goalDate" value="'+esc(goalDate)+'" min="'+localDay(new Date())+'"></label></div><p class="mission-copy">'+memo+'</p><div class="action-row"><button class="btn primary" '+(action==='speed'?'data-speed="'+(d>=6?20:15)+'"':(['learn','practice'].includes(action)?'data-page':'data-start')+'="'+action+'"')+'>今日の学習を始める</button><button class="btn outline" data-page="learn">学習計画・教材を見る</button></div></section>';}
function learnPage(){const n=Object.keys(studied).filter(id=>lessonMap[id]&&studied[id]).length;
 app.innerHTML=heading('STUDY GUIDE','解法を身につける','短い教材で解き方を理解し、類題で定着させる。')+dailyMission()+
 '<section class="card pathway"><div><h2>目標日までの進め方</h2><p class="muted">毎日20〜30分。苦手分野を中心に進めよう。</p></div><div class="timeline">'+[['残り14〜12日','診断・解法学習','10問模試 → 苦手教材'],['残り11〜8日','解法の定着','教材 → 類題5問'],['残り7〜4日','速度の改善','弱点集中・20秒／15秒'],['残り3〜2日','本番形式','30分模試 → 誤答復習'],['前日・当日','最終確認','軽い復習・時間配分']].map((t,i)=>'<div><span class="phase-index">'+(i+1)+'</span><span><small>'+t[0]+'</small><strong>'+t[1]+'</strong><span class="muted">'+t[2]+'</span></span></div>').join('')+'</div></section>'+
 '<div class="section-heading"><h2>解法教材 <span class="muted">'+n+'/14 学習済み</span></h2></div><div class="progress"><div class="progress-fill" style="width:'+pct(n,lessons.length)+'%"></div></div>'+
 '<div class="filter-row"><button class="filter '+(learnFilter==='all'?'active':'')+'" data-lesson-filter="all">すべて</button>'+cats.map(c=>'<button class="filter '+(learnFilter===c.id?'active':'')+'" data-lesson-filter="'+c.id+'">'+c.name+'</button>').join('')+'</div>'+
 '<div class="lesson-grid">'+lessons.filter(l=>learnFilter==='all'||l.cat===learnFilter).map(l=>'<button class="card lesson-card" data-lesson="'+l.id+'" style="--c:'+catmap[l.cat].color+'"><div class="lesson-top"><span class="pill">'+catmap[l.cat].name+'</span><span class="'+(studied[l.id]?'ok':'muted')+'">'+(studied[l.id]?'学習済み':'未学習')+'</span></div><h3>'+l.title+'</h3><p>'+l.goal+'</p><span class="lesson-link">教材を開く</span></button>').join('')+'</div>'+
 '<div class="section-heading"><h2>出題傾向・外部参考資料</h2></div><section class="card source-card"><p class="muted">公式情報と第三者の対策記事を参照し、独自の解法教材・問題を作成しました。情報は2026年12月23日確認。公式の問題構成を再現するものではありません。</p>'+sources.map(r=>'<a class="source-row" href="'+esc(r[3])+'" target="_blank" rel="noopener noreferrer"><span class="pill">'+r[0]+'</span><span><strong>'+r[2]+'</strong><small>'+r[1]+' · '+r[4]+'</small></span><span>↗</span></a>').join('')+'<p class="footnote">自動でWebを取得したりAIを再学習したりする機能ではありません。</p></section>';
}
function openLesson(id){lessonId=id;expanded=false;show('lesson')}
function lessonPage(){let l=lessonMap[lessonId];if(!l){show('learn');return}let e=l.example;
 app.innerHTML='<section class="lesson-detail"><button class="btn outline minor" data-page="learn">解法一覧へ</button><div class="page-heading" style="margin-top:20px"><div><div class="eyebrow">'+catmap[l.cat].name+'</div><h1>'+l.title+'</h1><p>'+l.goal+'</p></div></div>'+
 '<div class="lesson-columns"><section class="card"><h2>解き方の手順</h2><ol class="steps">'+l.steps.map(x=>'<li>'+x+'</li>').join('')+'</ol><div class="tip-box"><strong>時短のコツ</strong><p>'+l.fast+'</p></div><div class="trap-box"><strong>よくあるミス</strong><p>'+l.trap+'</p></div></section>'+
 '<section class="card"><div class="qmeta"><span class="pill">例題</span></div><h2>'+esc(e.stem)+'</h2>'+(e.detail?'<div class="detail">'+esc(e.detail)+'</div>':'')+viz(e)+(expanded?'<div class="worked"><span class="ok">正解</span><h3>'+esc(e.answer)+'</h3><ol class="steps">'+e.steps.map(x=>'<li>'+esc(x)+'</li>').join('')+'</ol></div>':'<p class="muted" style="margin-top:16px">まずは自分で解いてみよう。</p><button class="btn secondary" style="margin-top:16px" data-example>解答と考え方を表示</button>')+'</section></div>'+
 '<section class="card lesson-cta"><div><h2>類題で定着させる</h2><p class="muted">'+(l.topic==='free'?'60秒で発想する練習。':'異なる問題を5問出題。解答直後に解説を確認できます。')+'</p></div><button class="btn primary" '+(l.topic==='free'?'data-free':'data-guided="'+l.id+'"')+'>'+(l.topic==='free'?'発想力演習':'類題を解く')+'</button><button class="btn outline" data-studied="'+l.id+'">'+(studied[l.id]?'学習済みを解除':'教材を学習済みにする')+'</button></section></section>';
}
function startGuided(id){if(!activeConfirm())return;clearInterval(timer);timer=null;let l=lessonMap[id];guide={lesson:l,questions:buildTopic(l.topic,5),index:0,items:[],selected:null,checked:false,hint:false,begin:Date.now()};page='guide';renderGuide();window.scrollTo(0,0)}
function renderGuide(){if(!guide)return show('learn');const {lesson:l,questions,index,selected,checked,hint}=guide;const q=questions[index];nav.style.visibility='hidden';app.innerHTML='<section class="exam"><div class="exam-head"><div><div class="eyebrow">'+l.title+'・解法演習</div><h1>問題 '+(index+1)+' / '+questions.length+'</h1></div><span class="pill">時間無制限</span></div><div class="progress"><div class="progress-fill" style="width:'+pct(index+(checked?1:0),questions.length)+'%"></div></div><article class="card question-card"><div class="qmeta"><span class="pill">'+catmap[q.cat].name+'</span><span>解法の定着</span></div><h2>'+esc(q.stem)+'</h2>'+(q.detail?'<div class="detail">'+esc(q.detail)+'</div>':'')+viz(q)+'<div class="answer-list">'+q.options.map((v,i)=>'<button class="answer '+(i===selected?'selected ':'')+(checked&&i===q.correct?'correct-answer':'')+(checked&&i===selected&&i!==q.correct?'incorrect-answer':'')+'" data-guide-answer="'+i+'" '+(checked?'disabled':'')+'><span class="letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(v)+'</span></button>').join('')+'</div>'+
 (checked?'<div class="worked '+(selected===q.correct?'positive':'negative')+'"><span class="'+(selected===q.correct?'ok':'ng')+'">'+(selected===q.correct?'正解':'誤答')+'</span><h3>正答：'+esc(q.options[q.correct])+'</h3><p>'+esc(q.explain)+'</p><p><strong>解法:</strong> '+esc(l.fast)+'</p></div>':hint?'<div class="tip-box"><strong>ヒント</strong><p>'+esc(l.steps[0])+'</p></div>':'')+
 '<div class="exam-actions"><button class="btn outline" data-guide-exit>終了</button><div class="right">'+(!checked&&!hint?'<button class="btn outline" data-guide-hint>ヒント</button>':'')+'<button class="btn primary" data-guide-next '+(selected===null?'disabled':'')+'>'+(checked?(index===questions.length-1?'結果を見る':'次の問題'):'答え合わせ')+'</button></div></div></article></section>';}
function guideNext(){if(!guide||guide.selected===null)return;if(!guide.checked){let q=guide.questions[guide.index];guide.items.push({q,answer:guide.selected,ok:guide.selected===q.correct,seconds:Math.round((Date.now()-guide.begin)/100)/10,hint:guide.hint});guide.checked=true;renderGuide();return}
 if(guide.index<guide.questions.length-1){guide.index++;guide.selected=null;guide.checked=false;guide.hint=false;guide.begin=Date.now();renderGuide();window.scrollTo(0,0);return}
 let g=guide;guide=null;const correct=g.items.filter(x=>x.ok).length;
 if(correct>=4&&!g.items.some(x=>x.hint)){studied[g.lesson.id]=true;put('ef1g-studied-v2',studied)}
 const r={id:String(Date.now()),label:g.lesson.title+' · 解法演習',mode:'guided',at:Date.now(),items:g.items,correct,time:Math.round(g.items.reduce((a,x)=>a+x.seconds,0)),timeout:false,limit:0};history=[r,...history].slice(0,50);put('ef1g-history-v1',history);lastResult=r;reviewFilter='wrong';page='result';renderResult(r);window.scrollTo(0,0);
}
function practice(){let bad=catStats(history).sort((a,b)=>pct(a.right,a.total)-pct(b.right,b.total)||b.avg-a.avg)[0];app.innerHTML=heading('FOCUSED PRACTICE','苦手を、ひとつずつ克服。','分野を選んで、何度でも練習できます。')+
 (bad?'<section class="card" style="margin-bottom:20px"><h2>優先して取り組む分野：'+bad.name+'</h2><p class="muted" style="margin:8px 0 16px;font-size:14px">過去の練習正答率 '+pct(bad.right,bad.total)+'%。'+bad.tip+'</p><button class="btn primary" data-drill="'+bad.id+'">'+bad.name+'を練習する</button></section>':'')+
 '<div class="category-grid">'+categories()+'</div><div class="section-heading"><h2>記述式・発想力トレーニング</h2></div><section class="card"><h3>単語連想・列挙演習</h3><p class="muted" style="margin:8px 0 16px;font-size:14px">60秒で考えを広げ、自然なつながり・代替案を考える練習。終了後に解答例を確認できます（自己評価方式）。</p><button class="btn primary" data-free>発想力演習を開始</button></section>'}
function activeConfirm(){if(!session)return true;if(!confirm('前回中断した試験があります。新しい演習を開始すると、その試験は破棄されます。開始しますか？'))return false;session=null;put('ef1g-active-v1',null);return true}
function start(mode,cat=null,items=null,speed=null){
 if(mode==='resume'){if(!session)return show('home');session.enter=Date.now();page='exam';renderExam();runTimer();return}
 if(!activeConfirm())return;
 let config={base:[10,160],quick:[10,160],standard:[30,480],full:[114,1800],drill:[10,0],review:[items?.length||10,0],adaptive:[10,0],speed:[10,10*(speed||20)]}[mode]; if(mode==='adaptive')items=adaptiveQuestions();let questions=items||build(config[0],cat,mode==='base');
 if(mode==='full')questions=questions.map(q=>({...q,typed:q.typed===true}));
 else questions=questions.map(q=>({...q,typed:false}));
 session={mode,label:mode==='drill'?catmap[cat].name+'演習':mode==='speed'?'速度演習（'+speed+'秒ペース）':modeNames[mode],questions,answers:questions.map(()=>null),times:questions.map(()=>0),idx:0,started:Date.now(),limit:config[1],deadline:config[1]?Date.now()+config[1]*1000:null,enter:Date.now(),timedOut:false};page='exam';saveActive();renderExam();runTimer()
}
function saveActive(){if(!put('ef1g-active-v1',session))storageFailed=true}
function commitTime(){if(!session||!session.enter)return;const end=session.deadline?Math.min(Date.now(),session.deadline):Date.now();session.times[session.idx]+=Math.max(0,(end-session.enter)/1000);session.enter=Date.now()}
function secondsLeft(){return session?.deadline?Math.max(0,Math.ceil((session.deadline-Date.now())/1000)):0}
function runTimer(){clearInterval(timer);tick();if(session&&page==='exam')timer=setInterval(tick,250)}
function tick(){if(page!=='exam'||!session)return;if(session.deadline){let n=secondsLeft();let el=$('#clock');if(el)el.textContent=fmt(n);$('#timerbox')?.classList.toggle('urgent',n<=30);if(n<=0)finish(true)}else if($('#clock'))$('#clock').textContent=fmt(Math.floor((Date.now()-session.started)/1000))}
function viz(q){if(!q.visual)return '';
 if(q.visual==='stacks')return '<div class="viz"><div class="stack-area">'+q.data.map((r,i)=>'<div class="stack-row"><b>'+(i===0?'奥':'手前')+'</b>'+r.map(n=>'<span class="stack-block">'+n+'</span>').join('')+'</div>').join('')+'</div></div>';
 if(q.visual==='net')return '<div class="viz"><div class="net">'+q.data.flat().map(x=>'<span class="'+(x?'face':'')+'">'+esc(x)+'</span>').join('')+'</div></div>';
 if(q.visual==='projection'){const {cells,view}=q.data;return '<div class="viz"><div class="projection-wrap"><span class="muted">奥</span><div class="projection-layout"><div class="projection-grid" style="grid-template-columns:repeat('+cells[0].length+',1fr)">'+cells.flat().map(v=>'<span class="plot-cell">'+(v?'<i></i>':'')+'</span>').join('')+'</div>'+(view==='right'?'<span class="view-arrow">← 右から見る</span>':'')+'</div><span class="'+(view==='front'?'view-arrow':'muted')+'">'+(view==='front'?'↑ 手前から見る':'手前')+'</span></div></div>'}
 if(q.visual==='grid')return '<div class="viz"><div class="lattice" style="grid-template-columns:repeat('+q.data[1]+',35px)">'+Array.from({length:q.data[0]*q.data[1]},()=>'<i></i>').join('')+'</div></div>';return ''}
function isAnswered(x){return x!==null&&String(x).trim()!==''}
function renderExam(){
 if(!session){show('home');return}
 if(session.deadline&&secondsLeft()===0){finish(true);return}
 nav.style.visibility='hidden';const q=session.questions[session.idx],n=session.questions.length,ans=session.answers[session.idx],done=session.answers.filter(isAnswered).length;
 app.innerHTML='<section class="exam"><div class="exam-head"><div><div class="eyebrow">'+esc(session.label)+'</div><h1>問題 '+(session.idx+1)+' / '+n+'</h1></div><div class="timer-box" id="timerbox"><span>'+(session.deadline?'残り時間':'経過時間')+'</span><strong class="time" id="clock">'+fmt(session.deadline?secondsLeft():Math.floor((Date.now()-session.started)/1000))+'</strong></div></div>'+
 '<div class="progress"><div class="progress-fill" style="width:'+pct(done,n)+'%"></div></div><div class="exam-layout"><div class="card question-card"><div class="qmeta"><span class="pill">'+catmap[q.cat].name+'</span><span>'+(q.typed?'記述式':'選択式')+'</span></div><h2>'+esc(q.stem)+'</h2>'+(q.detail?'<div class="detail">'+esc(q.detail)+'</div>':'')+viz(q)+
 (q.typed?'<div class="answer-list"><label for="typed" class="muted">数字だけ入力してください。</label><input id="typed" class="typed-input" inputmode="numeric" autocomplete="off" placeholder="解答を入力" value="'+esc(ans??'')+'"></div>':'<div class="answer-list">'+q.options.map((op,i)=>'<button class="answer '+(ans===i?'selected':'')+'" data-answer="'+i+'" aria-pressed="'+(ans===i)+'"><span class="letter">'+String.fromCharCode(65+i)+'</span><span>'+esc(op)+'</span></button>').join('')+'</div>')+
 '<div class="exam-actions"><button class="btn outline" data-prev '+(!session.idx?'disabled':'')+'>前の問題</button><div class="right"><button class="btn outline" data-skip>スキップ</button><button class="btn primary" data-next>'+(session.idx===n-1?'採点へ':'次の問題')+'</button></div></div></div>'+
 '<aside class="card qnav"><h3>解答状況 <span class="muted">'+done+'/'+n+'</span></h3><div class="number-grid">'+session.questions.map((_,i)=>'<button aria-label="問題'+(i+1)+'" class="num '+(isAnswered(session.answers[i])?'answered ':'')+(i===session.idx?'current':'')+'" data-jump="'+i+'">'+(i+1)+'</button>').join('')+'</div><p class="navnote">紫：解答済み</p><button class="btn danger" data-finish>試験を終了する</button><button class="btn minor outline" data-pause style="margin-top:7px">中断する</button></aside></div></section>';
 tick()
}
function recordAnswer(v){if(!session)return;session.answers[session.idx]=v;saveActive();document.querySelectorAll('.answer').forEach(x=>{const yes=Number(x.dataset.answer)===v;x.classList.toggle('selected',yes);x.setAttribute('aria-pressed',String(yes))});document.querySelector('.num.current')?.classList.toggle('answered',isAnswered(v));let done=session.answers.filter(isAnswered).length;let h=$('.qnav h3 span');if(h)h.textContent=done+'/'+session.questions.length;let p=$('.progress-fill');if(p)p.style.width=pct(done,session.questions.length)+'%'}
function jump(i){if(!session)return;commitTime();session.idx=i;session.enter=Date.now();saveActive();renderExam();window.scrollTo({top:0,behavior:'smooth'})}
function next(){if(!session)return;if(session.idx===session.questions.length-1){requestFinish()}else jump(session.idx+1)}
function requestFinish(){if(!session)return;let missing=session.answers.filter(x=>!isAnswered(x)).length;if(missing&&!confirm('未解答が'+missing+'問あります。採点しますか？'))return;finish(false)}
function finish(timeout){
 if(!session)return;clearInterval(timer);commitTime();let s=session;session=null;put('ef1g-active-v1',null);let items=s.questions.map((q,i)=>{let a=s.answers[i];let answered=isAnswered(a);let ok=answered&&(q.typed?String(a).trim().replace(/,/g,'')===String(q.options[q.correct]):a===q.correct);return {q,answer:a,ok,seconds:Math.round(s.times[i]*10)/10}});
 let result={id:String(Date.now()),label:s.label,mode:s.mode,at:Date.now(),items,correct:items.filter(x=>x.ok).length,time:Math.round(items.reduce((x,y)=>x+y.seconds,0)),timeout,limit:s.limit};
 history=[result,...history].slice(0,50);if(!put('ef1g-history-v1',history))storageFailed=true;lastResult=result;reviewFilter='wrong';page='result';renderResult(result);window.scrollTo(0,0)
}
function resultAdvice(r,stats){let weak=stats.sort((a,b)=>pct(a.right,a.total)-pct(b.right,b.total)||b.avg-a.avg)[0];if(!weak)return 'まず1問ずつ取り組んで、得意不得意を確認しましょう。';let accuracy=pct(r.correct,r.items.length);let skipped=r.items.filter(i=>!isAnswered(i.answer)).length;
 if(skipped>=r.items.length/3)return '未解答が'+skipped+'問ありました。時間配分が優先課題です。迷った問題は一度スキップし、得意な分野から確実に解きましょう。';
 if(accuracy>=90)return '正確性は良好です。次はランダム模試で再現性を確認し、平均解答時間を短縮しましょう。';
 return '今回は「'+weak.name+'」が優先課題です（'+pct(weak.right,weak.total)+'%）。'+weak.tip}
function bars(stats){return '<div class="bars">'+stats.map(c=>'<div class="bar-row"><span>'+c.name+'</span><div class="bar"><div style="--c:'+c.color+';width:'+pct(c.right,c.total)+'%"></div></div><strong>'+pct(c.right,c.total)+'%</strong><span class="muted">'+(c.seen?c.avg.toFixed(1)+'秒':'—')+'</span></div>').join('')+'</div>'}
function humanAnswer(i){if(!isAnswered(i.answer))return '未解答';return i.q.typed?String(i.answer):i.q.options[i.answer]}
function reviews(r){let rows=r.items.map((it,i)=>({it,i})).filter(({it})=>reviewFilter==='all'||!it.ok);
 return rows.length?rows.map(({it,i})=>'<details class="review"><summary><span class="'+(it.ok?'ok':isAnswered(it.answer)?'ng':'blank')+'">'+(it.ok?'正解':isAnswered(it.answer)?'不正解':'未解答')+'</span><span>Q'+(i+1)+' '+catmap[it.q.cat].name+'</span><span class="muted" style="font-size:12px">'+it.seconds.toFixed(1)+'秒</span></summary><div class="review-body"><p><strong>'+esc(it.q.stem)+'</strong></p>'+(it.q.detail?'<p style="white-space:pre-wrap">'+esc(it.q.detail)+'</p>':'')+viz(it.q)+'<p>あなたの解答：'+esc(humanAnswer(it))+'</p><p><strong>正解：'+esc(it.q.options[it.q.correct])+'</strong></p><p class="muted">'+esc(it.q.explain)+'</p></div></details>').join(''):'<div class="card empty">すべて正解しました！</div>'}
function renderResult(r){nav.style.visibility='visible';let rate=pct(r.correct,r.items.length),stats=catStats([r]),attempted=r.items.filter(x=>isAnswered(x.answer));let avgsec=avg(attempted.map(x=>x.seconds));
 app.innerHTML='<div class="result-head"><div><div class="eyebrow">RESULTS</div><h1>演習結果</h1><p class="muted">'+esc(r.label)+(r.timeout?' · 制限時間終了':' · 採点完了')+'</p></div><button data-page="home" class="btn outline">ホームへ戻る</button></div>'+
 '<div class="score-top"><section class="card score-card"><div class="ring" style="--score:'+rate+'%"><div class="ring-inner"><strong>'+rate+'%</strong><small>正答率</small></div></div><strong>'+r.correct+' / '+r.items.length+' 問正解</strong></section><section class="card result-detail"><h2>'+ (rate>=90?'優れた正確性':rate>=70?'あと一歩で安定':'弱点を見つけるチャンス')+'</h2><div class="score-metrics"><div><span>解答数</span><strong>'+attempted.length+'/'+r.items.length+'</strong></div><div><span>平均解答時間</span><strong>'+avgsec.toFixed(1)+'秒</strong></div><div><span>合計解答時間</span><strong>'+fmt(r.time)+'</strong></div></div><div class="advice">'+esc(resultAdvice(r,[...stats]))+'</div></section></div>'+
 '<div class="section-heading"><h2>分野別分析</h2><p>正答率 / 平均解答時間</p></div><section class="card">'+bars(stats)+'</section><div class="action-row">'+(r.correct<r.items.length?'<button class="btn primary" data-retry>間違えた問題を復習</button>':'')+'<button class="btn outline" data-page="learn">解法を学ぶ</button><button class="btn outline" data-start="adaptive">弱点集中演習</button><button class="btn outline" data-page="practice">分野別演習へ</button></div>'+
 '<div class="section-heading"><h2>解答・解説</h2><button class="btn minor secondary" data-filter>'+(reviewFilter==='wrong'?'すべて表示':'間違いのみ')+'</button></div><div class="review-list">'+reviews(r)+'</div>'+
 '<p class="footnote">'+(storageFailed?'このブラウザでは履歴の保存に失敗しました。':'成績はこのブラウザに保存されました。')+' 練習結果は本番の合否・偏差値を示すものではありません。</p>'
}
function historyPage(){let s=getStats(),stats=catStats(history),latest=history.slice(0,20);
 app.innerHTML=heading('PERFORMANCE','学習成績','演習の記録から、得意・苦手を振り返りましょう。')+
 (history.length?'<section class="card"><div class="metrics">'+metric('累計演習回数',s.sessions+'回')+metric('累計解答数',s.questions+'問')+metric('累計正答率',s.rate+'%')+metric('平均解答時間',s.speed.toFixed(1)+'秒')+'</div></section><div class="section-heading"><h2>累計の分野別分析</h2><p>正答率 / 平均時間</p></div><div class="card">'+bars(stats)+'</div><div class="section-heading"><h2>直近の演習履歴</h2><button class="btn minor outline" data-clear>履歴を削除</button></div><section class="card table-wrap"><table><thead><tr><th>実施日</th><th>演習</th><th>正答率</th><th>解答時間</th><th></th></tr></thead><tbody>'+latest.map(r=>'<tr><td>'+new Date(r.at).toLocaleString('ja-JP',{month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit'})+'</td><td>'+esc(r.label)+'</td><td><strong>'+pct(r.correct,r.items.length)+'%</strong> <span class="muted">('+r.correct+'/'+r.items.length+')</span></td><td>'+fmt(r.time)+'</td><td><button class="btn minor secondary" data-result="'+r.id+'">詳細</button></td></tr>').join('')+'</tbody></table></section>':'<section class="card empty"><h3>まだ演習記録がありません</h3><p>最初の10問から学習をスタートしましょう。</p><button class="btn primary" data-start="base">ウォームアップを開始</button></section>')+'<p class="footnote">記録はこの端末のブラウザ内に保存されます。最大50回の演習データを保存します。</p>'
}
function startFree(){if(!activeConfirm())return;free={q:freePrompts[Math.floor(Math.random()*freePrompts.length)],deadline:Date.now()+60000,value:'',finished:false};page='free';renderFree();timer=setInterval(()=>{if(free&&!free.finished){let n=Math.max(0,Math.ceil((free.deadline-Date.now())/1000));if($('#freeClock'))$('#freeClock').textContent=fmt(n);if(n<=0){free.finished=true;clearInterval(timer);renderFree()}}},250)}
function renderFree(){nav.style.visibility='visible';app.innerHTML='<section class="free-card"><div class="exam-head"><div><div class="eyebrow">IDEATION PRACTICE</div><h1>発想力演習</h1></div><div class="timer-box"><span>残り時間</span><strong class="time" id="freeClock">'+fmt(Math.max(0,Math.ceil((free.deadline-Date.now())/1000)))+'</strong></div></div><section class="card"><div class="qmeta"><span class="pill">'+free.q.kind+'</span><span>記述式（自己評価）</span></div><h2>'+esc(free.q.prompt)+'</h2><textarea id="freeText" '+(free.finished?'readonly':'')+' placeholder="思いついた答えを入力してください。">'+esc(free.value)+'</textarea><p class="muted" style="font-size:12px">列挙の場合は読点・改行などで区切って入力してください。</p>'+(free.finished?'<div class="feedback-box"><strong>解答例</strong><p>'+esc(free.q.example)+'</p><p><strong>考え方：</strong>'+esc(free.q.tip)+'</p><p>自動採点はしません。解答例は一例です。</p></div><div class="action-row"><button class="btn primary" data-free>次のお題</button><button class="btn outline" data-page="practice">分野別演習へ</button></div>':'<div class="action-row"><button class="btn primary" data-freefinish>解答例を見る</button></div>')+'</section></section>'}
document.addEventListener('click',e=>{let b=e.target.closest('button');if(!b||b.disabled)return;let d=b.dataset;
 if(b.id==='brand'){navigate('home');return}
 if(d.page){navigate(d.page);return}
 if(d.lessonFilter){learnFilter=d.lessonFilter;learnPage();return}
 if(d.lesson){openLesson(d.lesson);return}
 if('example'in d){expanded=true;lessonPage();return}
 if(d.studied){if(studied[d.studied])delete studied[d.studied];else studied[d.studied]=true;put('ef1g-studied-v2',studied);lessonPage();return}
 if(d.guided){startGuided(d.guided);return}
 if(d.guideAnswer!==undefined){if(!guide.checked){guide.selected=Number(d.guideAnswer);renderGuide()}return}
 if('guideHint'in d){guide.hint=true;renderGuide();return}
 if('guideNext'in d){guideNext();return}
 if('guideExit'in d){if(confirm('この解法演習を終了しますか？')){guide=null;show('lesson')}return}
 if(d.speed){start('speed',null,null,Number(d.speed));return}
 if(d.start){start(d.start);return}
 if(d.drill){start('drill',d.drill);return}
 if(d.answer!==undefined){recordAnswer(Number(d.answer));return}
 if(d.jump!==undefined){jump(Number(d.jump));return}
 if('prev'in d){jump(session.idx-1);return}
 if('next'in d){next();return}
 if('skip'in d){next();return}
 if('finish'in d){requestFinish();return}
 if('pause'in d){commitTime();saveActive();show('home');return}
 if('retry'in d){if(!lastResult)return;start('review',null,lastResult.items.filter(x=>!x.ok).map(x=>{let q=x.q;let v=q.options[q.correct];let opts=shuffle(q.options);return {...q,options:opts,correct:opts.indexOf(v)}}));return}
 if('filter'in d){reviewFilter=reviewFilter==='all'?'wrong':'all';let list=$('.review-list');if(list)list.innerHTML=reviews(lastResult);b.textContent=reviewFilter==='all'?'間違いのみ':'すべて表示';return}
 if(d.result){lastResult=history.find(r=>r.id===d.result);reviewFilter='wrong';page='result';renderResult(lastResult);window.scrollTo(0,0);return}
 if('clear'in d){if(confirm('演習履歴をすべて削除してもよいですか？')){history=[];put('ef1g-history-v1',history);historyPage()}return}
 if('free'in d){startFree();return}
 if('freefinish'in d){free.finished=true;clearInterval(timer);renderFree()}
});
document.addEventListener('change',e=>{if(e.target.id==='goalDate'&&e.target.value){goalDate=e.target.value;put('ef1g-goal-v2',goalDate);if(page==='home')home();if(page==='learn')learnPage()}});
document.addEventListener('input',e=>{if(e.target.id==='typed'){recordAnswer(e.target.value)}if(e.target.id==='freeText'&&free)free.value=e.target.value});
document.addEventListener('keydown',e=>{if(page!=='exam'||!session||e.repeat||e.metaKey||e.ctrlKey)return;let q=session.questions[session.idx];if(e.key==='Enter'&&e.target.tagName!=='BUTTON'){e.preventDefault();next();return}if(q.typed||e.target.matches('input,textarea'))return;let i='abcd'.indexOf(e.key.toLowerCase());if(e.key.length===1&&i>=0){e.preventDefault();recordAnswer(i)}});
window.addEventListener('pagehide',()=>{if(session&&page==='exam'){commitTime();saveActive()}});
if(session&&(!session.questions?.length||!session.times?.length))session=null;
show('home');
