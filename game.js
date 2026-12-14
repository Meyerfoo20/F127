// ================= F1 27 Manager – spelmotor =================
const $ = s => document.querySelector(s);
const rnd = (a,b) => a + Math.random()*(b-a);
const ri = (a,b) => Math.floor(rnd(a,b+1));
const clamp = (v,a,b) => Math.max(a,Math.min(b,v));
const pick = arr => arr[Math.floor(Math.random()*arr.length)];
const gauss = () => { let u=0,v=0; while(!u)u=Math.random(); while(!v)v=Math.random(); return Math.sqrt(-2*Math.log(u))*Math.cos(2*Math.PI*v); };
const M = v => '€' + v.toFixed(1) + 'M';
const fmt = t => { const m=Math.floor(t/60), s=t-m*60; return m+':'+(s<10?'0':'')+s.toFixed(3); };
const POINTS = [25,18,15,12,10,8,6,4,2,1];
const SPRINT_POINTS = [8,7,6,5,4,3,2,1];
const COST_CAP = 215;
const SAVE_KEY = 'f127manager_save';
const SETUP_PARAMS = ['Frontvinge','Bakvinge','Differential','Fjädring','Markfrigång'];

let S = null;          // sparat speltillstånd
let TAB = 'overview';  // aktiv flik
let RACE = null;       // pågående race (sparas ej)
let TIMER = null;

// ---------- Hjälpare ----------
const T = id => S.teams[id];
const D = id => S.drivers[id];
const myTeam = () => T(S.teamId);
const track = () => TRACKS[S.round];
const teamColor = id => id && S.teams[id] ? S.teams[id].color : '#666';
function overall(d){ return Math.round(d.pace*0.4 + d.race*0.3 + d.tyre*0.15 + d.wet*0.15); }
function carPerf(team, tr){ const c=team.car; return c.aero*tr.a + c.power*tr.p + c.mech*tr.m; }
function carOverall(team){ const c=team.car; return (c.aero*0.4+c.power*0.35+c.mech*0.25); }
function news(txt){ S.news.unshift({r:S.round, s:S.season, txt}); S.news = S.news.slice(0,40); }
function genStaff(role, base){ return {name: pick(FIRST)+' '+pick(LAST), r: clamp(Math.round(base+rnd(-6,6)),55,99), role}; }
function staffSalary(r){ return +(0.3 + Math.pow((r-50)/50,2)*4.5).toFixed(1); }
function constructorOrder(){ return Object.values(S.teams).sort((a,b)=>b.points-a.points || carOverall(b)-carOverall(a)); }
function driverOrder(){ return Object.values(S.drivers).filter(d=>d.team).sort((a,b)=>b.points-a.points || b.wins-a.wins); }
function save(){ try{ localStorage.setItem(SAVE_KEY, JSON.stringify(S)); }catch(e){} }
function toast(msg){ const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),2600); }

// ---------- Nytt spel ----------
function newGame(teamId){
  S = { v:1, season:2027, round:0, teamId, teams:{}, drivers:{}, projects:[], news:[], results:[], spent:0, weekend:null, history:[] };
  TEAMS.forEach(t => {
    S.teams[t.id] = { ...JSON.parse(JSON.stringify(t)), points:0, cash:t.cash,
      fac:{design:t.fac,tunnel:t.fac,cfd:t.fac,factory:t.fac,sim:t.fac,pit:t.fac}, crew: 70 + t.fac*5 + ri(-3,3), setupSkill: 60+t.fac*6 };
  });
  DRIVERS.forEach(d => {
    const team = TEAMS.find(t=>t.drivers.includes(d.id));
    S.drivers[d.id] = { ...d, team: team?team.id:null, points:0, wins:0, podiums:0, poles:0, morale:70, contract: team ? 2027+ri(0,2) : 0, results:[] };
  });
  const tm = myTeam();
  const b = 62 + tm.fac.design*6;
  S.staff = { td:genStaff('Teknisk chef',b), aero:genStaff('Aerochef',b), eng:genStaff('Tävlingsingenjör',b), pit:genStaff('Pitcrew-chef',b) };
  S.staff.pit.r = tm.crew;
  S.money = tm.cash;
  S.staffPool = Array.from({length:8},()=>{ const roles=['td','aero','eng','pit']; const k=pick(roles); const s=genStaff({td:'Teknisk chef',aero:'Aerochef',eng:'Tävlingsingenjör',pit:'Pitcrew-chef'}[k], ri(62,92)); s.k=k; return s; });
  news(`Välkommen till ${tm.name}! Styrelsen förväntar sig resultat säsongen ${S.season}.`);
  news(`Kostnadstaket för säsongen är ${M(COST_CAP)}.`);
  save(); TAB='overview'; render();
}

// ---------- Rendering ----------
function render(){
  const app = $('#app');
  if(!S){ app.innerHTML = startScreen(); return; }
  if(S.weekend && S.weekend.stage!=='done' && TAB==='weekend'){ app.innerHTML = topbar()+`<main>${weekendScreen()}</main>`; afterRender(); return; }
  const tabs = [['overview','Översikt'],['calendar','Kalender'],['standings','Ställning'],['car','Bil & utveckling'],['facilities','Anläggningar'],['staff','Personal'],['drivers','Förare & kontrakt'],['finance','Ekonomi']];
  app.innerHTML = topbar() + `<nav>${tabs.map(([k,n])=>`<button class="${TAB===k?'on':''}" onclick="go('${k}')">${n}</button>`).join('')}</nav><main>${screens[TAB]()}</main>`;
  afterRender();
}
function go(t){ TAB=t; render(); window.scrollTo(0,0); }
function afterRender(){ if(RACE && TAB==='weekend' && S.weekend.stage==='race') drawRace(); }

function topbar(){
  const tm=myTeam(); const tr=track();
  const pos = constructorOrder().findIndex(t=>t.id===S.teamId)+1;
  return `<header style="--tc:${tm.color}"><div class="brand"><span class="logo">F1</span> 27 MANAGER</div>
   <div class="hstat"><b style="color:${tm.color}">${tm.name}</b><span>Säsong ${S.season}</span><span>Runda ${Math.min(S.round+1,24)}/24</span><span>P${pos} konstruktör</span><span>Kassa <b>${M(S.money)}</b></span><span>Kostnadstak ${M(S.spent)} / ${M(COST_CAP)}</span></div>
   <div>${S.round<24?`<button class="primary" onclick="openWeekend()">${S.weekend?'Fortsätt helgen':'Till '+tr.name} ▶</button>`:`<button class="primary" onclick="endSeason()">Avsluta säsongen ▶</button>`}
   <button class="ghost" onclick="menu()">☰</button></div></header>`;
}

function startScreen(){
  const has = !!localStorage.getItem(SAVE_KEY);
  return `<div class="start"><h1><span class="logo">F1</span> 27 MANAGER</h1><p class="sub">Välj ditt stall för säsongen 2027</p>
  ${has?`<button class="primary big" onclick="loadGame()">Fortsätt sparat spel</button>`:''}
  <div class="teamgrid">${TEAMS.map(t=>{const c=t.car;const ov=(c.aero*0.4+c.power*0.35+c.mech*0.25).toFixed(1);
   return `<div class="teampick" style="--tc:${t.color}" onclick="newGame('${t.id}')"><h3>${t.name}</h3><small>${t.pu}-motor</small>
   <div>${t.drivers.map(id=>DRIVERS.find(d=>d.id===id).name).join(' · ')}</div>
   <div class="mini">Bil ${ov} · Kassa ${M(t.cash)} · Anläggningar ${'★'.repeat(t.fac)}</div></div>`}).join('')}</div>
  <p class="sub small">Svårast: Cadillac / Haas · Lättast: Mercedes / McLaren</p></div>`;
}
function loadGame(){ try{ S=JSON.parse(localStorage.getItem(SAVE_KEY)); DRIVERS.forEach(d=>{ if(!S.drivers[d.id]) S.drivers[d.id]={...d,team:null,points:0,wins:0,podiums:0,poles:0,morale:70,contract:0,results:[]}; }); if(S.teams.haas && S.teams.haas.drivers.includes('ocon') && S.drivers.camara && !S.drivers.camara.team){ const h=S.teams.haas; h.drivers[h.drivers.indexOf('ocon')]='camara'; S.drivers.camara.team='haas'; S.drivers.camara.contract=S.season+1; S.drivers.ocon.team=null; save(); } RACE=null; TAB='overview'; render(); }catch(e){ alert('Kunde inte läsa sparfilen.'); } }
function menu(){
  const c = prompt('Meny:\n1 = Exportera sparfil\n2 = Importera sparfil\n3 = Nytt spel (raderar sparning)\n4 = Visa introt');
  if(c==='4' && window.F1Intro) F1Intro.replay();
  if(c==='1'){ const blob=new Blob([JSON.stringify(S)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`F1-27-Manager-${S.season}-R${S.round+1}.json`; a.click(); }
  if(c==='2'){ const i=document.createElement('input'); i.type='file'; i.accept='.json'; i.onchange=()=>{ const r=new FileReader(); r.onload=()=>{ try{S=JSON.parse(r.result); save(); render();}catch(e){alert('Ogiltig fil');} }; r.readAsText(i.files[0]); }; i.click(); }
  if(c==='3' && confirm('Radera sparning och börja om?')){ localStorage.removeItem(SAVE_KEY); S=null; RACE=null; clearInterval(TIMER); render(); }
}

function bar(v,max=100,color='var(--accent)'){ return `<div class="bar"><i style="width:${clamp(v/max*100,0,100)}%;background:${color}"></i></div>`; }
function driverChip(d){ return `<span class="chip" style="--tc:${teamColor(d.team)}">${d.name}</span>`; }

const screens = {
  overview(){
    const tm=myTeam(); const tr=track();
    const ds=tm.drivers.map(D);
    const rank = k => Object.values(S.teams).sort((a,b)=>b.car[k]-a.car[k]).findIndex(t=>t.id===S.teamId)+1;
    return `<div class="grid2">
    <section class="card"><h2>Nästa race</h2>${S.round<24?`<div class="big">${tr.name}</div><p>${tr.country} · ${tr.laps} varv · ${SPRINTS.includes(tr.id)?'<b class="tag">SPRINTHELG</b>':'Ordinarie helg'}</p>
      <p>Banprofil: Aero ${Math.round(tr.a*100)}% · Motor ${Math.round(tr.p*100)}% · Mekaniskt grepp ${Math.round(tr.m*100)}%</p>
      <p>Omkörningar: ${tr.ovt>0.9?'Lätt':tr.ovt>0.5?'Medel':'Svårt'} · Däckslitage: ${tr.wear>1.15?'Högt':tr.wear<0.95?'Lågt':'Medel'} · Regnrisk ${Math.round(tr.rain*100)}%</p>
      <p>Din bils prestanda här: <b>${carPerf(tm,tr).toFixed(1)}</b> (rank ${Object.values(S.teams).sort((a,b)=>carPerf(b,tr)-carPerf(a,tr)).findIndex(t=>t.id===S.teamId)+1} av 11)</p>
      <button class="primary" onclick="openWeekend()">Starta tävlingshelgen</button>`:'<p>Säsongen är slut.</p><button class="primary" onclick="endSeason()">Avsluta säsongen</button>'}</section>
    <section class="card"><h2>Dina förare</h2>${ds.map(d=>`<div class="drow"><div><b>#${d.num} ${d.name}</b> <small>${d.nat} · ${d.age} år</small><br><small>Poäng ${d.points} · Vinster ${d.wins} · Pallplatser ${d.podiums} · Moral ${d.morale}</small></div><div class="ovr">${overall(d)}</div></div>`).join('')}</section>
    <section class="card"><h2>Bilen</h2>
      ${['aero','power','mech','rel'].map(k=>`<div class="stat"><span>${{aero:'Aerodynamik',power:'Motor/ERS',mech:'Mekaniskt grepp',rel:'Tillförlitlighet'}[k]}</span>${bar(tm.car[k]-60,40,tm.color)}<b>${tm.car[k].toFixed(1)}</b><small>#${rank(k)}</small></div>`).join('')}
      <p class="small">Pågående projekt: ${S.projects.length||'inga'}</p></section>
    <section class="card"><h2>Nyheter</h2><ul class="news">${S.news.slice(0,12).map(n=>`<li><small>${n.s} R${n.r+1}</small> ${n.txt}</li>`).join('')}</ul></section>
    </div>`;
  },
  calendar(){
    return `<section class="card"><h2>Kalender ${S.season}</h2><table><tr><th>#</th><th>Grand Prix</th><th>Bana</th><th>Varv</th><th>Vinnare</th><th>Ditt bästa</th></tr>
    ${TRACKS.map((t,i)=>{const r=S.results[i];return `<tr class="${i===S.round?'cur':''}"><td>${i+1}</td><td>${t.country}${SPRINTS.includes(t.id)?' <span class="tag">S</span>':''}</td><td>${t.name}</td><td>${t.laps}</td><td>${r?driverChip(D(r.order[0])):'–'}</td><td>${r?('P'+(r.order.findIndex(id=>D(id).team===S.teamId)+1)):''}</td></tr>`}).join('')}</table></section>`;
  },
  standings(){
    const dor=driverOrder(), cor=constructorOrder();
    return `<div class="grid2"><section class="card"><h2>Förarmästerskapet</h2><table><tr><th>P</th><th>Förare</th><th>Stall</th><th>V</th><th>Poäng</th></tr>
    ${dor.map((d,i)=>`<tr class="${d.team===S.teamId?'me':''}"><td>${i+1}</td><td>${driverChip(d)}</td><td>${T(d.team).short}</td><td>${d.wins}</td><td><b>${d.points}</b></td></tr>`).join('')}</table></section>
    <section class="card"><h2>Konstruktörsmästerskapet</h2><table><tr><th>P</th><th>Stall</th><th>Poäng</th><th>ATR</th></tr>
    ${cor.map((t,i)=>`<tr class="${t.id===S.teamId?'me':''}"><td>${i+1}</td><td><span class="chip" style="--tc:${t.color}">${t.name}</span></td><td><b>${t.points}</b></td><td>${Math.round(ATR[i]*100)}%</td></tr>`).join('')}</table>
    <h2 style="margin-top:18px">Resultatmatris</h2><div class="scroll"><table class="matrix"><tr><th>Förare</th>${TRACKS.slice(0,Math.max(S.round,1)).map(t=>`<th>${t.id.slice(0,3).toUpperCase()}</th>`).join('')}</tr>
    ${dor.slice(0,22).map(d=>`<tr><td>${d.name.split(' ').slice(-1)}</td>${TRACKS.slice(0,Math.max(S.round,1)).map((t,i)=>{const p=d.results[i];return `<td class="${p===1?'p1':p<=3?'pod':p<=10?'pts':''}">${p?(p>22?'DNF':p):''}</td>`}).join('')}</tr>`).join('')}</table></div></section></div>`;
  },
  car(){
    const tm=myTeam(); const pos=constructorOrder().findIndex(t=>t.id===S.teamId);
    const maxProj = tm.fac.factory>=3?3:2;
    const field = Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a));
    return `<div class="grid2"><section class="card"><h2>Starta utvecklingsprojekt</h2>
     <p class="small">ATR-faktor (vindtunneltid efter placering): <b>${Math.round(ATR[pos]*100)}%</b> · Projekt igång: ${S.projects.length}/${maxProj} · Kvar under kostnadstaket: ${M(COST_CAP-S.spent)}</p>
     <table><tr><th>Del</th><th>Påverkar</th>${INTENSITY.map(i=>`<th>${i.n}</th>`).join('')}</tr>
     ${PARTS.map(p=>`<tr><td>${p.n}</td><td>${{aero:'Aero',power:'Motor',mech:'Mek',rel:'Tillf.'}[p.stat]}</td>${INTENSITY.map((it,ii)=>{const g=expGain(p,ii);return `<td><button class="sm" onclick="startProject('${p.k}',${ii})">${M(it.cost)} · ${buildRaces(ii)}r<br>~+${g.toFixed(2)}</button></td>`}).join('')}</tr>`).join('')}</table></section>
     <section class="card"><h2>Pågående projekt</h2>${S.projects.length?S.projects.map(p=>`<div class="drow"><div><b>${PARTS.find(x=>x.k===p.k).n}</b> (${INTENSITY[p.i].n})<br><small>Klar om ${p.left} race · förväntat +${p.exp.toFixed(2)}</small></div></div>`).join(''):'<p>Inga projekt. Starta ett till vänster.</p>'}
     <h2 style="margin-top:18px">Fältet – bilprestanda</h2><table><tr><th>Stall</th><th>Aero</th><th>Motor</th><th>Mek</th><th>Tillf.</th><th>Totalt</th></tr>
     ${field.map(t=>`<tr class="${t.id===S.teamId?'me':''}"><td><span class="chip" style="--tc:${t.color}">${t.short}</span></td><td>${t.car.aero.toFixed(1)}</td><td>${t.car.power.toFixed(1)}</td><td>${t.car.mech.toFixed(1)}</td><td>${t.car.rel.toFixed(1)}</td><td><b>${carOverall(t).toFixed(2)}</b></td></tr>`).join('')}</table></section></div>`;
  },
  facilities(){
    const tm=myTeam();
    return `<section class="card"><h2>Anläggningar</h2><p class="small">Uppgradering kostar nivå × €4M (räknas inte mot kostnadstaket – kapitalinvestering). Underhåll: €0.08M per nivå och race.</p><div class="facgrid">
    ${FACILITIES.map(f=>{const l=tm.fac[f.k];return `<div class="fac"><h3>${f.n}</h3><div class="stars">${'★'.repeat(l)}${'☆'.repeat(5-l)}</div><p>${f.d}</p>${l<5?`<button onclick="upgradeFac('${f.k}')">Uppgradera – ${M(l*4)}</button>`:'<b>Max nivå</b>'}</div>`}).join('')}</div></section>`;
  },
  staff(){
    return `<div class="grid2"><section class="card"><h2>Din personal</h2>${Object.entries(S.staff).map(([k,s])=>`<div class="drow"><div><b>${s.role}</b><br>${s.name} · lön ${M(staffSalary(s.r))}/år</div><div class="ovr">${s.r}</div></div>`).join('')}
    <p class="small">Teknisk chef + aerochef påverkar utvecklingen. Tävlingsingenjör påverkar setup-feedback och strategi. Pitcrew-chef påverkar pitstopp.</p></section>
    <section class="card"><h2>Tillgänglig personal</h2>${S.staffPool.map((s,i)=>`<div class="drow"><div><b>${s.role}</b><br>${s.name} · lön ${M(staffSalary(s.r))}/år · värvning ${M(s.r/25)}</div><div><span class="ovr">${s.r}</span> <button class="sm" onclick="hireStaff(${i})">Anställ</button></div></div>`).join('')}</section></div>`;
  },
  drivers(){
    const all = Object.values(S.drivers).sort((a,b)=>overall(b)-overall(a));
    return `<section class="card"><h2>Förarmarknad</h2><p class="small">Värva en förare för att ersätta en av dina. Fria agenter kräver bara värvningsbonus; kontrakterade förare kräver utköp (2× lön). Förare med kontrakt som löper ut kan förlängas.</p>
    <table><tr><th>Förare</th><th>Ålder</th><th>Stall</th><th>Fart</th><th>Race</th><th>Däck</th><th>Regn</th><th>Tot</th><th>Lön</th><th>Kontrakt</th><th></th></tr>
    ${all.map(d=>{const mine=d.team===S.teamId;return `<tr class="${mine?'me':''}"><td>${driverChip(d)}</td><td>${d.age}</td><td>${d.team?T(d.team).short:'<i>Fri</i>'}</td><td>${d.pace}</td><td>${d.race}</td><td>${d.tyre}</td><td>${d.wet}</td><td><b>${overall(d)}</b></td><td>${M(d.salary)}</td><td>${d.team?d.contract:'–'}</td>
     <td>${mine?`<button class="sm" onclick="extend('${d.id}')">Förläng</button>`:`<button class="sm" onclick="sign('${d.id}')">Värva</button>`}</td></tr>`}).join('')}</table></section>`;
  },
  finance(){
    const tm=myTeam(); const sal=tm.drivers.reduce((s,id)=>s+D(id).salary,0); const st=Object.values(S.staff).reduce((s,x)=>s+staffSalary(x.r),0);
    const up=Object.values(tm.fac).reduce((a,b)=>a+b,0)*0.08;
    return `<div class="grid2"><section class="card"><h2>Ekonomi</h2><table>
    <tr><td>Kassa</td><td><b>${M(S.money)}</b></td></tr>
    <tr><td>Sponsorintäkt per race</td><td>${M(tm.sponsor)} + resultatbonus</td></tr>
    <tr><td>Förarlöner per år</td><td>${M(sal)} (${M(sal/24)}/race)</td></tr>
    <tr><td>Personallöner per år</td><td>${M(st)} (${M(st/24)}/race)</td></tr>
    <tr><td>Underhåll anläggningar per race</td><td>${M(up)}</td></tr>
    <tr><td>Förbrukat under kostnadstaket</td><td>${M(S.spent)} / ${M(COST_CAP)}</td></tr></table>${bar(S.spent,COST_CAP,S.spent>COST_CAP*0.9?'#e10600':'var(--accent)')}
    <p class="small">Prispengar delas ut vid säsongsslut efter konstruktörsplacering (P1 ≈ €108M, P11 ≈ €28M). Överskrids kostnadstaket blir det poängavdrag och minskad ATR-tid.</p></section>
    <section class="card"><h2>Historik</h2>${S.history.length?`<table><tr><th>Säsong</th><th>Konstruktör</th><th>Mästare</th></tr>${S.history.map(h=>`<tr><td>${h.s}</td><td>P${h.pos} (${h.pts}p)</td><td>${h.champ}</td></tr>`).join('')}</table>`:'<p>Ingen historik ännu.</p>'}</section></div>`;
  }
};

// ---------- Utveckling ----------
function buildRaces(ii){ const f=myTeam().fac.factory; return Math.max(1, INTENSITY[ii].races - (f>=4?1:0)); }
function devMult(team, part){
  const pos = constructorOrder().findIndex(t=>t.id===team.id);
  let m = 1 + (team.fac.design-1)*0.07;
  if(part.stat==='aero') m *= (1+(team.fac.tunnel-1)*0.08) * ATR[pos];
  if(team.id===S.teamId) m *= 0.75 + (S.staff.td.r + (part.stat==='aero'?S.staff.aero.r:S.staff.td.r))/400;
  const cur = team.car[part.stat]; m *= cur>95?0.5:cur>92?0.75:1; // avtagande avkastning
  return m;
}
function expGain(p,ii){ return INTENSITY[ii].gain * p.f * devMult(myTeam(),p); }
function startProject(k,ii){
  const tm=myTeam(); const p=PARTS.find(x=>x.k===k); const it=INTENSITY[ii];
  const maxProj = tm.fac.factory>=3?3:2;
  if(S.projects.length>=maxProj) return toast('Fabriken är full – vänta på pågående projekt.');
  if(S.projects.some(x=>x.k===k)) return toast('Den delen utvecklas redan.');
  if(S.money<it.cost) return toast('Inte tillräckligt med pengar.');
  if(S.spent+it.cost>COST_CAP && !confirm('Detta överskrider kostnadstaket! Straff väntar. Fortsätt?')) return;
  S.money-=it.cost; S.spent+=it.cost;
  S.projects.push({k, i:ii, left:buildRaces(ii), exp:expGain(p,ii)});
  toast(`${p.n} (${it.n}) i produktion`); save(); render();
}
function tickProjects(){
  const tm=myTeam();
  S.projects.forEach(p=>p.left--);
  S.projects.filter(p=>p.left<=0).forEach(p=>{
    const part=PARTS.find(x=>x.k===p.k);
    const spread = 0.75 - tm.fac.cfd*0.1;
    const g = Math.max(-0.2, p.exp*(1+gauss()*spread*0.5));
    tm.car[part.stat]=clamp(tm.car[part.stat]+g,50,99.5);
    news(`Ny ${part.n.toLowerCase()} levererad: ${g>=0?'+':''}${g.toFixed(2)} ${part.stat==='rel'?'tillförlitlighet':'prestanda'}${g<p.exp*0.6?' – sämre än väntat i vindtunneln.':g>p.exp*1.3?' – korrelerade över förväntan!':'.'}`);
  });
  S.projects = S.projects.filter(p=>p.left>0);
  // AI-utveckling
  Object.values(S.teams).forEach(t=>{
    if(t.id===S.teamId) return;
    const budget = t.sponsor/5;
    for(let n=0;n<2;n++){ const part=pick(PARTS); const g=rnd(0,0.55)*part.f*devMult(t,part)*budget; t.car[part.stat]=clamp(t.car[part.stat]+g,50,99.5); }
  });
}
function upgradeFac(k){
  const tm=myTeam(); const l=tm.fac[k]; const c=l*4;
  if(S.money<c) return toast('Inte tillräckligt med pengar.');
  S.money-=c; tm.fac[k]++;
  if(k==='pit') S.staff.pit.r=clamp(S.staff.pit.r+2,50,99);
  news(`${FACILITIES.find(f=>f.k===k).n} uppgraderad till nivå ${tm.fac[k]}.`); save(); render();
}
function hireStaff(i){
  const s=S.staffPool[i]; const fee=s.r/25;
  if(S.money<fee) return toast('Inte tillräckligt med pengar.');
  if(!confirm(`Anställ ${s.name} (${s.r}) som ${s.role}? Ersätter ${S.staff[s.k].name} (${S.staff[s.k].r}).`)) return;
  S.money-=fee; S.spent+=fee; const old=S.staff[s.k]; old.k=s.k; S.staff[s.k]=s; S.staffPool[i]=old;
  news(`${s.name} anställd som ${s.role}.`); save(); render();
}
function sign(id){
  const d=D(id); const tm=myTeam();
  const demand = +(Math.max(d.salary, (overall(d)-74)*1.6)).toFixed(1);
  const buy = d.team ? d.salary*2 : 0;
  const fee = demand*0.3 + buy;
  const mine = tm.drivers.map(D);
  const rep = prompt(`Värva ${d.name}? Lönekrav ${M(demand)}/år, värvningskostnad ${M(fee)}${d.team?' (inkl. utköp från '+T(d.team).name+')':''}.\nVem ska ersättas? Skriv 1 för ${mine[0].name} eller 2 för ${mine[1].name}.`);
  if(rep!=='1'&&rep!=='2') return;
  if(S.money<fee) return toast('Inte tillräckligt med pengar.');
  const topTeamPos = constructorOrder().findIndex(t=>t.id===S.teamId);
  if(d.team && overall(d)>88 && topTeamPos>5 && Math.random()<0.7) return toast(`${d.name} tackar nej – vill köra för ett topplag.`);
  const out = mine[+rep-1];
  S.money-=fee;
  const oldTeam=d.team;
  tm.drivers[+rep-1]=d.id; d.team=S.teamId; d.salary=demand; d.contract=S.season+2; d.morale=80;
  if(oldTeam){ const ot=T(oldTeam); ot.drivers[ot.drivers.indexOf(d.id)]=out.id; out.team=oldTeam; news(`${out.name} går till ${ot.name} i bytet.`); }
  else { out.team=null; }
  news(`${d.name} klar för ${tm.name} t.o.m. ${d.contract}!`); save(); render();
}
function extend(id){
  const d=D(id); const ask=+(d.salary*1.1+ (overall(d)>88?2:0.3)).toFixed(1);
  if(confirm(`Förläng ${d.name} två år till ${M(ask)}/år?`)){ d.salary=ask; d.contract=S.season+2; d.morale=clamp(d.morale+10,0,100); news(`${d.name} har förlängt t.o.m. ${d.contract}.`); save(); render(); }
}

// ---------- Tävlingshelg ----------
function openWeekend(){
  if(S.round>=24) return endSeason();
  if(!S.weekend){
    const tr=track();
    const rainy = Math.random()<tr.rain;
    S.weekend = { stage:'practice', sprint:SPRINTS.includes(tr.id), weather:{ rain: rainy?rnd(0.1,0.7):0, trend: rainy?rnd(-0.02,0.03):(Math.random()<tr.rain*0.6?rnd(0.005,0.03):0) }, setup:{}, risk:{}, quali:null, grid:null };
    Object.values(S.drivers).filter(d=>d.team).forEach(d=>{
      if(d.team===S.teamId){
        S.weekend.setup[d.id]={ target:SETUP_PARAMS.map(()=>ri(10,90)), vals:SETUP_PARAMS.map(()=>50), runs: 4+myTeam().fac.sim, fb:null, conf:null };
      } else {
        const t=T(d.team); S.weekend.setup[d.id]={ conf: clamp(t.setupSkill + rnd(-15,12),40,98) };
      }
    });
    tyreMemory={};
  }
  TAB='weekend'; render();
}
let tyreMemory={};
function setupConf(id){
  const s=S.weekend.setup[id];
  if(s.target){ const diff=s.vals.reduce((a,v,i)=>a+Math.abs(v-s.target[i]),0)/5; return clamp(100-diff*1.6,0,100); }
  return s.conf;
}
function setupBonus(id){ return (setupConf(id)/100)*0.55; }

function weekendScreen(){
  const w=S.weekend, tr=track();
  const steps=[['practice','Träning'],['quali','Kvalificering'],['race','Race']];
  const head=`<div class="wkhead"><div><h1>${tr.country} GP <small>${tr.name}</small></h1><span>${tr.laps} varv · ${w.sprint?'Sprinthelg · ':''}Väder: ${weatherTxt(w.weather.rain)}</span></div>
   <div class="steps">${steps.map(([k,n])=>`<span class="${w.stage===k?'on':''}">${n}</span>`).join('›')}</div><button class="ghost" onclick="go('overview')">← HQ</button></div>`;
  if(w.stage==='practice') return head+practiceScreen();
  if(w.stage==='quali') return head+qualiScreen();
  if(w.stage==='race') return head+raceScreen();
  return head;
}
function weatherTxt(r){ return r<0.05?'☀️ Torrt':r<0.25?'🌦 Lätt duggregn':r<0.6?'🌧 Regn':'⛈ Kraftigt regn'; }

function practiceScreen(){
  const tm=myTeam();
  return `<p class="small">Justera inställningarna och kör långa körningar. Föraren ger feedback per parameter – ju närmare idealet, desto högre setup-förtroende (upp till ~0.55 s/varv). Simulatornivå och tävlingsingenjör påverkar hur exakt feedbacken är.</p>
  <div class="grid2">${tm.drivers.map(id=>{const d=D(id),s=S.weekend.setup[id];const c=setupConf(id);
  return `<section class="card"><h2>${d.name}</h2>
   ${SETUP_PARAMS.map((p,i)=>`<div class="slider"><label>${p}</label><input type="range" min="0" max="100" value="${s.vals[i]}" oninput="S.weekend.setup['${id}'].vals[${i}]=+this.value;this.nextElementSibling.textContent=this.value"><b>${s.vals[i]}</b><em>${s.fb?s.fb[i]:''}</em></div>`).join('')}
   <div class="stat"><span>Setup-förtroende</span>${bar(s.conf??0,100,(s.conf??0)>80?'#36c24a':(s.conf??0)>55?'#ffd400':'#e10600')}<b>${s.conf!=null?Math.round(s.conf)+'%':'?'}</b></div>
   <button class="primary" ${s.runs<=0?'disabled':''} onclick="practiceRun('${id}')">Kör körning (${s.runs} kvar)</button></section>`}).join('')}</div>
   <div class="center"><button class="primary big" onclick="toQuali()">Gå till kvalificering ▶</button></div>`;
}
function practiceRun(id){
  const s=S.weekend.setup[id]; if(s.runs<=0) return;
  s.runs--;
  const noise = (6-myTeam().fac.sim)*2.5 + (100-S.staff.eng.r)*0.12;
  s.fb = s.vals.map((v,i)=>{ const diff=v-s.target[i]+gauss()*noise; const a=Math.abs(diff);
    if(a<5) return '✔ Perfekt'; const dir=diff>0?'▼ sänk':'▲ höj'; return (a>25?'Mycket ':a>12?'':'Lite ')+dir; });
  s.conf = setupConf(id)+gauss()*noise*0.4;
  save(); render();
}
function toQuali(){
  S.weekend.stage='quali';
  // föreslå bästa setup för AI; spelarens bidrag fixeras
  myTeam().drivers.forEach(id=>{ S.weekend.setup[id].conf=setupConf(id); });
  S.weekend.quali={ session:0, times:{}, out:[] };
  save(); render();
}

// ---------- Kval ----------
function qualiLap(d, risk){
  const t=T(d.team), tr=track(), w=S.weekend.weather.rain;
  let lap = tr.base + (100-carPerf(t,tr))*0.06 + (100-d.pace)*0.035 - setupBonus(d.id) + COMPOUNDS.S.pace;
  lap += w*7 + w*(100-d.wet)*0.04;
  const r = risk ?? 1;
  lap += [0.12,0,-0.12][r] + gauss()*[0.12,0.17,0.22][r];
  if(Math.random() < [0.01,0.03,0.08][r]*(1+w*3)) lap += rnd(0.8,3);
  lap += (100-d.morale)*0.002;
  return lap;
}
function qualiScreen(){
  const q=S.weekend.quali; const tm=myTeam();
  const names=['Q1','Q2','Q3'];
  const active = Object.values(S.drivers).filter(d=>d.team && !q.out.includes(d.id));
  const rows = Object.values(S.drivers).filter(d=>d.team).sort((a,b)=>(qRank(a)-qRank(b)));
  return `<div class="grid2"><section class="card"><h2>${q.session<3?names[q.session]+' – välj risknivå':'Kvalet klart'}</h2>
  ${q.session<3?tm.drivers.filter(id=>!q.out.includes(id)).map(id=>`<div class="drow"><b>${D(id).name}</b><div class="seg">${['Säker','Normal','Attack'].map((n,i)=>`<button class="${(S.weekend.risk[id]??1)===i?'on':''}" onclick="S.weekend.risk['${id}']=${i};render()">${n}</button>`).join('')}</div></div>`).join('') + (tm.drivers.every(id=>q.out.includes(id))?'<p>Båda dina förare är utslagna.</p>':'')
  + `<button class="primary big" onclick="runQuali()">Kör ${names[q.session]}</button>`
  : `<p>Pole position: <b>${D(S.weekend.grid[0]).name}</b></p><button class="primary big" onclick="toRace()">Till racet ▶</button>`}
  <p class="small">Säker = färre misstag men långsammare. Attack = snabbare men större risk för fel. Q1: 6 slås ut, Q2: 6 slås ut, Q3: topp 10.</p></section>
  <section class="card"><h2>Tider</h2><table><tr><th>P</th><th>Förare</th><th>Q1</th><th>Q2</th><th>Q3</th></tr>
  ${rows.map((d,i)=>{const t=q.times[d.id]||[];return `<tr class="${d.team===S.teamId?'me':''} ${q.out.includes(d.id)?'dim':''}"><td>${i+1}</td><td>${driverChip(d)}</td>${[0,1,2].map(k=>`<td>${t[k]?fmt(t[k]):''}</td>`).join('')}</tr>`}).join('')}</table></section></div>`;
}
function qRank(d){ const q=S.weekend.quali; const t=q.times[d.id]||[]; const s=t.length; if(!s) return 999; return (3-s)*1000 + t[s-1]; }
function runQuali(){
  const q=S.weekend.quali;
  const act=Object.values(S.drivers).filter(d=>d.team && !q.out.includes(d.id));
  act.forEach(d=>{ const risk=d.team===S.teamId?(S.weekend.risk[d.id]??1):ri(0,2)*0+1; (q.times[d.id]=q.times[d.id]||[])[q.session]=qualiLap(d,risk); });
  const sorted=act.sort((a,b)=>q.times[a.id][q.session]-q.times[b.id][q.session]);
  if(q.session<2) sorted.slice(q.session===0?16:10).forEach(d=>q.out.push(d.id));
  q.session++;
  if(q.session===3){
    const grid=Object.values(S.drivers).filter(d=>d.team).sort((a,b)=>qRank(a)-qRank(b)).map(d=>d.id);
    S.weekend.grid=grid; D(grid[0]).poles++;
    news(`${D(grid[0]).name} tog pole i ${track().country} (${fmt(q.times[grid[0]][2])}).`);
  }
  save(); render();
}
function toRace(){ S.weekend.stage='race'; RACE=null; save(); render(); }

// ---------- Race ----------
function raceScreen(){
  if(!RACE){
    const tm=myTeam();
    return `<section class="card"><h2>Strategi före start</h2><p class="small">Välj startdäck. Minst två olika torrdäck måste användas i ett torrt race. Däckslitage på denna bana: ${track().wear>1.15?'högt':track().wear<0.95?'lågt':'medel'}.</p>
    ${tm.drivers.map(id=>{const pos=S.weekend.grid.indexOf(id)+1;return `<div class="drow"><div><b>${D(id).name}</b> – startar P${pos}</div><div class="seg">${Object.keys(COMPOUNDS).map(c=>`<button class="${(tyreMemory[id]||defaultTyre())===c?'on':''}" style="--cc:${COMPOUNDS[c].c}" onclick="tyreMemory['${id}']='${c}';render()"><i class="tyre" style="--cc:${COMPOUNDS[c].c}">${c}</i></button>`).join('')}</div></div>`}).join('')}
    <p>Strategiförslag: ${suggestStrategy()}</p>
    <button class="primary big" onclick="startRace()">🚦 Starta racet</button></section>`;
  }
  return `<div class="racewrap"><section class="card lb"><div class="racehead"><b>Varv <span id="lapno"></span></b><span id="flag"></span><span id="wx"></span>
   <div class="seg"><button onclick="raceSpeed(0)">⏸</button><button onclick="raceSpeed(900)">1×</button><button onclick="raceSpeed(300)">3×</button><button onclick="raceSpeed(70)">10×</button><button onclick="simToEnd()">⏭ Slut</button></div></div>
   <table id="lbt"></table></section>
   <section class="card ctrl"><div id="ctrl"></div><h3>Händelser</h3><ul id="log" class="news"></ul></section></div>`;
}
function defaultTyre(){ return S.weekend.weather.rain>0.6?'W':S.weekend.weather.rain>0.2?'I':'M'; }
function suggestStrategy(){
  const tr=track(); const w=S.weekend.weather.rain;
  if(w>0.2) return 'Våt start – lyssna på väderradarn och byt till torrdäck när banan torkar.';
  const life = 100/(COMPOUNDS.M.wear*tr.wear)*0.72;
  return life*2>tr.laps*0.95 ? `1-stopp: Medium → Hard (byte runt varv ${Math.round(tr.laps*0.42)})` : `2-stopp: Medium → Hard → Medium/Soft (byten runt varv ${Math.round(tr.laps*0.3)} och ${Math.round(tr.laps*0.65)})`;
}
function aiStartTyre(i){ const w=S.weekend.weather.rain; if(w>0.6) return 'W'; if(w>0.2) return 'I'; return i<10?(Math.random()<0.7?'M':'S'):(Math.random()<0.5?'H':'M'); }
function startRace(){
  const tr=track(); const grid=S.weekend.grid;
  RACE = { lap:0, laps:tr.laps, sc:0, vsc:0, done:false, log:[], fastest:{t:999,id:null},
    cars: grid.map((id,i)=>{ const d=D(id); const comp= d.team===S.teamId?(tyreMemory[id]||defaultTyre()):aiStartTyre(i);
      return { id, t:i*0.22 + rnd(0,0.1), gridPos:i, tyre:comp, wear:0, age:0, used:[comp], mode:1, pitNext:null, pits:0, out:false, last:0, best:999, pen:0 }; }) };
  // starten
  RACE.cars.forEach(c=>{ const d=D(c.id); c.t += gauss()*0.35*(1-(d.race-70)/40); if(Math.random()<0.012){ c.t+=rnd(2,6); rlog(`Dålig start av ${d.name}!`); } });
  rlog('Lights out and away we go! 🚦');
  render(); raceSpeed(300);
}
function rlog(t){ RACE.log.unshift(`<li><small>V${RACE.lap}</small> ${t}</li>`); }
function raceSpeed(ms){ clearInterval(TIMER); if(ms>0 && !RACE.done) TIMER=setInterval(()=>{ simLap(); drawRace(); },ms); }
function simToEnd(){ clearInterval(TIMER); while(!RACE.done) simLap(); drawRace(); }

function lapTimeFor(c, tr){
  const d=D(c.id), t=T(d.team), w=S.weekend.weather.rain;
  const comp=COMPOUNDS[c.tyre];
  let lap = tr.base + (100-carPerf(t,tr))*0.06 + (100-(d.pace*0.4+d.race*0.6))*0.035 - setupBonus(d.id);
  lap += (RACE.laps-RACE.lap)*0.032; // bränsle
  lap += comp.pace + Math.pow(c.wear/100,2.2)*3.2 + (c.wear>85?(c.wear-85)*0.15:0);
  lap += w*7 + w*(100-d.wet)*0.045;
  if(comp.dry){ if(w>0.1) lap += (w-0.1)*28; }
  else if(c.tyre==='I'){ lap += 1.2 + (w<0.2?(0.2-w)*18:0) + (w>0.65?(w-0.65)*14:0); }
  else { lap += 2.2 + (w<0.55?(0.55-w)*12:0); }
  lap += [-0.35,0,0.45][c.mode] ?? 0;
  lap += gauss()*(0.12+(100-d.race)*0.01) + (100-d.morale)*0.002;
  if(c.age===0 && c.pits>0) lap += 1.0; // utvarv på kalla däck
  return lap;
}
function simLap(){
  if(!RACE || RACE.done) return;
  const tr=track(); const w=S.weekend.weather;
  RACE.lap++;
  // väder
  if(typeof raceWeatherAt==='function' && raceWeatherAt(RACE.lap)!=null){ // väder enligt helgens prognos (verkligt utfall)
    const now=raceWeatherAt(RACE.lap), ahead=raceWeatherAt(Math.min(RACE.lap+5,RACE.laps));
    w.rain = clamp(now + gauss()*0.015, 0, 1); w.trend = (ahead-now)/5;
  } else {
    w.rain = clamp(w.rain + w.trend + gauss()*0.01, 0, 1);
    if(Math.random()<0.03) w.trend = Math.random()<tr.rain? rnd(0.005,0.04) : rnd(-0.04,-0.005);
    if(w.rain===0 && w.trend<0) w.trend=0;
  }
  const running = RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  if(!running.length){ finishRace(); return; }
  const leaderT = running[0].t;
  running.forEach((c,idx)=>{
    const d=D(c.id); const tm=T(d.team);
    aiDecide(c, idx, running);
    let lap = lapTimeFor(c,tr);
    // smutsig luft
    if(idx>0 && c.t-running[idx-1].t<1.0){ lap+=0.12+(1.1-tr.ovt)*0.22; c.wear+=0.15+(1.1-tr.ovt)*0.35; }
    if(RACE.sc) lap = tr.base+38; else if(RACE.vsc) lap = Math.max(lap, tr.base+14);
    // pit
    if(c.pitNext){
      const crew = d.team===S.teamId ? S.staff.pit.r : tm.crew;
      let stat = 2.0 + (100-crew)*0.025 + Math.abs(gauss())*0.25;
      if(Math.random()<0.06*(1.3-crew/100)) { const add=rnd(1.5,7); stat+=add; if(d.team===S.teamId||add>4) rlog(`Långsamt stopp för ${d.name} (${stat.toFixed(1)} s).`); }
      let served=0; if(c.penT>0){ served=c.penT; c.penServed=(c.penServed||0)+served; c.penT=0; stat+=served; }
      lap += (RACE.sc?tr.pit*0.45:RACE.vsc?tr.pit*0.6:tr.pit) + stat;
      if(served && (d.team===S.teamId||RACE.cars.indexOf(c)<10)) rlog(`⚖️ ${d.name} avtjänar ${served} s straff i depån – står stilla ${stat.toFixed(1)} s.`);
      c.tyre=c.pitNext; c.wear=(typeof takeSet==='function'?takeSet(c.id,c.tyre):0); c.age=-1; c.pits++; c.pitLap=RACE.lap; if(!c.used.includes(c.tyre)) c.used.push(c.tyre);
      if(d.team===S.teamId) rlog(`🔧 ${d.name} depå → ${COMPOUNDS[c.tyre].n} (${stat.toFixed(1)} s${served?` inkl. ${served} s straff`:''})`);
      c.pitNext=null;
    }
    c.t += lap; c.last=lap; c.age++;
    if(!RACE.sc && !RACE.vsc && lap<c.best){ c.best=lap; if(lap<RACE.fastest.t){ RACE.fastest={t:lap,id:c.id}; } }
    // slitage
    const tyreSkill = 1.25 - d.tyre/200;
    c.wear += COMPOUNDS[c.tyre].wear * tr.wear * tyreSkill * [1.35,1,0.7][c.mode] * (RACE.sc?0.3:1) * (COMPOUNDS[c.tyre].dry && w.rain>0.2?1.5:1) * (!COMPOUNDS[c.tyre].dry && w.rain<0.15?1.8:1);
    // incidenter
    const crashP = 0.0007*(1+w.rain*4)*[1.6,1,0.7][c.mode]*(c.wear>90?3:1)*(1.3-d.race/100*0.6);
    const mechP = (100-tm.car.rel)*0.00006;
    if(!RACE.sc && Math.random()<crashP){ c.out='Krasch'; rlog(`💥 ${d.name} kraschar!`); if(Math.random()<0.6){ RACE.sc=ri(3,5); RACE.scNew=true; rlog('🟨 SAFETY CAR'); } else { RACE.vsc=2; rlog('🟨 Virtuell safety car'); } }
    else if(Math.random()<mechP){ c.out=pick(['Motor','Hydraulik','Växellåda','ERS','Bromsar']); rlog(`⚠️ ${d.name} bryter – ${c.out.toLowerCase()}.`); if(Math.random()<0.25) RACE.vsc=2; }
  });
  // omkörningar – banberoende (Monaco nästan omöjligt, Baku/Bahrain lätt)
  const prevList = running.filter(c=>!c.out);
  const res=[];
  for(const c of prevList){
    let pos=res.length;
    while(pos>0 && c.t < res[pos-1].t){
      const b=res[pos-1];
      if(attemptPass(c,b,tr)){ pos--; if(b.pitLap!==RACE.lap && !(b.pits>0 && b.age<=1)){ RACE.passes=(RACE.passes||0)+1; c.stuck=0;
        if(pos<10 && (D(c.id).team===S.teamId||D(b.id).team===S.teamId||pos<3)) rlog(`${D(c.id).name} kör om ${D(b.id).name} om P${pos+1}${tr.ovt<0.35?' – en sällsynt omkörning här!':''}`); } }
      else { c.t = b.t + rnd(0.18,0.45); c.stuck=(c.stuck||0)+1;
        if(D(c.id).team===S.teamId && c.stuck%6===5) rlog(`📻 ${D(c.id).name}: "Jag kommer inte förbi ${D(b.id).name.split(' ').slice(-1)}!"`);
        break; }
    }
    res.splice(pos,0,c);
  }
  if(RACE.sc){
    if(RACE.scNew){ RACE.scNew=false; }            // precis utlöst – fältet har inte hunnit samlas än
    else {
      const o=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
      o.forEach((c,i)=>{ if(i>0){ const target=o[0].t+i*0.7; if(c.t>target) c.t = target + (c.t-target)*0.35; } });   // samlas gradvis
      RACE.sc--; if(!RACE.sc) rlog('🟩 Safety car går in – racing igen!');
    }
  } else if(RACE.vsc){ RACE.vsc--; if(!RACE.vsc) rlog('🟩 VSC avslutad.'); }
  if(RACE.lap>=RACE.laps) finishRace();
}
function attemptPass(a,b,tr){
  if(b.pitLap===RACE.lap) return true;            // bilen framför är i depån
  if(RACE.sc) return false;                          // ingen omkörning under safety car
  const ovt=tr.ovt;
  const eff = b.t - a.t;                             // fartöverskott detta varv
  const boost = 0.12 + 0.25*ovt;                     // overtake-läge inom 1 s
  const tyreAdv = (b.wear - a.wear)*0.005;           // fräschare däck hjälper
  const need = 0.12 + Math.pow(1-Math.min(ovt,1),1.5)*3.2; // Monaco ≈ 3.2, Singapore ≈ 2.3, Silverstone ≈ 0.5, Bahrain ≈ 0.12
  const skill = (D(a.id).race - D(b.id).race)*0.012;
  const thr = need*0.55;                             // fartövertag som krävs innan det ens går att försöka
  let p = clamp((eff+boost+tyreAdv-thr)/(need*0.7),0,1)*(0.25+0.65*ovt) + (eff+boost>thr?skill:0);
  p = Math.max(p, 0.0008 + 0.015*ovt*ovt);           // försvararen kan göra misstag
  if(S.weekend.weather.rain>0.3) p *= 1.25;          // regn öppnar för fler chanser
  return Math.random() < clamp(p,0,0.9);
}
function aiDecide(c, idx, running){
  const d=D(c.id); const w=S.weekend.weather.rain; const left=RACE.laps-RACE.lap;
  if(d.team===S.teamId && !autoPlayer[c.id]) { // spelaren – bara varningar
    if(c.wear>80 && !c.warned){ rlog(`📻 ${d.name}: "Däcken är slut!"`); c.warned=true; }
    return;
  }
  if(c.pitNext) return;
  const dry = COMPOUNDS[c.tyre].dry;
  if(w>0.65 && c.tyre!=='W') return c.pitNext='W';
  if(w>0.22 && w<=0.65 && dry) return c.pitNext='I';
  if(w<0.12 && !dry && left>3) return c.pitNext = left<20?'S':'M';
  if(!dry) return;
  const needOther = !c.used.some(t=>t!==c.tyre && COMPOUNDS[t].dry) && !c.used.some(t=>!COMPOUNDS[t].dry);
  const thr = RACE.sc?45:70;
  if((c.wear>thr && left>4) || (needOther && left<=6 && left>1)){
    let nt = left<=18?'S':left<=34?'M':'H';
    if(needOther && nt===c.tyre) nt = nt==='H'?'M':nt==='M'?'H':'M';
    c.pitNext=nt; c.warned=false;
  }
  c.mode = d.team===S.teamId ? c.mode : (c.wear>60?2:(idx>0 && c.t-running[idx-1].t<1.2 && c.wear<50?0:1));
}
const autoPlayer={};
function pitOrder(id,comp){ const c=RACE.cars.find(x=>x.id===id); if(c.out) return; c.pitNext = c.pitNext===comp?null:comp; c.warned=false; drawRace(); }
function setMode(id,m){ RACE.cars.find(x=>x.id===id).mode=m; drawRace(); }
function teamOrder(){
  const [a,b]=myTeam().drivers.map(id=>RACE.cars.find(c=>c.id===id));
  if(a.out||b.out) return;
  const [front,back]= a.t<b.t?[a,b]:[b,a];
  if(back.t-front.t<1.5){ const tmp=front.t; front.t=back.t+0.3; back.t=tmp; rlog(`📻 Stallorder: ${D(front.id).name} släpper förbi ${D(back.id).name}.`); D(front.id).morale-=8; drawRace(); }
  else toast('Förarna är för långt ifrån varandra.');
}

function drawRace(){
  if(!RACE || !$('#lbt')) return;
  const tr=track(); const w=S.weekend.weather.rain;
  $('#lapno').textContent = `${Math.min(RACE.lap,RACE.laps)}/${RACE.laps}`;
  $('#flag').innerHTML = RACE.sc?'<span class="flag y">SAFETY CAR</span>':RACE.vsc?'<span class="flag y">VSC</span>':RACE.done?'<span class="flag c">🏁 MÅLGÅNG</span>':'<span class="flag g">GRÖN</span>';
  $('#wx').textContent = weatherTxt(w)+` (${Math.round(w*100)}% vått)` + (S.weekend.weather.trend>0.008?' ↑ mer regn väntas':S.weekend.weather.trend<-0.008?' ↓ torkar upp':'');
  const ord=[...RACE.cars].sort((a,b)=>(a.out?1:0)-(b.out?1:0) || a.t-b.t);
  const lead=ord[0];
  $('#lbt').innerHTML = `<tr><th>P</th><th></th><th>Förare</th><th>Gap</th><th>Int.</th><th>Däck</th><th>Slit</th><th>Senaste</th><th>Stopp</th></tr>` + ord.map((c,i)=>{
    const d=D(c.id); const gap=c.t-lead.t; const int=i?c.t-ord[i-1].t:0;
    const gtxt = c.out?'DNF':i===0?'Ledare':gap>tr.base?`+${Math.floor(gap/tr.base)} varv`:'+'+gap.toFixed(1);
    return `<tr class="${d.team===S.teamId?'me':''} ${c.out?'dim':''}"><td>${i+1}</td><td><small class="${i<c.gridPos?'up':i>c.gridPos?'down':''}">${i<c.gridPos?'▲'+(c.gridPos-i):i>c.gridPos?'▼'+(i-c.gridPos):''}</small></td><td>${driverChip(d)}${RACE.fastest.id===c.id?' 🟣':''}</td><td>${gtxt}</td><td>${i&&!c.out?int.toFixed(1):''}</td><td><i class="tyre" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i>${c.pitNext?' →'+c.pitNext:''}</td><td><div class="wear"><i style="width:${clamp(100-c.wear,0,100)}%;background:${c.wear>75?'#e10600':c.wear>50?'#ffd400':'#36c24a'}"></i></div></td><td>${c.last?fmt(c.last):''}</td><td>${c.pits}</td></tr>`;}).join('');
  $('#log').innerHTML = RACE.log.slice(0,40).join('');
  if(RACE.done){ $('#ctrl').innerHTML = `<h2>Resultat</h2><p>Vinnare: <b>${D(RACE.result[0]).name}</b></p>${myTeam().drivers.map(id=>`<p>${D(id).name}: ${RACE.result.indexOf(id)<RACE.finishers?'P'+(RACE.result.indexOf(id)+1):'DNF'} (+${RACE.pts[id]||0} p)</p>`).join('')}<button class="primary big" onclick="closeWeekend()">Fortsätt ▶</button>`; return; }
  $('#ctrl').innerHTML = `<h2>Kommandon</h2>` + myTeam().drivers.map(id=>{const c=RACE.cars.find(x=>x.id===id);const d=D(id);const pos=ord.indexOf(c)+1;
   if(c.out) return `<div class="dctl"><b>${d.name}</b> – utgått (${c.out})</div>`;
   return `<div class="dctl"><div><b>P${pos} ${d.name}</b> <small>${COMPOUNDS[c.tyre].n}, ${c.age} varv, slit ${Math.round(c.wear)}%</small></div>
    <div class="seg">${['Attack','Normal','Spara'].map((n,i)=>`<button class="${c.mode===i?'on':''}" onclick="setMode('${id}',${i})">${n}</button>`).join('')}</div>
    <div class="seg">Depå: ${Object.keys(COMPOUNDS).map(k=>`<button class="${c.pitNext===k?'on':''}" onclick="pitOrder('${id}','${k}')"><i class="tyre" style="--cc:${COMPOUNDS[k].c}">${k}</i></button>`).join('')}</div>
    <label class="small"><input type="checkbox" ${autoPlayer[id]?'checked':''} onchange="autoPlayer['${id}']=this.checked"> Låt strategen sköta depåstopp</label></div>`}).join('')
   + `<button class="sm" onclick="teamOrder()">Stallorder: byt plats</button>`;
}
function finishRace(){
  RACE.done=true; clearInterval(TIMER);
  const tr=track();
  const allDry = !RACE.cars.some(c=>c.used.some(t=>!COMPOUNDS[t].dry));
  RACE.cars.forEach(c=>{ if(!c.out && allDry && c.used.filter(t=>COMPOUNDS[t].dry).length<2){ c.t+=30; if(D(c.id).team===S.teamId) rlog(`⚖️ ${D(c.id).name}: 30 s straff – använde bara en däcktyp.`); } });
  const fin=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  if(!fin.length){ const best=[...RACE.cars].sort((a,b)=>a.t-b.t)[0]; best.out=false; fin.push(best); }
  const dnf=RACE.cars.filter(c=>c.out);
  RACE.result=[...fin,...dnf].map(c=>c.id); RACE.finishers=fin.length; RACE.pts={};
  // sprint räknas som bonus (förenklad simulering)
  if(S.weekend.sprint){ const sp=[...fin].sort((a,b)=>(a.t+gauss()*6)-(b.t+gauss()*6)); sp.slice(0,8).forEach((c,i)=>{ RACE.pts[c.id]=(RACE.pts[c.id]||0)+SPRINT_POINTS[i]; }); rlog(`Sprintloppet vanns av ${D(sp[0].id).name}.`); }
  fin.slice(0,10).forEach((c,i)=>RACE.pts[c.id]=(RACE.pts[c.id]||0)+POINTS[i]);
  rlog(`🏁 ${D(fin[0].id).name} vinner ${tr.country} GP!`);
}
function closeWeekend(){
  const tr=track(); const tm=myTeam();
  RACE.result.forEach((id,i)=>{ const d=D(id); const pts=RACE.pts[id]||0; d.points+=pts; T(d.team).points+=pts; d.results[S.round]= i<RACE.finishers? i+1 : 99;
    if(i===0&&i<RACE.finishers) d.wins++; if(i<3&&i<RACE.finishers) d.podiums++;
    d.morale = clamp(d.morale + (i<RACE.finishers ? (i<3?6:i<10?2:-2) : -5),20,100); });
  S.results[S.round]={order:RACE.result.slice(0,RACE.finishers)};
  // ekonomi
  const myPts = tm.drivers.reduce((s,id)=>s+(RACE.pts[id]||0),0);
  const income = tm.sponsor + myPts*0.06;
  const sal = tm.drivers.reduce((s,id)=>s+D(id).salary,0)/24 + Object.values(S.staff).reduce((s,x)=>s+staffSalary(x.r),0)/24;
  const up = Object.values(tm.fac).reduce((a,b)=>a+b,0)*0.08;
  const repair = RACE.cars.filter(c=>D(c.id).team===S.teamId && c.out==='Krasch').length*1.2;
  S.money += income - sal - up - repair; S.spent += sal*0.4 + repair;
  news(`${tr.country} GP: ${D(RACE.result[0]).name} vann. Ditt stall tog ${myPts} p. Intäkter ${M(income)}, kostnader ${M(sal+up+repair)}.`);
  if(repair) news(`Krasch – reparationer för ${M(repair)}.`);
  tickProjects();
  // ny personal på marknaden ibland
  if(Math.random()<0.3){ const k=pick(['td','aero','eng','pit']); const s=genStaff({td:'Teknisk chef',aero:'Aerochef',eng:'Tävlingsingenjör',pit:'Pitcrew-chef'}[k], ri(65,94)); s.k=k; S.staffPool[ri(0,S.staffPool.length-1)]=s; }
  if(S.money<0) news('⚠️ Kassan är negativ! Styrelsen är orolig – sälj inte bort framtiden.');
  S.round++; S.weekend=null; RACE=null; TAB='overview';
  save(); render();
}

// ---------- Säsongsslut ----------
function endSeason(){
  const cor=constructorOrder(); const dor=driverOrder();
  const pos=cor.findIndex(t=>t.id===S.teamId)+1;
  const prize = 28 + (11-pos)*8;
  alert(`Säsongen ${S.season} är slut!\n\nVärldsmästare: ${dor[0].name} (${dor[0].points} p)\nKonstruktörsmästare: ${cor[0].name}\nDin placering: P${pos} – prispengar ${M(prize)}`);
  let penalty = S.spent>COST_CAP ? Math.round((S.spent-COST_CAP)*2) : 0;
  S.history.unshift({s:S.season,pos,pts:myTeam().points-penalty,champ:dor[0].name});
  S.money += prize;
  // ny säsong
  S.season++; S.round=0; S.spent=0; S.results=[]; S.weekend=null; S.projects=[];
  Object.values(S.teams).forEach(t=>{ t.points=0; ['aero','power','mech'].forEach(k=>t.car[k]=+(t.car[k]*0.7+88*0.3+rnd(-1,1.5)).toFixed(2)); if(t.id!==S.teamId){ t.fac.design=clamp(t.fac.design+(Math.random()<0.3?1:0),1,5); } });
  Object.values(S.drivers).forEach(d=>{
    d.age++; d.points=0; d.wins=0; d.podiums=0; d.poles=0; d.results=[];
    const ch = d.age<24?ri(1,3):d.age<29?ri(0,2):d.age<34?ri(-1,1):ri(-3,0);
    ['pace','race','tyre','wet'].forEach(k=>d[k]=clamp(d[k]+ch+ri(-1,1),60,99));
    if(d.team && d.contract<S.season){
      if(d.team===S.teamId){ d.salary=+(d.salary*1.1).toFixed(1); d.contract=S.season+1; news(`${d.name}s kontrakt förlängdes automatiskt ett år.`); }
      else d.contract=S.season+ri(1,2);
    }
  });
  if(penalty) news(`⚖️ Kostnadstaket överskreds förra säsongen – €${penalty}M i böter.`), S.money-=penalty;
  news(`Säsongen ${S.season} börjar! Bilarna har nya uppgraderingar över vintern.`);
  save(); TAB='overview'; render();
}

window.addEventListener('load', render);
