/* Groups every lesson's 60 words by topic source (Oxford Word Skills unit titles, then Teacher's Book, Workbook, added words). Order only — no word is changed. */
(function(){
'use strict';
var OWS=(window.META&&META.ows)||{};
function key(w){var s=w.src||'',m=s.match(/Oxford Word Skills Basic\s*—\s*Unit\s*(\d+)/);
  if(m){var n=+m[1];return {k:100+n,t:'Unit '+n+' · '+(OWS[n]?OWS[n][0]:'Oxford Word Skills'),oxf:1};}
  if(/Oxford Word Skills/.test(s))return {k:100,t:'Starter unit · Oxford Word Skills',oxf:1};
  if(/Teacher/.test(s))return {k:1000,t:'Words from the lesson texts · Teacher\'s Book'};
  if(/Workbook/.test(s))return {k:1100,t:'Words from the exercises · Workbook'};
  return {k:1200,t:'Extra A1 words · added by the author'};}
Object.keys(window.WORDS||{}).forEach(function(id){
  var a=window.WORDS[id];if(!a||!a.map)return;
  var tagged=a.map(function(w,i){var g=key(w);w.g=g.t;return {w:w,k:g.k,i:i,oxf:g.oxf};});
  tagged.sort(function(x,y){return x.k-y.k||x.i-y.i;});
  var first={};tagged.forEach(function(x){if(!first[x.w.g]&&window.WORD_ICONS&&WORD_ICONS[x.w.en])first[x.w.g]=WORD_ICONS[x.w.en];});
  tagged.forEach(function(x,i){a[i]=x.w;x.w.gi=first[x.w.g]||(x.oxf?'books':/Teacher/.test(x.w.g)?'open-book':/Workbook/.test(x.w.g)?'pencil':'sparkles');});
});
})();
