// ================= F1 27 Manager – Racemotor: segment för segment + AI-strateger =================
// Varje varv delas i 24 segment (raka, snabb kurva, långsam kurva – räknas fram ur den riktiga banlayouten).
// Alla bilar kör samma segment i samma steg men vid olika tidpunkter. Bilens tidslinje (wp) sparas, så kartan och
// repriserna kan läsa av exakt var varje bil var vid en viss tid.
// Per varv:  lapBegin → 24 × advance → lapEnd → LAPHOOKS (radio, stewards, komponenter, pausfrågor)

const NSEG = 24;
const SEGC = {};
function segInfo(){
  const id=track().id; if(SEGC[id]) return SEGC[id];
  const P=trackShape(id), N=P.length, turn=new Array(NSEG).fill(0);
  for(let i=0;i<N;i++){ const a=P[(i-2+N)%N], b=P[i], c=P[(i+2)%N]; let d=Math.atan2(c[1]-b[1],c[0]-b[0])-Math.atan2(b[1]-a[1],b[0]-a[0]); while(d>Math.PI)d-=2*Math.PI; while(d<-Math.PI)d+=2*Math.PI; turn[Math.floor(i/N*NSEG)]+=Math.abs(d)/2; }
  const srt=[...turn].sort((a,b)=>a-b), q1=srt[Math.floor(NSEG*.42)], q2=srt[Math.floor(NSEG*.74)];
  const type=turn.map(t=>t<=q1?'S':t<=q2?'F':'L'), raw=turn.map((t,i)=>type[i]==='S'?.8:type[i]==='F'?1:1.32), sum=raw.reduce((a,b)=>a+b,0), w=raw.map(x=>x/sum);
  // omkörningszoner = inbromsningen efter de längsta raksträckorna
  const z=[]; for(let i=0;i<NSEG;i++){ if(type[i]==='S') continue; let L=0,k=(i-1+NSEG)%NSEG; while(type[k]==='S'&&L<NSEG){ L++; k=(k-1+NSEG)%NSEG; } if(L) z.push({j:i,L,s:L*(type[i]==='L'?1.35:1)}); }
  z.sort((a,b)=>b.s-a.s); const best=z.slice(0,3), top=best[0]?best[0].s:1, zones={}; best.forEach(x=>zones[x.j]=.45+.55*x.s/top);
  // … men det går att köra om på fler ställen: varje kurva får en egen chans, och summan är densamma som förut
  { const mal=Object.values(zones).reduce((a,b)=>a+b,0), v={}; for(let i=0;i<NSEG;i++) if(type[i]!=='S') v[i]=type[i]==='L'?.34:.17; z.forEach(x=>v[x.j]=.34+.66*x.s/top); const sm=Object.values(v).reduce((a,b)=>a+b,0); Object.keys(zones).forEach(k=>delete zones[k]); Object.keys(v).forEach(k=>zones[k]=Math.min(1,v[k]*mal*1.42/sm)); }
  return SEGC[id]={type,w,zones};
}

// ---------------------------------------------------------------- klocka och tidslinjer
let REPLAY=null;                                                        // {t,t0,t1,spd,follow} – sätts av tv.js
function lapFrac(){ if(!RACE) return 0; const s=RACE.seg||0; return clamp(((s||NSEG)-1+(RACE.frac||0))/NSEG,0,1); }
const mapFrac = lapFrac;
function raceClock(){ if(REPLAY) return REPLAY.t; const a=RACE.clk0||0, b=RACE.clk1||0; return a+(b-a)*clamp(RACE.frac??1,0,1); }
function wpAt(c,t){
  const W=c.wp; if(!W||!W.length) return {p:-(c.gridPos||0)*.0026,pit:false};
  let hi=W.length-1; if(t>=W[hi][1]) return {p:W[hi][0],pit:!!W[hi][2]};
  let lo=0; if(hi>200&&W[hi-200][1]<t) lo=hi-200; while(lo<hi){ const m=(lo+hi)>>1; if(W[m][1]<=t) lo=m+1; else hi=m; }
  const B=W[lo], A=W[lo-1]; if(!A) return {p:B[0],pit:false}; const k=(t-A[1])/Math.max(1e-6,B[1]-A[1]); return {p:A[0]+(B[0]-A[0])*k,pit:!!B[2]};
}
function wpAdd(c,p,t,pit){ const W=c.wp, L=W[W.length-1]; W.push([p,Math.max(t,L?L[1]+.001:t),pit?1:0]); }
function syncWp(c){ const W=c.wp; if(!W||!W.length) return; const L=W[W.length-1], P=W[W.length-2]; L[1]=Math.max(c.t,P?P[1]+.05:c.t); }
function raceEvent(type,o){ if(!RACE) return; (RACE.ev=RACE.ev||[]).push({type,lap:RACE.lap,seg:RACE.seg||0,...o}); if(typeof tvEvent==='function') tvEvent(RACE.ev[RACE.ev.length-1]); }

// ---------------------------------------------------------------- tempo
let LASTDRAW=0, PTR_DOWN=false;
document.addEventListener('pointerdown',()=>{ PTR_DOWN=true; },true); ['pointerup','pointercancel'].forEach(e=>document.addEventListener(e,()=>{ setTimeout(()=>PTR_DOWN=false,60); },true));
function raceSpeedCore(ms){
  clearInterval(TIMER); TIMER=null; RACE_MS=ms; if(!RACE) return;
  if(ms>0&&!RACE.done){ RACE.tickMs=ms; let last=performance.now();
    if(RACE.frac==null||RACE.lap===0) { RACE.frac=1; }
    const tick=()=>{ if(!RACE||RACE.done){ clearInterval(TIMER); TIMER=null; return; } const now=performance.now(), dt=Math.min(400,now-last); last=now; if(REPLAY||RACE.hold) return;
      const I=segInfo(); let lapEnded=false, adv=dt/RACE.tickMs*(typeof raceTempo==='function'?raceTempo():1);
      while(adv>0){ const j=((RACE.seg||0)-1+NSEG)%NSEG, left=(1-RACE.frac)*I.w[j]; if(adv<left){ RACE.frac+=adv/I.w[j]; adv=0; break; } adv-=left; RACE.frac=1; const l=RACE.lap; segStep(); if(!RACE) return; if(RACE.done){ RACE.frac=1; break; } RACE.frac=0; if(RACE.lap!==l) lapEnded=true; if(!TIMER) break; }
      if(!PTR_DOWN&&(lapEnded||RACE.done||now-LASTDRAW>320)){ LASTDRAW=now; drawRace(); } };
    TIMER=setInterval(tick,33);
  } else if(RACE) RACE.tickMs=0;
  document.querySelectorAll('.speed button').forEach((b,i)=>b.classList.toggle('on', !!(SPEEDS[i] && SPEEDS[i][1]===ms)));
}

// ---------------------------------------------------------------- start
function engineInit(){
  const R=RACE; R.seg=0; R.frac=1; R.clk0=0; R.clk1=0; R.ev=[]; R.duels=[]; R.passes=0; R.noise={};
  R.cars.forEach(c=>{ c.wp=[[-(c.gridPos*.22)/track().base,0,0]]; c.lapT=track().base; c.rank=c.gridPos; });
}

const forstaV=()=>RACE.lap===1||RACE.lap===RACE.omLap;   // första varvet efter en stående start
function lapBegin(){
  const R=RACE, tr=track(), w=S.weekend.weather, I=segInfo();
  R._pre=LAPHOOKS.map(h=>h.pre?h.pre():null);
  if(R._startPending){ R._startPending=false; R.cars.forEach(c=>{ c.t+=c.startN||0; c.startN=0; }); raceEvent('start',{t:0}); }
  R.lap++;
  if(typeof raceWeatherAt==='function' && raceWeatherAt(R.lap)!=null){ const now=raceWeatherAt(R.lap), ahead=raceWeatherAt(Math.min(R.lap+5,R.laps)); w.rain=clamp(now+gauss()*.015,0,1); w.trend=(ahead-now)/5; }
  else { w.rain=clamp(w.rain+w.trend+gauss()*.01,0,1); if(Math.random()<.03) w.trend=Math.random()<tr.rain?rnd(.005,.04):rnd(-.04,-.005); if(w.rain===0&&w.trend<0) w.trend=0; }
  const run=R.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  run.forEach((c,idx)=>{ const d=D(c.id), tm=T(d.team), mine=d.team===S.teamId;
    if(mine) aiDecide(c,idx,run); else stratAI(c,idx,run);
    if(c.ers==null){ c.ers=100; c.ersMode=1; c.fuelMode=1; c.fuel=R.laps-R.lap+1; c.eAuto=true; }
    if(!mine||c.eAuto) energyAI(c,idx,run);
    const m=c.mode; c.mode=1; c.lapT=lapTimeFor(c,tr)+(c.dmg||0); c.mode=m; c.ren=c.lapT-(c.slump||0); c.lapT0=c.t; c.mw=0;
    const A=mine&&S.gar?carAttrs(slotOf(c.id)):tm.at; if(A){ const v=I.type.map(t=>t==='S'?A.top*.7+A.acc*.3:t==='F'?A.high*.6+A.mid*.4:A.low*.7+A.brk*.3), mean=v.reduce((s,x,i)=>s+x*I.w[i],0); c.sa=v.map((x,i)=>-(x-mean)*CAR_K*S_PER_PT*I.w[i]*1.6); }
    // öden på varvet: krasch eller tekniskt fel
    const crashP=.0007*(1+w.rain*4)*[1.6,1,.7][c.mode]*(c.wear>90?3:1)*(1.3-d.race/100*.6)*(forstaV()?4:1)*(typeof hasTrait==='function'&&hasTrait(d,'rut')?.75:1)*(typeof foNerv==='function'?foNerv(d):1), mechP=(100-tm.car.rel)*.00006*(mine?diffRelMul():1)*(c.ersMode===3?1.15:1);
    c.fate = !R.sc&&Math.random()<crashP ? {j:ri(0,NSEG-1),k:'crash'} : Math.random()<mechP ? {j:ri(0,NSEG-1),k:'mech'} : null;
    avLapp(c,idx,run);
  });
}

function ersFuel(c,j,type){
  const sc=RACE.sc||RACE.vsc; let add=0;
  if(sc){ c.ers=Math.min(100,c.ers+25/NSEG); c._ersEff=0; }
  else { const E=ERS_MODES[c.ersMode??1]; let eff=1, d=E.d/NSEG; if(d<0){ if(c.ers<-d*2) eff=clamp(c.ers/(-d*4),0,1); add+=E.t*eff*(type==='S'?1.7:.55)/NSEG*1.02; c.ers=clamp(c.ers+d*eff,0,100); } else { add+=E.t/NSEG; c.ers=clamp(c.ers+d,0,100); } c._ersEff=eff; }
  const F=FUEL_MODES[c.fuelMode??1]; let k=F.k*(RACE.sc?.45:RACE.vsc?.7:1); const fd=c.fuel-(RACE.laps-RACE.lap+1-j/NSEG);
  if(fd<0&&!sc){ add+=.6/NSEG; k*=.85; c._lico=true; } else { c._lico=false; if(!sc) add+=F.t/NSEG; }
  c.fuel=Math.max(0,c.fuel-k/NSEG); return add;
}

function scOut(kind){ const R=RACE; if(R.sc||(kind==='vsc'&&R.vsc)) return; if(kind==='sc'){ R.sc=ri(3,5); R.vsc=0; rlog('🟨 SAFETY CAR'); } else { R.vsc=2; rlog('🟨 Virtuell safety car'); }
  raceEvent(kind,{t:R.clk1}); if(TIMER&&!R.fastSim&&pauseOn('sc')&&myTeam().drivers.some(id=>{ const c=R.cars.find(x=>x.id===id); return c&&!c.out; })&&R.lap<R.laps){ R._scAsked=R.lap; pauseFor('sc',{}); }
  else if(TIMER&&!R.fastSim&&!pauseOn('sc')&&R.lap<R.laps) toast(`${kind==='sc'?'Säkerhetsbil ute':'Virtuell säkerhetsbil'}. Ett stopp kostar mindre tid nu.`); }

function advance(j){
  const R=RACE, tr=track(), I=segInfo(), w=I.w[j], ty=I.type[j], neutral=R.sc||R.vsc, wet=S.weekend.weather.rain;
  const run=R.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t), t0=new Map(run.map(c=>[c,c.t]));
  const last=j===NSEG-1, lane=(R.sc?tr.pit*.45:R.vsc?tr.pit*.6:tr.pit);
  run.forEach((c,i)=>{
    const d=D(c.id); c.pitSeg=0;
    // haverier
    if(c.fate&&c.fate.j===j){ const k=c.fate.k; c.fate=null; if(k==='crash'&&!R.sc){ c.out='Krasch'; c.outT=c.t; rlog(`💥 ${d.name} kraschar!`); raceEvent('crash',{a:c.id,t:c.t,wear:Math.round(c.wear||0)}); scOut(Math.random()<.6?'sc':'vsc'); return; }
      if(k==='mech'){ c.out=pick(['Motor','Hydraulik','Växellåda','ERS','Bromsar']); c.outT=c.t; rlog(`⚠️ ${d.name} bryter – ${c.out.toLowerCase()}.`); raceEvent('dnf',{a:c.id,t:c.t}); if(Math.random()<.25) scOut('vsc'); return; } }
    let t;
    if(R.sc){ if(i===0||!run.slice(0,i).some(x=>!x.out)) t=c.t+(tr.base+38)*w; else { const lead=run.find(x=>!x.out), target=lead.t+run.filter(x=>!x.out).indexOf(c)*.75; t=Math.max(c.t+(tr.base+13)*w,target); } ersFuel(c,j,ty); }
    else if(R.vsc){ t=c.t+(tr.base+14)*w; ersFuel(c,j,ty); }
    else {
      let s=c.lapT*w+(c.sa?c.sa[j]:0)+gauss()*.018+([-.35,0,.45][c.mode]??0)/NSEG+ersFuel(c,j,ty);
      const ah=i>0?run[i-1]:null, gap=ah&&!ah.out?t0.get(c)-t0.get(ah):9;
      if(gap<1.4&&!ah.pitSeg){ const k=1-gap/1.4; if(ty==='S'){ s-=(.045+.05*clamp((ah.ren??ah.lapT)-(c.ren??c.lapT),0,1.2)*Math.min(1,tr.ovt+.35))*k; } else { s+=(.016+(1.1-tr.ovt)*.026)*k; c.wear+=(.08+(1.1-tr.ovt)*.2)/NSEG*k; } }
      autoTac(c,run[i-1],run[i+1],j,t0,wet); if(c.tac&&c.tac.till>=R.lap*NSEG+j){ if(c.tac.k==='wait') s+=.012; if(c.tac.k==='def') s+=.02; } else c.tac=null;
      t=avMotor(c,j,s,run,t0);
    }
    c.mw+=[1.35,1,.7][c.mode]*(R.sc?.3:1)/NSEG;
    if(c.pitOut!=null&&j===0){ t+=c.pitOut; c.pitOut=null; c.pitSeg=2; }
    if(last&&c.pitNext){ t=pitStop(c,d,run,t,lane); } else wpAdd(c,R.lap-1+(j+1)/NSEG,t,c.pitSeg);
    c.t=t;
  });
  resolve(run.filter(c=>!c.out),j,tr,I,neutral,wet);
  // klockan följer ledaren
  const lead=run.filter(c=>!c.out).reduce((m,c)=>Math.min(m,c.t),1e12); R.clk0=R.clk1; if(lead<1e12) R.clk1=Math.max(R.clk1,lead);
}

function pitStop(c,d,run,t,lane){
  const R=RACE, tr=track(), tm=T(d.team), mine=d.team===S.teamId, crew=mine?S.staff.pit.r:tm.crew, from=c.tyre, ev=[]; let stat=2+(100-crew)*.025+Math.abs(gauss())*.25, issue=0;
  if(Math.random()<.06*(1.3-crew/100)){ issue=rnd(1.5,7); stat+=issue; ev.push(issue>4?'Hjulmuttern fastnade':'Strul med däckpistolen'); if(mine||issue>4) rlog(`Långsamt stopp för ${d.name} (${stat.toFixed(1)} s).`); }
  if(c.dmg){ stat+=4.2; ev.push('Ny framvinge'); c.dmg=0; c.repair=false; c.noses=(c.noses||0)+1; if(mine&&typeof rRadio==='function') rRadio(c.id,'Ny nos på. Balansen ska vara tillbaka nu.',{who:'eng',kind:'good'}); }
  const arr=t+lane*.5, mate=run.find(x=>x!==c&&D(x.id).team===d.team&&x._pitDone===R.lap); let stack=0; if(mate){ stack=Math.max(0,mate._boxFree+.6-arr); if(stack>.05) ev.push(`Dubbelstopp – väntade ${stack.toFixed(1)} s bakom ${code3(D(mate.id))}`); else stack=0; }
  const near=run.some(o=>o!==c&&o!==mate&&o._pitDone===R.lap&&Math.abs((o._boxFree||0)-(arr+stat))<.8); let unsafe=false;
  if(near&&Math.random()<.1*(1.4-crew/100)){ unsafe=true; c.penT=(c.penT||0)+5; ev.push('Osäkert depåsläpp – 5 s straff'); rlog(`⚖️ Osäkert depåsläpp av ${d.name} – 5 sekunders straff.`); }
  let served=0; if(c.penT>0&&!unsafe){ served=c.penT; c.penServed=(c.penServed||0)+served; c.penT=0; }
  const still=stat+stack+served, leave=arr+still; c._boxFree=leave;
  if(served&&(mine||c.rank<10)) rlog(`⚖️ ${d.name} avtjänar ${served} s straff i depån.`);
  c.tyre=c.pitNext; c.wear=c.w0=takeSet(c.id,c.tyre); c.age=-1; c.pits++; c.pitLap=R.lap; if(!c.used.includes(c.tyre)) c.used.push(c.tyre); c._pitDone=R.lap; c._pitStat=stat; c.pitNext=null; c.pitSeg=1; c.pitOut=lane*.5; c.warned=false; c.stuck=0;
  const rec={id:c.id,lap:R.lap,stat,stack,served,unsafe,from,to:c.tyre,ev,issue,lane}; R.pitLog=R.pitLog||[]; R.pitLog.unshift(rec); R.pitLog=R.pitLog.slice(0,60);
  if(!ev.length&&(!R.fastPit||stat<R.fastPit.stat)){ R.fastPit=rec; if(stat<2.15&&(mine||Math.random()<.5)) rlog(`⚡ Blixtsnabbt: ${surn(d.name)}s stopp på ${stat.toFixed(2)} s!`); }
  if(mine) rlog(`🔧 ${d.name} depå → ${COMPOUNDS[c.tyre].n} (${stat.toFixed(1)} s${stack?`, +${stack.toFixed(1)} s dubbelstopp`:''}${served?`, ${served} s straff`:''})`);
  wpAdd(c,R.lap,arr,1); wpAdd(c,R.lap,leave,1); raceEvent('pit',{a:c.id,t:arr,stat,issue,from,to:c.tyre}); return leave;
}

// ---------------------------------------------------------------- närkamper
const sigm = x => 1/(1+Math.exp(-x));
function rivalHeat(a,b){ return S.riv?(S.riv[[a,b].sort().join('|')]||0):0; }
function resolve(prev,j,tr,I,neutral,wet){
  const R=RACE, zon=I.zones[j]||0, res=[]; prev.sort((a,b)=>a.rank-b.rank);
  for(const c of prev){
    let pos=res.length;
    if(!neutral&&pos>0&&zon&&!forstaV()&&forsok(c,res[pos-1],j,tr,zon,wet)) { if(c.out) continue; const b=res[pos-1]; if(c.t<b.t){ res.splice(pos-1,0,c); onPass(c,b,pos-1,tr); continue; } }
    while(pos>0&&c.t<res[pos-1].t+(neutral?0:.12)){
      const b=res[pos-1];
      if(b.pitSeg||c.pitSeg){ if(c.t<b.t){ pos--; continue; } break; }                    // bilen framför är i depån
      if(avNu(b,j)){ if(c.t<b.t){ pos--; continue; } break; }                              // eller ute i avåkningszonen
      const ahead=c.t<b.t+.12; if(!ahead) break;
      const hold=()=>{ c.t=b.t+(neutral?.35:rnd(.14,.3)); syncWp(c); };
      if(neutral){ hold(); break; }
      const zone=zon||(!neutral&&tr.ovt>.1&&(b.ren??b.lapT)-(c.ren??c.lapT)>1.4?.22:0);             // med så mycket mer fart går det även utanför de vanliga ställena
      if(zone&&!(R.lap===R.omLap&&j<3)&&R.lap*NSEG+j>NSEG+2||forstaV()&&j<4){
        const r=tryPass(c,b,tr,zone||.6,wet);
        if(r==='pass'){ const ot=b.t; c.t=Math.min(c.t,ot-.04); b.t=Math.max(b.t,c.t+rnd(.2,.4)); syncWp(c); syncWp(b); pos--; c.stuck=0; b.stuck=0; onPass(c,b,pos,tr); continue; }
        if(r==='out') break;
        hold(); if(Math.random()<(b.lapT-c.lapT>.5?.03:.1)){ c.t+=rnd(.3,.9); syncWp(c); } c.stuck=(c.stuck||0)+1;
        if(D(c.id).team===S.teamId&&c.stuck===7) rlog(`📻 ${D(c.id).name}: "Jag kommer inte förbi ${surn(D(b.id).name)}!"`);
      } else hold();
      break;
    }
    if(c.out) continue; res.splice(pos,0,c);
  }
  res.forEach((c,i)=>{ c.rank=i; });
  // dueller: bilar som hänger ihop en stund
  const D0=R.duels||[]; R.duels=[]; if(!neutral) for(let i=1;i<res.length;i++){ const a=res[i], b=res[i-1], g=a.t-b.t; if(g<.75&&!a.pitSeg&&!b.pitSeg){ const old=D0.find(x=>x.a===a.id&&x.b===b.id); R.duels.push({a:a.id,b:b.id,n:(old?old.n:0)+1,g,pos:i}); const du=R.duels[R.duels.length-1]; if(du.n===NSEG&&(i<=6||[a,b].some(x=>D(x.id).team===S.teamId))) raceEvent('duel',{a:a.id,b:b.id,pos:i,t:a.t}); if(du.n===NSEG*2&&S.riv) heatUp(a.id,b.id,3); } }
}
// inom 0,8 sekunder får föraren ett läge att försöka. Det lyckas långt ifrån alltid: annars stannar han bakom, och ibland bromsar han för sent
const FORSOK=.8;
function forsok(c,b,j,tr,zone,wet){
  const R=RACE, gap=c.t-b.t, nu=R.lap*NSEG+j; if(gap<.12||gap>FORSOK||c.pitSeg||b.pitSeg||b.out||c.pitNext||avNu(c,j)||avNu(b,j)||(c.fskNu||0)>nu) return false;
  const pace=(b.ren??b.lapT)-(c.ren??c.lapT), vill=clamp(.05+.42*(pace+.1),.02,.55)*(1-gap*.45)*[1.35,1,.4][c.mode]*Math.min(1,.2+tr.ovt)*Math.min(1,zone*1.5)*.85; if(Math.random()>vill) return false;
  c.fskNu=nu+5; R.forsok=(R.forsok||0)+1; const p=passProb(c,b,tr,zone,wet)*(1-gap*.55); c.fsk={b:b.id,t0:c.t-4.5,t1:c.t+3.5};
  if(Math.random()<contactProb(c,b,zone,wet)){ contact(c,b); return true; }
  if(Math.random()<p){ const m=b.t+gap*.45; c.t=m-.05; b.t=Math.max(b.t,m+rnd(.12,.25)); syncWp(c); syncWp(b); c.stuck=0; b.stuck=0; return true; }
  const da=D(c.id), db=D(b.id), mitt=da.team===S.teamId||db.team===S.teamId, vid=Math.random()<.24; c.fsk.vid=vid; c.stuck=(c.stuck||0)+2;
  if(vid){ c.t+=rnd(.3,.8); syncWp(c); } else { c.t=Math.max(c.t-.4,b.t+rnd(.15,.32)); syncWp(c); if(Math.random()<.35){ b.t+=.05; syncWp(b); } }
  if((mitt||c.rank<4&&Math.random()<.5)&&(c.fskL??-9)<=R.lap-2){ c.fskL=R.lap; rlog(vid?`${da.name} bromsar för sent i ett försök på ${db.name} och tappar tid.`:pick([`${da.name} försöker på ${db.name} men kommer inte förbi.`,`${db.name} stänger dörren för ${da.name}.`,`${da.name} sticker in nosen bredvid ${db.name} men får backa ur.`])); raceEvent('forsok',{a:c.id,b:b.id,pos:c.rank,t:c.t,vid}); }
  return true; }
function passProb(a,b,tr,zone,wet){                                      // chans att ta sig förbi i nästa inbromsning
  const da=D(a.id), db=D(b.id), first=forstaV(), ease=Math.min(1.08,tr.ovt), At=T(da.team).at, Bt=T(db.team).at;
  const ren=(b.ren??b.lapT)-(a.ren??a.lapT), pace=clamp(ren*.85+(b.lapT-a.lapT)*.15+(a.wear<b.wear&&ren>0?(b.wear-a.wear)*.006:0),-1.5,3.2), heat=rivalHeat(a.id,b.id);
  const over=r3sm(.3,1.9,pace), lat=Math.pow(ease,1.25), svar=Math.pow(ease,.3)*(tr.ovt<.1?.16:1), bana=r3mix(lat,svar,over), lag=da.team===db.team&&da.team!==S.teamId&&pace>.45; // stor fartskillnad betyder mer än hur svår banan är
  let z=-2.95+1.7*pace-(pace<.35?2.2*(.35-pace):0)+((At&&Bt)?(At.top-Bt.top)*.07:0)+(da.race-db.race)*.035+(a.ersMode===3?.85*(a._ersEff??1):a.ersMode===2?.3*(a._ersEff??1):0)-(b.ersMode>=2?.45*(b._ersEff??1):0)+(a.mode===0?.25:a.mode===2?-.5:0)+(wet>.3?.35:0)+heat*.004;
  if(a.tac){ if(a.tac.k==='lunge') z+=1.15; if(a.tac.k==='wait') z+=pace>.35?.35:-.6; } if(b.tac){ if(b.tac.k==='def') z-=1.05-.6*over; if(b.tac.k==='let') z+=4; }
  if(first) z+=.9;
  if(pace>.2) z+=Math.min(.9,(a.stuck||0)*.035);                              // föraren blir otålig och tar större risker
  if(lag) z+=2.4;                                                            // AI-stallen släpper fram den snabbare stallkamraten
  if(b.tac&&b.tac.k==='let') zone=Math.max(zone,1);
  return clamp(sigm(z)*(lag?Math.max(bana,.5):bana)*zone*(first?1.4:1),0,.97);
}
function contactProb(a,b,zone,wet){ const first=forstaV(), heat=rivalHeat(a.id,b.id), lunge=a.tac&&a.tac.k==='lunge', def=b.tac&&b.tac.k==='def'; return .0013*zone/.8*(lunge?3.2:1)*(def?1.7:1)*(1+heat/45)*(wet>.3?1.8:1)*(first?1.6:1); }
// Taktiken i närkamp sköter förarna själva: varje alternativ räknas igenom och det bästa väljs.
// Vinsten är platsen (mer värd i poäng och mot slutet), priset är risken för kontakt och tiden det kostar.
const TAC_RISK=28;
function autoTac(c,fram,bak,j,t0,wet){
  const R=RACE, nu=R.lap*NSEG+j; if(c.tac&&c.tac.till>nu) return; c.tac=null; if(forstaV()||c.pitSeg) return; const tr=track(), kvar=clamp((R.laps-R.lap)/R.laps,0,1), nara=(x,y)=>x&&y&&!x.out&&!y.out&&!x.pitSeg&&!y.pitSeg&&t0.get(y)-t0.get(x)<.75, varde=pl=>(pl<10?1.25:.85)*(1+.7*(1-kvar)), Z=.4, prova=(k,f)=>{ c.tac=k?{k,till:nu+3}:null; const u=f(); c.tac=null; return u; };
  const anf=nara(fram,c), fsv=nara(c,bak); if(!anf&&!fsv) return; let bk=null, bu=-1e9; const pl=c.rank||0;
  for(const k of [null,...(anf?['lunge','wait']:[]),...(fsv?['def','let']:[])]){ const u=prova(k,()=>{ let u=0; if(anf) u+=passProb(c,fram,tr,Z,wet)*varde(pl-1)-contactProb(c,fram,Z,wet)*TAC_RISK; if(fsv) u-=passProb(bak,c,tr,k==='let'?1:Z,wet)*varde(pl)*(k==='let'?.0:1)+contactProb(bak,c,Z,wet)*TAC_RISK; if(k==='def') u-=.02; if(k==='wait') u-=.004; if(k==='let') u=(bak.wear+25<c.wear&&c.lapT-bak.lapT>1.7&&c.lapT-bak.lapT<9)?.05:-9; return u; }); if(u>bu+1e-6){ bu=u; bk=k; } }
  if(bk) c.tac={k:bk,till:nu+(bk==='let'?6:3),auto:1};
}
function tryPass(a,b,tr,zone,wet){
  const p=passProb(a,b,tr,zone,wet), cp=contactProb(a,b,zone,wet);
  if(Math.random()<cp){ contact(a,b); if(a.out) return 'out'; return 'hold'; }
  return Math.random()<p?'pass':'hold';
}
function contact(a,b){
  const R=RACE, da=D(a.id), db=D(b.id); if(S.riv) heatUp(a.id,b.id,14); raceEvent('contact',{a:a.id,b:b.id,t:a.t});
  if(Math.random()<.2){ const v=Math.random()<.65?a:b; v.out='Krasch'; v.outT=v.t; rlog(`💥 ${da.name} och ${db.name} kolliderar – ${D(v.id).name} är ute!`); raceEvent('crash',{a:v.id,b:(v===a?b:a).id,t:v.t,wear:Math.round(v.wear||0)}); scOut(Math.random()<.55?'sc':'vsc'); }
  else { rlog(`💥 Kontakt mellan ${da.name} och ${db.name}.`); const v=Math.random()<.7?a:b; fxDamage(v,v===a?b:a,true); a.t+=rnd(.8,2.5); syncWp(a); }
  if(Math.random()<.45){ const f=a; if(!f.out){ f.penT=(f.penT||0)+10; } }
}
function onPass(c,b,pos,tr){
  const R=RACE; R.passes++; c.gained=(c.gained||0)+1; const mine=D(c.id).team===S.teamId||D(b.id).team===S.teamId; if(S.riv) heatUp(c.id,b.id,pos<10?1.6:.7);
  if((mine&&!forstaV())||(pos<10&&!forstaV()&&(pos<3||Math.random()<.35))) rlog(`${D(c.id).name} kör om ${D(b.id).name} om P${pos+1}${tr.ovt<.35?' – en sällsynt omkörning här!':''}${c.ersMode===3?' (overtake-läge)':''}`);
  { const du=(R.duels||[]).find(x=>x.a===c.id&&x.b===b.id); raceEvent('pass',{a:c.id,b:b.id,pos:pos+1,t:c.t,mine,hur:{ea:c.ersMode,eb:b.ersMode,dw:Math.round((b.wear||0)-(c.wear||0)),ta:c.tac?c.tac.k:null,tb:b.tac?b.tac.k:null,n:du?du.n:0,pace:+(b.lapT-c.lapT).toFixed(2)}}); }
}
// ---------------------------------------------------------------- varvslut
function lapEnd(){
  const R=RACE, tr=track(), w=S.weekend.weather, last=R.lap>=R.laps;
  R.cars.forEach(c=>{ if(c.out||c.lapT0==null) return; const d=D(c.id), mine=d.team===S.teamId, lap=c.t-c.lapT0; c.last=lap; c.age++;
    if(!R.sc&&!R.vsc&&c.pitLap!==R.lap&&lap<c.best){ c.best=lap; if(lap<R.fastest.t){ const o=R.fastest.id; R.fastest={t:lap,id:c.id}; if(R.lap>5&&o!==c.id) raceEvent('fl',{a:c.id,t:c.t,v:lap}); } }
    if(c.pitLap!==R.lap) c.wear+=wearRate(c.id,c.tyre)*c.mw*(COMPOUNDS[c.tyre].dry&&w.rain>.2?1.5:1)*(!COMPOUNDS[c.tyre].dry&&w.rain<.15?1.8:1);
    if(mine&&!R.fastSim){ const fd=fuelDelta(c); if(fd<.15&&!c._fw){ c._fw=1; rlog(`📻 Ingenjör → ${surn(d.name)}: Bränslet är knappt (${fd>=0?'+':''}${fd.toFixed(2)} varv) – kör snålt.`); } if(fd>.4) c._fw=0; if(c.ers<8&&c.ersMode>=2&&!c._ew){ c._ew=1; rlog(`📻 ${surn(d.name)}: Batteriet är tomt!`); } if(c.ers>30) c._ew=0; } });
  if(R.sc){ if(--R.sc<=0){ R.sc=0; rlog('🟩 Safety car går in – racing igen!'); raceEvent('green',{t:R.clk1}); } } else if(R.vsc){ if(--R.vsc<=0){ R.vsc=0; rlog('🟩 VSC avslutad.'); } }
  if(!R.sc&&!R.vsc) R._scAsked=0;
  if(R.lap===R.laps-1) raceEvent('lastlap',{t:R.clk1});
  if(!last){ LAPHOOKS.forEach((h,i)=>h.post&&h.post(R._pre[i])); return; }
  LAPHOOKS.forEach((h,i)=>{ if(h.when==='pre'&&h.post) h.post(R._pre[i]); }); R.cars.forEach(c=>{ if(c.out&&c.outT==null) c.outT=c.t; });
  const win=R.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t)[0]; finishRace(); if(win) raceEvent('win',{a:R.result[0],t:win.t});
  LAPHOOKS.forEach((h,i)=>{ if(h.when!=='pre'&&h.post) h.post(R._pre[i]); });
}
function segStep(){
  const R=RACE; if(!R||R.done) return; if(!R.seg) lapBegin();
  if(!R.cars.some(c=>!c.out)){ finishRace(); return; }
  advance(R.seg); R.seg=(R.seg+1)%NSEG; if(!R.seg) lapEnd();
}
function simLap(){ if(!RACE||RACE.done) return; do segStep(); while(RACE&&!RACE.done&&RACE.seg); if(RACE) RACE.frac=1; }

// ---------------------------------------------------------------- AI-STRATEGER
const STRAT_T={ jagare:{n:'Jägaren',d:'Går in tidigt för att undercutta.',und:.8,gam:.4,calm:.2}, spelare:{n:'Spelaren',d:'Chansar på väder och safety car.',und:.45,gam:.85,calm:.3}, isen:{n:'Isen',d:'Håller sig till planen och täcker rivaler.',und:.2,gam:.15,calm:.9}, vagen:{n:'Långköraren',d:'Stannar ute länge och kommer starkt på slutet.',und:.1,gam:.4,calm:.6} };
function stratOf(tid){ return Object.keys(STRAT_T)[hashStr(tid+'strateg')%4]; }
function wearRate(id,k){ const d=D(id), tr=track(); return COMPOUNDS[k].wear*tr.wear*(1.25-d.tyre/200)*tyreCare(T(d.team)); }
const wearLoss = w => Math.pow(w/100,2.2)*3.2+(w>85?(w-85)*.15:0);
function stintCost(id,k,n,w0=0){ const r=wearRate(id,k); let s=0; for(let i=0;i<n;i++) s+=COMPOUNDS[k].pace+wearLoss(w0+r*i)+(i===0?1:0); return s; }
function planFor(id,gridPos){
  const tr=track(), L=tr.laps, S_=STRAT_T[stratOf(D(id).team)], K=['S','M','H'], loss=tr.pit+2.4, C={}; K.forEach(k=>{ C[k]=[0]; const r=wearRate(id,k)*1.08; let s=0; for(let n=1;n<=L;n++){ s+=COMPOUNDS[k].pace+wearLoss(r*(n-1))+(n===1?1:0); C[k][n]=s; } });
  const ms=tr.maxStint||99, out=[]; const st=gridPos>9?['M','H','S']:['M','S','H'];
  const add=(seq,laps)=>{ let c=0; for(let i=0;i<seq.length;i++){ if(laps[i]>ms||laps[i]<4) return; c+=C[seq[i]][laps[i]]; } c+=(seq.length-1)*(loss+1.2+(1.2-Math.min(1.1,tr.ovt))*4); c+=Math.max(0,seq.length-1-((tr.tyre&&tr.tyre.stops)||1))*7.5; if(seq[0]==='S') c+=1.5; out.push({seq,laps,c}); };
  st.forEach(a=>K.forEach(b=>{ if(a!==b){ let best=null; for(let n=6;n<=L-6;n+=1){ if(n>ms||L-n>ms) continue; const c=C[a][n]+C[b][L-n]; if(!best||c<best.c) best={n,c}; } if(best) add([a,b],[best.n,L-best.n]); }
    K.forEach(c3=>{ if(new Set([a,b,c3]).size<2||[a,b,c3].filter(x=>x==='H').length>2) return; let best=null; for(let n=5;n<L-10;n+=3) for(let m=5;m<L-n-4;m+=3){ if(n>ms||m>ms||L-n-m>ms) continue; const c=C[a][n]+C[b][m]+C[c3][L-n-m]; if(!best||c<best.c) best={n,m,c}; } if(best) add([a,b,c3],[best.n,best.m,L-best.n-best.m]); }); }));
  if(!out.length){ const p=presetPlan(bestStops()); return p; }
  out.forEach(o=>o.v=o.c+Math.abs(gauss())*(gridPos>9?5:2.5)*(1+S_.gam)); out.sort((x,y)=>x.v-y.v); const o=out[0]; let acc=0; const stops=[];
  for(let i=0;i<o.seq.length-1;i++){ acc+=o.laps[i]; stops.push({lap:clamp(acc+ri(-1,1)-(S_.und>.6?1:0)+(S_.n==='Långköraren'?2:0),4,L-4),c:o.seq[i+1]}); }
  return {start:o.seq[0],stops};
}
aiStartTyre=function(i){ const w=S.weekend.weather.rain; if(w>.6) return 'W'; if(w>.2) return 'I'; const id=S.weekend.grid[i]; try{ const p=planFor(id,i); (S.weekend.aiPlan=S.weekend.aiPlan||{})[id]=p; return p.start; }catch(e){ return 'M'; } };
function stratAI(c,idx,run){
  const d=D(c.id), P=STRAT_T[stratOf(d.team)], w=S.weekend.weather.rain, R=RACE, left=R.laps-R.lap, dry=COMPOUNDS[c.tyre].dry, ms=track().maxStint; if(c.pitNext) return;
  const plan=c.aiPlan, nxt=plan&&plan.stops.find(s=>!s.done), ah=run[idx-1], bh=run[idx+1], gA=ah?c.t-ah.t:99, gB=bh?bh.t-c.t:99;
  const box=(k,why)=>{ c.pitNext=k; if(nxt) nxt.done=true; if(why){ c.why=why; if(idx<12&&!R.fastSim) rlog(why); } };
  const dryFor=()=>left<=17?'S':left<=33?'M':'H', soon=raceWeatherAt(R.lap+2)??w;
  // väder: spelarna chansar, isen väntar på bekräftelse
  if(dry&&w>(.24-P.gam*.07)&&!(soon<.12&&P.gam>.6)) return box(w>.65?'W':'I');
  if(dry&&soon>.3&&w>.08&&P.gam>.6&&Math.random()<.5&&left>4) return box('I',`🎲 ${T(d.team).name} chansar tidigt på intermediates med ${surn(d.name)}.`);
  if(c.tyre==='I'&&w>.65) return box('W'); if(c.tyre==='W'&&w<.5&&w>=.12) return box('I');
  if(!dry&&w<(.09+P.gam*.06)&&left>3) return box(dryFor());
  if(!dry) return;
  const tgt=wearRate(c.id,c.tyre)*Math.max(3,c.age)*1.08+(c.w0||0);                       // håll slitaget nära planen
  c.mode = c.wear>tgt*1.12&&c.wear>25?2:(gA<1.2&&c.wear<tgt)?0:(left<9&&c.wear<60)?0:1;
  const other=()=>{ const rest=plan?plan.stops.filter(s=>!s.done&&s!==nxt):[], len=(rest[0]?rest[0].lap:R.laps)-R.lap;   // mjukaste däcket som håller stinten ut
    const ok=k=>wearRate(c.id,k)*len<=84; let k=nxt&&ok(nxt.c)?nxt.c:['S','M','H'].find(ok)||'H';
    if(!rest.length&&!c.used.some(t=>t!==k&&COMPOUNDS[t].dry)) k=k==='H'?'M':k==='M'?(ok('S')?'S':'H'):'M'; return k; };
  const need=c.used.filter(t=>COMPOUNDS[t].dry).length<2&&!c.used.some(t=>!COMPOUNDS[t].dry);
  if(ms&&c.age>=ms-1&&left>2) return box(other());
  if((R.sc||R.vsc)&&left>5&&c.age>5){ const due=nxt?nxt.lap-R.lap:99; if((due<=(R.sc?13:7)||c.wear>42)&&Math.random()<(idx<2?.55+P.gam*.35:.88)) return box(other()); }
  if(nxt){
    const due=nxt.lap-R.lap;
    if(due<=0||c.wear>86) return box(other());
    if(!R.sc&&!R.vsc&&due<=5&&c.age>7){
      if(ah&&gA<2.4&&gA>.15&&ah.pitLap!==R.lap-1&&c.wear>26&&Math.random()<P.und*.2) return box(other(),`🧠 ${T(d.team).name} försöker sig på en undercut med ${surn(d.name)} mot ${surn(D(ah.id).name)}.`);
      const cov=run.concat(R.cars).find(x=>x.pitLap===R.lap-1&&x!==c&&!x.out&&x.t-c.t>0&&x.t-c.t<track().pit+5&&x.rank>c.rank); if(cov&&due<=4&&Math.random()<P.calm*.3) return box(other(),`🧠 ${T(d.team).name} svarar direkt och täcker ${surn(D(cov.id).name)}.`);
    }
  } else if((c.wear>88&&left>4)||(need&&left<=8&&left>1)) return box(need?(c.tyre==='M'?'H':'M'):dryFor());
}

// ---------------------------------------------------------------- racestart
startRace=(function(orig){ return function(){
  S.weekend.aiPlan={}; orig(); if(!RACE) return; engineInit();
  RACE.cars.forEach(c=>{ if(D(c.id).team!==S.teamId){ const p=S.weekend.aiPlan[c.id]; if(p&&p.start===c.tyre) c.aiPlan={start:p.start,stops:p.stops.map(s=>({...s}))}; c.ers=100; } });
  drawRace();
}; })(startRace);
