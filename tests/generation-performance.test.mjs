import test from 'node:test';import assert from 'node:assert/strict';
import {deepGenerate,nlgStats} from '../deep-nlg.mjs';
// Issue #35: observations such as 常遲到 used to take 5–10 s per deepGenerate (synchronous, so the page froze).
// Candidate scoring is now lazy by evidence tier and impossible lengths are pruned early; the output must stay byte-identical.
// Wall-clock limits are unreliable on a busy machine (other test files run in parallel), so the cost is pinned with deterministic work counters.
// For 444444 + 常遲到 the old search ran 3.28 M record() attempts and 325 k termStatic() scorings (≈ 8 s); now ≈ 1.4 M and ≈ 67 k.
test('issue #35: candidate search does a bounded amount of work for slow observations',()=>{
 nlgStats.records=0;nlgStats.statics=0;
 const r=deepGenerate([4,4,4,4,4,4],'常遲到，忘記帶課本',[],{});
 assert.equal(r.source,'deep');assert.ok(r.comment&&r.issues.length===0);
 assert.ok(nlgStats.records<2000000,'record() attempts: '+nlgStats.records);
 assert.ok(nlgStats.statics<150000,'termStatic() scorings: '+nlgStats.statics);
 for(const [scores,note] of [[[4,2,4,5,4,4],'常遲到，忘記帶課本'],[[5,4,5,4,2,4],'常遲到，忘記帶課本']]){
  nlgStats.records=0;nlgStats.statics=0;
  const x=deepGenerate(scores,note,[],{});assert.equal(x.source,'deep');assert.ok(x.comment&&x.issues.length===0);
  assert.ok(nlgStats.records<1700000&&nlgStats.statics<150000,scores.join('')+' '+nlgStats.records+' / '+nlgStats.statics);
 }
});
// #68 intentional five-axis ranking baseline; retains exact text and fresh-history regression.
// 2026-12-01 P2: 424544 first updated only because 「守時習慣仍不穩定」 was rewritten (COMMENT-STRUCTURE.md〈15.3〉); ranking unchanged.
const snapshots=[
  {
    "scores": [
      4,
      4,
      4,
      4,
      4,
      4
    ],
    "note": "",
    "history": [
      "待人有禮，也能維持周遭環境整潔；守時習慣仍不穩定。"
    ],
    "first": "班級服務態度良好，也能配合團體生活規範；期許能持續發揮服務精神，讓各項優勢更加穩固。",
    "second": "整潔方面表現良好，也能盡責參與班級事務；希望能持續發揮服務精神，讓各項優勢更加穩固。"
  },
  {
    "scores": [
      4,
      2,
      4,
      5,
      4,
      4
    ],
    "note": "常遲到，忘記帶課本",
    "history": [],
    "first": "熱心投入班級事務，亦能重視誠信；守時習慣仍待鞏固，盼能加強時間管理，並增進生活準備與自我管理的能力。",
    "second": "與人應對合宜，班級服務表現亦良好；守時仍須改善。期許能加強時間管理，並增進生活準備與自我管理的能力。"
  },
  {
    "scores": [
      5,
      5,
      1,
      5,
      2,
      1
    ],
    "note": "重複遲到。重複遲到。",
    "history": [
      "待人有禮，也能維持周遭環境整潔；守時習慣仍不穩定。"
    ],
    "first": "主動維護環境整潔，對班級事務熱心盡責；守時仍須改善。期許能加強時間管理，並逐步練習有禮的應對方式。",
    "second": "整潔習慣值得肯定，對班級事務熱心盡責；值得留意的是，守時方面仍須切實改進，期許能加強時間管理。"
  },
  {
    "scores": [
      5,
      1,
      2,
      1,
      1,
      4
    ],
    "note": "",
    "history": [],
    "first": "能配合團體生活規範；期許能逐步建立整理與維護環境的習慣，使整潔與責任的表現更為穩定。",
    "second": "能配合團體生活規範；希望能培養言行一致與履行承諾的基本責任感，讓彼此的信任更加穩固。"
  },
  {
    "scores": [
      3,
      3,
      2,
      5,
      4,
      2
    ],
    "note": "重複遲到。重複遲到。",
    "history": [],
    "first": "對班級事務熱心盡責，亦能重視誠信；然而，守時仍須改善，期許能加強時間管理，並培養合宜的應對方式。",
    "second": "雖待人誠懇，班級服務表現亦良好，惟守時仍須改善；期許能加強時間管理，並培養合宜的應對方式。"
  },
  {
    "scores": [
      4,
      2,
      1,
      5,
      4,
      4
    ],
    "note": "服務熱心，樂於助人",
    "history": [],
    "first": "熱心投入班級事務，同時也能配合團體生活規範；期許能逐步培養尊重他人與合宜應對的基本態度。",
    "second": "熱心投入班級事務，也能配合團體生活規範；希望能培養合宜的言談與應對習慣，使人我關係更為調和。"
  }
];
test('issue #35: optimised candidate search returns exactly the previous comments (including history re-rank)',()=>{
 for(const x of snapshots){
  const first=deepGenerate(x.scores,x.note,x.history,{});
  assert.equal(first.comment,x.first,x.scores.join('')+' first');
  const second=deepGenerate(x.scores,x.note,[...x.history,first.comment],{});
  assert.equal(second.comment,x.second,x.scores.join('')+' second (history contains the first comment)');
 }
});
