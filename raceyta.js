// ================= F1 27 Manager – racevyn i alla fönsterstorlekar =================
// Under en viss storlek krymper hela racevyn jämnt, så att torn, knappar och förarkort aldrig hamnar på varandra.
// 3D-bilden räknas fortfarande i skärmens egna punkter och blir alltså inte tyngre av det.
let YZ=1;
const ytaZ=()=>YZ;
function ytaMat(){ const h=document.querySelector('.h24'); if(!h||!h.parentElement){ YZ=1; return; } const p=h.parentElement, W=p.clientWidth, H=p.clientHeight; if(!W||!H) return; const stor=h.classList.contains('l3stor'), kv=h.classList.contains('h24q'), z=clamp(Math.min(W/(kv?1400:1300),H/(stor?540:kv?640:600)),.5,1), v=z>.985?1:Math.round(z*100)/100;
  const s=v===1?'':String(v); if(h.style.zoom!==s){ h.style.zoom=s; L3.yT=0; L3.w=0; } YZ=v; }
addEventListener('resize',ytaMat); setInterval(ytaMat,350);
[['raceScreen',()=>raceScreen,f=>raceScreen=f],['render',()=>render,f=>render=f]].forEach(([n,g,s])=>{ const o=g(); s(function(){ const r=o.apply(this,arguments); if(n==='render') ytaMat(); else queueMicrotask(ytaMat); return r; }); });
l3Stor=(function(orig){ return function(){ const r=orig.apply(this,arguments); ytaMat(); return r; }; })(l3Stor);
// mått från skärmen räknas om till racevyns egna
h24Area=(function(orig){ return function(W,H){ if(YZ===1) return orig(W,H); const a=orig(W*YZ,H*YZ); return a.map(v=>Math.round(v/YZ)); }; })(h24Area);
r3Size=(function(orig){ return function(w,h){ return orig(w*YZ,h*YZ); }; })(r3Size);
