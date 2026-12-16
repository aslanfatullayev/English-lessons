/* Copy and PDF export for Gateway Teacher Assistant.
   Everything is built from the lesson data already on the site (window.GTA_CORE) — no hand-written text. */
(function(){
'use strict';
var MONTH_SIZE=12; /* 54 lessons over 4.5 months ≈ 12 lessons a month */
function core(){return window.GTA_CORE;}
function monthOf(id){return Math.ceil(id/MONTH_SIZE);}
function pad(n){return (n<10?'0':'')+n;}
function plainInl(s){return String(s==null?'':s).replace(/\*\*(.+?)\*\*/g,'$1').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,'$1$2').replace(/`([^`]+)`/g,'$1').replace(/_{3,}/g,'__________');}
function escH(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function htmlInl(s,plain){s=escH(s);if(plain)return s;return s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/_{3,}/g,'__________');}

/* ---------- markdown → tokens (same syntax as mini.js) ---------- */
function parseMd(src){
  var out=[];if(!src)return out;
  var L=String(src).replace(/\r/g,'').split('\n'),i=0,m;
  while(i<L.length){
    var l=L[i];
    if(!l.trim()){i++;continue;}
    if((m=l.match(/^(#{2,4})\s+(.*)$/))){out.push({t:'h',l:m[1].length+1,s:m[2]});i++;continue;}
    if(/^\|/.test(l)){
      var rows=[];while(i<L.length&&/^\|/.test(L[i])){rows.push(L[i]);i++;}
      var cells=function(r){return r.replace(/^\||\|\s*$/g,'').split('|').map(function(c){return c.trim();});};
      var head=null,st=0;
      if(rows.length>1&&/^\|[\s:\-|]+\|?\s*$/.test(rows[1])){head=cells(rows[0]);st=2;}
      var body=[];for(var k=st;k<rows.length;k++)body.push(cells(rows[k]));
      out.push({t:'tbl',head:head,rows:body});continue;
    }
    if(/^\s*[-•]\s+/.test(l)){var li=[];while(i<L.length&&/^\s*[-•]\s+/.test(L[i])){li.push(L[i].replace(/^\s*[-•]\s+/,''));i++;}out.push({t:'ul',items:li});continue;}
    if(/^\s*\d+[.)]\s+/.test(l)){var s0=parseInt(l.match(/^\s*(\d+)/)[1],10),l2=[];while(i<L.length&&/^\s*\d+[.)]\s+/.test(L[i])){l2.push(L[i].replace(/^\s*\d+[.)]\s+/,''));i++;}out.push({t:'ol',items:l2,start:s0});continue;}
    if(/^>\s?/.test(l)){var q=[];while(i<L.length&&/^>\s?/.test(L[i])){q.push(L[i].replace(/^>\s?/,''));i++;}out.push({t:'note',s:q.join('\n')});continue;}
    var p=[];while(i<L.length&&L[i].trim()&&!/^(#{2,4}\s|\||\s*[-•]\s|\s*\d+[.)]\s|>)/.test(L[i])){p.push(L[i]);i++;}
    out.push({t:'p',s:p.join(' ')});
  }
  return out;
}

/* ---------- data → tokens ---------- */
function T(s,l){return {t:'h',l:l||3,s:s};}
function P(s){return {t:'p',s:s};}
function TBL(head,rows,o){o=o||{};return {t:'tbl',head:head,rows:rows,plain:!!o.plain,w:o.w||null,small:!!o.small};}
function wordTbl(W,withNo){
  return TBL(['#','English','IPA','Uzbek','Russian','English definition'],W.map(function(w,i){return [String(i+1),w.en,w.ipa,w.uz,w.ru,w.def];}),{plain:true,small:true,w:[18,70,66,76,76,'*']});
}
function hwTokens(l){
  var C=core(),o=[];
  if(!l.hw||!l.hw.length){o.push(P('No homework assigned.'));return o;}
  l.hw.forEach(function(x){
    var w=C.wbInfo(x.p);
    o.push(P('**Gateway Workbook · '+l.unit+' · page '+x.p+'**'+(x.ex?' · exercises '+x.ex:' · whole page')+(w&&w.sec&&w.sec.length?' ['+w.sec.join(' / ')+']':'')));
    if(x.note)o.push(P(x.note));
    if(w&&w.ins&&w.ins.length)o.push(P('Instructions on the page (read from the scan, approximate): '+w.ins.join(' · ')));
    if(w&&w.key&&w.key.length){o.push(P('**Answers (Teacher\'s Book — Workbook answer key):**'));o.push(TBL(null,w.key.map(function(k){return [k[0]+' ex. '+k[1],k[2]];}),{plain:true,w:[110,'*']}));}
    else o.push(P('No answer key for this page was found in the Teacher\'s Book — check it against the book.'));
  });
  return o;
}
function handoutTokens(l,k,withKey){
  var x=l[k];if(!x)return [];
  var o=parseMd(x.md);
  if(withKey){o.push(T('Teacher key',3));o=o.concat(parseMd(x.key||'Open answers — students answer in their own words.'));}
  return o;
}
function handoutName(k){return k==='h1'?'Speaking Handout':'Topic Practice Handout';}

/* the whole lesson as sections: [{title, tokens}] — mirrors the 12 blocks of the lesson page */
function lessonSections(id){
  var C=core(),l=C.BYID[id],prev=C.BYID[id-1],S=C.stages(l),M={};S.forEach(function(s){M[s.k]=s.m;});
  var r=l.refs||{},sec=[];
  var o=[T('Lesson goals',3),{t:'ul',items:l.goals||[]},T('Gateway books for this lesson',3)];
  var sb=(r.sb||[]).map(function(x){return 'p.'+x.p+' — '+x.s+(x.ex?', exercises '+x.ex:'');}).join('\n');
  var ows=(r.ows||[]).map(function(u){var m=C.META.ows[u];return 'Oxford Word Skills Basic, Unit '+u+(m?' «'+m[0]+'», p.'+m[1]:'');}).join('\n')+' (the Gateway Vocabulary Book was not provided)';
  o.push(TBL(['Book','What to use'],[["Student's Book",sb],["Teacher's Book",(r.tb||[]).join('\n')],['Workbook (homework)',(l.hw||[]).map(function(x){return 'p.'+x.p+(x.ex?' (ex. '+x.ex+')':'');}).join(', ')],['Vocabulary Book',ows]],{plain:true,w:[110,'*']}));
  o.push(T('Lesson structure — 120 minutes',3));
  o.push(TBL(['Stage','Minutes'],S.map(function(s){return [s.n,String(s.m)];}),{plain:true,w:['*',60]}));
  sec.push({n:1,title:'Lesson Overview',tokens:o});
  var hc;
  if(!prev)hc=[P('This is the first lesson of the course, so there is no previous homework. Use the time for getting to know the class and a short diagnostic: students say the English words and phrases they already know.')];
  else hc=[P('Checking the homework from lesson '+prev.id+' («'+prev.title+'»). **Procedure:** students compare answers in pairs (3 min) → go through disputed items with the key (10 min) → questions (2 min).')].concat(hwTokens(prev));
  sec.push({n:2,title:'Previous Homework Checking',min:M.hw,tokens:hc});
  var vr;
  if(!prev)vr=[P('There is nothing to revise yet. Instead, run a diagnostic (7 min): each student writes 10 English words they know in 2 minutes, then reads out one word at a time; repeated words are crossed out.')];
  else{var pw=C.words(prev.id).filter(function(w,i){return i%4===1;});
    vr=[P('Revise 15 words from the previous lesson (out of '+C.words(prev.id).length+'). **Game «Translation blitz»:** the teacher says a Russian word and students answer chorally with the English word and spell it; then the other way round (English → Uzbek). Write mistakes on the board.'),wordTbl(pw)];}
  sec.push({n:3,title:'Vocabulary Revision',min:M.rev,tokens:vr});
  sec.push({n:4,title:'Warm-up Activity: '+l.warm.title,min:M.warm,tokens:parseMd(l.warm.md)});
  sec.push({n:5,title:'Lesson Introduction',min:M.intro,tokens:parseMd(l.intro)});
  sec.push({n:6,title:'Topic Explanation: '+l.explain.title,min:M.exp,tokens:parseMd(l.explain.md)});
  var sbt=[P('Student\'s Book tasks. Page and exercise numbers follow the Teacher\'s Book: '+(r.tb||[]).join('; ')),TBL(['SB','Task',"Answers (Teacher's Book)"],(l.sbp||[]).map(function(x){return [x[0],x[1],x[2]||'—'];}),{plain:true,w:[62,'*','*']})];
  if(l.sbNote)sbt=sbt.concat(parseMd(l.sbNote));
  sec.push({n:7,title:"Student's Book Practice",min:M.sb,tokens:sbt});
  var W=C.words(id);
  sec.push({n:8,pageBreak:true,title:W.length+' New Vocabulary Words',min:M.voc,tokens:(l.vocabNote?parseMd(l.vocabNote):[]).concat([wordTbl(W)])});
  ['h1','h2'].forEach(function(k,i){var x=l[k];
    sec.push({n:9+i,pageBreak:true,title:(i?'Topic Practice Handout: ':'Speaking Handout: ')+x.title,min:M[k],tokens:handoutTokens(l,k,true)});});
  sec.push({n:11,title:'Homework Assignment',min:M.hwk,tokens:[P('Homework comes from the Gateway Workbook. It will be checked at the start of the next lesson.')].concat(hwTokens(l))});
  sec.push({n:12,title:'Lesson Review',min:M.rev2,tokens:parseMd(l.review)});
  return sec;
}
function lessonHeader(l){var C=core();return {title:'Gateway Lesson '+pad(l.id)+' — '+l.title,lines:[l.unit+' · Month '+monthOf(l.id)+' · Lesson '+l.id+' of '+C.TOTAL,'Topic: '+(l.topic||''),'Duration: 120 minutes · '+core().words(l.id).length+' new words · 2 handouts']};}


/* ---------- STUDENT VERSION: built only from whitelisted, student-facing fields (never from answer fields) ---------- */
function scrub(t){return String(t==null?'':t).replace(/\s*\([^()]*Teacher's Book[^()]*\)/gi,'').replace(/(^|\n)(>\s*)?Teacher's Book:\s*/g,'$1$2').replace(/The Teacher's Book continues/g,'The routine continues').replace(/\s+\./g,'.');}
function studentExplain(md){
  var out=[],skip=false;
  parseMd(scrub(md)).forEach(function(k){
    if(k.t==='h'){skip=/comprehension check|teacher/i.test(k.s);if(skip)return;}
    if(skip)return;
    if(k.t==='note'&&/^\s*(answers?|key|time)\b/i.test(k.s))return;
    if((k.t==='note'||k.t==='p')&&/^Teacher's Book:\s*/.test(k.s))k=Object.assign({},k,{s:k.s.replace(/^Teacher's Book:\s*/,'')});
    out.push(k);
  });
  return out;
}
function hwStudentTokens(l){
  var C=core(),o=[];
  if(!l.hw||!l.hw.length){o.push(P('No homework assigned.'));return o;}
  l.hw.forEach(function(x){
    var w=C.wbInfo(x.p);
    o.push(P('**Gateway Workbook · '+l.unit+' · page '+x.p+'**'+(x.ex?' · exercises '+x.ex:' · do the whole page')+(w&&w.sec&&w.sec.length?' ['+w.sec.join(' / ')+']':'')));
    if(w&&w.ins&&w.ins.length)o.push({t:'ul',items:w.ins});
  });
  o.push(P('Do the homework in your Workbook. Bring it to the next lesson.'));
  return o;
}
function studentSections(id){
  var C=core(),l=C.BYID[id],r=l.refs||{},sec=[],W=C.words(id),n=0;
  var add=function(title,tokens,extra){n++;var s={n:n,title:title,tokens:tokens};if(extra)for(var k in extra)s[k]=extra[k];sec.push(s);};
  var o=[T('Lesson goals',3),{t:'ul',items:l.goals||[]}];
  if((r.sb||[]).length){o.push(T("Student's Book",3));o.push(TBL(['Page','Section','Exercises'],(r.sb||[]).map(function(x){return ['p.'+x.p,x.s,x.ex||''];}),{plain:true,w:[50,'*',80]}));}
  add('Lesson Overview',o);
  add('Topic Explanation: '+l.explain.title,studentExplain(l.explain.md));
  var tasks=(l.sbp||[]).map(function(x){return [x[0],scrub(x[1])];});
  if(tasks.length)add("Student's Book Practice",[TBL(['SB','Task'],tasks,{plain:true,w:[70,'*']})]);
  add(W.length+' New Vocabulary Words',[wordTbl(W)],{pageBreak:true});
  ['h1','h2'].forEach(function(k,i){add((i?'Topic Practice Handout: ':'Speaking Handout: ')+l[k].title,handoutTokens(l,k,false),{pageBreak:true});});
  add('Homework',hwStudentTokens(l),{pageBreak:true});
  return sec;
}
function studentDoc(id){var l=core().BYID[id];return {title:'Gateway Lesson '+pad(id)+' — '+l.title,lines:[l.unit+' · Lesson '+id+' of '+core().TOTAL,'Topic: '+(l.topic||''),'Student version'],sections:studentSections(id)};}
function homeworkDoc(id){
  var l=core().BYID[id];
  return {title:'Gateway Lesson '+pad(id)+' — Homework',lines:['Lesson '+id+' — '+l.title,'Topic: '+(l.topic||''),'Book: Gateway Workbook · '+l.unit,'Name: ____________________   Date: ______________'],sections:[{title:'Homework',tokens:hwStudentTokens(l)}]};
}

/* ---------- tokens → plain text / html ---------- */
function toText(tokens){
  var o=[];
  tokens.forEach(function(k){
    if(k.t==='h')o.push('\n'+(k.l<=3?'## ':'### ')+plainInl(k.s));
    else if(k.t==='p')o.push(plainInl(k.s));
    else if(k.t==='note')k.s.split('\n').forEach(function(x){o.push('> '+plainInl(x));});
    else if(k.t==='ul')k.items.forEach(function(s){o.push('- '+plainInl(s));});
    else if(k.t==='ol')k.items.forEach(function(s,i){o.push((k.start+i)+'. '+plainInl(s));});
    else if(k.t==='tbl'){
      var f=function(c){return (k.plain?String(c):plainInl(c)).replace(/\n/g,' / ');};
      if(k.head){o.push('| '+k.head.map(f).join(' | ')+' |');o.push('|'+k.head.map(function(){return '---';}).join('|')+'|');}
      k.rows.forEach(function(r){o.push('| '+r.map(f).join(' | ')+' |');});
    }
  });
  return o.join('\n');
}
function toHtml(tokens){
  var o=[];
  tokens.forEach(function(k){
    if(k.t==='h'){var n=Math.min(k.l+1,5);o.push('<h'+n+'>'+htmlInl(k.s)+'</h'+n+'>');}
    else if(k.t==='p')o.push('<p>'+htmlInl(k.s)+'</p>');
    else if(k.t==='note')o.push('<blockquote>'+htmlInl(k.s).replace(/\n/g,'<br>')+'</blockquote>');
    else if(k.t==='ul')o.push('<ul>'+k.items.map(function(s){return '<li>'+htmlInl(s)+'</li>';}).join('')+'</ul>');
    else if(k.t==='ol')o.push('<ol start="'+k.start+'">'+k.items.map(function(s){return '<li>'+htmlInl(s)+'</li>';}).join('')+'</ol>');
    else if(k.t==='tbl'){
      var c=function(x){return htmlInl(x,k.plain).replace(/\n/g,'<br>');};
      var h='<table border="1" cellspacing="0" cellpadding="4" style="border-collapse:collapse">';
      if(k.head)h+='<tr>'+k.head.map(function(x){return '<th>'+c(x)+'</th>';}).join('')+'</tr>';
      k.rows.forEach(function(r){h+='<tr>'+r.map(function(x){return '<td>'+c(x)+'</td>';}).join('')+'</tr>';});
      o.push(h+'</table>');
    }
  });
  return o.join('\n');
}
/* a document = {title, lines[], sections:[{n,title,min,tokens}]} → text / html */
function docParts(d){
  var t=['# '+d.title].concat(d.lines||[]),h=['<h1>'+escH(d.title)+'</h1>'].concat((d.lines||[]).map(function(x){return '<p>'+escH(x)+'</p>';}));
  d.sections.forEach(function(s){
    var head=(s.n?s.n+'. ':'')+s.title+(s.min!=null?' ('+s.min+' min)':'');
    t.push('\n# '+head);h.push('<h2>'+escH(head)+'</h2>');
    t.push(toText(s.tokens));h.push(toHtml(s.tokens));
  });
  return {text:t.join('\n').replace(/\n{3,}/g,'\n\n'),html:h.join('\n')};
}

/* ---------- builders for each export ---------- */
function lessonDoc(id){var l=core().BYID[id],hd=lessonHeader(l);return {title:hd.title,lines:hd.lines,sections:lessonSections(id)};}
function vocabDoc(id){
  var C=core(),l=C.BYID[id],W=C.words(id);
  return {title:'Gateway Lesson '+pad(id)+' — Vocabulary: '+l.title,lines:['Lesson '+id+' · '+l.unit+' · '+W.length+' new words'],sections:[{title:'Vocabulary',tokens:[wordTbl(W)]}]};
}
function handoutDoc(id,k){
  var l=core().BYID[id],x=l[k];
  return {title:(k==='h1'?'HANDOUT 1 — SPEAKING':'HANDOUT 2 — TOPIC PRACTICE')+': '+x.title,lines:['Lesson '+id+' — '+l.title,'Topic: '+(l.topic||''),'Name: ____________________   Date: ______________'],sections:[{title:'Tasks',tokens:handoutTokens(l,k,false)}]};
}

/* ---------- toast ---------- */
var toastT;
function toast(msg,bad){
  var el=document.getElementById('toast');
  if(!el){el=document.createElement('div');el.id='toast';el.setAttribute('role','status');document.body.appendChild(el);}
  el.className=bad?'bad show':'show';el.textContent=msg;
  clearTimeout(toastT);toastT=setTimeout(function(){el.className=bad?'bad':'';},bad?5000:2600);
}

/* ---------- clipboard ---------- */
function legacyCopy(text){
  var ta=document.createElement('textarea');ta.value=text;ta.setAttribute('readonly','');
  ta.style.cssText='position:fixed;top:0;left:0;opacity:0;';document.body.appendChild(ta);ta.select();ta.setSelectionRange(0,text.length);
  var ok=false;try{ok=document.execCommand('copy');}catch(e){}
  document.body.removeChild(ta);return ok;
}
function copyDoc(d,okMsg){
  var parts;
  try{parts=docParts(d);}catch(e){toast('Copy failed: could not build the text ('+e.message+')',true);return Promise.resolve(false);}
  var done=function(){toast(okMsg);return true;};
  var fail=function(e){toast('Copy failed. '+(e&&e.message?e.message:'The browser blocked access to the clipboard.')+' Try another browser.',true);return false;};
  var rich=function(){
    if(navigator.clipboard&&navigator.clipboard.write&&window.ClipboardItem){
      return navigator.clipboard.write([new ClipboardItem({'text/plain':new Blob([parts.text],{type:'text/plain'}),'text/html':new Blob(['<meta charset="utf-8">'+parts.html],{type:'text/html'})})]);
    }
    return Promise.reject(new Error('no rich clipboard'));
  };
  var plain=function(){
    if(navigator.clipboard&&navigator.clipboard.writeText)return navigator.clipboard.writeText(parts.text);
    return Promise.reject(new Error('no clipboard api'));
  };
  return rich().catch(plain).then(done,function(){return legacyCopy(parts.text)?done():fail();});
}

/* ---------- PDF ---------- */
var libP=null;
function loadScript(src){return new Promise(function(res,rej){var s=document.createElement('script');s.src=src;s.onload=res;s.onerror=function(){rej(new Error('Could not load '+src));};document.head.appendChild(s);});}
function loadPdf(){
  if(libP)return libP;
  libP=loadScript('js/pdfmake.min.js').then(function(){return loadScript('js/pdf-fonts.js');}).then(function(){
    window.pdfMake.vfs=window.PDF_VFS;
    window.pdfMake.fonts={DejaVu:{normal:'DejaVuSans.ttf',bold:'DejaVuSans-Bold.ttf',italics:'DejaVuSans-Oblique.ttf',bolditalics:'DejaVuSans-BoldOblique.ttf'}};
  }).catch(function(e){libP=null;throw e;});
  return libP;
}
var NAVY='#14213d',ACC='#c2410c';
function inlPdf(s,plain,base){
  base=base||{};
  if(plain)return [Object.assign({text:String(s==null?'':s)},base)];
  s=String(s==null?'':s).replace(/_{3,}/g,'__________');
  var out=[],re=/\*\*(.+?)\*\*|(^|[^*])\*([^*\s][^*]*?)\*|`([^`]+)`/g,last=0,m;
  var push=function(t,extra){if(t)out.push(Object.assign({text:t},base,extra||{}));};
  while((m=re.exec(s))){
    if(m[1]!==undefined){push(s.slice(last,m.index));push(m[1],{bold:true});last=m.index+m[0].length;}
    else if(m[3]!==undefined){var pre=m[2]||'';push(s.slice(last,m.index)+pre);push(m[3],{italics:true});last=m.index+m[0].length;}
    else{push(s.slice(last,m.index));push(m[4],{background:'#f1ecdf'});last=m.index+m[0].length;}
  }
  push(s.slice(last));
  return out.length?out:[{text:''}];
}
var TLAYOUT={hLineWidth:function(){return .5;},vLineWidth:function(){return .5;},hLineColor:function(){return '#c9c0ac';},vLineColor:function(){return '#c9c0ac';},paddingLeft:function(){return 4;},paddingRight:function(){return 4;},paddingTop:function(){return 2.5;},paddingBottom:function(){return 2.5;},fillColor:function(r){return r===0?'#f3eee2':null;}};
function tokensPdf(tokens,opt){
  opt=opt||{};var fs=opt.fs||10,o=[];
  tokens.forEach(function(k){
    if(k.t==='h'){o.push({text:inlPdf(k.s),style:k.l<=3?'h3':'h4',keepWithNext:true});}
    else if(k.t==='p')o.push({text:inlPdf(k.s),margin:[0,0,0,5],lineHeight:1.15});
    else if(k.t==='note')o.push({table:{widths:['*'],body:[[{stack:k.s.split('\n').map(function(x){return {text:inlPdf(x),lineHeight:1.15};}),fillColor:'#fff1e8',margin:[2,2,2,2]}]]},layout:{hLineWidth:function(){return 0;},vLineWidth:function(i){return i===0?3:0;},vLineColor:function(){return ACC;}},margin:[0,2,0,6]});
    else if(k.t==='ul')o.push({ul:k.items.map(function(s){return {text:inlPdf(s),lineHeight:1.15};}),margin:[0,0,0,5]});
    else if(k.t==='ol')o.push({ol:k.items.map(function(s){return {text:inlPdf(s),lineHeight:1.15};}),start:k.start,margin:[0,0,0,5]});
    else if(k.t==='tbl'){
      var n=(k.head||k.rows[0]||[]).length;if(!n)return;
      var small=k.small||n>=5,sz=small?(opt.vocabFs||7.5):fs-0.5;
      var cell=function(c,hd){return {text:inlPdf(c,k.plain,hd?{bold:true}:{}),fontSize:sz};};
      var body=[];if(k.head)body.push(k.head.map(function(c){return cell(c,true);}));
      k.rows.forEach(function(r){var row=r.map(function(c){return cell(c,false);});while(row.length<n)row.push({text:''});body.push(row);});
      var widths=k.w&&k.w.length===n?k.w:Array.apply(null,Array(n)).map(function(){return '*';});
      o.push({table:{headerRows:k.head?1:0,widths:widths,dontBreakRows:true,body:body},layout:TLAYOUT,margin:[0,2,0,8]});
    }
  });
  return o;
}
function baseDD(o){
  return {
    pageSize:'A4',pageOrientation:o.landscape?'landscape':'portrait',pageMargins:o.landscape?[28,40,28,38]:[40,46,40,42],
    defaultStyle:{font:'DejaVu',fontSize:o.fs||10,color:'#1d2433'},
    styles:{
      title:{fontSize:18,bold:true,color:NAVY,margin:[0,0,0,2]},
      sec:{fontSize:13,bold:true,color:NAVY,margin:[0,10,0,4]},
      h3:{fontSize:11.5,bold:true,color:NAVY,margin:[0,7,0,3]},
      h4:{fontSize:10.5,bold:true,color:NAVY,margin:[0,5,0,2]},
      meta:{fontSize:9,color:'#5f6a7d',margin:[0,0,0,2]}
    },
    header:function(cp){return cp===1&&!o.headerOnFirst?null:{text:o.headerText||'Gateway Teacher Assistant',fontSize:8,color:'#7f93ba',margin:[o.landscape?28:40,18,0,0]};},
    footer:function(cp,pc){return {text:(o.footerText||'Gateway Teacher Assistant')+'  ·  page '+cp+' of '+pc,alignment:'center',fontSize:8,color:'#7f93ba',margin:[0,14,0,0]};},
    content:o.content
  };
}
function docPdf(d,o){
  o=o||{};
  var c=[{text:d.title,style:'title'}];
  (d.lines||[]).forEach(function(x){c.push({text:x,style:'meta'});});
  c.push({canvas:[{type:'line',x1:0,y1:2,x2:o.landscape?785:515,y2:2,lineWidth:1.2,lineColor:ACC}],margin:[0,2,0,6]});
  d.sections.forEach(function(s){
    if(d.sections.length>1||o.showSecTitle){
      var head=(s.n?s.n+'. ':'')+s.title+(s.min!=null?'   ['+s.min+' min]':'');
      c.push({text:head,style:'sec',keepWithNext:true,pageBreak:s.pageBreak?'before':undefined});
    }
    c=c.concat(tokensPdf(s.tokens,o));
  });
  return baseDD({landscape:o.landscape,fs:o.fs,content:c,headerText:o.headerText,footerText:o.footerText});
}
function saveBlob(blob,name){
  var a=document.createElement('a'),url=URL.createObjectURL(blob);
  a.href=url;a.download=name;a.style.display='none';document.body.appendChild(a);a.click();
  setTimeout(function(){document.body.removeChild(a);URL.revokeObjectURL(url);},4000);
}
function makePdf(dd,name,okMsg,busyMsg){
  toast(busyMsg||'Preparing the PDF…');
  return loadPdf().then(function(){
    return new Promise(function(res,rej){
      try{window.pdfMake.createPdf(dd).getBlob(function(b){res(b);});}catch(e){rej(e);}
    });
  }).then(function(blob){
    if(!blob||!blob.size)throw new Error('the PDF file is empty');
    saveBlob(blob,name);toast(okMsg);return true;
  }).catch(function(e){toast('PDF failed: '+(e&&e.message?e.message:e)+'. Please try again.',true);return false;});
}

/* ---------- public API ---------- */
var GTX={
  monthOf:monthOf,MONTH_SIZE:MONTH_SIZE,
  copyLesson:function(id,ver){var st=ver==='student';var dd=document.querySelector('details.cpick[open]');if(dd)dd.removeAttribute('open');return copyDoc(st?studentDoc(id):lessonDoc(id),st?'Student version copied successfully!':'Teacher version copied successfully!');},
  copyHomework:function(id){return copyDoc(homeworkDoc(id),'Homework copied successfully!');},
  copyVocab:function(id){return copyDoc(vocabDoc(id),core().words(id).length+' vocabulary words copied successfully!');},
  copyHandout:function(id,k){return copyDoc(handoutDoc(id,k),handoutName(k)+' copied successfully!');},
  pdfLesson:function(id,ver){
    var st=ver==='student',nm='Gateway_Lesson_'+pad(id)+(st?'_Student':'_Teacher')+'.pdf';
    return makePdf(docPdf(st?studentDoc(id):lessonDoc(id),{fs:st?10:9.5,headerText:'Gateway Teacher Assistant · Lesson '+id+(st?' · Student':' · Teacher'),footerText:'Gateway Lesson '+pad(id)+(st?' · Student version':' · Teacher version'),showSecTitle:true}),nm,(st?'Student':'Teacher')+' PDF downloaded: '+nm);
  },
  pdfHomework:function(id){var nm='Gateway_Lesson_'+pad(id)+'_Homework.pdf';return makePdf(docPdf(homeworkDoc(id),{fs:11,headerText:'Gateway Teacher Assistant · Lesson '+id,footerText:'Lesson '+id+' · Homework'}),nm,'Homework PDF downloaded: '+nm);},
  pdfVocab:function(id){var d=vocabDoc(id);return makePdf(docPdf(d,{landscape:true,fs:9,vocabFs:9,headerText:'Gateway Teacher Assistant · Lesson '+id+' · Vocabulary',footerText:'Gateway Lesson '+pad(id)+' · Vocabulary'}),'Gateway_Lesson_'+pad(id)+'_Vocabulary.pdf','Vocabulary PDF downloaded: Gateway_Lesson_'+pad(id)+'_Vocabulary.pdf');},
  pdfHandout:function(id,k){
    var d=handoutDoc(id,k),nm=k==='h1'?'Speaking':'TopicPractice';
    return makePdf(docPdf(d,{fs:11,headerOnFirst:false,headerText:'Gateway Teacher Assistant · Lesson '+id,footerText:'Lesson '+id+' · '+handoutName(k)}),'Gateway_Lesson_'+pad(id)+'_'+nm+'_Handout.pdf',handoutName(k)+' PDF downloaded.');
  },
  pdfAllHandouts:function(){
    var C=core(),L=C.LES,n=L.length,full=n>=C.TOTAL;
    var c=[
      {text:'GATEWAY TEACHER ASSISTANT',fontSize:26,bold:true,color:NAVY,alignment:'center',margin:[0,170,0,10]},
      {text:'COMPLETE HANDOUT COLLECTION',fontSize:19,bold:true,color:ACC,alignment:'center',margin:[0,0,0,14]},
      {text:'English Course — 4.5 Months',fontSize:15,alignment:'center',margin:[0,0,0,6]},
      {text:'Gateway 2nd Edition A1+',fontSize:11,alignment:'center',color:'#5f6a7d',margin:[0,0,0,30]},
      {text:(full?'Complete course: ':'Partial collection: ')+n+' of '+C.TOTAL+' lessons · '+(n*2)+' handouts (Speaking + Topic Practice for every lesson)',fontSize:10.5,alignment:'center',color:'#5f6a7d'},
      {text:'',pageBreak:'after'},
      {text:'Contents',style:'title',margin:[0,0,0,8]},
      {toc:{numberStyle:{bold:false}}}
    ];
    var lastM=0;
    L.forEach(function(l){
      var m=monthOf(l.id),first=true;
      ['h1','h2'].forEach(function(k,i){
        var items=[];
        if(i===0){
          if(m!==lastM){items.push({text:'MONTH '+m+(m===Math.ceil(C.TOTAL/MONTH_SIZE)&&C.TOTAL%MONTH_SIZE?' (half month)':''),fontSize:10,bold:true,color:ACC,margin:[0,0,0,2]});lastM=m;}
          items.push({text:'Lesson '+pad(l.id)+' — '+l.title,style:'title',fontSize:16,tocItem:true,tocStyle:{margin:[0,2,0,0]},tocMargin:[0,2,0,0]});
          items.push({text:l.unit+' · '+(l.topic||''),style:'meta',margin:[0,0,0,6]});
        } else items.push({text:'Lesson '+pad(l.id)+' — '+l.title+' (continued)',style:'meta',margin:[0,0,0,6]});
        items.push({text:(i?'HANDOUT 2 — TOPIC PRACTICE':'HANDOUT 1 — SPEAKING')+': '+l[k].title,style:'sec',margin:[0,2,0,2]});
        items.push({text:'Name: ____________________   Date: ______________',fontSize:9,color:'#5f6a7d',margin:[0,0,0,6]});
        items=items.concat(tokensPdf(parseMd(l[k].md),{fs:10.5}));
        items[0].pageBreak='before';
        c=c.concat(items);
      });
    });
    var dd=baseDD({fs:10.5,content:c,headerText:'Gateway Teacher Assistant · Complete Handout Collection',footerText:'Complete Handout Collection'});
    dd.header=function(cp){return cp<=2?null:{text:'Gateway Teacher Assistant · Complete Handout Collection',fontSize:8,color:'#7f93ba',margin:[40,18,0,0]};};
    return makePdf(dd,'Gateway_All_Handouts.pdf','All handouts PDF downloaded: '+n+' lessons, '+(n*2)+' handouts.','Preparing the PDF with '+(n*2)+' handouts — this can take up to a minute…');
  },
  _docs:{studentDoc:studentDoc,homeworkDoc:homeworkDoc,lessonDoc:lessonDoc,vocabDoc:vocabDoc,handoutDoc:handoutDoc,docParts:docParts}
};
window.GTX=GTX;
})();
