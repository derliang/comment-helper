import test from 'node:test';import assert from 'node:assert/strict';
import {asFiveSlots,fiveAverage,retireDailySlot,FIVE_DIMENSIONS} from '../five-rating.mjs';
import {portraitPlan,portraitGenerate,auditPortrait,portraitDiversity} from '../portrait-nlg.mjs';
import {validate} from '../engine.mjs';
test('all 3125 five-axis profiles exclude retired score from planning',()=>{
 for(let n=0;n<3125;n++){let k=n;const s=Array.from({length:5},()=>{const v=k%5+1;k=Math.floor(k/5);return v;});
 const a=portraitPlan(s),b=portraitPlan([1,...s]),c=portraitPlan([5,...s]);
 assert.deepEqual(a.messages,b.messages);assert.deepEqual(a.messages,c.messages);
 assert.equal(a.base.low,Math.min(...s));assert.ok(a.messages.every(m=>m.goal.dim>0&&(!m.first||m.first.dim>0)&&(!m.second||m.second.dim>0)));
 assert.equal(fiveAverage(s),s.reduce((x,y)=>x+y,0)/5);
 }
});
test('legacy migration preserves old score and text, marks existing draft for review',()=>{
 const r={scores:[2,5,4,3,2,1],comment:'原評語'};const d={projects:[{students:[r]}]};retireDailySlot(d);assert.deepEqual(r.scores,[null,5,4,3,2,1]);assert.equal(r.legacyDailyScore,2);assert.equal(r.comment,'原評語');assert.equal(r.stale,true);retireDailySlot(d);assert.equal(r.legacyDailyScore,2);
});
test('five-axis sample generation is independent of retired score',()=>{
 for(const s of [[5,5,5,5,5],[4,3,4,4,4],[1,1,1,1,1],[5,5,1,4,3]]){
 const a=portraitGenerate(s),b=portraitGenerate([1,...s]);assert.equal(a.comment,b.comment);assert.ok(a.comment);assert.deepEqual(validate(a.comment),[]);
 }
});
test('missing active score does not generate',()=>assert.equal(portraitGenerate([5,4,null,4,5]).comment,''));

test('explicit observations and low ratings survive planning together',()=>{const p=portraitPlan([5,5,1,5,5],'經常遲到');assert.ok(p.base.goals.some(g=>g.dim===3&&g.source==='等第'));assert.ok(p.base.observedGoals.length);});
test('all five active axes can independently be the weakest',()=>{for(let i=0;i<5;i++){const scores=Array(5).fill(5);scores[i]=1;const p=portraitPlan(scores);assert.ok(p.messages.length);assert.ok(p.messages.every(m=>m.goal.dim===i+1));}});

test('independent audit rejects unsupported positive evidence',()=>{const r=auditPortrait([1,5,5,5,5],'','平日主動維護環境整潔，待人有禮且應對得宜，期許日後持續發揮服務精神，在團體生活中繼續成長。',{first:{dim:1,v:5}});assert.equal(r.passed,false);assert.ok(r.issues.includes('肯定與五向度不符'));});
test('independent audit rejects retired dimension praise',()=>{const r=auditPortrait([5,5,5,5,5],'','平日待人有禮且應對得宜，期許日後持續發揮服務精神，在團體生活中繼續發揮所長。',{first:{dim:0,v:5}});assert.equal(r.passed,false);});

test('classroom diversity penalizes repeated openings and endings',()=>{const c='平日待人有禮，期許能培養主動整理的習慣，讓良好習慣逐步融入日常。';const h=['平日待人有禮，期許能增進與人應對的分寸，讓良好習慣逐步融入日常。'];const d=portraitDiversity(c,h);assert.equal(d.openings,1);assert.equal(d.endings,1);assert.ok(d.penalty>portraitDiversity(c,[]).penalty);});
test('46 synthetic student profiles: generated comments are valid and unique or explicitly unavailable',()=>{const history=[];let unavailable=0;for(let i=0;i<46;i++){let n=(i*67+19)%3125;const scores=Array.from({length:5},()=>{const v=n%5+1;n=Math.floor(n/5);return v;});const result=portraitGenerate(scores,'',history);if(!result.comment){assert.ok(result.issues.length);unavailable++;continue;}assert.deepEqual(validate(result.comment,history),[]);history.push(result.comment);}assert.ok(history.length>=40,'at least 40 of 46 synthetic students must receive valid distinct comments; unavailable='+unavailable);});
