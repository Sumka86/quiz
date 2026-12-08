'use strict';
(()=>{
 const $=id=>document.getElementById(id);
 for(const [id,actions,confirm] of [['game','actions','confirm'],['arena','arenaControls','arenaConfirm']]){
  const main=$(id),controls=document.createElement('div');controls.className='studio-top-controls';
  for(const [cls,label,text,fn] of [['studio-exit','Нүүр рүү буцах','‹ Гарах',()=>goHome()],['studio-light','Гэрлийн эффект','✦',()=>{document.body.classList.toggle('studio-no-lights');controls.querySelector('.studio-light').setAttribute('aria-pressed',String(!document.body.classList.contains('studio-no-lights')))}],['studio-audio','Дууны эффект','♫',()=>{$('showSound').click();sync()}]]){
   const b=document.createElement('button');b.type='button';b.className=cls;b.textContent=text;b.setAttribute('aria-label',label);b.onclick=fn;controls.append(b);
  }
  function sync(){const on=$('showSound').getAttribute('aria-pressed')==='true',b=controls.querySelector('.studio-audio');b.textContent=on?'♫':'×';b.setAttribute('aria-pressed',String(on));}
  sync();$('showSound').addEventListener('click',()=>setTimeout(sync,0));main.append(controls);
  const help=document.createElement('button');help.type='button';help.className='studio-help-toggle';help.textContent='✦ Тусламж';help.setAttribute('aria-expanded','false');help.onclick=()=>{const open=$(actions).classList.toggle('studio-help-open');help.setAttribute('aria-expanded',String(open))};$(actions).append(help);
  new MutationObserver(()=>{if($(actions).hidden){$(actions).classList.remove('studio-help-open');help.setAttribute('aria-expanded','false')}}).observe($(actions),{attributes:true,attributeFilter:['hidden']});
  main.addEventListener('click',e=>{if(!e.target.closest('.studio-help-toggle,.helpDeck')&&$(actions).classList.contains('studio-help-open')){$(actions).classList.remove('studio-help-open');help.setAttribute('aria-expanded','false')}});
 }
 // Audio is original Web Audio; studio lighting is deliberately slow and user-switchable.
})();
