export const EXP=['食費','日用品','交通費','住居費','光熱費','通信費','娯楽','交際費','衣服','医療','サブスク','その他'];
export const INC=['給与','賞与','副収入','その他'];
export const COLORS=['#88b6a5','#c7a87b','#839fc1','#b1a1cc','#6d8e9b','#c88d85','#91ac78','#c5b1a2','#7587a6','#a6a8b0','#78bdb2','#6f7783'];
export const dateStr=(d=new Date())=>[d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-');
export const today=()=>dateStr();
export const validDate=s=>typeof s==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(s)&&!isNaN(Date.parse(s))&&new Date(s+'T00:00:00Z').toISOString().slice(0,10)===s&&s>='1900-01-01'&&s<='9999-12-31';
export const monthShift=(s,n)=>{const [y,m]=s.split('-').map(Number);return dateStr(new Date(y,m-1+n,1)).slice(0,7)};
export function nextDate(s,months,anchor){const [y,m]=s.split('-').map(Number);const d=new Date(y,m-1+months,1);const last=new Date(d.getFullYear(),d.getMonth()+1,0).getDate();d.setDate(Math.min(anchor,last));return dateStr(d)}
export const fresh=()=>({version:1,transactions:[],subscriptions:[],skipped:[]});
export const money=n=>'¥'+Number(n).toLocaleString('ja-JP');
export const uid=()=>crypto.randomUUID?.()||Date.now().toString(36)+Math.random().toString(36).slice(2);
export const amountOK=n=>Number.isSafeInteger(n)&&n>0&&n<=999999999;
export const periodLabel=n=>n===1?'毎月':n===12?'毎年':n+'か月ごと';
export function advance(state,until=today()){
 const ids=new Set([...state.transactions.map(t=>t.id),...(state.skipped||[])]);let added=0;
 for(const s of state.subscriptions){if(s.status!=='active')continue;let d=s.next;let guard=0;
  while(d<=until&&guard++<120000){const id='sub:'+s.id+':'+d;
   if(!ids.has(id)){state.transactions.push({id,type:'expense',amount:s.amount,category:'サブスク',date:d,memo:s.name,subscriptionId:s.id});ids.add(id);added++}
   const next=nextDate(d,s.months,s.anchor);if(next<=d||!validDate(next)){s.status='paused';break}d=next;
  }s.next=d;
 }return added;
}
export function totals(rows){return rows.reduce((a,t)=>{a[t.type]+=t.amount;return a},{income:0,expense:0})}
export function validate(data){
 if(!data||data.version!==1||!Array.isArray(data.transactions)||!Array.isArray(data.subscriptions))throw Error('対応していないバックアップ形式です。');
 const ids=new Set(),subs=new Set(),str=(v,max)=>typeof v==='string'&&v.length<=max;
 for(const t of data.transactions){if(!t||!str(t.id,200)||!t.id||ids.has(t.id)||!['income','expense'].includes(t.type)||!amountOK(t.amount)||!validDate(t.date)||!(t.type==='income'?INC:EXP).includes(t.category)||!str(t.memo,500)||(t.subscriptionId!==undefined&&!str(t.subscriptionId,100)))throw Error('明細のデータが不正です。');ids.add(t.id)}
 for(const s of data.subscriptions){if(!s||!str(s.id,100)||!s.id||subs.has(s.id)||!str(s.name,100)||!s.name.trim()||!amountOK(s.amount)||!validDate(s.next)||!Number.isInteger(s.months)||s.months<1||s.months>120||!Number.isInteger(s.anchor)||s.anchor<1||s.anchor>31||!['active','paused','cancelled'].includes(s.status))throw Error('サブスクのデータが不正です。');subs.add(s.id)}
 if(data.skipped!==undefined&&(!Array.isArray(data.skipped)||data.skipped.some(id=>!str(id,200)||!id.startsWith('sub:'))))throw Error('自動計上履歴が不正です。');
 return {version:1,skipped:[...new Set(data.skipped||[])],transactions:data.transactions.map(({id,type,amount,category,date,memo,subscriptionId})=>({id,type,amount,category,date,memo,...(subscriptionId?{subscriptionId}:{})})),subscriptions:data.subscriptions.map(({id,name,amount,next,months,anchor,status})=>({id,name,amount,next,months,anchor,status}))}
}
export function csv(rows){const cell=v=>'"'+String(v).replace(/^[\s]*[=+@-]/,m=>"'"+m).replace(/"/g,'""')+'"';return '\uFEFF'+[['日付','種別','カテゴリ','金額','メモ','登録方法'],...rows.map(t=>[t.date,t.type==='income'?'収入':'支出',t.category,t.amount,t.memo,t.subscriptionId?'自動':'手動'])].map(r=>r.map(cell).join(',')).join('\r\n')}
