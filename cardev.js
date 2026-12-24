// ================= F1 27 Manager – Bilutveckling 2.0 (logik) =================
// Bilen består av nio delar + kraftenhet. Varje del påverkar några av bilens åtta egenskaper, och varje bana väger egenskaperna olika.
// Flöde:  design (arbetstimmar)  →  ny specifikation  →  tillverkning (enheter)  →  montering per bil  →  bekräftas på banan.
// Allt annat i spelet läser fortfarande team.car (aero/power/mech/rel), som räknas fram ur egenskaperna i syncCar().

const ATT = {
  low: {n:'Långsamma kurvor', s:'Långsamt', c:'#ff5d8f'},
  mid: {n:'Medelsnabba kurvor', s:'Medel', c:'#ff9d2e'},
  high:{n:'Snabba kurvor', s:'Snabbt', c:'#ffd400'},
  top: {n:'Toppfart', s:'Toppfart', c:'#36c2ff'},
  acc: {n:'Acceleration', s:'Accel.', c:'#5cf096'},
  brk: {n:'Bromsstabilitet', s:'Broms', c:'#b48cff'},
  tyre:{n:'Däckvård', s:'Däck', c:'#e9ecf2'},
  rel: {n:'Tillförlitlighet', s:'Tillförl.', c:'#8d8fa3'}
};
// accentfärg per stall (används på 3D-bilen)
const CAR2 = {mercedes:'#c8ccce',mclaren:'#1b1b1f',ferrari:'#f3e9d2',redbull:'#ffcc33',astonmartin:'#cedc00',williams:'#0b2a6b',alpine:'#2a7de1',racingbulls:'#f4f4f4',haas:'#d8232a',audi:'#d9d9d9',cadillac:'#1c1c20'};
const aiEff = () => [.92,1.1,1.24,1.36][(S&&S.diff)??1];                        // svårighetsgrad: hur effektivt AI-stallen utvecklar
const ATK = Object.keys(ATT), ATP = ['low','mid','high','top','acc','brk'];

// hur stor del av varje egenskap som kommer från respektive del (summan per egenskap är 1)
const PW = {
  low: {fw:.30, floor:.25, susp:.25, chas:.20},
  mid: {floor:.40, fw:.20, rw:.15, sp:.10, susp:.15},
  high:{floor:.40, rw:.30, sp:.15, fw:.15},
  top: {rw:.30, sp:.20, pu:.35, chas:.05, ers:.10},
  acc: {ers:.30, susp:.20, chas:.15, floor:.10, pu:.25},
  brk: {brk:.45, fw:.20, susp:.20, ers:.15},
  tyre:{susp:.40, brk:.25, floor:.20, fw:.15},
  rel: {rel:.35, sp:.15, pu:.30, brk:.10, ers:.10}
};

const CP = {
  fw:   {n:'Frontvinge', code:'FW', pool:'aero', cost:.5, mass:1, d:'Styr luften mot resten av bilen. Avgör balansen in i kurvorna.',
         fo:[{n:'Långsam balans',v:{low:1.05,brk:.45}},{n:'Fartstabil',v:{mid:.7,high:1,low:-.12}},{n:'Jämn balans',v:{low:.6,mid:.6,high:.45,tyre:.4}}]},
  rw:   {n:'Bakvinge', code:'RW', pool:'aero', cost:.55, mass:1, d:'Mer vinge ger grepp i snabba kurvor men kostar toppfart.',
         fo:[{n:'Hög downforce',v:{high:1.1,mid:1,top:-.45}},{n:'Lågt luftmotstånd',v:{top:1.1,high:-.2}},{n:'Effektiv profil',v:{high:.55,mid:.55,top:.5}}]},
  floor:{n:'Golv & diffusor', code:'FL', pool:'aero', cost:1.1, mass:1.6, d:'Bilens viktigaste aerodel. Det mesta av greppet skapas här.',
         fo:[{n:'Stabil plattform',v:{low:.75,mid:.8,tyre:.5}},{n:'Maximal sugkraft',v:{mid:.9,high:1.05,low:-.12}},{n:'Diffusordrivning',v:{acc:.9,low:.75,mid:.35}}]},
  sp:   {n:'Sidokapor', code:'SP', pool:'aero', cost:.9, mass:1.4, d:'Leder luften bakåt och kyler motorn. Smalare ger fart men varmare motor.',
         fo:[{n:'Slank kaross',v:{top:1.15,high:.25,rel:-.45}},{n:'Luftstyrning bakåt',v:{mid:1,high:.8,top:-.1}},{n:'Kylkapacitet',v:{rel:1.35,top:-.12}}]},
  chas: {n:'Chassi & vikt', code:'CH', pool:'mech', cost:1.6, mass:2, d:'Vikt och styvhet. Varje sparat kilo hjälper på alla banor.',
         fo:[{n:'Viktbesparing',v:{acc:.95,low:.7,top:.5}},{n:'Vridstyvhet',v:{low:1.15,acc:.35}}]},
  susp: {n:'Fjädring', code:'SU', pool:'mech', cost:.6, mass:1, d:'Mekaniskt grepp och hur skonsamt bilen använder däcken.',
         fo:[{n:'Mekaniskt grepp',v:{low:1,acc:.65}},{n:'Stabil inbromsning',v:{brk:.95,mid:.75}},{n:'Däckvänlig geometri',v:{tyre:1.35,low:.25}}]},
  brk:  {n:'Bromsar', code:'BR', pool:'mech', cost:.45, mass:.8, d:'Bromskraft, kylning och hur mycket värme som når däcken.',
         fo:[{n:'Bromskraft',v:{brk:1.25}},{n:'Värmestyrning',v:{tyre:1.05,brk:.45}},{n:'Hållbar kylning',v:{rel:.9,brk:.55}}]},
  ers:  {n:'ERS & batteri', code:'ER', pool:'mech', cost:.9, mass:1.2, d:'Elkraften står för nästan halva effekten. Används ut ur kurvor och på rakor.',
         fo:[{n:'Ut ur kurvan',v:{acc:1.15}},{n:'Effekt på rakan',v:{top:.95,acc:.4}},{n:'Återladdning',v:{brk:.85,acc:.55}}]},
  rel:  {n:'Kylning & el', code:'EL', pool:'mech', cost:.5, mass:.8, d:'Minskar risken att bilen stannar.',
         fo:[{n:'Robust konstruktion',v:{rel:1.35}},{n:'Lätt elsystem',v:{rel:.8,acc:0}}]}
};
const CPK = Object.keys(CP);
const attrsOf = k => ATK.filter(a=>PW[a][k]);

const DSIZE = [ {n:'Liten',  w:14, g:1.5, c:1.8}, {n:'Mellan', w:30, g:3.0, c:4.2}, {n:'Stor', w:54, g:4.8, c:7.4} ];
const DAPP  = {
  safe:{n:'Säker',    d:'Små steg, nästan inga överraskningar.', g:.75, s:.35, w:.9,  c:.9},
  norm:{n:'Normal',   d:'Beprövad metod med viss osäkerhet.',    g:1,   s:1,   w:1,   c:1},
  bold:{n:'Djärv',    d:'Stor potential, men kan slå helt fel.', g:1.4, s:2.1, w:1.12,c:1.1},
  grey:{n:'Gråzon',   d:'Utnyttjar ett kryphål. Rivaler kan protestera och FIA kan förbjuda delen.', g:1.85, s:1.3, w:1.15, c:1.3}
};

const CONCEPTS = {
  downwash:{n:'Downwash', d:'Breda sidokapor som sluttar ner mot diffusorn. Starkt i snabba kurvor.', v:{high:1.7,mid:1.2,top:-1.1,low:-.4}, pot:1},
  inwash:  {n:'Inwash',   d:'Djup utskärning som drar in luft runt sidan. Bra i långsamma kurvor och kyler väl.', v:{low:1.4,mid:.7,rel:1.3,high:-1}, pot:.6},
  slim:    {n:'Smal midja', d:'Minimala sidokapor. Snabb på raksträckorna men varm och skör.', v:{top:2.2,acc:.5,rel:-2.4,mid:-.6}, pot:1.8},
  kort:    {n:'Kort hjulbas', d:'Kort och lätt bil. Smidig på gatubanor, orolig i hög fart.', v:{low:1.8,brk:1.5,high:-1.6,tyre:.4}, pot:.8}
};

const TECH = {
  a1:{l:'aero',t:0,c:4, n:'Bättre korrelation',   d:'Vindtunneln stämmer bättre med banan. 25 % mindre osäkerhet i alla aeroprojekt.'},
  a2:{l:'aero',t:1,c:7, n:'Flexibla vingprofiler', d:'Alla projekt på frontvinge och bakvinge ger 15 % mer.'},
  a3:{l:'aero',t:2,c:11,n:'Golvlaboratorium',      d:'Golvprojekt ger 20 % mer.'},
  a4:{l:'aero',t:3,c:16,n:'Gråzonsavdelning',      d:'Låser upp metoden Gråzon: stora vinster, men rivaler kan protestera.'},
  m1:{l:'mech',t:0,c:4, n:'Fjädringsrigg',         d:'Fjädrings- och bromsprojekt ger 15 % mer.'},
  m2:{l:'mech',t:1,c:7, n:'Däckmodell',            d:'Dina däck slits 5 % långsammare i racet.'},
  m3:{l:'mech',t:2,c:11,n:'Lättviktskompositer',   d:'Chassiprojekt ger 20 % mer och alla delar kostar 15 % mindre att bygga.'},
  m4:{l:'mech',t:3,c:16,n:'Avancerad dynamik',     d:'20 % fler konstruktionstimmar varje race.'},
  k1:{l:'pu',  t:0,c:4, n:'Energikartor',          d:'ERS-projekt ger 20 % mer.'},
  k2:{l:'pu',  t:1,c:7, n:'Värmehantering',        d:'Motor, ERS och växellåda slits 12 % långsammare.'},
  k3:{l:'pu',  t:2,c:11,n:'Kvalläge',              d:'0,06 sekunder snabbare i varje kvalvarv.'},
  k4:{l:'pu',  t:3,c:16,n:'Motorpartnerskap',      d:'Bättre integration med kraftenheten: mer toppfart och drivning.'},
  p1:{l:'prod',t:0,c:4, n:'Digital tvilling',      d:'Ett extra projekt kan köras samtidigt.'},
  p2:{l:'prod',t:1,c:7, n:'Snabbprototyper',       d:'Fabriken bygger 30 % fler delar per race.'},
  p3:{l:'prod',t:2,c:11,n:'Dubbelskift',           d:'Expressbygge kostar 30 % extra i stället för 80 %.'},
  p4:{l:'prod',t:3,c:16,n:'Parallell bilgrupp',    d:'Arbetet på nästa års bil ger 25 % mer.'}
};
const TECHL = { aero:'Aerodynamik', mech:'Mekanik', pu:'Kraftenhet', prod:'Produktion' };

// Regelcykler: annonseras säsongen innan. "reset" = delar där kunskapen till stor del försvinner.
const REGS = [
  {o:0, n:'Nya golvregler', d:'Enklare golv och lägre diffusor. Det mesta av golvkunskapen går förlorad och ordningen kan kastas om.', reset:['floor','sp']},
  {o:3, n:'Ny kraftenhet', d:'Ny motorformel med större elandel. Motortillverkarna börjar om från början.', reset:['ers','pu','rel']},
  {o:6, n:'Lättviktsbilar', d:'Kortare, smalare och 40 kilo lättare bilar. Chassi, fjädring och bromsar ritas om helt.', reset:['chas','susp','brk']}
];
function regFor(y){ if(y<2029||(y-2029)%3) return null; const r=REGS[((y-2029)/3)%3]; return {...r,y,name:`${r.n} ${y}`}; }
function nextReg(y){ for(let i=0;i<4;i++){ const r=regFor(y+i); if(r) return r; } return null; }

// banornas krav (normaliseras till summan 1)
const TRKW = {}; Object.entries({
  australia:[2,3,2,2,2,2], china:[3,2,2,3,2,2], japan:[1,3,5,2,1,1], bahrain:[3,1,1,3,3,3], saudi:[1,2,4,4,1,1], miami:[3,2,2,3,2,2],
  canada:[3,1,0,4,3,4], monaco:[7,2,0,0,3,2], spain:[2,3,4,2,2,1], austria:[2,2,2,3,3,2], britain:[1,3,5,2,1,1], belgium:[2,2,3,4,2,1],
  hungary:[5,3,1,1,2,2], netherlands:[2,4,3,1,2,1], italy:[2,1,1,6,2,3], madrid:[3,3,2,2,2,2], azerbaijan:[4,.5,.5,5,3,3], singapore:[6,2,0,1,3,3],
  usa:[2,3,3,2,2,2], mexico:[3,2,1,4,2,2], brazil:[3,3,1,3,3,1], lasvegas:[3,1,0,6,2,3], qatar:[1,3,6,1,1,.5], abudhabi:[3,2,1,3,3,2],
  sweden:[3,4,1,3,2,2], malaysia:[2,3,3,3,2,2], france:[2,2,3,4,2,1], portugal:[2,4,3,2,2,2]
}).forEach(([id,w])=>{ const s=w.reduce((a,b)=>a+b,0); TRKW[id]=Object.fromEntries(ATP.map((a,i)=>[a,w[i]/s])); });
const AVGW = Object.fromEntries(ATP.map(a=>[a, Object.values(TRKW).reduce((s,t)=>s+t[a],0)/Object.keys(TRKW).length]));

// ---------------------------------------------------------------- prestanda
const CAR_K = 1.7, CAR_REF = 88, S_PER_PT = 0.06;                    // en ratingpoäng på hela bilen ≈ 0,10 s/varv
const ptsToSec = v => v*CAR_K*S_PER_PT;
function attrsFrom(cp){ const o={}; ATK.forEach(a=>{ let s=0; for(const k in PW[a]) s+=PW[a][k]*(cp[k]&&cp[k][a]!=null?cp[k][a]:80); o[a]=s; }); return o; }
function trackScore(at,tr){ const w=(tr&&TRKW[tr.id])||AVGW; let s=0; ATP.forEach(a=>s+=w[a]*at[a]); return s; }
function syncCar(t){
  if(!t.cp) return; t.cp.pu=engOf(t); const A=t.at=attrsFrom(t.cp); const r=v=>+v.toFixed(2);
  t.car.aero=r(A.low*.25+A.mid*.4+A.high*.35); t.car.power=r(A.top*.6+A.acc*.4); t.car.mech=r(A.low*.4+A.brk*.35+A.tyre*.25); t.car.rel=r(clamp(A.rel,40,99));
}
carOverall = function(t){ return t.at ? trackScore(t.at,null) : (t.car.aero*.4+t.car.power*.35+t.car.mech*.25); };
carPerf = function(t,tr){ const raw = t.at ? trackScore(t.at,tr) : (t.car.aero*tr.a+t.car.power*tr.p+t.car.mech*tr.m); return CAR_REF+(raw-CAR_REF)*CAR_K; };

// ---------------------------------------------------------------- start: delar ur de gamla fyra värdena
function engOf(t){ S.eng=S.eng||{}; const n=t.pu||'Mercedes'; if(!S.eng[n]) S.eng[n]={top:88,acc:88,rel:86}; const e=S.eng[n]; const k4=t.id===S.teamId&&S.gar&&S.gar.tech&&S.gar.tech.includes('k4')?1.6:0; return {top:e.top+k4,acc:e.acc+k4,rel:e.rel}; }
function attrBase(c){ return {low:c.aero*.45+c.mech*.55, mid:c.aero*.8+c.mech*.2, high:c.aero, top:c.power, acc:c.power*.5+c.mech*.5, brk:c.mech, tyre:c.mech, rel:c.rel}; }
function initParts(t, amp=1.7){
  const b=attrBase(t.car), r=seeded(hashStr(t.id+'bil'+S.season)); r(); r();
  const ch={}; ATK.forEach(a=>ch[a]=(r()-.5)*2*amp); const m=ATP.reduce((s,a)=>s+AVGW[a]*ch[a],0); ATP.forEach(a=>ch[a]-=m);   // karaktär utan att ändra helheten
  t.cp={}; CPK.forEach(k=>{ t.cp[k]={}; const pn=(r()-.5)*2.4; attrsOf(k).forEach(a=>t.cp[k][a]=+(b[a]+ch[a]*.8+pn).toFixed(2)); });
}
function initEngines(){
  S.eng={}; const by={}; Object.values(S.teams).forEach(t=>{ (by[t.pu]=by[t.pu]||[]).push(t.car.power); });
  Object.entries(by).forEach(([n,v])=>{ const p=v.reduce((a,b)=>a+b,0)/v.length; S.eng[n]={top:+p.toFixed(2),acc:+(p-.6).toFixed(2),rel:86}; });
}
function gaInit(){
  if(!S||!S.teams) return;
  if(!S.eng) initEngines();
  Object.values(S.teams).forEach(t=>{ if(!t.cp) initParts(t); if(!t.at) syncCar(t); if(!t.nc) t.nc={w:0}; if(t.dw==null) t.dw=rnd(0,20); if(!t.con) t.con=Object.keys(CONCEPTS)[hashStr(t.id)%4]; if(t.pack==null) t.pack=0; });
  if(!S.ceil) S.ceil=seasonCeil();
  if(!S.gar || S.gar.team!==S.teamId) makeGarage();
  if(!S.devLog) logDev();
}
function seasonCeil(){ const best=Math.max(...Object.values(S.teams).map(carOverall)); return +(best+9).toFixed(1); }
function makeGarage(){
  const t=myTeam(), old=S.gar, lvl=t.fac.design;
  const g=S.gar={team:t.id, proj:[], specs:{}, fit:{}, queue:[], alloc:20, nc:{con:null,sup:null}, con:t.con, tech:[], fp:2+lvl, auto:{dev:false,build:true,fit:true}, n:0, log:[]};
  if(old&&old.auto) g.auto={...old.auto};
  const pre=['a1','m1','k1','p1']; for(let i=0;i<Math.max(0,lvl-2);i++) g.tech.push(pre[(hashStr(t.id)+i)%4]);
  CPK.forEach(k=>baseSpec(k,t.cp[k],4));
  // pågående projekt från äldre sparningar förs över
  (S.projects||[]).forEach(p=>{ if(CP[p.k]&&g.proj.length<4) try{ const c=designCalc(p.k,p.i,CP[p.k].fo.length-1,'norm'); g.proj.push(mkProj(p.k,p.i,CP[p.k].fo.length-1,'norm',c,c.work*.6)); }catch(e){} }); S.projects=[];
  garSync();
}
function baseSpec(k,a,units){ const g=S.gar; const id='s'+(++g.n); g.specs[k]=[{id,n:`${CP[k].code}-01`,a:{...a},est:{...a},seen:1,units,ap:'base',born:[S.season,S.round],v:0}]; g.fit[k]=[id,id]; }
const specOf = (k,id) => S.gar.specs[k].find(s=>s.id===id);
const fitted = (k,slot) => specOf(k,S.gar.fit[k][slot]) || S.gar.specs[k][0];
function slotOf(id){ return Math.max(0,myTeam().drivers.indexOf(id)); }
// spelarens bil: snittet av båda bilarna ligger i team.cp, skillnaden per bil läggs på i setupBonus
function garSync(){
  const t=myTeam(), g=S.gar; if(!g||g.team!==t.id) return;
  CPK.forEach(k=>{ const a=fitted(k,0).a, b=fitted(k,1).a; t.cp[k]={}; attrsOf(k).forEach(x=>t.cp[k][x]=(a[x]+b[x])/2); });
  syncCar(t);
}
function carAttrs(slot){ const cp={}; CPK.forEach(k=>cp[k]=fitted(k,slot).a); cp.pu=engOf(myTeam()); return attrsFrom(cp); }
function carDelta(id){ const t=myTeam(); if(!S.gar||!t.at) return 0; const sl=t.drivers.indexOf(id); if(sl<0||sl>1) return 0; const tr=track(); return ptsToSec(trackScore(carAttrs(sl),tr)-trackScore(t.at,tr)); }
setupBonus = (function(orig){ return function(id){ let b=orig(id); const d=D(id); if(d&&d.team===S.teamId&&S.gar){ b+=carDelta(id); const w=S.weekend; if(w&&(w.stage==='quali'||w.stage==='squali')&&S.gar.tech.includes('k3')) b+=.06; } return b; }; })(setupBonus);
// däckvård: bättre värde = långsammare slitage
function tyreCare(t){ const v=t.at?t.at.tyre:86; return clamp(1-(v-88)*.012,.82,1.2)*(t.id===S.teamId&&S.gar&&S.gar.tech.includes('m2')?.95:1); }

// ---------------------------------------------------------------- arbetstimmar
const hasTech = k => !!(S.gar&&S.gar.tech.includes(k));
function teamPos(t){ return constructorOrder().findIndex(x=>x.id===t.id); }
function poolOf(t){
  const mine=t.id===S.teamId, st=mine?S.staff:null, f=t.fac, atr=ATR[Math.min(ATR.length-1,teamPos(t))]||1;
  const ar=st?st.aero.r:72+f.design*4, td=st?st.td.r:72+f.design*4;
  const aero=(8+f.tunnel*1.6+f.cfd*.8+(ar-70)*.12)*atr, mech=(8+f.design*1.7+(td-70)*.12)*(mine&&hasTech('m4')?1.2:1);
  return {aero,mech,atr};
}
function maxProj(){ return 4+(hasTech('p1')?1:0); }
function factoryCap(){ return +((2+myTeam().fac.factory*.85)*(hasTech('p2')?1.3:1)).toFixed(2); }
function fpRate(){ const f=myTeam().fac; return +(1+f.design*.14+f.cfd*.1+Math.max(0,S.staff.td.r-68)*.02).toFixed(2); }
function unitCost(k){ return CP[k].cost*(hasTech('m3')?.85:1); }
function devQ(t,k){
  const mine=t.id===S.teamId, st=mine?S.staff:null, r=CP[k].pool==='aero'?(st?st.aero.r:72+t.fac.design*4):(st?st.td.r:72+t.fac.design*4);
  let q=.82+(r-70)*.011+t.fac.design*.025;
  if(mine){ if((k==='fw'||k==='rw')&&hasTech('a2')) q*=1.15; if(k==='floor'&&hasTech('a3')) q*=1.2; if((k==='susp'||k==='brk')&&hasTech('m1')) q*=1.15; if(k==='chas'&&hasTech('m3')) q*=1.2; if(k==='ers'&&hasTech('k1')) q*=1.2; }
  return q;
}
const room = (cur,pot=0) => clamp((S.ceil+pot-cur)/9, .1, 1.2);                 // avtagande vinster närmare säsongens tak

// ---------------------------------------------------------------- design
function bestSpec(k){ const val=s=>attrsOf(k).reduce((x,a)=>x+PW[a][k]*(AVGW[a]||.05)*(s.seen?s.a[a]:s.est[a]),0); return S.gar.specs[k].filter(s=>!s.ban).slice().sort((a,b)=>val(b)-val(a))[0]; }
function specValue(k,s,real){ return attrsOf(k).reduce((x,a)=>x+PW[a][k]*(AVGW[a]||0)*((real||s.seen)?s.a[a]:s.est[a]),0); }  // bidrag till bilens totalbetyg
function designCalc(k,sz,fo,ap){
  const t=myTeam(), Z=DSIZE[sz], A=DAPP[ap], F=CP[k].fo[fo], q=devQ(t,k), cur=bestSpec(k), pot=(CONCEPTS[S.gar.con]||{pot:0}).pot;
  const sdB=Z.g*.6*(1-.09*t.fac.cfd)*(CP[k].pool==='aero'&&hasTech('a1')?.75:1)*A.s, mu={}, sd={};
  let ov=0, ovs=0;
  Object.entries(F.v).forEach(([a,v])=>{ if(!PW[a][k]||!v) return; const base=cur.seen?cur.a[a]:cur.est[a]; mu[a]=+(Z.g*v*(v>0?q*A.g*room(base,pot):.8)).toFixed(2); sd[a]=+(sdB*Math.abs(v)).toFixed(2); ov+=PW[a][k]*(AVGW[a]||0)*mu[a]; ovs+=PW[a][k]*(AVGW[a]||0)*sd[a]; });
  const work=Math.round(Z.w*A.w), cost=+(Z.c*A.c).toFixed(1), pool=CP[k].pool;
  const cap=poolOf(t)[pool]*(1-S.gar.alloc/100), same=S.gar.proj.filter(p=>CP[p.k].pool===pool).length+1;
  return {k,sz,fo,ap,mu,sd,ov,ovs,sec:ptsToSec(ov),secSd:ptsToSec(ovs),work,cost,from:cur.id,races:Math.max(1,Math.ceil(work/Math.max(1,cap/same))),unit:unitCost(k)};
}
function mkProj(k,sz,fo,ap,c,done=0){ return {id:'p'+(++S.gar.n),k,sz,fo,ap,mu:c.mu,sd:c.sd,ov:c.ov,ovs:c.ovs,work:c.work,done,from:c.from,cost:c.cost}; }
function startDesign(k,sz,fo,ap,silent){
  const g=S.gar, c=designCalc(k,sz,fo,ap);
  if(g.proj.length>=maxProj()) return silent?false:toast('Alla projektplatser är upptagna.');
  if(g.proj.some(p=>p.k===k)) return silent?false:toast(`${CP[k].n} utvecklas redan.`);
  if(ap==='grey'&&!hasTech('a4')) return silent?false:toast('Kräver forskningen Gråzonsavdelning.');
  if(S.money<c.cost) return silent?false:toast('Inte tillräckligt med pengar.');
  const go=()=>{ S.money-=c.cost; S.spent+=c.cost; g.proj.push(mkProj(k,sz,fo,ap,c)); save(); if(!silent){ toast(`${CP[k].n}: designarbetet har börjat`); render(); } };
  if(S.spent+c.cost>COST_CAP){ if(silent) return false; return uiModal({icon:'⚖️',sub:'KOSTNADSTAK',title:'Över kostnadstaket',html:`Projektet kostar ${M(c.cost)} och tar dig till ${M(S.spent+c.cost)} av ${M(COST_CAP)}. Det ger böter efter säsongen.`,buttons:[{t:'Kör ändå',cls:'danger',fn:go},{t:'Avbryt'}]}); }
  go(); return true;
}
function cancelDesign(id){ const g=S.gar, p=g.proj.find(x=>x.id===id); if(!p) return; uiModal({sub:'PROJEKT',title:`Avbryt ${CP[p.k].n.toLowerCase()}?`,html:'Nedlagt arbete och pengar går förlorade.',buttons:[{t:'Avbryt projektet',cls:'danger',fn:()=>{ g.proj=g.proj.filter(x=>x!==p); save(); render(); }},{t:'Behåll'}]}); }
function finishDesign(p){
  const g=S.gar, src=specOf(p.k,p.from)||bestSpec(p.k), z=gauss(); const no=(g.specs[p.k].reduce((m,s)=>Math.max(m,+(s.n.split('-')[1]||1)),1))+1;
  const a={...src.a}, est={}; attrsOf(p.k).forEach(x=>est[x]=src.seen?src.a[x]:src.est[x]);
  Object.keys(p.mu).forEach(x=>{ a[x]=+(src.a[x]+p.mu[x]+(z*.85+gauss()*.4)*p.sd[x]).toFixed(2); est[x]=+(est[x]+p.mu[x]).toFixed(2); });
  const s={id:'s'+(++g.n),n:`${CP[p.k].code}-${String(no).padStart(2,'0')}`,a,est,sd:p.sd,seen:0,units:0,ap:p.ap,fo:p.fo,born:[S.season,S.round],v:no-1,ov:p.ov};
  g.specs[p.k].push(s); while(g.specs[p.k].length>5){ const i=g.specs[p.k].findIndex(x=>!g.fit[p.k].includes(x.id)&&x!==s); if(i<0) break; g.specs[p.k].splice(i,1); }
  news(`📐 ${CP[p.k].n} ${s.n} är färdigritad. Vindtunneln visar ${secTxt(ptsToSec(p.ov))} per varv.`);
  g.log.unshift({s:S.season,r:S.round,t:`${s.n} färdigritad`,k:p.k}); g.log=g.log.slice(0,30);
  if(g.auto.build) queueBuild(p.k,s.id,3,true);
  return s;
}
const secTxt = v => (v>=0?'−':'+')+Math.abs(v).toFixed(3).replace('.',',')+' s';          // positiv vinst = kortare varvtid

// ---------------------------------------------------------------- tillverkning och montering
function queueBuild(k,id,n,silent){ const g=S.gar, c=unitCost(k)*n; if(S.money<c){ if(!silent) toast('Inte tillräckligt med pengar.'); else news(`⚠️ Det finns inte råd att bygga ${specOf(k,id).n}.`); return; }
  S.money-=c; S.spent+=c; const q=g.queue.find(x=>x.k===k&&x.id===id); if(q) q.left+=n; else g.queue.push({k,id,left:n,p:0}); if(!silent){ toast(`${n} st ${specOf(k,id).n} i produktion`); save(); render(); } }
function expressCost(k,n){ return +(unitCost(k)*n*(hasTech('p3')?.3:.8)).toFixed(2); }
function expressBuild(k,id){ const g=S.gar, q=g.queue.find(x=>x.k===k&&x.id===id); if(!q) return; const n=q.left, c=expressCost(k,n); if(S.money<c) return toast('Inte tillräckligt med pengar.');
  S.money-=c; S.spent+=c; g.queue=g.queue.filter(x=>x!==q); specOf(k,id).units+=n; toast(`${n} st ${specOf(k,id).n} klara`); autoFit(k); save(); render(); }
function unitsFree(k,s){ return s.units-S.gar.fit[k].filter(x=>x===s.id).length; }
function fitSpec(k,id,slot,silent){ const g=S.gar, s=specOf(k,id); if(!s||s.ban) return; if(g.fit[k][slot]===id) return;
  if(S.weekend&&S.weekend.stage!=='practice'&&!silent) return toast('Parc fermé – delar kan inte bytas efter träningen.');
  if(unitsFree(k,s)<1){ if(!silent) toast('Ingen ledig enhet – bygg en till.'); return; }
  g.fit[k][slot]=id; garSync(); if(!silent){ toast(`${s.n} monterad på ${D(myTeam().drivers[slot]).name.split(' ').pop()}s bil`); save(); render(); } }
function autoFit(k){ const g=S.gar; if(!g.auto.fit) return; (k?[k]:CPK).forEach(k=>{ const list=g.specs[k].filter(s=>!s.ban).sort((a,b)=>specValue(k,b)-specValue(k,a)); [0,1].forEach(slot=>{ const cur=fitted(k,slot); const b=list.find(s=>s.id===cur.id||unitsFree(k,s)>0); if(b&&b.id!==cur.id&&specValue(k,b)>specValue(k,cur)+.001) fitSpec(k,b.id,slot,true); }); }); garSync(); }
// vad en bil slog sönder lottas en gång per lopp, så att skärmen efter loppet och verkstaden räknar på samma delar
function delTapp(R){ if(R.delTapp) return R.delTapp; const L=[]; myTeam().drivers.forEach(id=>{ const c=R.cars.find(x=>x.id===id); if(!c) return;
  if(c.out==='Krasch') [['fw',1],['rw',.6],['susp',.7],['floor',.4],['sp',.3]].forEach(([k,p])=>{ if(Math.random()<p) L.push({id,k}); }); else if(c.noses) for(let i=0;i<c.noses;i++) L.push({id,k:'fw'}); }); return R.delTapp=L; }
// kostnaden för delar som måste snabbyggas: finns ingen reserv och hinner inte fabriken betalar stallet 50 % extra
function delKost(R){ const g=S.gar; if(!g||!g.fit) return 0; const u={}, key=(k,id)=>k+'|'+id, dr=myTeam().drivers; CPK.forEach(k=>g.specs[k].forEach(s=>u[key(k,s.id)]=s.units)); delTapp(R).forEach(x=>{ const q=key(x.k,g.fit[x.k][dr.indexOf(x.id)]); if(u[q]>0) u[q]--; });
  let cap=factoryCap(), sum=0; for(const q of g.queue){ let l=q.left,p=q.p; while(l>0&&cap>0){ const n=Math.min(CP[q.k].mass-p,cap); p+=n; cap-=n; if(p>=CP[q.k].mass-1e-6){ p=0; l--; u[key(q.k,q.id)]++; } } }
  CPK.forEach(k=>{ const F=g.fit[k].slice(); [0,1].forEach(sl=>{ const id=F[sl]; if(F.filter(x=>x===id).length<=u[key(k,id)]) return; const alt=g.specs[k].find(x=>!x.ban&&x.id!==id&&u[key(k,x.id)]-F.filter(y=>y===x.id).length>0); if(alt&&sl===1) F[1]=alt.id; else { sum+=unitCost(k)*1.5; u[key(k,id)]++; } }); }); return sum; }
function ensureUnits(k){ const g=S.gar; [0,1].forEach(slot=>{ const s=fitted(k,slot), over=g.fit[k].filter(x=>x===s.id).length>s.units; if(!over) return;
  const alt=g.specs[k].filter(x=>!x.ban&&x.id!==s.id&&unitsFree(k,x)>0).sort((a,b)=>specValue(k,b)-specValue(k,a))[0];
  if(alt&&slot===1){ g.fit[k][slot]=alt.id; news(`🔧 ${D(myTeam().drivers[slot]).name.split(' ').pop()} får köra ${alt.n} tills en ny ${s.n} är byggd.`); }
  else { const c=unitCost(k)*1.5; S.money-=c; S.spent+=c; s.units++; news(`🔧 Ingen reserv av ${s.n}. En ny snabbyggs för €${c.toFixed(2).replace('.',',')} M.`); } }); garSync(); }
function loseUnit(k,slot,why){ const s=fitted(k,slot); if(!s) return; s.units=Math.max(0,s.units-1); return s.n; }

// ---------------------------------------------------------------- varje race
function garTick(){
  gaInit(); const g=S.gar, t=myTeam(); g.n0=0;
  // 1) banan bekräftar nya delar
  CPK.forEach(k=>g.specs[k].forEach(s=>{ if(s.seen||!g.fit[k].includes(s.id)) return; s.seen=1; const d=ptsToSec(specValue(k,s,true)-attrsOf(k).reduce((x,a)=>x+PW[a][k]*(AVGW[a]||0)*s.est[a],0));
    news(d<-.012?`📉 ${s.n} håller inte vad vindtunneln lovade (${(-d).toFixed(3).replace('.',',')} s sämre per varv).`:d>.012?`📈 ${s.n} är bättre än väntat på banan (${d.toFixed(3).replace('.',',')} s per varv).`:`✔ ${s.n} fungerar som vindtunneln visade.`); }));
  // 2) krockskador
  if(RACE){ const TP=delTapp(RACE); t.drivers.forEach((id,sl)=>{ const lost=TP.filter(x=>x.id===id).map(x=>loseUnit(x.k,sl)); if(lost.length) news(`💥 ${D(id).name.split(' ').pop()} förstörde ${lost.join(', ')}.`); }); }
  // 3) design
  if(g.auto.dev) autoDev();
  const P=poolOf(t), al=g.alloc/100;
  ['aero','mech'].forEach(pl=>{ const list=g.proj.filter(p=>CP[p.k].pool===pl); let w=P[pl]*(1-al); list.forEach(p=>p.done+=w/list.length); if(!list.length) t.nc.w+=w*.35*(hasTech('p4')?1.25:1);   // ledig tid går till nästa bil
    t.nc.w+=P[pl]*al*(hasTech('p4')?1.25:1); });
  const fin=g.proj.filter(p=>p.done>=p.work); g.proj=g.proj.filter(p=>p.done<p.work); fin.forEach(finishDesign);
  // 4) fabrik
  let cap=factoryCap(); for(const q of g.queue){ while(q.left>0&&cap>0){ const need=CP[q.k].mass-q.p, u=Math.min(need,cap); q.p+=u; cap-=u; if(q.p>=CP[q.k].mass-1e-6){ q.p=0; q.left--; const s=specOf(q.k,q.id); if(s) s.units++; } } }
  g.queue=g.queue.filter(q=>q.left>0&&specOf(q.k,q.id));
  // 5) gråzon
  CPK.forEach(k=>g.specs[k].forEach(s=>{ if(s.ap!=='grey'||s.clear||s.ban||!g.fit[k].includes(s.id)||Math.random()>.2) return;
    const riv=pick(Object.values(S.teams).filter(x=>x.id!==t.id)); if(Math.random()<.5){ s.clear=1; news(`⚖️ ${riv.name} protesterade mot ${s.n}, men FIA godkänner delen.`); }
    else { s.ban=1; s.units=0; if(S.media) S.media.board=clamp(S.media.board-4,0,100); const b=g.specs[k].filter(x=>!x.ban).sort((a,c)=>specValue(k,c)-specValue(k,a))[0]; b.units=Math.max(b.units,2); g.fit[k]=[b.id,b.id]; news(`🚩 FIA förbjuder ${s.n} efter en protest från ${riv.name}. Stallet går tillbaka till ${b.n}.`); } }));
  CPK.forEach(k=>{ ensureUnits(k); }); autoFit();
  g.fp=+(g.fp+fpRate()).toFixed(2);
  aiDev(); Object.values(S.teams).forEach(syncCar); garSync(); logDev();
}
tickProjects = garTick;
function logDev(){ S.devLog=S.devLog||[]; const v={}; Object.values(S.teams).forEach(t=>v[t.id]=+carOverall(t).toFixed(2)); S.devLog=S.devLog.filter(e=>!(e.s===S.season&&e.r===S.round)); S.devLog.push({s:S.season,r:S.round,v}); S.devLog=S.devLog.filter(e=>e.s>=S.season-1).slice(-52); }

// tekniska chefen väljer projekt själv (auto-läge)
function autoDev(){
  const g=S.gar; let guard=0;
  const reg=nextReg(S.season); g.alloc=clamp(Math.round((S.round<8?10:S.round<15?30:65)+(reg&&reg.y===S.season+1?15:0)),0,100);
  while(g.proj.length<maxProj()&&guard++<6){
    let best=null; const reserve=S.round>18?14:9; CPK.forEach(k=>{ if(g.proj.some(p=>p.k===k)) return; const pl=CP[k].pool; if(g.proj.filter(p=>CP[p.k].pool===pl).length>=Math.ceil(maxProj()/2)) return;
      CP[k].fo.forEach((f,fo)=>{ const c=designCalc(k,1,fo,'norm'), relN=myTeam().at.rel<84&&f.v.rel>0?.06:0; const v=(c.ov+relN)/(c.cost+c.unit*3); if((!best||v>best.v)&&S.money-c.cost-c.unit*3>reserve&&S.spent+c.cost+c.unit*3<COST_CAP-2) best={v,k,fo}; }); });
    if(!best||!startDesign(best.k,1,best.fo,'norm',true)) break;
  }
  const n=Object.entries(TECH).filter(([k,x])=>!hasTech(k)&&x.c<=g.fp&&techOpen(k)).sort((a,b)=>a[1].c-b[1].c)[0]; if(n) buyTech(n[0],true);
  if(!g.nc.con&&S.round>10) g.nc.con=g.con;
}
function techOpen(k){ const x=TECH[k]; return x.t===0||Object.entries(TECH).some(([j,y])=>y.l===x.l&&y.t===x.t-1&&hasTech(j)); }
function buyTech(k,silent){ const g=S.gar; if(hasTech(k)||!techOpen(k)||g.fp<TECH[k].c) return silent?0:toast('Inte tillräckligt med forskningspoäng.'); g.fp=+(g.fp-TECH[k].c).toFixed(2); g.tech.push(k); news(`🧠 Forskningen "${TECH[k].n}" är klar.`); garSync(); if(!silent){ toast(`${TECH[k].n} klar`); save(); render(); } }

// AI-stallen: samma timmar, samma avtagande vinster, men i paket
function aiAlloc(t){ const pos=teamPos(t), n=Object.keys(S.teams).length, reg=nextReg(S.season), r=S.round; let a=.12+(pos/n)*.16+(r>9?.18:0)+(r>15?.25:0); if(reg&&reg.y===S.season+1) a+=.16; return clamp(a,.05,.85); }
function aiDev(){
  const mean=Object.values(S.teams).reduce((s,t)=>s+carOverall(t),0)/Object.keys(S.teams).length;
  Object.values(S.teams).forEach(t=>{ if(t.id===S.teamId) return; const P=poolOf(t), al=aiAlloc(t), rich=clamp((t.cash??40)/25,.35,1), U=(P.aero+P.mech)*rich*aiEff();
    t.nc.w+=U*al; t.dw+=U*(1-al); t.pend=t.pend||[];
    while(t.dw>=DSIZE[1].w){ t.dw-=DSIZE[1].w; t.cash=+((t.cash??40)-DSIZE[1].c-1.6).toFixed(1); const k=aiPick(t), f=pick(CP[k].fo), q=devQ(t,k), z=gauss(); t.pend.push([k,Object.fromEntries(Object.entries(f.v).filter(([a,v])=>PW[a][k]&&v).map(([a,v])=>[a,DSIZE[1].g*v*(v>0?q*room(t.cp[k][a]):.8)+z*DSIZE[1].g*.13*Math.abs(v)]))]); }
    t.pack--; if(t.pend.length&&(t.pack<=0||t.pend.length>4)){ const before=carOverall(t); t.pend.forEach(([k,g])=>Object.entries(g).forEach(([a,v])=>t.cp[k][a]=+(t.cp[k][a]+v).toFixed(2))); const n=t.pend.length, names=[...new Set(t.pend.map(p=>CP[p[0]].n.toLowerCase()))]; t.pend=[]; t.pack=ri(2,5); syncCar(t); const d=ptsToSec(carOverall(t)-before);
      t.lastPack={s:S.season,r:S.round+1,d:+d.toFixed(3),n:names}; if(n>=3||(n>=2&&Math.abs(teamPos(t)-teamPos(myTeam()))<=2)) news(`🔧 ${t.name} tar med ett uppgraderingspaket: ${names.slice(0,3).join(', ')}.`); }
  });
}
function aiPick(t){ return pick(CPK.slice().sort((a,b)=>{ const f=k=>attrsOf(k).reduce((s,x)=>s+PW[x][k]*(AVGW[x]||.04),0)*Math.random(); return f(b)-f(a); }).slice(0,2)); }

// ---------------------------------------------------------------- ny säsong: alla stall bygger en ny bil
function carSeasonRoll(){
  gaInit(); const T_=Object.values(S.teams), n=T_.length, reg=regFor(S.season);            // S.season är redan den nya säsongen
  const ov=Object.fromEntries(T_.map(t=>[t.id,carOverall(t)])), mean=T_.reduce((s,t)=>s+ov[t.id],0)/n, wm=T_.reduce((s,t)=>s+(t.nc.w||0),0)/n||1;
  const g=S.gar, me=myTeam();
  // motortillverkarna
  Object.values(S.eng).forEach(e=>{ if(reg&&reg.reset.includes('pu')){ e.top=rnd(84,94); e.acc=e.top+rnd(-1.5,1.5); } else { e.top=clamp(e.top*.8+89*.2+rnd(-1.4,1.8),82,97); e.acc=clamp(e.acc*.8+88.5*.2+rnd(-1.4,1.8),82,97); } e.rel=clamp(e.rel+rnd(-2,2.5),78,94); ['top','acc','rel'].forEach(k=>e[k]=+e[k].toFixed(2)); });
  if(g.nc.sup) { me.pu=g.nc.sup; }
  const res={};
  T_.forEach(t=>{ const mine=t.id===me.id, wrel=clamp((t.nc.w-wm)/wm,-1,1.4), fac=(t.fac.design+t.fac.tunnel+t.fac.cfd)/3-3;
    const keep=reg?.38:.7, k=reg?6:4, sig=reg?1.5:.65; const con=mine?(g.nc.con||g.con):(Math.random()<.2?pick(Object.keys(CONCEPTS)):t.con), same=con===t.con;
    let d=(ov[t.id]-mean)*keep+k*wrel+fac*.35+(same?.35:-.25)+gauss()*sig; d=clamp(d,-6.5,6.5);
    const base=86.5+d, C=CONCEPTS[con].v, r=()=>rnd(-1.3,1.3), b={}; ATK.forEach(a=>b[a]=base+(C[a]||0)+r()); b.rel=clamp(83+t.fac.factory*1.1+(C.rel||0)+rnd(-2.5,2.5)-(reg?3:0),70,95);
    const m=ATP.reduce((s,a)=>s+AVGW[a]*b[a],0); ATP.forEach(a=>b[a]+=base-m);
    t.con=con; CPK.forEach(p=>{ const pn=rnd(-1,1); t.cp[p]={}; attrsOf(p).forEach(a=>t.cp[p][a]=+(b[a]+pn).toFixed(2)); });
    res[t.id]={wrel,d}; t.nc={w:0}; t.dw=rnd(0,15); t.pend=[]; t.pack=ri(2,5); syncCar(t); });
  // spelarens garage töms: ny bil, ny grundspecifikation
  g.con=me.con; g.nc={con:null,sup:null}; g.proj=[]; g.queue=[]; g.alloc=20; g.specs={}; g.fit={}; g.season=S.season; CPK.forEach(k=>baseSpec(k,me.cp[k],4)); garSync();
  S.ceil=seasonCeil(); S.projects=[]; logDev();
  const rank=T_.slice().sort((a,b)=>carOverall(b)-carOverall(a)).findIndex(t=>t.id===me.id)+1;
  S.launch={s:S.season,rank,wrel:+res[me.id].wrel.toFixed(2),reg:reg?reg.name:null,con:me.con};
  if(reg) news(`📜 ${reg.name} gäller från och med i år. Styrkeförhållandena är omkastade.`);
  const nr=nextReg(S.season); if(nr&&nr.y===S.season+1) news(`📜 FIA bekräftar: ${nr.name} införs nästa säsong. Den som börjar tidigt med nästa bil får ett försprång.`);
  news(`🏎️ ${me.name} visar upp ${carName()}. Första mätningarna placerar bilen som nummer ${rank} i fältet.`);
}
function carName(){ const t=myTeam(); return `${t.short||t.name.slice(0,3).toUpperCase()} ${String(S.season).slice(2)}`; }

// motoravtal för nästa år
const PU_WORKS = {Mercedes:'mercedes',Ferrari:'ferrari','Red Bull Ford':'redbull',Honda:'astonmartin',Audi:'audi'};
function puDeal(n){ const t=myTeam(), works=PU_WORKS[n]===t.id; if(works) return {ok:true,cost:0,works}; if(PU_WORKS[t.pu]===t.id) return {ok:false,why:'Fabriksstall bygger egen motor'}; if(n==='Audi') return {ok:false,why:'Säljer inte motorer'}; const e=S.eng[n]; return {ok:!!e,cost:+(8+Math.max(0,(e?e.top:85)-85)*1.1).toFixed(1)}; }

// litet kort på HQ
function garMini(){
  if(!S.gar) return ''; const g=S.gar;
  return `<div class="projmini">${g.proj.slice().sort((x,y)=>y.done/y.work-x.done/x.work).slice(0,3).map(p=>`<div><span>📐 ${CP[p.k].n}</span><small>${Math.round(p.done/p.work*100)} %</small></div>`).join('')+(g.proj.length>3?`<small><a onclick="go('car')">${g.proj.length-3} projekt till</a></small>`:'')||'<small>Inga projekt igång – <a onclick="go(\'car\')">öppna verkstaden</a></small>'}</div>`;
}
render = (function(orig){ return function(){ try{ if(S) gaInit(); }catch(e){ console.warn('garage',e); } orig(); }; })(render);
// motorslitage med forskning k2
puWear = (function(orig){ return function(id,l){ const d=D(id); return orig(id, d&&d.team===S.teamId&&hasTech('k2')?l*.88:l); }; })(puWear);
startProject = function(k,ii){ return startDesign(k,ii,0,'norm'); };
