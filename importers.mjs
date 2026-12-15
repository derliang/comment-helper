import {newId,seatCompare} from './advanced.mjs';
import {asFiveSlots} from './five-rating.mjs';
import {dims,levels,length} from './engine.mjs';
import {openerFromComment} from './portrait-nlg.mjs';
const clean=v=>String(v??'').normalize('NFKC').replace(/\s+/g,'').trim();
const text=v=>String(v??'').trim();
// Decode an uploaded text file. Excel on zh-TW Windows writes CSV as Big5 (CP950), not UTF-8, and reading that as UTF-8 silently
// produced U+FFFD names and lost columns (issue #38). Try strict UTF-8 first, then Big5; refuse anything that still has U+FFFD.
export function decodeText(buffer){
 const u8=buffer instanceof Uint8Array?buffer:new Uint8Array(buffer);let t;
 if(u8.length>=2&&u8[0]===0xFF&&u8[1]===0xFE)t=new TextDecoder('utf-16le').decode(u8.subarray(2));
 else if(u8.length>=2&&u8[0]===0xFE&&u8[1]===0xFF)t=new TextDecoder('utf-16be').decode(u8.subarray(2));
 else{try{t=new TextDecoder('utf-8',{fatal:true}).decode(u8);}catch{try{t=new TextDecoder('big5').decode(u8);}catch{t='�';}}}
 t=t.replace(/^﻿/,'');
 if(t.includes('�'))throw Error('檔案編碼無法辨識（不是 UTF-8 或 Big5），內含無法解讀的字元。請在 Excel 另存為「CSV UTF-8」，或改用 .xlsx 匯入。');
 return t;
}
const header=v=>clean(v).toLowerCase().replace(/\(5[-–~至]1\)$/,'').replace(/\(1[-–~至]5\)$/,'');
const fields={seat:['座號','seat'],name:['姓名','學生姓名','name'],studentId:['學號','studentid']};
export const seatKey=v=>/^\d+$/.test(clean(v))?String(Number(clean(v))):clean(v);
export const score=v=>{const raw=clean(v).replace('須再加油','需再加油'),s=['優良','良好','尚可'].includes(raw)?'表現'+raw:raw;if(levels.includes(s))return levels.indexOf(s)+1;return /^[1-5]$/.test(s)?Number(s):null;};
const newRecord=(seat,name,studentId='')=>({id:newId(),seat:clean(seat),name:text(name),studentId:clean(studentId),scores:Array(6).fill(null),note:'',comment:'',rated:false,confirmed:false,legacy:{}});
const reviewLegacy=r=>{if(r.legacyDailyScore!=null&&r.comment){r.manualDraft=true;r.stale=true;r.semanticChecked=false;r.qualityChecked=false;}return r;};
// 匯入列號與工作表序號，只供錯誤訊息使用，不寫進學生資料（#73 G7）。
const rowOf=new WeakMap(),sheetOf=new WeakMap();
const append=(a,b)=>[...new Set([a,b].filter(Boolean))].join('；');
// `skipped` (optional array) collects rows that had a name but were dropped because the seat is blank / not a positive integer (issue #41).
const seatProblem=v=>{const c=clean(v);return !c?'座號空白':!/^\d+$/.test(c)?'座號「'+c+'」不是純數字':Number(c)>0?'':'座號須大於 0';};
// A header-less row may be "學號 座號 姓名", "座號 姓名", "姓名", in any cell/space/tab/comma split (issue: pasting 學號 failed).
// Digits of 5+ are 學號, digits of 1–4 are 座號 (the first one wins), the remaining text is the name. No seat → row order.
export function looseRecord(r,i=0){
 let seat='',studentId='';const words=[];
 // 多格資料的第一格若夾雜數字與文字（例如「甲01」），視為有問題的座號，交給 seatProblem 回報，不併進姓名（issue #41）。
 const first=r.length>1?text(r[0]).normalize('NFKC'):'';
 if(first&&/\d/.test(first)&&!/^\d+$/.test(first)&&!/\s/.test(first)){seat=first;r=r.slice(1);}
 const tokens=r.flatMap(v=>text(v).normalize('NFKC').split(/[\s,，、;；\t]+/u)).filter(Boolean);
 for(const t of tokens){if(/^\d+$/.test(t)){if(t.length>=5){if(!studentId)studentId=t;}else if(!seat)seat=t;}else words.push(t);}
 const name=words.join(/[A-Za-z]/.test(words.join(''))?' ':'');
 return newRecord(seat||i+1,name,studentId);
}
// 正文欄：先精確比對正式欄名；其他含「評語」的欄名要排除狀態／字數等輔助欄（#60：內部紀錄的「評語狀態」排在「評語」前面）。
const commentColumn=h=>{for(const k of ['評語','學生評語','期末評語','正式評語']){const i=h.indexOf(k);if(i>=0)return i;}return h.findIndex(v=>/評語/.test(v)&&!/評語.{0,2}(狀態|字數|覆核|版本|檢查)/.test(v));};
// 從 Word、PDF、LINE 複製的名單常是「學號 姓名」擠在同一格：整列每個字都是欄名時，當成欄名列並依空白拆欄（#127）。
const splitCells=r=>r.flatMap(v=>text(v).split(/[\s,，、;；\t]+/u)).filter(Boolean);
function spacedHeader(rows){
 const fi=rows.findIndex(r=>r.some(v=>text(v)));if(fi<0)return null;const h=splitCells(rows[fi]),known=[...fields.seat,...fields.name,...fields.studentId];
 if(h.length<2||!h.every(t=>known.includes(header(t)))||!h.some(t=>fields.name.includes(header(t))))return null;
 const ni=h.findIndex(t=>fields.name.includes(header(t)));
 return [h,...rows.slice(fi+1).map(r=>{const t=splitCells(r),extra=t.length-h.length;return extra>0?[...t.slice(0,ni),t.slice(ni,ni+extra+1).join(' '),...t.slice(ni+extra+1)]:t;})];
}
export function parseSheet(rows,{allowNames=false,skipped=null}={}){
 const hi=rows.findIndex(r=>r.some(v=>fields.name.includes(header(v))));
 if(hi<0){const spaced=spacedHeader(rows);if(spaced)return parseSheet(spaced,{allowNames,skipped});if(!allowNames)return [];return rows.map((r,row)=>({r,row})).filter(({r})=>r.some(v=>text(v))).map(({r,row},i)=>{const o=looseRecord(r,i);o.row=row;return o;}).filter(o=>{const row=o.row;delete o.row;rowOf.set(o,row+1);if(!o.name)return false;const why=seatProblem(o.seat);if(why){skipped?.push({row:row+1,name:o.name,reason:why});return false;}return true;});}
 const h=rows[hi].map(header),find=keys=>h.findIndex(v=>keys.includes(v));const ni=find(fields.name),si=find(fields.seat),ii=find(fields.studentId),ci=commentColumn(h);
 return rows.slice(hi+1).map((r,k)=>({r,row:hi+1+k})).filter(({r,row})=>{if(!text(r[ni])||fields.name.includes(header(r[ni])))return false;if(si>=0){const why=seatProblem(r[si]);if(why){skipped?.push({row:row+1,name:text(r[ni]),reason:why});return false;}}return true;}).map(({r,row},i)=>{
  const o=newRecord(si>=0?r[si]:i+1,r[ni],ii>=0?r[ii]:'');rowOf.set(o,row+1);
  o.scores=dims.map((d,j)=>{if(j===0)return null;const k=find([d]);return k>=0?score(r[k]):null;});
  const retired=find(['日常生活表現','日常表現']);if(retired>=0)o.legacyDailyScore=score(r[retired]);
  o.comment=ci>=0?text(r[ci]):'';
  // Word 匯出的佔位字、完整 Excel 的「尚未生成」都不是評語；「待更新」匯回後仍要標成待更新（#129、#130）。
  const si2=find(['評語狀態']),status=si2>=0?clean(r[si2]):'';if(/^[（(]尚未評[)）]$/.test(clean(o.comment))||status==='尚未生成')o.comment='';
  const opener=openerFromComment(o.comment);if(opener)o.opener=opener;
  if((o.legacyDailyScore!=null||status==='待更新')&&o.comment){o.manualDraft=true;o.stale=true;o.semanticChecked=false;o.qualityChecked=false;}
  // 只有一個中性觀察欄（補充觀察、個別觀察、補充資料、備註）時放原文；「需要改進的地方」這類欄名帶語意，保留欄名。同名前綴（補充觀察：補充觀察：…）在匯入時去掉，來回匯出入不會越疊越多（#129）。
  const noteCols=h.map((v,k)=>/^(性格特點|需要改進的地方|補充觀察|個別觀察|補充資料|備註)$/.test(v)?k:-1).filter(k=>k>=0);
  const noteText=k=>{let t=text(r[k]);const p=new RegExp('^(?:'+h[k]+'[:：]\\s*)+');return t.replace(p,'');};
  o.note=noteCols.length===1&&/^(補充觀察|個別觀察|補充資料|備註)$/.test(h[noteCols[0]])?noteText(noteCols[0]):noteCols.map(k=>noteText(k)?`${h[k]}：${noteText(k)}`:'').filter(Boolean).join('；');
  for(const [k,v] of h.entries())if(/^(學習態度|品格人際|責任自律|潛能特質|情緒應對|學業努力程度)$/.test(v)&&text(r[k]))o.legacy[v]=text(r[k]);
  return o;
 });
}
// Word 名單跨頁會拆成兩張表，第二張沒有欄名列：欄數相同就沿用前一張的欄名（#128）。
export function carryHeaders(tables){let last=null;return tables.map(rows=>{const hi=rows.findIndex(r=>r.some(v=>fields.name.includes(header(v))));if(hi>=0){last=rows[hi];return rows;}const first=rows.find(r=>r.some(v=>text(v)));return last&&first&&first.length===last.length?[last,...rows]:rows;});}
export function mergeSheets(sheets,{allowNames=false,skipped=null}={}){
 const out=[],dup=new Map(),where=o=>(sheets.length>1&&sheetOf.has(o)?'第 '+(sheetOf.get(o)+1)+' 張工作表':'')+(rowOf.has(o)?'第 '+rowOf.get(o)+' 列 ':'')+o.name;
 for(const [si,rows] of sheets.entries()){for(const r of parseSheet(rows,{allowNames:allowNames&&sheets.length===1,skipped})){sheetOf.set(r,si);
  const existing=out.find(x=>r.studentId&&x.studentId?clean(x.studentId).toUpperCase()===clean(r.studentId).toUpperCase():seatKey(x.seat)===seatKey(r.seat)&&clean(x.name)===clean(r.name));
  if(!existing){const clash=out.find(x=>seatKey(x.seat)===seatKey(r.seat));if(clash){const k=seatKey(r.seat);if(!dup.has(k))dup.set(k,[where(clash)]);dup.get(k).push(where(r));continue;}out.push(r);continue;}
   if(clean(existing.name)!==clean(r.name)||seatKey(existing.seat)!==seatKey(r.seat))throw Error('匯入資料身分衝突：'+existing.seat+' '+existing.name+'／'+r.seat+' '+r.name+'，請核對學號與座號');
  if(skipped){const found=[];existing.scores.forEach((v,i)=>{if(v!=null&&r.scores[i]!=null&&v!==r.scores[i])found.push((dims[i]||'向度'+i)+' '+v+'→'+r.scores[i]);});if(existing.comment&&r.comment&&clean(existing.comment)!==clean(r.comment))found.push('評語不同');if(found.length)(skipped.conflicts??=[]).push(existing.seat+' '+existing.name+'：'+found.join('、')+'（保留先出現的值，後出現的值未採用）');}existing.studentId||=r.studentId;existing.legacyDailyScore??=r.legacyDailyScore;existing.scores=existing.scores.map((v,i)=>v??r.scores[i]);existing.note=append(existing.note,r.note);existing.legacy={...existing.legacy,...r.legacy};if(!existing.comment&&r.comment){existing.comment=r.comment;if(r.opener)existing.opener=r.opener;if(r.stale){existing.stale=true;existing.manualDraft=true;existing.semanticChecked=false;existing.qualityChecked=false;}}
 }}
 // 一次列出全部重複座號與列號（#73 G7），老師不必改一個、匯一次、再看下一個。
 if(dup.size)throw Error('匯入名單座號衝突：同一座號有不同學生，請修正後重新匯入（共 '+dup.size+' 組）\n'+[...dup].map(([k,list])=>'座號 '+k+'：'+list.join('、')).join('\n'));
 return out.sort(seatCompare);
}
// A printed school report has one pupil across five physical rows, with split ID and comment fragments.
export function parseReportTables(tables){const result=[];for(const rows of tables){if(!rows.some(r=>/日常生活表現|整潔習慣/.test(clean(r[3])))||!rows.some(r=>clean(r[3])==='評量'))continue;let current=null;for(const row of rows){const r=row.map(text);if(/^\d+$/.test(clean(r[0]))&&text(r[2])){current=newRecord(r[0],r[2],r[1]);result.push(current);}else if(current&&/^\d+$/.test(clean(r[1])))current.studentId+=clean(r[1]);if(!current)continue;
 const m=clean(r[3]).match(/^(.+?)[:：](.+)$/);if(m){const j=dims.indexOf(m[1]);if(j>0)current.scores[j]=score(m[2]);else if(['日常生活表現','日常表現'].includes(m[1]))current.legacyDailyScore=score(m[2]);}if(r[7])current.comment+=r[7].replace(/\s+/g,'');
 }}return result.map(reviewLegacy);}
// 歷史評語逐張工作表各自讀，不合併成一生一列、也不做座號衝突檢查；去重交給 mergeHistory（#126）。
export function historySheets(sheets){return sheets.flatMap(rows=>parseSheet(rows));}
export function historyEntries(records,source=''){return records.filter(r=>r.comment).map(r=>({comment:r.comment,studentId:r.studentId||'',seat:r.seat||'',name:r.name||'',source,scores:Array.isArray(r.scores)?[...r.scores]:[],note:r.note||'',legacy:{...(r.legacy||{})},legacyDailyScore:r.legacyDailyScore??null}));}
export function mergeHistory(old,entries){const key=r=>[r.source||'',r.name||'',seatKey(r.seat),clean(r.comment)].join('|');const out=old.map(r=>({...r})),index=new Map();for(const x of out){const k=key(x);if(!index.has(k))index.set(k,[]);index.get(k).push(x);}for(const r of entries){if(!r.comment)continue;const k=key(r),existing=(index.get(k)||[]).find(x=>!x.studentId||!r.studentId||clean(x.studentId)===clean(r.studentId));if(existing){existing.studentId||=r.studentId;existing.legacyDailyScore??=r.legacyDailyScore;if(Array.isArray(r.scores)&&!existing.ratingMigrationWarning){let prior=[],next=null;try{prior=asFiveSlots(existing.scores);}catch{if(Array.isArray(existing.scores)&&existing.scores.length)existing.legacyUnmappedScores??=[...existing.scores];}try{next=asFiveSlots(r.scores);}catch{if(r.scores.length)existing.legacyUnmappedScores??=[...r.scores];}if(next)existing.scores=next.map((v,i)=>prior[i]??v);}existing.note||=r.note;existing.legacy={...r.legacy,...existing.legacy};continue;}const added={...r};out.push(added);if(!index.has(k))index.set(k,[]);index.get(k).push(added);}return out;}

// Human-readable summary of skipped rows for the import preview / confirmation.
export function skippedSummary(skipped,max=8){if(!skipped?.length)return '';const shown=skipped.slice(0,max).map(x=>'第 '+x.row+' 列 '+x.name+'（'+x.reason+'）').join('、');return '略過 '+skipped.length+' 列：'+shown+(skipped.length>max?'…等':'')+'。請補上座號後重新匯入。';}
// Excel 另存 Big5 CSV 時，Big5 沒有的罕用字（瑀、喆…）會被寫成「?」，解碼不會出錯，只能從姓名察覺（#73 G6）。
export function questionMarkNames(rows,max=8){const bad=rows.filter(r=>/[?？\uFFFD]/.test(String(r.name??'')));if(!bad.length)return '';return bad.length+' 位姓名含「?」：'+bad.slice(0,max).map(r=>r.seat+' '+r.name).join('、')+(bad.length>max?'…等':'')+'。這通常是 Excel 另存 Big5 CSV 時無法表示的罕用字，請在 Excel 另存為「CSV UTF-8」或改用 .xlsx 重新匯入；也可以匯入後到名單管理修正姓名。';}
