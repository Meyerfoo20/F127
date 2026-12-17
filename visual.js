// ================= F1 27 Manager – grafik & visuella skärmar =================
// Laddas efter game.js och ersätter/utökar renderingsfunktionerna.

function hashStr(s){ let h=2166136261; for(const c of s){ h^=c.charCodeAt(0); h=Math.imul(h,16777619); } return h>>>0; }
function seeded(seed){ let s=seed||1; return ()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return ((s>>>0)%100000)/100000; }; }
function shade(hex, amt){ let c=hex.replace('#',''); if(c.length===3) c=c.split('').map(x=>x+x).join(''); const n=parseInt(c,16);
  let r=(n>>16)+amt, g=((n>>8)&255)+amt, b=(n&255)+amt; r=clamp(r,0,255); g=clamp(g,0,255); b=clamp(b,0,255);
  return '#'+((1<<24)+(r<<16)+(g<<8)+b).toString(16).slice(1); }
function lum(hex){ const n=parseInt(hex.slice(1),16); return ((n>>16)*0.299+((n>>8)&255)*0.587+(n&255)*0.114)/255; }
const code3 = d => d.name.split(' ').slice(-1)[0].normalize('NFD').replace(/[̀-ͯ]/g,'').slice(0,3).toUpperCase();
const ACCENTS = ['#ffffff','#111111','#ffd400','#00c2ff','#ff2a6d','#7cff4f','#ff8000','#b14cff','#e10600','#27f4d2','#c0c0c0','#1e3cff'];

// ---------- Förarporträtt (stiliserad hjälm, unik design per förare) ----------
const HELMET_CACHE = {};
function helmetSVG(d, size=44){
  const tc = d.team && S && S.teams[d.team] ? S.teams[d.team].color : '#7a7a88';
  const key = d.id+tc+size; if(HELMET_CACHE[key]) return HELMET_CACHE[key];
  const r = seeded(hashStr(d.id));
  const base = r()<0.55 ? tc : ACCENTS[Math.floor(r()*ACCENTS.length)];
  let acc = ACCENTS[Math.floor(r()*ACCENTS.length)]; if(acc===base) acc = lum(base)>0.5?'#111111':'#ffffff';
  const acc2 = ACCENTS[Math.floor(r()*ACCENTS.length)];
  const pat = Math.floor(r()*5); const uid='h'+hashStr(key);
  const shell = 'M14 63 C11 31 34 9 60 11 C83 13 93 31 91 52 L91 71 C91 80 85 86 76 86 L30 86 C19 86 15 75 14 63 Z';
  const patterns = [
    `<path d="M0 30 L100 22 L100 34 L0 44 Z" fill="${acc}"/><path d="M0 47 L100 37 L100 41 L0 51 Z" fill="${acc2}"/>`,
    `<path d="M10 90 L45 20 L58 20 L23 90 Z" fill="${acc}"/><path d="M28 90 L63 20 L68 20 L33 90 Z" fill="${acc2}"/>`,
    `<circle cx="38" cy="38" r="20" fill="none" stroke="${acc}" stroke-width="7"/><circle cx="38" cy="38" r="8" fill="${acc2}"/>`,
    `<path d="M0 70 Q25 50 50 66 T100 60 L100 100 L0 100 Z" fill="${acc}"/><path d="M0 64 Q25 44 50 60 T100 54 L100 58 Q75 62 50 64 T0 68Z" fill="${acc2}"/>`,
    `<path d="M50 0 L56 0 L56 100 L50 100Z M36 0 L40 0 L40 100 L36 100Z" fill="${acc}"/><path d="M0 74 L100 74 L100 86 L0 86Z" fill="${acc2}"/>`
  ];
  const svg = `<svg class="helmet" width="${size}" height="${size}" viewBox="0 0 100 100"><defs>
   <clipPath id="c${uid}"><path d="${shell}"/></clipPath>
   <linearGradient id="g${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(base,50)}"/><stop offset=".55" stop-color="${base}"/><stop offset="1" stop-color="${shade(base,-60)}"/></linearGradient>
   <linearGradient id="v${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#5a6cff"/><stop offset=".45" stop-color="#0b0b18"/><stop offset="1" stop-color="#ff4fd8"/></linearGradient>
   <radialGradient id="s${uid}" cx=".35" cy=".25" r=".6"><stop offset="0" stop-color="#fff" stop-opacity=".55"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient></defs>
   <circle cx="50" cy="50" r="49" fill="${shade(tc,-90)}" stroke="${tc}" stroke-width="2"/>
   <g clip-path="url(#c${uid})"><rect width="100" height="100" fill="url(#g${uid})"/>${patterns[pat]}<rect width="100" height="100" fill="url(#s${uid})"/></g>
   <path d="${shell}" fill="none" stroke="rgba(0,0,0,.45)" stroke-width="2"/>
   <path d="M44 41 C57 36 81 37 91 45 L91 61 C79 58 57 58 45 61 C40 55 40 47 44 41 Z" fill="url(#v${uid})" stroke="#000" stroke-width="2"/>
   <path d="M50 44 C62 41 76 41 86 46" stroke="rgba(255,255,255,.55)" stroke-width="2" fill="none"/>
   <rect x="40" y="12" width="18" height="5" rx="2" fill="${shade(base,-80)}"/>
   <text x="30" y="78" font-size="17" font-weight="900" font-family="Titillium Web,sans-serif" fill="${lum(base)>0.55?'#111':'#fff'}" text-anchor="middle" font-style="italic">${d.num}</text></svg>`;
  HELMET_CACHE[key]=svg; return svg;
}

// ---------- Stallemblem (egna originalemblem) ----------
const BADGE_CACHE={};
function teamBadge(t, size=40){
  const key=t.id+size; if(BADGE_CACHE[key]) return BADGE_CACHE[key];
  const r=seeded(hashStr(t.id+'badge')); const shape=Math.floor(r()*4); const uid='b'+hashStr(key);
  const c=t.color, dark=shade(c,-110), txt=lum(c)>0.6?'#111':'#fff';
  const shapes=[
    'M50 4 L92 18 L88 62 C84 80 66 92 50 97 C34 92 16 80 12 62 L8 18 Z',
    'M50 3 L93 27 L93 73 L50 97 L7 73 L7 27 Z',
    'M50 3 A47 47 0 1 1 49.9 3 Z',
    'M50 3 L97 50 L50 97 L3 50 Z'];
  const svg=`<svg class="badge" width="${size}" height="${size}" viewBox="0 0 100 100"><defs>
   <linearGradient id="${uid}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${shade(c,40)}"/><stop offset=".5" stop-color="${c}"/><stop offset="1" stop-color="${shade(c,-70)}"/></linearGradient></defs>
   <path d="${shapes[shape]}" fill="${dark}"/>
   <path d="${shapes[shape]}" fill="url(#${uid})" transform="translate(50 50) scale(.86) translate(-50 -50)"/>
   <path d="M18 64 L82 40 L82 48 L18 72 Z" fill="${dark}" opacity=".35"/>
   <text x="50" y="${t.short.length>2?59:61}" font-size="${t.short.length>2?27:33}" font-weight="900" font-style="italic" font-family="Titillium Web,sans-serif" fill="${txt}" text-anchor="middle" letter-spacing="-1">${t.short}</text></svg>`;
  BADGE_CACHE[key]=svg; return svg;
}

// ---------- Bil i sidoprofil med stallets färger ----------
function carSVG(t, w=260){
  const c=t.color, d=shade(c,-80), uid='car'+t.id;
  return `<svg class="carsvg" width="${w}" height="${w*0.32}" viewBox="0 0 250 80"><defs>
   <linearGradient id="${uid}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c,50)}"/><stop offset=".6" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient></defs>
   <ellipse cx="125" cy="72" rx="115" ry="5" fill="rgba(0,0,0,.5)"/>
   <path d="M6 52 L10 44 L40 42 L70 38 L98 36 L108 24 L126 22 L136 30 L150 33 L188 36 L214 36 L216 20 L242 18 L244 46 L236 56 L20 58 Z" fill="url(#${uid})" stroke="#000" stroke-width="1.5"/>
   <path d="M2 56 L46 54 L46 59 L2 60 Z" fill="#111"/><path d="M212 16 L246 14 L246 20 L212 22 Z" fill="#111"/>
   <path d="M110 26 L124 24 L130 32 L112 34 Z" fill="#111"/><path d="M60 46 L200 42" stroke="${shade(c,70)}" stroke-width="2"/>
   <text x="160" y="52" font-size="13" font-weight="900" font-style="italic" font-family="Titillium Web" fill="${lum(c)>0.6?'#111':'#fff'}">${t.short}</text>
   <circle cx="58" cy="58" r="15" fill="#111"/><circle cx="58" cy="58" r="7" fill="#333" stroke="#777"/>
   <circle cx="200" cy="58" r="16" fill="#111"/><circle cx="200" cy="58" r="7" fill="#333" stroke="#777"/></svg>`;
}

// ---------- Banlayout (unik per bana, genererad) ----------
const TRACK_CACHE={};
function trackShape(id){
  if(TRACK_CACHE[id]) return TRACK_CACHE[id];
  const realSrc = (typeof TRACK_REAL!=='undefined' && TRACK_REAL[id]) ? TRACK_REAL[id] : null;
  if(realSrc || (typeof TRACK_LAYOUTS!=='undefined' && TRACK_LAYOUTS[id])){
    let pts=realSrc ? resampleLoop(chaikin(realSrc.map(p=>[p[0],p[1]]),1),400) : resampleLoop(chaikin(TRACK_LAYOUTS[id].map(p=>[p[0],p[1]]),2),360);
    const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]); const minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
    const sc=1/Math.max(maxx-minx,maxy-miny);
    pts=pts.map(p=>[(p[0]-minx)*sc+(1-(maxx-minx)*sc)/2,(p[1]-miny)*sc+(1-(maxy-miny)*sc)/2]);
    TRACK_CACHE[id]=pts; return pts;
  }
  const r=seeded(hashStr(id+'trk')); const N=360; const terms=[];
  for(let k=2;k<=6;k++) terms.push({k, a:(r()*0.3)/(k*0.5), p:r()*Math.PI*2});
  const sx=1+r()*0.6, sy=1;
  let pts=[];
  for(let i=0;i<N;i++){ const th=i/N*Math.PI*2; let rad=1; terms.forEach(t=>rad+=t.a*Math.sin(t.k*th+t.p)); pts.push([Math.cos(th)*rad*sx, Math.sin(th)*rad*sy]); }
  const xs=pts.map(p=>p[0]), ys=pts.map(p=>p[1]); const minx=Math.min(...xs),maxx=Math.max(...xs),miny=Math.min(...ys),maxy=Math.max(...ys);
  const sc=1/Math.max(maxx-minx,maxy-miny);
  pts=pts.map(p=>[(p[0]-minx)*sc+(1-(maxx-minx)*sc)/2,(p[1]-miny)*sc+(1-(maxy-miny)*sc)/2]);
  TRACK_CACHE[id]=pts; return pts;
}
function trackSVG(id, size=160, color='#fff'){
  const pts=trackShape(id); const pad=8, s=size-pad*2;
  const d='M'+pts.map(p=>(pad+p[0]*s).toFixed(1)+' '+(pad+p[1]*s).toFixed(1)).join(' L')+' Z';
  const st=pts[0];
  return `<svg class="trk" width="${size}" height="${size}" viewBox="0 0 ${size} ${size}"><path d="${d}" fill="none" stroke="rgba(255,255,255,.12)" stroke-width="10" stroke-linejoin="round"/><path d="${d}" fill="none" stroke="${color}" stroke-width="3.5" stroke-linejoin="round"/><circle cx="${pad+st[0]*s}" cy="${pad+st[1]*s}" r="5" fill="#e10600" stroke="#fff" stroke-width="2"/></svg>`;
}

// ---------- Radardiagram för bilen ----------
function radarSVG(team){
  const keys=['aero','power','mech','rel'], lbl=['Aero','Motor','Mekaniskt','Tillförl.'];
  const avg={}; keys.forEach(k=>avg[k]=Object.values(S.teams).reduce((s,t)=>s+t.car[k],0)/11);
  const P=(v,i)=>{ const a=-Math.PI/2+i*Math.PI/2; const rr=clamp((v-74)/24,0,1)*90; return [130+Math.cos(a)*rr,115+Math.sin(a)*rr]; };
  const poly=o=>keys.map((k,i)=>P(o[k],i).join(',')).join(' ');
  return `<svg width="260" height="230" viewBox="0 0 260 230">${[0.25,0.5,0.75,1].map(f=>`<polygon points="${keys.map((k,i)=>P(74+24*f,i).join(',')).join(' ')}" fill="none" stroke="rgba(255,255,255,.1)"/>`).join('')}
   <polygon points="${poly(avg)}" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.4)" stroke-dasharray="4 3"/>
   <polygon points="${poly(team.car)}" fill="${team.color}55" stroke="${team.color}" stroke-width="2.5"/>
   ${keys.map((k,i)=>{const [x,y]=P(100.5,i);return `<text x="${x}" y="${y+4}" fill="#aaa" font-size="11" text-anchor="middle">${lbl[i]} ${team.car[k].toFixed(1)}</text>`}).join('')}</svg>`;
}

// ---------- Komponenter ----------
function driverChip(d){ return `<span class="dchip" style="--tc:${teamColor(d.team)}">${helmetSVG(d,24)}<span>${d.name}</span></span>`; }
function teamChip(t){ return `<span class="dchip" style="--tc:${t.color}">${teamBadge(t,24)}<span>${t.name}</span></span>`; }
function pctBar(v,max,c){ return `<div class="pbar"><i style="width:${max?clamp(v/max*100,0,100):0}%;background:${c}"></i></div>`; }

// ---------- Startskärm ----------
function startScreen(){
  const has=!!localStorage.getItem(SAVE_KEY);
  return `<div class="start"><div class="hero-bg"></div>
  <div class="start-title"><span class="logo xl">F1</span><h1>27 MANAGER</h1><p class="sub">Ta kommandot över ett av elva stall · Säsongen 2027</p>
  ${has?`<button class="primary big glow" onclick="loadGame()">▶ Fortsätt karriären</button>`:''}</div>
  <div class="teamgrid">${TEAMS.map((t,i)=>{const c=t.car;const ov=(c.aero*0.4+c.power*0.35+c.mech*0.25);
   return `<div class="teampick" style="--tc:${t.color};animation-delay:${i*50}ms" onclick="newGame('${t.id}')">
   <div class="tp-top">${teamBadge(t,54)}<div><h3>${t.name}</h3><small>${t.pu}-motor</small></div><div class="tp-ovr">${ov.toFixed(0)}</div></div>
   <div class="tp-car">${carSVG(t,250)}</div>
   <div class="tp-drv">${t.drivers.map(id=>{const d=DRIVERS.find(x=>x.id===id);return `<div>${helmetSVG({...d,team:null},40).replace(/#7a7a88/g,t.color)}<span>${d.name.split(' ').slice(-1)}</span></div>`}).join('')}</div>
   <div class="tp-stats"><span>Kassa <b>${M(t.cash)}</b></span><span>Anläggn. <b>${'★'.repeat(t.fac)}</b></span></div></div>`}).join('')}</div></div>`;
}

// ---------- Toppfält ----------
function topbar(){
  const tm=myTeam(); const tr=track();
  const pos=constructorOrder().findIndex(t=>t.id===S.teamId)+1;
  return `<header style="--tc:${tm.color}"><div class="brand"><span class="logo">F1</span> 27 MANAGER</div>
   <div class="hteam">${teamBadge(tm,38)}<div><b>${tm.name}</b><small>Säsong ${S.season} · Runda ${Math.min(S.round+1,24)}/24</small></div></div>
   <div class="hstats"><div><small>Konstruktör</small><b>P${pos}</b></div><div><small>Poäng</small><b>${tm.points}</b></div><div><small>Kassa</small><b class="${S.money<0?'neg':''}">${M(S.money)}</b></div>
   <div><small>Kostnadstak</small><b>${Math.round(S.spent/COST_CAP*100)}%</b>${pctBar(S.spent,COST_CAP,S.spent>COST_CAP*0.9?'#e10600':tm.color)}</div></div>
   <div class="hact">${S.round<24?`<button class="primary glow" onclick="openWeekend()">${S.weekend?'Fortsätt helgen':tr.country+' GP'} ▶</button>`:`<button class="primary glow" onclick="endSeason()">Avsluta säsongen ▶</button>`}
   <button class="ghost" onclick="menu()">☰</button></div></header>`;
}

// ---------- Översikt ----------
const _overview = screens.overview;
screens.overview = function(){
  const tm=myTeam(); const tr=track();
  const ds=tm.drivers.map(D);
  const hero = S.round<24 ? `<section class="hero" style="--tc:${tm.color}">
    <div class="hero-txt"><small>Nästa race · Runda ${S.round+1}</small><h1>${tr.country} Grand Prix</h1><p>${tr.name} · ${tr.laps} varv ${SPRINTS.includes(tr.id)?'<span class="tag">SPRINT</span>':''}</p>
    <div class="hero-pills"><span>🌀 Aero ${Math.round(tr.a*100)}%</span><span>⚡ Motor ${Math.round(tr.p*100)}%</span><span>⚙️ Grepp ${Math.round(tr.m*100)}%</span><span>🌧 ${Math.round(tr.rain*100)}%</span></div>
    <button class="primary big glow" onclick="openWeekend()">Starta tävlingshelgen ▶</button></div>
    <div class="hero-trk">${trackSVG(tr.id,220,tm.color)}</div>
    <div class="hero-drv">${ds.map(d=>`<div class="hd">${helmetSVG(d,96)}<b>${d.name}</b><small>${d.points} p · OVR ${overall(d)}</small></div>`).join('')}</div></section>` : '';
  return hero + _overview();
};

// ---------- Ställning ----------
screens.standings = function(){
  const dor=driverOrder(), cor=constructorOrder();
  const top=dor[0]?.points||1, ctop=cor[0]?.points||1;
  const podium = dor.slice(0,3);
  return `<section class="hero podium-hero"><h2>Förar-VM ${S.season}</h2><div class="podium">${[1,0,2].map(i=>podium[i]?`<div class="pod p${i+1}" style="--tc:${teamColor(podium[i].team)}">${helmetSVG(podium[i],i===0?110:84)}<b>${podium[i].name}</b><span>${podium[i].points} p</span><div class="step">${i+1}</div></div>`:'').join('')}</div></section>
  <div class="grid2"><section class="card"><h2>Förarmästerskapet</h2><table><tr><th>P</th><th>Förare</th><th>V</th><th>Poäng</th></tr>
    ${dor.map((d,i)=>`<tr class="${d.team===S.teamId?'me':''}"><td class="pos">${i+1}</td><td>${driverChip(d)}</td><td>${d.wins}</td><td class="ptscell"><b>${d.points}</b>${pctBar(d.points,top,teamColor(d.team))}</td></tr>`).join('')}</table></section>
    <section class="card"><h2>Konstruktörsmästerskapet</h2><table><tr><th>P</th><th>Stall</th><th>Poäng</th><th>ATR</th></tr>
    ${cor.map((t,i)=>`<tr class="${t.id===S.teamId?'me':''}"><td class="pos">${i+1}</td><td>${teamChip(t)}</td><td class="ptscell"><b>${t.points}</b>${pctBar(t.points,ctop,t.color)}</td><td>${Math.round(ATR[i]*100)}%</td></tr>`).join('')}</table>
    <h2 style="margin-top:18px">Resultatmatris</h2><div class="scroll"><table class="matrix"><tr><th>Förare</th>${TRACKS.slice(0,Math.max(S.round,1)).map(t=>`<th>${t.id.slice(0,3).toUpperCase()}</th>`).join('')}</tr>
    ${dor.map(d=>`<tr><td style="text-align:left">${code3(d)}</td>${TRACKS.slice(0,Math.max(S.round,1)).map((t,i)=>{const p=d.results[i];return `<td class="${p===1?'p1':p<=3?'pod':p<=10?'pts':p>22?'dnf':''}">${p?(p>22?'DNF':p):''}</td>`}).join('')}</tr>`).join('')}</table></div></section></div>`;
};

// ---------- Bil ----------
const _car = screens.car;
screens.car = function(){
  const tm=myTeam();
  return `<section class="hero carhero" style="--tc:${tm.color}"><div>${teamBadge(tm,70)}<h1>${tm.name} – ${S.season}</h1><p class="sub">Totalt betyg ${carOverall(tm).toFixed(2)} · rank ${Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a)).findIndex(t=>t.id===S.teamId)+1} av 11</p></div>
   <div class="bigcar">${carSVG(tm,520)}</div><div>${radarSVG(tm)}<p class="small center">Streckad yta = fältets snitt</p></div></section>` + _car();
};

// ---------- Kalender ----------
screens.calendar = function(){
  return `<div class="calgrid">${TRACKS.map((t,i)=>{const r=S.results[i]; const w=r?D(r.order[0]):null; const my=r?r.order.findIndex(id=>D(id).team===S.teamId)+1:0;
   return `<div class="cal ${i===S.round?'cur':''} ${r?'done':''}"><div class="cal-n">${String(i+1).padStart(2,'0')}</div>${trackSVG(t.id,90,i===S.round?myTeam().color:'#ddd')}
   <div><b>${t.country}</b>${SPRINTS.includes(t.id)?' <span class="tag">S</span>':''}<br><small>${t.name} · ${t.laps} varv</small>
   ${w?`<div class="cal-w">${helmetSVG(w,26)} ${w.name.split(' ').slice(-1)} ${my?`<span class="mypos">Du: P${my}</span>`:'<span class="mypos">Du: DNF</span>'}</div>`:i===S.round?'<div class="cal-w next">NÄSTA RACE</div>':''}</div></div>`}).join('')}</div>`;
};

// ---------- Helgens rubrik ----------
function weekendScreen(){
  const w=S.weekend, tr=track(), tm=myTeam();
  const steps=[['practice','Träning'],['quali','Kvalificering'],['race','Race']];
  const head=`<div class="wkhead" style="--tc:${tm.color}">${trackSVG(tr.id,90,tm.color)}<div class="wk-t"><small>Runda ${S.round+1} · ${tr.name}</small><h1>${tr.country} Grand Prix</h1><span>${tr.laps} varv · ${w.sprint?'Sprinthelg · ':''}${weatherTxt(w.weather.rain)}</span></div>
   <div class="steps">${steps.map(([k,n],i)=>`<span class="${w.stage===k?'on':steps.findIndex(s=>s[0]===w.stage)>i?'done':''}">${i+1}. ${n}</span>`).join('')}</div><button class="ghost" onclick="go('overview')">← HQ</button></div>`;
  if(w.stage==='practice') return head+practiceScreen().replace(/<h2>([^<]+)<\/h2>/g,(m,n)=>{const d=Object.values(S.drivers).find(x=>x.name===n);return d?`<h2 class="dh">${helmetSVG(d,46)} ${n}</h2>`:m;});
  if(w.stage==='quali') return head+qualiScreen();
  if(w.stage==='race') return head+raceScreen();
  return head;
}

// ---------- Race: layout ----------
const SPEEDS=[['⏸',0],['1×',3200],['2×',1600],['4×',800],['10×',300]];
let RACE_MS=3200, MAPLOOP=0;
const _raceScreen = raceScreen;
raceScreen = function(){
  if(!RACE) return _raceScreen();
  return `<div class="rtop"><div class="lapbox"><small>VARV</small><b id="lapno"></b></div><div class="lapprog"><i id="lapbar"></i></div><span id="flag"></span><span id="wx" class="wx"></span>
   <div class="seg speed">${SPEEDS.map(([n,ms])=>`<button class="${RACE_MS===ms?'on':''}" onclick="raceSpeed(${ms})">${n}</button>`).join('')}<button onclick="simToEnd()">⏭</button></div></div>
   <div class="racewrap"><section class="card mapcard"><canvas id="map"></canvas><div id="mapinfo"></div></section>
   <section class="card lb"><table id="lbt"></table></section></div>
   <div class="racewrap2"><section class="card"><div id="ctrl"></div></section><section class="card"><h2>Racekontroll</h2><ul id="log" class="news"></ul></section></div><div id="podium"></div>`;
};
function snapGaps(){
  const run=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t); const lt=run.length?run[0].t:0;
  RACE.cars.forEach(c=>{ RACE.prevGap[c.id]=RACE.curGap[c.id]??(c.t-lt); });
}
function storeGaps(){
  const run=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t); const lt=run.length?run[0].t:0;
  RACE.cars.forEach(c=>{ RACE.curGap[c.id]=c.t-lt; });
}
function raceSpeed(ms){
  // behåll var i varvet bilarna är när hastigheten ändras (förut började varvet om)
  const running = RACE && RACE.tickMs && TIMER;
  const fr = !RACE ? 0 : running ? mapFrac() : (RACE.frozen||0);
  clearInterval(TIMER); clearTimeout(TIMER); TIMER=null; RACE_MS=ms; if(!RACE) return;
  RACE.prevGap=RACE.prevGap||{}; RACE.curGap=RACE.curGap||{};
  if(!Object.keys(RACE.curGap).length){ storeGaps(); RACE.cars.forEach(c=>RACE.prevGap[c.id]=RACE.curGap[c.id]); }
  if(ms>0 && !RACE.done){
    const f0 = fr>=1 ? 1 : fr;
    RACE.tickMs=ms; RACE.tickAt=performance.now() - f0*ms; RACE.frozen=0;
    const step=()=>{ if(!RACE||RACE.done) return; snapGaps(); simLap(); storeGaps(); RACE.tickAt=performance.now(); RACE.tickMs=ms; drawRace(); };
    TIMER=setTimeout(()=>{ if(!RACE||RACE.done||RACE_MS!==ms) return; step(); if(RACE&&!RACE.done&&!RACE.decision&&RACE_MS===ms) TIMER=setInterval(step,ms); }, Math.max(0,(1-f0)*ms));
  } else { RACE.frozen = fr; RACE.tickMs=0; }
  document.querySelectorAll('.speed button').forEach((b,i)=>b.classList.toggle('on', SPEEDS[i] && SPEEDS[i][1]===ms));
}
function simToEnd(){ clearInterval(TIMER); while(!RACE.done) simLap(); storeGaps(); RACE.cars.forEach(c=>RACE.prevGap[c.id]=RACE.curGap[c.id]); RACE.frozen=1; RACE.tickMs=0; drawRace(); }
const _startRace = startRace;
startRace = function(){ RACE_MS=3200; _startRace(); raceSpeed(3200); };
function mapFrac(){ if(!RACE) return 0; if(RACE.done) return 1; if(!RACE.tickMs) return RACE.frozen??1; return clamp((performance.now()-RACE.tickAt)/RACE.tickMs,0,1); }

// ---------- Race: bankarta (canvas) ----------
function mapLoop(){ const cv=document.getElementById('map'); if(!cv||!RACE){ MAPLOOP=0; return; } drawMap(cv); MAPLOOP=requestAnimationFrame(mapLoop); }
function drawMap(cv){
  const dpr=window.devicePixelRatio||1, W=cv.clientWidth, H=cv.clientHeight;
  if(cv.width!==W*dpr||cv.height!==H*dpr){ cv.width=W*dpr; cv.height=H*dpr; }
  const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); ctx.clearRect(0,0,W,H);
  const tr=track(), raw=trackShape(tr.id), N=raw.length;
  // passa in den riktiga banan i kartytan (vrid långa banor 90° om ytan är bred)
  const bb=ps=>{ let a=1e9,b=-1e9,c=1e9,d=-1e9; ps.forEach(p=>{ a=Math.min(a,p[0]); b=Math.max(b,p[0]); c=Math.min(c,p[1]); d=Math.max(d,p[1]); }); return {a,b,c,d,w:b-a,h:d-c}; };
  const b0=bb(raw), rot = b0.h > b0.w*1.35 && W > H*1.15;
  const tp = rot ? raw.map(p=>[p[1],1-p[0]]) : raw; const b1=bb(tp);
  const padX=44, padT=Math.min(110,H*0.14), padB=Math.min(110,H*0.14);
  const sc=Math.min((W-padX*2)/b1.w,(H-padT-padB)/b1.h), offX=(W-b1.w*sc)/2, offY=padT+((H-padT-padB)-b1.h*sc)/2;
  const pts=tp.map(p=>[offX+(p[0]-b1.a)*sc, offY+(p[1]-b1.c)*sc]), s=1, ox=0, oy=0;
  const P=f=>{ f=((f%1)+1)%1; const x=f*N, i=Math.floor(x)%N, j=(i+1)%N, k=x-Math.floor(x); return [ox+(pts[i][0]+(pts[j][0]-pts[i][0])*k)*s, oy+(pts[i][1]+(pts[j][1]-pts[i][1])*k)*s]; };
  // depåfil: parallell med start/mål, på insidan
  const PIT_E=0.94, PIT_X=0.05, PIT_V=0.32;
  const PL=f=>{ const a=P(f), b=P(f+0.002); const dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy)||1; const side=PIT_SIDE(); return [a[0]-dy/l*16*side, a[1]+dx/l*16*side]; };
  const PIT_SIDE=()=>{ const [cx,cy]=pts.reduce((m,q)=>[m[0]+q[0]/N,m[1]+q[1]/N],[0,0]); const a=P(0), b=P(0.002); const dx=b[0]-a[0], dy=b[1]-a[1], l=Math.hypot(dx,dy)||1; const nx=-dy/l, ny=dx/l; return ((cx-a[0])*nx+(cy-a[1])*ny)>0?1:-1; };
  const path=()=>{ ctx.beginPath(); pts.forEach((p,i)=>{ const x=ox+p[0]*s,y=oy+p[1]*s; i?ctx.lineTo(x,y):ctx.moveTo(x,y); }); ctx.closePath(); };
  const wet=S.weekend.weather.rain;
  ctx.lineJoin='round'; ctx.lineCap='round';
  path(); ctx.strokeStyle='rgba(255,255,255,.05)'; ctx.lineWidth=34; ctx.stroke();
  path(); ctx.strokeStyle=wet>0.2?'#1b2430':'#24242e'; ctx.lineWidth=20; ctx.stroke();
  // kerbs/sektorer
  const sec=['#e10600','#00b4ff','#ffd400'];
  for(let k=0;k<3;k++){ ctx.beginPath(); for(let i=Math.floor(k*N/3);i<=Math.floor((k+1)*N/3);i++){ const p=pts[i%N]; const x=ox+p[0]*s,y=oy+p[1]*s; i===Math.floor(k*N/3)?ctx.moveTo(x,y):ctx.lineTo(x,y);} ctx.strokeStyle=RACE.sc||RACE.vsc?'#ffd400':sec[k]; ctx.globalAlpha=.55; ctx.lineWidth=2; ctx.stroke(); ctx.globalAlpha=1; }
  // rita depåfilen
  ctx.beginPath(); for(let i=0;i<=40;i++){ const ff=PIT_E+(1+PIT_X-PIT_E)*i/40; const [px,py]=PL(ff); i?ctx.lineTo(px,py):ctx.moveTo(px,py); }
  ctx.strokeStyle='rgba(255,255,255,.18)'; ctx.lineWidth=5; ctx.stroke(); ctx.setLineDash([3,4]); ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1; ctx.stroke(); ctx.setLineDash([]);
  { const [bx,by]=PL(0); ctx.fillStyle='rgba(255,255,255,.55)'; ctx.font='700 9px Titillium Web,sans-serif'; ctx.textAlign='center'; ctx.fillText('PIT',bx,by-9); }
  // startlinje
  const [sx,sy]=P(0), [sx2,sy2]=P(0.004); const ang=Math.atan2(sy2-sy,sx2-sx);
  ctx.save(); ctx.translate(sx,sy); ctx.rotate(ang+Math.PI/2); for(let i=-5;i<5;i++){ ctx.fillStyle=(i%2)?'#fff':'#000'; ctx.fillRect(i*2.2,-3,2.2,6);} ctx.restore();
  // regn
  if(wet>0.05){ ctx.strokeStyle=`rgba(150,190,255,${0.15+wet*0.3})`; ctx.lineWidth=1; const t=performance.now()/8; for(let i=0;i<wet*140;i++){ const x=(i*97.3+t*0.4)%W, y=(i*53.7+t*2)%H; ctx.beginPath(); ctx.moveTo(x,y); ctx.lineTo(x-3,y+10); ctx.stroke(); } }
  // bilar
  const f=mapFrac(), e=f*f*(3-2*f);
  const ord=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  const lapT = tr.base + (RACE.sc?38:RACE.vsc?14:0);
  const cars=[...ord].reverse();
  cars.forEach(c=>{
    const d=D(c.id); const pg=RACE.prevGap||{}, cg=RACE.curGap||{};
    const pitNow = c.pitLap===RACE.lap && !RACE.done, pitPrev = c.pitLap===RACE.lap-1 && !RACE.done;
    const g = pitNow ? (pg[c.id]??0) : (pg[c.id]??0)+((cg[c.id]??0)-(pg[c.id]??0))*e;
    const pp=(RACE.done?0:f) - g/lapT;
    let x,y, inPit=false;
    if(pitNow && pp>=PIT_E){ inPit=true; const lane=Math.min(1, PIT_E+(pp-PIT_E)*PIT_V); [x,y]=PL(lane); }
    else if(pitPrev && pp<PIT_X){ inPit=true; const lane = pp < PIT_X-(PIT_X/PIT_V) ? 0 : PIT_X-(PIT_X-pp)*PIT_V; [x,y]=PL(lane); }
    else [x,y]=P(pp); const mine=d.team===S.teamId; const col=teamColor(d.team);
    if(mine){ const pulse=6+Math.sin(performance.now()/200)*3; ctx.beginPath(); ctx.arc(x,y,10+pulse,0,7); ctx.fillStyle=col+'33'; ctx.fill(); }
    if(inPit){ ctx.globalAlpha=0.95; ctx.beginPath(); ctx.arc(x,y,(mine?8.5:6.5)+3,0,7); ctx.strokeStyle='#ffd400'; ctx.lineWidth=2; ctx.stroke(); ctx.globalAlpha=1; }
    ctx.beginPath(); ctx.arc(x,y,mine?8.5:6.5,0,7); ctx.fillStyle=col; ctx.fill(); ctx.lineWidth=mine?2.5:1.2; ctx.strokeStyle=mine?'#fff':'rgba(0,0,0,.7)'; ctx.stroke();
    ctx.fillStyle=lum(col)>0.6?'#000':'#fff'; ctx.font=`900 ${mine?8:7}px Titillium Web,sans-serif`; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.fillText(d.num,x,y+0.5);
    const p=ord.indexOf(c);
    if(mine||p<3){ const label=`P${p+1} ${code3(d)}`; ctx.font='700 11px Titillium Web,sans-serif'; const w=ctx.measureText(label).width+10;
      ctx.fillStyle='rgba(10,10,15,.85)'; ctx.fillRect(x+11,y-20,w,16); ctx.fillStyle=col; ctx.fillRect(x+11,y-20,3,16); ctx.fillStyle='#fff'; ctx.textAlign='left'; ctx.fillText(label,x+17,y-12); }
  });
  const lb=document.getElementById('lapbar'); if(lb) lb.style.width=((RACE.lap-1+ (RACE.done?1:f))/RACE.laps*100)+'%';
}

// ---------- Race: tavla & kontroller ----------
function drawRace(){
  if(!RACE || !$('#lbt')) return;
  const tr=track(); const w=S.weekend.weather.rain;
  $('#lapno').textContent=`${Math.min(RACE.lap,RACE.laps)}/${RACE.laps}`;
  $('#flag').innerHTML=RACE.sc?'<span class="flag y">🚨 SAFETY CAR</span>':RACE.vsc?'<span class="flag y">VSC</span>':RACE.done?'<span class="flag c">🏁 MÅLGÅNG</span>':'<span class="flag g">GRÖN FLAGG</span>';
  $('#wx').textContent=weatherTxt(w)+` · ${Math.round(w*100)}% vått`+(S.weekend.weather.trend>0.008?' ↑ regn på väg':S.weekend.weather.trend<-0.008?' ↓ torkar':'');
  const ord=[...RACE.cars].sort((a,b)=>(a.out?1:0)-(b.out?1:0)||a.t-b.t); const lead=ord[0];
  $('#lbt').innerHTML=ord.map((c,i)=>{ const d=D(c.id); const gap=c.t-lead.t; const int=i?c.t-ord[i-1].t:0; const mine=d.team===S.teamId;
    const gtxt=c.out?'DNF':i===0?'LEDARE':gap>tr.base?`+${Math.floor(gap/tr.base)} V`:'+'+gap.toFixed(1);
    const mv=c.gridPos-i;
    return `<tr class="${mine?'me':''} ${c.out?'dim':''} ${i<3&&!c.out?'top'+(i+1):''}" style="--tc:${teamColor(d.team)}"><td class="pos">${i+1}</td>
     <td class="mv ${mv>0?'up':mv<0?'down':''}">${mv>0?'▲'+mv:mv<0?'▼'+(-mv):'–'}</td>
     <td class="lbd">${helmetSVG(d,26)}<span><b>${code3(d)}</b><small>${d.name.split(' ').slice(0,-1).join(' ')}</small></span>${RACE.fastest.id===c.id?'<i class="fl" title="Snabbaste varv">⏱</i>':''}</td>
     <td class="gap">${gtxt}</td><td class="int">${i&&!c.out?(int<1?'<b class="drs">'+int.toFixed(1)+'</b>':int.toFixed(1)):''}</td>
     <td><i class="tyre" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i>${c.pitNext?'<small class="pitn">PIT</small>':''}</td>
     <td><div class="wear"><i style="width:${clamp(100-c.wear,0,100)}%;background:${c.wear>75?'#e10600':c.wear>50?'#ffd400':'#36c24a'}"></i></div></td></tr>`; }).join('');
  $('#log').innerHTML=RACE.log.slice(0,40).join('');
  if(RACE.done){ $('#ctrl').innerHTML=`<h2>Resultat</h2>${myTeam().drivers.map(id=>`<div class="dctl"><div class="dctl-h">${helmetSVG(D(id),48)}<div><b>${D(id).name}</b><br>${RACE.result.indexOf(id)<RACE.finishers?'Slutade P'+(RACE.result.indexOf(id)+1):'Bröt'} · +${RACE.pts[id]||0} poäng</div></div></div>`).join('')}<button class="primary big glow" onclick="closeWeekend()">Fortsätt ▶</button>`; showPodium(); return; }
  $('#ctrl').innerHTML=`<h2>Pitväggen</h2><div class="ctrlgrid">`+myTeam().drivers.map(id=>{const c=RACE.cars.find(x=>x.id===id);const d=D(id);const pos=ord.indexOf(c)+1;
   if(c.out) return `<div class="dctl out"><div class="dctl-h">${helmetSVG(d,48)}<div><b>${d.name}</b><br><small>Utgått – ${c.out}</small></div></div></div>`;
   const ahead=ord[pos-2], behind=ord[pos];
   return `<div class="dctl" style="--tc:${teamColor(d.team)}"><div class="dctl-h">${helmetSVG(d,52)}<div><span class="bigpos">P${pos}</span> <b>${d.name}</b><br>
    <small>${ahead?'↑ '+code3(D(ahead.id))+' '+(c.t-ahead.t).toFixed(1)+'s':'Leder'} · ${behind&&!behind.out?'↓ '+code3(D(behind.id))+' '+(behind.t-c.t).toFixed(1)+'s':''}</small></div>
    <div class="tyrebig"><i class="tyre lg" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i><small>${c.age} v</small></div></div>
    <div class="gauge"><span>Däck</span><div class="wear lg"><i style="width:${clamp(100-c.wear,0,100)}%;background:${c.wear>75?'#e10600':c.wear>50?'#ffd400':'#36c24a'}"></i></div><b>${Math.round(100-c.wear)}%</b></div>
    <div class="seg full">${['🔥 Attack','Normal','🛡 Spara'].map((n,i)=>`<button class="${c.mode===i?'on':''}" onclick="setMode('${id}',${i})">${n}</button>`).join('')}</div>
    <div class="seg full pitrow"><span>Box:</span>${Object.keys(COMPOUNDS).map(k=>`<button class="${c.pitNext===k?'on':''}" title="${COMPOUNDS[k].n}" onclick="pitOrder('${id}','${k}')"><i class="tyre" style="--cc:${COMPOUNDS[k].c}">${k}</i></button>`).join('')}</div>
    <label class="small"><input type="checkbox" ${autoPlayer[id]?'checked':''} onchange="autoPlayer['${id}']=this.checked"> Strategen sköter depåstopp</label></div>`}).join('')+`</div><button class="sm" onclick="teamOrder()">📻 Stallorder: byt plats</button>`;
}
function showPodium(){
  if(RACE.podiumShown) return; RACE.podiumShown=true;
  const top=RACE.result.slice(0,3).map(D);
  const conf=Array.from({length:70},(_,i)=>`<i style="left:${Math.random()*100}%;background:${pick(['#e10600','#ffd400','#fff','#27f4d2',teamColor(top[0].team)])};animation-delay:${Math.random()*1.5}s;animation-duration:${2+Math.random()*2}s"></i>`).join('');
  $('#podium').innerHTML=`<div class="overlay" onclick="this.remove()"><div class="confetti">${conf}</div><div class="pod-box"><small>${track().country} Grand Prix</small><h1>🏆 ${top[0].name}</h1>
   <div class="podium">${[1,0,2].map(i=>top[i]?`<div class="pod p${i+1}" style="--tc:${teamColor(top[i].team)}">${helmetSVG(top[i],i===0?120:90)}<b>${top[i].name}</b><span>${T(top[i].team).name}</span><div class="step">${i+1}</div></div>`:'').join('')}</div>
   <p class="small">Klicka för att stänga</p></div></div>`;
}

// ---------- Efter rendering ----------
function afterRender(){
  if(RACE && TAB==='weekend' && S.weekend && S.weekend.stage==='race'){ drawRace(); if(!MAPLOOP) MAPLOOP=requestAnimationFrame(mapLoop); }
}
