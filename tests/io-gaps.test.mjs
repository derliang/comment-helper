// #73 匯入與還原小項（docs/design/IO-BACKUP-PLAN-20261209.md G6～G8、G12）。只用合成資料。
import test from 'node:test';import assert from 'node:assert/strict';
import {mergeSheets,questionMarkNames,decodeText} from '../importers.mjs';
import {backupProblem,validBackup,friendlyError} from '../advanced.mjs';

test('G7 every duplicate seat is reported at once with row numbers',()=>{
 const h=['座號','姓名'];
 assert.throws(()=>mergeSheets([[h,['1','測試甲'],['2','測試乙'],['2','測試丙'],['5','測試丁'],['05','測試戊'],['2','測試己']]]),e=>{
  assert.match(e.message,/座號衝突/);assert.match(e.message,/共 2 組/);
  assert.match(e.message,/座號 2：第 3 列 測試乙、第 4 列 測試丙、第 7 列 測試己/);
  assert.match(e.message,/座號 5：第 5 列 測試丁、第 6 列 測試戊/);return true;});
});
test('G7 headerless pasted text and multi-sheet duplicates name their source',()=>{
 assert.throws(()=>mergeSheets([[['1 測試甲'],['1 測試乙']]],{allowNames:true}),/座號 1：第 1 列 測試甲、第 2 列 測試乙/);
 const h=['座號','姓名'];
 assert.throws(()=>mergeSheets([[h,['3','測試甲']],[h,['3','測試乙']]]),/座號 3：第 1 張工作表第 2 列 測試甲、第 2 張工作表第 2 列 測試乙/);
});
test('G7 same pupil listed twice is still merged, not a conflict; row numbers never leak into records',()=>{
 const h=['座號','姓名'],out=mergeSheets([[h,['1','測試甲'],['1','測試甲']]]);
 assert.equal(out.length,1);assert.deepEqual(Object.keys(out[0]).filter(k=>/row|sheet/i.test(k)),[]);
});
test('G6 names with ? from Big5 CSV get a warning; clean names do not',()=>{
 // Excel 另存 Big5 時把罕用字寫成 ?，解碼本身成功。
 const t=decodeText(new TextEncoder().encode('座號,姓名\r\n1,王?明\r\n2,測試乙\r\n'));
 const rows=mergeSheets([t.split(/\r\n/).filter(Boolean).map(l=>l.split(','))]);
 const w=questionMarkNames(rows);assert.match(w,/1 位姓名含「\?」：1 王\?明/);assert.match(w,/CSV UTF-8/);
 assert.equal(questionMarkNames(rows.filter(r=>!r.name.includes('?'))),'');
});
const student=(seat,name,id)=>({id,name,seat,comment:'',note:'',scores:[null,5,4,3,4,5]});
const backup=(students)=>({version:1,projects:[{id:'p1',name:'合成班',students}],history:[]});
test('G8 restore explains what is wrong, in Traditional Chinese',()=>{
 assert.equal(backupProblem(backup([student('1','測試甲','a'),student('2','測試乙','b')])),'');
 assert.match(backupProblem({...backup([]),version:2}),/較新的版本/);
 assert.match(backupProblem({projects:[]}),/缺少備份版本/);
 assert.match(backupProblem([1,2]),/不是評語小幫手的備份/);
 assert.match(backupProblem({version:1,projects:[],history:[]}),/沒有任何班級/);
 const nine=student('3','測試丙','c');nine.scores[2]=9;
 assert.match(backupProblem(backup([nine])),/班級「合成班」座號 3 測試丙 的分數「9」不在 1～5/);
 assert.match(backupProblem(backup([student('1','測試甲','a'),student('2','測試乙','a')])),/不一致/);
});
test('G8 restore blocks duplicate seats in one class (01 and 1 are the same seat) but startup validation does not',()=>{
 const x=backup([student('01','測試甲','a'),student('1','測試乙','b'),student('2','測試丙','c')]);
 assert.match(backupProblem(x),/班級「合成班」有重複座號：1（測試甲、測試乙）/);
 assert.equal(validBackup(x),true,'舊資料已有重複座號時仍要能開站，不能被當成損毀');
 // 已移除（回收區）的學生不算重複
 assert.equal(backupProblem({...x,projects:[{...x.projects[0],students:[x.projects[0].students[0]],trash:[x.projects[0].students[1]]}]}),'');
});
test('G12 browser English errors become Traditional Chinese; Chinese messages pass through',()=>{
 assert.match(friendlyError(new DOMException("Failed to execute 'writeText' on 'Clipboard': Write permission denied.",'NotAllowedError')),/剪貼簿/);
 assert.match(friendlyError("Failed to execute 'writeText' on 'Clipboard': Document is not focused."),/剪貼簿/);
 assert.match(friendlyError(new DOMException('The quota has been exceeded.','QuotaExceededError')),/儲存空間已滿/);
 assert.match(friendlyError(new TypeError('Failed to fetch')),/網路/);
 assert.match(friendlyError(new Error('Something odd')),/^操作失敗/);
 assert.equal(friendlyError(new Error('還原失敗：xx')),'還原失敗：xx');assert.equal(friendlyError('已複製 3 則'),'已複製 3 則');
 for(const m of ['writeText','quota','Failed to fetch','x'])assert.doesNotMatch(friendlyError(m),/writeText|quota|fetch|Failed/i,m);
});
