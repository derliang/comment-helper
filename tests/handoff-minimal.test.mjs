// #84 1.4 回歸清單與 #83 最小資料（只用合成資料）。
import test from 'node:test';import assert from 'node:assert/strict';
import {createHandoff,HANDOFF_RULES,sensitiveHits,maskSensitive,MASK} from '../handoff.mjs';
import {FIVE_DIMENSIONS,DIMENSION_IDS,RATING_SCHEMA,fiveScores,asFiveSlots,fiveAverage,migrateFiveBackup,retireDailySlot} from '../five-rating.mjs';
import {dims,levels} from '../engine.mjs';
import {RUBRIC,validBackup,backupPayload,stripBackupFields} from '../advanced.mjs';
import {rubricSheet} from '../export-docs.mjs';
import {parseReturnRows,previewReturn,checkReturnSchema,snapshot,OLD_BATCH_MESSAGE} from '../roundtrip.mjs';

test('1.4-1：五向度 1–5 全排列往返一致，舊版日常分數不影響平均',()=>{
 for(let n=0;n<3125;n++){const five=Array.from({length:5},(_,i)=>Math.floor(n/5**i)%5+1),slots=asFiveSlots(five);
  assert.deepEqual(fiveScores(slots),five);assert.deepEqual(asFiveSlots(fiveScores(slots)),slots);
  const avg=five.reduce((a,b)=>a+b,0)/5;assert.equal(fiveAverage(five),avg);assert.equal(fiveAverage(slots),avg);assert.equal(fiveAverage([1,...five]),avg);}
});
const oldBackup=()=>({version:1,projects:[{id:'p',name:'合成班',students:[{id:'s1',seat:'1',name:'合成甲',studentId:'',scores:[2,5,4,3,2,1],note:'合成觀察',comment:'合成舊評語'}]}],history:[{comment:'合成歷史',scores:[1,5,5,5,5,5]}],semanticRules:[]});
test('1.4-2：遷移跑兩次結果相同（備份與開站兩條路徑）',()=>{
 const once=migrateFiveBackup(oldBackup());assert.deepEqual(migrateFiveBackup(structuredClone(once)),once);
 const app=retireDailySlot(oldBackup()),first=structuredClone(app);assert.deepEqual(retireDailySlot(app),first);
 assert.equal(first.projects[0].students[0].legacyDailyScore,2);
});
test('1.4-3：v1 備份 → 遷移 → 備份 JSON → 還原，分數、legacy、評語不變',()=>{
 const app=retireDailySlot(oldBackup()),x=JSON.parse(JSON.stringify(backupPayload(app)));assert.equal(validBackup(x),true);
 const back=retireDailySlot(stripBackupFields(x)).projects[0].students[0];
 assert.deepEqual(back.scores,[null,5,4,3,2,1]);assert.equal(back.legacyDailyScore,2);assert.equal(back.comment,'合成舊評語');
});
test('1.4-4：交接分級表五列，順序同 DIMENSION_IDS，不含「日常」',()=>{
 const rows=HANDOFF_RULES.split('\n').filter(l=>l.startsWith('| ')&&!l.startsWith('| 向度'));
 assert.deepEqual(rows.map(l=>l.split('|')[1].trim()),[...FIVE_DIMENSIONS]);assert.ok(rows.every(l=>!l.includes('日常')&&l.split('|').length===8));
});
test('1.4-5：匯出規準表沒有空白向度列',()=>{
 assert.deepEqual(Object.keys(RUBRIC),[...DIMENSION_IDS]);
 const sheet=rubricSheet(dims.slice(1),levels,DIMENSION_IDS.map(id=>RUBRIC[id])),body=sheet.rows.slice(2);
 assert.equal(body.length,25);assert.ok(body.every(r=>r.cells.every(c=>c.v)));assert.deepEqual([...new Set(body.map(r=>r.cells[0].v))],[...FIVE_DIMENSIONS]);
});
test('1.4-8：順序鎖（引擎槽位 1..5 對應公開代號）',()=>{assert.deepEqual(dims.slice(1),[...FIVE_DIMENSIONS]);assert.equal(dims[0],'');assert.equal(DIMENSION_IDS.length,5);assert.deepEqual([...DIMENSION_IDS],['cleanliness','courtesy','service','integrity','selfRegulation']);});

const good='熱心班級事務，待人誠懇且應對合宜；希望能掌握每日到校時間，事先做好準備，逐步養成守時的習慣。';
const pupil={id:'r',seat:'01',name:'合成甲',scores:[null,3,3,3,3,3],note:'',comment:''},room={id:'p',students:[pupil]};
const batchOf=extra=>({id:'B',projectId:'p',task:'generate',mapping:[{code:'B-S001',id:'r',seat:'01',name:'合成甲',snapshot:snapshot(pupil)}],...extra});
test('1.4-6：沒有 ratingSchema 的舊批次整批拒絕，不再誤報「資料已變更」',()=>{
 // 舊版批次的 snapshot 是六格分數，一定對不上。
 const old=batchOf();old.mapping[0].snapshot=JSON.stringify([[4,3,3,3,3,3],'','','']);
 const x={code:'B-S001',seat:'01',comment:good},e=previewReturn([x],[old],room).entries[0];
 assert.ok(e.errors.includes(OLD_BATCH_MESSAGE));assert.ok(!e.errors.includes('交接後學生資料已變更'));assert.match(OLD_BATCH_MESSAGE,/請重新產生交接檔/);
 assert.deepEqual(previewReturn([x],[batchOf({ratingSchema:RATING_SCHEMA})],room).entries[0].errors,[]);
});
test('1.4-7：舊向度欄忽略並提示、缺向度欄提示，只標待核對不覆寫',()=>{
 const before=JSON.stringify(pupil),batches=[batchOf({ratingSchema:2})];
 const withLegacy=parseReturnRows([['資料代碼','座號','日常生活表現',...FIVE_DIMENSIONS,'評語'],['B-S001','01','1','3','3','3','3','3',good]]);
 const a=previewReturn(withLegacy,batches,room).entries[0];assert.deepEqual(a.errors,[]);assert.match(a.advisories.join(),/日常生活表現.*已忽略/);assert.deepEqual(a.scores,[3,3,3,3,3]);
 const missing=parseReturnRows([['資料代碼','座號','整潔習慣','禮節','評語'],['B-S001','01','3','3',good]]);
 assert.match(previewReturn(missing,batches,room).entries[0].advisories.join(),/缺少向度欄（班級服務、待人誠信、自律自重）/);
 const commentOnly=previewReturn(parseReturnRows([['資料代碼','座號','評語'],['B-S001','01',good]]),batches,room).entries[0];
 assert.ok(!commentOnly.advisories.join().includes('向度'));assert.equal(JSON.stringify(pupil),before);
});
test('回傳 Excel 的總覽附 ratingSchema：版本不同整份拒絕',()=>{
 assert.doesNotThrow(()=>checkReturnSchema([['targets','3'],['ratingSchema','2']]));assert.doesNotThrow(()=>checkReturnSchema([['targets','3']]));
 assert.throws(()=>checkReturnSchema([['ratingSchema','3']]),/ratingSchema 3.*重新產生交接檔/);
 assert.match(HANDOFF_RULES,/「ratingSchema」/);
});

// #83
const me={id:'a',seat:'01',name:'合成甲',studentId:'900001',scores:[null,5,4,3,2,1],note:'合成甲住中山路12巷3號，三年5班，IG: synth_kid，父母離婚，正在服藥，分機 1234，被記過一次',comment:'目前評語'};
const lacking={id:'b',seat:'02',name:'合成乙',studentId:'900002',scores:[null,null,3,3,3,3],note:'',comment:''};
const klass={id:'p',name:'合成三年五班',students:[me,lacking]};
const past=[...['甲','乙','丙','丁'].map(n=>({studentId:'900001',name:'合成甲',comment:'同生舊評語'+n})),...Array.from({length:8},(_,i)=>({studentId:'999'+i,name:'合成別人'+i,scores:[null,5,4,3,2,1],comment:'他生評語'+i}))];
test('預設是最小資料：沒有歷史、平均、姓名、未納入學生的座號與代碼',()=>{
 const h=createHandoff(klass,past,[klass]),d=h.data,t=d.targets[0];
 assert.deepEqual(Object.keys(t),['code','seat','name','scores','observation']);assert.equal(t.name,'');
 assert.deepEqual(Object.keys(t.scores),DIMENSION_IDS.map((id,i)=>id+'（'+FIVE_DIMENSIONS[i]+'）'));assert.deepEqual(Object.values(t.scores),[5,4,3,2,1]);
 assert.deepEqual(d.excluded,{count:1,reasons:{'評分未完成':1}});assert.ok(!('historySamples' in d)&&!('fixed' in d));
 const json=JSON.stringify(d);for(const leak of ['同生舊評語','他生評語','合成甲','900001','合成三年五班','"02"','S002','"overall":3'])assert.ok(!json.includes(leak),leak);
 assert.match(d.privacy.warning,/去識別化而非匿名/);assert.equal(d.ratingSchema,2);
});
test('勾選才加回；歷史上限前次 2 則（取最新）與風格樣本 3 則',()=>{
 const d=createHandoff(klass,past,[klass],{}, {includeHistory:true,includeOverall:true,includeExcluded:true}).data,t=d.targets[0];
 assert.deepEqual(t.prior,['同生舊評語丙','同生舊評語丁']);assert.equal(t.styleExamples.length,3);assert.ok(t.styleExamples.every(c=>c.startsWith('他生評語')));
 assert.equal(t.overall,3);assert.deepEqual(d.excluded.students,[{code:'S002',seat:'02',name:'',reason:'評分未完成'}]);assert.ok(!('historySamples' in d));
});
test('敏感提示涵蓋班級、地址、社群帳號、家庭、健康、短號碼、懲處，只標示不刪',()=>{
 const t=createHandoff(klass,[],[klass]).data.targets[0];
 assert.deepEqual([...new Set(sensitiveHits(t.observation).map(x=>x.category))].sort(),['健康或就醫','地址','家庭關係','懲處','班級年級','社群帳號','電話或短號碼'].sort());
 for(const part of ['中山路12巷3號','三年5班','synth_kid','父母','服藥','1234','記過'])assert.ok(t.observation.includes(part),part);
 const masked=maskSensitive(t.observation);assert.ok(masked.includes(MASK));for(const part of ['中山路','三年5班','synth_kid','父母','離婚','服藥','1234','記過'])assert.ok(!masked.includes(part),part);
 assert.deepEqual(sensitiveHits(masked),[]);
 for(const plain of ['上課專心，思路清晰，能提高一些效率','熱心服務，一路進步','期許持續保持'])assert.deepEqual(sensitiveHits(plain),[],plain);
});
test('手動改寫只影響本次交接檔，仍套用去識別化，本機觀察不變',()=>{
 const before=JSON.stringify(klass),h=createHandoff(klass,[],[klass],{}, {observations:{a:'合成甲最近上課較專心'}});
 assert.equal(h.data.targets[0].observation,'學生最近上課較專心');assert.equal(h.review[0].observation,'學生最近上課較專心');assert.ok(h.review[0].original.includes('中山路'));
 assert.equal(JSON.stringify(klass),before);assert.equal(h.mapping[0].snapshot,snapshot(me));
});
