import test from 'node:test';import assert from 'node:assert/strict';import {draw,defaults,grade,normalize,fieldCount,tenses} from '../src/domain.ts';
const pool=Array.from({length:14},(_,i)=>({id:String(i),solutions:[['êtes'],['parle']]}));
test('cycle 5 5 4 then 5; preserve unrelated checks',()=>{let checks=['outside'];let s={...defaults(),mode:'cycle'};for(const n of [5,5,4,5]){const d=draw(pool,s,checks);assert.equal(d.questions.length,n);assert.equal(new Set(d.questions.map(x=>x.id)).size,n);checks=[...d.checks,...d.questions.map(x=>x.id)];assert.ok(checks.includes('outside'));}});
test('random with replacement',()=>{const d=draw(pool,defaults(),[],()=>0);assert.equal(d.questions.length,5);assert.equal(new Set(d.questions.map(x=>x.id)).size,1)});
test('grading',()=>{assert.deepEqual(grade(pool[0],[' ÊTES ','parle']),[true,true]);assert.deepEqual(grade(pool[0],['etes','']),[false,false]);assert.equal(normalize(' sommes  allés '),'sommes allés')});
test('16 forms 88 fields',()=>{assert.equal(tenses.length,16);assert.equal(tenses.reduce((a,t)=>a+fieldCount(t.id),0),88)});
