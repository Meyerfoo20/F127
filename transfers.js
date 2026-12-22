// ================= F1 27 Manager – AI-stallens förarmarknad =================
// Under säsongen: sällsynta byten när en förare klart underpresterar.
// Efter säsongen ("silly season"): minst 2 byten – värvningar uppåt, juniorbyten, fria agenter, pensioneringar.

const isAI = t => t && t.id!==S.teamId;
const LOCKED = { stroll:'astonmartin' };   // förare som inte lämnar sitt stall (ägarens son)
const carRank = id => Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a)).findIndex(t=>t.id===id)+1;
const freeAgents = () => Object.values(S.drivers).filter(d=>!d.team && !d.inAcademy && !d.reserveOf && !d.sickOf);
const usedNums = () => new Set(Object.values(S.drivers).map(d=>d.num));
function seatSwap(teamId, outId, inId){ const t=T(teamId); t.drivers[t.drivers.indexOf(outId)]=inId; }
function newContract(d, team){ d.contract=S.season+ri(1,3); d.morale=78; const tier=carRank(team); d.salary=+Math.max(d.salary, (overall(d)-72)*(tier<=4?2.2:tier<=7?1.2:0.7)).toFixed(1); }
function makeRookie(){
  let n; const u=usedNums(); do{ n=ri(2,99); }while(u.has(n));
  const id='rk'+S.season+'_'+n+'_'+ri(100,999);
  const base=ri(74,80);
  S.drivers[id]={id,name:pick(FIRST.filter(x=>!/a$/.test(x)))+' '+pick(LAST),nat:pick(['GBR','ITA','FRA','GER','ESP','NED','BRA','AUS','JPN','USA','SWE','DEN']),num:n,age:ri(19,21),
    pace:base+ri(-1,3),race:base-ri(0,3),tyre:base-ri(0,2),wet:base-ri(0,3),salary:0.8,team:null,points:0,wins:0,podiums:0,poles:0,morale:75,contract:0,results:[],rookie:true};
  return S.drivers[id];
}
function logMove(list, type, d, from, to, out, txt){ list.push({type, d:d.id, name:d.name, from, to, out:out?out.id:null, outName:out?out.name:null, txt}); news(txt); }

// ---------- Under säsongen ----------
function midSeasonMarket(){
  if(S.round<4 || S.round>19 || Math.random()>0.05) return;
  const cands=[];
  Object.values(S.teams).filter(isAI).forEach(t=>{
    const [a,b]=t.drivers.map(D); if(!a||!b||a.vikarie||b.vikarie) return;
    const [good,bad]= a.points>=b.points?[a,b]:[b,a];
    if(good.points-bad.points>=35 && overall(bad)<=overall(good)-2 && !LOCKED[bad.id]) cands.push({t,bad});
  });
  if(!cands.length) return;
  const {t,bad}=pick(cands); const rec=[];
  // juniorstallet först
  const sister = t.id==='redbull'?'racingbulls':t.id==='racingbulls'?'redbull':null;
  if(sister && isAI(T(sister))){
    const up=T(sister).drivers.map(D).sort((x,y)=>overall(y)-overall(x))[0];
    if(up && overall(up)>overall(bad)){ seatSwap(t.id,bad.id,up.id); seatSwap(sister,up.id,bad.id); up.team=t.id; bad.team=sister;
      logMove(rec,'swap',up,sister,t.id,bad,`🔄 Mitt i säsongen: ${t.name} flyttar upp ${up.name} från ${T(sister).name} – ${bad.name} går åt andra hållet.`); }
  }
  if(!rec.length){
    const fa=freeAgents().filter(d=>overall(d)>=overall(bad)+1).sort((x,y)=>overall(y)-overall(x))[0];
    if(!fa) return;
    seatSwap(t.id,bad.id,fa.id); fa.team=t.id; newContract(fa,t.id); bad.team=null; bad.contract=0;
    logMove(rec,'fa',fa,null,t.id,bad,`📰 Mitt i säsongen: ${t.name} petar ${bad.name} och skriver kontrakt med ${fa.name}.`);
  }
  S.midTransfers=(S.midTransfers||[]).filter(m=>m.s===S.season).concat(rec.map(r=>({...r,s:S.season,r:S.round})));
  toast(rec[0].txt.replace(/^\S+\s/,'')); save();
}
closeWeekend = (function(orig){ return function(){ orig(); try{ midSeasonMarket(); }catch(e){ console.warn(e); } }; })(closeWeekend);

// ---------- Efter säsongen ----------
function sillySeason(lastPts){
  const moves=[], moved=new Set(); const target=ri(2,4);
  const ai=Object.values(S.teams).filter(isAI);
  const score=d=>overall(d)+(lastPts[d.id]||0)/60;
  const ACADEMY={ beganovic:['ferrari','haas'], larsen:['ferrari','haas'] };   // juniorakademier: stallen föredrar sina egna talanger
  // 1) pensioneringar (40+ år)
  Object.values(S.drivers).forEach(d=>{
    if(d.age<40 || (d.team && !isAI(T(d.team)))) return;
    if(Math.random() < (d.age>=45?0.6:0.35)){
      const team=d.team?T(d.team):null;
      news(`👋 ${d.name} avslutar karriären efter ${d.age-17} år i racing.`);
      if(team){
        const rep=freeAgents().filter(x=>x.id!==d.id && x.age<40).sort((x,y)=>score(y)-score(x))[0] || makeRookie();
        seatSwap(team.id,d.id,rep.id); rep.team=team.id; newContract(rep,team.id); moved.add(rep.id);
        logMove(moves,'retire',rep,null,team.id,d,`✍️ ${team.name} ersätter ${d.name} med ${rep.name}.`);
      }
      delete S.drivers[d.id];
    }
  });
  // 2) värvningar, juniorbyten och fria agenter tills målet är nått
  let guard=0;
  while(moves.length<target && guard++<40){
    const r=Math.random();
    if(r<0.45){ // toppstall värvar en förare från ett klart sämre stall
      const buyer=pick(ai.filter(t=>carRank(t.id)<=6)); if(!buyer) continue;
      const weak=buyer.drivers.map(D).sort((x,y)=>score(x)-score(y))[0]; if(!weak || moved.has(weak.id) || LOCKED[weak.id]===buyer.id) continue;
      const star=Object.values(S.drivers).filter(d=>d.team && d.team!==buyer.id && isAI(T(d.team)) && !LOCKED[d.id] && carRank(d.team)-carRank(buyer.id)>=2
          && !moved.has(d.id) && overall(d)>=overall(weak)+2 && d.age<=33 && (d.contract<=S.season || Math.random()<0.3))
        .sort((x,y)=>score(y)-score(x))[0];
      if(!star) continue;
      const seller=T(star.team);
      seatSwap(buyer.id,weak.id,star.id); star.team=buyer.id; newContract(star,buyer.id); moved.add(star.id); moved.add(weak.id);
      if(weak.age<=35 && Math.random()<0.6){ seatSwap(seller.id,star.id,weak.id); weak.team=seller.id; newContract(weak,seller.id);
        logMove(moves,'buy',star,seller.id,buyer.id,weak,`💰 ${buyer.name} värvar ${star.name} från ${seller.name}! ${weak.name} får en ny chans hos ${seller.name}.`);
      } else {
        weak.team=null; weak.contract=0;
        const rep=freeAgents().filter(d=>d.id!==weak.id && !moved.has(d.id)).sort((x,y)=>score(y)-score(x))[0] || makeRookie();
        seatSwap(seller.id,star.id,rep.id); rep.team=seller.id; newContract(rep,seller.id); moved.add(rep.id);
        logMove(moves,'buy',star,seller.id,buyer.id,weak,`💰 ${buyer.name} värvar ${star.name} från ${seller.name} – ${weak.name} blir utan stol. ${seller.name} fyller platsen med ${rep.name}.`);
      }
    } else if(r<0.65){ // Red Bull ↔ Racing Bulls
      if(!isAI(T('redbull')) || !isAI(T('racingbulls'))) continue;
      const rbWeak=T('redbull').drivers.map(D).sort((x,y)=>score(x)-score(y))[0], jr=T('racingbulls').drivers.map(D).sort((x,y)=>score(y)-score(x))[0];
      if(!rbWeak||!jr||moved.has(jr.id)||moved.has(rbWeak.id)||score(jr)<=score(rbWeak)) continue;
      seatSwap('redbull',rbWeak.id,jr.id); seatSwap('racingbulls',jr.id,rbWeak.id); jr.team='redbull'; rbWeak.team='racingbulls';
      newContract(jr,'redbull'); moved.add(jr.id); moved.add(rbWeak.id);
      logMove(moves,'swap',jr,'racingbulls','redbull',rbWeak,`🔄 ${jr.name} befordras till Red Bull Racing – ${rbWeak.name} flyttas ner till Racing Bulls.`);
    } else { // fri agent ersätter svagaste föraren i ett mittfälts-/bottenstall
      const team=pick(ai.filter(t=>carRank(t.id)>=5)); if(!team) continue;
      const weak=team.drivers.map(D).filter(d=>!LOCKED[d.id]).sort((x,y)=>score(x)-score(y))[0]; if(!weak||moved.has(weak.id)) continue;
      let fa=freeAgents().filter(d=>!moved.has(d.id)).sort((x,y)=>(score(y)+((ACADEMY[y.id]||[]).includes(team.id)?2:0))-(score(x)+((ACADEMY[x.id]||[]).includes(team.id)?2:0)))[0];
      if(!fa || overall(fa)<overall(weak)-1){ if(Math.random()<0.5) continue; fa=makeRookie(); }
      seatSwap(team.id,weak.id,fa.id); fa.team=team.id; newContract(fa,team.id); weak.team=null; weak.contract=0; moved.add(fa.id); moved.add(weak.id);
      logMove(moves,'fa',fa,null,team.id,weak,`✍️ ${team.name} skriver kontrakt med ${fa.rookie?'F2-talangen ':''}${fa.name} – ${weak.name} blir fri agent.`);
    }
  }
  // nödutgång: garantera minst två byten
  while(moves.length<2){
    const team=pick(ai.filter(t=>carRank(t.id)>=6)); const weak=team.drivers.map(D).filter(d=>!LOCKED[d.id]).sort((x,y)=>score(x)-score(y))[0]; const rk=makeRookie();
    seatSwap(team.id,weak.id,rk.id); rk.team=team.id; newContract(rk,team.id); weak.team=null; weak.contract=0;
    logMove(moves,'fa',rk,null,team.id,weak,`✍️ ${team.name} satsar på F2-talangen ${rk.name} – ${weak.name} blir fri agent.`);
  }
  // nya talanger till marknaden
  for(let i=0;i<2;i++) makeRookie();
  return moves;
}
finishSeason = (function(orig){ return function(teamId){
  const lastPts={}; Object.values(S.drivers).forEach(d=>lastPts[d.id]=d.points);
  orig(teamId);
  const moves=sillySeason(lastPts);
  S.transfers={season:S.season, moves}; S.midTransfers=[]; save(); render();
}; })(finishSeason);

// ---------- Visa förarbytena i HQ ----------
function moveCard(m){
  const d=S.drivers[m.d]; const out=m.out?S.drivers[m.out]:null; const to=T(m.to), from=m.from?T(m.from):null;
  const lab={buy:'Värvning',swap:'Byte',fa:'Nytt kontrakt',retire:'Ersätter pensionär'}[m.type];
  return `<div class="tm" style="--tc:${to.color}"><span class="tm-l">${lab}</span>
    <div class="tm-d">${d?helmetSVG(d,46):''}<div><b>${m.name}</b><small>${from?teamBadge(from,16)+' '+from.short:'Fri agent'} → ${teamBadge(to,16)} ${to.short}</small></div></div>
    ${m.outName?`<div class="tm-o">ersätter ${out?helmetSVG(out,22):''} <span>${m.outName}</span></div>`:''}</div>`;
}
screens.overview = (function(orig){ return function(){
  let h=orig(); const tr=S.transfers, mid=(S.midTransfers||[]).filter(m=>m.s===S.season);
  const parts=[];
  if(tr && tr.season===S.season && S.round<=3 && tr.moves.length) parts.push(`<section class="card tmcard"><h2>Förarmarknaden inför ${S.season}</h2><div class="tms">${tr.moves.map(moveCard).join('')}</div></section>`);
  if(mid.length) parts.push(`<section class="card tmcard"><h2>Förarbyten under säsongen</h2><div class="tms">${mid.map(moveCard).join('')}</div></section>`);
  if(!parts.length) return h;
  return h.replace('<div class="kpis">', parts.join('')+'<div class="kpis">');
}; })(screens.overview);
