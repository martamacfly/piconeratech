// Estadísticas de uso con PostHog (servidores en la UE), igual que en Bingame.
// Anónimas y sin cookies: no se guarda nada en el navegador (persistence: 'memory'),
// así que cada visita cuenta por separado y no hace falta aviso de cookies.
// La clave es la de «solo escritura» del proyecto: PostHog la da para usarla en webs públicas.
// Va al mismo proyecto que Bingame (el plan gratis solo permite uno): el dashboard filtra por $host.
(function(){
 const KEY='phc_tAZDvqMhUycV3Q6tA2MWkmAgHenwNFC7jjgPZoWnr5D5';
 const local=/^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
 let devOn=false;try{devOn=localStorage.getItem('ph-dev')==='1'}catch(e){}
 // En local no se mide (salvo para probar, con localStorage ph-dev=1). Tampoco si el navegador pide «no rastrear».
 if((local&&!devOn)||navigator.doNotTrack==='1'||window.doNotTrack==='1')return;

 // Cargador oficial de PostHog: deja la cola lista y descarga la librería sin bloquear la página
 !function(t,e){var o,n,p,r;e.__SV||(window.posthog=e,e._i=[],e.init=function(i,s,a){function g(t,e){var o=e.split(".");2==o.length&&(t=t[o[0]],e=o[1]),t[e]=function(){t.push([e].concat(Array.prototype.slice.call(arguments,0)))}}(p=t.createElement("script")).type="text/javascript",p.crossOrigin="anonymous",p.async=!0,p.src=s.api_host.replace(".i.posthog.com","-assets.i.posthog.com")+"/static/array.js",(r=t.getElementsByTagName("script")[0]).parentNode.insertBefore(p,r);var u=e;for(void 0!==a?u=e[a]=[]:a="posthog",u.people=u.people||[],u.toString=function(t){var e="posthog";return"posthog"!==a&&(e+="."+a),t||(e+=" (stub)"),e},u.people.toString=function(){return u.toString(1)+".people (stub)"},o="capture identify register unregister reset opt_out_capturing opt_in_capturing".split(" "),n=0;n<o.length;n++)g(u,o[n]);e._i.push([i,s,a])},e.__SV=1)}(document,window.posthog||[]);

 posthog.init(KEY,{
  api_host:'https://eu.i.posthog.com',
  persistence:'memory',              // sin cookies ni localStorage
  person_profiles:'identified_only', // nadie se identifica: solo eventos anónimos
  autocapture:false,                 // solo los eventos de abajo
  enable_heatmaps:true,              // posición de los clics (sin texto ni datos), para el mapa de calor
  capture_pageview:false,           // se envía a mano abajo, ya con el idioma
  capture_pageleave:true,            // da el tiempo en la página
  disable_session_recording:true,
  disable_surveys:true,
  advanced_disable_feature_flags:true
 });
 const lang=()=>document.documentElement.lang==='en'?'en':'es';
 posthog.register({idioma:lang()});
 posthog.capture('$pageview');
 const stat=(e,p,salida)=>{try{posthog.capture(e,p||{},salida?{transport:'sendBeacon'}:undefined)}catch(_){}};

 // Hacia dónde lleva cada enlace de proyecto
 function destino(a){
  const h=a.hostname;
  if(h==='play.google.com')return 'google_play';
  if(h==='chromewebstore.google.com')return 'chrome_web_store';
  if(h==='github.com')return 'github';
  if(h===location.hostname)return 'pagina_propia';
  return 'web';
 }

 document.addEventListener('click',ev=>{
  const el=ev.target.closest('a,button');
  if(!el)return;
  // Botones de proyecto (tienda, jugar, abrir app, GitHub)
  const card=el.closest('article.project');
  if(card&&el.tagName==='A'){
   const nombre=(card.querySelector('h4')||{}).textContent||'?';
   stat('clic_proyecto',{proyecto:nombre.trim(),destino:destino(el),categoria:card.dataset.group,url:el.href},true);
   return;
  }
  // Páginas propias: el botón de la tienda o de jugar cuenta igual que en la portada
  const pagina=document.body.dataset;
  if(pagina.proyecto&&el.tagName==='A'&&el.matches('.play-badge,.btn-primary')){
   stat('clic_proyecto',{proyecto:pagina.proyecto,destino:destino(el),categoria:pagina.categoria,url:el.href,desde:'pagina_propia'},true);
   return;
  }
  if(el.dataset.filter){stat('filtro_proyectos',{filtro:el.dataset.filter});return}
  if(el.dataset.setLang){
   if(el.dataset.setLang!==lang())stat('idioma_cambiado',{idioma:el.dataset.setLang});
   posthog.register({idioma:el.dataset.setLang});
   return;
  }
  if(el.tagName==='A'&&el.protocol==='mailto:'){stat('clic_contacto',{canal:'email'},true);return}
  if(el.tagName==='A'&&el.closest('.hero')){stat('clic_hero',{boton:(el.getAttribute('href')||'').replace('#','')});return}
 },true);

 // Hasta dónde baja la gente: una vez por sección y visita
 if('IntersectionObserver' in window){
  const vistas=new Set();
  const io=new IntersectionObserver(es=>es.forEach(e=>{
   const id=e.target.id;
   if(e.isIntersecting&&!vistas.has(id)){vistas.add(id);stat('seccion_vista',{seccion:id});io.unobserve(e.target)}
  }),{rootMargin:'0px 0px -50% 0px'}); // cuenta cuando la sección llega a la mitad de la pantalla (algunas son más altas que la pantalla)
  ['servicios','proyectos','enfoque','contacto'].forEach(id=>{const s=document.getElementById(id);if(s)io.observe(s)});
 }
})();
