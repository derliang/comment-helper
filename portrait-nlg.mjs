// Experimental NLG 3.0: plan the educational message before realizing it.
// The existing semester parser remains authoritative for observation evidence.
import {dims,complete,length,validate,similarity,styleFit,gradeGuidance,historyFeatures,historyRisk} from './engine.mjs';
import {asFiveSlots} from './five-rating.mjs';
import {semesterPlan,semesterCoverage,deepGenerate} from './deep-nlg.mjs';
export const PORTRAIT_VERSION='3.1.0';
const themes=[null,'整潔','禮節','服務','誠信','自律'];
// Every cell lists wording variants; index 0 is the original (kept first so existing exports stay recognisable).
// Variants only restate the grade or the generic direction — no new facts. Added for issues #70/#71 (class-wide variety).
const praise=[
 null,
 [['大致能維持周遭整潔','平日能維持基本的環境整潔','對整理環境大致能盡到本分','座位與周遭環境大致能維持整潔'],
  ['平日能維持環境整潔','能維持座位與周遭環境的整潔','整理環境時態度踏實','平日對環境整潔有一定的要求'],
  ['平日主動維護環境整潔','能主動整理並維護環境整潔','對環境整潔十分用心','總能主動把座位與周遭整理得乾淨整齊']],
 [['與人應對大致合宜','待人接物大致有禮','日常應對大致合宜','與師長同學互動大致得宜'],
  ['平日待人有禮','與師長同學相處有禮','應對進退合宜','平日言談舉止合宜有禮'],
  ['待人有禮且應對得宜','對待師長同學謙和有禮','言談舉止得體，應對進退十分合宜','待人謙和有禮，應對從容得體']],
 [['大致能配合班級事務','能參與並配合班級工作','對分配的班級事務大致能完成','班級事務上大致能盡本分'],
  ['能盡責參與班級事務','對分內的班級工作能負責完成','能認真完成班級交辦的工作','平日能負責地參與班級服務'],
  ['熱心投入班級事務','樂於為班級服務並盡心盡力','主動承擔班級工作，十分盡責','對班級事務熱心主動，值得肯定']],
 [['日常言行大致合宜','待人處事大致誠懇','日常言行大致能保持誠實','與人相處大致能言行一致'],
  ['平日待人誠懇','為人誠實，待人真誠','日常言行誠懇踏實','能秉持誠實的態度待人處事'],
  ['待人誠懇且言行一致','為人正直誠懇，言行一致','言行一致，深受同學信賴','處事誠實可靠，言行一致令人放心']],
 [['大致能配合團體規範','能配合基本的團體規範','生活常規大致能自我約束','日常作息與規範大致能配合'],
  ['能配合團體生活規範','能遵守團體規範並管理自己','生活作息規律，能自我約束','平日能自我要求，配合團體規範'],
  ['生活上能自律並自我要求','能自律守規並嚴謹要求自己','生活規律，自我管理表現成熟','能自動自發遵守規範，自律性高']]
];
const directions=[null,
 ['培養主動整理的習慣','養成隨手整理座位與周遭的習慣','更主動投入整理與清潔工作'],
 ['增進與人應對的分寸','留意與人應對的用語與態度','在言談應對上多一分體貼與分寸'],
 ['更主動承擔班級事務','多參與班級服務並盡好分內的責任','主動認領班級工作並完成到底'],
 ['重視言行一致與承諾','更重視說到做到的承諾','在言行一致上更有自我要求'],
 ['培養穩定的自我管理習慣','建立規律的作息與自我管理','更有自覺地遵守團體規範']];
const outcomes=[null,
 ['讓良好習慣逐步融入日常','使環境維護更加確實','讓整潔成為自然的生活習慣'],
 ['讓彼此相處更加融洽','使人際互動更加和諧','讓與人相處更為自在'],
 ['為團體多盡一份心力','使班級服務表現更臻成熟','在團體中發揮更多助益'],
 ['使彼此的信任更加穩固','使待人處事更值得信賴','讓言行與承諾更為一致'],
 ['讓日常表現更加成熟穩定','使生活安排更有條理','讓自我管理更為穩健']];
const maintain=[null,
 ['持續保持整理環境的習慣','延續主動維護環境的用心','把整潔的好習慣一直保持下去'],
 ['延續有禮的待人態度','持續以謙和的態度與人相處','保持這份合宜得體的應對'],
 ['持續發揮服務精神','延續對班級事務的熱忱','持續為班級盡心付出'],
 ['延續誠懇待人的態度','持續秉持誠實守信的態度','保持言行一致的好品格'],
 ['持續保持自律與自我要求','延續規律自律的生活態度','持續保持成熟穩健的自我管理']];
const VARIANTS=3;
const pairs=new Set(['2:4','4:2','3:5','5:3','1:5','5:1']);
const uniq=a=>[...new Set(a)];
const pickAt=(list,i)=>list[i%list.length];
const goalText=(m,vi=0)=>m.observedGoal||(m.keep?pickAt(maintain[m.goal.dim],vi):m.goal.v<=2?gradeGuidance[m.goal.dim][m.goal.v-1]:pickAt(directions[m.goal.dim],vi));
const outcomeText=(m,vi=0)=>outcomes[m.goal.dim]?pickAt(outcomes[m.goal.dim],vi):'讓日常表現更加穩定';
// Joins a second praise to the first without producing 「也＋名詞」 (e.g. 也待人誠懇).
const joinPraise=(a,b)=>{const t=b.replace(/^平日/,'');return /^(?:大致)?能/.test(t)?a+'，也'+t:a+'，'+t;};
const asConsequence=o=>o.replace(/^讓/,'將使').replace(/^使/,'將使').replace(/^為/,'也能為').replace(/^在/,'將在');
export function portraitPlan(scores,note='',profile={}){
 scores=asFiveSlots(scores);
 const base=semesterPlan(scores,note,profile);
 if(!complete(scores))return {base,messages:[],reason:'評分未完成'};
 // Preserve complicated observations for the legacy parser/realizer until
 // independently validated. Never discard unknown or contradictory evidence.
 // Unknown and deferred observations remain visible in coverage, but do not disable supported evidence.
 const reviewRequired=Boolean(base.evidence.unknown.length||base.evidence.conflicts.length||base.deferred?.length);
 const high= scores.map((v,dim)=>({v,dim})).filter(x=>x.v>=3&&!base.blockedGradeDimensions.includes(x.dim)).sort((a,b)=>b.v-a.v||a.dim-b.dim);
 const low=Math.min(...scores.filter(v=>v!==null)),keep=low>=4;
 const goals=scores.map((v,dim)=>({v,dim})).filter(x=>x.v!==null&&(keep?x.v>=4:x.v===low));
 const messages=[];
 if(base.observed.length||base.observedGoals.length){
  const strengths=base.observed, observedGoals=base.observedGoals;
  const lowGoals=base.goals.filter(g=>g.source==='等第'&&g.grade<=2);
  const required=[...observedGoals,...lowGoals];
  const goalSets=required.length?[required]:base.goals.filter(g=>g.dim>=0).map(g=>[g]);
  const heads=strengths.length?[strengths]:base.strengths.slice(0,12).map(e=>[e]);
  for(const gg of goalSets)for(const hh of heads){
   if(!gg.length||!hh.length)continue;
   if(hh.some(e=>e.source==='等第'&&gg.some(g=>g.source==='觀察'&&g.dim===e.dim)))continue;
   const goal=gg[0];
   const variants=gg.map(e=>uniq([e.phrase,...(e.variants||[]),...(e.bridgeVariants||[])].filter(Boolean)).slice(0,5));
   let combinations=[[]];
   for(const v of variants)combinations=combinations.flatMap(c=>v.map(t=>[...c,t])).filter(c=>length(c.join('，並'))<=34).slice(0,125);
   for(const words of combinations)messages.push({first:null,second:null,goal:{dim:goal.dim,phrase:goal.phrase},head:hh.map(e=>e.phrase).join('，'),headEvidence:hh[0],headEvidences:hh,goalEvidence:goal,observedGoal:words.join('，並'),requiredGoals:gg,relation:'觀察主導',keep:base.focus==='延續優勢',theme:goal.label||'個別發展',priority:100,reviewRequired});
  }
  return {base,messages,reason:'觀察主導候選不足'};
 }
 for(const goal of goals){
  for(const first of [...high,null]){
   if(first&&first.dim===goal.dim&&!keep)continue;
   if(!first&&keep)continue;
   const seconds=first?high.filter(x=>x.dim!==first?.dim&&(keep||x.dim!==goal.dim)&&x.v>=Math.max(3,(first?.v||3)-1)):[];
   for(const second of [null,...seconds]){
    const relation=keep?'延續所長':first&&pairs.has(first.dim+':'+goal.dim)?'連結優點與成長':first?'肯定與期待':'循序養成';
    messages.push({first,second,goal,relation,keep,theme:themes[goal.dim],priority:(first?.v||0)*3+(second?.v||0)+(relation==='連結優點與成長'?4:0)});
   }
  }
 }
 return {base,messages:messages.sort((a,b)=>b.priority-a.priority),reason:''};
}
function realize(m){
 const result=[];
 // Free-text observation paths keep one realization of the evidence; only grade-only messages get wording variants.
 const variants=m.head||m.observedGoal?1:VARIANTS;
 for(let vi=0;vi<variants;vi++){
  const a=m.first?pickAt(praise[m.first.dim][m.first.v-3],vi):'',b=m.second?pickAt(praise[m.second.dim][m.second.v-3],vi+1):'';
  const heads=m.head?[m.head]:a?(b?[joinPraise(a,b)]:[a]):['各方面的基本習慣仍有逐步養成的空間'];
  const g=goalText(m,vi),o=outcomeText(m,vi);
  if(!g)return [];
  for(const h of heads){
   result.push(h+'。期許能'+g+'，'+o+'。');
   result.push(h+'，期許未來能'+g+'。');
   result.push(h+'；期許能'+g+'，在團體生活中逐漸累積成長經驗。');
   result.push(h+'，盼能'+g+'，使自己的表現更加穩定成熟。');
   result.push(h+'；若能'+g+'，'+asConsequence(o)+'。');
   result.push(h+'。希望能'+g+'，'+o+'。');
   result.push(h+'，期待能'+g+'，'+o+'。');
   if(m.relation==='連結優點與成長')result.push(h+'，期許將這份用心延伸至日常生活，'+g+'。');
   if(m.keep&&m.first?.dim!==m.goal.dim&&m.second?.dim!==m.goal.dim)result.push(h+'，期許日後'+g+'，在團體生活中繼續發揮所長。');
   if(!a&&!m.head)result.push('期許從日常生活著手，'+g+'，在一次次的實踐中累積經驗，'+o+'。');
  }
 }
 return uniq(result);
}
// Independently audit realized evidence; a grammatical candidate is not automatically evidence-complete.
export function auditPortrait(scores,note,comment,message,history=[],profile={},base=null,opts={}){
 scores=asFiveSlots(scores);
 base=base||semesterPlan(scores,note,profile);
 const coverage=semesterCoverage(note,scores,comment,profile.semanticRules||[],base);
 // opts.validated: the caller already ran the equivalent of validate(comment,history) and it passed.
 const issues=opts.validated?[]:validate(comment,history), evidenceIssues=[];
 const positives=message?.headEvidences||(message?.headEvidence?[message.headEvidence]:[]);
 for(const e of positives){
  if(e.source==='等第'&&(e.dim<1||scores[e.dim]<3||base.blockedGradeDimensions.includes(e.dim)))evidenceIssues.push('肯定與等第或觀察不符');
  if(e.source==='觀察'&&!base.observed.some(x=>x.id===e.id&&x.phrase===e.phrase))evidenceIssues.push('肯定缺乏觀察依據');
  if(!comment.includes(e.phrase))evidenceIssues.push('肯定未實際呈現');
 }
 for(const e of [message?.first,message?.second].filter(Boolean)){
  if(e.dim<1||scores[e.dim]!==e.v||e.v<3||base.blockedGradeDimensions.includes(e.dim))evidenceIssues.push('肯定與五向度不符');
 }
 if(coverage.missingStrengths.length)evidenceIssues.push('肯定觀察未涵蓋');
 if(coverage.missingGoals.length)evidenceIssues.push('成長觀察未涵蓋');
 if(message?.requiredGoals?.some(e=>e.source==='等第'&&!comment.includes(e.phrase)))evidenceIssues.push('重要低分方向未涵蓋');
 if(/逐步逐步|日常日常|持續持續|將將|能能|能能夠/.test(comment))issues.push('重複措辭');
 const reviewRequired=Boolean(base.evidence.unknown.length||base.evidence.conflicts.length||base.deferred?.length);
 return {passed:!issues.length&&!evidenceIssues.length,semanticPassed:!evidenceIssues.length&&!reviewRequired,reviewRequired,issues:[...new Set([...issues,...evidenceIssues])],coverage};
}
// Penalize reused discourse patterns independently of lexical similarity.
const signature=text=>{
 const clauses=String(text).split(/[，；。！？]/).filter(Boolean);
 const opening=clauses[0]||'';
 const connective=String(text).match(/期許日後|期許未來|期許能|期許將|若能|盼能|期許從/)?.[0]||'其他';
 return {opening,connective,ending:clauses.at(-1)||'',structure:clauses.length};
};
const signatureCache=new Map(),cachedSignature=t=>{let v=signatureCache.get(t);if(v===undefined){v=signature(t);if(signatureCache.size>=20000)signatureCache.clear();signatureCache.set(t,v);}return v;};
export function portraitDiversity(comment,history=[],previousSignatures=null){
 const current=signature(comment),previous=previousSignatures||history.map(signature);
 const openings=previous.filter(x=>x.opening===current.opening).length;
 const endings=previous.filter(x=>x.ending===current.ending).length;
 const forms=previous.filter(x=>x.connective===current.connective&&x.structure===current.structure).length;
 return {openings,endings,forms,penalty:Math.min(8,openings*2)+Math.min(6,endings*1.5)+Math.min(4,forms*.35)};
}
export function portraitGenerate(scores,note='',history=[],profile={}){
 scores=asFiveSlots(scores);
 const plan=portraitPlan(scores,note,profile);
 // History-derived features are computed once per call, not once per candidate (PERF-PLAN C). Same decisions and scores:
 // validate(comment,history) fails exactly when validate(comment,[]) fails or historyRisk reports a duplicate or max>.78.
 const hf=historyFeatures(history),hsig=history.map(cachedSignature);
 // Branch and bound: history risk and diversity only subtract from the score, so `ub` (score without them) is an upper bound.
 // Candidates are evaluated from the highest bound down and the scan stops once no remaining bound can reach the best score.
 // The winner equals the former full sort (score desc, then zh-Hant order, then generation order).
 const pool=[];let idx=0;
 for(const m of plan.messages){
  const themeReuse=history.filter(h=>h.includes(goalText(m))).length;
  for(const comment of realize(m)){const preferred=styleFit(comment,profile);
   pool.push({m,comment,idx:idx++,themeReuse,preferred,ub:m.priority+Math.min(3,preferred*2)-Math.min(5,themeReuse)*1.2-Math.abs(length(comment)-48)*.3});}
 }
 pool.sort((a,b)=>b.ub-a.ub||a.idx-b.idx);
 let best=null;
 for(const c of pool){
  if(best&&c.ub<best.score-1e-9)break;
  const {m,comment,themeReuse,preferred}=c;
  if(validate(comment,[]).length)continue;
  const diversity=portraitDiversity(comment,history,hsig);
  // Highest risk at which this candidate could still tie the best; above it (or above .78) the candidate is discarded.
  const reach=best?(c.ub-diversity.penalty-best.score+1e-9)/8:Infinity;
  if(reach<0)continue;
  const hr=historyRisk(comment,hf,Math.min(.78,reach));
  if(hr.duplicate||hr.max>.78||hr.stopped)continue;
  const audit=auditPortrait(scores,note,comment,m,history,profile,plan.base,{validated:true});
  if(!audit.passed)continue;
  const risk=hr.max;
  const score=m.priority+Math.min(3,preferred*2)-risk*8-Math.min(5,themeReuse)*1.2-diversity.penalty-Math.abs(length(comment)-48)*.3;
  const order=best?(score-best.score||best.comment.localeCompare(comment,'zh-Hant')||best.idx-c.idx):1;
  if(order>0)best={comment,m,audit,score,idx:c.idx};
 }
 if(!best){
  const legacy=deepGenerate(scores,note,history,profile);
  const coverage=legacy.coverage,issues=[...legacy.issues];
  const evidence=legacy.quality?.evidence;
  if(evidence?.strengths.some(e=>e.source==='等第'&&(e.dimension<1||scores[e.dimension]<3||plan.base.blockedGradeDimensions?.includes(e.dimension))))issues.push('肯定與五向度不符');
  const reviewRequired=Boolean(plan.base.evidence.unknown.length||plan.base.evidence.conflicts.length||plan.base.deferred?.length||coverage.missingStrengths.length||coverage.missingGoals.length||coverage.missingWarnings?.length);
  const passed=Boolean(legacy.comment)&&!issues.length;
  return {...legacy,issues,quality:{...legacy.quality,audit:{passed,semanticPassed:passed&&!reviewRequired,reviewRequired}},portraitEngine:{version:PORTRAIT_VERSION,mode:'legacy-fallback',reason:plan.reason||'無合規肖像候選',reviewRequired}};
 }
 const {m,comment,audit}=best;
 return {comment,source:'portrait',characters:length(comment),plan:plan.base,
 chosenStrengths:m.head?(m.headEvidences||[m.headEvidence]).map(e=>({phrase:e.phrase,source:e.source,dimension:dims[e.dim]||'補充觀察'})):[m.first,m.second].filter(Boolean).map(x=>({phrase:praise[x.dim][x.v-3],source:'等第',dimension:dims[x.dim]})),
 chosenGoals:m.requiredGoals?.length?m.requiredGoals.map(e=>({phrase:e.phrase,source:e.source,dimension:dims[e.dim]||'補充觀察',concept:e.label})): [{phrase:goalText(m),source:m.goalEvidence?.source||'等第',dimension:dims[m.goal.dim]||'補充觀察'}],
 coverage:audit.coverage,issues:audit.issues,
 quality:{level:'學期總結性評量',diversity:portraitDiversity(comment,history),audit:{passed:audit.passed,semanticPassed:audit.semanticPassed,reviewRequired:audit.reviewRequired},learnedSamples:profile.discourse?.samples||0,portrait:{relation:m.relation,theme:m.theme}},
 portraitEngine:{version:PORTRAIT_VERSION,mode:'portrait',theme:m.theme,relation:m.relation,reviewRequired:Boolean(m.reviewRequired||plan.base.evidence.unknown.length||plan.base.evidence.conflicts.length||plan.base.deferred?.length)}};
}
export function portraitAlternatives(scores,note='',history=[],profile={},current='',limit=3){
 const out=[];for(let i=0;i<Math.min(6,limit);i++){
  const exclusions=[...history,...(current?[current]:[]),...out];
  const r=portraitGenerate(scores,note,exclusions,profile);
  if(!r.comment||validate(r.comment,exclusions).length)break;
  out.push(r.comment);
 }return out;
}
