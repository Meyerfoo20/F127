// ================= F1 27 Manager – Sim 24: ERS, bränsle och depåstopp som händelser =================
// Laddas direkt efter game.js så att alla senare lager (strategi, radio, racefx …) bygger vidare på den här kärnan.

const ERS_MODES = [ {n:'Ladda',  d:+14, t:+0.28}, {n:'Neutral',d:+3, t:0}, {n:'Attack', d:-9, t:-0.22}, {n:'Overtake',d:-22,t:-0.45} ];
const FUEL_MODES = [ {n:'Snål', k:0.91, t:+0.22}, {n:'Normal',k:1, t:0}, {n:'Fet', k:1.08, t:-0.16} ];

function fuelDelta(c){ return c.fuel - Math.max(0, RACE.laps - RACE.lap); }      // bränslemarginal i varv (efter avslutat varv)
function fuelDeltaPre(c){ return c.fuel - Math.max(0, RACE.laps - RACE.lap + 1); } // inför varvet som körs nu
function setErs(id,m){ const c=RACE&&RACE.cars.find(x=>x.id===id); if(!c||c.out) return; c.ersMode=m; c.eAuto=false; drawRace(); }
function setFuel(id,m){ const c=RACE&&RACE.cars.find(x=>x.id===id); if(!c||c.out) return; c.fuelMode=m; c.eAuto=false; drawRace(); }
function setEAuto(id,v){ const c=RACE&&RACE.cars.find(x=>x.id===id); if(!c) return; c.eAuto=!!v; drawRace(); }

// startvärden
startRace = (function(orig){ return function(){
  orig(); if(!RACE) return;
  RACE.pitLog=[]; RACE.fastPit=null;
  RACE.cars.forEach(c=>{ const mine=D(c.id).team===S.teamId;
    c.ers=100; c.ersMode=1; c.fuelMode=1; c.eAuto=true;
    c.fuel=RACE.laps*(1+(mine?0.016:0.01+Math.random()*0.012)); });
}; })(startRace);

// strategens ERS-/bränsleval (AI och dina bilar när ingenjören sköter det)
function energyAI(c, idx, running){
  const ahead=running[idx-1], behind=running[idx+1];
  const gA=ahead?c.t-ahead.t:99, gB=behind&&!behind.out?behind.t-c.t:99;
  let m=1;
  if(c.ers<18) m=0;
  else if(gA<0.9 && c.ers>40) m=3;
  else if(gB<0.7 && c.ers>28) m=2;
  else if(c.ers>88) m=2;
  else if(c.ers<45) m=0;
  c.ersMode=m;
  const fd=fuelDeltaPre(c), left=RACE.laps-RACE.lap+1;
  c.fuelMode = fd<0.3 ? 0 : (fd>1.0 || (left<=4 && fd>0.35)) ? 2 : 1;
}

// effekt på varvtiden + uppdatering av batteri/bränsle. Returnerar tidstillägg.
function energyLap(c){
  const sc=RACE.sc||RACE.vsc; let add=0;
  // ERS
  if(sc){ c.ers=Math.min(100,c.ers+25); c._ersEff=0; }
  else { const M=ERS_MODES[c.ersMode??1]; let eff=1;
    if(M.d<0 && c.ers<-M.d){ eff=Math.max(0,c.ers/(-M.d)); }
    add += M.t*(M.d<0?eff:1); c.ers=clamp(c.ers+(M.d<0?M.d*eff:M.d),0,100); c._ersEff=eff; }
  // bränsle
  const F=FUEL_MODES[c.fuelMode??1]; let k=F.k*(RACE.sc?0.45:RACE.vsc?0.7:1);
  const fdBefore=fuelDeltaPre(c);
  if(fdBefore<0 && !sc){ add+=0.6; k*=0.85; c._lico=true; }        // tvingad lift-and-coast
  else { c._lico=false; if(!sc) add+=F.t; }
  c.fuel=Math.max(0,c.fuel-k);
  return add;
}

// kärnan i simuleringen (samma som tidigare + energi och depåhändelser)
simLap = function(){
  if(!RACE || RACE.done) return;
  const tr=track(); const w=S.weekend.weather;
  RACE.lap++;
  if(typeof raceWeatherAt==='function' && raceWeatherAt(RACE.lap)!=null){
    const now=raceWeatherAt(RACE.lap), ahead=raceWeatherAt(Math.min(RACE.lap+5,RACE.laps));
    w.rain = clamp(now + gauss()*0.015, 0, 1); w.trend = (ahead-now)/5;
  } else {
    w.rain = clamp(w.rain + w.trend + gauss()*0.01, 0, 1);
    if(Math.random()<0.03) w.trend = Math.random()<tr.rain? rnd(0.005,0.04) : rnd(-0.04,-0.005);
    if(w.rain===0 && w.trend<0) w.trend=0;
  }
  const running = RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  if(!running.length){ finishRace(); return; }
  const t0 = {}; running.forEach(c=>t0[c.id]=c.t);                     // tider vid varvets start
  const pitters = running.filter(c=>c.pitNext).map(c=>c.id);
  running.forEach((c,idx)=>{
    const d=D(c.id); const tm=T(d.team); const mine=d.team===S.teamId;
    aiDecide(c, idx, running);
    if(c.ers==null){ c.ers=100; c.ersMode=1; c.fuelMode=1; c.fuel=RACE.laps-RACE.lap+1; c.eAuto=true; }
    if(!mine || c.eAuto) energyAI(c, idx, running);
    let lap = lapTimeFor(c,tr);
    if(idx>0 && c.t-running[idx-1].t<1.0){ lap+=0.12+(1.1-tr.ovt)*0.22; c.wear+=0.15+(1.1-tr.ovt)*0.35; }
    lap += energyLap(c);
    if(RACE.sc) lap = tr.base+38; else if(RACE.vsc) lap = Math.max(lap, tr.base+14);
    if(mine && !RACE.fastSim){
      const fd=fuelDelta(c);
      if(fd<0.15 && !c._fw){ c._fw=1; rlog(`📻 Ingenjör → ${d.name.split(' ').slice(-1)}: Bränslet är knappt (${fd>=0?'+':''}${fd.toFixed(2)} varv) – kör snålt.`); }
      if(fd>0.4) c._fw=0;
      if(c.ers<8 && (c.ersMode>=2) && !c._ew){ c._ew=1; rlog(`📻 ${d.name.split(' ').slice(-1)}: Batteriet är tomt!`); }
      if(c.ers>30) c._ew=0;
    }
    // depåstopp
    if(c.pitNext){
      const crew = mine ? S.staff.pit.r : tm.crew;
      const from=c.tyre, ev=[];
      let stat = 2.0 + (100-crew)*0.025 + Math.abs(gauss())*0.25, issue=0;
      if(Math.random()<0.06*(1.3-crew/100)){ issue=rnd(1.5,7); stat+=issue; ev.push(issue>4?'Hjulmuttern fastnade':'Strul med däckpistolen'); if(mine||issue>4) rlog(`Långsamt stopp för ${d.name} (${stat.toFixed(1)} s).`); }
      // dubbelstopp: lagkamraten står redan i boxen
      const mate=running.find(x=>x!==c && D(x.id).team===d.team && x._pitDone===RACE.lap);
      let stack=0; if(mate){ stack=Math.max(0,(mate._pitStat||2.5)+1.0-Math.max(0,t0[c.id]-t0[mate.id])); if(stack>0.05) ev.push(`Dubbelstopp – väntade ${stack.toFixed(1)} s bakom ${code3(D(mate.id))}`); else stack=0; }
      // osäkert depåsläpp: annan bil i depån samtidigt
      const near=pitters.some(o=>o!==c.id && o!==(mate&&mate.id) && Math.abs(t0[o]-t0[c.id])<1.0);
      let unsafe=false; if(near && Math.random()<0.10*(1.4-crew/100)){ unsafe=true; c.penT=(c.penT||0)+5; ev.push('Osäkert depåsläpp – 5 s straff'); rlog(`⚖️ Osäkert depåsläpp av ${d.name} – 5 sekunders straff.`); }
      let served=0; if(c.penT>0 && !unsafe){ served=c.penT; c.penServed=(c.penServed||0)+served; c.penT=0; stat+=served; }
      lap += (RACE.sc?tr.pit*0.45:RACE.vsc?tr.pit*0.6:tr.pit) + stat + stack;
      if(served && (mine||RACE.cars.indexOf(c)<10)) rlog(`⚖️ ${d.name} avtjänar ${served} s straff i depån – står stilla ${stat.toFixed(1)} s.`);
      c.tyre=c.pitNext; c.wear=(typeof takeSet==='function'?takeSet(c.id,c.tyre):0); c.age=-1; c.pits++; c.pitLap=RACE.lap; if(!c.used.includes(c.tyre)) c.used.push(c.tyre);
      c._pitDone=RACE.lap; c._pitStat=stat-served;
      const crewT=stat-served;
      const rec={id:c.id, lap:RACE.lap, stat:crewT, stack, served, unsafe, from, to:c.tyre, ev, issue, lane:(RACE.sc?tr.pit*0.45:RACE.vsc?tr.pit*0.6:tr.pit)};
      RACE.pitLog.unshift(rec); RACE.pitLog=RACE.pitLog.slice(0,60);
      if(!issue && (!RACE.fastPit || crewT<RACE.fastPit.stat)){ RACE.fastPit=rec; if(crewT<2.15 && (mine||Math.random()<0.5)) rlog(`⚡ Blixtsnabbt: ${d.name.split(' ').slice(-1)}s stopp på ${crewT.toFixed(2)} s!`); }
      if(mine) rlog(`🔧 ${d.name} depå → ${COMPOUNDS[c.tyre].n} (${crewT.toFixed(1)} s${stack?`, +${stack.toFixed(1)} s dubbelstopp`:''}${served?`, ${served} s straff`:''})`);
      c.pitNext=null;
    }
    c.t += lap; c.last=lap; c.age++;
    if(!RACE.sc && !RACE.vsc && lap<c.best){ c.best=lap; if(lap<RACE.fastest.t){ RACE.fastest={t:lap,id:c.id}; } }
    const tyreSkill = 1.25 - d.tyre/200;
    c.wear += COMPOUNDS[c.tyre].wear * tr.wear * tyreSkill * [1.35,1,0.7][c.mode] * (RACE.sc?0.3:1) * (COMPOUNDS[c.tyre].dry && w.rain>0.2?1.5:1) * (!COMPOUNDS[c.tyre].dry && w.rain<0.15?1.8:1);
    const crashP = 0.0007*(1+w.rain*4)*[1.6,1,0.7][c.mode]*(c.wear>90?3:1)*(1.3-d.race/100*0.6);
    const mechP = (100-tm.car.rel)*0.00006*(mine?diffRelMul():1)*(c.ersMode===3?1.15:1);
    if(!RACE.sc && Math.random()<crashP){ c.out='Krasch'; rlog(`💥 ${d.name} kraschar!`); if(Math.random()<0.6){ RACE.sc=ri(3,5); RACE.scNew=true; rlog('🟨 SAFETY CAR'); } else { RACE.vsc=2; rlog('🟨 Virtuell safety car'); } }
    else if(Math.random()<mechP){ c.out=pick(['Motor','Hydraulik','Växellåda','ERS','Bromsar']); rlog(`⚠️ ${d.name} bryter – ${c.out.toLowerCase()}.`); if(Math.random()<0.25) RACE.vsc=2; }
  });
  const prevList = running.filter(c=>!c.out);
  const res=[];
  for(const c of prevList){
    let pos=res.length;
    while(pos>0 && c.t < res[pos-1].t){
      const b=res[pos-1];
      if(attemptPass(c,b,tr)){ pos--; if(b.pitLap!==RACE.lap && !(b.pits>0 && b.age<=1)){ RACE.passes=(RACE.passes||0)+1; c.stuck=0;
        if(pos<10 && (D(c.id).team===S.teamId||D(b.id).team===S.teamId||pos<3)) rlog(`${D(c.id).name} kör om ${D(b.id).name} om P${pos+1}${tr.ovt<0.35?' – en sällsynt omkörning här!':''}${c.ersMode===3?' (overtake-läge)':''}`); } }
      else { c.t = b.t + rnd(0.18,0.45); c.stuck=(c.stuck||0)+1;
        if(D(c.id).team===S.teamId && c.stuck%6===5) rlog(`📻 ${D(c.id).name}: "Jag kommer inte förbi ${D(b.id).name.split(' ').slice(-1)}!"`);
        break; }
    }
    res.splice(pos,0,c);
  }
  if(RACE.sc){
    if(RACE.scNew){ RACE.scNew=false; }
    else {
      const o=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
      o.forEach((c,i)=>{ if(i>0){ const target=o[0].t+i*0.7; if(c.t>target) c.t = target + (c.t-target)*0.35; } });
      RACE.sc--; if(!RACE.sc) rlog('🟩 Safety car går in – racing igen!');
    }
  } else if(RACE.vsc){ RACE.vsc--; if(!RACE.vsc) rlog('🟩 VSC avslutad.'); }
  if(RACE.lap>=RACE.laps) finishRace();
};

// overtake-läge ger extra fart i omkörningsförsöket, ERS-försvar gör det svårare
attemptPass = (function(orig){ return function(a,b,tr){
  const bonus=(a.ersMode===3?0.2*(a._ersEff??1):a.ersMode===2?0.06*(a._ersEff??1):0) - (b.ersMode>=2?0.08*(b._ersEff??1):0);
  a.t-=bonus; const r=orig(a,b,tr); a.t+=bonus; return r;
}; })(attemptPass);

// svårighetsgrad – tillförlitlighet för dina bilar (sätts av slots.js)
function diffRelMul(){ return [0.5,1,1.2,1.4][(S&&S.diff)??1]; }
