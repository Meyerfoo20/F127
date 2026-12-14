// ================= F1 27 Manager – Träning (setup), komponenter & straff, sprinthelger =================

// ---------------------------------------------------------------- 1. TRÄNING / SETUP
const FP_MIN = 60;
const PROGRAMS = {
  setup:{n:'Setupkörning', ic:'🔧', min:15, d:'Föraren testar inställningarna – det gröna fönstret krymper mot idealet.'},
  long: {n:'Långkörning',  ic:'⏱️', min:20, d:'Racefart & däckslitage – ger bättre racetempo (upp till −0,18 s/varv).'},
  qsim: {n:'Kvalsimulering',ic:'🚀', min:10, d:'Lätt bil, nya däck – ger kvaltempo (upp till −0,12 s).'}
};
function fpSessions(){ return S.weekend.sprint ? 1 : 3; }
function setupInitExtra(){
  const w=S.weekend;
  // reparera sparningar där träningen redan ätit mediumset (träningen ska inte röra racets set)
  if(w && w.stage==='practice' && !w._mfix && w.alloc){ w._mfix=1; myTeam().drivers.forEach(id=>{ const a=w.alloc[id], u=w.usedSets&&w.usedSets[id]; if(a){ a.M=Math.max(a.M,ALLOC.M); if(u) u.M=[]; } }); }
  if(!w || w._fp2) return; w._fp2=1; w.fp=1;
  Object.entries(w.setup).forEach(([id,s])=>{
    if(s.target){ s.known=SETUP_PARAMS.map(()=>[0,100]); s.min=FP_MIN; s.lr=0; s.qs=0; s.plog=[]; }
    else { s.lr=ri(40,85); s.qs=ri(40,85); }
  });
}
openWeekend = (function(orig){ return function(){ orig(); if(S.weekend){ setupInitExtra(); puWeekendAI(); save(); } }; })(openWeekend);

setupBonus = function(id){
  const s=S.weekend&&S.weekend.setup[id]; if(!s) return 0;
  let b=(setupConf(id)/100)*0.55;
  if(RACE && S.weekend.stage==='race') b+=(s.lr||0)/100*0.18;
  else if(S.weekend.stage==='quali'||S.weekend.stage==='squali') b+=(s.qs||0)/100*0.12;
  else if(S.weekend.stage==='sprint') b+=(s.lr||0)/100*0.18;
  return b;
};

function fbFor(s,i){ const diff=s.vals[i]-s.target[i]; const a=Math.abs(diff); if(a<5) return '✔ Perfekt'; const dir=diff>0?'▼ sänk':'▲ höj'; return (a>25?'Mycket ':a>12?'':'Lite ')+dir; }
function runProgram(id,k){
  setupInitExtra();
  const s=S.weekend.setup[id], p=PROGRAMS[k], d=D(id), tm=myTeam(); if(s.min<p.min) return toast('Inte tillräckligt med tid kvar i passet.');
  s.min-=p.min;
  const acc = S.staff.eng.r/100*0.5 + tm.fac.sim*0.06 + (d.age>=26?0.08:0);
  if(k==='setup'){
    const f = 0.66 - acc*0.32;
    s.known = s.known.map(([lo,hi],i)=>{ const w=Math.max(6,(hi-lo)*f); let c=s.target[i]+gauss()*w*0.22; let nlo=clamp(c-w/2,0,100-w), nhi=nlo+w;
      if(s.target[i]<nlo){ nlo=s.target[i]-1; nhi=nlo+w; } if(s.target[i]>nhi){ nhi=s.target[i]+1; nlo=nhi-w; }
      return [Math.max(0,Math.round(nlo)),Math.min(100,Math.round(nhi))]; });
    s.fb=s.vals.map((v,i)=>fbFor(s,i)); s.conf=setupConf(id);
    s.plog.unshift(`FP${S.weekend.fp} · Setupkörning – ${Math.round(s.conf)}% förtroende`);
  } else if(k==='long'){ const g=Math.round(30*(1+tm.fac.sim*0.06)+ri(-4,4)); s.lr=Math.min(100,s.lr+g); s.plog.unshift(`FP${S.weekend.fp} · Långkörning – racedata ${s.lr}%`); }   // träningsset lämnas tillbaka – racets tilldelning rörs inte
  else { const g=Math.round(45+ri(-5,5)); s.qs=Math.min(100,s.qs+g); s.plog.unshift(`FP${S.weekend.fp} · Kvalsimulering – kvaldata ${s.qs}%`); }
  puWear(id, k==='long'?0.5:0.25);  // träning: bara lite slitage (motorlivslängden räknar redan med träningsmil)
  save(); render();
}
function setupMid(id){ const s=S.weekend.setup[id]; s.vals=s.known.map(([lo,hi])=>Math.round((lo+hi)/2)); s.conf=setupConf(id); save(); render(); }
function setVal(id,i,v){ const s=S.weekend.setup[id]; s.vals[i]=+v; const el=document.getElementById(`sv_${id}_${i}`); if(el) el.textContent=v; }
function nextSession(){
  const w=S.weekend; if(w.fp<fpSessions()){ w.fp++; Object.values(w.setup).forEach(s=>{ if(s.target) s.min=FP_MIN; }); toast(`FP${w.fp} har börjat`); save(); render(); }
  else toQuali();
}
practiceScreen = function(){
  setupInitExtra();
  const tm=myTeam(), w=S.weekend, N=fpSessions();
  const sess=`<div class="fp-tabs">${Array.from({length:N},(_,i)=>`<span class="${w.fp===i+1?'on':w.fp>i+1?'done':''}">FP${i+1}</span>`).join('')}${w.sprint?'<span class="spr">SPRINTHELG · 1 träningspass</span>':''}</div>`;
  const cards=tm.drivers.map(id=>{ const d=D(id), s=w.setup[id], c=setupConf(id);
    const rows=SETUP_PARAMS.map((p,i)=>{ const [lo,hi]=s.known[i]; const fb=s.fb?s.fb[i]:'–';
      const cls=!s.fb?'':fb.startsWith('✔')?'ok':fb.startsWith('Mycket')?'bad':fb.startsWith('Lite')?'near':'mid';
      return `<div class="su-row"><label>${p}</label><div class="su-track"><i class="su-win" style="left:${lo}%;width:${hi-lo}%"></i><input type="range" min="0" max="100" value="${s.vals[i]}" oninput="setVal('${id}',${i},this.value)" onchange="S.weekend.setup['${id}'].conf=setupConf('${id}');save()"></div><b id="sv_${id}_${i}">${s.vals[i]}</b><em class="fbk ${cls}">${fb}</em></div>`; }).join('');
    const pr=Object.entries(PROGRAMS).map(([k,p])=>`<button class="prog" ${s.min<p.min?'disabled':''} onclick="runProgram('${id}','${k}')" title="${p.d}"><span>${p.ic}</span><b>${p.n}</b><small>${p.min} min</small></button>`).join('');
    const gb=(l,v,col)=>`<div class="su-g"><span>${l}</span><i><b style="width:${v}%;background:${col}"></b></i><em>${Math.round(v)}%</em></div>`;
    return `<section class="pcard su" style="--tc:${tm.color}">
      <div class="pc-h">${helmetSVG(d,64)}<div><small>FP${w.fp} · ${d.age<23?'Rookie – ger grövre feedback':'Erfaren – exakt feedback'}</small><b>${d.name}</b>
        <div class="su-time"><i><b style="width:${s.min/FP_MIN*100}%"></b></i><span>${s.min} min kvar</span></div></div>
        ${ring(c,100,c>80?'#36c24a':c>55?'#ffd400':'#e10600',78,Math.round(c)+'%','setup')}</div>
      ${rows}
      <div class="su-acts"><button class="sm" onclick="setupMid('${id}')">🎯 Ställ in mitt i fönstren</button></div>
      <div class="su-progs">${pr}</div>
      ${gb('Racedata (långkörning)',s.lr,'#3d9bff')}${gb('Kvaldata (kvalsim)',s.qs,'#b14cff')}
      <div class="su-log">${(s.plog||[]).slice(0,3).map(x=>`<small>${x}</small>`).join('')}</div>
    </section>`; }).join('');
  const last = w.fp>=N;
  return `${sess}<div class="prac">${cards}
   <section class="pinfo card"><h2>Pass FP${w.fp} av ${N}</h2>
     <p>Varje förare har <b>${FP_MIN} minuter</b> per pass. Det <b style="color:#36c24a">gröna fönstret</b> visar var idealet ligger – det krymper för varje setupkörning. Långkörningar ger racetempo, kvalsimuleringar ger kvaltempo.</p>
     <p class="small">Simulator ${tm.fac.sim}/5 och tävlingsingenjör ${S.staff.eng.r} avgör hur snabbt fönstret krymper.</p>
     ${puPanel()}
     <button class="primary big glow wide" onclick="nextSession()">${last?(w.sprint?'Till sprintkvalet ▶':'Gå till kvalificering ▶'):`Avsluta FP${w.fp} – starta FP${w.fp+1} ▶`}</button></section></div>`;
};

// ---------------------------------------------------------------- 3. KOMPONENTER, TILLFÖRLITLIGHET & STRAFF
const PU = { ice:{n:'Motor (ICE)',lim:4,life:6.2}, ers:{n:'ERS',lim:4,life:6.2}, gb:{n:'Växellåda',lim:5,life:5.0} };
function puOf(id){ S.pu=S.pu||{}; if(!S.pu[id]||S.pu[id].s!==S.season){ S.pu[id]={s:S.season,ice:{n:1,w:0},ers:{n:1,w:0},gb:{n:1,w:0}}; } return S.pu[id]; }
function puWear(id, laps){ const p=puOf(id), L=track().laps; Object.keys(PU).forEach(k=>{ p[k].w=Math.min(100,p[k].w+100/(PU[k].life*L)*laps); }); }
function puPenaltyFor(id,k){ const n=puOf(id)[k].n+1, lim=PU[k].lim; return n<=lim?0:(n===lim+1?10:5); }
function puFit(id,k,silent){
  const p=puOf(id); const pen=puPenaltyFor(id,k);
  p[k].n++; p[k].w=0;
  if(pen){ S.weekend.gridPen=S.weekend.gridPen||{}; S.weekend.gridPen[id]=(S.weekend.gridPen[id]||0)+pen; }
  if(!silent){ news(`🔩 Ny ${PU[k].n.toLowerCase()} för ${D(id).name}${pen?` – ${pen} platsers nedflyttning`:''}.`); save(); render(); }
  return pen;
}
function puAsk(id,k){
  const pen=puPenaltyFor(id,k), d=D(id), p=puOf(id)[k];
  uiModal({icon:'🔩',sub:'KOMPONENTER · '+d.name.toUpperCase(),title:`Montera ny ${PU[k].n.toLowerCase()}?`,
    html:`Nuvarande: nr ${p.n} av ${PU[k].lim} tillåtna · slitage ${Math.round(p.w)}%.<br>${pen?`<b style="color:#ff6b61">Över säsongens gräns – ${pen} platsers nedflyttning på startgriden.</b>`:'Inom gränsen – inget straff.'}<br><span class="small">Slitna delar ökar risken för motorhaveri under racet.</span>`,
    buttons:[{t:'Montera ny',cls:pen?'danger':'primary',fn:()=>puFit(id,k)},{t:'Avbryt'}]});
}
function puPanel(){
  const tm=myTeam();
  return `<div class="pu"><h3>🔩 Komponenter <small>säsong ${S.season}</small></h3>${tm.drivers.map(id=>{ const p=puOf(id);
    return `<div class="pu-d"><b>${D(id).name.split(' ').slice(-1)}</b>${Object.entries(PU).map(([k,c])=>{ const w=p[k].w, col=w>85?'#e10600':w>65?'#ffb020':'#36c24a';
      return `<div class="pu-c" onclick="puAsk('${id}','${k}')" title="Klicka för att montera ny"><span>${c.n}</span><i><b style="width:${w}%;background:${col}"></b></i><em class="${p[k].n>=c.lim?'lim':''}">${p[k].n}/${c.lim}</em></div>`; }).join('')}</div>`; }).join('')}
   ${tm.drivers.some(id=>Object.values(puOf(id)).some(c=>c.w>85))?'<div class="pu-pen">⚠️ Kraftigt sliten komponent – hög risk för haveri. Klicka för att byta.</div>':''}
   ${S.weekend&&S.weekend.gridPen?Object.entries(S.weekend.gridPen).filter(([id])=>D(id).team===S.teamId).map(([id,v])=>`<div class="pu-pen">⚖️ ${D(id).name.split(' ').slice(-1)}: ${v} platser bak på griden</div>`).join(''):''}</div>`;
}
function puWeekendAI(){
  if(!S.weekend||S.weekend._pu) return; S.weekend._pu=1;
  Object.values(S.drivers).filter(d=>d.team&&d.team!==S.teamId).forEach(d=>{ const p=puOf(d.id); Object.keys(PU).forEach(k=>{ const over=p[k].n>=PU[k].lim; if((!over && (p[k].w>84 || (p[k].w>70 && Math.random()<0.05))) || (over && p[k].w>93)) puFit(d.id,k,true); }); });
}
// slitage, haverier och straff per varv
simLap = (function(orig){ return function(){
  if(!RACE||RACE.done) return orig();
  const before=new Set(RACE.cars.filter(c=>!c.out).map(c=>c.id));
  orig();
  if(!RACE) return;
  const tr=track(), L=RACE.laps;
  RACE.cars.forEach(c=>{
    if(c.out || !before.has(c.id)) return; const d=D(c.id), mine=d.team===S.teamId, p=puOf(c.id), tm=T(d.team);
    const f=[1.25,1,0.85][c.mode]??1;
    Object.keys(PU).forEach(k=>{ p[k].w=Math.min(100,p[k].w+100/(PU[k].life*track().laps)*f*(RACE.sc?0.4:1)); });
    if(RACE.done) return;
    // haveri – ökar kraftigt med slitage
    for(const k of Object.keys(PU)){ const w=p[k].w; const pf=0.00002+0.0013*Math.pow(Math.max(0,(w-68)/32),2)*(1.35-tm.car.rel/100);
      if(Math.random()<pf){ c.out={ice:'Motorhaveri',ers:'ERS-fel',gb:'Växellåda'}[k]; p[k].w=100; rlog(`⚠️ ${d.name} bryter – ${c.out.toLowerCase()}!`); if(Math.random()<0.35&&!RACE.sc){ RACE.vsc=2; rlog('🟨 Virtuell safety car'); } return; } }
    if(RACE.sc||RACE.vsc) return;
    // banbegränsningar
    if(Math.random()<0.0035*([1.7,1,0.55][c.mode]??1)){ c.tlw=(c.tlw||0)+1;
      if(c.tlw===3||c.tlw===6){ c.penT=(c.penT||0)+5; if(mine||RACE.cars.indexOf(c)<10) rlog(`⚖️ ${d.name}: 5 s straff – banbegränsningar.`); }
      else if(mine && c.tlw<3) rlog(`🏳️ ${d.name}: varning för banbegränsningar (${c.tlw}/3).`); }
    // osäker utsläppning
    if(c.pitLap===RACE.lap && Math.random()<0.012){ c.penT=(c.penT||0)+5; rlog(`⚖️ ${d.name}: 5 s straff – osäker utsläppning från depån.`); }
    // kollision vid attack
    if(c.mode===0 && Math.random()<0.0009){ c.penT=(c.penT||0)+10; rlog(`⚖️ ${d.name}: 10 s straff – orsakade en kollision.`); }
  });
}; })(simLap);
finishRace = (function(orig){ return function(){
  if(RACE) RACE.cars.forEach(c=>{ if(c.penT && !c.out){ c.t+=c.penT; } });
  // sprintpoängen delas redan ut i sprinten
  const w=S.weekend, sp=w&&w.sprint; if(w&&w.sprintDone) w.sprint=false;
  try{ orig(); } finally { if(w) w.sprint=sp; }
  if(RACE) RACE.cars.filter(c=>c.penT&&!c.out&&D(c.id).team===S.teamId).forEach(c=>rlog(`⚖️ ${D(c.id).name} fick totalt ${c.penT} s i straff.`));
}; })(finishRace);
// nedflyttningar verkställs när griden sätts inför racet
toRace = (function(orig){ return function(){
  const w=S.weekend;
  myTeam().drivers.forEach(id=>{ const p=puOf(id); Object.keys(PU).forEach(k=>{ if(p[k].w>=100){ const pen=puFit(id,k,true); toast(`${D(id).name}: trasig ${PU[k].n.toLowerCase()} byttes${pen?` (+${pen} platser)`:''}`); } }); });
  if(w.grid && w.gridPen && !w.penApplied){ w.penApplied=1; let g=w.grid.slice();
    Object.entries(w.gridPen).sort((a,b)=>a[1]-b[1]).forEach(([id,pen])=>{ const i=g.indexOf(id); if(i<0) return; g.splice(i,1); const ni=pen>=15?g.length:Math.min(g.length,i+pen); g.splice(ni,0,id);
      if(D(id).team===S.teamId||pen>=10) news(`⚖️ ${D(id).name} flyttas ned ${pen>=15?'till sist':pen+' platser'} på startgriden (komponenter).`); });
    w.grid=g; }
  return orig();
}; })(toRace);

// ---------------------------------------------------------------- 8. SPRINTHELG
toQuali = (function(orig){ return function(){
  const w=S.weekend;
  if(w && w.sprint && !w.sprintDone && w.stage==='practice'){ myTeam().drivers.forEach(id=>{ w.setup[id].conf=setupConf(id); }); w.stage='squali'; w.sq=null; save(); render(); return; }
  return orig();
}; })(toQuali);

function sqRun(){
  const w=S.weekend; const ds=Object.values(S.drivers).filter(d=>d.team);
  const lap=(d,seg)=>{ const prev=w.stage; const t=T(d.team), tr=track(), rain=w.weather.rain;
    let l=tr.base+(100-carPerf(t,tr))*0.06+(100-d.pace)*0.035-setupBonus(d.id)+COMPOUNDS[seg<2?'M':'S'].pace;
    l+=rain*7+rain*(100-d.wet)*0.04+gauss()*0.18+(100-d.morale)*0.002; if(Math.random()<0.03) l+=rnd(0.5,2); return l; };
  let alive=ds.map(d=>d.id), res={}, out=[];
  [0,1,2].forEach(seg=>{ const times=alive.map(id=>[id,lap(D(id),seg)]).sort((a,b)=>a[1]-b[1]); times.forEach(([id,t])=>{ (res[id]=res[id]||[])[seg]=t; });
    if(seg<2){ const cut=seg===0?16:11; out=times.slice(cut).map(x=>x[0]).reverse().concat(out); alive=times.slice(0,cut).map(x=>x[0]); } else alive=times.map(x=>x[0]); });
  w.sq={res, grid:alive.concat(out)}; w.sGrid=w.sq.grid; save(); render();
}
function squaliScreen(){
  const w=S.weekend, tm=myTeam();
  if(!w.sq) return `<div class="spr-pre"><section class="card spr-hero"><small>SPRINTKVAL</small><h2>SQ1 · SQ2 · SQ3</h2><p>Tre korta pass: SQ1 och SQ2 körs på medium, SQ3 på soft. De fem sämsta åker ut efter SQ1 och SQ2. Resultatet blir startgriden för sprinten.</p>
    <div class="mygrid">${tm.drivers.map(id=>`<div>${helmetSVG(D(id),48)}<span>${D(id).name.split(' ').slice(-1)}</span><b>${Math.round(setupConf(id))}% setup</b></div>`).join('')}</div>
    <button class="primary big glow" onclick="sqRun()">🚦 Kör sprintkvalet</button></section></div>`;
  const g=w.sq.grid, best=Math.min(...g.map(id=>Math.min(...w.sq.res[id].filter(x=>x))));
  return `<div class="spr-res"><section class="card"><h2>Resultat sprintkval</h2><div class="sq-tbl">${g.map((id,i)=>{ const d=D(id), r=w.sq.res[id], last=r[r.length-1];
    return `<div class="sq-r ${d.team===S.teamId?'me':''} ${i===10||i===15?'cut':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,30)}<span>${d.name}</span><em>${['SQ1','SQ2','SQ3'][r.length-1]}</em><code>${fmt(last)}</code><small>${i?'+'+(last-best).toFixed(3):'POLE'}</small></div>`; }).join('')}</div></section>
    <section class="card spr-side"><small>SPRINTPOLE</small>${helmetSVG(D(g[0]),110)}<h3>${D(g[0]).name}</h3>
      <div class="mygrid">${tm.drivers.map(id=>`<div>${helmetSVG(D(id),36)}<span>${D(id).name.split(' ').slice(-1)}</span><b>P${g.indexOf(id)+1}</b></div>`).join('')}</div>
      <button class="primary big glow wide" onclick="S.weekend.stage='sprint';S.weekend.spr=null;save();render()">Till sprinten ▶</button></section></div>`;
}

let SPRT=null;
function sprintSetup(id,k,v){ const w=S.weekend; w.sprOpt=w.sprOpt||{}; w.sprOpt[id]=w.sprOpt[id]||{tyre:'M',mode:1}; w.sprOpt[id][k]=v; save(); render(); }
function sprintStart(){
  const w=S.weekend, tr=track(), laps=Math.max(15,Math.round(tr.laps/3)); w.sprOpt=w.sprOpt||{};
  const cars=w.sGrid.map((id,i)=>{ const d=D(id), mine=d.team===S.teamId, o=mine?(w.sprOpt[id]||{tyre:'M',mode:1}):{tyre:Math.random()<0.7?'M':'S',mode:1};
    return {id,t:i*0.25+rnd(0,0.15)+gauss()*0.3*(1-(d.race-70)/40),tyre:o.tyre,mode:o.mode,wear:0,out:false,grid:i}; });
  SPRT={lap:0,laps,cars,log:[]};
  const step=()=>{ if(!SPRT) return; sprintLap(); sprintDraw(); if(SPRT.lap>=SPRT.laps){ clearInterval(SPRT.tm); sprintFinish(); } };
  SPRT.tm=setInterval(step,170); render();
}
function sprintLap(){
  const tr=track(), rain=S.weekend.weather.rain; SPRT.lap++;
  const run=SPRT.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  run.forEach((c,i)=>{ const d=D(c.id), t=T(d.team), cp=COMPOUNDS[c.tyre];
    let l=tr.base+(100-carPerf(t,tr))*0.06+(100-(d.pace*0.4+d.race*0.6))*0.035-setupBonus(d.id)+cp.pace+Math.pow(c.wear/100,2)*3+(SPRT.laps-SPRT.lap)*0.03;
    l+=rain*7+rain*(100-d.wet)*0.045+([-0.3,0,0.4][c.mode])+gauss()*(0.12+(100-d.race)*0.01);
    if(i>0 && c.t-run[i-1].t<1) l+=0.12+(1.1-tr.ovt)*0.22;
    c.wear+=cp.wear*tr.wear*(1.25-d.tyre/200)*[1.35,1,0.7][c.mode]*1.1;
    c.t+=l; puWear(c.id,0.6);
    if(Math.random()<0.0009*(1+rain*4)*[1.6,1,0.7][c.mode]){ c.out='Krasch'; SPRT.log.unshift(`V${SPRT.lap} 💥 ${d.name} kraschar i sprinten!`); }
  });
  // omkörningar begränsade av banan
  const order=SPRT.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  for(let i=1;i<order.length;i++){ const a=order[i], b=order[i-1]; const need=0.12+Math.pow(1-Math.min(tr.ovt,1),1.5)*2.4; if(a.t<b.t+0.15 && Math.random()>Math.min(0.9,tr.ovt*0.8)) a.t=b.t+rnd(0.2,0.45); else if(a.t<b.t && (D(a.id).team===S.teamId||D(b.id).team===S.teamId)) SPRT.log.unshift(`V${SPRT.lap} ${D(a.id).name.split(' ').slice(-1)} förbi ${D(b.id).name.split(' ').slice(-1)}`); }
}
function sprintDraw(){
  const el=document.getElementById('sprtow'); if(!el||!SPRT) return;
  const o=SPRT.cars.slice().sort((a,b)=>(a.out?1:0)-(b.out?1:0)||a.t-b.t), lead=o[0].t;
  el.innerHTML=o.map((c,i)=>{ const d=D(c.id), gain=c.grid-i; return `<div class="sq-r ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,26)}<span>${d.name.split(' ').slice(-1)}</span><i class="tyre" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i><em class="${gain>0?'up':gain<0?'dn':''}">${c.out?'DNF':gain>0?'▲'+gain:gain<0?'▼'+(-gain):'–'}</em><small>${c.out?'':i?'+'+(c.t-lead).toFixed(1):'LEDARE'}</small></div>`; }).join('');
  const lp=document.getElementById('sprlap'); if(lp) lp.textContent=`${Math.min(SPRT.lap,SPRT.laps)}/${SPRT.laps}`;
  const lg=document.getElementById('sprlog'); if(lg) lg.innerHTML=SPRT.log.slice(0,8).map(x=>`<li>${x}</li>`).join('');
}
function sprintFinish(){
  const w=S.weekend, fin=SPRT.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t), dnf=SPRT.cars.filter(c=>c.out);
  const res=[...fin,...dnf].map(c=>c.id); w.sprintRes={order:res,fin:fin.length,pts:{}};
  fin.slice(0,8).forEach((c,i)=>{ const d=D(c.id); d.points+=SPRINT_POINTS[i]; T(d.team).points+=SPRINT_POINTS[i]; w.sprintRes.pts[c.id]=SPRINT_POINTS[i]; });
  w.sprintDone=true; news(`🏁 Sprint i ${track().country}: ${D(res[0]).name} vann.`);
  save(); render();
}
function sprintScreen(){
  const w=S.weekend, tm=myTeam();
  if(w.sprintRes && !SPRT){ const r=w.sprintRes;
    return `<div class="spr-res"><section class="card"><h2>Sprintresultat</h2><div class="sq-tbl">${r.order.map((id,i)=>{ const d=D(id); return `<div class="sq-r ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i<r.fin?i+1:'DNF'}</b>${helmetSVG(d,30)}<span>${d.name}</span><em>${r.pts[id]?'+'+r.pts[id]+' p':''}</em></div>`; }).join('')}</div></section>
      <section class="card spr-side"><small>SPRINTVINNARE</small>${helmetSVG(D(r.order[0]),110)}<h3>${D(r.order[0]).name}</h3>
      <div class="mygrid">${tm.drivers.map(id=>{ const p=r.order.indexOf(id); return `<div>${helmetSVG(D(id),36)}<span>${D(id).name.split(' ').slice(-1)}</span><b>${p<r.fin?'P'+(p+1):'DNF'} · ${r.pts[id]||0} p</b></div>`; }).join('')}</div>
      <button class="primary big glow wide" onclick="toQuali()">Till Grand Prix-kvalet ▶</button></section></div>`; }
  if(SPRT) return `<div class="spr-live"><section class="card"><div class="spr-top"><h2>SPRINT · VARV <span id="sprlap"></span></h2><button class="sm" onclick="clearInterval(SPRT.tm);while(SPRT.lap<SPRT.laps)sprintLap();sprintFinish();SPRT=null;render()">⏭ Till mål</button></div><div class="sq-tbl" id="sprtow"></div></section>
     <section class="card"><h2>Händelser</h2><ul class="spr-log" id="sprlog"></ul></section></div>`;
  const laps=Math.max(15,Math.round(track().laps/3)); w.sprOpt=w.sprOpt||{};
  return `<div class="spr-pre"><section class="card spr-hero"><small>SPRINT · ${laps} VARV · INGA DEPÅSTOPP</small><h2>Välj däck och körstil</h2><p>Soft är snabbast i början men slits ut. Pushar du tappar däcken mer – sparar du kan du komma starkt på slutet. Poäng till topp 8: 8-7-6-5-4-3-2-1.</p>
    <div class="spr-opts">${tm.drivers.map(id=>{ const o=w.sprOpt[id]||{tyre:'M',mode:1}; return `<div class="spr-o">${helmetSVG(D(id),56)}<div><b>${D(id).name}</b><small>Startar P${w.sGrid.indexOf(id)+1}</small>
      <div class="seg">${['S','M','H'].map(k=>`<button class="${o.tyre===k?'on':''}" onclick="sprintSetup('${id}','tyre','${k}')"><i class="tyre" style="--cc:${COMPOUNDS[k].c}">${k}</i></button>`).join('')}</div>
      <div class="seg">${[[0,'🔥 Pusha'],[1,'Normal'],[2,'🛞 Spara']].map(([m,n])=>`<button class="${o.mode===m?'on':''}" onclick="sprintSetup('${id}','mode',${m})">${n}</button>`).join('')}</div></div></div>`; }).join('')}</div>
    <button class="primary big glow" onclick="sprintStart()">🚦 Starta sprinten</button></section></div>`;
}
// steg i helgens rubrik + nya skärmar
weekendScreen = (function(orig){ return function(){
  const w=S.weekend; if(!w || !w.sprint) return orig();
  let h;
  if(w.stage==='squali'||w.stage==='sprint'){ const st=w.stage; w.stage='__'; try{ h=orig(); } finally { w.stage=st; } }
  else h=orig();
  const steps=[['practice','Träning'],['squali','Sprintkval'],['sprint','Sprint'],['quali','Kval'],['race','Race']], cur=steps.findIndex(s=>s[0]===w.stage);
  h=h.replace(/<div class="steps">[\s\S]*?<\/div>/, `<div class="steps">${steps.map(([k,n],i)=>`<span class="${i===cur?'on':cur>i?'done':''}">${i+1}. ${n}</span>`).join('')}</div>`);
  if(w.stage==='squali') return h+squaliScreen();
  if(w.stage==='sprint') return h+sprintScreen();
  return h;
}; })(weekendScreen);
const _afterRenderW = typeof afterRender==='function'?afterRender:null;
if(_afterRenderW) afterRender = function(){ _afterRenderW(); if(SPRT) sprintDraw(); };

// ---------------------------------------------------------------- Väderbyten för dina förare: alltid fråga, aldrig auto
// Strategen får inte själv byta mellan torr- och regndäck på dina bilar – du får en frågeruta i stället.
aiDecide = (function(orig){ return function(c,idx,running){
  const d=D(c.id);
  if(d.team!==S.teamId || !RACE || RACE.fastSim || !pauseOn('wx')) return orig(c,idx,running);
  const had=c.pitNext, logN=RACE.log.length;
  orig(c,idx,running);
  if(had || !c.pitNext) return;
  const switching = COMPOUNDS[c.pitNext].dry !== COMPOUNDS[c.tyre].dry || (c.tyre==='I'&&c.pitNext==='W') || (c.tyre==='W'&&c.pitNext==='I');
  if(!switching) return;
  c.pitNext=null; RACE.log.splice(0, RACE.log.length-logN);           // ta bort strategens radiomeddelande
  if((c.wxNext||0)<=RACE.lap){ (RACE.wxQ=RACE.wxQ||[]).includes(c.id) || RACE.wxQ.push(c.id); }
}; })(aiDecide);
simLap = (function(orig){ return function(){
  orig();
  if(!RACE || RACE.done || RACE.fastSim || RACE.decision || !RACE.wxQ || !RACE.wxQ.length) { if(RACE&&RACE.wxQ&&RACE.decision) RACE.wxQ=[]; return; }
  const ids=RACE.wxQ.filter(id=>{ const c=RACE.cars.find(x=>x.id===id); return c && !c.out && !c.pitNext; }); RACE.wxQ=[];
  if(!ids.length) return;
  ids.forEach(id=>{ const c=RACE.cars.find(x=>x.id===id); c.wxNext=RACE.lap+4; const n=wxNeed(c); if(n) c.wxAsk=c.tyre+'>'+n; });
  pauseFor('wx',{ids});
}; })(simLap);

// ---------------------------------------------------------------- Pausfrågor: alltid PÅ vid varje nytt race, kan stängas av under racet
startRace = (function(orig){ return function(){ S.settings=S.settings||{}; ['sc','wx','pit'].forEach(k=>delete S.settings['pause_'+k]); orig(); }; })(startRace);
function pauseToggle(k){ S.settings=S.settings||{}; S.settings['pause_'+k]=!pauseOn(k); save(); document.querySelectorAll(`.pz button[data-k="${k}"]`).forEach(b=>b.classList.toggle('on',pauseOn(k))); }
raceScreen = (function(orig){ return function(){
  const h=orig(); if(!RACE||RACE.done) return h;
  const chips=`<div class="pz" title="Frågor under racet – slås på igen inför varje nytt race"><span>Frågor:</span>${[['sc','SC/VSC'],['wx','Väder'],['pit','Depåstopp']].map(([k,n])=>`<button data-k="${k}" class="${pauseOn(k)?'on':''}" onclick="pauseToggle('${k}')">${n}</button>`).join('')}</div>`;
  return h.replace('title="Simulera till mål">⏭</button></div>','title="Simulera till mål">⏭</button></div>'+chips);
}; })(raceScreen);

// ---------------------------------------------------------------- Startgrid: varv 0 visar exakt kvalordningen
// Startens variation (reaktion, dålig start) läggs på först när ljusen släcks – inte redan på griden.
startRace = (function(orig){ return function(){
  orig(); if(!RACE) return;
  RACE.cars.forEach(c=>{ const base=c.gridPos*0.22; c.startN=c.t-base; c.t=base; });
  RACE._startPending=true;
  if(typeof storeGaps==='function'){ try{ storeGaps(); RACE.cars.forEach(c=>{ RACE.prevGap&&(RACE.prevGap[c.id]=RACE.curGap[c.id]); }); }catch(e){} }
  try{ drawRace(); }catch(e){}
}; })(startRace);
simLap = (function(orig){ return function(){
  if(RACE && RACE._startPending){ RACE._startPending=false; RACE.cars.forEach(c=>{ c.t+=c.startN||0; c.startN=0; }); }
  return orig();
}; })(simLap);
