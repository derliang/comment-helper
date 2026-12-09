// #60 內部紀錄往返、#63 舊保護旗標相容。只用合成資料。
import test from 'node:test';import assert from 'node:assert/strict';
import {internalSheet,finalSheet,exportSummary} from '../export-docs.mjs';
import {mergeSheets,parseSheet,historyEntries} from '../importers.mjs';
import {releaseProtection,relatedHistory,validBackup} from '../advanced.mjs';
import {retireRecord} from '../five-rating.mjs';
const comment='能主動協助班級事務，待人誠懇且維持良好生活習慣，期許持續培養自主規劃能力，讓整體表現更加穩定。';
const rows=[{seat:'01',name:'合成甲',studentId:'TEST001',comment,scores:[5,4,3,4,5,4],note:'常主動幫忙',ok:true,complete:true,statusText:'已儲存'}];
const sheetRows=s=>s.rows.map(r=>r.cells.map(c=>String(c.v??'')));
const sum=exportSummary('合成班',rows,'x');
test('#60 internal record round trip keeps comment, scores, id and note',()=>{
 const [r]=mergeSheets([sheetRows(internalSheet(sum,rows,()=>4.2))],{allowNames:true});
 assert.equal(r.comment,comment);assert.deepEqual(r.scores,[null,4,3,4,5,4]);assert.equal(r.studentId,'TEST001');assert.match(r.note,/常主動幫忙/);
 assert.deepEqual(historyEntries([r],'合成').map(h=>h.comment),[comment]);
});
test('#60 final sheet round trip still reads the comment, not 字數／狀態',()=>{assert.equal(parseSheet(sheetRows(finalSheet(sum,rows)))[0].comment,comment);});
test('#60 auxiliary 評語 columns are never taken as the body',()=>{
 assert.equal(parseSheet([['座號','姓名','評語狀態','評語字數','修改後評語'],['1','合成甲','已儲存','47',comment]])[0].comment,comment);
 assert.equal(parseSheet([['座號','姓名','評語狀態'],['1','合成甲','已儲存']])[0].comment,'');
});
test('#63 legacy confirmed:true is released everywhere and keeps its reference value',()=>{
 const student=(id,more)=>({id,seat:'01',name:'合成甲',studentId:'TEST001',scores:[5,4,3,4,5,4],note:'',comment,confirmed:true,...more});
 const db=releaseProtection({version:1,history:[],projects:[{id:'p',name:'舊班',students:[student('a')],trash:[student('b')]}],deletedProjects:[{id:'q',name:'刪',students:[student('c')]}]});
 for(const r of [db.projects[0].students[0],db.projects[0].trash[0],db.deletedProjects[0].students[0]]){assert.equal(r.confirmed,false);assert.equal(r.manualDraft,true);assert.equal(r.comment,comment);}
 assert.ok(validBackup(db));
 const current={id:'now',studentId:'TEST001'};assert.equal(relatedHistory(current,[],db.projects).length,1);
 db.projects[0].students[0].comment='改過的文字';assert.equal(relatedHistory(current,[],db.projects).length,0);
 releaseProtection(db);assert.equal(db.projects[0].students[0].confirmedText,comment);
});

test('legacy six-axis import preserves retired score separately during migration',()=>{
 const [r]=parseSheet([['座號','姓名','日常生活表現','整潔習慣','禮節','班級服務','待人誠信','自律自重'],['01','合成甲','5','4','3','4','5','4']]);
 assert.deepEqual(r.scores,[null,4,3,4,5,4]);assert.equal(r.legacyDailyScore,5);retireRecord(r);
 assert.deepEqual(r.scores,[null,4,3,4,5,4]);assert.equal(r.legacyDailyScore,5);retireRecord(r);assert.equal(r.legacyDailyScore,5);
});
