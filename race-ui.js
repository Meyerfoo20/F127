// ================= F1 27 Manager – Race-UI i helskärm (utan scroll) =================
let GAPMODE = 'int';

weekendScreen = (function(orig){ return function(){
  if(S.weekend && S.weekend.stage==='race' && RACE) return raceScreen();
  return orig();
}; })(weekendScreen);

raceScreen = (function(orig){ return function(){
  if(!RACE) return orig();
  const tr=track(), tm=myTeam();
  return `<div class="rgrid" style="--tc:${tm.color}">
   <section class="tower">
     <div class="tw-head"><div class="tw-lap"><small>VARV</small><b id="lapno"></b></div><div class="tw-gp">${trackSVG(tr.id,34,'#fff')}<span>${tr.country}</span></div></div>
     <div class="lapprog"><i id="lapbar"></i></div>
     <div class="tw-tabs"><button class="${GAPMODE==='int'?'on':''}" onclick="GAPMODE='int';this.classList.add('on');this.nextElementSibling.classList.remove('on');drawRace()">Intervall</button><button class="${GAPMODE==='lead'?'on':''}" onclick="GAPMODE='lead';this.classList.add('on');this.previousElementSibling.classList.remove('on');drawRace()">Till ledaren</button></div>
     <div id="lbt" class="tw-rows"></div>
   </section>
   <section class="mapzone">
     <canvas id="map"></canvas>
     <div class="ov-tl"><div class="ov-title"><small>${tr.name} · Omkörning: ${ovtTxt(tr.ovt)}</small><b>${tr.country} Grand Prix</b></div><div class="ov-flags"><span id="flag"></span><span id="wx" class="wx"></span></div></div>
     <div class="ov-tr"><div id="ovfast"></div><div id="ovbattle"></div></div>
     <div class="ov-b"><div class="seg speed">${SPEEDS.map(([n,ms])=>`<button class="${RACE_MS===ms?'on':''}" onclick="raceSpeed(${ms})">${n}</button>`).join('')}<button onclick="simToEnd()" title="Simulera till mål">⏭</button></div></div>
     <div class="ticker" id="ticker"></div>
   </section>
   <section class="side"><div id="ctrl"></div><div class="logbox"><h3>Racekontroll</h3><ul id="log"></ul></div></section>
  </div><div id="podium"></div>`;
}; })(raceScreen);

drawRace = function(){
  if(!RACE || !$('#lbt')) return;
  const tr=track(); const w=S.weekend.weather.rain;
  $('#lapno').textContent=`${Math.min(RACE.lap,RACE.laps)}/${RACE.laps}`;
  $('#flag').innerHTML=RACE.sc?'<span class="flag y">🚨 SAFETY CAR</span>':RACE.vsc?'<span class="flag y">VIRTUELL SC</span>':RACE.done?'<span class="flag c">🏁 MÅLGÅNG</span>':'<span class="flag g">GRÖN FLAGG</span>';
  $('#wx').innerHTML=`${weatherTxt(w)} · ${Math.round(w*100)}%`+(S.weekend.weather.trend>0.008?' <b class="up-w">↑ regn</b>':S.weekend.weather.trend<-0.008?' <b class="dn-w">↓ torkar</b>':'');
  const ord=[...RACE.cars].sort((a,b)=>(a.out?1:0)-(b.out?1:0)||a.t-b.t); const lead=ord[0];
  RACE.prevPos=RACE.prevPos||{}; const changed={};
  ord.forEach((c,i)=>{ const p=RACE.prevPos[c.id]; if(p!=null && p!==i && RACE.lastDrawLap!==RACE.lap) changed[c.id]=p>i?'gain':'loss'; });
  if(RACE.lastDrawLap!==RACE.lap){ ord.forEach((c,i)=>RACE.prevPos[c.id]=i); RACE.lastDrawLap=RACE.lap; }
  $('#lbt').innerHTML=ord.map((c,i)=>{ const d=D(c.id); const gap=c.t-lead.t; const int=i?c.t-ord[i-1].t:0; const mine=d.team===S.teamId;
    let g; if(c.out) g='<span class="out">DNF</span>'; else if(i===0) g='<span class="lead">LEDARE</span>';
    else { const v=GAPMODE==='int'?int:gap; g = gap>tr.base?`+${Math.floor(gap/tr.base)} V`:(GAPMODE==='int'&&int<1?`<b class="drs">+${v.toFixed(1)}</b>`:'+'+v.toFixed(1)); }
    const mv=c.gridPos-i;
    return `<div class="tw-row ${mine?'me':''} ${c.out?'dim':''} ${changed[c.id]||''}" style="--tc:${teamColor(d.team)}">
      <span class="tw-pos ${i<3&&!c.out?'p'+(i+1):''}">${i+1}</span><i class="tw-bar"></i>${helmetSVG(d,24)}
      <span class="tw-name"><b>${code3(d)}</b>${RACE.fastest.id===c.id?'<em class="fl">⏱</em>':''}${c.pitNext?'<em class="pitn">PIT</em>':''}${c.penT>0&&!c.out?`<em class="penb" title="Straff – avtjänas vid nästa depåstopp eller läggs på sluttiden">+${c.penT}s</em>`:''}</span>
      <span class="tw-mv ${mv>0?'up':mv<0?'down':''}">${mv>0?'▲'+mv:mv<0?'▼'+(-mv):''}</span>
      <span class="tw-gap">${g}</span>
      <i class="tyre sm" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i>
      <span class="tw-wear"><i style="height:${clamp(100-c.wear,0,100)}%;background:${c.wear>75?'#e10600':c.wear>50?'#ffd400':'#36c24a'}"></i></span></div>`; }).join('');
  // overlays
  const fl=RACE.fastest.id?D(RACE.fastest.id):null;
  $('#ovfast').innerHTML = fl?`<div class="ovcard" style="--tc:${teamColor(fl.team)}"><small>⏱ Snabbaste varv</small><div>${helmetSVG(fl,30)}<b>${fl.name}</b><span>${fmt(RACE.fastest.t)}</span></div></div>`:'';
  const battles=[]; for(let i=1;i<ord.length;i++){ const a=ord[i-1],b=ord[i]; if(!a.out&&!b.out&&b.t-a.t<0.6) battles.push([i,a,b]); }
  const bt=battles.find(([i,a,b])=>D(a.id).team===S.teamId||D(b.id).team===S.teamId)||battles[0];
  $('#ovbattle').innerHTML = bt&&!RACE.done&&!RACE.sc?`<div class="ovcard battle"><small>⚔️ Kamp om P${bt[0]}</small><div>${helmetSVG(D(bt[1].id),30)}<b>${code3(D(bt[1].id))}</b><span class="vs">${(bt[2].t-bt[1].t).toFixed(2)}s</span><b>${code3(D(bt[2].id))}</b>${helmetSVG(D(bt[2].id),30)}</div></div>`:'';
  $('#ticker').innerHTML = RACE.log[0]?`<span class="tk-l">RACEKONTROLL</span>${RACE.log[0].replace(/<\/?li>/g,'')}`:'';
  $('#log').innerHTML=RACE.log.slice(0,30).join('');
  // pitväggen
  if(RACE.done){ $('#ctrl').innerHTML=`<div class="res"><h3>🏁 Resultat</h3>${myTeam().drivers.map(id=>`<div class="rescard" style="--tc:${teamColor(D(id).team)}">${helmetSVG(D(id),64)}<div><b>${D(id).name}</b><span class="bigpos">${RACE.result.indexOf(id)<RACE.finishers?'P'+(RACE.result.indexOf(id)+1):'DNF'}</span><small>+${RACE.pts[id]||0} poäng</small></div></div>`).join('')}<button class="primary big glow" onclick="closeWeekend()">Fortsätt ▶</button></div>`; showPodium(); return; }
  $('#ctrl').innerHTML=myTeam().drivers.map(id=>{const c=RACE.cars.find(x=>x.id===id);const d=D(id);const pos=ord.indexOf(c)+1;
   if(c.out) return `<div class="pw out" style="--tc:${teamColor(d.team)}"><div class="pw-h">${helmetSVG(d,54)}<div><b>${d.name}</b><small>Utgått – ${c.out}</small></div></div></div>`;
   const ahead=ord[pos-2], behind=ord[pos]; const wl=Math.round(100-c.wear);
   return `<div class="pw" style="--tc:${teamColor(d.team)}">
    <div class="pw-h">${helmetSVG(d,58)}<div class="pw-id"><span class="bigpos">P${pos}</span><b>${d.name.split(' ').slice(-1)}</b>
      <small>${ahead?'▲ '+code3(D(ahead.id))+' <b>'+(c.t-ahead.t).toFixed(1)+'</b>':'Leder racet'}${behind&&!behind.out?' · ▼ '+code3(D(behind.id))+' <b>'+(behind.t-c.t).toFixed(1)+'</b>':''}</small></div>
      <div class="pw-tyre"><i class="tyre lg" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i><small>${c.age} v</small></div></div>
    <div class="pw-wear"><div class="wear lg"><i style="width:${wl}%;background:${c.wear>75?'#e10600':c.wear>50?'#ffd400':'#36c24a'}"></i></div><b>${wl}%</b><small>${c.last?fmt(c.last):''}</small></div>
    <div class="seg full">${['🔥 Attack','Normal','🛡 Spara'].map((n,i)=>`<button class="${c.mode===i?'on':''}" onclick="setMode('${id}',${i})">${n}</button>`).join('')}</div>
    <div class="seg full pitrow"><span>BOX</span>${Object.keys(COMPOUNDS).map(k=>`<button class="${c.pitNext===k?'on':''}" title="${COMPOUNDS[k].n}" onclick="pitOrder('${id}','${k}')"><i class="tyre" style="--cc:${COMPOUNDS[k].c}">${k}</i></button>`).join('')}</div>
    <label class="auto"><input type="checkbox" ${autoPlayer[id]?'checked':''} onchange="autoPlayer['${id}']=this.checked"> Strategen sköter stoppen</label></div>`}).join('')
   + `<button class="sm order" onclick="teamOrder()">📻 Stallorder: byt plats</button>`;
};

afterRender = (function(orig){ return function(){
  const race = !!(RACE && TAB==='weekend' && S && S.weekend && S.weekend.stage==='race');
  document.body.classList.toggle('racemode', race);
  orig();
}; })(afterRender);

// strider på kartan
drawMap = (function(orig){ return function(cv){
  orig(cv);
}; })(drawMap);
