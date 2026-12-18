// ================= Kontraktsförhandling + spelets egna dialogrutor (inga systemrutor) =================

// ---------- Generell dialogruta ----------
function uiModal({icon='', title='', sub='', html='', buttons=[], cls=''}){
  document.getElementById('uim')?.remove();
  const el=document.createElement('div'); el.id='uim'; el.className='uim';
  el.innerHTML=`<div class="uim-box ${cls}"><button class="uim-x" onclick="uiClose()">✕</button>
    ${icon?`<div class="uim-ic">${icon}</div>`:''}<small class="uim-sub">${sub}</small><h3>${title}</h3><div class="uim-body">${html}</div>
    <div class="uim-acts">${buttons.map((b,i)=>`<button class="${b.cls||''}" data-i="${i}">${b.t}</button>`).join('')}</div></div>`;
  el.addEventListener('click',e=>{ if(e.target===el) uiClose(); const b=e.target.closest('[data-i]'); if(!b) return; const f=buttons[+b.dataset.i].fn; uiClose(); f&&f(); });
  document.body.appendChild(el);
}
function uiClose(){ document.getElementById('uim')?.remove(); }
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ if(document.getElementById('uim')) uiClose(); else if(document.getElementById('ng')) ngClose(); } });

// ---------- Ersätt kvarvarande systemrutor ----------
menu = function(){
  const it=(ic,t,d,fn)=>({t:`<span class="mi-ic">${ic}</span><span class="mi-t"><b>${t}</b><small>${d}</small></span>`,cls:'mi',fn});
  uiModal({icon:'☰', sub:'F1 27 MANAGER', title:'Meny', cls:'menu', buttons:[
    it('💾','Exportera sparfil','Ladda ner din karriär som fil',()=>{ const blob=new Blob([JSON.stringify(S)],{type:'application/json'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download=`F1-27-Manager-${S.season}-R${S.round+1}.json`; a.click(); }),
    it('📂','Importera sparfil','Fortsätt från en sparad fil',()=>{ const i=document.createElement('input'); i.type='file'; i.accept='.json'; i.onchange=()=>{ const r=new FileReader(); r.onload=()=>{ try{S=JSON.parse(r.result); save(); render(); toast('Sparfil inläst');}catch(e){toast('Ogiltig fil');} }; r.readAsText(i.files[0]); }; i.click(); }),
    it('🎬','Visa introt','Spela upp F1-introt igen',()=>{ window.F1Intro&&F1Intro.replay(); }),
    it('🗑️','Nytt spel','Raderar nuvarande sparning',()=>uiModal({icon:'⚠️',sub:'NYTT SPEL',title:'Radera karriären?',html:'All utveckling, alla poäng och kontrakt försvinner. Det går inte att ångra.',buttons:[{t:'Radera och börja om',cls:'danger',fn:()=>{ localStorage.removeItem(SAVE_KEY); S=null; RACE=null; clearInterval(TIMER); render(); }},{t:'Avbryt'}]}))
  ]});
};

hireStaff = function(i){
  const s=S.staffPool[i], fee=s.r/25, old=S.staff[s.k];
  const box=(p,lab)=>`<div class="hs-c"><small>${lab}</small><b>${p.name}</b><span class="ovr">${p.r}</span><em>${M(staffSalary(p.r))}/år</em></div>`;
  uiModal({icon:'🤝', sub:'ANSTÄLLNING · '+s.role.toUpperCase(), title:`Anställ ${s.name}?`,
    html:`<div class="hs">${box(old,'Nuvarande')}<div class="hs-ar">➜</div>${box(s,'Ny')}</div>
      <div class="ng-costs"><div><span>Värvningsavgift</span><b>${M(fee)}</b></div><div><span>Kassa efter</span><b class="${S.money-fee<0?'neg':''}">${M(S.money-fee)}</b></div></div>`,
    buttons:[{t:'Anställ',cls:'primary',fn:()=>{ if(S.money<fee) return toast('Inte tillräckligt med pengar.');
      S.money-=fee; S.spent+=fee; old.k=s.k; S.staff[s.k]=s; S.staffPool[i]=old; news(`${s.name} anställd som ${s.role}.`); save(); render(); toast(`${s.name} anställd`); }},{t:'Avbryt'}]});
};

startProject = (function(orig){ return function(k,ii){
  const it=INTENSITY[ii];
  if(S.spent+it.cost>COST_CAP && S.money>=it.cost && !S.projects.some(x=>x.k===k)){
    return uiModal({icon:'⚖️',sub:'KOSTNADSTAK',title:'Över kostnadstaket',html:`Projektet kostar ${M(it.cost)} och tar dig till ${M(S.spent+it.cost)} av ${M(COST_CAP)}. FIA delar ut straff för överträdelser.`,
      buttons:[{t:'Kör ändå',cls:'danger',fn:()=>{ const c=window.confirm; window.confirm=()=>true; try{orig(k,ii);}finally{window.confirm=c;} }},{t:'Avbryt'}]});
  }
  return orig(k,ii);
};})(startProject);

// ---------- Förhandlingsmodell ----------
// Marknadsvärde: betyg (exponentiellt) × mjuk ålderskurva × potential för unga. Ändras kontinuerligt när betyg och ålder ändras.
const mvAgeF = a => a<=17?0.85 : a<=24 ? 0.85+0.15*Math.pow((a-17)/7,0.8) : a<=30 ? 1 : a<=34 ? 1-0.06*(a-30) : Math.max(0.3, 0.76-0.06*(a-34));
const marketValue = d => { const o=overall(d), a=d.age||27; let v=16.3*Math.exp((o-80)*0.11)*mvAgeF(a);
  if(d.pot && d.pot>o && a<=26){ const atPot=0.85*16.3*Math.exp((d.pot-80)*0.11);   // unga: ~15 % under värdet de hade haft på sin potential
    const w=a<=24?1:(27-a)/3; v=Math.max(v, v+(atPot-v)*w); }
  return Math.max(0.6,+v.toFixed(2)); };
const prefYears = d => d.age>=40?1 : d.age>=35?2 : d.age<=24?3 : 2;
function teamAppeal(){ const r=carRank(S.teamId); return {r, a:1-(r-1)/(Object.keys(S.teams).length-1)}; }
function wantsRole(d, rep){ const mates=myTeam().drivers.filter(x=>x!==d.id && x!==rep).map(D); const best=Math.max(0,...mates.map(overall)); const o=overall(d);
  return o>=best+2?'n1': o<=best-4?'n2':'eq'; }
const ROLE={n1:'Förare 1',eq:'Jämlik',n2:'Förare 2'};
function buyout(d){ if(!d.team||d.team===S.teamId) return 0; const yrs=Math.max(1,(d.contract||S.season)-S.season+1); return +(d.salary*0.8*yrs+marketValue(d)*0.4).toFixed(1); }
function severance(d){ const yrs=Math.max(0,(d.contract||S.season)-S.season); return +(d.salary*0.5*yrs).toFixed(1); }

let NG=null;
function ngDemand(d, mode){
  const {a}=teamAppeal(), o=overall(d), mv=marketValue(d);
  if(mode==='extend') return +(Math.max(d.salary*1.04, mv*0.95)*(1+(70-d.morale)/250)).toFixed(1);
  const star=o>=90?0.55:o>=86?0.3:0.12;
  return +(Math.max(d.team?d.salary*1.12:d.salary*0.8, mv)*(1+(1-a)*star)).toFixed(1);
}
function ngOpen(id, mode){
  const d=D(id); if(S.negBlock&&S.negBlock[id]===S.round+'-'+S.season) return toast(`${d.name} vill inte förhandla mer förrän efter nästa race.`);
  const {r,a}=teamAppeal(), o=overall(d);
  const refuse = mode==='sign' && ((o>=90 && r>=7) || (o>=93 && r>=5));
  const mine=myTeam().drivers.map(D), rep=mode==='sign'?mine.slice().sort((x,y)=>overall(x)-overall(y))[0].id:null;
  const N=ngDemand(d,mode), want=wantsRole(d,rep);
  NG={id,mode,N,want,py:prefYears(d),pat: refuse?0:(a>0.6||mode==='extend'?4:3),pat0:0,refuse,log:[],done:false,
      t:{sal:+(N*1.08).toFixed(1),yrs:prefYears(d),role:want,bonus:0,rep}};
  NG.pat0=NG.pat;
  const op = refuse ? `Tack för intresset, men ${d.name.split(' ')[0]} siktar på ett topplag. Er bil är ${r}:a på griden – det räcker inte just nu.`
    : mode==='extend' ? `${d.name.split(' ')[0]} trivs${d.morale>65?' bra':''} hos er. Vi vill se ${M(NG.t.sal)}/år över ${NG.py} år${want==='n1'?' och tydlig förare 1-status':''}.`
    : `Hej! ${d.name.split(' ')[0]} är intresserad. Vi tänker oss ungefär ${M(NG.t.sal)}/år, ${NG.py} ${NG.py>1?'år':'år'} och rollen ${ROLE[want].toLowerCase()}.`;
  NG.log.push({who:'ag',txt:op});
  ngRender();
}
function ngScore(){
  const d=D(NG.id), t=NG.t;
  let v=t.sal + t.bonus/t.yrs;
  const rm = t.role===NG.want?1 : (NG.want==='n1'? (t.role==='eq'?0.9:0.72) : NG.want==='eq'? (t.role==='n1'?1.06:0.85) : (t.role==='n1'?1.1:1.04));
  v*=rm*(1-Math.abs(t.yrs-NG.py)*0.07);
  return v/NG.N;
}
function ngCosts(){
  const d=D(NG.id), t=NG.t; const bo=NG.mode==='sign'?buyout(d):0;
  const out=NG.mode==='sign'&&t.rep?D(t.rep):null; const sev=out&&!(d.team&&d.team!==S.teamId)?severance(out):0;
  const now=+(t.bonus+bo+sev).toFixed(1);
  return {bo,sev,now,total:+(t.sal*t.yrs+t.bonus).toFixed(1),out};
}
function ngMoodTxt(q){ return q>=1?['Agenten nickar – det här ser bra ut','good']: q>=0.9?['Nära – lite till så är vi där','close']: q>=0.8?['Agenten ser tveksam ut','mid']:['Långt ifrån deras förväntan','bad']; }

function ngOffer(){
  if(NG.done||NG.pat<=0) return;
  const d=D(NG.id), t=NG.t, c=ngCosts(), q=ngScore(), first=d.name.split(' ')[0];
  if(c.now>S.money) return toast('Du har inte råd med kostnaden direkt.');
  NG.log.push({who:'me',txt:`${M(t.sal)}/år · ${t.yrs} år · ${ROLE[t.role]}${t.bonus?` · bonus ${M(t.bonus)}`:''}`});
  if(q>=1){ NG.log.push({who:'ag',txt:`Affär! ${first} är redo att skriva på.`}); NG.done=true; ngRender(); setTimeout(ngSign,900); return; }
  if(q>=0.8){
    NG.pat--; NG.N=+(NG.N*0.975).toFixed(2);
    const need=+(Math.ceil((NG.N/((ngScore()*NG.N)/(t.sal+t.bonus/t.yrs))-t.bonus/t.yrs)*10)/10).toFixed(1);
    const tips=[]; if(t.role!==NG.want) tips.push(`rollen ${ROLE[NG.want].toLowerCase()}`); if(t.yrs!==NG.py) tips.push(`${NG.py} år`);
    NG.log.push({who:'ag',txt: NG.pat<=0?`Vi kommer inte närmare. ${first} går vidare.`:`Inte riktigt. Vi kan mötas på ${M(need)}/år med de här villkoren${tips.length?' – eller ge oss '+tips.join(' och '):''}.`});
  } else {
    NG.pat=Math.max(0,NG.pat-2);
    NG.log.push({who:'ag',txt: NG.pat<=0?`Det där var respektlöst. Vi är klara här.`:`Det budet är långt under ${first}s värde. Försök igen på allvar.`});
  }
  if(NG.pat<=0){ S.negBlock=S.negBlock||{}; S.negBlock[NG.id]=S.round+'-'+S.season; save(); }
  ngRender();
}

function ngSign(){
  const d=D(NG.id), tm=myTeam(), t=NG.t, c=ngCosts();
  S.money-=c.now; d.salary=t.sal; d.contract=S.season+t.yrs; d.role=t.role;
  if(NG.mode==='sign'){
    const out=c.out, oldTeam=d.team, slot=tm.drivers.indexOf(out.id);
    tm.drivers[slot]=d.id; d.team=S.teamId; d.morale=82;
    if(oldTeam&&oldTeam!==S.teamId){ const ot=T(oldTeam); ot.drivers[ot.drivers.indexOf(d.id)]=out.id; out.team=oldTeam; news(`${out.name} går till ${ot.name} i bytet.`); }
    else { out.team=null; }
    news(`${d.name} klar för ${tm.name} t.o.m. ${d.contract}!`);
  } else { d.morale=clamp(d.morale+12,0,100); news(`${d.name} har förlängt med ${tm.name} t.o.m. ${d.contract}.`); }
  if(t.role==='n1') tm.drivers.filter(x=>x!==d.id).forEach(x=>{ const m=D(x); m.morale=clamp(m.morale-10,0,100); if(m.role==='n1') m.role='eq'; });
  save(); ngCeremony();
}

// ---------- Rendering ----------
function ngRender(){
  if(!NG) return; const d=D(NG.id), tm=myTeam(), t=NG.t, c=ngCosts(), q=ngScore(), [mt,mc]=ngMoodTxt(q), o=overall(d);
  const {r}=teamAppeal(), tc=teamColor(S.teamId);
  const interest=Math.round(Math.max(5,Math.min(98,(NG.refuse?8:40+(1-(r-1)/10)*45+(NG.mode==='extend'?(d.morale-60)/2:0)))));
  const bar=(l,v)=>`<div class="ng-st"><span>${l}</span><i><b style="width:${v}%"></b></i><em>${v}</em></div>`;
  const seg=(k,opts)=>`<div class="ng-seg">${opts.map(([v,l,s])=>`<button class="${t[k]==v?'on':''} ${s?'pref':''}" onclick="ngSet('${k}','${v}')">${l}${s?'<i>★</i>':''}</button>`).join('')}</div>`;
  const min=Math.max(0.3,+(NG.N*0.4).toFixed(1)), max=+(NG.N*2+1).toFixed(1);
  const mine=tm.drivers.map(D);
  const dis=NG.done||NG.pat<=0;
  let el=document.getElementById('ng'); if(!el){ el=document.createElement('div'); el.id='ng'; el.className='ng'; document.body.appendChild(el); }
  el.style.setProperty('--tc',tc);
  el.innerHTML=`<div class="ng-box">
  <div class="ng-head"><div><small>${NG.mode==='sign'?'FÖRARMARKNAD':'KONTRAKTSFÖRLÄNGNING'} · ${tm.name.toUpperCase()}</small><h2>${NG.mode==='sign'?'Kontraktsförhandling':'Förläng kontrakt'}</h2></div><button class="uim-x" onclick="ngClose()">✕</button></div>
  <div class="ng-grid">
   <aside class="ng-hero">
     <div class="ng-face">${helmetSVG({...d,team:S.teamId},210)}<span class="ng-num">${d.num}</span></div>
     <h3>${d.name}</h3><p class="ng-meta">${d.nat} · ${d.age} år · ${d.team?(d.team===S.teamId?'Din förare':T(d.team).name):'Fri agent'}${d.pot?` · potential <b style="color:#d4a6ff">${d.pot}</b>`:''}</p>
     <div class="ng-ovr"><b>${o}</b><span>TOTAL</span></div>
     ${bar('Fart',d.pace)}${bar('Race',d.race)}${bar('Däck',d.tyre)}${bar('Regn',d.wet)}
     <div class="ng-cur"><div><span>Nuv. lön</span><b>${M(d.salary)}</b></div><div><span>Kontrakt</span><b>${d.team?'t.o.m. '+d.contract:'–'}</b></div><div><span>Marknadsvärde</span><b>${M(marketValue(d))}</b></div></div>
   </aside>
   <section class="ng-terms">
     <div class="ng-int"><div class="ng-lbl">Intresse för ${tm.short||tm.name}<b>${interest}%</b></div><i class="ng-meter"><b style="width:${interest}%"></b></i>
       <div class="ng-pat"><span>Agentens tålamod</span>${Array.from({length:NG.pat0||1},(_,i)=>`<i class="${i<NG.pat?'on':''}"></i>`).join('')}</div></div>
     <div class="ng-f"><label>Lön per år <b id="ngSal">${M(t.sal)}</b></label><input type="range" min="${min}" max="${max}" step="0.1" value="${t.sal}" oninput="ngSet('sal',this.value,1)" ${dis?'disabled':''}><div class="ng-rng"><span>${M(min)}</span><span>${M(max)}</span></div></div>
     <div class="ng-f"><label>Kontraktslängd</label>${seg('yrs',[[1,'1 år',NG.py==1],[2,'2 år',NG.py==2],[3,'3 år',NG.py==3]])}</div>
     <div class="ng-f"><label>Roll i teamet</label>${seg('role',[['n1','Förare 1',NG.want==='n1'],['eq','Jämlik',NG.want==='eq'],['n2','Förare 2',NG.want==='n2']])}</div>
     <div class="ng-f"><label>Signeringsbonus <b id="ngBon">${M(t.bonus)}</b></label><input type="range" min="0" max="${+(NG.N*1.5+1).toFixed(1)}" step="0.1" value="${t.bonus}" oninput="ngSet('bonus',this.value,1)" ${dis?'disabled':''}><div class="ng-rng"><span>€0.0M</span><span>betalas direkt</span></div></div>
     ${NG.mode==='sign'?`<div class="ng-f"><label>Ersätter</label><div class="ng-rep">${mine.map(m=>`<button class="${t.rep===m.id?'on':''}" onclick="ngSet('rep','${m.id}')">${helmetSVG(m,40)}<span><b>${m.name.split(' ').slice(-1)}</b><small>${overall(m)} · t.o.m. ${m.contract}</small></span></button>`).join('')}</div></div>`:''}
     <div class="ng-mood ${NG.refuse?'bad':mc}" id="ngMood"><span>🧑‍💼</span><b>${NG.refuse?'Inte intresserad av ert team':mt}</b><i><b style="width:${NG.refuse?0:Math.round(Math.min(1,q)*100)}%"></b></i></div>
   </section>
   <section class="ng-side">
     <div class="ng-log" id="ngLog">${NG.log.map(m=>`<div class="ng-msg ${m.who}">${m.who==='ag'?'<small>Agent</small>':'<small>Ditt bud</small>'}${m.txt}</div>`).join('')}</div>
     <div class="ng-costs" id="ngCosts">
       ${c.bo?`<div><span>Utköp från ${T(d.team).short||T(d.team).name}</span><b>${M(c.bo)}</b></div>`:''}
       ${c.sev?`<div><span>Avgångsvederlag ${c.out.name.split(' ').slice(-1)}</span><b>${M(c.sev)}</b></div>`:''}
       <div><span>Signeringsbonus</span><b>${M(t.bonus)}</b></div>
       <div class="tot"><span>Att betala nu</span><b>${M(c.now)}</b></div>
       <div><span>Kontraktsvärde totalt</span><b>${M(c.total)}</b></div>
       <div><span>Kassa efter</span><b class="${S.money-c.now<0?'neg':''}">${M(S.money-c.now)}</b></div></div>
     <div class="ng-acts">${NG.pat<=0?`<button onclick="ngClose()">Stäng</button>`:`<button class="primary" onclick="ngOffer()" ${dis?'disabled':''}>✍️ Lägg bud</button><button onclick="ngClose()">Avbryt</button>`}</div>
   </section>
  </div></div>`;
  const lg=document.getElementById('ngLog'); if(lg) lg.scrollTop=lg.scrollHeight;
}
function ngSet(k,v,live){
  if(!NG||NG.done) return; NG.t[k]= (k==='role'||k==='rep')?v:+v;
  if(live){ // uppdatera bara siffror – behåll reglaget under dra
    document.getElementById(k==='sal'?'ngSal':'ngBon').textContent=M(+v);
    const q=ngScore(), [mt,mc]=ngMoodTxt(q), m=document.getElementById('ngMood');
    if(m&&!NG.refuse){ m.className='ng-mood '+mc; m.querySelector('b').textContent=mt; m.querySelector('i b').style.width=Math.round(Math.min(1,q)*100)+'%'; }
    const c=ngCosts(), cs=document.getElementById('ngCosts');
    if(cs){ const tmp=document.createElement('div'); ngRenderCosts(tmp,c); cs.innerHTML=tmp.innerHTML; }
    return;
  }
  ngRender();
}
function ngRenderCosts(el,c){ const d=D(NG.id), t=NG.t;
  el.innerHTML=`${c.bo?`<div><span>Utköp från ${T(d.team).short||T(d.team).name}</span><b>${M(c.bo)}</b></div>`:''}${c.sev?`<div><span>Avgångsvederlag ${c.out.name.split(' ').slice(-1)}</span><b>${M(c.sev)}</b></div>`:''}
  <div><span>Signeringsbonus</span><b>${M(t.bonus)}</b></div><div class="tot"><span>Att betala nu</span><b>${M(c.now)}</b></div><div><span>Kontraktsvärde totalt</span><b>${M(c.total)}</b></div><div><span>Kassa efter</span><b class="${S.money-c.now<0?'neg':''}">${M(S.money-c.now)}</b></div>`; }
function ngClose(){ document.getElementById('ng')?.remove(); const wasDone=NG&&NG.done; NG=null; if(wasDone) render(); }

function ngCeremony(){
  const d=D(NG.id), tm=myTeam(), t=NG.t, el=document.getElementById('ng'); if(!el) return;
  const date=`${S.season} · runda ${S.round+1}`;
  el.innerHTML=`<div class="ng-box ng-done">
    <div class="ng-conf">${Array.from({length:40},(_,i)=>`<i style="--x:${Math.random()*100}%;--d:${Math.random()*1.5}s;--c:${i%3?'var(--tc)':i%2?'#fff':'#ffc83d'}"></i>`).join('')}</div>
    <div class="ng-cer">
      <div class="ng-cface">${helmetSVG({...d,team:S.teamId},260)}</div>
      <div class="ng-doc">
        <small>${tm.name.toUpperCase()} · FÖRARKONTRAKT</small>
        <h2>${NG.mode==='sign'?'Välkommen,':'Förlängt!'} ${d.name}</h2>
        <div class="ng-dl"><div><span>Lön</span><b>${M(t.sal)}/år</b></div><div><span>Löptid</span><b>t.o.m. ${d.contract}</b></div><div><span>Roll</span><b>${ROLE[t.role]}</b></div><div><span>Bonus</span><b>${M(t.bonus)}</b></div></div>
        <div class="ng-sigs"><div><em class="sig">${d.name}</em><span>Förare</span></div><div><em class="sig">${tm.principal||'Teamchef'}</em><span>${tm.name}</span></div></div>
        <div class="ng-stamp">SIGNERAT<small>${date}</small></div>
        <button class="primary" onclick="ngClose()">${NG.mode==='sign'?'Välkommen till teamet':'Klart'} ➜</button>
      </div>
    </div></div>`;
}

sign = id => ngOpen(id,'sign');
extend = id => ngOpen(id,'extend');
