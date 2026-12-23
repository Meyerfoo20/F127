// ================= F1 27 Manager – rullande prispengar per race =================
// Varje race betalas: FOM-andel (efter konstruktörsplacering) + resultatpengar per bil + prestationsbonus
// när en bil slutar före vad bilens prestanda "borde" ge. Håller kassan flytande hela säsongen.
const POS_MONEY = [1.6,1.3,1.1,0.95,0.85,0.75,0.65,0.58,0.5,0.44,0.38,0.33,0.29,0.25,0.22,0.19,0.16,0.14,0.12,0.1,0.08,0.06];
function fomShare(pos){ return +(2.6 - (pos-1)*0.1).toFixed(2); }          // P1 €2.6M … P11 €1.6M
function payoutFor(teamId){
  if(!RACE || !RACE.result) return null;
  const t=T(teamId), cpos=constructorOrder().findIndex(x=>x.id===teamId)+1;
  const tr=track(), rank=Object.values(S.teams).sort((a,b)=>carPerf(b,tr)-carPerf(a,tr)).findIndex(x=>x.id===teamId)+1;
  const expected = rank*2-0.5;                                             // väntad placering utifrån bilens fart här
  const cars=t.drivers.map(id=>{ const i=RACE.result.indexOf(id), fin=i<RACE.finishers; const pos=fin?i+1:null;
    const res=fin?POS_MONEY[i]||0:0; const beat=fin?Math.max(0,expected-pos):0; const bonus=+(beat*0.12).toFixed(2);
    return {id,pos,res,bonus}; });
  const fom=fomShare(cpos), res=cars.reduce((s,c)=>s+c.res,0), bonus=cars.reduce((s,c)=>s+c.bonus,0);
  return {fom,res,bonus,total:+(fom+res+bonus).toFixed(2),cars,cpos,rank,expected};
}
closeWeekend = (function(orig){ return function(){
  const p=payoutFor(S.teamId); const tr=track(), rd=S.round;
  orig();
  if(p){ S.money+=p.total; S.lastIncome={...p, gp:tr.country, round:rd};
    S.incomeHist=(S.incomeHist||[]).concat([{r:rd,s:S.season,v:p.total}]).slice(-30);
    news(`💶 Prispengar ${tr.country} GP: ${M(p.total)} (FOM-andel ${M(p.fom)}, resultat ${M(p.res)}${p.bonus?`, prestationsbonus ${M(p.bonus)}`:''}).`);
    toast(`💶 +${M(p.total)} i prispengar`); save(); render(); }
}; })(closeWeekend);

// visa intäkten direkt i resultatpanelen efter målgång
drawRace = (function(orig){ return function(){
  orig(); if(!RACE || !RACE.done || RACE.sprint) return;
  const box=document.querySelector('#ctrl .res'); if(!box || box.querySelector('.payout')) return;
  const p=payoutFor(S.teamId); if(!p) return;
  const el=document.createElement('div'); el.className='payout';
  el.innerHTML=`<h4>💶 Prispengar detta race</h4>
    <div class="po-r"><span>FOM-andel (P${p.cpos} konstruktör)</span><b>${M(p.fom)}</b></div>
    ${p.cars.map(c=>`<div class="po-r"><span>${D(c.id).name.split(' ').slice(-1)} – ${c.pos?'P'+c.pos:'DNF'}</span><b>${M(c.res)}</b></div>${c.bonus?`<div class="po-r bonus"><span>↳ Prestationsbonus (slog bilens förväntan)</span><b>+${M(c.bonus)}</b></div>`:''}`).join('')}
    <div class="po-r tot"><span>Totalt</span><b>+${M(p.total)}</b></div><small>+ sponsorintäkt ${M(myTeam().sponsor)} och poängbonus</small>`;
  box.insertBefore(el, box.querySelector('button'));
}; })(drawRace);

// ekonomisidan: senaste racet + prisskala
screens.finance = (function(orig){ return function(){
  const tm=myTeam(), li=S.lastIncome, hist=(S.incomeHist||[]).filter(h=>h.s===S.season);
  const avg=hist.length?hist.reduce((s,h)=>s+h.v,0)/hist.length:0, mx=Math.max(1,...hist.map(h=>h.v));
  const cpos=constructorOrder().findIndex(x=>x.id===S.teamId)+1;
  const extra=`<div class="grid2"><section class="card"><h2>Prispengar per race</h2>
    ${li?`<div class="po-big"><small>Senaste: ${li.gp} GP</small><b>+${M(li.total)}</b></div>
      <div class="po-r"><span>FOM-andel (P${li.cpos})</span><b>${M(li.fom)}</b></div>${li.cars.map(c=>`<div class="po-r"><span>${D(c.id).name.split(' ').slice(-1)} – ${c.pos?'P'+c.pos:'DNF'}</span><b>${M(c.res+c.bonus)}</b></div>`).join('')}`:'<p class="sub">Inga race körda ännu.</p>'}
    ${hist.length?`<div class="po-hist">${hist.map(h=>`<i title="${(TRACKS[h.r]||{}).country||''}: ${M(h.v)}" style="height:${h.v/mx*100}%"></i>`).join('')}</div><p class="small">Snitt denna säsong: <b>${M(avg)}</b> per race</p>`:''}</section>
   <section class="card"><h2>Så betalas prispengarna</h2>
    <div class="po-r"><span>FOM-andel varje race</span><b>${M(fomShare(1))} (P1) … ${M(fomShare(11))} (P11)</b></div>
    <div class="po-r"><span>Din nuvarande FOM-andel (P${cpos})</span><b>${M(fomShare(cpos))}</b></div>
    <div class="po-scale">${POS_MONEY.slice(0,20).map((v,i)=>`<div><small>P${i+1}</small><b>${v.toFixed(2)}</b></div>`).join('')}</div>
    <p class="small">Resultatpengar per bil i €M. Prestationsbonus: €0.12M per placering en bil slutar före vad bilens prestanda på banan förväntar. Bryter en bil blir det inga resultatpengar.</p></section></div>`;
  return orig().replace('<div class="grid2">', extra+'<div class="grid2">');
}; })(screens.finance);
