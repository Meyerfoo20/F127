// ================= F1 27 Manager – premium-polish =================
topbar = function(){
  const tm=myTeam(), tr=track(), pos=constructorOrder().findIndex(t=>t.id===S.teamId)+1;
  const pill=(ic,lbl,val,cls='')=>`<div class="tb-pill ${cls}"><i>${ic}</i><div><small>${lbl}</small><b>${val}</b></div></div>`;
  const cap=Math.round(S.spent/COST_CAP*100);
  return `<header class="tb" style="--tc:${tm.color}"><div class="tb-line"></div>
   <div class="tb-brand" onclick="go('overview')"><span class="logo">F1</span><div><b>27 MANAGER</b><small>${tm.name}</small></div></div>
   <div class="tb-season"><div class="tb-sl"><span>Säsong ${S.season}</span><b>Runda ${Math.min(S.round+1,TRACKS.length)}<em>/${TRACKS.length}</em></b></div><div class="tb-prog">${TRACKS.map((t,i)=>`<i class="${i<S.round?'d':i===S.round?'c':''}" title="${t.country}"></i>`).join('')}</div></div>
   <div class="tb-stats">${pill('🏆','Konstruktör','P'+pos)}${pill('⭐','Poäng',tm.points)}${pill('💰','Kassa',M(S.money),S.money<0?'neg':'')}${pill('⚖️','Kostnadstak',cap+'%',cap>90?'neg':'')}</div>
   <div class="tb-act">${S.round<TRACKS.length?`<button class="tb-next" onclick="openWeekend()">${trackSVG(tr.id,34,'#fff')}<div><small>${S.weekend?'Pågående helg':'Nästa race'}</small><b>${tr.country} GP</b></div><span>▶</span></button>`:`<button class="tb-next" onclick="endSeason()"><div><small>Säsongen klar</small><b>Avsluta säsong</b></div><span>▶</span></button>`}
   <button class="tb-menu" onclick="menu()" title="Meny">☰</button></div></header>`;
};

// säsongskort i sidomenyn
sidenav = (function(orig){ return function(){
  const done=S.round, dor=driverOrder(), lead=dor[0];
  return orig() + `<div class="sn-season"><small>SÄSONGEN ${S.season}</small><div class="sn-bar"><i style="width:${done/TRACKS.length*100}%"></i></div><span>${done} av ${TRACKS.length} race · Ledare: <b>${lead?lead.name.split(' ').slice(-1):'–'}</b></span></div>`;
}; })(sidenav);

// entréanimationer + uppräknande siffror när man byter sida
let _lastView='';
afterRender = (function(orig){ return function(){
  orig();
  const view = TAB + (S&&S.weekend?S.weekend.stage:'');
  if(view===_lastView) return; _lastView=view;
  document.querySelectorAll('.hq-grid>*,.kpis>*,.partgrid>*,.mktgrid>*,.staffgrid>*,.facgrid2>*,.calgrid2>*,.dcards>*,.prodgrid>*,.grid2>*,.planners>*,.prac>*,.quali>*,.prerace2>*,.pr-main>*,.hq-hero,.hero,.pagehead,.wkhead').forEach(el=>{
    const i=[...el.parentNode.children].indexOf(el); el.classList.remove('rise'); void el.offsetWidth; el.style.animationDelay=Math.min(i,14)*45+'ms'; el.classList.add('rise'); });
  document.querySelectorAll('.kpi b,.tb-pill b,.part-v,.ovr,.ring-t b').forEach(el=>{
    const m=el.textContent.match(/^([^\d-]*)(-?[\d.]+)(.*)$/); if(!m) return; const target=parseFloat(m[2]), dec=(m[2].split('.')[1]||'').length;
    const t0=performance.now(), dur=700; const step=now=>{ const k=Math.max(0,Math.min(1,(now-t0)/dur)), e=1-Math.pow(1-k,3); el.textContent=m[1]+(target*e).toFixed(dec)+m[3]; if(k<1) requestAnimationFrame(step); }; requestAnimationFrame(step); });
}; })(afterRender);

// liten klickfeedback på knappar (ripple)
document.addEventListener('pointerdown',e=>{ const b=e.target.closest('button'); if(!b) return; const r=b.getBoundingClientRect(), s=document.createElement('span'); s.className='ripple'; s.style.left=(e.clientX-r.left)+'px'; s.style.top=(e.clientY-r.top)+'px'; b.appendChild(s); setTimeout(()=>s.remove(),550); });

// ---------- Prestanda: bankartan ritas bara när något rör sig ----------
mapLoop = function(){
  const cv=document.getElementById('map'); if(!cv || !RACE){ MAPLOOP=0; return; }
  const moving = !document.hidden && (REPLAY || !RACE.done) && (REPLAY || RACE.tickMs>0 || (S.weekend && S.weekend.weather.rain>0.05));
  const now=performance.now();
  if(moving){ if(now-(cv._last||0)>=33){ drawMap(cv); cv._last=now; } cv._still=0; }   // max ~30 fps
  else if((cv._still||0)<3){ drawMap(cv); cv._still=(cv._still||0)+1; }                  // några bilder efter paus, sedan vila
  MAPLOOP = moving ? requestAnimationFrame(mapLoop) : setTimeout(()=>{ MAPLOOP=requestAnimationFrame(mapLoop); },300);
};
window.addEventListener('resize',()=>{ const cv=document.getElementById('map'); if(cv) cv._still=0; });
