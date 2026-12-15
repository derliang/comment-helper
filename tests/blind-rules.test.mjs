// 評語盲測規則（docs/design/NLG-BLINDTEST.md 第 10 節）的回歸測試。只用合成評分。
import test from 'node:test';import assert from 'node:assert/strict';
import {portraitGenerate,MAX_SAME_ENDING} from '../portrait-nlg.mjs';
const combos=Array.from({length:3125},(_,n)=>Array.from({length:5},()=>{const v=n%5+1;n=Math.floor(n/5);return v;}));
const lastClause=t=>t.split(/[，；。]/).filter(Boolean).at(-1);

test('R1 R6：4 分以上不寫成還沒做到，也不用「很有禮貌」「還算」',()=>{
 for(const s of combos.filter(s=>Math.min(...s)>=4)){
  const c=portraitGenerate(s).comment;
  assert.doesNotMatch(c,/希望能繼續保持|盼能持續保持|期許能延續|使自律的態度更加扎實|很有禮貌|還算/,c);
  assert.match(c,/繼續保持|持續保持|持續追求|更上一層樓|精益求精/,c);
 }
});
test('R11：46 人同分班，同一結尾句最多 5 位',()=>{
 for(const s of [[5,5,5,5,5],[4,5,4,5,4],[3,3,3,3,3],[2,2,2,2,2]]){
  const made=[],endings=new Map();
  for(let i=0;i<46;i++){const c=portraitGenerate(s,'',made).comment;assert.ok(c);made.push(c);endings.set(lastClause(c),(endings.get(lastClause(c))||0)+1);}
  assert.ok(Math.max(...endings.values())<=MAX_SAME_ENDING,s.join('')+' '+[...endings].sort((a,b)=>b[1]-a[1])[0]);
 }
});
