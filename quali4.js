// ================= F1 27 Manager – Kval 4.0: dina bilar körs live sektor för sektor =================
// Dina förare tas bort ur den förberäknade simuleringen och styrs i realtid:
// förarläge under varvet, släpvind, trafik med beslut, track limits, flera varv per set, avbryt/boxa, teamradio.
const Q4_SPEEDS=[1,3,5,10,15];   // 1× = verklig tid
const Q4_MODE=['Säker','Normal','Attack'];

function q4Mine(){ return myTeam().drivers.filter(id=>QLIVE && QLIVE.sim.ids.includes(id)); }
function q4Lap(){ return qLapMin(); }
// hur stor del av varvet är kvar till linjen, och hur lång tid det tar att köra in eller kyla däcken
function q4Kvar(id){ const r=QLIVE.mr[id], n=QLIVE.clock; let k=1; if(r.ph==='fly') k=1-((n-r.t0)/q4Lap())%1; else if((r.ph==='out'||r.ph==='cool')&&r.tot) k=clamp((r.t1-n)/r.tot,0,1); return k; }
function q4InT(id){ let k=q4Kvar(id); if(k<.08) k+=1; return k*q4Lap()*1.15+.15; }
function q4KylT(id){ let k=q4Kvar(id); if(k<.2) k+=1; return k*q4Lap()*1.3; }
function q4Radio(id,txt,kind=''){ if(!QLIVE) return; const L=QLIVE; L.radio=L.radio||[]; L.radio.unshift({t:L.clock,id,txt,kind}); L.radio=L.radio.slice(0,14); }
function q4Push(ev){ QLIVE.sim.events.push(ev); QLIVE.sim.events.sort((a,b)=>a.t-b.t); }
function q4Red(now){ return QLIVE.sim.events.some(e=>e.type==='red' && now>=e.t && now<e.t+2.5); }
function q4Yellow(now,k){ return QLIVE.sim.events.some(e=>e.type==='yellow' && e.sector===k && now>=e.t && now<e.t+0.5); }

// ---------- start: förbered dina förare ----------
qStart = function(){
  const q=S.weekend.quali; if(q.session>2) return; qStop(); qInit(); allocInit();
  const mineAll=myTeam().drivers.filter(id=>!q.out.includes(id));
  const snap=JSON.stringify({a:mineAll.map(id=>S.weekend.alloc[id]),u:mineAll.map(id=>S.weekend.usedSets[id])});
  const sim=qSimulate(q.session);
  const sv=JSON.parse(snap); mineAll.forEach((id,i)=>{ S.weekend.alloc[id]=sv.a[i]; S.weekend.usedSets[id]=sv.u[i]; });   // planens däck dras först när bilen faktiskt kör ut
  sim.events=sim.events.filter(e=>!mineAll.includes(e.id));
  QLIVE={sim, clock:0, speed:1, feed:[], radio:[], mr:{}, paused:false};
  const s=q.session, dur=QDUR[s];
  mineAll.forEach((id,nr)=>{ const p=S.weekend.qplan[id], last=Math.max(2, dur-QTIMING[p.timing].off);
    const auto=[], kor=qUtT()+q4Lap()+qInT()+.4; let l2=Math.min(last,dur-qUtT()-.15); if(+p.runs===2){ l2=Math.min(Math.max(l2,kor+.5),dur-qUtT()-.1); auto.push({t:Math.max(.5,l2-kor),tyre:p.t1}); } auto.push({t:l2,tyre:+p.runs===2?p.t2:p.t1}); if(nr) auto.forEach(a=>{ a.t=Math.max(.2,a.t+(a.t+.35<dur-qUtT()-.05&&a.t<dur-qUtT()-.5?.35:-.35)); });   // bilarna delar box: den andra kör ut 20 s senare
    QLIVE.mr[id]={ph:'gar', mode:+p.risk, after:'box', slip:false, ers:1, outMode:'normal', release:'now', bat:60, tune:0, tunes:0, next:auto[0].tyre, auto, sec:[], k:-1, tyre:null, push:0, best:null, pbSec:[1e9,1e9,1e9], laps:0};
  });
  q4Radio(null,`${QNAMES[s]} börjar – ${dur} minuter. ${mineAll.length?'Planen är laddad, men du kan ta över när som helst.':''}`);
  render(); qTick(); QTIMER=setInterval(qTick,100);
};
qSpeed = function(s){ if(!QLIVE) return; QLIVE.speed=s; QLIVE.paused=false; q4Ctl(); };
function qPause(){ if(!QLIVE) return; QLIVE.paused=!QLIVE.paused; q4Ctl(); }
function q4Ctl(){ const el=document.getElementById('q4ctl'); if(el) el.innerHTML=q4CtlHTML(); }
function q4CtlHTML(){ const L=QLIVE; return `<button class="${L.paused?'on':''}" onclick="qPause()">${L.paused?'▶':'⏸'}</button>${Q4_SPEEDS.map(s=>`<button class="${!L.paused&&L.speed===s?'on':''}" onclick="qSpeed(${s})">${s}×</button>`).join('')}<button onclick="qSkip()">⏭ Till slut</button>`; }
qSkip = function(){ if(!QLIVE) return; QLIVE.skip=true; QLIVE.paused=false; };

// ---------- klockan ----------
function q4End(){ const L=QLIVE; let e=L.sim.dur+2; Object.values(L.mr).forEach(r=>{ if(r.ph==='fly'||r.ph==='cool'||r.ph==='out') e=Math.max(e,(r.t0||L.clock)+q4Lap()+0.4, (r.t1||0)+q4Lap()+0.4); }); return e; }
function q4Step(dt){ const L=QLIVE; L.clock+=dt; Object.keys(L.mr).forEach(id=>q4Driver(id)); }
qTick = function(){
  if(!QLIVE) return qStop(); const L=QLIVE;
  if(L.skip){ let n=0; while(L.clock<q4End() && n++<5000){ Object.values(L.mr).forEach(r=>{ if(r.trf) r.trfAns='through'; }); q4Step(0.02); } }
  else if(!L.paused) q4Step((0.1/60)*L.speed);       // 1× = verklig tid (Q1 = 18 min), 15× ≈ 72 s
  qDraw();
  if(L.clock>=q4End()){ qStop(); const sim=L.sim, nn=QNAMES[sim.session]; QLIVE=null; qApply(sim); render(); toast(`${nn} klart!`); }
};

// ---------- en av dina förare, ett tick ----------
function q4Driver(id){
  const L=QLIVE, r=L.mr[id], now=L.clock, dur=L.sim.dur, lapMin=q4Lap(), d=D(id);
  // röd flagg: alla in
  if(q4Red(now) && ['out','fly','cool'].includes(r.ph)){ const ti=r.ph==='out'&&r.lane>now?.2:q4InT(id); r.ph='in'; r.tot=ti; r.t1=now+ti; r.trf=null; q4Push({t:now+0.0004,type:'out',id,tyre:r.tyre,hem:1},{t:now+ti,type:'in',id}); q4Radio(id,'Röd flagg! Varvet är förlorat, kom in.','bad'); return; }
  if(r.ph==='gar'){
    if(r.auto.length && now>=r.auto[0].t){
      if(q4Red(now)) { r.auto[0].t=now+0.4; return; }
      const a=r.auto.shift(); if(now+qUtT(r.outMode)>dur){ q4Radio(id,'Vi hann inte ut till den planerade körningen.','bad'); return; }
      q4Launch(id,a.tyre,true);
    }
    return;
  }
  if(r.ph==='out' || r.ph==='cool'){ if(now>=r.t1){ if(r.t1>dur+0.001){ const ti=qInT(); r.ph='in'; r.tot=ti; r.t1=now+ti; q4Push({t:now+0.0004,type:'out',id,tyre:r.tyre,hem:1},{t:now+ti,type:'in',id}); q4Radio(id,'Flaggan gick innan vi kom över linjen. Kom in.','bad'); return; } q4Fly(id); } return; }
  if(r.ph==='in'){ if(now>=r.t1){ r.ph='gar'; r.next=r.auto.length?r.auto[0].tyre:r.next; } return; }
  if(r.ph==='tune'){ if(now>=r.t1){ r.ph='gar'; const g=rnd(-0.03,0.1); r.tune+=g; q4Radio(id,g>0.05?`Setupändringen sitter perfekt – föraren är nöjd (≈ −${g.toFixed(2)} s).`:g>0?`Liten förbättring av balansen (≈ −${g.toFixed(2)} s).`:`Ändringen hjälpte inte – bilen känns sämre (+${(-g).toFixed(2)} s).`,g>0?'good':'bad'); } return; }
  if(r.ph==='fly'){
    const k=Math.min(2,Math.floor((now-r.t0)/lapMin*3));
    // trafikbeslut som inte besvarats: kör igenom när sektorn tar slut
    if(r.trf && (k>r.trf.k || r.trfAns)){ const a=r.trfAns||'through'; const tk=r.trf.k; r.trf=null; r.trfAns=null;
      if(a==='abort'){ q4Abort(id,'Varvet avbryts – vi kyler däcken och försöker igen.'); return; }
      const loss=a==='through'?rnd(0.25,0.5):rnd(0.35,0.6); r.sec[tk]+=loss; q4Radio(id,`Trafiken kostade ${loss.toFixed(2)} s i sektor ${tk+1}.`,'warn'); }
    while(r.k<k){ r.k++; q4Sector(id,r.k); if(r.ph!=='fly') return; }
    if(now>=r.t0+lapMin) q4Finish(id);
  }
}
function q4Launch(id,key,auto){
  const L=QLIVE, r=L.mr[id], now=L.clock, d=D(id);
  const outCars=Object.values(qState().st).filter(o=>o.s==='out').length;
  const tyre=qUseSet(id,key); r.tyre=tyre; r.push=0; r.ph='out'; r.sec=[]; r.k=-1; r.clean=false;
  const od=qUtT(r.outMode); let wait=0;
  if(r.release==='gap' && outCars>=3){ wait=rnd(0.15,0.35); r.clean=true; q4Radio(id,`Vi väntar i depåutfarten på en lucka (${Math.round(wait*60)} s).`); }
  r.t1=now+wait+od; r.tot=od; r.lane=now+wait+.35; r.bat=Math.min(100,{charge:100,normal:80,push:55}[r.outMode]); r.tyreTemp={charge:0.08,normal:0,push:-0.05}[r.outMode];
  q4Push({t:now+wait+0.001,type:'out',id,tyre});
  q4Radio(id,`${auto?'Enligt plan: ':''}ut på ${QTYRE[tyre]?QTYRE[tyre].n.toLowerCase():tyre}. ${outCars>=6?`Tät trafik – ${outCars} bilar på utvarv.`:outCars>=3?`${outCars} bilar ute, håll luckan.`:'Fri bana framför.'}`);
}
function q4Fly(id){ const L=QLIVE, r=L.mr[id]; r.batWarn=0; r.ph='fly'; r.t0=L.clock; r.k=-1; r.sec=[]; r.bad=null; q4Push({t:L.clock+0.0005,type:'fly',id}); }
function q4Sector(id,k){
  const L=QLIVE, r=L.mr[id], d=D(id), s=L.sim.session, tr=track();
  const lap=qLap(d,r.tyre,r.mode,[0,24,46][s]+L.clock+q4Lap());
  let v=lap.sec[k] + r.push*0.26 - r.tune/3;
  if(k===0) v+=r.tyreTemp||0;
  const need=[8,18,32][r.ers], gain=[0.07,0,-0.09][r.ers]*(0.6+tr.p);
  if(r.bat>=need){ r.bat-=need; v+=gain; } else { r.bat=0; v+=0.22; if(!r.batWarn){ r.batWarn=1; q4Radio(id,`Batteriet är tomt i sektor ${k+1}! Vi tappar fart på rakorna.`,'bad'); } }
  if(r.slip && k!==1){ const g=rnd(0.04,0.11)*(0.6+tr.p*0.8); v-=g; }
  if(q4Yellow(L.clock,k)){ v+=rnd(0.3,0.6); q4Radio(id,`Gul flagg i sektor ${k+1} – vi lyfter.`,'warn'); }
  if(lap.mistake && lap.mistake.sector===k){
    if(lap.mistake.type==='crash' || (lap.mistake.loss>1.1 && Math.random()<0.35)){ v+=rnd(2.5,5); r.bad='spin'; r.snurr=L.clock; q4Radio(id,`${d.name.split(' ').pop()} snurrar i sektor ${k+1}! Varvet är förstört.`,'bad'); }
    else { v+=lap.mistake.loss; r.vid=L.clock; q4Radio(id,`Misstag i sektor ${k+1} – ${lap.mistake.loss.toFixed(2)} s förlorat.`,'warn'); }
  }
  r.sec[k]=v;
  // trafik?
  const X=qState(), outCars=Object.values(X.st).filter(o=>o.s==='out').length;
  const p=Math.min(0.3, 0.025+outCars*0.03)*(r.slip?1.6:1)*(k===2?0.7:1)*(r.clean?0.45:1);
  if(!r.bad && !r.trf && Math.random()<p){ const o=Object.keys(X.st).find(x=>X.st[x].s==='out'&&!myTeam().drivers.includes(x)); r.trf={k,who:o}; q4Radio(id,`Trafik i sektor ${k+1}${o?` – ${D(o).name.split(' ').pop()} går långsamt`:''}! Avbryt eller kör igenom?`,'warn'); }
  // live-jämförelse efter sektorn
  if(k>0 && !r.bad){ const own=r.pbSec.slice(0,k).reduce((a,b)=>a+b,0); if(own<1e8){ const cur=r.sec.slice(0,k).reduce((a,b)=>a+b,0); const dlt=cur-own; if(dlt>0.35 && k===1) q4Radio(id,`${dlt.toFixed(2)} s långsammare än vårt bästa – överväg att avbryta.`,'warn'); } }
}
function q4Finish(id){
  const L=QLIVE, r=L.mr[id], now=L.clock, lapMin=q4Lap(), d=D(id), s=L.sim.session;
  if(r.trf){ const a=r.trfAns, tk=r.trf.k; r.trf=null; r.trfAns=null;
    if(a==='abort'){ q4Abort(id,'Varvet avbryts – vi kyler däcken och försöker igen.'); return; }
    const loss=rnd(0.25,0.5); r.sec[tk]+=loss; q4Radio(id,`Trafiken kostade ${loss.toFixed(2)} s i sektor ${tk+1}.`,'warn'); }
  const total=r.sec.reduce((a,b)=>a+b,0); r.laps++;
  const tlP=[0.03,0.05,0.09][r.mode];
  let ok=!r.bad; if(ok && Math.random()<tlP){ ok=false; q4Radio(id,`Varvet stryks – track limits i sväng ${ri(1,track().corners||14)}.`,'bad'); }
  if(ok){ const X=qState(); const before=X.best[id];
    q4Push({t:now,type:'lap',id,sec:r.sec.slice(),total,tyre:r.tyre});
    r.sec.forEach((v,i)=>{ if(v<r.pbSec[i]) r.pbSec[i]=v; });
    const X2=qState(), ord=Object.entries(X2.best).sort((a,b)=>a[1]-b[1]), p=ord.findIndex(x=>x[0]===id)+1;
    if(!before||total<before){ r.best=total; q4Radio(id,`${fmt(total)} – P${p}! ${p===1?'Snabbast av alla!':s<2&&p>QCUT[s]?'Fortfarande i utslagningszonen.':''}`,p===1?'good':s<2&&p>QCUT[s]?'warn':'good'); }
    else q4Radio(id,`${fmt(total)} – ingen förbättring (+${(total-before).toFixed(3)}).`,'warn');
  }
  r.lastSec=r.sec.slice(); r.lastOk=ok;
  if(r.after==='again' && now+lapMin*1.3 < L.sim.dur && r.push<2){
    r.push++; r.ph='cool'; r.tot=lapMin*1.3; r.t1=now+r.tot; r.sec=[]; r.k=-1; r.after='box'; r.bat=Math.min(100,r.bat+50); r.tyreTemp=0;
    q4Push({t:now+0.001,type:'out',id,tyre:r.tyre}); q4Radio(id,`Nedkylningsvarv – nytt försök på samma set (${r.push+1}:a varvet, ~${(r.push*0.26).toFixed(2)} s däcktapp).`);
  } else { const ti=qInT(); r.ph='in'; r.tot=ti; r.t1=now+ti; q4Push({t:now+0.001,type:'out',id,tyre:r.tyre,hem:1},{t:now+ti,type:'in',id}); }
}
function q4Abort(id,msg){ const L=QLIVE, r=L.mr[id], now=L.clock, tk=q4KylT(id), ti=q4InT(id); r.trf=null; r.bad=null; r.sec=[]; r.k=-1;
  if(r.after==='again' || (now+tk<L.sim.dur && r.push<2 && msg)){ r.bat=Math.min(100,r.bat+50); r.push++; r.ph='cool'; r.tot=tk; r.t1=now+tk; q4Push({t:now+0.001,type:'out',id,tyre:r.tyre}); q4Radio(id,msg||'Avbryter varvet.'); }
  else { r.ph='in'; r.tot=ti; r.t1=now+ti; q4Push({t:now+0.001,type:'out',id,tyre:r.tyre,hem:1},{t:now+ti,type:'in',id}); q4Radio(id,'Avbryter och kommer in.'); }
}

// ---------- dina knappar ----------
function q4Set(id,k,v){ const r=QLIVE&&QLIVE.mr[id]; if(!r) return; r[k]=v;
  if(k==='mode' && r.ph==='fly') q4Radio(id,v===2?'Full attack nu – allt eller inget!':v===0?'Ta det lugnt, säkra varvet.':'Normalt tempo.');
  qDraw(); }
qSendOut = function(id){ const L=QLIVE; if(!L) return; const r=L.mr[id]; if(!r) return;
  if(q4Red(L.clock)) return toast('Röd flagg – vänta tills banan öppnar.');
  if(r.ph!=='gar') return toast(`${D(id).name.split(' ').pop()} är redan ute.`);
  if(L.clock+qUtT(r.outMode)>L.sim.dur) return toast('För sent – flaggan går innan utvarvet är klart. Prova ett snabbt utvarv.');
  if(r.next==='Sn' && qSetsLeft(id)<=0){ r.next='Su'; toast('Inga nya soft kvar – begagnade används.'); }
  q4Launch(id,r.next,false); qDraw(); };
qBox = function(id){ const L=QLIVE; if(!L) return; const r=L.mr[id]; if(!r||r.ph==='gar'||r.ph==='in') return;
  r.after='box'; const ti=q4InT(id); r.tot=ti; if(r.ph==='fly'){ r.ph='in'; r.t1=L.clock+ti; r.trf=null; q4Push({t:L.clock+0.001,type:'out',id,tyre:r.tyre,hem:1},{t:L.clock+ti,type:'in',id}); q4Radio(id,'Boxar – varvet avbrutet.'); }
  else { r.ph='in'; r.t1=L.clock+ti; q4Push({t:L.clock+0.001,type:'out',id,tyre:r.tyre,hem:1},{t:L.clock+ti,type:'in',id}); q4Radio(id,'Boxa, boxa.'); } qDraw(); };
function q4Abandon(id){ const r=QLIVE&&QLIVE.mr[id]; if(r&&r.ph==='fly') { q4Abort(id,'Varvet avbryts – nedkylning och nytt försök.'); qDraw(); } }
function q4Traffic(id,a){ const r=QLIVE&&QLIVE.mr[id]; if(r&&r.trf){ r.trfAns=a; qDraw(); } }
function q4DropAuto(id){ const r=QLIVE&&QLIVE.mr[id]; if(r){ r.auto=[]; q4Radio(id,'Planen struken – du styr själv.'); qDraw(); } }

// ---------- uppritning ----------
function q4Panel(id,X){
  const L=QLIVE, r=L.mr[id], s=L.sim.session, now=L.clock, lapMin=q4Lap(), d=D(id);
  const order=L.sim.ids.slice().sort((a,b)=>(X.best[a]??1e9)-(X.best[b]??1e9)), cut=QCUT[s], p=order.indexOf(id)+1, b=X.best[id];
  const cutT=s<2?(X.best[order[cut-1]]??null):null, danger=s<2&&(p>cut||!b);
  // prognos: hur långt ned kan jag trilla om alla andra förbättrar sig?
  const A=`<div class="q4-top"><div class="q4-pos ${danger?'bad':'ok'}">${b?'P'+p:'–'}</div><div class="q4-ti"><b>${b?fmt(b):'Ingen tid'}</b><small>${s<2?(danger?(b&&cutT?`+${(b-cutT).toFixed(3)} till gränsen`:'Måste sätta en tid'):(cutT&&b?`${(cutT-b).toFixed(3)} s marginal`:'Innanför gränsen')):(p===1?'På pole!':b?`+${(b-X.best[order[0]]).toFixed(3)} till pole`:'')}</small></div><span class="q4-badge ${danger?'bad':'ok'}">${danger?'I FARA':'SÄKER'}</span></div>`;
  // levande varv
  const stTxt={tune:'Setupjustering i garaget',gar:'I garaget',out:'Utvarv – värmer däcken',cool:'Nedkylningsvarv',in:'Invarv',fly:'FLYGANDE VARV'}[r.ph];
  let prog='', secs='', delta='';
  const showSec=r.ph==='fly'?r.sec:(r.lastSec||[]);
  secs=[0,1,2].map(k=>{ const v=showSec[k], done=r.ph==='fly'?k<Math.floor((now-r.t0)/lapMin*3):v!=null; if(v==null||!done) return `<span class="q4-s ${r.ph==='fly'&&k===r.k?'run':''}">S${k+1}</span>`;
    const c=v<=X.bestSec[k]+1e-6?'sp':v<=r.pbSec[k]+1e-6||r.pbSec[k]>1e8?'sg':'sy'; return `<span class="q4-s ${c}">${v.toFixed(3)}</span>`; }).join('');
  if(r.ph==='fly'){ const f=Math.min(1,(now-r.t0)/lapMin); prog=`<i class="q4-prog"><b style="width:${f*100}%"></b><u style="left:33.3%"></u><u style="left:66.6%"></u></i>`;
    const kd=Math.min(3,Math.floor((now-r.t0)/lapMin*3)); if(kd>0 && r.best){ const own=r.pbSec.slice(0,kd).reduce((a,c)=>a+c,0), cur=r.sec.slice(0,kd).reduce((a,c)=>a+c,0); const dl=cur-own; delta=`<em class="q4-dl ${dl<0?'g':'r'}">${dl<0?'−':'+'}${Math.abs(dl).toFixed(3)}</em>`; }
    if(r.bad) delta=`<em class="q4-dl r">FÖRSTÖRT</em>`; }
  else if(r.ph!=='gar'){ const f=Math.min(1,1-(r.t1-now)/(r.tot||Q_OUT)); prog=`<i class="q4-prog sl"><b style="width:${Math.max(0,f)*100}%"></b></i>`; }
  const tyreTag=r.tyre&&r.ph!=='gar'?`<i class="tyre sm" style="--cc:${COMPOUNDS[QTYRE[r.tyre]?QTYRE[r.tyre].c:'S'].c}">${QTYRE[r.tyre]?QTYRE[r.tyre].c:'S'}</i>${r.push?`<small class="q4-age">${r.push+1}:a varv</small>`:''}`:'';
  let proj='';
  if(r.ph==='fly' && !r.bad){ const kd=Math.min(3,Math.floor((now-r.t0)/lapMin*3)); if(kd>0&&kd<3){ const rest=[0,1,2].slice(kd).reduce((a,k)=>a+(r.pbSec[k]<1e8?r.pbSec[k]:X.bestSec[k]<1e8?X.bestSec[k]+0.35:0),0); if(rest>0){ const pr=r.sec.slice(0,kd).reduce((a,b)=>a+b,0)+rest; const pp=Object.entries(X.best).filter(([o])=>o!==id).filter(([,t])=>t<pr).length+1; proj=`<div class="q4-proj">Prognos <b>${fmt(pr)}</b> → <b class="${s<2&&pp>QCUT[s]?'r':'g'}">P${pp}</b></div>`; } } }
  const batC=r.bat>50?'#36c24a':r.bat>20?'#ffd400':'#e10600';
  const bat=`<div class="q4-bat"><small>Batteri</small><i><b style="width:${r.bat}%;background:${batC}"></b></i><em>${Math.round(r.bat)}%</em></div>`;
  const B=`<div class="q4-live ${r.ph}"><div class="q4-st">${tyreTag}<b>${stTxt}</b>${delta}</div>${prog}<div class="q4-secs">${secs}</div>${proj}${bat}</div>`;
  const T=r.trf?`<div class="q4-trf"><b>⚠ Trafik i sektor ${r.trf.k+1}</b><div><button class="sm" onclick="q4Traffic('${id}','abort')">Avbryt varvet</button><button class="sm primary" onclick="q4Traffic('${id}','through')">Kör igenom</button></div></div>`:'';
  const seg=(k,opts,cur,dis)=>`<div class="seg">${opts.map(([v,t])=>`<button class="${cur===v?'on':''}" ${dis?'disabled':''} onclick="q4Set('${id}','${k}',${typeof v==='string'?`'${v}'`:v})">${t}</button>`).join('')}</div>`;
  const usedS=(S.weekend.usedSets[id]||{S:[]}).S.length;
  const red=q4Red(now), canOut=r.ph==='gar'&&now+qUtT(r.outMode)<=L.sim.dur&&!red;
  const autoTxt=r.auto.length?`<div class="q4-auto">Plan: ut vid <b>${(()=>{const l=Math.max(0,L.sim.dur-r.auto[0].t);return `${String(Math.floor(l)).padStart(2,'0')}:${String(Math.floor((l%1)*60)).padStart(2,'0')}`;})()}</b> kvar på ${QTYRE[r.auto[0].tyre].n.toLowerCase()}<button class="lnk" onclick="q4DropAuto('${id}')">Stryk planen</button></div>`:'';
  const C=`<div class="q4-ctl">
    <div class="q4-r"><label>Däck</label>${qDackVal(id,r.next,`q4Set('${id}','next','#')`,r.ph!=='gar')}</div>
    <div class="q4-r"><label>Förarläge</label>${seg('mode',[[0,'Säker'],[1,'Normal'],[2,'Attack']],r.mode)}</div>
    <div class="q4-r"><label>Efter varvet</label>${seg('after',[['box','Boxa'],['again','Ett varv till']],r.after)}</div>
    <div class="q4-r"><label>ERS</label>${seg('ers',[[0,'Ladda'],[1,'Normal'],[2,'Full effekt']],r.ers)}</div>
    <div class="q4-r"><label>Utvarv</label>${seg('outMode',[['charge','Ladda batteri'],['normal','Normalt'],['push','Snabbt']],r.outMode,r.ph!=='gar')}</div>
    <div class="q4-r"><label>Depåsläpp</label>${seg('release',[['now','Direkt'],['gap','Vänta på lucka']],r.release,r.ph!=='gar')}</div>
    <div class="q4-r"><label>Släpvind</label>${seg('slip',[[false,'Fri bana'],[true,'Sök släpvind']],r.slip)}</div>
    <div class="q4-btn"><button class="sm ${canOut?'primary':''}" ${canOut?'':'disabled'} onclick="qSendOut('${id}')">Skicka ut</button><button class="sm" ${r.ph==='fly'?'':'disabled'} onclick="q4Abandon('${id}')">Avbryt varvet</button><button class="sm" ${['out','fly','cool'].includes(r.ph)?'':'disabled'} onclick="qBox('${id}')">Boxa</button></div>
    <button class="sm q4-tune" ${r.ph==='gar'&&r.tunes<2?'':'disabled'} onclick="q4Tune('${id}')">🔧 Finjustera setup (${2-r.tunes} kvar)</button>${autoTxt}</div>`;
  return [A,B,T,C];
}
qDraw = (function(orig){ return function(){
  orig(); if(!QLIVE) return; const X=qState(), L=QLIVE;
  myTeam().drivers.forEach(id=>{ const el=document.getElementById('qm4_'+id); if(!el) return;
    if(!L.mr[id]){ if(!el._o){ el._o=1; el.innerHTML='<div class="qm-st x">Utslagen</div>'; } return; }
    const parts=q4Panel(id,X); if(el.children.length!==4) el.innerHTML='<div></div><div></div><div></div><div></div>';
    parts.forEach((h,i)=>{ const c=el.children[i]; if(c._h!==h){ c._h=h; c.innerHTML=h; } }); });
  const rd=document.getElementById('qradio'); if(rd){ const h=(L.radio||[]).map(m=>{ const l=Math.max(0,L.sim.dur-m.t); return `<li class="${m.kind}"><small>${String(Math.floor(l)).padStart(2,'0')}:${String(Math.floor((l%1)*60)).padStart(2,'0')}</small>${m.id?`<b>${code3(D(m.id))}</b>`:'<b>📻</b>'}${m.txt}</li>`; }).join(''); if(rd._h!==h){ rd._h=h; rd.innerHTML=h; } }
  // status i tabellen för dina bilar
  document.querySelectorAll('#qlive .ql.me').forEach(row=>{ const nm=row.querySelector('.qn b'); if(!nm) return; const id=myTeam().drivers.find(x=>code3(D(x))===nm.textContent); const r=id&&L.mr[id]; if(!r) return;
    const st=row.querySelector('.qst'); if(st) st.innerHTML=r.ph==='fly'?`<span class="qs fly">FLYGANDE S${Math.min(3,r.k+1)}</span>`:r.ph==='cool'?'<span class="qs out">KYLER</span>':{gar:'<span class="qs gar">GARAGE</span>',out:'<span class="qs out">UTVARV</span>',in:'<span class="qs in">INVARV</span>'}[r.ph]; });
  const lm=document.getElementById('q4last'); const left=L.sim.dur-L.clock; if(lm){ const h=left<=2&&left>0?`<div class="q4-lastmin">⏱ ${left<=1?'SISTA MINUTEN':'2 MINUTER KVAR'} – bilar som inte är ute nu hinner inte sätta en tid</div>`:''; if(lm._h!==h){ lm._h=h; lm.innerHTML=h; } }
  const ctl=document.getElementById('q4ctl'); if(ctl){ const h=q4CtlHTML(); if(ctl._h!==h){ ctl._h=h; ctl.innerHTML=h; } }
}; })(qDraw);

qualiScreen = (function(orig){ return function(){
  let h=orig(); if(!QLIVE || !S.weekend || S.weekend.quali.session>2) return h;
  myTeam().drivers.forEach(id=>{ h=h.replace(`<div id="qme_${id}"></div>`,`<div id="qm4_${id}" class="qm4"></div>`); });
  h=h.replace(/<div class="seg qspd wide">[\s\S]*?⏭ Till slut<\/button><\/div>/,`<div class="seg qspd wide" id="q4ctl">${q4CtlHTML()}</div>`);
  h=h.replace('<div class="qmap-w">','<div id="q4last"></div><div class="qmap-w">'); h=h.replace('<h3 class="qfh">Händelser</h3>','<h3 class="qfh">Teamradio</h3><ul id="qradio" class="q4-radio"></ul><h3 class="qfh">Händelser</h3>');
  h=h.replace('<div class="quali2 live">','<div class="quali2 live q4">');
  return h;
}; })(qualiScreen);

// ---------- skydd: om starten kraschar visas felet istället för att knappen bara "inte gör något" ----------
function q4Repair(){
  if(typeof fixDriverTeams==='function') fixDriverTeams();
  const w=S.weekend; if(!w) return; if(typeof weekendFixDrivers==='function') weekendFixDrivers();
  allocInit(); w.qplan=w.qplan||{};
  myTeam().drivers.forEach(id=>{ const p=w.qplan[id]; if(!p||!QTIMING[p.timing]||!QTYRE[p.t1]||!QTYRE[p.t2]) w.qplan[id]={runs:2,t1:'Su',t2:'Sn',timing:'normal',risk:1}; });
  const q=w.quali; if(q){ q.out=(q.out||[]).filter(id=>D(id)&&D(id).team); q.times=q.times||{}; }
}
function q4Fail(where,e){
  console.error(where,e); QLIVE=null; qStop();
  uiModal({sub:'FEL I KVALET',title:'Kvalet kunde inte starta',html:`<p>Något i sparfilen stoppade ${where}. Skicka gärna den här texten till Claude:</p><pre style="white-space:pre-wrap;font-size:11px;background:rgba(0,0,0,.35);padding:10px;border-radius:8px;max-height:220px;overflow:auto">${String(e&&e.stack||e).replace(/</g,'&lt;').slice(0,1500)}</pre>`,
    buttons:[{t:'Simulera passet direkt istället',cls:'primary',fn:()=>{ try{ q4Repair(); runQuali(); }catch(e2){ toast('Det gick inte heller: '+e2.message); } }},{t:'Stäng'}]});
}
qStart = (function(orig){ return function(){ try{ q4Repair(); return orig(); }catch(e){ q4Fail('starten av kvalet',e); } }; })(qStart);
runQuali = (function(orig){ return function(){ try{ q4Repair(); return orig(); }catch(e){ q4Fail('simuleringen av kvalet',e); } }; })(runQuali);
qTick = (function(orig){ return function(){ try{ return orig(); }catch(e){ q4Fail('kvalet under körning',e); } }; })(qTick);

function q4Tune(id){ const L=QLIVE, r=L&&L.mr[id]; if(!r||r.ph!=='gar') return; if(r.tunes>=2) return toast('Max två setupjusteringar per pass.');
  r.tunes++; r.ph='tune'; r.t1=L.clock+0.75; q4Radio(id,'Mekanikerna justerar framvingen och balansen (≈45 s).'); qDraw(); }
