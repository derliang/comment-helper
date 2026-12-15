import test from 'node:test';import assert from 'node:assert/strict';
import {exportSummary,taipeiStamp,xlsxFiles,finalSheet,internalSheet,wordFiles} from '../export-docs.mjs';
import {parseSheet} from '../importers.mjs';
const rows=[
 {seat:'01',name:'測試甲',studentId:'900001',comment:'能維持周遭環境整潔，日常生活表現良好。',scores:[5,4,3,2,3,1],note:'',ok:true,complete:true},
 {seat:'02',name:'測試乙',studentId:'900002',comment:'',scores:[null,null,null,null,null,null],note:'',ok:false,complete:false},
 {seat:'03',name:'測試丙',studentId:'',comment:'已評但評語待檢查。',scores:[3,3,3,3,3,3],note:'',ok:false,complete:true}];
const avg=s=>s.slice(-5).every(v=>v)?s.slice(-5).reduce((a,b)=>a+b,0)/5:null;
const sum=exportSummary('示範班',rows,'2026-11-28 14:35（台北）');
test('summary counts whole class, ready and pending from one source',()=>{assert.deepEqual([sum.total,sum.ready,sum.pending,sum.hasId],[3,1,2,true]);});
test('taipei stamp is yyyy-mm-dd hh:mm（台北）',()=>{assert.match(taipeiStamp(Date.UTC(2026,10,28,6,35)),/^2026-11-28 14:35（台北）$/);});
test('final sheet: title, meta with total/ready/pending, header at row 4, every student keeps a row',()=>{
 const s=finalSheet(sum,rows);assert.equal(s.rows.length,4+3);
 assert.match(s.rows[0].cells[0].v,/示範班.*期末評語/);assert.match(s.rows[1].cells[0].v,/2026-11-28 14:35（台北）.*全班 3 位.*已有評語 1 位.*尚未完成 2 位/);
 assert.deepEqual(s.rows[3].cells.map(c=>c.v),['學號','座號','姓名','評語','字數','狀態']);
 assert.equal(s.rows[5].cells[3].v,'');assert.equal(s.rows[5].cells[5].v,'尚未評');assert.equal(s.rows[6].cells[5].v,'待檢查');assert.equal(s.rows[6].cells[3].v,'');
 assert.equal(s.rows[4].cells[3].v,rows[0].comment);assert.equal(s.freezeRow,4);
});
test('final sheet hides 學號 when nobody has one',()=>{const none=rows.map(r=>({...r,studentId:''})),s=finalSheet(exportSummary('A',none,'x'),none);assert.deepEqual(s.rows[3].cells.map(c=>c.v),['座號','姓名','評語','字數','狀態']);});
test('internal sheet carries scores, average, class average and the privacy bar',()=>{const s=internalSheet(sum,rows,avg);assert.match(s.rows[1].cells[0].v,/請勿提供學生或家長/);assert.match(s.rows[2].cells[0].v,/班級平均 2.8/);assert.deepEqual(s.rows[3].cells.slice(0,3).map(c=>c.v),['學號','座號','姓名']);assert.deepEqual(s.rows[4].cells.slice(0,4).map(c=>c.v),['900001','01','測試甲',4]);assert.equal(s.rows[4].cells[8].v,2.6);});
test('xlsx package has workbook, styles, one sheet per spec, frozen header and print titles',()=>{const f=xlsxFiles([finalSheet(sum,rows),internalSheet(sum,rows,avg)]);
 for(const k of ['[Content_Types].xml','_rels/.rels','xl/workbook.xml','xl/_rels/workbook.xml.rels','xl/styles.xml','xl/worksheets/sheet1.xml','xl/worksheets/sheet2.xml'])assert.ok(f[k],k);
 assert.match(f['xl/worksheets/sheet1.xml'],/state="frozen"/);assert.match(f['xl/workbook.xml'],/Print_Titles/);assert.match(f['xl/worksheets/sheet1.xml'],/mergeCell ref="A1:F1"/);});
test('xml escaping keeps control characters and markup out of cells',()=>{const evil=[{...rows[0],comment:'a<b>&"c\u0001'}];const f=xlsxFiles([finalSheet(exportSummary('A',evil,'x'),evil)]);assert.match(f['xl/worksheets/sheet1.xml'],/a&lt;b&gt;&amp;&quot;c/);assert.doesNotMatch(f['xl/worksheets/sheet1.xml'],/\u0001/);});
test('word: header block, repeating table header, A4, footer with page numbers, unfinished rows labelled',()=>{const f=wordFiles({...sum,version:'v1'},rows),d=f['word/document.xml'];
 assert.match(d,/示範班　期末評語/);assert.match(d,/匯出時間：2026-11-28 14:35（台北）/);assert.match(d,/全班 3 位/);assert.match(d,/<w:tblHeader\/>/);assert.match(d,/w:w="11906"/);assert.match(d,/（尚未評）/);assert.ok(rows[0].comment&&d.includes(rows[0].comment));
 assert.match(f['word/footer1.xml'],/PAGE/);assert.match(f['word/footer1.xml'],/NUMPAGES/);assert.match(f['[Content_Types].xml'],/footer1\.xml/);});

test('xlsx A4 print layout: paperSize 9, fit to 1 page wide, orientation by sheet, print titles, element order valid',()=>{const f=xlsxFiles([finalSheet(sum,rows),internalSheet(sum,rows,avg)]);
 const s1=f['xl/worksheets/sheet1.xml'],s2=f['xl/worksheets/sheet2.xml'];
 for(const s of [s1,s2]){assert.match(s,/<pageSetUpPr fitToPage="1"\/>/);assert.match(s,/paperSize="9"/);assert.match(s,/fitToWidth="1" fitToHeight="0"/);assert.match(s,/<headerFooter><oddFooter>/);
  assert.ok(s.indexOf('<printOptions')<s.indexOf('<pageMargins')&&s.indexOf('<pageMargins')<s.indexOf('<pageSetup')&&s.indexOf('<pageSetup')<s.indexOf('<headerFooter'));}
 assert.match(s1,/orientation="portrait"/);assert.match(s2,/orientation="landscape"/);
 assert.match(f['xl/workbook.xml'],/localSheetId="0">'期末評語'!\$4:\$4/);assert.match(f['xl/workbook.xml'],/localSheetId="1">'評分總表'!\$4:\$4/);});
test('word: tables fit inside the A4 text width and rows never split across pages',()=>{for(const hasId of [true,false]){const rs=rows.map(r=>({...r,studentId:hasId?'1':''})),d=wordFiles(exportSummary('A',rs,'x'),rs)['word/document.xml'];
 const pg=d.match(/<w:pgSz w:w="(\d+)" w:h="(\d+)"/),mar=d.match(/w:right="(\d+)" w:bottom="\d+" w:left="(\d+)"/);
 assert.deepEqual([pg[1],pg[2]],['11906','16838']);const text=11906-Number(mar[1])-Number(mar[2]);
 const grid=[...d.matchAll(/<w:gridCol w:w="(\d+)"/g)].reduce((a,m)=>a+Number(m[1]),0);assert.ok(grid<=text,`${grid}>${text}`);
 assert.equal((d.match(/<w:cantSplit\/>/g)||[]).length,rs.length+1);}});

// #73 G3：評語欄列高依字數與欄寬計算，46～50 字評語不會只給一行高（第二行被切掉）。
test('G3 row height grows with comment length and column width (42/50 CJK, mixed ASCII, line breaks)',async()=>{const {cellLines,heightFor,textUnits,LINE_PT}=await import('../export-docs.mjs');
 const cjk=n=>'評'.repeat(n);
 assert.equal(textUnits('評A1，'),2+1+1+2);
 for(const n of [42,46,50])assert.ok(cellLines(cjk(n),72)>=2,n+' 字在 72 寬應至少 2 行');
 assert.equal(cellLines(cjk(20),72),1);assert.equal(cellLines('',72),0);assert.equal(heightFor('',72),20);
 assert.ok(cellLines(cjk(50),60)>=2&&cellLines(cjk(50),34)>=4,'內部紀錄較窄欄位要更多行');
 assert.ok(cellLines('A'.repeat(60),72)<cellLines(cjk(60),72),'英數字只佔半格');
 assert.equal(cellLines('甲\n乙',72),2,'換行各算一行');
 const s=finalSheet(sum,[{...rows[0],comment:cjk(50)},{...rows[0],seat:'02',comment:cjk(42)+'ABCdef123'}]);
 for(const r of s.rows.slice(4))assert.ok(r.ht>=2*LINE_PT+4,'final row '+r.ht);
 const i=internalSheet(sum,[{...rows[0],comment:cjk(50),note:cjk(10)}],avg);assert.ok(i.rows[4].ht>=2*LINE_PT+4);
 assert.match(xlsxFiles([s])['xl/worksheets/sheet1.xml'],new RegExp(`<row r="5" ht="${s.rows[4].ht}" customHeight="1">`));
 // 不能高到浪費版面：50 字在 72 寬不超過 3 行。
 assert.ok(cellLines(cjk(50),72)<=3);});

test('#113: exported sheet imports again in the new 學號/座號/姓名 order and in the old order',()=>{
 const s=finalSheet(sum,rows),fresh=s.rows.map(r=>r.cells.map(c=>c.v));
 const old=fresh.map((r,i)=>i<3?r:[r[1],r[2],r[0],...r.slice(3)]);
 for(const table of [fresh,old]){const got=parseSheet(table);assert.deepEqual(got.map(x=>[x.studentId,x.seat,x.name]),rows.map(r=>[r.studentId,r.seat,r.name]));assert.equal(got[0].comment,rows[0].comment);}
});
test('#113: word table columns are 學號, 座號, 姓名',()=>{const d=wordFiles(sum,rows)['word/document.xml'],t=[...d.matchAll(/<w:t[^>]*>([^<]*)<\/w:t>/g)].map(x=>x[1]),i=t.indexOf('學號');assert.deepEqual(t.slice(i,i+4),['學號','座號','姓名','評語']);assert.deepEqual(t.slice(i+4,i+7),['900001','01','測試甲']);});
