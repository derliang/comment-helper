// 包一步驟 2：AI 回傳改為 Excel，格式比照本程式的「完整 Excel（評分總表）」＋資料代碼欄（docs/todo.md 調度紀錄 2026-12-11）。
// 用我們自己匯出的完整 Excel 模擬 AI 回傳 → 解析 → 預覽，只用合成資料。
import test from 'node:test';import assert from 'node:assert/strict';
import {portraitGenerate} from '../portrait-nlg.mjs';
import {snapshot,parseReturnRows,parseReturnAudit,previewReturn} from '../roundtrip.mjs';
import {exportSummary,internalSheet} from '../export-docs.mjs';
import {HANDOFF_RULES,handoffCommand} from '../handoff.mjs';

const avg=s=>{const v=s.slice(-5);return v.every(x=>x)?v.reduce((a,b)=>a+b,0)/5:null;};
function fixture(){
 const history=[],students=[];
 for(let i=0;i<3;i++){let n=i*67+19;const scores=[null,...Array.from({length:5},()=>{const v=n%5+1;n=Math.floor(n/5);return v;})];
  const r={id:'s'+i,seat:String(i+1).padStart(2,'0'),name:'合成'+i,studentId:'90000'+i,scores,comment:'',note:''};students.push(r);history.push(portraitGenerate(scores,'',history).comment);}
 const project={id:'p',name:'合成班',students};
 const batches=[{id:'B',projectId:'p',ratingSchema:2,task:'polish',at:'2026-12-11T00:00:00Z',mapping:students.map((r,i)=>({code:'B-S'+i,id:r.id,seat:r.seat,name:r.name,snapshot:snapshot(r)}))}];
 // AI 回傳：拿我們的完整 Excel 版面，前面加「資料代碼」欄，評語欄放潤飾後評語。
 const rowsForSheet=students.map((r,i)=>({...r,comment:history[i],ok:true,complete:true,statusText:'通過'}));
 const sheet=internalSheet(exportSummary('合成班',rowsForSheet,'2026-12-11 10:00（台北）'),rowsForSheet,avg);
 const aoa=sheet.rows.map((row,k)=>[k<3?'':k===3?'資料代碼':'B-S'+(k-4),...row.cells.map(c=>c.v===null||c.v===undefined?'':String(c.v))]);
 return {project,batches,history,aoa};
}
const audit=codes=>[['資料代碼','座號','實際字數','A 身分','B 評分','C 觀察','D 安全','E 建議','F 格式','G 風格','H 去重','覆評次數','歷史範圍','結果','待核對原因'],...codes.map(([c,s,t])=>[c,s,String([...t].length),'2','2','2','2','2','2','2','2','1','同班','通過',''])];

test('handoff asks the AI for an .xlsx in the full-Excel layout with five scores and polished comments; TSV stays as fallback',()=>{
 assert.match(HANDOFF_RULES,/必須回傳 \.xlsx/);assert.match(HANDOFF_RULES,/資料代碼、座號、姓名、學號、整潔習慣、禮節、班級服務、待人誠信、自律自重、平均、補充觀察、評語狀態、評語/);
 assert.match(HANDOFF_RULES,/不得修改、補分或重算/);assert.match(HANDOFF_RULES,/只有在無法建立檔案時，才改回傳兩個獨立 UTF-8 TSV/);
 for(const t of ['generate','polish','rewrite'])assert.match(handoffCommand(t),/Excel（\.xlsx）/);
});
test('our own full Excel as AI return: header found below title rows, scores read, comments adoptable and pre-checkable',()=>{
 const {project,batches,history,aoa}=fixture(),rows=parseReturnRows(aoa);
 assert.equal(rows.length,3);assert.deepEqual(rows.map(r=>r.code),['B-S0','B-S1','B-S2']);assert.equal(rows[0].seat,'01');
 assert.deepEqual(rows[1].scores,project.students[1].scores.slice(1));
 const a=parseReturnAudit(audit(rows.map(r=>[r.code,r.seat,r.comment])),aoa);
 const p=previewReturn(rows,batches,project,[],a);
 for(const [i,e] of p.entries.entries()){assert.deepEqual(e.errors,[],e.code);assert.deepEqual(e.advisories,[],e.code);assert.equal(e.comment,history[i]);}
 assert.deepEqual(p.missing,[]);
});
test('changed score is flagged for review, never pre-checked, and local scores are untouched',()=>{
 const {project,batches,aoa}=fixture(),before=JSON.stringify(project.students.map(r=>r.scores));
 const ci=aoa[3].indexOf('禮節');const local=project.students[0].scores[2];aoa[4][ci]=String(local===5?4:5);
 aoa[5][aoa[3].indexOf('自律自重')]='表現優良';// 文字等第等於本機值時視為相同
 const rows=parseReturnRows(aoa),p=previewReturn(rows,batches,project,[],parseReturnAudit(audit(rows.map(r=>[r.code,r.seat,r.comment])),aoa));
 assert.deepEqual(p.entries[0].errors,[]);assert.match(p.entries[0].advisories.join(''),/成績與本機不符，待核對（禮節 AI \d／本機 \d）/);
 const r1=project.students[1].scores[5];assert.equal(p.entries[1].advisories.length,r1===5?0:1);
 assert.equal(JSON.stringify(project.students.map(r=>r.scores)),before);
});
test('missing required columns are named; missing score columns fall back to the old comment-only check',()=>{
 const {project,batches,aoa}=fixture();
 const drop=(name)=>{const i=aoa[3].indexOf(name);return aoa.map(r=>r.filter((_,k)=>k!==i));};
 assert.throws(()=>parseReturnRows(drop('資料代碼')),/缺少：資料代碼/);assert.throws(()=>parseReturnRows(drop('評語')),/缺少：評語/);
 let t=aoa;for(const d of ['整潔習慣','禮節','班級服務','待人誠信','自律自重']){const i=t[3].indexOf(d);t=t.map(r=>r.filter((_,k)=>k!==i));}
 const rows=parseReturnRows(t);assert.equal(rows[0].scores,undefined);
 const p=previewReturn(rows,batches,project,[],parseReturnAudit(audit(rows.map(r=>[r.code,r.seat,r.comment])),t));assert.deepEqual(p.entries.map(e=>e.errors.length+e.advisories.length),[0,0,0]);
 // 舊的 TSV 回傳（第 1 列就是欄名）照常可用
 assert.equal(parseReturnRows([['資料代碼','座號','姓名','評語'],['B-S0','1','','x']])[0].code,'B-S0');
});
test('wrong or unknown data code is refused',()=>{
 const {project,batches,aoa}=fixture();aoa[4][0]='B-S9';aoa[5][0]='X-S1';
 const p=previewReturn(parseReturnRows(aoa),batches,project,[],new Map());
 assert.ok(p.entries[0].errors.includes('未知交接代碼'));assert.ok(p.entries[1].errors.includes('未知交接代碼'));assert.deepEqual(p.missing,['B-S0','B-S1']);
 const bad=fixture();bad.aoa[6][bad.aoa[3].indexOf('整潔習慣')]='9';
 assert.match(previewReturn(parseReturnRows(bad.aoa),bad.batches,bad.project,[],new Map()).entries[2].advisories.join(''),/整潔習慣 AI 無法辨識/);
});
