// ================= F1 27 Manager – Verkstaden: gränssnittet för bilutvecklingen =================
let GT='verkstad', GSEL=null, DSG=null, GSLOT=0;
const komma = (v,d=2) => Math.abs(v).toFixed(d).replace('.',',');
const sGap = v => v<.005?'bäst':`+${komma(v)} s`;                                   // tid som saknas till fältets bästa
const partVal = (t,k) => attrsOf(k).reduce((s,a)=>s+PW[a][k]*(AVGW[a]||.04)*t.cp[k][a],0);
function garRank(k,t){ t=t||(S&&myTeam()); if(!t||!t.cp) return null; const L=Object.values(S.teams).map(x=>({x,v:partVal(x,k)})).sort((a,b)=>b.v-a.v), i=L.findIndex(q=>q.x===t); return {r:i+1,n:L.length,gap:ptsToSec(L[0].v-L[i].v),best:L[0].x,avg:ptsToSec(L[i].v-L.reduce((s,q)=>s+q.v,0)/L.length)}; }
function attRank(a,t){ const L=Object.values(S.teams).sort((x,y)=>y.at[a]-x.at[a]); return {r:L.indexOf(t||myTeam())+1,n:L.length,L}; }
const rankCol = (r,n) => { const f=(r-1)/(n-1); return f<.2?'#1fd67a':f<.4?'#9be04a':f<.6?'#ffd400':f<.8?'#ff8a3d':'#ff4b3e'; };
function carGap(t){ const best=Math.max(...Object.values(S.teams).map(carOverall)); return ptsToSec(best-carOverall(t||myTeam())); }

// alla stall som punkter på en linje
function strip(vals,me,{lo,hi}={}){ const v=vals.map(x=>x.v); lo=lo??Math.min(...v); hi=hi??Math.max(...v); const sp=Math.max(.5,hi-lo); return `<div class="gx-strip"><i></i>${vals.slice().sort((a,b)=>(a.id===me?1:0)-(b.id===me?1:0)).map(x=>`<u class="${x.id===me?'me':''}" style="left:${((x.v-lo)/sp*100).toFixed(1)}%;--c:${x.c}" title="${x.n}"></u>`).join('')}</div>`; }
function attrStrips(keys,t){ t=t||myTeam(); return keys.map(a=>{ const R=attRank(a,t); return `<div class="gx-at"><span>${ATT[a].n}</span>${strip(Object.values(S.teams).map(x=>({id:x.id,v:x.at[a],c:x.color,n:x.name})),t.id)}<b style="color:${rankCol(R.r,R.n)}">${R.r}:a</b></div>`; }).join(''); }

// ---------------------------------------------------------------- sidan
screens.car=function(){
  gaInit(); const t=myTeam(), g=S.gar, n=nTeams(), rank=carRankOf(t.id), gap=carGap();
  const tabs=[['verkstad','Verkstad'],['nasta','Nästa bil'],['forskning','Forskning'],['faltet','Fältet']];
  const reg=nextReg(S.season+1);
  const head=`<div class="gx-head"><div class="gx-tabs">${tabs.map(([k,l])=>`<button class="${GT===k?'on':''}" onclick="garTab('${k}')">${l}${k==='forskning'&&Object.keys(TECH).some(q=>!hasTech(q)&&techOpen(q)&&TECH[q].c<=g.fp)?'<i></i>':''}${k==='nasta'&&!g.nc.con&&S.round>=8?'<i></i>':''}</button>`).join('')}</div>
    <div class="gx-auto"><button class="gx-sw ${g.auto.dev?'on':''}" onclick="garAuto('dev')" title="Tekniska chefen väljer projekt, forskning och arbetsfördelning"><i></i>Tekniska chefen styr</button><button class="gx-sw ${g.auto.fit?'on':''}" onclick="garAuto('fit')" title="Bästa delen monteras direkt när den är byggd"><i></i>Montera automatiskt</button></div></div>`;
  const body=GT==='nasta'?garNext():GT==='forskning'?garTech():GT==='faltet'?garField():garShop();
  G3.pick=GT==='verkstad'?garSel:null; G3.con=GT==='nasta'?(g.nc.con||g.con):null; G3.slot=GSLOT; if(GT!=='verkstad'){ G3.sel=null; if(G3.mode!=='studio'){ G3.mode='studio'; } } else G3.sel=GSEL;
  return `<div class="gx" style="--tc:${t.color}">${head}${body}</div>`;
};
function garTab(k){ GT=k; if(k!=='verkstad'){ GSEL=null; if(G3.cam) g3Home(); } render(); window.scrollTo(0,0); }
function garAuto(k){ const A=S.gar.auto; A[k]=!A[k]; if(k==='fit'&&A.fit) autoFit(); if(k==='dev'&&A.dev) autoDev(); save(); render(); }

// ---------------------------------------------------------------- VERKSTAD
const GMODES=[['studio','Lack'],['prestanda','Prestanda'],['tunnel','Vindtunnel'],['rontgen','Röntgen'],['explosion','Sprängskiss']];
const GMTXT={studio:'Klicka på en del för att öppna den. Dra för att vrida, scrolla för att zooma.',prestanda:'Grönt är topp i fältet, rött är botten.',tunnel:'Rött är högt tryck mot luften, blått är sug. Linjerna visar luftens väg.',rontgen:'Kraftenhet, batteri och kylning under karossen.',explosion:'Bilen isärtagen, del för del.'};
function garShop(){
  const t=myTeam(), n=nTeams(), rank=carRankOf(t.id), gap=carGap();
  return `<section class="gx-stage"><div id="g3-slot" data-shift=".088" data-fit="1.44"><div class="g3-labs">${CPK.map(k=>{ const R=garRank(k); return `<div class="g3-l" data-k="${k}" style="--c:${rankCol(R.r,R.n)}" onclick="garSel('${k}')"><i>${R.r}</i><span>${CP[k].n}</span></div>`; }).join('')}</div></div>
     <div class="gx-title"><small>${CONCEPTS[S.gar.con].n} · ${t.pu}</small><h1>${carName()}</h1><p><b>${rank}:a</b> av ${n} ${gap<.005?'· snabbast i fältet':`· ${komma(gap)} s från den snabbaste bilen`}</p></div>
     <div class="gx-modes">${GMODES.map(([k,l])=>`<button data-m="${k}" class="${G3.mode===k?'on':''}" onclick="garMode('${k}')">${l}</button>`).join('')}</div>
     <div class="gx-parts">${CPK.map(garPartRow).join('')}</div>
     <aside class="gx-panel" id="gx-panel">${garPanel()}</aside>
     <div class="gx-foot"><div class="gx-slot">${t.drivers.map((id,i)=>`<button class="${GSLOT===i?'on':''}" onclick="garSlot(${i})">${helmetSVG(D(id),26)}${surn(D(id).name)}</button>`).join('')}</div><span id="gx-hint">${GMTXT[G3.mode]}</span></div></section>
   <div class="gx-row">${garBoard()}${garFactory()}</div>
   <div class="gx-row b">${garTracks()}${garTime()}</div>`;
}
function garPartRow(k){ const R=garRank(k), g=S.gar, p=g.proj.find(x=>x.k===k), q=g.queue.find(x=>x.k===k), nw=g.specs[k].some(s=>!s.seen&&s.units>0); return `<button class="gx-p ${GSEL===k?'on':''}" data-k="${k}" onclick="garSel('${k}')" onmouseenter="garHov('${k}')" onmouseleave="garHov(null)" style="--c:${rankCol(R.r,R.n)}"><b>${R.r}</b><span>${CP[k].n}<small>${R.gap<.004?'Bäst i fältet':`${komma(R.gap,3)} s efter bästa`}</small></span>${p?`<em class="d" title="Ritas" style="--p:${Math.round(p.done/p.work*100)}"></em>`:q?'<em class="f" title="Byggs"></em>':nw?'<em class="n" title="Ny del"></em>':''}</button>`; }
function garHov(k){ if(!G3.car||G3.hov===k) return; G3.hov=k; g3Apply(); g3Labels(true); }
function garMode(m){ g3Mode(m); document.querySelectorAll('.gx-modes button').forEach(b=>b.classList.toggle('on',b.dataset.m===m)); const h=document.getElementById('gx-hint'); if(h) h.textContent=GMTXT[m]; }
function garSlot(i){ GSLOT=i; render(); }
function garSel(k){ GSEL=GSEL===k?null:k; if(G3.car) g3Select(GSEL); if(!GSEL&&G3.car) g3Home(); document.querySelectorAll('.gx-p').forEach(b=>b.classList.toggle('on',b.dataset.k===GSEL)); const p=document.getElementById('gx-panel'); if(p){ p.innerHTML=garPanel(); p.classList.remove('in'); void p.offsetWidth; p.classList.add('in'); p.scrollTop=0; } }
function garPanel(){
  const t=myTeam(), g=S.gar; if(!GSEL) return `<div class="gx-ph"><small>Bilens egenskaper</small><h3>Mot resten av fältet</h3></div>${attrStrips(ATK)}<p class="gx-note">Varje punkt är ett stall. Din bil är den stora punkten, längst till höger är bäst.</p>`;
  const k=GSEL,P=CP[k],R=garRank(k), list=g.specs[k].slice().reverse(), cur=[fitted(k,0),fitted(k,1)], base=specValue(k,cur[GSLOT]), pr=g.proj.find(x=>x.k===k);
  const specs=list.map(s=>{ const d=ptsToSec(specValue(k,s)-base), on=[0,1].filter(i=>g.fit[k][i]===s.id), free=unitsFree(k,s), q=g.queue.find(x=>x.k===k&&x.id===s.id);
    return `<div class="gx-sp ${on.length?'on':''} ${s.ban?'ban':''}"><div class="gx-sh"><b>${s.n}</b>${s.ban?'<span class="t r">Förbjuden</span>':s.ap==='grey'&&!s.clear?'<span class="t y">Gråzon</span>':''}${!s.seen&&!s.ban?'<span class="t">Obekräftad</span>':''}<em class="${d>.0005?'pos':d<-.0005?'neg':''}">${Math.abs(d)<.0005?'Monterad nivå':`${d>0?'−':'+'}${komma(d,3)} s${s.seen?'':' ?'}`}</em></div>
     ${s.ban?'':`<div class="gx-sf"><span>${s.units} ${s.units===1?'enhet':'enheter'}${q?`, ${q.left} byggs`:''}</span>${t.drivers.map((id,i)=>`<button class="${on.includes(i)?'on':''}" ${on.includes(i)||free>0?'':'disabled'} onclick="fitSpec('${k}','${s.id}',${i})" title="${on.includes(i)?'Sitter på bilen':'Montera'}">${code3(D(id))}</button>`).join('')}<button class="b" onclick="queueBuild('${k}','${s.id}',1)" title="Bygg en enhet för ${M(unitCost(k))}">+1</button></div>`}</div>`; }).join('');
  return `<button class="gx-x" onclick="garSel('${k}')" aria-label="Stäng">✕</button><div class="gx-ph"><small>${P.pool==='aero'?'Aerodynamik':'Mekanik'}</small><h3>${P.n}</h3><p>${P.d}</p></div>
    <div class="gx-big" style="--c:${rankCol(R.r,R.n)}"><b>${R.r}:a</b><span>${R.gap<.004?'Bäst i fältet':`${komma(R.gap,3)} s per varv efter ${R.best.name}`}</span></div>
    ${attrsOf(k).map(a=>{ const vals=Object.values(S.teams).map(x=>({id:x.id,v:x.cp[k][a],c:x.color,n:x.name})); return `<div class="gx-at"><span>${ATT[a].n}</span>${strip(vals,t.id)}<b>${Math.round(PW[a][k]*100)} %</b></div>`; }).join('')}
    <p class="gx-note">Procenten visar hur stor del av egenskapen som kommer från den här delen.</p>
    ${pr?`<div class="gx-run"><div><b>Ny specifikation ritas</b><small>${CP[k].fo[pr.fo].n}, ${DAPP[pr.ap].n.toLowerCase()} metod</small></div><i><u style="width:${Math.min(100,pr.done/pr.work*100)}%"></u></i></div>`:`<button class="primary wide gx-new" onclick="dsgOpen('${k}')">Rita ny specifikation</button>`}
    <h4>Specifikationer</h4>${specs}`;
}

// ---------------------------------------------------------------- ritbord, fabrik, tid, banor
function raceIn(n){ const i=S.round+n; return i<TRACKS.length?(TRACKS[i].country==='USA'?({miami:'Miami',usa:'Austin',lasvegas:'Las Vegas'})[TRACKS[i].id]:TRACKS[i].country):'säsongen'; }
function projLeft(p){ const g=S.gar, pl=CP[p.k].pool, cap=poolOf(myTeam())[pl]*(1-g.alloc/100)/g.proj.filter(x=>CP[x.k].pool===pl).length; return cap<.5?99:Math.max(1,Math.ceil((p.work-p.done)/cap)); }
function garBoard(){
  const g=S.gar, mx=maxProj(); return `<section class="card gx-c"><div class="gx-ch"><h2>Ritbordet</h2><small>${g.proj.length} av ${mx} projekt</small></div><div class="gx-pr">${g.proj.map(p=>{ const l=projLeft(p); return `<div class="gx-j"><div class="gx-ji" style="--p:${Math.min(100,p.done/p.work*100)}"><b>${CP[p.k].code}</b></div><div><b>${CP[p.k].n}</b><small>${CP[p.k].fo[p.fo].n} · ${DAPP[p.ap].n}</small></div><div class="r"><b class="pos">${secTxt(ptsToSec(p.ov))}</b><small>${l>20?'Pausad':`Klar efter ${raceIn(l-1)}`}</small></div><button onclick="cancelDesign('${p.id}')" aria-label="Avbryt">✕</button></div>`; }).join('')}
    ${Array.from({length:Math.max(0,mx-g.proj.length)},(_,i)=>`<button class="gx-e" onclick="dsgOpen()">${i?'Ledig plats':'Starta ett projekt'}</button>`).join('')}</div></section>`;
}
function garFactory(){
  const g=S.gar, cap=factoryCap(), low=CPK.filter(k=>[0,1].some(i=>unitsFree(k,fitted(k,i))<1)&&!g.queue.some(q=>q.k===k)); let acc=0;
  return `<section class="card gx-c"><div class="gx-ch"><h2>Fabriken</h2><small>${komma(cap,1)} timmar per race</small></div>${g.queue.length?`<div class="gx-q">${g.queue.map(q=>{ const s=specOf(q.k,q.id), need=CP[q.k].mass*q.left-q.p; acc+=need; const r=Math.ceil(acc/cap); return `<div class="gx-j"><div class="gx-ji f"><b>${q.left}</b></div><div><b>${s.n}</b><small>${CP[q.k].n}</small></div><div class="r"><b>${r<=1?'Nästa race':`${r} race`}</b><small>${q.left} ${q.left===1?'enhet':'enheter'}</small></div><button class="t" onclick="expressBuild('${q.k}','${q.id}')" title="Bygg klart direkt">Express ${M(expressCost(q.k,q.left))}</button></div>`; }).join('')}</div>`:'<p class="gx-note">Fabriken står still. Nya specifikationer hamnar här automatiskt när de är färdigritade.</p>'}
    ${low.length?`<div class="gx-low"><span>Saknar reservdel: <b>${low.map(k=>CP[k].n.toLowerCase()).join(', ')}</b></span><button class="sm" onclick="garSpares()">Bygg ${low.length} för ${M(low.reduce((s,k)=>s+unitCost(k),0))}</button></div>`:''}
    <div class="gx-lager"><small>Lediga reservdelar</small><div>${CPK.map(k=>{ const f=Math.min(...[0,1].map(i=>unitsFree(k,fitted(k,i)))); return `<span class="${f<1?'no':f<2?'lo':''}" title="${CP[k].n}: ${f} lediga ${fitted(k,0).n}">${CP[k].n}<b>${f}</b></span>`; }).join('')}</div></div></section>`;
}
function garSpares(){ CPK.forEach(k=>{ if([0,1].some(i=>unitsFree(k,fitted(k,i))<1)&&!S.gar.queue.some(q=>q.k===k)) queueBuild(k,S.gar.fit[k][0],1,true); }); toast('Reservdelar beställda'); save(); render(); }
function garTime(){
  const t=myTeam(), g=S.gar, P=poolOf(t), A=(1-g.alloc/100); const nx=Object.values(S.teams).map(x=>({id:x.id,v:x.nc.w||0})).sort((a,b)=>b.v-a.v).findIndex(x=>x.id===t.id)+1;
  return `<section class="card gx-c"><div class="gx-ch"><h2>Arbetstid</h2><small>${Math.round(P.atr*100)} % vindtunneltid efter placeringen</small></div>
    <div class="gx-split"><div style="flex:${Math.max(6,100-g.alloc)}"><b>${100-g.alloc} %</b><span>Årets bil</span></div><div class="n" style="flex:${Math.max(6,g.alloc)}"><b>${g.alloc} %</b><span>Nästa bil</span></div></div>
    <input type="range" min="0" max="100" step="5" value="${g.alloc}" oninput="garAlloc(this.value,1)" onchange="garAlloc(this.value)" aria-label="Fördelning mellan årets och nästa års bil">
    <div class="gx-kv"><span>Aerotimmar per race<b>${Math.round(P.aero*A)}</b></span><span>Konstruktionstimmar per race<b>${Math.round(P.mech*A)}</b></span><span>Arbete på nästa bil<b>${nx}:a i fältet</b></span></div></section>`;
}
function garAlloc(v,live){ S.gar.alloc=+v; if(live){ const s=document.querySelector('.gx-split'); if(s){ s.children[0].style.flex=Math.max(6,100-v); s.children[1].style.flex=Math.max(6,v); s.children[0].firstChild.textContent=(100-v)+' %'; s.children[1].firstChild.textContent=v+' %'; } return; } save(); render(); }
function garTracks(){
  const t=myTeam(), up=TRACKS.slice(S.round,S.round+5); if(!up.length) return '';
  return `<section class="card gx-c"><div class="gx-ch"><h2>Kommande banor</h2><small>Vad de kräver och hur din bil står sig</small></div><div class="gx-tr"><div class="h"><span></span>${ATP.map(a=>`<span>${ATT[a].s}</span>`).join('')}<span>Din bil</span></div>${up.map(tr=>{ const W=TRKW[tr.id], L=Object.values(S.teams).sort((a,b)=>carPerf(b,tr)-carPerf(a,tr)), r=L.indexOf(t)+1, mx=Math.max(...Object.values(W)); return `<div><span>${trackSVG(tr.id,30,'#cfd3e0')}<b>${tr.country}</b></span>${ATP.map(a=>`<span title="${ATT[a].n} ${Math.round(W[a]*100)} %"><i style="--v:${W[a]/mx};--c:${ATT[a].c}"></i></span>`).join('')}<span><b style="color:${rankCol(r,L.length)}">${r}:a</b></span></div>`; }).join('')}</div></section>`;
}

// ---------------------------------------------------------------- DESIGNGUIDEN
function dsgOpen(k){ const g=S.gar; if(g.proj.length>=maxProj()) return toast('Alla projektplatser är upptagna.'); const free=CPK.filter(x=>!g.proj.some(p=>p.k===x)); k=k&&free.includes(k)?k:free.map(x=>({x,v:Math.max(...CP[x].fo.map((f,i)=>designCalc(x,1,i,'norm').ov))})).sort((a,b)=>b.v-a.v)[0].x; DSG={k,sz:1,fo:0,ap:'norm'}; dsgBest(); dsgDraw(); }
function dsgBest(){ let b=0,bv=-9; CP[DSG.k].fo.forEach((f,i)=>{ const v=designCalc(DSG.k,DSG.sz,i,DSG.ap).ov; if(v>bv){ bv=v; b=i; } }); DSG.fo=b; }
function dsgSet(o){ Object.assign(DSG,o); if(o.k) dsgBest(); dsgDraw(); }
function dsgClose(){ DSG=null; document.getElementById('dsg')?.remove(); }
function dsgCurve(c){
  const W=460,H=150, mu=c.sec, sd=Math.max(.004,c.secSd*.95), lo=Math.min(-.05,mu-3.2*sd), hi=Math.max(.12,mu+3.2*sd), X=v=>(v-lo)/(hi-lo)*W, f=v=>Math.exp(-.5*((v-mu)/sd)**2); let d='',dn=''; for(let i=0;i<=90;i++){ const v=lo+(hi-lo)*i/90,y=H-26-f(v)*(H-46); d+=(i?'L':'M')+X(v).toFixed(1)+' '+y.toFixed(1); if(v<=0) dn+=(dn?'L':'M')+X(v).toFixed(1)+' '+y.toFixed(1); }
  const base=H-26, ticks=[]; const st=(hi-lo)>.35?.1:.05; for(let v=Math.ceil(lo/st)*st;v<=hi;v+=st) if(X(v)>16&&X(v)<W-16) ticks.push(v);
  return `<svg viewBox="0 0 ${W} ${H}" class="dsg-cv"><defs><linearGradient id="dg" x1="0" x2="0" y1="0" y2="1"><stop offset="0" stop-color="#1fd67a" stop-opacity=".55"/><stop offset="1" stop-color="#1fd67a" stop-opacity=".04"/></linearGradient></defs>${ticks.map(v=>`<line x1="${X(v)}" x2="${X(v)}" y1="12" y2="${base}" stroke="rgba(255,255,255,.06)"/><text x="${X(v)}" y="${H-8}" text-anchor="middle">${Math.abs(v)<.001?'0':(v>0?'−':'+')+komma(v,2)}</text>`).join('')}
    <path d="${d}L${W} ${base}L0 ${base}Z" fill="url(#dg)"/>${dn?`<path d="${dn}L${X(0)} ${base}L0 ${base}Z" fill="rgba(255,75,62,.55)"/>`:''}<path d="${d}" fill="none" stroke="#5cf096" stroke-width="2.5"/><line x1="${X(0)}" x2="${X(0)}" y1="12" y2="${base}" stroke="#fff" stroke-opacity=".5" stroke-dasharray="3 3"/><line x1="${X(mu)}" x2="${X(mu)}" y1="16" y2="${base}" stroke="#fff" stroke-width="2"/></svg>`;
}
const erf_ = x => { const t=1/(1+.3275911*Math.abs(x)), y=1-(((((1.061405429*t-1.453152027)*t)+1.421413741)*t-.284496736)*t+.254829592)*t*Math.exp(-x*x); return x>=0?y:-y; };
function dsgDraw(){
  if(!DSG) return; const {k,sz,fo,ap}=DSG, g=S.gar, c=designCalc(k,sz,fo,ap), risk=Math.round(100*.5*(1+erf_((0-c.sec)/(Math.max(.002,c.secSd*.95)*Math.SQRT2)))), tot=c.cost+c.unit*3;
  let el=document.getElementById('dsg'); if(!el){ el=document.createElement('div'); el.id='dsg'; el.className='uim dsg'; el.addEventListener('click',e=>{ if(e.target===el) dsgClose(); }); document.body.appendChild(el); }
  const top=el.querySelector('.dsg-l')?.scrollTop||0;
  el.innerHTML=`<div class="dsg-b" style="--tc:${myTeam().color}"><button class="gx-x" onclick="dsgClose()" aria-label="Stäng">✕</button><div class="dsg-l"><h3>Ny specifikation</h3>
     <div class="dsg-k">${CPK.map(x=>{ const R=garRank(x), b=g.proj.some(p=>p.k===x); return `<button class="${x===k?'on':''}" ${b?'disabled':''} onclick="dsgSet({k:'${x}'})"><i style="--c:${rankCol(R.r,R.n)}"></i>${CP[x].n}</button>`; }).join('')}</div>
     <h4>Vad ska delen bli bättre på?</h4><div class="dsg-f">${CP[k].fo.map((f,i)=>{ const q=designCalc(k,sz,i,ap); return `<button class="${i===fo?'on':''}" onclick="dsgSet({fo:${i}})"><b>${f.n}</b><em>${secTxt(q.sec)}</em>${Object.entries(q.mu).filter(([a])=>PW[a][k]).map(([a,v])=>`<span class="${v>=0?'pos':'neg'}">${ATT[a].n}<i>${'▲▼'[v>=0?0:1].repeat(Math.abs(v)>2.2?3:Math.abs(v)>1?2:1)}</i></span>`).join('')}</button>`; }).join('')}</div>
     <h4>Hur stort projekt?</h4><div class="dsg-s">${DSIZE.map((z,i)=>{ const q=designCalc(k,i,fo,ap); return `<button class="${i===sz?'on':''}" onclick="dsgSet({sz:${i}})"><b>${z.n}</b><span>${M(q.cost)}</span><small>${q.races} race</small></button>`; }).join('')}</div>
     <h4>Metod</h4><div class="dsg-a">${Object.entries(DAPP).map(([a,x])=>`<button class="${a===ap?'on':''}" ${a==='grey'&&!hasTech('a4')?'disabled title="Kräver forskningen Gråzonsavdelning"':''} onclick="dsgSet({ap:'${a}'})"><b>${x.n}</b><small>${a==='grey'&&!hasTech('a4')?'Låses upp under Forskning':x.d}</small></button>`).join('')}</div></div>
   <div class="dsg-r"><small>Vindtunnelns prognos</small><div class="dsg-n"><b>${secTxt(c.sec)}</b><span>per varv i snitt över alla banor</span></div>${dsgCurve(c)}<p class="gx-note">Tid per varv jämfört med dagens bästa del. ${risk<1?'Nästan ingen risk att delen blir sämre.':`${risk} % risk att den nya delen blir sämre.`}</p>
     <div class="dsg-m">${Object.entries(c.mu).filter(([a])=>PW[a][k]).map(([a,v])=>`<div><span>${ATT[a].n}</span><b class="${v>=0?'pos':'neg'}">${v>=0?'+':'−'}${komma(v,1)}</b><small>± ${komma(c.sd[a],1)}</small></div>`).join('')}</div>
     <div class="dsg-t"><span>Ritningen klar<b>${c.races>20?'Ingen arbetstid':`efter ${raceIn(c.races-1)}`}</b></span><span>Design<b>${M(c.cost)}</b></span><span>Tre enheter<b>${M(c.unit*3)}</b></span><span>Kassa efter<b class="${S.money-tot<0?'neg':''}">${M(S.money-tot)}</b></span></div>
     <button class="primary big wide" onclick="const d=DSG;dsgClose();startDesign(d.k,d.sz,d.fo,d.ap)">Starta projektet</button></div></div>`;
  const l=el.querySelector('.dsg-l'); if(l) l.scrollTop=top;
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape'){ if(DSG) dsgClose(); else if(GSEL&&TAB==='car'&&!document.getElementById('uim')) garSel(GSEL); } });

// ---------------------------------------------------------------- NÄSTA BIL
function garNext(){
  const t=myTeam(), g=S.gar, sel=g.nc.con||g.con, C=CONCEPTS[sel], same=sel===g.con, L=Object.values(S.teams).map(x=>({x,v:x.nc.w||0})).sort((a,b)=>b.v-a.v), mx=Math.max(1,L[0].v), r=L.findIndex(q=>q.x===t)+1, lock=S.round>=20;
  const regs=[]; for(let y=S.season;y<S.season+7;y++) regs.push([y,regFor(y)]); const nr=regFor(S.season+1), up=nextReg(S.season+1);
  return `<section class="gx-stage nx"><div id="g3-slot" data-shift=".165" data-fit="1.5"></div><div class="gx-title"><small>Säsongen ${S.season+1}</small><h1>${t.short} ${String(S.season+1).slice(2)}</h1><p>${lock?'Konceptet är låst.':'Välj koncept senast efter 20 race.'}</p></div>
     <aside class="gx-nx"><small>Koncept</small>${Object.entries(CONCEPTS).map(([k,c])=>`<button class="${k===sel?'on':''}" ${lock?'disabled':''} onclick="garCon('${k}')"><b>${c.n}${k===g.con?' <i>årets bil</i>':''}</b><span>${c.d}</span><em>${Object.entries(c.v).sort((a,b)=>b[1]-a[1]).map(([a,v])=>`<u class="${v>0?'pos':'neg'}">${v>0?'+':'−'} ${ATT[a].n.toLowerCase()}</u>`).join('')}</em></button>`).join('')}<p class="gx-note">${same?'Samma koncept som i år ger ett försprång i början.':'Ett byte kostar lite i början men ger ny utvecklingspotential.'}</p></aside></section>
   <div class="gx-row"><section class="card gx-c"><div class="gx-ch"><h2>Arbete på nästa bil</h2><small>Ni ligger ${r}:a av ${L.length}</small></div><div class="gx-race">${L.map((q,i)=>`<div class="${q.x===t?'me':''}" style="--c:${q.x.color}">${teamBadge(q.x,20)}<span>${q.x.name}</span><i><u style="width:${q.v/mx*100}%"></u></i></div>`).join('')}</div></section>
    <div class="gx-col">${garTime()}<section class="card gx-c"><div class="gx-ch"><h2>Motor nästa år</h2><small>Nu: ${t.pu}</small></div><div class="gx-pu">${Object.entries(S.eng).map(([n,e])=>{ const d=puDeal(n), on=(g.nc.sup||t.pu)===n, best=Math.max(...Object.values(S.eng).map(x=>x.top)); return `<button class="${on?'on':''}" ${!d.ok&&!on?'disabled':''} onclick="garPu('${n}')" title="${d.why||''}"><b>${n}</b><span>${best-e.top<.1?'Starkast':`${komma(ptsToSec((best-e.top)*.35*AVGW.top+(best-e.acc)*.25*AVGW.acc),2)} s efter bästa`}</span><small>${on?'Vald':d.ok?`Byte ${M(d.cost)}`:d.why}</small></button>`; }).join('')}</div></section></div></div>
   <section class="card gx-c mt"><div class="gx-ch"><h2>Regelverket</h2><small>${nr?`${nr.n} införs nästa säsong`:up?`Nästa stora ändring ${up.y}`:''}</small></div><div class="gx-reg">${regs.map(([y,x])=>`<div class="${y===S.season?'now':''} ${x?'rg':''}"><b>${y}</b>${x?`<span>${x.n}</span><p>${x.d}</p><small>Mest påverkat: ${x.reset.map(k=>k==='pu'?'kraftenhet':CP[k].n.toLowerCase()).join(', ')}</small>`:`<span>${y===S.season?'Nu':'Stabila regler'}</span>`}</div>`).join('')}</div><p class="gx-note">Vid en regeländring nollställs mycket av det gamla försprånget. Arbetet på nästa bil väger då tyngre än annars.</p></section>`;
}
function garCon(k){ S.gar.nc.con=k; save(); render(); }
function garPu(n){ const g=S.gar, t=myTeam(), cur=g.nc.sup||t.pu; if(n===cur) return; if(n===t.pu){ g.nc.sup=null; S.money+=g.nc.supC||0; g.nc.supC=0; save(); return render(); } const d=puDeal(n); if(!d.ok) return; if(S.money<d.cost) return toast('Inte tillräckligt med pengar.'); uiModal({sub:'MOTORAVTAL',title:`Byt till ${n} nästa år?`,html:`Avtalet kostar ${M(d.cost)} och gäller från säsongen ${S.season+1}. Motorernas inbördes styrka kan ändras över vintern.`,buttons:[{t:'Skriv avtal',cls:'primary',fn:()=>{ S.money-=d.cost-(g.nc.supC||0); g.nc.sup=n; g.nc.supC=d.cost; news(`🤝 ${t.name} byter till motorer från ${n} inför ${S.season+1}.`); save(); render(); }},{t:'Avbryt'}]}); }

// ---------------------------------------------------------------- FORSKNING
const TICO={aero:'wind',mech:'cog',pu:'zap',prod:'factory'};
function garTech(){
  const g=S.gar, tot=Object.keys(TECH).length; return `<section class="card gx-c gx-fp"><div><small>Forskningspoäng</small><b>${komma(g.fp,1)}</b></div><div><small>Per race</small><b>+${komma(fpRate(),1)}</b></div><div><small>Klart</small><b>${g.tech.length} av ${tot}</b></div><p>Poängen kommer från designcentret, CFD-klustret och tekniska chefen. Forskningen stannar i stallet mellan säsongerna.</p></section>
   <div class="gx-tree">${Object.entries(TECHL).map(([l,n])=>`<div class="gx-lane"><h3>${icon(TICO[l])}${n}</h3>${Object.entries(TECH).filter(([k,x])=>x.l===l).sort((a,b)=>a[1].t-b[1].t).map(([k,x])=>{ const has=hasTech(k), op=techOpen(k), can=op&&g.fp>=x.c; return `<button class="gx-t ${has?'has':op?(can?'can':'open'):'lock'}" ${has||!can?'disabled':''} onclick="buyTech('${k}')"><span class="gx-ti">${has?icon('check'):x.c}</span><b>${x.n}</b><p>${x.d}</p>${has?'<small>Klar</small>':!op?'<small>Kräver steget ovanför</small>':can?'<small class="go">Forska fram</small>':`<small>${Math.ceil((x.c-g.fp)/fpRate())} race kvar</small><i style="width:${clamp(g.fp/x.c*100,0,100)}%"></i>`}</button>`; }).join('')}</div>`).join('')}</div>`;
}

// ---------------------------------------------------------------- FÄLTET
function garField(){
  const T_=Object.values(S.teams).sort((a,b)=>carOverall(b)-carOverall(a)), n=T_.length, best=carOverall(T_[0]);
  const cell=(t,a)=>{ const R=attRank(a,t); return `<td style="--c:${rankCol(R.r,R.n)}"><span>${R.r}</span></td>`; };
  return `<section class="card gx-c"><div class="gx-ch"><h2>Styrkor och svagheter</h2><small>Placering i fältet per egenskap</small></div><div class="gx-mx"><table><thead><tr><th></th><th>Tid efter</th>${ATK.map(a=>`<th>${ATT[a].s}</th>`).join('')}<th>Koncept</th><th>Senaste paketet</th></tr></thead><tbody>${T_.map((t,i)=>`<tr class="${t.id===S.teamId?'me':''}" style="--tc:${t.color}"><th>${i+1}${teamBadge(t,22)}<span>${t.name}</span></th><td class="g">${sGap(ptsToSec(best-carOverall(t)))}</td>${ATK.map(a=>cell(t,a)).join('')}<td class="s">${CONCEPTS[t.con].n}</td><td class="s">${t.id===S.teamId?'':t.lastPack&&t.lastPack.s===S.season?`Race ${t.lastPack.r}: ${secTxt(t.lastPack.d)}`:'Inget ännu'}</td></tr>`).join('')}</tbody></table></div></section>
   <section class="card gx-c mt"><div class="gx-ch"><h2>Utvecklingsracet</h2><small>Tid efter den snabbaste bilen, race för race</small></div>${garChart()}</section>`;
}
function garChart(){
  const L=(S.devLog||[]).filter(e=>e.s===S.season); if(L.length<2) return '<p class="gx-note">Kurvorna växer fram efter det första racet.</p>';
  const W=1080,H=330,pl=46,pr=120,pb=26, ids=Object.keys(S.teams), gap=e=>{ const v=Object.values(e.v), b=Math.max(...v); return Object.fromEntries(ids.map(i=>[i,ptsToSec(b-(e.v[i]??b))])); }, G=L.map(gap), mx=Math.max(.3,...G.flatMap(g=>Object.values(g))), X=i=>pl+i/Math.max(1,L.length-1)*(W-pl-pr), Y=v=>12+v/mx*(H-12-pb);
  const end=ids.map(i=>({i,y:Y(G[G.length-1][i])})).sort((a,b)=>a.y-b.y); for(let k=1;k<end.length;k++) if(end[k].y<end[k-1].y+13) end[k].y=end[k-1].y+13;
  return `<svg viewBox="0 0 ${W} ${H}" class="gx-ch1">${[0,.25,.5,.75,1].map(f=>`<line x1="${pl}" x2="${W-pr}" y1="${Y(mx*f)}" y2="${Y(mx*f)}" stroke="rgba(255,255,255,.07)"/><text x="${pl-8}" y="${Y(mx*f)+4}" text-anchor="end">${f?'+'+komma(mx*f,1):'0'}</text>`).join('')}${L.map((e,i)=>i%3===0||i===L.length-1?`<text x="${X(i)}" y="${H-6}" text-anchor="middle">${e.r?'R'+e.r:'Start'}</text>`:'').join('')}
    ${ids.sort((a,b)=>(a===S.teamId?1:0)-(b===S.teamId?1:0)).map(i=>`<polyline points="${G.map((g,k)=>X(k).toFixed(1)+','+Y(g[i]).toFixed(1)).join(' ')}" fill="none" stroke="${T(i).color}" stroke-width="${i===S.teamId?4:1.8}" opacity="${i===S.teamId?1:.6}" stroke-linejoin="round"/>`).join('')}${end.map(e=>`<text x="${W-pr+8}" y="${e.y+4}" class="${e.i===S.teamId?'me':''}" style="fill:${T(e.i).color}">${T(e.i).name}</text>`).join('')}</svg>`;
}
