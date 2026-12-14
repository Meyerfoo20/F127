// ================= F1 27 Manager – Kval 3.0: livekarta, förarpaneler, live-beslut, sammanfattningar =================
const Q_OUT=1.4;   // utvarv i minuter
function qMapPts(){ return trackShape(track().id); }
function qPosOnTrack(frac){ const p=qMapPts(), n=p.length, f=((frac%1)+1)%1, i=Math.floor(f*n), j=(i+1)%n, t=f*n-i; return [p[i][0]+(p[j][0]-p[i][0])*t, p[i][1]+(p[j][1]-p[i][1])*t]; }
// var befinner sig varje bil just nu (0..1 längs banan)?
function qCarFrac(id, X){
  const o=X.st[id]; if(!o) return null; const now=QLIVE.clock, lapMin=track().base/60;
  if(o.s==='fly') return (now-o.t0)/lapMin;
  if(o.s==='out'){ const ev=QLIVE.sim.events.find(e=>e.id===id&&e.type==='out'&&e.t<=now&&e.t>now-Q_OUT-0.01); return ev?0.15+((now-ev.t)/Q_OUT)*0.85:null; }
  if(o.s==='in'){ const ev=[...QLIVE.sim.events].reverse().find(e=>e.id===id&&e.type==='lap'&&e.t<=now); return ev?Math.min(0.97,(now-ev.t)/1.4*0.85):null; }
  return null;
}
function qMapDraw(X){
  const cv=document.getElementById('qmap'); if(!cv) return; const ctx=cv.getContext('2d'), W=cv.width, H=cv.height, pts=qMapPts();
  const pad=26, sc=Math.min(W,H)-pad*2, ox=(W-sc)/2, oy=(H-sc)/2, P=p=>[ox+p[0]*sc, oy+(1-p[1])*sc];
  ctx.clearRect(0,0,W,H);
  ctx.lineJoin='round'; ctx.lineCap='round';
  ctx.beginPath(); pts.forEach((p,i)=>{ const [x,y]=P(p); i?ctx.lineTo(x,y):ctx.moveTo(x,y); }); ctx.closePath();
  ctx.strokeStyle='rgba(255,255,255,.07)'; ctx.lineWidth=18; ctx.stroke();
  ctx.strokeStyle='#2a2a36'; ctx.lineWidth=10; ctx.stroke();
  // sektorfärger (bästa sektor = lila)
  [0,1,2].forEach(s=>{ ctx.beginPath(); const a=Math.floor(pts.length*s/3), b=Math.floor(pts.length*(s+1)/3);
    for(let i=a;i<=b;i++){ const [x,y]=P(pts[i%pts.length]); i===a?ctx.moveTo(x,y):ctx.lineTo(x,y); }
    ctx.strokeStyle=X&&X.flag==='yellow'&&QLIVE.sim.events.some(e=>e.type==='yellow'&&e.sector===s&&QLIVE.clock>=e.t&&QLIVE.clock<e.t+0.5)?'#ffd400':['#3a3a4a','#34344a','#3a3a4a'][s]; ctx.lineWidth=4; ctx.stroke(); });
  const [sx,sy]=P(pts[0]); ctx.fillStyle='#fff'; ctx.fillRect(sx-7,sy-2,14,4);
  if(!X||!QLIVE) return;
  if(X.flag==='red'){ ctx.fillStyle='rgba(225,6,0,.12)'; ctx.fillRect(0,0,W,H); }
  const ids=QLIVE.sim.ids.slice().sort((a,b)=>(D(a).team===S.teamId)-(D(b).team===S.teamId));
  ids.forEach(id=>{ const f=qCarFrac(id,X); if(f==null) return; const d=D(id), mine=d.team===S.teamId, [x,y]=P(qPosOnTrack(f)), fly=X.st[id].s==='fly';
    ctx.beginPath(); ctx.arc(x,y,mine?8:fly?5.5:4.2,0,Math.PI*2); ctx.fillStyle=teamColor(d.team); ctx.globalAlpha=fly?1:.55; ctx.fill(); ctx.globalAlpha=1;
    if(mine||fly){ ctx.lineWidth=mine?2.5:1.2; ctx.strokeStyle=mine?'#fff':'rgba(0,0,0,.6)'; ctx.stroke(); }
    if(mine){ ctx.font='800 11px Titillium Web, Inter, sans-serif'; const t=code3(d); const w=ctx.measureText(t).width+10;
      ctx.fillStyle='rgba(10,10,16,.9)'; ctx.fillRect(x+10,y-9,w,18); ctx.fillStyle='#fff'; ctx.fillText(t,x+15,y+4); }
  });
}

// ---- live-beslut för dina förare ----
function qMyState(id,X){ const o=X.st[id]||{s:'garage'}; return o.s; }
function qSetsLeft(id){ allocInit(); return S.weekend.alloc[id].S; }
function qSendOut(id){
  if(!QLIVE) return; const L=QLIVE, now=L.clock, d=D(id), s=L.sim.session, lapMin=track().base/60;
  const X=qState(); if(X.flag==='red') return toast('Röd flagg – vänta tills banan öppnar.');
  if(qMyState(id,X)!=='garage') return toast(`${d.name.split(' ').pop()} är redan ute.`);
  if(now+Q_OUT>L.sim.dur) return toast('För sent – flaggan går innan utvarvet är klart.');
  const tk=qSetsLeft(id)>0 && (s===2 || qSetsLeft(id)>1) ? 'Sn' : 'Su'; const tyre=qUseSet(id,tk);
  // ta bort framtida planerade körningar för föraren – du tog över
  L.sim.events=L.sim.events.filter(e=>!(e.id===id && e.t>now));
  const plan=S.weekend.qplan[id]||{risk:1}, lap=qLap(d,tyre,+plan.risk,[0,24,46][s]+now+Q_OUT+lapMin);
  const fs=now+Q_OUT, fe=fs+lapMin; if(lap.mistake&&lap.mistake.type==='crash') lap.mistake={type:'off',sector:lap.mistake.sector,loss:0.9};
  L.sim.events.push({t:now+0.01,type:'out',id,tyre},{t:fs,type:'fly',id});
  if(fs<=L.sim.dur) L.sim.events.push({t:fe,type:'lap',id,sec:lap.sec,total:lap.total,tyre,mistake:lap.mistake},{t:fe+1.4,type:'in',id});
  L.sim.events.sort((a,b)=>a.t-b.t); L.manual=(L.manual||[]).concat(`${d.name.split(' ').pop()} skickas ut på ${QTYRE[tyre]?QTYRE[tyre].n.toLowerCase():'soft'}`);
  toast(`${d.name.split(' ').pop()} ut på banan – ${tyre==='Sn'?'nya':'begagnade'} soft`); qDraw();
}
function qBox(id){
  if(!QLIVE) return; const L=QLIVE, now=L.clock, X=qState(), st=qMyState(id,X);
  if(st==='garage') return;
  L.sim.events=L.sim.events.filter(e=>!(e.id===id && e.t>now)); L.sim.events.push({t:now+0.6,type:'in',id}); L.sim.events.sort((a,b)=>a.t-b.t);
  toast(`${D(id).name.split(' ').pop()} avbryter och går in`); qDraw();
}

// ---- utökad uppritning ----
qDraw = (function(orig){ return function(){
  orig(); if(!QLIVE) return; const X=qState(), L=QLIVE, s=L.sim.session; qMapDraw(X);
  const order=L.sim.ids.slice().sort((a,b)=>(X.best[a]??1e9)-(X.best[b]??1e9)), cut=QCUT[s];
  const cutT = s<2 ? (X.best[order[cut-1]] ?? null) : null;
  const ce=document.getElementById('qcutinfo'); if(ce) ce.innerHTML = s<2 ? `<small>Gräns för ${QNAMES[s+1]} (P${cut})</small><b>${cutT?fmt(cutT):'Ingen tid än'}</b>` : `<small>Pole just nu</small><b>${X.best[order[0]]?fmt(X.best[order[0]]):'—'}</b>`;
  myTeam().drivers.forEach(id=>{ const el=document.getElementById('qme_'+id); if(!el) return; const out=!L.sim.ids.includes(id);
    if(out){ if(!el._o){ el._o=1; el.innerHTML=`<div class="qm-st x">Utslagen</div>`; } return; }
    const p=order.indexOf(id)+1, b=X.best[id], st=qMyState(id,X), danger=s<2&&(p>cut||!b), lapMin=track().base/60;
    const stTxt={garage:'I garaget',out:'Utvarv',fly:'Flygande varv',in:'Invarv',crash:'Kraschad'}[st];
    let prog=''; if(st==='fly'){ const o=X.st[id]; const f=Math.min(1,(L.clock-o.t0)/lapMin); prog=`<i class="qm-prog"><b style="width:${f*100}%"></b><u style="left:33.3%"></u><u style="left:66.6%"></u></i>`; }
    const gapC = cutT&&b ? (b-cutT) : null;
    const A=`<div class="qm-row"><div class="qm-pos ${danger?'bad':'ok'}">${b?'P'+p:'–'}</div><div class="qm-i"><b>${b?fmt(b):'Ingen tid'}</b><small>${s<2?(danger?(b?(gapC!=null?`+${gapC.toFixed(3)} till gränsen`:'Utanför gränsen'):'Måste sätta en tid'):(gapC!=null?`${Math.abs(gapC).toFixed(3)} s under gränsen`:'Innanför gränsen just nu')):(p===1?'På pole!':`+${(b-X.best[order[0]]).toFixed(3)} till pole`)}</small></div>
      <div class="qm-badge ${danger?'bad':'ok'}">${danger?'I FARA':'SÄKER'}</div></div>`;
    const B=`<div class="qm-st">${stTxt}${prog}</div>`;
    const C=`<div class="qm-act"><button class="sm ${st==='garage'?'primary':''}" ${st!=='garage'||L.clock+Q_OUT>L.sim.dur||X.flag==='red'?'disabled':''} onclick="qSendOut('${id}')">Skicka ut nu</button><button class="sm" ${st==='garage'?'disabled':''} onclick="qBox('${id}')">Boxa</button><span class="qm-sets">${'<i></i>'.repeat(Math.max(0,qSetsLeft(id)))}<small>nya soft</small></span></div>`;
    if(!el.children.length||el.children.length<3){ el.innerHTML='<div></div><div></div><div></div>'; }
    [A,B,C].forEach((html,i)=>{ const c=el.children[i]; if(c._h!==html){ c._h=html; c.innerHTML=html; } });
  });
}; })(qDraw);

// ---- sammanfattning efter varje pass ----
qApply = (function(orig){ return function(sim){
  const before=S.weekend.quali.out.slice(); orig(sim);
  const q=S.weekend.quali, s=sim.session; if(s>=2) return;
  const outNow=q.out.filter(id=>!before.includes(id)), mine=myTeam().drivers;
  const best=sim.ids.slice().sort((a,b)=>q.times[a][s]-q.times[b][s]);
  setTimeout(()=>(S.weekend&&S.weekend.stage==='quali')&&uiModal({sub:`${QNAMES[s]} AVSLUTAT · ${track().country.toUpperCase()}`,title:`${outNow.length} förare utslagna`,cls:'qsum',
    html:`<div class="qs-top">${helmetSVG(D(best[0]),56)}<div><small>Snabbast i ${QNAMES[s]}</small><b>${D(best[0]).name}</b><em>${fmt(q.times[best[0]][s])}</em></div></div>
      <div class="qs-out">${outNow.map(id=>{ const d=D(id), p=best.indexOf(id)+1; return `<div class="${mine.includes(id)?'me':''}" style="--tc:${teamColor(d.team)}"><b>P${p}</b>${helmetSVG(d,30)}<span>${d.name}</span><em>${q.times[id][s]<900?fmt(q.times[id][s]):'Ingen tid'}</em></div>`; }).join('')}</div>
      <div class="qs-me">${mine.map(id=>{ const p=best.indexOf(id)+1; const ok=!outNow.includes(id)&&!before.includes(id); return `<span class="${ok?'ok':'bad'}">${D(id).name.split(' ').pop()}: ${before.includes(id)?'redan ute':ok?`vidare som P${p}`:`ute som P${p}`}</span>`; }).join('')}</div>`,
    buttons:[{t:`Till ${QNAMES[s+1]}`,cls:'primary'}]}),300);
}; })(qApply);

// ---- skärmen ----
qualiScreen = (function(orig){ return function(){
  qInit(); const q=S.weekend.quali, s=q.session, tm=myTeam();
  if(s>2){ // pole-skärm
    const g=S.weekend.grid, top=g.slice(0,3).map(D), t=id=>q.times[id][2];
    const row=(id,i)=>{ const d=D(id), tt=q.times[id]||[], seg=i<10?2:i<16?1:0; return `<div class="qgx-r ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b>${i+1}</b>${helmetSVG(d,26)}<span>${d.name}</span><small>${T(d.team).short||''}</small><em>${tt[seg]&&tt[seg]<900?fmt(tt[seg]):'Ingen tid'}</em><i>${QNAMES[seg]}</i></div>`; };
    return `<div class="qpole"><section class="qp-hero" style="--tc:${teamColor(top[0].team)}">
       <div class="qp-podium">${[1,0,2].map(i=>`<div class="qpp p${i+1}" style="--tc:${teamColor(top[i].team)}">${helmetSVG(top[i],i?110:150)}<small>${i?'P'+(i+1):'POLE POSITION'}</small><b>${top[i].name}</b><em>${fmt(t(top[i].id))}</em>${i?`<i>+${(t(top[i].id)-t(top[0].id)).toFixed(3)}</i>`:''}</div>`).join('')}</div></section>
       <div class="qpole-g"><section class="card"><h2>Startgrid ${track().country}</h2><div class="qgx">${g.map(row).join('')}</div></section>
       <section class="card qp-side"><h2>Dina förare</h2>${tm.drivers.map(id=>{ const p=g.indexOf(id)+1; const pen=(S.weekend.gridPen||{})[id]; return `<div class="qp-my">${helmetSVG(D(id),64)}<div><b>${D(id).name}</b><small>Kvalade</small><strong>P${p}</strong>${pen?`<em class="qp-pen">${pen>=15?'Startar sist':'+'+pen+' platser'} – komponentstraff</em>`:''}</div></div>`; }).join('')}
         <button class="primary big glow wide" onclick="toRace()">Till racet</button></section></div></div>`;
  }
  let h=orig();
  // lägg in karta + förarpaneler överst i sidopanelen, och gränstid i tabellhuvudet
  const live=!!QLIVE, mine=tm.drivers.filter(id=>!q.out.includes(id));
  const panel=`<div class="qmap-w"><canvas id="qmap" width="360" height="260"></canvas>${live?'':'<span class="qmap-l">Banan väntar…</span>'}</div>
    ${live?`<div class="qme">${tm.drivers.map(id=>`<div class="qm" style="--tc:${tm.color}"><div class="qm-h">${helmetSVG(D(id),36)}<b>${D(id).name}</b></div><div id="qme_${id}"></div></div>`).join('')}</div>`:''}`;
  h=h.replace('<div class="qwx">',panel+'<div class="qwx">');
  if(live) h=h.replace('<div class="quali2">','<div class="quali2 live">');
  h=h.replace('<div class="qevo">','<div class="qcutinfo" id="qcutinfo"></div><div class="qevo">');
  return h;
}; })(qualiScreen);
afterRender = (function(orig){ return function(){ orig(); if(S&&S.weekend&&S.weekend.stage==='quali'&&!QLIVE) qMapDraw(null); }; })(afterRender);
