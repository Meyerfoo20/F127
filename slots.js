// ================= F1 27 Manager – sparplatser (3 st) och svårighetsgrad =================
// Den aktiva karriären ligger alltid i SAVE_KEY (så att all befintlig kod fungerar som förut).
// Övriga karriärer ligger i egna nycklar och byts in/ut när man väljer en annan plats.

const SLOT_N = 3, SLOT_META = 'f127manager_meta';
const DIFFS = [
  {n:'Lätt',   d:'AI ~0,35 s långsammare · +25 % startkassa · halverade tekniska haverier', ai:-0.35, cash:1.25},
  {n:'Normal', d:'Balanserat – så som spelet är tänkt',                                     ai:0,     cash:1},
  {n:'Svår',   d:'AI ~0,2 s snabbare · −15 % startkassa · fler haverier',                   ai:0.2,   cash:0.85},
  {n:'Legend', d:'AI ~0,4 s snabbare · −30 % startkassa · skör bil',                        ai:0.4,   cash:0.7},
];
const slotKey = n => 'f127manager_slot_'+n;
function slotMeta(){ try{ return JSON.parse(localStorage.getItem(SLOT_META))||{active:1,slots:{}}; }catch(e){ return {active:1,slots:{}}; } }
function slotMetaSave(m){ try{ localStorage.setItem(SLOT_META, JSON.stringify(m)); }catch(e){} }
function slotSummary(s){ return { team:s.teamId, season:s.season, round:s.round, diff:s.diff??1, n:s.kal?s.kal.length:24, ts:Date.now() }; }
function slotFilled(n){ const m=slotMeta(); return n===m.active ? !!localStorage.getItem(SAVE_KEY) : !!localStorage.getItem(slotKey(n)); }
let START_SLOT=null, START_DIFF=1;

// första gången: befintlig sparning blir plats 1
(function migrate(){ const m=slotMeta(); if(!localStorage.getItem(SLOT_META)){ const raw=localStorage.getItem(SAVE_KEY);
  if(raw){ try{ m.slots[1]=slotSummary(JSON.parse(raw)); }catch(e){} } m.active=1; slotMetaSave(m); } })();

// spara = som förut + uppdatera platsens sammanfattning
save = (function(orig){ return function(){ orig(); if(!S) return; const m=slotMeta(); m.slots[m.active]=slotSummary(S); slotMetaSave(m); }; })(save);

// byt aktiv plats (flyttar data mellan nycklarna, ingen dubbellagring)
function slotActivate(n){
  const m=slotMeta(); if(n===m.active) return;
  const cur=localStorage.getItem(SAVE_KEY);
  try{ if(cur) localStorage.setItem(slotKey(m.active),cur); else localStorage.removeItem(slotKey(m.active)); }catch(e){ toast('Kunde inte byta sparplats (lagringen är full).'); return false; }
  const nxt=localStorage.getItem(slotKey(n));
  if(nxt){ localStorage.setItem(SAVE_KEY,nxt); localStorage.removeItem(slotKey(n)); } else localStorage.removeItem(SAVE_KEY);
  m.active=n; slotMetaSave(m); return true;
}
function slotPlay(n){ if(slotActivate(n)===false) return; S=null; RACE=null; clearInterval(TIMER); if(slotFilled(n)) loadGame(); else { START_SLOT=n; render(); } }
function slotPick(n){ START_SLOT=n; render(); }
function slotDelete(n){
  const m=slotMeta(), s=m.slots[n], t=s&&TEAMS.find(x=>x.id===s.team);
  uiModal({icon:'⚠️',sub:'SPARPLATS '+n,title:'Radera karriären?',html:`${t?t.name+' · säsong '+s.season+', runda '+Math.min(s.n||24,s.round+1)+'. ':''}Det går inte att ångra.`,buttons:[{t:'Radera',cls:'danger',fn:()=>{
    if(n===m.active) localStorage.removeItem(SAVE_KEY); else localStorage.removeItem(slotKey(n));
    const mm=slotMeta(); delete mm.slots[n]; slotMetaSave(mm); if(n===mm.active){ S=null; RACE=null; clearInterval(TIMER); } START_SLOT=n; render(); }},{t:'Avbryt'}]});
}
function slotsHTML(){
  const m=slotMeta(); if(START_SLOT==null || slotFilled(START_SLOT)){ const e=[...Array(SLOT_N)].map((_,i)=>i+1).find(n=>!slotFilled(n)); START_SLOT=e??null; }
  return `<div class="sl">${[...Array(SLOT_N)].map((_,i)=>{ const n=i+1, f=slotFilled(n), s=m.slots[n], t=s&&TEAMS.find(x=>x.id===s.team);
    if(f && s && t) return `<div class="sl-c full" style="--rc:${t.color}"><small>Plats ${n}${n===m.active?' · senast':''}</small>${teamBadge(t,30)}<div class="sl-i"><b>${t.name}</b><span>${s.season} · runda ${Math.min(s.n||24,s.round+1)}/${s.n||24} · ${DIFFS[s.diff??1].n}</span></div>
      <div class="sl-b"><button class="sl-go" onclick="slotPlay(${n})">Fortsätt ${icon('play')}</button><button class="sl-x" title="Radera" onclick="slotDelete(${n})">✕</button></div></div>`;
    if(f) return `<div class="sl-c full"><small>Plats ${n}</small><div class="sl-i"><b>Sparad karriär</b></div><div class="sl-b"><button class="sl-go" onclick="slotPlay(${n})">Fortsätt</button><button class="sl-x" onclick="slotDelete(${n})">✕</button></div></div>`;
    return `<button class="sl-c empty ${START_SLOT===n?'on':''}" onclick="slotPick(${n})"><small>Plats ${n}</small><b>Tom plats</b><span>${START_SLOT===n?'Ny karriär sparas här':'Välj för ny karriär'}</span></button>`; }).join('')}</div>`;
}
function diffPick(i){ START_DIFF=i; document.querySelectorAll('.dfp button').forEach((b,k)=>b.classList.toggle('on',k===i)); const d=document.querySelector('.dfp-d'); if(d) d.textContent=DIFFS[i].d; }
function diffHTML(){ return `<div class="dfp"><small>Svårighetsgrad</small><div class="dfp-s">${DIFFS.map((d,i)=>`<button class="${START_DIFF===i?'on':''}" onclick="diffPick(${i})">${d.n}</button>`).join('')}</div><p class="dfp-d">${DIFFS[START_DIFF].d}</p></div>`; }

// startskärmen: sparplatser i stället för "Fortsätt", svårighet före startknappen
startScreen = (function(orig){ return function(){
  let h=orig(); h=h.replace(/<button class="st-cont"[\s\S]*?<\/button>/,'');
  return h.replace('<div class="st-main">',`<div class="st-slots">${slotsHTML()}</div><div class="st-main">`);
}; })(startScreen);
startDetail = (function(orig){ return function(t){ return orig(t).replace('<button class="sd-go"',`${diffHTML()}<button class="sd-go"`); }; })(startDetail);

// ny karriär hamnar i vald plats, med vald svårighet
newGame = (function(orig){ return function(teamId){
  const m=slotMeta();
  if(START_SLOT==null){ const e=[...Array(SLOT_N)].map((_,i)=>i+1).find(n=>!slotFilled(n)); START_SLOT=e??null; }
  if(START_SLOT==null) return toast('Alla sparplatser är fulla – radera en först.');
  if(START_SLOT!==m.active && slotActivate(START_SLOT)===false) return;
  orig(teamId);
  S.diff=START_DIFF; S.money=Math.round(S.money*DIFFS[START_DIFF].cash*10)/10;
  save();
}; })(newGame);

// AI-tempo efter svårighet (gäller träning, kval, sprint och race – alla går via setupBonus)
setupBonus = (function(orig){ return function(id){ const b=orig(id); if(!S||S.diff==null) return b; const d=D(id); return d&&d.team!==S.teamId ? b+DIFFS[S.diff].ai : b; }; })(setupBonus);

// menyn: byt sparplats + svårighetsgrad
menu = (function(orig){ return function(){
  orig(); const box=document.querySelector('#uim .uim-box'); if(!box||!S) return;
  const btns=box.querySelector('.uim-acts')||box; const first=btns.querySelector('button.mi');
  const mk=(ic,t,d,fn)=>{ const b=document.createElement('button'); b.className='mi'; b.innerHTML=`<span class="mi-ic">${ic}</span><span class="mi-t"><b>${t}</b><small>${d}</small></span>`; b.onclick=fn; return b; };
  const a=mk('🗂️','Sparplatser','Byt till en annan karriär eller starta en ny',()=>{ uiClose(); save(); S=null; RACE=null; clearInterval(TIMER); render(); });
  const b=mk('🎚️','Svårighetsgrad',`Nu: ${DIFFS[S.diff??1].n}`,()=>{ uiModal({icon:'🎚️',sub:'SVÅRIGHETSGRAD',title:'Välj svårighetsgrad',cls:'dfm',
    html:`<p class="small">Gäller från nästa pass. Startkassan påverkas inte i efterhand.</p>`,
    buttons:DIFFS.map((d,i)=>({t:`<b>${d.n}${(S.diff??1)===i?' ✔':''}</b><small>${d.d}</small>`,cls:(S.diff??1)===i?'primary mi':'mi',fn:()=>{ S.diff=i; save(); render(); toast(`Svårighetsgrad: ${d.n}`); }}))}); });
  if(first){ btns.insertBefore(b,first); btns.insertBefore(a,b); } else { btns.appendChild(a); btns.appendChild(b); }
}; })(menu);

