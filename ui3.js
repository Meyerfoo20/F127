// ================= F1 27 Manager – UI 3: race- och kvalvy i F1 Manager-stil =================
// Toppfält (varv, flagga, väder, tempo) · tidstorn till vänster · stor karta · förar-HUD längst ner · radio/racekontroll till höger.

raceScreen = (function(orig){ return function(){
  const h=orig(); if(!RACE) return h;
  const tr=track(), tm=myTeam();
  const chips=(h.match(/<div class="pz"[\s\S]*?<\/div>/)||[''])[0];
  return `<div class="rgrid r3" style="--tc:${tm.color}">
   <section class="tower r3-tower">
     <div class="r3-th">${trackSVG(tr.id,30,'#fff')}<div><small>${tr.name}</small><b>${tr.country} GP</b></div></div>
     <div class="tw-tabs"><button class="${GAPMODE==='int'?'on':''}" onclick="GAPMODE='int';this.classList.add('on');this.nextElementSibling.classList.remove('on');drawRace()">Intervall</button><button class="${GAPMODE==='lead'?'on':''}" onclick="GAPMODE='lead';this.classList.add('on');this.previousElementSibling.classList.remove('on');drawRace()">Till ledaren</button></div>
     <div id="lbt" class="tw-rows"></div>
   </section>
   <section class="r3-center">
     <header class="r3-top">
       <div class="r3-lap"><small>Varv</small><b id="lapno"></b><div class="lapprog"><i id="lapbar"></i></div></div>
       <div class="r3-state"><span id="flag"></span><span id="wx" class="wx"></span></div>
       <div class="r3-spd"><div class="seg speed">${SPEEDS.map(([n,ms])=>`<button class="${RACE_MS===ms?'on':''}" onclick="raceSpeed(${ms})">${n}</button>`).join('')}<button onclick="simToEnd()" title="Simulera till mål">⏭</button></div>${chips}</div>
     </header>
     <div class="mapzone r3-map"><canvas id="map"></canvas><div class="ov-tl"></div><div class="ov-tr"><div id="ovfast"></div><div id="ovbattle"></div></div><div class="ticker" id="ticker"></div></div>
     <div id="ctrl" class="r3-hud"></div>
   </section>
   <section class="side r3-side"><div class="logbox"><h3>Racekontroll</h3><ul id="log"></ul></div></section>
  </div><div id="podium"></div>`;
}; })(raceScreen);

// fyra däck: slitage per hjul (framdäcken slits mer på banor med många snabba kurvor)
function r3Tyres(c){
  const tr=track(), fb=(tr.tyre||1)>1?4:1, w=c.wear;
  const v=[w+fb+2, w+fb+4, w-1, w+1].map(x=>Math.max(0,Math.min(100,x)));
  const col=x=>x>75?'#e10600':x>55?'#ff9f1a':x>35?'#ffd400':'#36c24a';
  const cc=COMPOUNDS[c.tyre].c;
  return `<div class="r3-car" title="Däckslitage per hjul"><svg viewBox="0 0 60 92" width="46" height="70">
    <rect x="22" y="8" width="16" height="76" rx="7" fill="rgba(255,255,255,.08)" stroke="rgba(255,255,255,.25)"/>
    ${[[4,14,v[0]],[44,14,v[1]],[4,58,v[2]],[44,58,v[3]]].map(([x,y,p])=>`<rect x="${x}" y="${y}" width="12" height="22" rx="3" fill="${col(p)}" opacity="${0.35+0.65*(1-p/100)}" stroke="${cc}" stroke-width="1.5"/>`).join('')}
  </svg><div class="r3-tw">${v.map(x=>`<span style="color:${col(x)}">${Math.round(100-x)}</span>`).join('')}</div></div>`;
}
drawRace = (function(orig){ return function(){
  orig(); if(!RACE || RACE.done || !document.querySelector('.r3')) return;
  const ids=myTeam().drivers;
  document.querySelectorAll('#ctrl .pw').forEach((el,i)=>{ const c=RACE.cars.find(x=>x.id===ids[i]); if(!c||c.out) return;
    const h=el.querySelector('.pw-h'); if(!h) return; let t=h.querySelector('.r3-tyw'); if(!t){ t=document.createElement('div'); t.className='r3-tyw'; h.appendChild(t); }
    const html=r3Tyres(c); if(t._h!==html){ t._h=html; t.innerHTML=html; } });
}; })(drawRace);

// kvalvyn: förarpaneler längst ner (som racet), radio och händelser till höger
q5Screen = (function(orig){ return function(){
  let h=orig();
  const m=h.match(/<section class="side q5-side">([\s\S]*?)<div class="logbox q5-log">([\s\S]*)<\/section><\/div>$/);
  if(!m) return h;
  const panels=m[1], log='<div class="logbox q5-log">'+m[2];
  h=h.replace(m[0], `<section class="side q5-side r3-side">${log}</section></div>`);
  h=h.replace('<div class="ticker" id="q5tick">', `</section-split>`);
  // flytta kartan + paneler till mittkolumnen
  h=h.replace(/<section class="mapzone q5-map">([\s\S]*?)<\/section-split>([\s\S]*?)<\/section>/, (all,map,tick)=>`<section class="r3-center q5-center"><div class="mapzone q5-map">${map}<div class="ticker" id="q5tick">${tick}</div><div class="r3-hud q5-hud">${panels}</div></section>`);
  return h.replace('class="rgrid q5"','class="rgrid q5 r3"');
}; })(q5Screen);
