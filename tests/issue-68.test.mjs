import test from 'node:test';
import assert from 'node:assert/strict';
import {fiveScores,migrateFiveRecord,migrateFiveBackup,retireDailySlot,DIMENSION_IDS} from '../five-rating.mjs';
import {average,complete,draft,analyzeObservation,validate} from '../engine.mjs';
import {planComment,semesterPlan,deepGenerate} from '../deep-nlg.mjs';
import {portraitGenerate} from '../portrait-nlg.mjs';
import {selectStyleExamples,validBackup,mergeRoster} from '../advanced.mjs';
import {parseSheet,parseReportTables,historyEntries,mergeSheets,mergeHistory} from '../importers.mjs';
test('#68 full 3125 profiles: actual generated text, audit and every arithmetic entry use five ratings',()=>{
 const modes={};
 for(let n=0;n<3125;n++){
  let k=n;const s=Array.from({length:5},()=>{const v=k%5+1;k=Math.floor(k/5);return v;});
  const a=portraitGenerate(s);assert.ok(a.comment,JSON.stringify(s));assert.deepEqual(validate(a.comment),[]);
  assert.equal(a.quality.audit.passed,true);assert.equal(a.quality.audit.semanticPassed,true);
  assert.ok(a.chosenStrengths.every(e=>e.source!=='等第'||!['','日常生活表現'].includes(e.dimension)));
  for(const retired of [1,5,null]){
   const legacy=[retired,...s];assert.equal(average(legacy),s.reduce((a,b)=>a+b,0)/5);assert.equal(complete(legacy),true);
   assert.deepEqual(planComment(legacy),planComment(s));assert.equal(portraitGenerate(legacy).comment,a.comment);
  }
  modes[a.portraitEngine.mode]=(modes[a.portraitEngine.mode]||0)+1;
 }
 console.log('3125 actual profiles and 9375 legacy-equivalence generations:',modes);
});
test('#68 old public generation entry points also ignore retired score',()=>{
 const s=[4,3,5,2,4];for(const generate of [draft,deepGenerate]){
  const a=generate(s,'經常遲到');assert.deepEqual(generate([1,...s],'經常遲到'),a);assert.deepEqual(generate([5,...s],'經常遲到'),a);
 }
 assert.deepEqual(analyzeObservation('主動整理環境',[1,...s]),analyzeObservation('主動整理環境',s));
 assert.deepEqual(semesterPlan([1,...s]),semesterPlan(s));
 for(let i=0;i<5;i++){const missing=[...s];missing[i]=null;assert.equal(complete(missing),false);assert.equal(average(missing),null);assert.equal(portraitGenerate(missing).comment,'');}
});
test('#68 pure and UI migrations are idempotent across live, trash, deleted classes and history',()=>{
 const row={id:'a',name:'合成甲',seat:'01',scores:[2,5,4,3,2,1],note:'',comment:'人工原稿',manualDraft:true,commentVersions:[{comment:'舊稿',at:'2026-12-09'}]};
 const db={version:1,projects:[{id:'p',name:'班級',students:[row],trash:[{...row,id:'b'}]}],deletedProjects:[{id:'q',name:'回收班',students:[{...row,id:'c'}]}],history:[{...row,id:'h'}],semanticRules:[{dim:0,grades:[2],phrase:'事前備妥用品'}]};
 const copy=structuredClone(db),a=migrateFiveBackup(db);assert.deepEqual(db,copy);assert.deepEqual(migrateFiveBackup(a),a);
 assert.equal(a.projects[0].students[0].legacyDailyScore,2);assert.equal(migrateFiveRecord({...row,scores:[null,5,4,3,2,1],legacyDailyScore:2}).legacyDailyScore,2);
 const ui=retireDailySlot(db);const once=structuredClone(ui);retireDailySlot(ui);assert.deepEqual(ui,once);
 for(const rec of [...ui.projects[0].students,...ui.projects[0].trash,...ui.deletedProjects[0].students,...ui.history]){assert.deepEqual(rec.scores,[null,5,4,3,2,1]);assert.equal(rec.legacyDailyScore,2);assert.equal(rec.comment,'人工原稿');assert.equal(rec.manualDraft,true);assert.equal(rec.stale,true);}
 assert.equal(ui.semanticRules[0].dim,null);assert.deepEqual(ui.semanticRules[0].grades,[]);assert.deepEqual(ui.ratingDimensionIds,DIMENSION_IDS);
});
test('#68 historical style distance aligns five arrays and six-slot arrays, excludes retired rating',()=>{
 const r={id:'r',scores:[5,1,1,1,1]};
 const h=[{id:'far',comment:'相反評分',scores:[5,1,5,5,5,5]},{id:'near',comment:'相符評分',scores:[1,5,1,1,1,1]}];
 assert.deepEqual(selectStyleExamples(r,h),['相符評分','相反評分']);
 assert.deepEqual(selectStyleExamples({...r,scores:[5,...r.scores]},h),['相符評分','相反評分']);
});
test('#68 five-column and legacy six-column imports align scores by names and preserve archival values',()=>{
 const headers=['座號','姓名','日常生活表現','整潔習慣','禮節','班級服務','待人誠信','自律自重','評語'];
 const [r]=parseSheet([headers,['01','合成甲',2,5,4,3,2,1,'人工原稿']]);
 assert.deepEqual(r.scores,[null,5,4,3,2,1]);assert.equal(r.legacyDailyScore,2);assert.equal(r.stale,true);
 assert.equal(historyEntries([r])[0].legacyDailyScore,2);
 const [five]=parseSheet([headers.filter(h=>h!=='日常生活表現'),['01','合成甲',5,4,3,2,1,'人工原稿']]);assert.deepEqual(five.scores,r.scores);
 const rows=[['','','','評量'],['','','','整潔習慣'],['01','','合成甲','整潔習慣：5'],['','','','禮節：4'],['','','','班級服務：3'],['','','','待人誠信：2'],['','','','自律自重：1']];
 assert.deepEqual(parseReportTables([rows])[0].scores,r.scores);
});
test('#68 schema validation rejects future schemas and malformed recycled classes before migration',()=>{
 const d={version:1,projects:[{id:'p',name:'班',students:[]}],history:[]};assert.equal(validBackup(d),true);assert.equal(validBackup({...d,ratingSchema:99}),false);assert.equal(validBackup({...d,deletedProjects:[{id:'q',name:'回收',students:{}}]}),false);
});

test('#68 accepted legacy history with malformed scores cannot interrupt application startup or restore',()=>{
 const history={comment:'舊評語',scores:[2,5,4,3,'2',1]};
 const db={version:1,projects:[{id:'p',name:'班',students:[]}],history:[history]};
 assert.equal(validBackup(db),true);retireDailySlot(db);assert.deepEqual(db.history[0].scores,history.scores);assert.ok(db.history[0].ratingMigrationWarning);
 const once=structuredClone(db);retireDailySlot(db);assert.deepEqual(db,once);
 assert.deepEqual(selectStyleExamples({id:'r',scores:[5,4,3,2,1]},db.history),['舊評語']);
});
test('#68 adopting legacy comments through roster merge, multiple sheets and Word consistently requires review',()=>{
 const headers=['座號','姓名','日常生活表現','整潔習慣','禮節','班級服務','待人誠信','自律自重','評語'];
 const [incoming]=parseSheet([headers,['01','合成甲',2,5,4,3,2,1,'人工原稿']]);
 const blank={id:'a',seat:'01',name:'合成甲',scores:Array(6).fill(null),comment:'',note:''};
 const merged=mergeRoster([blank],[incoming]).students[0];
 const [multi]=mergeSheets([[headers.slice(0,-1),['01','合成甲',2,5,4,3,2,1]],[['座號','姓名','日常生活表現','評語'],['01','合成甲',2,'人工原稿']]]);
 const [word]=parseReportTables([[['','','','日常生活表現'],['','','','評量'],['01','','合成甲','日常生活表現：2','','','','人工原稿']]]);
 for(const row of [merged,multi,word]){assert.equal(row.legacyDailyScore,2);assert.equal(row.comment,'人工原稿');assert.equal(row.stale,true);assert.equal(row.manualDraft,true);}
 const old=historyEntries([incoming],'sample');old[0].legacyDailyScore=null;const combined=mergeHistory(old,historyEntries([incoming],'sample'));assert.equal(combined.length,1);assert.equal(combined[0].legacyDailyScore,2);
});

test('#68 retired grade-restricted custom rules must not silently broaden their applicability',()=>{
 const rule={topic:'用品收納',keywords:['擺放水壺'],kind:'goal',dim:0,grades:[1],phrase:'養成收納用品的習慣',enabled:true};
 const a=analyzeObservation('擺放水壺',[null,4,4,4,4,4],[rule,null]);assert.deepEqual(a.goals,[]);assert.deepEqual(a.unknown,['擺放水壺']);
 const db={projects:[{students:[]}],history:[],semanticRules:[rule]};retireDailySlot(db);assert.equal(db.semanticRules[0].enabled,false);assert.equal(db.semanticRules[0].migrationReviewRequired,true);assert.deepEqual(db.semanticRules[0].legacyGrades,[1]);
 const unrestricted={...rule,grades:[]};assert.deepEqual(analyzeObservation('擺放水壺',[null,4,4,4,4,4],[unrestricted]).goals,[rule.phrase]);
});

test('#68 malformed historical score arrays cannot become shifted valid ratings on reimport',()=>{
 const old={source:'sample',seat:'01',name:'合成甲',comment:'原稿',scores:[2,5,4,3,'2',1]};
 const next={...old,scores:[5,4,3,2,1]};const [merged]=mergeHistory([old],[next]);
 assert.deepEqual(merged.scores,[null,5,4,3,2,1]);assert.deepEqual(merged.legacyUnmappedScores,old.scores);
});

test('#68 archival-score-only sheets cannot invalidate a current five-axis comment',()=>{
 const current=[['座號','姓名','整潔習慣','禮節','班級服務','待人誠信','自律自重','評語'],['01','合成甲',5,4,3,2,1,'五向度人工原稿']];
 const archive=[['座號','姓名','日常生活表現'],['01','合成甲',2]];
 for(const sheets of [[current,archive],[archive,current]]){
  const [r]=mergeSheets(sheets);assert.equal(r.comment,'五向度人工原稿');assert.equal(r.legacyDailyScore,2);assert.ok(!r.stale);assert.ok(!r.manualDraft);
 }
 const old={source:'sample',seat:'01',name:'合成甲',comment:'舊稿',scores:[5,4,'3',2,1],ratingMigrationWarning:'歷史評分格式不符'};
 const [r]=mergeHistory([old],[{...old,scores:[null,5,4,3,2,1]}]);assert.deepEqual(r.scores,old.scores);
});
