// 匯出檔的版面（docs/design/DESIGN.md〈5〉匯出檔）：Excel 與 Word 都有標題區、班級、匯出時間（台北）與人數。
// 不依賴瀏覽器：只產生檔案內容（字串），由 app.mjs 用 JSZip 封裝；SheetJS 社群版不能寫儲存格樣式，所以 Excel 自己組 XML。
import {fiveScores} from './five-rating.mjs';
const X=v=>String(v??'').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f\ufffe\uffff]|[\ud800-\udbff](?![\udc00-\udfff])|(?<![\ud800-\udbff])[\udc00-\udfff]/g,'');
export function taipeiStamp(ms=Date.now()){
 const p=Object.fromEntries(new Intl.DateTimeFormat('en-CA',{timeZone:'Asia/Taipei',year:'numeric',month:'2-digit',day:'2-digit',hour:'2-digit',minute:'2-digit',hourCycle:'h23'}).formatToParts(ms).map(x=>[x.type,x.value]));
 return p.year+'-'+p.month+'-'+p.day+' '+p.hour+':'+p.minute+'（台北）';
}
// rows：全班每位學生；ok 代表評語可正式使用。班級人數、已有評語、尚未完成都由這裡算，Excel 與 Word 用同一組數字。
export function exportSummary(name,rows,stamp=taipeiStamp()){
 const total=rows.length,ready=rows.filter(r=>r.ok).length;
 return {name,stamp,total,ready,pending:total-ready,hasId:rows.some(r=>r.studentId)};
}
const statusOf=r=>r.ok?'已評':r.complete?'待檢查':'尚未評';
const cjkLen=s=>[...String(s||'')].length;
// ---------- Excel ----------
const col=i=>String.fromCharCode(65+i);
const STYLE={default:0,title:1,meta:2,head:3,text:4,center:5,gray:6,warn:7,comment:8,s5:9,s4:10,s3:11,s2:12,s1:13,note:14,bar:15,avg:16};
export const xlsxStyles=()=>`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><styleSheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><numFmts count="1"><numFmt numFmtId="164" formatCode="0.0"/></numFmts>
<fonts count="12"><font><sz val="11"/><color rgb="FF17302B"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="16"/><color rgb="FFFFFFFF"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="11"/><color rgb="FFFFFFFF"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="11"/><color rgb="FF17302B"/><name val="Microsoft JhengHei"/></font><font><sz val="10"/><color rgb="FF5B6D67"/><name val="Microsoft JhengHei"/></font><font><sz val="11"/><color rgb="FF17302B"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="11"/><color rgb="FF7D4F0B"/><name val="Microsoft JhengHei"/></font>
<font><b/><sz val="12"/><color rgb="FF15803D"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="12"/><color rgb="FF53782D"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="12"/><color rgb="FF8A6A10"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="12"/><color rgb="FFB45309"/><name val="Microsoft JhengHei"/></font><font><b/><sz val="12"/><color rgb="FFB91C1C"/><name val="Microsoft JhengHei"/></font></fonts>
<fills count="12"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF14604D"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFEEF6F2"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FF17302B"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFFDF3"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFF3DC"/></patternFill></fill>
<fill><patternFill patternType="solid"><fgColor rgb="FFDCFCE7"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFECFCCB"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFEF9C3"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFFEDD5"/></patternFill></fill><fill><patternFill patternType="solid"><fgColor rgb="FFFEE2E2"/></patternFill></fill></fills>
<borders count="2"><border><left/><right/><top/><bottom/><diagonal/></border><border><left style="thin"><color rgb="FFD6DEDB"/></left><right style="thin"><color rgb="FFD6DEDB"/></right><top style="thin"><color rgb="FFD6DEDB"/></top><bottom style="thin"><color rgb="FFD6DEDB"/></bottom><diagonal/></border></borders>
<cellStyleXfs count="1"><xf numFmtId="0" fontId="0" fillId="0" borderId="0"/></cellStyleXfs>
<cellXfs count="17"><xf numFmtId="0" fontId="0" fillId="0" borderId="0" xfId="0"/>
<xf numFmtId="0" fontId="1" fillId="2" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="5" fillId="3" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="2" fillId="4" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center" wrapText="1"/></xf>
<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="5" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="1" xfId="0" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="6" fillId="6" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf>
<xf numFmtId="0" fontId="5" fillId="5" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment vertical="top" wrapText="1"/></xf>
<xf numFmtId="0" fontId="7" fillId="7" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="8" fillId="8" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="9" fillId="9" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="10" fillId="10" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="11" fillId="11" borderId="1" xfId="0" applyFont="1" applyFill="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="center"/></xf>
<xf numFmtId="0" fontId="4" fillId="0" borderId="0" xfId="0" applyFont="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="0" fontId="6" fillId="6" borderId="0" xfId="0" applyFont="1" applyFill="1" applyAlignment="1"><alignment vertical="center"/></xf>
<xf numFmtId="164" fontId="5" fillId="0" borderId="1" xfId="0" applyNumberFormat="1" applyFont="1" applyBorder="1" applyAlignment="1"><alignment horizontal="center" vertical="top"/></xf></cellXfs>
<cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`;
const cell=(r,c,spec)=>{const ref=col(c)+r,{v,s=0}=typeof spec==='object'&&spec!==null&&'v' in spec?spec:{v:spec};
 if(v===null||v===undefined||v==='')return `<c r="${ref}" s="${s}"/>`;
 if(typeof v==='number'&&Number.isFinite(v))return `<c r="${ref}" s="${s}"><v>${v}</v></c>`;
 return `<c r="${ref}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${X(v)}</t></is></c>`;};
export function sheetXml({cols,rows,merges=[],freezeRow=0,landscape=false}){
 const body=rows.map((row,i)=>`<row r="${i+1}"${row.ht?` ht="${row.ht}" customHeight="1"`:''}>${row.cells.map((c,j)=>cell(i+1,j,c)).join('')}</row>`).join('');
 return `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetPr><pageSetUpPr fitToPage="1"/></sheetPr><sheetViews><sheetView workbookViewId="0" showGridLines="0">${freezeRow?`<pane ySplit="${freezeRow}" topLeftCell="A${freezeRow+1}" activePane="bottomLeft" state="frozen"/>`:''}</sheetView></sheetViews><sheetFormatPr defaultRowHeight="20"/><cols>${cols.map((w,i)=>`<col min="${i+1}" max="${i+1}" width="${w}" customWidth="1"/>`).join('')}</cols><sheetData>${body}</sheetData>${merges.length?`<mergeCells count="${merges.length}">${merges.map(m=>`<mergeCell ref="${m}"/>`).join('')}</mergeCells>`:''}<printOptions horizontalCentered="1"/><pageMargins left="0.5" right="0.5" top="0.6" bottom="0.6" header="0.3" footer="0.3"/><pageSetup paperSize="9" orientation="${landscape?'landscape':'portrait'}" fitToWidth="1" fitToHeight="0"/><headerFooter><oddFooter>&amp;C第 &amp;P 頁，共 &amp;N 頁</oddFooter></headerFooter></worksheet>`;
}
// 把多張工作表組成 xlsx 的檔案清單 {路徑: 內容}。
export function xlsxFiles(sheets){
 const n=sheets.length,f={};
 f['[Content_Types].xml']=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/>${sheets.map((_,i)=>`<Override PartName="/xl/worksheets/sheet${i+1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join('')}<Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/></Types>`;
 f['_rels/.rels']=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>`;
 const titles=sheets.map((s,i)=>s.printTitleRow?`<definedName name="_xlnm.Print_Titles" localSheetId="${i}">'${X(s.name)}'!$${s.printTitleRow}:$${s.printTitleRow}</definedName>`:'').join('');
 f['xl/workbook.xml']=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets>${sheets.map((s,i)=>`<sheet name="${X(s.name)}" sheetId="${i+1}" r:id="rId${i+1}"/>`).join('')}</sheets>${titles?`<definedNames>${titles}</definedNames>`:''}</workbook>`;
 f['xl/_rels/workbook.xml.rels']=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">${sheets.map((_,i)=>`<Relationship Id="rId${i+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet${i+1}.xml"/>`).join('')}<Relationship Id="rId${n+1}" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/styles" Target="styles.xml"/></Relationships>`;
 f['xl/styles.xml']=xlsxStyles();
 sheets.forEach((s,i)=>{f[`xl/worksheets/sheet${i+1}.xml`]=sheetXml(s);});
 return f;
}
// 列高依評語字數與欄寬計算（#73 G3）：Excel 欄寬單位約等於一個英數字寬，中文與全形字約佔 2 個單位。
// 可用寬度扣掉儲存格內距並留一成餘裕（英文單字換行、字型差異）；寧可列高多一點，也不讓列印與轉 PDF 切掉第二行。
export const textUnits=s=>[...String(s??'')].reduce((n,ch)=>n+(ch.codePointAt(0)>0x2e7f?2:1),0);
export function cellLines(text,width){const t=String(text??'');if(!t)return 0;const cap=Math.max(1,Math.floor((width-1)*0.9));return t.split(/\r?\n/).reduce((n,p)=>n+Math.max(1,Math.ceil(textUnits(p)/cap)),0);}
export const LINE_PT=16;
export const heightFor=(text,width)=>Math.max(20,cellLines(text,width)*LINE_PT+4);
// 期末評語：給老師一位一位貼進成績系統。評語單獨一格；沒有評語的學生也保留一列，座號才對得上。
export function finalSheet(sum,rows){
 const withId=sum.hasId,heads=[...(withId?['學號']:[]),'座號','姓名','評語','字數','狀態'],last=heads.length-1,wc=36+0;
 const cw=[...(withId?[12]:[]),8,12,72,8,10],commentCol=heads.indexOf('評語'),W=cw[commentCol];
 const blank=n=>Array.from({length:n},()=>({v:'',s:STYLE.meta}));
 const out=[{ht:32,cells:[{v:sum.name+'　期末評語',s:STYLE.title},...Array.from({length:last},()=>({v:'',s:STYLE.title}))]},
  {ht:24,cells:[{v:`匯出時間 ${sum.stamp}　·　全班 ${sum.total} 位　·　已有評語 ${sum.ready} 位　·　尚未完成 ${sum.pending} 位`,s:STYLE.meta},...blank(last)]},
  {ht:20,cells:[{v:'評語欄一格一位，點選儲存格即可複製。',s:STYLE.note},...Array.from({length:last},()=>({v:'',s:STYLE.note}))]},
  {ht:24,cells:heads.map(h=>({v:h,s:STYLE.head}))}];
 for(const r of rows){const text=r.ok?r.comment:'';out.push({ht:heightFor(text,W),cells:[...(withId?[{v:r.studentId||'',s:STYLE.gray}]:[]),{v:r.seat,s:STYLE.center},{v:r.name,s:STYLE.text},{v:text,s:STYLE.comment},{v:r.ok?cjkLen(text):'',s:r.ok?STYLE.center:STYLE.gray},{v:statusOf(r),s:r.ok?STYLE.center:STYLE.warn}]});}
 return {name:'期末評語',cols:cw,rows:out,merges:['A1:'+col(last)+'1','A2:'+col(last)+'2','A3:'+col(last)+'3'],freezeRow:4,printTitleRow:4,landscape:false};
}
// 教師內部紀錄：含分數、觀察與評語，不給學生與家長。
export function internalSheet(sum,rows,average){
 const dimsShort=['整潔習慣','禮節','班級服務','待人誠信','自律自重'];
 const heads=['學號','座號','姓名',...dimsShort,'平均','補充觀察','評語狀態','評語'],last=heads.length-1;
 const cw=[12,8,12,...dimsShort.map(()=>9),8,34,11,60];
 const avgs=rows.map(r=>average(fiveScores(r.scores))).filter(v=>v!==null),classAvg=avgs.length?Math.round(avgs.reduce((a,b)=>a+b,0)/avgs.length*10)/10:'—';
 const fill=(t,n)=>[{v:t,s:n},...Array.from({length:last},()=>({v:'',s:n}))];
 const out=[{ht:32,cells:fill(sum.name+'　教師內部紀錄',STYLE.title)},{ht:22,cells:fill('教師內部紀錄，請勿提供學生或家長。',STYLE.bar)},{ht:24,cells:fill(`匯出時間 ${sum.stamp}　·　全班 ${sum.total} 位　·　已有評語 ${sum.ready} 位　·　班級平均 ${classAvg}`,STYLE.meta)},{ht:36,cells:heads.map(h=>({v:h,s:STYLE.head}))}];
 for(const r of rows){const avg=average(fiveScores(r.scores));out.push({ht:Math.max(heightFor(r.comment,cw[cw.length-1]),heightFor(r.note,cw[heads.indexOf('補充觀察')])),cells:[{v:r.studentId||'',s:STYLE.gray},{v:r.seat,s:STYLE.center},{v:r.name,s:STYLE.text},...fiveScores(r.scores).map(v=>({v:v??'',s:v?STYLE['s'+v]:STYLE.gray})),{v:avg===null?'':avg,s:STYLE.avg},{v:r.note||'',s:STYLE.text},{v:r.statusText||statusOf(r),s:r.ok?STYLE.center:STYLE.warn},{v:r.comment||'',s:STYLE.comment}]});}
 return {name:'評分總表',cols:cw,rows:out,merges:['A1:'+col(last)+'1','A2:'+col(last)+'2','A3:'+col(last)+'3'],freezeRow:4,printTitleRow:4,landscape:true};
}
export function rubricSheet(dims,levels,RUBRIC){
 const out=[{ht:32,cells:[{v:'向度準則',s:STYLE.title},{v:'',s:STYLE.title},{v:'',s:STYLE.title}]},{ht:24,cells:['向度','等第','說明'].map(h=>({v:h,s:STYLE.head}))}];
 dims.forEach((d,i)=>{for(const v of [5,4,3,2,1])out.push({ht:heightFor(RUBRIC[i][5-v],76),cells:[{v:d,s:STYLE.text},{v:v+' '+levels[v-1],s:STYLE['s'+v]},{v:RUBRIC[i][5-v],s:STYLE.text}]});});
 return {name:'向度準則',cols:[16,14,76],rows:out,merges:['A1:C1'],freezeRow:2,printTitleRow:2,landscape:false};
}
// ---------- Word ----------
const wRun=(t,{b=false,sz=24,color='1D1D1D'}={})=>`<w:r><w:rPr><w:rFonts w:ascii="Microsoft JhengHei" w:hAnsi="Microsoft JhengHei" w:eastAsia="Microsoft JhengHei"/>${b?'<w:b/>':''}<w:color w:val="${color}"/><w:sz w:val="${sz}"/><w:szCs w:val="${sz}"/></w:rPr><w:t xml:space="preserve">${X(t)}</w:t></w:r>`;
const wCell=(t,w,{head=false,color,shade,b}={})=>`<w:tc><w:tcPr><w:tcW w:w="${w}" w:type="dxa"/>${head?'<w:shd w:val="clear" w:color="auto" w:fill="14604D"/>':shade?`<w:shd w:val="clear" w:color="auto" w:fill="${shade}"/>`:''}<w:tcMar><w:top w:w="70" w:type="dxa"/><w:left w:w="100" w:type="dxa"/><w:bottom w:w="70" w:type="dxa"/><w:right w:w="100" w:type="dxa"/></w:tcMar></w:tcPr><w:p><w:pPr><w:spacing w:before="0" w:after="0" w:line="320" w:lineRule="auto"/></w:pPr>${wRun(t,{b:head||b,color:head?'FFFFFF':color||'1D1D1D'})}</w:p></w:tc>`;
export function wordFiles(sum,rows){
 const withId=sum.hasId,widths=withId?[1300,800,1500,5500]:[800,1500,6800],heads=[...(withId?['學號']:[]),'座號','姓名','評語'];
 const line=(r)=>`<w:tr><w:trPr><w:cantSplit/></w:trPr>${withId?wCell(r.studentId||'',widths[0],{color:'6A7A75'}):''}${wCell(r.seat,widths[withId?1:0])}${wCell(r.name,widths[withId?2:1])}${wCell(r.ok?r.comment:'（尚未評）',widths[widths.length-1],r.ok?{}:{color:'8A5A0C'})}</w:tr>`;
 const border=['top','left','bottom','right','insideH','insideV'].map(x=>`<w:${x} w:val="single" w:sz="4" w:space="0" w:color="CFD9D5"/>`).join('');
 const doc=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><w:body>`
  +`<w:p><w:pPr><w:spacing w:before="0" w:after="60"/></w:pPr>${wRun(sum.name+'　期末評語',{b:true,sz:38,color:'0E4A3B'})}</w:p>`
  +`<w:p><w:pPr><w:pBdr><w:bottom w:val="single" w:sz="12" w:space="6" w:color="14604D"/></w:pBdr><w:spacing w:before="0" w:after="200"/></w:pPr>${wRun(`匯出時間：${sum.stamp}　　全班 ${sum.total} 位　　已有評語 ${sum.ready} 位　　尚未完成 ${sum.pending} 位`,{sz:22,color:'4B5F59'})}</w:p>`
  +`<w:tbl><w:tblPr><w:tblW w:w="${widths.reduce((a,b)=>a+b,0)}" w:type="dxa"/><w:tblBorders>${border}</w:tblBorders><w:tblLayout w:type="fixed"/></w:tblPr><w:tblGrid>${widths.map(w=>`<w:gridCol w:w="${w}"/>`).join('')}</w:tblGrid>`
  +`<w:tr><w:trPr><w:cantSplit/><w:tblHeader/></w:trPr>${heads.map((h,i)=>wCell(h,widths[i],{head:true})).join('')}</w:tr>${rows.map(line).join('')}</w:tbl>`
  +`<w:sectPr><w:footerReference w:type="default" r:id="rId1"/><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="1134" w:right="1134" w:bottom="1134" w:left="1134" w:header="567" w:footer="567" w:gutter="0"/></w:sectPr></w:body></w:document>`;
 const fld=(code)=>`<w:r><w:fldChar w:fldCharType="begin"/></w:r><w:r><w:instrText xml:space="preserve"> ${code} </w:instrText></w:r><w:r><w:fldChar w:fldCharType="separate"/></w:r>${wRun('1',{sz:20,color:'6A7A75'})}<w:r><w:fldChar w:fldCharType="end"/></w:r>`;
 const footer=`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><w:ftr xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:p><w:pPr><w:pBdr><w:top w:val="single" w:sz="4" w:space="4" w:color="CFD9D5"/></w:pBdr><w:tabs><w:tab w:val="right" w:pos="9638"/></w:tabs></w:pPr>${wRun('智慧評語小幫手 '+(sum.version||''),{sz:20,color:'6A7A75'})}<w:r><w:tab/></w:r>${wRun('第 ',{sz:20,color:'6A7A75'})}${fld('PAGE')}${wRun(' 頁／共 ',{sz:20,color:'6A7A75'})}${fld('NUMPAGES')}${wRun(' 頁',{sz:20,color:'6A7A75'})}</w:p></w:ftr>`;
 return {
  '[Content_Types].xml':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/><Override PartName="/word/footer1.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.footer+xml"/></Types>`,
  '_rels/.rels':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>`,
  'word/_rels/document.xml.rels':`<?xml version="1.0" encoding="UTF-8" standalone="yes"?><Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/footer" Target="footer1.xml"/></Relationships>`,
  'word/document.xml':doc,'word/footer1.xml':footer};
}
