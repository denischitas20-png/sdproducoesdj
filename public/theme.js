// Faz os blocos entrarem ao descer e ao voltar a subir (de cima ou de baixo).
(function(){
  if(!("IntersectionObserver" in window))return;
  if(matchMedia("(prefers-reduced-motion: reduce)").matches)return;
  var els=document.querySelectorAll(".home-page .hero-text,.home-page .hero-actions,.home-page .eyebrow,.home-page .section-number,.home-page .about-copy,.home-page .show,.home-page .music-card,.home-page .contact-copy,.home-page .contact-form,.home-page .text-link,.home-page .home-footer > *");
  els.forEach(function(el,i){el.classList.add("scroll-fx");el.style.transitionDelay=(i%4)*70+"ms";});
  var io=new IntersectionObserver(function(es){es.forEach(function(e){
    if(e.isIntersecting){e.target.classList.add("is-in");e.target.classList.remove("fx-up");}
    else{e.target.classList.remove("is-in");e.target.classList.toggle("fx-up",e.boundingClientRect.top<0);}
  });},{threshold:.12});
  els.forEach(function(el){io.observe(el);});
})();
