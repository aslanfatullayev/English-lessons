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
function TBL(head,rows,o){o=o||{};return {t:'tbl',head:head,rows:rows,plain:!!o.plain,w:o.w||null,small:!!o.small,cards:!!o.cards,gs:o.gs||null};}
function wordTbl(W,withNo){
  return TBL(['#','English','IPA','Uzbek','Russian','English definition'],W.map(function(w,i){return [String(i+1),w.en,w.ipa,w.uz,w.ru,w.def];}),{plain:true,small:true,cards:true,w:[18,70,66,76,76,'*'],gs:W.map(function(w){return w.g?[w.g,w.gi]:null;})});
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
  var o=parseMd(x.md),RF=k==='h2'&&window.DSG?DSG.refData(l):null,LK=k==='h1'&&window.ART?ART.look(l.id):null;
  if(LK){var t=LK.t,pre=[T('Look and talk',3),P(t.intro),{t:'svg',svg:LK.svg,w:480},P('**Word bank** — write the number: '+t.bank.map(function(w){return '[ ___ ] '+w;}).join('   ')),{t:'ol',items:t.qs,start:1}];o=pre.concat(o);}
  if(RF){RF.cats=null;if(RF.rules.length>1||RF.preps)o=[{t:'ref',R:RF,id:l.id}].concat(o);}
  if(withKey&&LK){o.push(T('Teacher key',3));o=o.concat(parseMd(x.key||'Open answers — students answer in their own words.'));o.push(T('Look and talk — key',4));LK.t.key.forEach(function(q){o.push(P(q));});return o;}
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
  sec.push({n:4,title:'Warm-up Activity: '+l.warm.title,min:M.warm,art:{svg:ART.scene(id,'b'),w:250},tokens:parseMd(l.warm.md)});
  sec.push({n:5,title:'Lesson Introduction',min:M.intro,tokens:parseMd(l.intro)});
  var W=C.words(id);
  sec.push({n:8,pageBreak:true,title:W.length+' New Vocabulary Words',min:M.voc,art:{svg:ART.ribbon(id),w:300},tokens:(l.vocabNote?parseMd(l.vocabNote):[]).concat([wordTbl(W)])});
  sec.push({n:6,title:'Topic Explanation: '+l.explain.title,min:M.exp,art:{svg:ART.scene(id,'a'),w:300},tokens:parseMd(l.explain.md)});
  var sbt=[P('Student\'s Book tasks. Page and exercise numbers follow the Teacher\'s Book: '+(r.tb||[]).join('; ')),TBL(['SB','Task',"Answers (Teacher's Book)"],(l.sbp||[]).map(function(x){return [x[0],x[1],x[2]||'—'];}),{plain:true,w:[62,'*','*']})];
  if(l.sbNote)sbt=sbt.concat(parseMd(l.sbNote));
  sec.push({n:7,title:"Student's Book Practice",min:M.sb,tokens:sbt});
  [['h2',1],['h1',0]].forEach(function(p){var k=p[0],i=p[1],x=l[k];
    sec.push({n:9,pageBreak:true,title:(i?'Topic Practice Handout: ':'Speaking Handout: ')+x.title,min:M[k],art:{svg:i?ART.ribbon(id):ART.comic(id),w:i?300:330},tokens:handoutTokens(l,k,true)});});
  sec.push({n:11,title:'Homework Assignment',min:M.hwk,tokens:[P('Homework comes from the Gateway Workbook. It will be checked at the start of the next lesson.')].concat(hwTokens(l))});
  sec.push({n:12,title:'Lesson Review',min:M.rev2,tokens:parseMd(l.review)});
  sec.forEach(function(s,i){s.n=i+1;});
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
  add(W.length+' New Vocabulary Words',[wordTbl(W)],{pageBreak:true,art:{svg:ART.ribbon(id),w:300}});
  add('Topic Explanation: '+l.explain.title,studentExplain(l.explain.md),{art:{svg:ART.scene(id,'a'),w:300}});
  var tasks=(l.sbp||[]).map(function(x){return [x[0],scrub(x[1])];});
  if(tasks.length)add("Student's Book Practice",[TBL(['SB','Task'],tasks,{plain:true,w:[70,'*']})]);
  [['h2',1],['h1',0]].forEach(function(p){var k=p[0],i=p[1];add((i?'Topic Practice Handout: ':'Speaking Handout: ')+l[k].title,handoutTokens(l,k,false),{pageBreak:true,art:{svg:i?ART.ribbon(id):ART.comic(id),w:i?300:330}});});
  add('Homework',hwStudentTokens(l),{pageBreak:true});
  return sec;
}
function studentDoc(id){var l=core().BYID[id];return {id:id,cover:true,title:'Gateway Lesson '+pad(id)+' — '+l.title,lines:[l.unit+' · Lesson '+id+' of '+core().TOTAL,'Topic: '+(l.topic||''),'Student version'],sections:studentSections(id)};}
function homeworkDoc(id){
  var l=core().BYID[id];
  return {id:id,art:'ribbon',title:'Gateway Lesson '+pad(id)+' — Homework',lines:['Lesson '+id+' — '+l.title,'Topic: '+(l.topic||''),'Book: Gateway Workbook · '+l.unit,'Name: ____________________   Date: ______________'],sections:[{title:'Homework',tokens:hwStudentTokens(l)}]};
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
function lessonDoc(id){var l=core().BYID[id],hd=lessonHeader(l);return {id:id,cover:true,title:hd.title,lines:hd.lines,sections:lessonSections(id)};}
function vocabDoc(id){
  var C=core(),l=C.BYID[id],W=C.words(id);
  return {id:id,art:'ribbon',title:'Gateway Lesson '+pad(id)+' — Vocabulary: '+l.title,lines:['Lesson '+id+' · '+l.unit+' · '+W.length+' new words'],sections:[{title:'Vocabulary',tokens:[wordTbl(W)]}]};
}
function handoutDoc(id,k){
  var l=core().BYID[id],x=l[k];
  return {id:id,art:k==='h1'?'comic':'ribbon',title:(k==='h1'?'HANDOUT 1 — SPEAKING':'HANDOUT 2 — TOPIC PRACTICE')+': '+x.title,lines:['Lesson '+id+' — '+l.title+((l.topic||'').length<70?'  ·  Topic: '+l.topic:''),'Name: ____________________   Date: ______________'],sections:[{title:'Tasks',tokens:handoutTokens(l,k,false)}]};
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
var THM={a:NAVY,b:ACC,l:'#f3eee2',d:NAVY,m:'#c9c0ac'};
function setTheme(id){var p=id&&window.ART?ART.pal(id):null;THM=p?{a:p.a,b:p.b,l:p.l,d:p.d,m:p.m}:{a:NAVY,b:ACC,l:'#f3eee2',d:NAVY,m:'#c9c0ac'};}
function mkLayout(TH,z){z=z||1;return {hLineWidth:function(){return .5;},vLineWidth:function(){return .5;},hLineColor:function(){return TH.m||'#c9c0ac';},vLineColor:function(){return TH.m||'#c9c0ac';},paddingLeft:function(){return 4;},paddingRight:function(){return 4;},paddingTop:function(){return 2.5*z;},paddingBottom:function(){return 2.5*z;},fillColor:function(r){return r===0?TH.l:null;}};}
function tokensPdf(tokens,opt){
  var TH=THM;opt=opt||{};var fs=opt.fs||10,o=[],z=opt.z||1,LH=opt.z&&opt.z<1?1.08:1.15;
  tokens.forEach(function(k){
    if(k.t==='h'){
      var pm=String(k.s).match(/^(Part|Exercise)\s*(\d+)\s*[—–-]\s*(.*)$/i);
      if(pm)o.push({table:{widths:[22,'*'],body:[[{text:pm[2],bold:true,color:'#fff',fillColor:TH.a,alignment:'center',fontSize:fs>=10?10.5:fs+0.5,margin:[0,2*z,0,2*z]},{text:[{text:pm[1].toUpperCase()+'  ',fontSize:7.5,bold:true,color:TH.b}].concat(inlPdf(pm[3],false,{bold:true,color:TH.d,fontSize:fs>=10?11:fs+1})),fillColor:TH.l,margin:[4,3*z,0,2*z]}]]},layout:{hLineWidth:function(){return 0;},vLineWidth:function(){return 0;}},margin:[0,8*z,0,4*z],keepWithNext:true});
      else o.push({text:inlPdf(k.s),style:k.l<=3?'h3':'h4',keepWithNext:true});}
    else if(k.t==='ref'){var Rf=k.R,rows=Rf.rules.map(function(r){return [{text:[{text:r.h+'\n',bold:true,color:TH.d,fontSize:10}].concat(r.ex.map(function(e){return {text:'  ▸ '+e.replace(/[*]/g,'')+'\n',fontSize:9};})),fillColor:TH.l,margin:[4,3,4,3]}];});
      o.push({table:{widths:['*'],body:[[{text:'REMEMBER  ·  use this when you do the tasks',bold:true,color:'#fff',fillColor:TH.a,fontSize:9,margin:[6,3,0,3]}]].concat(rows)},layout:{hLineWidth:function(){return .6;},vLineWidth:function(){return .6;},hLineColor:function(){return TH.m;},vLineColor:function(){return TH.m;}},margin:[0,2,0,6*z]});
      if(Rf.cats){var cc=Rf.cats.map(function(c){return {stack:[{text:c.label,bold:true,color:'#fff',fillColor:TH.a,fontSize:9,margin:[3,2,3,2]}].concat(c.words.map(function(w){var sv=ART.word(w);return {columns:[sv?{svg:sv,width:13}:{text:'',width:13},{text:w,fontSize:8.5,margin:[3,1,0,0]}],columnGap:2,margin:[3,1,0,0]};})),margin:[0,0,0,3]};});
        o.push({table:{widths:cc.map(function(){return '*';}),dontBreakRows:true,body:[cc]},layout:{hLineWidth:function(){return .6;},vLineWidth:function(){return .6;},hLineColor:function(){return TH.m;},vLineColor:function(){return TH.m;}},margin:[0,0,0,6]});}
      if(Rf.preps){var cells=Rf.preps.map(function(p){return {stack:[{svg:ART.prepSvg(p,k.id),width:62,alignment:'center'},{text:p,fontSize:8,bold:true,alignment:'center',color:TH.d}],margin:[0,2,0,2]};});
        for(var pq=0;pq<cells.length;pq+=4){var pr=cells.slice(pq,pq+4);while(pr.length<4)pr.push({text:''});o.push({table:{widths:['*','*','*','*'],dontBreakRows:true,body:[pr]},layout:{hLineWidth:function(){return .6;},vLineWidth:function(){return .6;},hLineColor:function(){return TH.m;},vLineColor:function(){return TH.m;}},margin:[0,0,0,pq+4>=cells.length?8:0]});}}}
    else if(k.t==='svg')o.push({svg:k.svg,width:Math.min(k.w||480,opt.landscape?330:(opt.svgW||480)),alignment:'center',margin:[0,2*z,0,6*z]});
    else if(k.t==='p')o.push({text:inlPdf(k.s),margin:[0,0,0,5*z],lineHeight:LH});
    else if(k.t==='note'&&k.s.split('\n').every(function(x){return /^[A-Za-z]{1,10}:\s/.test(x);})){
      k.s.split('\n').forEach(function(x,ix){var mm=x.match(/^([A-Za-z]{1,10}):\s*(.*)$/),right=ix%2===1,col=right?TH.b:TH.a;
        o.push({table:{widths:['*'],body:[[{text:[{text:mm[1]+'  ',bold:true,color:col,fontSize:8}].concat(inlPdf(mm[2])),fillColor:right?'#ffffff':TH.l,margin:[4,3,4,3]}]]},layout:{hLineWidth:function(){return 1.3;},vLineWidth:function(){return 1.3;},hLineColor:function(){return col;},vLineColor:function(){return col;}},margin:right?[70,2*z,0,3*z]:[0,2*z,70,3*z],dontBreakRows:true});});
    }
    else if(k.t==='note')o.push({table:{widths:['*'],body:[[{stack:k.s.split('\n').map(function(x){return {text:inlPdf(x),lineHeight:1.15};}),fillColor:TH.l,margin:[2,2*z,2,2*z]}]]},layout:{hLineWidth:function(){return 0;},vLineWidth:function(i){return i===0?3:0;},vLineColor:function(){return TH.b;}},margin:[0,2*z,0,6*z]});
    else if(k.t==='ul')o.push({ul:k.items.map(function(s){return {text:inlPdf(s),lineHeight:LH};}),margin:[0,0,0,5*z]});
    else if(k.t==='ol')o.push({ol:k.items.map(function(s){return {text:inlPdf(s),lineHeight:LH};}),start:k.start,margin:[0,0,0,5*z]});
    else if(k.t==='tbl'){
      if(k.cards){
        var cols=opt.landscape?3:2,cells=[],cellOf=function(r){var wi=window.ART?ART.word(r[1]):'';var st={stack:[{text:[{text:r[0]+'  ',fontSize:7,color:'#a8a08c'},{text:r[1],bold:true,fontSize:11.5,color:TH.a},{text:'   '+r[2],fontSize:8.5,color:'#7a3a10'}],margin:[0,0,0,2]},{text:[{text:' UZ ',bold:true,color:'#fff',background:'#1d4ed8',fontSize:6.5},{text:'  '+r[3],fontSize:9}],margin:[0,0,0,1]},{text:[{text:' RU ',bold:true,color:'#fff',background:'#b45309',fontSize:6.5},{text:'  '+r[4],fontSize:9}],margin:[0,0,0,2]},{text:r[5],fontSize:7.5,color:'#5f6a7d',lineHeight:1.1}]};return {columns:[st,wi?{svg:wi,width:24,margin:[0,3,0,0]}:{text:'',width:2}],columnGap:3,margin:[2,2,2,2]};};
        var LY={hLineWidth:function(){return .6;},vLineWidth:function(){return .6;},hLineColor:function(){return TH.m;},vLineColor:function(){return TH.m;},paddingLeft:function(){return 5;},paddingRight:function(){return 5;},paddingTop:function(){return 3;},paddingBottom:function(){return 3;},fillColor:function(r,nd,c){return (r+c)%2?TH.l:null;}};
        var pend=null;
        var flush=function(cs){if(!cs.length)return;var rowsB=[];for(var q=0;q<cs.length;q+=cols){var row=cs.slice(q,q+cols);while(row.length<cols)row.push({text:''});rowsB.push(row);}
          var mk=function(b,mb){return {table:{widths:Array.apply(null,Array(cols)).map(function(){return '*';}),dontBreakRows:true,body:b},layout:LY,margin:[0,0,0,mb]};};
          if(pend){o.push({stack:[pend,mk(rowsB.slice(0,1),rowsB.length>1?0:8)],unbreakable:true});if(rowsB.length>1)o.push(mk(rowsB.slice(1),8));pend=null;}
          else o.push(mk(rowsB,8));};
        var curG=null;cells=[];
        k.rows.forEach(function(r,ix){var g=k.gs&&k.gs[ix];
          if(g&&g[0]!==curG){flush(cells);cells=[];curG=g[0];var cnt=k.gs.filter(function(x){return x&&x[0]===curG;}).length;
            var ic=g[1]&&window.ART&&ART.has(g[1])?{svg:ART.ico(g[1],20),width:20,fillColor:TH.a,margin:[6,3,0,3]}:{text:'',width:6,fillColor:TH.a};
            pend={table:{widths:[26,'*','auto'],body:[[ic,{text:curG,bold:true,color:'#fff',fontSize:10,fillColor:TH.a,margin:[2,5,0,4]},{text:cnt+(cnt===1?' word':' words'),color:'#fff',fontSize:8,fillColor:TH.a,margin:[0,6,8,4]}]]},layout:{hLineWidth:function(){return 0;},vLineWidth:function(){return 0;}},margin:[0,4,0,3]};}
          cells.push(cellOf(r));});
        flush(cells);
        return;
      }
      var n=(k.head||k.rows[0]||[]).length;if(!n)return;
      var small=k.small||n>=5,sz=small?(opt.vocabFs||7.5):fs-0.5;
      var cell=function(c,hd){return {text:inlPdf(c,k.plain,hd?{bold:true}:{}),fontSize:sz};};
      var body=[];if(k.head)body.push(k.head.map(function(c){return cell(c,true);}));
      k.rows.forEach(function(r){var row=r.map(function(c){return cell(c,false);});while(row.length<n)row.push({text:''});body.push(row);});
      var widths=k.w&&k.w.length===n?k.w:Array.apply(null,Array(n)).map(function(){return '*';});
      o.push({table:{headerRows:k.head?1:0,widths:widths,dontBreakRows:true,body:body},layout:mkLayout(TH,z),margin:[0,2*z,0,8*z]});
    }
  });
  return o;
}
function baseDD(o){
  return {
    pageSize:'A4',pageOrientation:o.landscape?'landscape':'portrait',pageMargins:o.margins||(o.landscape?[28,40,28,38]:[40,46,40,42]),
    defaultStyle:{font:'DejaVu',fontSize:o.fs||10,color:'#1d2433'},
    styles:{
      title:{fontSize:18,bold:true,color:NAVY,margin:[0,0,0,2]},
      sec:{fontSize:13,bold:true,color:NAVY,margin:[0,10*(o.z||1),0,4*(o.z||1)]},
      h3:{fontSize:11.5,bold:true,color:NAVY,margin:[0,7*(o.z||1),0,3*(o.z||1)]},
      h4:{fontSize:10.5,bold:true,color:NAVY,margin:[0,5*(o.z||1),0,2*(o.z||1)]},
      meta:{fontSize:9,color:'#5f6a7d',margin:[0,0,0,2]}
    },
    header:function(cp){return (cp===1&&!o.headerOnFirst)||o.noHeader?null:{text:o.headerText||'Gateway Teacher Assistant',fontSize:8,color:'#7f93ba',margin:[o.landscape?28:40,18,0,0]};},
    footer:function(cp,pc){if(o.onPC)o.onPC(pc);return {text:(o.footerText||'Gateway Teacher Assistant')+'  ·  page '+cp+' of '+pc,alignment:'center',fontSize:8,color:'#7f93ba',margin:[0,o.margins?8:14,0,0]};},
    content:o.content
  };
}
function stageIcon(t){t=String(t);return /Previous Homework/i.test(t)?'check-mark-button':/Overview/i.test(t)?'clipboard':/Revision/i.test(t)?'brain':/Warm/i.test(t)?'fire':/Introduction/i.test(t)?'megaphone':/Explanation/i.test(t)?'light-bulb':/Student's Book/i.test(t)?'open-book':/Vocabulary/i.test(t)?'input-latin-letters':/Speaking/i.test(t)?'speech-balloon':/Topic Practice/i.test(t)?'pencil':/Homework/i.test(t)?'backpack':/Review/i.test(t)?'trophy':/Tasks|Handout/i.test(t)?'pencil':'star';}
function secBar(s,withNo){
  var head=(withNo&&s.n?s.n+'   ':'')+s.title;
  var row=[{svg:ART.ico(stageIcon(s.title),16),width:16,fillColor:THM.a,margin:[8,4,0,4]},{text:head,color:'#fff',bold:true,fontSize:12,fillColor:THM.a,margin:[2,5,4,5]}];if(s.min!=null)row.push({text:s.min+' min',color:'#fff',bold:true,fontSize:9,fillColor:THM.b,margin:[8,7,8,6]});
  return {table:{widths:s.min!=null?[28,'*','auto']:[28,'*'],body:[row]},layout:{hLineWidth:function(){return 0;},vLineWidth:function(){return 0;}},margin:[0,12,0,6],keepWithNext:true,pageBreak:s.pageBreak?'before':undefined};
}
function docPdf(d,o){
  o=o||{};setTheme(d.id);
  var W=o.landscape?786:(o.margins?595-o.margins[0]-o.margins[2]:515),c=[];
  if(d.cover&&window.ART){
    c.push({svg:ART.cover(d.id),width:W,margin:[0,0,0,10]});
    c.push({text:'LESSON '+d.id+' / '+core().TOTAL+'   ·   120 MINUTES',fontSize:9,bold:true,color:THM.b,margin:[0,0,0,3]});
    c.push({text:d.title,fontSize:20,bold:true,color:THM.d,margin:[0,0,0,3]});
  } else {
    if(d.art&&window.ART&&d.id)c.push({svg:ART[d.art](d.id),width:o.artW||(o.landscape?300:(d.art==='comic'?370:330)),alignment:'center',margin:[0,0,0,o.z?3:8]});
    c.push({text:d.title,style:'title',color:THM.d,fontSize:o.titleFs||undefined});
  }
  (d.lines||[]).forEach(function(x){c.push({text:x,style:'meta'});});
  c.push({canvas:[{type:'line',x1:0,y1:2,x2:W,y2:2,lineWidth:2.2,lineColor:THM.b}],margin:[0,3*(o.z||1),0,6*(o.z||1)]});
  d.sections.forEach(function(s){
    if(d.sections.length>1||o.showSecTitle)c.push(secBar(s,true));
    if(s.art&&window.ART)c.push({svg:s.art.svg,width:o.landscape?Math.min(s.art.w,300):s.art.w,alignment:'center',margin:[0,0,0,8]});
    c=c.concat(tokensPdf(s.tokens,o));
  });
  return baseDD({landscape:o.landscape,fs:o.fs,z:o.z,margins:o.margins,noHeader:o.noHeader,onPC:o.onPC,content:c,headerText:o.headerText,footerText:o.footerText});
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

/* compact print layout for handouts: fewer sheets (one page per handout where it fits, so Speaking + Topic Practice print double-sided on one sheet) */
function hOpt(id,k,extra,cfg){
  var f=cfg||(window.HFIT&&window.HFIT[id+k])||[9.5,.6];
  var o={fs:f[0],z:f[1],margins:[32,30,32,30],noHeader:true,artW:k==='h1'?170:150,titleFs:14,svgW:f[2]||(f[0]<9.5?250:300),headerOnFirst:false};
  for(var q in extra)o[q]=extra[q];return o;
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
    return makePdf(docPdf(d,hOpt(id,k,{headerText:'Gateway Teacher Assistant · Lesson '+id,footerText:'Lesson '+id+' · '+handoutName(k)})),'Gateway_Lesson_'+pad(id)+'_'+nm+'_Handout.pdf',handoutName(k)+' PDF downloaded.');
  },
  _fit:function(id,k,cfg){var pc=0,d=handoutDoc(id,k),o=hOpt(id,k,{headerText:'x',footerText:'x',margins:[32,30,32,38]},cfg);o.onPC=function(n){pc=n;};
    return loadPdf().then(function(){return new Promise(function(res,rej){try{window.pdfMake.createPdf(docPdf(d,o)).getBlob(function(){res(pc);});}catch(er){rej(er);}});});},
  pdfAllHandouts:function(){
    var C=core(),L=C.LES,n=L.length,full=n>=C.TOTAL;
    var c=[
      {svg:ART.mosaic([1,3,14,21,33,38,46,51,24,29],1000,170),width:515,margin:[0,40,0,30]},
      {text:'GATEWAY TEACHER ASSISTANT',fontSize:26,bold:true,color:NAVY,alignment:'center',margin:[0,40,0,10]},
      {text:'COMPLETE HANDOUT COLLECTION',fontSize:19,bold:true,color:ACC,alignment:'center',margin:[0,0,0,14]},
      {text:'English Course — 4.5 Months',fontSize:15,alignment:'center',margin:[0,0,0,6]},
      {text:'Gateway 2nd Edition A1+',fontSize:11,alignment:'center',color:'#5f6a7d',margin:[0,0,0,30]},
      {text:(full?'Complete course: ':'Partial collection: ')+n+' of '+C.TOTAL+' lessons · '+(n*2)+' handouts (Speaking + Topic Practice for every lesson)',fontSize:10.5,alignment:'center',color:'#5f6a7d'},
      {text:'',pageBreak:'after'},
      {text:'Contents',style:'title',margin:[0,0,0,3]},
      {text:'To save paper: print pages 4–'+(n*2+3)+' double-sided (flip on the long edge). Every handout is exactly one page, so each sheet carries one lesson: Speaking on the front, Topic Practice on the back.',fontSize:9,color:'#5f6a7d',margin:[0,0,0,8]},
      {toc:{numberStyle:{bold:false,fontSize:9.5}}}
    ];
    L.forEach(function(l){
      ['h1','h2'].forEach(function(k,i){
        var items=docPdf(handoutDoc(l.id,k),hOpt(l.id,k)).content;
        if(i===0){var mi=items.filter(function(x){return x&&x.style==='meta';})[0];if(mi){mi.tocItem=true;mi.tocStyle={fontSize:8.5};mi.tocMargin=[0,0.5,0,0];}}
        var hfs=hOpt(l.id,k).fs;items.forEach(function(x){if(x&&x.fontSize==null&&!x.style&&!x.svg&&!x.canvas)x.fontSize=hfs;});
        items[0].pageBreak='before';
        c=c.concat(items);
      });
    });
    var dd=baseDD({fs:9.5,z:.6,margins:[32,30,32,30],content:c,headerText:'',footerText:'Complete Handout Collection — print double-sided: one sheet per lesson'});
    dd.header=function(){return null;};
    return makePdf(dd,'Gateway_All_Handouts.pdf','All handouts PDF downloaded: '+n+' lessons, '+(n*2)+' handouts.','Preparing the PDF with '+(n*2)+' handouts — this can take up to a minute…');
  },
  _docs:{studentDoc:studentDoc,homeworkDoc:homeworkDoc,lessonDoc:lessonDoc,vocabDoc:vocabDoc,handoutDoc:handoutDoc,docParts:docParts}
};
window.GTX=GTX;
})();
