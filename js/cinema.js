/* KA · cena cinematográfica: um objeto feito de retícula, dirigido pela rolagem.
   Roteiro: iceberg (hero) → mergulho → camadas do método → monograma KA.
   Para mudar o filme, mexa em ROTEIRO. Sem bibliotecas. */
(function(){
  'use strict';
  var cena=document.querySelector('[data-cinema]');
  if(!cena) return;
  var palco=cena.querySelector('.cin__palco'),cv=cena.querySelector('canvas'),logo=cena.querySelector('[data-logo]');
  var quadros=[].slice.call(cena.querySelectorAll('[data-de]'));
  var calmo=window.matchMedia&&matchMedia('(prefers-reduced-motion:reduce)').matches;
  var gl=cv.getContext('webgl',{antialias:false,alpha:true,premultipliedAlpha:true});
  if(!gl||calmo){cena.classList.add('cin--parado');}
  if(!gl){cena.classList.add('cin--semgl');return;}

  /* p = momento da rolagem (0 a 1). y/dist = câmera. sx/sy = posição do objeto na tela.
     agua = sobe a linha d'água. abre = separa as camadas. forma = vira monograma. */
  var ROTEIRO={
    largo:[
      {p:0,  y:.62,dist:4.7,sx:.44,sy:-.14,giro:.35,agua:0,abre:0,forma:0},
      {p:.10,y:.50,dist:4.9,sx:.44,sy:-.12,giro:.55,agua:0,abre:0,forma:0},
      {p:.30,y:-.85,dist:6.7,sx:.42,sy:-.12,giro:1.5,agua:0,abre:0,forma:0},
      {p:.42,y:-.9,dist:6.7,sx:.42,sy:-.12,giro:1.9,agua:0,abre:0,forma:0},
      {p:.56,y:-.85,dist:8.9,sx:.40,sy:-.1,giro:2.6,agua:4,abre:1,forma:0},
      {p:.74,y:-.85,dist:8.9,sx:.40,sy:-.1,giro:3.2,agua:4,abre:1,forma:0},
      {p:.90,y:-.85,dist:8.6,sx:.1,sy:0,giro:3.8,agua:4,abre:1,forma:1},
      {p:1,  y:-.85,dist:8.6,sx:.1,sy:0,giro:3.9,agua:4,abre:1,forma:1}],
    alto:[
      {p:0,  y:.5,dist:7.4,sx:0,sy:-.2,giro:.35,agua:0,abre:0,forma:0},
      {p:.10,y:.4,dist:7.6,sx:0,sy:-.16,giro:.55,agua:0,abre:0,forma:0},
      {p:.30,y:-.8,dist:10.4,sx:0,sy:.2,giro:1.5,agua:0,abre:0,forma:0},
      {p:.42,y:-.8,dist:10.4,sx:0,sy:.2,giro:1.9,agua:0,abre:0,forma:0},
      {p:.56,y:-.8,dist:15,sx:0,sy:.27,giro:2.6,agua:7,abre:1,forma:0},
      {p:.74,y:-.8,dist:15,sx:0,sy:.27,giro:3.2,agua:7,abre:1,forma:0},
      {p:.90,y:-.8,dist:15,sx:0,sy:.1,giro:3.8,agua:7,abre:1,forma:1},
      {p:1,  y:-.8,dist:15,sx:0,sy:.1,giro:3.9,agua:7,abre:1,forma:1}]
  };
  var FOCO=2.75;

  /* ---- geometria do iceberg (sempre o mesmo: sorteio com semente) ---- */
  var s=7;function rnd(){s=(s*16807)%2147483647;return s/2147483647;}
  var LADOS=9,aneis=[[.98,.03],[.66,.21],[.3,.40],[0,.62],[-.35,1.0],[-.8,1.24],[-1.25,1.16],[-1.75,.86],[-2.25,.42],[-2.6,.03]];
  var verts=aneis.map(function(a,i){var l=[];for(var k=0;k<LADOS;k++){
    var ang=(k+(i%2)*.5+(rnd()-.5)*.35)/LADOS*6.2832,r=a[1]*(1+(rnd()-.5)*.42),y=a[0]+((i===4||i===6)?0:(rnd()-.5)*.13);
    l.push([Math.cos(ang)*r,y,Math.sin(ang)*r*.9]);}return l;});
  var tri=[];
  function tr(a,b,c,cam,tampa){
    var u=[b[0]-a[0],b[1]-a[1],b[2]-a[2]],v=[c[0]-a[0],c[1]-a[1],c[2]-a[2]];
    var n=[u[1]*v[2]-u[2]*v[1],u[2]*v[0]-u[0]*v[2],u[0]*v[1]-u[1]*v[0]],m=Math.hypot(n[0],n[1],n[2])||1;
    n=[n[0]/m,n[1]/m,n[2]/m];
    var fora=tampa?(n[1]*tampa):(n[0]*(a[0]+b[0]+c[0])+n[2]*(a[2]+b[2]+c[2]));
    if(fora<0)n=[-n[0],-n[1],-n[2]];
    tri.push({a:a,b:b,c:c,n:n,area:m/2,cam:cam,tampa:tampa||0});
  }
  for(var i=0;i<aneis.length-1;i++){var cam=i<4?0:(i<6?1:2);
    for(var k=0;k<LADOS;k++){var k2=(k+1)%LADOS,A=verts[i][k],B=verts[i][k2],C=verts[i+1][k],D=verts[i+1][k2];tr(A,B,C,cam);tr(B,D,C,cam);}}
  [[4,0,-1],[4,1,1],[6,1,-1],[6,2,1]].forEach(function(t){var an=verts[t[0]],ce=[0,aneis[t[0]][0],0];
    for(var k=0;k<LADOS;k++)tr(ce,an[k],an[(k+1)%LADOS],t[1],t[2]);});
  var acum=[],tot=0;tri.forEach(function(t){tot+=t.area;acum.push(tot);});

  var N=innerWidth<760?60000:140000,F=15,dados=new Float32Array(N*F);
  for(i=0;i<N;i++){
    var q=rnd()*tot,lo=0,hi=acum.length-1;while(lo<hi){var md=(lo+hi)>>1;if(acum[md]<q)lo=md+1;else hi=md;}
    var t=tri[lo],r1=Math.sqrt(rnd()),r2=rnd(),o=i*F;
    for(k=0;k<3;k++){dados[o+k]=t.a[k]*(1-r1)+t.b[k]*r1*(1-r2)+t.c[k]*r1*r2;dados[o+3+k]=t.n[k];}
    dados[o+6]=t.cam;dados[o+7]=t.tampa;
    for(k=0;k<4;k++)dados[o+8+k]=rnd();
    dados[o+12]=(rnd()-.5)*2;dados[o+13]=(rnd()-.5)*2;dados[o+14]=0;
  }

  /* ---- shaders ---- */
  var COR='vec3 h(float r,float g,float b){return vec3(r,g,b)/255.;}';
  var VS='attribute vec3 a,n;attribute vec2 l;attribute vec4 r;attribute vec3 b;'+
  'uniform vec2 tela,pos;uniform vec4 alvo;uniform float cy,dist,asp,giro,abre,forma,entra,cel,tempo,clareia;varying vec3 cor;'+COR+
  'vec3 tom(float i){return i<.5?h(34.,58.,82.):i<1.5?h(43.,72.,101.):i<2.5?h(61.,107.,126.):i<3.5?h(92.,143.,163.):i<4.5?h(140.,195.,219.):h(248.,247.,242.);}'+
  'void main(){vec3 p=a;float des=(1.-l.x)*.62*abre;p.y+=des;'+
  'float e=1.-pow(1.-clamp(entra*1.6-r.z*.6,0.,1.),3.);p.y+=(1.-e)*(1.5+r.w*3.);p.xz*=1.+(1.-e)*r.x;'+
  'float c=cos(giro),s=sin(giro);p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s);vec3 m=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s);'+
  'float t=smoothstep(r.y*.55,r.y*.55+.45,forma);'+
  'float onda=sin(t*3.1416);p+=onda*vec3(sin(r.x*6.28+tempo*.3)*1.6,(r.w-.5)*3.,cos(r.x*6.28)*1.6);'+
  'vec3 v=p-vec3(0.,cy,dist);float w=-v.z;'+
  'vec2 q=vec2(v.x*2.75/asp,v.y*2.75)/w+pos;'+
  'q=mix(q,alvo.xy+b.xy*alvo.zw,t);'+
  'vec2 px=(q*.5+.5)*tela;float g=mix(cel,max(1.,cel*.6),t);px=(floor(px/g)+.5)*g;q=px/tela*2.-1.;'+
  'float vira=dot(m,normalize(vec3(0.,cy,dist)-p));'+
  'bool some=(vira<.0&&t<.02&&abre<.999*step(9.,0.)+9.&&onda<.02)||(b.z<.5&&t>.97)||(abs(l.y)>.5&&abre<.03);'+
  'float luz=clamp(dot(m,normalize(vec3(-.55,.75,.6))),0.,1.);float br=.16+luz*.95+(r.x-.5)*.2;'+
  'float i=floor(clamp(br*5.,0.,4.99));if(a.y>0.&&clareia<.5)i=min(i,4.);'+
  'if(a.y<0.)i=max(0.,i-floor(clamp(-a.y*.55+r.w*.35,0.,1.5))*(1.-abre));cor=tom(i);'+
  'if(l.y>.5)cor=l.x>1.5?(r.x<.85?h(216.,111.,42.):h(232.,178.,122.)):(r.x<.8?h(140.,195.,219.):h(248.,247.,242.));'+
  'cor=mix(cor,h(248.,247.,242.),t);'+
  'gl_Position=some?vec4(3.,3.,3.,1.):vec4(q,clamp(w/40.,0.,.9)*(1.-t),1.);gl_PointSize=max(1.,g-(cel>5.?1.:.5));}';
  var FS='precision mediump float;varying vec3 cor;void main(){gl_FragColor=vec4(cor,1.);}';
  var VF='attribute vec2 p;void main(){gl_Position=vec4(p,.999,1.);}';
  var FF='precision highp float;uniform float cel,linha,tempo;'+COR+
  'float hash(vec2 p){p=fract(p*vec2(.1031,.1030));p+=dot(p,p.yx+33.33);return fract((p.x+p.y)*p.x);}'+
  'void main(){vec2 c=floor(gl_FragCoord.xy/cel);float y=c.y-floor(linha/cel);'+
  'float o=sin(c.x*.045+tempo*.5)*2.2+sin(c.x*.017-tempo*.32)*3.;float d=y-o;'+
  'float faixa=13.;float k=smoothstep(0.,1.,d/faixa);float a=hash(c);'+
  'vec3 mar=h(21.,37.,53.),pap=h(248.,247.,242.);vec3 x=d<0.?mar:(a>k?(a>k+.35?mar:h(61.,107.,126.)):pap);'+
  'if(d>=faixa)x=pap;'+
  'if(d<0.&&d>-26.){float z=(d+26.)/26.;if(hash(c+7.)<z*z*.5)x=h(37.,61.,86.);}'+
  'vec2 f=fract(gl_FragCoord.xy/cel);if(d>=0.&&d<faixa&&(f.x>.86||f.y>.86)&&k>.12)x=pap;'+
  'gl_FragColor=vec4(x,1.);}';
  function prog(v,f){var P=gl.createProgram();[[gl.VERTEX_SHADER,v],[gl.FRAGMENT_SHADER,f]].forEach(function(z){var h=gl.createShader(z[0]);gl.shaderSource(h,z[1]);gl.compileShader(h);if(!gl.getShaderParameter(h,gl.COMPILE_STATUS))console.error(gl.getShaderInfoLog(h));gl.attachShader(P,h);});gl.linkProgram(P);
    P.u={};var q=gl.getProgramParameter(P,gl.ACTIVE_UNIFORMS);for(var i=0;i<q;i++){var n=gl.getActiveUniform(P,i).name;P.u[n]=gl.getUniformLocation(P,n);}return P;}
  var PP=prog(VS,FS),PF=prog(VF,FF),B=gl.createBuffer(),BF=gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER,BF);gl.bufferData(gl.ARRAY_BUFFER,new Float32Array([-1,-1,3,-1,-1,3]),gl.STATIC_DRAW);
  function envia(){gl.bindBuffer(gl.ARRAY_BUFFER,B);gl.bufferData(gl.ARRAY_BUFFER,dados,gl.STATIC_DRAW);}
  envia();

  /* ---- monograma: lido do logo oficial, nunca redesenhado ---- */
  var RECORTE=.2745;               /* fração do logo horizontal ocupada pelo monograma */
  var img=new Image();
  img.onload=function(){
    var c=document.createElement('canvas'),W=2400,H=Math.round(W*196/999);c.width=W;c.height=H;
    var x=c.getContext('2d',{willReadFrequently:true});x.drawImage(img,0,0,W,H);
    var L=Math.round(W*RECORTE),d;try{d=x.getImageData(0,0,L,H).data;}catch(e){return;}
    var pts=[];for(var j=0;j<H;j+=2)for(var i=0;i<L;i+=2)if(d[(j*L+i)*4+3]>120)pts.push(i,j);
    if(!pts.length)return;
    for(i=0;i<N;i++){var q=(Math.floor(rnd()*pts.length/2))*2;
      dados[i*F+12]=pts[q]/L*2-1;dados[i*F+13]=1-pts[q+1]/H*2;dados[i*F+14]=1;}
    envia();
  };
  img.src=logo.getAttribute('data-fonte');

  /* ---- medidas ---- */
  var W=0,H=0,dpr=1,estreito=false,alvo=[0,0,.3,.3];
  function mede(){
    var r=cv.getBoundingClientRect();dpr=Math.min(devicePixelRatio||1,2);
    W=r.width;H=r.height;estreito=W<860;
    cv.width=Math.round(W*dpr);cv.height=Math.round(H*dpr);
    var g=logo.getBoundingClientRect();
    alvo=[((g.left-r.left+g.width/2)/W)*2-1,1-((g.top-r.top+g.height/2)/H)*2,g.width/W,g.height/H];
  }
  function suave(t){return t*t*(3-2*t);}
  function estado(p){var l=ROTEIRO[estreito?'alto':'largo'],i=0;while(i<l.length-2&&p>l[i+1].p)i++;
    var a=l[i],b=l[i+1],t=suave(Math.min(1,Math.max(0,(p-a.p)/(b.p-a.p)))),o={};for(var k in a)o[k]=a[k]+(b[k]-a[k])*t;return o;}

  function desenha(p,entra,tempo){
    var e=estado(p),cel=Math.max(2,Math.round((estreito?3:4)*dpr)),asp=W/H;
    gl.viewport(0,0,cv.width,cv.height);gl.disable(gl.DEPTH_TEST);
    gl.useProgram(PF);gl.bindBuffer(gl.ARRAY_BUFFER,BF);
    for(var i=0;i<6;i++)gl.disableVertexAttribArray(i);
    var lp=gl.getAttribLocation(PF,'p');gl.enableVertexAttribArray(lp);gl.vertexAttribPointer(lp,2,gl.FLOAT,false,0,0);
    var linha=(((0-e.y+e.agua)*FOCO/e.dist+e.sy)*.5+.5)*cv.height;
    gl.uniform1f(PF.u.cel,cel);gl.uniform1f(PF.u.linha,linha);gl.uniform1f(PF.u.tempo,tempo);
    gl.drawArrays(gl.TRIANGLES,0,3);gl.disableVertexAttribArray(lp);
    gl.enable(gl.DEPTH_TEST);gl.clear(gl.DEPTH_BUFFER_BIT);
    gl.useProgram(PP);gl.bindBuffer(gl.ARRAY_BUFFER,B);
    [['a',3,0],['n',3,3],['l',2,6],['r',4,8],['b',3,12]].forEach(function(z){var q=gl.getAttribLocation(PP,z[0]);if(q>=0){gl.enableVertexAttribArray(q);gl.vertexAttribPointer(q,z[1],gl.FLOAT,false,F*4,z[2]*4);}});
    var u=PP.u;gl.uniform2f(u.tela,cv.width,cv.height);gl.uniform2f(u.pos,e.sx,e.sy);gl.uniform4f(u.alvo,alvo[0],alvo[1],alvo[2],alvo[3]);
    gl.uniform1f(u.cy,e.y);gl.uniform1f(u.dist,e.dist);gl.uniform1f(u.asp,asp);gl.uniform1f(u.giro,e.giro+tempo*.06*(1-e.forma));
    gl.uniform1f(u.abre,e.abre);gl.uniform1f(u.forma,e.forma);gl.uniform1f(u.entra,entra);gl.uniform1f(u.cel,cel);gl.uniform1f(u.tempo,tempo);gl.uniform1f(u.clareia,e.abre);
    gl.drawArrays(gl.POINTS,0,N);
    return {e:e,linha:H-linha/dpr};
  }

  /* textos: cada quadro aparece entre data-de e data-ate */
  function textos(p,info){
    quadros.forEach(function(q){var a=+q.dataset.de,b=+q.dataset.ate,f=.035;
      var o=Math.min(a<=0?1:(p-a)/f,b>=1?1:(b-p)/f);o=Math.max(0,Math.min(1,o));
      q.style.opacity=o;q.style.visibility=o>0?'visible':'hidden';
      if(!q.hasAttribute('data-fixo'))q.style.transform='translate3d(0,'+((p<(a+b)/2?1:-1)*(1-o)*26).toFixed(1)+'px,0)';});
    var c=info.e;palco.style.setProperty('--linha',info.linha.toFixed(1)+'px');
    [0,1,2].forEach(function(i){var y=[.2,-.8,-1.8][i]+(1-i)*.62*c.abre;
      palco.style.setProperty('--c'+i,(H*(.5-(((y-c.y)*FOCO/c.dist+c.sy)*.5))).toFixed(1)+'px');});
    var fim=Math.max(0,Math.min(1,(p-.9)/.03));logo.style.opacity=fim;
  }

  if(calmo){mede();desenha(0,1,0);addEventListener('resize',function(){mede();desenha(0,1,0);});return;}

  var atual=null,ini=0,visivel=true;
  function progresso(){var r=cena.getBoundingClientRect();return Math.min(1,Math.max(0,-r.top/(r.height-H)));}
  function quadro(ts){
    if(!visivel){ini=ini||ts;requestAnimationFrame(quadro);return;}
    if(!ini)ini=ts;var alvoP=progresso();atual=atual===null?alvoP:atual+(alvoP-atual)*.12;if(Math.abs(alvoP-atual)<.0002)atual=alvoP;
    var t=(ts-ini)/1000;textos(atual,desenha(atual,Math.min(1,t/1.9),t));requestAnimationFrame(quadro);
  }
  if('IntersectionObserver' in window)new IntersectionObserver(function(e){visivel=e[0].isIntersecting;}).observe(cena);
  mede();addEventListener('resize',mede);if(document.fonts)document.fonts.ready.then(mede);
  requestAnimationFrame(quadro);
})();

/* Vitrine de cases: o cartão do centro acende e tinge o ambiente */
(function(){
  var v=document.querySelector('[data-vitrine]');if(!v)return;
  var tr=v.querySelector('.vit__trilho'),it=[].slice.call(tr.children),palavra=v.querySelector('[data-mostra=palavra]'),nome=v.querySelector('[data-mostra=nome]'),seg=v.querySelector('[data-mostra=seg]'),link=v.querySelector('[data-link]');
  var atual=-1,pede=false,calmo=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function centro(i){return it[i].offsetLeft+it[i].offsetWidth/2-tr.clientWidth/2;}
  function pinta(){pede=false;var m=0,md=1e9;
    it.forEach(function(e,i){var d=(e.offsetLeft+e.offsetWidth/2-tr.scrollLeft-tr.clientWidth/2)/e.offsetWidth;
      if(Math.abs(d)<md){md=Math.abs(d);m=i;}var k=Math.max(-2,Math.min(2,d)),f=e.firstElementChild;
      if(!calmo)f.style.transform='perspective(1100px) rotateY('+(-k*24).toFixed(2)+'deg) scale('+(1-Math.min(1,Math.abs(k))*.16).toFixed(3)+')';
      f.style.setProperty('--sombra',Math.min(.62,Math.abs(k)*.62).toFixed(3));});
    if(m!==atual){atual=m;var d=it[m].dataset;v.style.backgroundColor=d.cor;nome.textContent=d.nome;palavra.textContent=d.palavra;palavra.style.fontSize='min(21vw,250px,'+(136/d.palavra.length).toFixed(1)+'vw)';seg.textContent=d.segmento;link.href=it[m].querySelector('a').href;}}
  function vai(i){tr.scrollTo({left:centro(Math.max(0,Math.min(it.length-1,i))),behavior:calmo?'auto':'smooth'});}
  tr.addEventListener('scroll',function(){if(!pede){pede=true;requestAnimationFrame(pinta);}},{passive:true});
  v.querySelectorAll('[data-dir]').forEach(function(b){b.addEventListener('click',function(){vai(atual+Number(b.dataset.dir));});});
  tr.addEventListener('keydown',function(e){if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();vai(atual+(e.key==='ArrowRight'?1:-1));}});
  addEventListener('resize',pinta);tr.scrollLeft=centro(1);pinta();
})();

/* Foto que abre como cortina conforme a rolagem */
(function(){
  var f=document.querySelector('[data-cortina]');if(!f||matchMedia('(prefers-reduced-motion:reduce)').matches)return;
  function c(){var r=f.getBoundingClientRect(),h=innerHeight,p=Math.max(0,Math.min(1,(h-r.top)/(h*.85)));p=1-Math.pow(1-p,2);
    f.style.clipPath='inset('+((1-p)*26)+'% '+((1-p)*30)+'% round '+((1-p)*28)+'px)';f.firstElementChild.style.transform='scale('+(1.25-.25*p)+')';}
  addEventListener('scroll',c,{passive:true});addEventListener('resize',c);c();
})();

/* Costura: a borda de pixels da água se repete na chegada de cada seção */
(function(){
  var P=4,C=300,L=12,c=document.createElement('canvas');c.width=C*P;c.height=L*P;var x=c.getContext('2d'),s=11;
  function r(){s=(s*16807)%2147483647;return s/2147483647;}
  for(var i=0;i<C;i++)for(var j=0;j<L;j++){
    var o=Math.sin(i/C*6.2832*3)*1.6+Math.sin(i/C*6.2832*5)*1.2,k=(j+o)/(L-1);
    if(j===L-1||r()<k*k*k*1.15)x.fillRect(i*P,j*P,k>.9?P:P-1,k>.9?P:P-1);}
  document.documentElement.style.setProperty('--mascara','url('+c.toDataURL()+')');
  document.querySelectorAll('.vit,.quem,.pilha article,main>.secao,.obra').forEach(function(e){
    var d=document.createElement('div');d.className='costura';d.setAttribute('aria-hidden','true');e.appendChild(d);});
})();
