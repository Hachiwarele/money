import {EXP,INC,COLORS,today,monthShift,nextDate,validDate,amountOK,periodLabel,uid,totals,validate,csv} from './model.js?v=5';
import {change} from './db.js?v=5';
const $=s=>document.querySelector(s), esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const paths={home:'M3 10 12 3l9 7v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1Z',list:'M5 6h14M5 12h14M5 18h14',plus:'M12 5v14M5 12h14',repeat:'M17 2l4 4-4 4M3 11V9a3 3 0 0 1 3-3h15M7 22l-4-4 4-4m14-1v2a3 3 0 0 1-3 3H3',chart:'M4 20V10m5 10V4m6 16v-7m5 7V7',settings:'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8Z M12 2v3m0 14v3M2 12h3m14 0h3M5 5l2 2m10 10 2 2M5 19l2-2M17 7l2-2',left:'m15 5-7 7 7 7',right:'m9 5 7 7-7 7',close:'M6 6l12 12M18 6 6 18',down:'M12 4v15m-6-6 6 6 6-6',up:'M12 20V5m-6 6 6-6 6 6',search:'M10 18a8 8 0 1 0 0-16 8 8 0 0 0 0 16Zm6-2 5 5',calendar:'M4 5h16v16H4zM8 3v4m8-4v4M4 10h16',wallet:'M3 5h17v15H3zM15 11h6v4h-6',edit:'m4 16 12-12 4 4L8 20H4z',trash:'M4 7h16M9 7V4h6v3M7 7l1 13h8l1-13M10 11v5m4-5v5'};
Object.assign(paths,{
 settings:'M4 7h5m4 0h7M4 17h9m4 0h3M13 7a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0M18 17a2.5 2.5 0 1 1-5 0 2.5 2.5 0 1 1 5 0',
 list:'M5 21V3l3 2 4-2 4 2 3-2v18l-3-2-4 2-4-2zM9 9h6m-6 5h4',
 chart:'M3 19V6m0 13h18M7 14l5-6 4 3 5-7',
 home:'M3 10 10.5 3.5Q12 2.2 13.5 3.5L21 10v8q0 3-3 3H6q-3 0-3-3ZM9 16h6'
});
function icon(n){return '<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.65" stroke-linecap="round" stroke-linejoin="round"><path d="'+(paths[n]||paths.wallet)+'"/></svg>'}
let state,month=today().slice(0,7),page='home',filter='all',query='',analysisYear=Number(month.slice(0,4)),busy=false,toastTimer;
const navs=[['home','ホーム','home'],['ledger','明細','list'],['add','入力','plus'],['subs','サブスク','repeat'],['analysis','分析','chart']];
const main=$('#main'),modal=$('#modal'),body=$('#modalBody');
function toast(s){const alert=modal.open?$('#modalToast'):$('#toast');if(!alert)return;alert.textContent=s;alert.classList.add('show');clearTimeout(toastTimer);toastTimer=setTimeout(()=>alert.classList.remove('show'),2600)}
async function save(fn,msg){if(busy)return false;busy=true;try{state=await change(fn);render();if(msg){toast(msg);if(state.haptic){try{navigator.vibrate?.(12)}catch{}}};return true}catch(e){toast(e.message||'保存に失敗しました。');return false}finally{busy=false}}
function monthBar(){if(day&&period(day,state.start)!==month)day='';const [y,m]=month.split('-');return '<div class="month-bar"><button class="icon-button" data-action="prev" aria-label="前月">'+icon('left')+'</button><button class="month-picker" data-action="month">'+y+'年 <b>'+Number(m)+'月</b></button><button class="icon-button" data-action="next" aria-label="翌月">'+icon('right')+'</button></div>'+(state.start===1?'':'<p class="period">'+range(month)+' 〜 '+lastDay(month)+'</p>')}
const monthRows=()=>inMonth(month);
function sorted(rows){return [...rows].sort((a,b)=>b.date.localeCompare(a.date)||b.id.localeCompare(a.id))}
function heading(label,action='',text=''){return '<div class="section-heading"><h2>'+label+'</h2>'+(action?'<button class="text-button" data-action="'+action+'">'+text+' '+icon('right')+'</button>':'')+'</div>'}
function empty(label,desc,action='add',button='記録を追加'){return '<div class="empty"><div class="empty-icon">'+icon(action==='newsub'?'repeat':'list')+'</div><strong>'+label+'</strong><p>'+desc+'</p>'+(action?'<button class="secondary" data-action="'+action+'">'+button+'</button>':'')+'</div>'}
function row(t){const c=cat(t);return '<button class="transaction" data-action="edit" data-id="'+esc(t.id)+'"><span class="category-icon" style="--cat:'+ c.color+'">'+mark(c)+'</span><span class="row-desc"><strong>'+esc(t.memo||t.category)+'</strong><small>'+esc(t.category)+(t.subscriptionId?' · 自動計上':'')+'</small></span><span class="row-amount '+(t.type==='income'?'positive':'')+'">'+(t.type==='income'?'+':'−')+money(t.amount)+'<small>'+t.date.slice(5).replace('-','/')+'</small></span></button>'}
function breakdown(rows){const expense=totals(rows).expense;const cats=state.cats.expense.map(({name:n,color,mark})=>({n,c:COLORS.includes(color)?(mark==='食'?'var(--chart)':('var(--tone'+(COLORS.indexOf(color)%4)+')')):color,v:rows.filter(t=>t.type==='expense'&&t.category===n).reduce((s,t)=>s+t.amount,0)})).filter(t=>t.v).sort((a,b)=>b.v-a.v);let pos=0;const segments=cats.map(c=>{const start=pos;pos+=c.v/expense*100;return c.c+' '+start+'% '+pos+'%'});return '<div class="breakdown"><div class="donut" style="background:'+(expense?'conic-gradient('+segments.join(',')+')':'var(--tone1)')+'"><div><small>支出合計</small><strong>'+money(expense)+'</strong></div></div><div class="legend">'+(cats.length?cats.map(c=>'<div><span class="legend-dot" style="background:'+c.c+'"></span><span>'+esc(c.n)+'</span><b>'+money(c.v)+'</b></div>').join(''):'<p class="muted">この期間の支出はありません</p>')+'</div></div>'}
function subRow(s){return '<button class="transaction" data-action="editsub" data-id="'+esc(s.id)+'"><span class="category-icon sub-icon">'+logo(s)+'</span><span class="row-desc"><strong>'+esc(s.name)+'</strong><small>'+(s.status==='active'?s.next.slice(5).replace('-','/')+' 更新予定':s.status==='paused'?'一時停止中':'解約済み')+'</small></span><span class="row-amount">'+money(s.amount)+'<small>'+(s.type?(s.type==='income'?'収入 · ':'固定費 · '):'')+periodLabel(s.months)+'</small></span></button>'}
function home(){let rows=monthRows(),{income,expense}=totals(rows),balance=income-expense,subs=state.subscriptions.filter(s=>!s.type&&s.status==='active').sort((a,b)=>a.next.localeCompare(b.next));return monthBar()+'<section class="balance"><div class="eyebrow">'+(month===period(today(),state.start)?'今月の収支':Number(month.slice(5))+'月の収支')+'</div><div class="big-number '+(balance<0?'negative':'')+'">'+(balance>0?'+':balance<0?'−':'')+money(Math.abs(balance))+'</div><div class="income-expense"><div><span>'+icon('down')+'収入</span><strong class="positive">'+money(income)+'</strong></div><div><span>'+icon('up')+'支出</span><strong>'+money(expense)+'</strong></div></div><div class="balance-bar"><i style="width:'+(income+expense?income/(income+expense)*100:0)+'%"></i></div></section><section>'+heading('支出の内訳','analysis','分析')+breakdown(rows)+'</section><section>'+heading('次回のサブスク更新','subs','すべて')+(subs.length?subs.slice(0,3).map(subRow).join(''):empty('サブスクは未登録です','','newsub','サブスクを追加'))+'</section><section>'+heading('最近の明細','ledger','すべて')+(rows.length?sorted(rows).slice(0,5).map(row).join(''):empty('まだ明細はありません',''))+'</section>'}
function ledger(){let rows=monthRows().filter(t=>(filter==='all'||t.type===filter)&&(!query||(t.memo+' '+t.category+' '+t.amount).toLowerCase().includes(query.toLowerCase())));let groups={};for(const t of sorted(rows))(groups[t.date]??=[]).push(t);return '<div class="pair"><h1>明細</h1>'+btn('calendar',calendar?'一覧':'カレンダー')+'</div>'+monthBar()+'<div class="segments">'+[['all','すべて'],['expense','支出'],['income','収入']].map(([k,v])=>'<button data-action="filter" data-id="'+k+'" class="'+(filter===k?'selected':'')+'">'+v+'</button>').join('')+'</div><label class="search">'+icon('search')+'<input id="search" placeholder="メモ・カテゴリ・金額を検索" value="'+esc(query)+'"></label><div id="ledgerRows">'+listView(rows)+'</div>'}
function ledgerList(groups,rows){return rows.length?Object.entries(groups).map(([d,r])=>'<div class="day-label">'+d.slice(5).replace('-','月')+'日 <span>'+r.length+'件</span></div>'+r.map(row).join('')).join(''):empty('該当する明細はありません','条件を変えるか、新しい明細を登録できます。')}
function subs(){let active=state.subscriptions.filter(s=>!s.type&&s.status==='active'),other=state.subscriptions.filter(s=>!s.type&&s.status!=='active'),monthly=active.reduce((a,s)=>a+s.amount/s.months,0);return '<div class="page-heading"><h1>サブスク</h1><button class="primary compact" data-action="newsub">'+icon('plus')+'追加</button></div><section class="balance"><div class="eyebrow">月額換算 · '+active.length+'件契約中</div><div class="big-number">'+money(Math.round(monthly))+'</div><div class="sub-year"><span>年間換算</span><strong>'+money(Math.round(monthly*12))+'</strong></div></section><section>'+heading('契約中')+(active.length?active.sort((a,b)=>a.next.localeCompare(b.next)).map(subRow).join(''):empty('契約中のサブスクはありません','更新日に自動で支出を記録します。','newsub','サブスクを追加'))+'</section>'+(other.length?'<section>'+heading('停止・解約済み')+other.map(subRow).join('')+'</section>':'')+'<p class="footnote">更新日を過ぎた支払いは、次回起動時に自動計上されます。</p>'}
function analysis(){let y=analysisYear,rows=state.transactions.filter(t=>period(t.date,state.start).startsWith(String(y)+'-')),sum=totals(rows),months=Array.from({length:12},(_,i)=>totals(rows.filter(t=>period(t.date,state.start).startsWith(y+'-'+String(i+1).padStart(2,'0'))))),max=Math.max(1,...months.flatMap(m=>[m.income,m.expense]));return '<h1>分析</h1><div class="month-bar"><button class="icon-button" data-action="yearprev" aria-label="前年">'+icon('left')+'</button><b>'+y+'年</b><button class="icon-button" data-action="yearnext" aria-label="翌年">'+icon('right')+'</button></div><section class="balance"><div class="eyebrow">年間収支</div><div class="big-number '+(sum.income<sum.expense?'negative':'')+'">'+(sum.income<sum.expense?'−':sum.income>sum.expense?'+':'')+money(Math.abs(sum.income-sum.expense))+'</div><div class="income-expense"><div><span>収入</span><strong class="positive">'+money(sum.income)+'</strong></div><div><span>支出</span><strong>'+money(sum.expense)+'</strong></div></div></section><section>'+heading('月別収支')+'<div class="chart-legend"><span><i></i>収入</span><span><i></i>支出</span></div><div class="bars">'+months.map((m,i)=>'<button class="bar-col" data-action="inspectmonth" data-id="'+(y+'-'+String(i+1).padStart(2,'0'))+'" aria-label="'+(i+1)+'月 収入 '+money(m.income)+' 支出 '+money(m.expense)+'"><div class="bars-inner"><i style="height:'+m.income/max*100+'%"></i><i style="height:'+m.expense/max*100+'%"></i></div><small>'+(i+1)+'</small></button>').join('')+'</div></section><section>'+heading('年間支出の内訳')+breakdown(rows)+'</section>'}
function render(){if(!state)return;applyTheme();const nav=$('#nav');
 nav.style.setProperty('--slot',navs.findIndex(([id])=>id===page));
 main.dataset.page=page;
 if(!nav.children.length)nav.innerHTML=navs.map(([id,label,n])=>'<button data-action="'+id+'" class="'+(id==='add'?'nav-add':page===id?'active':'')+'" '+(page===id?'aria-current="page"':'')+'><span>'+icon(n)+'</span><small>'+label+'</small></button>').join('');
 for(const button of nav.querySelectorAll('button')){
   const active=button.dataset.action===page;
   button.classList.toggle('active',active);
   if(active) button.setAttribute('aria-current','page'); else button.removeAttribute('aria-current');
 }
 main.innerHTML=({home,ledger,subs,analysis}[page]||home)();decorate()}
function go(p){page=p;location.hash=p;render();window.scrollTo(0,0)}
function openModal(html){body.innerHTML=html+'<div id="modalToast" role="status" aria-live="polite"></div>';if(!modal.open)modal.showModal();modal.scrollTop=0}
const modalHead=t=>'<div class="modal-head"><h2>'+t+'</h2><button class="icon-button" data-action="close" aria-label="閉じる">'+icon('close')+'</button></div>';
let draft;

import {period,calculate,rename,dateStr,money as yen} from './model.js?v=5'
let calendar=false,day='',catType='expense',fromEntry=false,existing=false,formula='',replaceAmount=false
const money=n=>state?.mask?'¥••••':yen(n)
const btn=(action,label,id='',cls='secondary')=>`<button type="button" class="${cls}" data-action="${action}" data-id="${esc(id)}">${label}</button>`
const visible=k=>state.cats[k].filter(c=>!c.hidden)
const cat=t=>state.cats[t.type].find(c=>c.name===t.category)
function lastDay(m){const d=new Date(range(monthShift(m,1))+'T12:00:00');d.setDate(d.getDate()-1);return dateStr(d)}
const range=m=>nextDate(m+'-01',0,state.start)
const inMonth=m=>state.transactions.filter(t=>period(t.date,state.start)===m)
function comparison(){
 const now=totals(monthRows()).expense
 return '<section>'+heading('支出比較')+[[0,'選択月'],[-1,'前月'],[-12,'前年同月']].map(([i,label])=>{
 const m=monthShift(month,i),v=totals(inMonth(m)).expense
 return `<div class="compare"><span>${label} · ${m.replace('-','/')}</span><b>${money(v)}</b><small>${i&&!state.mask?'差 '+(now>v?'+':'')+money(now-v):''}</small></div>`
 }).join('')+'</section>'
}
function calendarGrid(rows){
 if(!calendar)return ''
 const d=new Date(range(month)+'T12:00:00'),end=range(monthShift(month,1))
 let html='<div class="cal">'+[...'日月火水木金土'].map(n=>'<small>'+n+'</small>').join('')+'<i></i>'.repeat(d.getDay())
 for(let i=0;i<32&&dateStr(d)<end;i++,d.setDate(d.getDate()+1)){
  const key=dateStr(d),r=rows.filter(t=>t.date===key),sum=totals(r)
  html+=btn('day',`${d.getDate()===1?d.getMonth()+1+'/':''}${d.getDate()}<small>${r.length?state.mask?'••':r.length+'件':''}</small>`,key,(day===key?'picked ':'')+(key===today()?'today':''))
 }
 return html+'</div>'+(day?btn('day','全日を表示')+btn('dayAdd',day.slice(5)+' に追加',day):'')
}
function listView(rows){
 const groups={}
 for(const t of sorted(rows))if(!calendar||!day||t.date===day)(groups[t.date]??=[]).push(t)
 return calendarGrid(rows)+ledgerList(groups,Object.values(groups).flat())
}
function logo(s){
 if(s.logo)return '<img class="brand" alt="" src="'+esc(s.logo)+'">' 
 if(s.type)return esc(cat(s)?.mark)
 const brand=[[/netflix|ネットフリックス/i,'N','#ff3948','#10090a'],[/youtube|ユーチューブ/i,'▶','#fff','#e62121'],[/spotify/i,'≋','#06221b','#46dd85'],[/amazon|アマゾン/i,'a','#ffbb47','#1b2938'],[/disney/i,'D+','#fff','#124693'],[/chatgpt/i,'GPT','#fff','#167b69'],[/apple|icloud/i,'','#fff','#384253']].find(([re])=>re.test(s.name))
 return brand?`<b class="brand" style="color:${brand[2]};background:${brand[3]}">${brand[1]}</b>`:esc(Array.from(s.name)[0])
}
function fixed(){
 return '<section>'+heading('固定費・定期収入')+btn('fixed','＋ 固定費','expense')+btn('fixed','＋ 定期収入','income')+state.subscriptions.filter(s=>s.type).map(subRow).join('')+'</section>'
}
const themes={
 D:['マットブラック','#090a0b','#9af3ca','#95f1c7'],
 E:['パールホワイト','#f4f8fc','#00694f','#91f3ce'],
 G:['マリンネイビー','#0d3255','#9bfad9','#9bfad9']
}
function applyTheme(){
 const root=document.documentElement
 const id=state.theme
 const [,base,ink,fill]=themes[id]
 root.dataset.theme=id
 document.querySelector('meta[name="theme-color"]').content=base
 const custom=state.accent!=='#89f3db'
 const rgb=state.accent.slice(1).match(/../g).map(x=>parseInt(x,16))
 const luminance=rgb[0]*.299+rgb[1]*.587+rgb[2]*.114
 const adjust=id!=='E'?Math.max(0,170-luminance):Math.min(0,94-luminance)
 root.style.setProperty('--accent',custom?'rgb('+rgb.map(n=>Math.min(255,Math.max(0,n+adjust))).join(',')+')':ink)
 root.style.setProperty('--fill',custom?state.accent:fill)
 root.style.setProperty('--onfill',(custom&&luminance<140)?'white':'#071c16')
}
function themePicker(){
 return '<h3>テーマ</h3><div class="themes">'+Object.entries(themes).map(([key,[name,bg,ink]])=>
 '<button type="button" data-action="theme" data-id="'+key+'" aria-pressed="'+(state.theme===key)+'"><span aria-hidden="true" style="background:'+bg+';color:'+ink+'"></span>'+name+'</button>').join('')+'</div>'
}
const symbols={
 食:'M3 3v6q0 3 3 3t3-3V3M6 3v18M19 21V3q-6 3-5 11h5',
 日:'M2 9h20l-3 11H5ZM6 9l4-6m8 6-4-6M9 13v4m6-4v4',
 駅:'M5 15V6q0-4 7-4t7 4v9q0 3-3 3H8q-3 0-3-3M5 7h14M5 12h14M8 15h1m6 0h1M8 18l-3 4m11-4 3 4',
 家:'M2 11 12 2l10 9M5 9v12h5v-7h4v7h5V9',
 光:'M9 17c0-4-4-4-4-9a7 7 0 0 1 14 0c0 5-4 5-4 9zM10 21h4',
 通:'M8 2h8q3 0 3 3v14q0 3-3 3H8q-3 0-3-3V5q0-3 3-3M11 18h2',
 遊:'M7 6h10q3 0 4 5l1 6q0 5-6-1H8q-6 6-6 1l1-6q1-5 4-5M6 11h4M8 9v4m7-1h.5m2-2h.5',
 交:'M12 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0M1 21a7 7 0 0 1 14 0M16 4a4 4 0 0 1 0 8m1 3q5 1 5 6',
 衣:'M8 3q4 6 8 0l6 4-3 5-2-1v10H7V11l-2 1-3-5Z',
 医:'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
 '↻':paths.repeat,'￥':'M5 3l7 9 7-9M6 12h12M6 16h12M12 12v9','＋':paths.plus,
 '…':'M4 12h1m6 0h1m6 0h1','★':'M12 2l3 7 7 1-5 5 1 7-6-4-6 4 1-7-5-5 7-1Z'
}
Object.assign(paths,symbols)
function mark(c){return Object.hasOwn(symbols,c.mark)?icon(c.mark):esc(c.mark)}
document.addEventListener('input',e=>{
 if(e.target.matches('.dateBox input'))$('#dateText').textContent=e.target.value.replaceAll('-','/')||'日付'
})

function preferences(){
 return `<div class="pair">${btn('manage','支出カテゴリ','expense')}${btn('manage','収入カテゴリ','income')}</div>
 <label class="field">集計開始日（開始月に集計）<select id="start">${Array.from({length:31},(_,i)=>'<option '+(state.start===i+1?'selected':'')+' value="'+(i+1)+'">'+(i+1)+'日</option>').join('')}</select></label>
 <label class="setting-row">アクセントカラー<input type="color" id="accent" value="${state.accent}"></label>${btn("resetAccent","テーマ標準色に戻す","","text-button")}
 <label class="setting-row">金額を隠す<input type="checkbox" id="mask" ${state.mask?'checked':''}></label>
 <label class="setting-row">登録時に振動（対応端末のみ）<input type="checkbox" id="haptic" ${state.haptic?'checked':''}></label>
 ${btn('templates','テンプレート管理','','setting-row')}<p class="muted">前回のバックアップ出力　${state.backup||'未実施'}</p>`
}
function templates(){
 openModal(modalHead('テンプレート管理')+(state.templates.map((t,i)=>`<div class="pair"><span>${esc(t.memo||t.category)}　${money(t.amount)}</span>${btn('removeTpl','削除',i)}</div>`).join('')||'<p>明細入力で金額を入れ「ひな形に保存」を押してください。</p>')+btn('settings','設定へ'))
}
function shortcuts(){
 return state.templates.length?'<div class="strip">'+state.templates.map((t,i)=>btn('quick',esc(t.memo||t.category)+' '+money(t.amount),i)).join('')+'</div>':''
}
function entry(t,copy=false,date=today()){
 existing=!!t&&!copy
 draft={id:existing?t.id:uid(),type:t?.type||'expense',category:t?.category||visible('expense')[0].name,date:existing?t.date:date,memo:t?.memo||'',...(existing&&t.subscriptionId?{subscriptionId:t.subscriptionId}:{})}
 formula=t?String(t.amount):'';replaceAmount=!!t;drawEntry()
}
function categoryGrid(k,category){return `<div class="category-grid">${state.cats[k].filter(c=>!c.hidden||c.name===category).map(c=>btn('category',`<i>${mark(c)}</i><span>${esc(c.name)}</span>`,c.name,c.name===category?'selected':'')).join('')}</div>`}
function dateBox(name,label,value){return `<label class="dateBox">${icon("calendar")}<span id="dateText">${esc(value.replaceAll("-","/"))}</span><input aria-label="${label}" type="date" name="${name}" required value="${esc(value)}"></label>`}
function keypad(existing){return `<div class="pad">${['7','8','9','÷','4','5','6','×','1','2','3','−','0','00','⌫','+','C','='].map(v=>btn('key',v,v,'key')).join('')}<button class="primary">${existing?'変更を保存':'登録する'}</button></div>`}
function drawEntry(){
 const k=draft.type
 openModal(modalHead(existing?'明細の編集':'明細を入力')+`<form id="entryForm">
 <div class="segments">${['expense','income'].map(v=>btn('kind',v==='expense'?'支出':'収入',v,k===v?'selected':'')).join('')}</div>
 ${!existing&&state.templates.length?'<div class="strip">'+state.templates.map((t,i)=>btn('useTpl',esc(t.memo||t.category),i)).join('')+'</div>':''}
 <output id="result" aria-live="polite"></output>
 <div class="pair"><small>カテゴリ</small>${btn('manage','編集',k,'text-button')}</div>
 ${categoryGrid(k,draft.category)}
 <div class="fields">${dateBox('date','日付',draft.date)}<label>${icon("edit")}<input aria-label="メモ" name="memo" maxlength="500" placeholder="メモ" value="${esc(draft.memo)}"></label></div>
 ${keypad(existing)}
 <div class="pair">${btn('saveTpl','ひな形に保存','','text-button')}${existing?btn('copy','複製','','text-button')+btn('deleteentry','削除','','danger'):''}</div></form>`)
 showAmount()
}
function syncDraft(){const f=$('#entryForm');if(f){draft.date=f.elements.date.value;draft.memo=f.elements.memo.value;draft.amount=calculate(formula)}}
function showAmount(){
 const v=calculate(formula)
 $('#result').innerHTML='<small>'+formula.replace(/\d+/g,n=>Number(n).toLocaleString('ja-JP'))+'</small><strong>'+(formula&&!Number.isFinite(v)?'…':yen(v||0))+'</strong>'
}
function key(v){
 if(v==='C')formula=''
 else if(v==='⌫')formula=formula.slice(0,-1)
 else if(v==='='){const n=calculate(formula);if(!amountOK(n))return toast('計算式を確認してください');formula=String(n);replaceAmount=true;showAmount();return}
 else if(/^\d+$/.test(v)){
  const f=(replaceAmount?'':formula)+v
  if(/\d{10}/.test(f)||f.length>79)return
  formula=f.replace(/(^|[+×÷−])0+(?=\d)/g,'$1')
 }else if(formula)formula=formula.replace(/[+×÷−]$/,'')+v
 replaceAmount=false;showAmount()
}
document.addEventListener('keydown',e=>{
 if(!modal.open||!$('#result')||e.target.matches('input,select')||e.metaKey||e.ctrlKey)return
 const k=({'*':'×','/':'÷','-':'−',Backspace:'⌫'})[e.key]||e.key
 if(/^[0-9+×÷−=⌫]$/.test(k)){e.preventDefault();key(k)}
})


function manage(){
 const list=state.cats[catType]
 openModal(modalHead(catType==='income'?'収入カテゴリ':'支出カテゴリ')+'<div class="pair">'+btn('backCats','戻る')+btn('newCat','＋ 追加')+'</div><p class="muted">左端を長押しして移動、名前をタップして編集</p>'+list.map((c,i)=>`<div class="sort" data-index="${i}"><span class="grip">☰</span>${btn('categoryForm',`<i style="color:${c.color}">${mark(c)}</i> ${esc(c.name)}${c.hidden?'（非表示）':''}`,i,'catname')}${btn('up','↑',i,'move')}${btn('down','↓',i,'move')}</div>`).join(''))
}
function catForm(i){
 const list=state.cats[catType],c=list[i]||{name:'',mark:'●',color:'#78bdb2'}
 openModal(modalHead(i<0?'カテゴリ追加':'カテゴリ編集')+`<form id="catForm" data-index="${i}"><label class="field">名前<input name="title" maxlength="24" required value="${esc(c.name)}"></label><label class="field">アイコン（文字・絵文字）<input name="mark" maxlength="8" required value="${esc(c.mark)}"></label><label class="setting-row">グラフの色<input type="color" name="color" value="${c.color}"></label><label class="setting-row">入力候補から隠す<input type="checkbox" name="hidden" ${c.hidden?'checked':''}></label><button class="primary full">保存</button></form>`+btn('catList','一覧へ','','secondary full')+(i>=0?`<label class="field">統合先<select id="target"><option value="">選択してください</option>${list.map((x,j)=>j===i||x.hidden?'':'<option value="'+j+'">'+esc(x.name)+'</option>').join('')}</select></label>`+btn('merge','このカテゴリを統合',i,'danger full'):''))
}
async function reorder(i,j){
 if(i===j||j<0||j>=state.cats[catType].length)return
 const top=modal.scrollTop
 if(await save(st=>{const a=st.cats[catType];a.splice(j,0,a.splice(i,1)[0])})){manage();modal.scrollTop=top}
}
let drag,swipe
modal.addEventListener('pointerdown',e=>{
 const handle=e.target.closest('.grip')
 if(handle){
  handle.setPointerCapture(e.pointerId)
  drag={i:+handle.parentNode.dataset.index,handle}
  drag.timer=setTimeout(()=>{if(drag){drag.ready=true;handle.parentNode.classList.add('moving')}},270)
 }else if(e.target.closest('.modal-head')&&!e.target.closest('button'))swipe=e.clientY
})
modal.addEventListener('pointermove',e=>{
 if(!drag?.ready)return
 const row=document.elementFromPoint(e.clientX,e.clientY)?.closest('.sort')
 if(row){drag.j=+row.dataset.index;body.querySelectorAll('.sort').forEach(r=>r.classList.toggle('target',r===row))}
 const rect=modal.getBoundingClientRect()
 if(e.clientY<rect.top+60)modal.scrollTop-=10
 if(e.clientY>rect.bottom-60)modal.scrollTop+=10
})
function release(e){
 if(drag){clearTimeout(drag.timer);body.querySelectorAll('.sort').forEach(r=>r.classList.remove('moving','target'));if(e.type==='pointerup'&&drag.ready&&drag.j!=null)reorder(drag.i,drag.j);drag=null}
 if(e.type==='pointerup'&&swipe!=null&&e.clientY-swipe>85)modal.close()
 swipe=null
}
modal.addEventListener('pointerup',release);modal.addEventListener('pointercancel',release)
document.addEventListener('change',async e=>{
 const k=e.target.id
 if(['start','mask','haptic','accent'].includes(k)){
  const v=k==='start'?Number(e.target.value):k==='accent'?e.target.value:e.target.checked
  if(await save(st=>{st[k]=v})){if(k==='start'){month=period(today(),v);analysisYear=+month.slice(0,4);day='';render()}}
 }
})
async function categorySubmit(f){
 const i=+f.dataset.index,d=new FormData(f),c={name:d.get('title').trim(),color:d.get('color'),mark:d.get('mark').trim(),hidden:d.has('hidden')}
 if(!c.name||!c.mark||state.cats[catType].some((v,j)=>i!==j&&v.name===c.name))return toast('名前の重複・空欄を確認してください')
 const old=state.cats[catType][i]?.name
 if(await save(st=>{
  const list=st.cats[catType]
  if(i<0)list.push(c);else{rename(st,catType,old,c.name);list[i]=c}
  if(list.every(x=>x.hidden))throw Error('1件以上表示してください')
 })){if(fromEntry&&draft.category===old)draft.category=c.name;manage()}
}
function decorate(){
 if(state.mask)main.querySelectorAll('.big-number,.row-amount,.income-expense strong,.sub-year strong,.donut strong,.legend b,.compare b').forEach(el=>{if(el.firstChild)el.firstChild.textContent='¥••••'})
 if(page==='home'){
  const due=state.transactions.length+state.subscriptions.length+state.templates.length>0&&(!state.backup||Date.parse(today())-Date.parse(state.backup)>=30*86400000)
  main.querySelector('.balance').insertAdjacentHTML('afterend',(due?btn('settings','バックアップを保存しましょう　›','','notice'):'')+shortcuts())
 }
 if(page==='analysis')main.insertAdjacentHTML('beforeend',monthBar()+comparison())
 if(page==='subs')main.insertAdjacentHTML('beforeend',fixed())
}

function editSub(s,k=s?.type){
 const income=k==='income'
 const title=k?(income?'定期収入':'固定費'):'サブスク'
 const dateLabel=income?'次回入金日':k?'次回支払日':'次回更新日'
 const category=k?(s?.category||visible(k)[0].name):''
 const months=s?.months||1, custom=![1,12].includes(months)
 const names=k?['計上中','一時停止','終了']:['契約中','一時停止','解約済み']
 const status=s?.status||'active'
 formula=s?String(s.amount):'';replaceAmount=!!s
 openModal(modalHead(title+(s?'の編集':'を追加'))+`<form id="subForm" data-kind="${k||''}" data-id="${esc(s?.id||'')}">
 <div class="segments" role="group" aria-label="周期">${[[1,'毎月'],[12,'毎年'],['custom','その他']].map(([n,label])=>`<button type="button" data-action="cycle" data-id="${n}">${label}</button>`).join('')}</div>
 <input type="hidden" name="months" value="${custom?'custom':months}">
 <label id="customPeriod" hidden><input name="custom" type="number" inputmode="numeric" required min="1" max="120" aria-label="周期（1〜120か月）" value="${custom?months:3}"> か月ごと</label>
 <output id="result" aria-live="polite"></output>
 <div class="recName">${icon('edit')}<input name="name" aria-label="名称" required maxlength="100" placeholder="${income?'収入名（給与など）':k?'固定費名（家賃など）':'サービス名'}" value="${esc(s?.name||'')}">
 ${k?'':`<label class="pickLogo"><img alt="" ${s?.logo?'src="'+esc(s.logo)+'"':'hidden'}><span>${s?.logo?'変更':'＋ ロゴ'}</span><input type="file" aria-label="ロゴ画像" name="logo" accept="image/png,image/jpeg,image/webp"></label>`}</div>
 ${!k&&s?.logo?'<label class="removeLogo"><input type="checkbox" name="remove">ロゴを外す</label>':''}
 ${k?`<input type="hidden" name="category" value="${esc(category)}">${categoryGrid(k,category)}`:''}
 <div class="recLabels"><span>${dateLabel}</span><span>${k?'計上状況':'契約状況'}</span></div>
 <div class="fields">${dateBox('next',dateLabel,s?.next||today())}<label><select aria-label="${k?'計上状況':'契約状況'}" name="status">${['active','paused','cancelled'].map((v,i)=>`<option value="${v}" ${status===v?'selected':''}>${names[i]}</option>`).join('')}</select></label></div>
 <p class="recNote"></p>
 ${keypad(!!s)}
 ${s?btn('deletesub',title+'を削除',s.id,'danger full'):''}</form>`)
 const f=$('#subForm')
 setCycle(f,f.elements.months.value)
 showAmount()
 const selected=f.querySelector('.category-grid .selected')
 if(selected)selected.parentElement.scrollTop=selected.offsetTop-selected.parentElement.offsetTop
 const note=()=>{f.querySelector('.recNote').textContent=f.elements.status.value!=='active'?'自動計上は停止中です。再開時に日付をご確認ください。':f.elements.next.value<=today()?'今日までの分は保存時に自動計上されます。':dateLabel.slice(2)+'に合わせて自動計上されます。'}
 note();f.addEventListener('change',note)
 if(!k){
  const picker=f.querySelector('.pickLogo'),img=picker.querySelector('img')
  let url
  function preview(){
   if(url)URL.revokeObjectURL(url)
   const file=f.elements.logo.files[0]
   url=file&&file.size<=10000000?URL.createObjectURL(file):''
   const src=url||(f.elements.remove?.checked?'':s?.logo)
   img.hidden=!src
   if(src)img.src=src
   picker.querySelector('span').textContent=src?'変更':'＋ ロゴ'
  }
  f.elements.logo.onchange=()=>{if(f.elements.remove)f.elements.remove.checked=false;preview()}
  if(f.elements.remove)f.elements.remove.onchange=()=>{f.elements.logo.value='';preview()}
  modal.addEventListener('close',()=>{if(url)URL.revokeObjectURL(url)},{once:true})
 }
}
function setCycle(f,id){
 f.elements.months.value=id
 for(const b of f.querySelectorAll('[data-action=cycle]')){
  const active=b.dataset.id===id
  b.classList.toggle('selected',active)
  b.setAttribute('aria-pressed',String(active))
 }
 $('#customPeriod').hidden=f.elements.custom.disabled=id!=='custom'
}
function settings(){openModal(modalHead('設定')+'<section class="settings">'+themePicker()+preferences()+'<h3>データ管理</h3><p class="muted">家計データはこの端末のブラウザ内に保存されます。端末間で自動同期はされません。</p><button class="setting-row" data-action="backup">JSONバックアップを保存 '+icon('down')+'</button><button class="setting-row" data-action="restore">バックアップから復元 '+icon('up')+'</button><button class="setting-row" data-action="csv">全明細をCSVで出力 '+icon('down')+'</button><button class="setting-row" data-action="persist">端末内の保存を保護 '+icon('right')+'</button><h3>ホーム画面に追加</h3><p class="muted">iPhone：Safariの共有メニューから「ホーム画面に追加」。Mac：Safariのファイルメニューから「Dockに追加」（対応OS）。</p><p class="footnote">MONEY · v2.1<br>ブラウザのデータ削除や端末変更に備え、定期的なバックアップをおすすめします。</p></section>')}
function download(content,name,type){const url=URL.createObjectURL(new Blob([content],{type}));const a=document.createElement('a');a.href=url;a.download=name;document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),10000)}
document.addEventListener('click',async e=>{const b=e.target.closest('[data-action]');if(!b||!state)return;const a=b.dataset.action,id=b.dataset.id,t=state.transactions.find(t=>t.id===id),s=state.subscriptions.find(t=>t.id===id);
 if(['home','ledger','subs','analysis'].includes(a)){go(a);return}
 switch(a){
 case 'resetAccent':if(await save(st=>st.accent='#89f3db'))$('#accent').value=state.accent;break;
 case 'theme':
  if(Object.hasOwn(themes,id)&&await save(st=>{st.theme=id})){
   body.querySelectorAll('[data-action=theme]').forEach(el=>el.setAttribute('aria-pressed',String(el.dataset.id===id)))
  }
  break;
 case 'cycle':setCycle(b.form,id);break;
 case 'key':key(id);break;
 case 'copy':syncDraft();if(amountOK(draft.amount))entry(draft,true);else toast('金額を確認してください');break;
 case 'manage':fromEntry=!!$('#entryForm');if(fromEntry)syncDraft();catType=id;manage();break;
 case 'backCats':if(fromEntry){if(!cat(draft))draft.category=visible(draft.type)[0].name;drawEntry()}else settings();break;
 case 'catList':manage();break;
 case 'newCat':catForm(-1);break;
 case 'categoryForm':catForm(+id);break;
 case 'up':case 'down':await reorder(+id,+id+(a==='up'?-1:1));break;
 case 'merge':{
 const j=$('#target').value;if(!j)return toast('統合先を選んでください')
 const list=state.cats[catType],old=list[id].name,name=list[j].name
 if(confirm(old+' を '+name+' に統合します。過去の明細・定期登録・ひな形も変更されます。')&&await save(st=>{rename(st,catType,old,name);st.cats[catType].splice(+id,1)})){if(fromEntry&&draft.category===old)draft.category=name;manage()}
 break}
 case 'saveTpl':{
 syncDraft();const {type,category,memo,amount}=draft
 if(!amountOK(amount))return toast('金額を確認してください')
 await save(st=>st.templates.push({id:uid(),type,category,memo,amount}),'ひな形を保存しました');break}
 case 'templates':templates();break;
 case 'removeTpl':if(confirm('ひな形を削除しますか？')&&await save(st=>st.templates.splice(+id,1)))templates();break;
 case 'useTpl':syncDraft();entry(state.templates[id],true,draft.date);break;
 case 'quick':{
 const t=state.templates[id],date=today()
 if(await save(st=>st.transactions.push({...t,id:uid(),date}),'今日の明細に登録しました')){month=period(date,state.start);render()}
 break}
 case 'calendar':calendar=!calendar;day='';render();break;
 case 'day':day=day===id?'':id;render();break;
 case 'dayAdd':entry(null,false,id);break;
 case 'fixed':editSub(null,id);break;

case 'prev':month=monthShift(month,-1);render();break;case 'next':month=monthShift(month,1);render();break;case 'month':openModal(modalHead('表示する月')+'<form id="monthForm"><label class="field">年月<input type="month" name="month" value="'+month+'" required></label><button class="primary full">表示する</button></form>');break;
 case 'add':entry();break;case 'edit':if(t)entry(t);break;case 'newsub':editSub();break;case 'editsub':if(s)editSub(s);break;case 'close':modal.close();break;case 'settings':settings();break;case 'filter':filter=id;render();break;
 case 'yearprev':analysisYear--;render();break;case 'yearnext':analysisYear++;render();break;case 'inspectmonth':month=id;filter='all';query='';go('ledger');break;
 case 'kind':syncDraft();draft.type=id;draft.category=visible(id)[0].name;drawEntry(body.dataset.existing==='true');break;
 case 'category':
   if(b.form.id==='subForm')b.form.elements.category.value=id;else draft.category=id;
   for(const item of body.querySelectorAll('.category-grid button')){
     item.classList.toggle('selected',item===b);
     item.setAttribute('aria-pressed',String(item===b));
   }
   break;
 case 'deleteentry':if(confirm('この明細を削除しますか？ 自動計上分も再登録されません。')&&await save(st=>{if(draft.subscriptionId)(st.skipped??=[]).push(draft.id);st.transactions=st.transactions.filter(t=>t.id!==draft.id)},'削除しました'))modal.close();break;
 case 'deletesub':if(confirm('この定期登録を削除しますか？ 過去の明細は残ります。')&&await save(st=>{st.subscriptions=st.subscriptions.filter(t=>t.id!==id)},'削除しました'))modal.close();break;
 case 'backup':download(JSON.stringify({...state,backup:today()},null,2),'money-backup-'+today()+'.json','application/json');await save(st=>st.backup=today());settings();break;
 case 'csv':await save(()=>{});download(csv(sorted(state.transactions)),'money-'+today()+'.csv','text/csv;charset=utf-8');break;
 case 'restore':$('#restoreFile').click();break;
 case 'persist':try{const ok=await navigator.storage?.persist?.();toast(ok?'端末内データの永続保存が許可されました':'保存保護は利用できません。バックアップを保存してください。')}catch{toast('保存保護を設定できませんでした')}break;
 }});
document.addEventListener('input',e=>{if(e.target.id==='search'){query=e.target.value;let rows=monthRows().filter(t=>(filter==='all'||t.type===filter)&&(!query||(t.memo+' '+t.category+' '+t.amount).toLowerCase().includes(query.toLowerCase()))),groups={};for(const t of sorted(rows))(groups[t.date]??=[]).push(t);$('#ledgerRows').innerHTML=listView(rows)}});
document.addEventListener('submit',async e=>{e.preventDefault();const f=e.target;if(!state)return;
 if(f.id==='catForm')return categorySubmit(f);if(f.id==='entryForm'){syncDraft();let n=Number(draft.amount);if(!amountOK(n)||!validDate(draft.date)){toast('金額と日付を確認してください');return}let t={...draft,amount:n};if(t.subscriptionId===undefined)delete t.subscriptionId;if(await save(st=>{const i=st.transactions.findIndex(x=>x.id===t.id);if(i<0)st.transactions.push(t);else st.transactions[i]=t},'明細を保存しました')){month=period(t.date,state.start);day='';filter='all';query='';modal.close();if(page==='subs')go('home');else render()}}
 if(f.id==='subForm'){const d=new FormData(f),old=state.subscriptions.find(s=>s.id===f.dataset.id),n=calculate(formula),months=Number(d.get('months')==='custom'?d.get('custom'):d.get('months')),next=String(d.get('next')),name=String(d.get('name')).trim(),status=String(d.get('status'));if(!name||!amountOK(n)||!validDate(next)||!Number.isInteger(months)||months<1||months>120){toast('入力内容を確認してください');return}let logo=d.has('remove')?null:old?.logo;
 const file=d.get('logo')
 if(file?.size){
  const url=URL.createObjectURL(file)
  try{
   if(!['image/png','image/jpeg','image/webp'].includes(file.type)||file.size>10000000)throw Error()
   const img=new Image();img.src=url;await img.decode()
   const canvas=document.createElement('canvas');canvas.width=canvas.height=96
   const ratio=96/Math.max(img.width,img.height),w=img.width*ratio,h=img.height*ratio
   canvas.getContext('2d').drawImage(img,(96-w)/2,(96-h)/2,w,h)
   logo=canvas.toDataURL('image/png')
  }catch{return toast('10MB以下のPNG・JPEG・WebPを選んでください')}finally{URL.revokeObjectURL(url)}
 }
 const s={...(logo?{logo}:{}),...(f.dataset.kind?{type:f.dataset.kind,category:d.get('category')}:{}),id:old?.id||uid(),name,amount:n,months,next,anchor:old&&old.next===next?old.anchor:Number(next.slice(8)),status};if(await save(st=>{const i=st.subscriptions.findIndex(x=>x.id===s.id);if(i<0)st.subscriptions.push(s);else st.subscriptions[i]=s},'定期登録を保存しました')){modal.close();go('subs')}}
 if(f.id==='monthForm'){const v=new FormData(f).get('month');if(/^\d{4}-\d{2}$/.test(v)){month=v;modal.close();render()}}
});
$('#restoreFile').addEventListener('change',async e=>{const file=e.target.files[0];e.target.value='';if(!file)return;try{const data=validate(JSON.parse(await file.text()));if(confirm('現在のデータを置き換えます。明細 '+data.transactions.length+'件、サブスク '+data.subscriptions.length+'件を復元しますか？')){if(await save(st=>{Object.assign(st,data)},'復元しました'))modal.close()}}catch(err){toast(err.message||'復元に失敗しました')}});
window.addEventListener('hashchange',()=>{const h=location.hash.slice(1);if(['home','ledger','subs','analysis'].includes(h)&&page!==h){page=h;render()}});
document.addEventListener('visibilitychange',()=>{if(!document.hidden&&state&&!modal.open)save(()=>{})});
window.addEventListener('focus',()=>{if(state&&!modal.open)save(()=>{})});
$('#settingsBtn').innerHTML=icon('settings');
if('serviceWorker' in navigator)navigator.serviceWorker.register('./sw.js').catch(()=>{});
try{const h=location.hash.slice(1);if(['home','ledger','subs','analysis'].includes(h))page=h;state=await change();month=period(today(),state.start);analysisYear=+month.slice(0,4);render()}catch(e){main.innerHTML='<div class="empty"><strong>データを開けませんでした</strong><p>ブラウザの保存設定を確認し、ページを再読み込みしてください。</p></div>'}

// Light follows the contact point without using motion sensors.
document.addEventListener('pointerdown',event=>{
 const button=event.target.closest('button');
 if(!button)return;
 const rect=button.getBoundingClientRect();
 button.style.setProperty('--touch-x',(event.clientX-rect.left)+'px');
 button.style.setProperty('--touch-y',(event.clientY-rect.top)+'px');
},{passive:true});
