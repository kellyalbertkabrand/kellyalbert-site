/* KA · filme da escultura: a pedra se desfaz em retícula e forma o estado seguinte.
   Um gesto, uma cena: nada avança sozinho. Para mudar o filme, mexa em ROTEIRO
   (cada cena ocupa duas linhas: a chegada e a saída, com o mesmo enquadramento). Sem bibliotecas. */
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

  var W,H,dpr,LARANJA=[216,111,42];
  function mede(){var r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);W=r.width;H=r.height;cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    /* celular: a pedra ocupa o espaço entre o menu e o texto de cada cena. Acima de 1, ela passa por trás do menu */
    var OCUPA=[.94,1.2,.96,.98,.96];cenas.forEach(function(c,i){var topo=c.offsetTop-10,area=topo-84,a=Math.min(area*OCUPA[i],W*1.35),
      y=OCUPA[i]>1?topo-a/2:84+area/2;[0,1].forEach(function(k){var x=ROTEIRO[2*i+k];x.a=a;x.c=y;});});}
  function suave(t){return t*t*(3-2*t);}
  function estado(p){var i=0;while(i<ROTEIRO.length-2&&p>ROTEIRO[i+1].p)i++;var a=ROTEIRO[i],b=ROTEIRO[i+1],l=Math.max(0,Math.min(1,(p-a.p)/(b.p-a.p))),t=suave(l),o={};
    ['z','y','a','c'].forEach(function(k){o[k]=a[k]+(b[k]-a[k])*t;});o.img=a.img+(b.img-a.img)*l;o.cor=a.cor.map(function(v,k){return Math.round(v+(b.cor[k]-v)*t);});return o;}
  function desenha(p,tempo){
    var e=estado(p),i=Math.min(fontes.length-1,Math.floor(e.img)),t=e.img-i,A=tex[i],B=tex[i+1]||A;
    var cor=e.cor;if(W<860&&e.img>2)cor=LARANJA.map(function(v,k){return Math.round(21+[0,16,32][k]+(v-21-[0,16,32][k])*suave(e.img-2));});
    palco.style.backgroundColor='rgb('+cor+')';if(!A){for(var k=i;k>=0&&!A;k--)A=B=tex[k];if(!A)return;}
    var fino=W<860,menu=92,alt=fino?e.a:(H-menu)*.86*e.z,larg=alt*razao;
    var cx=fino?W*.5:W*.73,cy=(fino?e.c:menu+(H-menu)*.5+e.y*H)+Math.sin(tempo*.7)*3;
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
  palco.addEventListener('touchstart',function(e){y0=e.touches[0].clientY;x0=e.touches[0].clientX;preso=usado=mexeu=false;if(e.touches.length>1)mexeu=usado=true;},{passive:true});
  palco.addEventListener('touchmove',function(e){
    if(e.touches.length>1)return;var dy=y0-e.touches[0].clientY,dx=x0-e.touches[0].clientX,s=dy>0?1:-1;
    if(!mexeu){if(!dy&&!dx)return;mexeu=true;preso=noTopo()&&(andando||pode(s))&&Math.abs(dy)>=Math.abs(dx);}
    if(!preso)return;if(e.cancelable)e.preventDefault();
    if(!usado&&Math.abs(dy)>18){usado=true;if(pode(s))vai(cena+s);}
  },{passive:false});
  /* toque simples ou clique também avança */
  palco.addEventListener('click',function(e){if(e.target.closest('a,button'))return;if(noTopo()&&cena<FIM)vai(cena+1);});
  /* computador: o impulso que sobra da roda não puxa a cena seguinte */
  var roda=0,forca=0,gasto=false;
  palco.addEventListener('wheel',function(e){
    if(e.ctrlKey||!e.deltaY)return;var agora=e.timeStamp,s=e.deltaY>0?1:-1,f=Math.abs(e.deltaY);
    if(agora-roda>200||(!andando&&f>30&&f>forca*1.6))gasto=false;roda=agora;forca=f;
    if(!noTopo())return;if(andando||gasto){e.preventDefault();return;}
    if(pode(s)){e.preventDefault();gasto=true;vai(cena+s);}
  },{passive:false});
  addEventListener('keydown',function(e){
    if(!noTopo()||e.altKey||e.ctrlKey||e.metaKey||/^(INPUT|TEXTAREA|SELECT|BUTTON|A)$/.test(e.target.tagName))return;
    var s={ArrowDown:1,PageDown:1,' ':e.shiftKey?-1:1,ArrowUp:-1,PageUp:-1}[e.key];if(!s)return;
    if(andando||pode(s)){e.preventDefault();if(pode(s))vai(cena+s);}});
  /* quem volta de baixo encontra a escultura pronta */
  addEventListener('scroll',function(){if(cena!==FIM&&scrollY>H*.6){cena=FIM;andando=false;atual=chega(FIM);marca();}},{passive:true});
  new IntersectionObserver(function(e){visivel=e[0].isIntersecting;document.body.classList.toggle('no-filme',visivel);}).observe(F);
  mede();addEventListener('resize',mede);if(document.fonts&&document.fonts.ready)document.fonts.ready.then(mede);requestAnimationFrame(quadro);
})();

/* Sinais: o que a pessoa marca segue junto na mensagem do WhatsApp */
(function(){
  var s=document.querySelector('[data-sinais]');if(!s)return;
  var bts=[].slice.call(s.querySelectorAll('button')),conta=document.querySelector('[data-conta]'),links=document.querySelectorAll('[data-whats]');
  function att(){var m=bts.filter(function(b){return b.getAttribute('aria-pressed')==='true';}).map(function(b){return b.textContent.trim();});
    conta.innerHTML=m.length?'Você reconheceu <b>'+m.length+(m.length>1?' sinais.':' sinal.')+'</b> '+(m.length>2?'É o momento de olhar para a sua marca.':'Vale uma conversa sobre a sua marca.'):'Toque nos sinais que você reconhece.';
    var t='Olá, vim pelo site e quero conversar sobre a minha marca com a KA.'+(m.length?'\n\nReconheci estes sinais:\n'+m.map(function(x){return '• '+x;}).join('\n'):'');
    links.forEach(function(l){l.href='https://wa.me/5551993163333?text='+encodeURIComponent(t);});}
  bts.forEach(function(b){b.addEventListener('click',function(){b.setAttribute('aria-pressed',b.getAttribute('aria-pressed')!=='true');att();});});
})();

/* cases: o fundo assume a cor da marca que está no meio da tela */
(function(){
  var s=document.querySelector('[data-casos]');if(!s||!('IntersectionObserver' in window))return;
  var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting)s.style.backgroundColor=e.target.dataset.cor;});},{rootMargin:'-49% 0px -49% 0px'});
  s.querySelectorAll('.caso').forEach(function(c){io.observe(c);});
})();

/* As 10 etapas do método: os mesmos pixels se soltam e montam um desenho novo a cada passo.
   Cada desenho é feito numa folha de 100 x 100; c = claro, l = laranja, a = azul. */
(function(){
  var s=document.querySelector('[data-metodo]');if(!s)return;
  var cv=s.querySelector('canvas'),x=cv.getContext('2d'),li=[].slice.call(s.querySelectorAll('.metodo__lista li')),pil=[].slice.call(s.querySelectorAll('.metodo__pilares span'));
  var N=50,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches,C={c:'#F8F7F2',l:'#D86F2A',a:'#8CC3DB'};
  function pol(g,cor,p){g.fillStyle=C[cor];g.beginPath();p.forEach(function(q,i){g[i?'lineTo':'moveTo'](q[0],q[1]);});g.closePath();g.fill();}
  function cir(g,cor,cx,cy,r){g.fillStyle=C[cor];g.beginPath();g.arc(cx,cy,r,0,7);g.fill();}
  function ret(g,cor,a,b,w,h){g.fillStyle=C[cor];g.fillRect(a,b,w,h);}
  function lin(g,cor,e,p){g.strokeStyle=C[cor];g.lineWidth=e;g.lineCap=g.lineJoin='round';g.beginPath();p.forEach(function(q,i){g[i?'lineTo':'moveTo'](q[0],q[1]);});g.stroke();}
  function apaga(g,f){g.globalCompositeOperation='destination-out';f();g.globalCompositeOperation='source-over';}
  function brilho(g,cor,cx,cy,r){g.fillStyle=C[cor];g.beginPath();g.moveTo(cx,cy-r);g.quadraticCurveTo(cx+r*.14,cy-r*.14,cx+r,cy);g.quadraticCurveTo(cx+r*.14,cy+r*.14,cx,cy+r);g.quadraticCurveTo(cx-r*.14,cy+r*.14,cx-r,cy);g.quadraticCurveTo(cx-r*.14,cy-r*.14,cx,cy-r);g.fill();}
  function pessoa(g,cor,cx,cy,k){cir(g,cor,cx,cy,10*k);g.fillStyle=C[cor];g.beginPath();g.arc(cx,cy+31*k,18*k,Math.PI,0);g.lineTo(cx+18*k,cy+44*k);g.lineTo(cx-18*k,cy+44*k);g.fill();}
  var DES=[
    /* 1 livro aberto com a chama da história */
    function(g){pol(g,'c',[[6,48],[28,43],[48,52],[48,90],[28,81],[6,86]]);pol(g,'c',[[94,48],[72,43],[52,52],[52,90],[72,81],[94,86]]);
      apaga(g,function(){[[56,64],[67,75]].forEach(function(v){lin(g,'c',3,[[14,v[0]],[27,v[0]-3],[40,v[0]+3]]);lin(g,'c',3,[[86,v[0]],[73,v[0]-3],[60,v[0]+3]]);});});
      g.fillStyle=C.l;g.beginPath();g.moveTo(51,4);g.bezierCurveTo(55,17,68,20,65,33);g.bezierCurveTo(63,43,38,43,36,32);g.bezierCurveTo(35,24,42,22,42,14);g.bezierCurveTo(47,17,51,12,51,4);g.fill();},
    /* 2 olho */
    function(g){g.fillStyle=C.c;g.beginPath();g.moveTo(3,52);g.quadraticCurveTo(50,2,97,52);g.quadraticCurveTo(50,102,3,52);g.fill();apaga(g,function(){cir(g,'c',50,52,23);});cir(g,'l',50,52,18);apaga(g,function(){cir(g,'c',50,52,7);});cir(g,'c',57,45,4);
      lin(g,'a',4,[[50,8],[50,14]]);lin(g,'a',4,[[24,15],[27,20]]);lin(g,'a',4,[[76,15],[73,20]]);},
    /* 3 mercado sob a lupa */
    function(g){ret(g,'a',6,60,13,30);ret(g,'a',24,46,13,44);ret(g,'a',42,66,13,24);cir(g,'c',58,40,33);apaga(g,function(){cir(g,'c',58,40,26);});ret(g,'c',43,42,8,15);ret(g,'l',54,24,9,33);ret(g,'c',66,36,8,21);lin(g,'c',10,[[83,66],[94,80]]);},
    /* 4 diamante */
    function(g){pol(g,'c',[[24,24],[76,24],[96,46],[50,92],[4,46]]);apaga(g,function(){lin(g,'c',2.6,[[4,46],[96,46]]);lin(g,'c',2.6,[[24,24],[34,46],[50,92],[66,46],[76,24]]);lin(g,'c',2.6,[[34,46],[50,24],[66,46]]);});
      pol(g,'l',[[37,48],[63,48],[50,86]]);brilho(g,'a',88,14,11);brilho(g,'a',12,14,7);},
    /* 5 bandeira no topo */
    function(g){pol(g,'a',[[58,92],[78,56],[99,92]]);pol(g,'c',[[2,92],[46,36],[84,92]]);apaga(g,function(){lin(g,'c',3,[[32,56],[40,62],[47,55],[54,62],[60,56]]);});ret(g,'c',44,6,4,34);pol(g,'l',[[48,6],[80,15],[48,25]]);},
    /* 6 voz e imagem */
    function(g){g.fillStyle=C.c;g.beginPath();g.roundRect(4,8,64,50,10);g.fill();pol(g,'c',[[16,54],[36,54],[16,73]]);apaga(g,function(){lin(g,'c',5,[[24,47],[36,18],[48,47]]);lin(g,'c',4,[[29,37],[43,37]]);});
      ret(g,'l',50,68,14,24);ret(g,'a',66,68,14,24);ret(g,'c',82,68,14,24);cir(g,'l',84,28,11);},
    /* 7 brandbook */
    function(g){g.fillStyle=C.c;g.beginPath();g.roundRect(18,6,66,88,6);g.fill();apaga(g,function(){ret(g,'c',28,6,3,88);ret(g,'c',40,60,32,4);ret(g,'c',40,70,22,4);});pol(g,'l',[[62,6],[76,6],[76,40],[69,32],[62,40]]);apaga(g,function(){cir(g,'c',46,34,9);});cir(g,'a',46,34,6);},
    /* 8 megafone */
    function(g){pol(g,'c',[[20,40],[62,14],[62,78],[20,56]]);g.fillStyle=C.c;g.beginPath();g.roundRect(5,38,19,20,5);g.fill();pol(g,'c',[[22,58],[34,63],[39,88],[27,88]]);apaga(g,function(){ret(g,'c',24,30,3,34);});lin(g,'l',5,[[74,30],[88,20]]);lin(g,'l',5,[[76,46],[95,46]]);lin(g,'l',5,[[74,62],[88,72]]);},
    /* 9 agente de Inteligência Artificial: conversa com faísca */
    function(g){g.fillStyle=C.c;g.beginPath();g.roundRect(5,20,76,54,12);g.fill();pol(g,'c',[[20,70],[42,70],[20,92]]);apaga(g,function(){brilho(g,'c',43,47,25);});brilho(g,'l',43,47,20);brilho(g,'a',87,14,12);},
    /* 10 equipe */
    function(g){pessoa(g,'a',20,38,.92);pessoa(g,'a',80,38,.92);apaga(g,function(){pessoa(g,'c',50,30,1.52);});pessoa(g,'l',50,32,1.28);ret(g,'c',4,90,92,4);}
  ];
  function pontos(f){var o=document.createElement('canvas');o.width=o.height=N*8;var g=o.getContext('2d',{willReadFrequently:true});g.scale(N*8/100,N*8/100);f(g);var d=g.getImageData(0,0,N*8,N*8).data,r=[];
    for(var j=0;j<N;j++)for(var i=0;i<N;i++){var k=((j*8+4)*N*8+i*8+4)*4;if(d[k+3]>120)r.push([i,j,d[k]>230?'c':d[k]>180?'l':'a']);}
    /* cada pixel viaja para perto de onde estava: a troca fica calma */
    return r.map(function(q,n){return [q[1]*3+q[0]+az(n)*22,q];}).sort(function(u,v){return u[0]-v[0];}).map(function(u){return u[1];});}
  var alvos=DES.map(pontos),M=Math.max.apply(0,alvos.map(function(a){return a.length;}))+70,P=[],lado=0,cel=0,ativo=-1,t0=0,visivel=false,rodando=false,DUR=calmo?1:1100;
  function az(n){var v=Math.sin(n*127.1)*43758.5453;return v-Math.floor(v);}
  for(var i=0;i<M;i++)P.push({x:az(i)*N,y:az(i+.5)*N,o:0,c:'a',d:az(i+.3)*.35,g:az(i+.7)*6.28});
  function mede(){var w=cv.clientWidth;if(!w)return;var d=Math.min(devicePixelRatio||1,2);cv.width=cv.height=Math.round(w*d);lado=cv.width;cel=lado/N;}
  function etapa(n){if(n===ativo)return;ativo=n;li.forEach(function(l,i){l.classList.toggle('ativo',i===n);});
    [[0,3],[3,3],[6,4]].forEach(function(b,i){var v=Math.max(0,Math.min(1,(n+1-b[0])/b[1]));pil[i].style.setProperty('--v',v);pil[i].classList.toggle('ativo',n>=b[0]&&n<b[0]+b[1]);});
    var A=alvos[n];P.forEach(function(p,i){p.x0=p.px===undefined?p.x:p.px;p.y0=p.py===undefined?p.y:p.py;p.o0=p.po||0;p.c0=p.cor||'a';var a=A[Math.floor(i*A.length/(M-70))],dono=a&&(i===0||Math.floor((i-1)*A.length/(M-70))!==Math.floor(i*A.length/(M-70)));if(i>=M-70)a=null;
      if(a){p.x1=a[0];p.y1=a[1];p.c=a[2];p.o1=dono?1:0;}else{p.x1=az(i+n*3.1)*N;p.y1=az(i*1.7+n*5.7+40.3)*N;p.c=i%5?'a':'l';p.o1=.22;}});
    t0=performance.now();liga();}
  function liga(){if(!rodando&&visivel){rodando=true;requestAnimationFrame(quadro);}}
  function quadro(ts){if(!visivel){rodando=false;return;}var l=(ts-t0)/DUR;x.clearRect(0,0,lado,lado);var tam=Math.max(1,cel*.8);
    P.forEach(function(p){var k=Math.max(0,Math.min(1,(l*1.35-p.d)));k=k*k*(3-2*k);var arco=Math.sin(k*Math.PI)*(calmo?0:2.5);
      p.px=p.x0+(p.x1-p.x0)*k+Math.cos(p.g)*arco;p.py=p.y0+(p.y1-p.y0)*k+Math.sin(p.g)*arco;p.po=(p.o0+(p.o1-p.o0)*k)*(1-.45*Math.sin(k*Math.PI));p.cor=k>.5?p.c:p.c0;if(p.po<.02)return;
      var b=p.o1===.22&&!calmo?Math.sin(ts/900+p.g)*.5:0;x.globalAlpha=p.po;x.fillStyle=C[p.cor];x.fillRect(p.px*cel,(p.py+b)*cel,tam,tam);});
    x.globalAlpha=1;if(calmo&&l>1.4){rodando=false;return;}requestAnimationFrame(quadro);}
  function escolhe(){if(!visivel)return;var fino=innerWidth<860,linha=fino?s.querySelector('.metodo__palco').getBoundingClientRect().bottom+innerHeight*.13:innerHeight*.52,m=0;
    li.forEach(function(e,i){if(e.getBoundingClientRect().top<=linha)m=i;});etapa(m);}
  new IntersectionObserver(function(e){visivel=e[0].isIntersecting;if(visivel){mede();escolhe();liga();}}).observe(s);
  addEventListener('scroll',escolhe,{passive:true});addEventListener('resize',function(){mede();escolhe();liga();});
})();
