// ================= F1 27 Manager – kval- och racefördjupning =================
// Kval: hinner-över-linjen, släpvind med lagkamraten, förarnas reaktioner, parc fermé.
// Race: undercut-prognos, skador, stewards-utredningar, intervjuer och pressreaktioner efter racet.
const qq = t => `”${t}”`;

/* ===================== KVAL ===================== */
// 2 + 4: marginal till flaggan och släpvind-knapp i förarpanelen
q4Panel = (function(orig){ return function(id,X){
  const parts=orig(id,X); const L=QLIVE, r=L&&L.mr[id]; if(!r) return parts;
  const now=L.clock, dur=L.sim.dur, od={charge:1.75,normal:1.4,push:1.15}[r.outMode], s2=m=>Math.round(m*60);
  let line='';
  if(r.ph==='gar'){ const last=dur-od-now; line= last>0 ? `<div class="fx-flag ${last<1?'warn':''}">⏱ Sista chans att gå ut om <b>${q5clk(last)}</b></div>` : `<div class="fx-flag bad">🏁 För sent att gå ut</div>`; }
  else if(r.ph==='out'||r.ph==='cool'){ const m=s2(dur-r.t1); line= m>=0 ? `<div class="fx-flag ${m<6?'warn':'ok'}">✔ Hinner över linjen: <b>${m} s</b> marginal</div>` : `<div class="fx-flag bad">✖ Hinner inte – ${-m} s för sent</div>`; }
  else if(r.ph==='fly'){ line= r.t0<=dur ? `<div class="fx-flag ok">✔ Varvet räknas${r.towFrom?` · släpvind från ${code3(D(r.towFrom))}`:''}</div>` : ''; }
  parts[1]+=line;
  const mate=myTeam().drivers.find(x=>x!==id && L.mr[x]);
  if(mate && r.ph==='gar' && L.mr[mate].ph==='gar' && now+od+0.05<=dur && !q4Red(now))
    parts[3]+=`<button class="sm fx-tow" onclick="q4Tow('${id}','${mate}')">🌬 Ge släpvind åt ${code3(D(mate))}</button>`;
  return parts;
}; })(q4Panel);

function q4Tow(leader,follower){
  const L=QLIVE; if(!L) return; const a=L.mr[leader], b=L.mr[follower]; if(!a||!b||a.ph!=='gar'||b.ph!=='gar') return;
  b.outMode=a.outMode; b.release='now'; a.release='now';
  qSendOut(leader); if(a.ph!=='out') return;
  b.auto=b.auto||[]; b.auto.unshift({t:L.clock+0.025,tyre:b.next}); b.towFrom=leader; a.towing=follower;
  q4Radio(leader,`Vi kör i par. ${D(leader).name.split(' ').pop()} drar, ${D(follower).name.split(' ').pop()} ligger 1,5 s bakom för släpvinden.`);
  qDraw();
}
q4Sector = (function(orig){ return function(id,k){
  orig(id,k); const L=QLIVE, r=L&&L.mr[id]; if(!r||r.ph!=='fly'||!r.towFrom||k===1) return;
  const a=L.mr[r.towFrom]; if(!a||a.ph!=='fly') return; const dt=(r.t0-a.t0)*60;
  if(dt>0.3 && dt<3.5){ const g=rnd(0.08,0.18)*(0.6+track().p*0.8); r.sec[k]-=g; if(k===0) q4Radio(id,`Släpvind från ${code3(D(r.towFrom))} – ungefär ${g.toFixed(2)} s i sektor ${k+1}.`,'good'); }
}; })(q4Sector);

// 5: förarnas egna reaktioner
q4Finish = (function(orig){ return function(id){
  const L=QLIVE, r=L.mr[id], before=qState().best[id];
  const bad=r.bad, laps0=r.laps; orig(id);
  if(!QLIVE || r.laps===laps0) return; const X=qState(), b=X.best[id], s=L.sim.session;
  const ord=Object.entries(X.best).sort((a,c)=>a[1]-c[1]), p=ord.findIndex(x=>x[0]===id)+1;
  let t, kind='';
  if(bad) { t=pick(['Förlåt killar, jag tappade bakvagnen.','Jag var för optimistisk i bromszonen.','Det var mitt fel. Jag pressade för mycket.']); kind='bad'; }
  else if(r.lastOk===false) { t=pick(['Va?! Jag var innanför linjen!','Track limits? Seriöst?','Nej… det var mitt bästa varv.']); kind='bad'; }
  else if(b && (!before || b<before)){
    if(p===1) { t=pick(['JA! Vilket varv! Allt satt!','Woooo! Bilen var fantastisk där!','Det där var nästan perfekt.']); kind='good'; }
    else if(s<2 && p>QCUT[s]) { t=pick(['Det finns mer, jag tappade lite i sista sektorn.','Bilen glider för mycket. Ge mig ett försök till.']); kind='warn'; }
    else t=pick(['Bra varv. Det finns lite mer i sektor 2.','Okej, bra start. Vi bygger på det.','Rent varv, bra jobbat med däcken.']);
  } else t=pick(['Jag tappade det i sista chikanen.','Däcken var inte i fönstret.','Ingen förbättring, jag hade trafik på utvarvet.']);
  q4Radio(id,qq(t),kind);
  r.towFrom=null; r.towing=null;
}; })(q4Finish);

// 6: parc fermé efter Q3
qApply = (function(orig){ return function(sim){
  const r=orig(sim);
  if(sim && sim.session===2) setTimeout(fxParcFerme,700);
  return r;
}; })(qApply);
function fxParcFerme(){
  if(!S||!S.weekend||!S.weekend.quali||RACE||S.weekend.stage!=='quali'||document.getElementById('uim')) return; const q=S.weekend.quali;
  const top=Object.keys(q.times).filter(id=>q.times[id]&&q.times[id][2]&&q.times[id][2]<900).sort((a,b)=>q.times[a][2]-q.times[b][2]).slice(0,3);
  if(!top.length) return; const pole=D(top[0]), minePole=pole.team===S.teamId;
  const quote=(d,i)=>{ const mine=d.team===S.teamId;
    return i===0?pick([`Vilket varv! Bilen kändes fantastisk${mine?' hela helgen':''}. Nu ska vi göra jobbet i morgon.`,'Jag satte ihop allt i sista försöket. Otroligt stolt över teamet.','Det var nervöst, men vi gjorde det när det gällde.'])
      :i===1?pick(['Så nära. Jag tappade en tiondel i sista sektorn.','Bra position för racet, vi har bra långkörningstempo.','Andra raden hade varit en besvikelse, så första raden är bra.'])
      :pick(['P3 är okej. Starten blir viktig.','Vi saknade lite grepp, men racet är i morgon.','Jag är nöjd med varvet, mer fanns inte.']); };
  uiModal({sub:'PARC FERMÉ',title:minePole?`🏆 POLE POSITION – ${pole.name}!`:`Pole för ${pole.name}`,cls:'fxpf'+(minePole?' mine':''),
    html:`${minePole?'<div class="fx-conf">'+Array.from({length:40},(_,i)=>`<i style="left:${Math.random()*100}%;animation-delay:${Math.random()*1.5}s;background:${['#e10600','#ffd400','#fff',myTeam().color][i%4]}"></i>`).join('')+'</div>':''}
    <div class="fx-top3">${top.map((id,i)=>{ const d=D(id); return `<div class="fx-p p${i+1} ${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><span class="fx-pos">P${i+1}</span>${faceHTML(d,84)}<b>${d.name}</b><small>${T(d.team).name}</small><em>${fmt(q.times[id][2])}${i?` <u>+${(q.times[id][2]-q.times[top[0]][2]).toFixed(3)}</u>`:''}</em><p>${qq(quote(d,i))}</p></div>`; }).join('')}</div>`,
    buttons:[{t:'Vidare',cls:'primary'}]});
}

/* ===================== RACE ===================== */
// 11 + 14: skador och stewards (ligger innanför radio-lagret så att radion reagerar på besluten)
simLap = (function(orig){ return function(){
  if(!RACE) return orig();
  const pen={}, tlw={}; RACE.cars.forEach(c=>{ pen[c.id]=c.penT||0; tlw[c.id]=c.tlw||0; });
  const logBefore=RACE.log.length;
  const r=orig.apply(this,arguments);
  if(!RACE) return r;
  RACE.inv=RACE.inv||[];
  const ord=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  // stewards: kollisioner och osäkra utsläpp utreds istället för att dömas direkt
  RACE.cars.forEach(c=>{ const d=(c.penT||0)-pen[c.id]; if(d<=0) return;
    if((c.tlw||0)!==tlw[c.id]) return;                         // banbegränsningar döms direkt
    c.penT-=d; const why=d>=10?'kollision':'osäker utsläppning';
    const nm=D(c.id).name, idx=RACE.log.slice(0,Math.max(1,RACE.log.length-logBefore+1)).findIndex(l=>l.includes(nm)&&l.includes('straff'));
    const txt=`<li><small>V${RACE.lap}</small> 🔎 Incident noterad: ${nm} – ${why}. Under utredning.</li>`;
    if(idx>=0) RACE.log[idx]=txt; else RACE.log.unshift(txt);
    const inv={id:c.id,pen:d,why,decide:RACE.lap+ri(2,4),argue:false,n:Math.random()}; RACE.inv.push(inv);
    if(why==='kollision'){ const i=ord.indexOf(c), vic=ord[i+1]||ord[i-1]; if(vic) fxDamage(vic,c,true); }
    if(D(c.id).team===S.teamId && typeof rRadio==='function') rRadio(c.id,`Incidenten med dig är under utredning (${why}).`,{who:'eng',kind:'warn',act:[['argue','Argumentera med stewarderna'],['accept','Acceptera']]});
  });
  RACE.inv.filter(v=>!v.done && RACE.lap>=v.decide).forEach(fxDecide);
  // skador i närkamper
  if(!RACE.sc && !RACE.vsc) for(let i=1;i<ord.length;i++){ const a=ord[i-1], b=ord[i]; if(b.t-a.t<0.5 && Math.random()<(b.mode===0?0.006:0.0035)) fxDamage(b,a,false); }
  // skadans effekt och reparation i depån
  RACE.cars.forEach(c=>{ if(c.out||!c.dmg) return;
    if(c.pitLap===RACE.lap){ c.t+=4.2; rlog(`🔧 ${D(c.id).name} får ny framvinge (+4 s i depån).`); if(D(c.id).team===S.teamId&&typeof rRadio==='function') rRadio(c.id,'Ny nos på. Balansen ska vara tillbaka nu.',{who:'eng',kind:'good'}); c.dmg=0; c.repair=false; return; }
    c.t+=c.dmg;
    if(D(c.id).team!==S.teamId && c.dmg>0.5 && !c.pitNext) c.pitNext=COMPOUNDS[c.tyre].dry?(RACE.laps-RACE.lap<20?'M':'H'):c.tyre;
  });
  return r;
}; })(simLap);

function fxDamage(c,other,contact){
  if(c.out||c.dmg) return; const d=D(c.id), o=other?D(other.id):null;
  c.dmg=+rnd(0.3,1.1).toFixed(2);
  if(d.team===S.teamId||RACE.cars.indexOf(c)<12) rlog(`💥 ${d.name} skadar framvingen${o?` efter kontakt med ${o.name}`:''} – tappar ${c.dmg.toFixed(1)} s/varv.`);
  if(d.team===S.teamId && typeof rRadio==='function') rRadio(c.id,pick(['Jag har skada på framvingen! Bilen understyr mycket.','Kontakt! Jag tror vi har förlorat en del av vingen.','Framvingen är skadad, jag har ingen front.']),{kind:'bad',act:[['repair','Boxa för ny nos'],['ignore','Kör vidare']]});
}
function fxDecide(v){
  v.done=true; const c=RACE.cars.find(x=>x.id===v.id); if(!c||c.out) return;
  const p=(v.why==='kollision'?0.62:0.78)-(v.argue?0.22:0); const d=D(v.id);
  if(Math.random()<p){ c.penT=(c.penT||0)+v.pen; rlog(`⚖️ Beslut: ${d.name} får ${v.pen} s straff – ${v.why}.`); }
  else { rlog(`✅ Beslut: ingen vidare åtgärd för ${d.name} (${v.why}).`); if(d.team===S.teamId&&typeof rRadio==='function') rRadio(v.id,'Ingen åtgärd från stewarderna. Bra jobbat, fokusera framåt.',{who:'eng',kind:'good'}); }
}
// nya radiosvar (R_ACT finns när racet körs)
function fxActs(){ if(typeof R_ACT==='undefined' || R_ACT.repair) return;
  R_ACT.repair=m=>{ const c=RACE.cars.find(x=>x.id===m.id); if(!c||c.out) return; c.repair=true; pitOrder(m.id,scSuggest(m.id)); rRadio(m.id,'Box denna varv, vi byter nos och däck.',{who:'eng'}); };
  R_ACT.ignore=m=>rRadio(m.id,'Vi kör vidare. Vi tittar på data och tar det vid nästa stopp.',{who:'eng'});
  R_ACT.argue=m=>{ const v=(RACE.inv||[]).find(x=>x.id===m.id&&!x.done); if(v) v.argue=true; rRadio(m.id,'Vi har skickat våra data och onboard till stewarderna.',{who:'eng'}); };
  R_ACT.accept=m=>rRadio(m.id,'Uppfattat. Vi väntar på beslutet.',{who:'eng'});
}
startRace = (function(orig){ return function(){ const r=orig.apply(this,arguments); fxActs(); return r; }; })(startRace);

// 10: undercut-/overcut-prognos + skadeinfo i förarkorten och tornet
function fxUndercut(c,ord){
  const tr=track(); const loss=(RACE.sc?tr.pit*0.45:RACE.vsc?tr.pit*0.6:tr.pit)+2.5+(c.penT||0);
  const tn=c.t+loss, others=ord.filter(x=>x!==c);
  const pos=others.filter(x=>x.t<tn).length+1, ahead=others.filter(x=>x.t<tn).pop(), behind=others.find(x=>x.t>=tn);
  const i=ord.indexOf(c), A=ord[i-1], fresh=Math.min(2.4,0.032*c.wear+0.35);
  let uc='';
  if(A && D(A.id).team!==S.teamId && c.t-A.t<4){ const net=(c.t-A.t)-fresh-0.3; uc= net<0?`<span class="g">Undercut mot ${code3(D(A.id))} fungerar (≈${(-net).toFixed(1)} s)</span>`:`<span class="r">Undercut mot ${code3(D(A.id))} räcker inte (saknas ${net.toFixed(1)} s)</span>`; }
  const B=ord[i+1]; let oc='';
  if(B && D(B.id).team!==S.teamId && B.t-c.t<4 && !c.pitNext){ const net=(B.t-c.t)-Math.min(2.4,0.032*B.wear+0.35)-0.3; if(net<0) oc=`<span class="r">⚠ ${code3(D(B.id))} kan undercutta dig om han boxar först</span>`; }
  return `<div class="fx-uc"><b>Boxa nu →</b> P${pos}${ahead?` · ${(tn-ahead.t).toFixed(1)} s bakom ${code3(D(ahead.id))}`:''}${behind?` · ${(behind.t-tn).toFixed(1)} s före ${code3(D(behind.id))}`:''}${uc?'<br>'+uc:''}${oc?'<br>'+oc:''}</div>`;
}
drawRace = (function(orig){ return function(){
  orig(); if(!RACE||RACE.done) return;
  const ord=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t);
  const cards=document.querySelectorAll('#ctrl .pw');
  myTeam().drivers.forEach((id,i)=>{ const el=cards[i], c=RACE.cars.find(x=>x.id===id); if(!el||!c||c.out) return;
    let h=''; if(c.dmg) h+=`<div class="fx-dmg">💥 Framvinge skadad: +${c.dmg.toFixed(1)} s/varv${c.repair||c.pitNext?' · byts vid stoppet':''}</div>`;
    const inv=(RACE.inv||[]).find(v=>v.id===id&&!v.done); if(inv) h+=`<div class="fx-inv">🔎 Under utredning: ${inv.why}${inv.argue?' · vi har argumenterat':''}</div>`;
    if(c.wear>22 || c.pitNext) h+=fxUndercut(c,ord);
    const box=el.querySelector('.fx-box')||el.appendChild(Object.assign(document.createElement('div'),{className:'fx-box'})); if(box._h!==h){ box._h=h; box.innerHTML=h; } });
  // tornet: skada/utredning
  const all=[...RACE.cars].sort((a,b)=>(a.out?1:0)-(b.out?1:0)||a.t-b.t);
  document.querySelectorAll('#lbt .tw-row').forEach((row,i)=>{ const c=all[i]; if(!c) return; const nm=row.querySelector('.tw-name'); if(!nm) return;
    nm.querySelectorAll('.fxb').forEach(e=>e.remove());
    if(c.dmg&&!c.out) nm.insertAdjacentHTML('beforeend','<em class="fxb dmg" title="Skadad framvinge">SKADA</em>');
    if((RACE.inv||[]).some(v=>v.id===c.id&&!v.done)) nm.insertAdjacentHTML('beforeend','<em class="fxb inv" title="Under utredning">🔎</em>'); });
}; })(drawRace);

// avgör kvarvarande utredningar vid målgång (före straffen läggs på sluttiden)
finishRace = (function(orig){ return function(){
  if(RACE) (RACE.inv||[]).filter(v=>!v.done).forEach(fxDecide);
  const facts=RACE?fxFacts():null;
  orig();
  if(facts) setTimeout(()=>fxInterviews(facts),1800);
}; })(finishRace);

/* ===================== 16: INTERVJUER OCH PRESS ===================== */
function fxFacts(){
  const ord=RACE.cars.filter(c=>!c.out).sort((a,b)=>a.t-b.t+(a.penT||0)-(b.penT||0));
  const radio=RACE.radio||[];
  const win=ord[0]?D(ord[0].id):null;
  return { win, track:track(), drivers:myTeam().drivers.map(id=>{ const c=RACE.cars.find(x=>x.id===id); const d=D(id);
    return { id, d, grid:c.gridPos+1, pos:c.out?null:ord.findIndex(x=>x.id===id)+1, out:c.out, pen:c.penT||0, pits:c.pits||0,
      fl:RACE.fastest&&RACE.fastest.id===id, swapped:radio.some(m=>m.chosen==='swap'&&(m.id===id||m.mate===id)), gaveWay:radio.some(m=>m.chosen==='swap'&&m.mate===id),
      dmg:radio.some(m=>m.id===id&&m.act&&m.act.some(a=>a[0]==='repair')), morale:d.morale }; }) };
}
function fxInterviews(f){
  const card=x=>{ const d=x.d, qs=[];
    if(x.out) qs.push(['Vad hände med bilen?', x.morale>55?'Vi hade ett tekniskt problem. Det gör ont, men teamet kommer att hitta orsaken.':'Det är frustrerande. Vi tappar poäng på saker vi inte kan styra.']);
    else if(x.pos===1) qs.push(['Grattis till segern! Hur känns det?', pick(['Otroligt. Bilen var fantastisk och strategin var perfekt.','Jag har inga ord. Tack till alla i fabriken.'])]);
    else if(x.pos<=3) qs.push([`Pallen från P${x.grid} på griden – nöjd?`, pick(['Absolut. Vi maximerade det vi hade i dag.','Det är ett bra resultat för teamet, men vi vill vinna.'])]);
    else if(x.pos<=10) qs.push([`P${x.pos} och poäng. Hur gick racet?`, x.pos<x.grid?`Bra race, vi vann ${x.grid-x.pos} platser. Strategin fungerade.`:'Det var ett tufft race. Vi fick ut poängen, men tempot räckte inte.']);
    else qs.push([`P${x.pos}, utanför poängen. Vad saknades?`, x.morale>50?'Vi hade inte tempot i dag. Vi måste analysera och komma tillbaka starkare.':'Ärligt talat förstår jag inte vad vi gjorde med strategin i dag.']);
    if(x.gaveWay) qs.push(['Du fick släppa förbi din stallkamrat. Var det rätt beslut?', x.morale>60?'Det var teamets beslut och jag respekterar det. Det handlar om teamets poäng.':'Jag tycker inte det. Vi ska prata om det internt, men jag är inte nöjd.']);
    else if(x.swapped) qs.push(['Teamet lät dig gå förbi din stallkamrat – hur ser du på det?','Jag var snabbare i det läget och teamet tog rätt beslut. Tack till honom.']);
    if(x.pen) qs.push([`Du fick ${x.pen} s straff. Rättvist?`, pick(['Jag har inte sett reprisen än, men det kändes hårt.','Jag tar det på mig. Det var för mycket den gången.'])]);
    if(x.dmg) qs.push(['Du skadade framvingen. Hur mycket kostade det?','Mycket. Bilen var svår att köra efter kontakten.']);
    if(x.fl) qs.push(['Du satte snabbaste varvet – en bonuspoäng?','Det visar att tempot finns där. Det är positivt inför nästa race.']);
    return `<div class="fx-iv" style="--tc:${teamColor(d.team)}"><div class="fx-ivh">${faceHTML(d,64)}<div><b>${d.name}</b><small>${x.out?'Utgick':'P'+x.pos} · startade P${x.grid}</small></div></div>${qs.slice(0,3).map(([q,a])=>`<p class="fx-q">${q}</p><p class="fx-a">${qq(a)}</p>`).join('')}</div>`; };
  // pressrubriker
  const H=[]; const tm=myTeam();
  if(f.win) H.push(f.win.team===S.teamId?`${f.win.name} vinner i ${f.track.name} – ${tm.name} firar`:`${f.win.name} tar segern i ${f.track.country}`);
  f.drivers.forEach(x=>{ if(x.gaveWay) H.push(`Stallorder i ${tm.name}: ${x.d.name} fick släppa förbi – spänning i garaget?`);
    if(x.out) H.push(`Bakslag för ${tm.name}: ${x.d.name} bröt racet`);
    else if(x.pos<=3 && x.grid>=8) H.push(`Imponerande av ${x.d.name}: från P${x.grid} till pallen`);
    if(x.pen>=10) H.push(`${x.d.name} straffad av stewarderna`); });
  const best=f.drivers.filter(x=>x.pos).sort((a,b)=>a.pos-b.pos)[0];
  if(best && best.pos>10 && H.length<3) H.push(`Tung dag för ${tm.name} – inga poäng i ${f.track.country}`);
  H.slice(0,4).forEach(h=>{ try{ news('📰 '+h); }catch(e){} });
  f.drivers.forEach(x=>{ if(x.gaveWay&&x.morale<60) x.d.morale=clamp(x.d.morale-3,20,100); });
  uiModal({sub:'EFTER RACET',title:'Intervjuer i mixed zone',cls:'fxivm',
    html:`<div class="fx-ivs">${f.drivers.map(card).join('')}</div><h4 class="fx-ph">Pressen skriver</h4><ul class="fx-press">${H.slice(0,4).map(h=>`<li>📰 ${h}</li>`).join('')}</ul>`,
    buttons:[{t:'Stäng',cls:'primary'}]});
}
