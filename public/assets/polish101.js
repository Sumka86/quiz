'use strict';
(()=>{
 const svg=(path)=>`<svg aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round">${path}</svg>`;
 const art={hint:svg('<path d="M8.5 15.8a6 6 0 1 1 7 0l-.8 2.1H9.3zM10 21h4M2 8h2m16 0h2M12 1v2"/>'),time:svg('<circle cx="11" cy="13" r="8"/><path d="M8 2h6m-3 7v4l-3 2"/>'),swap:svg('<path d="M3 7h17l-4-4m4 4-4 4M21 17H4l4-4m-4 4 4 4"/>'),retry:svg('<path d="M3 10a9 9 0 1 1 3 8M3 3v7h7"/>'),undo:svg('<path d="M9 5 3 11l6 6M3 11h11a6 6 0 0 1 6 6v2"/>'),confirm:svg('<path d="m5 12 4 4L19 6"/>')};
 for(const [ids,key] of [[['hint','arenaClue'],'hint'],[['extraTime','arenaExtraTime'],'time'],[['swap'],'swap'],[['retryPreview'],'retry']])for(const id of ids){const b=document.getElementById(id),n=b?.querySelector(key==='swap'||key==='retry'?'.helpIcon':'.helpName');if(n)n.innerHTML=art[key]+(key==='time'?'<span>+5</span>':'');}
 for(const id of ['undo','arenaUndo'])document.getElementById(id).innerHTML=art.undo;
 for(const id of ['confirm','arenaConfirm'])document.getElementById(id).innerHTML=art.confirm;

})();
