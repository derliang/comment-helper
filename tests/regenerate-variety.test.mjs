import test from 'node:test';import assert from 'node:assert/strict';
import {portraitGenerate} from '../portrait-nlg.mjs';
import {regenerationExclusions,validate} from '../engine.mjs';
// Issue #70：重新生成只在兩三種評語間輪替。只用合成評分。

test('regenerationExclusions：目前評語在前、去重、有上限',()=>{
 assert.deepEqual(regenerationExclusions('B',[{comment:'A'},{comment:'B'},{comment:'A'},{comment:''},null]),['B','A']);
 assert.equal(regenerationExclusions('',Array.from({length:60},(_,i)=>({comment:'c'+i}))).length,24);
 assert.deepEqual(regenerationExclusions('',undefined),[]);
});

for(const scores of [[null,4,5,4,4,3],[null,5,5,5,5,5],[null,3,3,3,3,3]]){
 test('連按重新生成 10 次：每次都是沒出現過的新評語（'+scores.slice(1).join('')+'）',()=>{
  let cur='',versions=[];const seen=new Set();
  for(let i=0;i<10;i++){
   const g=portraitGenerate(scores,'',regenerationExclusions(cur,versions),{});
   assert.ok(g.comment,'第 '+(i+1)+' 次無候選');
   assert.ok(!seen.has(g.comment),'第 '+(i+1)+' 次重複了先前版本');
   assert.deepEqual(validate(g.comment,[]),[]);
   seen.add(g.comment);if(cur)versions.unshift({comment:cur});cur=g.comment;
  }
 });
}

test('同輸入同排除清單可重現',()=>{
 const ex=regenerationExclusions('樂於服務班級，整潔守禮，待人誠懇；期待能提升自我管理，讓生活更有條理並更自信。',[{comment:'x'}]);
 const a=portraitGenerate([null,4,4,4,4,4],'',ex,{}).comment,b=portraitGenerate([null,4,4,4,4,4],'',ex,{}).comment;
 assert.equal(a,b);
});
