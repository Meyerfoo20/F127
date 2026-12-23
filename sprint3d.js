// ================= F1 27 Manager – sprinthelgen live i 3D =================
// Sprintkvalet och sprintloppet körs på samma motorer som kvalet och racet. Under tiden byts pass, startfält, väder och varvantal ut (S.weekend._sp),
// och allt läggs tillbaka efteråt. Laddas spelet om mitt i sprintloppet återställs helgen till läget före start.
const SP={dur:[12,10,8],dur0:[...QDUR],namn0:[...QNAMES],start:0,tr:null};
const spLage=()=>S&&S.weekend&&S.weekend._sp?S.weekend._sp.typ:null, spRace=()=>spLage()==='race', spKval=()=>spLage()==='kval';
const spVarv=t=>Math.max(15,Math.round((t.fullLaps||t.laps)/3));
// banan har färre varv medan sprintloppet körs
track=(function(orig){ return function(){ const t=orig(); if(!t||!spRace()) return t; if(!SP.tr||SP.tr.id!==t.id) SP.tr={...t,laps:spVarv(t),fullLaps:t.laps}; return SP.tr; }; })(track);
// ---------------------------------------------------------------- väder: sprintkvalet och sprintloppet har egna prognoser
getFC=(function(orig){ return function(){ const f=orig(); if(f&&!f.sr&&!spLage()&&S.weekend&&S.weekend.sprint){ const g=genForecast(), L=g.race.length-1, n=spVarv(track()), race=Array.from({length:n+1},(_,i)=>{ const x=i*L/n, k=Math.min(L-1,Math.floor(x)); return r3mix(g.race[k],g.race[k+1],x-k); });
  const segs=[]; for(let s=0;s<6;s++){ const a=Math.floor(s*n/6), b=Math.floor((s+1)*n/6); let m=0; for(let l=a;l<=b;l++) m=Math.max(m,race[l]); segs.push({from:a+1,to:b,prob:Math.round(clamp(m*115+(m>.05?rnd(-8,10):rnd(0,6)),0,98))}); }
  f.sq={...g.q,n:'Sprintkval'}; f.sr={race,segs,raceS:{...g.raceS,n:'Sprint'}}; save(); } return f; }; })(getFC);
function spSynk(){ // passens längd och namn följer läget, och ett avbrutet sprintlopp återställs
  const k=spKval(); QDUR.forEach((_,i)=>QDUR[i]=k?SP.dur[i]:SP.dur0[i]); QNAMES.forEach((_,i)=>QNAMES[i]=k?'S'+SP.namn0[i]:SP.namn0[i]); if(spRace()&&!RACE&&!SP.start) spUt(); }
const spKop=x=>x==null?null:JSON.parse(JSON.stringify(x));
function spIn(typ){
  const w=S.weekend, f=getFC(); if(w._sp) return; w._sp={typ,spara:{quali:w.quali||null,grid:w.grid||null,qplan:w.qplan||null,plan:w.plan||null,aiPlan:w.aiPlan||null,weather:{...w.weather},q:f.q,race:f.race,segs:f.segs,raceS:f.raceS}};
  if(typ==='kval'){ w.stage='quali'; w.quali={session:0,times:{},out:[]}; w.grid=null; w.qplan=null; f.q=f.sq; w.weather={rain:f.sq.rain,trend:0}; }
  else { w.stage='race'; w.grid=w.sGrid.filter(id=>D(id)&&D(id).team); Object.values(S.drivers).forEach(d=>{ if(d.team&&!w.grid.includes(d.id)) w.grid.push(d.id); }); w.quali={session:3,times:spKop((w.sq||{}).res)||{},out:[]}; w.aiPlan={}; f.race=f.sr.race; f.segs=f.sr.segs; f.raceS=f.sr.raceS; w.weather={rain:f.race[0],trend:(f.race[Math.min(3,f.race.length-1)]-f.race[0])/3};
    w.plan={}; myTeam().drivers.forEach(id=>{ const o=spVal(id); w.plan[id]={start:o.tyre,stops:[]}; tyreMemory[id]=o.tyre; }); }
  spSynk();
}
function spUt(){ const w=S&&S.weekend; if(!w||!w._sp) return; const p=w._sp.spara, f=S.fc, typ=w._sp.typ; delete w._sp; ['quali','grid','qplan','plan','aiPlan'].forEach(k=>{ if(p[k]==null) delete w[k]; else w[k]=p[k]; }); if(!('quali' in w)) w.quali=null; if(!('grid' in w)) w.grid=null; w.weather=p.weather; if(f){ f.q=p.q; f.race=p.race; f.segs=p.segs; f.raceS=p.raceS; } w.stage=typ==='kval'?'squali':'sprint'; myTeam().drivers.forEach(id=>delete tyreMemory[id]); spSynk(); }
render=(function(orig){ return function(){ try{ if(S) spSynk(); }catch(e){ console.warn('sprint',e); } return orig(); }; })(render);
const spTitel=()=>spLage()?'Sprint':'Grand Prix';

// ---------------------------------------------------------------- sprintkvalet
sqRun=function(){ spIn('kval'); save(); render(); };
qApply=(function(orig){ return function(sim){
  if(!spKval()) return orig(sim); const w=S.weekend, kr=w.qKr, s=sim.session, r=orig(sim); w.spKv=[...new Set([...(w.spKv||[]),...sim.events.filter(e=>e.type==='crash').map(e=>e.id)])]; if(kr) w.qKr=kr; else delete w.qKr;
  if(s>=2&&w.grid){ const g=w.grid.slice(), p=D(g[0]); p.poles=Math.max(0,p.poles-1); w.sq={res:spKop(w.quali.times)||{},grid:g}; w.sGrid=g; spUt(); news(`${p.name} tog sprintpole i ${track().country}.`); save(); } return r; }; })(qApply);
squaliScreen=function(){
  const w=S.weekend, tm=myTeam(), f=getFC();
  if(!w.sq) return `<div class="spr-pre"><section class="card spr-hero"><small>SPRINTKVAL</small><h2>SQ1, SQ2 och SQ3</h2><p>Tre korta pass på ${SP.dur.join(', ')} minuter, live i 3D. De sämsta åker ut efter SQ1 och SQ2, och resultatet blir startgriden för sprinten. Däcken du använder dras från helgens set.</p>
    <p class="sp-v">${wxIcon(f.sq.prob)} Regnrisk ${f.sq.prob}%, ${f.sq.temp}°, bana ${f.sq.track}°</p>
    <div class="mygrid">${tm.drivers.map(id=>`<div>${helmetSVG(D(id),48)}<span>${surn(D(id).name)}</span><b>${Math.round(setupConf(id))}% setup</b></div>`).join('')}</div>
    <button class="primary big glow" onclick="sqRun()">Till sprintkvalet</button></section></div>`;
  const g=w.sq.grid, sist=id=>{ const r=(w.sq.res[id]||[]).slice(); return {t:r[r.length-1]??999}; }, best=sist(g[0]).t;
  return `<div class="spr-res"><section class="card"><h2>Resultat sprintkval</h2><div class="sq-tbl">${g.map((id,i)=>{ const d=D(id), q=sist(id), ok=q.t<900; return `<div class="sq-r ${d.team===S.teamId?'me':''} ${i===10||i===QCUT[0]?'cut':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,30)}<span>${d.name}</span><em>SQ${i<10?3:i<QCUT[0]?2:1}</em><code>${ok?fmt(q.t):'Ingen tid'}</code><small>${i===0?'POLE':ok&&i<10?'+'+(q.t-best).toFixed(3):''}</small></div>`; }).join('')}</div></section>
    <section class="card spr-side"><small>SPRINTPOLE</small>${helmetSVG(D(g[0]),110)}<h3>${D(g[0]).name}</h3>
      <div class="mygrid">${tm.drivers.map(id=>`<div>${helmetSVG(D(id),36)}<span>${surn(D(id).name)}</span><b>P${g.indexOf(id)+1}</b></div>`).join('')}</div>
      <button class="primary big glow wide" onclick="S.weekend.stage='sprint';S.weekend.spr=null;save();render()">Till sprinten</button></section></div>`;
};

// ---------------------------------------------------------------- sprintloppet
const spDack=()=>{ const r=getFC().sr.race[0]; return r>.6?'W':r>.2?'I':'M'; };
function spVal(id){ const o=(S.weekend.sprOpt||{})[id]||{}; return {tyre:o.vald&&o.tyre||spDack(),mode:o.mode??1}; }
sprintSetup=function(id,k,v){ const w=S.weekend; w.sprOpt=w.sprOpt||{}; const o=w.sprOpt[id]={...spVal(id),...(w.sprOpt[id]||{})}; if(!o.vald) o.tyre=spDack(); o[k]=v; if(k==='tyre') o.vald=1; save(); render(); };
sprintStart=function(direkt){ if(RACE||spLage()) return; const w=S.weekend, val=Object.fromEntries(myTeam().drivers.map(id=>[id,spVal(id)])); SP.start=1; try{ spIn('race'); startRace(); } finally{ SP.start=0; } if(!RACE){ spUt(); return render(); }
  RACE.sprint=1; RACE.cars.forEach(c=>{ c.used=['S','M','H'].includes(c.tyre)?['S','M','H']:[...c.used]; if(val[c.id]) c.mode=val[c.id].mode; }); if(direkt===true){ simToEnd(); if(RACE&&RACE.done) spKlar(); } };
aiStartTyre=(function(orig){ return function(i){ if(!spRace()) return orig(i); const w=S.weekend, r=w.weather.rain, t=r>.6?'W':r>.2?'I':Math.random()<(i>9?.45:.22)?'S':'M'; (w.aiPlan=w.aiPlan||{})[w.grid[i]]={start:t,stops:[]}; return t; }; })(aiStartTyre);
// ingen stannar frivilligt i en sprint: bara vid väderbyte, skada eller helt slut däck
stratAI=(function(orig){ return function(c,idx,run){ const f=c.pitNext, r=orig(c,idx,run); if(RACE&&RACE.sprint&&c.pitNext&&!f){ const a=COMPOUNDS[c.tyre].dry, b=COMPOUNDS[c.pitNext]&&COMPOUNDS[c.pitNext].dry; if(a&&b&&!(c.dmg>1)&&c.wear<90) c.pitNext=null; } return r; }; })(stratAI);
aiDecide=(function(orig){ return function(c,idx,run){ const f=c.pitNext, r=orig(c,idx,run); if(RACE&&RACE.sprint&&c.pitNext&&!f){ const a=COMPOUNDS[c.tyre].dry, b=COMPOUNDS[c.pitNext]&&COMPOUNDS[c.pitNext].dry; if(a&&b&&!(c.dmg>1)&&c.wear<92) c.pitNext=null; } return r; }; })(aiDecide);
finishRace=(function(orig){ return function(){
  if(!spRace()||!RACE) return orig(); const w=S.weekend, sp=w.sprint; w.sprint=false; RACE._skad=1; try{ orig(); } finally{ w.sprint=sp; }
  RACE.pts={}; RACE.result.slice(0,Math.min(8,RACE.finishers)).forEach((id,i)=>RACE.pts[id]=SPRINT_POINTS[i]); RACE.log=RACE.log.map(x=>x.replace(/vinner [^<]*GP!/,'vinner sprinten!')); }; })(finishRace);
if(typeof fxInterviews==='function') fxInterviews=(function(orig){ return function(){ if(RACE&&RACE.sprint) return; return orig.apply(this,arguments); }; })(fxInterviews);
function spKlar(){ // resultatet förs över till helgen, som sedan fortsätter med Grand Prix-kvalet
  const R=RACE; if(!R) return; (R.ev||[]).forEach(e=>{ e._ut=null; }); if(RI.on) riStada(); if(R3.on) r3Stop(); l3Bort(); REPLAY=null; TV.rep=null; clearInterval(TIMER); TIMER=null; document.querySelectorAll('#scban,.tv-lights').forEach(e=>e.remove());
  const ut=R.result.map((id,i)=>{ const c=R.cars.find(x=>x.id===id); return {id,t:i,out:i<R.finishers?false:(c.out||'DNF'),tyre:c.tyre,grid:c.gridPos}; }), w=S.weekend, kv=w.spKv||[]; RACE=null; H24.follow=null; spUt(); SPRT={lap:1,laps:1,cars:ut,log:[]}; try{ sprintFinish(); } finally{ clearInterval(SPRT&&SPRT.tm); SPRT=null; } w.spKr=[...new Set([...(w.spKr||[]),...kv])]; delete w.spKv; save(); render(); window.scrollTo(0,0); }
closeWeekend=(function(orig){ return function(){ if(RACE&&RACE.sprint){ if(RACE.done) spKlar(); return; } return orig.apply(this,arguments); }; })(closeWeekend);
sprintScreen=(function(orig){ return function(){
  const w=S.weekend; if(w.sprintRes) return orig(); const tm=myTeam(), f=getFC(), t=track(), n=spVarv(t); allocInit();
  return `<div class="spr-pre"><section class="card spr-hero"><small>SPRINT, ${n} VARV</small><h2>Välj däck och körstil</h2><p>Hela sprinten körs live i 3D, utan krav på depåstopp. Soft är snabbast i början men slits ut. Poäng till topp 8: 8-7-6-5-4-3-2-1.</p>
    <div class="sp-fc"><span>${wxIcon(f.sr.raceS.prob)} ${f.sr.raceS.temp}°, bana ${f.sr.raceS.track}°</span><div>${f.sr.segs.map(s=>`<i style="--h:${Math.max(4,s.prob)}%" title="Varv ${s.from} till ${s.to}: ${s.prob}% regnrisk"><b>${s.prob}</b></i>`).join('')}</div><small>Regnrisk i procent, varv 1 till ${n}</small></div>
    <div class="spr-opts">${tm.drivers.map(id=>{ const o=spVal(id), a=w.alloc[id]||{}, u=w.usedSets[id]||{}; return `<div class="spr-o">${helmetSVG(D(id),56)}<div><b>${D(id).name}</b><small>Startar P${w.sGrid.indexOf(id)+1}</small>
      <div class="seg">${Object.keys(COMPOUNDS).map(k=>{ const q=(a[k]||0)+(u[k]||[]).length; return `<button class="${o.tyre===k?'on':''}" ${q?'':'disabled'} title="${COMPOUNDS[k].n}: ${a[k]||0} nya och ${(u[k]||[]).length} begagnade set" onclick="sprintSetup('${id}','tyre','${k}')"><i class="tyre" style="--cc:${COMPOUNDS[k].c}">${k}</i></button>`; }).join('')}</div>
      <div class="seg">${[[0,'Pusha'],[1,'Normal'],[2,'Spara']].map(([m,nn])=>`<button class="${o.mode===m?'on':''}" onclick="sprintSetup('${id}','mode',${m})">${nn}</button>`).join('')}</div></div></div>`; }).join('')}</div>
    <div class="sp-kn"><button class="primary big glow" onclick="sprintStart()">Starta sprinten</button><button class="big" onclick="sprintStart(true)">Simulera direkt</button></div></section></div>`; }; })(sprintScreen);
// rubrikens steg visar rätt del av helgen medan sprinten lånar kval- och raceskärmen
weekendScreen=(function(orig){ return function(){ const l=spLage(); let h=orig(); if(l) h=h.replace(/<div class="steps">[\s\S]*?<\/div>/,()=>`<div class="steps">${['Träning','Sprintkval','Sprint','Kval','Race'].map((n,i)=>{ const c=l==='kval'?1:2; return `<span class="${i===c?'on':c>i?'done':''}">${i+1}. ${n}</span>`; }).join('')}</div>`); return h; }; })(weekendScreen);
if(typeof riInst==='function') riInst=(function(orig){ return function(){ const v=orig(); return spRace()&&v==='hel'?'kort':v; }; })(riInst);
