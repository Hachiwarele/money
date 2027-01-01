import test from 'node:test';import assert from 'node:assert/strict';import {fresh,advance,nextDate,validate,csv} from './model.js';
const sub=(extra={})=>({id:'a',name:'Test',amount:1000,next:'2027-01-31',months:1,anchor:31,status:'active',...extra});
test('month-end anchor and leap year',()=>{assert.equal(nextDate('2027-01-31',1,31),'2027-02-28');assert.equal(nextDate('2027-02-28',1,31),'2027-03-31');assert.equal(nextDate('2028-01-31',1,31),'2028-02-29')});
test('catch-up, unique id, repeat safe',()=>{let s=fresh();s.subscriptions.push(sub());assert.equal(advance(s,'2027-03-31'),3);assert.equal(advance(s,'2027-03-31'),0);assert.equal(s.subscriptions[0].next,'2027-04-30');assert.equal(s.transactions.length,3);s.transactions.pop();assert.equal(advance(s,'2027-03-31'),0)});
test('annual, paused, cancelled',()=>{let s=fresh();s.subscriptions.push(sub({months:12}),sub({id:'b',status:'paused'}),sub({id:'c',status:'cancelled'}));assert.equal(advance(s,'2028-01-31'),2);assert.equal(s.subscriptions[0].next,'2029-01-31')});
test('restore validates and CSV protects formulas',()=>{let s=fresh();s.subscriptions.push(sub());advance(s,'2027-01-31');assert.deepEqual(validate(s),s);assert.throws(()=>validate({...s,transactions:[...s.transactions,...s.transactions]}));s.transactions[0].memo='=1+1';assert.ok(csv(s.transactions).includes("'=1+1"));assert.throws(()=>validate({...s,transactions:[{...s.transactions[0],date:'2027-02-30'}]}))});
test('deleted automatic charge stays excluded after rescheduling',()=>{let s=fresh();s.subscriptions.push(sub());advance(s,'2027-01-31');s.skipped.push(s.transactions[0].id);s.transactions=[];s.subscriptions[0].next='2027-01-31';assert.equal(advance(s,'2027-01-31'),0);assert.deepEqual(validate(s),s)});
import {calculate,init,period,rename} from './model.js'
test('calculator and invalid expressions',()=>{
 assert.equal(calculate('398+198+128'),724);assert.equal(calculate('1200−50×2'),1100);assert.equal(calculate('100÷3'),33);assert.ok(!Number.isFinite(calculate('1÷0')))
})
test('salary periods clamp to month end',()=>{
 assert.equal(period('2027-01-24',25),'2026-12');assert.equal(period('2027-01-25',25),'2027-01');assert.equal(period('2028-02-29',31),'2028-02')
})
test('legacy backup, category migration and recurring income',()=>{
 const s=validate({version:1,transactions:[],subscriptions:[sub()]})
 advance(s,'2027-01-31');rename(s,'expense','サブスク','月謝');s.cats.expense.find(x=>x.name==='サブスク').name='月謝'
 s.subscriptions.push(sub({id:'salary',type:'income',category:'給与'}))
 advance(s,'2027-02-28');assert.deepEqual(s.transactions.map(t=>t.category),['月謝','月謝','給与','給与'])
 assert.deepEqual(validate(JSON.parse(JSON.stringify(s))),s);assert.equal(advance(s,'2027-02-28'),0)
})
test('theme defaults to matte and persists through backup without changing entries',()=>{
 const s=validate({version:1,transactions:[],subscriptions:[sub()]})
 assert.equal(s.theme,'D')
 advance(s,'2027-02-28')
 for(const theme of ['D','E','G']){
  const restored=validate(JSON.parse(JSON.stringify({...s,theme})))
  assert.equal(restored.theme,theme)
  assert.deepEqual(restored.transactions,s.transactions)
 }
 assert.equal(validate({...s,theme:'F'}).theme,'G')
 assert.throws(()=>validate({...s,theme:'X'}))
})
