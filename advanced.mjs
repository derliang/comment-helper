import {dims,complete,length,similarity,validate ,validSemanticRule} from './engine.mjs';
import {fiveScores,retireRecord} from './five-rating.mjs';
export const VERSION='1.20.0';
export const seatCompare=(a,b)=>{const x=Number(a.seat),y=Number(b.seat);return Number.isNaN(x)||Number.isNaN(y)?String(a.seat).localeCompare(String(b.seat),'zh-Hant',{numeric:true}):x-y;};
export const identity=v=>String(v??'').normalize('NFKC').replace(/\s+/g,'');
export const sameStudent=(a,b)=>Boolean(identity(a.studentId)&&identity(a.studentId).toUpperCase()===identity(b.studentId).toUpperCase());
// v1.11.1 移除了保護鎖定，但舊資料／舊備份可能仍帶 confirmed:true（已無解除入口，#63）。載入與還原時一次轉掉：
// 解除鎖定；原評語視為手動稿（改分數不自動蓋掉）；confirmedText 讓「沒再改過的原確認評語」繼續作為歷史參考。
export function releaseProtection(db){for(const p of [...db.projects,...(db.deletedProjects||[])])for(const r of [...(p.students||[]),...(p.trash||[])]){if(r.confirmed&&r.comment){r.confirmedText=r.comment;r.manualDraft=true;}r.confirmed=false;}return db;}
const approved=x=>Boolean(x.confirmed||(x.confirmedText&&x.confirmedText===x.comment));
export function relatedHistory(r,history,projects=[]){return [...history,...projects.flatMap(p=>p.students.filter(x=>x.id!==r.id&&x.comment&&approved(x)).map(x=>({...x,source:p.name})))].filter(h=>sameStudent(r,h)&&h.comment);}
export function redact(text,people=[]){return redactor(people)(text);}
// 名字清單每份交接檔只建一次（#142）。
export function redactor(people=[]){const names=new Set();for(const p of people){const n=String(p.name??'').trim();if(n.length>=2){names.add(n);const given=n.slice(COMPOUND_SURNAME.test(n)&&n.length>=4?2:1);if(n.length>=3&&given.length>=2)names.add(given);}const id=identity(p.studentId);if(id.length>=3)names.add(id);}const list=[...names].sort((a,b)=>b.length-a.length);return text=>{let s=String(text??'');for(const n of list)s=s.split(n).join('學生');return s.replace(/[\w.+-]+@[\w.-]+\.[A-Za-z]{2,}/g,'[電子郵件]').replace(/[0-9０-９]{2,4}(?:[-－ ][0-9０-９]{3,4}){2,}/g,'[數字]').replace(/[0-9０-９]{5,}/g,'[數字]');};}
// 複姓：去姓後的名字才不會只少一個字（#125）。
const COMPOUND_SURNAME=/^(?:歐陽|司馬|諸葛|上官|東方|皇甫|公孫|夏侯|慕容|端木|長孫|令狐|宇文|尉遲|軒轅|張簡|范姜|張廖|周黃|江謝|陳林|簡張|廖張)/;
export function adaptiveProfile(base,feedback=[]){const edits=feedback.filter(x=>x.raw&&x.final&&x.raw!==x.final);const words=base.preferred||[];const preferred=[...words].sort((a,b)=>{const delta=w=>edits.reduce((n,e)=>n+(e.final.includes(w)?1:0)-(e.raw.includes(w)?1:0),0);return delta(b)-delta(a);});return {...base,preferred,edits:edits.length};}
export function matchHistoricalId(history,index,value){const id=identity(value);if(!history[index])throw Error('找不到歷史紀錄');if(id&&!/^[\p{L}\p{N}][\p{L}\p{N}._-]{0,30}$/u.test(id))throw Error('學號格式不符');return history.map((h,i)=>i===index?{...h,studentId:id}:h);}

// Stable IDs take precedence. A seat collision with another ID is a conflict, not a merge.
export function mergeRoster(existing,incoming){const students=existing.map(r=>retireRecord({...r,scores:[...r.scores],legacy:{...r.legacy}}));let added=0,updated=0,conflicts=0;const conflictDetails=[];for(const source of incoming){const r=retireRecord({...source,scores:[...source.scores]});const seat=identity(r.seat).replace(/^0+(?=\d)/,''),sameSeat=students.find(x=>identity(x.seat).replace(/^0+(?=\d)/,'')===seat);const sameId=students.find(x=>sameStudent(x,r));const old=sameId||sameSeat;if(!old){students.push(r);added++;continue;}if(identity(old.name)!==identity(r.name)||(old.studentId&&r.studentId&&!sameStudent(old,r))||(sameId&&sameSeat&&sameId!==sameSeat)){conflicts++;conflictDetails.push(`${r.seat} ${r.name}（與既有 ${old.seat} ${old.name} 衝突，將略過）`);continue;}old.studentId||=r.studentId;old.legacyDailyScore??=r.legacyDailyScore;old.scores=old.scores.map((v,i)=>v??r.scores[i]);old.note||=r.note;if(!old.comment&&r.comment){old.comment=r.comment;if(r.opener)old.opener=r.opener;if(r.stale){old.stale=true;old.manualDraft=true;old.semanticChecked=false;old.qualityChecked=false;}}old.legacy={...r.legacy,...old.legacy};updated++;}students.sort(seatCompare);return {students,added,updated,conflicts,conflictDetails};}

/** Transparent synonym-based local signals. Advisory only, not an embedding model. */
const concepts=[
 ['punctuality',/守時|準時|遲到|時間安排|安排時間|時間管理|重視時間/],
 ['cleanliness',/整潔|打掃|整理環境|環境清潔|整理習慣/],
 ['courtesy',/有禮|禮貌|應對得宜|應對方式|尊重師長/],
 ['service',/班級事務|班級服務|服務班級|公務|團體事務|服務團體/],
 ['integrity',/誠懇|誠信|言行一致|誠實|守信|真誠/],
 ['selfregulation',/自律|自我管理|生活常規|團體規範|團體規則/],
 ['peer',/同學|同儕|人我|相處和睦|人際互動/],
 ['study',/複習|讀書方法|學習方法|增加練習|學習實力/],
 ['attention',/專注|分心|注意力/],
 ['confidence',/自信|勇於表達|主動表達/],
 ['responsibility',/盡責|負責|份內|責任感/],['listening',/傾聽|聽取意見|堅持己見|他人感受/],['persistence',/持續嘗試|遇到困難|挫折|不輕言放棄/],['leadership',/領導|帶領團隊|帶動團體氣氛/],['planning',/規劃時間|工作規劃|拖延/]
];
const conceptSet=s=>new Set(concepts.filter(([,re])=>re.test(s)).map(([k])=>k));
export function conceptOverlap(a,b){const x=conceptSet(a),y=conceptSet(b);let n=0;for(const k of x)if(y.has(k))n++;return {shared:n,score:x.size+y.size?2*n/(x.size+y.size):0};}
export function localHistoryWarnings(comment,prior=[]){if(!comment)return [];const matches=prior.filter(h=>{const m=conceptOverlap(comment,h.comment||'');return m.shared>=2&&m.score>=.8&&directionOverlap(comment,h.comment||'').changed===0;});return matches.length?['與同學號過往評語有相近的觀察主題（'+matches.length+' 則），請核對是否仍符合本學期實況。']:[];}
export function approvedStyle(profile,versions=[]){const last=versions.at(-1);return last?{...profile,preferred:[...new Set([...last.preferred,...profile.preferred])],approvedVersion:last.version}:profile;}
export function saveStyleVersion(versions,preferred){const words=[...new Set(String(preferred).split(/[、，,\n]+/).map(s=>s.trim()).filter(Boolean))];if(!words.length||words.length>40||words.some(w=>length(w)>16))throw Error('請輸入 1～40 個偏好詞語，每個不超過 16 字');return [...versions,{version:(versions.at(-1)?.version||0)+1,preferred:words,createdAt:new Date().toISOString()}];}

// 以穩定向度代號為鍵（five-rating.mjs DIMENSION_IDS），每列依 5→1（#84 S2）。
export const RUBRIC={
 cleanliness:["主動維護環境，負責區域一塵不染，是整潔的模範。","始終維持個人座位整潔，能按時且確實完成打掃工作。","能完成份內打掃工作，個人區域大致整潔，無重大疏失。","需提醒才能完成打掃，個人區域偶爾凌亂，有待改善。","環境維持極差，經常被記點，需大量督促。"],
 courtesy:["舉止優雅，應對進退得宜，言談間展現極佳的尊重與修養。","尊重師長，與同學互動有禮，能始終遵守基本社交規範。","能遵守校園禮儀，對師長與同學保持基本禮貌。","偶爾因疏忽或情緒影響，禮節方面有失當之處。","經常對師長或同學失禮，無視基本校園規範。"],
 service:["積極爭取服務機會，樂於奉獻，是班級服務的領導者與熱心人。","擔任公職盡責，能主動分擔事務，對班級事務表現熱心。","能確實履行被分配到的班級工作，不推卸責任。","對班級公務略顯冷漠，需提醒才能完成或參與服務。","逃避服務工作，對班級事務漠不關心。"],
 integrity:["言行一致，高度誠實正直，無論有無監督皆能維持道德標準。","始終誠懇待人，能遵守承諾，是值得師長與同學信賴的人。","大致上誠實，不作弊，但在壓力下偶爾會試圖隱瞞小錯。","偶爾說謊或未能兌現承諾，信譽有待加強。","經常性有不誠實的行為，嚴重影響人際信任。"],
 selfRegulation:["自我管理極佳，無須提醒即能恪守所有校規，是其他同學的榜樣。","能主動遵守校規，按時完成作業，展現良好的自我約束力。","能遵守大部分校規，遲交作業或違規情況偶爾發生。","違規行為（如服儀、遲到）較頻繁，需師長介入糾正。","嚴重違反校規，自律意識薄弱，需要強力介入輔導。"]
};

export function validBackup(x){const str=v=>typeof v==='string',arr=Array.isArray;if(!x||x.version!==1||(x.ratingSchema!==undefined&&![1,2].includes(x.ratingSchema))||!arr(x.projects)||!x.projects.length||!arr(x.history)||!x.projects.every(p=>p&&str(p.id)&&str(p.name)&&arr(p.students)&&p.students.every(r=>r&&str(r.id)&&str(r.name)&&str(r.seat)&&str(r.comment)&&str(r.note)&&arr(r.scores)&&[5,6].includes(r.scores.length)&&r.scores.every(v=>v===null||(Number.isInteger(v)&&v>=1&&v<=5)))))return false;if(new Set(x.projects.map(p=>p.id)).size!==x.projects.length)return false;if(!x.projects.every(p=>new Set(p.students.map(r=>r.id)).size===p.students.length))return false;if(!x.projects.every(p=>p.trash===undefined||(arr(p.trash)&&p.trash.every(r=>r&&str(r.id)&&str(r.name)&&str(r.seat)&&str(r.comment)&&str(r.note)&&arr(r.scores)&&[5,6].includes(r.scores.length)&&r.scores.every(v=>v===null||(Number.isInteger(v)&&v>=1&&v<=5)))&&new Set([...p.students,...p.trash].map(r=>r.id)).size===p.students.length+p.trash.length)))return false;const allIds=x.projects.flatMap(p=>[...p.students,...(p.trash||[])].map(r=>r.id));if(new Set(allIds).size!==allIds.length)return false;if(!x.history.every(h=>h&&str(h.comment)))return false;if(x.feedback!==undefined&&(!arr(x.feedback)||!x.feedback.every(f=>f&&str(f.raw)&&str(f.final))))return false;if(x.styleVersions!==undefined&&(!arr(x.styleVersions)||!x.styleVersions.every(v=>v&&Number.isInteger(v.version)&&str(v.createdAt)&&arr(v.preferred)&&v.preferred.every(str))))return false;if(x.semanticRules!==undefined&&(!arr(x.semanticRules)||!x.semanticRules.every(validSemanticRule)))return false;if(!x.projects.every(p=>[...p.students,...(p.trash||[])].every(r=>r.commentVersions===undefined||arr(r.commentVersions)&&r.commentVersions.every(v=>v&&str(v.comment)&&str(v.at)))))return false;if(x.handoffBatches!==undefined&&(!arr(x.handoffBatches)||new Set(x.handoffBatches.map(b=>b?.id)).size!==x.handoffBatches.length||!x.handoffBatches.every(b=>b&&str(b.id)&&str(b.projectId)&&str(b.at)&&['generate','polish','review','rewrite'].includes(b.task)&&arr(b.mapping)&&new Set(b.mapping.map(m=>m?.code)).size===b.mapping.length&&b.mapping.every(m=>m&&str(m.code)&&str(m.id)&&str(m.seat)&&str(m.name)&&str(m.snapshot)))))return false;if(x.deletedProjects!==undefined){if(!arr(x.deletedProjects))return false;if(x.deletedProjects.length){if(!x.deletedProjects.every(d=>d&&(d.deletedAt===undefined||str(d.deletedAt)&&Number.isFinite(Date.parse(d.deletedAt)))))return false;if(!validBackup({...x,projects:x.deletedProjects,deletedProjects:undefined}))return false;const liveIds=new Set(x.projects.map(p=>p.id));if(x.deletedProjects.some(d=>liveIds.has(d.id)))return false;const stuIds=[...x.projects,...x.deletedProjects].flatMap(p=>[...p.students,...(p.trash||[])].map(r=>r.id));if(new Set(stuIds).size!==stuIds.length)return false;}}return true;}
export function identityConflict(students,candidate,ignoreId){const seat=identity(candidate.seat).replace(/^0+(?=\d)/,'');if(!/^\d+$/.test(seat)||Number(seat)<1||!identity(candidate.name))return '請輸入正確座號及姓名';if(candidate.studentId&&!/^[\p{L}\p{N}][\p{L}\p{N}._-]{0,30}$/u.test(identity(candidate.studentId)))return '學號格式不符';if(students.some(r=>r.id!==ignoreId&&identity(r.seat).replace(/^0+(?=\d)/,'')===seat))return '本班已有相同座號';if(candidate.studentId&&students.some(r=>r.id!==ignoreId&&sameStudent(r,candidate)))return '本班已有相同學號';return '';}

/** Explainable local comparison, not an embedding or general semantic model. */
export function historyMatches(comment,records=[],limit=5){
 if(!comment)return [];
 return records.filter(h=>typeof h.comment==='string'&&h.comment.trim()).map(h=>{
  const textScore=similarity(comment,h.comment),m=conceptOverlap(comment,h.comment);
  const directions=directionOverlap(comment,h.comment),topicScore=m.shared>=2?m.score:0;
  return {...h,textScore,topicScore,shared:m.shared,directions,score:Math.max(textScore,topicScore*.85*(directions.changed?.75:1))};
 }).filter(h=>h.textScore>.55||h.topicScore>=.7).sort((a,b)=>b.score-a.score).slice(0,limit);
}
export function classReview(students,history=[],projects=[]){
 return students.map(r=>{
  const peers=students.filter(x=>x.id!==r.id&&x.comment);
  const prior=relatedHistory(r,history,projects);
  const all=[...history.map(h=>h.comment),...projects.flatMap(p=>p.students.filter(x=>x.id!==r.id&&x.comment).map(x=>x.comment)),...peers.map(x=>x.comment)].filter(Boolean);
  const hard=r.comment?validate(r.comment,all):[];
  const matches=historyMatches(r.comment,[...prior.map(h=>({...h,scope:'歷史'})),...peers.map(h=>({...h,scope:'同班'}))]);
  return {id:r.id,seat:r.seat,name:r.name,complete:complete(r.scores),stale:!!r.stale,pending:!!r.pending,generationError:r.generationError||'',hasComment:!!r.comment,hard,advisory:[...new Set([...(r.aiWarnings||[]),...localHistoryWarnings(r.comment,prior)])],matches};
 });
}

/** Select actual teacher examples near the current rating profile, excluding the target identity. */
export function selectStyleExamples(r,history=[],projects=[],fallback=[],limit=8){
 const candidates=[...history,...projects.flatMap(p=>p.students.filter(x=>approved(x)&&(!x.aiOriginal||x.aiOriginal!==x.comment)))].filter(h=>h.comment&&h.id!==r.id&&!sameStudent(r,h));
 const scored=candidates.map(h=>{
  let pairs=[];try{const target=fiveScores(r.scores),prior=fiveScores(h.scores);pairs=target.map((v,i)=>[v,prior[i]]).filter(([a,b])=>a!==null&&b!==null);}catch{/* Historical comments without ratings remain available with zero rating weight. */}
  const distance=pairs.length?pairs.reduce((n,[a,b])=>n+Math.abs(a-b),0)/pairs.length:4;
  return {comment:h.comment,rank:pairs.length/5*(1-distance/4)};
 }).sort((a,b)=>b.rank-a.rank);
 const own=new Set(relatedHistory(r,history,projects).map(h=>h.comment));return [...new Set([...scored.map(x=>x.comment),...fallback])].filter(c=>!own.has(c)).slice(0,limit);
}
/** Distinguish observed strengths from future expectations; uncertain wording stays neutral. */
export function conceptDirections(s){
 const result=new Map(),clauses=String(s||'').split(/[，,。；;！？]/).filter(Boolean);
 let expectation=false;
 for(const clause of clauses){
  if(/若能|若可|期許|期待|希望|建議|宜|仍需|有待|可再/.test(clause))expectation=true;
  const direction=expectation?'goal':/能|具備|善於|熱心|樂於|主動|有禮|誠懇|真誠|穩定|良好|優良|進步|準時|守時|認真|盡責/.test(clause)?'strength':'neutral';
  for(const k of conceptSet(clause)){if(!result.has(k))result.set(k,new Set());result.get(k).add(direction);}
 }
 return result;
}
export function directionOverlap(a,b){
 const x=conceptDirections(a),y=conceptDirections(b);let shared=0,aligned=0,changed=0;
 for(const [k,ds] of x){const other=y.get(k);if(!other)continue;shared++;const strong=ds.has('strength')&&other.has('strength'),goal=ds.has('goal')&&other.has('goal');if(strong||goal)aligned++;else if((ds.has('strength')&&other.has('goal'))||(ds.has('goal')&&other.has('strength')))changed++;}
 return {shared,aligned,changed};
}

export function newId(){const c=globalThis.crypto;if(typeof c?.randomUUID==='function')return c.randomUUID();if(typeof c?.getRandomValues!=='function')throw Error('此瀏覽器不支援安全識別碼，請使用新版瀏覽器');const b=c.getRandomValues(new Uint8Array(16));b[6]=(b[6]&15)|64;b[8]=(b[8]&63)|128;const h=Array.from(b,v=>v.toString(16).padStart(2,'0')).join('');return [h.slice(0,8),h.slice(8,12),h.slice(12,16),h.slice(16,20),h.slice(20)].join('-');}
// 還原備份前的檢查，回傳繁中原因（空字串＝可以還原），讓老師知道哪裡錯（#73 G8）。
// 同班重複座號只在「還原」擋，不放進 validBackup：validBackup 也用在開站讀取本機資料，舊資料若已有重複座號不能因此被當成損毀。
export function backupProblem(x){
 const str=v=>typeof v==='string',arr=Array.isArray,seatOf=v=>identity(v).replace(/^0+(?=\d)/,'');
 if(!x||typeof x!=='object'||arr(x))return '檔案內容不是評語小幫手的備份';
 if(typeof x.version==='number'&&x.version>1)return '此備份來自較新的版本（格式 '+x.version+'），請更新網頁（重新整理）後再還原';
 if(x.version!==1)return '檔案缺少備份版本資訊，不是評語小幫手的備份（名單、匯出的 Excel 或交接檔不能拿來還原）';
 if(x.ratingSchema!==undefined&&![1,2].includes(x.ratingSchema))return '評分格式版本「'+x.ratingSchema+'」無法辨識，可能來自較新的版本';
 if(!arr(x.projects)||!x.projects.length)return '備份裡沒有任何班級';
 if(!arr(x.history))return '備份缺少歷史評語區（history），檔案可能不完整';
 for(const [pi,p] of x.projects.entries()){
  if(!p||!str(p.id)||!str(p.name)||!arr(p.students))return '第 '+(pi+1)+' 個班級的資料不完整';
  const cls='班級「'+p.name+'」',seen=new Map();
  for(const [ri,r] of [...p.students,...(arr(p.trash)?p.trash:[])].entries()){
   const who=cls+(r&&str(r.seat)&&str(r.name)?'座號 '+r.seat+' '+r.name:'第 '+(ri+1)+' 位學生');
   if(!r||!str(r.id)||!str(r.name)||!str(r.seat)||!str(r.comment)||!str(r.note))return who+' 的資料欄位不完整';
   if(!arr(r.scores)||![5,6].includes(r.scores.length))return who+' 的評分欄數不正確';
   const bad=r.scores.find(v=>!(v===null||(Number.isInteger(v)&&v>=1&&v<=5)));if(bad!==undefined)return who+' 的分數「'+bad+'」不在 1～5';
  }
  for(const r of p.students){const k=seatOf(r.seat);if(!seen.has(k))seen.set(k,[]);seen.get(k).push(r.name);}
  const dups=[...seen].filter(([,v])=>v.length>1);
  if(dups.length)return cls+'有重複座號：'+dups.map(([k,v])=>k+'（'+v.join('、')+'）').join('；')+'，請先修正備份檔或改用其他備份';
 }
 if(!validBackup(x))return '備份內部資料不一致（例如識別碼重複或格式錯誤），檔案可能被修改或不完整';
 return '';
}
// 給老師看的錯誤訊息一律繁中（#73 G12）：瀏覽器丟出的英文原文（剪貼簿權限、儲存空間、網路）改成可行動的中文。
export function friendlyError(e){
 const msg=String(e?.message??e??''),name=String(e?.name??'');
 if(/[\u3400-\u9fff]/.test(msg))return msg;
 if(/clipboard|writeText|readText/i.test(msg)||(name==='NotAllowedError'&&/copy|clip/i.test(msg)))return '瀏覽器不允許存取剪貼簿，請改用匯出 Word／Excel，或手動選取後複製';
 if(name==='NotAllowedError'||/permission|not allowed|denied/i.test(msg))return '瀏覽器拒絕了這個操作（權限不足），請檢查瀏覽器設定後再試';
 if(name==='QuotaExceededError'||/quota/i.test(msg))return '瀏覽器儲存空間已滿，請先下載備份並清理舊資料';
 if(/network|failed to fetch|load failed/i.test(msg))return '網路連線失敗，請確認網路後再試';
 if(name==='AbortError'||/abort/i.test(msg))return '操作已取消';
 return '操作失敗，請重新整理頁面後再試'+(msg?'（技術訊息已記錄在瀏覽器主控台）':'');
}

// 備份安全網（docs/design/BACKUP-RESTORE.md〈8〉）。備份提醒的紀錄放在獨立的 localStorage 鍵，不放進 db：
// 還原會整份取代 db，放進去會被舊備份的時間蓋回去。
export const BACKUP_META_KEY='comment-helper-meta';
export const BACKUP_DUE_DAYS=7,BACKUP_OVERDUE_DAYS=30;
// 只比「資料內容」：目前選到哪位、哪一班、介面開關等不算變動；false／空字串／null／空陣列視同沒有這一欄，
// 讓開站時補上的預設欄位不會被當成老師改過資料。
const UI_KEYS=new Set(['active','open','pending','endpoint','shareHistory','instant','exportedAt','appVersion']);
export function dataFingerprint(db){
 const text=JSON.stringify(db,function(k,v){if(Array.isArray(this))return v;return UI_KEYS.has(k)||v===false||v===''||v===null||Array.isArray(v)&&!v.length?undefined:v;})||'';
 let h=2166136261;for(let i=0;i<text.length;i++)h=Math.imul(h^text.charCodeAt(i),16777619);
 return (h>>>0).toString(16)+'-'+text.length;
}
export const studentCount=db=>(db.projects||[]).reduce((n,p)=>n+(p.students?.length||0),0);
export const daysSince=(iso,now=Date.now())=>Math.max(0,Math.floor((now-Date.parse(iso))/864e5));
// 回傳 null（不提醒）或 {never,days,overdue}。
export function backupDue(meta,db,now=Date.now()){
 if(meta.lastBackupAt){const days=daysSince(meta.lastBackupAt,now);
  if(!(days>=BACKUP_DUE_DAYS)||dataFingerprint(db)===meta.lastBackupHash)return null;
  return {never:false,days,overdue:days>=BACKUP_OVERDUE_DAYS};}
 if(!meta.firstDataAt||!studentCount(db))return null;
 const days=daysSince(meta.firstDataAt,now);
 return days>=1?{never:true,days,overdue:days>=BACKUP_OVERDUE_DAYS}:null;
}
export const backupPayload=(db,now=new Date())=>({...db,exportedAt:now.toISOString(),appVersion:VERSION});
export function stripBackupFields(x){const {exportedAt,appVersion,...data}=x;return data;}
export const backupSummary=x=>({classes:(x.projects||[]).length,students:studentCount(x),exportedAt:Number.isNaN(Date.parse(x.exportedAt))?null:x.exportedAt});
export const taipeiDateTime=(value=Date.now())=>new Intl.DateTimeFormat('sv-SE',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).format(new Date(value));
export const backupStamp=(value=Date.now())=>taipeiDateTime(value).replace(/[-:]/g,'').replace(' ','-');
