// ================= F1 27 Manager – Teamradio i racet =================
// Dina förare och ingenjören pratar ofta, andra förare hörs ibland. Vissa meddelanden går att svara på.
const surname = d => d.name.split(' ').slice(-1)[0];

function rOrder(){ return RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t); }
function rRadio(id, txt, o={}){
  if(!RACE) return; RACE.radio=RACE.radio||[];
  const m={ n:(RACE._rn=(RACE._rn||0)+1), lap:RACE.lap, id, txt, who:o.who||'driver', kind:o.kind||'', mine:D(id)&&D(id).team===S.teamId, act:o.act||null, done:false };
  RACE.radio.unshift(m); RACE.radio=RACE.radio.slice(0,40);
  if(m.mine && m.act) RACE._bubble=m.n;
  return m;
}
function rCool(c,key,laps){ c._rc=c._rc||{}; if(c._rc[key]!=null && RACE.lap-c._rc[key]<laps) return false; c._rc[key]=RACE.lap; return true; }

// ---------- svar på radiomeddelanden ----------
const R_ACT={
  box(m){ const c=RACE.cars.find(x=>x.id===m.id); if(c&&!c.out){ pitOrder(m.id, scSuggest(m.id)); rRadio(m.id,`Okej, box box. Vi tar ${COMPOUNDS[c.pitNext||scSuggest(m.id)].n.toLowerCase()}.`,{who:'eng'}); } },
  stay(m){ rRadio(m.id,'Vi stannar ute. Håll däcken vid liv, du klarar det.',{who:'eng'}); const c=RACE.cars.find(x=>x.id===m.id); if(c) c.mode=2; },
  attack(m){ setMode(m.id,0); rRadio(m.id,'Strat-läge 1, allt du har. Kör!',{who:'eng'}); },
  save(m){ setMode(m.id,2); rRadio(m.id,'Negativt, spara däcken. Vi behöver dem i slutet.',{who:'eng'}); },
  defend(m){ setMode(m.id,0); rRadio(m.id,'Försvara positionen, full batteri på rakorna.',{who:'eng'}); },
  letgo(m){ setMode(m.id,2); rRadio(m.id,'Släpp honom inte för lätt, men tänk på däcken. Vår kamp är inte mot honom.',{who:'eng'}); },
  swap(m){ const a=RACE.cars.find(x=>x.id===m.mate), b=RACE.cars.find(x=>x.id===m.id); if(a&&b&&!a.out&&!b.out&&a.t<b.t){ const t=a.t; a.t=b.t+0.35; b.t=t; D(a.id).morale=clamp(D(a.id).morale-5,20,100); D(b.id).morale=clamp(D(b.id).morale+3,20,100);
      rRadio(a.id,`${surname(D(b.id))} är snabbare, vi byter plats. Släpp förbi honom i nästa sväng.`,{who:'eng'}); rRadio(a.id,pick(['…uppfattat. Men vi pratar om det här efteråt.','Seriöst? Okej… okej.','Jag förstår. Men ge mig tillbaka platsen om han inte drar iväg.']),{kind:'bad'}); storeGaps(); } },
  race(m){ const b=D(m.id); b.morale=clamp(b.morale-2,20,100); rRadio(m.id,'Ni får köra, men inga risker mot varandra. Rena racing.',{who:'eng'}); },
  calm(m){ const d=D(m.id); d.morale=clamp(d.morale+2,20,100); rRadio(m.id,'Vi har sett det, vi tar det med stewarderna. Fokusera på racet.',{who:'eng'}); },
  push(m){ const d=D(m.id); d.morale=clamp(d.morale+1,20,100); rRadio(m.id,'Bra jobbat, fortsätt så. Det här är ditt race.',{who:'eng'}); },
};
function rAct(n,k){ const m=(RACE.radio||[]).find(x=>x.n===n); if(!m||m.done) return; m.done=true; m.chosen=k; if(RACE._bubble===n) RACE._bubble=null; (R_ACT[k]||(()=>{}))(m); drawRace(); }

// ---------- vad som sägs efter varje varv ----------
function rAfterLap(snap){
  if(!RACE || RACE.fastSim) return;
  const ord=rOrder(), posOf=id=>ord.findIndex(c=>c.id===id)+1, lapsLeft=RACE.laps-RACE.lap;
  const fl=Math.min(...RACE.cars.filter(c=>c.best&&c.best<900).map(c=>c.best));
  const mine=myTeam().drivers.map(id=>RACE.cars.find(c=>c.id===id)).filter(Boolean);
  let budget=2;                       // max meddelanden från dina förare per varv
  const say=(c,txt,o)=>{ if(budget<=0) return false; budget--; rRadio(c.id,txt,o); return true; };

  // start
  if(RACE.lap===1) mine.forEach(c=>{ const p0=c.gridPos+1, p=posOf(c.id); if(c.out) return;
    if(p<p0-1) say(c,pick([`Bra start! Vi vann ${p0-p} platser.`,'JA! Vilken start! P'+p+'!',`Fick ett bra hjulspinn, upp till P${p}.`]),{kind:'good'});
    else if(p>p0+1) say(c,pick(['Fick för mycket hjulspin i starten.','Jag blev klämd i sväng 1, tappade allt.',`Dålig start, P${p}. Ledsen killar.`]),{kind:'bad'}); });

  mine.forEach(c=>{
    const d=D(c.id), s=snap[c.id]||{}, p=posOf(c.id); if(!c.out && p<=0) return;
    // avbrott
    if(c.out && !s.out){ say(c,pick(['Jag har tappat kraften… stannar.','Nej nej nej! Något är trasigt!','Det är över. Bilen är död.','Jag har ingen drivning!']),{kind:'bad'}); return; }
    if(c.out) return;
    // omkörningar
    if(s.pos && p<s.pos && c.pitLap!==RACE.lap && rCool(c,'ot',2)){ const vic=ord[p]; say(c,pick([`JAAA! Förbi ${vic?surname(D(vic.id)):''}!`,'Snyggt in i sväng 1, han hade ingen chans.',`P${p}! Kom igen!`,'Sent på bromsen – och förbi!']),{kind:'good',act:p<=3?[['push','Bra jobbat!']]:null}); }
    else if(s.pos && p>s.pos && c.pitLap!==RACE.lap && rCool(c,'lost',2)){ const by=ord[p-2]; say(c,pick([`${by?surname(D(by.id)):'Han'} tryckte ut mig från banan!`,'Han hade så mycket mer fart på rakan.','Jag kunde inte försvara mig, däcken är slut.','Han dök in från ingenstans!']),{kind:'bad',act:[['calm','Vi tittar på det'],['save','Spara däck – ta honom senare']]}); }
    // depåstopp
    if(c.pitLap===RACE.lap){ rRadio(c.id,'Box, box. Box denna varv.',{who:'eng'}); if(Math.random()<0.6) say(c,pick(['Bra stopp, killar!','Snabbt stopp, tack!','Hur blev det ut? Var kommer jag ut?','Vem ligger bakom mig nu?']),{}); return; }
    // straff
    if((c.penT||0)>(s.penT||0)){ say(c,pick(['VAD?! Det var inte mitt fel!','Ett straff? Han svängde in i mig!','Seriöst? Det där är ett skämt.']),{kind:'bad',act:[['calm','Fokusera på racet']]}); return; }
    // snabbaste varv
    if(c.last && c.last<=fl+1e-6 && c.last===c.best && RACE.lap>3 && rCool(c,'fl',6)){ rRadio(c.id,`Snabbaste varvet i racet! ${fmt(c.last)}.`,{who:'eng',kind:'good'}); }
    // däck
    if(c.wear>=72 && !c.pitNext && lapsLeft>3 && rCool(c,'tyre',5)){ say(c,pick(['Däcken är helt slut, jag har inget grepp!','Framdäcken grainar, jag tappar massor.','Bakdäcken är borta. Hur länge till?','Jag glider överallt, vi måste boxa!']),{kind:'warn',act:[['box','Boxa nu'],['stay','Håll ut']]}); }
    else if(c.wear>=50 && c.wear<58 && rCool(c,'tyre1',12)) say(c,pick(['Däcken börjar gå nu.','Märker att greppet går ner lite.','Lite understyrning nu, däcken tappar.']),{});
    // jagar bilen framför
    const ahead=ord[p-2], behind=ord[p];
    if(ahead && c.t-ahead.t<1.0){ c._close=(c._close||0)+1; } else c._close=0;
    if(c._close>=2 && ahead && D(ahead.id).team!==S.teamId && rCool(c,'drs',6)) say(c,pick([`Jag är i DRS bakom ${surname(D(ahead.id))}. Ge mig allt!`,'Han är långsam i sektor 3, jag kan ta honom.','Jag är snabbare men kommer inte förbi. Mer batteri?']),{act:[['attack','Attack-läge'],['save','Spara däck']]});
    if(c._close>=5 && ahead && D(ahead.id).team!==S.teamId && rCool(c,'stuck',8)) say(c,pick(['Jag sitter fast bakom honom, han är så snabb på rakorna.','Det här är omöjligt, jag förstör däcken i luften bakom honom.']),{kind:'warn',act:[['box','Underskär – boxa'],['save','Vänta, spara däck']]});
    // jagas
    if(behind && behind.t-c.t<0.8 && D(behind.id).team!==S.teamId && rCool(c,'def',5)) rRadio(c.id,`${surname(D(behind.id))} är i DRS bakom dig, ${(behind.t-c.t).toFixed(1)} s.`,{who:'eng',kind:'warn',act:[['defend','Försvara'],['letgo','Spara däck']]});
    // stallkamrat bakom och snabbare
    const mate=ord.find(x=>x.id!==c.id && D(x.id).team===S.teamId);
    if(mate && ahead && ahead.id===mate.id && c.t-mate.t<1.3 && c.last && mate.last && c.last<mate.last-0.3 && rCool(c,'swap',8))
      { const m=say(c,`Jag är snabbare än ${surname(D(mate.id))}! Låt mig förbi så kan jag jaga.`,{kind:'warn',act:[['swap','Byt plats'],['race','Låt dem köra']]}); if(m&&RACE.radio[0]) RACE.radio[0].mate=mate.id; }
    // ingenjörens information
    if(RACE.lap>2 && rCool(c,'info',ri(6,9)) && Math.random()<0.75){
      const n=typeof nextStop==='function'?nextStop(c.id):null;
      const opts=[];
      if(ahead) opts.push(`Gap till ${surname(D(ahead.id))} är ${(c.t-ahead.t).toFixed(1)} s${c.last&&ahead.last?`, du är ${Math.abs(c.last-ahead.last).toFixed(1)} ${c.last<ahead.last?'snabbare':'långsammare'} per varv`:''}.`);
      if(behind) opts.push(`${surname(D(behind.id))} ligger ${(behind.t-c.t).toFixed(1)} s bakom.`);
      if(n && n.lap-RACE.lap>0 && n.lap-RACE.lap<12) opts.push(`Plan A, box om ungefär ${n.lap-RACE.lap} varv för ${COMPOUNDS[n.c].n.toLowerCase()}.`);
      if(c.mode===0) opts.push('Bra tempo, men tänk på däcken i sektor 2.');
      opts.push(`Varvtiderna ser bra ut, ${c.last&&c.last<900?fmt(c.last):''}. Fortsätt så.`,'Tänk på lift and coast in i sväng 11.','Bromstemperaturerna ser okej ut.');
      rRadio(c.id,pick(opts),{who:'eng'});
    }
  });

  // väder
  const rainNow=S.weekend.weather.rain, soon=typeof raceWeatherAt==='function'?raceWeatherAt(RACE.lap+2):null;
  if(soon!=null && soon>0.25 && rainNow<0.15 && !RACE._rainTold){ RACE._rainTold=RACE.lap; const c=mine.find(x=>!x.out); if(c) rRadio(c.id,pick(['Det börjar droppa i sektor 2!','Jag känner regn på visiret.','Det är mörka moln över sista sektorn.']),{kind:'warn'}); }
  if(rainNow<0.1 && RACE._rainTold && RACE.lap-RACE._rainTold>8) RACE._rainTold=0;

  // safety car
  if((RACE.sc||RACE.vsc) && !snap._sc){ const c=mine.find(x=>!x.out); if(c) rRadio(c.id,RACE.sc?'Safety car, safety car. Håll deltat positivt.':'VSC utlöst, håll deltat.',{who:'eng',kind:'warn'}); }
  if(!(RACE.sc||RACE.vsc) && snap._sc){ const c=mine.find(x=>!x.out); if(c) rRadio(c.id,'Safety car går in det här varvet. Värm däcken, var redo!',{who:'eng'}); }

  // andra förare (ibland)
  ord.slice(0,12).forEach((c,i)=>{ const d=D(c.id), s=snap[c.id]||{}; if(d.team===S.teamId) return;
    if(c.out && !s.out && Math.random()<0.8) rRadio(c.id,pick(['Bilen är död. Det är över.','Nej! Motorn!','Jag är i väggen, förlåt killar.']),{who:'other',kind:'bad'});
    else if(s.pos && i+1<s.pos && i<3 && c.pitLap!==RACE.lap && Math.random()<0.25) rRadio(c.id,pick(['Ja! Kom igen!','Förbi! Bra tryck nu.','Snyggt, vi är tillbaka på pallen.']),{who:'other',kind:'good'});
    else if(s.pos && i+1>s.pos && i<6 && c.pitLap!==RACE.lap && Math.random()<0.18) rRadio(c.id,pick(['Han körde mig av banan! Det måste vara ett straff!','Vad gör han?! Han flyttade sig i bromszonen!','Jag har inget grepp alls med de här däcken.','Det här är löjligt.']),{who:'other',kind:'bad'});
    else if(c.wear>75 && Math.random()<0.04) rRadio(c.id,pick(['Däcken är döda, varför är jag fortfarande ute?','Ingen balans alls. Hur många varv till?']),{who:'other'});
  });

  // målgång
  if(RACE.done && !RACE._rfin){ RACE._rfin=1; mine.forEach(c=>{ if(c.out) return; const p=posOf(c.id);
    rRadio(c.id,p===1?pick(['VI VANN!!! JAAA! Tack allihop, vilken bil!','Vinst! Det här är för hela teamet!']):p<=3?pick([`P${p}, pallen! Underbart jobbat, killar!`,'Pallen! Tack för bilen idag!']):p<=10?pick([`P${p}, poäng i dag. Bra strategi.`,`Bra jobbat, P${p}. Vi tar det.`]):pick([`P${p}… inte vår dag. Vi kommer tillbaka.`,'Tufft race. Vi måste förstå tempot.']),{kind:p<=3?'good':p<=10?'':'bad'}); }); }
}

simLap = (function(orig){ return function(){
  if(!RACE) return orig();
  const ord=rOrder(), snap={_sc:!!(RACE.sc||RACE.vsc)};
  RACE.cars.forEach(c=>{ snap[c.id]={pos:ord.findIndex(x=>x.id===c.id)+1, out:c.out, penT:c.penT||0}; });
  const r=orig.apply(this,arguments);
  try{ rAfterLap(snap); }catch(e){ console.error('radio',e); }
  return r;
}; })(simLap);

// ---------- uppritning: radiolista + pratbubbla på kartan ----------
function rLine(m){ const d=D(m.id), col=teamColor(d.team), who=m.who==='eng'?`<em>Ingenjör → ${code3(d)}</em>`:`<b style="color:${col}">${code3(d)}</b>`;
  return `<li class="rr ${m.kind} ${m.mine?'me':''} ${m.who}" style="--tc:${col}"><small>V${m.lap}</small>${m.who==='eng'?'<i class="rr-ic">🎧</i>':'<i class="rr-ic">📻</i>'}<span>${who} ${m.txt}${m.act&&!m.done?`<span class="rr-act">${m.act.map(([k,t])=>`<button class="sm" onclick="rAct(${m.n},'${k}')">${t}</button>`).join('')}</span>`:m.chosen?`<span class="rr-ch">✔ ${m.act.find(a=>a[0]===m.chosen)[1]}</span>`:''}</span></li>`; }
drawRace = (function(orig){ return function(){
  orig(); if(!RACE) return;
  // radiolista i högerkolumnen
  const side=document.querySelector('.side .logbox'); if(side && !document.getElementById('rradio')){ side.insertAdjacentHTML('beforebegin','<div class="logbox rbox"><h3>Teamradio</h3><ul id="rradio"></ul></div>'); }
  const ul=document.getElementById('rradio'); if(ul){ const h=(RACE.radio||[]).filter(m=>m.mine||m.who==='other').slice(0,25).map(rLine).join('')||'<li class="rr"><span>Radion är tyst…</span></li>'; if(ul._h!==h){ ul._h=h; ul.innerHTML=h; } }
  // pratbubbla för senaste meddelandet från dina förare
  const mz=document.querySelector('.mapzone'); if(!mz) return; let bb=document.getElementById('rbubble'); if(!bb){ mz.insertAdjacentHTML('beforeend','<div id="rbubble"></div>'); bb=document.getElementById('rbubble'); }
  const m=(RACE.radio||[]).find(x=>x.mine && x.who!=='eng' && RACE.lap-x.lap<=1) || (RACE.radio||[]).find(x=>x.n===RACE._bubble&&!x.done);
  const show=m && (!m.act||!m.done||RACE.lap-m.lap<1) && RACE.lap-m.lap<=1;
  const h=show?`<div class="rb ${m.kind}" style="--tc:${teamColor(D(m.id).team)}">${helmetSVG(D(m.id),34)}<div><small>📻 ${D(m.id).name} · varv ${m.lap}</small><p>”${m.txt}”</p>${m.act&&!m.done?`<div class="rr-act">${m.act.map(([k,t])=>`<button class="sm ${k==='box'||k==='attack'||k==='swap'||k==='defend'?'primary':''}" onclick="rAct(${m.n},'${k}')">${t}</button>`).join('')}</div>`:''}</div></div>`:'';
  if(bb._h!==h){ bb._h=h; bb.innerHTML=h; }
}; })(drawRace);
