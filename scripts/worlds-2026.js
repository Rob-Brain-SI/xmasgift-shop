/* Xmasgift.shop — Gift Time family filter (Elevated Kitschmas 2026) */
(function(){'use strict';
var bar=document.querySelector('[data-family-filter]'); if(!bar) return;
function apply(f){
  document.querySelectorAll('[data-family-filter]').forEach(function(b){b.setAttribute('aria-pressed',b.getAttribute('data-family-filter')===f?'true':'false');});
  document.querySelectorAll('[data-tier]').forEach(function(sec){var shown=0;
    sec.querySelectorAll('.kx-card[data-family]').forEach(function(c){var ok=f==='all'||(' '+c.getAttribute('data-family')+' ').indexOf(' '+f+' ')>=0;c.hidden=!ok;if(ok)shown++;});
    var e=sec.querySelector('.kx-tier-empty'); if(e) e.hidden=shown>0;});
}
document.addEventListener('click',function(e){var b=e.target.closest&&e.target.closest('[data-family-filter]');if(b)apply(b.getAttribute('data-family-filter'));});
})();
