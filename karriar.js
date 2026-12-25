// ================= F1 27 Manager – Karriär 2.0: styrelse, jobbmarknad, sponsorer, AI-ekonomi och eget stall =================
const nTeams = () => Object.keys(S.teams).length;
const surn = n => String(n||'').split(' ').pop();

// ---------------------------------------------------------------- stallchefer och ägare (påhittade namn)
const OWN_FIRST=['Henrik','Isabel','Victor','Amara','Desmond','Katarina','Rolf','Yasmin','Gideon','Ingrid','Tomas','Leonora','Cedric','Mireille','Axel','Noor'];
const OWN_LAST=['Vallmark','Ostrander','Beaumont-Lyle','Kessler','Adeyemi','Halvorsen','Grünwald','Castellane','Whitlock','Sandoval','Tenney','Rasmussen','Okonjo','Ferrante','Lindqvist','Moreau'];
const STYLES={ res:{n:'Resultat',d:'Räknar poäng, inte ursäkter.',pat:1.25}, long:{n:'Långsiktig',d:'Accepterar en tung säsong om bilen utvecklas.',pat:.75}, eko:{n:'Ekonomi',d:'Vill ha ordning på kassan först, resultat sedan.',pat:1} };
function personFor(seed){ const r=seeded(hashStr(seed)); r(); return OWN_FIRST[Math.floor(r()*OWN_FIRST.length)]+' '+OWN_LAST[Math.floor(r()*OWN_LAST.length)]; }

function karInit(){
  if(!S||!S.teams) return;
  if(S.rep==null) S.rep=45; S.cv=S.cv||[{team:S.teamId,s0:S.season,r0:S.round+1}]; S.mstat=S.mstat||{races:0,wins:0,pod:0,poles:0,pts:0,titles:0,ctitles:0};
  Object.values(S.teams).forEach((t,i)=>{ if(!t.owner) t.owner=personFor(t.id+'agare'); if(!t.style) t.style=Object.keys(STYLES)[hashStr(t.id+'st')%3]; if(t.id!==S.teamId&&!t.boss) t.boss={n:personFor(t.id+'chef'+S.season),tr:ri(48,78)}; if(t.exp==null) t.exp=expPos(t); if(t.cash==null) t.cash=40; });
  if(!S.board||S.board.team!==S.teamId||S.board.s!==S.season) newBoard();
  if(!S.spo||S.spo.team!==S.teamId) sponsorInit();
}
// vad stallet "borde" klara: bilen, resurserna och förarna vägs ihop en gång per säsong
function expPos(t){ const all=Object.values(S.teams), rk=f=>all.slice().sort((a,b)=>f(b)-f(a)).indexOf(t)+1;
  const v=x=>rk(carOverall)*.55+rk(y=>y.drivers.map(D).reduce((s,d)=>s+(d?overall(d):75),0))*.25+rk(y=>(y.sponsor||3)*6+y.fac.design*3+(y.id===S.teamId?S.money:y.cash??40)*.35)*.2; let e=clamp(Math.round(v()),1,all.length); if(t.exp0) e=Math.min(e,t.exp0+1); return e; }   // ribban sänks högst ett steg per år

// ---------------------------------------------------------------- STYRELSEN
function newBoard(){
  const t=myTeam(), e=t.exp=expPos(t), N=nTeams(), r=seeded(hashStr(t.id+S.season+'mal')); r();
  const goal=clamp(e-(S.media&&S.media.board>75?1:0),1,N-1), G=[];
  G.push({k:'pos',x:goal,w:3,t:goal===1?'Vinn konstruktörsmästerskapet':`Sluta minst ${goal}:a bland konstruktörerna`});
  const cor=Object.values(S.teams).sort((a,b)=>expPos(a)-expPos(b)), i=cor.indexOf(t), riv=cor[i-1]||cor[i+1];
  const pool=[];
  if(riv) pool.push({k:'beat',x:riv.id,w:1.5,t:`Slå ${riv.name} i mästerskapet`});
  if(e<=4) pool.push({k:'pod',x:e<=2?14:6,w:1.5,t:`Ta minst ${e<=2?14:6} pallplatser`}); else pool.push({k:'top10',x:e<=7?18:9,w:1.5,t:`Ta minst ${e<=7?18:9} poängplaceringar`});
  if(t.style==='eko') pool.unshift({k:'cash',x:20,w:1.5,t:'Avsluta säsongen med minst €20M i kassan'});
  if(t.style==='long') pool.unshift({k:'car',x:1,w:1.5,t:'Ta igen minst 0,2 sekunder på fältets bästa bil under säsongen'});
  const f=FACILITIES.filter(f=>t.fac[f.k]<4)[Math.floor(r()*3)]; if(f) pool.push({k:'fac',x:f.k,l:t.fac[f.k]+1,w:1,t:`Bygg ut ${f.n.toLowerCase()} till nivå ${t.fac[f.k]+1}`});
  G.push(...pool.slice(0,3));
  const best=Math.max(...Object.values(S.teams).map(carOverall));
  S.board={team:t.id,s:S.season,goals:G,ult:null,used:0,hist:[],gap0:ptsToSec(best-carOverall(t)),start:S.round};
}
function goalState(g){
  const t=myTeam(), cor=constructorOrder(), pos=cor.indexOf(t)+1, all=(S.results||[]).slice(S.board.start||0);
  const cnt=n=>{ let c=0; t.drivers.map(D).forEach(d=>(d.results||[]).forEach(p=>{ if(p&&p<=n) c++; })); return c; };
  if(g.k==='pos') return {ok:pos<=g.x,v:`Nu P${pos}`,p:clamp(1-(pos-g.x)/6,0,1)};
  if(g.k==='beat'){ const o=T(g.x), d=t.points-o.points; return {ok:d>0,v:`${d>=0?'+':'−'}${Math.abs(d)} poäng`,p:clamp(.5+d/Math.max(40,o.points+t.points),0,1)}; }
  if(g.k==='pod'){ const c=cnt(3); return {ok:c>=g.x,v:`${c} av ${g.x}`,p:clamp(c/g.x,0,1)}; }
  if(g.k==='top10'){ const c=cnt(10); return {ok:c>=g.x,v:`${c} av ${g.x}`,p:clamp(c/g.x,0,1)}; }
  if(g.k==='cash') return {ok:S.money>=g.x,v:`Nu ${M(S.money)}`,p:clamp(S.money/g.x,0,1)};
  if(g.k==='fac') return {ok:t.fac[g.x]>=g.l,v:`Nivå ${t.fac[g.x]} av ${g.l}`,p:t.fac[g.x]>=g.l?1:.3};
  if(g.k==='car'){ const best=Math.max(...Object.values(S.teams).map(carOverall)), gap=ptsToSec(best-carOverall(t)), d=(S.board.gap0||0)-gap; const need=Math.min(.2,(S.board.gap0||0)*.6); return {ok:d>=need,v:`${d>=0?'−':'+'}${Math.abs(d).toFixed(2).replace('.',',')} s`,p:clamp(d/Math.max(.01,need),0,1)}; }
  return {ok:false,v:'',p:0};
}
// efter varje race: förtroendet rör sig mot vad stallet borde klara – inte mot bilens nuvarande rankning
function boardRace(){
  karInit(); const t=myTeam(), B=S.board, m=S.media, e=t.exp, pos=id=>{ const i=RACE.result.indexOf(id); return i>=0&&i<RACE.finishers?i+1:nTeams()*2; };
  const ps=t.drivers.map(pos).sort((a,b)=>a-b), best=ps[0], exp=e<=2?e+.4:e*2-2.4, pat=STYLES[t.style].pat;
  let d=clamp((exp-best)*.36,-3.6,2.8)+clamp((e*2+.5-Math.min(ps[1],nTeams()*2-1))*.1,-.9,.8); const cp=teamPos(t)+1; if(S.round>=5) d+=clamp((e-cp)*.45,-2,1.6);
  if(S.money<0) d-=t.style==='eko'?4:2.5; if(d<0) d*=pat; d+=(55-m.board)*.03;
  // en full kassa och en tom ritsal irriterar alla ägare
  B.idle=(S.gar&&!S.gar.proj.length&&S.money>55)?(B.idle||0)+1:0; if(B.idle>=4){ d-=Math.min(3.5,1+B.idle*.15); if(B.idle%6===4) news(`⚠️ ${t.owner} undrar varför pengarna ligger på banken medan bilen står still.`); }
  m.board=clamp(m.board+d,0,100); B.hist.push(+m.board.toFixed(1)); S.rep=clamp(S.rep+clamp((exp-best)*.06,-.45,.5),1,100);
  const mst=S.mstat; mst.races++; t.drivers.forEach(id=>{ const p=pos(id); if(p===1) mst.wins++; if(p<=3) mst.pod++; mst.pts+=RACE.pts[id]||0; });
  if(B.ult){ const got=t.points-B.ult.p0; B.ult.left--; if(got>=B.ult.need){ B.ult=null; m.board=clamp(m.board+16,0,100); news('🤝 Du klarade styrelsens ultimatum. Förtroendet stärks.'); } else if(B.ult.left<=0) return S.fireMe='ultimatum'; }
  else if(m.board<14&&S.round>=3){ if(B.used>=1) return S.fireMe='trust'; const need=Math.max(1,Math.round({1:55,2:45,3:32,4:22,5:14}[e]||(e<=7?8:e<=9?4:2))); B.used++; B.ult={need,left:3,p0:t.points,n:3}; news(`⚠️ Ultimatum från ${t.owner}: ta minst ${need} poäng på tre race.`); S.ultNew=1; }
  else if(m.board<30&&!B.warned){ B.warned=1; news(`⚠️ ${t.owner} är missnöjd. Styrelsen vill se bättre resultat snart.`); }
  if(m.board>45) B.warned=0;
}

// ---------------------------------------------------------------- byta stall / få sparken
function takeTeam(id,why){
  const old=S.teamId, ot=T(old); if(id===old) return;
  ot.cash=+Math.max(5,S.money).toFixed(1); ot.crew=S.staff.pit.r; ot.boss={n:personFor(old+'ny'+S.season+S.round),tr:60}; ot.sponsor=ot.sponsor||3.5;
  if(S.reserve&&S.drivers[S.reserve]) S.drivers[S.reserve].reserveOf=null; S.reserve=null; S.academy=null; Object.values(S.drivers).forEach(d=>{ if(d.inAcademy===old) d.inAcademy=null; });
  S.bids=[]; S.vacancy=null; S.press=null; S.weekend=null; RACE=null;
  const t=T(id); S.teamId=id; t.boss=null; S.money=+(t.cash??40).toFixed(1); S.spent=+(COST_CAP*.78*S.round/TRACKS.length).toFixed(1);
  const b=62+t.fac.design*6; S.staff={td:genStaff('Teknisk chef',b),aero:genStaff('Aerochef',b),eng:genStaff('Tävlingsingenjör',b),pit:genStaff('Pitcrew-chef',b)}; S.staff.pit.r=t.crew||S.staff.pit.r;
  switchSetup(old,why);
}
function switchSetup(old,why){
  const t=myTeam(), cv=S.cv[S.cv.length-1]; if(cv&&!cv.s1){ cv.s1=S.season; cv.r1=S.round; cv.why=why||'Bytte stall'; } S.cv.push({team:t.id,s0:S.season,r0:S.round+1});
  S.gar=null; S.board=null; S.spo=null; S.fired=null; S.fireMe=null; if(S.media){ S.media.board=60; S.media.fans=clamp(S.media.fans*.5+27,20,80); }
  gaInit(); karInit(); careerInit(); save();
}
function fireNow(){
  const t=myTeam(), why=S.fireMe==='ultimatum'?'Ultimatumet klarades inte':S.fireMe==='season'?'Säsongsmålet missades':'Styrelsen tappade förtroendet'; S.fireMe=null; S.rep=clamp(S.rep-11,3,100);
  S.fired={team:t.id,why,offers:jobOffers(true)}; news(`👋 ${t.name} sparkar sin stallchef efter ${S.round} race.`); S.review=null; S.press=null; S.weekend=null; RACE=null; TAB='fired'; save(); render(); window.scrollTo(0,0);
}
const demandOf = t => clamp(94-(t.exp-1)*(82/(nTeams()-1)),8,94);
function jobOffers(must){
  const list=Object.values(S.teams).filter(t=>t.id!==S.teamId).sort((a,b)=>a.exp-b.exp), ok=list.filter(t=>demandOf(t)<=S.rep+6);
  const out=[]; if(ok[0]) out.push(ok[0]); if(ok[2]) out.push(ok[2]); const last=list[list.length-1]; if(out.length<3&&!out.includes(last)) out.push(last); if(must&&out.length<2) out.push(list[list.length-2]); return out.slice(0,3).map(t=>t.id);
}
screens.fired=function(){
  const F=S.fired; if(!F){ TAB='overview'; return screens.overview(); } const t=T(F.team);
  return `<div class="k-fired" style="--tc:${t.color}"><section class="k-fhero"><small>${t.name}</small><h1>Du har fått sparken</h1><p>${F.why}. ${t.owner} tackar för tiden och letar redan efter din efterträdare.</p>
    <div class="k-frep"><span>Ditt rykte</span><i><b style="width:${S.rep}%"></b></i><em>${Math.round(S.rep)}</em></div></section>
    <h2 class="sec">Stall som vill ha dig</h2><div class="k-offers">${F.offers.map(id=>{ const o=T(id); return `<div class="k-offer" style="--tc:${o.color}"><div class="k-oh">${teamBadge(o,48)}<div><b>${o.name}</b><small>Förväntas sluta ${o.exp}:a. Styrelsens linje: ${STYLES[o.style].n.toLowerCase()}</small></div></div><div class="k-ocar">${carSVG(o,300)}</div>
      <div class="k-ok"><span>Kassa<b>${M(o.cash)}</b></span><span>Anläggningar<b>${o.fac.design} av 5</b></span><span>Förare<b>${o.drivers.map(x=>surn(D(x).name)).join(' och ')}</b></span></div><button class="primary wide" onclick="takeTeam('${id}','Fick sparken');news('✍️ Du tar över som stallchef för ${o.name.replace(/'/g,'')}.');TAB='overview';render();window.scrollTo(0,0)">Ta jobbet</button></div>`; }).join('')}</div></div>`;
};

// ---------------------------------------------------------------- jobbmarknaden
function bossTick(){
  Object.values(S.teams).forEach(t=>{ if(t.id===S.teamId) return; const best=Math.min(...t.drivers.map(id=>{ const i=RACE.result.indexOf(id); return i>=0&&i<RACE.finishers?i+1:nTeams()*2; }));
    if(t.vac){ t.vac--; if(t.vac<=0){ t.vac=0; t.boss={n:personFor(t.id+'e'+S.season+S.round),tr:62}; news(`✍️ ${t.boss.n} blir ny stallchef för ${t.name}.`); } return; }
    if(!t.boss) t.boss={n:personFor(t.id+'x'),tr:60};
    const cp=teamPos(t)+1; t.boss.tr=clamp(t.boss.tr+clamp((t.exp*2-1-best)*.35,-2.6,2.4)*(best>t.exp*2?STYLES[t.style].pat:1)+(S.round>4?clamp((t.exp-cp)*.4,-1.5,1.2):0)+(58-t.boss.tr)*.02,0,100);
    if(t.boss.tr<9&&S.round>=6&&Math.random()<.3){ news(`👋 ${t.name} sparkar stallchefen ${t.boss.n}. Jobbet är ledigt.`); t.boss=null; t.vac=3; if(demandOf(t)<=S.rep+4&&t.exp<myTeam().exp) S.headhunt=t.id; } });
}
function applyJob(id){
  const t=T(id), p=clamp(.5+(S.rep-demandOf(t))/28,.03,.97); if(S.weekend) return toast('Kör klart helgen först.');
  if(t.asked===S.season+'-'+S.round) return toast('Du har redan sökt. Vänta till efter nästa race.'); t.asked=S.season+'-'+S.round;
  if(Math.random()<p) return uiModal({sub:'JOBBERBJUDANDE',title:`${t.name} erbjuder dig jobbet`,html:`${t.owner} vill att du tar över direkt. Du lämnar ${myTeam().name}, personalen och akademin.<div class="ng-costs" style="margin-top:12px"><div><span>Kassa</span><b>${M(t.cash)}</b></div><div><span>Förväntad placering</span><b>${t.exp}:a</b></div></div>`,buttons:[{t:'Byt stall nu',cls:'primary',fn:()=>{ const o=myTeam().name; t.vac=0; takeTeam(id,'Värvad'); news(`✍️ Du lämnar ${o} och tar över ${t.name}.`); TAB='overview'; render(); }},{t:'Tacka nej'}]});
  toast(`${t.name} valde en annan kandidat.`); save(); render();
}
const chanceTxt = p => p>.8?['Mycket god','#36c24a']:p>.55?['God','#9be04a']:p>.3?['Osäker','#ffd400']:p>.1?['Liten','#ff8a3d']:['Minimal','#ff5a4f'];
screens.board=function(){
  karInit(); const t=myTeam(), m=S.media, B=S.board, st=STYLES[t.style], tr=Math.round(m.board), col=tr<20?'#ff3b30':tr<40?'#ff8a3d':tr<60?'#ffd400':'#36c24a';
  const txt=tr<15?'Din plats är i fara':tr<30?'Styrelsen är missnöjd':tr<50?'Avvaktande':tr<75?'Nöjda':'Fullt förtroende', ms=S.mstat;
  const h=[60,...B.hist], W=320,H=70, X=i=>i/Math.max(1,h.length-1)*W, Y=v=>H-4-v/100*(H-8);
  const teams=Object.values(S.teams).sort((a,b)=>a.exp-b.exp);
  return `<div class="pagehead"><h1>Styrelse och karriär</h1><p class="sub">Styrelsen jämför dig med vad stallet borde klara. Når förtroendet botten får du ett ultimatum, sedan sparken.</p></div>
  <div class="k-grid"><section class="card k-trust" style="--tc:${t.color};--c:${col}"><div class="k-ow"><div class="av">${initials(t.owner)}</div><div><small>Ägare</small><b>${t.owner}</b><span>${st.n}: ${st.d}</span></div></div>
     <div class="k-gauge">${ring(tr,100,col,150,tr,'förtroende')}<div><b style="color:${col}">${txt}</b><svg viewBox="0 0 ${W} ${H}" class="k-spark"><line x1="0" x2="${W}" y1="${Y(14)}" y2="${Y(14)}" stroke="#ff3b30" stroke-dasharray="4 4" opacity=".6"/><polyline points="${h.map((v,i)=>X(i).toFixed(1)+','+Y(v).toFixed(1)).join(' ')}" fill="none" stroke="${col}" stroke-width="2.5"/></svg><small>Under den röda linjen kommer ett ultimatum</small></div></div>
     ${B.ult?`<div class="k-ult"><b>Ultimatum</b>Ta ${B.ult.need} poäng på ${B.ult.n} race. Du har ${t.points-B.ult.p0} och ${B.ult.left} race kvar.</div>`:''}</section>
   <section class="card"><h2>Säsongens mål</h2><div class="k-goals">${B.goals.map((g,i)=>{ const s=goalState(g); return `<div class="k-goal ${s.ok?'ok':''}"><span class="k-gi">${s.ok?icon('check'):icon(i?'target':'flag')}</span><div><b>${g.t}</b><i><u style="width:${s.p*100}%"></u></i></div><em>${s.v}</em><small>${g.w>=3?'Huvudmål':'Delmål'}</small></div>`; }).join('')}</div><p class="small">Uppnådda mål höjer förtroendet och ditt rykte efter säsongen. Missade mål sänker det.</p></section></div>
  <div class="k-grid"><section class="card"><h2>Ditt rykte</h2><div class="k-rep"><b>${Math.round(S.rep)}</b><div><i><u style="width:${S.rep}%"></u></i><small>Avgör vilka stall som vill ha dig</small></div></div>
     <div class="k-cv">${S.cv.slice().reverse().map(c=>`<div style="--tc:${teamColor(c.team)}">${teamBadge(T(c.team),28)}<span><b>${T(c.team).name}</b><small>${c.s0}, race ${c.r0}${c.s1?` till ${c.s1}, race ${c.r1}`:' till nu'}${c.why?` · ${c.why}`:''}</small></span></div>`).join('')}</div>
     <div class="k-ms"><span><b>${ms.races}</b>race</span><span><b>${ms.wins}</b>vinster</span><span><b>${ms.pod}</b>pallar</span><span><b>${ms.ctitles}</b>stalltitlar</span><span><b>${ms.titles}</b>förartitlar</span></div></section>
   <section class="card"><h2>Jobbmarknad</h2><div class="k-jobs">${teams.map(x=>{ if(x.id===S.teamId) return `<div class="k-job me" style="--tc:${x.color}"><b>${teams.indexOf(x)+1}</b>${teamBadge(x,26)}<span>${x.name}<small>Du</small></span><i><u style="width:${m.board}%"></u></i><em></em></div>`;
     const p=clamp(.5+(S.rep-demandOf(x))/28,.03,.97), [ct,cc]=chanceTxt(p); return `<div class="k-job ${x.vac?'vac':''}" style="--tc:${x.color}"><b>${teams.indexOf(x)+1}</b>${teamBadge(x,26)}<span>${x.name}<small>${x.vac?'Ledigt jobb':x.boss?x.boss.n:''}</small></span><i title="Stallchefens förtroende"><u style="width:${x.vac?0:x.boss?x.boss.tr:50}%"></u></i><em>${x.vac?`<button class="sm primary" onclick="applyJob('${x.id}')">Sök</button>`:`<small style="color:${cc}" title="Din chans om jobbet blir ledigt">${ct}</small>`}</em></div>`; }).join('')}</div><p class="small">Stapeln visar hur säkert stallchefen sitter. Texten visar din chans om jobbet blir ledigt.</p></section></div>`;
};

// ---------------------------------------------------------------- SPONSORER (påhittade varumärken)
const BRANDS=[['Veltra Energy','#19c37d'],['Kairo Cloud','#4f8cff'],['Halden Bank','#c9a227'],['Orbexa','#8f5bff'],['Lumeno','#ffd34d'],['Skarv Airlines','#2aa9e0'],['Tavira Watches','#d6d2c4'],['Brunt Tools','#ff7a1a'],['Frostby Drycker','#7be0ff'],['Axion Fuels','#e63946'],['Meridia Travel','#00b8a9'],['Zentro Pay','#b6ff3b'],['Nomad Gear','#a47148'],['Ironcrest','#9aa3ad'],['Solvanto','#ff9f1c'],['Bryggan Kaffe','#b5651d'],['Arcadio Games','#ff4fa3'],['Mirava Beauty','#f4a6c0'],['Tessel Robotics','#43d9ff'],['Hexon Data','#6c7bff'],['Fjordline Hotels','#2f6f8f'],['Kvarnen Kök','#c0d860'],['Pulsar Mobil','#ff3d6e'],['Ekstig Försäkring','#3fa66b']];
const SPO_SLOT={ title:{n:'Titelsponsor',sh:.44,ic:'star'}, main1:{n:'Huvudpartner',sh:.18,ic:'brief'}, main2:{n:'Huvudpartner',sh:.18,ic:'brief'}, tec1:{n:'Teknikpartner',sh:.10,ic:'cog'}, tec2:{n:'Teknikpartner',sh:.10,ic:'cog'} };
const KPIS={ pts:{t:'En bil i poäng',f:R=>R.best<=10,h:e=>clamp(1.15-e*.09,.15,.95)}, both:{t:'Båda bilarna i mål',f:R=>R.fin===2,h:()=>.82}, two:{t:'Båda bilarna i poäng',f:R=>R.second<=10,h:e=>clamp(.85-e*.1,.05,.8)}, pod:{t:'En pallplats',f:R=>R.best<=3,h:e=>clamp(.8-e*.16,.02,.7)}, q3:{t:'En bil i Q3',f:R=>R.grid<=10,h:e=>clamp(1.15-e*.09,.15,.95)}, beat:{t:'Bättre än startplatsen',f:R=>R.best<R.grid,h:()=>.45} };
const sponsorBase = t => 5.6-(Math.min(12,t.exp)-1)*.22+((S.media?S.media.fans:50)-50)*.012;
function spoOffer(slot,used,seed){ const t=myTeam(), b=pick(BRANDS.filter(x=>!used.includes(x[0]))), tot=sponsorBase(t), sh=SPO_SLOT[slot].sh, k=pick(Object.keys(KPIS).filter(k=>KPIS[k].h(t.exp)>.12&&KPIS[k].h(t.exp)<.93)), risk=rnd(.12,.5), h=KPIS[k].h(t.exp), val=tot*sh*rnd(.9,1.12);
  return {b:b[0],c:b[1],slot,fee:+(val*(1-risk)).toFixed(2),k,bonus:+(val*risk/h*rnd(.95,1.15)).toFixed(2),y:ri(1,3),mood:60}; }
function sponsorInit(){
  const t=myTeam(), tot=t.sponsor||sponsorBase(t), used=[]; S.spo={team:t.id,act:{},off:{}};
  Object.keys(SPO_SLOT).forEach((sl,i)=>{ const o=spoOffer(sl,used); used.push(o.b); const f=tot*SPO_SLOT[sl].sh/(o.fee+o.bonus*KPIS[o.k].h(t.exp)); o.fee=+(o.fee*f).toFixed(2); o.bonus=+(o.bonus*f).toFixed(2); o.end=S.season+(i%3); delete o.y; S.spo.act[sl]=o; });
  spoSum();
}
function spoSum(){ const t=myTeam(); t.sponsor=+Object.values(S.spo.act).reduce((s,o)=>s+(o?o.fee:0),0).toFixed(2); }
function spoOffers(sl){ const P=S.spo; if(P.act[sl]) return []; if(!P.off[sl]||!P.off[sl].length){ const used=Object.values(P.act).filter(Boolean).map(o=>o.b); P.off[sl]=[]; for(let i=0;i<3;i++){ const o=spoOffer(sl,used); used.push(o.b); P.off[sl].push(o); } } return P.off[sl]; }
function spoSign(sl,i){ const o=spoOffers(sl)[i]; if(!o) return; o.end=S.season+o.y-1; S.spo.act[sl]=o; S.spo.off[sl]=null; spoSum(); news(`🤝 ${o.b} blir ${SPO_SLOT[sl].n.toLowerCase()} t.o.m. ${o.end}.`); save(); render(); }
function spoAuto(){ Object.keys(SPO_SLOT).forEach(sl=>{ if(S.spo.act[sl]) return; const L=spoOffers(sl), e=myTeam().exp; const v=o=>o.fee+o.bonus*KPIS[o.k].h(e); const o=L.slice().sort((a,b)=>v(b)-v(a))[0]; o.end=S.season+o.y-1; S.spo.act[sl]=o; S.spo.off[sl]=null; }); spoSum(); save(); }
const spoFree = () => S.spo?Object.keys(SPO_SLOT).filter(sl=>!S.spo.act[sl]).length:0;
function spoRace(){ const ids=myTeam().drivers, ps=ids.map(id=>{ const i=RACE.result.indexOf(id); return i>=0&&i<RACE.finishers?i+1:99; }).sort((a,b)=>a-b), R={best:ps[0],second:ps[1],fin:ps.filter(p=>p<99).length,grid:Math.min(...ids.map(id=>{ const i=(S.weekend.grid||[]).indexOf(id); return i<0?99:i+1; }))};
  let tot=0, n=0; Object.values(S.spo.act).forEach(o=>{ if(!o) return; const ok=KPIS[o.k].f(R); o.last=ok; o.mood=clamp(o.mood+(ok?3:-2.2)+(60-o.mood)*.03,0,100); if(ok){ tot+=o.bonus; n++; } }); S.money+=tot; S.lastSpo={v:+tot.toFixed(2),n}; if(tot) news(`🤝 ${n} sponsormål uppfyllda: +${M(tot)}.`); }
function spoSeason(){ const t=myTeam(); Object.keys(SPO_SLOT).forEach(sl=>{ const o=S.spo.act[sl]; if(!o) return; if(o.end>=S.season) return; if(o.mood>68){ o.fee=+(o.fee*1.08).toFixed(2); o.end=S.season+1; o.mood=62; news(`🤝 ${o.b} är nöjda och förlänger med 8 % högre ersättning.`); } else { S.spo.act[sl]=null; S.spo.off[sl]=null; news(`🤝 Avtalet med ${o.b} har gått ut. Hitta en ny ${SPO_SLOT[sl].n.toLowerCase()}.`); } }); spoSum(); }
function sponsorHTML(){
  karInit(); const e=myTeam().exp, P=S.spo;
  const card=(sl)=>{ const o=P.act[sl], Z=SPO_SLOT[sl]; if(o) return `<div class="sp-c" style="--c:${o.c}"><small>${Z.n}</small><b>${o.b}</b><div class="sp-k"><span>Per race<em>${M(o.fee)}</em></span><span>Bonus<em>+${M(o.bonus)}</em></span></div><p>${KPIS[o.k].t}${o.last!=null?` <i class="${o.last?'ok':'no'}">${o.last?'uppfyllt senast':'missat senast'}</i>`:''}</p><div class="sp-m"><i><u style="width:${o.mood}%"></u></i><small>Nöjdhet · avtal t.o.m. ${o.end}</small></div></div>`;
    return `<div class="sp-c free"><small>${Z.n}</small><b>Ledig plats</b>${spoOffers(sl).map((o,i)=>`<button onclick="spoSign('${sl}',${i})" style="--c:${o.c}"><span><strong>${o.b}</strong><small>${KPIS[o.k].t}</small></span><em>${M(o.fee)} <small>+${M(o.bonus)}</small></em><i>${o.y} år</i></button>`).join('')}</div>`; };
  return `<section class="card sp"><div class="ac-h"><h2>Sponsorer</h2>${spoFree()?`<button class="sm primary" onclick="spoAuto();render()">Skriv på de bästa buden</button>`:''}</div><div class="sp-grid">${Object.keys(SPO_SLOT).map(card).join('')}</div><p class="small">Grundersättningen betalas varje race. Bonusen betalas när målet uppfylls. Nöjda sponsorer förlänger och betalar mer.</p></section>`;
}
screens.finance=(function(orig){ return function(){ return orig().replace('<div class="grid2">',sponsorHTML()+'<div class="grid2">'); }; })(screens.finance);

// ---------------------------------------------------------------- EKONOMI: drift, ägarens uttag och AI-stallens kassa
const facSum = t => Object.values(t.fac).reduce((a,b)=>a+b,0);
const opsCost = t => +(2.35+facSum(t)*.02).toFixed(2);
function posMoneyOf(t){ return t.drivers.reduce((s,id)=>{ const i=RACE.result.indexOf(id); return s+(i>=0&&i<RACE.finishers?(POS_MONEY[i]||0):0); },0); }
function aiMoney(){
  Object.values(S.teams).forEach(t=>{ if(t.id===S.teamId) return; const pts=t.drivers.reduce((s,id)=>s+(RACE.pts[id]||0),0), sal=t.drivers.reduce((s,id)=>s+(D(id)?D(id).salary:1),0)/24;
    t.cash=+((t.cash??40)+(t.sponsor||3.5)*1.12+fomShare(teamPos(t)+1)+posMoneyOf(t)+pts*.06-sal-.45-facSum(t)*.08-opsCost(t)).toFixed(2); if(t.cash<5) t.cash=+(t.cash+2.5).toFixed(2); });
}
function aiSeasonMoney(order){
  order.forEach((id,i)=>{ const t=T(id); if(!t||id===S.teamId) return; t.cash+=28+Math.max(0,11-i-1)*8; t.sponsor=+(t.sponsor*.75+(5.5-i*.22)*.25).toFixed(2); if(t.cash>55&&Math.random()<.6){ const k=pick(FACILITIES.filter(f=>t.fac[f.k]<5).map(f=>f.k)); if(k){ t.cash-=t.fac[k]*4; t.fac[k]++; } } if(t.cash>45) t.cash=45+(t.cash-45)*.35; t.cash=+Math.max(12,t.cash).toFixed(1); t.crew=clamp(Math.round((t.crew||80)+rnd(-2,2.6)),68,97); t.setupSkill=clamp((t.setupSkill||75)+rnd(-1,1.6),60,96); });
}
function ownerTake(){ const over=S.money-40; if(over<=0) return 0; const share=S.media.board>70?.6:.75, v=+(over*share).toFixed(1); S.money=+(S.money-v).toFixed(1); return v; }

screens.review=(function(orig){ return function(){ let h=orig(); const R=S.review; if(!R||!R.goals) return h;
  const row=g=>`<div class="k-goal ${g.ok?'ok':''}"><span class="k-gi">${icon(g.ok?'check':'target')}</span><div><b>${g.t}</b></div><em>${String(g.v||'').replace(/^Nu /,'')}</em><small>${g.ok?'Klarat':'Missat'}</small></div>`;
  h=h.replace('<div class="rv2-grid">',`<section class="card rv-goals"><h2>Styrelsens mål</h2><div>${R.goals.map(row).join('')}</div><p class="small">Förtroendet ${R.goalD>=0?'steg':'sjönk'} med ${Math.abs(Math.round(R.goalD))} och ligger på ${Math.round(S.media.board)} av 100.</p></section><div class="rv2-grid">`);
  if(R.sack){ h=h.replace(/<div class="of2 stay"[\s\S]*?<button class="of2-stay"[\s\S]*?<\/button><\/div>/,'').replace(/<p>Ditt rykte i paddocken: <b>[\s\S]*?<\/p>/,`<p><b class="neg">${myTeam().name} förlänger inte ditt kontrakt.</b> Förtroendet är slut, så du måste välja ett nytt stall. Ditt rykte i paddocken: <b>${R.rep}/100</b>.</p>`); }
  return h; }; })(screens.review);
// ---------------------------------------------------------------- koppla in
openWeekend=(function(orig){ return function(){ if(S&&S.fired){ toast('Välj ett nytt stall först.'); TAB='fired'; return render(); } return orig(); }; })(openWeekend);
closeWeekend=(function(orig){ return function(){
  karInit(); let ops=0; try{ boardRace(); bossTick(); spoRace(); aiMoney(); const t=myTeam(); t.drivers.forEach(id=>{ if((S.weekend.grid||[])[0]===id) S.mstat.poles++; }); ops=opsCost(t); }catch(e){ console.warn('karriär',e); }
  orig(); S.money-=ops; S.spent+=ops; if(S.lastIncome) S.lastIncome.ops=ops; save();
  if(S.fireMe) return fireNow(); render();
}; })(closeWeekend);
buildReview=(function(orig){ return function(){
  karInit(); const R=orig(), B=S.board; let d=0; R.goals=B.goals.map(g=>{ const s=goalState(g); d+=s.ok?g.w*4:-g.w*5; return {t:g.t,ok:s.ok,v:s.v}; });
  S.rep=clamp(S.rep+(myTeam().exp-R.pos)*2.2+(R.champ?8:0)+R.goals.filter(g=>g.ok).length*1.5-1.5,3,100); R.rep=Math.round(S.rep); R.goalD=d; S.media.board=clamp(S.media.board+d,0,100);
  R.sack=S.media.board<12||(S.media.board<30&&R.pos>=myTeam().exp+3); R.offers=jobOffers(R.sack); if(T(R.champD?D(R.champD).team:'')&&D(R.champD).team===S.teamId) S.mstat.titles++; if(R.champT===S.teamId) S.mstat.ctitles++;
  return R; }; })(buildReview);
finishSeason=(function(orig){ return function(teamId){
  Object.values(S.teams).forEach(t=>t.exp0=t.exp);
  const old=S.teamId, order=constructorOrder().map(t=>t.id), money0=S.money, ch=teamId&&teamId!==old; if(ch){ const ot=T(old); ot.cash=+Math.max(8,S.money).toFixed(1); ot.crew=S.staff.pit.r; }
  if(ch){ if(S.reserve&&S.drivers[S.reserve]) S.drivers[S.reserve].reserveOf=null; S.reserve=null; Object.values(S.drivers).forEach(d=>{ if(d.inAcademy===old) d.inAcademy=null; }); }
  orig(teamId); aiSeasonMoney(order);
  if(ch){ T(old).boss={n:personFor(old+'n'+S.season),tr:60}; myTeam().boss=null; S.academy=null; S.money=+(T(S.teamId).cash??40).toFixed(1); Object.values(S.teams).forEach(t=>t.exp=null); switchSetup(old,'Nytt jobb'); }
  else { const v=ownerTake(); if(v) news(`💰 ${myTeam().owner} tar ut ${M(v)} av överskottet. Kassan inför ${S.season}: ${M(S.money)}.`); Object.values(S.teams).forEach(t=>t.exp=null); S.board=null; karInit(); spoSeason(); }
  Object.values(S.teams).forEach(t=>{ t.exp=expPos(t); if(t.boss) t.boss.tr=clamp(t.boss.tr*.6+26,30,90); }); newBoard(); save(); render();
}; })(finishSeason);
render=(function(orig){ return function(){ try{ if(S) karInit(); syncOwn(); }catch(e){ console.warn(e); } if(S&&S.fired) TAB='fired'; orig();
  if(S&&!S.weekend&&!S.press&&TAB==='overview'&&!document.getElementById('uim')&&!document.getElementById('tidning')&&!document.getElementById('fabrik')){
    if(S.ultNew){ S.ultNew=0; const u=S.board.ult; if(u) setTimeout(()=>uiModal({sub:'STYRELSEN',title:'Ultimatum',html:`<p>${myTeam().owner}: ”Vi har inte råd med fler sådana här helger. Ta minst <b>${u.need} poäng</b> på de tre kommande racen, annars avslutar vi samarbetet.”</p>`,buttons:[{t:'Uppfattat',cls:'primary'}]}),500); }
    else if(S.headhunt){ const id=S.headhunt; S.headhunt=null; const t=T(id); if(t&&t.vac) setTimeout(()=>uiModal({sub:'HEADHUNTING',title:`${t.name} vill prata med dig`,html:`Stallchefsjobbet är ledigt och ditt rykte har nått ${t.owner}. Du kan söka det under Styrelse och karriär.`,buttons:[{t:'Visa jobbet',cls:'primary',fn:()=>go('board')},{t:'Inte nu'}]}),500); }
  } }; })(render);
NAV.splice(NAV.findIndex(n=>n[0]==='finance')+1,0,['board','Styrelse & karriär']);
ICONS.board='<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>';

// ---------------------------------------------------------------- EGET STALL (tolfte lag)
function syncOwn(){ const i=TEAMS.findIndex(t=>t.id==='eget'), want=S?S.custom:null; if(want){ if(i<0) TEAMS.push(want); else TEAMS[i]=want; CAR2.eget=want.color2; } else if(i>=0&&!window._ownBusy) TEAMS.splice(i,1); QCUT[0]=S&&nTeams()>11?17:16; }
let OWN=null;
const OWN_COL=['#00c2a8','#ff5a1f','#7b5cff','#e8c547','#ff2e63','#2dd4ff','#9be04a','#f2f2f2','#c1121f','#1f6feb'];
function ownOpen(){ if(!OWN) OWN={name:'Fenix Racing',short:'FNX',color:'#7b5cff',color2:'#e9ff5c',pu:'Honda',con:'slim',drivers:['dunne','ocon']}; START_SEL='__own'; render(); }
function ownSet(k,v){ OWN[k]=v; if(k==='name'){ if(!OWN._s) OWN.short=(v.replace(/[^A-Za-zÅÄÖåäö]/g,'')+'XXX').slice(0,3).toUpperCase(); const s=document.getElementById('own-short'); if(s) s.value=OWN.short; ownPrev(); return; } if(k==='short'){ OWN._s=1; OWN.short=v.toUpperCase().slice(0,3); return; } render(); }
function ownDrv(id){ const L=OWN.drivers, i=L.indexOf(id); if(i>=0) L.splice(i,1); else { if(L.length>=2) L.shift(); L.push(id); } render(); }
const OWN_CASH=105, ownFee=()=>+OWN.drivers.reduce((s,id)=>{ const d=DRIVERS.find(x=>x.id===id); return s+(d?Math.max(.6,(overall(d)-74)*.9):0); },0).toFixed(1);
function ownPrev(){ const b=document.getElementById('own-nm'); if(b) b.textContent=OWN.name||'Namnlöst stall'; if(typeof g3Update==='function') g3Update(); }
function ownTeam(){ const p={Mercedes:92,Ferrari:90,'Red Bull Ford':86,Honda:86}[OWN.pu]; return {id:'eget',name:(OWN.name||'Eget stall').replace(/[<>&"]/g,'').trim(),short:(OWN.short||'EGT').toUpperCase(),color:OWN.color,color2:OWN.color2,pu:OWN.pu,con:OWN.con,car:{aero:78.5,power:p,mech:78.5,rel:79},cash:+(OWN_CASH-ownFee()).toFixed(1),sponsor:3.1,fac:2,drivers:OWN.drivers.slice()}; }
function ownStart(){ if(OWN.drivers.length!==2) return toast('Välj två förare.'); if(!OWN.name.trim()) return toast('Ge stallet ett namn.'); const def=ownTeam(); window._ownBusy=1; const i=TEAMS.findIndex(t=>t.id==='eget'); if(i>=0) TEAMS.splice(i,1); TEAMS.push(def); QCUT[0]=17; try{ newGame('eget'); }finally{ window._ownBusy=0; } if(S&&S.teamId==='eget'){ S.custom=JSON.parse(JSON.stringify(def)); S.news=[]; news(`🎉 ${def.name} är Formel 1:s tolfte stall! Resten av paddocken undrar vad ni går för.`); syncOwn(); save(); render(); } }
function ownScreen(){
  const free=DRIVERS.filter(d=>!TEAMS.some(t=>t.id!=='eget'&&t.drivers.includes(d.id))).sort((a,b)=>overall(b)-overall(a)), T0=ownTeam(); CAR2.eget=OWN.color2;
  const sw=(k)=>`<div class="ow-sw">${OWN_COL.map(c=>`<button style="background:${c}" class="${OWN[k]===c?'on':''}" onclick="ownSet('${k}','${c}')" aria-label="${c}"></button>`).join('')}<label><input type="color" value="${OWN[k]}" onchange="ownSet('${k}',this.value)"></label></div>`;
  return `<div class="ow" style="--tc:${OWN.color};--t2:${OWN.color2}"><div class="ow-stage"><div id="g3-slot" data-mode="own"></div><div class="ow-name"><small>Formel 1:s tolfte stall</small><b id="own-nm">${T0.name}</b></div></div>
   <div class="ow-form"><section class="card"><h2>Identitet</h2><label class="ow-f"><span>Stallnamn</span><input id="own-name" maxlength="24" value="${OWN.name.replace(/"/g,'&quot;')}" oninput="ownSet('name',this.value)"></label><label class="ow-f"><span>Förkortning</span><input id="own-short" maxlength="3" value="${OWN.short}" oninput="ownSet('short',this.value)"></label>
      <div class="ow-f"><span>Huvudfärg</span>${sw('color')}</div><div class="ow-f"><span>Accentfärg</span>${sw('color2')}</div></section>
     <section class="card"><h2>Bilen</h2><div class="ow-f"><span>Motor</span><div class="seg">${['Mercedes','Ferrari','Red Bull Ford','Honda'].map(p=>`<button class="${OWN.pu===p?'on':''}" onclick="ownSet('pu','${p}')">${p}</button>`).join('')}</div></div>
      <div class="ow-con">${Object.entries(CONCEPTS).map(([k,c])=>`<button class="${OWN.con===k?'on':''}" onclick="ownSet('con','${k}')"><b>${c.n}</b><small>${c.d}</small></button>`).join('')}</div></section>
     <section class="card"><h2>Förare <small>${OWN.drivers.length}/2</small></h2><div class="ow-drv">${free.map(d=>`<button class="${OWN.drivers.includes(d.id)?'on':''}" onclick="ownDrv('${d.id}')">${helmetSVG({...d,team:null},38)}<span><b>${d.name}</b><small>${d.age} år</small></span><em>${overall(d)}</em></button>`).join('')}</div></section></div>
   <div class="ow-go"><div><span>Startkassa<b>${M(T0.cash)}</b></span><span>Värvningar<b>${M(ownFee())}</b></span><span>Styrelsens mål<b>Etablera stallet</b></span></div>${typeof diffHTML==='function'?diffHTML():''}<button class="ghost" onclick="START_SEL=null;render()">Tillbaka</button><button class="primary big" onclick="ownStart()">Starta ${T0.name}</button></div></div>`;
}
startScreen=(function(orig){ return function(){
  if(START_SEL==='__own'){ START_SEL=null; const base=orig().replace('11 stall · 22 förare','12 stall · 24 förare'); START_SEL='__own'; return base.replace(/<div class="st-main">[\s\S]*$/, `<div class="ow-wrap">${ownScreen()}</div></div>`); }
  return orig().replace('</aside>',`<button class="st-row st-own" onclick="ownOpen()"><em>+</em><span><b>Skapa eget stall</b><small>Tolfte laget på griden</small></span></button></aside>`);
}; })(startScreen);
loadGame=(function(orig){ return function(){ orig(); try{ const n=S.drivers.norris, v=S.drivers.verstappen; if(n&&v&&n.num===4&&v.num===1&&!Object.values(S.drivers).some(d=>d.num===3)){ n.num=1; v.num=3; } }catch(e){} try{ syncOwn(); }catch(e){} render(); }; })(loadGame);
