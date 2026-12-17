// ================= F1 27 Manager – tempo: 1× = verklig tid i racet =================
function raceRealMs(){ try{ return Math.round(track().base*1000); }catch(e){ return 85000; } }
function setRaceSpeeds(){ const b=raceRealMs(); SPEEDS.splice(0,SPEEDS.length,['⏸',0],['1×',b],['3×',Math.round(b/3)],['5×',Math.round(b/5)],['10×',Math.round(b/10)],['15×',Math.round(b/15)]); }
raceSpeed = (function(orig){ return function(ms){
  if(SPEEDS.length<6 || SPEEDS[1][1]!==raceRealMs()) setRaceSpeeds();
  if(ms===3200) ms=SPEEDS[1][1];                  // gamla standardvärdet → verklig tid
  else if(ms>0 && !SPEEDS.some(x=>x[1]===ms)){ const n=SPEEDS.slice(1).reduce((a,b)=>Math.abs(b[1]-ms)<Math.abs(a[1]-ms)?b:a); ms=n[1]; }
  return orig(ms);
}; })(raceSpeed);
startRace = (function(orig){ return function(){ setRaceSpeeds(); return orig(); }; })(startRace);
