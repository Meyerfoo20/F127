// ================= F1 27 Manager – avancerat kval + racebuggfixar =================

// ---------- Buggfixar i racet ----------
// 1) planens "gjort"-markeringar nollställs när ett race startar (t.ex. efter omladdning)
startRace = (function(orig){ return function(){
  if(S.weekend && S.weekend.plan) Object.values(S.weekend.plan).forEach(p=>p.stops.forEach(s=>{ delete s.done; delete s.asked; }));
  orig();
}; })(startRace);
// 2) beslutsrutan återskapas om man bytt flik, och manuell start rensar ett hängande beslut
afterRender = (function(orig){ return function(){
  orig();
  if(RACE && RACE.decision && TAB==='weekend' && S.weekend && S.weekend.stage==='race' && !document.getElementById('scban')) setTimeout(()=>{ if(RACE&&RACE.decision&&!document.getElementById('scban')) decisionModal(); },0);
}; })(afterRender);
raceSpeed = (function(orig){ return function(ms){ if(ms>0 && RACE && RACE.decision && RACE.decision.kind!=='replan') RACE.decision=null; orig(ms); }; })(raceSpeed);

// ---------- Avancerat kval ----------
const QDUR=[18,15,12], QCUT=[16,10,99], QNAMES=['Q1','Q2','Q3'];
const QTYRE={Sn:{n:'Ny soft',pen:0,c:'S'},Su:{n:'Begagnad soft',pen:0.32,c:'S'},M:{n:'Medium',pen:0.68,c:'M'},H:{n:'Hard',pen:1.25,c:'H'},I:{n:'Intermediate',pen:0.75,c:'I'},W:{n:'Regndäck',pen:0.75,c:'W'}};
const qVatt=()=>(S.weekend&&S.weekend.weather&&S.weekend.weather.rain)||0;
// vad däcket kostar på en bana som är så här blöt (sekunder jämfört med en ny soft i torrt)
function qDackTid(k,w=qVatt()){ const q=QTYRE[k]||QTYRE.Sn, c=q.c; if(COMPOUNDS[c].dry) return q.pen+(w>.1?(w-.1)*28:0); return q.pen+(c==='I'?1.2+(w<.2?(.2-w)*18:0)+(w>.5?(w-.5)*14:0):2.2+(w<.55?(.55-w)*12:0)); }
const qBast=(w=qVatt())=>['Sn','I','W'].reduce((a,b)=>qDackTid(b,w)<qDackTid(a,w)?b:a);
// varvtid, utvarv och invarv i minuter: följer banans längd och hur blött det är
const qLapMin=()=>(track().base+qVatt()*8.5)/60, qUtT=m=>(qLapMin()*1.2+.15)*({charge:1.2,push:.88}[m]||1), qInT=()=>qLapMin()*1.15+.15;
// AI-stallen väljer det snabbaste däcket för vädret. På gränsen chansar några åt andra hållet.
function qAiDack(torr){ const w=qVatt(), b=qBast(w+rnd(-.025,.025)); return b==='Sn'?torr:b; }
const QTIMING={early:{n:'Tidigt',off:9},normal:{n:'Mitten',off:6},late:{n:'Sent',off:3.4}};
let QLIVE=null, QTIMER=null;

function qInit(){
  const w=S.weekend; w.qplan=w.qplan||{}; allocInit();
  myTeam().drivers.forEach(id=>{ if(!w.qplan[id]) w.qplan[id]={runs:2,t1:'Su',t2:'Sn',timing:'normal',risk:1}; const p=w.qplan[id]; if(!p.vald&&w.stage==='quali'){ const b=qBast(); p.t1=b==='Sn'?'Su':b; p.t2=b; } if(w._sp&&w.stage==='quali'&&w.quali){ if(!p.vald&&p.t2==='Sn') p.t1=w.quali.session<2?'M':'Sn'; if(!p.rv) p.runs=w.quali.session<2?2:1; } });
}
function qSet(id,k,v){ qInit(); if(k==='runs'||k==='risk') v=+v; S.weekend.qplan[id][k]=v; if(k==='t1'||k==='t2') S.weekend.qplan[id].vald=1; if(k==='runs') S.weekend.qplan[id].rv=1; save(); render(); }

function qLap(d, tyreKey, risk, minuteGlobal){
  const t=T(d.team), tr=track(), w=S.weekend.weather.rain, r=risk;
  const carD=(100-carPerf(t,tr))*0.06, drvD=(100-d.pace)*0.035;
  let base = tr.base + carD + drvD - setupBonus(d.id) + COMPOUNDS.S.pace + qDackTid(tyreKey,w);
  base += w*7 + w*(100-d.wet)*0.04 - Math.min(1.1, minuteGlobal*0.018)*(w>.15?.35:1) + (100-d.morale)*0.002;   // regn + banans utveckling
  base += [0.12,0,-0.12][r] + gauss()*[0.11,0.16,0.21][r];
  const weights=[tr.p*(100-t.car.power), tr.a*(100-t.car.aero), tr.m*(100-t.car.mech)], wsum=weights.reduce((a,b)=>a+b,0.001);
  const fr=[0.31,0.36,0.33]; const sec=fr.map((f,i)=>tr.base*f + (base-tr.base)*(0.5*f+0.5*weights[i]/wsum) + gauss()*0.04);
  let mistake=null; const fel=COMPOUNDS[QTYRE[tyreKey].c].dry?Math.max(0,w-.1)*16:QTYRE[tyreKey].c==='I'?Math.max(0,w-.55)*8:0, mP=Math.min(.75,[0.03,0.06,0.12][r]*(1+w*3)*(1+fel)), crashP=Math.min(.14,[0.0025,0.005,0.012][r]*(1+w*4)*(1+fel*.8));   // slicks på blöt bana är nästan okörbart
  if(Math.random()<crashP) mistake={type:'crash',sector:ri(0,2)};
  else if(Math.random()<mP){ const s=ri(0,2); const loss=rnd(0.3,1.4); sec[s]+=loss; mistake={type:'off',sector:s,loss}; }
  return {sec, total:sec.reduce((a,b)=>a+b,0), mistake};
}

// Simulerar ett helt kvalpass minut för minut och returnerar en händelselista för uppspelning
function qSimulate(session){
  qInit();
  const q=S.weekend.quali, dur=QDUR[session], gOff=[0,24,46][session];
  const act=Object.values(S.drivers).filter(d=>d.team && !q.out.includes(d.id));
  const tr=track(); const lapMin=qLapMin(), kor=qUtT()+lapMin+qInT()+.5;
  const rank=id=>Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a)).findIndex(t=>t.id===id)+1;
  const runs=[];
  act.forEach(d=>{
    let plan;
    if(d.team===S.teamId){ plan={...S.weekend.qplan[d.id]}; plan.runs=+plan.runs; plan.risk=+plan.risk; }
    else { const strong=rank(d.team)<=3 && session===0; plan={runs:strong?1:2, t1:qAiDack(session<2&&rank(d.team)<=2&&Math.random()<0.4?'M':'Su'), t2:qAiDack('Sn'), timing:pick(['normal','late','late','early']), risk:session===2?pick([1,1,2]):1}; if(S.weekend._sp){ if(session) plan.runs=1; plan.t1=session<2&&rank(d.team)<=5&&Math.random()<.75?qAiDack('M'):plan.t2; } }
    const list=[]; let last=Math.max(.4,dur-QTIMING[plan.timing].off+rnd(-0.6,0.6)); if(plan.runs===2) last=Math.min(Math.max(last,kor+rnd(.5,1.1)),dur-qUtT()-.12); last=Math.min(last,dur-qUtT()-rnd(.05,.4));
    if(plan.runs===2) list.push({start:rnd(.4,Math.max(.5,last-kor)),tyre:plan.t1});
    list.push({start:last,tyre:plan.runs===2?plan.t2:plan.t1});
    list.forEach(r=>{ const tk=qUseSet(d.id,r.tyre); runs.push({d, start:r.start, tyre:tk, risk:plan.risk}); });
  });
  runs.sort((a,b)=>a.start-b.start);
  const ev=[]; const best={}; let redUntil=-1, sessionEnd=dur, yellow=[];
  // tidslinje: utvarv (1.4 min) → flygande varv → invarv
  runs.forEach(r=>{ r.flyStart=r.start+qUtT(); r.flyEnd=r.flyStart+lapMin; });
  for(const r of runs){
    if(r.d._crashed) continue;
    if(r.start<redUntil){ const shift=redUntil-r.start+rnd(0,0.6); r.start+=shift; r.flyStart+=shift; r.flyEnd+=shift; }
    { const fr=best[r.d.id]||0; if(r.start<fr){ const sh=fr-r.start; r.start+=sh; r.flyStart+=sh; r.flyEnd+=sh; } }
    if(r.flyStart>dur) { ev.push({t:Math.min(dur,r.start),type:'late',id:r.d.id}); continue; }        // hann inte ut före flaggan
    best[r.d.id]=r.flyEnd+qInT()+.25;   // nästa körning kan börja först när bilen är hemma
    ev.push({t:r.start,type:'out',id:r.d.id,tyre:r.tyre});
    ev.push({t:r.flyStart,type:'fly',id:r.d.id});
    // avbruten av röd flagg som kom under varvet?
    const lap=qLap(r.d,r.tyre,r.risk,gOff+r.flyEnd);
    if(r.flyStart<redUntil+0.01 && r.flyEnd>redUntil-2){ /* hanteras av schemaläggningen ovan */ }
    yellow.forEach(y=>{ if(r.flyStart<y.t+0.4 && r.flyEnd>y.t){ lap.sec[y.sector]+=rnd(0.3,0.7); lap.total=lap.sec.reduce((a,b)=>a+b,0); lap.yellow=true; } });
    if(lap.mistake && lap.mistake.type==='crash'){
      const tc=r.flyStart+lapMin*(lap.mistake.sector+0.5)/3;
      r.d._crashed=true; ev.push({t:tc,type:'crash',id:r.d.id,sector:lap.mistake.sector});
      if(Math.random()<0.65){ ev.push({t:tc,type:'red',id:r.d.id}); redUntil=tc+2.5;
        runs.forEach(o=>{ if(o!==r && o.flyStart<tc && o.flyEnd>tc && !o.aborted){ o.aborted=true; } });
        if(tc>dur-2.6){ sessionEnd=tc; ev.push({t:tc+0.01,type:'end-red'}); }
      } else { ev.push({t:tc,type:'yellow',id:r.d.id,sector:lap.mistake.sector}); yellow.push({t:tc,sector:lap.mistake.sector}); }
      continue;
    }
    if(r.aborted || r.flyEnd>sessionEnd+lapMin && sessionEnd<dur){ r.sagd=1; ev.push({t:Math.min(r.flyEnd,sessionEnd),type:'abort',id:r.d.id}); continue; }
    if(r.flyStart>sessionEnd){ ev.push({t:sessionEnd,type:'late',id:r.d.id}); continue; }
    ev.push({t:r.flyEnd,type:'lap',id:r.d.id,sec:lap.sec,total:lap.total,tyre:r.tyre,mistake:lap.mistake,yellow:lap.yellow});
    ev.push({t:r.flyEnd+qInT(),type:'in',id:r.d.id});
  }
  // avbrutna varv hittas i efterhand (röd flagg)
  const ab=new Set(runs.filter(r=>r.aborted).map(r=>r.d.id+':'+r.flyEnd.toFixed(3)));
  const evs=ev.filter(e=>!(e.type==='lap' && ab.has(e.id+':'+e.t.toFixed(3)))).concat(runs.filter(r=>r.aborted&&!r.sagd).map(r=>({t:r.flyEnd-0.5,type:'abort',id:r.d.id})));
  act.forEach(d=>delete d._crashed);
  return {session, dur, events:evs.sort((a,b)=>a.t-b.t), ids:act.map(d=>d.id)};
}

function qApply(sim){
  const q=S.weekend.quali, s=sim.session;
  const best={}; sim.events.forEach(e=>{ if(e.type==='lap' && (!best[e.id]||e.total<best[e.id])) best[e.id]=e.total; });
  sim.ids.forEach(id=>{ (q.times[id]=q.times[id]||[])[s] = best[id] ?? (999+Math.random()); });
  const sorted=sim.ids.slice().sort((a,b)=>q.times[a][s]-q.times[b][s]);
  if(s<2) sorted.slice(QCUT[s]).forEach(id=>q.out.push(id));
  q.lastSim=null; q.session++;
  if(q.session===3){
    const grid=Object.values(S.drivers).filter(d=>d.team).sort((a,b)=>qRank(a)-qRank(b)).map(d=>d.id);
    S.weekend.grid=grid; D(grid[0]).poles++;
    news(`${D(grid[0]).name} tog pole i ${track().country} (${fmt(q.times[grid[0]][2])}).`);
  }
  save();
}
runQuali = function(){ const q=S.weekend.quali; if(q.session>2) return; qStop(); qApply(qSimulate(q.session)); render(); };

// ---------- Uppspelning ----------
function qStart(){
  const q=S.weekend.quali; if(q.session>2) return; qStop();
  QLIVE={sim:qSimulate(q.session), clock:0, speed:1, feed:[]}; render(); qTick();
  QTIMER=setInterval(qTick,100);
}
function qStop(){ clearInterval(QTIMER); QTIMER=null; }
function qSpeed(s){ if(QLIVE) QLIVE.speed=s; document.querySelectorAll('.qspd button').forEach(b=>b.classList.toggle('on',+b.dataset.s===s)); }
function qSkip(){ if(!QLIVE) return; QLIVE.clock=QLIVE.sim.dur+3; qTick(); }
function qTick(){
  if(!QLIVE) return qStop();
  QLIVE.clock += 0.05*QLIVE.speed;            // ≈0,5 kvalminuter per sekund vid 1× (Q1 ≈ 36 s)
  const end=QLIVE.sim.dur+2;
  qDraw();
  if(QLIVE.clock>=end){ qStop(); const sim=QLIVE.sim, nn=QNAMES[sim.session]; QLIVE=null; qApply(sim); render(); toast(`${nn} klart!`); }
}
function qState(){
  const L=QLIVE, now=L.clock, st={}, best={}, last={}, pb={}, bestSec=[1e9,1e9,1e9]; let flag='green', redT=-1;
  L.sim.ids.forEach(id=>st[id]={s:'garage'});
  const feed=[];
  L.sim.events.forEach(e=>{ if(e.t>now) return;
    const nm=D(e.id)?code3(D(e.id)):'';
    if(e.type==='out') st[e.id]={s:'out',tyre:e.tyre}; if(e.type==='fly') st[e.id]={s:'fly',t0:e.t,tyre:(st[e.id]||{}).tyre}; if(e.type==='in') st[e.id]={s:'garage'};
    if(e.type==='crash'){ st[e.id]={s:'crash'}; feed.push(`💥 ${D(e.id).name} kraschar i sektor ${e.sector+1}!`); }
    if(e.type==='red'){ flag='red'; redT=e.t; feed.push('🚩 RÖD FLAGG – sessionen stoppas'); Object.keys(st).forEach(k=>{ if(st[k].s==='fly'||st[k].s==='out') st[k]={s:'garage'}; }); }
    if(e.type==='end-red') feed.push('🏁 Sessionen avslutas under röd flagg!');
    if(e.type==='yellow'){ feed.push(`🟡 Gul flagg i sektor ${e.sector+1} – ${D(e.id).name} har snurrat`); }
    if(e.type==='abort'){ st[e.id]={s:'garage'}; feed.push(`❌ ${nm} får avbryta sitt varv`); }
    if(e.type==='late') feed.push(`⏱ ${nm} hann inte ut före flaggan`);
    if(e.type==='lap'){
      const prev=best[e.id]; last[e.id]=e; st[e.id]={s:'in'};
      e.sec.forEach((v,i)=>{ if(v<bestSec[i]) bestSec[i]=v; });
      pb[e.id]=pb[e.id]||[1e9,1e9,1e9]; e.sec.forEach((v,i)=>{ if(v<pb[e.id][i]) pb[e.id][i]=v; });
      if(!prev||e.total<prev){ best[e.id]=e.total; const ord=Object.entries(best).sort((a,b)=>a[1]-b[1]); const p=ord.findIndex(x=>x[0]===e.id)+1;
        if(p<=3 || D(e.id).team===S.teamId) feed.push(`${p===1?'🟣':'⏱'} ${D(e.id).name} ${prev?'förbättrar till':'sätter'} P${p} – ${fmt(e.total)}${e.mistake?' (misstag)':''}${e.yellow?' (gul flagg)':''}`); }
    }
  });
  if(redT>0 && now<redT+2.5) flag='red'; else if(L.sim.events.some(e=>e.type==='yellow'&&now>=e.t&&now<e.t+0.5)) flag='yellow';
  return {st,best,last,pb,bestSec,flag,feed:feed.reverse()};
}
function secClass(v,id,i,S2){ if(v<=S2.bestSec[i]+1e-6) return 'sp'; if(S2.pb[id] && v<=S2.pb[id][i]+1e-6) return 'sg'; return 'sy'; }
function qDraw(){
  const box=document.getElementById('qlive'); if(!box||!QLIVE) return;
  const L=QLIVE, X=qState(), s=L.sim.session, now=Math.min(L.clock,L.sim.dur), left=Math.max(0,L.sim.dur-now);
  const order=L.sim.ids.slice().sort((a,b)=>(X.best[a]??1e9)-(X.best[b]??1e9));
  const lead=X.best[order[0]];
  const lapMin=qLapMin();
  const stTxt=(id)=>{ const o=X.st[id]; if(!o) return ''; if(o.s==='fly'){ const sec=Math.min(3,Math.floor((L.clock-o.t0)/lapMin*3)+1); return `<span class="qs fly">FLYGANDE S${sec}</span>`; }
    return {garage:'<span class="qs gar">GARAGE</span>',out:'<span class="qs out">UTVARV</span>',in:'<span class="qs in">INVARV</span>',crash:'<span class="qs cr">KRASCH</span>'}[o.s]||''; };
  document.getElementById('qclock').textContent=`${String(Math.floor(left)).padStart(2,'0')}:${String(Math.floor((left%1)*60)).padStart(2,'0')}`;
  document.getElementById('qflag').innerHTML = X.flag==='red'?'<span class="flag r">🚩 RÖD FLAGG</span>':X.flag==='yellow'?'<span class="flag y">🟡 GUL FLAGG</span>':L.clock>=L.sim.dur?'<span class="flag c">🏁 SLUT</span>':'<span class="flag g">GRÖN</span>';
  document.getElementById('qevo').style.width=Math.min(100,((([0,24,46][s])+now)/58)*100)+'%';
  box.innerHTML = order.map((id,i)=>{ const d=D(id), e=X.last[id], b=X.best[id], mine=d.team===S.teamId;
    return `${i===QCUT[s]&&s<2?'<div class="qcut">UTSLAGNINGSZON</div>':''}<div class="ql ${mine?'me':''} ${i>=QCUT[s]&&s<2?'danger':''}" style="--tc:${teamColor(d.team)}">
      <b class="qp">${i+1}</b><i class="tw-bar"></i>${helmetSVG(d,26)}<span class="qn"><b>${code3(d)}</b>${(()=>{ const k=(X.st[id]||{}).tyre||(e||{}).tyre, c=k&&QTYRE[k]&&QTYRE[k].c; return c?`<i class="tyre qty" title="${QTYRE[k].n}" style="--cc:${COMPOUNDS[c].c}">${c}</i>`:`<small>${d.name.split(' ').slice(0,-1).join(' ')}</small>`; })()}</span>
      <span class="qst">${stTxt(id)}</span>
      ${[0,1,2].map(k=>`<span class="qsec ${e?secClass(e.sec[k],id,k,X):''}">${e?e.sec[k].toFixed(3):''}</span>`).join('')}
      <span class="qbest">${b?fmt(b):'—'}</span><span class="qgap">${b&&i?'+'+(b-lead).toFixed(3):''}</span></div>`; }).join('');
  document.getElementById('qfeed').innerHTML = X.feed.slice(0,8).map(f=>`<li>${f}</li>`).join('');
}

// ---------- Skärm ----------
qualiScreen = function(){
  qInit();
  const q=S.weekend.quali, tm=myTeam(), s=q.session, f=getFC();
  const rows=Object.values(S.drivers).filter(d=>d.team).sort((a,b)=>qRank(a)-qRank(b));
  if(s>2){ const pole=D(S.weekend.grid[0]);
    return `<div class="quali2"><section class="card qside"><div class="qtabs">${QNAMES.map(n=>`<span class="done">${n}</span>`).join('')}</div>
      <div class="pole" style="--tc:${teamColor(pole.team)}"><small>POLE POSITION</small>${helmetSVG(pole,120)}<b>${pole.name}</b><span>${fmt(q.times[pole.id][2])}</span></div>
      <div class="mygrid">${tm.drivers.map(id=>`<div>${helmetSVG(D(id),36)}<span>${D(id).name.split(' ').slice(-1)}</span><b>P${S.weekend.grid.indexOf(id)+1}</b></div>`).join('')}</div>
      <button class="primary big glow wide" onclick="toRace()">Till racet</button></section>
      <section class="card"><h2>Slutresultat kval</h2><div class="qrows">${rows.map((d,i)=>{const t=q.times[d.id]||[];return `<div class="qrow ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b class="qp">${i+1}</b><i class="tw-bar"></i>${helmetSVG(d,26)}<span class="qn">${d.name}</span><small>${T(d.team).short}</small>${[0,1,2].map(k=>`<span class="qt">${t[k]&&t[k]<900?fmt(t[k]):t[k]?'—':''}</span>`).join('')}<span class="qg"></span></div>`}).join('')}</div></section></div>`; }
  const live=!!QLIVE;
  const mine=tm.drivers.filter(id=>!q.out.includes(id));
  const planCard=id=>{ const p=S.weekend.qplan[id], d=D(id), sets=S.weekend.alloc[id].S;
    const seg=(k,opts)=>`<div class="seg">${Object.entries(opts).map(([v,o])=>`<button class="${p[k]==v?'on':''}" ${live?'disabled':''} onclick="qSet('${id}','${k}',${typeof v==='number'?v:`'${v}'`})">${o}</button>`).join('')}</div>`;
    return `<div class="qplan" style="--tc:${tm.color}"><div class="qp-h">${helmetSVG(d,46)}<div><b>${d.name}</b><small>Nya softset kvar: <span class="pips2">${[0,1,2,3,4,5].map(i=>`<i class="${i<sets?'on':''}"></i>`).join('')}</span></small></div></div>
      <div class="qp-r"><label>Körningar</label>${seg('runs',{1:'1 körning',2:'2 körningar'})}</div>
      ${+p.runs===2?`<div class="qp-r"><label>Körning 1</label>${seg('t1',{Sn:'Ny soft',Su:'Beg. soft',M:'Medium'})}</div>`:''}
      <div class="qp-r"><label>${+p.runs===2?'Körning 2':'Däck'}</label>${seg(+p.runs===2?'t2':'t1',{Sn:'Ny soft',Su:'Beg. soft',M:'Medium'})}</div>
      <div class="qp-r"><label>Sista utkörning</label>${seg('timing',{early:'Tidigt',normal:'Mitten',late:'Sent'})}</div>
      <div class="qp-r"><label>Risk</label>${seg('risk',{0:'🛡 Säker',1:'Normal',2:'🔥 Attack'})}</div></div>`; };
  return `<div class="quali2">
   <section class="card qside"><div class="qtabs">${QNAMES.map((n,i)=>`<span class="${i===s?'on':i<s?'done':''}">${n}</span>`).join('')}</div>
    <div class="qwx">${wxIcon(f.q.prob)} <b>${f.q.temp}°</b> · Bana ${f.q.track}° · Regnrisk ${f.q.prob}%</div>
    ${mine.length?mine.map(planCard).join(''):'<p class="sub">Båda dina förare är utslagna.</p>'}
    <div class="qtips">💡 Banan blir snabbare under passet – sent ute ger bättre grepp men risk för trafik och att en röd flagg förstör allt. Begagnade soft sparar nya set till Q3 (+0,3 s). Medium i Q1 sparar däck men kostar ~0,7 s.</div>
    ${live?`<div class="seg qspd wide"><button data-s="1" class="${QLIVE.speed===1?'on':''}" onclick="qSpeed(1)">1×</button><button data-s="3" class="${QLIVE.speed===3?'on':''}" onclick="qSpeed(3)">3×</button><button data-s="8" class="${QLIVE.speed===8?'on':''}" onclick="qSpeed(8)">8×</button><button onclick="qSkip()">⏭ Till slut</button></div>`
      :`<button class="primary big glow wide" onclick="qStart()">▶ Kör ${QNAMES[s]} live</button><button class="wide" onclick="runQuali()">⏭ Simulera ${QNAMES[s]} direkt</button>`}
    <h3 class="qfh">Händelser</h3><ul id="qfeed" class="qfeed"></ul></section>
   <section class="card qtable2"><div class="qhead"><div><small>${QNAMES[s]} · ${QDUR[s]} min</small><b id="qclock">${String(QDUR[s]).padStart(2,'0')}:00</b></div><span id="qflag"><span class="flag g">${live?'GRÖN':'REDO'}</span></span>
      <div class="qevo"><small>Banans grepp</small><div><i id="qevo"></i></div></div></div>
    <div class="qlhead"><span>P</span><span></span><span></span><span>Förare</span><span>Status</span><span>S1</span><span>S2</span><span>S3</span><span>Bästa</span><span>Gap</span></div>
    <div id="qlive" class="qlive">${live?'':rows.filter(d=>!q.out.includes(d.id)).map((d,i)=>{ const t=(q.times[d.id]||[])[s-1]; return `<div class="ql" style="--tc:${teamColor(d.team)}"><b class="qp">${i+1}</b><i class="tw-bar"></i>${helmetSVG(d,26)}<span class="qn"><b>${code3(d)}</b><small>${t&&t<900?'Förra: '+fmt(t):''}</small></span><span class="qst"><span class="qs gar">GARAGE</span></span><span class="qsec"></span><span class="qsec"></span><span class="qsec"></span><span class="qbest">—</span><span class="qgap"></span></div>`; }).join('')}</div></section></div>`;
};
afterRender = (function(orig){ return function(){ orig(); if(QLIVE) qDraw(); }; })(afterRender);
toQuali = (function(orig){ return function(){ qStop(); QLIVE=null; orig(); qInit(); save(); }; })(toQuali);
toRace = (function(orig){ return function(){ qStop(); QLIVE=null; orig(); }; })(toRace);
