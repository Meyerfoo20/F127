// ================= F1 27 Manager – Förarutveckling, juniorakademi & media =================

// ---------------------------------------------------------------- gemensamt
const STATS=['pace','race','tyre','wet'], STATN={pace:'Fart',race:'Race',tyre:'Däck',wet:'Regn'};
function careerInit(){
  if(!S) return;
  Object.values(S.drivers).forEach(d=>{ if(d.pot==null && d.id==='larsen') d.pot=ri(95,98);
    if(d.pot==null){ const o=overall(d);
    d.pot=Math.min(99, o + (d.age<=20?ri(6,11):d.age<=23?ri(4,8):d.age<=26?ri(2,5):d.age<=30?ri(0,2):0)); } d.dev=d.dev||{}; });
  S.media=S.media||{board:62,fans:55};
  if(!S.academy){ S.academy={lvl:1,jr:[],pool:[],s:S.season}; for(let i=0;i<5;i++) S.academy.pool.push(makeJunior()); }
}
render = (function(orig){ return function(){ try{ careerInit(); }catch(e){ console.warn(e); } orig(); if(S && S.press && TAB!=='weekend' && !document.getElementById('press')) setTimeout(showPress,250); }; })(render);
if(typeof ICONS!=='undefined') ICONS.academy='<path d="M2 9l10-5 10 5-10 5z"/><path d="M6 11v5c0 1.5 3 3 6 3s6-1.5 6-3v-5M22 9v6"/>';
NAV.splice(NAV.findIndex(n=>n[0]==='drivers')+1,0,['academy','Akademi & utveckling']);

// ---------------------------------------------------------------- 2. FÖRARUTVECKLING
function devStatus(d){ const o=overall(d), g=d.pot-o; if(d.age>=34) return ['Avtar','dn']; if(g>=3 && d.age<=27) return ['Utvecklas','up']; if(g>0) return ['Nära toppen','mid']; return ['På toppen','top']; }
function formOf(d){ return d.morale>=85?['🔥 Toppform','up']:d.morale>=65?['Stabil','mid']:d.morale>=45?['Ojämn','warn']:['Låg moral','dn']; }
function devAfterRace(){
  const tm=myTeam();
  Object.values(S.drivers).filter(d=>d.team).forEach(d=>{
    const o=overall(d), g=d.pot-o, mine=d.team===S.teamId; d.dev=d.dev||{};
    const res=d.results[S.round-1]; const good=res&&res<=10;
    if(d.age<=28 && g>0){
      let p=(0.10+g*0.035)*(d.morale/75)*(good?1.15:1)*(d.devBoost>0?1.8:1);
      if(mine) p*=0.9+tm.fac.sim*0.05+(S.staff.eng.r-70)/200;
      if(Math.random()<p){ const k=STATS.filter(x=>d[x]<99).sort((a,b)=>d[a]-d[b]+rnd(-3,3))[0]; if(k){ d[k]++; d.dev[k]=(d.dev[k]||0)+1; if(mine) news(`📈 ${d.name} utvecklas: ${STATN[k].toLowerCase()} +1 (nu ${d[k]}).`); } }
    } else if(d.age>=34 && Math.random()<0.025*(d.age-33)){ const k=pick(STATS); d[k]=Math.max(60,d[k]-1); d.dev[k]=(d.dev[k]||0)-1; if(mine) news(`📉 ${d.name} tappar lite: ${STATN[k].toLowerCase()} −1.`); }
  });
}
// vinterutveckling ersätter den gamla slumpen
finishSeason = (function(orig){ return function(teamId){
  const snap={}; Object.values(S.drivers).forEach(d=>snap[d.id]=STATS.map(k=>d[k]));
  orig(teamId);
  Object.values(S.drivers).forEach(d=>{ const s=snap[d.id]; if(!s) return; STATS.forEach((k,i)=>d[k]=s[i]);
    const a=d.age; let lo,hi; if(a<=22){lo=0;hi=3;}else if(a<=25){lo=0;hi=2;}else if(a<=29){lo=0;hi=1;}else if(a<=33){lo=-1;hi=1;}else if(a<=37){lo=-2;hi=0;}else{lo=-3;hi=0;}
    STATS.forEach(k=>{ let v=d[k]+ri(lo,hi); if(hi>0 && overall({...d,[k]:v})>d.pot) v=d[k]; d[k]=clamp(v,60,99); });
    d.dev={}; });
  academySeasonEnd(); save(); render();
}; })(finishSeason);

// ---------------------------------------------------------------- 6. JUNIORAKADEMI
const JR_NAT=['GBR','ITA','FRA','GER','ESP','NED','BRA','AUS','JPN','USA','SWE','DEN','MEX','ARG','NOR','FIN','CHN','BEL'];
const JR_FIRST=['Oliver','Luca','Theo','Max','Leo','Noah','Arvid','Hugo','Mateo','Kai','Felix','Elias','Rafael','Liam','Emil','Nico','Sami','Jonas','Aiden','Lea','Maya','Ella'];
const JR_LAST=['Hartley','Moretti','Laurent','Becker','Navarro','de Vries','Lindgren','Okada','Carter','Silva','Bergström','Rossi','Fischer','Novak','Haddad','Larsen','Kowalski','Reyes','Virtanen','Chen','Dubois','Walsh'];
function makeJunior(series){
  series=series||(Math.random()<0.55?'F3':'F2'); const f3=series==='F3';
  const base=f3?ri(61,69):ri(69,76); const pot=Math.min(97,base+(f3?ri(14,26):ri(8,18)));
  return {id:'jr'+Date.now().toString(36)+ri(100,999), name:pick(JR_FIRST)+' '+pick(JR_LAST), nat:pick(JR_NAT), age:f3?ri(16,18):ri(18,21), series,
    pace:base+ri(-1,3), race:base+ri(-2,2), tyre:base+ri(-3,1), wet:base+ri(-3,2), pot, pts:0, res:[], fee:+((pot-72)*0.11+0.3).toFixed(1), cost:+(f3?rnd(0.3,0.5):rnd(0.6,0.9)).toFixed(2)};
}
const JR_PTS=[25,18,15,12,10,8,6,4,2,1];
function academyAfterRace(){
  const A=S.academy; if(!A) return; let cost=0;
  A.jr.forEach(j=>{ const avg=j.series==='F3'?66:73, perf=overall(j)+gauss()*4.5;
    const pos=clamp(Math.round(11-(perf-avg)*1.5+gauss()*2.5),1,26); j.res.push(pos); j.pts+=JR_PTS[pos-1]||0;
    if(pos===1) news(`🏆 Akademiföraren ${j.name} vann i ${j.series}!`);
    const g=j.pot-overall(j); if(g>0 && Math.random()<(0.16+g*0.025)*(0.85+A.lvl*0.15)){ const k=STATS.filter(x=>j[x]<99).sort((a,b)=>j[a]-j[b]+rnd(-3,3))[0]; if(k) j[k]++; }
    cost+=j.cost/24; });
  cost+=(A.lvl-1)*0.05; if(cost){ S.money-=cost; S.spent+=cost*0.5; }
}
function seriesPos(j){ // uppskattad mästerskapsplacering
  const n=j.res.length||1, ppr=j.pts/n; return clamp(Math.round(14-ppr*0.95),1,24); }
function academySeasonEnd(){
  const A=S.academy; if(!A) return;
  A.jr.forEach(j=>{ const p=seriesPos(j); news(`🎓 ${j.name} slutade P${p} i ${j.series} ${S.season-1}.`); j.age++; j.pts=0; j.res=[];
    const g=j.pot-overall(j); if(g>0) STATS.forEach(k=>{ if(Math.random()<0.5) j[k]=Math.min(99,j[k]+1); }); });
  A.pool=[]; for(let i=0;i<5;i++) A.pool.push(makeJunior()); A.s=S.season;
}
function jrSign(i){ const A=S.academy, j=A.pool[i]; if(A.jr.length>=4) return toast('Akademin är full (max 4).'); if(S.money<j.fee) return toast('Inte tillräckligt med pengar.');
  uiModal({icon:'🎓',sub:'JUNIORAKADEMI',title:`Värva ${j.name}?`,html:`${j.series} · ${j.age} år · betyg ${overall(j)} · potential ${j.pot}<div class="ng-costs" style="margin-top:12px"><div><span>Värvningsavgift</span><b>${M(j.fee)}</b></div><div><span>Kostnad per säsong</span><b>${M(j.cost)}</b></div></div>`,
    buttons:[{t:'Värva till akademin',cls:'primary',fn:()=>{ S.money-=j.fee; A.jr.push(j); A.pool.splice(i,1); news(`🎓 ${j.name} (${j.series}) ansluter till ${myTeam().name}s juniorakademi.`); save(); render(); }},{t:'Avbryt'}]}); }
function jrRelease(id){ const A=S.academy, j=A.jr.find(x=>x.id===id);
  uiModal({icon:'👋',sub:'JUNIORAKADEMI',title:`Släpp ${j.name}?`,html:'Föraren lämnar akademin och kan inte värvas tillbaka.',buttons:[{t:'Släpp',cls:'danger',fn:()=>{ A.jr=A.jr.filter(x=>x.id!==id); if(S.drivers[id]) S.drivers[id].inAcademy=null; news(`${j.name} lämnar juniorakademin.`); save(); render(); }},{t:'Avbryt'}]}); }
function jrUp(id){ const j=S.academy.jr.find(x=>x.id===id); j.series='F2'; j.cost=+(j.cost+0.3).toFixed(2); news(`⬆️ ${j.name} flyttas upp till F2.`); save(); render(); }
function acUpgrade(){ const A=S.academy, c=[0,3,6][A.lvl]; if(A.lvl>=3) return; if(S.money<c) return toast('Inte tillräckligt med pengar.');
  uiModal({icon:'🏗️',sub:'JUNIORAKADEMI',title:`Uppgradera till nivå ${A.lvl+1}?`,html:`Snabbare utveckling för alla juniorer (+15 %). Kostar ${M(c)} plus ${M(0.05*24)}/säsong i drift.`,buttons:[{t:'Uppgradera',cls:'primary',fn:()=>{ S.money-=c; S.spent+=c; A.lvl++; save(); render(); }},{t:'Avbryt'}]}); }
function jrPromote(id){
  const j=S.academy.jr.find(x=>x.id===id), tm=myTeam(), mine=tm.drivers.map(D);
  uiModal({icon:'🏎️',sub:'BEFORDRAN TILL F1',title:`${j.name} till Formel 1`,html:`Vem ska lämna plats? Den som lämnar blir fri agent och får avgångsvederlag.<div class="hs" style="margin-top:12px">${mine.map(m=>`<div class="hs-c"><small>${m.name}</small><b>Betyg ${overall(m)}</b><em>Vederlag ${M(severance(m))}</em></div>`).join('')}</div>`,
    buttons:mine.map(m=>({t:`Ersätt ${m.name.split(' ').slice(-1)}`,cls:'primary',fn:()=>{
      const sev=severance(m); S.money-=sev; const u=usedNums(); let n; do{ n=ri(2,99);}while(u.has(n));
      const nd={id:j.id,name:j.name,nat:j.nat,num:n,age:j.age,pace:j.pace,race:j.race,tyre:j.tyre,wet:j.wet,pot:j.pot,salary:1.0,team:S.teamId,points:0,wins:0,podiums:0,poles:0,morale:85,contract:S.season+2,results:[],rookie:true,dev:{},academy:true};
      const ex=S.drivers[nd.id]; if(ex){ Object.assign(ex,{pace:j.pace,race:j.race,tyre:j.tyre,wet:j.wet,pot:j.pot,age:j.age,salary:Math.max(1.0,ex.salary),team:S.teamId,contract:S.season+2,morale:85,academy:true,inAcademy:null}); }
      else S.drivers[nd.id]=nd;
      tm.drivers[tm.drivers.indexOf(m.id)]=nd.id; m.team=null;
      if(S.weekend&&S.weekend.setup){ S.weekend.setup[nd.id]=JSON.parse(JSON.stringify(S.weekend.setup[m.id]||{})); }
      S.academy.jr=S.academy.jr.filter(x=>x.id!==id);
      news(`🎉 ${nd.name} tar steget från akademin till F1 och ersätter ${m.name}!`); save(); render(); }})).concat([{t:'Avbryt'}])});
}

// ---------------------------------------------------------------- skärm: Akademi & utveckling
screens.academy = function(){
  careerInit(); const tm=myTeam(), A=S.academy;
  const stat=(d,k)=>{ const g=(d.dev||{})[k]||0; return `<div class="dv-s"><span>${STATN[k]}</span><i><b style="width:${clamp((d[k]-60)/39*100,3,100)}%"></b></i><em>${d[k]}${g?`<sup class="${g>0?'up':'dn'}">${g>0?'+':''}${g}</sup>`:''}</em></div>`; };
  const potBar=(d)=>{ const o=overall(d); return `<div class="dv-pot"><span>Betyg <b>${o}</b></span><i><b style="width:${(o-60)/39*100}%"></b><u style="left:${(d.pot-60)/39*100}%"></u></i><span>Potential <b>${d.pot}</b></span></div>`; };
  const myCards=tm.drivers.map(id=>{ const d=D(id), [st,sc]=devStatus(d), [fm,fc]=formOf(d);
    return `<div class="dv-card" style="--tc:${tm.color}">${helmetSVG(d,84)}<div class="dv-b"><div class="dv-h"><b>${d.name}</b><span class="pill ${sc}">${st}</span><span class="pill ${fc}">${fm}</span></div>
      <small>${d.age} år · moral ${d.morale} · kontrakt t.o.m. ${d.contract}${d.academy?' · 🎓 egen junior':''}</small>${potBar(d)}<div class="dv-stats">${STATS.map(k=>stat(d,k)).join('')}</div></div></div>`; }).join('');
  const jrCard=j=>{ const o=overall(j), canUp=j.series==='F3'&&o>=70, canF1=j.series==='F2'&&o>=78&&j.age>=18;
    return `<div class="jr-card"><div class="jr-h"><span class="ser ${j.series}">${j.series}</span><b>${j.name}</b><small>${j.nat} · ${j.age} år</small></div>
      ${potBar(j)}<div class="dv-stats">${STATS.map(k=>`<div class="dv-s"><span>${STATN[k]}</span><i><b style="width:${clamp((j[k]-60)/39*100,3,100)}%"></b></i><em>${j[k]}</em></div>`).join('')}</div>
      <div class="jr-res"><span>Mästerskap <b>${j.res.length?'P'+seriesPos(j):'–'}</b></span><span>Poäng <b>${j.pts}</b></span><span>Senast <b>${j.res.length?'P'+j.res[j.res.length-1]:'–'}</b></span></div>
      <div class="jr-acts">${canF1?`<button class="sm primary" onclick="jrPromote('${j.id}')">🏎️ Till F1</button>`:''}${canUp?`<button class="sm" onclick="jrUp('${j.id}')">⬆️ Till F2</button>`:''}<button class="sm ghost" onclick="jrRelease('${j.id}')">Släpp</button></div></div>`; };
  const poolCard=(j,i)=>`<div class="jr-card pool"><div class="jr-h"><span class="ser ${j.series}">${j.series}</span><b>${j.name}</b><small>${j.nat} · ${j.age} år</small></div>${potBar(j)}
      <div class="jr-res"><span>Avgift <b>${M(j.fee)}</b></span><span>Per säsong <b>${M(j.cost)}</b></span></div><button class="sm primary wide" onclick="jrSign(${i})">Värva till akademin</button></div>`;
  const m=S.media, mbar=(l,v,c)=>`<div class="md-m"><span>${l}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${Math.round(v)}</em></div>`;
  return `<div class="pagehead"><h1>Akademi & utveckling</h1><p class="sub">Förarnas utveckling, din juniorakademi i F2/F3 och hur styrelse och fans ser på stallet.</p></div>
   <div class="ac-top"><section class="card"><h2>Dina förare</h2><div class="dv-grid">${myCards}</div>
     <p class="small">Unga förare växer mot sin potential under säsongen och över vintern – snabbare med bra resultat, hög moral, bra simulator och tävlingsingenjör. Från ca 34 år börjar förmågan avta.</p></section>
     <section class="card md-card"><h2>Styrelse & fans</h2>${mbar('Styrelsens förtroende',m.board,m.board<30?'#e10600':m.board<55?'#ffb020':'#36c24a')}${mbar('Fansens stöd',m.fans,'#3d9bff')}
       <p class="small">Påverkas av resultat och dina svar på presskonferenser. Fansens stöd ger sponsorbonus varje race (${M(Math.max(0,(m.fans-50)*0.006))}).</p></section></div>
   <section class="card"><div class="ac-h"><h2>Juniorakademi <small>nivå ${A.lvl}/3 · ${A.jr.length}/4 platser</small></h2>${A.lvl<3?`<button class="sm" onclick="acUpgrade()">🏗️ Uppgradera akademin (${M([0,3,6][A.lvl])})</button>`:''}</div>
     ${A.jr.length?`<div class="jr-grid">${A.jr.map(jrCard).join('')}</div>`:'<p class="small">Akademin är tom – värva talanger nedan. F3-förare kan flyttas upp till F2 vid betyg 70, F2-förare kan ta steget till F1 vid betyg 78.</p>'}</section>
   <section class="card"><h2>Talangscouting <small>nya namn varje säsong</small></h2><div class="jr-grid">${A.pool.map(poolCard).join('')||'<small>Inga fler talanger denna säsong.</small>'}</div></section>`;
};

// ---------------------------------------------------------------- 9. MEDIA / PRESSKONFERENSER
function pressCtx(){
  if(!RACE||!RACE.result) return null;
  const tm=myTeam(), ids=tm.drivers, pos=id=>{ const i=RACE.result.indexOf(id); return i<RACE.finishers?i+1:99; };
  const [a,b]=ids.slice().sort((x,y)=>pos(x)-pos(y)), best=pos(a), A=D(a), B=D(b), qs=[];
  const out=RACE.cars.filter(c=>ids.includes(c.id)&&c.out), pens=RACE.cars.filter(c=>ids.includes(c.id)&&c.penT);
  const E=(t,fx)=>({t,fx});
  if(best===1) qs.push({q:`En enorm seger för ${A.name}! Är ${tm.name} nu en titelkandidat?`,a:[E('Vi tar ett race i taget. Fantastiskt jobb av alla i fabriken.',{board:3,fans:2}),E('Absolut. Vi är här för att vinna mästerskapet.',{fans:6,board:1,m:{[a]:4}}),E('Ärligt talat hade vi lite tur i dag.',{fans:-3,board:-1,m:{[a]:-4}})]});
  else if(best<=3) qs.push({q:`Pallplats för ${A.name}. Hur nära är ni toppen?`,a:[E('Vi närmar oss för varje race – uppgraderingarna fungerar.',{board:2,fans:3}),E('Nästa gång står vi överst på pallen.',{fans:5,m:{[a]:3},board:-1}),E('Vi är realistiska – det här var max i dag.',{board:2})]});
  else if(best<=10) qs.push({q:`Poäng men inget mer. Är ni nöjda med P${best}?`,a:[E('Poäng är poäng – vi bygger vidare.',{board:1}),E('Nej, vi förväntar oss mer av bilen.',{fans:2,board:-1}),E('Föraren gjorde ett starkt jobb, bilen höll inte hela vägen.',{m:{[a]:3},board:-1})]});
  else qs.push({q:`Inga poäng i dag. Vad gick fel för ${tm.name}?`,a:[E('Vi tar ansvar som stall och analyserar allt.',{board:2,fans:1}),E('Bilen är helt enkelt inte tillräckligt snabb än.',{board:-3,fans:-1}),E(`Förarna måste prestera bättre.`,{m:{[a]:-5,[b]:-5},board:1,fans:-3})]});
  if(out.length) { const c=out[0]; qs.push({q:`${D(c.id).name} bröt med ${String(c.out).toLowerCase()}. Har ni problem med tillförlitligheten?`,a:[E('Det var otur – vi har full koll på komponenterna.',{board:-1}),E('Vi måste bli bättre, och det börjar i fabriken.',{board:2,fans:1}),E('Ingen kommentar.',{fans:-3})]}); }
  else if(pens.length){ const c=pens[0]; qs.push({q:`${D(c.id).name} fick ${c.penT} sekunders straff. Var det rättvist?`,a:[E('Domarna har ett svårt jobb. Vi accepterar beslutet.',{board:2}),E('Helt orimligt – vi kommer att begära en förklaring.',{fans:5,board:-3}),E(`${D(c.id).name.split(' ').slice(-1)} vet att det inte får hända.`,{m:{[c.id]:-5},board:1})]}); }
  else if(pos(a)<99 && pos(b)<99) qs.push({q:`${A.name} slog ${B.name} igen. Vem är egentligen förare 1?`,a:[E(`${A.name.split(' ').slice(-1)} levererar just nu – det talar för sig själv.`,{m:{[a]:5,[b]:-6}}),E('De har exakt samma möjligheter.',{m:{[a]:1,[b]:2},board:1}),E(`${B.name.split(' ').slice(-1)} kommer tillbaka starkt, var så säker.`,{m:{[b]:5,[a]:-2}})]});
  const exp=ids.map(D).find(d=>d.contract<=S.season);
  if(exp && Math.random()<0.6) qs.push({q:`Det ryktas att ${exp.name} har pratat med andra stall. Stannar hen?`,a:[E(`${exp.name.split(' ').slice(-1)} är en viktig del av vår framtid.`,{m:{[exp.id]:6}}),E('Vi pratar om framtiden när det är dags.',{m:{[exp.id]:-1}}),E('Ingen är större än teamet.',{m:{[exp.id]:-6},board:2})]});
  const jr=(S.academy&&S.academy.jr||[]).find(j=>j.res.length&&j.res[j.res.length-1]<=3);
  if(jr && qs.length<3) qs.push({q:`Er junior ${jr.name} gick på pallen i ${jr.series}. Är hen redo för F1?`,a:[E('Hen är på rätt väg, men vi har inte bråttom.',{board:1}),E('Hen är redo snart – håll utkik.',{fans:4,m:Object.fromEntries(ids.map(i=>[i,-2]))}),E('Vi fokuserar på våra F1-förare.',{m:Object.fromEntries(ids.map(i=>[i,2]))})]});
  return {gp:track().country, best, q:qs.slice(0,2), i:0, sum:[]};
}
function applyFx(fx){
  const m=S.media; if(fx.board) m.board=clamp(m.board+fx.board,0,100); if(fx.fans) m.fans=clamp(m.fans+fx.fans,0,100);
  Object.entries(fx.m||{}).forEach(([id,v])=>{ const d=S.drivers[id]; if(d) d.morale=clamp(d.morale+v,20,100); });
}
function fxTxt(fx){ const p=[]; if(fx.board) p.push(`Styrelsen ${fx.board>0?'+':''}${fx.board}`); if(fx.fans) p.push(`Fans ${fx.fans>0?'+':''}${fx.fans}`);
  Object.entries(fx.m||{}).forEach(([id,v])=>p.push(`${D(id).name.split(' ').slice(-1)} ${v>0?'+':''}${v} moral`)); return p.join(' · ')||'Ingen påverkan'; }
function showPress(){
  const P=S.press; if(!P||!P.q.length){ S.press=null; return; } document.getElementById('press')?.remove();
  const el=document.createElement('div'); el.id='press'; el.className='uim press';
  const tm=myTeam(), done=P.i>=P.q.length, m=S.media;
  const mb=(l,v,c)=>`<div class="md-m"><span>${l}</span><i><b style="width:${v}%;background:${c}"></b></i><em>${Math.round(v)}</em></div>`;
  el.innerHTML=`<div class="uim-box pr-box" style="--tc:${tm.color}"><div class="pr-top"><div class="pr-mic">🎙️</div><div><small class="uim-sub">PRESSKONFERENS · ${P.gp.toUpperCase()} GP</small><h3>${done?'Tack, det var allt för i dag':`Fråga ${P.i+1} av ${P.q.length}`}</h3></div></div>
   ${done?`<div class="pr-sum">${P.sum.map(s=>`<div><b>“${s.a}”</b><small>${s.fx}</small></div>`).join('')}</div>${mb('Styrelsens förtroende',m.board,m.board<30?'#e10600':m.board<55?'#ffb020':'#36c24a')}${mb('Fansens stöd',m.fans,'#3d9bff')}
     <div class="uim-acts"><button class="primary" onclick="pressClose()">Lämna presskonferensen</button></div>`
   :`<div class="pr-q"><span>${P.q[P.i].j||'Journalist'}</span>${P.q[P.i].q}</div><div class="pr-a">${P.q[P.i].a.map((a,k)=>`<button onclick="pressAns(${k})"><b>${a.l||['Diplomatisk','Självsäker','Rak','Lättsam'][k]}</b>${a.t}</button>`).join('')}</div>
     <button class="pr-skip" onclick="pressSkip()">Skicka presschefen i stället (styrelsen −1)</button>`}</div>`;
  document.body.appendChild(el);
}
function pressAns(k){ const P=S.press, a=P.q[P.i].a[k]; applyFx(a.fx); P.sum.push({a:a.t,fx:fxTxt(a.fx)}); P.i++; save(); showPress(); }
function pressSkip(){ S.media.board=clamp(S.media.board-1,0,100); S.press=null; save(); document.getElementById('press')?.remove(); }
function pressClose(){ const m=S.media; if(m.board<25) news('⚠️ Styrelsen är missnöjd med hur stallet leds. Resultat krävs.'); S.press=null; save(); document.getElementById('press')?.remove(); render(); }

// ---------------------------------------------------------------- koppla in efter varje race
closeWeekend = (function(orig){ return function(){
  careerInit();
  let ctx=null; try{ ctx=pressCtx(); }catch(e){ console.warn(e); }
  const fansBonus=Math.max(0,(S.media.fans-50)*0.006);
  // styrelsen reagerar på resultat mot förväntan
  try{ const exp=carRank(S.teamId)*2, best=Math.min(...myTeam().drivers.map(id=>{ const i=RACE.result.indexOf(id); return i<RACE.finishers?i+1:25; }));
    S.media.board=clamp(S.media.board+(best<=exp-2?2:best<=exp+2?0:-2),0,100); }catch(e){}
  orig();
  S.money+=fansBonus;
  try{ devAfterRace(); academyAfterRace(); }catch(e){ console.warn(e); }
  if(ctx && ctx.q.length && S.round<=24) S.press=ctx;
  save(); render();
}; })(closeWeekend);

// ---------------------------------------------------------------- Resultatmatris (ny design)
sprintFinish = (function(orig){ return function(){ orig(); try{ const r=S.weekend.sprintRes; r.order.forEach((id,i)=>{ const d=D(id); d.sres=d.sres||[]; d.sres[S.round]=i<r.fin?i+1:99; }); save(); }catch(e){} }; })(sprintFinish);
function resultMatrix(){
  const dor=driverOrder(), done=S.round, tm=myTeam();
  const code=t=>({australia:'AUS',china:'CHN',japan:'JPN',bahrain:'BHR',saudi:'KSA',miami:'MIA',imola:'EMI',monaco:'MON',spain:'ESP',canada:'CAN',austria:'AUT',britain:'GBR',belgium:'BEL',hungary:'HUN',netherlands:'NED',italy:'ITA',baku:'AZE',azerbaijan:'AZE',singapore:'SIN',usa:'USA',austin:'USA',mexico:'MEX',brazil:'BRA',vegas:'LVG',lasvegas:'LVG',qatar:'QAT',abudhabi:'ABU',madrid:'MAD'}[t.id]||t.id.slice(0,3).toUpperCase());
  const cell=(d,i)=>{ if(i>=done) return `<td class="rm-f"></td>`; const p=d.results[i], s=(d.sres||[])[i];
    if(!p) return `<td class="rm-n">–</td>`;
    const cls=p>22?'dnf':p===1?'g':p===2?'s':p===3?'b':p<=10?'pt':'np';
    return `<td class="rm-${cls}" title="${TRACKS[i].country}: ${p>22?'Bröt':'P'+p}${s&&s<99?` · sprint P${s}`:''}"><span>${p>22?'DNF':p}</span>${s&&s<=8?`<sup>${s}</sup>`:''}</td>`; };
  return `<section class="card rm-card"><div class="rm-head"><h2>Resultatmatris</h2>
     <div class="rm-leg"><span class="rm-g">1</span>Vinst<span class="rm-s">2</span><span class="rm-b">3</span>Pall<span class="rm-pt">P</span>Poäng<span class="rm-np">P</span>Utan poäng<span class="rm-dnf">DNF</span>Bröt<span class="rm-sp">sup</span>Sprint topp 8</div></div>
   <div class="rm-scroll"><table class="rm"><thead><tr><th class="rm-pos">P</th><th class="rm-drv">Förare</th>${TRACKS.map((t,i)=>`<th class="${i===done?'next':i>done?'fut':''}" title="${t.country} GP"><b class="rm-cd">${code(t)}</b><small class="rm-rn">${i+1}</small>${SPRINTS.includes(t.id)?'<i>S</i>':''}</th>`).join('')}<th class="rm-pts">Poäng</th></tr></thead>
   <tbody>${dor.map((d,k)=>`<tr class="${d.team===S.teamId?'me':''}" style="--tc:${teamColor(d.team)}"><td class="rm-pos">${k+1}</td><td class="rm-drv"><div>${helmetSVG(d,26)}<b>${d.name.split(' ').slice(-1)}</b><small>${T(d.team).short||''}</small></div></td>${TRACKS.map((t,i)=>cell(d,i)).join('')}<td class="rm-pts"><b>${d.points}</b></td></tr>`).join('')}</tbody></table></div></section>`;
}
screens.standings = (function(orig){ return function(){
  let h=orig(); h=h.replace(/<h2 style="margin-top:18px">Resultatmatris<\/h2><div class="scroll"><table class="matrix">[\s\S]*?<\/table><\/div>/,'');
  return h+resultMatrix();
}; })(screens.standings);

// ---------------------------------------------------------------- Presskonferenser 2.0 – stor frågebank, varierad varje gång
const PRESS_J=[['Tom','Autosport'],['Sara','Viaplay'],['Marco','Gazzetta dello Sport'],['Julien','L\'Équipe'],['Hanna','Expressen'],['Ben','Sky Sports F1'],['Lukas','auto motor und sport'],['Ana','Marca'],['Ken','The Race'],['Emily','BBC Sport'],['Rafael','Globo'],['Mia','RaceFans']];
const pv=a=>a[Math.floor(Math.random()*a.length)];
pressCtx = function(){
  if(!RACE||!RACE.result) return null;
  const tm=myTeam(), ids=tm.drivers, pos=id=>{ const i=RACE.result.indexOf(id); return i<RACE.finishers?i+1:99; };
  const [a,b]=ids.slice().sort((x,y)=>pos(x)-pos(y)), best=pos(a), A=D(a), B=D(b), an=A.name.split(' ').pop(), bn=B.name.split(' ').pop();
  const gp=track().country, cor=constructorOrder(), cp=cor.findIndex(t=>t.id===S.teamId)+1, rival=cor[cp-2]||cor[cp], rn=rival?rival.name:'';
  const E=(l,t,fx)=>({l,t,fx}), pool=[];
  const Q=(key,w,qs,ans)=>pool.push({key,w,q:pv(qs),a:ans});
  // --- resultat
  if(best===1) Q('win',5,[`En enorm seger för ${A.name} i ${gp}! Är ${tm.name} nu en titelkandidat?`,`${an} var ostoppbar i dag. Hur känns det i garaget just nu?`,`Var det här ${tm.name}s bästa helg på länge?`],
    [E('Diplomatisk','Vi tar ett race i taget. Fantastiskt jobb av alla i fabriken.',{board:3,fans:2}),E('Självsäker','Absolut. Vi är här för att vinna mästerskapet.',{fans:6,board:1,m:{[a]:4}}),E('Rak','Ärligt talat hade vi lite tur med timingen i dag.',{fans:-3,board:-1,m:{[a]:-4}}),E('Lättsam','Champagnen var god – vi vill ha mer av den!',{fans:5,m:{[a]:2}})]);
  else if(best<=3) Q('pod',5,[`Pallplats för ${A.name}. Hur nära är ni toppen?`,`${an} på pallen i ${gp} – var det max i dag?`,`Ännu en pall. Är segern nästa steg?`],
    [E('Diplomatisk','Vi närmar oss för varje race – uppgraderingarna fungerar.',{board:2,fans:3}),E('Självsäker','Nästa gång står vi överst på pallen.',{fans:5,m:{[a]:3},board:-1}),E('Rak','Vi är realistiska – det här var max i dag.',{board:2}),E('Lättsam',`${an} har övat på sitt pallfirande, så vi får se till att det blir fler.`,{fans:4,m:{[a]:2}})]);
  else if(best<=10) Q('pts',4,[`Poäng men inget mer. Är ni nöjda med P${best}?`,`P${best} i ${gp}. Var det ett bra resultat för er?`,`Ni plockar poäng men kommer inte längre fram. Vad saknas?`],
    [E('Diplomatisk','Poäng är poäng – vi bygger vidare.',{board:1}),E('Självsäker','Vi förväntar oss mer av bilen, och det kommer.',{fans:2,board:-1}),E('Rak','Bilen höll inte tempot hela vägen – det måste vi lösa.',{board:1,fans:-1}),E('Försvarande',`${an} gjorde ett starkt jobb med det vi hade.`,{m:{[a]:3},board:-1})]);
  else Q('nopts',5,[`Inga poäng i dag. Vad gick fel för ${tm.name}?`,`En tung dag i ${gp}. Hur förklarar ni tempot?`,`Fansen är besvikna – vad säger du till dem?`],
    [E('Diplomatisk','Vi tar ansvar som stall och analyserar allt.',{board:2,fans:1}),E('Rak','Bilen är helt enkelt inte tillräckligt snabb än.',{board:-3,fans:-1}),E('Kritisk','Förarna måste prestera bättre.',{m:{[a]:-5,[b]:-5},board:1,fans:-3}),E('Optimistisk','Det här är en dålig dag, inte en dålig säsong.',{fans:3,board:-1})]);
  // --- haverier, straff, krasch
  const out=RACE.cars.filter(c=>ids.includes(c.id)&&c.out), pens=RACE.cars.filter(c=>ids.includes(c.id)&&c.penT);
  if(out.length){ const c=out[0], n=D(c.id).name; const tech=/haveri|fel|Växel/i.test(String(c.out));
    if(tech) Q('rel',4,[`${n} bröt med ${String(c.out).toLowerCase()}. Har ni problem med tillförlitligheten?`,`Ännu ett tekniskt fel. Är motorn ett problem för er?`,`Hur frustrerande var ${String(c.out).toLowerCase()} för ${n.split(' ').pop()}?`],
      [E('Diplomatisk','Det var otur – vi har full koll på komponenterna.',{board:-1}),E('Ansvarstagande','Vi måste bli bättre, och det börjar i fabriken.',{board:2,fans:1}),E('Kort','Ingen kommentar.',{fans:-3}),E('Kritisk','Leverantören har en del att förklara.',{fans:2,board:-2})]);
    else Q('crash',4,[`${n} kraschade i dag. Tog hen för stora risker?`,`Hur ser du på ${n.split(' ').pop()}s olycka?`],
      [E('Stöttande','Racing är racing – hen hade inget val.',{m:{[c.id]:4}}),E('Rak','Det var ett onödigt misstag.',{m:{[c.id]:-5},board:1}),E('Diplomatisk','Vi pratar igenom det internt.',{board:1}),E('Lättsam','Mekanikerna har fått sin träning för veckan.',{fans:3,m:{[c.id]:1}})]); }
  if(pens.length){ const c=pens[0], n=D(c.id).name;
    Q('pen',4,[`${n} fick ${c.penT} sekunders straff. Var det rättvist?`,`Domarna slog till mot ${n.split(' ').pop()}. Din åsikt?`],
      [E('Diplomatisk','Domarna har ett svårt jobb. Vi accepterar beslutet.',{board:2}),E('Kritisk','Helt orimligt – vi kommer att begära en förklaring.',{fans:5,board:-3}),E('Rak',`${n.split(' ').pop()} vet att det inte får hända.`,{m:{[c.id]:-5},board:1}),E('Lättsam','Vi köper en linjal till honom inför nästa race.',{fans:3,m:{[c.id]:-1}})]); }
  // --- stallkamrater
  if(pos(a)<99&&pos(b)<99&&a!==b) Q('mates',3,[`${A.name} slog ${B.name} igen. Vem är egentligen förare 1?`,`Hur hanterar du rivaliteten mellan ${an} och ${bn}?`,`${bn} verkar ha det tufft mot ${an}. Är hen orolig?`],
    [E(`Backa ${an}`,`${an} levererar just nu – det talar för sig själv.`,{m:{[a]:5,[b]:-6}}),E('Jämlik','De har exakt samma möjligheter.',{m:{[a]:1,[b]:2},board:1}),E(`Backa ${bn}`,`${bn} kommer tillbaka starkt, var så säker.`,{m:{[b]:5,[a]:-2}}),E('Lättsam','Så länge de inte krockar med varandra är jag nöjd.',{fans:3})]);
  // --- mästerskap och rivaler
  if(rival) Q('rival',2,[`Ni ligger ${cp}:a i konstruktörsmästerskapet. Kan ni slå ${rn}?`,`${rn} säger att de inte oroar sig för er. Kommentar?`,`Vad krävs för att gå om ${rn} i tabellen?`],
    [E('Diplomatisk',`${rn} är ett starkt stall, vi fokuserar på oss själva.`,{board:1}),E('Självsäker',`Vi går om dem före sommaruppehållet.`,{fans:5,board:-1}),E('Spydig',`Det är roligt att de pratar så mycket om oss.`,{fans:6,board:-2}),E('Rak','Vi behöver fler uppgraderingar för att vara där.',{board:2})]);
  if(S.weekend&&S.weekend.weather&&S.weekend.weather.rain>0.2) Q('rain',3,[`Ett kaotiskt regnrace. Hur var det att fatta besluten på depåmuren?`,`Prickade ni rätt med däckbytena i regnet?`],
    [E('Ödmjuk','Det var mycket gissningar – vi hade lite tur.',{board:1}),E('Självsäker','Vår strategigrupp är bäst i paddocken.',{fans:4,board:1}),E('Rak','Vi borde ha boxat tidigare.',{board:-1,fans:1}),E('Lättsam','Jag är fortfarande blöt.',{fans:3})]);
  if(S.weekend&&S.weekend.sprintRes) Q('sprint',2,[`Hur påverkade sprinten er helg?`,`Sprintformatet – älskar eller hatar du det?`],
    [E('Diplomatisk','Det ger fansen mer action, och vi anpassar oss.',{fans:2,board:1}),E('Kritisk','Det är för lite träning för teamen.',{fans:-1,board:1}),E('Positiv','Vi älskar det – fler chanser till poäng.',{fans:4}),E('Lättsam','Dubbelt så många presskonferenser, vilken glädje.',{fans:3,board:-1})]);
  // --- kontrakt, rykten, akademi, ekonomi, styrelse
  const exp=ids.map(D).find(d=>d.contract<=S.season);
  if(exp) Q('contract',3,[`Det ryktas att ${exp.name} har pratat med andra stall. Stannar hen?`,`${exp.name.split(' ').pop()}s kontrakt går ut. Förhandlar ni?`],
    [E('Lojal',`${exp.name.split(' ').pop()} är en viktig del av vår framtid.`,{m:{[exp.id]:6}}),E('Avvaktande','Vi pratar om framtiden när det är dags.',{m:{[exp.id]:-1}}),E('Hård','Ingen är större än teamet.',{m:{[exp.id]:-6},board:2}),E('Hemlighetsfull','Ni får vänta och se.',{fans:2})]);
  const star=Object.values(S.drivers).filter(d=>d.team&&d.team!==S.teamId&&overall(d)>=89).sort(()=>Math.random()-.5)[0];
  if(star) Q('rumor',2,[`Ryktet säger att ${star.name} är intresserad av ${tm.name}. Stämmer det?`,`Skulle du vilja ha ${star.name} i ert stall?`],
    [E('Diplomatisk','Vi är nöjda med våra förare.',{m:Object.fromEntries(ids.map(i=>[i,3]))}),E('Öppen','Alla stall vill ha de bästa förarna.',{fans:3,m:Object.fromEntries(ids.map(i=>[i,-4]))}),E('Hemlighetsfull','Jag kommenterar inte rykten.',{fans:1}),E('Lättsam','Han får gärna ringa – jag svarar inte.',{fans:4})]);
  const jr=(S.academy&&S.academy.jr||[]).find(j=>j.res.length&&j.res[j.res.length-1]<=3);
  if(jr) Q('junior',2,[`Er junior ${jr.name} gick på pallen i ${jr.series}. Är hen redo för F1?`,`Hur ser du på ${jr.name.split(' ').pop()}s utveckling i ${jr.series}?`],
    [E('Tålmodig','Hen är på rätt väg, men vi har inte bråttom.',{board:1}),E('Entusiastisk','Hen är redo snart – håll utkik.',{fans:4,m:Object.fromEntries(ids.map(i=>[i,-2]))}),E('Fokuserad','Vi fokuserar på våra F1-förare.',{m:Object.fromEntries(ids.map(i=>[i,2]))}),E('Stolt','Akademin är framtiden för det här stallet.',{board:2})]);
  if(S.spent>COST_CAP*0.8) Q('cap',2,['Ni närmar er kostnadstaket. Måste ni bromsa utvecklingen?','Hur hanterar ni budgeten resten av året?'],
    [E('Ansvarsfull','Vi följer reglerna till punkt och pricka.',{board:3}),E('Självsäker','Vi har planerat varje euro.',{board:1,fans:1}),E('Kritisk','Taket gynnar de stora stallen.',{fans:3,board:-2}),E('Undvikande','Det är en fråga för ekonomichefen.',{fans:-1})]);
  if(S.media.board<35) Q('board',3,['Det sägs att styrelsen är missnöjd. Sitter du säkert?','Har du fortfarande ägarnas förtroende?'],
    [E('Lugn','Jag har full kontakt med styrelsen.',{board:2}),E('Självsäker','Resultaten kommer – vänta bara.',{fans:2,board:-1}),E('Rak','Vi har inte levererat, det vet jag.',{board:3,fans:-1}),E('Irriterad','Nästa fråga.',{fans:-3,board:-1})]);
  if(ids.some(id=>D(id).rookie||D(id).age<=21)){ const r=ids.map(D).find(d=>d.rookie||d.age<=21); Q('rookie',2,[`Hur tycker du att ${r.name} hanterar trycket som ung förare?`,`${r.name.split(' ').pop()} är en av de yngsta på griden. Vad har hen lärt sig?`],
    [E('Stöttande','Hen växer för varje helg.',{m:{[r.id]:5}}),E('Krävande','Hen måste lära sig snabbare.',{m:{[r.id]:-4},board:1}),E('Stolt','Hen kommer att bli världsmästare en dag.',{fans:4,m:{[r.id]:3}}),E('Lättsam','Hen är yngre än vissa av våra däck.',{fans:3})]); }
  Q('next',1,[`Vad förväntar du dig av nästa race i ${(TRACKS[S.round+1]||track()).country}?`,'Vad blir fokus inför nästa helg?'],
    [E('Försiktig','Vi tar det helg för helg.',{board:1}),E('Självsäker','Vi siktar på pallen.',{fans:4,board:-1}),E('Teknisk','Vi har nya delar på väg, så det blir intressant.',{fans:2,board:1}),E('Lättsam','Mest av allt bättre kaffe i motorhemmet.',{fans:3})]);
  // välj 3 frågor: viktiga först, undvik nyligen ställda, blanda
  const recent=S.media.recent||[];
  const pick3=[]; const avail=pool.filter(p=>!recent.includes(p.key)).concat(pool.filter(p=>recent.includes(p.key)));
  while(pick3.length<3 && avail.length){ const tot=avail.reduce((s,p)=>s+p.w*(recent.includes(p.key)?0.15:1),0); let r=Math.random()*tot, i=0;
    for(;i<avail.length;i++){ r-=avail[i].w*(recent.includes(avail[i].key)?0.15:1); if(r<=0) break; } pick3.push(avail.splice(Math.min(i,avail.length-1),1)[0]); }
  S.media.recent=pick3.map(p=>p.key).concat(recent).slice(0,6);
  pick3.forEach(p=>{ const j=pv(PRESS_J); p.j=`${j[0]}, ${j[1]}`; p.a=p.a.sort(()=>Math.random()-.5); });
  return {gp, best, q:pick3, i:0, sum:[]};
};

// ---------------------------------------------------------------- Förarmarknad → juniorakademi (unga förare under 83)
const acEligible = d => !d.team && !d.inAcademy && !d.reserveOf && d.age<24 && overall(d)<83;   // bara förare utan kontrakt
function toAcademyCost(d){ return +(buyout(d) + marketValue(d)*0.6).toFixed(1); }
function toAcademy(id){
  careerInit(); const d=D(id), A=S.academy, cost=toAcademyCost(d), from=d.team?T(d.team):null;
  if(A.jr.length>=4) return toast('Akademin är full (max 4). Släpp någon först.');
  uiModal({icon:'🎓',sub:'FÖRARMARKNAD → JUNIORAKADEMI',title:`Värva ${d.name} till akademin?`,
    html:`${d.age} år · betyg ${overall(d)} · potential ${d.pot}. ${d.name.split(' ').pop()} lämnar ${from?from.name+' och ':''}F1-griden och utvecklas i F2 i din akademi – snabbare med en uppgraderad akademi. Hen kan befordras till F1 vid betyg 78.
      <div class="ng-costs" style="margin-top:12px">${from?`<div><span>Utköp från ${from.name}</span><b>${M(buyout(d))}</b></div>`:''}<div><span>Avgift</span><b>${M(marketValue(d)*0.6)}</b></div><div class="tot"><span>Totalt</span><b>${M(cost)}</b></div><div><span>Kostnad per säsong</span><b>${M(0.8)}</b></div><div><span>Kassa efter</span><b class="${S.money-cost<0?'neg':''}">${M(S.money-cost)}</b></div></div>`,
    buttons:[{t:'Värva till akademin',cls:'primary',fn:()=>{
      if(S.money<cost) return toast('Inte tillräckligt med pengar.');
      S.money-=cost;
      if(from){ const fa=freeAgents().sort((x,y)=>overall(y)-overall(x))[0]||makeRookie(); seatSwap(from.id,d.id,fa.id); fa.team=from.id; newContract(fa,from.id); news(`${fa.name} ersätter ${d.name} hos ${from.name}.`); }
      d.team=null; d.inAcademy=S.teamId;
      A.jr.push({id:d.id,name:d.name,nat:d.nat,age:d.age,series:'F2',pace:d.pace,race:d.race,tyre:d.tyre,wet:d.wet,pot:d.pot,pts:0,res:[],fee:0,cost:0.8,fromF1:true});
      news(`🎓 ${d.name} värvas till ${myTeam().name}s juniorakademi${from?' från '+from.name:''}.`); save(); render(); }},{t:'Avbryt'}]});
}
screens.drivers = (function(orig){ return function(){
  let h=orig();
  Object.values(S.drivers).filter(acEligible).forEach(d=>{
    h=h.replace(`<button class="sm primary" onclick="sign('${d.id}')">Värva</button>`,
      `<span class="mk-btns"><button class="sm" onclick="toAcademy('${d.id}')" title="Till juniorakademin (${M(toAcademyCost(d))})">🎓 Akademi</button><button class="sm primary" onclick="sign('${d.id}')">Värva</button></span>`); });
  return h;
}; })(screens.drivers);

// ---------------------------------------------------------------- RESERVFÖRARE
// En reservförare står utanför griden men kan sättas in när som helst mellan helgerna, och hoppar in automatiskt om en ordinarie förare blir sjuk.
const reserveOf = () => S.reserve && S.drivers[S.reserve] ? S.drivers[S.reserve] : null;
function reserveCost(d){ return +(buyout(d) + (d.team?0:marketValue(d)*0.25) + 0.3).toFixed(1); }
function makeReserve(d, cost){
  const tm=myTeam(), old=reserveOf();
  if(cost && S.money<cost) return toast('Inte tillräckligt med pengar.');
  if(cost) S.money-=cost;
  if(old){ old.reserveOf=null; news(`${old.name} är inte längre reservförare.`); }
  const from=d.team&&d.team!==S.teamId?T(d.team):null;
  if(from){ const fa=freeAgents().filter(x=>x.id!==d.id).sort((x,y)=>overall(y)-overall(x))[0]||makeRookie(); seatSwap(from.id,d.id,fa.id); fa.team=from.id; newContract(fa,from.id); news(`${fa.name} ersätter ${d.name} hos ${from.name}.`); }
  d.team=null; d.inAcademy=null; d.reserveOf=S.teamId; d.salary=Math.max(0.5,Math.min(d.salary,1.5)); d.contract=Math.max(d.contract||0,S.season+1);
  S.reserve=d.id; news(`🦺 ${d.name} är ny reservförare för ${tm.name}.`); save(); render();
}
function toReserve(id){
  const d=D(id), cost=reserveCost(d), from=d.team?T(d.team):null, old=reserveOf();
  uiModal({icon:'🦺',sub:'RESERVFÖRARE',title:`Värva ${d.name} som reservförare?`,
    html:`Betyg ${overall(d)} · ${d.age} år${d.pot?` · potential ${d.pot}`:''}. Reservföraren kör inte ordinarie men kan sättas in i bilen mellan helgerna och hoppar in om någon blir sjuk.${old?`<br><b>${old.name}</b> slutar som reserv och blir fri agent.`:''}
      <div class="ng-costs" style="margin-top:12px">${from?`<div><span>Utköp från ${from.name}</span><b>${M(buyout(d))}</b></div>`:''}<div><span>Avgift</span><b>${M(cost-buyout(d))}</b></div><div class="tot"><span>Totalt</span><b>${M(cost)}</b></div><div><span>Lön/år</span><b>${M(Math.max(0.5,Math.min(d.salary,1.5)))}</b></div></div>`,
    buttons:[{t:'Gör till reservförare',cls:'primary',fn:()=>makeReserve(d,cost)},{t:'Avbryt'}]});
}
function jrToReserve(id){
  const j=S.academy.jr.find(x=>x.id===id); if(j.age<18) return toast('Reservförare måste vara minst 18 år.');
  let d=S.drivers[j.id];
  if(!d){ const u=usedNums(); let n; do{ n=ri(2,99);}while(u.has(n)); d=S.drivers[j.id]={id:j.id,name:j.name,nat:j.nat,num:n,age:j.age,salary:0.6,team:null,points:0,wins:0,podiums:0,poles:0,morale:80,contract:S.season+1,results:[],rookie:true,dev:{}}; }
  Object.assign(d,{pace:j.pace,race:j.race,tyre:j.tyre,wet:j.wet,pot:j.pot,age:j.age,academy:true});
  S.academy.jr=S.academy.jr.filter(x=>x.id!==id); makeReserve(d,0);
}
function reserveSwap(outId){
  const r=reserveOf(), tm=myTeam(), out=D(outId); if(!r) return;
  if(S.weekend) return toast('Byt förare mellan helgerna – inte mitt i en helg.');
  uiModal({icon:'🔄',sub:'RESERVFÖRARE',title:`Sätt in ${r.name} för ${out.name}?`,html:`${r.name} tar platsen i bilen och ${out.name} blir reservförare. Bytet gäller tills du byter tillbaka.`,
    buttons:[{t:`Byt ut ${out.name.split(' ').pop()}`,cls:'primary',fn:()=>{ const i=myTeam().drivers.indexOf(outId); if(i<0) return toast('Föraren sitter inte i bilen.'); myTeam().drivers[i]=r.id; r.team=S.teamId; r.reserveOf=null; out.team=null; out.reserveOf=S.teamId; S.reserve=out.id; out.morale=clamp(out.morale-12,20,100); r.morale=clamp(r.morale+8,20,100);
      news(`🔄 ${r.name} ersätter ${out.name} i ${tm.name}s bil.`); toast(`${r.name} in – ${out.name} är nu reserv`); save(); render(); }},{t:'Avbryt'}]});
}
function reserveRelease(){ const r=reserveOf(); if(!r) return; r.reserveOf=null; S.reserve=null; news(`${r.name} lämnar rollen som reservförare.`); save(); render(); }
// sjukdom: reserven hoppar in för helgen
openWeekend = (function(orig){ return function(){
  const fresh=!S.weekend; orig();
  if(!fresh||!S.weekend||S.weekend._sick!==undefined) return; S.weekend._sick=null;
  const r=reserveOf(); if(!r) return;
  const tm=myTeam(); const sick=tm.drivers.find(()=>Math.random()<0.018);
  if(sick){ const d=D(sick); seatSwap(S.teamId,sick,r.id); r.team=S.teamId; d.team=null; d.sickOf=S.teamId; S.weekend._sick={out:sick,in:r.id};
    S.weekend.setup[r.id]=JSON.parse(JSON.stringify(S.weekend.setup[sick])); if(S.weekend.alloc&&S.weekend.alloc[sick]){ S.weekend.alloc[r.id]=S.weekend.alloc[sick]; S.weekend.usedSets[r.id]=S.weekend.usedSets[sick]; }
    news(`🤒 ${d.name} är sjuk – reservföraren ${r.name} kör helgen i ${track().country}!`); toast(`${d.name} är sjuk – ${r.name} hoppar in`); save(); render(); }
}; })(openWeekend);
closeWeekend = (function(orig){ return function(){
  const sk=S.weekend&&S.weekend._sick; orig();
  if(sk){ const d=D(sk.out), r=D(sk.in), t=myTeam(); d.sickOf=null;
    if(t.drivers.includes(sk.in)) seatSwap(S.teamId,sk.in,sk.out); else if(!t.drivers.includes(sk.out)) t.drivers[t.drivers.findIndex(x=>D(x).team!==S.teamId)]=sk.out;
    d.team=S.teamId; r.team=null; r.reserveOf=S.teamId; S.reserve=r.id;
    // bra inhopp = utvecklingsboost
    const pos=r.results[S.round-1], exp=carRank(S.teamId)*2, mate=myTeam().drivers.find(x=>x!==sk.out), mp=mate?D(mate).results[S.round-1]:99;
    if(pos && pos<=22 && (pos<=exp || pos<mp)){ const big=pos<=3||(pos<=exp-3&&pos<mp); const n=big?2:1;
      for(let i=0;i<n;i++){ const k=STATS.filter(x=>r[x]<99).sort((a,b)=>r[a]-r[b]+rnd(-2,2))[0]; if(k){ r[k]++; r.dev=r.dev||{}; r.dev[k]=(r.dev[k]||0)+1; } }
      r.devBoost=(r.devBoost||0)+(big?6:4); r.morale=clamp(r.morale+10,20,100); r.pot=Math.min(99,r.pot+(big?1:0));
      news(`🚀 Starkt inhopp av ${r.name} (P${pos})! Utvecklingsboost${big?' och höjd potential':''}.`); toast(`${r.name} imponerade – utvecklingsboost!`); }
    news(`${d.name} är tillbaka efter sjukdomen.`); save(); render(); }
}; })(closeWeekend);
// reserven utvecklas också (långsammare än ordinarie förare)
const _devAR=devAfterRace; devAfterRace=function(){ _devAR();
  Object.values(S.drivers).forEach(d=>{ if(d.devBoost>0) d.devBoost--; });
  const r=reserveOf(); if(r && r.age<=28 && r.pot>overall(r) && Math.random()<(0.10+(r.pot-overall(r))*0.035)*0.85*(r.devBoost>0?1.8:1)){ const k=STATS.filter(x=>r[x]<99).sort((a,b)=>r[a]-r[b])[0]; r[k]++; news(`📈 Reservföraren ${r.name} utvecklas: ${STATN[k].toLowerCase()} +1.`); } };
// marknaden: reservknapp på alla andra förare, reserven syns inte som fri agent
screens.drivers = (function(orig){ return function(){
  const hide=Object.values(S.drivers).filter(d=>d.reserveOf); hide.forEach(d=>{ d._h=d.inAcademy; d.inAcademy=1; });
  let h; try{ h=orig(); } finally { hide.forEach(d=>{ d.inAcademy=d._h||null; delete d._h; }); }
  Object.values(S.drivers).filter(d=>d.team!==S.teamId && !d.inAcademy && !d.reserveOf).forEach(d=>{
    const btn=`<button class="sm" onclick="toReserve('${d.id}')" title="Som reservförare (${M(reserveCost(d))})">🦺 Reserv</button><button class="sm primary" onclick="sign('${d.id}')">Värva</button>`;
    h=h.replace(`<button class="sm primary" onclick="sign('${d.id}')">Värva</button>`, acEligible(d)?btn:`<span class="mk-btns">${btn}</span>`); });
  return h;
}; })(screens.drivers);
// akademisidan: reservkort + knapp på juniorer
screens.academy = (function(orig){ return function(){
  let h=orig(); const r=reserveOf(), tm=myTeam();
  const card=`<section class="card rs-card"><h2>Reservförare</h2>${r?`<div class="rs">${helmetSVG({...r,team:S.teamId},84)}<div><b>${r.name}</b><small>${r.age} år · betyg ${overall(r)}${r.pot?' · potential '+r.pot:''} · lön ${M(r.salary)}/år${r.devBoost>0?` · <b style="color:#5cf096">🚀 boost ${r.devBoost} race</b>`:''}</small>
     <div class="rs-acts">${tm.drivers.map(id=>`<button class="sm" onclick="reserveSwap('${id}')">🔄 Sätt in för ${D(id).name.split(' ').pop()}</button>`).join('')}<button class="sm ghost" onclick="reserveRelease()">Släpp</button></div>
     <p class="small">Utvecklas mellan racen även som reserv. Hoppar in automatiskt om en ordinarie förare blir sjuk (ca 2 % per förare och helg) – ett starkt inhopp ger en utvecklingsboost.</p></div></div>`
     :`<p class="small">Ingen reservförare. Värva en på <a href="#" onclick="go('drivers');return false">Förarmarknaden</a> (🦺 Reserv) – med eller utan kontrakt – eller gör en akademiförare (minst 18 år) till reserv nedan.</p>`}</section>`;
  h=h.replace('<section class="card"><div class="ac-h"><h2>Juniorakademi',card+'<section class="card"><div class="ac-h"><h2>Juniorakademi');
  (S.academy.jr||[]).forEach(j=>{ if(j.age>=18) h=h.replace(`<button class="sm ghost" onclick="jrRelease('${j.id}')">Släpp</button>`,`<button class="sm" onclick="jrToReserve('${j.id}')">🦺 Reserv</button><button class="sm ghost" onclick="jrRelease('${j.id}')">Släpp</button>`); });
  return h;
}; })(screens.academy);

// ---------------------------------------------------------------- Ställning: alla som kört ett race syns, även efter förarbyte
closeWeekend = (function(orig){ return function(){ if(RACE&&RACE.result) RACE.result.forEach(id=>{ const d=D(id); if(d&&d.team) d.lastTeam=d.team; }); orig(); }; })(closeWeekend);
function formerTeam(d){
  if(d.lastTeam) return d.lastTeam;
  const m=(S.midTransfers||[]).filter(x=>x.s===S.season&&x.out===d.id).pop(); if(m) return m.to;
  if(d.reserveOf||d.inAcademy||d.sickOf) return d.reserveOf||d.inAcademy||d.sickOf;
  return null;
}
driverOrder = function(){
  return Object.values(S.drivers).filter(d=>d.team || (d.results||[]).some(x=>x)).map(d=>{ if(d.team) return d; const t=formerTeam(d); return t?{...d,team:t,former:true}:null; })
    .filter(Boolean).sort((a,b)=>b.points-a.points || b.wins-a.wins);
};

// ---------------------------------------------------------------- AI-stall budar på DINA förare
function bidChance(d){
  const o=overall(d), myR=carRankOf(S.teamId);
  let p=0.035; if(o>=88) p+=0.03; if(d.contract<=S.season) p+=0.04; if(d.morale<50) p+=0.03;
  const res=(d.results||[]).filter(x=>x&&x<=22); if(res.length>=3){ const avg=res.reduce((a,b)=>a+b,0)/res.length; if(avg<myR*2-2) p+=0.04; }   // överpresterar
  return p;
}
function makeBids(){
  if(S.round<3 || S.round>21) return; S.bids=(S.bids||[]).filter(b=>b.s===S.season&&b.r>=S.round-1);
  if(S.bids.length) return;
  for(const id of myTeam().drivers){ const d=D(id); if(Math.random()>bidChance(d)) continue;
    const o=overall(d), cands=Object.values(S.teams).filter(isAI).filter(t=>{ const w=t.drivers.map(D).sort((a,b)=>overall(a)-overall(b))[0]; return overall(w)<o-1 && (carRankOf(t.id)<=carRankOf(S.teamId)+3); });
    if(!cands.length) continue; const t=pick(cands); const out=t.drivers.map(D).sort((a,b)=>overall(a)-overall(b))[0];
    const yrs=Math.max(1,d.contract-S.season+1); const fee=+(d.salary*0.9*yrs+marketValue(d)*0.6+rnd(0,3)).toFixed(1);
    S.bids.push({s:S.season,r:S.round,id,team:t.id,swap:out.id,fee,better:carRankOf(t.id)<carRankOf(S.teamId),counter:false});
    news(`📰 Rykte: ${t.name} vill värva ${d.name} från ${myTeam().name}!`); break; }
}
closeWeekend = (function(orig){ return function(){ orig(); try{ makeBids(); save(); }catch(e){ console.warn(e); } }; })(closeWeekend);
function bidDone(b){ S.bids=S.bids.filter(x=>x!==b); save(); uiClose(); render(); }
function bidAccept(b){
  const d=D(b.id), t=T(b.team), out=D(b.swap), tm=myTeam();
  if(S.weekend) return toast('Övergångar sker mellan helgerna.');
  seatSwap(t.id,out.id,d.id); seatSwap(S.teamId,d.id,out.id); d.team=t.id; out.team=S.teamId;
  d.contract=Math.max(d.contract,S.season+2); d.morale=clamp(d.morale+10,20,100); out.morale=clamp(out.morale-4,20,100);
  S.money+=b.fee; news(`✍ ${d.name} säljs till ${t.name} för ${M(b.fee)} – ${out.name} kommer till ${tm.name} i bytet.`); toast(`${d.name} såld för ${M(b.fee)}`); bidDone(b);
}
function bidCounter(b){
  const ask=+(b.fee*1.4).toFixed(1); b.counter=true;
  if(Math.random()<0.5){ b.fee=ask; news(`${T(b.team).name} går med på ${M(ask)} för ${D(b.id).name}.`); save(); uiClose(); showBid(b,`${T(b.team).name} accepterade ditt motbud på ${M(ask)}!`); }
  else { news(`${T(b.team).name} drar tillbaka budet på ${D(b.id).name}.`); toast(`${T(b.team).name} drog sig ur`); const d=D(b.id); if(b.better) d.morale=clamp(d.morale-6,20,100); bidDone(b); }
}
function bidDecline(b){ const d=D(b.id); if(b.better){ d.morale=clamp(d.morale-8,20,100); news(`${d.name} är besviken över att flytten till ${T(b.team).name} stoppades.`); } else news(`Du avböjer ${T(b.team).name}s bud på ${d.name}.`); bidDone(b); }
function showBid(b,msg){
  const d=D(b.id), t=T(b.team), out=D(b.swap);
  uiModal({sub:'BUD PÅ DIN FÖRARE',title:`${t.name} vill köpa ${d.name}`,cls:'bidm',
    html:`${msg?`<div class="bid-ok">${msg}</div>`:''}<div class="bid-sw"><div style="--tc:${teamColor(S.teamId)}">${helmetSVG(d,70)}<b>${d.name}</b><small>Betyg ${overall(d)} · t.o.m. ${d.contract}</small><em>Lämnar</em></div>
      <div class="bid-ar">${icon('swap')}</div><div style="--tc:${t.color}">${teamBadge(t,70)}<b>${t.name}</b><small>Platsen i din bil blir tom</small><em>Du väljer ersättare: reserv, akademi eller fri förare</em></div></div>
      <div class="ng-costs"><div><span>Övergångssumma till dig</span><b style="color:#5cf096">+${M(b.fee)}</b></div><div><span>${t.name}s bil</span><b>#${carRankOf(t.id)} (din: #${carRankOf(S.teamId)})</b></div>
      <div><span>Förarens inställning</span><b>${b.better?'Vill gärna gå – ett nej sänker moralen':'Nöjd där hen är'}</b></div></div>`,
    buttons:[{t:`Acceptera ${M(b.fee)}`,cls:'primary',fn:()=>bidAccept(b)}].concat(b.counter?[]:[{t:`Motbud ${M(b.fee*1.4)}`,fn:()=>bidCounter(b)}]).concat([{t:'Avböj',fn:()=>bidDecline(b)},{t:'Förläng kontraktet',fn:()=>{ bidDecline(b); extend(b.id); }}])});
}
render = (function(orig){ return function(){ orig(); if(S && S.bids && S.bids.length && !S.bids[0].seen && !S.weekend && !S.press && TAB==='overview') setTimeout(()=>{ if(!document.getElementById('uim')&&!document.getElementById('press')&&!document.getElementById('ng')&&S.bids&&S.bids[0]&&!S.bids[0].seen){ S.bids[0].seen=1; save(); showBid(S.bids[0]); } },450); }; })(render);

// ---------------- Sålda förare: ingen automatisk byteslösning – du måste fylla platsen själv ----------------
bidAccept = function(b){
  const d=D(b.id), t=T(b.team);
  if(S.weekend) return toast('Övergångar sker mellan helgerna.');
  S.money+=b.fee; d.morale=clamp(d.morale+10,20,100);
  S.vacancy={id:d.id,team:t.id,swap:b.swap,fee:b.fee};
  news(`✍ ${d.name} säljs till ${t.name} för ${M(b.fee)}. Du måste hitta en ersättare innan nästa race.`);
  bidDone(b); setTimeout(vacancyModal,300);
};
function vacancyFill(kind,id){
  const v=S.vacancy; if(!v) return; const tm=myTeam(), d=D(v.id), t=T(v.team), out=D(v.swap);
  let nw;
  if(kind==='res'){ nw=reserveOf(); if(!nw) return; nw.reserveOf=null; S.reserve=null; }
  else if(kind==='jr'){ const j=S.academy.jr.find(x=>x.id===id); if(!j) return; const u=usedNums(); let n; do{ n=ri(2,99);}while(u.has(n));
    nw=S.drivers[j.id]||(S.drivers[j.id]={id:j.id,name:j.name,nat:j.nat,num:n,points:0,wins:0,podiums:0,poles:0,results:[],dev:{}});
    Object.assign(nw,{age:j.age,pace:j.pace,race:j.race,tyre:j.tyre,wet:j.wet,pot:j.pot,salary:Math.max(1.0,nw.salary||0),contract:S.season+2,morale:85,rookie:true,academy:true,inAcademy:null});
    S.academy.jr=S.academy.jr.filter(x=>x.id!==id); }
  else { nw=D(id); if(!nw||nw.team) return; const fee=+(marketValue(nw)*0.3).toFixed(1); if(S.money<fee) return toast('Inte tillräckligt med pengar.'); S.money-=fee; nw.contract=S.season+1; nw.inAcademy=null; nw.reserveOf=null; }
  // köparens förare blir fri agent, din sålda förare flyttar dit
  if(out && T(v.team).drivers.includes(out.id)){ seatSwap(v.team,out.id,d.id); out.team=null; out.morale=clamp(out.morale-6,20,100); }
  else { const td=T(v.team).drivers; td[td.length-1]=d.id; }
  d.team=v.team; d.contract=Math.max(d.contract,S.season+2);
  tm.drivers[tm.drivers.indexOf(d.id)]=nw.id; nw.team=S.teamId;
  if(S.pu&&S.pu[d.id]&&!S.pu[nw.id]) S.pu[nw.id]=JSON.parse(JSON.stringify(S.pu[d.id]));
  news(`🔄 ${nw.name} ersätter ${d.name} i ${tm.name}.${out&&!out.team?` ${out.name} lämnar ${t.name} och är nu fri agent.`:''}`);
  S.vacancy=null; save(); uiClose(); render();
}
function vacancyModal(){
  const v=S.vacancy; if(!v) return; const d=D(v.id), r=reserveOf();
  const jr=(S.academy&&S.academy.jr)||[];
  const fa=freeAgents().sort((a,b)=>overall(b)-overall(a)).slice(0,8);
  const card=(name,sub,btn,fn,dis)=>`<div class="vac-c"><div><b>${name}</b><small>${sub}</small></div><button class="primary" ${dis?'disabled':''} onclick="${fn}">${btn}</button></div>`;
  uiModal({sub:'TOM PLATS I BILEN',title:`Vem ersätter ${d.name}?`,cls:'vacm',
    html:`<p>${d.name} är såld till ${T(v.team).name}. Välj en ersättare – nästa racehelg kan inte starta förrän platsen är fylld.</p>
    <h4 class="vac-h">Reservförare</h4>${r?card(r.name,`Betyg ${overall(r)} · ${r.age} år`,'Flytta upp',`vacancyFill('res')`):'<p class="small">Ingen reservförare.</p>'}
    <h4 class="vac-h">Akademin</h4>${jr.length?jr.map(j=>card(j.name,`Betyg ${Math.round((j.pace+j.race+j.tyre+j.wet)/4)} · ${j.age} år · potential ${j.pot}`,'Befordra',`vacancyFill('jr','${j.id}')`)).join(''):'<p class="small">Inga juniorer.</p>'}
    <h4 class="vac-h">Fria förare på marknaden</h4>${fa.map(f=>{const fee=+(marketValue(f)*0.3).toFixed(1);return card(f.name,`Betyg ${overall(f)} · ${f.age} år · värvning ${M(fee)}`,'Värva',`vacancyFill('fa','${f.id}')`,S.money<fee);}).join('')||'<p class="small">Inga fria förare.</p>'}`,
    buttons:[{t:'Senare'}]});
}
openWeekend = (function(orig){ return function(){ if(S&&S.vacancy){ toast('Fyll den tomma förarplatsen först.'); return vacancyModal(); } return orig(); }; })(openWeekend);
render = (function(orig){ return function(){ orig(); if(S&&S.vacancy&&!S.weekend&&TAB==='overview'&&!S._vacShown){ S._vacShown=1; setTimeout(()=>{ if(!document.getElementById('uim')) vacancyModal(); },500); } }; })(render);

// Avsluta försäljningen oavsett hur platsen fylldes (reservbyte, värvning m.m.)
function vacancySettle(){
  const v=S&&S.vacancy; if(!v) return false; const tm=myTeam(); if(tm.drivers.includes(v.id)) return false;
  const d=D(v.id), t=T(v.team), out=D(v.swap);
  if(d.reserveOf){ d.reserveOf=null; if(S.reserve===d.id) S.reserve=null; }
  if(!t.drivers.includes(d.id)){
    if(out && t.drivers.includes(out.id)){ t.drivers[t.drivers.indexOf(out.id)]=d.id; out.team=null; out.morale=clamp(out.morale-6,20,100); }
    else t.drivers[t.drivers.length-1]=d.id;
  }
  d.team=t.id; d.contract=Math.max(d.contract||0,S.season+2);
  news(`✍ ${d.name} är nu klar för ${t.name}.${out&&!out.team?` ${out.name} lämnar ${t.name} och är fri agent.`:''}`);
  S.vacancy=null; save(); return true;
}
openWeekend = (function(orig){ return function(){ vacancySettle(); return orig(); }; })(openWeekend);
render = (function(orig){ return function(){ if(vacancySettle()) S._vacShown=0; orig(); }; })(render);

// Förare som byts in mitt i en helg får helgdata (setup, däck) – annars kraschar helgskärmen
function weekendFixDrivers(){
  const w=S&&S.weekend; if(!w||!w.setup) return;
  myTeam().drivers.forEach(id=>{
    if(!w.setup[id] || !w.setup[id].target){
      const mate=myTeam().drivers.find(x=>x!==id && w.setup[x] && w.setup[x].target);
      const base=mate?JSON.parse(JSON.stringify(w.setup[mate])):{target:SETUP_PARAMS.map(()=>ri(10,90)),vals:SETUP_PARAMS.map(()=>50),runs:4+myTeam().fac.sim,fb:null,conf:null,known:SETUP_PARAMS.map(()=>[0,100]),min:0,lr:0,qs:0,plog:[]};
      w.setup[id]=base;
    }
  });
  if(typeof allocInit==='function') allocInit();
}
render = (function(orig){ return function(){ try{ weekendFixDrivers(); }catch(e){} orig(); }; })(render);

// Reparera förare vars stall inte stämmer med stallens förarlistor (t.ex. efter försäljning)
function fixDriverTeams(){
  if(!S||!S.drivers||!S.teams) return; const seat={};
  Object.values(S.teams).forEach(t=>t.drivers.forEach(id=>seat[id]=t.id));
  Object.values(S.drivers).forEach(d=>{
    if(seat[d.id] && d.team!==seat[d.id]) d.team=seat[d.id];
    else if(!seat[d.id] && d.team && !d.sickOf) d.team=null;
  });
}
render = (function(orig){ return function(){ try{ fixDriverTeams(); }catch(e){} orig(); }; })(render);

// ---------- marknadsvärde följs löpande: trend sedan förra racet + fria förares lönekrav ----------
function mvTrend(d){ if(d.mvLast==null) return ''; const dv=marketValue(d)-d.mvLast; if(Math.abs(dv)<0.05) return '<em class="mvt eq">–</em>';
  return `<em class="mvt ${dv>0?'up':'down'}">${dv>0?'▲':'▼'} ${M(Math.abs(dv))}</em>`; }
function mvUpdate(){ Object.values(S.drivers).forEach(d=>{ d.mvLast=d.mvNow!=null?d.mvNow:marketValue(d); d.mvNow=marketValue(d);
  if(!d.team && !d.inAcademy && !d.reserveOf) d.salary=+Math.max(0.5,marketValue(d)*0.6).toFixed(1); }); }
closeWeekend = (function(orig){ return function(){ const r=orig.apply(this,arguments); try{ mvUpdate(); }catch(e){} return r; }; })(closeWeekend);
finishSeason = (function(orig){ return function(){ const r=orig.apply(this,arguments); try{ mvUpdate(); }catch(e){} return r; }; })(finishSeason);
