'use strict';
(()=>{
 const $10=id=>document.getElementById(id);
 for(const id of ['game','arena']){
  const main=$10(id),bar=main.querySelector('.moneybar>div:first-child'),amount=bar.querySelector('strong');let coin=document.createElement('img');coin.className='coin10';coin.src='assets/coin10.webp';coin.alt='';coin.setAttribute('aria-hidden','true');bar.insertBefore(coin,amount);bar.setAttribute('role','status');bar.setAttribute('aria-label','Нийт үлдэгдэл');amount.setAttribute('aria-live','polite');let last=amount.textContent;
  new MutationObserver(()=>{if(last===amount.textContent)return;last=amount.textContent;amount.classList.remove('v10-balance-pop');void amount.offsetWidth;amount.classList.add('v10-balance-pop');}).observe(amount,{childList:true,characterData:true,subtree:true});
  let em=document.createElement('div');em.className='v10-emotion';em.setAttribute('aria-hidden','true');main.append(em);
 }
 const next=$10('next');function nextLabel(){let label=next.textContent.trim();next.dataset.final=String(label==='Тоглолт дуусгах');next.setAttribute('aria-label',label);next.title=label;};new MutationObserver(nextLabel).observe(next,{childList:true,characterData:true,subtree:true});nextLabel();
})();
