// 引擎線步驟 4（批 3 措辭池，#71）與「已改善的舊缺點」回歸測試。只用合成評分與自造觀察。
import test from 'node:test';import assert from 'node:assert/strict';
import {portraitGenerate} from '../portrait-nlg.mjs';
import {analyzeObservation} from '../engine.mjs';
const all=[4,4,4,4,4],combos=Array.from({length:3125},(_,n)=>Array.from({length:5},()=>{const v=n%5+1;n=Math.floor(n/5);return v;}));

test('a shortcoming reported as improved is praised as progress, never written as current',()=>{
 for(const note of ['上學期常遲到，這學期已改善','遲到情形已改善','常遲到，已改善']){
  const o=analyzeObservation(note,all);assert.deepEqual(o.goals,[],note);assert.deepEqual(o.positives,['守時情形已有改善'],note);
  const c=portraitGenerate(all,note).comment;assert.match(c,/守時情形已有改善/,note);assert.doesNotMatch(c,/遲到|守時.{0,4}(仍|待)/,note);
 }
});
test('old-term events alone, and improvements without an improvement wording, are left for teacher review',()=>{
 for(const note of ['上學期常遲到','常說謊，現在已改善']){
  const o=analyzeObservation(note,all);assert.deepEqual(o.goals,[],note);assert.ok(o.unknown.length,note);
  assert.equal(portraitGenerate(all,note).portraitEngine.reviewRequired,true,note);
 }
});
test('a shortcoming that still occurs or has not improved stays a goal',()=>{
 for(const note of ['常遲到','上學期常遲到，這學期仍常遲到','常遲到，尚未改善'])assert.deepEqual(analyzeObservation(note,all).goals,['養成守時習慣'],note);
});
test('low-grade openings read as sentences and no comment stacks 能／讓／更 in one clause',()=>{
 for(const s of combos){
  const c=portraitGenerate(s).comment;
  assert.doesNotMatch(c,/在校園生活中願意嘗試|面對各項練習願意嘗試/,c);
  assert.doesNotMatch(c,/能[^，。；]{0,7}能|[讓使][^，。；]{0,10}[讓使]|更[^，。；]{0,7}更/,c);
 }
});
