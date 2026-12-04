import test from 'node:test';import assert from 'node:assert/strict';import {VERSION,relatedHistory,redact,adaptiveProfile,matchHistoricalId} from '../advanced.mjs';import {draft,dims} from '../engine.mjs';
const scores=[5,4,5,4,5,3],example=draft(scores),r={id:'current',studentId:'000123',name:'測試甲',note:'測試甲常遲到，學號000123'};
test('version, stable identity and explicit linking',()=>{assert.equal(VERSION,'1.14.2');const h=[{name:'測試甲',seat:'01',comment:example},{studentId:'000123',seat:'02',comment:example}];assert.equal(relatedHistory(r,h).length,1);assert.equal(relatedHistory(r,matchHistoricalId(h,0,'０００１２３')).length,2);});

test('roster merge preserves confirmed data and blocks seat collisions',async()=>{const {mergeRoster}=await import('../advanced.mjs');const old=[{id:'1',seat:'01',studentId:'001',name:'測試甲',scores:[5,5,5,5,5,5],confirmed:true,comment:'鎖定文字'},{id:'2',seat:'02',studentId:'002',name:'測試乙',scores:[4,null,null,null,null,null]}];const incoming=[{id:'3',seat:'1',studentId:'003',name:'測試丙',scores:Array(6).fill(3)},{id:'4',seat:'2',studentId:'002',name:'測試乙',scores:Array(6).fill(5)}];const x=mergeRoster(old,incoming);assert.equal(x.conflicts,1);assert.equal(x.students.length,2);assert.equal(x.students[0].comment,'鎖定文字');assert.deepEqual(x.students[1].scores,[4,5,5,5,5,5]);});

test('style approval is versioned and preserves previous snapshots',async()=>{const {saveStyleVersion,approvedStyle}=await import('../advanced.mjs');let v=saveStyleVersion([],'希望、若能');v=saveStyleVersion(v,'期待、希望');assert.equal(v.length,2);assert.deepEqual(v[0].preferred,['希望','若能']);assert.equal(approvedStyle({preferred:['若能']},v).preferred[0],'期待');assert.throws(()=>saveStyleVersion(v,''));});
test('local synonym topic warning is advisory and requires multiple shared topics',async()=>{const {conceptOverlap,localHistoryWarnings}=await import('../advanced.mjs');assert.equal(conceptOverlap('養成守時習慣，待人有禮。','準時到校，尊重師長。').shared,2);assert.equal(localHistoryWarnings('養成守時習慣，待人有禮。',[{comment:'準時到校，尊重師長。'}]).length,1);assert.equal(localHistoryWarnings('養成守時習慣。',[{comment:'準時到校。'}]).length,0);});


test('backup validation rejects malformed scores and roster identity collisions',async()=>{const {validBackup,identityConflict,RUBRIC}=await import('../advanced.mjs');const r={id:'1',name:'甲',seat:'01',studentId:'001',scores:[null,4,5,4,5,3],note:'',comment:''};const b={version:1,projects:[{id:'p',name:'班級',students:[r]}],history:[]};assert.equal(validBackup(b),true);assert.equal(validBackup({...b,history:[{}]}),false);assert.equal(validBackup({...b,projects:[{...b.projects[0],students:[{...r,scores:[6,4,5,4,5,3]}]}]}),false);assert.equal(identityConflict([r],{name:'乙',seat:'1',studentId:'002'}),'本班已有相同座號');assert.equal(identityConflict([r],{name:'乙',seat:'2',studentId:'001'}),'本班已有相同學號');assert.equal(identityConflict([r],{name:'甲',seat:'01',studentId:'001'},'1'),'');assert.equal(RUBRIC.length,6);assert.ok(RUBRIC.every(row=>row.length===5));});

test('paraphrased past comments share core concepts',async()=>{const {conceptOverlap,localHistoryWarnings}=await import('../advanced.mjs');const a='待人誠懇有禮，熱心參與班級事務，若能培養守時習慣，日常表現將更臻成熟。',b='與人相處真誠且有禮貌，樂於投入班級服務，期待能更加重視時間管理，使生活表現更加穩定。';assert.ok(conceptOverlap(a,b).score>=.8);assert.equal(localHistoryWarnings(b,[{comment:a}]).length,1);});

test('class review reports exact duplicates and separates incomplete students',async()=>{const {classReview,historyMatches}=await import('../advanced.mjs');const a={id:'a',seat:'01',name:'甲',scores,comment:example,confirmed:true},b={id:'b',seat:'02',name:'乙',scores,comment:example},c={id:'c',seat:'03',name:'丙',scores:Array(6).fill(null),comment:''};const rows=classReview([a,b,c]);assert.ok(rows[0].hard.includes('完整評語重複'));assert.equal(rows[0].matches[0].scope,'同班');assert.equal(rows[2].complete,false);assert.equal(historyMatches(example,[{comment:example}])[0].textScore,1);});
test('backup validates recycled roster and prevents duplicate identity IDs',async()=>{const {validBackup}=await import('../advanced.mjs');const r={id:'a',seat:'01',name:'甲',scores,comment:'',note:''};const x={version:1,projects:[{id:'p',name:'班級',students:[r],trash:[]}],history:[]};assert.equal(validBackup(x),true);assert.equal(validBackup({...x,projects:[{...x.projects[0],trash:[r]}]}),false);assert.equal(validBackup({...x,projects:[{...x.projects[0],trash:[{}]}]}),false);});

test('teacher example selection prefers nearby ratings and excludes target student history',async()=>{const {selectStyleExamples,directionOverlap}=await import('../advanced.mjs');const r={id:'current',studentId:'001',scores:[5,5,4,5,5,4]};const h=[{studentId:'001',comment:'自己的舊評語',scores:r.scores},{studentId:'002',comment:'低分教師樣本',scores:[1,1,1,1,1,1]},{studentId:'003',comment:'相近教師樣本',scores:[5,4,4,5,5,4]}];const examples=selectStyleExamples(r,h);assert.equal(examples[0],'相近教師樣本');assert.ok(!examples.includes('自己的舊評語'));const result=directionOverlap('能維持守時習慣，待人有禮。','待人有禮，若能養成守時習慣，表現將更穩定。');assert.equal(result.changed,1);assert.ok(result.aligned>=1);});

test('backup rejects cross-project record ID collisions',async()=>{const {validBackup}=await import('../advanced.mjs');const r={id:'a',seat:'01',name:'甲',scores,comment:'',note:''};const x={version:1,projects:[{id:'p',name:'班級',students:[r]},{id:'q',name:'另班',students:[{...r}]}],history:[]};assert.equal(validBackup(x),false);assert.equal(validBackup({...x,projects:[x.projects[0],{...x.projects[1],students:[{...r,id:'b'}]}]}),true);});
test('legacy backups carrying an AI endpoint are still accepted (the field is ignored, not a reason to reject)',async()=>{
 const {validBackup}=await import('../advanced.mjs');
 const base={version:1,projects:[{id:'p1',name:'班級',students:[],open:null}],history:[],instant:true};
 assert.equal(validBackup({...base,endpoint:''}),true);
 for(const endpoint of ['http://192.168.1.5:8787/generate','https://example.org/generate','ftp://nope','not a url',42])
  assert.equal(validBackup({...base,endpoint}),true,'endpoint '+endpoint+' must not make a backup invalid');
 assert.equal(validBackup({...base,projects:'broken',endpoint:'https://example.org'}),false); // real damage is still rejected
});

test('#62 backup validates deletedProjects like active classes and stays compatible when absent',async()=>{
 const {validBackup}=await import('../advanced.mjs');
 const r=id=>({id,seat:'01',name:'合成甲',scores:Array(6).fill(null),comment:'',note:''});
 const base={version:1,projects:[{id:'p',name:'合成班',students:[r('a')]}],history:[]};
 const gone={id:'q',name:'合成舊班',students:[r('b')],trash:[r('c')],deletedAt:'2026-12-01T00:00:00.000Z'};
 assert.equal(validBackup(base),true);
 assert.equal(validBackup({...base,deletedProjects:[]}),true);
 assert.equal(validBackup({...base,deletedProjects:[gone]}),true);
 const bad={
  object:{},nil:null,text:'x',nullItem:[null],noDate:[{...gone,deletedAt:undefined}],badDate:[{...gone,deletedAt:'不是日期'}],
  noName:[{...gone,name:1}],noStudents:[{...gone,students:undefined}],badStudent:[{...gone,students:[{}]}],badTrash:[{...gone,trash:{}}],
  badVersions:[{...gone,students:[{...r('b'),commentVersions:{}}]}],sameClassId:[{...gone,id:'p'}],twice:[gone,gone],
  sameStudentId:[{...gone,students:[r('a')]}],
 };
 for(const [label,deletedProjects] of Object.entries(bad))assert.equal(validBackup({...base,deletedProjects}),false,label);
});
