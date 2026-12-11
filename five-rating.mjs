// Stable public dimension IDs. Persisted rule/DOM slots 1..5 retain their historical meaning.
export const RATING_SCHEMA=2;
export const DIMENSION_IDS=Object.freeze(['cleanliness','courtesy','service','integrity','selfRegulation']);
export const FIVE_DIMENSIONS=Object.freeze(['整潔習慣','禮節','班級服務','待人誠信','自律自重']);
export function fiveScores(scores){
 if(!Array.isArray(scores)||![5,6].includes(scores.length))throw Error('評分格式不符');
 const out=scores.length===6?scores.slice(1):scores.slice();
 if(!out.every(v=>v===null||Number.isInteger(v)&&v>=1&&v<=5))throw Error('評分等第不符');
 return out;
}
export const fiveComplete=s=>{try{return fiveScores(s).every(v=>v!==null);}catch{return false;}};
export const fiveAverage=s=>fiveComplete(s)?fiveScores(s).reduce((a,b)=>a+b,0)/FIVE_DIMENSIONS.length:null;
export function asFiveSlots(scores){return [null,...fiveScores(scores)];}
// Normalize any 5- or 6-length rating array (complete or not) so slot 0 is always the retired null.
// Partial five-element arrays would otherwise shift every dimension by one.
export function slotScores(scores){if(!Array.isArray(scores)||![5,6].includes(scores.length))return scores;try{return asFiveSlots(scores);}catch{return scores;}}
// Preserve retired ratings without allowing them into current arithmetic or generation.
export function migrateFiveRecord(r){
 const retired=r.scores.length===6?r.scores[0]:null;
 const changed=retired!==null&&retired!==undefined;
 const out={...r,scores:fiveScores(r.scores),legacyDailyScore:changed?retired:r.legacyDailyScore??null};
 if(changed&&r.comment){out.manualDraft=true;out.stale=true;out.semanticChecked=false;out.qualityChecked=false;}
 return out;
}
export function retireRecord(r){const out=migrateFiveRecord(r);Object.assign(r,out,{scores:[null,...out.scores]});return r;}
function migrateDatabase(db,slots){
 if(db.ratingSchema!==undefined&&![1,RATING_SCHEMA].includes(db.ratingSchema))throw Error('不支援的評分資料版本');
 const record=r=>{const out=migrateFiveRecord(r);return slots?Object.assign(r,out,{scores:[null,...out.scores]}):out;};
 const project=p=>({...p,students:p.students.map(record),...(p.trash?{trash:p.trash.map(record)}:{})});
 // History may have no ratings; keep such records verbatim. Never alter historical comment text.
 const history=(db.history||[]).map(h=>{if(!Array.isArray(h.scores)||![5,6].includes(h.scores.length))return h;try{return record(h);}catch{return {...h,ratingMigrationWarning:'歷史評分格式不符，保留原始資料但不計入評分配對'};}});
 const rules=(db.semanticRules||[]).map(rule=>rule?.dim===0?{...rule,dim:null,grades:[],legacyDimension:0,legacyGrades:rule.grades||[],...(rule.grades?.length?{enabled:false,migrationReviewRequired:true}:{})}:rule);
 return {...db,ratingSchema:RATING_SCHEMA,ratingDimensionIds:[...DIMENSION_IDS],projects:db.projects.map(project),history,
 ...(db.semanticRules?{semanticRules:rules}:{}),...(db.deletedProjects?{deletedProjects:db.deletedProjects.map(project)}:{})};
}
export const migrateFiveBackup=db=>migrateDatabase(db,false);
// UI and the older realization tables use stable slots. Slot zero is always null and never a dimension.
export function retireDailySlot(db){return Object.assign(db,migrateDatabase(db,true));}
