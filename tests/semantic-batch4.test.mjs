// 批 4 觀察辨識（docs/nlg-baseline/corpus/）。只用合成資料。
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {analyzeObservation,validate} from '../engine.mjs';
import {portraitGenerate,clauseCount,MAX_CLAUSES} from '../portrait-nlg.mjs';

const SCORES=[null,3,3,3,3,3];
const read=t=>{const a=analyzeObservation(t,SCORES);return {pos:a.positives,goal:a.goals};};
const corpus=readFileSync(new URL('../docs/nlg-baseline/corpus/observations.tsv',import.meta.url),'utf8')
 .split(/\r?\n/).filter(Boolean).slice(1).map(l=>{const [id,dim,direction,time,,text]=l.split('\t');return {id,dim,direction,time,text};});

test('corpus: no observation is read in the opposite direction, and single events stay out',()=>{
 const wrong=corpus.filter(r=>{const {pos,goal}=read(r.text);
  if(r.time==='單次')return false;
  return r.direction==='反'?pos.length>0:goal.length>0;});
 assert.deepEqual(wrong.map(r=>r.id+' '+r.text),[]);
});

test('corpus: recognition does not fall back below the batch 4 level',()=>{
 const seen=corpus.filter(r=>r.time!=='單次'&&(x=>x.pos.length+x.goal.length)(read(r.text)));
 assert.ok(seen.length>=220,'recognized '+seen.length);
});

// 語料以外的句子：否定、期許、單次事件、無關敘述都不得寫成現況事實。
const mustNotPraise=['很少向師長打招呼','偶爾忘記向師長問好','抽屜從來沒有整理過','別人說話時不太專心聽','希望桌面能保持乾淨','期待值日工作更認真',
 '沒有把掃具放回原位','答應的事常常沒有做到','上課前沒有備好課本和文具','從不向師長問好','手機沒有依規定交出','需要提醒才會整理座位','無法按時繳交作業'];
const mustNotBlame=['不曾亂丟垃圾','從來沒有翻白眼','沒有在課堂上看漫畫','不會嘲笑同學','從未偷看鄰座答案','希望不要再穿便服','沒有曠課紀錄'];
const mustIgnore=['校慶當天幫忙整理教室','上次比賽前主動借來器材','打破玻璃後自行向總務處報告','喜歡畫畫','是籃球隊成員','家住得比較遠','座位在窗戶旁邊','暑假參加了營隊'];
test('negated, hedged, single-event and unrelated sentences are not turned into facts',()=>{
 for(const t of mustNotPraise)assert.deepEqual(read(t).pos,[],t);
 for(const t of mustNotBlame)assert.deepEqual(read(t).goal,[],t);
 for(const t of mustIgnore)assert.deepEqual(read(t),{pos:[],goal:[]},t);
});

test('an old shortcoming that stopped or improved is progress, never a current goal',()=>{
 for(const t of ['上學期常頂嘴，這學期已有改善','現在不再上課打瞌睡','現在不再把早餐袋留在座位上','遲到次數逐漸減少','起初做事拖延，近來能如期完成交辦事項'])
  assert.deepEqual(read(t).goal,[],t);
 assert.deepEqual(read('遲到次數逐漸減少').pos,['守時情形已有改善']);
});

test('the six batch 4 misreadings are fixed',()=>{
 for(const t of ['不曾對師長口出惡言','從未對師長說謊','開學時常亂丟垃圾，現在會主動分類'])assert.deepEqual(read(t).goal,[],t);
 assert.deepEqual(read('最近詢問缺交原因時不肯據實說明').pos,[]);
});

test('every corpus observation still produces a valid comment within four clauses',()=>{
 for(const [i,r] of corpus.entries()){
  const n=(i*67+19)%3125,scores=Array.from({length:5},(_,k)=>Math.floor(n/5**k)%5+1);
  const {comment}=portraitGenerate(scores,r.text,[]);
  assert.ok(comment,r.id);assert.deepEqual(validate(comment),[],r.id+' '+comment);
  assert.ok(clauseCount(comment)<=MAX_CLAUSES,r.id+' '+comment);
 }
});
