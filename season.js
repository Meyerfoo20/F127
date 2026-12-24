// ================= F1 27 Manager – säsongssammanfattning & stallbyte =================

// poängutveckling sparas efter varje race
closeWeekend = (function(orig){ return function(){
  orig();
  const d={}, t={}; Object.values(S.drivers).forEach(x=>{ if(x.team) d[x.id]=x.points; }); Object.values(S.teams).forEach(x=>t[x.id]=x.points);
  S.ptsLog=(S.ptsLog||[]).filter(e=>e.s===S.season); S.ptsLog.push({s:S.season,r:S.round-1,d,t}); save();
}; })(closeWeekend);

const _endSeasonCore = endSeason;
endSeason = function(){ S.review = buildReview(); TAB='review'; save(); render(); window.scrollTo(0,0); };

function carRankOf(id){ return Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a)).findIndex(t=>t.id===id)+1; }
function buildReview(){
  const cor=constructorOrder(), dor=driverOrder(), me=myTeam();
  const pos=cor.findIndex(t=>t.id===S.teamId)+1, carRank=carRankOf(S.teamId), perf=carRank-pos;
  const grade = perf>=3?'A+':perf>=2?'A':perf>=1?'B':perf===0?'C':perf===-1?'D':perf===-2?'E':'F';
  const dnf=d=>d.results.filter(p=>p>=90).length;
  const avgFin=d=>{ const f=d.results.filter(p=>p&&p<90); return f.length?f.reduce((a,b)=>a+b,0)/f.length:99; };
  const dots = dor.map(d=>{ const exp=carRankOf(d.team)*2-0.5; const f=d.results.filter(p=>p&&p<90); return {d, score: f.length? f.reduce((s,p)=>s+(exp-p),0)/f.length : -99}; }).sort((a,b)=>b.score-a.score)[0];
  const by=k=>[...dor].sort((a,b)=>b[k]-a[k])[0];
  const rookies=dor.filter(d=>d.age<=23).sort((a,b)=>b.points-a.points);
  const awards=[
    {ic:'🏆',t:'Världsmästare',d:dor[0],v:`${dor[0].points} poäng`},
    {ic:'🥇',t:'Flest vinster',d:by('wins'),v:`${by('wins').wins} vinster`},
    {ic:'⏱️',t:'Flest pole positions',d:by('poles'),v:`${by('poles').poles} poles`},
    {ic:'🍾',t:'Flest pallplatser',d:by('podiums'),v:`${by('podiums').podiums} pallar`},
    {ic:'⭐',t:'Säsongens förare',d:dots.d,v:'Slog bilens förväntan mest'},
    rookies[0]?{ic:'🌱',t:'Bästa unga förare',d:rookies[0],v:`${rookies[0].points} poäng`}:null,
    {ic:'💥',t:'Otursfågeln',d:[...dor].sort((a,b)=>dnf(b)-dnf(a))[0],v:`${dnf([...dor].sort((a,b)=>dnf(b)-dnf(a))[0])} avbrott`}
  ].filter(Boolean);
  const prize = Math.round((28 + (11-pos)*8)*TRACKS.length/24);
  const income=(S.incomeHist||[]).filter(h=>h.s===S.season).reduce((s,h)=>s+h.v,0);
  // jobberbjudanden: bättre resultat → bättre stall hör av sig
  const champ = dor[0].team===S.teamId || cor[0].id===S.teamId;
  const rep = clamp(50 + perf*12 + (champ?25:0) + (11-pos)*2, 5, 100);
  const byCar=[...Object.values(S.teams)].sort((a,b)=>carOverall(b)-carOverall(a));
  const reach = clamp(Math.round(carRank-1 - perf*1.6 - (champ?4:0)), 0, 10);         // index i bil-rankningen man kan nå
  let pool=byCar.filter(t=>t.id!==S.teamId);
  const offers=[]; const want=[reach-1,reach,reach+1,reach+3].map(i=>clamp(i,0,10));
  want.forEach(i=>{ const t=byCar[i]; if(t && t.id!==S.teamId && !offers.includes(t) && offers.length<3) offers.push(t); });
  while(offers.length<2 && pool.length){ const t=pool.splice(Math.floor(Math.random()*pool.length),1)[0]; if(!offers.includes(t)) offers.push(t); }
  return { season:S.season, pos, carRank, perf, grade, prize, income, rep, champ, offers:offers.map(t=>t.id),
    champD:dor[0].id, champT:cor[0].id, awards:awards.map(a=>({...a,d:a.d.id})), dots:dots.d.id };
}
function expectTxt(r){ return r<=2?'Vinna mästerskapet':r<=4?'Topp 3 bland konstruktörerna':r<=6?'Topp 5':r<=8?'Topp 7':'Ta poäng regelbundet'; }

function pointsChart(){
  const log=(S.ptsLog||[]).filter(e=>e.s===S.season); const dor=driverOrder();
  const show=[...new Set([...dor.slice(0,5).map(d=>d.id), ...myTeam().drivers])];
  const W=760,H=260,pl=34,pb=24; const rounds=Math.max(1,log.length); const max=Math.max(1,...dor.map(d=>d.points));
  const X=i=>pl+(i/(Math.max(1,rounds-1)))*(W-pl-10), Y=v=>H-pb-(v/max)*(H-pb-10);
  const lines=show.map(id=>{ const d=D(id); const pts=log.map((e,i)=>`${X(i).toFixed(1)},${Y(e.d[id]||0).toFixed(1)}`).join(' ');
    const mine=d.team===S.teamId; const last=log.length?log[log.length-1].d[id]||0:0;
    return `<polyline points="${pts}" fill="none" stroke="${teamColor(d.team)}" stroke-width="${mine?3.5:2}" ${mine?'':'opacity=".85"'} ${d.team===S.teamId&&d.id!==myTeam().drivers[0]?'stroke-dasharray="6 4"':''}/>
      ${log.length?`<text x="${X(log.length-1)+4}" y="${Y(last)+4}" fill="#fff" font-size="11" font-weight="700">${code3(d)}</text>`:''}`; }).join('');
  const grid=[0,0.25,0.5,0.75,1].map(f=>`<line x1="${pl}" x2="${W-10}" y1="${Y(max*f)}" y2="${Y(max*f)}" stroke="rgba(255,255,255,.07)"/><text x="2" y="${Y(max*f)+4}" fill="#777" font-size="10">${Math.round(max*f)}</text>`).join('');
  const xl=log.map((e,i)=>i%3===0?`<text x="${X(i)}" y="${H-6}" fill="#777" font-size="10" text-anchor="middle">${TRACKS[e.r]?TRACKS[e.r].id.slice(0,3).toUpperCase():''}</text>`:'').join('');
  return log.length>1?`<svg viewBox="0 0 ${W+30} ${H}" class="ptschart">${grid}${xl}${lines}</svg>`:'<p class="sub">Poängutvecklingen visas från och med nu (sparas efter varje race).</p>';
}

screens.review = function(){
  const R=S.review; if(!R) { TAB='overview'; return screens.overview(); }
  const me=myTeam(), champ=D(R.champD), champT=T(R.champT), dor=driverOrder(), cor=constructorOrder();
  const myD=me.drivers.map(D);
  const gc={ 'A+':'#b14cff',A:'#36c24a',B:'#9be04a',C:'#ffd400',D:'#ff8a3d',E:'#ff5050',F:'#e10600' }[R.grade];
  const verdict = R.perf>=2?'Styrelsen är lyrisk – du överträffade alla förväntningar.':R.perf>=1?'Styrelsen är mycket nöjd med säsongen.':R.perf===0?'Styrelsen tycker att du levererade ungefär som bilen tillät.':R.perf===-1?'Styrelsen hade hoppats på mer.':'Styrelsen är djupt besviken – förtroendet har fått sig en törn.';
  const cardFor=(t,stay)=>{ const r=carRankOf(t.id); const cash = stay? S.money+R.prize : t.cash+15; const st=t.drivers.map(D);
    return `<div class="offer ${stay?'stay':''}" style="--tc:${t.color}">
      <div class="of-top">${teamBadge(t,52)}<div><small>${stay?'Stanna kvar':'Jobberbjudande'}</small><b>${t.name}</b></div><div class="of-rank">#${r}<small>bil</small></div></div>
      <div class="of-car">${carSVG(t,300)}</div>
      <div class="of-drv">${st.map(d=>`<div>${helmetSVG(d,34)}<span>${d.name.split(' ').slice(-1)}<small>OVR ${overall(d)}</small></span></div>`).join('')}</div>
      <div class="of-stats"><span><i>Budget</i>${M(cash)}</span><span><i>Anläggningar</i>${'★'.repeat(t.fac.design)}</span><span><i>Mål</i>${expectTxt(r)}</span></div>
      <button class="${stay?'':'primary'} wide" onclick="finishSeason('${t.id}')">${stay?`Fortsätt med ${t.name}`:`Skriv på för ${t.name}`}</button></div>`; };
  return `<div class="review">
   <section class="rv-hero" style="--tc:${teamColor(champ.team)}">
     <div class="rv-conf">${Array.from({length:40},()=>`<i style="left:${Math.random()*100}%;animation-delay:${Math.random()*3}s;background:${pick(['#ffc83d','#fff',teamColor(champ.team),'#e10600'])}"></i>`).join('')}</div>
     <div class="rv-txt"><small>SÄSONGEN ${R.season} ÄR AVGJORD</small><h1>${champ.name}</h1><p>är världsmästare ${R.season} med <b>${champ.points} poäng</b> och ${champ.wins} vinster för ${T(champ.team).name}</p>
       <div class="rv-ct">${teamBadge(champT,34)}<span>Konstruktörsmästare: <b>${champT.name}</b> (${champT.points} p)</span></div></div>
     <div class="rv-champ">${helmetSVG(champ,230)}<div class="rv-trophy">🏆</div></div>
   </section>

   <div class="rv-grid">
    <section class="card rv-me" style="--tc:${me.color}"><h2>Din säsong – ${me.name}</h2>
      <div class="rv-grade"><div class="gr" style="--gc:${gc}">${R.grade}</div><div><b>Styrelsens betyg</b><p>${verdict}</p><small>Bilen var rankad #${R.carRank} – ni slutade P${R.pos} bland konstruktörerna.</small></div></div>
      <div class="kpis rv-k">${kpi('Konstruktör','P'+R.pos,me.points+' poäng')}${kpi('Vinster',myD.reduce((s,d)=>s+d.wins,0))}${kpi('Pallplatser',myD.reduce((s,d)=>s+d.podiums,0))}${kpi('Poles',myD.reduce((s,d)=>s+d.poles,0))}${kpi('Prispengar race',M(R.income))}${kpi('Slutpris',M(R.prize),'betalas ut nu')}</div>
      <div class="rv-drv">${myD.map(d=>{ const f=d.results.filter(p=>p&&p<90); const best=f.length?Math.min(...f):null; const avg=f.length?(f.reduce((a,b)=>a+b,0)/f.length).toFixed(1):'–';
        return `<div class="rvd">${helmetSVG(d,64)}<div><b>${d.name}</b><small>P${dor.indexOf(d)+1} i VM · ${d.points} p · ${d.wins} vinster · bästa P${best||'–'} · snitt P${avg}</small>
          <div class="rv-strip">${TRACKS.map((t,i)=>{const p=d.results[i];return `<i class="${p===1?'s1':p<=3?'s3':p<=10?'s10':p>=90?'sx':''}" title="${t.country}: ${p?(p>=90?'DNF':'P'+p):'–'}">${p?(p>=90?'×':p):''}</i>`}).join('')}</div></div></div>`}).join('')}</div>
    </section>
    <section class="card"><h2>Utmärkelser</h2><div class="awards">${R.awards.map(a=>{const d=D(a.d);return `<div class="aw" style="--tc:${teamColor(d.team)}"><span class="aw-ic">${a.ic}</span>${helmetSVG(d,40)}<div><small>${a.t}</small><b>${d.name}</b><em>${a.v}</em></div></div>`}).join('')}</div></section>
    <section class="card rv-wide"><h2>Poängutveckling – topp 5 + dina förare</h2>${pointsChart()}</section>
    <section class="card"><h2>Slutställning förare</h2><div class="mini-st">${dor.slice(0,10).map((d,i)=>`<div class="ms-row ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,26)}<span>${d.name}</span><em>${d.points}</em></div>`).join('')}</div></section>
    <section class="card"><h2>Slutställning konstruktörer</h2><div class="mini-st">${cor.map((t,i)=>`<div class="ms-row ${t.id===S.teamId?'me':''}" style="--tc:${t.color}"><b>${i+1}</b>${teamBadge(t,24)}<span>${t.name}</span><em>${t.points}</em></div>`).join('')}</div></section>
   </div>

   <section class="rv-offers"><div class="pagehead"><h1>Inför ${R.season+1}</h1><p class="sub">Ditt rykte: <b>${R.rep}/100</b>. ${R.offers.length} stall vill värva dig. Stanna kvar och bygg vidare – eller ta chansen hos ett nytt stall.</p></div>
     <div class="offers">${cardFor(me,true)}${R.offers.map(id=>cardFor(T(id),false)).join('')}</div></section>
  </div>`;
};

function finishSeason(teamId){
  const R=S.review; const old=S.teamId;
  const a=window.alert; window.alert=()=>{}; try{ _endSeasonCore(); } finally { window.alert=a; }
  if(teamId && teamId!==old){
    const t=T(teamId); S.teamId=teamId; S.money=+(t.cash+15).toFixed(1);
    const b=62+t.fac.design*6;
    S.staff={ td:genStaff('Teknisk chef',b), aero:genStaff('Aerochef',b), eng:genStaff('Tävlingsingenjör',b), pit:genStaff('Pitcrew-chef',b) }; S.staff.pit.r=t.crew;
    S.projects=[]; S.incomeHist=[]; S.lastIncome=null;
    news(`✍️ Du har skrivit på som stallchef för ${t.name} inför ${S.season}! Styrelsen förväntar sig: ${expectTxt(carRankOf(teamId)).toLowerCase()}.`);
  } else news(`Du fortsätter som stallchef för ${myTeam().name} – nu siktar vi högre.`);
  S.review=null; S.ptsLog=[]; save(); TAB='overview'; render(); window.scrollTo(0,0);
  if(typeof vnRegStart!=='function') toast(`Säsongen ${S.season} kan börja!`);
}
