// ================= F1 27 Manager – Kvalvy i racestil (helskärm, ingen scroll) =================
function q5On(){ return !!(S && S.weekend && S.weekend.stage==='quali' && S.weekend.quali && S.weekend.quali.session<=2 && TAB==='weekend'); }
const q5clk=m=>{ m=Math.max(0,m); return `${String(Math.floor(m)).padStart(2,'0')}:${String(Math.floor((m%1)*60)).padStart(2,'0')}`; };

// däckväljare: alla däcktyper med antal set, och en markering på det som är snabbast just nu
function qDackVal(id,cur,fn,dis){ allocInit(); const a=S.weekend.alloc[id]||{}, u=S.weekend.usedSets[id]||{}, b=qBast(); return `<div class="seg qdk">${Object.entries(QTYRE).map(([k,q])=>{ const c=q.c, beg=k==='Su', n=beg?(u.S||[]).length:(a[c]||0)+(c==='S'?0:(u[c]||[]).length), t=qDackTid(k)-qDackTid(b); return `<button class="${cur===k?'on':''} ${k===b?'bast':''} ${n?'':'slut'}" ${dis?'disabled':''} title="${q.n}: ${n} set${k===b?' · snabbast just nu':` · cirka +${t.toFixed(1).replace('.',',')} s`}" onclick="${fn.replace('#',k)}"><i class="tyre sm ${beg?'beg':''}" style="--cc:${COMPOUNDS[c].c}">${c}</i><small>${beg?'beg ':''}${n}</small></button>`; }).join('')}</div>`; }
const qVaderTips=()=>{ const w=qVatt(), b=qBast(); return b==='Sn'?(w>.05?'Banan är fuktig men slicks är fortfarande snabbast. ':'')+'Banan blir snabbare under passet. Sent ute ger mest grepp men risk för trafik och röd flagg. Begagnade soft sparar nya set till '+QNAMES[2]+'.':`Banan är blöt (${Math.round(w*100)} %). ${QTYRE[b].n} är snabbast. Slicks kostar cirka ${Math.round(qDackTid('Sn')-qDackTid(b))} s per varv och risken att snurra är stor.`; };

function q5PlanCard(id){
  const p=S.weekend.qplan[id], d=D(id), tm=myTeam(), sets=S.weekend.alloc[id].S;
  const seg=(k,opts)=>`<div class="seg">${Object.entries(opts).map(([v,o])=>`<button class="${p[k]==v?'on':''}" onclick="qSet('${id}','${k}',${/^\d+$/.test(v)?v:`'${v}'`})">${o}</button>`).join('')}</div>`;
  return `<div class="q5-card" style="--tc:${tm.color}"><div class="q5-ch">${helmetSVG(d,40)}<div><b>${d.name}</b><small>Nya soft kvar: <span class="pips2">${[0,1,2,3,4,5].map(i=>`<i class="${i<sets?'on':''}"></i>`).join('')}</span></small></div></div>
    <div class="q5-pr"><label>Körningar</label>${seg('runs',{1:'1',2:'2'})}</div>
    ${+p.runs===2?`<div class="q5-pr"><label>Körning 1</label>${qDackVal(id,p.t1,`qSet('${id}','t1','#')`)}</div>`:''}
    <div class="q5-pr"><label>${+p.runs===2?'Körning 2':'Däck'}</label>${qDackVal(id,+p.runs===2?p.t2:p.t1,`qSet('${id}','${+p.runs===2?'t2':'t1'}','#')`)}</div>
    <div class="q5-pr"><label>Sista ut</label>${seg('timing',{early:'Tidigt',normal:'Mitten',late:'Sent'})}</div>
    <div class="q5-pr"><label>Risk</label>${seg('risk',{0:'Säker',1:'Normal',2:'Attack'})}</div></div>`;
}

function q5Screen(){
  qInit(); const q=S.weekend.quali, s=q.session, tm=myTeam(), tr=track(), f=getFC(), live=!!QLIVE;
  const rows=Object.values(S.drivers).filter(d=>d.team && !q.out.includes(d.id)).sort((a,b)=>qRank(a)-qRank(b));
  const mine=tm.drivers.filter(id=>!q.out.includes(id));
  const idle=rows.map((d,i)=>{ const t=(q.times[d.id]||[])[s-1]; return `<div class="ql ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><b class="qp">${i+1}</b><i class="tw-bar"></i>${helmetSVG(d,22)}<span class="qn"><b>${code3(d)}</b><small>${t&&t<900?fmt(t):''}</small></span><span class="qst"><span class="qs gar">GARAGE</span></span><span class="qsec"></span><span class="qsec"></span><span class="qsec"></span><span class="qbest">—</span><span class="qgap"></span></div>`; }).join('');
  return `<div class="rgrid q5" style="--tc:${tm.color}">
   <section class="tower q5-tower">
     <div class="q5-th"><div class="q5-sess">${QNAMES.map((n,i)=>`<span class="${i===s?'on':i<s?'done':''}">${n}</span>`).join('')}</div><div class="q5-clock"><b id="qclock">${q5clk(QDUR[s])}</b><span id="qflag"><span class="flag g">${live?'GRÖN':'REDO'}</span></span></div></div>
     <div class="q5-cut" id="qcutinfo"></div>
     <div class="qlhead"><span>P</span><span></span><span></span><span>Förare</span><span>Status</span><span>S1</span><span>S2</span><span>S3</span><span>Bästa</span><span>Gap</span></div>
     <div id="qlive" class="qlive">${live?'':idle}</div>
   </section>
   <section class="mapzone q5-map">
     <canvas id="qmap"></canvas>
     <div class="ov-tl"><div class="ov-title"><small>${tr.name} · ${QNAMES[s]} · ${QDUR[s]} min</small><b>${tr.country} ${spTitel()}</b></div>
       <div class="ov-flags"><span class="wx">${wxIcon(f.q.prob)} ${f.q.temp}° · Bana ${f.q.track}° · Regn ${f.q.prob}%</span></div><div class="q5-evo"><small>Banans grepp</small><div><i id="qevo"></i></div></div></div>
     <div class="ov-tr"><div id="q4last"></div></div>
     ${live?`<div class="ov-b"><div class="seg speed" id="q4ctl">${q4CtlHTML()}</div></div>`
       :`<div class="ov-b q5-start"><button class="primary big glow" onclick="qStart()">▶ Kör ${QNAMES[s]} live</button><button onclick="runQuali()">⏭ Simulera direkt</button><button onclick="go('overview')">← HQ</button></div>`}
     <div class="ticker" id="q5tick"><b class="q5-tk">Kvalkontroll</b><span id="q5tickt">${live?'':'Ställ in planen till höger och starta passet. Du kan ta över bilarna när som helst under passet.'}</span></div>
   </section>
   <section class="side q5-side">
     ${live?`<div class="qme">${tm.drivers.map(id=>`<div class="qm q5-pan" style="--tc:${tm.color}"><div class="qm-h">${helmetSVG(D(id),30)}<b>${D(id).name}</b></div><div id="qm4_${id}" class="qm4"></div></div>`).join('')}</div>`
       :(mine.length?mine.map(q5PlanCard).join(''):'<p class="sub">Båda dina förare är utslagna.</p>')}
     <div class="logbox q5-log"><h3>${live?'Teamradio':'Tips'}</h3>${live?'<ul id="qradio" class="q4-radio"></ul><h3>Händelser</h3><ul id="qfeed" class="qfeed"></ul>'
       :'<p class="q5-tip">'+qVaderTips()+'</p>'}</div>
   </section></div>`;
}

// kompakt förarpanel (ersätter Kval 4.0-panelen i den nya vyn)
const _q4PanelFull=q4Panel;
q4Panel=function(id,X){
  if(!document.querySelector('.q5')) return _q4PanelFull(id,X);
  const L=QLIVE, r=L.mr[id], s=L.sim.session, now=L.clock, lapMin=q4Lap();
  const order=L.sim.ids.slice().sort((a,b)=>(X.best[a]??1e9)-(X.best[b]??1e9)), cut=QCUT[s], p=order.indexOf(id)+1, b=X.best[id];
  const cutT=s<2?(X.best[order[cut-1]]??null):null, danger=s<2&&(p>cut||!b);
  const A=`<div class="q4-top"><div class="q4-pos ${danger?'bad':'ok'}">${b?'P'+p:'–'}</div><div class="q4-ti"><b>${b?fmt(b):'Ingen tid'}</b><small>${s<2?(danger?(b&&cutT?`+${(b-cutT).toFixed(3)} till gränsen`:'Måste sätta en tid'):(cutT&&b?`${(cutT-b).toFixed(3)} s marginal`:'Innanför gränsen')):(p===1?'På pole!':b?`+${(b-X.best[order[0]]).toFixed(3)} till pole`:'')}</small></div><span class="q4-badge ${danger?'bad':'ok'}">${danger?'I FARA':'SÄKER'}</span></div>`;
  const stTxt={tune:'Setupjustering',gar:'I garaget',out:'Utvarv',cool:'Nedkylning',in:'Invarv',fly:'FLYGANDE VARV'}[r.ph];
  const showSec=r.ph==='fly'?r.sec:(r.lastSec||[]);
  const secs=[0,1,2].map(k=>{ const v=showSec[k], done=r.ph==='fly'?k<Math.floor((now-r.t0)/lapMin*3):v!=null; if(v==null||!done) return `<span class="q4-s ${r.ph==='fly'&&k===r.k?'run':''}">S${k+1}</span>`;
    const c=v<=X.bestSec[k]+1e-6?'sp':v<=r.pbSec[k]+1e-6||r.pbSec[k]>1e8?'sg':'sy'; return `<span class="q4-s ${c}">${v.toFixed(3)}</span>`; }).join('');
  let prog='', extra='';
  if(r.ph==='fly'){ const fr=Math.min(1,(now-r.t0)/lapMin); prog=fr; const kd=Math.min(3,Math.floor(fr*3));
    if(r.bad) extra='<em class="q4-dl r">FÖRSTÖRT</em>';
    else if(kd>0&&kd<3){ const rest=[0,1,2].slice(kd).reduce((a,k)=>a+(r.pbSec[k]<1e8?r.pbSec[k]:X.bestSec[k]<1e8?X.bestSec[k]+0.35:0),0); if(rest>0){ const pr=r.sec.slice(0,kd).reduce((a,c)=>a+c,0)+rest; const pp=Object.entries(X.best).filter(([o,t])=>o!==id&&t<pr).length+1; extra=`<em class="q4-dl ${s<2&&pp>QCUT[s]?'r':'g'}">${fmt(pr)} → P${pp}</em>`; } } }
  else if(r.ph!=='gar'){ const tot=(r.ph==='tune'?0.75:r.tot||1.4); prog=Math.max(0,Math.min(1,1-(r.t1-now)/tot)); }
  const tyreTag=r.tyre&&r.ph!=='gar'?`<i class="tyre sm" style="--cc:${COMPOUNDS[QTYRE[r.tyre]?QTYRE[r.tyre].c:'S'].c}">${QTYRE[r.tyre]?QTYRE[r.tyre].c:'S'}</i>`:'';
  const batC=r.bat>50?'#36c24a':r.bat>20?'#ffd400':'#e10600';
  const B=`<div class="q4-live ${r.ph}"><div class="q4-st">${tyreTag}<b>${stTxt}</b>${r.push?`<small class="q4-age">${r.push+1}:a varv</small>`:''}${extra}</div>
    <i class="q4-prog ${r.ph==='fly'?'':'sl'}"><b style="width:${(prog||0)*100}%"></b>${r.ph==='fly'?'<u style="left:33.3%"></u><u style="left:66.6%"></u>':''}</i>
    <div class="q5-sr"><div class="q4-secs">${secs}</div><span class="q5-bat" title="Batteri ${Math.round(r.bat)}%"><i><b style="height:${r.bat}%;background:${batC}"></b></i>${Math.round(r.bat)}%</span></div></div>`;
  const T=r.trf?`<div class="q4-trf"><b>⚠ Trafik i sektor ${r.trf.k+1}</b><div><button class="sm" onclick="q4Traffic('${id}','abort')">Avbryt varvet</button><button class="sm primary" onclick="q4Traffic('${id}','through')">Kör igenom</button></div></div>`:'';
  const seg=(k,opts,cur,dis)=>`<div class="seg">${opts.map(([v,t])=>`<button class="${cur===v?'on':''}" ${dis?'disabled':''} onclick="q4Set('${id}','${k}',${typeof v==='string'?`'${v}'`:v})">${t}</button>`).join('')}</div>`;
  const sel=(k,opts,cur,dis,lab)=>`<label class="q5-sel"><small>${lab}</small><select ${dis?'disabled':''} onchange="q4Set('${id}','${k}',${typeof opts[0][0]==='boolean'?'this.value===\'true\'':'this.value'})">${opts.map(([v,t])=>`<option value="${v}" ${cur===v?'selected':''}>${t}</option>`).join('')}</select></label>`;
  const usedS=(S.weekend.usedSets[id]||{S:[]}).S.length, gar=r.ph!=='gar';
  const red=q4Red(now), od=qUtT(r.outMode), canOut=r.ph==='gar'&&now+od<=L.sim.dur&&!red;
  const C=`<div class="q4-ctl q5-ctl">
    <div class="q5-dk"><label>Däck</label>${qDackVal(id,r.next,`q4Set('${id}','next','#')`,gar)}</div>
    <div class="q5-r2"><div><label>Förare</label>${seg('mode',[[0,'Säker'],[1,'Normal'],[2,'Attack']],r.mode)}</div><div><label>ERS</label>${seg('ers',[[0,'Ladda'],[1,'Normal'],[2,'Full']],r.ers)}</div></div>
    <div class="q5-r3 r4"><div class="q5-sel"><small>Efter varvet</small>${seg('after',[['box','Boxa'],['again','+1 varv']],r.after)}</div>${sel('outMode',[['charge','Ladda batteri'],['normal','Normalt'],['push','Snabbt']],r.outMode,gar,'Utvarv')}${sel('release',[['now','Direkt'],['gap','Vänta på lucka']],r.release,gar,'Depåsläpp')}${sel('slip',[[false,'Fri bana'],[true,'Sök släpvind']],r.slip,false,'Släpvind')}</div>
    <div class="q5-btn"><button class="sm ${canOut?'primary':''}" ${canOut?'':'disabled'} onclick="qSendOut('${id}')">Skicka ut</button><button class="sm" ${r.ph==='fly'?'':'disabled'} onclick="q4Abandon('${id}')">Avbryt</button><button class="sm" ${['out','fly','cool'].includes(r.ph)?'':'disabled'} onclick="qBox('${id}')">Boxa</button><button class="sm" title="Finjustera setup (${2-r.tunes} kvar)" ${r.ph==='gar'&&r.tunes<2?'':'disabled'} onclick="q4Tune('${id}')">🔧 ${2-r.tunes}</button></div>
    ${r.auto.length?`<div class="q4-auto">Plan: ut vid <b>${q5clk(L.sim.dur-r.auto[0].t)}</b> på ${QTYRE[r.auto[0].tyre].n.toLowerCase()}<button class="lnk" onclick="q4DropAuto('${id}')">Stryk</button></div>`:''}</div>`;
  return [A,B,T,C];
};

// ticker: senaste radiomeddelandet
qDraw = (function(orig){ return function(){ orig(); const el=document.getElementById('q5tickt'); if(el&&QLIVE){ const m=(QLIVE.radio||[])[0]; const h=m?`<b>${q5clk(QLIVE.sim.dur-m.t)}</b> ${m.id?code3(D(m.id))+' – ':''}${m.txt}`:''; if(el._h!==h){ el._h=h; el.innerHTML=h; } } }; })(qDraw);

weekendScreen = (function(orig){ return function(){ if(q5On()) return q5Screen(); return orig(); }; })(weekendScreen);
afterRender = (function(orig){ return function(){
  const on=q5On(); if(on) document.body.classList.add('racemode');
  orig();
  if(on){ document.body.classList.add('racemode'); const cv=document.getElementById('qmap'), p=cv&&cv.parentElement; if(cv&&p){ const w=p.clientWidth, h=p.clientHeight-40; if(cv.width!==w||cv.height!==h){ cv.width=w; cv.height=h; } if(QLIVE) qDraw(); else qMapDraw(null); } }
}; })(afterRender);
window.addEventListener('resize',()=>{ if(q5On()) afterRender(); });
