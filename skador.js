// ================= F1 27 Manager – Skador: varje krasch ger 6 % risk att föraren missar 2–8 race =================
// Gäller alla förare, i race, sprint och kval. Ditt stall använder reservföraren, annars den bästa lediga föraren.
// AI-stallen tar in en ledig förare. Den skadade får tillbaka sin plats när hen är frisk, även efter ett säsongsskifte.
const SKADA_P=.06, SKADA_MIN=2, SKADA_MAX=8;
const skadad = d => !!(d&&d.skada&&d.skada.kvar>0);
const skadaRulla = () => Math.random()<SKADA_P?ri(SKADA_MIN,SKADA_MAX):0;
const raceTxt = n => n===1?'1 race':n+' race';
const skadLediga = () => freeAgents().filter(d=>!skadad(d)&&!d.vikarie&&d.age>=18).sort((a,b)=>overall(b)-overall(a));

function skadaErsatt(d,t,inn,reserv){ // sätt in ersättaren på den skadades plats
  seatSwap(t.id,d.id,inn.id); inn.team=t.id; inn.reserveOf=null; if(reserv) S.reserve=null; inn.contract=Math.max(inn.contract||0,S.season);
  if(d.vikarie){ const o=S.drivers[d.vikarie.for]; inn.vikarie={for:d.vikarie.for,reserv}; if(o&&o.skada) o.skada.in=inn.id; d.vikarie=null; } else inn.vikarie={for:d.id,reserv};
}
function skadaStart(id,n,tyst){
  const d=D(id); if(!d||skadad(d)||!d.team) return null; const t=T(d.team), mitt=t.id===S.teamId, vik=!!d.vikarie, r=mitt?reserveOf():null; let inn=null, reserv=false;
  if(r&&!skadad(r)&&!r.sickOf){ inn=r; reserv=true; } else { const L=skadLediga(); inn=(mitt?L[0]:L[Math.min(L.length-1,Math.floor(Math.random()*Math.random()*3))])||makeRookie(); }
  const vikRes=vik&&d.vikarie.reserv; skadaErsatt(d,t,inn,reserv); d.team=null; d.lastTeam=t.id; d.sickOf=t.id; d.skada={kvar:n,tot:n,team:t.id,in:inn.id,vik,vikRes};
  if(!tyst) news(`🤕 ${d.name} är skadad efter kraschen och missar ${raceTxt(n)}. ${inn.name} ${reserv?'(reserv) ':''}kör för ${t.name}.`);
  if(mitt) (S.skadNytt=S.skadNytt||[]).push({id,n}); return inn;
}
function skadaSlut(d,tyst){ // frisk igen
  const s=d.skada; d.skada=null; d.sickOf=null; if(!s) return; const t=S.teams[s.team], inn=S.drivers[s.in];
  const tillReserv=x=>{ if(t&&t.id===S.teamId&&!S.reserve){ x.reserveOf=S.teamId; S.reserve=x.id; return true; } return false; };
  if(s.vik||!t){ const res=s.vikRes&&tillReserv(d); if(!tyst) news(`${d.name} är frisk igen${res?' och är åter reservförare':''}.`); return; }
  let i=inn?t.drivers.indexOf(inn.id):-1, ut=inn;
  if(i<0&&t.id!==S.teamId){ i=overall(D(t.drivers[0]))<=overall(D(t.drivers[1]))?0:1; ut=D(t.drivers[i]); if(overall(ut)>overall(d)) i=-1; }
  if(i<0){ if(inn) inn.vikarie=null; const res=tillReserv(d); if(!tyst) news(`${d.name} är frisk igen, men platsen hos ${t.name} är upptagen. ${res?'Blir reservförare.':'Letar nytt stall.'}`); return; }
  const v=ut.vikarie; t.drivers[i]=d.id; d.team=t.id; d.contract=Math.max(d.contract||0,S.season); ut.team=null; ut.vikarie=null; if(v&&v.reserv) tillReserv(ut); if(t.id===S.teamId) S._drv=t.drivers.slice();
  if(!tyst) news(s.avst?`${d.name} har avtjänat sin avstängning och är tillbaka i ${t.name}.`:`${d.name} är frisk och tillbaka i ${t.name} efter ${raceTxt(s.tot)}s frånvaro.`); if(t.id===S.teamId&&!tyst) toast(`${d.name} är tillbaka`);
}
const skadeLista = () => Object.values(S.drivers).filter(skadad).sort((a,b)=>a.skada.kvar-b.skada.kvar);

// ---------------------------------------------------------------- race: beskedet kommer när loppet är slut
finishRace=(function(orig){ return function(){ const r=orig(); if(RACE&&!RACE._skad){ RACE._skad=1; RACE.cars.forEach(c=>{ if(c.out!=='Krasch') return; const n=skadaRulla(); if(n){ c.skada=n; rlog(`🤕 ${D(c.id).name} är skadad efter kraschen och missar ${raceTxt(n)}.`); } }); } return r; }; })(finishRace);
closeWeekend=(function(orig){ return function(){
  const nya=RACE?RACE.cars.filter(c=>c.skada).map(c=>[c.id,c.skada]):[], forut=S&&S.drivers?skadeLista():[], r0=S.round, r=orig(); if(!S||S.round===r0) return r;
  forut.forEach(d=>{ if(skadad(d)&&--d.skada.kvar<=0) skadaSlut(d); }); nya.forEach(([id,n])=>skadaStart(id,n)); save(); render(); return r; }; })(closeWeekend);
drawRace=(function(orig){ return function(){ orig(); if(RACE&&RACE.done) document.querySelectorAll('#ctrl .rescard').forEach((el,i)=>{ const id=myTeam().drivers[i], c=RACE.cars.find(x=>x.id===id); if(c&&c.skada&&!el.querySelector('.sk-r')) el.querySelector('small')?.insertAdjacentHTML('afterend',`<small class="sk-r">Skadad, missar ${raceTxt(c.skada)}</small>`); }); }; })(drawRace);

// ---------------------------------------------------------------- mitt i helgen: ersättaren tar över direkt
function skadaHelg(ids){
  const w=S.weekend; let hant=false; if(!w) return; ids.forEach(id=>{ const n=skadaRulla(); if(!n||!D(id).team) return; const mitt=D(id).team===S.teamId, inn=skadaStart(id,n); if(!inn) return; hant=true; const kop=x=>x==null?x:JSON.parse(JSON.stringify(x));
    ['setup','alloc','usedSets','startTyre','sprOpt','risk'].forEach(k=>{ const o=w[k]; if(o&&!Array.isArray(o)&&o[id]!==undefined&&(k!=='setup'||!o[inn.id])) o[inn.id]=kop(o[id]); }); if(w.setup&&!w.setup[inn.id]) w.setup[inn.id]=mitt?kop(w.setup[id]):{conf:60};
    if(Array.isArray(w.grid)&&w.grid.includes(id)){ w.grid=w.grid.filter(x=>x!==id); w.grid.push(inn.id); } });   // inhopparen startar sist
  if(hant) save(); return hant; }
qApply=(function(orig){ return function(sim){ const w=S.weekend; if(w&&sim&&sim.events) w.qKr=[...new Set([...(w.qKr||[]),...sim.events.filter(e=>e.type==='crash').map(e=>e.id)])]; return orig(sim); }; })(qApply);
toRace=(function(orig){ return function(){ const w=S.weekend; if(w&&w.qKr&&!w.qKrKlar){ w.qKrKlar=1; try{ skadaHelg(w.qKr); if(typeof weekendFixDrivers==='function') weekendFixDrivers(); }catch(e){ console.warn('skada',e); } } return orig(); }; })(toRace);
toQuali=(function(orig){ return function(){ const w=S.weekend; if(w&&w.spKr&&w.sprintDone&&!w.spKrKlar){ w.spKrKlar=1; try{ skadaHelg(w.spKr); if(typeof weekendFixDrivers==='function') weekendFixDrivers(); }catch(e){ console.warn('skada',e); } } return orig(); }; })(toQuali);
sprintFinish=(function(orig){ return function(){ if(S.weekend&&SPRT) S.weekend.spKr=SPRT.cars.filter(c=>c.out==='Krasch').map(c=>c.id); return orig(); }; })(sprintFinish);

// ---------------------------------------------------------------- säsongsskiftet: platserna redas ut frisk, resten av frånvaron följer med
finishSeason=(function(orig){ return function(id){ const L=skadeLista().map(d=>[d.id,d.skada.kvar,d.skada.tot]); L.forEach(([x])=>skadaSlut(D(x),true)); const r=orig(id);
  L.forEach(([x,n,tot])=>{ const d=D(x); if(!d) return; if(d.team){ if(skadaStart(x,n,true)){ d.skada.tot=tot; news(`🤕 ${d.name} är fortfarande skadad och missar de första ${n===1?'racet':n+' racen'}.`); } } else if(!d.inAcademy&&!d.reserveOf&&d.lastTeam&&S.teams[d.lastTeam]){ d.sickOf=d.lastTeam; d.skada={kvar:n,tot,team:d.lastTeam,in:null,vik:true}; } }); if(L.length){ save(); render(); } return r; }; })(finishSeason);

// ---------------------------------------------------------------- besked till dig, med möjlighet att välja ersättare
function skadaVisa(){
  const q=S.skadNytt&&S.skadNytt[0]; if(!q) return; S.skadNytt.shift(); if(!S.skadNytt.length) delete S.skadNytt; const d=D(q.id); if(!skadad(d)||d.skada.team!==S.teamId){ save(); return; } const inn=D(d.skada.in), L=S.weekend||(inn.vikarie&&inn.vikarie.reserv)?[]:skadLediga().slice(0,3);
  uiModal({icon:icon('alert','#ff5a4f'),sub:'SKADA',title:`${d.name} missar ${raceTxt(q.n)}`,html:`<div class="sk-m">${helmetSVG(d,84)}<p>${surn(d.name)} skadades i kraschen och måste vila. ${inn.name} (betyg ${overall(inn)}) kör så länge.${inn.vikarie&&inn.vikarie.reserv?' Det är din reservförare.':' Du har ingen reservförare, så den bästa lediga föraren hoppar in.'} ${surn(d.name)} får tillbaka platsen automatiskt.</p></div>`,
    buttons:[{t:`Kör med ${surn(inn.name)}`,cls:'primary'},...L.map(x=>({t:`Välj ${x.name} (${overall(x)})`,fn:()=>skadaByt(d.id,x.id)}))]}); save();
}
function skadaByt(id,nyId){ const d=D(id), t=myTeam(), g=D(d.skada.in), n=D(nyId), i=t.drivers.indexOf(g.id); if(i<0||!n||n.team) return; t.drivers[i]=n.id; n.team=t.id; n.contract=Math.max(n.contract||0,S.season); n.vikarie={for:id,reserv:false}; g.team=null; g.vikarie=null; d.skada.in=n.id; S._drv=t.drivers.slice(); news(`${n.name} kör för ${t.name} medan ${d.name} är skadad.`); toast(`${n.name} hoppar in`); save(); render(); }
render=(function(orig){ return function(){ orig(); if(S&&S.skadNytt&&!S.press&&!S.fired&&!S.review) setTimeout(()=>{ if(S&&S.skadNytt&&!document.getElementById('uim')&&!document.getElementById('press')&&!document.getElementById('tidning')&&!document.getElementById('fabrik')&&!document.getElementById('ng')&&!RACE) skadaVisa(); },500); }; })(render);
// förarsidan: vilka är borta?
screens.drivers=(function(orig){ return function(){ const L=skadeLista(), byt=L.filter(d=>!d.team&&d.skada.team); byt.forEach(d=>d.team=d.skada.team); let h; try{ h=orig(); } finally{ byt.forEach(d=>d.team=null); } if(!L.length) return h;
  L.forEach(d=>{ h=h.replace(new RegExp(`<button[^>]*onclick="(sign|toReserve|toAcademy)\\('${d.id}'\\)"[^>]*>.*?</button>`,'g'),(m,f)=>f==='sign'?`<b class="sk-r">Skadad, ${raceTxt(d.skada.kvar)}</b>`:''); }); const b=`<section class="card sk-l"><h2>Skadade förare</h2><div>${L.map(d=>{ const t=T(d.skada.team), i=d.skada.in&&S.drivers[d.skada.in]; return `<div style="--tc:${t.color}">${helmetSVG(d,40)}<span><b>${d.name}</b><small>${t.name}${i&&!d.skada.vik?` · ${surn(i.name)} vikarierar`:''}</small></span><em>${raceTxt(d.skada.kvar)} kvar</em></div>`; }).join('')}</div></section>`; const k=h.indexOf('<div class="mktgrid"'); return k>0?h.slice(0,k)+b+h.slice(k):b+h; }; })(screens.drivers);
// skadade förare kan inte värvas eller flyttas
[['sign',f=>sign=f,()=>sign],['toReserve',f=>toReserve=f,()=>toReserve],['toAcademy',f=>toAcademy=f,()=>toAcademy],['ngOpen',f=>ngOpen=f,()=>ngOpen]].forEach(([n,satt,las])=>{ const o=las(); satt(function(id){ const d=S.drivers[id]; if(skadad(d)) return toast(`${d.name} är skadad och kan inte förhandla nu.`); return o.apply(this,arguments); }); });
