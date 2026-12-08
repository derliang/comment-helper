// Five public dimensions; legacy six-slot representation stays isolated at the adapter boundary.
export const FIVE_DIMENSIONS=Object.freeze(['整潔習慣','禮節','班級服務','待人誠信','自律自重']);
export function fiveScores(scores){
 if(!Array.isArray(scores)||![5,6].includes(scores.length))throw Error('評分格式不符');
 const out=scores.length===6?scores.slice(1):scores.slice();
 if(!out.every(v=>v===null||Number.isInteger(v)&&v>=1&&v<=5))throw Error('評分等第不符');
 return out;
}
export const fiveComplete=s=>{try{return fiveScores(s).every(v=>v!==null);}catch{return false;}};
export const fiveAverage=s=>fiveComplete(s)?fiveScores(s).reduce((a,b)=>a+b,0)/5:null;
// Retired score is deliberately null; never manufacture a sixth rating.
export function migrateFiveRecord(r){
 const scores=fiveScores(r.scores);
 return {...r,scores,legacyDailyScore:r.scores.length===6?r.scores[0]:r.legacyDailyScore??null};
}
export function migrateFiveBackup(db){
 const project=p=>({...p,students:p.students.map(migrateFiveRecord),...(p.trash?{trash:p.trash.map(migrateFiveRecord)}:{})});
 return {...db,ratingSchema:2,projects:db.projects.map(project),...(db.deletedProjects?{deletedProjects:db.deletedProjects.map(project)}:{})};
}

// Internal slot zero is retired, never counted or displayed. Preserve legacy value separately.
export function retireDailySlot(db){
 for(const p of [...db.projects,...(db.deletedProjects||[])])for(const r of [...p.students,...(p.trash||[])]){
  if(r.scores.length===6&&r.scores[0]!==null){r.legacyDailyScore=r.scores[0];r.scores[0]=null;if(r.comment){r.manualDraft=true;r.stale=true;r.semanticChecked=false;r.qualityChecked=false;}}
  else if(r.scores.length===5)r.scores=[null,...r.scores];
 }
 db.ratingSchema=2;return db;
}

export function asFiveSlots(scores){return [null,...fiveScores(scores)];}
export function retireRecord(r){if(r.scores.length===6&&r.scores[0]!==null)r.legacyDailyScore=r.scores[0];r.scores=asFiveSlots(r.scores);return r;}
