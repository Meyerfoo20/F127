// ================= F1 27 Manager – väderprognos & depåstrategi =================

// ---------- VÄDER ----------
const TRACK_TEMP = {australia:22,china:20,japan:21,bahrain:29,saudi:28,miami:30,canada:22,monaco:23,spain:26,austria:24,britain:19,belgium:18,hungary:30,netherlands:19,italy:27,madrid:29,azerbaijan:25,singapore:31,usa:27,mexico:21,brazil:24,lasvegas:14,qatar:30,abudhabi:28};
function genForecast(){
  const tr=track(), L=tr.laps;
  const race=new Array(L+1).fill(0); let fp=0, q=0;
  const wetWeekend = Math.random() < Math.min(0.85, tr.rain*1.5);
  let story='Torrt hela helgen';
  if(wetWeekend){
    const sc = pick(['fp','quali','start','mid','mid','late','dry-out']);
    const blob=(s,dur,peak)=>{ for(let l=0;l<=L;l++){ const up=clamp((l-s)/4,0,1), down=clamp((s+dur-l)/6,0,1); race[l]=Math.max(race[l],peak*Math.min(up,down)); } };
    if(sc==='fp'){ fp=rnd(0.3,0.75); story='Regn under träningen, torrt kval och race'; }
    if(sc==='quali'){ q=rnd(0.25,0.7); fp=rnd(0,0.3); story='Regn väntas under kvalet'; }
    if(sc==='start'||sc==='dry-out'){ const p=rnd(0.3,0.75); for(let l=0;l<=L;l++) race[l]=Math.max(0,p*(1-l/(L*rnd(0.25,0.55)))); q=rnd(0,0.4); story='Blöt start – banan torkar upp under racet'; }
    if(sc==='mid'){ const s=ri(Math.round(L*0.25),Math.round(L*0.6)); blob(s,ri(8,Math.round(L*0.35)),rnd(0.25,0.85)); story=`Regnskur väntas mitt i racet (runt varv ${s})`; }
    if(sc==='late'){ const s=ri(Math.round(L*0.65),L-6); blob(s,L,rnd(0.25,0.8)); story=`Regn väntas mot slutet (från cirka varv ${s})`; }
  }
  // prognosen är inte perfekt: förskjutning och osäkerhet
  const shift=ri(-4,4), amp=rnd(0.75,1.25);
  const fcAt=l=>clamp(race[clamp(l-shift,0,L)]*amp,0,1);
  const SEG=8, segs=[];
  for(let s=0;s<SEG;s++){ const a=Math.floor(s*L/SEG), b=Math.floor((s+1)*L/SEG); let m=0; for(let l=a;l<=b;l++) m=Math.max(m,fcAt(l)); segs.push({from:a+1,to:b,prob:Math.round(clamp(m*115+(m>0.05?rnd(-8,10):rnd(0,6)),0,98))}); }
  const base=TRACK_TEMP[tr.id]||24;
  const mk=(n,r,dt)=>({n, rain:r, prob:Math.round(clamp(r*115+rnd(-6,8),0,98)), temp:Math.round(base+dt-r*6), track:Math.round(base+dt+12-r*12)});
  return { season:S.season, round:S.round, story, wind:ri(4,28), hum:ri(35,85),
    fp:mk('Träning',fp,-1), q:mk('Kval',q,1), race, raceS:mk('Race',Math.max(...race),0), segs };
}
function getFC(){ if(!S.fc || S.fc.round!==S.round || S.fc.season!==S.season){ S.fc=genForecast(); save(); } return S.fc; }
function raceWeatherAt(l){ if(!S||!S.fc||!S.weekend||S.fc.round!==S.round) return null; const r=S.fc.race; return r[clamp(l,0,r.length-1)]; }
const wxIcon = p => p<12?'☀️':p<30?'🌤️':p<50?'⛅':p<70?'🌦️':p<85?'🌧️':'⛈️';
function forecastWidget(compact=false){
  const f=getFC(), tr=track();
  const sess=[f.fp,f.q,f.raceS].map(s=>`<div class="fc-s"><small>${s.n}</small><div class="fc-ic">${wxIcon(s.prob)}</div><b>${s.temp}°</b><span>Bana ${s.track}°</span><em class="${s.prob>50?'wet':''}">💧 ${s.prob}%</em></div>`).join('');
  const bars=f.segs.map(s=>`<div class="fc-bar" title="Varv ${s.from}–${s.to}: ${s.prob}% regnrisk"><i style="height:${Math.max(4,s.prob)}%;background:${s.prob>65?'#2f7bff':s.prob>35?'#36a3ff':s.prob>15?'#7fc7ff':'rgba(255,255,255,.18)'}"></i><span>${s.prob}</span><small>${s.from}</small></div>`).join('');
  return `<div class="fc ${compact?'compact':''}"><div class="fc-head"><b>Väderprognos</b><span>${f.story}</span></div>
   <div class="fc-sess">${sess}</div>
   <div class="fc-chart"><div class="fc-lbl">Regnrisk under racet (per varvsegment)</div><div class="fc-bars">${bars}</div></div>
   <div class="fc-meta"><span>🌬 ${f.wind} km/h</span><span>💦 Luftfuktighet ${f.hum}%</span><span>📍 ${tr.name}</span></div></div>`;
}

// prognosen styr helgens väder
openWeekend = (function(orig){ return function(){
  const fresh=!S.weekend; orig();
  if(fresh && S.weekend){ const f=getFC(); S.weekend.weather={rain:f.fp.rain,trend:0}; save(); render(); }
}; })(openWeekend);
toQuali = (function(orig){ return function(){ orig(); const f=getFC(); S.weekend.weather={rain:f.q.rain,trend:0}; save(); render(); }; })(toQuali);
toRace = (function(orig){ return function(){
  const f=getFC(); S.weekend.weather={rain:f.race[0],trend:(f.race[Math.min(5,f.race.length-1)]-f.race[0])/5};
  S.weekend.plan = S.weekend.plan || {};
  myTeam().drivers.forEach(id=>{ if(!S.weekend.plan[id]) S.weekend.plan[id]=presetPlan(bestStops()); });
  orig();
}; })(toRace);

// ---------- DEPÅSTRATEGI ----------
function tyreLife(c){ const tr=track(); if(!COMPOUNDS[c].dry) return 40; return Math.floor(70/(COMPOUNDS[c].wear*tr.wear*0.82)); }
function bestStops(){ const L=track().laps, tr=track(); const minS=tr.maxStint?Math.ceil(L/tr.maxStint)-1:0; return Math.max(minS, _bestStops(L)); }
function _bestStops(L){ return tyreLife('M')+tyreLife('H')>=L*1.02 ? 1 : (tyreLife('M')*2+tyreLife('H')>=L ? 2 : 3); }
function presetPlan(n){
  const L=track().laps, w=S.weekend&&S.weekend.weather?S.weekend.weather.rain:0;
  if(w>0.6) return {start:'W',stops:[]};
  if(w>0.2) return {start:'I',stops:[]};
  const seqs={1:['M','H'],2:['M','H','M'],3:['S','M','M','S']}; const seq=seqs[Math.min(3,Math.max(1,n))];
  const tr=track(); const lives=seq.map(c=>tr.maxStint?Math.min(tyreLife(c),tr.maxStint):tyreLife(c)), tot=lives.reduce((a,b)=>a+b,0);
  let acc=0; const stops=[];
  for(let i=0;i<seq.length-1;i++){ acc+=lives[i]/tot*L; stops.push({lap:clamp(Math.round(acc),2,L-2),c:seq[i+1]}); }
  return {start:seq[0],stops};
}
function planStints(p){ const L=track().laps; const st=[]; let from=1, c=p.start;
  [...p.stops].sort((a,b)=>a.lap-b.lap).forEach(s=>{ st.push({c,from,to:s.lap,len:s.lap-from+1}); from=s.lap+1; c=s.c; });
  st.push({c,from,to:L,len:L-from+1}); return st; }
function planWarnings(p){
  const w=[], st=planStints(p);
  st.forEach((s,i)=>{ if(COMPOUNDS[s.c].dry && s.len>tyreLife(s.c)*1.12) w.push(`Stint ${i+1} (${COMPOUNDS[s.c].n}, ${s.len} varv) är längre än däcken klarar (~${tyreLife(s.c)} varv)`); if(s.len<2) w.push(`Stint ${i+1} är för kort`); });
  const trk=track(); if(trk.maxStint) st.forEach((s,i)=>{ if(COMPOUNDS[s.c].dry && s.len>trk.maxStint) w.push(`Stint ${i+1} är ${s.len} varv – regeln här är max ${trk.maxStint} varv per däckset (straff)`); });
  const dry=new Set(st.map(s=>s.c).filter(c=>COMPOUNDS[c].dry));
  if(!st.some(s=>!COMPOUNDS[s.c].dry) && dry.size<2) w.push('Minst två olika torrdäck krävs i ett torrt race (annars 30 s straff)');
  return w;
}
function planEdit(id,fn){ const p=S.weekend.plan[id]; fn(p); p.stops.sort((a,b)=>a.lap-b.lap); tyreMemory[id]=p.start; save(); render(); }
function planSetStart(id,c){ planEdit(id,p=>p.start=c); }
function planSetLap(id,i,v){ const L=track().laps; planEdit(id,p=>p.stops[i].lap=clamp(+v||1,2,L-2)); }
function planSetC(id,i,c){ planEdit(id,p=>p.stops[i].c=c); }
function planDel(id,i){ planEdit(id,p=>p.stops.splice(i,1)); }
function planAdd(id){ const L=track().laps; planEdit(id,p=>{ if(p.stops.length>=4) return; const last=p.stops.length?p.stops[p.stops.length-1].lap:1; p.stops.push({lap:clamp(Math.round((last+L)/2),2,L-2),c:'M'}); }); }
function planPreset(id,n){ S.weekend.plan[id]=presetPlan(n); tyreMemory[id]=S.weekend.plan[id].start; save(); render(); }
function planCopy(id){ const other=myTeam().drivers.find(x=>x!==id); S.weekend.plan[other]=JSON.parse(JSON.stringify(S.weekend.plan[id])); tyreMemory[other]=S.weekend.plan[other].start; save(); render(); }
function stintBar(p, doneLap=0){
  const L=track().laps;
  return `<div class="stints">${planStints(p).map(s=>`<div class="stint" style="flex:${s.len};--cc:${COMPOUNDS[s.c].c}"><i class="tyre sm" style="--cc:${COMPOUNDS[s.c].c}">${s.c}</i><span>${s.len} v</span>${COMPOUNDS[s.c].dry&&s.len>tyreLife(s.c)*1.12?'<em>⚠</em>':''}</div>`).join('')}
    ${doneLap?`<div class="stint-now" style="left:${doneLap/L*100}%"></div>`:''}</div>
    <div class="stint-axis"><span>1</span>${p.stops.map(s=>`<span style="left:${s.lap/L*100}%">V${s.lap}</span>`).join('')}<span style="left:100%">${L}</span></div>`;
}
function plannerCard(id){
  const d=D(id), p=S.weekend.plan[id], pos=S.weekend.grid.indexOf(id)+1, L=track().laps, warns=planWarnings(p);
  return `<div class="planner" style="--tc:${myTeam().color}">
    <div class="pl-h">${helmetSVG(d,54)}<div><b>${d.name}</b><small>Startar P${pos}</small></div>
      <div class="pl-pre"><span>Mallar</span>${[1,2,3].map(n=>`<button class="sm" onclick="planPreset('${id}',${n})">${n}-stopp</button>`).join('')}<button class="sm" onclick="planCopy('${id}')" title="Kopiera till lagkamraten">⇄</button></div></div>
    ${stintBar(p)}
    <div class="pl-row"><label>Startdäck</label><div class="seg">${Object.keys(COMPOUNDS).map(c=>`<button class="${p.start===c?'on':''}" onclick="planSetStart('${id}','${c}')"><i class="tyre" style="--cc:${COMPOUNDS[c].c}">${c}</i></button>`).join('')}</div></div>
    ${p.stops.map((s,i)=>`<div class="pl-row stop"><label>Stopp ${i+1}</label>
      <div class="pl-lap"><input type="range" min="2" max="${L-2}" value="${s.lap}" oninput="this.nextElementSibling.textContent='Varv '+this.value" onchange="planSetLap('${id}',${i},this.value)"><b>Varv ${s.lap}</b></div>
      <div class="seg">${Object.keys(COMPOUNDS).map(c=>`<button class="${s.c===c?'on':''}" onclick="planSetC('${id}',${i},'${c}')"><i class="tyre" style="--cc:${COMPOUNDS[c].c}">${c}</i></button>`).join('')}</div>
      <button class="sm del" onclick="planDel('${id}',${i})">✕</button></div>`).join('')}
    ${p.stops.length<4?`<button class="sm addstop" onclick="planAdd('${id}')">＋ Lägg till stopp</button>`:''}
    <div class="pl-life">Däckens livslängd här: ${['S','M','H'].map(c=>`<span><i class="tyre sm" style="--cc:${COMPOUNDS[c].c}">${c}</i> ~${tyreLife(c)} v</span>`).join('')}</div>
    ${warns.length?`<div class="pl-warn">${warns.map(w=>`⚠ ${w}`).join('<br>')}</div>`:'<div class="pl-ok">✔ Strategin är giltig</div>'}
  </div>`;
}

// Före-start-skärm med prognos + planerare
raceScreen = (function(prev){ return function(){
  if(RACE) return prev();
  const grid=S.weekend.grid;
  S.weekend.plan=S.weekend.plan||{}; myTeam().drivers.forEach(id=>{ if(!S.weekend.plan[id]) S.weekend.plan[id]=presetPlan(bestStops()); tyreMemory[id]=S.weekend.plan[id].start; });
  return `<div class="prerace2">
   <section class="card gridcard"><h2>Startgrid</h2><div class="sgrid">${grid.map((id,i)=>{const d=D(id);return `<div class="slot ${i%2?'r':'l'} ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,30)}<span>${code3(d)}</span></div>`}).join('')}</div></section>
   <div class="pr-main">
     <section class="card">${forecastWidget()}</section>
     <section class="card"><h2>Depåstrategi</h2><p class="small">Planera exakt när varje förare ska gå in och vilka däck de ska ha. Strategen följer planen automatiskt under racet, och tar stoppet tidigare vid safety car eller byter till regndäck om vädret slår om. Du kan när som helst ta över från pitväggen.</p>
       ${tyreInfoHTML(track())}<div class="planners">${myTeam().drivers.map(plannerCard).join('')}</div>
       <div class="sugg ov">${ovtMeter(track().ovt)}<span>${ovtTip(track().ovt)}</span></div>
       <button class="primary big glow wide" onclick="startRace()">🚦 Starta racet</button></section>
   </div></div>`;
}; })(raceScreen);

// Planen körs av strategen under racet
aiDecide = (function(orig){ return function(c,idx,running){
  const d=D(c.id);
  if(d.team!==S.teamId || !autoPlayer[c.id] || !S.weekend.plan || !S.weekend.plan[c.id]) return orig(c,idx,running);
  if(c.pitNext) return;
  const w=S.weekend.weather.rain, left=RACE.laps-RACE.lap, dry=COMPOUNDS[c.tyre].dry, p=S.weekend.plan[c.id];
  const next=p.stops.find(s=>!s.done);
  const hold = c.holdUntil && RACE.lap<=c.holdUntil;
  if(hold) return;
  if(w>0.65 && c.tyre!=='W'){ c.pitNext='W'; rlog(`📻 ${d.name.split(' ').slice(-1)}: Box, box – regndäck!`); return; }
  if(w>0.22 && w<=0.65 && dry){ c.pitNext='I'; rlog(`📻 ${d.name.split(' ').slice(-1)}: Box för intermediates.`); return; }
  if(w<0.12 && !dry && left>3){ c.pitNext = next&&COMPOUNDS[next.c].dry ? next.c : (left<20?'S':'M'); if(next&&COMPOUNDS[next.c].dry) next.done=true; rlog(`📻 Banan torkar – ${d.name.split(' ').slice(-1)} går över till ${COMPOUNDS[c.pitNext].n}.`); return; }
  if(!dry) return;
  if(next){
    if((RACE.sc||RACE.vsc) && left>8 && (next.lap-RACE.lap<=12 || c.wear>35)){ c.pitNext=next.c; next.done=true; rlog(`📻 Safety car! Vi tar ${d.name.split(' ').slice(-1)}s stopp nu i stället för varv ${next.lap}.`); return; }
    if(RACE.lap>=next.lap){ c.pitNext=next.c; next.done=true; return; }
  }
  const ms=track().maxStint; if(ms && dry && c.age>=ms-1 && left>2){ c.pitNext = next?next.c:(left<18?'S':'M'); if(next) next.done=true; rlog(`📻 ${d.name.split(' ').slice(-1)}: Max ${ms} varv på setet – box nu!`); return; }
  if(c.wear>90 && left>3){ c.pitNext = left<18?'S':left<34?'M':'H'; rlog(`📻 ${d.name.split(' ').slice(-1)}: Däcken är helt slut – nödstopp!`); }
  if(c.wear>80 && !c.warned){ rlog(`📻 ${d.name}: "Däcken håller på att ta slut!"`); c.warned=true; }
}; })(aiDecide);

// Manuellt depåkommando: fråga om nästa planerade stopp ska behållas eller skippas
pitOrder = (function(orig){ return function(id,comp){
  orig(id,comp); const c=RACE&&RACE.cars.find(x=>x.id===id); if(!c) return;
  if(!c.pitNext){ c.replan=null; return; }                       // kommandot avbröts
  const n=nextStop(id); if(!n) return;
  if(RACE.decision && RACE.decision.kind==='wx'){                 // väderstopp
    if(COMPOUNDS[comp].dry && !COMPOUNDS[c.tyre].dry){ const nd=S.weekend.plan&&S.weekend.plan[id]?S.weekend.plan[id].stops.find(s=>!s.done&&COMPOUNDS[s.c].dry):null; if(nd) nd.done=true; }  // tillbaka på torrt = planens nästa torrstopp är gjort
    return; }
  if(n.lap-RACE.lap<=2){ n.done=true; return; }
  if(RACE.decision && RACE.decision.kind==='sc'){ n.done=true; c.replan=null; return; }   // under SC: planens nästa stopp tas nu                   // i praktiken det planerade stoppet
  c.replan={lap:n.lap,c:n.c};
  if(!RACE.decision) pauseFor('replan',{ids:[id]});
}; })(pitOrder);
startRace = (function(orig){ return function(){ orig(); if(RACE) RACE.cars.forEach(c=>{ c.startTyre=c.tyre; c.hist=[]; }); }; })(startRace);
function actualPlan(id){
  const c=RACE.cars.find(x=>x.id===id), p=S.weekend.plan&&S.weekend.plan[id];
  const hist=(c.hist||[]).map(h=>({lap:h.lap,c:h.c}));
  const pend=p?p.stops.filter(s=>!s.done && s.lap>RACE.lap).map(s=>({lap:s.lap,c:s.c})):[];
  if(c.pitNext) pend.unshift({lap:RACE.lap+1,c:c.pitNext});
  return {start:c.startTyre||c.tyre, stops:[...hist,...pend]};
}

// Visa planen + väderradar under racet
drawRace = (function(orig){ return function(){
  orig(); if(!RACE || !S.weekend.plan) return;
  const cards=document.querySelectorAll('#ctrl .pw'); const ids=myTeam().drivers;
  cards.forEach((el,i)=>{ const id=ids[i]; const p=S.weekend.plan[id]; if(!p||el.classList.contains('out')) return;
    const n=p.stops.find(s=>!s.done);
    const box=document.createElement('div'); box.className='pw-plan';
    box.innerHTML=`${stintBar(actualPlan(id),RACE.lap)}<div class="pw-next">${autoPlayer[id]?(n?`🧠 Nästa stopp: <b>varv ${n.lap}</b> → <i class="tyre sm" style="--cc:${COMPOUNDS[n.c].c}">${n.c}</i> <small>(om ${Math.max(0,n.lap-RACE.lap)} varv)</small>`:'🧠 Inga fler planerade stopp'):'🖐 Manuell strategi – du sköter stoppen'}</div>`;
    const w=el.querySelector('.pw-wear'); if(w) w.after(box);
    const lab=el.querySelector('.auto'); if(lab) lab.lastChild.textContent=' Strategen följer planen (auto)';
  });
  // radar för kommande varv
  const tl=document.querySelector('.ov-tl'); if(tl && S.fc){
    let r=document.getElementById('radar'); if(!r){ r=document.createElement('div'); r.id='radar'; r.className='radar'; tl.appendChild(r); }
    const arr=[]; for(let k=0;k<12;k++){ const v=raceWeatherAt(RACE.lap+k)||0; arr.push(v); }
    r.innerHTML=`<small>🛰 Väderradar – kommande 12 varv</small><div class="rbars">${arr.map((v,k)=>`<i title="Varv ${RACE.lap+k}" style="height:${Math.max(6,v*100)}%;background:${v>0.65?'#2f7bff':v>0.2?'#36a3ff':v>0.05?'#7fc7ff':'rgba(255,255,255,.15)'}"></i>`).join('')}</div>`;
  }
}; })(drawRace);

// Prognos på HQ, i träning och kval
screens.overview = (function(orig){ return function(){
  let h=orig(); if(S.round<24) h=h.replace('<section class="card"><h2>Kommande race</h2>',`<section class="card fc-card">${forecastWidget(true)}</section><section class="card"><h2>Kommande race</h2>`); return h; }; })(screens.overview);
practiceScreen = (function(orig){ return function(){ return orig().replace('<section class="pinfo card">',`<section class="pinfo card">${forecastWidget(true)}<hr class="sep">`); }; })(practiceScreen);
qualiScreen = (function(orig){ return function(){ const f=getFC(); return orig().replace('<div class="qtabs">',`<div class="qwx">${wxIcon(f.q.prob)} <b>${f.q.temp}°</b> · Regnrisk kval ${f.q.prob}% · Race ${f.raceS.prob}%</div><div class="qtabs">`); }; })(qualiScreen);

// ---------- Autopaus: safety car / VSC, väderskifte och planerat depåvarv ----------
const PAUSE_KINDS = { sc:'Safety car / VSC', wx:'Väderskifte', pit:'Planerat depåvarv' };
function pauseOn(k){ return !(S.settings && S.settings['pause_'+k]===false); }
function pauseFor(kind, info){
  if(!RACE.decision) RACE.resumeMs = TIMER ? RACE_MS : 0; clearInterval(TIMER); TIMER=null; RACE.decision={kind,info};
  setTimeout(()=>{ raceSpeed(0); decisionModal(); },0);
}
function wxNeed(c){
  const nx=raceWeatherAt(RACE.lap+1); const w=(nx!=null?Math.max(0,nx):S.weekend.weather.rain), t=c.tyre, dry=COMPOUNDS[t].dry, left=RACE.laps-RACE.lap;
  const nextDry = () => { const n=S.weekend.plan&&S.weekend.plan[c.id]?S.weekend.plan[c.id].stops.find(s=>!s.done&&COMPOUNDS[s.c].dry):null; return n?n.c:(left<20?'S':left<34?'M':'H'); };
  if(dry && w>0.22) return w>0.65?'W':'I';
  if(t==='I' && w>0.65) return 'W';
  if(t==='W' && w<0.5) return w<0.12?nextDry():'I';
  if(t==='I' && w<0.12 && left>3) return nextDry();
  return null;
}
simLap = (function(orig){ return function(){
  if(!RACE) return orig();
  const before = RACE.sc||RACE.vsc; orig();
  RACE.cars.forEach(c=>{ if(c.pitLap===RACE.lap && c._hl!==RACE.lap){ (c.hist=c.hist||[]).push({lap:RACE.lap,c:c.tyre}); c._hl=RACE.lap; } });
  if(!TIMER || RACE.done || RACE.fastSim) return;
  const now = RACE.sc||RACE.vsc;
  if(!before && now && pauseOn('sc')) return pauseFor('sc',{});
  const mine = myTeam().drivers.map(id=>RACE.cars.find(c=>c.id===id)).filter(c=>c && !c.out);
  // väderskifte – fel däck för förhållandena
  if(pauseOn('wx')){
    const hit = mine.filter(c=>{ const n=wxNeed(c); if(!n || c.pitNext) return false; const key=c.tyre+'>'+n; if(c.wxAsk===key) return false; c.wxAsk=key; return true; });
    if(hit.length) return pauseFor('wx',{ids:hit.map(c=>c.id)});
  }
  // planerat stopp nästa varv
  if(pauseOn('pit') && S.weekend.plan){
    const hit = mine.filter(c=>{ if(!autoPlayer[c.id] || c.pitNext) return false; const p=S.weekend.plan[c.id]; const n=p&&p.stops.find(s=>!s.done); if(!n || n.lap!==RACE.lap+1 || n.asked) return false; n.asked=true; return true; });
    if(hit.length) return pauseFor('pit',{ids:hit.map(c=>c.id)});
  }
}; })(simLap);
simToEnd = (function(orig){ return function(){ if(RACE) RACE.fastSim=true; document.getElementById('scban')?.remove(); orig(); }; })(simToEnd);
raceSpeed = (function(orig){ return function(ms){ if(ms>0) document.getElementById('scban')?.remove(); orig(ms); }; })(raceSpeed);

function scSuggest(id){
  const c=RACE.cars.find(x=>x.id===id), w=S.weekend.weather.rain, left=RACE.laps-RACE.lap;
  const need=wxNeed(c); if(need) return need;
  if(w>0.65) return 'W'; if(w>0.22) return 'I';
  const n=S.weekend.plan&&S.weekend.plan[id]?S.weekend.plan[id].stops.find(s=>!s.done):null;
  if(n) return n.c; return left<18?'S':left<34?'M':'H';
}
function nextStop(id){ return S.weekend.plan&&S.weekend.plan[id]?S.weekend.plan[id].stops.find(s=>!s.done):null; }
function scResume(){
  document.getElementById('scban')?.remove();
  const pend=myTeam().drivers.filter(id=>{ const c=RACE.cars.find(x=>x.id===id); return c && c.replan && !c.out; });
  if(pend.length){ RACE.decision={kind:'replan',info:{ids:pend}}; decisionModal(); return; }
  RACE.decision=null; raceSpeed(RACE.resumeMs??3200);
}
function replanChoice(id,keep){
  const c=RACE.cars.find(x=>x.id===id), n=nextStop(id); if(!c) return;
  if(n){ if(keep){ n.asked=false; const v=document.getElementById('rpl_'+id); if(v) n.lap=clamp(+v.value,RACE.lap+2,RACE.laps-2); rlog(`📻 ${D(id).name.split(' ').slice(-1)}: nästa stopp behålls (varv ${n.lap} → ${COMPOUNDS[n.c].n}).`); }
         else { n.done=true; rlog(`📻 ${D(id).name.split(' ').slice(-1)}: planerat stopp på varv ${n.lap} skippas – kör till mål.`); } }
  c.replan=null;
  const left=RACE.decision.info.ids.filter(x=>{ const cc=RACE.cars.find(y=>y.id===x); return cc&&cc.replan; });
  if(left.length){ RACE.decision.info.ids=left; decisionModal(); } else scResume();
}
function decBoxAll(){ (RACE.decision.info.ids||myTeam().drivers).forEach(id=>{ const c=RACE.cars.find(x=>x.id===id); if(c && !c.out && !c.pitNext){ const k=scSuggest(id); pitOrder(id,k); } }); scResume(); }
const scBoxAll = decBoxAll;
function decStayOut(){ const ids=RACE.decision.info.ids||[]; ids.forEach(id=>{ const c=RACE.cars.find(x=>x.id===id); if(!c) return; c.pitNext=null;
  if(RACE.decision.kind==='wx'){ c.holdUntil=RACE.lap+3; rlog(`📻 ${D(id).name.split(' ').slice(-1)} stannar ute på ${COMPOUNDS[c.tyre].n} – vi chansar.`); }
  if(RACE.decision.kind==='pit'){ const n=nextStop(id); if(n){ n.lap=Math.min(RACE.laps-2,n.lap+3); n.asked=false; rlog(`📻 ${D(id).name.split(' ').slice(-1)}s stopp flyttas till varv ${n.lap}.`); } } });
  scResume(); }
function decPick(id,k){
  const kind=RACE.decision&&RACE.decision.kind, c=RACE.cars.find(x=>x.id===id);
  if(kind==='pit'){ const n=nextStop(id); if(n){ n.c=k; c.pitNext=null; } }   // ändra planens däck – strategen boxar nästa varv
  else { pitOrder(id,k); }
  decisionModal();
}
function decisionModal(){
  const mz=document.querySelector('.mapzone'); if(!mz || !RACE || !RACE.decision) return;
  document.getElementById('scban')?.remove();
  const {kind,info}=RACE.decision, left=RACE.laps-RACE.lap, w=S.weekend.weather.rain;
  const ids = kind==='sc' ? myTeam().drivers : info.ids;
  const wn = Math.max(w, raceWeatherAt(RACE.lap+1)||0);
  const goingWet = ids.some(id=>{ const c=RACE.cars.find(x=>x.id===id); const n=c&&wxNeed(c); return n && !COMPOUNDS[n].dry; });
  const ord=RACE.cars.filter(x=>!x.out).sort((a,b)=>a.t-b.t);
  if(kind==='replan') return replanModal(mz,info.ids);
  const theme = {sc:{c:'#ffd400',ic:'🚨',t:RACE.sc?'SAFETY CAR':'VIRTUELL SAFETY CAR'}, wx:{c:'#3d9bff',ic:goingWet?'🌧️':'🌤️',t:goingWet?'REGNET KOMMER':'BANAN TORKAR'}, pit:{c:teamColor(S.teamId),ic:'🔧',t:'DEPÅVARV'}}[kind];
  const text = kind==='sc' ? (RACE.sc?'<b>Safety car ute just nu!</b> Fältet har inte hunnit samlas – boxar du nu kostar stoppet bara ungefär halva tiden och du tappar minimalt med placeringar.':'<b>VSC ute just nu!</b> Alla måste köra långsamt – ett depåstopp nu kostar betydligt mindre tid än vanligt.')
    : kind==='wx' ? (goingWet?`Regnet tilltar – banan är snart ${Math.round(wn*100)}% våt${S.weekend.weather.trend>0.008?' och det blir värre':''}. Torrdäck kostar flera sekunder per varv på blöt bana.`:`Banan torkar upp (${Math.round(w*100)}% våt). Regndäcken överhettas och tappar fart – dags för torrdäck?`)
    : `Strategin säger depå <b>nästa varv</b>. Bekräfta, byt däck eller skjut upp stoppet.`;
  const rows=ids.map(id=>{ const c=RACE.cars.find(x=>x.id===id), d=D(id); if(!c||c.out) return '';
    const pos=ord.indexOf(c)+1, sug=kind==='pit'?(nextStop(id)||{}).c:scSuggest(id), n=nextStop(id);
    const sel = kind==='pit' ? sug : c.pitNext;
    const strat = kind==='pit' ? `Planerat: varv ${n?n.lap:'–'} → ${n?COMPOUNDS[n.c].n:'–'}`
      : kind==='wx' ? `Rekommendation: ${COMPOUNDS[sug].n}${c.pitNext?` · <b>boxar för ${COMPOUNDS[c.pitNext].n}</b>`:''}`
      : c.pitNext ? `<b class="boxnow">BOXAR</b> denna varv → ${COMPOUNDS[c.pitNext].n}`
      : ((left>8 && (c.wear>35 || (n&&n.lap-RACE.lap<=12))) ? `<b class="boxnow">BOXA NU</b> – ${n?`planerat stopp V${n.lap} tas tidigare`:`slitage ${Math.round(c.wear)}%`}` : `Stanna ute – ${n?`planerat stopp V${n.lap}`:'däcken håller till mål'}`);
    return `<div class="scr" style="--tc:${teamColor(d.team)}">${helmetSVG(d,44)}<div class="scr-i"><b>P${pos} ${d.name.split(' ').slice(-1)}</b><small>${COMPOUNDS[c.tyre].n} · ${c.age} varv · slitage ${Math.round(c.wear)}%</small><em>🧠 ${strat}</em></div>
      ${kind==='sc'?`<button class="scr-box ${c.pitNext?'on':''}" onclick="scToggle('${id}')">${c.pitNext?'✔ Boxar':'Boxa'}</button>`:''}<div class="seg">${Object.keys(COMPOUNDS).map(k=>`<button class="${sel===k?'on':''} ${k===sug?'sug':''}" title="${COMPOUNDS[k].n}" onclick="decPick('${id}','${k}')"><i class="tyre" style="--cc:${COMPOUNDS[k].c}">${k}</i></button>`).join('')}</div></div>`; }).join('');
  const acts = kind==='sc' ? (()=>{ const nb=ids.filter(id=>{const c=RACE.cars.find(x=>x.id===id);return c&&!c.out&&c.pitNext;}).length; return `<button onclick="decBoxAll()">🔧 Boxa ${ids.length>1?'båda':''} (föreslagna däck)</button><button class="primary" onclick="scResume()">▶ ${nb?`Fortsätt – ${nb} boxar`:'Fortsätt – alla stannar ute'}</button>`; })()
    : kind==='wx' ? `<button class="primary" onclick="decBoxAll()">🔧 Boxa för ${ids.length>1?'föreslagna däck':COMPOUNDS[scSuggest(ids[0])].n}</button><button onclick="decStayOut()">🎲 Stanna ute</button><button onclick="scResume()">▶ Fortsätt</button>`
    : `<button class="primary" onclick="scResume()">✔ Kör enligt plan</button><button onclick="decStayOut()">⏭ Skjut upp 3 varv</button>`;
  const el=document.createElement('div'); el.id='scban'; el.className='scban';
  el.innerHTML=`<div class="scb-box" style="--fc:${theme.c}"><div class="scb-flag"><span>${theme.ic}</span><div><small>VARV ${RACE.lap} / ${RACE.laps} · RACET PAUSAT</small><b>${theme.t}</b></div></div>
    <p>${text}</p>${kind==='wx'?`<div class="scb-radar">${Array.from({length:12},(_,k)=>{const v=raceWeatherAt(RACE.lap+k)||0;return `<i style="height:${Math.max(6,v*100)}%;background:${v>0.65?'#2f7bff':v>0.2?'#36a3ff':v>0.05?'#7fc7ff':'rgba(255,255,255,.15)'}"></i>`}).join('')}<small>Radar: kommande 12 varv</small></div>`:''}
    <div class="scrs">${rows}</div><div class="scb-act">${acts}</div>
    <label class="scb-set"><input type="checkbox" checked onchange="S.settings=S.settings||{};S.settings['pause_${kind}']=this.checked;save()"> Pausa automatiskt vid ${PAUSE_KINDS[kind].toLowerCase()}</label></div>`;
  mz.appendChild(el);
}

function replanModal(mz,ids){
  const L=RACE.laps;
  const rows=ids.map(id=>{ const c=RACE.cars.find(x=>x.id===id), d=D(id), n=nextStop(id); if(!c||!n) return '';
    const newT=c.pitNext||c.tyre, toEnd=L-RACE.lap, life=tyreLife(newT), skipBad=COMPOUNDS[newT].dry && toEnd>life*1.12;
    const dryUsed=new Set([c.startTyre,...(c.hist||[]).map(h=>h.c),newT].filter(t=>COMPOUNDS[t].dry));
    const ruleBad = !(c.hist||[]).some(h=>!COMPOUNDS[h.c].dry) && dryUsed.size<2;
    return `<div class="rp" style="--tc:${teamColor(d.team)}"><div class="rp-h">${helmetSVG(d,44)}<div><b>${d.name}</b><small>Boxar nu för <i class="tyre sm" style="--cc:${COMPOUNDS[newT].c}">${newT}</i> ${COMPOUNDS[newT].n} · planen hade stopp på <b>varv ${n.lap}</b> → ${COMPOUNDS[n.c].n}</small></div></div>
      <div class="rp-opts">
        <div class="rp-o"><b>⏭ Skippa nästa stopp</b><small>Kör ${toEnd} varv till mål på ${COMPOUNDS[newT].n} (håller ~${life} v)</small>${skipBad?'<em>⚠ Däcken räcker troligen inte hela vägen</em>':''}${ruleBad?'<em>⚠ Bara en torrdäckstyp – 30 s straff</em>':''}<button class="${skipBad||ruleBad?'':'primary'}" onclick="replanChoice('${id}',false)">Skippa stoppet</button></div>
        <div class="rp-o"><b>🔁 Behåll nästa stopp</b><small>Stopp på varv <span id="rplv_${id}">${Math.max(n.lap,RACE.lap+2)}</span> → ${COMPOUNDS[n.c].n} (du får frågan igen då)</small>
          <input id="rpl_${id}" type="range" min="${RACE.lap+2}" max="${L-2}" value="${Math.max(n.lap,RACE.lap+2)}" oninput="document.getElementById('rplv_${id}').textContent=this.value"><button class="${skipBad||ruleBad?'primary':''}" onclick="replanChoice('${id}',true)">Behåll stoppet</button></div>
      </div></div>`; }).join('');
  const el=document.createElement('div'); el.id='scban'; el.className='scban';
  el.innerHTML=`<div class="scb-box rpbox" style="--fc:#ff8a3d"><div class="scb-flag"><span>🧠</span><div><small>VARV ${RACE.lap} / ${L} · RACET PAUSAT</small><b>STRATEGIÄNDRING</b></div></div>
    <p>Du har tagit in föraren tidigare än planerat. Ska nästa planerade stopp ligga kvar eller ska vi köra till mål?</p><div class="scrs">${rows}</div></div>`;
  mz.appendChild(el);
}

// AI-stall följer max-stint-regeln + straff för den som bryter den
aiDecide = (function(orig){ return function(c,idx,running){
  const tr=track(), d=D(c.id), left=RACE.laps-RACE.lap;
  if(tr.maxStint && !c.pitNext && COMPOUNDS[c.tyre].dry && c.age>=tr.maxStint-1 && left>2 && (d.team!==S.teamId)){ c.pitNext = left<=18?'S':left<=34?'M':'H'; if(c.pitNext===c.tyre && !c.used.some(t=>t!==c.tyre)) c.pitNext=c.tyre==='M'?'H':'M'; return; }
  return orig(c,idx,running);
}; })(aiDecide);
simLap = (function(orig){ return function(){ orig(); if(RACE) RACE.cars.forEach(c=>{ if(COMPOUNDS[c.tyre].dry) c.maxAge=Math.max(c.maxAge||0,c.age); }); }; })(simLap);
finishRace = (function(orig){ return function(){
  const ms=track().maxStint;
  if(ms) RACE.cars.forEach(c=>{ if(!c.out && (c.maxAge||0)>ms+1){ c.t+=20; rlog(`⚖️ ${D(c.id).name}: 20 s straff – körde ${c.maxAge} varv på ett set (max ${ms}).`); } });
  orig();
}; })(finishRace);

// ---------- AI-stallen planerar sina strategier som riktiga stall ----------
startRace = (function(orig){ return function(){
  orig(); if(!RACE) return;
  const w=S.weekend.weather.rain, base=bestStops(), L=RACE.laps;
  RACE.cars.forEach((c,i)=>{ if(D(c.id).team===S.teamId || w>0.2) return;
    let n=base; const tr=track(); const border = Math.abs((tyreLife('M')+tyreLife('H'))/L - 1.05) < 0.12;
    if(border && Math.random()<0.45) n = base===1?2:1;                 // gränsbanor: stallen delar sig
    if(tr.maxStint) n=Math.max(n, Math.ceil(L/tr.maxStint)-1);
    const p=presetPlan(n);
    if(n===1 && Math.random()<0.35) { p.start = i<10?'M':'H'; p.stops[0].c = p.start==='H'?'M':'H'; if(p.start==='H') p.stops[0].lap=clamp(L-tyreLife('M')+ri(0,6),8,L-8); }
    p.stops.forEach(s=>s.lap=clamp(s.lap+ri(-3,3),3,L-3));
    c.aiPlan=p; c.tyre=p.start; c.used=[p.start];
  });
}; })(startRace);
aiDecide = (function(orig){ return function(c,idx,running){
  const d=D(c.id);
  if(d.team===S.teamId || !c.aiPlan) return orig(c,idx,running);
  const w=S.weekend.weather.rain, dry=COMPOUNDS[c.tyre].dry, left=RACE.laps-RACE.lap;
  if(w>0.22 || !dry) return orig(c,idx,running);                   // vädret: vanlig AI-logik
  if(c.pitNext) return;
  const next=c.aiPlan.stops.find(s=>!s.done), ms=track().maxStint;
  c.mode = c.wear>65?2:(idx>0 && c.t-running[idx-1].t<1.2 && c.wear<50?0:1);
  if(ms && c.age>=ms-1 && left>2){ c.pitNext = next?next.c:(left<20?'S':'M'); if(next) next.done=true; return; }
  if(next){
    if(RACE.sc && next.lap-RACE.lap<=7 && left>5){ c.pitNext=next.c; next.done=true; return; }
    if(RACE.lap>=next.lap){ c.pitNext=next.c; next.done=true; return; }
  }
  if(c.wear>88 && left>4){ c.pitNext = left<=18?'S':left<=34?'M':'H'; if(next) next.done=true; }
}; })(aiDecide);

function scToggle(id){ const c=RACE.cars.find(x=>x.id===id); if(!c||c.out) return; if(c.pitNext){ c.pitNext=null; c.replan=null; } else pitOrder(id,scSuggest(id)); decisionModal(); }

// "Stanna ute" under SC/VSC gäller hela neutraliseringen – strategen får inte ta in bilen ändå
scResume = (function(orig){ return function(){
  const dec=RACE&&RACE.decision;
  if(dec && (dec.kind==='sc' || dec.kind==='wx')){ const ids=dec.kind==='sc'?myTeam().drivers:(dec.info.ids||[]);
    ids.forEach(id=>{ const c=RACE.cars.find(x=>x.id===id); if(c && !c.pitNext){ if(dec.kind==='sc') c.scStay=true; else c.holdUntil=Math.max(c.holdUntil||0,RACE.lap+3); } }); }
  return orig();
}; })(scResume);
aiDecide = (function(orig){ return function(c,idx,running){
  if(D(c.id).team!==S.teamId) return orig(c,idx,running);
  if(!(RACE.sc||RACE.vsc)) c.scStay=false;
  if(c.scStay){ const had=c.pitNext; orig(c,idx,running);
    if(!had && c.pitNext && COMPOUNDS[c.pitNext].dry===COMPOUNDS[c.tyre].dry && c.wear<90){ const n=nextStop(c.id); if(n && n.done && n.lap>RACE.lap) n.done=false; c.pitNext=null; } return; }
  return orig(c,idx,running);
}; })(aiDecide);
