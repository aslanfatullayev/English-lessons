/* Illustration layer. Artwork = Fluent Emoji Flat (Microsoft, MIT licence), loaded from data/icons.js,
   set on "stickers": a white card with a thick ink outline and a hard offset shadow, in the lesson's own colour.
   Output is plain SVG without text, so the same strings work on the page and inside the PDF files. */
(function(){
'use strict';
var IC=window.ICONS||{},LI=window.LESSON_ICONS||{};
function f2(n){return Math.round(n*10)/10;}
function R(x,y,w,h,f,rx,ex){return '<rect x="'+f2(x)+'" y="'+f2(y)+'" width="'+f2(w)+'" height="'+f2(h)+'" fill="'+f+'"'+(rx?' rx="'+f2(rx)+'"':'')+(ex||'')+'/>';}
function C(x,y,r,f,ex){return '<circle cx="'+f2(x)+'" cy="'+f2(y)+'" r="'+f2(r)+'" fill="'+f+'"'+(ex||'')+'/>';}
function P(d,f,st,sw,ex){return '<path d="'+d+'" fill="'+(f||'none')+'"'+(st?' stroke="'+st+'" stroke-width="'+sw+'" stroke-linecap="round" stroke-linejoin="round"':'')+(ex||'')+'/>';}
/* curated, saturated palettes: [colour, deep ink, accent, pale] */
var PAL=[['#f2543d','#6e1a10','#ffd23f','#ffeeea'],['#2f6fe0','#102a63','#ffd23f','#e9f1ff'],['#0a9a73','#04463a','#ff7a59','#e3f7f0'],['#6f4cf0','#27177a','#ffd23f','#efeaff'],
['#e8408a','#6e0f3d','#ffe14d','#ffe8f2'],['#008c95','#04464a','#ff8c1a','#dff4f5'],['#e8710a','#5e2d00','#3a8bff','#fff0dd'],['#3a4fc4','#141b5e','#ffbe0b','#e9ecff'],
['#d6304a','#650c1a','#ffd23f','#ffe6ea'],['#0a88b8','#04435a','#ff6b57','#def3fa'],['#5a9a14','#254306','#ff5fa2','#ecf7da'],['#a23fb5','#4a1156','#ffd23f','#f6e6f9']];
function mix(h,w){var n=parseInt(h.slice(1),16),r=n>>16,g=n>>8&255,b=n&255;var f=function(c){return Math.round(c+(255-c)*w);};return '#'+[f(r),f(g),f(b)].map(function(x){return x.toString(16).padStart(2,'0');}).join('');}
function pal(id){var q=PAL[(id*5)%12];return {a:q[0],d:q[1],b:q[2],l:q[3],m:mix(q[0],.62),a2:mix(q[0],.18),t:'#fff'};}
function names(id){return LI[id]||LI[1]||['star'];}
/* one icon drawn into a box of size s at x,y (optionally rotated about its centre) */
function ico(n,x,y,s,rot){var b=IC[n];if(!b)b=IC.star||'';return '<g transform="translate('+f2(x+s/2)+' '+f2(y+s/2)+')'+(rot?' rotate('+rot+')':'')+' translate('+f2(-s/2)+' '+f2(-s/2)+') scale('+f2(s/32)+')">'+b+'</g>';}
function sticker(n,x,y,s,rot,p,round){
  var cx=x+s/2,cy=y+s/2,rx=round?s/2:s*.27,sw=Math.max(2,s*.035),o=Math.max(3,s*.06);
  return '<g transform="rotate('+(rot||0)+' '+f2(cx)+' '+f2(cy)+')">'+R(x+o,y+o*1.15,s,s,p.d,rx)+R(x,y,s,s,'#fff',rx,' stroke="'+p.d+'" stroke-width="'+f2(sw)+'"')+ico(n,x+s*.15,y+s*.15,s*.7,0)+'</g>';
}
function sparkle(x,y,r,f){return P('M'+x+' '+(y-r)+'Q'+x+' '+y+' '+(x+r)+' '+y+'Q'+x+' '+y+' '+x+' '+(y+r)+'Q'+x+' '+y+' '+(x-r)+' '+y+'Q'+x+' '+y+' '+x+' '+(y-r)+'Z',f);}
function dots(id,w,h,col,op){var o='',i,j,k=id%4;
  if(k===0){for(i=0;i<w/20;i++)for(j=0;j<h/20;j++)o+=C(8+i*20+(j%2)*10,8+j*20,2.2,col);}
  else if(k===1){for(i=-4;i<w/16+4;i++)o+='<line x1="'+i*16+'" y1="0" x2="'+f2(i*16-h*.55)+'" y2="'+h+'" stroke="'+col+'" stroke-width="3"/>';}
  else if(k===2){for(i=0;i<6;i++)o+='<circle cx="'+w*.8+'" cy="'+h*.5+'" r="'+(34+i*30)+'" fill="none" stroke="'+col+'" stroke-width="2.5"/>';}
  else{for(i=0;i<w/26;i++)for(j=0;j<h/26;j++)o+='<path d="M'+(6+i*26)+' '+(12+j*26)+'h8M'+(10+i*26)+' '+(8+j*26)+'v8" stroke="'+col+'" stroke-width="2.2" fill="none"/>';}
  return '<g opacity="'+(op||.18)+'">'+o+'</g>';
}
var uid=0;
function wrap(vb,inner){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 '+vb[0]+' '+vb[1]+'">'+inner+'</svg>';}
/* ---- COVER 400×220 ---- */
function cover(id){
  var p=pal(id),n=names(id),v=id%3;
  var y1=v===1?60:40,y2=v===2?14:22;
  var i=R(0,0,400,220,p.a)+dots(id,400,220,'#fff',.2)+
    C(300,112,118,'#fff',' opacity=".13"')+P('M0 190Q100 160 200 186T400 176V220H0Z',p.d,null,0,' opacity=".28"')+
    sticker(n[0],250,y1,136,-6,p)+sticker(n[1],196,y2,70,8,p)+sticker(n[2],v===1?200:210,v===1?136:140,64,-9,p,true)+
    ico(n[3],338,v===2?150:14,52,10)+ico(n[4],346,v===2?20:164,44,-12)+sparkle(190,v===1?118:100,9,p.b)+sparkle(392,100,7,p.b)+sparkle(236,206,6,'#fff');
  return wrap([400,220],i);
}
/* ---- SCENE 400×170 (a = explanation, b = warm-up) ---- */
function scene(id,variant){
  var p=pal(id),n=names(id),b=variant==='b',i=R(0,0,400,170,p.l,18)+dots(id+1,400,170,p.a,.1)+R(0,140,400,30,p.a,0,' opacity=".16"');
  if(!b)i+=sticker(n[0],16,30,104,-5,p)+sticker(n[1],146,60,72,6,p)+sticker(n[2],238,18,96,-4,p)+sticker(n[3],338,66,52,8,p,true)+sparkle(138,28,8,p.b)+sparkle(232,150,6,p.a);
  else i+=sticker(n[2],24,52,78,-8,p)+sticker(n[0],140,16,118,4,p)+sticker(n[1],290,50,80,8,p)+sparkle(110,26,8,p.b)+sparkle(382,24,7,p.a)+ico(n[4],110,112,40,-10)+ico(n[5],268,114,38,12);
  i+=R(.75,.75,398.5,168.5,'none',18,' stroke="'+p.d+'" stroke-width="2"');
  return wrap([400,170],i);
}
var PEOPLE=['boy','girl','boy-medium','girl-medium','boy-dark','girl-dark','boy-light','girl-light','boy-medium-dark','girl-medium-dark'];
function bubble(x,y,w,h,col,tail){
  var d='M'+(x+12)+' '+y+'H'+(x+w-12)+'Q'+(x+w)+' '+y+' '+(x+w)+' '+(y+12)+'V'+(y+h-12)+'Q'+(x+w)+' '+(y+h)+' '+(x+w-12)+' '+(y+h)+'H'+(x+(tail>0?w*.6:w*.4)+14)+'L'+(x+(tail>0?w*.7:w*.3))+' '+(y+h+16)+'L'+(x+(tail>0?w*.6:w*.4)-8)+' '+(y+h)+'H'+(x+12)+'Q'+x+' '+(y+h)+' '+x+' '+(y+h-12)+'V'+(y+12)+'Q'+x+' '+y+' '+(x+12)+' '+y+'Z';
  return P(d,'#fff',col,3);
}
/* ---- SPEAKING banner 400×190: two avatars, two bubbles that carry the lesson's pictures ---- */
function comic(id){
  var p=pal(id),n=names(id),pa=PEOPLE[(id*3)%10],pb=PEOPLE[((id*3)+5)%10];
  var i=R(0,0,400,190,p.l,18)+dots(id+2,400,190,p.a,.1)+R(0,156,400,34,p.a,0,' opacity=".16"');
  i+=bubble(22,12,132,56,p.d,1)+ico(n[1],36,22,36,-6)+ico(n[4],86,22,36,6)+
     bubble(246,12,132,56,p.d,-1)+ico(n[2],260,22,36,6)+ico(n[5],310,22,36,-6);
  i+=C(66,132,44,p.a,' stroke="'+p.d+'" stroke-width="3"')+ico(pa,22,88,88,0)+C(334,132,44,p.b,' stroke="'+p.d+'" stroke-width="3"')+ico(pb,290,88,88,0);
  i+=sticker(n[0],152,78,96,-4,p)+sparkle(138,100,8,p.b)+sparkle(262,92,7,p.a);
  i+=R(1.5,1.5,397,187,'none',17,' stroke="'+p.d+'" stroke-width="3"');
  return wrap([400,190],i);
}
/* ---- TOPIC banner 400×120: a chain of pictures ---- */
function ribbon(id){
  var p=pal(id),n=names(id);
  var i=R(0,0,400,120,p.a,18)+dots(id+3,400,120,'#fff',.16)+R(0,92,400,28,p.d,0,' opacity=".25"');
  var xs=[18,118,218,318];
  xs.forEach(function(x,k){i+=sticker(n[k],x,16,72,k%2?5:-5,p);});
  [96,196,296].forEach(function(x){i+=P('M'+x+' 52h14M'+(x+8)+' 44l8 8l-8 8',null,'#fff',4);});
  return wrap([400,120],i);
}
function thumb(id){
  var p=pal(id),n=names(id);
  return wrap([100,100],R(0,0,100,100,p.a,20)+C(50,50,35,'#fff')+ico(n[0],24,24,52,0)+sparkle(84,18,6,p.b));
}
function mosaic(ids,w,h){
  var o='',nn=ids.length,tw=w/nn;
  ids.forEach(function(id,k){o+='<g transform="translate('+f2(k*tw+4)+' '+(k%2?22:6)+') rotate('+(k%2?4:-4)+' '+f2((tw-8)/2)+' '+f2((tw-8)/2)+')"><svg width="'+f2(tw-8)+'" height="'+f2(tw-8)+'" viewBox="0 0 100 100">'+thumb(id).replace(/^<svg[^>]*>|<\/svg>$/g,'')+'</svg></g>';});
  return wrap([w,h],o);
}
function icoSvg(n,size,bg){return '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"'+(size?' width="'+size+'" height="'+size+'"':'')+'>'+(IC[n]||IC.star||'')+'</svg>';}
var STAGE=['clipboard','check-mark-button','brain','fire','megaphone','light-bulb','open-book','input-latin-letters','speech-balloon','pencil','backpack','trophy'];
function stage(n,size){return icoSvg(STAGE[n-1]||'star',size);}
function wordSvg(en){var n=(window.WORD_ICONS||{})[en];return n&&IC[n]?icoSvg(n):'';}

/* ---- LOOK & TALK: a shelf scene built only from the lesson's own vocabulary; numbers let students point, match and ask about position ---- */
function lookData(id){
  var set=(window.PICSET&&PICSET[id])||[];if(set.length<4)return null;
  var it=set.slice(0,10).map(function(x,i){return {n:i+1,en:x[0],icon:x[1]};}),N=it.length;
  var rows=N<=5?1:2,top=rows===1?N:Math.ceil(N/2),cnt=[top,N-top];
  var k=0;for(var r=0;r<rows;r++)for(var c=0;c<cnt[r];c++){var o=it[k++];o.row=r;o.col=c;o.cols=cnt[r];o.rows=rows;
    o.where=(rows>1?(r===0?'on the top shelf':'on the bottom shelf')+', ':'')+(o.cols===1?'':(c===0?'on the left':c===o.cols-1?'on the right':'in the middle'));}
  return it;
}
function lookScene(id){
  var it=lookData(id);if(!it)return null;var p=pal(id),W=480,rows=it[0].rows,H=rows===1?176:262,s=66,o='';
  o+=R(0,0,W,H,p.l,16,' stroke="'+p.d+'" stroke-width="3"')+dots(id,W,H,p.a,.12);
  for(var r=0;r<rows;r++){var y=22+r*132,cs=it.filter(function(x){return x.row===r;}),c=cs.length;
    o+=R(14,y+s+10,W-28,10,p.a,5,' stroke="'+p.d+'" stroke-width="2.5"')+R(14,y+s+20,W-28,5,p.d,2.5);
    var gap=(W-60-c*s)/Math.max(1,c-1);if(c===1)gap=0;
    cs.forEach(function(x,i){var xx=c===1?(W-s)/2:30+i*(s+gap),rot=((x.n*7)%5-2)*2;
      o+=sticker(x.icon,xx,y+4,s,rot,p)+ico('keycap-'+x.n,xx-8,y-8,26,0);});
  }
  return wrap([W,H],o);
}
function hash(s){var h=0;for(var i=0;i<s.length;i++)h=(h*31+s.charCodeAt(i))|0;return Math.abs(h);}
function lookText(id){
  var it=lookData(id);if(!it)return null;var N=it.length,X=it[(id*3)%N],Y=it[(id*7+5)%N];
  var bank=it.slice().sort(function(a,b){return hash(a.en+id)-hash(b.en+id);}).map(function(x){return x.en;});
  var nb=function(x){return it.filter(function(y){return y.row===x.row&&Math.abs(y.col-x.col)===1;});};
  var nbw=nb(Y);
  var qs=['What can you see on the shelves? Say five things: *I can see …*','Where is number '+X.n+'? Use *on the top / bottom shelf, on the left / right, in the middle*.','What is next to number '+Y.n+'? Answer: *Number '+Y.n+' is next to …*'];
  var key=['**Matching:** '+it.map(function(x){return x.n+' '+x.en;}).join(', ')+'.','**Where is number '+X.n+'?** '+X.en+' — '+X.where+'.','**Next to number '+Y.n+' ('+Y.en+'):** '+(nbw.length?nbw.map(function(x){return 'number '+x.n+' ('+x.en+')';}).join(' and '):'nothing on the shelf next to it (it is alone).')+' (Layout answers refer to the picture on this page.)'];
  return {title:'Look and talk',intro:'Work with a partner. First write the number of each picture next to its word. Then answer the questions.',bank:bank,qs:qs,key:key,items:it};
}

/* ---- PLACE PREPOSITIONS: tiny diagrams (box + ball) that show the meaning; no text inside, captions are set by the page ---- */
var PREPS=['in','on','under','above','next to','behind','in front of','between'];
function prepSvg(name,id){var p=pal(id),sk=' stroke="'+p.d+'" stroke-width="2.6"',box=function(x,y,w,h){return R(x,y,w,h,p.a,6,sk);},ball=function(x,y,r){return C(x,y,r,p.b,sk)+P('M'+(x-r*.55)+' '+(y-r*.1)+'Q'+x+' '+(y-r*.9)+' '+(x+r*.55)+' '+(y-r*.1),null,'#fff',2,' opacity=".7"');},o='';
  var g=R(0,58,120,6,p.d,3);
  if(name==='in'){o=box(34,16,52,42)+R(34,16,52,10,p.d,4)+ball(60,42,11)+R(34,16,52,8,p.a,4,sk);}
  else if(name==='on'){o=box(30,34,60,26)+ball(60,22,12);}
  else if(name==='under'){o=R(24,14,72,9,p.a,4,sk)+R(30,23,7,36,p.d,2)+R(83,23,7,36,p.d,2)+ball(60,46,11);}
  else if(name==='above'){o=ball(60,12,10)+box(32,38,56,22);}
  else if(name==='next to'){o=box(14,30,44,30)+ball(88,46,13);}
  else if(name==='behind'){o=ball(62,36,16)+box(34,26,48,34);}
  else if(name==='in front of'){o=box(30,18,52,42)+ball(76,46,15);}
  else if(name==='between'){o=box(8,30,34,30)+ball(60,46,13)+box(78,30,34,30);}
  return wrap([120,70],g+o);
}
function prepsIn(txt){var t=String(txt).toLowerCase();return PREPS.filter(function(p){return t.indexOf(p)>=0&&p!=='in'&&p!=='on';}).length>=3?PREPS:null;}
window.ART={preps:prepsIn,prepSvg:prepSvg,look:function(id){var t=lookText(id);return t?{svg:lookScene(id),t:t}:null;},cover:cover,scene:scene,comic:comic,ribbon:ribbon,thumb:thumb,mosaic:mosaic,pal:pal,names:names,ico:icoSvg,word:wordSvg,stage:stage,has:function(n){return !!IC[n];}};
})();
