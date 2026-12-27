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
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)s.style.backgroundColor=e.target.dataset.cor;});},{rootMargin:'-49% 0px -49% 0px'});
  s.querySelectorAll('.caso').forEach(function(c){io.observe(c);});
})();

/* As 10 etapas do método: a rolagem é livre. Um fio de luz desce de peça em peça,
   e cada peça flutua um pouco enquanto passa pela tela. Nada fica preso. */
(function(){
  var s=document.querySelector('[data-metodo]');if(!s)return;
  var cam=s.querySelector('.metodo__caminho'),fios=cam.querySelectorAll('path'),li=[].slice.call(s.querySelectorAll('.metodo__lista li'));
  var calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,tam=0,alt=1,pts=[],marcos=[],pos=null,vis=false,vivo=false;
  function mede(){var c=cam.getBoundingClientRect();if(!c.width)return;alt=c.height;
    pts=li.map(function(l,i){var m=l.querySelector('.metodo__img'),r=l.getBoundingClientRect();return [m.getBoundingClientRect().left-c.left+m.offsetWidth/2,r.top-c.top+r.height/2,r.height];});
    var d='M'+pts[0][0]+' '+pts[0][1];marcos=[0];for(var i=1;i<pts.length;i++){var a=pts[i-1],b=pts[i],h=(b[1]-a[1])*.62;d+=' C'+a[0]+' '+(a[1]+h)+' '+b[0]+' '+(b[1]-h)+' '+b[0]+' '+b[1];fios[1].setAttribute('d',d);marcos.push(fios[1].getTotalLength());}
    fios[0].setAttribute('d',d);fios[1].setAttribute('d',d);tam=fios[1].getTotalLength();fios[1].style.strokeDasharray=tam;pinta(pos===null?0:pos);}
  function pinta(y){ /* y = altura da linha de leitura dentro do caminho */
    if(calmo){fios[1].style.strokeDashoffset=0;li.forEach(function(l){l.classList.add('acesa');});return;}
    var n=pts.length-1,c=0;while(c<n-1&&y>pts[c+1][1])c++;
    var f=Math.max(0,Math.min(1,(y-pts[c][1])/(pts[c+1][1]-pts[c][1])));fios[1].style.strokeDashoffset=tam-(marcos[c]+(marcos[c+1]-marcos[c])*f);
    li.forEach(function(l,i){l.classList.toggle('acesa',y>=pts[i][1]-pts[i][2]*.2);var v=Math.max(-1,Math.min(1,(pts[i][1]-y)/innerHeight)),lado=i%2?-1:1,e=Math.max(0,Math.min(1,1.25-Math.max(0,v)*2.2));
      l.firstElementChild.firstElementChild.style.transform='translate3d(0,'+(v*46).toFixed(1)+'px,0) rotate('+(v*lado*7).toFixed(2)+'deg) scale('+(.86+.14*e).toFixed(3)+')';
      l.lastElementChild.style.opacity=(.15+.85*e).toFixed(3);l.lastElementChild.style.transform='translate3d(0,'+(v*18).toFixed(1)+'px,0)';});}
  function quadro(){if(!vis){vivo=false;return;}var alvo=innerHeight*.6-cam.getBoundingClientRect().top;if(pos===null)pos=alvo;pos+=(alvo-pos)*.14;if(Math.abs(alvo-pos)>.2)pinta(pos);requestAnimationFrame(quadro);}
  new IntersectionObserver(function(e){vis=e[0].isIntersecting;if(vis&&!vivo){vivo=true;pos=null;mede();pos=innerHeight*.6-cam.getBoundingClientRect().top;pinta(pos);if(!calmo)requestAnimationFrame(quadro);}},{rootMargin:'200px'}).observe(s);
  addEventListener('resize',mede);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mede);
})();

/* Produtos e serviços: cada peça flutua e acende quando chega ao meio da tela */
(function(){
  var o=[].slice.call(document.querySelectorAll('.obra'));if(!o.length)return;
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

/* Revelação: a pedra bruta ganha luz, treme e explode em pixels, e o busto aparece.
   Acontece quando a cena entra na tela; um toque na pedra repete.
   Sem suporte ou com movimento reduzido, fica a imagem final. */
document.querySelectorAll('[data-revela]').forEach(function(F){
  var cv=F.querySelector('canvas'),capa=F.querySelector('img'),fontes=F.dataset.revela.split('|'),FIM=fontes.length-1,cena=F.closest('.obra');
  var gl=!matchMedia('(prefers-reduced-motion:reduce)').matches&&cv.getContext('webgl',{alpha:true,premultipliedAlpha:true,antialias:false});
  function parado(){capa.src=fontes[FIM];cv.style.display='none';capa.style.opacity=1;}
  if(!gl){parado();return;}
  function sh(tp,s){var x=gl.createShader(tp);gl.shaderSource(x,s);gl.compileShader(x);return x;}
  var P=gl.createProgram();gl.attachShader(P,sh(gl.VERTEX_SHADER,KA_PASSAGEM[0]));gl.attachShader(P,sh(gl.FRAGMENT_SHADER,KA_PASSAGEM[1]));gl.bindAttribLocation(P,0,'p');gl.linkProgram(P);
  if(!gl.getProgramParameter(P,gl.LINK_STATUS)){parado();return;}gl.useProgram(P);
  gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);gl.enableVertexAttribArray(0);gl.vertexAttribPointer(0,2,gl.FLOAT,false,0,0);
  var U={};['A','B','tela','org','tam','t','cel','tempo'].forEach(function(n){U[n]=gl.getUniformLocation(P,n);});
  /* camada dos estilhaços: ocupa a cena inteira, na frente da pedra e atrás do texto */
  var es=document.createElement('canvas');es.className='estilhacos';es.setAttribute('aria-hidden','true');cena.appendChild(es);var cx=es.getContext('2d');
  var tex=[],cores=[],falta=fontes.length,ini=0,ant=0,vis=false,vivo=false,peda=[],clarao=0,soltou=[];
  /* começo e duração de cada passagem, e a força da explosão */
  var PASSOS=[{de:900,dur:1100,n:.3,f:.5},{de:2900,dur:650,n:1,f:1}],TOTAL=PASSOS[1].de+PASSOS[1].dur;
  fontes.forEach(function(s,i){var im=new Image();im.onload=function(){var x=tex[i]=gl.createTexture();gl.bindTexture(gl.TEXTURE_2D,x);gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL,true);
    gl.texImage2D(gl.TEXTURE_2D,0,gl.RGBA,gl.RGBA,gl.UNSIGNED_BYTE,im);
    [[gl.TEXTURE_MIN_FILTER,gl.LINEAR],[gl.TEXTURE_MAG_FILTER,gl.LINEAR],[gl.TEXTURE_WRAP_S,gl.CLAMP_TO_EDGE],[gl.TEXTURE_WRAP_T,gl.CLAMP_TO_EDGE]].forEach(function(z){gl.texParameteri(gl.TEXTURE_2D,z[0],z[1]);});
    if(i<FIM){var a=document.createElement('canvas');a.width=40;a.height=66;var g=a.getContext('2d');g.drawImage(im,0,0,40,66);var d=g.getImageData(0,0,40,66).data,l=[];
      for(var q=0;q<40*66;q++)if(d[q*4+3]>200)l.push([(q%40+.5)/40,(Math.floor(q/40)+.5)/66,'rgb('+d[q*4]+','+d[q*4+1]+','+d[q*4+2]+')']);cores[i]=l;}
    if(!--falta)acorda();};im.onerror=parado;im.src=s;});
  function explode(i){var p=PASSOS[i],a=F.getBoundingClientRect(),c=cena.getBoundingClientRect(),w=a.width,h=a.height,x0=a.left-c.left,y0=a.top-c.top,l=cores[i],n=Math.round((innerWidth<860?900:1500)*p.n),fino=innerWidth<860?.8:1.25;
    for(var k=0;k<n;k++){var o=l[Math.floor(Math.random()*l.length)],dx=o[0]-.5,dy=(o[1]-.5)*1.3,ang=Math.atan2(dy,dx)+(Math.random()-.5)*.7,v=(.25+Math.pow(Math.random(),2)*1.9)*h*1.15*p.f,r=Math.random();
      peda.push({x:x0+o[0]*w,y:y0+o[1]*h,vx:Math.cos(ang)*v,vy:Math.sin(ang)*v-h*.22*p.f,s:(r<.72?2+Math.random()*3:r<.95?5+Math.random()*4:9+Math.random()*6)*fino,c:Math.random()<.2?'#D86F2A':Math.random()<.07?'#8CC3DB':o[2],v:0,m:.9+Math.random()*1.5});}
    clarao=p.f;}
  function estilhacos(dt){var d=Math.min(devicePixelRatio||1,2),W=cena.clientWidth,H=cena.clientHeight;
    if(!peda.length&&clarao<=.01){if(es.width>1){es.width=es.height=1;}return false;}
    if(es.width!==Math.round(W*d)||es.height!==Math.round(H*d)){es.width=Math.round(W*d);es.height=Math.round(H*d);}
    cx.setTransform(d,0,0,d,0,0);cx.clearRect(0,0,W,H);
    if(clarao>.01){var a=F.getBoundingClientRect(),c=cena.getBoundingClientRect(),x=a.left-c.left+a.width/2,y=a.top-c.top+a.height/2,R=a.height*(1.25-clarao*.35),g=cx.createRadialGradient(x,y,0,x,y,R);
      g.addColorStop(0,'rgba(255,246,232,'+(.95*clarao)+')');g.addColorStop(.3,'rgba(240,150,80,'+(.6*clarao)+')');g.addColorStop(1,'rgba(216,111,42,0)');cx.fillStyle=g;cx.fillRect(0,0,W,H);clarao*=Math.exp(-dt*4.2);}
    peda=peda.filter(function(p){p.v+=dt;if(p.v>p.m)return false;var k=Math.exp(-dt*1.9);p.vx*=k;p.vy=p.vy*k+260*dt;p.x+=p.vx*dt;p.y+=p.vy*dt;cx.globalAlpha=Math.min(1,(p.m-p.v)/(p.m*.55));cx.fillStyle=p.c;cx.fillRect(p.x,p.y,p.s,p.s);return true;});cx.globalAlpha=1;return true;}
  /* a tela do desenho é maior que a pedra, para a poeira ter para onde ir */
  function desenha(i,t){var d=Math.min(devicePixelRatio||1,2),W=Math.round(cv.offsetWidth*d),H=Math.round(cv.offsetHeight*d),w=F.offsetWidth*d,h=F.offsetHeight*d;
    if(cv.width!==W||cv.height!==H){cv.width=W;cv.height=H;}gl.viewport(0,0,W,H);gl.clearColor(0,0,0,0);gl.clear(gl.COLOR_BUFFER_BIT);
    gl.activeTexture(gl.TEXTURE0);gl.bindTexture(gl.TEXTURE_2D,tex[i]);gl.activeTexture(gl.TEXTURE1);gl.bindTexture(gl.TEXTURE_2D,tex[Math.min(i+1,FIM)]);
    gl.uniform1i(U.A,0);gl.uniform1i(U.B,1);gl.uniform2f(U.tela,W,H);gl.uniform2f(U.org,(W-w)/2,(H-h)/2);gl.uniform2f(U.tam,w,h);
    gl.uniform1f(U.t,t);gl.uniform1f(U.cel,Math.round((innerWidth<860?2.5:3.5)*d));gl.uniform1f(U.tempo,0);gl.drawArrays(gl.TRIANGLES,0,3);capa.style.opacity=0;}
  function quadro(ts){if(!vis){vivo=false;ant=0;return;}ini=ini||ts;var dt=Math.min(.05,(ts-(ant||ts))/1000),q=ts-ini;ant=ts;
    var i=q<PASSOS[0].de+PASSOS[0].dur?0:1,p=PASSOS[i],t=Math.max(0,Math.min(1,(q-p.de)/p.dur));
    PASSOS.forEach(function(x,k){if(!soltou[k]&&q>=x.de+x.dur*.12){soltou[k]=true;explode(k);}});
    if(q>=TOTAL)desenha(FIM,0);else desenha(i,t*t*(3-2*t));F.dataset.fase=q>=TOTAL?FIM:i+(t>.5?1:0);
    /* a pedra treme cada vez mais, até estourar; o busto chega com um impulso */
    var tr=i===1&&t===0?Math.pow((q-2000)/900,2)*5:0,e=q>PASSOS[1].de?1+.13*Math.exp(-(q-PASSOS[1].de)/260):1;
    cv.style.transform='translate('+((Math.random()-.5)*tr).toFixed(1)+'px,'+((Math.random()-.5)*tr).toFixed(1)+'px) scale('+e.toFixed(3)+')';
    var ha=estilhacos(dt);if(q>TOTAL+1500&&!ha){cv.style.transform='';vivo=false;ant=0;return;}requestAnimationFrame(quadro);}
  function acorda(){if(vivo||falta||!vis||(ini&&F.dataset.fase==FIM&&!peda.length))return;vivo=true;requestAnimationFrame(quadro);}
  function zera(){ini=0;soltou=[];peda=[];clarao=0;F.dataset.fase=0;}
  new IntersectionObserver(function(e){var a=e[0].isIntersecting;if(!a&&F.dataset.fase==FIM){zera();}vis=a;if(a&&!ini&&!falta)desenha(0,0);acorda();},{threshold:.45}).observe(F);
  F.addEventListener('click',function(){zera();acorda();});
  addEventListener('resize',function(){if(!vivo&&!falta)desenha(F.dataset.fase==FIM?FIM:0,0);});
});

/* Botões com luz fria: acendem quando passam pela parte central da tela */
(function(){
  var l=[].slice.call(document.querySelectorAll('.luz-fria'));if(!l.length)return;var pede=false;
  function p(){pede=false;l.forEach(function(e){var b=e.getBoundingClientRect(),y=(b.top+b.height/2)/innerHeight;e.classList.toggle('acesa',y>.12&&y<.94);});}
  function s(){if(!pede){pede=true;requestAnimationFrame(p);}}
  addEventListener('scroll',s,{passive:true});addEventListener('resize',s);p();
})();

/* Cenas de texto: o título entra e as palavras acendem uma a uma */
(function(){
  var l=document.querySelectorAll('[data-entra]');if(!l.length)return;
  if(!('IntersectionObserver' in window)){l.forEach(function(e){e.classList.add('entrou');});return;}
  var io=new IntersectionObserver(function(es){es.forEach(function(e){e.target.classList.toggle('entrou',e.isIntersecting||e.boundingClientRect.top<0);});},{rootMargin:'0px 0px -32% 0px'});
  l.forEach(function(e){io.observe(e);});
})();
