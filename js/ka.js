/* KA · comportamento do layout v2026 (menu, entrada suave, depoimentos) */
(function(){
  var body=document.body;
  var abrir=document.querySelector('.topo__abrir');
  if(abrir){
    abrir.addEventListener('click',function(){
      var aberto=body.classList.toggle('menu-aberto');
      abrir.setAttribute('aria-expanded',aberto?'true':'false');
    });
    document.querySelectorAll('.menu-cheio a').forEach(function(a){
      a.addEventListener('click',function(){body.classList.remove('menu-aberto');abrir.setAttribute('aria-expanded','false');});
    });
    document.addEventListener('keydown',function(e){if(e.key==='Escape'){body.classList.remove('menu-aberto');abrir.setAttribute('aria-expanded','false');}});
  }
  var topo=document.querySelector('.topo');
  if(topo){
    var marca=function(){topo.classList.toggle('topo--abaixo',window.scrollY>40);};
    window.addEventListener('scroll',marca,{passive:true});marca();
  }
  var itens=document.querySelectorAll('.surge');
  if('IntersectionObserver' in window){
    var io=new IntersectionObserver(function(es){es.forEach(function(e){if(e.isIntersecting){e.target.classList.add('visivel');io.unobserve(e.target);}});},{rootMargin:'0px 0px -8% 0px'});
    itens.forEach(function(el){io.observe(el);});
  } else { itens.forEach(function(el){el.classList.add('visivel');}); }
  document.querySelectorAll('[data-depo]').forEach(function(bloco){
    var trilho=bloco.querySelector('.depo');
    bloco.querySelectorAll('[data-dir]').forEach(function(b){
      b.addEventListener('click',function(){
        var passo=trilho.querySelector('.depo__item').offsetWidth+20;
        trilho.scrollBy({left:passo*Number(b.getAttribute('data-dir')),behavior:'smooth'});
      });
    });
  });
})();
