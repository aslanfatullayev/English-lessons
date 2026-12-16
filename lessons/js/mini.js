/* mini markdown: ## h3, ### h4, - list, 1. list, | table |, > note, **bold**, *it*, ___ blank */
(function(){
function esc(s){return s.replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;');}
function inl(s){
  s=esc(s);
  s=s.replace(/\*\*(.+?)\*\*/g,'<b>$1</b>').replace(/(^|[^*])\*([^*\s][^*]*?)\*/g,'$1<i>$2</i>');
  s=s.replace(/`([^`]+)`/g,'<code>$1</code>').replace(/_{3,}/g,'<span class="blank"></span>');
  return s;
}
window.md=function(src){
  if(!src) return '';
  var L=String(src).replace(/\r/g,'').split('\n'),o=[],i=0;
  while(i<L.length){
    var l=L[i];
    if(!l.trim()){i++;continue;}
    var m;
    if((m=l.match(/^(#{2,4})\s+(.*)$/))){var n=m[1].length+1;o.push('<h'+n+'>'+inl(m[2])+'</h'+n+'>');i++;continue;}
    if(/^\|/.test(l)){
      var rows=[];while(i<L.length&&/^\|/.test(L[i])){rows.push(L[i]);i++;}
      var cells=function(r){return r.replace(/^\||\|\s*$/g,'').split('|').map(function(c){return c.trim();});};
      var h='<table class="mt">',start=0;
      if(rows.length>1&&/^\|[\s:\-|]+\|?\s*$/.test(rows[1])){h+='<thead><tr>'+cells(rows[0]).map(function(c){return '<th>'+inl(c)+'</th>';}).join('')+'</tr></thead>';start=2;}
      h+='<tbody>';for(var k=start;k<rows.length;k++){h+='<tr>'+cells(rows[k]).map(function(c){return '<td>'+inl(c)+'</td>';}).join('')+'</tr>';}
      o.push(h+'</tbody></table>');continue;
    }
    if(/^\s*[-•]\s+/.test(l)){var li=[];while(i<L.length&&/^\s*[-•]\s+/.test(L[i])){li.push('<li>'+inl(L[i].replace(/^\s*[-•]\s+/,''))+'</li>');i++;}o.push('<ul>'+li.join('')+'</ul>');continue;}
    if(/^\s*\d+[.)]\s+/.test(l)){var st=parseInt(l.match(/^\s*(\d+)/)[1],10);var li2=[];while(i<L.length&&/^\s*\d+[.)]\s+/.test(L[i])){li2.push('<li>'+inl(L[i].replace(/^\s*\d+[.)]\s+/,''))+'</li>');i++;}o.push('<ol start="'+st+'">'+li2.join('')+'</ol>');continue;}
    if(/^>\s?/.test(l)){var q=[];while(i<L.length&&/^>\s?/.test(L[i])){q.push(L[i].replace(/^>\s?/,''));i++;}o.push('<div class="tip">'+inl(q.join(' '))+'</div>');continue;}
    var p=[];while(i<L.length&&L[i].trim()&&!/^(#{2,4}\s|\||\s*[-•]\s|\s*\d+[.)]\s|>)/.test(L[i])){p.push(L[i]);i++;}
    o.push('<p>'+inl(p.join(' '))+'</p>');
  }
  return o.join('\n');
};
})();
