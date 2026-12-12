#!/usr/bin/env node
// 合成觀察語料量測：現行 analyzeObservation 的「未辨識／誤判」比例。只讀引擎，不改任何行為。
// 不在 node --test 路徑，手動執行：
//   node scripts/nlg-corpus-eval.mjs [--corpus docs/nlg-baseline/corpus/observations.tsv] [--out docs/nlg-baseline/corpus]
// 期望值由語料欄位推得（見 corpus/README.md〈期望值〉），是編製者的標註，不是教師判斷。
import {readFileSync,writeFileSync} from 'node:fs';
import {execSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {dirname,resolve,join} from 'node:path';
import {analyzeObservation,dims,builtinSemanticRules} from '../engine.mjs';
import {semesterPlan} from '../deep-nlg.mjs';

const root=resolve(dirname(fileURLToPath(import.meta.url)),'..');
const arg=(k,d)=>{const i=process.argv.indexOf('--'+k);return i>0?process.argv[i+1]:d;};
const CORPUS=resolve(root,arg('corpus','docs/nlg-baseline/corpus/observations.tsv'));
const OUT=resolve(root,arg('out','docs/nlg-baseline/corpus'));

const rows=readFileSync(CORPUS,'utf8').replace(/^﻿/,'').split(/\r?\n/).filter(Boolean).slice(1)
 .map(l=>{const [id,dim,direction,time,negation,text]=l.split('\t');return {id,dim,direction,time,negation:negation==='是',text};});

// 期望：positive＝只能肯定；goal＝只能給期許；none＝不得當成現況（單次事件／過去事件）。
const expected=r=>r.time==='單次'?'none':r.direction==='反'?'goal':'positive';
const SCORES=[null,3,3,3,3,3];
const ruleDim=new Map();for(const r of builtinSemanticRules)for(const p of [r.strength,r.goal,r.progress])if(p&&!ruleDim.has(p))ruleDim.set(p,r.dimension);

function judge(r){
 const a=analyzeObservation(r.text,SCORES);
 const plan=semesterPlan(SCORES,r.text,{});
 const got={positives:a.positives,goals:a.goals,unknown:a.unknown,deferred:plan.deferred||[]};
 const pos=a.positives.length>0,goal=a.goals.length>0,exp=expected(r);
 let result;
 if(!pos&&!goal)result=exp==='none'?'正確（未採用）':'未辨識';
 else if(exp==='none')result=got.deferred.length?'正確（保留不採用）':'誤判：單次事件當成現況';
 else if(exp==='positive'&&goal)result=pos?'誤判：肯定與期許並出':'誤判：正向當成缺點';
 else if(exp==='goal'&&pos)result=goal?'誤判：肯定與期許並出':'誤判：缺點當成優點';
 else result='正確';
 // 向度檢查只看分類正確、且規則本身有指定向度者。
 let dimState='';
 if(result==='正確'){
  const found=[...a.positives,...a.goals].map(p=>ruleDim.get(p)).filter(Boolean);
  dimState=found.includes(r.dim)?'向度相符':found.every(d=>d==='不限向度')?'未指定向度':'向度不同';
 }
 // 子句級漏失：句子有辨識到東西，但仍有其他子句掉進 unknown。
 return {...r,expected:exp,result,dimState,partialUnknown:(pos||goal)&&a.unknown.length>0,got};
}

const results=rows.map(judge);
const kind=r=>r.result.startsWith('誤判')?'誤判':r.result.startsWith('正確')?'正確':'未辨識';
const pct=(n,d)=>d?(n/d*100).toFixed(1)+'%':'—';
function summary(list){
 const n=list.length,c=list.filter(r=>kind(r)==='正確').length,u=list.filter(r=>kind(r)==='未辨識').length,w=list.filter(r=>kind(r)==='誤判').length;
 return {n,correct:c,unrecognized:u,wrong:w,unrecognizedRate:pct(u,n),wrongRate:pct(w,n),correctRate:pct(c,n)};
}
const group=f=>{const m=new Map();for(const r of results){const k=f(r);if(!m.has(k))m.set(k,[]);m.get(k).push(r);}return [...m].map(([k,v])=>({key:k,...summary(v)}));};
// 批 4 擴充排序用：未辨識句依主題詞分組（由上而下，第一個命中者為準）。只用於本報告，不是引擎規則。
const THEMES=[
 ['遲到／到校與進教室時間',/遲到|打鐘|鐘聲|鐘響進|到校/],
 ['作業／聯絡簿／訂正／複習',/作業|聯絡簿|訂正|考卷|複習|讀書|自習|筆記|缺交/],
 ['打掃工作與掃具',/打掃|掃具|掃地|大掃除|擦|清掃|清理|責任區|洗手台|窗戶/],
 ['垃圾／餐後／個人物品收納',/垃圾|紙屑|紙團|餐|回收|飲料|抽屜|桌面|座位|櫃子|書包|外套|講義/],
 ['問候／道謝／道歉／敲門',/問好|打招呼|招呼|道謝|道歉|鞠躬|敲門|請和謝謝|說謝謝|客氣/],
 ['說話態度／傾聽／尊重他人',/說話|口氣|語氣|插話|打斷|頂嘴|嘲|綽號|發言|聽|大聲|回嘴|表達|隱私|翻|未經同意|口角|禮貌|應對|白眼/],
 ['承諾／歸還／帳目',/答應|約定|承諾|守信|歸還|借|帳|款|逾期|爽約/],
 ['據實／認錯／作弊代簽',/承認|坦白|誠實|據實|如實|隱瞞|推卸|責任推|掩|作弊|抄|偷看|簽|說詞|說法|謊/],
 ['幹部與班級事務分擔',/股長|幹部|值日|交辦|分工|班務|班級|收發|回條|通知|點名簿|會議|搬|布置|活動|工作/],
 ['上課／午休／手機／服儀／出缺席',/上課|午休|手機|服儀|制服|便服|課堂|睡|漫畫|曠課|翹|缺課|出缺席|報備|分心|專注/]];
const unrec=results.filter(r=>kind(r)==='未辨識');
const themeOf=r=>THEMES.find(([,re])=>re.test(r.text))?.[0]||'其他';
const unrecognizedThemes=[...THEMES.map(t=>t[0]),'其他'].map(k=>{const l=unrec.filter(r=>themeOf(r)===k);return {theme:k,count:l.length,examples:l.slice(0,3).map(r=>r.text)};}).filter(x=>x.count).sort((a,b)=>b.count-a.count);

let commit='unknown';try{commit=execSync('git log -1 --format=%h -- engine.mjs deep-nlg.mjs',{cwd:root}).toString().trim();}catch{}

const report={unrecognizedThemes,engineCommit:commit,builtinRules:builtinSemanticRules.length,total:summary(results),
 byDimension:group(r=>r.dim),byDirection:group(r=>r.direction),byDimensionDirection:group(r=>r.dim+'／'+r.direction),
 byTime:group(r=>r.time),byNegation:group(r=>r.negation?'含否定詞':'無否定詞'),
 wrongTypes:Object.fromEntries([...new Set(results.filter(r=>kind(r)==='誤判').map(r=>r.result))].map(k=>[k,results.filter(r=>r.result===k).length])),
 dimensionCheck:Object.fromEntries(['向度相符','未指定向度','向度不同'].map(k=>[k,results.filter(r=>r.dimState===k).length])),
 partialUnknown:results.filter(r=>r.partialUnknown).length};

const table=(title,list)=>['| '+title+' | 句數 | 正確 | 未辨識 | 誤判 | 未辨識率 | 誤判率 |','| --- | --- | --- | --- | --- | --- | --- |',
 ...list.map(g=>`| ${g.key} | ${g.n} | ${g.correct} | ${g.unrecognized} | ${g.wrong} | ${g.unrecognizedRate} | ${g.wrongRate} |`),''].join('\n');
const t=report.total;
const md=['# 合成觀察語料量測（現行規則）','',
 '> **合成語料，不是真實教師觀察。** 數字只代表現行規則對這批自撰句子的敏感度，不是真實未辨識率。',
 '> 由 `node scripts/nlg-corpus-eval.mjs` 產生，勿手改。',`> 引擎最後變更 commit：${commit}；內建規則 ${report.builtinRules} 條。`,'',
 `總計 ${t.n} 句：正確 ${t.correct}（${t.correctRate}）、未辨識 ${t.unrecognized}（${t.unrecognizedRate}）、誤判 ${t.wrong}（${t.wrongRate}）。`,
 `正確句中：向度相符 ${report.dimensionCheck['向度相符']}、規則未指定向度 ${report.dimensionCheck['未指定向度']}、向度不同 ${report.dimensionCheck['向度不同']}。另有 ${report.partialUnknown} 句只辨識到一部分子句。`,'',
 '## 依向度與方向',table('向度／方向',report.byDimensionDirection),
 '## 依向度',table('向度',report.byDimension),'## 依方向',table('方向',report.byDirection),
 '## 依時間性',table('時間性',report.byTime),'## 依是否含否定詞',table('否定',report.byNegation),
 '## 未辨識句的主題分布','','| 主題 | 未辨識句數 | 例 |','| --- | --- | --- |',...report.unrecognizedThemes.map(x=>`| ${x.theme} | ${x.count} | ${x.examples.join('／')} |`),'',
 '## 誤判明細（全部）','','| 編號 | 句子 | 類型 | 引擎輸出（肯定／期許） |','| --- | --- | --- | --- |',
 ...results.filter(r=>kind(r)==='誤判').map(r=>`| ${r.id} | ${r.text} | ${r.result.replace('誤判：','')} | ${r.got.positives.join('、')||'—'}／${r.got.goals.join('、')||'—'} |`),'',
 '未辨識句與逐句結果見 `eval-results.tsv`。',''].join('\n');
writeFileSync(join(OUT,'eval-report.md'),md);
writeFileSync(join(OUT,'eval-results.tsv'),['id\t向度\t方向\t時間性\t句子\t期望\t結果\t向度檢查\t肯定\t期許',
 ...results.map(r=>[r.id,r.dim,r.direction,r.time,r.text,r.expected,r.result,r.dimState,r.got.positives.join('、'),r.got.goals.join('、')].join('\t'))].join('\n')+'\n');
console.log(JSON.stringify({total:report.total,wrongTypes:report.wrongTypes,dimensionCheck:report.dimensionCheck,partialUnknown:report.partialUnknown,byDirection:report.byDirection,byDimension:report.byDimension},null,1));
