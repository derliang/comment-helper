// 完整版 Excel 匯回另一班時，開頭句選詞要跟著評語帶過去（欄位格式不變，由評語開頭反推）。
import test from 'node:test';
import assert from 'node:assert/strict';
import {OPENER_PERSONALITY,OPENER_TRAITS,openerAllowed,openingText,openerFromComment} from '../portrait-nlg.mjs';
import {internalSheet,exportSummary} from '../export-docs.mjs';
import {mergeSheets} from '../importers.mjs';
import {mergeRoster} from '../advanced.mjs';

const tail='，能遵守班級規範並主動協助同學，期待持續保持整潔習慣，穩定累積自律表現。';
const comment=o=>openingText(o)+tail;
const combos=OPENER_PERSONALITY.flatMap(([p])=>[{p,t:''},...OPENER_TRAITS.filter(([t])=>openerAllowed(p,t)&&openingText({p,t})!==openingText({p,t:''})).map(([t])=>({p,t}))]);

const exported=students=>{
  const rows=students.map(x=>({studentId:'',note:'',scores:[null,4,4,4,4,4],ok:true,complete:true,...x}));
  return internalSheet({...exportSummary('甲班',rows),version:'test'},rows,()=>4).rows.map(r=>r.cells.map(c=>String(c.v??'')));
};

test('每一種選詞組合都能從評語開頭反推回來',()=>{
  for(const o of combos)assert.deepEqual(openerFromComment(comment(o)),o,openingText(o));
});
test('沒有開頭句的評語不反推',()=>{
  for(const text of ['',undefined,'能遵守班級規範，待人有禮。','個性活潑的表現令人肯定。'])assert.equal(openerFromComment(text),null);
});
test('匯回另一班：新學生帶回選詞，沒選的不帶',()=>{
  const sheet=exported([{seat:'01',name:'測試甲',comment:comment({p:'活潑',t:'親切'})},{seat:'02',name:'測試乙',comment:'能遵守班級規範'+tail}]);
  const {students}=mergeRoster([],mergeSheets([sheet],{allowNames:true}));
  assert.deepEqual(students[0].opener,{p:'活潑',t:'親切'});
  assert.equal('opener' in students[1],false);
});
test('匯入既有學生：採用匯入評語時一起帶選詞，保留既有評語時不動',()=>{
  const incoming=mergeSheets([exported([{seat:'01',name:'測試甲',comment:comment({p:'活潑',t:''})}])],{allowNames:true});
  const base={id:'a',seat:'01',name:'測試甲',scores:Array(6).fill(null),note:'',legacy:{}};
  assert.deepEqual(mergeRoster([{...base,comment:''}],incoming).students[0].opener,{p:'活潑',t:''});
  assert.equal(mergeRoster([{...base,comment:'原本的評語'}],incoming).students[0].opener,undefined);
  assert.deepEqual(mergeRoster([{...base,comment:'',opener:{p:'內向',t:''}}],incoming).students[0].opener,{p:'活潑',t:''});
});
