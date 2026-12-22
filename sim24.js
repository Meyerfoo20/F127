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

// svårighetsgrad – tillförlitlighet för dina bilar (sätts av slots.js)
function diffRelMul(){ return [0.5,1,1.2,1.4][(S&&S.diff)??1]; }
