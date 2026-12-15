#!/usr/bin/env node
// 批 0 評測腳本（規格：docs/design/NLG3-PLAN.md〈2〉）。只用合成資料、固定種子、可重現。
// 不在 `node --test` 預設路徑（檔名不是 *.test.mjs），手動執行：
//   node scripts/nlg-eval.mjs [--seed 20261211] [--out docs/nlg-baseline] [--label baseline] [--layers A,B,C,D,E]
// 輸出 <out>/<label>.json（機器可讀，可 diff）與 <out>/<label>.md（人讀）。
// 自動指標只量結構性差距；自然度、教育性只能人評，本報告不能當語感驗收。
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs';
import {createHash} from 'node:crypto';
import {execSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname,join,resolve} from 'node:path';
import {portraitGenerate,PORTRAIT_VERSION} from '../portrait-nlg.mjs';
import {NLG_VERSION} from '../deep-nlg.mjs';
import {validate,similarity,normalize,length,builtinSemanticRules} from '../engine.mjs';
import {FIVE_DIMENSIONS,fiveAverage} from '../five-rating.mjs';
import {VERSION} from '../advanced.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;};
const SEED=Number(arg('seed','20261211')),OUT=resolve(root,arg('out','docs/nlg-baseline')),LABEL=arg('label','baseline');
const LAYERS=new Set(arg('layers','A,B,C,D,E').split(','));
// --dump <檔>：逐筆輸出（層、分數、觀察、評語、模式、耗時），供前後逐字比對、列出文字改變的組合。
const DUMP=arg('dump',''),dump=[];let curLayer='';

// ---------- 合成資料 ----------
function rng(seed){let a=seed>>>0;return ()=>{a=a+0x6D2B79F5>>>0;let t=a;t=Math.imul(t^t>>>15,t|1);t^=t+Math.imul(t^t>>>7,t|61);return ((t^t>>>14)>>>0)/4294967296;};}
const rand=rng(SEED),pick=a=>a[Math.floor(rand()*a.length)];
const combo=n=>{const s=[];for(let i=0;i<5;i++){s.push(n%5+1);n=Math.floor(n/5);}return s;};
const ALL=Array.from({length:3125},(_,n)=>combo(n));
const key=s=>s.join('');
// 平均星等分層（〈8〉配置表）。邊界：4.5 屬最高層，3.25 屬中間層，2.75 屬中間層，1.75 屬第二低層。
const BANDS=[
 {id:'≥4.5',test:a=>a>=4.5,praise:[2,3],expect:[0,1]},
 {id:'3.25～4.5',test:a=>a>3.25&&a<4.5,praise:[2,2],expect:[1,1]},
 {id:'2.75～3.25',test:a=>a>=2.75&&a<=3.25,praise:[1,2],expect:[1,2]},
 {id:'1.75～2.75',test:a=>a>=1.75&&a<2.75,praise:[1,1],expect:[2,2]},
 {id:'<1.75',test:a=>a<1.75,praise:[1,1],expect:[2,3]}];
const bandOf=s=>BANDS.find(b=>b.test(fiveAverage(s)));
// 自己造的觀察句庫（不取自使用者語料），8 類共 40 句。
const OBS={
 正向行為:['作業都很用心完整','主動完成值日工作','上課積極參與討論','常主動幫忙整理教室','下課會主動擦黑板','對同學說話很有禮貌','撿到錢包主動交給老師','每天準時到校'],
 負向行為:['常遲到','忘記帶課本','經常忘帶作業','座位周圍常有垃圾','上課常講話','作業常遲交','與同學起口角','打掃時常不見人影'],
 個性描述:['個性文靜','活潑開朗','個性內向害羞','很有主見','熱心助人','做事慢條斯理'],
 泛用期許:['希望更專心','期待更主動','要再細心一點','希望能多運動','希望能多閱讀'],
 未知:['喜歡畫畫','是籃球隊成員','擔任小老師','家住得比較遠'],
 矛盾:['作業用心但常遲交','平時很守秩序，今天卻遲到','有禮貌但有時會頂嘴'],
 單次事件:['某次段考前主動幫同學複習','運動會擔任大隊接力選手','有一次忘記帶課本'],
 過去式:['上學期常遲到，這學期已改善','以前常缺交作業，現在都準時繳交','曾經與同學發生爭執']};
const OBS_FLAT=Object.entries(OBS).flatMap(([cat,a])=>a.map(t=>({cat,t})));

// ---------- 指標 ----------
const PRIORITY=[5,1,2,3,4];// 使用者 2026-12-11 裁示：自律自重→整潔習慣→禮節→班級服務→待人誠信
const MARK=/若能|期許|期待|盼能|建議|繼續保持|持續追求|精益求精|仍可|希望|仍有.{0,10}空間|仍在養成|有待/;
const FORBIDDEN=/不|缺乏|差|無法/g,FORBID_OK=/不同|差異|不斷|不僅|不論|不忘|不懈|不吝/g;
const RETIRED=/日常生活表現|日常生活中的基本習慣|日常生活各方面|日常生活的各項習慣|日常生活的基本表現|日常表現大致符合|日常生活可從具體小事|日常生活中仍有發展|生活常規良好|日常生活常規表現/;
const GRAMMAR=[
 ['也＋向度名詞',/也(整潔習慣|禮節|班級服務|待人誠信|自律自重)/],
 ['也生活上／也平日',/也(生活上|平日)/],
 ['疊字詞',/逐步逐步|持續持續|將將|能能|日常日常|更更/],
 ['連續標點',/[，；。][，；。]/],
 ['重複句尾套語',/使自己的表現.*使自己的表現|在團體生活中.*在團體生活中/],
 ['雙重期許開頭',/(期許|盼能|若能|期待).*[，；。](期許|盼能|若能|期待)/],
 ['字尾非句號',/[^。]$/]];
const OBS_PHRASES=[...new Set(builtinSemanticRules.flatMap(r=>[r.strength,r.goal]).filter(x=>x&&x.length>=4))];
function clauses(text){
 // 期許單位＝含期許標記的分句；優點分句＝在同一句（。；）中出現第一個標記之前、且自身無標記的分句。
 let praise=0,expect=0;const order=[];
 for(const sent of String(text).replace(/^期待能(?=願意)/,'').split(/[。；]/).filter(Boolean)){let after=false;for(const c of sent.split(/[，！？]/).filter(Boolean)){if(MARK.test(c)){expect++;after=true;order.push('E');}else if(!after){praise++;order.push('P');}}}
 return {praise,expect,order:order.join('').replace(/(.)\1+/g,'$1')};
}
const signature=t=>{const c=clauses(t);return [String(t).split(/[，；。！？]/).filter(Boolean).length,String(t).match(/期許日後|期許未來|期許能|期許將|期許從|若能|盼能|期待能|希望能|建議/)?.[0]||'其他',(String(t).match(/[，；。！？]/g)||[]).join(''),c.order].join('|');};
const segments=t=>String(t).split(/[，；。！？]/).filter(Boolean).length;
const entropy=counts=>{const n=[...counts.values()].reduce((a,b)=>a+b,0);return n?-[...counts.values()].reduce((s,v)=>s+v/n*Math.log2(v/n),0):0;};
const countBy=(arr,f)=>{const m=new Map();for(const x of arr){const k=f(x);m.set(k,(m.get(k)||0)+1);}return m;};
const top=(m,k=5)=>[...m].sort((a,b)=>b[1]-a[1]||String(a[0]).localeCompare(String(b[0]),'zh-Hant')).slice(0,k).map(([v,n])=>({v,n}));
const pct=(a,b)=>b?Math.round(a/b*10000)/100:0;
const quant=(xs,q)=>{if(!xs.length)return 0;const s=[...xs].sort((a,b)=>a-b);return s[Math.min(s.length-1,Math.floor(q*s.length))];};
const ms=x=>Math.round(x*10)/10;

function stockPhrases(texts){
 const docs=texts.map(t=>normalize(t)),df=new Map();
 for(const d of docs){const seen=new Set();for(let i=0;i+6<=d.length;i++)seen.add(d.slice(i,i+6));for(const g of seen)df.set(g,(df.get(g)||0)+1);}
 const stock=new Set([...df].filter(([,n])=>n>=Math.max(2,texts.length*.15)).map(([g])=>g));
 let covered=0,total=0;for(const d of docs){const hit=new Array(d.length).fill(false);for(let i=0;i+6<=d.length;i++)if(stock.has(d.slice(i,i+6)))for(let j=i;j<i+6;j++)hit[j]=true;covered+=hit.filter(Boolean).length;total+=d.length;}
 return {density:pct(covered,total),count:stock.size,top:top(new Map([...df].filter(([g])=>stock.has(g))),8)};
}

function run(scores,note='',history=[]){
 const t0=performance.now();let r;try{r=portraitGenerate(scores,note,history,{});}catch(e){r={comment:'',issues:['例外：'+e.message]};}
 const t=performance.now()-t0,c=r.comment||'';
 if(DUMP)dump.push({layer:curLayer,scores:key(scores),note,comment:c,mode:r.portraitEngine?.mode||'none',ms:Math.round(t)});
 return {scores:key(scores),note,comment:c,ms:t,mode:r.portraitEngine?.mode||'none',reason:r.portraitEngine?.mode==='legacy-fallback'?(r.portraitEngine.reason||'未記錄'):'',
  issues:r.issues||[],sources:[...(r.chosenStrengths||[]),...(r.chosenGoals||[])].map(e=>e.source||'未標'),goalDims:(r.chosenGoals||[]).map(g=>g.dimension),audit:r.quality?.audit?.passed,review:Boolean(r.portraitEngine?.reviewRequired),
  missing:(r.coverage?.missingStrengths?.length||0)+(r.coverage?.missingGoals?.length||0)};
}

function analyse(rows,{name,classMode=false}){
 const ok=rows.filter(r=>r.comment),n=rows.length;
 const compliant=ok.filter(r=>!validate(r.comment).length&&length(r.comment)>=42&&length(r.comment)<=50);
 const forbidden=ok.map(r=>({r,hits:(r.comment.replace(FORBID_OK,'').match(FORBIDDEN)||[])})).filter(x=>x.hits.length);
 const retired=ok.filter(r=>RETIRED.test(r.comment));
 const grammar=GRAMMAR.map(([id,re])=>{const hit=ok.filter(r=>re.test(r.comment));return {id,count:hit.length,examples:hit.slice(0,2).map(r=>r.scores+'：'+r.comment)};});
 const norm=countBy(ok,r=>normalize(r.comment)),dups=[...norm.values()].filter(v=>v>1).reduce((a,v)=>a+v-1,0);
 const sigs=countBy(ok,r=>signature(r.comment));
 const opens=countBy(ok,r=>[...r.comment].slice(0,6).join('')),ends=countBy(ok,r=>[...r.comment].slice(-8).join(''));
 const star={checked:0,ok:0,lowPraiseMissing:0,examples:[]};
 for(const r of ok){const s=[...r.scores].map(Number);if(r.note)continue;const b=bandOf(s),c=clauses(r.comment);star.checked++;
  const good=c.praise>=b.praise[0]&&c.praise<=b.praise[1]&&c.expect>=b.expect[0]&&c.expect<=b.expect[1];if(good)star.ok++;else if(star.examples.length<4)star.examples.push(`${r.scores}（${b.id}，優點 ${c.praise}／期許 ${c.expect}）${r.comment}`);
  if(fiveAverage(s)<2.75&&c.praise<1)star.lowPraiseMissing++;}
 const lowChecked=ok.filter(r=>!r.note&&fiveAverage([...r.scores].map(Number))<2.75).length;
 const uniform=ok.filter(r=>!r.note&&/^(\d)\1{4}$/.test(r.scores)).map(r=>({scores:r.scores,goal:r.goalDims[0]||'—',expected:FIVE_DIMENSIONS[PRIORITY[0]-1],ok:r.goalDims[0]===FIVE_DIMENSIONS[PRIORITY[0]-1]}));
 // 主指標：無觀察卻引用非「等第」來源的證據。字串比對只供參考（觀察規則用語與等第用語多有重疊，會誤報）。
 const fabricated=ok.filter(r=>!r.note&&r.sources.some(s=>s!=='等第'&&s!=='中性'));
 const rawHits=ok.filter(r=>!r.note).map(r=>({r,p:OBS_PHRASES.filter(p=>r.comment.includes(p))})).filter(x=>x.p.length);
 const fallback=rows.filter(r=>r.mode==='legacy-fallback');
 const out={name,count:n,generated:ok.length,unavailable:n-ok.length,unavailableExamples:rows.filter(r=>!r.comment).slice(0,3).map(r=>r.scores+(r.note?'＋'+r.note:'')+'：'+r.issues.join('；')),
  compliance:{count:compliant.length,rate:pct(compliant.length,n)},forbidden:{count:forbidden.length,examples:forbidden.slice(0,3).map(x=>x.hits.join('')+'｜'+x.r.comment)},
  retiredAxis:{count:retired.length,examples:retired.slice(0,3).map(r=>r.scores+'：'+r.comment)},grammar,
  exactDuplicates:{count:dups,rate:pct(dups,ok.length)},
  signatures:{distinct:sigs.size,entropyBits:Math.round(entropy(sigs)*100)/100,maxShare:pct(Math.max(0,...sigs.values()),ok.length)},
  openings:{distinct:opens.size,maxShare:pct(Math.max(0,...opens.values()),ok.length),top:top(opens)},
  endings:{distinct:ends.size,maxShare:pct(Math.max(0,...ends.values()),ok.length),top:top(ends)},
  stock:stockPhrases(ok.map(r=>r.comment)),
  starConsistency:{checked:star.checked,rate:pct(star.ok,star.checked),lowStarWithoutPraise:star.lowPraiseMissing,lowStarChecked:lowChecked,examples:star.examples},
  uniformPriority:uniform,
  fabricatedNoNote:{count:fabricated.length,examples:fabricated.slice(0,3).map(r=>r.scores+'：'+r.sources.join('、')),rawPhraseHits:rawHits.length,rawExamples:rawHits.slice(0,2).map(x=>x.r.scores+'：'+x.p.join('、'))},
  fallback:{count:fallback.length,rate:pct(fallback.length,n),reasons:top(countBy(fallback,r=>r.reason),8)},
  observation:{withNote:rows.filter(r=>r.note).length,missingCoverage:rows.filter(r=>r.note&&r.comment&&r.missing).length,reviewRequired:rows.filter(r=>r.note&&r.review).length},
  clauseLimit:{max:Math.max(0,...ok.map(r=>segments(r.comment))),over4:ok.filter(r=>segments(r.comment)>4).length},
  auditFailed:ok.filter(r=>r.audit===false).length};
 if(classMode&&ok.length>1){let p6=0,p78=0,pairs=0;for(let i=0;i<ok.length;i++)for(let j=i+1;j<ok.length;j++){const v=similarity(ok[i].comment,ok[j].comment);pairs++;if(v>.6)p6++;if(v>.78)p78++;}out.similarity={pairs,over060:pct(p6,pairs),over078:pct(p78,pairs)};}
 out.timing={totalMs:Math.round(rows.reduce((a,r)=>a+r.ms,0)),medianMs:ms(quant(rows.map(r=>r.ms),.5)),p95Ms:ms(quant(rows.map(r=>r.ms),.95)),maxMs:ms(Math.max(0,...rows.map(r=>r.ms)))};
 return out;
}

// ---------- 各層 ----------
const layers={},samples={};
const started=performance.now();
// 冷啟動：第一次呼叫另計（模組快取尚未建立）。
const cold=run([3,3,3,3,3]);
if(LAYERS.has('A')){curLayer='A';const rows=[1,2,3,4,5].map(v=>run(Array(5).fill(v)));layers.A=analyse(rows,{name:'A 同分極端'});samples.A=rows;}
if(LAYERS.has('B')){curLayer='B';const rows=[];for(const b of BANDS){const pool=ALL.filter(s=>b.test(fiveAverage(s))),chosen=new Set();
 const spread=pool.filter(s=>Math.max(...s)-Math.min(...s)>=3);for(let i=0;i<2&&spread.length;i++)chosen.add(key(pick(spread)));
 let guard=0;while(chosen.size<Math.min(8,pool.length)&&guard++<500)chosen.add(key(pick(pool)));for(const k of [...chosen].sort())rows.push(run([...k].map(Number)));}
 layers.B=analyse(rows,{name:'B 平均星等分層'});samples.B=rows;}
if(LAYERS.has('C')){curLayer='C';const rows=ALL.map(s=>run(s));layers.C=analyse(rows,{name:'C 全 3125 組合（實際生成）'});
 layers.C.byBand=BANDS.map(b=>{const rs=rows.filter(r=>b.test(fiveAverage([...r.scores].map(Number))));return {band:b.id,count:rs.length,unavailable:rs.filter(r=>!r.comment).length,fallback:rs.filter(r=>r.mode==='legacy-fallback').length,star:analyse(rs,{name:b.id}).starConsistency.rate};});}
if(LAYERS.has('D')){curLayer='D';const rows=[];const scorePool=samples.B?samples.B.map(r=>[...r.scores].map(Number)):ALL;
 for(let i=0;i<60;i++){const k=Math.floor(rand()*4),picked=new Set();while(picked.size<k)picked.add(pick(OBS_FLAT).t);const note=[...picked].join('；');rows.push({...run(pick(scorePool),note),cats:[...picked].map(t=>OBS_FLAT.find(o=>o.t===t).cat)});}
 layers.D=analyse(rows,{name:'D 觀察組合'});
 layers.D.byCategory=Object.keys(OBS).map(cat=>{const rs=rows.filter(r=>r.cats.includes(cat));return {cat,count:rs.length,fallback:rs.filter(r=>r.mode==='legacy-fallback').length,unavailable:rs.filter(r=>!r.comment).length,missingCoverage:rs.filter(r=>r.comment&&r.missing).length,medianMs:ms(quant(rs.map(r=>r.ms),.5))};});
 samples.D=rows;}
if(LAYERS.has('E')){
 // 模擬 app：每人的 history＝全部歷史評語＋同班其他已生成評語（app.mjs historyFor）。
 const classRun=(name,scoresList,prior=[])=>{const made=[],rows=[];for(const s of scoresList){const r=run(s,'',[...prior,...made]);rows.push(r);if(r.comment)made.push(r.comment);}
  const out=analyse(rows,{name,classMode:true});out.maxHistorySimilarity=prior.length?Math.round(Math.max(0,...rows.filter(r=>r.comment).map(r=>Math.max(...prior.map(h=>similarity(r.comment,h)))))*1000)/1000:null;
  const q=Math.floor(rows.length/3);out.timing.firstThirdMs=Math.round(rows.slice(0,q).reduce((a,r)=>a+r.ms,0));out.timing.lastThirdMs=Math.round(rows.slice(-q).reduce((a,r)=>a+r.ms,0));return out;};
 const weights=[[1,4],[2,10],[3,26],[4,38],[5,22]],wsum=100,draw=()=>{let x=rand()*wsum;for(const [v,w] of weights){if((x-=w)<0)return v;}return 5;};
 const mixed=Array.from({length:46},()=>Array.from({length:5},draw));
 const prior=[...(samples.A||[]),...(samples.B||[]),...(samples.D||[])].map(r=>r.comment).filter(Boolean);
curLayer='E1';layers.E1=classRun('E1 同分整班（46 人全 33333）',Array.from({length:46},()=>[3,3,3,3,3]));
curLayer='E2';layers.E2=classRun('E2 混合班（46 人，分布 1:4／2:10／3:26／4:38／5:22）',mixed);
curLayer='E3';layers.E3=classRun(`E3 有歷史評語的混合班（歷史 ${prior.length} 則）`,mixed,prior);}

// ---------- 輸出 ----------
let sha='unknown';try{sha=execSync('git rev-parse --short HEAD',{cwd:root}).toString().trim();}catch{}
const stripTiming=o=>JSON.parse(JSON.stringify(o,(k,v)=>/^(timing|ms|coldMs|totalMs|elapsedMs|medianMs)$/.test(k)?undefined:v));
const report={meta:{label:LABEL,commit:sha,app:VERSION,portrait:PORTRAIT_VERSION,legacyNlg:NLG_VERSION,seed:SEED,node:process.version,layers:[...LAYERS],coldMs:ms(cold.ms),elapsedMs:Math.round(performance.now()-started)},layers};
report.meta.contentHash=createHash('sha256').update(JSON.stringify(stripTiming(layers))).digest('hex').slice(0,16);
mkdirSync(OUT,{recursive:true});
writeFileSync(join(OUT,LABEL+'.json'),JSON.stringify(report,null,1)+'\n');

const L=Object.values(layers),row=(cells)=>'| '+cells.join(' | ')+' |';
if(DUMP)writeFileSync(resolve(DUMP),dump.map(x=>JSON.stringify(x)).join('\n')+'\n');
const md=[`# NLG 評測報告：${LABEL}`,'',
 `> 產生：\`node scripts/nlg-eval.mjs --label ${LABEL} --seed ${SEED}\`。commit ${sha}；app ${VERSION}；portrait ${PORTRAIT_VERSION}；舊引擎 ${NLG_VERSION}；Node ${process.version}；內容雜湊 \`${report.meta.contentHash}\`（同種子重跑應相同，耗時除外）。`,
 '> 只用合成資料（編號、合成分數、自造觀察句）。自動指標只抓結構性差距，**不能當語感驗收**；門檻依 NLG3-PLAN〈2.5〉等基準出來再訂。','',
 '## 總表','',row(['層','筆數','產出','無法產出','合規率 %','退役向度用語','禁用字命中','完全重複 %','fallback %','稽核未過','超過 4 分句','中位 ms','P95 ms','最大 ms']),row(Array(14).fill('---')),
 ...L.map(x=>row([x.name,x.count,x.generated,x.unavailable,x.compliance.rate,x.retiredAxis.count,x.forbidden.count,x.exactDuplicates.rate,x.fallback.rate,x.auditFailed,x.clauseLimit.over4,x.timing.medianMs,x.timing.p95Ms,x.timing.maxMs])),'',
 '## 星等一致性（無觀察者，對照 COMMENT-STRUCTURE〈8〉）','',row(['層','檢查數','符合 %','平均 <2.75 無優點分句／檢查數']),row(Array(4).fill('---')),
 ...L.map(x=>row([x.name,x.starConsistency.checked,x.starConsistency.rate,x.starConsistency.lowStarWithoutPraise+'／'+x.starConsistency.lowStarChecked])),'',
 ...(layers.C?['### C 層依平均星等','',row(['區間','組合數','無法產出','fallback','星等符合 %']),row(Array(5).fill('---')),...layers.C.byBand.map(b=>row([b.band,b.count,b.unavailable,b.fallback,b.star])),'']:[]),
 '不符例（優點／期許分句數）：','',...L.flatMap(x=>x.starConsistency.examples.slice(0,2).map(e=>'- '+e)),'',
 '## 全同分改進項（應依「自律自重→整潔習慣→禮節→班級服務→待人誠信」選第一位）','',
 ...[...new Map(L.flatMap(x=>x.uniformPriority).map(u=>[u.scores,u])).values()].map(u=>`- ${u.scores}：實際「${u.goal}」，應為「${u.expected}」 ${u.ok?'✓':'✗'}`),'',
 '## 語病樣式','',row(['樣式',...L.map(x=>x.name.split(' ')[0])]),row(Array(L.length+1).fill('---')),...GRAMMAR.map(([id],i)=>row([id,...L.map(x=>x.grammar[i].count)])),'',
 ...L.flatMap(x=>x.grammar.filter(g=>g.count).map(g=>`- ${x.name.split(' ')[0]}／${g.id}：${g.examples[0]}`)),'',
 '## 多樣性','',row(['層','相異句型簽名','簽名熵 bit','最大簽名占比 %','相異開頭(6字)','最高頻開頭 %','相異結尾(8字)','最高頻結尾 %','套語密度 %','套語數']),row(Array(10).fill('---')),
 ...L.map(x=>row([x.name,x.signatures.distinct,x.signatures.entropyBits,x.signatures.maxShare,x.openings.distinct,x.openings.maxShare,x.endings.distinct,x.endings.maxShare,x.stock.density,x.stock.count])),'',
 ...L.flatMap(x=>[`- ${x.name.split(' ')[0]} 最常見結尾：`+x.endings.top.slice(0,3).map(t=>`「${t.v}」×${t.n}`).join('、')+'；套語：'+x.stock.top.slice(0,4).map(t=>`「${t.v}」×${t.n}`).join('、')]),'',
 ...(layers.E1?['## 整班情境（E）','',row(['班','46/46 產出','合規','完全重複','相似>0.6 %','相似>0.78 %','對歷史最大相似','總耗時 ms','前 1/3 ms','後 1/3 ms']),row(Array(10).fill('---')),
  ...[layers.E1,layers.E2,layers.E3].map(x=>row([x.name,x.generated+'/'+x.count,x.compliance.count,x.exactDuplicates.count,x.similarity?.over060??'—',x.similarity?.over078??'—',x.maxHistorySimilarity??'—',x.timing.totalMs,x.timing.firstThirdMs,x.timing.lastThirdMs])),'']:[]),
 ...(layers.D?['## 觀察組合（D）','',`有觀察 ${layers.D.observation.withNote} 筆；觀察未涵蓋 ${layers.D.observation.missingCoverage}；需教師核對 ${layers.D.observation.reviewRequired}。`,'',
  row(['觀察類別','筆數','fallback','無法產出','未涵蓋','中位 ms']),row(Array(6).fill('---')),...layers.D.byCategory.map(c=>row([c.cat,c.count,c.fallback,c.unavailable,c.missingCoverage,c.medianMs])),'']:[]),
 '## fallback 原因','',...L.flatMap(x=>x.fallback.reasons.map(r=>`- ${x.name.split(' ')[0]}：${r.v} ×${r.n}`)),'',
 '## 證據忠實（無觀察者）','','主指標＝無觀察卻引用非等第來源的證據筆數；參考＝評語含觀察規則字串的筆數（與等第用語重疊，多為誤報，只供人工抽查）。','',...L.map(x=>`- ${x.name.split(' ')[0]}：主指標 ${x.fabricatedNoNote.count}`+(x.fabricatedNoNote.examples.length?'（例：'+x.fabricatedNoNote.examples.join('／')+'）':'')+`；參考 ${x.fabricatedNoNote.rawPhraseHits}`+(x.fabricatedNoNote.rawExamples.length?'（例：'+x.fabricatedNoNote.rawExamples.join('／')+'）':'')),'',
 '## 無法產出與禁用字例','',...L.flatMap(x=>[...x.unavailableExamples.map(e=>`- ${x.name.split(' ')[0]} 無法產出：${e}`),...x.forbidden.examples.map(e=>`- ${x.name.split(' ')[0]} 禁用字：${e}`),...x.retiredAxis.examples.map(e=>`- ${x.name.split(' ')[0]} 退役向度：${e}`)]),'',
 `冷啟動第一次生成 ${ms(cold.ms)} ms；全程 ${report.meta.elapsedMs} ms。`,''];
writeFileSync(join(OUT,LABEL+'.md'),md.join('\n'));
console.log(`寫入 ${join(OUT,LABEL)}.json／.md；contentHash=${report.meta.contentHash}；耗時 ${report.meta.elapsedMs} ms`);
