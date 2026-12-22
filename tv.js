// ================= F1 27 Manager – TV: motorljud, uppläst radio, kommentatorer, repriser och bildproducent =================
const TV = { set:null, ctx:null, q:[], line:null, cam:false, nextCam:0, v:0, gear:1, rpm:0, hl:null };
function tvSet(){ if(TV.set) return TV.set; let s={}; try{ s=JSON.parse(localStorage.getItem('f127_tv'))||{}; }catch(e){} return TV.set={on:true,eng:.5,kom:true,rad:true,start:true,...s}; }
function tvSave(){ try{ localStorage.setItem('f127_tv',JSON.stringify(TV.set)); }catch(e){} }

// ---------------------------------------------------------------- LJUD
function tvAudio(){
  if(TV.ctx) return TV.ctx; const AC=window.AudioContext||window.webkitAudioContext; if(!AC) return null; let c; try{ c=new AC(); }catch(e){ return null; } TV.ctx=c;
  const M=TV.master=c.createGain(); M.gain.value=0; const comp=c.createDynamicsCompressor(); M.connect(comp); comp.connect(c.destination); TV.out=comp;
  // motor: tre toner i förbränningsfrekvensens delmultiplar + brus från vind och däck
  const eg=TV.eg=c.createGain(); eg.gain.value=0; const lp=TV.lp=c.createBiquadFilter(); lp.type='lowpass'; lp.frequency.value=1500; lp.Q.value=.9; const ws=c.createWaveShaper(), n=512, cv=new Float32Array(n); for(let i=0;i<n;i++){ const x=i/(n-1)*2-1; cv[i]=Math.tanh(2.6*x)*.82; } ws.curve=cv; ws.connect(lp); lp.connect(eg); eg.connect(M);
  TV.osc=[['sawtooth',.5,.5],['square',.25,.26],['sawtooth',1,.2],['triangle',1.5,.12]].map(([t,m,g])=>{ const o=c.createOscillator(), a=c.createGain(); o.type=t; a.gain.value=g; o.connect(a); a.connect(ws); o.start(); return {o,m}; });
  const nb=c.createBuffer(1,c.sampleRate*2,c.sampleRate), d=nb.getChannelData(0); let b=0; for(let i=0;i<d.length;i++){ const w=Math.random()*2-1; b=.97*b+.03*w; d[i]=w*.35+b*4; } TV.noise=nb;
  const ns=(f,q,g,type='bandpass')=>{ const s=c.createBufferSource(); s.buffer=nb; s.loop=true; const bf=c.createBiquadFilter(); bf.type=type; bf.frequency.value=f; bf.Q.value=q; const a=c.createGain(); a.gain.value=g; s.connect(bf); bf.connect(a); a.connect(M); s.start(); return {f:bf,g:a}; }; TV.wind=ns(900,.6,0); TV.crowd=ns(480,.5,.02);
  return c;
}
function tvBeep(f,d=.09,g=.12,t='sine',at=0){ const c=TV.ctx; if(!c||!tvSet().on) return; const o=c.createOscillator(), a=c.createGain(), t0=c.currentTime+at; o.type=t; o.frequency.value=f; a.gain.setValueAtTime(0,t0); a.gain.linearRampToValueAtTime(g,t0+.008); a.gain.exponentialRampToValueAtTime(.0008,t0+d); o.connect(a); a.connect(TV.out); o.start(t0); o.stop(t0+d+.02); }
function tvBurst(f,d,g,at=0,q=1.4){ const c=TV.ctx; if(!c||!tvSet().on) return; const s=c.createBufferSource(), bf=c.createBiquadFilter(), a=c.createGain(), t0=c.currentTime+at; s.buffer=TV.noise; bf.type='bandpass'; bf.frequency.value=f; bf.Q.value=q; a.gain.setValueAtTime(g,t0); a.gain.exponentialRampToValueAtTime(.0008,t0+d); s.connect(bf); bf.connect(a); a.connect(TV.out); s.start(t0,Math.random()); s.stop(t0+d+.05); }
function tvCheer(g=.16,d=3){ const c=TV.ctx; if(!c||!TV.crowd) return; const p=TV.crowd.g.gain, t=c.currentTime; p.cancelScheduledValues(t); p.setTargetAtTime(g,t,.25); p.setTargetAtTime(.02,t+d,.9); }
function tvPitGun(){ [0,.07,.15].forEach(t=>{ tvBurst(2600,.12,.3,t,3); tvBeep(190+t*300,.1,.06,'sawtooth',t); }); [1.5,1.58].forEach(t=>{ tvBurst(3000,.14,.28,t,3); }); }
// varvtal och växlar följer bilen som kameran visar
function tvEngine(dt){
  const c=TV.ctx; if(!c) return; const s=tvSet(), R=RACE, run=R&&(R.tickMs>0||REPLAY)&&!R.hold&&!document.hidden&&s.on&&document.querySelector('.h24'), T0=c.currentTime; TV.master.gain.setTargetAtTime(run||R&&R.hold&&s.on?1:0,T0,.12); if(!run){ TV.eg.gain.setTargetAtTime(R&&R.hold&&s.on?s.eng*.1:0,T0,.1); if(R&&R.hold){ const f=150+18*Math.sin(T0*7); TV.osc.forEach(x=>x.o.frequency.setTargetAtTime(f*x.m,T0,.04)); TV.lp.frequency.setTargetAtTime(700,T0,.1); } return; }
  const id=REPLAY?REPLAY.follow:H24.follow, car=id?R.cars.find(x=>x.id===id):[...R.cars].filter(x=>!x.out).sort((a,b)=>a.rank-b.rank)[0]; if(!car){ TV.eg.gain.setTargetAtTime(0,T0,.1); return; }
  const w=wpAt(car,raceClock()), I=segInfo(), f=((w.p%1)+1)%1, j=Math.floor(f*NSEG)%NSEG, nx=I.type[(j+1)%NSEG], ty=I.type[j], frac=f*NSEG%1, spd=REPLAY?1:clamp(raceRealMs()/R.tickMs,.2,60);
  let tgt=w.pit?80:R.sc?120:ty==='S'?(nx!=='S'&&frac>.72?170:318):ty==='F'?235:112; const acc=tgt>TV.v?1.15:3.6; TV.v+=(tgt-TV.v)*(1-Math.exp(-dt*acc*Math.min(4,spd)));
  const G=[0,85,125,165,205,245,285,322,360], g=G.findIndex((x,i)=>i&&TV.v<x); const gear=g<1?8:g; if(gear!==TV.gear){ if(gear>TV.gear) TV.cut=.05; TV.gear=gear; } TV.cut=Math.max(0,(TV.cut||0)-dt);
  const lo=G[gear-1]*.82, k=clamp((TV.v-lo)/(G[gear]-lo),0,1.05), rpm=7200+k*4900, f0=rpm/60*3*.62, thr=tgt>TV.v-6?1:.35, far=id?1:.42, fast=spd>12?.45:spd>4?.7:1;
  TV.osc.forEach(x=>x.o.frequency.setTargetAtTime(f0*x.m*(1+.004*Math.sin(T0*31)),T0,.018)); TV.lp.frequency.setTargetAtTime((700+thr*2300*k+500)*(id?1:.55),T0,.05); TV.eg.gain.setTargetAtTime(s.eng*.3*far*fast*(TV.cut?0.25:thr*.55+.45),T0,TV.cut?.006:.04);
  TV.wind.g.gain.setTargetAtTime(s.eng*.05*far*fast*(TV.v/320)**2,T0,.1); TV.wind.f.frequency.setTargetAtTime(600+TV.v*4,T0,.1);
}

// ---------------------------------------------------------------- RÖSTER
const TVK={k:{n:'Linus Hav',r:1.12,p:1.02},e:{n:'Petra Strand',r:1.04,p:1.12}};
function tvVoices(){ const v=(window.speechSynthesis&&speechSynthesis.getVoices())||[]; const sv=v.filter(x=>/^sv/i.test(x.lang)); return sv; }
const tvSlow = () => RACE&&(REPLAY||RACE.done||RACE.hold||RACE.tickMs>=6500);
function tvSpeak(txt,o={}){
  const s=tvSet(); if(!s.on||!window.speechSynthesis||!tvSlow()) return; const V=tvVoices(); if(!V.length) return; const sy=speechSynthesis; if(sy.speaking||sy.pending){ if(!o.pri) return; sy.cancel(); }
  const u=new SpeechSynthesisUtterance(txt.replace(/[”"“]/g,'').replace(/\bP(\d+)\b/g,'plats $1').replace(/(\d),(\d)/g,'$1 komma $2')); u.lang='sv-SE'; u.voice=V[(o.vi||0)%V.length]; u.rate=o.r||1.08; u.pitch=o.p||1; u.volume=o.vol??.95; try{ sy.speak(u); }catch(e){}
}
function tvSay(txt,{who='k',pri=0,keep=4600}={}){
  if(!RACE||RACE.fastSim) return; const now=performance.now(); if(TV.line&&now<TV.line.till&&TV.line.pri>pri) return; if(!pri&&TV.lastSay&&now-TV.lastSay<2600) return; TV.lastSay=now;
  TV.line={txt,who,pri,till:now+keep,at:now}; tvLine(); if(tvSet().kom) tvSpeak(txt,{r:TVK[who].r+(pri>1?.06:0),p:TVK[who].p+(pri>1?.08:0),vi:who==='e'?1:0,pri:pri>1});
}
function tvLine(){ const el=document.getElementById('tvline'); if(!el) return; const L=TV.line, on=L&&performance.now()<L.till&&tvSet().kom; const h=on?`<b>${TVK[L.who].n}</b><span>${L.txt}</span>`:''; if(el._h!==h){ el._h=h; el.innerHTML=h; el.className=on?'on':''; } }
rRadio=(function(orig){ return function(id,txt,o={}){ const m=orig(id,txt,o); try{ if(m&&m.mine&&!RACE.fastSim&&tvSet().rad&&tvSlow()&&(o.act||o.kind==='bad'||o.kind==='good'||Math.random()<.3)){ tvBeep(1250,.07,.05); tvBeep(1650,.07,.05,'sine',.08); const e=o.who==='eng'; setTimeout(()=>tvSpeak(txt,{r:1.16,p:e?.86:1.0+(hashStr(id)%5)*.04,vol:.75,vi:e?0:hashStr(id)%3}),170); } }catch(e){} return m; }; })(rRadio);

// ---------------------------------------------------------------- KOMMENTATORERNA
const nm = id => surn(D(id).name), tm_ = id => T(D(id).team).name;
const TVL={
  start:()=>[`Och där släcks lamporna! ${track().country}s Grand Prix är igång!`,`Iväg! Tjugotvå bilar kastar sig mot första kurvan i ${track().country}.`.replace('Tjugotvå',RACE.cars.length===24?'Tjugofyra':'Tjugotvå')],
  passLead:e=>[`Ny ledare! ${nm(e.a)} går förbi ${nm(e.b)}!`,`${nm(e.a)} tar över ledningen! ${nm(e.b)} hade inget svar.`,`Där är den! ${nm(e.a)} bromsar sent och är etta!`],
  pass:e=>[`${nm(e.a)} går om ${nm(e.b)} och är uppe på plats ${e.pos}.`,`Snyggt av ${nm(e.a)}! Förbi ${nm(e.b)}.`,`${nm(e.b)} får se sig passerad av ${nm(e.a)}.`,`${nm(e.a)} letade sig in på insidan. Plats ${e.pos} nu.`],
  passMine:e=>D(e.a).team===S.teamId?[`Bra kört av ${nm(e.a)}! Förbi ${nm(e.b)} och upp på plats ${e.pos}.`,`${tm_(e.a)} klättrar. ${nm(e.a)} tar plats ${e.pos}.`]:[`${nm(e.b)} tappar platsen till ${nm(e.a)}.`,`Där kom ${nm(e.a)}. ${nm(e.b)} kunde inte hålla emot.`],
  crash:e=>[`Stor smäll! ${nm(e.a)} är av banan och ute ur racet!`,`Nej, nej, nej! ${nm(e.a)} i muren!`,`${nm(e.a)} har kraschat! Där är den dagen över.`],
  dnf:e=>[`${nm(e.a)} rullar långsamt. Det ser ut att vara slut för ${tm_(e.a)}.`,`Tekniskt fel för ${nm(e.a)}. Så grymt kan det vara.`],
  sc:()=>['Safety car är ute. Nu blir det bråttom på depåmurarna.','Gula flaggor och safety car! Allt försprång är borta.'], vsc:()=>['Virtuell safety car. Alla måste sänka farten.'],
  green:()=>['Safety car går in. Vi är igång igen!','Grön flagg! Nu gäller det att ha värme i däcken.'],
  duel:e=>[`Titta på det här. ${nm(e.a)} ligger på hjul bakom ${nm(e.b)}.`,`Det här är kampen om plats ${e.pos}. ${nm(e.a)} letar efter en lucka.`,`${nm(e.b)} har fullt upp i backspeglarna med ${nm(e.a)}.`],
  contact:e=>[`Kontakt! ${nm(e.a)} och ${nm(e.b)} går ihop!`,`Där small det mellan ${nm(e.a)} och ${nm(e.b)}. Det blir säkert en titt från domarna.`],
  pit:e=>e.issue>2?[`Problem i depån för ${nm(e.a)}! ${e.stat.toFixed(1).replace('.',',')} sekunder.`]:[`${nm(e.a)} går in och byter till ${COMPOUNDS[e.to].n.toLowerCase()}.`,`Stopp för ${nm(e.a)}. ${e.stat.toFixed(1).replace('.',',')} sekunder, det är godkänt.`],
  fl:e=>[`Snabbaste varvet går till ${nm(e.a)}.`], lastlap:()=>{ const o=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t); return o[1]&&o[1].t-o[0].t<1.5?[`Sista varvet, och det skiljer nästan ingenting mellan ${nm(o[0].id)} och ${nm(o[1].id)}!`]:[`Sista varvet. ${nm(o[0].id)} kan nästan se målflaggan.`]; },
  win:e=>[`${nm(e.a)} vinner ${track().country}s Grand Prix! Vilken körning!`,`Målflagg! Segern går till ${nm(e.a)} och ${tm_(e.a)}!`]
};
const TVX={ duel:['Han måste spara batteri till nästa raka, annars går det inte.','Problemet är den smutsiga luften. Framdäcken överhettas direkt.','Jag hade väntat ett varv till. Däcken håller inte för två försök.'], sc:['För alla som inte har stoppat är det här en gåva.','Nu avgörs racet på depåmuren.'], crash:['Han tappade bakvagnen mitt i kurvan. Då finns inget att göra.','Det viktigaste är att föraren kliver ur själv.'], passLead:['Det var däcken. Han hade mycket mer grepp ut ur kurvan.','Helt rätt läge, och inget tvekande.'], pit:['Intressant val. Det tyder på att de siktar på att köra till mål.'] };
function tvEvent(e){
  if(!RACE||RACE.fastSim) return; const R=RACE, mine=[e.a,e.b].some(x=>x&&D(x).team===S.teamId), top=e.pos&&e.pos<=6; let k=e.type, pri=0;
  if(k==='pass'){ if(R.lap===1&&e.pos>3) return; if(e.pos===1){ k='passLead'; pri=2; tvCheer(.2,3); } else if(mine){ k='passMine'; pri=1; tvCheer(.1,1.6); } else if(!top||Math.random()<.45) return; }
  if(k==='pit'){ if(mine){ tvPitGun(); pri=1; } else if(R.cars.find(c=>c.id===e.a).rank>3) return; }
  if(k==='dnf'&&!mine&&R.cars.find(c=>c.id===e.a).rank>9) return; if(k==='duel'&&!mine&&Math.random()<.35) return; if(k==='fl'&&!mine&&Math.random()<.7) return;
  if(['crash','sc','win','start','lastlap','contact','green'].includes(k)) pri=2; if(k==='crash'){ tvBurst(300,.9,.6,0,.6); tvBurst(1800,.5,.3); } if(k==='win'){ tvCheer(.32,7); }
  const L=TVL[k]; if(L){ const o=L(e); tvSay(o[Math.floor(Math.random()*o.length)],{pri,keep:pri>1?5600:4400}); if(TVX[k]&&Math.random()<.55){ const tk=R.lap; setTimeout(()=>{ if(RACE===R&&R.lap-tk<2&&!RACE.done) tvSay(pick(TVX[k]),{who:'e',keep:4800}); },5200); } }
  // reprisknappen
  const score={crash:9,contact:7,pass:(e.pos===1?10:e.pos<=3?6:mine?6:top?3:1),win:0,pit:mine&&e.issue>2?4:0,duel:0}[e.type]||0; e.score=score+(mine?1.5:0); if(e.score>=4&&R.lap>=1&&e.type!=='win'){ // de senaste repriserna ligger kvar högst upp; den viktigaste först
    const nu=performance.now(), o={e,fran:nu,till:nu+20000}, gam=TV.rep&&TV.rep.till>nu?TV.rep:null; TV.reps=[o,...(TV.reps||[]).filter(x=>x.till>nu)].slice(0,4); TV.rep=gam&&gam.e.score>e.score+1&&nu-(gam.fran||0)<7000?gam:o; tvRepUI(); }
}

// ---------------------------------------------------------------- REPRISER
const REPTXT=e=>({pass:()=>`${nm(e.a)} förbi ${nm(e.b)}, plats ${e.pos}`,crash:()=>`${nm(e.a)} kraschar`,contact:()=>`Kontakt: ${nm(e.a)} och ${nm(e.b)}`,pit:()=>`Långsamt stopp: ${nm(e.a)}`}[e.type]||(()=>''))();
function tvReplay(e,queue){ if(!RACE||!e||e.t==null) return; const R=RACE; if(!REPLAY){ TV.back={follow:H24.follow,zoom:H24.zoom,cam:TV.cam}; } const pre=e.type==='pass'?8:6.5; REPLAY={t:e.t-pre,t0:e.t-pre,t1:e.t+3.2,follow:e.type==='pass'?e.b:e.a,e,queue:queue||null,last:performance.now()}; H24.follow=REPLAY.follow; H24.fyaw=null; H24.fc=null; H24.zoom=1.5; document.querySelector('.h24')?.classList.add('repl'); tvWipe(); tvRepUI(); mapLoop&&!MAPLOOP&&mapLoop(); const pd=document.getElementById('podium'); if(pd) pd.style.display='none'; if(R.done) requestAnimationFrame(mapLoop); }
function tvReplayEnd(skip){ if(!REPLAY) return; const q=REPLAY.queue; if(q&&q.length&&!skip){ const n=q.shift(); return tvReplay(n,q); } REPLAY=null; H24.follow=TV.back?TV.back.follow:null; H24.zoom=TV.back?TV.back.zoom:1; TV.cam=TV.back?TV.back.cam:false; H24.fyaw=null; H24.fc=null; document.querySelector('.h24')?.classList.remove('repl'); tvWipe(); TV.rep=null; tvRepUI(); const pd=document.getElementById('podium'); if(pd) pd.style.display=''; h24CamUI(); }
function tvWipe(){ const h=document.querySelector('.h24'); if(!h) return; const w=document.createElement('div'); w.className='tv-wipe'; h.appendChild(w); setTimeout(()=>w.remove(),650); }
function tvBest(){ const L=(RACE.ev||[]).map(e=>({...e,score:e.score??({crash:9,contact:7,pass:e.pos===1&&e.lap>1?10:e.pos<=3&&e.lap>1?6:e.mine?5:1}[e.type]||0)})).filter(e=>e.t!=null&&(e.score>=5||e.type==='pass'&&e.lap>1&&e.pos<=12)).map(e=>e.score>=5?e:{...e,score:e.score+(12-e.pos)*.1}), V=[]; while(V.length<6&&L.length){ const w=e=>e.score-(e.type!=='pass'?V.filter(x=>x.type===e.type).length*1.9:0)-(e.type==='pass'?V.reduce((s,x)=>s+(x.type!=='pass'?0:(Math.abs(x.seg-e.seg)<2?1.7:0)+([x.a,x.b].includes(e.a)&&[x.a,x.b].includes(e.b)?1.3:0)),0):0); let j=0; L.forEach((e,i)=>{ if(w(e)>w(L[j])) j=i; }); V.push(...L.splice(j,1)); } return V.sort((a,b)=>a.t-b.t); }
function tvHighlights(){ const L=tvBest(); if(!L.length) return toast('Det här racet saknade höjdpunkter.'); tvReplay(L.shift(),L); }
function tvRepBort(){ const nu=performance.now(); TV.reps=(TV.reps||[]).filter(x=>x.e!==TV.rep.e&&x.till>nu); TV.rep=TV.reps[0]||null; tvRepUI(); }
function tvRepUI(){
  const h=document.querySelector('.h24'); if(!h) return; let el=document.getElementById('tvrep'); if(!el){ el=document.createElement('div'); el.id='tvrep'; h.appendChild(el); }
  const K={crash:'Krasch',contact:'Kontakt',pass:'Omkörning',pit:'Depåstopp',start:'Starten',win:'Målgången'}, F=id=>id?`<span class="rp-f" style="--tc:${teamColor(D(id).team)}">${helmetSVG(D(id),34)}<i>${surn(D(id).name)}</i></span>`:'';
  let s=''; if(REPLAY){ const e=REPLAY.e, L=REPLAY.queue?REPLAY.queue.length:0; s=`<div class="rp-on t-${e.type}"><b>Repris</b><strong>${K[e.type]||''}</strong><span>${REPTXT(e)?REPTXT(e)+' · ':''}varv ${Math.max(1,e.lap)}</span>${L?`<button onclick="tvReplayEnd()">Nästa (${L})</button>`:''}<button onclick="tvReplayEnd(true)">${RACE.done?'Avsluta':'Till racet'}</button></div>`; }
  else if(TV.rep&&performance.now()<TV.rep.till&&!RACE.done){ const e=TV.rep.e, nu=performance.now(), A=(TV.reps||[]).filter(x=>x.e!==e&&x.till>nu).slice(0,2); if(!TV.rep.fran) TV.rep.fran=nu; TV.repv=A;
    s=`<div class="rp-t t-${e.type}"><button class="rp-b" onclick="tvReplay(TV.rep.e)"><b>Repris</b><strong>${K[e.type]||''}<small>Varv ${e.lap}</small></strong>${F(e.a)}${e.b?`<em>${e.type==='pass'?'förbi':'mot'}</em>${F(e.b)}`:''}${e.type==='pass'?`<u>P${e.pos}</u>`:''}<span class="rp-s">Se reprisen<kbd>R</kbd></span></button><button class="rp-x" onclick="tvRepBort()" title="Dölj">✕</button><s style="animation-duration:${Math.round(TV.rep.till-TV.rep.fran)}ms;animation-delay:${Math.round(TV.rep.fran-nu)}ms"></s></div>${A.length?`<div class="rp-m">${A.map((x,i)=>`<button class="t-${x.e.type}" onclick="tvReplay(TV.repv[${i}].e)"><b>${K[x.e.type]||''}</b>${REPTXT(x.e)}</button>`).join('')}</div>`:''}`; }
  { const k=REPLAY?s:TV.rep&&s?[TV.rep.e.type,TV.rep.e.t,(TV.repv||[]).map(x=>x.e.t)].join('|'):''; if(el._k===k&&(!s||el.innerHTML)) return; el._k=k; el._h=null; document.querySelector('.h24').classList.toggle('harrep',!!s&&!REPLAY); }
  if(el._h!==s){ el._h=s; el.innerHTML=s; }
}
document.addEventListener('keydown',e=>{ if(!RACE||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)||!document.querySelector('.h24')) return; if(e.key==='r'||e.key==='R'){ REPLAY?tvReplayEnd(true):TV.rep&&tvReplay(TV.rep.e); } if(e.key==='Escape'&&REPLAY) tvReplayEnd(true); });

// ---------------------------------------------------------------- BILDPRODUCENT
function tvCam(on){ TV.cam=on; TV.nextCam=0; if(!on){ H24.follow=null; H24.zoom=1; } h24CamUI(); }
function tvDirector(now){
  if(!TV.cam||REPLAY||!RACE||RACE.done||now<TV.nextCam) return; const ord=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.rank-b.rank), du=(RACE.duels||[]).filter(d=>d.n>5).sort((a,b)=>(a.pos-(a.n/24)*2-([a.a,a.b].some(x=>D(x).team===S.teamId)?5:0))-(b.pos-(b.n/24)*2-([b.a,b.b].some(x=>D(x).team===S.teamId)?5:0)))[0];
  let id; const r=Math.random(); if(du&&r<.72) id=du.b; else if(r<.82){ const m=myTeam().drivers.filter(x=>ord.some(c=>c.id===x)); id=m.length?pick(m):ord[0].id; } else if(r<.92) id=null; else id=ord[0]&&ord[0].id;
  if(id!==H24.follow){ H24.follow=id; H24.fyaw=null; H24.fc=null; H24.fOff=0; } H24.zoom=du&&id===du.b?1.35:1; TV.nextCam=now+(id?ri(6500,10500):5000);
}
h24CamUI=(function(orig){ return function(){ orig(); const el=document.getElementById('h24cam'); if(!el) return; let b=el.querySelector('.tvb'); if(!b){ el.querySelector('small')?.insertAdjacentHTML('afterend',`<button class="tvb" onclick="tvCam(!TV.cam)" title="Bilden följer kamperna automatiskt">TV</button>`); b=el.querySelector('.tvb'); } b&&b.classList.toggle('on',TV.cam); if(TV.cam) el.querySelectorAll('button:not(.tvb)').forEach(x=>x.classList.remove('on')); }; })(h24CamUI);
h24Follow=(function(orig){ return function(id){ TV.cam=false; if(REPLAY) return; H24.zoom=1; orig(id); }; })(h24Follow);
drawMap=(function(orig){ return function(cv){ const now=performance.now(), dt=Math.min(.1,(now-(TV.t||now))/1000); TV.t=now;
  if(REPLAY){ const R=REPLAY, k=Math.abs(R.t-R.e.t)<1.6?.45:1; R.t+=dt*k*1.15; if(R.t>=R.t1) tvReplayEnd(); } else tvDirector(now);
  orig(cv); tvEngine(dt); if(now-(TV.lt||0)>250){ TV.lt=now; tvLine(); tvRepUI(); } }; })(drawMap);
setInterval(()=>{ if(TV.ctx&&(!RACE||!RACE.tickMs&&!REPLAY&&!RACE.hold||!document.querySelector('.h24'))) tvEngine(.1); },400);

// ---------------------------------------------------------------- STARTLJUSEN
function tvStart(){
  const h=document.querySelector('.h24'), s=tvSet(); if(!h||!RACE||RACE.lap>0||!s.start){ if(RACE) RACE.hold=false; return; } RACE.hold=true; const el=document.createElement('div'); el.className='tv-lights'; el.innerHTML=`<div>${'<i><u></u><u></u></i>'.repeat(5)}</div><small>Klicka för att hoppa över</small>`; h.appendChild(el);
  const R=RACE, L=[...el.querySelectorAll('i')], T_=[]; const go=()=>{ T_.forEach(clearTimeout); if(RACE===R) R.hold=false; L.forEach(x=>x.classList.remove('on')); el.classList.add('go'); tvBeep(1180,.4,.14,'square'); setTimeout(()=>el.remove(),700); }; el.onclick=go;
  L.forEach((x,i)=>T_.push(setTimeout(()=>{ x.classList.add('on'); tvBeep(620,.16,.12,'square'); },700+i*820))); T_.push(setTimeout(go,700+5*820+400+Math.random()*1300));
}
startRace=(function(orig){ return function(){ TV.rep=null; TV.line=null; const c=tvAudio(); c&&c.resume&&c.resume(); orig(); if(RACE&&tvSet().start) RACE.hold=true; setTimeout(()=>{ try{ tvStart(); }catch(e){ console.warn(e); if(RACE) RACE.hold=false; } },60); }; })(startRace);
simToEnd=(function(orig){ return function(){ if(RACE){ RACE.hold=false; } REPLAY=null; document.querySelector('.tv-lights')?.remove(); document.querySelector('.h24')?.classList.remove('repl'); window.speechSynthesis&&speechSynthesis.cancel(); orig(); }; })(simToEnd);
closeWeekend=(function(orig){ return function(){ REPLAY=null; TV.rep=null; window.speechSynthesis&&speechSynthesis.cancel(); return orig(); }; })(closeWeekend);

// ---------------------------------------------------------------- DUELLRUTAN + HUD
function tvPanel(){ const h=document.querySelector('.h24'); if(!h) return; let p=document.getElementById('tvset'); if(p){ p.remove(); return; } const s=tvSet(), V=tvVoices().length; p=document.createElement('div'); p.id='tvset'; const row=(k,t,d,dis)=>`<label class="${dis?'dis':''}"><input type="checkbox" ${s[k]&&!dis?'checked':''} ${dis?'disabled':''} onchange="tvOpt('${k}',this.checked)"><span><b>${t}</b><small>${d}</small></span></label>`;
  p.innerHTML=`${row('on','Ljud','Slår av eller på allt ljud')}<div class="sl"><b>Motorljud</b><input type="range" min="0" max="1" step=".05" value="${s.eng}" oninput="tvOpt('eng',+this.value)"></div>${row('kom','Kommentatorer',V?'Text och svensk röst':'Bara text. Datorn saknar svensk röst.')}${row('rad','Uppläst teamradio',V?'Radion läses upp i lägre tempo':'Kräver en svensk röst i datorn',!V)}${row('start','Startljus','Fem röda innan racet börjar')}<small class="n">Röster hörs upp till 10× tempo.</small>`; h.appendChild(p); }
function tvOpt(k,v){ tvSet()[k]=v; tvSave(); if(k==='on'||k==='kom') { window.speechSynthesis&&speechSynthesis.cancel(); tvLine(); } if(v&&TV.ctx) TV.ctx.resume(); }
raceScreen=(function(orig){ return function(){ const h=orig(); if(!RACE||h.indexOf('h24-top')<0) return h; return h.replace('<div class="h24-flagwrap">',`<button class="tv-snd" onclick="tvPanel()" title="Ljud och kommentatorer">${icon('sound')}</button><div class="h24-flagwrap">`).replace('<div id="h24pit"></div>','<div id="h24pit"></div><div id="tvline"></div><div id="duelbox"></div>'); }; })(raceScreen);
function duelUI(){
  const el=document.getElementById('duelbox'); if(!el) return; { const h=document.querySelector('.h24'), m=[...h.querySelectorAll('.h24-mid,#ctrl>*')].map(e=>e.getBoundingClientRect()).filter(r=>r.height>20&&r.width>60).map(r=>r.top); if(m.length) h.style.setProperty('--tvd',Math.round(h.getBoundingClientRect().bottom-Math.min(...m))+'px'); } }
drawRace=(function(orig){ return function(){ orig(); if(!RACE||!document.getElementById('lbt')) return; duelUI(); tvLine(); tvRepUI();
  if(RACE.done){ const r=document.querySelector('#ctrl .res'); if(r&&!r.querySelector('.tv-hl')&&tvBest().length) r.querySelector('button.primary')?.insertAdjacentHTML('beforebegin',`<button class="tv-hl" onclick="tvHighlights()">Se höjdpunkterna</button>`); } }; })(drawRace);
if(window.speechSynthesis) speechSynthesis.getVoices();
