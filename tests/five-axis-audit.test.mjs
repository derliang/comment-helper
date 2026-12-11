// 五向度一致性稽核的回歸測試（2026-12-11，引擎線步驟 1）。稽核清單見 docs/nlg-baseline/FIVE-AXIS-AUDIT.md。
import test from 'node:test';import assert from 'node:assert/strict';
import {slotScores} from '../five-rating.mjs';
import {portraitGenerate} from '../portrait-nlg.mjs';
import {semesterPlan,deepGenerate} from '../deep-nlg.mjs';

// 評價退役「日常生活」向度的說法；一般副詞用法（如「在日常生活中」）不算。
const RETIRED=/日常生活表現|日常生活中的基本習慣|日常生活各方面|日常生活的各項習慣|日常生活的基本表現|日常表現大致符合|日常生活可從具體小事|日常生活中仍有發展|生活常規良好|日常生活常規表現/;
const combos=()=>Array.from({length:3125},(_,n)=>Array.from({length:5},()=>{const v=n%5+1;n=Math.floor(n/5);return v;}));

test('slotScores keeps slot 0 null for complete and partial five- or six-length arrays',()=>{
 assert.deepEqual(slotScores([5,4,null,4,5]),[null,5,4,null,4,5]);
 assert.deepEqual(slotScores([3,5,4,null,4,5]),[null,5,4,null,4,5]);
 assert.deepEqual(slotScores([1,2,3,4,5]),[null,1,2,3,4,5]);
 assert.equal(slotScores(null),null);
});

test('partial five-element ratings are not shifted onto the retired slot',()=>{
 const five=semesterPlan([5,4,null,4,5]),six=semesterPlan([null,5,4,null,4,5]),legacy=semesterPlan([1,5,4,null,4,5]);
 assert.deepEqual(five.evidence,six.evidence);assert.deepEqual(legacy.evidence,six.evidence);
});

test('low-score comments never evaluate the retired daily-life dimension',()=>{
 const low=combos().filter(s=>Math.max(...s)<=2);
 assert.equal(low.length,32);
 for(const s of low){const r=portraitGenerate(s);assert.ok(r.comment,s.join(''));assert.doesNotMatch(r.comment,RETIRED,s.join('')+'：'+r.comment);}
});

test('legacy neutral strengths use five-axis wording only',()=>{
 const p=semesterPlan([1,1,1,1,1]);
 for(const e of p.strengths)assert.doesNotMatch(e.phrase,RETIRED,e.phrase);
 const r=deepGenerate([1,1,1,1,1]);assert.doesNotMatch(r.comment,RETIRED,r.comment);
});

test('generation ignores a retired score for every active profile sample',()=>{
 for(const s of combos().filter((_,i)=>i%97===0)){const a=portraitGenerate(s).comment;assert.equal(portraitGenerate([5,...s]).comment,a);assert.equal(portraitGenerate([1,...s]).comment,a);}
});
