import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {OPENER_PERSONALITY,OPENER_TRAITS,MAX_CLAUSES,clauseCount,openerAllowed,openingText,openerWarnings,portraitGenerate} from '../portrait-nlg.mjs';
import {length,validate} from '../engine.mjs';

const words=JSON.parse(readFileSync(new URL('../docs/design/nlg3-wordlist.json',import.meta.url),'utf8'));
const combos=OPENER_PERSONALITY.flatMap(([p])=>[{p,t:''},...OPENER_TRAITS.filter(([t])=>openerAllowed(p,t)).map(([t])=>({p,t}))]);
const scoreSets=[[5,5,5,5,5],[5,4,4,4,4],[3,4,5,4,4],[3,3,3,3,3],[2,3,2,3,2],[1,1,1,1,1],[1,2,1,2,1],[4,4,2,4,3]].map(s=>[null,...s]);

test('詞清單與設計檔一致',()=>{
  assert.deepEqual(OPENER_PERSONALITY.map(x=>[x[0],x[1]]),words.personality.map(x=>[x.word,x.out]));
  assert.deepEqual(OPENER_TRAITS.map(x=>[x[0],x[1]]),words.traits.map(x=>[x.word,x.out]));
});
test('開頭句接法',()=>{
  assert.equal(openingText({p:'活潑',t:''}),'個性活潑');
  assert.equal(openingText({p:'活潑',t:'愛交流'}),'活潑愛交流');
  assert.equal(openingText({p:'活潑',t:'親切'}),'活潑又親切');
  assert.equal(openingText({p:'內向',t:'表現穩定'}),'內向但表現穩定');
  assert.equal(openingText({p:'熱情',t:'熱心'}),'個性熱情');
  assert.equal(openingText({p:'',t:'親切'}),'');
  assert.equal(openingText(undefined),'');
});
test('各詞組合都組得出合規評語（42～50 字、最多 4 分句、開頭句在最前）',()=>{
  const bad=[];
  for(const [i,opener] of combos.entries()){
    const scores=scoreSets[i%scoreSets.length],r=portraitGenerate(scores,'',[],{opener}),head=openingText(opener)+'，';
    if(r.portraitEngine.mode!=='portrait'||!r.comment.startsWith(head)||length(r.comment)<42||length(r.comment)>50||clauseCount(r.comment)>MAX_CLAUSES||validate(r.comment,[]).length)bad.push([head,scores.slice(1).join(''),r.comment]);
  }
  assert.deepEqual(bad.slice(0,8),[],bad.length+' 筆不合規');
});
test('最長開頭在各分數下仍合規',()=>{
  for(const scores of scoreSets)for(const opener of [{p:'內向',t:'樂觀正向'},{p:'樂觀正向',t:'表現穩定'}]){
    const r=portraitGenerate(scores,'',[],{opener});
    assert.equal(r.portraitEngine.mode,'portrait',scores.join('')+' '+r.comment);
    assert.ok(r.comment.startsWith(openingText(opener)+'，'),r.comment);
  }
});
test('沒選詞時輸出逐字相同',()=>{
  for(const scores of scoreSets)assert.equal(portraitGenerate(scores,'',[],{opener:{p:'',t:''}}).comment,portraitGenerate(scores,'',[],{}).comment);
});
test('低分矛盾只提醒',()=>{
  assert.equal(openerWarnings({p:'活潑',t:''},[null,1,1,1,1,1]).length,0);
  assert.equal(openerWarnings({p:'認真',t:''},[null,4,4,4,4,2]).length,1);
  assert.equal(openerWarnings({p:'活潑',t:'表現穩定'},[null,2,2,2,2,2]).length,1);
  assert.equal(openerWarnings(undefined,[null,1,1,1,1,1]).length,0);
});
