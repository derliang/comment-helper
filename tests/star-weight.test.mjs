// 批 1 星等比重的回歸測試（COMMENT-STRUCTURE〈8〉〈9〉〈16〉、使用者 2026-12-11 裁示）。只用合成評分與自造觀察。
import test from 'node:test';import assert from 'node:assert/strict';
import {portraitGenerate,portraitPlan,auditPortrait,clauseCount,starBand,IMPROVEMENT_ORDER,MAX_CLAUSES} from '../portrait-nlg.mjs';
import {validate} from '../engine.mjs';
import {FIVE_DIMENSIONS} from '../five-rating.mjs';
const combos=Array.from({length:3125},(_,n)=>Array.from({length:5},()=>{const v=n%5+1;n=Math.floor(n/5);return v;}));
const MARK=/若能|期許|期待|盼能|希望|建議|繼續保持|持續追求|精益求精/;
// Affirmation clauses come before the first expectation marker; every clause with a marker is one expectation.
// 盲測第二輪第 9 組：「期待能願意…」仍占肯定分句的位置。
const weigh=t=>{const c=t.replace(/^期待能(?=願意)/,'').split(/[，；。]/).filter(Boolean),i=c.findIndex(x=>MARK.test(x));return {praise:i,expect:c.filter(x=>MARK.test(x)).length,total:c.length};};

test('all 3125 profiles follow the star band, the four-clause limit and the length rule',()=>{
 for(const s of combos){
  const r=portraitGenerate(s),w=weigh(r.comment),b=starBand(s),id=s.join('')+'：'+r.comment;
  assert.equal(r.portraitEngine.mode,'portrait',id);assert.deepEqual(validate(r.comment),[],id);
  assert.ok(w.praise>=b.praise[0]&&w.praise<=b.praise[1],id);assert.ok(w.expect>=b.expect[0]&&w.expect<=b.expect[1],id);
  assert.ok(w.total<=MAX_CLAUSES,id);assert.doesNotMatch(r.comment,/不|缺乏|無法|差/,id);
  // Affirmed dimensions are never the ones to improve, and the strongest grade is always affirmed first.
  const goals=new Set(r.chosenGoals.map(g=>g.dimension));assert.ok(r.chosenStrengths.every(e=>!goals.has(e.dimension)),id);
  if(new Set(s).size>1)assert.equal(s[FIVE_DIMENSIONS.indexOf(r.chosenStrengths[0].dimension)],Math.max(...s),id);
 }
});
test('equal grades improve in the fixed order, starting with self-regulation',()=>{
 assert.deepEqual(IMPROVEMENT_ORDER.map(d=>FIVE_DIMENSIONS[d-1]),['自律自重','整潔習慣','禮節','班級服務','待人誠信']);
 for(const v of [1,2,3,4,5]){const r=portraitGenerate(Array(5).fill(v));assert.deepEqual(r.chosenGoals.map(g=>g.dimension),['自律自重','整潔習慣'].slice(0,r.chosenGoals.length));}
});
test('grades 1-2 keep one affirmation: attitude when equal, the strongest dimension otherwise, never claimed as achievement',()=>{
 for(const s of combos.filter(s=>Math.max(...s)<=2)){
  const r=portraitGenerate(s);assert.equal(r.chosenStrengths.length,1);
  assert.equal(r.chosenStrengths[0].source,new Set(s).size===1?'中性':'等第');assert.match(r.chosenStrengths[0].phrase,/願意/);
 }
});
test('the audit accepts a grade 2 affirmation only when 2 is the best grade',()=>{
 const t='願意參與環境整理工作，期許能逐步建立自我管理習慣，也希望能逐步參與班級事務，為團體多盡一份心力。';
 assert.ok(!auditPortrait([2,1,1,1,1],'',t,{first:{dim:1,v:2}}).issues.includes('肯定與五向度不符'));
 assert.ok(auditPortrait([2,1,1,1,3],'',t,{first:{dim:1,v:2}}).issues.includes('肯定與五向度不符'));
});
test('a plain growth observation is written by the portrait engine with its reminder',()=>{
 for(const note of ['常遲到','常遲到，忘記帶課本']){
  const r=portraitGenerate([4,4,4,4,4],note);assert.equal(r.portraitEngine.mode,'portrait');assert.deepEqual(validate(r.comment),[]);
  assert.deepEqual(r.coverage.missingGoals,[]);assert.ok(clauseCount(r.comment)<=MAX_CLAUSES);assert.match(r.comment,/守時|時間/);
 }
});
test('observations beyond four clauses are reported for teacher review, never silently dropped',()=>{
 const r=portraitGenerate([2,3,3,3,2],'服儀不整；常說謊');
 assert.ok(r.comment);assert.ok(clauseCount(r.comment)<=MAX_CLAUSES);
 assert.deepEqual(r.quality.portrait.droppedObservations,[...r.coverage.missingStrengths,...r.coverage.missingGoals]);
 assert.equal(r.quality.portrait.droppedObservations.length,1);
 assert.equal(r.portraitEngine.reviewRequired,true);assert.equal(r.quality.audit.semanticPassed,false);assert.equal(r.quality.audit.passed,true);
});
test('growth facts come before grade expectations and planning stays independent of the retired score',()=>{
 const p=portraitPlan([4,1,4,4,4],'常遲到');assert.ok(p.messages.every(m=>m.goal.dim===5));
 assert.deepEqual(p.messages,portraitPlan([5,4,1,4,4,4],'常遲到').messages);
});
