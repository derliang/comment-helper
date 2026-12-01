import test from 'node:test';import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {deepGenerate,alsoClause,semesterAlsoInventory,repeatedStockEnding} from '../deep-nlg.mjs';
// 改進計畫 P2（docs/design/COMMENT-STRUCTURE.md〈15〉）：3 分段語法、句尾套語去重、負向說法改寫。
// 只用合成評分與合成觀察句，沒有真實學生資料。

// 「也」後面直接接主題名詞就是病句（原例：「能配合基本生活常規，也整潔習慣已有基本表現」）。
const topicAfterAlso=/，也(?:整潔習慣|整潔方面|班級服務|自我管理|自律表現|日常生活|日常言行|日常禮節|日常誠信|生活常規|生活上|平時生活|待人誠信|與人應對|應對進退|言行誠懇|言談應對|近期表現|守時情形|學習成果|排隊|用餐時|集合時|餐後|說話|上課|遇到問題|個性)/;

test('P2 語法：所有向度、3～5 分與內建觀察的「也」組合都不把「也」放在主題名詞前',()=>{
 const inv=semesterAlsoInventory();
 assert.ok(inv.length>1000,'掃描組合數 '+inv.length);
 const bad=inv.filter(h=>topicAfterAlso.test(h.text));
 assert.deepEqual(bad.slice(0,5),[],'共 '+bad.length+' 筆病句');
 // 3 分段每一個主題型說法都要被改成「主題＋也＋述語」。
 for(const [phrase,expected] of [['整潔習慣已有基本表現','整潔習慣也已有基本表現'],['班級服務已有基本表現','班級服務也已有基本表現'],['自我管理已有基本表現','自我管理也已有基本表現'],['日常生活大致有序','日常生活也大致有序'],['待人誠信大致合宜','待人誠信也大致合宜'],['日常言行大致合宜','日常言行也大致合宜'],['與人應對大致合宜','與人應對也大致合宜']])
  assert.equal(alsoClause({phrase,source:'等第',grade:3}),expected);
 // 動詞起頭的說法照舊前加「也」；觀察句必須逐字保留，主題型觀察不產生「也」版本。
 assert.equal(alsoClause({phrase:'大致能維持周遭整潔',source:'等第',grade:3}),'也大致能維持周遭整潔');
 assert.equal(alsoClause({phrase:'能主動向人問好',source:'觀察'}),'也能主動向人問好');
 assert.equal(alsoClause({phrase:'上課能維持秩序',source:'觀察'}),null);
 assert.equal(alsoClause({phrase:'亦能重視誠信',source:'等第',grade:4}),null);
});

test('P2 語法：原本出錯的 333333 不再產生「也＋主題名詞」',()=>{
 const r=deepGenerate([3,3,3,3,3,3],'',[],{});
 assert.equal(r.source,'deep');assert.deepEqual(r.issues,[]);
 assert.doesNotMatch(r.comment,topicAfterAlso);
 assert.doesNotMatch(r.comment,/也整潔習慣/);
});

// 〈12〉掃出並決定改寫的負向說法（文件寫 11 條，表內實列 14 句），加上實作時另外找到、同樣含明確負向詞的 2 句。
const rewritten=['守時習慣仍不穩定','整潔責任的落實仍不穩定','團體規範的遵行仍不穩定','學習責任的落實仍不穩定','人際互動仍不夠穩定','自律習慣仍不夠穩定','守約表現仍不夠穩定','專注的習慣仍不夠穩定','學習習慣仍不夠穩定','學習專注度仍不夠穩定','時間管理仍有不足','面對自身責任仍有不足','整潔工作仍未能確實完成','履行承諾仍不夠確實','遵守團體規範仍有不足','分內工作的落實仍不穩定'];
// 只檢查使用者已確認的明確負向詞「不」「缺乏」「差」「無法」（完整清單尚未確認，不自行擴大）。
// 〈12〉決定保留的無害用法：不同（意見／想法／立場）、差異；另「不過，」是語氣轉折詞，不是負向評價。
const explicitNegative=text=>String(text).replace(/不同|不過|差異/g,'').match(/不|缺乏|差|無法/g);

test('P2 負向說法：引擎原始碼不再含 16 句舊說法，評語字串不含明確負向詞',()=>{
 const src=readFileSync(new URL('../deep-nlg.mjs',import.meta.url),'utf8');
 for(const s of rewritten)assert.ok(!src.includes("'"+s+"'")&&!src.includes('"'+s+'"'),'仍有：'+s);
 // 掃所有中文字串常值（排除正規表達式與非評語的介面／狀態訊息）。
 const nonOutput=new Set(['樣本不足或偏好未集中','不限向度']);
 const literals=[...src.matchAll(/'([^'\n]*[一-鿿][^'\n]*)'|"([^"\n]*[一-鿿][^"\n]*)"/g)].map(m=>m[1]??m[2]).filter(s=>!/[\\|()[\]]/.test(s)&&!nonOutput.has(s));
 assert.ok(literals.length>500,'掃描字串數 '+literals.length);
 assert.deepEqual(literals.filter(explicitNegative),[]);
});

test('P2 負向說法：合成的負向觀察仍產生提醒，但評語不含明確負向詞',()=>{
 for(const [scores,note] of [[[4,4,4,4,4,4],'上課常常遲到'],[[4,2,4,4,4,4],'常忘記打掃'],[[4,4,4,2,4,4],'常常未完成值日工作'],[[4,4,4,4,2,4],'常常說謊'],[[4,4,4,4,4,4],'常常分心'],[[4,4,4,4,4,2],'常常違規使用手機']]){
  const r=deepGenerate(scores,note,[],{});
  assert.equal(r.source,'deep',note);assert.deepEqual(r.issues,[],note);
  assert.equal(explicitNegative(r.comment),null,note+'：'+r.comment);
  for(const s of rewritten)assert.ok(!r.comment.includes(s),r.comment);
 }
});

test('P2 句尾套語：只擋同一則內兩個分句以同一套語收尾',()=>{
 assert.equal(repeatedStockEnding('待人有禮；守時觀念仍須加強，學習專注仍須加強，期許能培養規律的習慣。'),'加強');
 assert.equal(repeatedStockEnding('待人有禮；自律習慣仍可更穩定，期許能養成好習慣，日常表現將更加穩定。'),'穩定');
 // 不比人更嚴：一般描述與套語同字不算（「成熟穩定」不是套語）；不同套語也不算。
 assert.equal(repeatedStockEnding('日常生活表現成熟穩定；期許能逐步建立整理習慣，使整潔與責任的表現更為穩定。'),'');
 assert.equal(repeatedStockEnding('待人有禮；守時仍須改善，盼能加強時間管理，與同學的相處將更為融洽。'),'');
 // 生成結果一律通過這條規則。
 for(const s of ['444444','222222','432143'])
  assert.equal(repeatedStockEnding(deepGenerate(s.split('').map(Number),'上課常常遲到，常常分心',[],{}).comment),'',s);
});
