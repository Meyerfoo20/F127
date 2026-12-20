// ================= F1 27 Manager – HUD 24: kvalvyn (laddas sist, efter quali5.js) =================
// ---------------------------------------------------------------- KVAL: skärm
q5Screen = function(){
  qInit(); const q=S.weekend.quali, s=q.session, tm=myTeam(), tr=track(), f=getFC(), live=!!QLIVE;
  const rows=Object.values(S.drivers).filter(d=>d.team && !q.out.includes(d.id)).sort((a,b)=>qRank(a)-qRank(b));
  const mine=tm.drivers.filter(id=>!q.out.includes(id));
  const idle=rows.map((d,i)=>{ const t=(q.times[d.id]||[])[s-1]; return `<div class="ql ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b class="qp">${i+1}</b><i class="tw-bar"></i>${helmetSVG(d,22)}<span class="qn"><b>${code3(d)}</b><small>${t&&t<900?fmt(t):''}</small></span><span class="qst"><span class="qs gar">GARAGE</span></span><span class="qsec"></span><span class="qsec"></span><span class="qsec"></span><span class="qbest">—</span><span class="qgap"></span></div>`; }).join('');
  return `<div class="h24 h24q rgrid q5" style="--tc:${tm.color}">
   <section class="mapzone q5-map h24-stage"><canvas id="qmap" title="Dra för att vrida kameran · klicka på en bil för att följa den · scrolla för att zooma · dubbelklicka för standardvinkel"></canvas></section>
   <header class="h24-top">
     <div class="h24-gp">${trackSVG(tr.id,30,'#fff')}<div><small>${tr.name} · ${QNAMES[s]} · ${QDUR[s]} min</small><b>${tr.country} Grand Prix</b></div></div>
     <div class="h24-cam" id="h24cam"></div>
     <div class="h24-flagwrap"><span id="qflag"><span class="flag g">${live?'GRÖN':'REDO'}</span></span></div>
     <div class="h24-wx"><span class="wx">${wxIcon(f.q.prob)} ${f.q.temp}° · Bana ${f.q.track}° · Regn ${f.q.prob}%</span></div>
   </header>
   <section class="tower q5-tower">
     <div class="q5-th"><div class="q5-sess">${QNAMES.map((n,i)=>`<span class="${i===s?'on':i<s?'done':''}">${n}</span>`).join('')}</div><div class="q5-clock"><b id="qclock">${q5clk(QDUR[s])}</b></div></div>
     <div class="q5-cut" id="qcutinfo"></div>
     <div class="q5-evo"><small>Banans grepp</small><div><i id="qevo"></i></div></div>
     <div class="qlhead"><span>P</span><span></span><span></span><span>Förare</span><span>Status</span><span>S1</span><span>S2</span><span>S3</span><span>Bästa</span><span>Gap</span></div>
     <div id="qlive" class="qlive">${live?'':idle}</div>
   </section>
   <aside class="h24-right">
     <div class="h24-mini"><canvas id="h24qmini"></canvas><small>BANKARTA</small></div>
     <div class="ov-tr"><div id="q4last"></div></div>
     <div class="logbox q5-log"><h3>${live?'Teamradio':'Tips'}</h3>${live?'<ul id="qradio" class="q4-radio"></ul><h3>Händelser</h3><ul id="qfeed" class="qfeed"></ul>'
       :'<p class="q5-tip">Banan blir snabbare under passet – sent ute ger mest grepp men risk för trafik och röd flagg. Begagnade soft sparar nya set till Q3. Medium i Q1 sparar däck men kostar ~0,7 s.</p>'}</div>
   </aside>
   <div class="h24-dock">
     <div class="side q5-side">${live?`<div class="qme">${tm.drivers.map(id=>`<div class="qm q5-pan qt${(H24.qtab||{})[id]||0}" data-id="${id}" style="--tc:${tm.color}"><div class="qm-h">${helmetSVG(D(id),30)}<b>${D(id).name}</b></div>${h24Tabs(id,(H24.qtab||{})[id]||0,['Live','Inställningar'],'h24QTab')}<div id="qm4_${id}" class="qm4"></div></div>`).join('')}</div>`
       :(mine.length?mine.map(q5PlanCard).join(''):'<p class="sub">Båda dina förare är utslagna.</p>')}</div>
     <div class="h24-mid">
       ${live?`<div class="ov-b"><div class="seg speed" id="q4ctl">${q4CtlHTML()}</div></div>`
         :`<div class="ov-b q5-start"><button class="primary big glow" onclick="qStart()">▶ Kör ${QNAMES[s]} live</button><button onclick="runQuali()">⏭ Simulera direkt</button><button onclick="go('overview')">← HQ</button></div>`}
       <div class="ticker" id="q5tick"><b class="q5-tk">KVALKONTROLL</b><span id="q5tickt">${live?'':'Ställ in planen och starta passet. Du kan ta över bilarna när som helst under passet.'}</span></div>
     </div>
   </div></div>`;
};

function h24QTab(id,t){ (H24.qtab=H24.qtab||{})[id]=t; const el=document.querySelector(`.qm[data-id="${id}"]`); if(!el) return;
  el.classList.remove('qt0','qt1'); el.classList.add('qt'+t); el.querySelectorAll('.h24-tabs button').forEach(b=>b.classList.toggle('on',+b.dataset.t===t)); }

qMapDraw = function(X){
  const cv=document.getElementById('qmap'); if(!cv) return; h24BindDrag(cv);
  const W=cv.clientWidth, H=cv.clientHeight; const cars=[];
  const yel=[0,1,2].map(k=>!!(X&&QLIVE&&QLIVE.sim.events.some(e=>e.type==='yellow'&&e.sector===k&&QLIVE.clock>=e.t&&QLIVE.clock<e.t+0.5)));
  if(X&&QLIVE){ const order=QLIVE.sim.ids.slice().sort((a,b)=>(X.best[a]??1e9)-(X.best[b]??1e9));
    QLIVE.sim.ids.forEach(id=>{ const f=qCarFrac(id,X); if(f==null) return; const d=D(id), fly=X.st[id].s==='fly', mine=d.team===S.teamId;
      cars.push({id, f, col:teamColor(d.team), mine, dim:!fly&&!mine, pos:X.best[id]?order.indexOf(id)+1:null, label:code3(d), tag:fly}); }); }
  const sectors=yel.map((y,k)=>y?'#ffd400':['#e10600','#00b4ff','#ffd400'][k]);
  if(H24.follow && !cars.some(c=>c.id===H24.follow)) H24.fc=null;
  H24.info=id=>{ if(!X||!QLIVE) return ''; const d=D(id), b=X.best[id], st=(X.st[id]||{}).s, order=QLIVE.sim.ids.slice().sort((a,c)=>(X.best[a]??1e9)-(X.best[c]??1e9));
    return `<div class="tp-h">${helmetSVG(d,34)}<div><b>${d.name}</b><small>${T(d.team).name}</small></div><span class="tp-p">${b?'P'+(order.indexOf(id)+1):'–'}</span></div>
      <div class="tp-g"><span><small>Bästa</small><b>${b?fmt(b):'Ingen tid'}</b></span><span><small>Status</small><b>${({garage:'Garage',out:'Utvarv',fly:'Flygande varv',in:'Invarv',crash:'Kraschad'})[st]||'–'}</b></span></div>
      <div class="tp-f">${H24.follow===id?'Klicka för att släppa':'Klicka för att följa'}</div>`; };
  h24CamUI(); { const fc=H24.follow?code3(D(H24.follow)):''; document.querySelectorAll('#qlive .ql').forEach(r=>{ const b=r.querySelector('.qn b'); r.classList.toggle('fol',!!fc&&!!b&&b.textContent===fc); }); }
  h24Scene(cv,{cars, follow:H24.follow, wet:(S.weekend.weather&&S.weekend.weather.rain)||0, tc:myTeam().color, area:h24Area(W,H), red:X&&X.flag==='red', sectors});
  h24Mini(document.getElementById('h24qmini'), cars.map(c=>c.id===H24.follow?{...c,mine:true}:c), {sectors});
};
// kvalscenen ritas även mellan tickarna så kameradrag och puls känns levande
(function h24QLoop(){ requestAnimationFrame(h24QLoop); if(!document.getElementById('qmap')||!document.querySelector('.h24q')) return;
  const t=performance.now(); if(t-(H24._qt||0)<50) return; H24._qt=t; try{ qMapDraw(QLIVE?qState():null); }catch(e){} })();
window.addEventListener('resize',()=>{ H24.cache=null; });
