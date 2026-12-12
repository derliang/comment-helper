import test from 'node:test';
import assert from 'node:assert/strict';
import {VERSION,dataFingerprint,backupDue,backupPayload,stripBackupFields,backupSummary,backupStamp,taipeiDateTime,validBackup,backupProblem} from '../advanced.mjs';

const DAY=864e5, NOW=Date.parse('2026-12-12T04:00:00Z');
const ago=d=>new Date(NOW-d*DAY).toISOString();
const student=(id,seat)=>({id,seat,name:'合成'+seat,scores:[null,4,4,4,4,4],note:'',comment:'',confirmed:false,legacy:{}});
const data=()=>({version:1,projects:[{id:'p',name:'合成班',students:[student('a','1'),student('b','2')],open:'a'}],history:[],active:'p'});

test('fingerprint ignores selection, UI switches and default fields but sees real edits',()=>{
 const a=data(),base=dataFingerprint(a),b=data();
 b.active='x';b.projects[0].open='b';b.instant=false;b.endpoint='';b.feedback=[];b.projects[0].students[0].manualDraft=false;b.projects[0].students[0].pending=true;
 assert.equal(dataFingerprint(b),base);
 b.projects[0].students[0].scores[1]=3;assert.notEqual(dataFingerprint(b),base);
 const c=data();c.projects[0].students[0].note='新的觀察';assert.notEqual(dataFingerprint(c),base);
});

test('reminder: 7 days and changed since the last backup, red from 30 days',()=>{
 const db=data(),same={lastBackupAt:ago(45),lastBackupHash:dataFingerprint(db)},changed=days=>({lastBackupAt:ago(days),lastBackupHash:'old'});
 assert.equal(backupDue(same,db,NOW),null,'unchanged data is never due');
 assert.equal(backupDue(changed(6.9),db,NOW),null);
 assert.deepEqual(backupDue(changed(7),db,NOW),{never:false,days:7,overdue:false});
 assert.equal(backupDue(changed(29.9),db,NOW).overdue,false);
 assert.deepEqual(backupDue(changed(30),db,NOW),{never:false,days:30,overdue:true});
});

test('reminder before the first backup: data at least one day old with at least one student',()=>{
 const db=data();
 assert.equal(backupDue({},db,NOW),null);
 assert.equal(backupDue({firstDataAt:ago(0.9)},db,NOW),null);
 assert.deepEqual(backupDue({firstDataAt:ago(1)},db,NOW),{never:true,days:1,overdue:false});
 assert.equal(backupDue({firstDataAt:ago(31)},db,NOW).overdue,true);
 assert.equal(backupDue({firstDataAt:ago(9)},{...db,projects:[{id:'p',name:'班',students:[]}]},NOW),null);
});

test('backup file carries exportedAt and appVersion, restore drops them, old files stay valid',()=>{
 const db=data(),file=JSON.parse(JSON.stringify(backupPayload(db,new Date(NOW))));
 assert.equal(file.version,1);assert.equal(file.exportedAt,new Date(NOW).toISOString());assert.equal(file.appVersion,VERSION);
 assert.equal(backupProblem(file),'');assert.equal(validBackup(db),true);
 assert.deepEqual(stripBackupFields(file),JSON.parse(JSON.stringify(db)));
 assert.equal(dataFingerprint(file),dataFingerprint(db));
 assert.deepEqual(backupSummary(file),{classes:1,students:2,exportedAt:file.exportedAt});
 assert.equal(backupSummary(db).exportedAt,null);assert.equal(backupSummary({...db,exportedAt:'亂碼'}).exportedAt,null);
});

test('file names carry Taipei date and time',()=>{
 assert.equal(taipeiDateTime('2026-12-11T16:05:00Z'),'2026-12-12 00:05');
 assert.equal(backupStamp('2026-12-11T07:32:00Z'),'20261211-1532');
});
