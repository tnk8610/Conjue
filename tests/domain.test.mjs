import test from 'node:test';import assert from 'node:assert/strict';import {draw,defaults,grade,normalize,fieldCount,tenses} from '../src/domain.ts';
const pool=Array.from({length:14},(_,i)=>({id:String(i),solutions:[['êtes'],['parle']]}));
test('cycle 5 5 4 then 5; preserve unrelated checks',()=>{let checks=['outside'];let s={...defaults(),mode:'cycle'};for(const n of [5,5,4,5]){const d=draw(pool,s,checks);assert.equal(d.questions.length,n);assert.equal(new Set(d.questions.map(x=>x.id)).size,n);checks=[...d.checks,...d.questions.map(x=>x.id)];assert.ok(checks.includes('outside'));}});
test('random with replacement',()=>{const d=draw(pool,defaults(),[],()=>0);assert.equal(d.questions.length,5);assert.equal(new Set(d.questions.map(x=>x.id)).size,1)});
test('grading',()=>{assert.deepEqual(grade(pool[0],[' ÊTES ','parle']),[true,true]);assert.deepEqual(grade(pool[0],['etes','']),[false,false]);assert.equal(normalize(' sommes  allés '),'sommes allés')});
test('16 forms 88 fields',()=>{assert.equal(tenses.length,16);assert.equal(tenses.reduce((a,t)=>a+fieldCount(t.id),0),88)});
import {copyTail,persons,elidesJe} from '../src/domain.ts';
test('copy final word exactly, append with separator only if needed',()=>{for(const [s,t,w] of [['parle','','parle'],['ai été','as','as été'],['ai été','as ','as été'],["m'appelle","t'","t'appelle"],['s’habille','t’','t’habille'],['me suis levé',"t'es","t'es levé"],['m’étais levé','te serais','te serais levé'],['finis','fin','fin finis'],['','as','as']])assert.equal(copyTail(s,t),w)});
test('je follows input, not solution',()=>{const q={tense:'indicative_present',solutions:[['aime']]};assert.equal(persons(q)[0],'je');assert.equal(persons(q,['aime'])[0],"j'");assert.equal(persons(q,['parle'])[0],'je');assert.equal(persons({...q,tense:'subjunctive_present'},['aime'])[0],"que j'");assert.equal(elidesJe('habite'),true);assert.equal(elidesJe('hésite'),true);assert.equal(elidesJe('hais'),false);assert.equal(elidesJe('hurle'),false)});
import {questionsFrom,levels} from '../src/domain.ts';
test('defective verb uses only available persons',()=>{const [q]=questionsFrom([{id:'falloir',infinitive:'falloir',meaning:'必要である',level:'A1',conjugations:{indicative_present:[['faut']]},persons:{indicative_present:['il']}}]);assert.deepEqual(persons(q),['il']);assert.deepEqual(grade(q,['faut']),[true]);assert.deepEqual(grade(q,['']),[false]);assert.equal(levels.length,7)});

import {candidates} from '../src/domain.ts';
test('three independent source group filters, including weak pool',()=>{const p=[1,2,3].map((group,i)=>({id:String(i),level:'A1',tense:'indicative_present',group}));assert.equal(candidates(p,'A1',defaults(),[]).length,3);assert.deepEqual(candidates(p,'A1',{...defaults(),verbGroups:[2,3]},[]).map(q=>q.group),[2,3]);assert.equal(candidates(p,'A1',{...defaults(),verbGroups:[]},[]).length,0);assert.equal(candidates(p,'苦手',{...defaults(),verbGroups:[2]},['0','1']).length,1);assert.equal(candidates(p,'A2',defaults(),[]).length,0);assert.equal(candidates(p,'A1',{...defaults(),tenses:[]},[]).length,0);assert.equal('types' in defaults(),false)});
test('source group survives question generation',()=>{const [q]=questionsFrom([{id:'finir',infinitive:'finir',meaning:'終える',level:'A1',group:2,conjugations:{indicative_present:[['finis']]},persons:{indicative_present:['je']}}]);assert.equal(q.group,2)});
test('source h elision applies to other tenses',()=>{const q={tense:'indicative_imparfait',solutions:[['hésitais']],hElision:true};assert.equal(persons(q,['hésitais'])[0],"j'");assert.equal(persons({...q,hElision:false},['haïssais'])[0],'je');assert.equal(persons(q,['avais'])[0],"j'")});

import * as domain from '../src/domain.ts';
import {readFileSync} from 'node:fs';
test('UI and storage named domain imports exist',()=>{
 for(const file of ['main.tsx','storage.ts']){
  const source=readFileSync(new URL('../src/'+file,import.meta.url),'utf8');
  const match=source.match(/import\s*\{([^}]+)\}\s*from\s*['"]\.\/domain['"]/);
  assert.ok(match,file);
  for(const name of match[1].split(',').map(x=>x.trim()).filter(x=>x&&!x.startsWith('type '))) assert.ok(name in domain,`${file}: missing export ${name}`);
 }
 assert.deepEqual(domain.verbGroups,[1,2,3]);
});

test('custom levels and directly selected verbs',()=>{const p=[{id:'1',verbId:'aller',level:'A1',group:3,tense:'indicative_present'},{id:'2',verbId:'finir',level:'A2',group:2,tense:'indicative_present'},{id:'3',verbId:'haïr',level:'B2',group:2,tense:'indicative_present'}];assert.deepEqual(candidates(p,'カスタム練習',{...defaults(),selectedLevels:['A1','A2']},[]).map(x=>x.id),['1','2']);assert.deepEqual(candidates(p,'指定動詞の練習',{...defaults(),selectedVerbs:['haïr'],verbGroups:[]},[]).map(x=>x.id),['3']);});
test('source full text is retained and used for speech',()=>{const [q]=questionsFrom([{id:'aimer',infinitive:'aimer',level:'A1',group:1,conjugations:{indicative_present:[['aime']]},persons:{indicative_present:['je']},texts:{indicative_present:["j'aime"]}}]);assert.equal(domain.spokenForm(q,0),"j'aime");assert.equal(domain.spokenForm({...q,texts:undefined},0),"j'aime");assert.equal(domain.spokenForm({...q,texts:['je hais'],solutions:[['hais']]},0),'je hais');});

test('fixed count exceeds 100 and preserves random replacement',()=>{const s={...defaults(),count:150};assert.equal(domain.plannedCount(pool,s,[]),150);const d=draw(pool,s,[],()=>0);assert.equal(d.questions.length,150);assert.equal(new Set(d.questions.map(x=>x.id)).size,1)});
test('all random visits every candidate exactly once and preserves checks',()=>{const s={...defaults(),countType:'all'};const d=draw(pool,s,['0','outside'],()=>0);assert.equal(domain.plannedCount(pool,s,['0']),14);assert.equal(d.questions.length,14);assert.equal(new Set(d.questions.map(x=>x.id)).size,14);assert.deepEqual(d.checks,['0','outside'])});
test('all cycle visits only remaining, then starts fresh preserving outside checks',()=>{const s={...defaults(),countType:'all',mode:'cycle'};const checks=['outside',...pool.slice(0,10).map(q=>q.id)];let d=draw(pool,s,checks);assert.equal(domain.plannedCount(pool,s,checks),4);assert.deepEqual(d.questions.map(q=>q.id).sort(),pool.slice(10).map(q=>q.id).sort());assert.deepEqual(d.checks,checks);const completed=['outside',...pool.map(q=>q.id)];d=draw(pool,s,completed);assert.equal(domain.plannedCount(pool,s,completed),14);assert.equal(d.questions.length,14);assert.deepEqual(d.checks,['outside'])});
test('empty pool and invalid count cannot launch; legacy count defaults to fixed',()=>{for(const n of [0,-1,1.5,NaN,Infinity,4294967296]){assert.equal(domain.validCount(n),false);assert.equal(domain.plannedCount(pool,{...defaults(),count:n},[]),0)}assert.equal(domain.plannedCount([], {...defaults(),countType:'all'},[]),0);assert.equal(domain.plannedCount(pool,{...defaults(),countType:undefined},[]),5)});
test('large all session and fixed cycle match planned counts',()=>{const p=Array.from({length:40000},(_,i)=>({id:String(i)}));const s={...defaults(),countType:'all',mode:'cycle'};const c=p.slice(0,10000).map(x=>x.id);const d=draw(p,s,c);assert.equal(d.questions.length,30000);assert.equal(new Set(d.questions.map(q=>q.id)).size,30000);assert.equal(domain.plannedCount(p,{...s,countType:'fixed',count:50000},c),30000)});
