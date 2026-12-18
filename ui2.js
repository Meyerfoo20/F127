// ================= F1 27 Manager – ny design för alla skärmar =================
const ICONS = {
  overview:'<path d="M3 11l9-8 9 8v10a1 1 0 0 1-1 1h-5v-7H9v7H4a1 1 0 0 1-1-1z"/>',
  calendar:'<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>',
  standings:'<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM7 6H4a3 3 0 0 0 3 4M17 6h3a3 3 0 0 1-3 4"/>',
  car:'<path d="M14.7 6.3a4 4 0 0 0-5.4 5.4L3 18l3 3 6.3-6.3a4 4 0 0 0 5.4-5.4l-2.5 2.5-2.4-.6-.6-2.4z"/>',
  facilities:'<path d="M3 21V9l6 4V9l6 4V5h6v16z"/>',
  staff:'<circle cx="9" cy="8" r="4"/><path d="M2 21a7 7 0 0 1 14 0M17 4a4 4 0 0 1 0 8M22 21a6 6 0 0 0-4-5.6"/>',
  drivers:'<path d="M4 15a8 8 0 0 1 16 0v3H4z"/><path d="M8 12h10"/><circle cx="12" cy="8" r="1"/>',
  finance:'<path d="M12 2v20M17 6H9.5a3.5 3.5 0 0 0 0 7h5a3.5 3.5 0 0 1 0 7H6"/>'
};
const ico = (k,s=20) => `<svg class="ico" width="${s}" height="${s}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round">${ICONS[k]}</svg>`;
function ovtTxt(o){ return o<0.15?'Nästan omöjlig':o<0.4?'Mycket svår':o<0.65?'Svår':o<0.85?'Medel':'Lätt'; }
function ovtMeter(o){ const lvl=o<0.15?5:o<0.4?4:o<0.65?3:o<0.85?2:1; const col=['#36c24a','#9be04a','#ffd400','#ff8a3d','#e10600'][lvl-1];
  return `<span class="ovtm" title="Omkörningssvårighet">${[1,2,3,4,5].map(i=>`<i style="background:${i<=lvl?col:'rgba(255,255,255,.1)'}"></i>`).join('')}<b style="color:${col}">${ovtTxt(o)}</b></span>`; }
function ovtTip(o){ return o<0.15?'Nästan omöjligt att köra om – kvalet avgör nästan allt. Satsa på kvalsetup och använd undercut i depån.':o<0.4?'Mycket svårt att köra om – startplacering och depåstrategi (undercut) är avgörande.':o<0.65?'Svårt att köra om – du behöver ett tydligt fartövertag eller fräschare däck.':o<0.85?'Omkörningar går om du har bättre fart.':'Lätt att köra om – en dålig kvalplacering går att reparera i racet.'; }
const NAV = [['overview','HQ'],['calendar','Kalender'],['standings','Ställning'],['car','Bil & utveckling'],['facilities','Anläggningar'],['staff','Personal'],['drivers','Förarmarknad'],['finance','Ekonomi']];

function ring(v, max, color, size=86, label='', sub=''){
  const r=size/2-7, c=2*Math.PI*r, f=clamp(v/max,0,1);
  return `<div class="ring" style="width:${size}px;height:${size}px"><svg width="${size}" height="${size}"><circle cx="${size/2}" cy="${size/2}" r="${r}" stroke="rgba(255,255,255,.08)" stroke-width="7" fill="none"/>
   <circle cx="${size/2}" cy="${size/2}" r="${r}" stroke="${color}" stroke-width="7" fill="none" stroke-linecap="round" stroke-dasharray="${c}" stroke-dashoffset="${c*(1-f)}" transform="rotate(-90 ${size/2} ${size/2})" style="filter:drop-shadow(0 0 6px ${color}88)"/></svg>
   <div class="ring-t"><b>${label}</b>${sub?`<small>${sub}</small>`:''}</div></div>`;
}
const attr = (n,v,c) => `<div class="attr"><span>${n}</span><div class="attr-b"><i style="width:${clamp((v-60)/39*100,3,100)}%;background:${c}"></i></div><b>${v}</b></div>`;
const kpi = (label,val,sub='',cls='') => `<div class="kpi ${cls}"><small>${label}</small><b>${val}</b>${sub?`<span>${sub}</span>`:''}</div>`;
const rateColor = v => v>=90?'#b14cff':v>=85?'#36c24a':v>=80?'#ffd400':'#ff8a3d';
const initials = n => n.split(' ').map(x=>x[0]).join('').slice(0,2);

// ---------- Ny ram: sidomeny ----------
function sidenav(){
  const tm=myTeam(); const tr=track();
  return `<div class="sn-team" style="--tc:${tm.color}">${teamBadge(tm,46)}<div><b>${tm.name}</b><small>${S.season} · Runda ${Math.min(S.round+1,24)}</small></div></div>
  <div class="sn-links">${NAV.map(([k,n])=>`<button class="${TAB===k?'on':''}" onclick="go('${k}')">${ico(k)}<span>${n}</span></button>`).join('')}</div>
  ${S.round<24?`<div class="sn-next" style="--tc:${tm.color}" onclick="openWeekend()"><small>NÄSTA RACE</small>${trackSVG(tr.id,70,tm.color)}<b>${tr.country} GP</b><span>${tr.name}</span><div class="sn-go">${S.weekend?'Fortsätt helgen':'Starta helgen'} ▶</div></div>`:''}`;
}
render = function(){
  const app=$('#app');
  if(!S){ app.innerHTML=startScreen(); afterRender(); return; }
  if(S.weekend && S.weekend.stage!=='done' && TAB==='weekend'){ app.innerHTML=topbar()+`<main class="wkmain">${weekendScreen()}</main>`; afterRender(); return; }
  app.innerHTML = topbar()+`<div class="shell"><aside class="sidenav">${sidenav()}</aside><main class="page">${screens[TAB]()}</main></div>`;
  afterRender();
};

// ---------- HQ ----------
screens.overview = function(){
  const tm=myTeam(), tr=track(), ds=tm.drivers.map(D);
  const cor=constructorOrder(), dor=driverOrder(); const pos=cor.findIndex(t=>t.id===S.teamId)+1;
  const carRank=Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a)).findIndex(t=>t.id===S.teamId)+1;
  const trRank=tr?Object.values(S.teams).sort((a,b)=>carPerf(b,tr)-carPerf(a,tr)).findIndex(t=>t.id===S.teamId)+1:0;
  const icon = t => /krasch|bryter|⚠|negativ/i.test(t)?'⚠️':/levererad|uppgrader/i.test(t)?'🔧':/vann|pole|GP:/i.test(t)?'🏁':/klar för|förläng|anställd/i.test(t)?'✍️':'📰';
  return `<div class="dash">
   ${S.round<24?`<section class="hq-hero" style="--tc:${tm.color}">
     <div class="hq-info"><small>Runda ${S.round+1} av 24 · Nästa race</small><h1>${tr.country}<br>Grand Prix</h1><p>${tr.name} · ${tr.laps} varv${SPRINTS.includes(tr.id)?' · <span class="tag">SPRINT</span>':''}</p>
       <div class="hq-chips"><span><i>Aero</i>${Math.round(tr.a*100)}%</span><span><i>Motor</i>${Math.round(tr.p*100)}%</span><span><i>Grepp</i>${Math.round(tr.m*100)}%</span><span class="ovchip"><i>Omkörning</i>${ovtMeter(tr.ovt)}</span><span><i>Slitage</i>${degTxt(tr)}</span><span><i>Regn</i>${Math.round(tr.rain*100)}%</span></div>
       ${tyreInfoHTML(tr)}<button class="primary big glow" onclick="openWeekend()">${S.weekend?'Fortsätt helgen':'Starta tävlingshelgen'} ▶</button></div>
     <div class="hq-map">${trackSVG(tr.id,260,tm.color)}<div class="hq-rank">Din bil här: <b>#${trRank}</b> av 11</div></div>
   </section>`:`<section class="hq-hero"><div class="hq-info"><h1>Säsongen är slut</h1><button class="primary big glow" onclick="endSeason()">Avsluta säsongen ▶</button></div></section>`}
   <div class="kpis">${kpi('Konstruktör','P'+pos,tm.points+' poäng')}${kpi('Bästa förare','P'+(dor.findIndex(d=>d.team===S.teamId)+1),dor.find(d=>d.team===S.teamId).name)}${kpi('Bil','#'+carRank,'betyg '+carOverall(tm).toFixed(1))}${kpi('Kassa',M(S.money),'',S.money<0?'neg':'')}
     <div class="kpi ringk">${ring(S.spent,COST_CAP,S.spent>COST_CAP*0.9?'#e10600':tm.color,70,Math.round(S.spent/COST_CAP*100)+'%')}<div><small>Kostnadstak</small><span>${M(S.spent)} / ${M(COST_CAP)}</span></div></div></div>
   <div class="hq-grid">
     <section class="card hq-drivers"><h2>Dina förare</h2><div class="dcards">${ds.map(d=>{const p=dor.indexOf(d)+1;return `<div class="dcard" style="--tc:${tm.color}">
       <div class="dc-top">${helmetSVG(d,92)}<div><small>#${d.num} · ${d.nat} · ${d.age} år</small><b>${d.name}</b><div class="dc-st"><span><i>VM</i>P${p}</span><span><i>Poäng</i>${d.points}</span><span><i>Vinster</i>${d.wins}</span><span><i>Pall</i>${d.podiums}</span></div></div>${ring(overall(d),100,rateColor(overall(d)),62,overall(d),'OVR')}</div>
       ${attr('Fart',d.pace,tm.color)}${attr('Racecraft',d.race,tm.color)}${attr('Däck',d.tyre,tm.color)}${attr('Regn',d.wet,tm.color)}
       <div class="dc-foot"><span>Moral ${pctBar(d.morale,100,d.morale>70?'#36c24a':d.morale>45?'#ffd400':'#e10600')}</span><span>Kontrakt t.o.m. <b>${d.contract}</b></span></div></div>`}).join('')}</div></section>
     <section class="card"><h2>Bilen</h2><div class="hq-car">${radarSVG(tm)}</div>
       ${['aero','power','mech','rel'].map(k=>{const r=Object.values(S.teams).sort((a,b)=>b.car[k]-a.car[k]).findIndex(t=>t.id===S.teamId)+1;return `<div class="stat"><span>${{aero:'Aerodynamik',power:'Motor/ERS',mech:'Mekaniskt',rel:'Tillförlitlighet'}[k]}</span>${bar(tm.car[k]-70,30,tm.color)}<b>${tm.car[k].toFixed(1)}</b><small>#${r}</small></div>`}).join('')}
       <div class="projmini">${S.projects.length?S.projects.map(p=>`<div><span>🔧 ${PARTS.find(x=>x.k===p.k).n}</span><small>${p.left} race kvar</small></div>`).join(''):'<small>Inga utvecklingsprojekt – <a onclick="go(\'car\')">starta ett</a></small>'}</div></section>
     <section class="card"><h2>Mästerskapet</h2><div class="mini-st">${dor.slice(0,6).map((d,i)=>`<div class="ms-row ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,28)}<span>${d.name}</span><em>${d.points}</em></div>`).join('')}</div>
       <h2 style="margin-top:14px">Konstruktörer</h2><div class="mini-st">${cor.slice(0,5).map((t,i)=>`<div class="ms-row ${t.id===S.teamId?'me':''}" style="--tc:${t.color}"><b>${i+1}</b>${teamBadge(t,26)}<span>${t.name}</span><em>${t.points}</em></div>`).join('')}</div>
       <button class="sm wide" onclick="go('standings')">Hela ställningen →</button></section>
     <section class="card"><h2>Kommande race</h2><div class="upc">${TRACKS.slice(S.round,S.round+4).map((t,i)=>`<div class="upc-r ${i===0?'next':''}">${trackSVG(t.id,46,i===0?tm.color:'#bbb')}<div><b>${t.country}</b><small>R${S.round+i+1} · ${t.name}</small></div>${SPRINTS.includes(t.id)?'<span class="tag">S</span>':''}</div>`).join('')||'<small>Inga fler race.</small>'}</div></section>
     <section class="card hq-news"><h2>Nyheter</h2><ul class="newsfeed">${S.news.slice(0,9).map(n=>`<li><i>${icon(n.txt)}</i><div><small>${n.s} · Runda ${n.r+1}</small>${n.txt}</div></li>`).join('')}</ul></section>
   </div></div>`;
};

// ---------- Bil & utveckling ----------
screens.car = function(){
  const tm=myTeam(); const pos=constructorOrder().findIndex(t=>t.id===S.teamId);
  const maxProj = tm.fac.factory>=3?3:2;
  const field=Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a));
  const statName={aero:'Aerodynamik',power:'Motor',mech:'Mekaniskt',rel:'Tillförlitlighet'};
  return `<section class="hero carhero" style="--tc:${tm.color}"><div>${teamBadge(tm,64)}<h1>${tm.name}</h1><p class="sub">Bilbetyg ${carOverall(tm).toFixed(2)} · rank ${field.findIndex(t=>t.id===S.teamId)+1} av 11</p>
     <div class="carkpi">${kpi('ATR-tid',Math.round(ATR[pos]*100)+'%','vindtunnel')}${kpi('Projekt',S.projects.length+'/'+maxProj,'parallellt')}${kpi('Budget kvar',M(COST_CAP-S.spent),'under taket')}</div></div>
     <div class="bigcar">${carSVG(tm,520)}</div><div>${radarSVG(tm)}<p class="small center">Streckat = fältets snitt</p></div></section>
   ${S.projects.length?`<section class="card mt"><h2>I produktion</h2><div class="prodgrid">${S.projects.map(p=>{const part=PARTS.find(x=>x.k===p.k);const tot=buildRaces(p.i);return `<div class="prod">${ring(tot-p.left,tot,tm.color,64,p.left,'race')}<div><b>${part.n}</b><small>${INTENSITY[p.i].n} uppgradering · ${statName[part.stat]}</small><span>Förväntat <b class="pos">+${p.exp.toFixed(2)}</b></span></div></div>`}).join('')}</div></section>`:''}
   <h2 class="sec">Utvecklingsprojekt</h2>
   <div class="partgrid">${PARTS.map(p=>{const busy=S.projects.some(x=>x.k===p.k);return `<div class="part ${busy?'busy':''}" style="--tc:${tm.color}">
     <div class="part-h"><div><b>${p.n}</b><small>${statName[p.stat]}</small></div><div class="part-v">${tm.car[p.stat].toFixed(1)}</div></div>
     ${busy?'<div class="part-busy">🔧 Under utveckling</div>':`<div class="part-opts">${INTENSITY.map((it,ii)=>`<button onclick="startProject('${p.k}',${ii})"><span>${it.n}</span><b>+${expGain(p,ii).toFixed(2)}</b><small>${M(it.cost)} · ${buildRaces(ii)} race</small></button>`).join('')}</div>`}</div>`}).join('')}</div>
   <section class="card mt"><h2>Fältet – bilprestanda</h2><div class="fieldbars">${field.map((t,i)=>`<div class="fb ${t.id===S.teamId?'me':''}"><b>${i+1}</b>${teamBadge(t,26)}<span>${t.name}</span><div class="fb-bars">${['aero','power','mech'].map(k=>`<i title="${statName[k]} ${t.car[k].toFixed(1)}" style="width:${clamp((t.car[k]-70)/30*100,2,100)}%;background:${t.color};opacity:${k==='aero'?1:k==='power'?.7:.45}"></i>`).join('')}</div><em>${carOverall(t).toFixed(2)}</em></div>`).join('')}</div>
   <p class="small">Staplar: aero / motor / mekaniskt</p></section>`;
};

// ---------- Anläggningar ----------
const FAC_ICON={design:'📐',tunnel:'🌬️',cfd:'💻',factory:'🏭',sim:'🎮',pit:'⏱️'};
screens.facilities = function(){
  const tm=myTeam();
  return `<div class="pagehead"><h1>Anläggningar</h1><p class="sub">Uppgradering kostar nivå × €4M (räknas inte mot kostnadstaket). Underhåll €0.08M per nivå och race.</p></div>
  <div class="facgrid2">${FACILITIES.map(f=>{const l=tm.fac[f.k];return `<div class="fac2" style="--tc:${tm.color}"><div class="fac-ic">${FAC_ICON[f.k]}</div><h3>${f.n}</h3><p>${f.d}</p>
   <div class="pips">${[1,2,3,4,5].map(i=>`<i class="${i<=l?'on':''}"></i>`).join('')}</div><small>Nivå ${l} av 5</small>
   ${l<5?`<button class="primary" onclick="upgradeFac('${f.k}')">Uppgradera · ${M(l*4)}</button>`:'<div class="maxed">✔ Max nivå</div>'}</div>`}).join('')}</div>`;
};

// ---------- Personal ----------
screens.staff = function(){
  const tm=myTeam();
  const card=(s,btn)=>`<div class="staffc" style="--tc:${tm.color}"><div class="av">${initials(s.name)}</div><div class="sc-i"><small>${s.role}</small><b>${s.name}</b><span>Lön ${M(staffSalary(s.r))}/år</span></div>${ring(s.r,100,rateColor(s.r),58,s.r)}${btn||''}</div>`;
  return `<div class="pagehead"><h1>Personal</h1><p class="sub">Teknisk chef och aerochef styr utvecklingen, tävlingsingenjören setup-feedbacken och pitcrew-chefen pitstoppen.</p></div>
  <h2 class="sec">Ditt team</h2><div class="staffgrid">${Object.values(S.staff).map(s=>card(s)).join('')}</div>
  <h2 class="sec">Tillgängliga på marknaden</h2><div class="staffgrid">${S.staffPool.map((s,i)=>card(s,`<button class="sm" onclick="hireStaff(${i})">Anställ · ${M(s.r/25)}</button>`)).join('')}</div>`;
};

// ---------- Förarmarknad ----------
let MKT='all';
screens.drivers = function(){
  const all=Object.values(S.drivers).filter(d=>!d.inAcademy).filter(d=>MKT==='all'||(MKT==='mine'&&d.team===S.teamId)||(MKT==='free'&&!d.team)||(MKT==='young'&&d.age<=24)).sort((a,b)=>overall(b)-overall(a));
  return `<div class="pagehead row"><div><h1>Förarmarknad</h1><p class="sub">Fria agenter kostar en värvningsbonus. Kontrakterade förare kräver utköp (2× lön).</p></div>
   <div class="seg filt">${[['all','Alla'],['mine','Mina'],['free','Fria agenter'],['young','Unga talanger']].map(([k,n])=>`<button class="${MKT===k?'on':''}" onclick="MKT='${k}';render()">${n}</button>`).join('')}</div></div>
  <div class="mktgrid">${all.map(d=>{const mine=d.team===S.teamId;const tc=d.team?teamColor(d.team):'#777';const o=overall(d);return `<div class="mkt ${mine?'mine':''}" style="--tc:${tc}">
    <div class="mk-top">${helmetSVG(d,64)}<div><b>${d.name}</b><small>${d.nat} · ${d.age} år · #${d.num}</small><div class="mk-team">${d.team?teamBadge(T(d.team),18)+T(d.team).name:'<i>Fri agent</i>'}</div></div>${ring(o,100,rateColor(o),54,o)}</div>
    ${attr('Fart',d.pace,tc)}${attr('Race',d.race,tc)}${attr('Däck',d.tyre,tc)}${attr('Regn',d.wet,tc)}
    <div class="mk-val"><span>Marknadsvärde</span><b>${M(marketValue(d))}</b>${mvTrend(d)}</div><div class="mk-foot"><span>${d.team?M(d.salary)+'/år · t.o.m. '+d.contract:'Begär '+M(d.salary)+'/år'}</span>${mine?`<button class="sm" onclick="extend('${d.id}')">Förläng</button>`:`<button class="sm primary" onclick="sign('${d.id}')">Värva</button>`}</div></div>`}).join('')}</div>`;
};

// ---------- Ekonomi ----------
screens.finance = function(){
  const tm=myTeam(); const sal=tm.drivers.reduce((s,id)=>s+D(id).salary,0); const st=Object.values(S.staff).reduce((s,x)=>s+staffSalary(x.r),0);
  const up=Object.values(tm.fac).reduce((a,b)=>a+b,0)*0.08;
  const inc=tm.sponsor, exp=sal/24+st/24+up; const net=inc-exp;
  const rows=[['Sponsorintäkt',inc,'#36c24a'],['Förarlöner',-sal/24,'#e10600'],['Personallöner',-st/24,'#ff8a3d'],['Underhåll',-up,'#ffd400']];
  const mx=Math.max(...rows.map(r=>Math.abs(r[1])));
  return `<div class="pagehead"><h1>Ekonomi</h1></div>
  <div class="kpis">${kpi('Kassa',M(S.money),'',S.money<0?'neg':'')}${kpi('Netto per race',(net>=0?'+':'')+M(net),'före prispengar',net<0?'neg':'')}${kpi('Förarlöner/år',M(sal))}${kpi('Personal/år',M(st))}
   <div class="kpi ringk">${ring(S.spent,COST_CAP,S.spent>COST_CAP*0.9?'#e10600':tm.color,70,Math.round(S.spent/COST_CAP*100)+'%')}<div><small>Kostnadstak</small><span>${M(S.spent)} / ${M(COST_CAP)}</span></div></div></div>
  <div class="grid2"><section class="card"><h2>Per race</h2><div class="flow">${rows.map(([n,v,c])=>`<div class="fl-r"><span>${n}</span><div class="fl-b"><i style="width:${Math.abs(v)/mx*100}%;background:${c}"></i></div><b class="${v<0?'neg':'pos'}">${v>=0?'+':''}${M(v)}</b></div>`).join('')}</div>
   <p class="small">Resultatbonus: €0.06M per poäng. Prispengar vid säsongsslut: P1 ≈ €108M … P11 ≈ €28M. Överskrids kostnadstaket blir det böter.</p></section>
   <section class="card"><h2>Historik</h2>${S.history.length?`<div class="mini-st">${S.history.map(h=>`<div class="ms-row"><b>${h.s}</b><span>P${h.pos} konstruktör · ${h.pts} p</span><em>🏆 ${h.champ}</em></div>`).join('')}</div>`:'<p class="sub">Ingen historik ännu – kör din första säsong!</p>'}</section></div>`;
};

// ---------- Kalender ----------
screens.calendar = function(){
  const tm=myTeam();
  return `<div class="pagehead"><h1>Kalender ${S.season}</h1><p class="sub">${S.round} av 24 race körda · ${SPRINTS.length} sprinthelger</p></div>
  <div class="calgrid2">${TRACKS.map((t,i)=>{const r=S.results[i]; const w=r?D(r.order[0]):null; const my=r?r.order.findIndex(id=>D(id).team===S.teamId)+1:0;
   return `<div class="cal2 ${i===S.round?'cur':''} ${r?'done':''} ${i>S.round?'fut':''}" style="--tc:${tm.color}"><div class="c2-n">${String(i+1).padStart(2,'0')}</div>
    <div class="c2-map">${trackSVG(t.id,110,i===S.round?tm.color:r?'#888':'#ddd')}</div>
    <b>${t.country}${SPRINTS.includes(t.id)?' <span class="tag">S</span>':''}</b><small>${t.name} · ${t.laps} varv · ${t.tyre?t.tyre.stops+' stopp':''}</small>
    ${w?`<div class="c2-w">${helmetSVG(w,26)}<span>${w.name.split(' ').slice(-1)}</span><em>${my?'Du P'+my:'Du DNF'}</em></div>`:i===S.round?`<button class="primary sm" onclick="openWeekend()">Nästa race ▶</button>`:'<div class="c2-w fut"><span>Kommande</span></div>'}<div class="c2-ov">${ovtMeter(t.ovt)}</div></div>`}).join('')}</div>`;
};

// ---------- Träning ----------
practiceScreen = function(){
  const tm=myTeam();
  const fbClass = t => !t?'':t.startsWith('✔')?'ok':t.startsWith('Mycket')?'bad':t.startsWith('Lite')?'near':'mid';
  return `<div class="prac">${tm.drivers.map(id=>{const d=D(id),s=S.weekend.setup[id];const c=s.conf;
   return `<section class="pcard" style="--tc:${tm.color}"><div class="pc-h">${helmetSVG(d,64)}<div><small>Fri träning</small><b>${d.name}</b><div class="runs">${Array.from({length:4+tm.fac.sim},(_,i)=>`<i class="${i<s.runs?'on':''}"></i>`).join('')}<span>${s.runs} körningar kvar</span></div></div>
     ${ring(c??0,100,c==null?'#555':c>80?'#36c24a':c>55?'#ffd400':'#e10600',78,c!=null?Math.round(c)+'%':'?','setup')}</div>
     ${SETUP_PARAMS.map((p,i)=>`<div class="sl2"><label>${p}</label><div class="sl-wrap"><input type="range" min="0" max="100" value="${s.vals[i]}" oninput="S.weekend.setup['${id}'].vals[${i}]=+this.value;this.parentNode.nextElementSibling.textContent=this.value"></div><b>${s.vals[i]}</b><em class="fbk ${fbClass(s.fb&&s.fb[i])}">${s.fb?s.fb[i]:'–'}</em></div>`).join('')}
     <button class="primary wide" ${s.runs<=0?'disabled':''} onclick="practiceRun('${id}')">▶ Kör långkörning</button></section>`}).join('')}
   <section class="pinfo card"><h2>Så funkar det</h2><p>Ställ in reglagen och kör. Föraren säger om varje inställning ska <b>höjas</b> eller <b>sänkas</b>. Ju närmare idealet, desto högre setup-förtroende – upp till ~0.55 s snabbare per varv i kval och race.</p>
     <p class="small">Simulatornivå (${tm.fac.sim}/5) och tävlingsingenjör (${S.staff.eng.r}) avgör hur exakt feedbacken är.</p>
     <button class="primary big glow wide" onclick="toQuali()">Gå till kvalificering ▶</button></section></div>`;
};

// ---------- Kval ----------
qualiScreen = function(){
  const q=S.weekend.quali; const tm=myTeam(); const names=['Q1','Q2','Q3'];
  const rows=Object.values(S.drivers).filter(d=>d.team).sort((a,b)=>qRank(a)-qRank(b));
  const last=Math.max(0,q.session-1);
  const best=rows[0]&&q.times[rows[0].id]?q.times[rows[0].id][last]:null;
  const cut = q.session===1?16:q.session===2?10:99;
  return `<div class="quali"><section class="card qside">
    <div class="qtabs">${names.map((n,i)=>`<span class="${i===q.session?'on':i<q.session?'done':''}">${n}</span>`).join('')}</div>
    ${q.session<3?`<h2>${names[q.session]} – risknivå</h2>${tm.drivers.filter(id=>!q.out.includes(id)).map(id=>`<div class="qrisk">${helmetSVG(D(id),48)}<b>${D(id).name.split(' ').slice(-1)}</b><div class="seg">${['🛡 Säker','Normal','🔥 Attack'].map((n,i)=>`<button class="${(S.weekend.risk[id]??1)===i?'on':''}" onclick="S.weekend.risk['${id}']=${i};render()">${n}</button>`).join('')}</div></div>`).join('')}
      ${tm.drivers.every(id=>q.out.includes(id))?'<p class="sub">Båda dina förare är utslagna.</p>':''}
      <button class="primary big glow wide" onclick="runQuali()">🏁 Kör ${names[q.session]}</button>
      <div class="sugg ov">${ovtMeter(track().ovt)}<span>${ovtTip(track().ovt)}</span></div><p class="small">Säker = färre misstag men långsammare. Attack = snabbare men större risk. Q1: 6 slås ut · Q2: 6 slås ut · Q3: topp 10 om pole.</p>`
    :`<div class="pole" style="--tc:${teamColor(D(S.weekend.grid[0]).team)}"><small>POLE POSITION</small>${helmetSVG(D(S.weekend.grid[0]),110)}<b>${D(S.weekend.grid[0]).name}</b><span>${fmt(q.times[S.weekend.grid[0]][2])}</span></div>
      <div class="mygrid">${tm.drivers.map(id=>`<div>${helmetSVG(D(id),36)}<span>${D(id).name.split(' ').slice(-1)}</span><b>P${S.weekend.grid.indexOf(id)+1}</b></div>`).join('')}</div>
      <button class="primary big glow wide" onclick="toRace()">Till racet ▶</button>`}</section>
   <section class="card qtable"><h2>Tidtagning ${q.session?names[last]:''}</h2><div class="qrows">
    ${rows.map((d,i)=>{const t=q.times[d.id]||[]; const lt=t[last]; const out=q.out.includes(d.id); return `${i===cut&&q.session<3?'<div class="qcut">UTSLAGNINGSZON</div>':''}<div class="qrow ${d.team===S.teamId?'me':''} ${out?'out':''}" style="--tc:${teamColor(d.team)}"><b class="qp">${i+1}</b><i class="tw-bar"></i>${helmetSVG(d,26)}<span class="qn">${d.name}</span><small>${T(d.team).short}</small>
     ${[0,1,2].map(k=>`<span class="qt ${k===last?'cur':''}">${t[k]?fmt(t[k]):''}</span>`).join('')}<span class="qg">${lt&&best&&i?'+'+(lt-best).toFixed(3):''}</span></div>`}).join('')}</div></section></div>`;
};

// ---------- Strategi före start ----------
raceScreen = (function(prev){ return function(){
  if(RACE) return prev();
  const tm=myTeam(); const grid=S.weekend.grid;
  return `<div class="prerace"><section class="card gridcard"><h2>Startgrid</h2><div class="sgrid">${grid.map((id,i)=>{const d=D(id);return `<div class="slot ${i%2?'r':'l'} ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,30)}<span>${code3(d)}</span></div>`}).join('')}</div></section>
   <section class="card stratcard"><h2>Strategi</h2>
    ${tm.drivers.map(id=>{const pos=grid.indexOf(id)+1;const cur=tyreMemory[id]||defaultTyre();return `<div class="strat" style="--tc:${tm.color}">${helmetSVG(D(id),58)}<div class="st-i"><b>${D(id).name}</b><small>Startar P${pos}</small></div>
      <div class="tyrepick">${Object.keys(COMPOUNDS).map(c=>`<button class="${cur===c?'on':''}" onclick="tyreMemory['${id}']='${c}';render()"><i class="tyre lg" style="--cc:${COMPOUNDS[c].c}">${c}</i><small>${COMPOUNDS[c].n}</small></button>`).join('')}</div></div>`}).join('')}
    <div class="sugg">💡 <b>Strategens förslag:</b> ${suggestStrategy()}</div><div class="sugg ov">${ovtMeter(track().ovt)}<span>${ovtTip(track().ovt)}</span></div>
    <div class="wxbox">${weatherTxt(S.weekend.weather.rain)} · Regnrisk ${Math.round(track().rain*100)}% · Slitage ${track().wear>1.15?'högt':track().wear<0.95?'lågt':'medel'} · Minst två torrdäcksblandningar i torrt race</div>
    <button class="primary big glow wide" onclick="startRace()">🚦 Starta racet</button></section></div>`;
}; })(raceScreen);

// Strategen sköter depåstopp som standard (kan stängas av per förare under racet)
startRace = (function(prev){ return function(){ myTeam().drivers.forEach(id=>{ if(autoPlayer[id]===undefined) autoPlayer[id]=true; }); prev(); }; })(startRace);
