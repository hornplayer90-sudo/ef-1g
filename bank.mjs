export const cats = [
{id:'rule',name:'規則性',icon:'∿',color:'#6d59d3',tip:'差分・交互の並び・文字の位置を先に確認する。'},
{id:'scan',name:'照合・カウント',icon:'⌘',color:'#277cc3',tip:'視線を一定方向に動かし、対象だけを拾って数える。'},
{id:'space',name:'空間認識',icon:'◇',color:'#0d956f',tip:'正面・側面・上面を分けて、最大の高さや隣接面を考える。'},
{id:'direction',name:'方角・地図',icon:'⌖',color:'#d58a26',tip:'現在の向きと東西・南北の移動量を別々に管理する。'},
{id:'word',name:'言語・連想',icon:'文',color:'#a260bc',tip:'素材・用途・形・機能など、単語間の関係を具体化する。'},
{id:'math',name:'計数処理',icon:'＋',color:'#d05b66',tip:'比率・逆算・暗算の途中式を短くまとめる。'},
];
export const baseline = [
['rule','空欄に入る数字は？','3、5、9、17、33、□',['49','63','65','67'],2,'差が2、4、8、16、32と倍増しているので、33＋32＝65。'],
['scan','両隣が○である△はいくつありますか？','○ △ ○ △ △ ○ △ ○ ○ △ ○ △ △ ○ △ ○',['3個','4個','5個','6個'],1,'左から2、7、10、15番目の△が条件を満たします。'],
['rule','空欄に入る文字は？（Zの次はA）','B、E、I、N、T、□',['A','Z','B','Y'],0,'文字の間隔が3、4、5、6、7と増えるので、Tから7文字進むとA。'],
['direction','現在地は出発地点から見てどの方角？','北を向いて出発。右に90度回転して400m進み、左に90度回転して300m進み、さらに左に90度回転して600m進む。',['北東','南西','南東','北西'],3,'西へ200m、北へ300mなので北西。'],
['scan','次の文字列と完全に一致するものは？','b7Q9pB2d6Pq8',['b7Q9pB2d6Pq8','b7Q9pB2b6Pq8','b7Q9pB2d6PQ8','b7Q9pB2d9Pq8'],0,'大文字、小文字、数字を1文字ずつ照合すると一致します。'],
['space','真正面から見える高さは左から順にいくつ？','奥：2・1・3\n手前：1・4・2',['1・4・2','3・5・5','2・4・3','2・1・3'],2,'各列で前後の最大値を取ると2・4・3。','stacks',[[2,1,3],[1,4,2]]],
['space','展開図を折り曲げると、Cと向かい合う面は？','',['A','B','F','E'],3,'CからDを90度折り、さらにEを90度折ると、Eが反対側になります。','net',[['','B','',''],['A','C','D','E'],['','F','','']]],
['word','最も自然につながる組を選んでください。','羊 → □ → □ → 冬服',['牧場 → 砂糖','羊毛 → セーター','牛乳 → チーズ','草原 → 海水'],1,'羊から羊毛が採れ、羊毛のセーターは冬服です。'],
['math','定価から20％引き、さらにその価格から25％引きして2,400円。元の定価は？','',['3,480円','3,600円','4,000円','4,800円'],2,'0.8×0.75＝0.6。2,400÷0.6＝4,000円。'],
['space','下の格子にある正方形はいくつ？（大きさを問わない）','',['12個','18個','19個','20個'],3,'1マス12個、2マス四方6個、3マス四方2個、合計20個。','grid',[3,4]]
].map((a,i)=>({id:'base'+i,cat:a[0],stem:a[1],detail:a[2],options:a[3],correct:a[4],explain:a[5],visual:a[6],data:a[7]}));
const rand=(a,b)=>Math.floor(Math.random()*(b-a+1))+a;
export function shuffle(a){a=[...a];for(let i=a.length-1;i>0;i--){const j=rand(0,i);[a[i],a[j]]=[a[j],a[i]]}return a}
const choice=a=>a[rand(0,a.length-1)];
let counter=0;
function make(cat,stem,detail,answer,wrong,explain,visual,data,typed=false){
 answer=String(answer);const options=shuffle([answer,...new Set(wrong.map(String).filter(x=>x!==answer))].slice(0,4));
 if(options.length!==4)throw Error('insufficient options '+stem);
 return {id:'g'+Date.now()+'-'+counter++,cat,stem,detail,options,correct:options.indexOf(answer),explain,visual,data,typed}
}
const nums=(a,steps=[-2,-1,1,2,3,-3,4,-4])=>steps.map(x=>a+x).filter(x=>x>=0);
const alph='ABCDEFGHIJKLMNOPQRSTUVWXYZ'; 
const wordPairs=[
['時計','時間','予定表','計画',['針 → 砂浜','電池 → 蜂蜜','金属 → 水泳']],
['牛','牛乳','チーズ','食品',['牧場 → 時計','角 → 窓','青草 → 自動車']],
['木材','紙','ノート','文房具',['森 → 魚','樹皮 → 映画','根 → 電車']],
['蜂','蜂蜜','シロップ','調味料',['羽 → 岩','花 → 電車','巣 → 靴']],
['砂','ガラス','窓','建物',['海 → 時計','粒 → 紙','砂漠 → 水着']],
['小麦','小麦粉','パン','朝食',['畑 → 鉛筆','穂 → 靴下','緑 → PC']],
['鉄','鋼材','橋','交通',['錆 → ケーキ','磁石 → 紙幣','鉱山 → 枕']],
['羊','羊毛','毛糸','編み物',['牧草 → 冷蔵庫','群れ → 靴','丘 → カメラ']],
['雨','水','氷','冷却',['雲 → 電話','傘 → 野球','水滴 → 枕']],
['梅','梅干し','おにぎり','弁当',['花 → 定規','枝 → 電灯','種 → 財布']],
['カカオ','チョコレート','ケーキ','菓子',['豆 → 眼鏡','木 → 財布','苦味 → 電車']],
['楽譜','音符','音楽','演奏',['紙 → 帽子','印刷 → 野菜','頁 → 椅子']],
['皮','革','財布','日用品',['色 → 車輪','肌 → 砂浜','軟らかい → 時計']],
['綿','糸','布','衣料品',['白い → 硬貨','花 → 電気','植物 → 鉄']],
['湖','水','水力発電','電力',['魚 → 椅子','風景 → 時計','岸 → 紙']],
['カメラ','写真','記録','思い出',['レンズ → 切符','機械 → 牛乳','ボタン → 花壇']],
['米','ご飯','おにぎり','軽食',['田 → 望遠鏡','穂 → 自転車','白い → 金属']],
['竹','竹ひご','かご','収納',['節 → 粉砂糖','葉 → 石油','林 → 電卓']],
['火','熱','蒸気','発電',['赤い → 切符','炎 → 靴下','煙 → ノート']],
['果物','果汁','ジュース','飲料',['種 → 鉛筆','色 → 机','皮 → 切手']]
];
const dirList=['北','北東','東','南東','南','南西','西','北西'];
function gen(cat,idx=0){
 let a,b,c,ans,wrong;
 if(cat==='rule'){
 const k=idx%3;
 if(k===0){a=rand(2,20);b=rand(2,8);c=rand(1,4);let seq=[a];for(let n=0;n<5;n++)seq.push(seq.at(-1)+b+c*n);ans=seq.pop();return make(cat,'空欄に入る数を選んでください。',seq.join('、')+'、□',ans,nums(ans), '差は '+Array.from({length:5},(_,n)=>b+c*n).join('、')+' と一定幅で増えます。最後の差を足すと'+ans+'。')}
 if(k===1){a=rand(0,25);b=rand(2,5);let seq=Array.from({length:6},(_,n)=>alph[(a+n*b+n*(n-1)/2)%26]);ans=seq.pop();let ix=alph.indexOf(ans);return make(cat,'空欄に入る文字を選んでください。（Zの次はA）',seq.join('、')+'、□',ans,[alph[(ix+1)%26],alph[(ix+25)%26],alph[(ix+2)%26]],'進む文字数が '+b+'、'+(b+1)+'、'+(b+2)+'、'+(b+3)+'、'+(b+4)+' と増えます。')}
 a=rand(1,9);b=rand(2,6);c=rand(1,9);let seq=Array.from({length:6},(_,n)=>n%2?c+Math.floor(n/2)*2:a+Math.floor(n/2)*b);ans=seq.pop();if(new Set(seq).size<3)return gen(cat,0);return make(cat,'空欄に入る数字は？',seq.join('、')+'、□',ans,nums(ans),'奇数番目は '+b+' ずつ増加、偶数番目は2ずつ増加する、2つの数列です。');
 }
 if(cat==='scan'){
 if(idx%3===0){let s=Array.from({length:rand(21,40)},()=>choice(['○','△','◇']));let t=choice(['○','◇']);ans=s.reduce((v,x,i)=>v+(x==='△'&&s[i-1]===t&&s[i+1]===t?1:0),0);return make(cat,'両隣が'+t+'である△はいくつありますか？',s.join(' '),ans,nums(ans), '条件を満たす△は左から '+ s.map((x,i)=>x==='△'&&s[i-1]===t&&s[i+1]===t?i+1:null).filter(Boolean).join('、')+(ans?' 番目。':'（なし）。'),null,null,true)}
 if(idx%3===1){let pool='bBdDpPqQ69Rr8S5Xx7';let s=Array.from({length:rand(9,14)},()=>choice(pool.split(''))).join('');let ix=shuffle([...s].map((_,i)=>i)).slice(0,3);let wrong=ix.map(i=>s.slice(0,i)+choice([...pool].filter(x=>x!==s[i]))+s.slice(i+1));return make(cat,'完全に一致する文字列を選んでください。',s,s,wrong,'大文字・小文字・数字を左から照合すると一致します。')}
 let a=choice(['A','B','P','Q','8','6']),s=Array.from({length:rand(28,45)},()=>choice([a,'X','O','9','7']));ans=s.filter(x=>x===a).length;return make(cat,'次の列に「'+a+'」はいくつ含まれますか？',s.join(' '),ans,nums(ans),'指定文字の出現回数は'+ans+'回。',null,null,true)
 }
 if(cat==='space'){
 const k=idx%5;
 if(k<2){let rows=Array.from({length:2},()=>Array.from({length:3},()=>rand(1,5)));if(k===0){let m=rows[0].map((v,i)=>Math.max(v,rows[1][i]));ans=m.join('・');wrong=[0,1,2].map(i=>m.map((n,j)=>n+(i===j?1:0)).join('・'));return make(cat,'正面から見える積み木の高さを左から選んでください。','',ans,wrong,'各列の最大値は '+ans+'。','stacks',rows)}ans=rows.flat().reduce((x,y)=>x+y,0);return make(cat,'積み木の総数はいくつ？（数字は高さ）','',ans,nums(ans),'すべての位置の高さを足すと'+ans+'個。','stacks',rows,true)}
 if(k===2){let labels=shuffle(['A','B','C','D','E','F']);let grid=[['',labels[0],'',''],[labels[1],labels[2],labels[3],labels[4]],['',labels[5],'','']];let pair=[[0,5],[1,3],[2,4]];let p=choice(pair);let q=choice(p);let o=p.find(n=>n!==q);return make(cat,'展開図を折り曲げると、'+labels[q]+'と向かい合う面は？','',labels[o],labels.filter((x,i)=>i!==q&&i!==o), '折り曲げたとき、'+labels[q]+'と'+labels[o]+'は向かい合います。','net',grid)}
 if(k===4){const w=rand(4,6),h=rand(3,5),view=choice(['front','right']);let cells=Array.from({length:h},()=>Array.from({length:w},()=>rand(0,3)===0?1:0));const line=view==='front'?Array.from({length:w},(_,i)=>cells.some(row=>row[i]===1)):cells.map(row=>row.some(x=>x===1));ans=line.filter(Boolean).length;return make(cat,'柱を'+(view==='front'?'手前':'右側')+'から見ると何本に見える？','●は同じ高さの柱。視線方向に重なる柱は1本に見えます。',ans,nums(ans), (view==='front'?'柱がある列':'柱がある行')+'は '+line.map((v,i)=>v?i+1:null).filter(Boolean).join('、')+'。重なる柱は一つに数えて'+ans+'本。','projection',{cells,view},true)}
 a=rand(2,5);b=rand(2,6);let terms=Array.from({length:Math.min(a,b)},(_,i)=>(a-i)*(b-i));ans=terms.reduce((s,x)=>s+x,0);return make(cat,'格子の正方形は全部でいくつ？（大きさを問わない）','',ans,nums(ans), 'サイズ別に '+terms.join('＋')+'＝'+ans+' 個。','grid',[a,b],true)
 }
 if(cat==='direction'){
 let dx=0,dy=0,f=rand(0,3),start=f,moves=[];const names=['北','東','南','西'];for(let i=0;i<3;i++){let turn=choice([-1,1]);f=(f+turn+4)%4;let d=rand(1,6)*100;dx+=[0,1,0,-1][f]*d;dy+=[1,0,-1,0][f]*d;moves.push((turn===1?'右':'左')+'に90度回転し'+d+'m進む')}
 if(dx===0&&dy===0)return gen(cat,idx);
 const angle=(Math.round(Math.atan2(dx,dy)*4/Math.PI)+8)%8;
 // Direction means quadrant when both coordinates nonzero, regardless of relative lengths.
 ans=dx===0?(dy>0?'北':'南'):dy===0?(dx>0?'東':'西'):(dy>0?'北':'南')+(dx>0?'東':'西');return make(cat,'現在地は出発地点から見てどの方角？',names[start]+'を向いて出発。'+moves.join(' → ')+'。',ans,shuffle(dirList.filter(x=>x!==ans)), '東西方向：'+(dx===0?'0m':(dx>0?'東':'西')+Math.abs(dx)+'m')+'、南北方向：'+(dy===0?'0m':(dy>0?'北':'南')+Math.abs(dy)+'m')+'。よって'+ans+'。')
 }
 if(cat==='word'){let data=wordPairs[idx%wordPairs.length];return make(cat,'最も自然につながる組を選んでください。',data[0]+' → □ → □ → '+data[3],data[1]+' → '+data[2],data[4],data.slice(0,4).join(' → ')+' と自然につながります。')}
 if(cat==='math'){
 let k=idx%3;if(k===0){let price=rand(8,40)*500,discount=choice([10,20,25,30,40]);let sale=price*(100-discount)/100;return make(cat,'定価から'+discount+'％割引して'+sale.toLocaleString()+'円。定価はいくら？','',price,[price+500,price-500,price+1000],''+sale+'×100÷'+(100-discount)+'＝'+price+' 円。',null,null,true)}
 if(k===1){a=rand(3,12);b=rand(2,10);c=rand(2,6);ans=a*b+c;return make(cat,a+'人に'+b+'個ずつ配ると'+c+'個余った。最初に何個あった？','',ans,nums(ans), a+'×'+b+'＋'+c+'＝'+ans+' 個。',null,null,true)}
 a=rand(3,12)*10;b=rand(2,9);ans=a*b/10;return make(cat,a+'の'+b+'割はいくつ？','',ans,nums(ans), a+'×'+b+'÷10＝'+ans+'。',null,null,true)
 }
}
export function build(count,only=null,base=false){if(base)return baseline.map(q=>({...q}));const pool=only?[only]:cats.map(c=>c.id);const arr=[];const cs=Object.fromEntries(pool.map(x=>[x,x==='word'?rand(0,wordPairs.length-1):0]));for(let i=0;i<count;i++){let cat=pool[i%pool.length];let q;do{q=gen(cat,cs[cat]++)}while(arr.some(x=>x.stem===q.stem&&x.detail===q.detail&&JSON.stringify(x.data)===JSON.stringify(q.data))&&cat!=='word');arr.push(q)}return shuffle(arr)}
export function buildTopic(topic,count=5){const [cat,kind]=topic.split(':');const strides={rule:3,scan:3,space:5,math:3,word:1,direction:1};const arr=[];let index=Number(kind)||0;if(cat==='word')index=rand(0,wordPairs.length-1);for(let i=0;i<count;i++){let q,attempts=0;do{q=gen(cat,index);attempts++}while(attempts<100&&arr.some(x=>x.stem===q.stem&&x.detail===q.detail&&JSON.stringify(x.data)===JSON.stringify(q.data)));arr.push(q);index+=cat==='word'?1:strides[cat]||1}return arr}
export const freePrompts=[
{kind:'連想',prompt:'風船 → □ → □ → 旅行',example:'風船 → 空 → 飛行機 → 旅行',tip:'前の単語との共通点、次の単語との関係がそれぞれ自然か確認します。'},
{kind:'列挙',prompt:'スマートフォンの代わりになるものをできるだけ多く列挙してください。',example:'時計、カメラ、地図、電卓、ラジオ、辞書、手帳、ノートPC、固定電話、ゲーム機',tip:'機能（連絡・撮影・情報検索・娯楽・決済など）ごとに発想を広げましょう。'},
{kind:'連想',prompt:'鉛筆 → □ → □ → 料理',example:'鉛筆 → 記録 → レシピ → 料理',tip:'特徴から用途へ、抽象化と具体化を組み合わせます。'},
{kind:'列挙',prompt:'空き箱の使い道をできるだけ多く列挙してください。',example:'小物入れ、梱包、工作材料、収納、プレゼント包装、仕切り、猫のおもちゃ、ディスプレイ台',tip:'用途・素材・形・利用者を切り替えて考えましょう。'},
{kind:'列挙',prompt:'傘の代わりに使えるもの、または傘と同じ目的を果たせるものをできるだけ多く列挙してください。',example:'レインコート、帽子、タープ、屋根、ビニールシート、ポンチョ、日よけ、濡れない通路',tip:'雨を防ぐ、日差しを防ぐ、移動せず待つなど、目的別に考えます。'}
];
