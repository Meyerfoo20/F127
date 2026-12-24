// ================= F1 27 Manager – säsongens kalender =================
// 28 banor finns i spelet. Före varje säsong väljer man 10, 16 eller 24 race och vilka banor de körs på.
// TRACKS och SPRINTS innehåller alltid den säsong som spelas nu, ALLA_BANOR innehåller alla. Äldre sparningar utan kalender kör de 24 vanliga banorna.
const KAL_ORD=['australia','china','malaysia','japan','bahrain','saudi','portugal','miami','canada','monaco','sweden','spain','austria','france','britain','belgium','hungary','netherlands','italy','madrid','azerbaijan','singapore','usa','mexico','brazil','lasvegas','qatar','abudhabi'];
const KAL_NYA=['sweden','malaysia','france','portugal'], KAL_BAS=KAL_ORD.filter(x=>!KAL_NYA.includes(x));
const KAL_FORSLAG={10:['australia','japan','monaco','britain','belgium','italy','singapore','usa','brazil','abudhabi'],16:['australia','china','japan','bahrain','miami','canada','monaco','austria','britain','belgium','hungary','italy','singapore','usa','brazil','abudhabi'],24:KAL_BAS};
const KAL_FYLL=['australia','japan','monaco','britain','belgium','italy','singapore','usa','brazil','abudhabi','austria','canada','bahrain','hungary','china','miami',...KAL_ORD];   // i den ordningen fylls en halv kalender på
const KAL_SPR=['china','miami','canada','britain','netherlands','singapore'], KAL_SPRF=['britain','miami','china','singapore','canada','netherlands','austria','brazil','usa','belgium','portugal','malaysia','bahrain','france','sweden','qatar'], KAL_LANGD=[10,16,24];
const kalBana=id=>ALLA_BANOR.find(t=>t.id===id), kalSort=L=>KAL_ORD.filter(x=>L.includes(x));
function kalSprint(L){ // ungefär var fjärde helg har sprint: först de vanliga sprintbanorna, sedan andra banor där det går att köra om
  const n=L.length>=24?6:L.length>=16?4:L.length>=10?3:Math.round(L.length/4), a=KAL_SPRF.filter(x=>KAL_SPR.includes(x)&&L.includes(x)).slice(0,n); KAL_SPRF.forEach(x=>{ if(a.length<n&&L.includes(x)&&!a.includes(x)) a.push(x); }); return kalSort(a); }
let KAL_REF=null;
function kalSatt(L,spr){ TRACKS.splice(0,TRACKS.length,...L.map(kalBana)); SPRINTS.splice(0,SPRINTS.length,...spr); COST_CAP=Math.round(COST_CAP24*L.length/24); ATP.forEach(a=>{ AVGW[a]=L.reduce((s,id)=>s+TRKW[id][a],0)/L.length; }); }
function kalSynk(){ const k=S&&Array.isArray(S.kal)&&S.kal.length&&S.kal.every(kalBana)?S.kal:KAL_BAS; if(k===KAL_REF) return; KAL_REF=k; kalSatt(k,k===KAL_BAS?KAL_SPR:S.sprint||kalSprint(k)); }
kalSynk();
track=(function(orig){ return function(){ kalSynk(); return orig(); }; })(track);
render=(function(orig){ return function(){ kalSynk(); return orig.apply(this,arguments); }; })(render);
openWeekend=(function(orig){ return function(){ kalSynk(); return orig.apply(this,arguments); }; })(openWeekend);

// ---------------------------------------------------------------- skärmen där man väljer
VN_STEG.unshift(['kalender','Kalendern']);
const kalV=()=>S.vinter.val=S.vinter.val||{n:TRACKS.length,L:TRACKS.map(t=>t.id)};
function kalKort(id,V){ const t=kalBana(id), rib=RIB[id]||{}, i=V.L.indexOf(id), nr=i<0?0:kalSort(V.L).indexOf(id)+1, spr=i>=0&&kalSprint(V.L).includes(id);
  return `<button type="button" class="kal-k ${nr?'vald':''}" data-kal="${id}" aria-pressed="${!!nr}" onclick="kalKlick('${id}')"><span class="kal-b" style="background-image:url(img/banor/${id}.jpg)">${trackSVG(id,104,'#fff')}<i class="kal-n">${nr||''}</i></span><span class="kal-t"><b>${id==='abudhabi'?'Abu Dhabi':t.country}${ALLA_BANOR.filter(x=>x.country===t.country).length>1?`, ${rib.stad||t.name}`:''}</b><small><span>${t.name}</span>${t.laps} varv</small></span><span class="kal-e">${KAL_NYA.includes(id)?'<em class="ny">Ny bana</em>':''}${spr?'<em>Sprint</em>':''}</span></button>`; }
function kalLage(V){ const d=V.n-V.L.length; return d>0?`Välj ${d} ${d===1?'bana':'banor'} till.`:d<0?`Ta bort ${-d} ${d===-1?'bana':'banor'}.`:`Klart. ${kalSprint(V.L).length} helger har sprint.`; }
function kalS(){ const V=kalV(), ny=S.vinter.ny;
  return `<div class="vn kal">${ny?'':vnTopp()}<header class="vn-h"><h1>Vilka banor ska säsongen ${S.season} köras på?</h1><p>Välj hur många race det ska vara och klicka i banorna. Löner, sponsorpengar och kostnadstak räknas per race, så en kort säsong är lika svår som en lång.</p></header>
  <div class="kal-r"><div class="kal-l" role="group" aria-label="Antal race">${KAL_LANGD.map(n=>`<button type="button" class="${V.n===n?'on':''}" aria-pressed="${V.n===n}" data-n="${n}" onclick="kalLangd(${n})"><b>${n}</b> race</button>`).join('')}</div><p class="kal-s ${V.L.length===V.n?'klar':''}" aria-live="polite"><b><span>${V.L.length}</span> av ${V.n} valda</b><small>${kalLage(V)}</small></p><div class="kal-h"><button type="button" onclick="kalFyll()">Fyll på åt mig</button><button type="button" onclick="kalRensa()">Rensa alla</button><button type="button" class="primary big" id="kal-ok" ${V.L.length===V.n?'':'disabled'} onclick="kalKlar()">${ny?'Starta säsongen':'Till regelmötet'}</button></div></div>
  <div class="kal-g">${KAL_ORD.map(id=>kalKort(id,V)).join('')}</div></div>`; }
function kalRita(){ const V=kalV(), el=document.querySelector('.kal'); if(!el) return render(); el.querySelectorAll('[data-kal]').forEach(k=>{ const n=document.createElement('div'); n.innerHTML=kalKort(k.dataset.kal,V); const b=n.firstElementChild; if(k.className!==b.className){ k.className=b.className; k.setAttribute('aria-pressed',b.getAttribute('aria-pressed')); } ['.kal-n','.kal-e'].forEach(q=>{ const x=k.querySelector(q), y=b.querySelector(q); if(x.innerHTML!==y.innerHTML) x.innerHTML=y.innerHTML; }); });
  el.querySelectorAll('.kal-l button').forEach(b=>{ const on=+b.dataset.n===V.n; b.classList.toggle('on',on); b.setAttribute('aria-pressed',on); }); el.querySelector('.kal-s b').innerHTML=`<span>${V.L.length}</span> av ${V.n} valda`; el.querySelector('.kal-s small').textContent=kalLage(V); el.querySelector('.kal-s').classList.toggle('klar',V.L.length===V.n); el.querySelector('#kal-ok').disabled=V.L.length!==V.n; save(); }
function kalKlick(id){ const V=kalV(), i=V.L.indexOf(id); if(i>=0) V.L.splice(i,1); else { if(V.L.length>=V.n) return toast(V.n===24?'Alla 24 platser är tagna. Klicka bort en bana först.':`Du har redan valt ${V.n} banor. Klicka bort en, eller välj fler race.`); V.L.push(id); } V.egen=1; kalRita(); }
function kalLangd(n){ const V=kalV(); if(V.n===n) return; V.n=n; if(!V.egen) V.L=KAL_FORSLAG[n].slice(); else if(V.L.length>n) V.L=V.L.sort((a,b)=>KAL_FYLL.indexOf(a)-KAL_FYLL.indexOf(b)).sort((a,b)=>KAL_NYA.includes(b)-KAL_NYA.includes(a)).slice(0,n); kalRita(); }
function kalFyll(){ const V=kalV(); KAL_FYLL.forEach(id=>{ if(V.L.length<V.n&&!V.L.includes(id)) V.L.push(id); }); kalRita(); }
function kalRensa(){ const V=kalV(); V.L=[]; V.egen=1; kalRita(); }
function kalKlar(){ const V=kalV(), ny=S.vinter.ny; if(V.L.length!==V.n) return; S.kal=kalSort(V.L); S.sprint=kalSprint(S.kal); kalSynk(); S.weekend=null; S.news=S.news.filter(n=>!/^Kostnadstaket för säsongen är/.test(n.txt||'')); news(`Kalendern för ${S.season} har ${S.kal.length} race. Den börjar i ${TRACKS[0].country} och slutar i ${TRACKS[TRACKS.length-1].country}. Kostnadstaket är ${M(COST_CAP)}.`);
  if(ny){ S.vinter={steg:'klar',s:S.season}; TAB='overview'; } else { delete S.vinter.val; S.vinter.steg='regler'; } save(); render(); scrollTo(0,0); }
const kalAuto=()=>{ if(S&&S.vinter&&S.vinter.steg==='kalender'){ S.vinter.val=null; kalKlar(); } };
screens.vinter=(function(orig){ return function(){ return S.vinter&&S.vinter.steg==='kalender'?kalS():orig(); }; })(screens.vinter);
vnAuto=(function(orig){ return function(){ kalAuto(); return orig.apply(this,arguments); }; })(vnAuto);

// ny karriär: först kalendern, sedan börjar säsongen. Ny säsong: kalendern är vinterns första steg.
newGame=(function(orig){ return function(){ const f=S; KAL_REF=KAL_BAS; kalSatt(KAL_BAS,KAL_SPR); const r=orig.apply(this,arguments); if(S&&S!==f){ S.kal=KAL_BAS.slice(); S.sprint=KAL_SPR.slice(); S.vinter={steg:'kalender',s:S.season,ny:1}; TAB='vinter'; save(); render(); scrollTo(0,0); } return r; }; })(newGame);
finishSeason=(function(orig){ return function(){ const s0=S.season, r=orig.apply(this,arguments); if(S&&S.season!==s0&&S.vinter&&S.vinter.steg==='regler'){ S.vinter.steg='kalender'; S.vinter.val={n:TRACKS.length,L:TRACKS.map(t=>t.id),egen:1}; save(); render(); scrollTo(0,0); } return r; }; })(finishSeason);
