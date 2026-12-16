(function(){
'use strict';
var META=window.META,WORDS=window.WORDS||{},WB=window.WB||{};
var LES=window.LESSONS.slice().sort(function(a,b){return a.id-b.id;});
var BYID={};LES.forEach(function(l){BYID[l.id]=l;});
var TOTAL=META.totalLessons||LES.length;
var $=function(s,r){return (r||document).querySelector(s);};
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
/* ---------- state ---------- */
var mem={done:{},start:'',pace:'plan',steps:{},gate:{}};
function load(){try{var s=localStorage.getItem('gta_state');if(s){var o=JSON.parse(s);mem.done=o.done||{};mem.start=o.start||'';mem.pace=o.pace||'plan';mem.steps=o.steps||{};mem.gate=o.gate||{};}}catch(e){}}
function save(){try{localStorage.setItem('gta_state',JSON.stringify(mem));}catch(e){}}
load();
function isDone(id){return !!mem.done[id];}
function doneCount(){return LES.filter(function(l){return isDone(l.id);}).length;}
function nextLesson(){for(var i=0;i<LES.length;i++){if(!isDone(LES[i].id))return LES[i];}return null;}
/* ---------- helpers ---------- */
var SORD=['hw','rev','warm','intro','voc','exp','sb','h2','h1','hwk','rev2'];
var K2B={hw:'s2',rev:'s3',warm:'s4',intro:'s5',exp:'s6',sb:'s7',voc:'s8',h1:'s9',h2:'s10',hwk:'s11',rev2:'s12'};
var BORD=['s1','s2','s3','s4','s5','s8','s6','s7','s10','s9','s11','s12'];
function stages(l){var t=l.times||{},m={};META.stages.forEach(function(s){m[s.k]=s;});return SORD.map(function(k){var s=m[k];return {k:s.k,n:s.n,m:t[s.k]!=null?t[s.k]:s.m};});}
function dateFor(id){
  if(!mem.start)return '';
  var p=mem.start.split('-'),d=new Date(+p[0],+p[1]-1,+p[2]);
  var sizes=mem.pace==='3'?[3]:mem.pace==='2'?[2]:[3,3,3,2],DAYS={2:[0,3],3:[0,2,4]};
  var n=0,w=0;
  while(true){var sz=sizes[w%sizes.length];if(id<=n+sz){var k=id-n-1;d.setDate(d.getDate()+w*7+DAYS[sz][k]);break;}n+=sz;w++;}
  return d.toLocaleDateString('ru-RU',{weekday:'short',day:'numeric',month:'short'});
}
function unitOf(l){return l.unit;}
function words(id){return WORDS[id]||[];}
function wbInfo(p){return WB[String(p)]||null;}
function pagesLabel(a){return a&&a.length?a.join(', '):'—';}
/* ---------- print ---------- */
function printHTML(inner,title,lab,cls){
  var pr=$('#printRoot');
  pr.innerHTML='<div class="ph"><b>Gateway Teacher Assistant · A1+</b><span>'+esc(lab||'')+'</span></div>'+inner;
  document.body.classList.add('printing');if(cls)document.body.classList.add(cls);
  var old=document.title;document.title=title||old;
  setTimeout(function(){try{window.print();}catch(e){}
    setTimeout(function(){document.body.classList.remove('printing');if(cls)document.body.classList.remove(cls);document.title=old;pr.innerHTML='';},400);},60);
}
function handoutHTML(l,which,withKey){
  var h=l[which];if(!h)return '';
  return DSG.handout(l,which,withKey);
}
function wordsHTML(id,l){
  var W=words(id);
  return '<h2>New Vocabulary — Lesson '+id+(l?': '+esc(l.title):'')+'</h2>'+wordTable(W,true);
}
function wordTable(W,src){
  var h='<table class="wt"><thead><tr><th>#</th><th>English</th><th>IPA</th><th>Uzbek</th><th>Russian</th><th>Definition</th>'+(src?'<th>Source</th>':'')+'</tr></thead><tbody>';
  W.forEach(function(w,i){h+='<tr><td>'+(i+1)+'</td><td class="en">'+esc(w.en)+'</td><td class="ipa">'+esc(w.ipa)+'</td><td>'+esc(w.uz)+'</td><td>'+esc(w.ru)+'</td><td>'+esc(w.def)+'</td>'+(src?'<td class="sr">'+esc(w.src)+'</td>':'')+'</tr>';});
  return h+'</tbody></table>';
}
window.GTA={
  ph:function(id,which,key){var l=BYID[id];printHTML(handoutHTML(l,which,key),'Lesson '+id+' '+which,'Lesson '+id+' · '+l.title);},
  pw:function(id){printHTML(wordsHTML(id,BYID[id]),'Words L'+id,'Lesson '+id,'wordsonly');},
  pp:function(){printHTML($('#view').innerHTML,document.title,'');},
  step:function(b,el){var o=mem.steps[CUR]=mem.steps[CUR]||{};if(o[b])delete o[b];else o[b]=1;save();el.classList.toggle('on',!!o[b]);barDraw();},
  gate:function(b,v,el){var o=mem.gate[CUR]=mem.gate[CUR]||{};v=String(v).trim();if(v===''||isNaN(v)){delete o[b];v='';}else{v=Math.max(0,Math.min(100,+v));o[b]=v;}save();var m=el.closest('.gate').querySelector('.gmsg');m.innerHTML=gateMsg(b,v);},
  goStage:function(s){var ids=BORD.filter(function(b){return B2S[b]===s;});var e=document.getElementById(ids[0]);if(e)e.scrollIntoView({behavior:'smooth'});},
  tm:function(k){if(k==='reset'){if(T.iv)clearInterval(T.iv);tmBind(CURB);tmDraw();return;}
    if(T.run){T.left=Math.max(0,(T.end-Date.now())/1000);T.run=false;clearInterval(T.iv);}
    else{if(T.idle&&T.b!==CURB)tmBind(CURB);if(T.left<=0)tmBind(T.b);T.idle=false;T.run=true;T.end=Date.now()+T.left*1000;T.iv=setInterval(tmDraw,250);}
    tmDraw();},
  tgl:function(id,el){if(el.checked)mem.done[id]=true;else delete mem.done[id];save();nav();},
  setStart:function(v){mem.start=v;save();route();},
  setPace:function(v){mem.pace=v;save();route();}
};
/* ---------- nav ---------- */
var LINKS=[['#/','Dashboard'],['#/roadmap','Course Roadmap'],['#/lessons','All Lessons'],['#/vocab','Vocabulary'],['#/handouts','ALL HANDOUTS'],['#/homework','Homework'],['#/progress','Progress Tracker'],['#/books','Gateway Book References']];
function nav(){
  var cur=location.hash||'#/';var h='';
  LINKS.forEach(function(a){var on=cur===a[0]||(a[0]!=='#/'&&cur.indexOf(a[0])===0);h+='<a href="'+a[0]+'" class="'+(on?'on':'')+'">'+a[1]+'</a>';});
  h+='<button class="navdl" onclick="GTX.pdfAllHandouts()">⬇ DOWNLOAD ALL '+(LES.length*2)+' HANDOUTS PDF</button>';
  h+='<div class="grp">Lessons</div>';
  META.units.forEach(function(u){
    var ls=LES.filter(function(l){return l.unit===u.id;});if(!ls.length)return;
    h+='<div class="ulab">'+esc(u.label)+'</div><div class="un">';
    ls.forEach(function(l){h+='<a href="#/lesson/'+l.id+'" title="'+esc(l.title)+'" class="'+(isDone(l.id)?'done ':'')+(cur==='#/lesson/'+l.id?'on':'')+'">'+l.id+'</a>';});
    h+='</div>';
  });
  $('#nav').innerHTML=h;
}
/* ---------- views ---------- */
function V(html){$('#view').innerHTML=html;window.scrollTo(0,0);}
function head(t,s){return '<h1>'+t+'</h1><p class="sub">'+(s||'')+'</p>';}
function lrow(l){return '<a class="lrow'+(isDone(l.id)?' done':'')+'" href="#/lesson/'+l.id+'"><span class="th" title="Lesson '+l.id+'">'+ART.thumb(l.id)+'<i>'+l.id+'</i></span><span class="t"><b>'+esc(l.title)+'</b><small>'+esc(l.unit)+' · '+esc(l.topic||'')+(dateFor(l.id)?' · '+dateFor(l.id):'')+'</small></span><span>'+(isDone(l.id)?'<span class="tag">done</span>':'')+'</span></a>';}
function dash(){
  var d=doneCount(),n=nextLesson(),pc=Math.round(100*d/TOTAL);
  var h='<div class="hero"><div class="hero-art">'+ART.mosaic([3,14,21,33,46,51],600,150)+'</div><div class="hero-tx"><h1>Gateway Teacher Assistant</h1><p>Ready-made 120-minute English lessons for Gateway 2nd Edition A1+ — a digital assistant for teachers</p></div></div>';
  h+='<div class="grid g4"><div class="stat"><b>'+TOTAL+'</b><span>lessons in the course</span></div><div class="stat"><b>'+d+'</b><span>lessons taught</span></div><div class="stat"><b>'+(LES.length)+'</b><span>lessons ready on the site</span></div><div class="stat"><b>'+LES.reduce(function(a,l){return a+words(l.id).length;},0)+'</b><span>words in the vocabulary lists</span></div></div>';
  h+='<div class="card" style="margin-top:16px"><b>Course progress: '+pc+'%</b><div class="bar" style="margin-top:8px"><i style="width:'+pc+'%"></i></div></div>';
  if(n){h+='<div class="card"><span class="tag o">Next lesson</span><h2 style="margin-top:8px">Lesson '+n.id+'. '+esc(n.title)+'</h2><p class="sub" style="margin:0 0 12px">'+esc(n.unit)+' · '+esc(n.topic||'')+(dateFor(n.id)?' · '+dateFor(n.id):'')+'</p><a class="btn acc" href="#/lesson/'+n.id+'">Open lesson →</a></div>';}
  h+='<div class="grid g2"><div class="card"><h3 style="margin-top:0">About the course</h3><ul><li>Level: Gateway 2nd Edition <b>A1+</b>, students aged 12+.</li><li>Starter unit + 10 units, '+TOTAL+' lessons of 120 minutes spread over <b>4.5 months</b> (about 12 lessons a month, 2–3 a week).</li><li>Every lesson: homework check, vocabulary revision, warm-up, explanation, Student\'s Book practice, 60 new words, 2 handouts, Workbook homework, review.</li></ul></div>';
  h+='<div class="card"><h3 style="margin-top:0">Lesson dates</h3><p class="src">Choose the date of the first lesson and the pace; the site will show a schedule.</p><input type="date" value="'+esc(mem.start)+'" onchange="GTA.setStart(this.value)"> <select onchange="GTA.setPace(this.value)"><option value="plan"'+(mem.pace==='plan'?' selected':'')+'>4.5-month plan: 2–3 lessons a week</option><option value="3"'+(mem.pace==='3'?' selected':'')+'>3 lessons a week (Mon/Wed/Fri)</option><option value="2"'+(mem.pace==='2'?' selected':'')+'>2 lessons a week (Mon/Thu)</option></select></div></div>';
  h+='<div class="card"><h3 style="margin-top:0">Books and sources</h3><table><tr><th>Book</th><th>What the site uses</th></tr><tr><td>Gateway Student\'s Book</td><td>Page and exercise numbers come from the headings and instructions in the Teacher\'s Book (the Student\'s Book itself was not provided).</td></tr><tr><td>Gateway Workbook</td><td>Page, exercises, instructions and answer key (the key comes from the Teacher\'s Book).</td></tr><tr><td>Vocabulary Book</td><td><b>Oxford Word Skills Basic</b> was provided — it is not the Gateway Vocabulary Book. Every word is labelled with its real source.</td></tr><tr><td>Gateway Teacher\'s Book</td><td>Methodology, answers, audioscripts and the Workbook answer key.</td></tr></table></div>';
  V(h);
}
function roadmap(){
  var months=Math.ceil(TOTAL/GTX.MONTH_SIZE);
  var h=head('Course Roadmap','4.5 months · '+TOTAL+' lessons of 120 minutes · about 12 lessons a month (about 3 a week).');
  for(var m=1;m<=months;m++){
    var ls=LES.filter(function(l){return GTX.monthOf(l.id)===m;});
    var tot=Math.min(m*GTX.MONTH_SIZE,TOTAL)-(m-1)*GTX.MONTH_SIZE;
    h+='<h3>Month '+m+(tot<GTX.MONTH_SIZE?' <span class="src">· half month</span>':'')+'</h3><div class="card" style="padding:10px 14px">';
    if(ls.length)ls.forEach(function(l){h+=lrow(l);});else h+='<p class="empty">The lessons for this month are not ready yet.</p>';
    h+='</div>';
  }
  V(h);
}
function lessons(){
  var h=head('All Lessons','All prepared lessons in order');
  META.units.forEach(function(u){var ls=LES.filter(function(l){return l.unit===u.id;});if(!ls.length)return;h+='<h3>'+esc(u.label)+' <span class="src">· SB '+esc(u.sb)+'</span></h3>';ls.forEach(function(l){h+=lrow(l);});});
  V(h);
}
function vocab(arg){
  var h=head('Vocabulary','Every lesson has 60 new words: Uzbek and Russian translation, English definition, IPA (British) and source.');
  h+='<div class="toolbar"><input type="text" id="q" placeholder="Search: word, translation, definition…" style="min-width:280px"><select id="vl"><option value="">All lessons</option>';
  LES.forEach(function(l){h+='<option value="'+l.id+'"'+(String(arg)===String(l.id)?' selected':'')+'>Lesson '+l.id+' — '+esc(l.title)+'</option>';});
  h+='</select></div><div id="vres"></div>';V(h);
  function draw(){
    var q=($('#q').value||'').toLowerCase(),sel=$('#vl').value,o='';
    LES.forEach(function(l){
      if(sel&&String(l.id)!==sel)return;
      var W=words(l.id).filter(function(w){return !q||(w.en+' '+w.uz+' '+w.ru+' '+w.def).toLowerCase().indexOf(q)>-1;});
      if(!W.length)return;
      o+='<div class="card"><div class="lhead"><h3 style="margin:0">Lesson '+l.id+'. '+esc(l.title)+' <span class="src">· '+W.length+' words</span></h3><button class="btn sm alt" onclick="GTA.pw('+l.id+')">Print / PDF</button></div>'+DSG.vcards(W,true)+'</div>';
    });
    $('#vres').innerHTML=o||'<p class="empty">Nothing found.</p>';
  }
  $('#q').oninput=draw;$('#vl').onchange=draw;draw();
}
function handouts(){
  var n=LES.length,months=Math.ceil(TOTAL/GTX.MONTH_SIZE);
  var h=head('ALL HANDOUTS','Every Speaking and Topic Practice handout of the course, by month and lesson. '+n+' of '+TOTAL+' lessons · '+(n*2)+' handouts.');
  h+='<div class="card"><div class="btnrow"><button class="btn acc" onclick="GTX.pdfAllHandouts()">⬇ DOWNLOAD ALL '+(n*2)+' HANDOUTS PDF</button></div><p class="src" style="margin:8px 0 0">One PDF with a title page and contents; each lesson starts on a new page (Speaking, then Topic Practice). Student version — no teacher keys. Built from the handouts on this site'+(n<TOTAL?' — <b>only '+n+' of '+TOTAL+' lessons are included</b>':'')+'.</p></div>';
  for(var m=1;m<=months;m++){
    var ls=LES.filter(function(l){return GTX.monthOf(l.id)===m;});if(!ls.length)continue;
    h+='<h3>MONTH '+m+'</h3>';
    ls.forEach(function(l){
      h+='<div class="card hrow"><a href="#/lesson/'+l.id+'"><b>Lesson '+(l.id<10?'0':'')+l.id+' — '+esc(l.title)+'</b></a><div class="src">'+esc(l.unit)+'</div>';
      ['h1','h2'].forEach(function(k){var x=l[k];h+='<div class="hline"><span><b>'+(k==='h1'?'Speaking Handout':'Topic Practice Handout')+':</b> '+esc(x.title)+'</span><span class="btnrow"><button class="btn sm alt" onclick="GTX.copyHandout('+l.id+',\''+k+'\')">Copy</button><button class="btn sm" onclick="GTX.pdfHandout('+l.id+',\''+k+'\')">PDF</button><button class="btn sm alt" onclick="GTA.ph('+l.id+',\''+k+'\',true)">Print + key</button><a class="btn sm alt" href="#/lesson/'+l.id+'/'+k+'">Open</a></span></div>';});
      h+='</div>';
    });
  }
  V(h);
}
function homeworkTbl(l){
  if(!l.hw||!l.hw.length)return '<p class="empty">No homework assigned.</p>';
  var h='';
  l.hw.forEach(function(x){
    var w=wbInfo(x.p);
    h+='<div class="card" style="padding:12px 16px"><b>Gateway Workbook · '+esc(l.unit)+' · page '+x.p+'</b>'+(x.ex?' · exercises '+esc(x.ex):' · whole page')+(w&&w.sec&&w.sec.length?' <span class="tag n">'+esc(w.sec.join(' / '))+'</span>':'');
    if(x.note)h+='<p style="margin:6px 0">'+esc(x.note)+'</p>';
    if(w&&w.ins&&w.ins.length)h+='<div class="src" style="margin-top:6px">Instructions on the page (read from the scan, approximate): '+w.ins.map(esc).join(' · ')+'</div>';
    if(w&&w.key&&w.key.length){h+='<details><summary>Answers (Teacher\'s Book — Workbook answer key)</summary><table>';w.key.forEach(function(k){h+='<tr><td style="width:120px">'+esc(k[0])+' ex. '+esc(k[1])+'</td><td>'+esc(k[2])+'</td></tr>';});h+='</table></details>';}
    else h+='<p class="src">No answer key for this page was found in the Teacher\'s Book — check it against the book.</p>';
    h+='</div>';
  });
  return h;
}
function homework(){
  var h=head('Homework','Homework comes from the Gateway Workbook and is checked at the start of the next lesson (stage 1).');
  h+='<table><tr><th>Assigned in lesson</th><th>Workbook</th><th>Checked</th></tr>';
  LES.forEach(function(l){
    var nx=BYID[l.id+1];
    h+='<tr><td><a href="#/lesson/'+l.id+'#s11">Lesson '+l.id+'</a> — '+esc(l.title)+'</td><td>'+(l.hw||[]).map(function(x){return 'p.'+x.p+(x.ex?' (ex. '+esc(x.ex)+')':'');}).join('; ')+'</td><td>'+(nx?'<a href="#/lesson/'+nx.id+'#s2">Lesson '+nx.id+', stage 1</a>':'<span class="empty">next lesson not ready yet</span>')+'</td></tr>';
  });
  V(h+'</table>');
}
function progress(){
  var h=head('Progress Tracker','Ticks are saved in this browser on this computer.');
  var d=doneCount();
  h+='<div class="grid g3"><div class="stat"><b>'+d+' / '+TOTAL+'</b><span>lessons taught</span></div><div class="stat"><b>'+d*60+'</b><span>words learned (60 per lesson)</span></div><div class="stat"><b>'+d*2+'</b><span>handouts used</span></div></div>';
  META.units.forEach(function(u){
    var ls=LES.filter(function(l){return l.unit===u.id;});if(!ls.length)return;
    var dn=ls.filter(function(l){return isDone(l.id);}).length;
    h+='<div class="card"><div class="lhead"><h3 style="margin:0">'+esc(u.label)+'</h3><span class="src">'+dn+' / '+ls.length+'</span></div><div class="bar" style="margin:8px 0"><i style="width:'+Math.round(100*dn/ls.length)+'%"></i></div>';
    ls.forEach(function(l){h+='<label class="chk" style="display:flex;margin:4px 0"><input type="checkbox" '+(isDone(l.id)?'checked':'')+' onchange="GTA.tgl('+l.id+',this)"> Lesson '+l.id+'. '+esc(l.title)+'</label>';});
    h+='</div>';
  });
  V(h);
}
function books(){
  var h=head('Gateway Book References','How the four books connect: topic → Student\'s Book → Teacher\'s Book → Workbook → Vocabulary Book.');
  h+='<div class="tip">Student\'s Book pages are taken from the section headings in the Teacher\'s Book (the Student\'s Book itself was not provided). Section pages and exercise numbers are reliable; check the exact position of an exercise inside a double-page spread against your own copy. SB, WB and TB are numbered separately. For the Teacher\'s Book the site gives the printed page and the PDF page.</div>';
  h+='<table><tr><th>Lesson / topic</th><th>Student\'s Book</th><th>Teacher\'s Book</th><th>Workbook</th><th>Vocabulary Book (Oxford Word Skills Basic)</th></tr>';
  LES.forEach(function(l){var r=l.refs||{};
    h+='<tr><td><a href="#/lesson/'+l.id+'"><b>'+l.id+'</b></a> '+esc(l.title)+'<br><span class="src">'+esc(l.unit)+'</span></td><td>'+(r.sb||[]).map(function(x){return 'p.'+esc(x.p)+' '+esc(x.s)+(x.ex?' (ex. '+esc(x.ex)+')':'');}).join('<br>')+'</td><td>'+(r.tb||[]).map(esc).join('<br>')+'</td><td>'+(l.hw||[]).map(function(x){return 'p.'+x.p;}).join(', ')+'</td><td>'+(r.ows||[]).map(function(u){var m=META.ows[u];return 'Unit '+u+(m?' — '+esc(m[0])+', p.'+m[1]:'');}).join('<br>')+'</td></tr>';
  });
  V(h+'</table>');
}
/* ---------- lesson page ---------- */
var COL=['#0f766e','#1d4ed8','#b45309','#7c3aed','#be123c','#14213d','#c2410c','#0e7490','#4d7c0f','#a21caf','#475569'];
/* ---------- lesson stages (IPE standard, mapped onto the existing blocks), progress bar, timer, check gate ---------- */
var ST7=[['Warm-up','Warm-up'],['Review','Review'],['Presentation','Present'],['Guided Practice','Guided'],['Freer Practice','Freer'],['Student Production','Produce'],['Wrap-up','Wrap-up']];
var B2S={s2:2,s3:2,s4:1,s5:1,s8:3,s6:3,s7:4,s10:5,s9:6,s11:7,s12:7};
var GATES={s6:'Below 80%: repeat the key rules with 2–3 new examples, then ask the check questions again.',s7:'Below 80%: go back to the Topic Explanation and redo 3–4 items orally with the Teacher\'s key, then check again.',s10:'Below 80%: re-read the REMEMBER box / Topic Explanation and do 3 more items of the same type on the board before the speaking activity.'};
var CUR=0,BMIN={};
function stepDone(b){return !!((mem.steps[CUR]||{})[b]);}
function gateHTML(b){var v=(mem.gate[CUR]||{})[b];
  return '<div class="gate" data-g="'+b+'"><b>✔ Check gate</b><label>Class answered correctly: <input type="number" min="0" max="100" step="5" inputmode="numeric" value="'+(v==null?'':v)+'" oninput="GTA.gate(\''+b+'\',this.value,this)"> %</label><span class="gmsg">'+gateMsg(b,v)+'</span><small>Your own estimate (answers are not collected automatically). Aim: 80% or more.</small></div>';}
function gateMsg(b,v){if(v===''||v==null||isNaN(v))return '';v=+v;return v>=80?'<em class="ok">✓ '+v+'% — gate passed, move on.</em>':'<em class="low">'+v+'% — '+esc(GATES[b])+' <a href="#/lesson/'+CUR+'#s6">Go to Topic Explanation</a></em>';}
function blk(n,id,title,min,body){
  var sg=B2S[id],tag=sg?'<span class="stg" title="Lesson stage '+sg+' of 7">'+sg+' · '+ST7[sg-1][0]+'</span>':'';
  BMIN[id]=min;
  var dn=sg?'<button class="sdone'+(stepDone(id)?' on':'')+'" onclick="GTA.step(\''+id+'\',this)" title="Mark this part as done" aria-label="Mark done">✓</button>':'';
  return '<section class="blk" id="'+id+'" data-min="'+(min==null?'':min)+'"><div class="bh"><span class="bi">'+ART.stage(n,34)+'<i>'+n+'</i></span><h2>'+title+'</h2>'+tag+(min!=null?'<span class="min">'+min+' min</span>':'')+dn+'</div><div class="bb">'+body+(GATES[id]?gateHTML(id):'')+'</div></section>';}
function stageBar(id){
  var chips=ST7.map(function(s,i){return '<button class="sc" data-s="'+(i+1)+'" onclick="GTA.goStage('+(i+1)+')" title="'+s[0]+'"><i>'+(i+1)+'</i><span>'+s[1]+'</span></button>';}).join('');
  return '<div class="sbar" id="sbar"><div class="sch">'+chips+'</div><div class="sprog"><div class="spb"><u id="spf"></u></div><small id="spt"></small></div><div class="stm"><b id="tmv">00:00</b><button class="tb" id="tmg" onclick="GTA.tm(\'go\')" title="Start / pause / resume">▶</button><button class="tb" onclick="GTA.tm(\'reset\')" title="Reset timer">↺</button><small id="tml"></small></div></div>';}
var T={b:null,total:0,left:0,run:false,end:0,iv:null,idle:true},CURB='s1';
function fmt(s){s=Math.max(0,Math.round(s));var m=Math.floor(s/60),r=s%60;return (m<10?'0':'')+m+':'+(r<10?'0':'')+r;}
function bname(b){var e=document.getElementById(b);var h=e&&e.querySelector('h2');return b==='s1'?'Whole lesson':(h?h.textContent.replace(/:.*$/,''):b);}
function tmBind(b){var e=document.getElementById(b);var m=e&&e.getAttribute('data-min');var mm=(m===''||m==null)?120:+m;T.b=b;T.total=mm*60;T.left=T.total;T.idle=true;T.run=false;}
function tmDraw(){var v=document.getElementById('tmv');if(!v)return;
  if(T.run)T.left=Math.max(0,(T.end-Date.now())/1000);
  v.textContent=fmt(T.left);v.className=T.run?'run':(T.left===0?'zero':'');
  var g=document.getElementById('tmg');g.textContent=T.run?'⏸':'▶';g.title=T.run?'Pause':(T.idle?'Start':'Resume');
  document.getElementById('tml').textContent=bname(T.b)+' · '+Math.round(T.total/60)+' min';
  if(T.run&&T.left<=0){T.run=false;clearInterval(T.iv);v.className='zero';beep();}}
function beep(){try{var C=window.AudioContext||window.webkitAudioContext,c=new C(),o=c.createOscillator(),g=c.createGain();o.connect(g);g.connect(c.destination);o.frequency.value=880;g.gain.value=.15;o.start();setTimeout(function(){o.stop();c.close();},600);}catch(e){}}
function barDraw(){
  var st={};Object.keys(B2S).forEach(function(b){var s=B2S[b];st[s]=st[s]||{n:0,d:0};st[s].n++;if(stepDone(b))st[s].d++;});
  var cs=document.querySelectorAll('#sbar .sc'),cur=B2S[CURB]||0;
  cs.forEach(function(c){var s=+c.getAttribute('data-s'),x=st[s];c.className='sc'+(x&&x.d===x.n?' done':'')+(s===cur?' cur':'');});
  var mins=0,all=0;Object.keys(B2S).forEach(function(b){var m=BMIN[b]||0;all+=m;if(stepDone(b))mins+=m;});
  var pc=all?Math.round(mins/all*100):0;
  var f=document.getElementById('spf');if(f)f.style.width=pc+'%';
  var t=document.getElementById('spt');if(t)t.textContent=mins+' / '+all+' min · '+pc+'%';}
function onScroll(){var ids=BORD.slice(),cur='s1';
  ids.forEach(function(b){var e=document.getElementById(b);if(e&&e.getBoundingClientRect().top<150)cur=b;});
  if(cur!==CURB){CURB=cur;barDraw();if(T.idle)tmBind(cur),tmDraw();}}
function initBar(id){
  CUR=id;CURB='s1';if(T.iv)clearInterval(T.iv);T.run=false;
  tmBind('s1');tmDraw();barDraw();onScroll();
  if(window._gtaScroll)window.removeEventListener('scroll',window._gtaScroll);window._gtaScroll=onScroll;window.addEventListener('scroll',onScroll,{passive:true});}
function lesson(id,sub){
  var l=BYID[id];if(!l){V(head('Lesson not found','This lesson is not ready yet.')+'<a class="btn" href="#/lessons">Back to all lessons</a>');return;}
  var S=stages(l),M={};S.forEach(function(s){M[s.k]=s.m;});
  var prev=BYID[id-1],next=BYID[id+1],r=l.refs||{};
  var h='<div class="lw" style="'+DSG.theme(id)+'">'+DSG.cover(l,TOTAL);
  h+='<div class="lhead"><div class="crumb">'+esc(l.unit)+' · Lesson '+l.id+' of '+TOTAL+(dateFor(id)?' · '+dateFor(id):'')+'</div><div class="pillrow"><label class="chk"><input type="checkbox" '+(isDone(id)?'checked':'')+' onchange="GTA.tgl('+id+',this)"> Lesson taught</label><button class="btn alt sm" onclick="GTA.pp()">Print / PDF this page</button></div></div>';
  h+='<div class="btnrow top"><details class="cpick"><summary class="btn acc">⧉ COPY FULL LESSON ▾</summary><div class="cpop"><button class="btn sm" onclick="GTX.copyLesson('+id+',\'teacher\')">Copy Teacher Version</button><button class="btn sm alt" onclick="GTX.copyLesson('+id+',\'student\')">Copy Student Version</button></div></details><button class="btn" onclick="GTX.pdfLesson('+id+',\'teacher\')">⬇ DOWNLOAD TEACHER PDF</button><button class="btn alt" onclick="GTX.pdfLesson('+id+',\'student\')">⬇ DOWNLOAD STUDENT PDF</button></div>';
  /* 1 overview */
  var o='<h3 style="margin-top:0">Lesson goals</h3>'+md((l.goals||[]).map(function(g){return '- '+g;}).join('\n'));
  o+='<h3>Gateway books for this lesson</h3><table><tr><th>Book</th><th>What to use</th></tr><tr><td>Student\'s Book</td><td>'+(r.sb||[]).map(function(x){return '<b>p.'+esc(x.p)+'</b> — '+esc(x.s)+(x.ex?', exercises '+esc(x.ex):'');}).join('<br>')+'</td></tr><tr><td>Teacher\'s Book</td><td>'+(r.tb||[]).map(esc).join('<br>')+'</td></tr><tr><td>Workbook (homework)</td><td>'+(l.hw||[]).map(function(x){return 'p.'+x.p+(x.ex?' (ex. '+esc(x.ex)+')':'');}).join(', ')+'</td></tr><tr><td>Vocabulary Book</td><td>'+(r.ows||[]).map(function(u){var m=META.ows[u];return 'Oxford Word Skills Basic, Unit '+u+(m?' «'+esc(m[0])+'», p.'+m[1]:'');}).join('<br>')+' <span class="src">(the Gateway Vocabulary Book was not provided)</span></td></tr></table>';
  o+='<h3>Lesson structure — 120 minutes</h3><div class="tl">'+S.map(function(s,i){return '<a href="#/lesson/'+id+'#'+K2B[s.k]+'" style="width:'+(s.m/120*100)+'%;background:'+COL[i]+'" title="'+esc(s.n)+' — '+s.m+' min">'+s.m+'</a>';}).join('')+'</div><div class="tlr">'+S.map(function(s,i){return '<span><i style="display:inline-block;width:10px;height:10px;background:'+COL[i]+';border-radius:2px"></i> '+esc(s.n)+' '+s.m+'′</span>';}).join('')+'</div>';
  CUR=id;BMIN={};var P={},NUM={};BORD.forEach(function(b,i){NUM[b]=i+1;});
  h+=stageBar(id);
  P.s1=blk(NUM.s1,'s1','Lesson Overview',null,o);
  /* 2 homework check */
  var hc;
  if(!prev)hc='<p class="empty">This is the first lesson of the course, so there is no previous homework. Use the time for getting to know the class and a short diagnostic: students say the English words and phrases they already know.</p>';
  else hc='<p>Checking the homework from lesson '+prev.id+' («'+esc(prev.title)+'»). <b>Procedure:</b> students compare answers in pairs (3 min) → go through disputed items with the key (10 min) → questions (2 min).</p>'+homeworkTbl(prev);
  P.s2=blk(NUM.s2,'s2','Previous Homework Checking',M.hw,hc);
  /* 3 vocab revision */
  var vr;
  if(!prev)vr='<p class="empty">There is nothing to revise yet. Instead, run a diagnostic (7 min): each student writes 10 English words they know in 2 minutes, then reads out one word at a time; repeated words are crossed out.</p>';
  else{var pw=words(prev.id).filter(function(w,i){return i%4===1;});
    vr='<p>Revise 15 words from the previous lesson (out of '+words(prev.id).length+'). <b>Game «Translation blitz»:</b> the teacher says a Russian word and students answer chorally with the English word and spell it; then the other way round (English → Uzbek). Write mistakes on the board.</p>'+wordTable(pw,false);}
  P.s3=blk(NUM.s3,'s3','Vocabulary Revision',M.rev,vr);
  /* 4-6 */
  P.s4=blk(NUM.s4,'s4','Warm-up Activity: '+esc(l.warm.title),M.warm,DSG.warm(l));
  P.s5=blk(NUM.s5,'s5','Lesson Introduction',M.intro,md(l.intro));
  P.s6=blk(NUM.s6,'s6','Topic Explanation: '+esc(l.explain.title),M.exp,DSG.explain(l,words(id)));
  var sb='<p class="src">Student\'s Book tasks. Page and exercise numbers follow the Teacher\'s Book: '+(r.tb||[]).map(esc).join('; ')+'</p><table><tr><th style="width:90px">SB</th><th>Task</th><th style="width:34%">Answers (Teacher\'s Book)</th></tr>';
  (l.sbp||[]).forEach(function(x){sb+='<tr><td><b>'+esc(x[0])+'</b></td><td>'+esc(x[1])+'</td><td>'+esc(x[2]||'—')+'</td></tr>';});
  sb+='</table>';if(l.sbNote)sb+=md(l.sbNote);
  P.s7=blk(NUM.s7,'s7',"Student's Book Practice",M.sb,sb);
  var W=words(id);
  var vb='<div class="toolbar btnrow"><button class="btn sm acc" onclick="GTX.copyVocab('+id+')">⧉ COPY VOCABULARY</button><button class="btn sm" onclick="GTX.pdfVocab('+id+')">⬇ DOWNLOAD VOCABULARY PDF</button><button class="btn alt sm" onclick="GTA.pw('+id+')">Print word list</button><span class="src">'+W.length+' new words · IPA is British English</span></div>'+(l.vocabNote?md(l.vocabNote):'<div class="tip"><b>How to work (20 min):</b> 1) show the words by topic and drill them chorally (5′); 2) students copy the translation and IPA (5′); 3) game «Guess the word»: the teacher reads a definition (5′); 4) mini-dictation of 10 words (5′).</div>')+DSG.vbanner(l)+DSG.vcards(W,true);
  P.s8=blk(NUM.s8,'s8','60 New Vocabulary Words',M.voc,vb);
  ['h1','h2'].forEach(function(k,i){var x=l[k];
    var b='<div class="toolbar btnrow"><button class="btn sm acc" onclick="GTX.copyHandout('+id+',\''+k+'\')">⧉ COPY HANDOUT</button><button class="btn sm" onclick="GTX.pdfHandout('+id+',\''+k+'\')">⬇ DOWNLOAD PDF</button><button class="btn sm alt" onclick="GTA.ph('+id+',\''+k+'\',false)">Print handout</button><button class="btn sm alt" onclick="GTA.ph('+id+',\''+k+'\',true)">Print + key</button></div><div id="'+k+'">'+DSG.handout(l,k,false)+'</div><details><summary>Teacher key</summary><div class="ans">'+md(x.key||'Open answers — students answer in their own words.')+'</div></details>';
    P['s'+(9+i)]=blk(NUM['s'+(9+i)],'s'+(9+i),(i?'Topic Handout: ':'Speaking Handout: ')+esc(x.title),M[k],b);});
  P.s11=blk(NUM.s11,'s11','Homework Assignment',M.hwk,'<div class="toolbar btnrow"><button class="btn sm acc" onclick="GTX.copyHomework('+id+')">⧉ COPY HOMEWORK</button><button class="btn sm" onclick="GTX.pdfHomework('+id+')">⬇ DOWNLOAD HOMEWORK PDF</button><span class="src">student version — no answers</span></div><p>Homework comes from the Gateway Workbook. Tell students the pages and exercises; it will be checked at the start of the next lesson.</p>'+homeworkTbl(l));
  P.s12=blk(NUM.s12,'s12','Lesson Review',M.rev2,md(l.review));
  h+=BORD.map(function(b){return P[b];}).join('');
  h+='<div class="nav2">'+(prev?'<a class="btn alt" href="#/lesson/'+prev.id+'">← Lesson '+prev.id+'</a>':'<span></span>')+(next?'<a class="btn" href="#/lesson/'+next.id+'">Lesson '+next.id+' →</a>':'<span></span>')+'</div>';
  V(h+'</div>');
  initBar(id);
  if(sub){var el=document.getElementById(sub);if(el)setTimeout(function(){el.scrollIntoView();},30);}
}
/* ---------- router ---------- */
function route(){
  var hs=location.hash||'#/';document.body.classList.remove('open');
  var m=hs.match(/^#\/lesson\/(\d+)(?:[\/#](\w+))?/);
  nav();
  if(m){var sub=m[2];if(sub==='h1'||sub==='h2')sub=sub;lesson(+m[1],sub&&/^s\d+$|^h[12]$/.test(sub)?sub:null);return;}
  var vm=hs.match(/^#\/vocab(?:\/(\d+))?/);
  if(vm)return vocab(vm[1]);
  var map={'#/':dash,'#/roadmap':roadmap,'#/lessons':lessons,'#/handouts':handouts,'#/homework':homework,'#/progress':progress,'#/books':books};
  (map[hs]||dash)();
}
window.GTA_CORE={LES:LES,BYID:BYID,META:META,words:words,wbInfo:wbInfo,stages:stages,TOTAL:TOTAL};
window.addEventListener('hashchange',route);
var mb=document.createElement('button');mb.className='menu-btn';mb.textContent='☰';mb.onclick=function(){document.body.classList.toggle('open');};document.body.appendChild(mb);
route();
})();
