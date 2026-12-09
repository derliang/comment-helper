import test from 'node:test';import assert from 'node:assert/strict';import {mergeSheets,parseReportTables,historyEntries,mergeHistory,score} from '../importers.mjs';
test('school rating headers and missing sixth score',()=>{const [r]=mergeSheets([[['座號','姓名','整潔習慣 (5-1)','禮節 (5-1)','班級服務(5-1)','待人誠信 (5-1)','自律自重(5-1)'],['01','測試甲',4,5,3,4,2]]]);assert.deepEqual(r.scores,[null,4,5,3,4,2]);assert.equal(r.seat,'01');});
test('multi-tab comments and unmapped legacy dimensions',()=>{const [r]=mergeSheets([[['座號','姓名','學習態度 (5-1)','責任自律 (5-1)'],[1,'測試甲',4,2]],[['座號','姓名','📝 導師評語 (含姓名，含標點 ≤ 50字)','字數'],['01','測試甲','歷史評語。',5]]]);assert.deepEqual(r.scores,Array(6).fill(null));assert.equal(r.legacy.責任自律,'2');assert.equal(r.comment,'歷史評語。');});
test('observations and academic effort retained separately',()=>{const [r]=mergeSheets([[['座號','姓名','性格特點','日常表現','學業努力程度','需要改進的地方'],[1,'測試甲','溫和',3,5,'守時']],[['座號','姓名','評語'],[1,'測試甲','歷史評語。']]]);assert.equal(r.scores[0],null);assert.equal(r.legacyDailyScore,3);assert.equal(r.legacy.學業努力程度,'5');assert.match(r.note,/守時/);});
test('school Word report split rows, unicode radicals, old score spelling',()=>{const r=parseReportTables([[['座號','學號','姓名','⽇常⽣活表現','','','','具體建議'],['座號','學號','姓名','評量'],['01','00001','測試甲','整潔習慣：表現優良','','','','第一句，'],['','2','','禮節：表現良好','','','','第二句。'],['','','','班級服務：表現尚可'],['','','','待⼈誠信：表現優良'],['','','','⾃律⾃重：須再加油']]]);assert.equal(r.length,1);assert.equal(r[0].studentId,'000012');assert.deepEqual(r[0].scores,[null,5,4,3,5,2]);assert.equal(r[0].comment,'第一句，第二句。');assert.equal(score('須再加油'),2);assert.equal(parseReportTables([[['座號','姓名','評語'],['1','測試甲','文字']]]).length,0);});
test('history import idempotent',()=>{const a=historyEntries(mergeSheets([[['座號','姓名','評語'],[1,'測試甲','測試評語']]]),'demo');assert.equal(mergeHistory(a,a).length,1);});
test('reimport after manual history identity link does not duplicate',()=>{const a=[{name:'測試甲',seat:'01',source:'demo',comment:'歷史評語。',studentId:'001'}];const b=[{...a[0],studentId:''}];assert.equal(mergeHistory(a,b).length,1);assert.equal(mergeHistory(a,b)[0].studentId,'001');});
test('header-less roster accepts 學號 座號 姓名 in any split (pasted Excel cells or spaces)',()=>{
 const cells=mergeSheets([[['310001','01','王小明'],['310002','02','陳大文']]],{allowNames:true});
 assert.deepEqual(cells.map(r=>[r.studentId,r.seat,r.name]),[['310001','01','王小明'],['310002','02','陳大文']]);
 const spaces=mergeSheets([[['310001  01  王小明'],['310002 02 陳大文']]],{allowNames:true});
 assert.deepEqual(spaces.map(r=>[r.studentId,r.seat,r.name]),[['310001','01','王小明'],['310002','02','陳大文']]);
 const order=mergeSheets([[['01','王小明','310001']]],{allowNames:true});
 assert.deepEqual([order[0].studentId,order[0].seat,order[0].name],['310001','01','王小明']);
});
test('header-less roster still accepts 座號 姓名 and name-only rows',()=>{
 const a=mergeSheets([[['01','王小明'],['02','陳大文']]],{allowNames:true});
 assert.deepEqual(a.map(r=>[r.studentId,r.seat,r.name]),[['','01','王小明'],['','02','陳大文']]);
 const b=mergeSheets([[['王小明'],['陳大文']]],{allowNames:true});
 assert.deepEqual(b.map(r=>[r.seat,r.name]),[['1','王小明'],['2','陳大文']]);
});
test('header-less roster reports a row that has no name',()=>{const skipped=[];const r=mergeSheets([[['310001','01','王小明'],['310002','02','']]],{allowNames:true,skipped});assert.equal(r.length,1);});

test('mergeSheets reports conflicting values between sheets instead of silently keeping the first (#74-5)',async()=>{const {mergeSheets}=await import('../importers.mjs');const a=[['座號','姓名','整潔習慣','評語'],['1','測試甲','2','評語甲甲']];const b=[['座號','姓名','整潔習慣','評語'],['1','測試甲','5','評語乙乙']];const skipped=[];const out=mergeSheets([a,b],{skipped});assert.equal(out.length,1);assert.equal(out[0].scores[1],2);assert.equal(skipped.conflicts.length,1);assert.match(skipped.conflicts[0],/整潔習慣 2→5/);assert.match(skipped.conflicts[0],/評語不同/);const same=[];mergeSheets([a,a],{skipped:same});assert.equal(same.conflicts,undefined);});
