/* KA · filme da escultura: a pedra se desfaz em retícula e forma o estado seguinte.
   Um gesto, uma cena: nada avança sozinho. Para mudar o filme, mexa em ROTEIRO
   (cada cena ocupa duas linhas: a chegada e a saída, com o mesmo enquadramento). Sem bibliotecas. */
var KA_PASSAGEM=(function(){
  var VS='attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  var FS='precision highp float;uniform sampler2D A,B;uniform vec2 tela,org,tam;uniform float t,cel,tempo;'+
  'float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}'+
  'vec4 tx(sampler2D s,vec2 q){vec2 u=(q-org)/tam;if(u.x<0.||u.y<0.||u.x>1.||u.y>1.)return vec4(0.);return texture2D(s,u);}'+
  'float idade(vec2 c){vec2 u=((c+.5)*cel-org)/tam;return (t*1.6-(u.y*.7+h(c)*.3))/.6;}'+
  'vec3 tom(float r){return r<.42?vec3(.847,.435,.165):r<.7?vec3(.55,.765,.86):vec3(.24,.42,.494);}'+
  'void main(){vec2 px=vec2(gl_FragCoord.x,tela.y-gl_FragCoord.y);vec2 c=floor(px/cel),m=(c+.5)*cel;vec4 o;'+
  'float a=idade(c);'+
  /* passagem macia: uma imagem se funde na outra, com poucos grãos de cor na frente */
  'if(t<=0.||a<=0.)o=tx(A,px);else if(t>=1.||a>=1.)o=tx(B,px);'+
  'else{float s=sin(a*3.1416),k=smoothstep(.2,.8,a+(h(c+3.)-.5)*.24*s);o=mix(mix(tx(A,px),tx(A,m),s*.45),mix(tx(B,px),tx(B,m),s*.45),k);'+
  'if(h(c+9.)<.07)o=mix(o,vec4(tom(h(c+5.)),1.)*o.a,.6*s);}'+
  /* poeira: sai devagar, quase transparente, e some no ar */
  'if(t>0.&&t<1.&&o.a<.5){for(int i=0;i<7;i++){float j=float(i);vec2 v=vec2((h(vec2(j,1.))-.3)*.42,(h(vec2(j,2.))-.42)*.3);'+
  'vec2 s=c-floor(v*t*tela.y/cel);float k=idade(s);if(k>0.&&h(s+j*17.)<.06){vec4 q=tx(A,(s+.5)*cel);if(q.a>.5){'+
  'vec2 f=fract(px/cel);float z=smoothstep(0.,.5,k)*(1.-smoothstep(.45,1.,t))*(.25+.45*h(s+4.))*step(f.x,.75)*step(f.y,.75);'+
  'q=h(s+j)<.16?vec4(tom(h(s+2.)),1.):q;o=mix(o,q,z);break;}}}}'+
  'gl_FragColor=o;}';
  return [VS,FS];
})();

(function(){
  'use strict';
  var F=document.querySelector('[data-escultura]');if(!F)return;
  var palco=F.querySelector('.esc__palco'),cv=F.querySelector('canvas'),cenas=[].slice.call(F.querySelectorAll('.esc__cena'));
  var fontes=F.dataset.imagens.split('|');
  /* img = estado da pedra (as frações são a passagem). z = aproximação. y = altura na tela. cor = fundo. */
  var ROTEIRO=[
    {p:0,  img:0,z:1,   y:0,   cor:[248,247,242]},{p:.13,img:0,z:1,y:0,   cor:[248,247,242]},
    {p:.21,img:0,z:1.46,y:.05, cor:[43,72,101]}, {p:.34,img:0,z:1.46, y:.05, cor:[43,72,101]},
    {p:.43,img:1,z:1.2,y:0,   cor:[21,37,53]},  {p:.55,img:1,z:1.2,y:0,   cor:[21,37,53]},
    {p:.64,img:2,z:1.08,y:0,   cor:[21,37,53]},  {p:.77,img:2,z:1.08, y:0,   cor:[21,37,53]},
    {p:.88,img:3,z:1,   y:0,   cor:[248,247,242]},{p:1,  img:3,z:1,y:0,   cor:[248,247,242]}];
  var calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
  var gl=!calmo&&cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  if(!gl){F.classList.add('esc--parado');return;}

  var VS=KA_PASSAGEM[0],FS=KA_PASSAGEM[1];
  function sh(tp,s){var x=gl.createShader(tp);gl.shaderSource(x,s);gl.compileShader(x);if(!gl.getShaderParameter(x,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(x));return x;}
  var P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.linkProgram(P);gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  gl.enableVertexAttribArray(0);gl.bindAttribLocation(P,0,'p');gl.vertexAttribPointer(gl.getAttribLocation(P,'p'),2,gl.FLOAT,false,0,0);
  var U={};['A','B','tela','org','tam','t','cel','tempo'].forEach(function(n){U[n]=gl.getUniformLocation(P,n);});

  var tex=[],razao=.8;
  function carrega(i){if(i>=fontes.length)return;var im=new Image();im.onload=function(){
      var x=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
      gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
      [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(z){gl.texParameteri(gl.TEXTURE_2D,z[0],z[1]);});
      tex[i]=x;razao=im.width/im.height;carrega(i+1);};im.src=fontes[i];}
  carrega(0);

  var W,H,dpr,deitado=false,LARANJA=[216,111,42];
  function mede(){deitado=matchMedia('(max-height:500px) and (orientation:landscape)').matches;var r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    /* celular: a pedra ocupa o espaço entre o menu e o texto de cada cena. Acima de 1, ela passa por trás do menu */
    var OCUPA=[.94,1.2,.96,.98,.96];cenas.forEach(function(c,i){var topo=c.offsetTop-10,area=topo-84,a=Math.min(area*OCUPA[i],W*1.35),
      y=OCUPA[i]>1?topo-a/2:84+area/2;[0,1].forEach(function(k){var x=ROTEIRO[2*i+k];x.a=a;x.c=y;});});}
  function suave(t){return t*t*(3-2*t);}
  function estado(p){var i=0;while(i<ROTEIRO.length-2&&p>ROTEIRO[i+1].p)i++;var a=ROTEIRO[i],b=ROTEIRO[i+1],l=Math.max(0,Math.min(1,(p-a.p)/(b.p-a.p))),t=suave(l),o={};
    ['z','y','a','c'].forEach(function(k){o[k]=a[k]+(b[k]-a[k])*t;});o.img=a.img+(b.img-a.img)*l;o.cor=a.cor.map(function(v,k){return Math.round(v+(b.cor[k]-v)*t);});return o;}
  function desenha(p,tempo){
    var e=estado(p),i=Math.min(fontes.length-1,Math.floor(e.img)),t=e.img-i,A=tex[i],B=tex[i+1]||A;
    var cor=e.cor;if(W<860&&e.img>2)cor=LARANJA.map(function(v,k){return Math.round(21+[0,16,32][k]+(v-21-[0,16,32][k])*suave(e.img-2));});
    palco.style.backgroundColor='rgb('+cor+')';F.style.setProperty('--cena','rgb('+cor+')');if(!A){for(var k=i;k>=0&&!A;k--)A=B=tex[k];if(!A)return;}
    var fino=W<860&&!deitado,menu=deitado?80:92,alt=fino?e.a:(H-menu)*.86*e.z,larg=alt*razao;
    var cx=fino?W*.5:W*(deitado?.76:.73),cy=(fino?e.c:menu+(H-menu)*.5+e.y*H)+Math.sin(tempo*.7)*3;
    var d=dpr;gl.viewport(0,0,cv.width,cv.height);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,A);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,B);
    gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);gl.uniform2f(U.tela,cv.width,cv.height);gl.uniform2f(U.org,(cx-larg/2)*d,(cy-alt/2)*d);gl.uniform2f(U.tam,larg*d,alt*d);
    gl.uniform1f(U.t,t);gl.uniform1f(U.cel,Math.round((fino?2.5:3.5)*d));gl.uniform1f(U.tempo,tempo);gl.drawArrays(gl.TRIANGLES,0,3);
  }
  /* Um gesto, uma cena. A pedra só muda quando a pessoa toca, desliza, gira a roda ou usa o teclado;
     no fim da passagem ela para e espera o próximo gesto. Na última cena a página segue normalmente. */
  var DUR=1700,FIM=cenas.length-1,cena=0,atual=0,de=0,para=0,t0=0,andando=false,ini=0,visivel=true,antes=0;
  function chega(i){return ROTEIRO[2*i].p;}
  function sai(i){return ROTEIRO[2*i+1].p;}
  function marca(){palco.classList.toggle('esc--claro',cena===0||cena===FIM);document.body.classList.toggle('no-fim',cena===FIM);pontos.forEach(function(b,i){b.setAttribute('aria-current',i===cena?'true':'false');});}
  function vai(i){if(andando||i===cena||i<0||i>FIM)return false;var frente=i>cena;de=frente?sai(cena):chega(cena);para=frente?chega(i):sai(i);cena=i;t0=performance.now();andando=true;marca();return true;}
  function textos(dt,pronto){cenas.forEach(function(c,i){var dentro=i===cena&&pronto?1:0,o=c._o===undefined?dentro:c._o;
    o+=Math.max(-dt/.3,Math.min(dt/.5,dentro-o));c._o=o;var e=suave(o);
    c.style.opacity=e;c.style.visibility=o>0?'visible':'hidden';c.style.translate='0 '+((i<cena?-1:1)*(1-e)*18).toFixed(1)+'px';});}
  function quadro(ts){requestAnimationFrame(quadro);var dt=Math.min(.05,(ts-antes)/1000);antes=ts;if(!visivel)return;ini=ini||ts;var l=1;
    if(andando){l=Math.max(0,Math.min(1,(ts-t0)/DUR));atual=de+(para-de)*(.5-Math.cos(l*Math.PI)/2);if(l===1)andando=false;}
    desenha(atual,(ts-ini)/1000);textos(dt,l>.62);}

  var nav=document.createElement('div');nav.className='esc__pontos';nav.setAttribute('role','group');nav.setAttribute('aria-label','Cenas');
  var pontos=cenas.map(function(c,i){var b=document.createElement('button');b.type='button';b.setAttribute('aria-label','Cena '+(i+1)+' de '+cenas.length);b.addEventListener('click',function(){vai(i);});nav.appendChild(b);return b;});
  palco.appendChild(nav);marca();

  function noTopo(){return scrollY<=2;}
  function pode(s){return s>0?cena<FIM:cena>0;}
  /* celular: um deslize curto basta, e cada deslize vale uma cena só */
  var y0=0,x0=0,preso=false,usado=false,mexeu=false;
  F.addEventListener('touchstart',function(e){y0=e.touches[0].clientY;x0=e.touches[0].clientX;preso=usado=mexeu=false;if(e.touches.length>1)mexeu=usado=true;},{passive:true});
  F.addEventListener('touchmove',function(e){
    if(e.touches.length>1)return;var dy=y0-e.touches[0].clientY,dx=x0-e.touches[0].clientX,s=dy>0?1:-1;
    if(!mexeu){if(!dy&&!dx)return;mexeu=true;preso=noTopo()&&(andando||pode(s))&&Math.abs(dy)>=Math.abs(dx);}
    if(!preso)return;if(e.cancelable)e.preventDefault();
    if(!usado&&Math.abs(dy)>18){usado=true;if(pode(s))vai(cena+s);}
  },{passive:false});
  /* toque simples ou clique também avança */
  F.addEventListener('click',function(e){if(e.target.closest('a,button'))return;if(noTopo()&&cena<FIM)vai(cena+1);});
  /* computador: o impulso que sobra da roda não puxa a cena seguinte */
  var roda=0,forca=0,gasto=false;
  F.addEventListener('wheel',function(e){
    if(e.ctrlKey||!e.deltaY)return;var agora=e.timeStamp,s=e.deltaY>0?1:-1,f=Math.abs(e.deltaY);
    if(agora-roda>200||(!andando&&f>30&&f>forca*1.6))gasto=false;roda=agora;forca=f;
    if(!noTopo())return;if(andando||gasto){e.preventDefault();return;}
    if(pode(s)){e.preventDefault();gasto=true;vai(cena+s);}
  },{passive:false});
  addEventListener('keydown',function(e){
    if(!noTopo()||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName))return;
    var s={ArrowDown:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,PageUp:-1}[e.key];if(!s)return;
    if(andando||pode(s)){e.preventDefault();if(pode(s))vai(cena+s);}});
  function topo(){document.body.classList.toggle('no-topo',noTopo());}addEventListener('scroll',topo,{passive:true});topo();
  /* quem volta de baixo encontra a escultura pronta */
  addEventListener('scroll',function(){if(cena!==FIM&&scrollY>H*.6){cena=FIM;andando=false;atual=chega(FIM);marca();}},{passive:true});
  new IntersectionObserver(function(e){visivel=e[0].isIntersecting;document.body.classList.toggle('no-filme',visivel);}).observe(F);
  mede();addEventListener('resize',mede);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mede);requestAnimationFrame(quadro);
})();

/* cases: o fundo assume a cor da marca que está no meio da tela */
(function(){
  var s=document.querySelector('[data-casos]');if(!s||!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){s.style.backgroundColor=e.target.dataset.cor;}});},{rootMargin:'-49% 0px -49% 0px'});
  s.querySelectorAll('.caso').forEach(function(c){io.observe(c);});
})();

/* As 10 etapas do método: a rolagem é livre. Um fio de luz desce de peça em peça,
   e cada peça flutua um pouco enquanto passa pela tela. Nada fica preso. */
(function(){
  var s=document.querySelector('[data-metodo]');if(!s)return;
  var cam=s.querySelector('.metodo__caminho'),fios=cam.querySelectorAll('path'),li=[].slice.call(s.querySelectorAll('.metodo__lista li'));
  var calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,tam=0,alt=1,pts=[],marcos=[],pos=null,vis=false,vivo=false;
  /* opcional: uma escultura que desce pelo fio e sai mais esculpida de cada etapa, até o busto final */
  var obra=s.querySelector('[data-obra-viva]'),fim=s.querySelector('[data-obra-fim]');
  function mede(){var c=cam.getBoundingClientRect();if(!c.width)return;alt=c.height;
    pts=li.map(function(l,i){var m=l.querySelector('.metodo__img'),r=l.getBoundingClientRect();return [m.getBoundingClientRect().left-c.left+m.offsetWidth/2,r.top-c.top+r.height/2,r.height];});
    if(fim){var q=fim.getBoundingClientRect();pts.push([q.left-c.left+q.width/2,q.top-c.top+q.height/2,q.height]);}
    var d='M'+pts[0][0]+' '+pts[0][1];marcos=[0];for(var i=1;i<pts.length;i++){var a=pts[i-1],b=pts[i],h=(b[1]-a[1])*.62;d+=' C'+a[0]+' '+(a[1]+h)+' '+b[0]+' '+(b[1]-h)+' '+b[0]+' '+b[1];fios[1].setAttribute('d',d);marcos.push(fios[1].getTotalLength());}
    fios[0].setAttribute('d',d);fios[1].setAttribute('d',d);tam=fios[1].getTotalLength();fios[1].style.strokeDasharray=tam;pinta(pos===null?0:pos);}
  function leva(c,f,y){var p=fios[1].getPointAtLength(marcos[c]+(marcos[c+1]-marcos[c])*f),u=c===li.length-1,k=u?Math.min(1,f*1.02):0;k=k*k*(3-2*k);
    /* no último trecho a peça já nasce no tamanho final e só cresce até ele, para ficar nítida */
    var e=1;if(u&&fim){var g=pts[c+1][2]*260/430,m0=obra._m||(obra._m=obra.offsetWidth);obra.style.width=g+'px';e=(m0+(g-m0)*k)/g;}else{obra.style.width='';obra._m=0;}
    obra.style.setProperty('--fase',Math.min(9,c));obra.classList.toggle('inteira',u);
    obra.style.opacity=Math.max(0,Math.min(1,(y-pts[0][1]+20)/60)).toFixed(2);
    obra.style.transform='translate3d('+p.x.toFixed(1)+'px,'+p.y.toFixed(1)+'px,0) translate(-50%,-50%) scale('+e.toFixed(3)+') rotate('+(u?0:Math.sin(f*Math.PI)*(c%2?-6:6)).toFixed(2)+'deg)';
    s.classList.toggle('revelada',u&&f>.93);}
  function pinta(y){ /* y = altura da linha de leitura dentro do caminho */
    if(calmo){s.classList.add('revelada','calma');fios[1].style.strokeDashoffset=0;li.forEach(function(l){l.classList.add('acesa');});return;}
    var n=pts.length-1,c=0;while(c<n-1&&y>pts[c+1][1])c++;
    var f=Math.max(0,Math.min(1,(y-pts[c][1])/(pts[c+1][1]-pts[c][1])));fios[1].style.strokeDashoffset=tam-(marcos[c]+(marcos[c+1]-marcos[c])*f);if(obra)leva(c,f,y);
    li.forEach(function(l,i){l.classList.toggle('acesa',y>=pts[i][1]-pts[i][2]*.2);var v=Math.max(-1,Math.min(1,(pts[i][1]-y)/innerHeight)),lado=i%2?-1:1,e=Math.max(0,Math.min(1,1.25-Math.max(0,v)*2.2));
      l.firstElementChild.firstElementChild.style.transform='translate3d(0,'+(v*46).toFixed(1)+'px,0) rotate('+(v*lado*7).toFixed(2)+'deg) scale('+(.86+.14*e).toFixed(3)+')';
      l.lastElementChild.style.opacity=(.15+.85*e).toFixed(3);l.lastElementChild.style.transform='translate3d(0,'+(v*18).toFixed(1)+'px,0)';});}
  function quadro(){if(!vis){vivo=false;return;}var alvo=innerHeight*.6-cam.getBoundingClientRect().top;if(pos===null)pos=alvo;pos+=(alvo-pos)*.14;if(Math.abs(alvo-pos)>.2)pinta(pos);requestAnimationFrame(quadro);}
  new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!vivo){vivo=true;pos=null;mede();pos=innerHeight*.6-cam.getBoundingClientRect().top;pinta(pos);if(!calmo)requestAnimationFrame(quadro);}},{rootMargin:'200px'}).observe(s);
  addEventListener('resize',mede);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mede);
})();

/* Produtos e serviços: cada peça flutua e acende quando chega ao meio da tela */
(function(){
  var o=[].slice.call(document.querySelectorAll('.obra:not(.mundo)'));if(!o.length)return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){o.forEach(function(e){e.classList.add('acesa');});return;}
  var pede=false;
  function p(){pede=false;o.forEach(function(e,i){var r=e.getBoundingClientRect(),h=innerHeight;if(r.bottom<-80||r.top>h+80)return;
    var g=e.querySelector('.obra__img'),b=g.getBoundingClientRect(),v=Math.max(-1,Math.min(1,(b.top+b.height/2-h/2)/h));
    g.firstElementChild.style.transform='translate3d(0,'+(v*50).toFixed(1)+'px,0) rotate('+(v*(i%2?-6:6)).toFixed(2)+'deg) scale('+(1.04-Math.abs(v)*.16).toFixed(3)+')';
    e.classList.toggle('acesa',b.top+b.height/2<h*.72);});}
  function s(){if(!pede){pede=true;requestAnimationFrame(p);}}
  addEventListener('scroll',s,{passive:true});addEventListener('resize',s);p();
})();

/* Logos: acendem um a um, da esquerda para a direita, linha por linha */
(function(){
  var g=document.querySelector('.empresas .logos');if(!g)return;var l=[].slice.call(g.querySelectorAll('img')),pede=false;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){l.forEach(function(e){e.classList.add('acesa');});return;}
  function p(){pede=false;var c=getComputedStyle(g).gridTemplateColumns.split(' ').length,b=g.getBoundingClientRect(),n=Math.ceil(l.length/c),h=b.height/n,y=innerHeight*.74-b.top;
    l.forEach(function(e,i){e.classList.toggle('acesa',y>=(Math.floor(i/c)+(i%c)/c+.25)*h);});}
  function s(){if(!pede){pede=true;requestAnimationFrame(p);}}
  addEventListener('scroll',s,{passive:true});addEventListener('resize',s);p();
})();

/* Depoimentos: a seta de voltar só aparece depois do primeiro */
(function(){
  var d=document.querySelector('.depo-palco');if(!d)return;var t=d.querySelector('.depo'),a=d.querySelector('[data-dir="-1"]'),z=d.querySelector('[data-dir="1"]');
  function v(){a.hidden=t.scrollLeft<20;z.hidden=t.scrollLeft>t.scrollWidth-t.clientWidth-20;}
  t.addEventListener('scroll',v,{passive:true});addEventListener('resize',v);v();
})();

/* Listas que acendem: cada frase ganha luz quando chega à altura da leitura */
(function(){
  var l=[].slice.call(document.querySelectorAll('[data-acende]>li'));if(!l.length)return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){l.forEach(function(e){e.classList.add('acesa');});return;}
  var pede=false;function p(){pede=false;l.forEach(function(e){var b=e.getBoundingClientRect(),i=[].indexOf.call(e.parentNode.children,e);e.classList.toggle('acesa',b.top+b.height/2<innerHeight*(.8-(i%2)*.05));});}
  function s(){if(!pede){pede=true;requestAnimationFrame(p);}}
  addEventListener('scroll',s,{passive:true});addEventListener('resize',s);p();
})();

/* Vídeo: só carrega e toca quando aparece na tela */
(function(){
  var v=document.querySelector('[data-video]');if(!v)return;
  if(matchMedia('(prefers-reduced-motion:reduce)').matches){v.controls=true;return;}
  new IntersectionObserver(function(e){if(e[0].isIntersecting){var r=v.play();if(r)r.catch(function(){v.controls=true;});}else v.pause();},{threshold:.2}).observe(v);
})();

/* Revelação: a pedra bruta ganha luz e o busto é esculpido, de cima para baixo.
   A pedra cede aos poucos, em lascas, e um pó fino cai de onde ela está sendo trabalhada.
   Acontece quando a cena entra na tela; um toque na pedra repete.
   Sem suporte ou com movimento reduzido, fica a imagem final. */
document.querySelectorAll('[data-revela]').forEach(function(F){
  var cv=F.querySelector('canvas'),capa=F.querySelector('img'),fontes=F.dataset.revela.split('|'),FIM=fontes.length-1,cena=F.closest('.obra');
  var gl=!matchMedia('(prefers-reduced-motion:reduce)').matches&&cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  function parado(){capa.src=fontes[FIM];cv.style.display='none';capa.style.opacity=1;}
  if(!gl){parado();return;}
  var VS='attribute vec2 p;varying vec2 u;void main(){u=vec2(p.x*.5+.5,.5-p.y*.5);gl_Position=vec4(p,0.,1.);}';
  var FS='precision highp float;varying vec2 u;uniform sampler2D A,B;uniform float t,talha;'+
  'float h(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}'+
  'float n(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.-2.*f);return mix(mix(h(i),h(i+vec2(1.,0.)),f.x),mix(h(i+vec2(0.,1.)),h(i+1.),f.x),f.y);}'+
  'void main(){vec4 a=texture2D(A,u),b=texture2D(B,u);float k=t,s=0.;'+
  /* frente de trabalho: desce pela pedra com contorno de lascas, e um grão bem fino na borda */
  'if(talha>.5){float r=u.y+(n(u*vec2(6.,11.))-.5)*.2+(n(u*vec2(26.,44.))-.5)*.06+(h(floor(u*vec2(240.,396.)))-.5)*.035;k=smoothstep(0.,1.,(t*1.42-.15-r)/.085);s=4.*k*(1.-k);}'+
  'vec4 o=mix(a,b,k);o.rgb+=vec3(.34,.2,.1)*s*o.a*.55;gl_FragColor=o;}';
  function sh(tp,s){var x=gl.createShader(tp);gl.shaderSource(x,s);gl.compileShader(x);return x;}
  var P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,VS));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,FS));gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);
  if(!gl.getProgramParameter(P,gl.LINK_STATUS)){parado();return;}gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  var U={};['A','B','t','talha'].forEach(function(n){U[n]=gl.getUniformLocation(P,n);});
  /* pó da pedra: ocupa a cena, na frente do busto e atrás do texto */
  var es=document.createElement('canvas');es.className='estilhacos';es.setAttribute('aria-hidden','true');cena.appendChild(es);var cx=es.getContext('2d');
  var tex=[],linhas=[],falta=fontes.length,ini=0,ant=0,vis=false,vivo=false,po=[],resto=0;
  /* tempos em milissegundos: a luz surge e depois o busto é esculpido */
  var LUZ=700,LUZ_DUR=1500,TALHA=2500,TALHA_DUR=5200,TOTAL=TALHA+TALHA_DUR,NL=66;
  fontes.forEach(function(s,i){var im=new Image();im.onload=function(){var x=tex[i]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(z){gl.texParameteri(gl.TEXTURE_2D,z[0],z[1]);});
    /* de onde sai o pó: os pontos da pedra, linha por linha, com a cor de cada um */
    if(i===0){var a=document.createElement('canvas');a.width=40;a.height=NL;var g=a.getContext('2d');g.drawImage(im,0,0,40,NL);var d=g.getImageData(0,0,40,NL).data;
      for(var y=0;y<NL;y++){linhas[y]=[];for(var q=0;q<40;q++){var c=(y*40+q)*4;if(d[c+3]>200)linhas[y].push([(q+.5)/40,'rgb('+d[c]+','+d[c+1]+','+d[c+2]+')']);}}}
    if(!--falta)acorda();};im.onerror=parado;im.src=s;});
  function solta(av,dt){var a=F.getBoundingClientRect(),c=cena.getBoundingClientRect(),w=a.width,h=a.height,x0=a.left-c.left,y0=a.top-c.top;
    resto+=dt*(innerWidth<860?170:260);
    for(;resto>=1;resto--){var y=av*1.42-.2+(Math.random()-.5)*.17,l=linhas[Math.floor(y*NL)];if(!l||!l.length)continue;
      /* mais pó nas laterais, onde sobra pedra */
      var r=Math.random(),o=l[Math.floor((r<.7?(Math.random()<.5?r*r*.7:1-r*r*.7):Math.random())*(l.length-.01))],lado=o[0]-.5;
      po.push({x:x0+o[0]*w,y:y0+y*h,vx:(lado*1.1+(Math.random()-.5)*.35)*h*.13,vy:-Math.random()*h*.035,s:.7+Math.random()*Math.random()*1.9,c:Math.random()<.07?'#D86F2A':o[1],v:0,m:1.3+Math.random()*1.7,f:Math.random()*6});}}
  function poeira(dt){var d=Math.min(devicePixelRatio||1,2),W=cena.clientWidth,H=cena.clientHeight;
    if(!po.length){if(es.width>1)es.width=es.height=1;return false;}
    if(es.width!==Math.round(W*d)||es.height!==Math.round(H*d)){es.width=Math.round(W*d);es.height=Math.round(H*d);}
    cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,W,H);
    po=po.filter(function(p){p.v+=dt;if(p.v>p.m)return false;p.vx*=Math.exp(-dt*.7);p.vy+=34*dt;p.x+=(p.vx+Math.sin(p.v*2+p.f)*5)*dt;p.y+=p.vy*dt;
      cx.globalAlpha=.85*Math.min(1,p.v/.18)*Math.min(1,(p.m-p.v)/(p.m*.6));cx.fillStyle=p.c;cx.fillRect(p.x,p.y,p.s,p.s);return true;});cx.globalAlpha=1;return true;}
  function desenha(a,b,t,talha){var d=Math.min(devicePixelRatio||1,2),W=Math.round(cv.offsetWidth*d),H=Math.round(cv.offsetHeight*d);
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[a]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[b]);
    gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);gl.uniform1f(U.t,t);gl.uniform1f(U.talha,talha);gl.drawArrays(gl.TRIANGLES,0,3);capa.style.opacity=0;}
  function lim(x){return Math.max(0,Math.min(1,x));}
  function quadro(ts){if(!vis){vivo=false;ant=0;return;}ini=ini||ts;var dt=Math.min(.05,(ts-(ant||ts))/1000),q=ts-ini;ant=ts;
    if(q<TALHA){var l=lim((q-LUZ)/LUZ_DUR);desenha(0,1,l*l*(3-2*l),0);F.dataset.fase=l>.5?1:0;}
    else if(q<TOTAL){
      /* avança em golpes suaves, no ritmo de quem esculpe */
      var x=lim((q-TALHA)/TALHA_DUR),g=x*13,i=Math.floor(g),f=g-i;f=f*f*(3-2*f);var av=.45*x+.55*(i+f)/13;desenha(1,FIM,av,1);solta(av,dt);F.dataset.fase=1;F.dataset.talha=av.toFixed(2);}
    else{desenha(FIM,FIM,0,0);F.dataset.fase=FIM;}
    var ha=poeira(dt);if(q>=TOTAL&&!ha){vivo=false;ant=0;return;}requestAnimationFrame(quadro);}
  function acorda(){if(vivo||falta||!vis||(ini&&F.dataset.fase==FIM&&!po.length))return;vivo=true;requestAnimationFrame(quadro);}
  function zera(){ini=0;po=[];resto=0;F.dataset.fase=0;}
  new IntersectionObserver(function(e){var a=e[0].isIntersecting;if(!a&&F.dataset.fase==FIM)zera();vis=a;if(a&&!ini&&!falta)desenha(0,0,0,0);acorda();},{threshold:.45}).observe(F);
  F.addEventListener('click',function(){zera();acorda();});
  addEventListener('resize',function(){if(!vivo&&!falta){var i=F.dataset.fase==FIM?FIM:0;desenha(i,i,0,0);}});
});

/* Cenas de texto: o título entra e as palavras acendem uma a uma */
(function(){
  var l=document.querySelectorAll('[data-entra]');if(!l.length)return;
  if(!('IntersectionObserver' in window)){l.forEach(function(e){e.classList.add('entrou');});return;}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('entrou',e.isIntersecting||e.boundingClientRect.top<0);});},{rootMargin:'0px 0px -32% 0px'});
  l.forEach(function(e){io.observe(e);});
})();

/* Montagem: a peça se forma em pequenos cubos, que chegam devagar e se encaixam.
   A imagem de verdade fica sempre na página: de leve no começo e inteira no fim, então a cena nunca fica vazia.
   Acontece quando entra na tela; um toque repete. Com movimento reduzido, fica a imagem pronta. */
(function(){
  var F=document.querySelector('[data-monta]');if(!F||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  var im=F.querySelector('img'),cv=document.createElement('canvas'),cx=cv.getContext('2d'),N=52,T=640,DUR=5200,p=[],fonte,vis=false,vivo=false,ini=0,guarda=0,L=T/N;
  if(!cx)return;cv.setAttribute('aria-hidden','true');
  function prepara(){
    /* copia a imagem uma vez só: desenhar direto dela a cada cubo trava no Safari */
    fonte=document.createElement('canvas');fonte.width=fonte.height=T;fonte.getContext('2d').drawImage(im,0,0,T,T);
    var a=document.createElement('canvas');a.width=a.height=N;var g=a.getContext('2d');g.drawImage(fonte,0,0,N,N);var d=g.getImageData(0,0,N,N).data;
    for(var y=0;y<N;y++)for(var x=0;x<N;x++)if(d[(y*N+x)*4+3]>8){var u=x/N,r=Math.random();
      /* o rosto se forma primeiro e os cubos soltos chegam por último */
      p.push({x:x,y:y,a:Math.max(0,.62*(1-u)+.12*r-.06),dx:-(.25+r*.75)*N*.5,dy:(Math.random()-.5)*N*.7,s:.35+Math.random()*.4});}
    if(p.length<200)return;
    F.appendChild(cv);F.classList.add('monta');
    new IntersectionObserver(function(e){var a=e[0].isIntersecting;if(!a)pronta();else if(!vis)recomeca();vis=a;},{threshold:.3}).observe(F);
    F.addEventListener('click',function(){if(!vivo)recomeca();});
  }
  function pronta(){vivo=false;clearTimeout(guarda);F.classList.add('montada');}
  function recomeca(){if(vivo)return;vivo=true;ini=0;cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);F.classList.remove('montada');guarda=setTimeout(pronta,DUR+1500);requestAnimationFrame(quadro);}
  function quadro(ts){if(!vivo)return;ini=ini||ts;var d=Math.min(devicePixelRatio||1,2),W=Math.round(F.offsetWidth*d),q=(ts-ini)/DUR,k=W/N;
    if(q>=1)return pronta();
    if(cv.width!==Math.round(W*1.7)){cv.width=Math.round(W*1.7);cv.height=Math.round(W*1.3);}
    cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,cv.width,cv.height);cx.translate(Math.round(W*.5),Math.round(W*.15));
    p.forEach(function(c){var t=Math.max(0,Math.min(1,(q-c.a)/.36));if(!t)return;var e=1-Math.pow(1-t,3),f=1-e,z=c.s+(1-c.s)*e,x=(c.x+c.dx*f)*k,y=(c.y+c.dy*f*f)*k;
      cx.globalAlpha=Math.min(1,t*3);
      if(t>=1){var x0=Math.round(c.x*k),y0=Math.round(c.y*k);cx.drawImage(fonte,c.x*L,c.y*L,L,L,x0,y0,Math.round((c.x+1)*k)-x0,Math.round((c.y+1)*k)-y0);}
      else cx.drawImage(fonte,c.x*L,c.y*L,L,L,x+k*(1-z)/2,y+k*(1-z)/2,k*z,k*z);});cx.globalAlpha=1;requestAnimationFrame(quadro);}
  function comeca(){try{prepara();}catch(e){F.classList.remove('monta');}}
  (im.decode?im.decode():new Promise(function(r){if(im.complete)r();else im.onload=r;})).then(comeca,function(){});
})();

/* página Cases: a capa acende quando a marca chega à tela */
(function(){
  var m=document.querySelectorAll('.mundo');if(!m.length)return;
  if(!('IntersectionObserver' in window)){m.forEach(function(e){e.classList.add('acesa');});return;}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){e.target.closest('.mundo').classList.toggle('acesa',e.isIntersecting||e.boundingClientRect.top<0);});},{rootMargin:'0px 0px -30% 0px',threshold:.15});
  m.forEach(function(e){io.observe(e.querySelector('.mundo__capa'));});
})();
