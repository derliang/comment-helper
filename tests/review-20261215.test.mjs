// 2026-12-15 深度檢查（#119～#143）的回歸測試；全部使用合成資料。
import test from 'node:test';
import assert from 'node:assert/strict';
import {semesterPlan} from '../deep-nlg.mjs';
import {validate,tidySemanticRule} from '../engine.mjs';
import {redact} from '../advanced.mjs';
import {mergeSheets,historySheets,carryHeaders,mergeHistory} from '../importers.mjs';
import {parseReturnRows} from '../roundtrip.mjs';
import {xlsxFiles,finalSheet,exportSummary} from '../export-docs.mjs';

const plan=note=>semesterPlan([null,4,4,4,4,4],note,{});
test('#119 否定說法不當成缺點，真正的缺點仍是期許',()=>{
 for(const n of ['從不說謊','沒有遲到','不會上課分心','提醒同學不要遲到','遲到次數為零'])assert.deepEqual(plan(n).observedGoals,[],n);
 for(const n of ['經常遲到','不打掃'])assert.ok(plan(n).observedGoals.length>0,n);
});
test('#133 看不見的字元、空白、國旗都擋下',()=>{
 const base='能維持周遭環境整潔並主動協助同學，待人有禮且誠實守信，請持續保持自律的好習慣。';
 for(const bad of [base.replace('，','​，'),base.replace('，','　'),base.replace('。','🇹🇼。')])assert.ok(validate(bad,[]).length>0,JSON.stringify(bad));
});
test('#134 自訂規則的半形標點改成頓號',()=>{
 assert.equal(tidySemanticRule({phrase:'擅長繪製海報,美化教室 '}).phrase,'擅長繪製海報、美化教室');
 const ok={phrase:'擅長繪製海報'};assert.equal(tidySemanticRule(ok),ok);
});
test('#125 全形數字、分隔電話、複姓名字都遮掉',()=>{
 const out=redact('學號１１００１２３，手機０９１２３４５６７８或0912-345-678，文靜負責',[{name:'歐陽文靜'}]);
 assert.doesNotMatch(out,/[0-9０-９]{3}/);assert.doesNotMatch(out,/文靜負責/);
});
test('#126 歷史評語逐表讀取，不合併也不做座號衝突檢查',()=>{
 const head=['學號','座號','姓名','評語'];
 const a=[head,['1100001','1','王小明','上學期評語甲']],b=[head,['1100001','2','王小明','下學期評語乙']];
 assert.deepEqual(historySheets([a,b]).map(r=>r.comment),['上學期評語甲','下學期評語乙']);
 assert.throws(()=>mergeSheets([a,b]));
});
test('#127 空白分隔的欄名列不當成學生',()=>{
 const rows=t=>t.split('\n').map(l=>[l]);
 assert.deepEqual(mergeSheets([rows('學號 姓名\n1100123 王小明\n1100124 李小華')],{allowNames:true}).map(r=>r.name),['王小明','李小華']);
 assert.deepEqual(mergeSheets([rows('座號 姓名\n1 王小明\n2 John Smith')],{allowNames:true}).map(r=>r.name),['王小明','John Smith']);
});
test('#128 Word 續表沿用前一張欄名，略過的列會回報',()=>{
 const skipped=[];
 const out=mergeSheets(carryHeaders([[['座號','姓名'],['1','王小明'],['','李小華'],['3號','陳大文']],[['4','林一'],['5','張三']]]),{skipped});
 assert.deepEqual(out.map(r=>r.name),['王小明','林一','張三']);assert.equal(skipped.length,2);
});
test('#129 #130 完整 Excel 與 Word 匯回：前綴不累加、待更新保留、佔位字不是評語',()=>{
 const h=['學號','座號','姓名','整潔習慣','禮節','班級服務','待人誠信','自律自重','平均','補充觀察','評語狀態','評語'];
 const out=mergeSheets([[h,['','1','王小明','5','5','5','5','5','5','補充觀察：補充觀察：主動打掃','待更新','舊評語'],['','2','李小華','4','4','4','4','4','4','','尚未生成','x'],['','3','陳大文','','','','','','','','','（尚未評）']]]);
 assert.equal(out[0].note,'主動打掃');assert.equal(out[0].stale,true);assert.equal(out[1].comment,'');assert.equal(out[2].comment,'');
});
test('#131 AI 回傳評語去掉前後空白',()=>{
 const [r]=parseReturnRows([['資料代碼','座號','評語'],['B-S001','01','  一段評語\n']]);assert.equal(r.comment,'一段評語');
});
test('#132 匯出 XML 不含孤立代理字元與 U+FFFF',()=>{
 const rows=[{seat:'01',name:'測試甲',studentId:'',comment:'評語\ud83d甲￿',scores:[3,3,3,3,3,3],note:'',ok:true,complete:true}];
 const xml=xlsxFiles([finalSheet(exportSummary('A',rows,'x'),rows)])['xl/worksheets/sheet1.xml'];
 assert.doesNotMatch(xml,/[\ud800-\udfff￿]/);assert.match(xml,/評語甲/);
});
test('#142 歷史合併用索引，結果與逐筆比對相同',()=>{
 const old=Array.from({length:3000},(_,i)=>({comment:'歷史評語'+i,source:'a',name:'',seat:'',studentId:''}));
 const add=[...old.slice(0,500).map(r=>({...r,studentId:'S'})),{comment:'新評語',source:'a',name:'',seat:'',studentId:''}];
 const t=Date.now(),out=mergeHistory(old,add);assert.equal(out.length,3001);assert.equal(out[0].studentId,'S');assert.ok(Date.now()-t<500);
});
