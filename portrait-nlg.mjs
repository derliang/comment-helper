// Experimental NLG 3.0: plan the educational message before realizing it.
// The existing semester parser remains authoritative for observation evidence.
import {dims,complete,length,validate,similarity,styleFit,gradeGuidance} from './engine.mjs';
import {asFiveSlots} from './five-rating.mjs';
import {semesterPlan,semesterCoverage,deepGenerate} from './deep-nlg.mjs';
export const PORTRAIT_VERSION='3.0.0-rc.1';
const themes=[null,'整潔','禮節','服務','誠信','自律'];
const praise=[
 null,
 ['大致能維持周遭整潔','平日能維持環境整潔','平日主動維護環境整潔'],
 ['與人應對大致合宜','平日待人有禮','待人有禮且應對得宜'],
 ['大致能配合班級事務','能盡責參與班級事務','熱心投入班級事務'],
 ['日常言行大致合宜','平日待人誠懇','待人誠懇且言行一致'],
 ['大致能配合團體規範','能配合團體生活規範','生活上能自律並自我要求']
];
const directions=[null,'培養主動整理的習慣','增進與人應對的分寸','更主動承擔班級事務','重視言行一致與承諾','培養穩定的自我管理習慣'];
const outcomes=[null,'讓良好習慣逐步融入日常','讓彼此相處更加融洽','為團體多盡一份心力','使彼此的信任更加穩固','讓日常表現更加成熟穩定'];
const maintain=[null,'持續保持整理環境的習慣','延續有禮的待人態度','持續發揮服務精神','延續誠懇待人的態度','持續保持自律與自我要求'];
const pairs=new Set(['2:4','4:2','3:5','5:3','1:5','5:1']);
const uniq=a=>[...new Set(a)];
const goalText=m=>m.observedGoal||(m.keep?maintain[m.goal.dim]:m.goal.v<=2?gradeGuidance[m.goal.dim][m.goal.v-1]:directions[m.goal.dim]);
const outcomeText=m=>outcomes[m.goal.dim]||'讓日常表現更加穩定';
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
 const a=m.first?praise[m.first.dim][m.first.v-3]:'',b=m.second?praise[m.second.dim][m.second.v-3]:'';
 const heads=m.head?[m.head]:a?(b?[a+'，'+b,a+'，也'+b.replace(/^平日/,'')]:[a]):['日常生活中的基本習慣仍有逐步養成的空間'];
 const g=goalText(m),o=outcomeText(m);
 if(!g)return [];
 const result=[];
 for(const h of heads){
  result.push(h+'。期許能'+g+'，'+o+'。');
  result.push(h+'，期許未來能'+g+'。');
  result.push(h+'；期許能'+g+'，在團體生活中逐漸累積成長經驗。');
  result.push(h+'，盼能'+g+'，使自己的表現更加穩定成熟。');
  result.push(h+'；若能'+g+'，'+o.replace(/^讓/,'將使').replace(/^使/,'將使').replace(/^為/,'也能為')+'。');
  if(m.relation==='連結優點與成長')result.push(h+'，期許將這份用心延伸至日常生活，'+g+'。');
  if(m.keep&&m.first?.dim!==m.goal.dim&&m.second?.dim!==m.goal.dim)result.push(h+'，期許日後'+g+'，在團體生活中繼續發揮所長。');
  if(!a&&!m.head)result.push('期許從日常生活著手，'+g+'，在一次次的實踐中累積經驗，'+o+'。');
 }
 return uniq(result);
}
// Independently audit realized evidence; a grammatical candidate is not automatically evidence-complete.
export function auditPortrait(scores,note,comment,message,history=[],profile={},base=null){
 scores=asFiveSlots(scores);
 base=base||semesterPlan(scores,note,profile);
 const coverage=semesterCoverage(note,scores,comment,profile.semanticRules||[],base);
 const issues=validate(comment,history), evidenceIssues=[];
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
export function portraitDiversity(comment,history=[]){
 const signature=text=>{
  const clauses=String(text).split(/[，；。！？]/).filter(Boolean);
  const opening=clauses[0]||'';
  const connective=String(text).match(/期許日後|期許未來|期許能|期許將|若能|盼能|期許從/)?.[0]||'其他';
  return {opening,connective,ending:clauses.at(-1)||'',structure:clauses.length};
 };
 const current=signature(comment),previous=history.map(signature);
 const openings=previous.filter(x=>x.opening===current.opening).length;
 const endings=previous.filter(x=>x.ending===current.ending).length;
 const forms=previous.filter(x=>x.connective===current.connective&&x.structure===current.structure).length;
 return {openings,endings,forms,penalty:Math.min(8,openings*2)+Math.min(6,endings*1.5)+Math.min(4,forms*.35)};
}
export function portraitGenerate(scores,note='',history=[],profile={}){
 scores=asFiveSlots(scores);
 const plan=portraitPlan(scores,note,profile);
 const candidates=[];
 for(const m of plan.messages)for(const comment of realize(m)){
  if(validate(comment,history).length)continue;
  const audit=auditPortrait(scores,note,comment,m,history,profile,plan.base);
  if(!audit.passed)continue;
  const preferred=styleFit(comment,profile);
  const themeReuse=history.filter(h=>h.includes(goalText(m))).length;
  const diversity=portraitDiversity(comment,history);
  const risk=history.reduce((n,h)=>Math.max(n,similarity(comment,h)),0);
  candidates.push({comment,m,audit,score:m.priority+Math.min(3,preferred*2)-risk*8-Math.min(5,themeReuse)*1.2-diversity.penalty-Math.abs(length(comment)-48)*.3});
 }
 candidates.sort((a,b)=>b.score-a.score||a.comment.localeCompare(b.comment,'zh-Hant'));
 const best=candidates[0];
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
