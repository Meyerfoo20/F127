// ================= F1 27 Manager – omkörningarna live, och exakt samma sak i reprisen =================
// Racemotorn bestämmer att en omkörning lyckas och ungefär när. Här väljs hur den går till: en av typerna i repris3d.js läggs
// på den kurva där bilarna är, och de två bilarna styrs efter den. Allt som bilarna gör sparas sedan, så reprisen spelar upp
// samma körning från andra kameror. Racet utan 3D-bild (kartan, snabb simulering) har inget att spara: då byggs reprisen som förut.

const OM={P:[],B:[],fsk:[]};
const omNolla=()=>{ OM.P=[]; OM.B=[]; OM.i=0; OM.R=RACE; OM.n0=L3.n; (L3.A||[]).forEach(b=>{ b.sk=null; b.ut=0; }); };
function omKorset(d){ for(let i=d.length-1;i>0;i--) if(d[i][1]>0&&d[i-1][1]<=0) return d[i-1][0]+(d[i][0]-d[i-1][0])*(-d[i-1][1])/(d[i][1]-d[i-1][1]); return d[0][0]; }

// ---------------------------------------------------------------- välj kurva och typ
function omBas(e,k,bas){ // samma underlag som ett klipp, fast på ett visst varv av banan
  const T=L3.T, N=T.N, sg=k.sg, sB0=(k.b>k.i?k.b-N:k.b)*T.ds, sA0=k.i*T.ds, C={T,e,k,sg,fri:1,cars:[]}, hw=C.hw=r3Spar(C,T,k,sg,sB0,sA0), sA=sA0+bas, sB=sB0+bas, tB=T.time(sB), tA=T.time(sA), base=C.base=tB+(tA-tB)*.3; C.sA=sA; C.sB=sB; C.tA=tA-base; C.S0=t=>T.dist(base+t);
  const line=s=>T.f(T.lin,s)-C.c(s), ins=sg*(hw-1.45); return {C,q:{line,ta:Math.max(1,C.tA),tb:-(tA-tB)*.3,ins,out:ins-sg*2.75,sg,hw}}; }
function omPlan(a,b,e,t,gap){ // bästa typ för det här läget, eller null
  const T=L3.T, LEN=T.LEN, G=RACE.r3o=RACE.r3o||{}, id=e.a+e.b+e.t, mal=e.t-1.4; let best=null; const K=[]; for(const k of T.cor){ if(k.drop<5) continue; let s=k.i*T.ds; s+=Math.ceil((b.ps-40-s)/LEN)*LEN; if(s-b.ps<900) K.push([s-k.i*T.ds,k,s]); } K.sort((x,y)=>x[2]-y[2]);
  for(const [bas,k] of K.slice(0,4)){ const {C,q}=omBas(e,k,bas), nu=T.time(a.ps)-C.base; if(nu<-13||nu>.2) continue; const rh=clamp((a.rho+b.rho)/2,.75,1.2); r3OmkVal(C,q); const P=C.P; R3HIST.slice(0,9).forEach((x,i)=>{ P[x.typ]-=[2.8,2.3,1.9,1.5,1.2,.9,.7,.5,.3][i]; });
    for(const typ of C.passar){ if(typ==='slapp'&&!(e.hur&&e.hur.tb==='let')) continue; C.e={...e,typ}; const O=r3Omk(C,q); if(O.typ!==typ) continue; const tx=omKorset(O.d), kl=t+(tx-nu)/rh-mal; if(kl>5.5||kl<-3.2||nu>O.n[0]+.9) continue; const d0=r3Key(O.d,nu), fel=-gap-d0; if(fel>9||fel<-34) continue; const p=P[typ]-Math.abs(kl)*.3-Math.max(0,Math.abs(fel)-6)*.05-Math.max(0,nu-O.n[0]+.4)*.5; if(!best||p>best.p) best={p,typ,O,C,q,tx,nu}; } }
  if(best) G[id]=best.typ; return best; }
function omStart(e,a,b,B){ const O=B.O, sk={e,a,b,O,C:B.C,typ:B.typ,ref:O.ref?b:a,tr:O.ref?a:b,off:0,ts0:null,slut:O.n[3]+.9,t0:L3.n*L3DT,fel:0}; sk.ts=L3.T.time(sk.ref.ps)-B.C.base; sk.ts0=sk.ts; sk.off=l3Mod(a.ps-b.ps,L3.T.LEN)-r3Key(O.d,sk.ts); a.sk=b.sk=sk; a.om=b.om=null; a.vik=b.vik=0; a.ut=O.utA||0; b.ut=O.utB||0; OM.P.push(sk); return sk; }
function omSlut(sk){ sk.klar=1; [sk.a,sk.b].forEach(x=>{ if(x.sk===sk){ x.sk=null; if(!x.ut) return; x.utS=sk; } }); if(sk.slapp){ sk.a.vik=0; } OM.P=OM.P.filter(x=>x!==sk); }

// misslyckade försök: samma början, men anfallaren får ge sig
const OMFSK={in:'insida',ut:'utsida',vid:'dyk'};
function omForsok(a,b,F,t){
  const e={a:a.id,b:b.id,t:F.t1-3.5,hur:{}}, gap=l3Mod(b.ps-a.ps,L3.T.LEN), T=L3.T; let best=null; for(const k of T.cor){ if(k.drop<9) continue; let s=k.i*T.ds; s+=Math.ceil((b.ps-s)/T.LEN)*T.LEN; const bas=s-k.i*T.ds, {C,q}=omBas(e,k,bas), nu=T.time(a.ps)-C.base; if(nu<-7||nu>-2.2) continue; const kl=Math.abs(t-nu-(F.t1-4)); if(kl<4.5&&(!best||kl<best.kl)) best={kl,C,q,nu}; }
  if(!best) return false; const {C,q}=best, r=(hashStr(a.id+b.id+F.t0)%100)/100, v=F.vid?'vid':r<.5?'in':'ut', ta=q.ta; r3OmkVal(C,q); C.e={...e,typ:OMFSK[v]}; const O=r3Omk(C,q); if(O.typ!==OMFSK[v]) return false; const g=-Math.max(8.5,Math.min(16,gap));
  O.d=v==='vid'?[[-6,g-3],[-3,-11],[-1.7,-8.4],[-.7,-4.2],[0,-.8],[.5,1.4],[ta,.6],[ta+.7,-5.5],[ta+1.6,-13],[ta+3.2,-17],[ta+5,-18]]:v==='in'?[[-6,g-2],[-3,-9],[-1.6,-5.4],[-.7,-2.6],[0,-2.2],[ta*.6,-3.4],[ta,-6.4],[ta+1,-9],[ta+3,-11]]:[[-6,g-2],[-3,-9],[-1.7,-5],[-.5,-2.2],[ta*.55,-1.4],[ta,-2.2],[ta+.8,-5],[ta+1.7,-8.6],[ta+3.4,-11]]; O.n=[-3,-1,ta+1,v==='vid'?ta+2.4:ta+1.8]; const sk=omStart(e,a,b,{O,C,typ:'forsok'}); sk.forsok=1; return true; }

// ---------------------------------------------------------------- varje steg i körmodellen
function omTick(t,neutral){
  if(L3.kv||RACE!==L3.R) return; if(OM.R!==RACE||OM.stN!==L3.stN){ omNolla(); OM.stN=L3.stN; } const n=L3.n, A=L3.A, E=RACE.ev||[], T=L3.T, LEN=T.LEN, bil=id=>A.find(x=>x.id===id);
  // bokför omkörningarna som är på väg
  while(OM.i<E.length){ const e=E[OM.i++]; if(e.type==='pass'&&e.t>t-1&&e.a&&e.b) OM.B.push({e,neg:false,tc:null,ny:0,t:0}); }
  if(n%15===0){ const pa=!neutral&&!RACE.rod&&!L3.mal&&!(L3.start&&t-(L3.t0||0)<55); for(const B of OM.B){ if(B.sk||B.tc!=null||B.e.t>t+12||B.e.t<t-1.2||!pa||(B.nj||0)>t) continue; const a=bil(B.e.a), b=bil(B.e.b); if(!a||!b||a.sk||b.sk||a.av||b.av||a.lage!=='kor'||b.lage!=='kor'||a.depa>=Math.floor(a.ps/LEN)+1&&a.rc.pitNext) continue; const g=l3Mod(b.ps-a.ps,LEN); if(g<6.4||g>62) continue; if(A.some(c=>c!==a&&c!==b&&c.lage!=='kras'&&(x=>x>-1&&x<g+1)(l3Mod(c.ps-a.ps,LEN)))) continue; B.nj=t+.45; const p=omPlan(a,b,B.e,t,g); if(p){ B.sk=omStart(B.e,a,b,p); B.typ=p.typ; R3HIST.unshift({typ:p.typ,id:B.e.a+B.e.b+B.e.t,kam:[]}); R3HIST.length=Math.min(12,R3HIST.length); } }
    if(pa) for(const a of A){ const F=a.rc.fsk; if(!F||F.gj||a.sk||a.av||a.lage!=='kor'||t<F.t0-1.5||t>F.t1-2) continue; const b=bil(F.b); if(!b||b.sk||b.av||b.lage!=='kor'||OM.B.some(q=>q.tc==null&&(q.e.a===a.id&&q.e.b===b.id))) { F.gj=1; continue; } const g=l3Mod(b.ps-a.ps,LEN); if(g<6||g>30||A.some(c=>c!==a&&c!==b&&(x=>x>-1&&x<g+1)(l3Mod(c.ps-a.ps,LEN)))) continue; if(omForsok(a,b,F,t)) F.gj=1; } }
  for(const x of A) if(x.utS){ const W=x.w-.95; if(Math.abs(x.pl)<W-.05){ x.ut=0; x.utS=null; } }
  // de som pågår
  for(const sk of [...OM.P]){ const {a,b,O}=sk; if(a.lage!=='kor'||b.lage!=='kor'||neutral||RACE.rod||!A.includes(a)||!A.includes(b)){ omSlut(sk); continue; } sk.ts=T.time(sk.ref.ps)-sk.C.base; const nu=sk.nu=l3Mod(a.ps-b.ps,LEN), vill=r3Key(O.d,sk.ts)+sk.off*(1-r3sm(sk.ts0,Math.max(sk.ts0+1.5,O.n[1]-.3),sk.ts)); sk.vill=vill; sk.fel=vill-nu; sk.dv=(r3Key(O.d,sk.ts+.1)-r3Key(O.d,sk.ts-.1))/.2-sk.off*(r3sm(sk.ts0,Math.max(sk.ts0+1.5,O.n[1]-.3),sk.ts+.1)-r3sm(sk.ts0,Math.max(sk.ts0+1.5,O.n[1]-.3),sk.ts-.1))/.2;
    const las=(q,x)=>{ if(q&&sk.ts>=q[0]&&!sk['l'+x.id]){ sk['l'+x.id]=1; x.lock=[t,t+(q[1]-q[0])]; if(sk.B) (sk.B.lock=sk.B.lock||[]).push([x.id,...x.lock]); } }; las(O.lock,a); las(O.lockB,b);
    if(sk.ts>sk.slut||Math.abs(sk.fel)>34||t-sk.t0>40) omSlut(sk); }
  // när är de förbi varandra, och när kan körningen sparas?
  if(n%3===0) for(const B of [...OM.B]){ const a=bil(B.e.a), b=bil(B.e.b); if(B.sk) B.sk.B=B; if(!a||!b||a.lage==='kras'||b.lage==='kras'){ if(B.tc!=null&&t>B.tc+1.5) omSpara(B,t); else omBort(B); continue; } const d=l3Mod(a.ps-b.ps,LEN); if(Math.abs(d)<400){ if(d<-.3) B.neg=true; else if(d>.3&&B.neg){ B.neg=false; B.tc=t; B.ny++; } }
    if(B.tc!=null&&!B.neg&&(!B.sk||B.sk.klar)&&(t>B.tc+4.2&&d>5||t>B.tc+9)) omSpara(B,t); else if(B.tc==null&&t>B.e.t+16||B.tc!=null&&B.neg&&t>B.e.t+30) omBort(B); }
}
const omBort=B=>{ B.e.vant=0; OM.B=OM.B.filter(x=>x!==B); };
function omSida(b,L){ const sk=b.sk, f=b===sk.a?sk.O.a:sk.O.b, ts=sk.ts+.1*clamp(b.rho,.6,1.3), s=b.ps+b.v*.1, k=r3sm(sk.ts0,sk.ts0+1.1,sk.ts), s2=sk.C.c(s); let l=f(ts,s)+s2; const n=Math.min(Math.abs(sk.nu),sk.nu*(sk.nu+sk.dv*.5)<0?0:Math.abs(sk.nu+sk.dv*.5)); if(n<8.5){ // sida vid sida: alltid plats för båda
    const o=b===sk.a?sk.b:sk.a, fb=(o===sk.a?sk.O.a:sk.O.b), pd=f(ts+.5,s)-fb(ts+.5,s), sg=Math.sign(Math.abs(b.pl-o.pl)>1.3||Math.abs(pd)<.8?b.pl-o.pl:pd)||1, W=b.w-1.12+(b.ut||0), Wo=o.w-1.12+(o.ut||0), fr=2.6, lo=fb(ts,s)+s2, m=(fr-sg*(clamp(l,-W,W)-clamp(lo,-Wo,Wo)))*(1-r3sm(6.4,8.5,n)); if(m>0) l=clamp(l,-W,W)+sg*m*.5; if(sg*l>W) l=sg*W; if(sg*l<-Wo+fr) l=sg*(-Wo+fr); }
  return r3mix(L,l,k); }
function omStyr(b,l2,dt){ // följer sin linje på banan, även där idealinjen svänger tvärt in mot kurvan. Räknat från banans mitt i stället för idealinjen
  const dl=(l2-L3.T.f(L3.T.lin,b.ps-b.v*dt))/dt; b.o-=b.vo*dt; const p0=b.o+l2-dl*dt; if(b.tL==null){ b.tL=b.Ld; b.tv=dl; b.va=dl+b.vo; } b.tv+=(clamp((b.Ld-b.tL)/dt,b.av?-17:-10,b.av?17:10)-b.tv)*.2; b.tL=b.Ld; const wn=4.2, a=clamp((b.Ld-p0)*wn*wn+2*wn*(b.tv-b.va),b.av?-34:-19,b.av?34:19)*Math.min(1,b.v/14), vm=b.av?Math.min(17,.55*b.v):Math.min(9.5,.3*b.v); b.va=clamp(b.va+a*dt,-vm,vm); b.pl=p0+b.va*dt; b.o=b.pl-l2; b.vo=clamp(b.va-dl,-7,7); }
function omFart(b,vd,vp){ const sk=b.sk; if(b===sk.ref) return clamp(vd,b.rho*vp*.95,b.rho*vp*1.05); const m=b===sk.a?1:-1; let dv=sk.dv*clamp(sk.ref.rho,.6,1.25)+clamp(sk.fel*1.5,-9,9); const n=Math.abs(sk.nu), dl=Math.abs(sk.a.pl-sk.b.pl); if(n<8.2&&dl<2.3&&dv*sk.nu<0){ const w=(1-r3sm(6.6,8.2,n))*(1-r3sm(1.95,2.3,dl)); dv*=1-w; if(n<6.4&&n>4.4) dv+=Math.sign(sk.nu)*3*w; } let v=sk.ref.v+m*dv; /* nosen in bredvid först när det finns plats */ return clamp(v,Math.max(3,vp*.55),vp*1.34+2); }

// ---------------------------------------------------------------- spara körningen
const OMH=30;                                                                          // sparade lägen per sekund
function omSpara(B,t){
  const e=B.e, T=L3.T, LEN=T.LEN, A=L3.A, tc=B.tc, sk=B.sk, fore=sk?clamp(tc-(sk.t0-.4),5,20):7, st=(OM.n0||0)*L3DT+.2, t0=Math.max(tc-fore,st,(L3.n-L3M+4)*L3DT), t1=Math.min(t-.05,tc+7); omBort(B); if(tc-t0<2.6||t1-tc<1.4)return; const a=A.find(x=>x.id===e.a); if(!a) return; const n=Math.floor((t1-t0)*OMH)+1, s0=Math.round(a.s(t0)), bilar=[];
  for(const c of A){ if(c.lage==='kras'||c.lage==='dnf') continue; let nara=c.id===e.a||c.id===e.b, off=Math.round((s0-c.s(tc))/LEN)*LEN; if(!nara) for(let q=t0;q<=t1&&!nara;q+=1) nara=Math.abs(l3Mod(c.s(q)-a.s(q),LEN))<170; if(!nara) continue; const S=new Float32Array(n), L=new Float32Array(n); for(let i=0;i<n;i++){ S[i]=c.s(t0+i/OMH)+off-s0; L[i]=c.l(t0+i/OMH); } let hopp=0; for(let i=1;i<n;i++) if(Math.abs(S[i]-S[i-1])*OMH>130) hopp=1; if(hopp){ if(c.id===e.a||c.id===e.b){ return; } continue; } bilar.push({id:c.id,S,L,ty:l3Dack(c)}); }
  const x=bilar.find(c=>c.id===e.a), y=bilar.find(c=>c.id===e.b); if(!x||!y)return; let byten=0; for(let i=1;i<n;i++) if((x.S[i]-y.S[i]>0)!==(x.S[i-1]-y.S[i-1]>0)) byten++;
  e.rec={t0:t0-tc,n,s0,bilar,byten,lock:(B.lock||[]).map(q=>[q[0],q[1]-tc,q[2]-tc]),...omTyp(B,x,y,t0-tc,s0)}; (RACE.r3o=RACE.r3o||{})[e.a+e.b+e.t]=e.rec.typ; const M=(RACE.ev||[]).filter(q=>q.type==='pass'&&q.rec); if(M.length>140) M.sort((p,q)=>(p.score||0)-(q.score||0)).slice(0,20).forEach(q=>{ delete q.rec; });
}
function omTyp(B,x,y,t0,s0){ // vilken typ blev det, vilken kurva, och när är det som mest spännande?
  const T=L3.T, sk=B.sk, i0=Math.round(-t0*OMH), sX=x.S[i0]+s0; if(sk){ const O=sk.O, C=sk.C, fas=ts=>{ for(let i=0;i<x.S.length;i++) if(T.time((O.ref?y:x).S[i]+s0)-C.base+omVarv(sk,s0)>=ts) return t0+i/OMH; return t0+x.S.length/OMH; }; return {typ:sk.typ,k:T.cor.indexOf(C.k),p:O.p,n0:O.n.map(fas),tva:O.tva!=null?fas(O.tva):null}; }
  // omkörningar som inte gick att lägga upp: avgör av hur det faktiskt såg ut
  let K=null; for(const [i,k] of T.cor.entries()){ if(k.drop<4) continue; let d=((k.i*T.ds-sX+60)%T.LEN+T.LEN)%T.LEN; if(!K||d<K.d) K={d,i,k}; } const k=K?K.k:T.cor[0], bas=sX+K.d-60, tb=T.time(bas-((k.i-k.b+T.N)%T.N)*T.ds), tA=T.time(bas), tx=T.time(sX), m=Math.max(0,i0-6), sida=Math.sign(x.L[m]-y.L[m])||1; const typ=tx<tb-.35?'raka':tx<tA+.7?sida===k.sg?'insida':'utsida':'drag'; return {typ,k:K?K.i:0,p:sida,n0:[-3.2,-.8,.9,1.9],tva:null}; }
const omVarv=(sk,s0)=>{ const T=L3.T; return Math.round((sk.C.base-T.time(s0))/T.lap)*T.lap; };

// ---------------------------------------------------------------- reprisen: samma bilar på samma ställen, nya kameror
function omKlipp(e,korta){
  if(!e.rec&&L3.R===RACE){ const B=OM.B.find(q=>q.e===e||q.e.a===e.a&&q.e.b===e.b&&q.e.t===e.t); if(B&&B.tc!=null&&L3.n*L3DT>B.tc+1.5) try{ omSpara(B,L3.n*L3DT); if(B.e.rec) e.rec=B.e.rec; }catch(x){ console.warn('spara omkörning',x); } }
  const R=e.rec; if(!R) return null; const T=r3Track(track().id), k=T.cor[R.k]||T.cor[0], tS=R.t0+(R.n-1)/OMH, rd=seeded(hashStr(e.type+e.a+e.t)); rd(); rd(); const C={e,type:'pass',rec:1,T,cars:[],shots:[],hw:T.hw,k,sg:k.sg,typ:R.typ,egen:-99};
  const las=(A,t,lin)=>{ const x=(t-R.t0)*OMH, n=A.length; if(x<=0) return lin?A[0]+(A[1]-A[0])*x:A[0]; if(x>=n-1) return lin?A[n-1]+(A[n-1]-A[n-2])*(x-n+1):A[n-1]; const i=Math.floor(x); return g3Cat(A[Math.max(0,i-1)],A[i],A[i+1],A[Math.min(n-1,i+2)],x-i); };
  R.bilar.slice().sort((p,q)=>(q.id===e.a)-(p.id===e.a)||(q.id===e.b)-(p.id===e.b)).forEach((c,i)=>{ const q=R.lock.find(l=>l[0]===c.id); C.cars.push({id:c.id,s:t=>R.s0+las(c.S,t,1),l:t=>las(c.L,t,0),hero:c.id===e.a||c.id===e.b?1:0,tyre:c.ty,sida:c.id===e.a?R.p*9:c.id===e.b?-R.p*8:i*.1,lock:q?[q[1],q[2]]:null}); });
  C.S0=C.cars[0].s; const F0=R.t0+.35, F1=tS-.15; let [a,n0,n1,b]=R.n0; a=clamp(a,F0,-1.2); b=clamp(Math.max(b,1.4),1.2,F1); n0=clamp(Math.max(n0,-1.9),a+.3,.2); n1=clamp(Math.min(Math.max(n1,.6),n0+3.9),Math.max(.5,n0+.8),b); const extra=omExtra(e,R), O={typ:R.typ,p:R.p,n:[a,n0,n1,b],tva:R.tva!=null&&R.tva>a+.8&&R.tva<n0-.4?R.tva:null,namn:extra}; C.omk=O; if(!R3HIST.some(x=>x.id===e.a+e.b+e.t)) R3HIST.unshift({typ:R.typ,id:e.a+e.b+e.t,kam:[]});
  r3Regi(C,O,{S1:(cam,t0,t1,sp,f,txt)=>C.shots.push({cam,t0:Math.max(F0-.2,t0),t1:Math.min(tS-.05,t1),sp,f,txt}),A:e.a,B:e.b,lang:!korta,rd}); C.shots=C.shots.filter(s=>s.t1-s.t0>.35); if(!C.shots.length) C.shots.push({cam:{k:'heli',s:1},t0:F0,t1:Math.max(F0+1,F1),sp:1,f:[e.a,e.b],txt:R3OMK[R.typ]}); C.t0=Math.min(...C.shots.map(s=>s.t0)); C.t1=Math.max(...C.shots.map(s=>s.t1)); return C;
}
function omExtra(e,R){ // två bilar på en gång, tre i bredd, eller en plats som tas tillbaka
  const x=R.bilar.find(c=>c.id===e.a), y=R.bilar.find(c=>c.id===e.b), i0=Math.round(-R.t0*OMH), andra=R.bilar.filter(c=>c!==x&&c!==y); let bredd=0; for(let i=Math.max(0,i0-45);i<Math.min(R.n,i0+45);i++) if(Math.abs(x.S[i]-y.S[i])<4.5&&andra.some(c=>Math.abs(c.S[i]-x.S[i])<4.5&&Math.abs(c.L[i]-x.L[i])>1.7&&Math.abs(c.L[i]-y.L[i])>1.7)) bredd++;
  if(bredd>12) return 'Tre i bredd'; const v=c=>c.S[0]>x.S[0]&&c.S[Math.min(R.n-1,i0+120)]<x.S[Math.min(R.n-1,i0+120)]; if(andra.some(v)) return 'Två bilar i samma drag'; const E=(RACE&&RACE.ev||[]); if(E.some(q=>q.type==='pass'&&q.a===e.b&&q.b===e.a&&q.t<e.t&&e.t-q.t<track().base*1.15)) return 'Tar tillbaka platsen: '+R3OMK[R.typ].toLowerCase(); return null; }
// reprisknappen och kommentaren kommer när omkörningen har synts färdigt
const omVanta=e=>{ const B=OM.B.find(q=>q.e===e); return !!(B&&L3.clk<e.t+14&&(B.tc==null||L3.clk<B.tc+2.4)); };
r3Pose=(function(orig){ return function(C,t){ if(!C.rec) return orig(C,t); const T=C.T; return C.cars.map(c=>{ const s=c.s(t), l=c.l(t,s), p=T.at(s,l); return {c,s,l,x:p.x,z:p.z,tx:p.tx,tz:p.tz,i:p.i}; }); }; })(r3Pose);
l3Stall=(function(orig){ return function(){ const r=orig.apply(this,arguments); L3.stN=(L3.stN||0)+1; OM.n0=L3.n; return r; }; })(l3Stall);
