// ================= F1 27 Manager – däcktilldelning per helg =================
// Efter träningen har varje förare kvar: 6 Soft, 3 Medium, 2 Hard (nya set) + regndäck.
// Kvalet slukar nya Soft. Använda set blir "begagnade" med slitage och kan användas i racet.
const ALLOC = {S:6, M:3, H:2, I:4, W:3};
function allocInit(){
  const w=S.weekend; if(!w) return; w.alloc=w.alloc||{}; w.usedSets=w.usedSets||{};
  Object.values(S.drivers).filter(d=>d.team).forEach(d=>{ if(!w.alloc[d.id]) w.alloc[d.id]={...ALLOC}; if(!w.usedSets[d.id]) w.usedSets[d.id]={S:[],M:[],H:[],I:[],W:[]}; });
}
const setWearRun = c => Math.round(COMPOUNDS[c].wear*track().wear*0.85*3.2);   // ett kvalförsök ≈ utvarv + varv + invarv
// kval: tar ett nytt eller begagnat set och returnerar typen som körs
function qUseSet(id, key){
  allocInit(); const a=S.weekend.alloc[id], u=S.weekend.usedSets[id]; const c=(QTYRE[key]||{c:'S'}).c;
  if(key==='Su' && u.S.length){ u.S.sort((x,y)=>x-y); u.S[0]+=setWearRun('S'); return 'Su'; }
  if(a[c]>0){ a[c]--; u[c].push(setWearRun(c)); return key==='Su'?'Sn':key; }
  if(u[c].length){ u[c].sort((x,y)=>x-y); u[c][0]+=setWearRun(c); return c==='S'?'Su':c; }
  return key;
}
// race: tar ett set av vald typ – nytt om det finns, annars minst slitna begagnade
function takeSet(id, c){
  allocInit(); const a=S.weekend.alloc[id], u=S.weekend.usedSets[id]; if(!a) return 0;
  if(a[c]>0){ a[c]--; return 0; }
  if(u[c] && u[c].length){ u[c].sort((x,y)=>x-y); return u[c].shift(); }
  return 45;                                                        // inga set kvar – gammalt slitet set
}
function setsTxt(id){ allocInit(); const a=S.weekend.alloc[id], u=S.weekend.usedSets[id];
  return ['S','M','H'].map(c=>`<span class="setc"><i class="tyre sm" style="--cc:${COMPOUNDS[c].c}">${c}</i><b>${a[c]}</b>${u[c].length?`<em>+${u[c].length} beg.</em>`:''}</span>`).join(''); }

openWeekend = (function(orig){ return function(){ orig(); allocInit(); save(); }; })(openWeekend);
// startdäcket tas också ur tilldelningen
startRace = (function(orig){ return function(){ orig(); if(!RACE) return; allocInit(); RACE.cars.forEach(c=>{ c.wear=takeSet(c.id,c.tyre); }); }; })(startRace);

// planeraren: visa set och varna om planen kräver fler nya set än som finns
const _planWarnAlloc = planWarnings;
planWarnings = function(p){
  const w=_planWarnAlloc(p); const id=Object.keys(S.weekend.plan||{}).find(k=>S.weekend.plan[k]===p); if(!id) return w;
  allocInit(); const a=S.weekend.alloc[id], u=S.weekend.usedSets[id]; const need={};
  planStints(p).forEach(s=>need[s.c]=(need[s.c]||0)+1);
  Object.entries(need).forEach(([c,n])=>{ if(!COMPOUNDS[c].dry) return; const fresh=a[c], used=u[c].length;
    if(n>fresh) w.push(n>fresh+used?`Inga ${COMPOUNDS[c].n}-set kvar för alla stinter – ett utslitet set (45 %) används`:`Bara ${fresh} nya ${COMPOUNDS[c].n} kvar – ${n-fresh} stint får ett begagnat set (${u[c].slice().sort((x,y)=>x-y).slice(0,n-fresh).map(v=>v+' %').join(', ')})`); });
  return w;
};
plannerCard = (function(orig){ return function(id){ return orig(id).replace('<div class="pl-life">',`<div class="pl-sets">Däck kvar: ${setsTxt(id)}</div><div class="pl-life">`); }; })(plannerCard);
// AI-planer: undvik att planera däcktyper som saknas
// pitväggen + väderrutor: visa antal set på knapparna
drawRace = (function(orig){ return function(){
  orig(); if(!RACE||!S.weekend.alloc) return;
  const ids=myTeam().drivers; document.querySelectorAll('#ctrl .pw').forEach((el,i)=>{ const id=ids[i]; const a=S.weekend.alloc[id], u=S.weekend.usedSets[id]; if(!a) return;
    el.querySelectorAll('.pitrow button').forEach(b=>{ const sup=b.querySelector('.setn'), k=(b.textContent||'').trim()[0]; if(!a[k]&&a[k]!==0) return; const n=a[k], used=(u[k]||[]).length;
      const sh=`<sup class="setn ${n?'':used?'u':'x'}">${n?n:used?'B':'0'}</sup>`; if(!sup||sup._h!==sh){ sup&&sup.remove(); b.insertAdjacentHTML('beforeend',sh); b.lastElementChild._h=sh; } b.title=`${COMPOUNDS[k].n}: ${n} nya${used?`, ${used} begagnade`:''}`; }); });
}; })(drawRace);
qualiScreen = (function(orig){ return function(){ allocInit(); return orig(); }; })(qualiScreen);
