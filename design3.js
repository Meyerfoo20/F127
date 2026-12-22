// ================= F1 27 Manager – ny startskärm (stallval) och säsongsavslutning =================
let START_SEL = null;
function teamTier(rank){ return rank<=3?['Toppstall','Lätt','#36c24a']:rank<=6?['Mittfältet','Medel','#ffc83d']:rank<=9?['Utmanare','Svår','#ff8a3d']:['Bottenstall','Mycket svår','#ff5a4f']; }
function carRank0(t){ return [...TEAMS].sort((a,b)=>carOv0(b)-carOv0(a)).indexOf(t)+1; }
function carOv0(t){ const c=t.car; return c.aero*0.4+c.power*0.35+c.mech*0.25; }
function startPick(id){ START_SEL=id; const el=document.getElementById('st-detail'); if(el){ el.outerHTML=startDetail(TEAMS.find(t=>t.id===id)); document.querySelectorAll('.st-row').forEach(r=>r.classList.toggle('on',r.dataset.id===id)); const app=document.querySelector('.st'); if(app) app.style.setProperty('--tc',TEAMS.find(t=>t.id===id).color); } }
function startDetail(t){
  const r=carRank0(t), [tier,diff,dc]=teamTier(r), c=t.car;
  const bar=(l,v)=>`<div class="sd-b"><span>${l}</span><i><b style="width:${clamp((v-70)/30*100,4,100)}%"></b></i><em>${Math.round(v)}</em></div>`;
  const drv=t.drivers.map(id=>{ const d={...DRIVERS.find(x=>x.id===id),team:null}; const o=Math.round(d.pace*0.4+d.race*0.3+d.tyre*0.15+d.wet*0.15);
    return `<div class="sd-d">${helmetSVG(d,108)}<div><small>#${d.num} · ${d.nat}</small><b>${d.name}</b><span class="sd-o">${o}<i>OVR</i></span></div></div>`; }).join('');
  return `<section class="sd" id="st-detail">
    <div class="sd-head">${teamBadge(t,72)}<div><small>${t.pu}-motor · bil rankad #${r} av ${TEAMS.length}</small><h2>${t.name}</h2>
      <div class="sd-tags"><span style="--c:${dc}">${tier}</span><span style="--c:${dc}">Svårighet: ${diff}</span></div></div><div class="sd-ovr">${carOv0(t).toFixed(0)}<i>BIL</i></div></div>
    <div class="sd-car">${carSVG(t,560,{vy:'34'})}</div>
    <div class="sd-grid"><div class="sd-drv">${drv}</div>
      <div class="sd-stats">${bar('Aerodynamik',c.aero)}${bar('Motor',c.power)}${bar('Mekaniskt grepp',c.mech)}${bar('Tillförlitlighet',c.rel)}
        <div class="sd-kv"><div><span>Budget</span><b>${M(t.cash)}</b></div><div><span>Anläggningar</span><b class="stars">${'★'.repeat(t.fac)}<i>${'★'.repeat(5-t.fac)}</i></b></div><div><span>Styrelsens mål</span><b>${expectTxt(r)}</b></div></div></div></div>
    <button class="sd-go" onclick="newGame('${t.id}')"><span>Starta karriären med ${t.name}</span>${icon('play')}</button>
  </section>`;
}
startScreen = function(){
  const has=!!localStorage.getItem(SAVE_KEY);
  const list=[...TEAMS].sort((a,b)=>carOv0(b)-carOv0(a)); if(!START_SEL) START_SEL=list[0].id;
  const sel=TEAMS.find(t=>t.id===START_SEL);
  return `<div class="st" style="--tc:${sel.color}"><div class="st-bg"><i></i><i></i><i></i></div>
   <header class="st-top"><div class="st-brand"><span class="logo xl"></span><div><h1>27 MANAGER</h1><p>Säsongen 2027 · 11 stall · 22 förare · 24 race</p></div></div>
     ${has?`<button class="st-cont" onclick="loadGame()"><span><small>Sparad karriär</small><b>Fortsätt karriären</b></span>${icon('play')}</button>`:''}</header>
   <div class="st-main"><aside class="st-list"><small class="st-lbl">Välj ditt stall</small>${list.map((t,i)=>{ const [tier,,dc]=teamTier(i+1);
     return `<button class="st-row ${t.id===START_SEL?'on':''}" data-id="${t.id}" style="--rc:${t.color}" onclick="startPick('${t.id}')"><em>${i+1}</em>${teamBadge(t,30)}<span><b>${t.name}</b><small style="color:${dc}">${tier}</small></span><i class="st-bar"><u style="width:${clamp((carOv0(t)-78)/17*100,5,100)}%"></u></i><strong>${carOv0(t).toFixed(0)}</strong></button>`; }).join('')}</aside>
     ${startDetail(sel)}</div></div>`;
};

// ---------------- Säsongsavslutning ----------------
screens.review = function(){
  const R=S.review; if(!R) { TAB='overview'; return screens.overview(); }
  const me=myTeam(), champ=D(R.champD), champT=T(R.champT), dor=driverOrder(), cor=constructorOrder(), myD=me.drivers.map(D);
  const gc={ 'A+':'#b14cff',A:'#36c24a',B:'#9be04a',C:'#ffd400',D:'#ff8a3d',E:'#ff5050',F:'#e10600' }[R.grade];
  const verdict = R.perf>=2?'Styrelsen är lyrisk – du överträffade alla förväntningar.':R.perf>=1?'Styrelsen är mycket nöjd med säsongen.':R.perf===0?'Styrelsen tycker att du levererade ungefär som bilen tillät.':R.perf===-1?'Styrelsen hade hoppats på mer.':'Styrelsen är djupt besviken – förtroendet har fått sig en törn.';
  const AW={'Världsmästare':'trophy','Flest vinster':'medal','Flest pole positions':'timer','Flest pallplatser':'spark','Säsongens förare':'star','Bästa unga förare':'sprout','Otursfågeln':'crash'};
  const AWC={'Världsmästare':'#ffc83d','Flest vinster':'#ffc83d','Flest pole positions':'#b14cff','Flest pallplatser':'#e9a46a','Säsongens förare':'#ffc83d','Bästa unga förare':'#5cf096','Otursfågeln':'#ff6b61'};
  const podium=dor.slice(0,3), cpod=cor.slice(0,3);
  const offer=(t,stay)=>{ const r=carRankOf(t.id), cash=stay?S.money+R.prize:t.cash+15, [tier,diff,dc]=teamTier(r);
    return `<div class="of2 ${stay?'stay':''}" style="--tc:${t.color}"><div class="of2-h">${teamBadge(t,46)}<div><small>${stay?'Ditt nuvarande stall':'Jobberbjudande'}</small><b>${t.name}</b></div><span class="of2-r">#${r}<i>bil</i></span></div>
      <div class="of2-car">${carSVG(t,320,{vy:'34'})}</div>
      <div class="of2-d">${t.drivers.map(D).map(d=>`<div>${helmetSVG(d,40)}<span><b>${d.name.split(' ').slice(-1)}</b><small>${overall(d)} OVR</small></span></div>`).join('')}</div>
      <div class="of2-k"><div><span>Budget</span><b>${M(cash)}</b></div><div><span>Svårighet</span><b style="color:${dc}">${diff}</b></div><div class="w"><span>Styrelsens mål</span><b>${expectTxt(r)}</b></div></div>
      <button class="${stay?'of2-stay':'of2-go'}" onclick="finishSeason('${t.id}')">${stay?`Stanna kvar i ${t.name}`:`Skriv på för ${t.name}`}${icon(stay?'check':'pen')}</button></div>`; };
  const stat=(l,v,s)=>`<div class="rv2-k"><span>${l}</span><b>${v}</b>${s?`<small>${s}</small>`:''}</div>`;
  return `<div class="rv2">
   <section class="rv2-hero" style="--tc:${teamColor(champ.team)}"><div class="rv2-glow"></div>
     <div class="rv2-port">${helmetSVG(champ,260)}<span class="rv2-cup">${icon('trophy','#ffc83d')}</span></div>
     <div class="rv2-txt"><small>Världsmästare ${R.season}</small><h1>${champ.name}</h1>
       <p>${T(champ.team).name} · ${champ.nat}</p>
       <div class="rv2-chips"><span><b>${champ.points}</b>poäng</span><span><b>${champ.wins}</b>vinster</span><span><b>${champ.podiums}</b>pallar</span><span><b>${champ.poles}</b>poles</span></div></div>
     <div class="rv2-ct" style="--tc:${champT.color}"><small>Konstruktörsmästare</small>${teamBadge(champT,64)}<b>${champT.name}</b><em>${champT.points} poäng</em><div class="rv2-ctcar">${carSVG(champT,260,{vy:'34'})}</div></div>
   </section>

   <section class="rv2-me" style="--tc:${me.color}">
     <div class="rv2-grade"><svg viewBox="0 0 120 120"><circle cx="60" cy="60" r="52" stroke="rgba(255,255,255,.08)" stroke-width="8" fill="none"/><circle cx="60" cy="60" r="52" stroke="${gc}" stroke-width="8" fill="none" stroke-linecap="round" stroke-dasharray="${({'A+':1,A:.88,B:.74,C:.6,D:.45,E:.3,F:.16})[R.grade]*327} 327" transform="rotate(-90 60 60)"/></svg><b style="color:${gc}">${R.grade}</b><small>Betyg</small></div>
     <div class="rv2-mt"><small>Din säsong · ${me.name}</small><h2>${verdict}</h2><p>Bilen var rankad <b>#${R.carRank}</b> – ni slutade <b>P${R.pos}</b> bland konstruktörerna.</p>
       <div class="rv2-ks">${stat('Konstruktör','P'+R.pos,me.points+' poäng')}${stat('Vinster',myD.reduce((s,d)=>s+d.wins,0))}${stat('Pallplatser',myD.reduce((s,d)=>s+d.podiums,0))}${stat('Poles',myD.reduce((s,d)=>s+d.poles,0))}${stat('Prispengar race',M(R.income))}${stat('Slutpris',M(R.prize),'betalas ut nu')}</div></div>
   </section>

   <div class="rv2-grid">
     <section class="card"><h2>Dina förare</h2>${myD.map(d=>{ const f=d.results.filter(p=>p&&p<90), best=f.length?Math.min(...f):null, avg=f.length?(f.reduce((a,b)=>a+b,0)/f.length).toFixed(1):'–';
       return `<div class="rv2-d">${helmetSVG(d,72)}<div class="rv2-db"><div class="rv2-dh"><b>${d.name}</b><span>P${dor.indexOf(d)+1} i VM</span></div>
         <div class="rv2-dk"><span><b>${d.points}</b>poäng</span><span><b>${d.wins}</b>vinster</span><span><b>${best?'P'+best:'–'}</b>bästa</span><span><b>${avg}</b>snitt</span></div>
         <div class="rv2-strip">${TRACKS.map((t,i)=>{ const p=d.results[i]; return `<i class="${!p?'n':p===1?'g':p<=3?'p':p<=10?'pt':p>=90?'x':'o'}" title="${t.country}: ${p?(p>=90?'DNF':'P'+p):'–'}">${p?(p>=90?'×':p):''}</i>`; }).join('')}</div></div></div>`; }).join('')}</section>
     <section class="card"><h2>Utmärkelser</h2><div class="rv2-aw">${R.awards.map(a=>{ const d=D(a.d); return `<div class="rv2-a" style="--tc:${teamColor(d.team)}"><span class="rv2-ai">${icon(AW[a.t]||'star',AWC[a.t])}</span>${helmetSVG(d,42)}<div><small>${a.t}</small><b>${d.name}</b><em>${a.v}</em></div></div>`; }).join('')}</div></section>
   </div>

   <section class="card rv2-chart"><h2>Poängutveckling</h2>${pointsChart()}</section>

   <div class="rv2-grid">
     <section class="card"><h2>Förarmästerskapet</h2><div class="rv2-pod">${[1,0,2].map(i=>podium[i]?`<div class="rpd p${i+1}" style="--tc:${teamColor(podium[i].team)}">${helmetSVG(podium[i],i?64:84)}<b>${podium[i].name.split(' ').slice(-1)}</b><em>${podium[i].points} p</em><div class="rps">${i+1}</div></div>`:'').join('')}</div>
       <div class="rv2-tab">${dor.slice(3,10).map((d,i)=>`<div class="${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i+4}</b>${helmetSVG(d,26)}<span>${d.name}</span><em>${d.points}</em></div>`).join('')}</div></section>
     <section class="card"><h2>Konstruktörsmästerskapet</h2><div class="rv2-pod">${[1,0,2].map(i=>cpod[i]?`<div class="rpd p${i+1}" style="--tc:${cpod[i].color}">${teamBadge(cpod[i],i?54:70)}<b>${cpod[i].name}</b><em>${cpod[i].points} p</em><div class="rps">${i+1}</div></div>`:'').join('')}</div>
       <div class="rv2-tab">${cor.slice(3).map((t,i)=>`<div class="${t.id===S.teamId?'me':''}" style="--tc:${t.color}"><b>${i+4}</b>${teamBadge(t,22)}<span>${t.name}</span><em>${t.points}</em></div>`).join('')}</div></section>
   </div>

   <section class="rv2-off"><div class="rv2-oh"><div><small>Silly season</small><h1>Inför ${R.season+1}</h1><p>Ditt rykte i paddocken: <b>${R.rep}/100</b>. ${R.offers.length} stall vill ha dig – stanna och bygg vidare eller ta chansen någon annanstans.</p></div>
     <div class="rv2-rep"><i style="width:${R.rep}%"></i></div></div>
     <div class="rv2-offers">${offer(me,true)}${R.offers.map(id=>offer(T(id),false)).join('')}</div></section>
  </div>`;
};

// ---------------- 2026 års bilar (img/bilar26/<stall>.webp från sidan, <stall>_34.webp snett framifrån; saknas de används img/bilar) ----------------
const CAR_IMG={}, CAR_34={}; const CAR_NOSE_R=[]; let _carT=0; // CAR_NOSE_R: bilder där nosen pekar åt höger
const _carKlar=()=>{ clearTimeout(_carT); _carT=setTimeout(()=>{ if(typeof render==='function'){ try{ render(); }catch(e){} } },60); };
TEAMS.forEach(t=>{ const L=(src,ok,no)=>{ const im=new Image(); im.onload=()=>{ ok(src); _carKlar(); }; im.onerror=()=>no&&no(); im.src=src; };
  L(`img/bilar26/${t.id}.webp`,x=>CAR_IMG[t.id]=x,()=>L(`img/bilar/${t.id}.png`,x=>{ CAR_IMG[t.id]=x; if(!['redbull'].includes(t.id)) CAR_NOSE_R.push(t.id); })); L(`img/bilar26/${t.id}_34.webp`,x=>CAR_34[t.id]=x); });
carSVG = (function(orig){ return function(t,w=260,opts={}){
  if(t && opts.vy==='34' && CAR_34[t.id]) return `<img class="carimg car34" src="${CAR_34[t.id]}" alt="${t.name||''}" style="width:${w}px;height:auto" draggable="false">`;
  if(t && CAR_IMG[t.id]) return `<img class="carimg${CAR_NOSE_R.includes(t.id)?' nr':''}" src="${CAR_IMG[t.id]}" alt="${t.name||''}" style="width:${w}px;height:auto" draggable="false">`;
  return orig(t,w,opts);
}; })(carSVG);
