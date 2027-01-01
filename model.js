export const EXP=['食費','日用品','交通費','住居費','光熱費','通信費','娯楽','交際費','衣服','医療','サブスク','その他'];
export const INC=['給与','賞与','副収入','その他'];
export const COLORS=['#88b6a5','#c7a87b','#839fc1','#b1a1cc','#6d8e9b','#c88d85','#91ac78','#c5b1a2','#7587a6','#a6a8b0','#78bdb2','#6f7783'];
export const dateStr=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const today=()=>dateStr();
export const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s&&s>='1900-01-01'&&s<='9999-12-31';
export const monthShift=(s,n)=>{const [y,m]=s.split('-').map(Number);return dateStr(new Date(y,m-1+n,1)).slice(0,7)};
export function nextDate(s,months,anchor){const [y,m]=s.split('-').map(Number);const d=new Date(y,m-1+months,1);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(anchor,last));return dateStr(d)}
export const fresh=()=>init({version:1,transactions:[],subscriptions:[],skipped:[]});
export const money=n=>'¥'+Number(n).toLocaleString('ja-JP');
export const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const amountOK=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999;
export const periodLabel=n=>n===1?'毎月':n===12?'毎年':n+'か月ごと';
export function advance(state,until=today()){
 const ids=new Set([...state.transactions.map(t=>t.id),...(state.skipped||[])]);let added=0;
 for(const s of state.subscriptions){if(s.status!=='active')continue;let d=s.next;let guard=0;
  while(d<=until&&guard++<120000){const id='sub:'+s.id+':'+d;
   if(!ids.has(id)){state.transactions.push({id,type:s.type||'expense',amount:s.amount,category:s.category||state.subCat||'サブスク',date:d,memo:s.name,subscriptionId:s.id});ids.add(id);added++}
   const next=nextDate(d,s.months,s.anchor);if(next<=d||!validDate(next)){s.status='paused';break}d=next;
  }s.next=d;
 }return added;
}
export function totals(rows){return rows.reduce((a,t)=>{a[t.type]+=t.amount;return a},{income:0,expense:0})}
export function validate(data){
 if(!data||data.version!==1||!Array.isArray(data.transactions)||!Array.isArray(data.subscriptions))throw Error('対応していないバックアップ形式です。');
 const ids=new Set(),subs=new Set(),str=(v,max)=>typeof v==='string'&&v.length<=max;
 init(data);
 const fail=()=>{throw Error('カテゴリ・設定・定期登録を確認してください')};
 const color=v=>typeof v==='string'&&/^#[0-9a-f]{6}$/i.test(v);
 for(const k of ['expense','income']){
  const list=data.cats[k];
  if(!Array.isArray(list)||!list.some(c=>!c.hidden)||list.some(c=>!str(c.name,24)||!c.name.trim()||!str(c.mark,8)||!color(c.color)||typeof c.hidden!=='boolean')||new Set(list.map(c=>c.name)).size!==list.length)fail()
 }
 const known=t=>['income','expense'].includes(t.type)&&data.cats[t.type].some(c=>c.name===t.category)
 if(!['D','E','G'].includes(data.theme)||!known({type:'expense',category:data.subCat})||!Number.isInteger(data.start)||data.start<1||data.start>31||!color(data.accent)||typeof data.mask!=='boolean'||typeof data.haptic!=='boolean'||(data.backup!==''&&!validDate(data.backup)))fail()
 if(!Array.isArray(data.templates)||data.templates.some(t=>!known(t)||!amountOK(t.amount)||!str(t.memo,500)||!str(t.id,100)))fail()
 for(const s of data.subscriptions)if(s.logo!==undefined&&(!str(s.logo,80000)||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(s.logo)))fail()
 for(const s of data.subscriptions)if((s.type!==undefined||s.category!==undefined)&&!known(s))fail()
 for(const t of data.transactions){if(!t||!str(t.id,200)||!t.id||ids.has(t.id)||!['income','expense'].includes(t.type)||!amountOK(t.amount)||!validDate(t.date)||!known(t)||!str(t.memo,500)||(t.subscriptionId!==undefined&&!str(t.subscriptionId,100)))throw Error('明細のデータが不正です。');ids.add(t.id)}
 for(const s of data.subscriptions){if(!s||!str(s.id,100)||!s.id||subs.has(s.id)||!str(s.name,100)||!s.name.trim()||!amountOK(s.amount)||!validDate(s.next)||!Number.isInteger(s.months)||s.months<1||s.months>120||!Number.isInteger(s.anchor)||s.anchor<1||s.anchor>31||!['active','paused','cancelled'].includes(s.status))throw Error('サブスクのデータが不正です。');subs.add(s.id)}
 if(data.skipped!==undefined&&(!Array.isArray(data.skipped)||data.skipped.some(id=>!str(id,200)||!id.startsWith('sub:'))))throw Error('自動計上履歴が不正です。');
 const {cats,templates,subCat,start,theme,accent,haptic,mask,backup}=data;return {version:1,cats,templates,subCat,start,theme,accent,haptic,mask,backup,skipped:[...new Set(data.skipped||[])],transactions:data.transactions.map(({id,type,amount,category,date,memo,subscriptionId})=>({id,type,amount,category,date,memo,...(subscriptionId?{subscriptionId}:{})})),subscriptions:data.subscriptions.map(({id,name,amount,next,months,anchor,status,type,category,logo})=>({id,name,amount,next,months,anchor,status,...(logo?{logo}:{}),...(type?{type,category}:{})}))}
}
export function csv(rows){const cell=v=>'"'+String(v).replace(/^[\s]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';return '\uFEFF'+[['日付','種別','カテゴリ','金額','メモ','登録方法'],...rows.map(t=>[t.date,t.type==='income'?'収入':'支出',t.category,t.amount,t.memo,t.subscriptionId?'自動':'手動'])].map(r=>r.map(cell).join(',')).join('\r\n')}

export function init(s){
 s.cats??=Object.fromEntries([['income',INC],['expense',EXP]].map(([k,list])=>[k,list.map((name,i)=>({name,color:COLORS[i],mark:(k==='income'?['￥','★','＋','…']:['食','日','駅','家','光','通','遊','交','衣','医','↻','…'])[i],hidden:false}))]));
 s.theme??='D';if(s.theme==='F')s.theme='G';s.templates??=[];s.subCat??='サブスク';s.start??=1;s.accent??='#89f3db';s.haptic??=true;s.mask??=false;s.backup??='';
 return s;
}
export function period(d,start){
 const m=d.slice(0,7);return d<nextDate(m+'-01',0,start)?monthShift(m,-1):m
}
export function rename(s,type,old,name){
 for(const t of [...s.transactions,...s.templates,...s.subscriptions]){
  if(t.type===type&&t.category===old)t.category=name
 }
 if(type==='expense'&&s.subCat===old)s.subCat=name
}
export function calculate(expr){
 if(!/^\d{1,9}([+×÷−]\d{1,9})*$/.test(expr)||expr.length>80)return NaN
 let [first,...rest]=expr.split(/([+×÷−])/),term=Number(first),sum=0
 while(rest.length){
  const op=rest.shift(),n=Number(rest.shift())
  if(op==='×')term*=n
  else if(op==='÷')term/=n
  else{sum+=term;term=op==='+'?n:-n}
 }
 return Math.round(sum+term)
}
