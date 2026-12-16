/* Visual layer of the site: covers, illustrated explanation blocks, comic speaking handouts, word cards. Content is never changed here. */
(function(){
'use strict';
function esc(s){return String(s==null?'':s).replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;');}
function inl(s){s=esc(s);return s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,'$1<i>$2</i>').replace(/`([^`]+)`/g,'<code>$1</code>').replace(/_{3,}/g,'<span class="blank"></span>');}
function theme(id){var p=ART.pal(id);return '--a:'+p.a+';--b:'+p.b+';--l:'+p.l+';--d:'+p.d+';--m:'+p.m+';';}
function cover(l,total){
  return '<div class="lcover" style="'+theme(l.id)+'"><div class="cv-bg">'+ART.cover(l.id)+'</div><div class="cv-txt"><span class="cv-num">LESSON '+l.id+' <small>/ '+total+'</small></span><h1>'+esc(l.title)+'</h1><p>'+esc(l.unit)+' · '+esc(l.topic||'')+'</p><span class="cv-min">⏱ 120 minutes</span></div></div>';
}
function bubbles(lines){
  var o='<div class="dlg">';
  lines.forEach(function(x,i){var m=x.replace(/^\s*>\s*/,'').match(/^\s*([A-Za-z]{1,10}):\s*(.*)$/);if(!m)return;
    o+='<div class="bub '+(i%2?'r':'l')+'"><span class="who">'+esc(m[1])+'</span><div class="say">'+inl(m[2])+'</div></div>';});
  return o+'</div>';
}
function isDialog(md){var L=md.split('\n').filter(function(x){return x.trim();});return L.length&&L.every(function(x){return /^>\s*[A-Za-z]{1,10}:\s/.test(x);});}
function chip(title){
  var m=String(title).match(/^(Part|Exercise)\s*(\d+)\s*[—–-]\s*(.*)$/i);
  if(m)return '<h3 class="pt"><span class="pn">'+m[2]+'</span><span><small>'+esc(m[1].toUpperCase())+'</small> '+inl(m[3])+'</span></h3>';
  return '<h3 class="pt"><span class="pn">★</span><span>'+inl(title)+'</span></h3>';
}
function sections(md){var o=[],cur=null;String(md||'').split('\n').forEach(function(l){var m=l.match(/^##\s+(.*)$/);if(m){cur={t:m[1],b:[]};o.push(cur);}else{if(!cur){cur={t:null,b:[]};o.push(cur);}cur.b.push(l);}});return o.map(function(s){s.b=s.b.join('\n').trim();return s;});}
function gapCards(body){
  var parts=body.split(/\n(?=\*\*Student [AB]\*\*)/);
  if(parts.length<3)return md(body);
  var intro=parts[0],a=parts[1],b=parts.slice(2).join('\n'),model='';
  var mm=b.match(/\n+(Model:.*)$/);if(mm){model=mm[1];b=b.slice(0,mm.index);}
  var strip=function(s){return s.replace(/^\*\*Student [AB]\*\*\s*/,'');};
  return md(intro)+'<div class="gap2"><div class="gcard A"><div class="gh">Student A</div>'+md(strip(a))+'</div><div class="gcard B"><div class="gh">Student B</div>'+md(strip(b))+'</div></div><div class="fold">✂ Fold the page: do not look at your partner\'s table!</div>'+(model?md(model).replace('<p>','<p class="model">'):'');
}
function lookHTML(LK){var t=LK.t;
  return '<div class="hcard look"><h3 class="pt"><span class="pn">★</span><span><small>LOOK AND TALK</small> What is on the shelves?</span></h3><p>'+esc(t.intro)+'</p><div class="lk-sc">'+LK.svg+'</div><div class="lk-bank"><b>Word bank</b>'+t.bank.map(function(w){return '<span><u></u>'+esc(w)+'</span>';}).join('')+'</div><ol class="lk-q">'+t.qs.map(function(q){return '<li>'+inl(q)+'</li>';}).join('')+'</ol></div>';}
function refData(l){
  var secs=String(l.explain.md||'').split(/\n(?=## )/),rules=[];
  secs.forEach(function(s){var ls=s.split('\n'),h=(ls[0].match(/^##\s+(.*)$/)||[])[1];if(!h||/comprehension|check/i.test(h))return;
    var body=ls.slice(1).filter(function(x){return !/^>\s*Answers?/i.test(x);}).join('\n').replace(/\*\*/g,'');
    var ex=(body.match(/\*[^*\n]{8,}\*/g)||[]).map(function(x){return x.slice(1,-1).trim();}).filter(function(x){return !/^answers?/i.test(x)&&!/\/[^\s\/]+\//.test(x);}).slice(0,2);
    if(ex.length)rules.push({h:h.replace(/^\d+\.\s*/,'').replace(/\s*\(.*?\)\s*$/,''),ex:ex});});
  var cats=[],gm=String(l.explain.md).match(/Groups?:\s*(.*)/);
  if(gm){var re=/\*\*([^*]+)\*\*\s*([^·\n]+)/g,m;while((m=re.exec(gm[1])))cats.push({label:m[1].trim(),words:m[2].split(',').map(function(x){return x.trim().replace(/\.$/,'');}).filter(Boolean)});}
  var t=l.explain.md+' '+((l.h2&&l.h2.md)||'')+' '+((l.h1&&l.h1.md)||''),pp=ART.preps(t);
  if(rules.length<2&&!pp&&cats.length<2)return null;
  return {rules:rules.filter(function(r){return r.ex.length;}).slice(0,4),preps:pp,cats:cats.length>1?cats:null};}
function catsHTML(l){var R=refData(l);if(!R||!R.cats)return '';var o='';
  if(R.cats){o+='<div class="cat-g infog"><div class="cat-t">Word groups</div>'+R.cats.map(function(c){return '<div class="cat"><b>'+esc(c.label)+'</b>'+c.words.map(function(w){var s=ART.word(w);return '<span>'+(s?'<i>'+s+'</i>':'')+esc(w)+'</span>';}).join('')+'</div>';}).join('')+'</div>';}
  return o;}
function refHTML(l){var R=refData(l);if(!R)return '';
  var o='<div class="hcard ref"><h3 class="pt"><span class="pn">✦</span><span><small>REMEMBER</small> Use this when you do the tasks</span></h3><div class="rf-g">';
  R.rules.forEach(function(r){o+='<div class="rf"><b>'+inl(r.h)+'</b>'+r.ex.map(function(e){return '<span class="rf-ex">'+inl(e)+'</span>';}).join('')+'</div>';});
  o+='</div>';
  if(R.preps){o+='<div class="pp-g">'+R.preps.map(function(p){return '<div class="pp">'+ART.prepSvg(p,l.id)+'<span>'+esc(p)+'</span></div>';}).join('')+'</div>';}
  return o+'</div>';}
function handout(l,k,withKey){
  var h=l[k];if(!h)return '';
  var kind=k==='h1'?'Speaking Handout':'Topic Practice Handout';
  var o='<div class="hd '+k+'" style="'+theme(l.id)+'"><div class="hd-ban">'+(k==='h1'?ART.comic(l.id):ART.ribbon(l.id))+'</div><div class="hd-top"><span class="hd-kind">'+(k==='h1'?'🗣 HANDOUT 1 · SPEAKING':'✏ HANDOUT 2 · TOPIC PRACTICE')+'</span><h2>'+esc(h.title)+'</h2><div class="nm">Name: ____________________ &nbsp; Date: ______________ &nbsp; Lesson '+l.id+' · '+esc(l.unit)+'</div></div>';
  var LK=k==='h1'?ART.look(l.id):null;
  if(k==='h2')o+=refHTML(l);
  if(LK)o+=lookHTML(LK,false);
  sections(h.md).forEach(function(s){
    if(s.t==null){o+='<div class="hcard">'+md(s.b)+'</div>';return;}
    var body;
    if(isDialog(s.b))body=bubbles(s.b.split('\n'));
    else if(/^>\s*[A-Za-z]{1,10}:\s/m.test(s.b)&&!/Student A/.test(s.b)){body='';var run=[],oth=[],fl=function(){if(oth.join('').trim())body+=md(oth.join('\n'));oth=[];if(run.length)body+=bubbles(run);run=[];};
      s.b.split('\n').forEach(function(x){if(/^>\s*[A-Za-z]{1,10}:\s/.test(x)){if(oth.length)fl();run.push(x);}else{if(run.length&&x.trim()){fl();}oth.push(x);}});fl();}
    else if(/Student A/.test(s.b)&&/Student B/.test(s.b))body=gapCards(s.b);
    else body=md(s.b);
    var cls=/^Text$/i.test(s.t)?' paper':(/^Exercise/i.test(s.t)?' task':'');
    o+='<div class="hcard'+cls+'">'+chip(s.t)+body+'</div>';
  });
  if(withKey&&h.key)o+='<div class="pb"></div><h2>Teacher\'s key — '+esc(h.title)+'</h2><div class="ans">'+md(h.key)+(LK?'<h4>Look and talk</h4>'+LK.t.key.map(function(x){return '<p>'+inl(x)+'</p>';}).join(''):'')+'</div>';
  return o+'</div>';
}
function explain(l,words){
  var o='<div class="expl" style="'+theme(l.id)+'"><div class="etop"><div class="scene">'+ART.scene(l.id,'a')+'</div>';
  if(words&&words.length){o+='<div class="kw"><b>KEY WORDS</b>'+words.slice(0,6).map(function(w){return '<span class="kwc"><i>'+esc(w.en)+'</i> <small>'+esc(w.ipa)+'</small><em>'+esc(w.uz)+' · '+esc(w.ru)+'</em></span>';}).join('')+'</div>';}
  o+='</div>'+catsHTML(l);
  sections(l.explain.md).forEach(function(s,i){
    if(s.t==null){o+='<div class="ec">'+md(s.b)+'</div>';return;}
    var chk=/comprehension|check/i.test(s.t),num=String(s.t).match(/^(\d+)\.\s*(.*)$/);
    o+='<div class="ec'+(chk?' chk':'')+'"><h3 class="ech"><span class="en">'+(chk?'?':(num?num[1]:(i+1)))+'</span><span>'+inl(num?num[2]:s.t)+'</span>'+(chk?'<em>CHECK YOURSELF</em>':'')+'</h3>'+md(s.b)+'</div>';
  });
  return o+'</div>';
}
function warm(l){
  return '<div class="wrm" style="'+theme(l.id)+'"><div class="scene sm">'+ART.scene(l.id,'b')+'</div><div class="wtx">'+md(l.warm.md)+'</div></div>';
}
function vcards(W,src){
  var o='',cur=null,n=0;
  W.forEach(function(w,i){
    if(w.g!==cur){if(cur!==null)o+='</div>';cur=w.g;var cnt=W.filter(function(x){return x.g===cur;}).length;
      o+='<div class="vgh">'+(w.gi&&ART.has(w.gi)?ART.ico(w.gi,30):'')+'<b>'+esc(w.g)+'</b><em>'+cnt+' words</em></div><div class="vgrid">';}
    var wi=ART.word(w.en);
    o+='<div class="vc"><span class="vn">'+(i+1)+'</span>'+(wi?'<span class="vic">'+wi+'</span>':'')+'<div class="ve">'+esc(w.en)+'</div><div class="vi">'+esc(w.ipa)+'</div><div class="vt"><span><b>UZ</b> '+esc(w.uz)+'</span><span><b>RU</b> '+esc(w.ru)+'</span></div><div class="vd">'+esc(w.def)+'</div>'+(src?'<div class="vs">'+esc(w.src||'')+'</div>':'')+'</div>';});
  return o+(cur!==null?'</div>':'');
}
function vbanner(l){return '<div class="vban" style="'+theme(l.id)+'">'+ART.ribbon(l.id)+'</div>';}
window.DSG={refData:refData,cover:cover,handout:handout,explain:explain,warm:warm,vcards:vcards,vbanner:vbanner,theme:theme,bubbles:bubbles,isDialog:isDialog};
})();
