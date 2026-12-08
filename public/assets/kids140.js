'use strict';
(()=>{
 const $=id=>document.getElementById(id),game=$('game'),journey=$('journey');
 const exit=document.createElement('button');exit.type='button';exit.className='kidExit kidOnly';exit.textContent='‹';exit.setAttribute('aria-label','Нүүр рүү буцах');exit.onclick=()=>goHome();game.querySelector('.gamehead').append(exit);
 $('journeyBack').setAttribute('aria-label','Нүүр рүү буцах');
 $('kidFirst').onclick=()=>{if(mode==='kids')Journey.choose(1)};
 const panel=document.createElement('section');panel.className='kidAwardPanel';panel.hidden=true;panel.setAttribute('aria-label','Миний одод');
 const icon=document.createElement('strong');icon.textContent='⭐';const heading=document.createElement('strong');const note=document.createElement('p');note.textContent='Үе давж од цуглуулаарай. Өөрийн амжилтаа ахиулж болно!';const close=document.createElement('button');close.type='button';close.textContent='Буцах';close.onclick=()=>{panel.hidden=true;$('kidPrizes').focus()};panel.append(icon,heading,note,close);journey.append(panel);
 $('kidPrizes').onclick=()=>{if(mode!=='kids')return;const match=$('journeyStats').textContent.match(/(\d+)\/300 од/);heading.textContent=`${match?.[1]||0} / 300 од`;panel.hidden=false;close.focus()};
 const originalShow=show;show=function(id){originalShow(id);panel.hidden=true;const kids=mode==='kids'&&id==='game';exit.hidden=!kids;};
 // Existing timer, sound preference, and question bank stay in the original engine.
 // Gentle original tones, no audience samples, no negative audio.
 let ctx;function chime(ok){try{if($('showSound')?.getAttribute('aria-pressed')==='false')return;const AC=window.AudioContext||window.webkitAudioContext;if(!AC)return;ctx=ctx||new AC();if(ctx.state==='suspended')ctx.resume().catch(()=>{});const t=ctx.currentTime;for(const [i,f] of (ok?[523,659,784]:[392,494]).entries()){let osc=ctx.createOscillator(),g=ctx.createGain();osc.type='sine';osc.frequency.value=f;g.gain.setValueAtTime(.001,t+i*.075);g.gain.linearRampToValueAtTime(.035,t+i*.075+.015);g.gain.exponentialRampToValueAtTime(.001,t+i*.075+.2);osc.connect(g);g.connect(ctx.destination);osc.start(t+i*.075);osc.stop(t+i*.075+.21)}}catch{}}
 const answer=kidAnswer;kidAnswer=function(i,timeout=false){const before=answered;answer(i,timeout);if(answered!==before&&mode==='kids'){const ok=i>=0&&current?.options[i]===current.c;chime(ok);if(!matchMedia('(prefers-reduced-motion: reduce)').matches){const m=game.querySelector('.kidMascot img');if(m?.animate)m.animate([{transform:'scale(1)'},{transform:'scale(1.1) rotate(4deg)'},{transform:'scale(1)'}],{duration:ok?450:300,easing:'ease-out'});}}};
 // No changes to the adult wallet; child mode never exposes paid actions.
})();
