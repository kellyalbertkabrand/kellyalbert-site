/* KA · o filme continua depois da abertura.
   1. Renasce: no convite final, os pedaços da pedra voltam e formam o busto (segue a rolagem, sem travar).
   2. Passagem: ao tocar em um case ou serviço, a peça e a cor tomam a tela até a próxima página. */
(function(){
  'use strict';
  var calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function lim(x){return Math.max(0,Math.min(1,x));}
  function suave(x){return x*x*(3-2*x);}

  var R=document.querySelector('[data-renasce]');
  if(R&&!calmo)(function(){
    var capa=R.querySelector('img'),sec=R.closest('section'),cv=document.createElement('canvas'),cx=cv.getContext('2d');if(!cx)return;
    cv.className='renasce__pedacos';cv.setAttribute('aria-hidden','true');sec.insertBefore(cv,sec.firstChild);
    var C=9,L=15,pecas=[],W=0,H=0,d=1,box=null,pos=null,vis=false,vivo=false,pronto=0,pedra=new Image(),busto=new Image();
    var semente=7;function sorte(){semente=(semente*16807)%2147483647;return semente/2147483647;}
    /* malha irregular: cada célula vira um pedaço de pedra */
    var malha=[];for(var y=0;y<=L;y++){malha[y]=[];for(var x=0;x<=C;x++)malha[y][x]=[(x+(x&&x<C?(sorte()-.5)*.72:0))/C,(y+(y&&y<L?(sorte()-.5)*.72:0))/L];}
    function corta(){
      var bw=box.w,bh=box.h,m=2;pecas=[];
      for(var y=0;y<L;y++)for(var x=0;x<C;x++){
        var q=[malha[y][x],malha[y][x+1],malha[y+1][x+1],malha[y+1][x]].map(function(p){return [p[0]*bw,p[1]*bh];});
        var xs=q.map(function(p){return p[0];}),ys=q.map(function(p){return p[1];}),x0=Math.min.apply(0,xs)-m,y0=Math.min.apply(0,ys)-m,w=Math.max.apply(0,xs)+m-x0,h=Math.max.apply(0,ys)+m-y0;
        var t=[pedra,busto].map(function(im){var c=document.createElement('canvas');c.width=Math.ceil(w*d);c.height=Math.ceil(h*d);var g=c.getContext('2d');g.scale(d,d);g.translate(-x0,-y0);
          g.beginPath();q.forEach(function(p,i){g[i?'lineTo':'moveTo'](p[0],p[1]);});g.closePath();g.fill();g.lineWidth=1.2;g.lineJoin='round';g.stroke();
          g.globalCompositeOperation='source-in';g.drawImage(im,0,0,bw,bh);return c;});
        var px=(x+.5)/C-.5,py=(y+.5)/L,a=sorte()*6.28;
        pecas.push({t:t,x:x0+w/2,y:y0+h/2,w:w,h:h,q:q.map(function(p){return [p[0]-x0-w/2,p[1]-y0-h/2];}),
          /* sai de longe: dos lados e de cima, de onde a página veio */
          r:[0,1,2,3].map(function(){return sorte()<.24?.6+sorte()*1.9:0;}),dx:(px*2.2+(sorte()-.5)*1.5)*Math.max(W*.62,bw),dy:-(.25+sorte()*.9)*Math.min(H*.6,620)+py*H*.35,g:(sorte()-.5)*5,e:.55+sorte()*.7,
          at:(1-py)*.34+sorte()*.16,f:a});}
    }
    function mede(){d=Math.min(devicePixelRatio||1,2);W=sec.clientWidth;H=sec.clientHeight;cv.width=Math.round(W*d);cv.height=Math.round(H*d);
      var a=capa.getBoundingClientRect(),b=sec.getBoundingClientRect();if(!a.width||pronto<2)return;box={x:a.left-b.left,y:a.top-b.top,w:a.width,h:a.height};corta();}
    function alvo(){var b=sec.getBoundingClientRect(),h=innerHeight,meio=b.top+box.y+box.h/2;
      /* começa quando a cena aponta na tela e termina com o busto no meio dela */
      return lim((h*1.12-meio)/(h*.6));}
    function pinta(p,ts){
      cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,W,H);var cheio=lim((p-.9)/.1);
      R.style.setProperty('--luz',suave(lim((p-.55)/.45)).toFixed(3));R.classList.toggle('renasceu',p>.985);capa.style.opacity=p>.985?1:0;
      if(p>.985)return;
      pecas.forEach(function(k){
        var l=lim((p/.92-k.at)/.5),s=1-Math.pow(1-l,3),r=1-s,b=Math.sin(ts*.9+k.f)*7*r;
        var x=box.x+k.x+k.dx*r,y=box.y+k.y+k.dy*r+b,z=k.e+(1-k.e)*s;
        cx.save();cx.translate(x,y);cx.rotate(k.g*r);cx.scale(z,z);var o=lim(l*5+.12)*(p>0?1:0),m=suave(lim((l-.55)/.45));
        if(m<1){cx.globalAlpha=o;cx.drawImage(k.t[0],-k.w/2,-k.h/2,k.w,k.h);}
        if(m>0){cx.globalAlpha=o*m;cx.drawImage(k.t[1],-k.w/2,-k.h/2,k.w,k.h);}
        cx.restore();});
      /* as emendas acendem quando os pedaços encostam */
      var brasa=lim((p-.6)/.28)*(1-cheio);
      if(brasa>0){cx.save();cx.globalCompositeOperation='source-atop';cx.lineJoin='round';
        cx.lineCap='round';[[4.5,.2],[1,.95]].forEach(function(n){cx.strokeStyle='rgba(240,128,48,'+(n[1]*brasa)+')';
          pecas.forEach(function(k){if((p/.92-k.at)/.5<.97)return;k.r.forEach(function(g,i){if(!g)return;var a=k.q[i],b=k.q[(i+1)%4];cx.lineWidth=n[0]*g;cx.beginPath();cx.moveTo(box.x+k.x+a[0],box.y+k.y+a[1]);cx.lineTo(box.x+k.x+b[0],box.y+k.y+b[1]);cx.stroke();});});});
        cx.restore();}
    }
    function quadro(ts){if(!vis){vivo=false;return;}var a=alvo();if(pos===null)pos=a;pos+=(a-pos)*.11;if(Math.abs(a-pos)<.0008)pos=a;pinta(pos,ts/1000);R.dataset.p=pos.toFixed(2);requestAnimationFrame(quadro);}
    function acorda(){if(vis&&!vivo&&pronto>1){vivo=true;if(!box)mede();requestAnimationFrame(quadro);}}
    function chega(){if(++pronto<2)return;mede();acorda();}
    function falha(){cv.remove();capa.style.opacity=1;R.classList.add('renasceu');R.style.setProperty('--luz',1);vis=false;pronto=-9;}
    new IntersectionObserver(function(e){vis=e[0].isIntersecting;
      if(vis&&!pedra.src){pedra.onload=busto.onload=chega;pedra.onerror=busto.onerror=falha;pedra.src=R.dataset.renasce;busto.src=capa.currentSrc||capa.src;}
      if(!vis)pos=null;acorda();},{rootMargin:'60% 0px'}).observe(sec);
    var larg=0;addEventListener('resize',function(){if(pronto>1&&innerWidth!==larg){larg=innerWidth;mede();}});larg=innerWidth;
    if('ResizeObserver' in window)new ResizeObserver(function(){if(pronto>1)mede();}).observe(sec);
  })();
  else if(R){R.classList.add('renasceu');R.style.setProperty('--luz',1);}

  /* ===== Passagem entre páginas ===== */
  if(calmo||!Element.prototype.animate)return;
  var indo=false;
  document.addEventListener('click',function(e){
    var a=e.target.closest&&e.target.closest('a.caso,a.obra');
    if(!a||indo||e.defaultPrevented||e.button||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.target)return;
    var im=a.querySelector('.caso__img img,.obra__img img');if(!im)return;
    e.preventDefault();indo=true;
    var W=document.documentElement.clientWidth,H=innerHeight,caso=a.classList.contains('caso'),b=im.getBoundingClientRect(),q=(caso?im.parentNode:a).getBoundingClientRect();
    var cor=caso?a.dataset.cor:getComputedStyle(a).backgroundColor,veu=document.createElement('div'),x=im.cloneNode();
    veu.className='passagem';veu.style.background=cor;x.removeAttribute('style');x.removeAttribute('loading');x.className='passagem__peca';
    /* a capa cresce até o meio; a escultura viaja até o lugar dela na abertura da página */
    var fino=W<860,w,h,cxx,cy;
    if(caso){w=Math.min(W*(fino?.9:.62),(H*.62)*16/9);h=w*9/16;cxx=W/2;cy=H*.56;}
    else{h=fino?H*.36:H*.68;w=h*b.width/b.height;cxx=fino?W/2:W*.72;cy=fino?H*.31:H*.54;}
    x.style.cssText='left:'+(cxx-w/2)+'px;top:'+(cy-h/2)+'px;width:'+w+'px;height:'+h+'px;'+(caso?'border-radius:14px;object-fit:cover;':'object-fit:contain;');
    var t=Math.max(0,q.top),r=Math.max(0,W-q.right),bt=Math.max(0,H-q.bottom),l=Math.max(0,q.left);
    document.body.appendChild(veu);document.body.appendChild(x);
    var ease='cubic-bezier(.65,0,.2,1)';
    veu.animate([{clipPath:'inset('+t+'px '+r+'px '+bt+'px '+l+'px round 18px)',opacity:caso?.0:.6},{opacity:1,offset:.25},{clipPath:'inset(0px 0px 0px 0px round 0px)',opacity:1}],{duration:760,easing:ease,fill:'both'});
    var s=b.width/w,ddx=b.left+b.width/2-cxx,ddy=b.top+b.height/2-cy;
    var an=x.animate([{transform:'translate('+ddx+'px,'+ddy+'px) scale('+s+')'},{transform:'none'}],{duration:760,easing:ease,fill:'both'});
    function limpa(){veu.remove();x.remove();indo=false;}
    var foi=false;function vai(){if(foi)return;foi=true;if(window.KA_ABRE)window.KA_ABRE(a.getAttribute('href'),veu,x,limpa);else location.href=a.href;}
    an.onfinish=vai;setTimeout(vai,1100);
    addEventListener('pageshow',function(ev){if(ev.persisted)limpa();},{once:true});
  });
})();
