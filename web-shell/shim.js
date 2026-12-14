// Stand-in for the VS Code webview API on a plain web page: state lives in localStorage.
(()=>{const KEY='agent-wars-state';let first=true;
 const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'null')}catch{return null}};
 const keep=s=>{try{localStorage.setItem(KEY,JSON.stringify(s))}catch{}};
 // In VS Code only the extension host can post to the game; here accept only messages this page posts to itself.
 window.addEventListener('message',e=>{if(e.source!==window||!e.data||typeof e.data!=='object')e.stopImmediatePropagation()});
 window.acquireVsCodeApi=()=>({getState:load,setState:keep,postMessage(m){
  // restore the saved match once, on the first focus; later the page's own memory is the latest (and other tabs may have written since)
  if(m?.type==='focus'){const state=first?load():null;first=false;setTimeout(()=>window.postMessage({type:'restore',state},location.origin==='null'?'*':location.origin))}
  if(m?.type==='save')keep(m.state);
  if(m?.type==='copy'&&/^[A-Z0-9]{6}$/.test(String(m.code)))navigator.clipboard?.writeText(m.code).catch(()=>{});
 }});
})();
