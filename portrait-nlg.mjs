// Experimental NLG 3.0: plan the educational message before realizing it.
// The existing semester parser remains authoritative for observation evidence.
import {dims,complete,length,validate,styleFit,historyFeatures,historyRisk} from './engine.mjs';
import {asFiveSlots,fiveAverage} from './five-rating.mjs';
import {semesterPlan,semesterCoverage,deepGenerate,jointDevelopmentFor,warningToneOf} from './deep-nlg.mjs';
export const PORTRAIT_VERSION='3.6.0';
const themes=[null,'整潔','禮節','服務','誠信','自律'];
// Every cell lists wording variants; index 0 is the original (kept first so existing exports stay recognisable).
// Variants only restate the grade or the generic direction — no new facts. Added for issues #70/#71 (class-wide variety).
const praise=[
 null,
 [['大致能維持周遭整潔','能做到基本的整潔要求','整潔習慣已有基本表現','座位與周遭環境大致能維持整潔','整理工作大致能盡到本分','分內的整理工作大致能完成','周遭環境大致維持得宜'],
  ['能維持座位與周遭環境的整潔','能維持座位與周遭的整潔','座位與周遭環境能維持整潔','能把座位與周遭維持得整潔','平日能維持座位與周遭整潔','周遭環境的整潔能維持良好'],
  ['平日主動維護環境整潔','能主動整理並維護環境整潔','對環境整潔十分用心','總能主動把座位與周遭整理得乾淨整齊','整潔工作做得細心確實','維護周遭環境十分到位','環境整潔維護得相當用心','整理環境主動又細心','周遭環境總是整理得清爽有序']],
 [['與人應對大致合宜','待人接物大致有禮','日常應對大致合宜','與師長同學互動大致得宜','平時應對尚稱得體','待人接物大致合乎禮節','言行舉止大致有禮','與人互動大致合宜','基本禮節大致能做到'],
  ['平日待人有禮','與師長同學相處有禮','應對進退合宜','平日言談舉止合宜有禮','平日應對頗有禮貌','待人接物能顧及禮節','與人互動能以禮相待','言行舉止合宜','應對態度有禮得當'],
  ['待人有禮且應對得宜','對待師長同學謙和有禮','言談舉止得體，應對進退十分合宜','待人謙和有禮，應對從容得體','言談舉止得體且應對合宜','待人接物禮貌周到','應對進退間盡顯良好禮節','待人謙和，禮貌周到','舉止有禮，與人相處得宜','應對有禮，展現良好教養']],
 [['大致能配合班級事務','能參與並配合班級工作','對分配的班級事務大致能完成','班級事務上大致能盡本分','分派的班務大致能配合完成','對班級工作大致能配合','班級交辦的事大致能完成','能大致分擔班級工作'],
  ['能盡責參與班級事務','對分內的班級工作能負責完成','能認真完成班級交辦的工作','平日能負責地參與班級服務','交辦的班務能確實完成','班級事務能盡心完成','對班級工作認真負責','班級服務能踏實做好','能配合班務並確實完成'],
  ['熱心投入班級事務','樂於為班級服務並盡心盡力','主動承擔班級工作，十分盡責','對班級事務熱心主動，值得肯定','主動承擔班級工作且十分盡責','服務班級積極而盡心','總能主動分擔班級事務','為班級服務熱心而負責','班級事務積極投入','樂意為班上付出心力']],
 [['日常言行大致合宜','待人處事大致誠懇','日常言行大致能保持誠實','與人相處大致能言行一致','待人大致能保持真誠','言行大致踏實可信','待人態度大致真誠','大致能誠實面對人與事','與人往來大致守信','言行大致能相符'],
  ['平日待人誠懇','為人誠實，待人真誠','日常言行誠懇踏實','能秉持誠實的態度待人處事','平日言行踏實可信','與人相處真誠踏實','待人真誠可信','做人處事踏實誠懇','能守信用並誠實待人'],
  ['待人誠懇且言行一致','為人正直誠懇，言行一致','言行一致，深受同學信賴','處事誠實可靠，言行一致令人放心','為人正直且處事誠實可靠','待人真誠且信守承諾','言行始終誠實一致','誠懇守信，言行令人信賴','待人誠懇守信','真誠正直，值得信賴','誠實守信，表裡如一']],
 [['大致能配合團體規範','能配合基本的團體規範','生活常規大致能自我約束','日常作息與規範大致能配合','大致能遵守生活常規','平日大致能約束自己','生活作息大致規律','自我管理大致能做到'],
  ['能配合團體生活規範','能遵守團體規範並管理自己','生活作息規律，能自我約束','平日能自我要求，配合團體規範','能按照規範安排生活','平日守規並能約束自己','能自我約束並遵守規範','生活常規表現良好','作息與規範能妥善配合'],
  ['生活上能自律並自我要求','能自律守規並嚴謹要求自己','生活規律，自我管理表現成熟','能自動自發遵守規範，自律性高','生活規律且自我管理成熟','能嚴守規範並妥善管理自己','自我要求高且生活有條理','自律嚴謹，生活有序','能主動守規並妥善安排生活','自我管理成熟穩健']]
];
// 盲測第二輪（取代 R3）：期許要講得具體、語句順；仍守 R2（不斷定沒做到）、R4（不虛構情境）。
const directions=[null,
 ['培養主動整理的習慣','更主動投入整理與清潔工作','把周遭環境整理得更有條理','養成物歸原位的習慣','更細心地完成清潔工作','主動留意座位周圍的整潔','把分內的打掃工作做得更確實','讓座位周圍時時保持清爽','把用過的物品順手歸位'],
 ['增進與人應對的分寸','留意與人應對的用語與態度','在言談應對上多一分體貼與分寸','讓言談舉止更顯得體','在待人接物上多一分用心','練習以更合宜的語氣溝通','主動向師長同學問好致意','說話前多顧及他人的感受','以溫和的語氣表達自己的想法','耐心聽完別人的話再回應'],
 ['更主動承擔班級事務','多參與班級服務並盡好分內的責任','主動認領班級工作並完成到底','更積極參與班級的各項工作','在班級事務上多盡一分力','讓自己成為班級服務的好幫手','主動協助處理班上的大小事','把交辦的工作做得更周到','主動分擔需要人手的班級工作'],
 ['重視言行一致與承諾','更重視說到做到的承諾','在言行一致上更有自我要求','把坦誠踏實落實在日常言行','更用心守住與人的約定','培養更踏實可信的言行','把答應的事確實做到','遇事坦白說出實際情形','讓言行前後保持一致'],
 ['培養穩定的自我管理習慣','建立規律的作息與自我管理','更有自覺地遵守團體規範','在生活作息上更有規劃','把日常事務安排得更有條理','養成自我提醒與反思的習慣','在團體中更懂得自我約束','學習妥善安排時間與作息','讓自我要求持之以恆','按時完成每天該做的事','自動遵守班級的共同約定','把時間用在重要的事情上']];
const outcomes=[null,
 ['讓良好習慣逐步融入日常','讓整潔成為自然的生活習慣','使生活空間更加舒適','讓周遭環境更加整齊','讓身邊的空間清爽宜人','使座位周圍清爽舒適','為大家帶來舒適的環境','讓學習環境更加清爽','使整理工作更有成效','讓良好的環境得以維持','陪伴大家有個舒服的空間','使班級環境更顯整齊','讓大家有舒適的學習空間','為班級帶來清新的氣象','讓自己的好習慣影響他人','使做事更加從容俐落'],
 ['讓彼此相處更加融洽','使人際互動更加和諧','讓與人相處更為自在','使團體氣氛更加融洽','讓彼此溝通更加順暢','使同學相處更加愉快','讓人際關係更加和睦','使彼此的互動更有溫度','讓自己結交更多好朋友','使大家樂於親近與合作','贏得師長與同學的肯定','讓相處的時光更加愉快'],
 ['在團體中發揮自己的力量','在團體中發揮更大的影響力','讓班級運作更加順利','使自己從服務中獲得成長','為團體多盡一份心力','在團體中發揮更多助益','為班級增添一份助力','讓班級氣氛因此更好','使服務的熱忱被大家看見','在服務中累積寶貴經驗','成為班級重要的助力','讓大家感受到這份熱忱','使班級事務推展更順利','從付出中收穫更多成就'],
 ['使彼此的信任更加穩固','使待人處事更值得信賴','讓言行與承諾更為一致','讓自己贏得同學更多信賴','使人際往來更加踏實','讓自己成為值得信任的人','使同學相處更加安心','讓真誠成為待人的底色','使大家放心與自己合作','讓友誼更加長久穩固','讓師長同學更加放心','使班級相處更加和睦'],
 ['讓日常表現更加成熟穩定','使生活安排更有條理','讓自我管理更為穩健','讓每一天的步調更加從容','使生活與學習井然有序','讓自己更能掌握生活節奏','使日常生活更有秩序','讓學習生活更加充實','使每一天過得踏實','讓時間運用更有效率','使做事更有章法','讓自己愈來愈可靠','使學習成果更上層樓','讓目標一步步實現','使自己更加獨立自信','為未來打下良好基礎']];
// 盲測 R10：偏弱學生的收尾。
const hopeTails=['表現會越來越好','漸漸養成好習慣','相信會一天比一天好','一步步看見自己的進步','慢慢累積屬於自己的成長','相信能走得穩健踏實'];
// 盲測 R1：提到的項目 4 分以上時寫成「已經做到」，這裡是接在「繼續保持／期許持續保持」後面的名詞片語。
const maintain=[null,
 ['整理環境的好習慣','主動維護環境的用心','維護周遭整潔的態度','細心整理的好習慣','整潔有序的生活習慣','愛護環境的這份心意'],
 ['謙和有禮的待人態度','合宜得體的應對方式','禮貌周到的好習慣','與人為善的禮貌態度','溫和有禮的說話方式','尊重他人的良好禮節'],
 ['樂於服務班級的熱忱','主動分擔班務的態度','盡心付出的服務精神','熱心服務的好表現','為班級盡心的熱情','認真負責的服務態度'],
 ['誠懇守信的好品格','言行一致的好作風','真誠待人的態度','誠實可靠的處世態度','信守承諾的好習慣','表裡如一的真誠'],
 ['自律有序的生活節奏','自我要求的好態度','規律穩定的生活步調','妥善安排生活的能力','嚴謹自律的好習慣','自動自發的守規態度','成熟穩健的自我管理','井然有序的生活作風']];
const keepLeads=['；繼續保持','。繼續保持','，繼續保持','；期許在往後持續保持','。期許在往後持續保持','；期許持續保持','。期許持續保持','，期許持續保持'];
const keepTails=['定能在團體中發揮更大的影響力','進而成就更好的自己','讓好表現更上一層樓','成為同學的好榜樣','定能成為班上的好榜樣','讓自己的優點持續發光','在團體中帶來正向的影響','讓班級氣氛更加溫暖和諧','一步步成就更出色的自己','讓這份好表現感染身邊同學'];
// 盲測 R8：高分結尾輪替（整段取代期許句）。praise＝結尾自帶的肯定分句數。
const keepEndings=[
 ...['；','。','，'].map(p=>({text:p+'持續追求卓越與好表現'})),
 {text:'；期許持續追求卓越與好表現'},
 {text:'；繼續保持這份用心，定能在團體中發揮更大的影響力'},
 {text:'。繼續保持這份熱忱，定能在團體中發揮更大的影響力'},
 {text:'；期許在現有基礎上精益求精，成就自己'},
 {text:'。期許在現有的好表現上精益求精，成就自己'},
 {text:'，表現值得肯定，期待更上一層樓',praise:1}];
// 盲測 R7、R13：高分時用「、」併多項短優點。[向度]＝[4 分詞, 5 分詞]。
const shortPraise=[null,
 [['維持整潔','勤於整理'],['主動整理環境','用心維護整潔']],
 [['待人有禮','應對合宜'],['謙和有禮','禮貌周到']],
 [['盡責服務','認真服務'],['熱心服務','樂於付出']],
 [['待人誠懇','誠實踏實'],['誠實守信','言行一致']],
 [['遵守規範','生活規律'],['自律有序','嚴以律己']]];
// Growth directions for grades 1 and 2: concrete next steps, never a claim of shortcoming.
const lowDirections=[null,
 [['逐步建立整理習慣','從整理座位開始培養整潔習慣','逐步學習維護周遭的環境','練習把使用過的物品歸位','從每天的小整理開始練習'],['主動完成整潔工作','更用心完成分內的整潔工作','更主動維護座位與周遭的整潔','把分內的打掃工作做得確實','讓座位周圍保持清爽','每天留些時間整理座位']],
 [['逐步練習有禮的應對方式','從日常問候練習有禮的應對','逐步學習尊重他人的說話方式','從日常道謝開始練習禮節','逐步留意與人應對的態度'],['培養合宜的應對方式','在言談之間多一分尊重與體貼','練習以溫和有禮的方式與人應對','留意說話的語氣與用詞','多以尊重的態度回應他人','主動向師長同學問好']],
 [['逐步參與班級事務','從簡單的班級工作開始參與','逐步學習分擔班級工作','從分內的小工作做起','逐步熟悉班級事務的分擔'],['更主動參與班級事務','多參與並分擔班級工作','更負責地完成分內的班級工作','主動協助班級的日常事務','按時完成交辦的班級工作']],
 [['逐步建立言行一致的習慣','從信守小小的約定做起','逐步學習坦誠面對自己的言行','從如實表達開始練習','逐步養成守信的習慣'],['重視言行一致','更重視對他人的承諾','以誠懇踏實的態度待人處事','把答應的事確實做到','以更坦誠的態度與人相處']],
 [['逐步建立自我管理習慣','從規律作息開始練習自我管理','逐步學習遵守團體規範','從按時完成小事開始練習','逐步養成自我提醒的習慣'],['培養自我管理習慣','更自主地安排生活與作息','更穩定地配合團體規範','更有計畫地安排每日作息','持續練習約束自己的言行','按時完成每天該做的事']]];
// COMMENT-STRUCTURE〈9〉: when the best grade is only 2, the affirmation names that dimension but claims willingness, not achievement.
const lowPraise=[null,
 ['願意參與環境整理工作','對整理環境願意付出心力','願意學著維護周遭整潔','願意動手參與整理工作'],
 ['願意學習合宜的應對','與人應對時願意用心','願意留意與人應對的方式','期待能願意嘗試調整應對態度'],
 ['願意嘗試參與班級事務','對班級工作願意付出心力','願意試著分擔班級工作','面對班級事務願意嘗試'],
 ['願意以誠懇的態度待人','與人相處願意保持真誠','願意學習坦誠待人','與人互動願意展現誠意'],
 ['願意嘗試配合團體規範','在自我管理上願意努力','願意試著遵守生活規範','願意學習管理自己的生活']];
// All grades equal at 1 or 2: no dimension is strongest, so the affirmation is about attitude (〈9〉).
const attitudePraise=['願意嘗試且有進步空間','願意嘗試並逐步調整自己','保有願意嘗試的學習態度','有願意嘗試改變的心意','願意一步步嘗試與練習'];
// 使用者裁示（2026-12-11）：全部同分時的改進順序 自律自重→整潔習慣→禮節→班級服務→待人誠信。
export const IMPROVEMENT_ORDER=Object.freeze([5,1,2,3,4]);
// 使用者裁示：單一評語最多 4 個分句；放不下的觀察標「請老師核對」。
export const MAX_CLAUSES=4;
// COMMENT-STRUCTURE〈8〉: clause allocation by five-dimension average, [min,max] for affirmation and expectation.
const bands=[
 {id:'≥4.5',min:4.5,praise:[2,3],expect:[1,1]},
 {id:'3.25～4.5',min:3.25,praise:[2,2],expect:[1,1]},
 {id:'2.75～3.25',min:2.75,praise:[1,2],expect:[1,2]},
 {id:'<2.75',min:0,praise:[1,1],expect:[2,2]}];
export const starBand=scores=>{const a=fiveAverage(scores);return bands.find(b=>a>=b.min);};
export const clauseCount=t=>String(t).split(/[，；。！？]/).filter(Boolean).length;
const pairs=new Set(['2:4','4:2','3:5','5:3','1:5','5:1']);
const uniq=a=>[...new Set(a)];
const order=d=>IMPROVEMENT_ORDER.indexOf(d);
// Joins a further praise to the first without producing 「也＋名詞」 (e.g. 也待人誠懇); only the last part may take 也.
const joinPraise=parts=>parts.reduce((a,b,i)=>{if(!i)return b;const t=b.replace(/^平日/,'');return a+(i===parts.length-1&&/^(?:大致)?能/.test(t)?'，也':'，')+t;},'');
const asConsequence=o=>o.replace(/^讓/,'將使').replace(/^使/,'將使').replace(/^為/,'也能為').replace(/^在/,'將在');
const gradePraiseUnit=({v,dim})=>({dim,v,source:'等第',texts:v>=3?praise[dim][v-3]:lowPraise[dim]});
const shortUnit=list=>({dim:list[0].dim,v:list[0].v,source:'等第',texts:list.reduce((all,x)=>all.flatMap(a=>shortPraise[x.dim][x.v>=5?1:0].map(t=>a?a+'、'+t:t)),[''])});
const gradeGoalUnit=({v,dim},keep)=>({dim,v,source:'等第',texts:keep?maintain[dim]:v<=2?lowDirections[dim][v-1]:directions[dim]});
// All k-element selections; `ordered` keeps permutations apart (clause order changes the sentence).
function choose(list,k,ordered){
 if(k<=0)return [[]];
 return list.flatMap((x,i)=>choose(ordered?list.filter((_,j)=>j!==i):list.slice(i+1),k-1,ordered).map(r=>[x,...r]));
}
// Highest grades first; a lower grade is used only when the higher ones cannot fill the requested number of clauses.
function praiseSets(candidates,k){
 if(!k)return [[]];
 const sorted=[...candidates].sort((a,b)=>b.v-a.v||a.dim-b.dim);
 if(!sorted.length)return [];
 const floor=sorted[Math.min(k,sorted.length)-1].v,top=sorted[0].v;
 return choose(sorted.filter(x=>x.v>=floor),Math.min(k,sorted.length),true).filter(set=>set[0].v===top&&set.every((x,i)=>!i||x.v<=set[i-1].v));
}
function goalSets(rated,k,{uniform,avoid}){
 const low=Math.min(...rated.map(x=>x.v)),keep=low>=4;
 const byOrder=[...rated].sort((a,b)=>a.v-b.v||order(a.dim)-order(b.dim));
 if(uniform)return [byOrder.slice(0,k)];
 const lows=byOrder.filter(x=>x.v===low),free=lows.filter(x=>!avoid.has(x.dim)),first=free.length?free:lows;
 if(k===1)return first.map(x=>[x]);
 if(first.length>=k)return choose(first,k,false);
 // Fewer lowest dimensions than clauses: complete the set with the next lowest that still has room to grow.
 const rest=byOrder.filter(x=>!first.includes(x)&&!avoid.has(x.dim)&&x.v<=(keep?5:3));
 if(!rest.length)return [first];
 return rest.filter(x=>x.v===rest[0].v).map(x=>[...first,x]);
}
// 批 2 個性開頭句（詞清單見 docs/design/NLG3-WORDLIST.md；改詞時 nlg3-wordlist.json 一起改）。每列：[選單詞, 評語寫法, 接法, 低星等, 可能矛盾的向度, 分群]
export const OPENER_PERSONALITY=Object.freeze([
 ['活潑','活潑','','ok',[]],
 ['文靜','文靜','','ok',[]],
 ['隨和','隨和','','ok',[]],
 ['內向','沉穩內斂','','ok',[]],
 ['和善','和善','','check',[2]],
 ['樂觀正向','樂觀正向','','ok',[]],
 ['開朗','開朗','','ok',[]],
 ['溫和','溫和','','check',[2]],
 ['熱情','熱情','','ok',[]],
 ['大方','大方','','ok',[]],
 ['幽默','幽默','','ok',[]],
 ['直率','直率','','check',[2]],
 ['謙和','謙和','','check',[2]],
 ['敦厚','敦厚','','check',[4]],
 ['穩重','穩重','','no',[5]],
 ['認真','認真','','no',[1,3,5]]]);
export const OPENER_TRAITS=Object.freeze([
 ['愛交流','愛交流','','ok',[],'人際'],
 ['好交友','好交友','','ok',[],'人際'],
 ['親切','親切','又','check',[2],'人際'],
 ['友善','友善','又','check',[2],'人際'],
 ['有主見','有主見','','ok',[],'想法'],
 ['有想法','有想法','','ok',[],'想法'],
 ['想法獨特','有巧思','','ok',[],'想法'],
 ['有潛力','有潛力','','ok',[],'潛力'],
 ['表現穩定','表現穩定','且','no',[],'潛力'],
 ['樂觀正向','樂觀正向','又','ok',[],'潛力'],
 ['踏實','踏實','又','no',[5],'第四群'],
 ['細心','細心','又','no',[1],'第四群'],
 ['有責任感','有責任感','','no',[3,5],'第四群'],
 ['熱心','熱心','又','check',[3],'第四群'],
 ['有耐心','有耐心','','check',[2],'第四群']]);
const blockedPairs=new Set(["樂觀正向|樂觀正向", "熱情|熱心", "和善|友善"]);
export const openerAllowed=(p,t)=>!blockedPairs.has(p+'|'+t);
// 匯入的評語若以某組開頭句起頭，反推回選詞（Excel 沒有開頭句欄位）；認不出回 null。
export function openerFromComment(comment){const text=String(comment??'');
 for(const [p] of OPENER_PERSONALITY)for(const t of ['',...OPENER_TRAITS.map(x=>x[0])]){const head=openingText({p,t});if(head&&text.startsWith(head+'，'))return {p,t};}
 return null;}
export function openingText(opener){const a=OPENER_PERSONALITY.find(x=>x[0]===opener?.p);if(!a)return '';
 const b=OPENER_TRAITS.find(x=>x[0]===opener.t&&openerAllowed(a[0],x[0]));if(!b)return '個性'+a[1];
 return a[0]==='內向'&&b[0]==='表現穩定'?'內向但表現穩定':a[1]+b[2]+b[1];}
// 只提醒、不阻擋：詞在稱讚行為而對應向度 2 分以下時，請老師核對。
export function openerWarnings(opener,scores){scores=asFiveSlots(scores);const rated=scores.slice(1).filter(v=>v!==null),avg=rated.reduce((n,v)=>n+v,0)/(rated.length||1);
 return [OPENER_PERSONALITY.find(x=>x[0]===opener?.p),OPENER_TRAITS.find(x=>x[0]===opener?.t)].filter(Boolean).filter(x=>x[0]==='表現穩定'?rated.length&&avg<2.75:x[3]!=='ok'&&x[4].some(d=>scores[d]!==null&&scores[d]<=2)).map(x=>'「'+x[0]+'」可能和目前分數矛盾，請老師核對');}
// extraDrop: observations to leave out beyond the clause limit, when no wording fits the length limit.
export function portraitPlan(scores,note='',profile={},extraDrop=0){
 scores=asFiveSlots(scores);
 const base=semesterPlan(scores,note,profile);
 // 開頭句占 1 個分句：其餘內容少排一句。沒選詞時 cap 與原本相同。
 const opening=openingText(profile.opener),cap=MAX_CLAUSES-(opening?1:0);
 if(!complete(scores))return {base,messages:[],reason:'評分未完成'};
 const band=starBand(scores),rated=scores.map((v,dim)=>({v,dim})).filter(x=>x.v!==null);
 const low=Math.min(...rated.map(x=>x.v)),high=Math.max(...rated.map(x=>x.v)),uniform=low===high,keep=low>=4;
 // Observations first (〈12〉): facts are written before grade wording, growth facts before strengths, within MAX_CLAUSES.
 const growth=[...base.observedGoals],strengths=[...base.observed],dropped=[],plain=new Set();
 const joint=()=>jointDevelopmentFor(growth);
 const needsWarning=g=>Boolean(g.warningVariants?.length)&&!plain.has(g);
 const growthClauses=()=>!growth.length?0:joint().length?2:growth.length+growth.filter(needsWarning).length;
 // Too many growth facts: later ones first lose their reminder clause (the direction is still written, flagged for review), then are left out.
 for(let i=growth.length-1;i>0&&growthClauses()>cap-1;i--)if(needsWarning(growth[i]))plain.add(growth[i]);
 while(growth.length>1&&growthClauses()>cap-1)dropped.unshift(growth.pop());
 const strengthRoom=()=>cap-Math.max(growthClauses(),1);
 while(strengths.length>1&&strengths.reduce((n,e)=>n+clauseCount(e.phrase),0)>strengthRoom())dropped.unshift(strengths.pop());
 for(let i=0;i<extraDrop;i++){if(strengths.length>1)dropped.unshift(strengths.pop());else if(growth.length>1)dropped.unshift(growth.pop());}
 for(const g of growth)if(plain.has(g))dropped.push(g);
 const reviewRequired=Boolean(base.evidence.unknown.length||base.evidence.conflicts.length||base.deferred?.length||dropped.length);
 const observed=strengths.map(e=>({dim:e.dim,source:'觀察',texts:[e.phrase],evidence:e}));
 const observedDims=new Set(strengths.map(e=>e.dim)),blocked=new Set([...base.blockedGradeDimensions,...observedDims]);
 const jointPairs=joint();
 const growthUnits=jointPairs.length?[{dim:growth[0].dim,source:'觀察',evidence:growth[0],also:growth[1],label:growth.map(g=>g.label).join('、'),joint:jointPairs}]
  :growth.map(e=>({dim:e.dim,source:'觀察',evidence:e,label:e.label,texts:uniq([e.phrase,...(e.variants||[])].filter(t=>t&&clauseCount(t)===1)).slice(0,10)}));
 const warnings=jointPairs.length?[]:growth.filter(needsWarning).map(g=>{const fit=g.warningVariants.filter(t=>!g.tone||warningToneOf(t)===g.tone);return (fit.length?fit:g.warningVariants).filter(t=>clauseCount(t)===1);});
 // A personality remark alone is not a behaviour to affirm (〈14〉), so one graded affirmation is kept beside it.
 const traits=strengths.filter(e=>/^個性|想法$/.test(e.phrase)).length,traitOnly=traits>0&&traits===strengths.length?1:0;
 const used=growthClauses(),room=cap-used,messages=[];
 // With growth facts, grade expectations are added only for grades 1-2 and only while clauses remain.
 const expectations=growth.length?uniq([low<=2?Math.max(0,Math.min(band.expect[1]-growth.length,room-1)):0,0]):range(band.expect);
 for(const e of expectations){
  const open=rated.filter(x=>!growth.some(g=>g.dim===x.dim));
  const sets=e&&open.length?goalSets(open,e,{uniform:uniform&&open.length===rated.length,avoid:observedDims}):[[]];
  for(const goals of sets){
   if(!goals.length&&!growth.length)continue;
   const goalDims=new Set(goals.map(x=>x.dim));
   const available=rated.filter(x=>x.v>=3&&!blocked.has(x.dim)&&!goalDims.has(x.dim));
   // 〈9〉 affirmation for grades 1-2: the strongest dimension, or attitude when every grade is equal.
   const fallback=high>=3?[]:rated.filter(x=>x.v===2&&!uniform&&!blocked.has(x.dim)&&!goalDims.has(x.dim));
   for(const p of range(band.praise)){
    const want=Math.min(Math.max(p,traits+traitOnly),room-goals.length)-observed.length;
    const pools=want<=0?[[]]:available.length?praiseSets(available,want):fallback.length?praiseSets(fallback,1):observed.length?[[]]:[null];
    for(const set of pools){
     const graded=set?set.map(gradePraiseUnit):[{dim:-1,v:null,source:'中性',texts:attitudePraise}];
     const heads=[...observed,...graded],units=[...growthUnits,...goals.map(x=>gradeGoalUnit(x,keep))];
     if(!heads.length)continue;
     const grades=graded.filter(u=>u.source==='等第').map(({dim,v})=>({dim,v})),first=grades[0]||null,goal=units[0];
     // 高分且沒有觀察：第一項照原句，其餘好的向度另出一版「、」併列（R7、R13）。
     if(band.id==='≥4.5'&&!observed.length&&!growth.length&&set&&first){
      const others=available.filter(x=>x.dim!==first.dim&&x.v>=4).sort((a,b)=>b.v-a.v||a.dim-b.dim);
      for(const size of [2,3])for(const list of choose(others,size,false))if(list.length===size)messages.push({opening,first,second:list[0],third:list[1],goal:{dim:goals[0]?.dim,v:goals[0]?.v??null},heads:[heads[0],shortUnit(list)],units,warnings,keep,relation:keep?'延續所長':'肯定與期待',theme:themes[goals[0]?.dim]||'個別發展',headEvidences:strengths,requiredGoals:goals.map(x=>({dim:x.dim,source:'等第'})),dropped:dropped.map(x=>x.phrase),maxPraise:band.praise[1],priority:goals.length*2,reviewRequired});
     }
     const relation=growth.length||strengths.length?'觀察主導':keep?'延續所長':first&&pairs.has(first.dim+':'+goal.dim)?'連結優點與成長':first?'肯定與期待':'循序養成';
     messages.push({opening,first,second:grades[1]||null,third:grades[2]||null,goal:{dim:goal.dim,v:goal.v??null},heads,units,warnings,keep:keep&&!growth.length,relation,
      theme:growthUnits[0]?.label||themes[goal.dim]||'個別發展',headEvidences:strengths,requiredGoals:[...growth,...goals.map(x=>({dim:x.dim,source:'等第'}))],dropped:dropped.map(x=>x.phrase),
      maxPraise:Math.max(band.praise[1],traits+traitOnly,strengths.reduce((n,x)=>n+clauseCount(x.phrase),0)),priority:goals.length*2+(relation==='連結優點與成長'?1:0),reviewRequired});
    }
   }
  }
 }
 const seen=new Set();
 return {base,band:band.id,dropped:dropped.map(x=>x.phrase),messages:messages.filter(m=>{const k=JSON.stringify([m.heads.map(u=>[u.dim,u.texts[0]]),m.units.map(u=>[u.dim,u.source])]);return !seen.has(k)&&seen.add(k);}),reason:growth.length||strengths.length?'觀察主導候選不足':''};
}
function range([a,b]){return Array.from({length:b-a+1},(_,i)=>a+i);}
// Clause frames. `second` joins a further expectation; leads never repeat the same wish word in one comment.
const leads=['。期許能','；期許能','。希望能','，期待能','，盼能','；期盼能','，期許未來能','，期許日後能','。期待能','。盼能','；盼能','；期待能','；希望能','。期盼能','；建議','。建議'];
// Used only when the affirmations already take three clauses, so a short expectation can still reach 42 characters.
const longLeads=['，期許在往後的日子裡能','，期許在未來的學習生活中能','；希望在往後的日子裡能'];
const warningLeads=['期許能','盼能','希望能','期待能','期盼能'];
const seconds=['，也希望能','，並希望能','，同時希望能','，也期許能','，並期許能','，同時期許能','，也盼能','，同時也盼能','，並期待能'];
// The second expectation never reuses the wish word of the first one.
const wishWord=t=>t.match(/希望|期許|期待|盼/)?.[0];
// General closings carry no information about the student; they stay available only to reach the required length.
const fillers=['在團體生活中逐漸累積成長經驗','使自己的表現更加穩定成熟'];
const repeatable=['用心','主動','習慣','持續','態度','待人','更加','整潔','整理','環境','班級','言行','自我','規範','大致','合宜','願意','與人','誠懇','相處','穩定','條理','成熟','逐步','練習','開始','養成','學習','方面','留意','保持','表現','有禮','服務','誠實','自律','清爽','舒適','相處','互動','讓'];
const wordingPenalty=t=>{let n=0;for(const w of repeatable){const i=t.indexOf(w);if(i>=0&&t.indexOf(w,i+w.length)>=0)n+=1.2;}const m=t.split('更').length-1;return n+Math.max(0,m-2)*1.2;};
// Deterministic text hash: spreads equally good wording across rating profiles, reproducible for the same input.
const hash=t=>{let h=2166136261;for(let i=0;i<t.length;i++)h=Math.imul(h^t.charCodeAt(i),16777619);return (h^h>>>15)>>>0;};
const gcd=(a,b)=>b?gcd(b,a%b):a;
// Walks up to `limit` wording combinations of one message in a reproducible, profile-dependent order.
function* realize(m,limit,seed){
 const joint=m.units[0].joint||null,goalUnits=joint?m.units.slice(1):m.units;
 const tailDim=m.units.at(-1).dim,lastGoal=m.units.at(-1);
 // 高分（R1、R14）：只用「繼續保持」類開頭與高分結尾，不套一般期許句。
 const keeping=m.keep&&!joint&&!m.warnings.length&&goalUnits.length===1&&goalUnits[0].source==='等第';
 const results=keeping?keepTails:[...(outcomes[tailDim]||['讓日常表現更加穩定','使整體表現更為穩健']),...(lastGoal.source==='等第'&&lastGoal.v<=2?hopeTails:[])];
 const bridge=m.relation==='連結優點與成長'&&m.units.length===1;
 const withWarning=Boolean(joint||m.warnings.length),starts=withWarning?warningLeads:keeping?[...keepLeads,...keepEndings]:[...leads,...(m.heads.length>2?longLeads:[]),...(m.units.length===1?['；若能','。若能','，若能','；相信若能','。相信若能']:[]),...(bridge?['，期許將這份用心延伸至日常生活，']:[])];
 const tails=keeping?['',...results]:['',...results,...fillers];
 const axes=[...m.heads.map(u=>u.texts),...(joint?[joint]:[]),...m.warnings,...goalUnits.map(u=>u.texts),starts,seconds,tails];
 const total=axes.reduce((n,a)=>n*a.length,1);if(!total)return;
 let stride=Math.floor(total*.618)||1;while(gcd(stride,total)!==1)stride++;
 let at=hash(seed)%total;
 for(let i=0,n=Math.min(limit,total);i<n;i++,at=(at+stride)%total){
  let k=at;const pick=a=>{const v=a[k%a.length];k=Math.floor(k/a.length);return v;};
  const head=m.heads.map(u=>pick(u.texts)),pair=joint&&pick(joint),warned=m.warnings.map(pick),goals=goalUnits.map(u=>pick(u.texts));
  const start=pick(starts),link=pick(seconds),tail=pick(tails);
  if(start.text){
   if(tail)continue;
   let text=joinPraise(head);
   if(clauseCount(text)+(start.praise||0)>m.maxPraise)continue;
   text=(m.opening?m.opening+'，':'')+text+start.text+'。';
   const n=length(text);if(n<42||n>50||clauseCount(text)>MAX_CLAUSES)continue;
   yield {text,head,goals:[start.text.slice(1)],quality:-wordingPenalty(text)};continue;
  }
  if(start.endsWith('若能')&&(!tail||!results.includes(tail)))continue;
  if(head[0].startsWith('期待')&&(!/^[；。]/.test(start)||wishWord(start)==='期待'))continue;
  if(start.endsWith('，')&&tail)continue;
  const others=seconds.filter(x=>wishWord(x)!==wishWord(start)),next=others[seconds.indexOf(link)%others.length];
  let text=joinPraise(head);
  if(clauseCount(text)>m.maxPraise)continue;
  if(m.opening)text=m.opening+'，'+text;
  if(withWarning)text+='；'+[...(pair?[pair.warning]:[]),...warned].join('，')+'，'+start;else text+=start;
  if(pair)text+=pair.direction;
  goals.forEach((g,j)=>{const u=goalUnits[j];text+=!j&&!pair?g:(u.source==='觀察'?'，並':next)+g;});
  if(tail)text+='，'+(start.endsWith('若能')?asConsequence(tail):tail);
  text+='。';
  const n=length(text);if(n<42||n>50||clauseCount(text)>MAX_CLAUSES||text.split('方面').length>2)continue;
  yield {text,head,goals:pair?[pair.direction,...goals]:goals,quality:-wordingPenalty(text)-(tail&&!results.includes(tail)?3:0)-(hopeTails.includes(tail)?.9:0)-(!keeping&&!tail?2:0)};
 }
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
 const best=Math.max(...scores.filter(v=>v!==null));
 for(const e of [message?.first,message?.second,message?.third].filter(Boolean)){
  // Grade 2 may only be affirmed when it is the student's best grade (〈9〉, willingness wording).
  if(e.dim<1||scores[e.dim]!==e.v||e.v<3&&!(e.v===2&&best===2)||base.blockedGradeDimensions.includes(e.dim))evidenceIssues.push('肯定與五向度不符');
 }
 // Observations left out by the clause limit are reported for teacher review instead of failing the comment.
 const dropped=new Set(message?.dropped||[]);
 if(coverage.missingStrengths.some(x=>!dropped.has(x)))evidenceIssues.push('肯定觀察未涵蓋');
 if(coverage.missingGoals.some(x=>!dropped.has(x)))evidenceIssues.push('成長觀察未涵蓋');
 if(/逐步逐步|日常日常|持續持續|將將|能能|能能夠/.test(comment))issues.push('重複措辭');
 const reviewRequired=Boolean(base.evidence.unknown.length||base.evidence.conflicts.length||base.deferred?.length||dropped.size);
 return {passed:!issues.length&&!evidenceIssues.length,semanticPassed:!evidenceIssues.length&&!reviewRequired,reviewRequired,issues:[...new Set([...issues,...evidenceIssues])],coverage};
}
// 盲測 R11：同一班同一結尾句最多 5 位。
export const MAX_SAME_ENDING=5;
const lastClause=t=>String(t).split(/[，；。！？]/).filter(Boolean).at(-1)||'';
// Penalize reused discourse patterns independently of lexical similarity.
const signature=text=>{
 const clauses=String(text).split(/[，；。！？]/).filter(Boolean);
 const opening=clauses[0]||'';
 const connective=String(text).match(/期許日後|期許未來|期許能|期許將|期許持續保持|繼續保持|持續追求|精益求精|建議|若能|期盼能|盼能|期待能|希望能/)?.[0]||'其他';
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
 let plan=portraitPlan(scores,note,profile);
 // History-derived features are computed once per call, not once per candidate (PERF-PLAN C). Same decisions and scores:
 // validate(comment,history) fails exactly when validate(comment,[]) fails or historyRisk reports a duplicate or max>.78.
 const hf=historyFeatures(history),hsig=history.map(cachedSignature);
 const used=new Map();for(const x of hsig)used.set(x.ending,(used.get(x.ending)||0)+1);
 let capped=true;
 // Branch and bound: history risk and diversity only subtract from the score, so `ub` (score without them) is an upper bound.
 // Candidates are evaluated from the highest bound down and the scan stops once no remaining bound can reach the best score.
 // The winner equals the former full sort (score desc, then zh-Hant order, then generation order).
 const opening=openingText(profile.opener),seed=scores.slice(1).join('')+'|'+note+(opening?'|'+opening:''),reuse=new Map();
 const reuseOf=t=>{let n=reuse.get(t);if(n===undefined){n=0;for(const h of history)if(h.includes(t))n++;reuse.set(t,n);}return n;};
 const collect=budget=>{
  const pool=[],seen=new Set(),limit=Math.max(16,Math.ceil(budget/Math.max(1,plan.messages.length)));
  for(const m of plan.messages)for(const c of realize(m,limit,seed)){
   if(seen.has(c.text))continue;seen.add(c.text);
   const preferred=styleFit(c.text,profile),themeReuse=reuseOf(c.goals[0]);
   // 第二輪：中低分優點要講完整，有兩項可講時優先講兩項。
   const fixed=m.priority+(!m.keep&&m.heads.length>1?2.5:0)+c.quality+Math.min(3,preferred*2)-Math.min(5,themeReuse)*1.2-Math.abs(length(c.text)-48)*.15+hash(seed+c.text)%1000/400;
   pool.push({m,c,comment:c.text,idx:pool.length,fixed,ub:fixed});
  }
  return pool;
 };
 const scan=pool=>{
  pool.sort((a,b)=>b.ub-a.ub||a.idx-b.idx);
  let best=null;
  for(const c of pool){
   if(best&&c.ub<best.score-1e-9)break;
   const {m,comment}=c;
   if(capped&&used.get(lastClause(comment))>=MAX_SAME_ENDING)continue;
   if(validate(comment,[]).length)continue;
   const diversity=portraitDiversity(comment,history,hsig);
   // Highest risk at which this candidate could still tie the best; above it (or above .78) the candidate is discarded.
   const reach=best?(c.ub-diversity.penalty-best.score+1e-9)/8:Infinity;
   if(reach<0)continue;
   const hr=historyRisk(comment,hf,Math.min(.78,reach));
   if(hr.duplicate||hr.max>.78||hr.stopped)continue;
   const audit=auditPortrait(scores,note,comment,m,history,profile,plan.base,{validated:true});
   if(!audit.passed)continue;
   const score=c.fixed-hr.max*8-diversity.penalty;
   const order=best?(score-best.score||best.comment.localeCompare(comment,'zh-Hant')||best.idx-c.idx):1;
   if(order>0)best={comment,m,c:c.c,audit,score,idx:c.idx};
  }
  return best;
 };
 // A small reproducible sample is enough for most students; widen it only when the history rules all of it out.
 let best=null;
 for(let drop=0,last=-1;!best&&plan.messages.length&&plan.dropped.length!==last;){
  for(const budget of [Math.min(1600,400+history.length*12),20000]){best=scan(collect(budget));if(best)break;}
  // 只有上限擋住所有候選時才放寬，寧可重複也不退回舊引擎。
  if(!best&&capped){capped=false;best=scan(collect(20000));capped=true;}
  if(!best){last=plan.dropped.length;plan=portraitPlan(scores,note,profile,++drop);}
 }
 if(!best&&opening){
  // 開頭句放不下時，先不帶開頭句再用本引擎試一次，最後才退回舊引擎（#135）。
  const plain=portraitGenerate(scores,note,history,{...profile,opener:null});
  if(plain.portraitEngine?.mode==='portrait')return {...plain,issues:[...(plain.issues||[]),'開頭句放不下，已略過'],openerSkipped:true};
 }
 if(!best){
  const legacy=deepGenerate(scores,note,history,profile);
  const coverage=legacy.coverage,issues=[...legacy.issues,...(opening?['開頭句放不下，已略過']:[])];
  const evidence=legacy.quality?.evidence;
  if(evidence?.strengths.some(e=>e.source==='等第'&&(e.dimension<1||scores[e.dimension]<3||plan.base.blockedGradeDimensions?.includes(e.dimension))))issues.push('肯定與五向度不符');
  const reviewRequired=Boolean(plan.base.evidence.unknown.length||plan.base.evidence.conflicts.length||plan.base.deferred?.length||coverage.missingStrengths.length||coverage.missingGoals.length||coverage.missingWarnings?.length);
  const passed=Boolean(legacy.comment)&&!issues.length;
  return {...legacy,issues,quality:{...legacy.quality,audit:{passed,semanticPassed:passed&&!reviewRequired,reviewRequired}},portraitEngine:{version:PORTRAIT_VERSION,mode:'legacy-fallback',reason:plan.reason||'無合規肖像候選',reviewRequired}};
 }
 const {m,comment,audit,c}=best;
 const goalItems=m.units.flatMap(u=>u.joint?[u.evidence,u.also]:[u.evidence||u]);
 return {comment,source:'portrait',characters:length(comment),plan:plan.base,
 chosenStrengths:m.heads.map((u,i)=>({phrase:c.head[i],source:u.source,dimension:u.source==='中性'?'整體態度':dims[u.dim]||'補充觀察'})),
 chosenGoals:goalItems.map((e,i)=>({phrase:e.phrase||c.goals[i],source:e.source,dimension:dims[e.dim]||'補充觀察',...(e.label?{concept:e.label}:{})})),
 coverage:audit.coverage,issues:audit.issues,
 quality:{level:'學期總結性評量',diversity:portraitDiversity(comment,history),audit:{passed:audit.passed,semanticPassed:audit.semanticPassed,reviewRequired:audit.reviewRequired},learnedSamples:profile.discourse?.samples||0,portrait:{relation:m.relation,theme:m.theme,band:plan.band,clauses:clauseCount(comment),droppedObservations:m.dropped}},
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
