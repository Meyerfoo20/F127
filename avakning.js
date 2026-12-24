// ================= F1 27 Manager – förare som missar en kurva =================
// Racemotorn bestämmer vem, var och hur mycket tid det kostar. Här räknas vägen ut: bilen bromsar för sent, fortsätter rakt fram
// ut i avåkningszonen, vänder tillbaka och släpper förbi dem som kommer innan den kör in på banan igen. Samma väg används live,
// i kvalet och i reprisen. Bara kurvor där det finns plats utanför banan kan missas.

const AV={T:{},P:[],B:[],i:0};
const avSoft=(a,b,w=2.2)=>Math.min(a,b)-w*Math.log(1+Math.exp(-Math.abs(a-b)/w));
const avFritt=(T,s,i)=>{ let m=99; for(let d=-4;d<=4;d+=2){ const j=((Math.round((s+d)/T.ds)%T.N)+T.N)%T.N; m=Math.min(m,r3Fritt(T,i,j)); } return m-2.1; };
const avPit=(T,s,sd)=>{ if(!T.pu||sd!==T.pits) return false; const N=T.N; let i=((s/T.ds)%N+N)%N; if(i>N/2) i-=N; return T.pu(i)>0||T.pu(i+N)>0; };

// vägen ut och tillbaka: läge i sidled för varje halvmeter… längs banan. A = hur långt ut utanför kanten, q = hur mycket föraren ändå svänger
function avVag(T,k,A=11,q=.15){
  const sg=k.sg, sd=-sg, i=sd>0?1:0, LEN=T.LEN, sB=(k.b>k.i?k.b-T.N:k.b)*T.ds, sA=k.i*T.ds, H=1.5; let kM=0; for(let s=sB;s<=sA+12;s+=3) kM=Math.max(kM,T.f(T.ks,s)*sg); if(kM<.004) return null;
  let sT=sB; while(sT<sA&&T.f(T.ks,sT)*sg<kM*.22) sT+=1.5; sT=Math.max(sT-4,sB+6); const n=Math.ceil((sA-sB+290)/H), s0=sB-30, l=new Float32Array(n), lin=x=>-sg*T.f(T.lin,x), W=x=>T.Ws(x), iT=Math.round((sT-s0)/H);
  let p=T.at(sT,-sg*lin(sT)), r=T.at(sT+3,-sg*lin(sT+3)), dx=r.x-p.x, dz=r.z-p.z, dl=Math.hypot(dx,dz), X=p.x, Z=p.z, tx=p.tx, tz=p.tz, fri=true, topp=-1, iP=0; dx/=dl; dz/=dl; const R=new Float32Array(n).fill(1e3);
  R[iT]=lin(sT); for(let m=iT+1;m<n&&fri;m++){ const s=s0+m*H, c=T.at(s,0), e=T.at(s,1), v=Math.atan2(tx*c.tz-tz*c.tx,tx*c.tx+tz*c.tz)*q, co=Math.cos(v), si=Math.sin(v), nx=dx*co-dz*si, nz=dx*si+dz*co; dx=nx; dz=nz; tx=c.tx; tz=c.tz; const pr=dx*tx+dz*tz; if(pr<.3){ fri=false; break; } const u=((c.x-X)*tx+(c.z-Z)*tz)/pr; X+=dx*u; Z+=dz*u; R[m]=-sg*((X-c.x)*(e.x-c.x)+(Z-c.z)*(e.z-c.z)); if(R[m]>60){ fri=false; } }
  const cap=new Float32Array(n); for(let m=0;m<n;m++){ const s=s0+m*H; cap[m]=W(s)+Math.min(A,avPit(T,s,sd)?-1.3:avFritt(T,s,i)); } // längs räcket: hinner svänga undan
  for(let m=n-2;m>=0;m--) cap[m]=Math.min(cap[m],cap[m+1]+H*.24);
  const O=new Float32Array(n); for(let m=0;m<n;m++){ const s=s0+m*H; O[m]=m<iT?lin(s):avSoft(R[m],cap[m]); const u=O[m]-W(s); if(m>=iT&&u>topp+.15&&s<sA+90){ topp=u; iP=m; } }
  if(topp<3.6) return null; const sP=s0+iP*H+Math.min(16,4+k.v*.2), sE=sP+clamp(k.v*2.5,55,115); for(let m=iT;m<n;m++){ const s=s0+m*H, z=r3sm(sP,sE,s); O[m]=r3mix(O[m],lin(s),z); if(1-(-sg*O[m])*T.f(T.kap,s)<.42) return null; if(O[m]>cap[m]+.3&&O[m]>W(s)-1) return null; }
  for(let g=0;g<7;g++){ let a=O[iT-6]; for(let m=iT-5;m<n-1;m++){ const x=O[m]; O[m]=(a+2*x+O[m+1])/4; a=x; } } topp=-1; let iO=0,iI=0; for(let m=0;m<n;m++){ l[m]=-sg*O[m]; const u=O[m]-W(s0+m*H); if(u>topp){ topp=u; iP=m; } if(m>=iT&&u>-.6){ if(!iO) iO=m; iI=m; } }
  return {T,k,sd,s0,H,n,l,sB,sT,sP,sE:sE+10,sO:s0+iO*H,sI:s0+iI*H,sX:s0+iP*H,topp,cap}; }
const avLas=(V,s)=>{ const x=clamp((s-V.s0)/V.H,0,V.n-1.01), i=Math.floor(x); return V.l[i]+(V.l[i+1]-V.l[i])*(x-i); };
// farten: för fort in, tappar fart utanför asfalten, letar sig tillbaka. Lägsta farten räknas ut så att hela turen kostar rätt tid
function avKor(V,tap,rho=1){
  const T=V.T, sim=(m,B)=>{ let s=V.sB-6, v=T.f(T.v,s)*rho, t=0; const slut=V.sE+130, t0=T.time(s), dt=1/30; while(s<slut&&t<40){ v=avSteg(V,s,v,m,rho,dt); if(B) B.push([t,s]); s+=v*dt; t+=dt; } return t-(T.time(s)-t0)/rho; };
  V.o=1; for(let q=0;q<3&&sim(.34)<tap;q++) V.o-=.36; let a=.24,b=1.15; for(let i=0;i<14;i++){ const m=(a+b)/2; if(sim(m)>tap) a=m; else b=m; } return {m:(a+b)/2,sim}; }
function avMal(V,s,m,rho,sv=s){ const T=V.T, vp=T.f(T.v,sv)*rho; if(s<V.sT) return Math.max(vp,Math.min(T.f(T.v,V.sB)*rho,vp*(1+.26*V.o*r3sm(V.sB,V.sB+(V.sT-V.sB)*.6,s)))); const u=r3sm(V.sT,V.sO+4,s)*(1-r3sm(V.sI,V.sI+45,s)); return Math.max(5.5,vp*r3mix(r3mix(1+.2*V.o,1,r3sm(V.sT,V.sX,s)),m,u)); }
function avSteg(V,s,v,m,rho,dt,sv=s,tak=1e9){ const ute=s>V.sO&&s<V.sI, vd=Math.min(tak,avMal(V,s,m,rho,sv)); return Math.max(4,v+clamp(vd-v,-(tak<1e9&&tak<v?50:ute?22:44)*dt,(ute?7.5:Math.min(15,900/Math.max(1,v)))*dt)); }

// vilka kurvor på banan kan missas, och var på varvet ligger de?
function avTab(){
  const id=track().id; if(AV.T[id]) return AV.T[id]; const I=segInfo(), K=[0]; I.w.forEach(x=>K.push(K[K.length-1]+x)); let L=[];
  try{ if(typeof BD!=='undefined'&&BD[id]){ const T=r3Track(id), gata=T.M.gata||0; T.cor.forEach((k,ki)=>{ if(k.drop<5) return; const V=avVag(T,k); if(!V) return; const f=((T.time(V.sB)/T.lap)%1+1)%1, j=Math.max(0,K.findIndex((x,i)=>x<=f&&f<(K[i+1]??2))), slut=T.time(V.sE+60)/T.lap; if(j>21||V.sB<60||slut>.965) return; L.push({ki,j,x:clamp((f-K[j])/I.w[j],.02,.95),p:Math.min(26,k.drop)/20*(gata>.4?.6:1)*Math.min(1,V.topp/6),topp:V.topp}); }); AV.T[id]=L; return L; } }catch(e){ console.warn('avåkningar',e); }
  I.type.forEach((t,j)=>{ if(t!=='S'&&j>0&&j<22&&I.type[j-1]==='S') L.push({ki:-1,j,x:.35,p:t==='L'?1:.6,topp:8}); }); return AV.T[id]=L; }

// ---------------------------------------------------------------- racemotorn: vem missar, var, och vad kostar det?
// Slitna och kalla däck, regn, hård körning och en bil i backspegeln ökar risken. Lugna och skickliga förare gör det mer sällan.
function avLapp(c,idx,run){
  c.avl=null; const R=RACE, d=D(c.id), rain=S.weekend.weather.rain, dry=COMPOUNDS[c.tyre].dry; if(R.sc||R.vsc||R.rod||c.out) return; const bak=run[idx+1], press=bak&&bak.t-c.t<1.1;
  const p=.0072*(1+rain*2.2)*(dry&&rain>.2?1.9:!dry&&rain<.12?1.4:1)*[1.5,1,.5][c.mode]*(1+Math.max(0,c.wear-50)/50*1.1)*(1.6-(d.race*.6+(rain>.2?d.wet:d.race)*.4)/130)*((c.age||0)<=0&&R.lap>1?1.6:1)*(press?1.4:1)*(forstaV()?1.8:1)*(c.dmg?1.35:1)*(typeof foNerv==='function'?foNerv(d):1)*(AV.mul||1); if(Math.random()>p) return;
  const L=avTab().filter(x=>!(forstaV()&&x.j<4)&&!(R.lap>=R.laps&&x.j>19)); let sum=L.reduce((s,x)=>s+x.p,0); if(!sum||Math.random()>Math.min(1,sum/3)) return; let r=Math.random()*sum, k=L[0]; for(const x of L){ r-=x.p; if(r<=0){ k=x; break; } }
  const A=Math.min(k.topp,rnd(5.5,15)); c.avl={j:k.j,x:k.x,ki:k.ki,A,q:rnd(.05,.28),loss:rnd(1.1,2)+A*rnd(.03,.1)+rain*rnd(0,1)}; }
const avNu=(c,j)=>c.avS!=null&&RACE.lap*NSEG+j<=c.avS+1;              // av banan just nu: andra kör förbi utan kamp
function avLucka(c,run,t0,loss){ // tillbaka in på banan först när det finns en lucka i trafiken
  const g=run.filter(o=>o!==c&&!o.out&&!o.pitSeg).map(o=>t0.get(o)-t0.get(c)).filter(x=>x>-2&&x<12); let L=loss; let i=0; while(i<28&&g.some(x=>L-x>-.7&&L-x<.4)){ L+=.1; i++; } return i<28?L:loss; }
function avMotor(c,j,s,run,t0){ // tiden för segmentet; lägger också in inbromsningen på tidslinjen
  const R=RACE, nu=R.lap*NSEG+j, d=D(c.id), mine=d.team===S.teamId; let t=c.t+s; if(c.avK){ t+=c.avK; c.avK=0; }
  if(c.avR!=null&&nu>c.avS+2){ const n=c.rank-c.avR; c.avR=null; if(mine&&n>0) rlog(`${surn(d.name)} är tillbaka på banan på plats ${c.rank+1} efter avåkningen.`); }
  const a=c.avl; if(!a||a.j!==j) return t; c.avl=null; if(c.pitNext&&j>18||c.pitSeg||c.fate) return t; a.loss=avLucka(c,run,t0,a.loss); const tb=c.t+s*a.x, del=clamp((1-a.x)*s/4,.3,1); wpAdd(c,R.lap-1+(j+a.x)/NSEG,tb,0); t+=a.loss*del; c.avK=a.loss*(1-del); c.avS=nu; c.avR=c.rank||0; c.avN=(c.avN||0)+1; c.wear+=rnd(.8,2.6); c.stuck=0; c.tac=null;
  raceEvent('miss',{a:c.id,t:tb,ki:a.ki,A:a.A,q:a.q,loss:+a.loss.toFixed(2),pos:(c.rank||0)+1,mine}); const reg=S.weekend.weather.rain>.2;
  if(mine||(c.rank||0)<6||Math.random()<.35) rlog(`${d.name} missar bromspunkten och åker av banan${reg?' på den våta asfalten':c.wear>70?' på slitna däck':''}. Det kostar ${a.loss.toFixed(1).replace('.',',')} sekunder.`);
  if(mine&&!R.fastSim&&typeof rRadio==='function') rRadio(c.id,pick(reg?['Jag gick av! Det är spegelblankt här.','Inget grepp alls, jag åkte rakt fram. Bilen är hel.']:c.wear>65?['Jag låste hjulen och gick av. Däcken är slut.','Rakt fram i kurvan. Jag har inget grepp fram längre.']:['Förlåt, jag missade bromspunkten. Bilen känns hel.','Jag låste framhjulen och åkte rakt fram. Jag är på väg tillbaka.','Mitt fel. Jag bromsade för sent.']),{kind:'warn'});
  return t; }

// ---------------------------------------------------------------- live i 3D
const avNolla=()=>{ AV.P=[]; AV.B=[]; AV.i=0; AV.R=RACE; AV.stN=L3.stN; (L3.A||[]).forEach(b=>{ b.av=null; b.ute=null; }); };
function avStart(b,V,bas,o,t){ const rho=clamp(b.rho,.7,1.15), K=avKor(V,o.loss,rho); b.av={V,bas,m:K.m,rho,h:0,t0:t,e:o.e||null,tX:null}; b.lock=[t+.05,t+1.25]; b.om=null; const f=(L3.A||[]).find(x=>x!==b&&x.sk&&x.sk.forsok&&x.sk.b===b); if(f) omSlut(f.sk); b.tL=null; b.vik=0; b.ut=V.topp+2.5; (L3.A||[]).forEach(x=>{ if(x.om===b.id) x.om=null; }); return b.av; }
function avTick(t,neutral){
  if(L3.kv||RACE!==L3.R) return; if(AV.R!==RACE||AV.stN!==L3.stN) avNolla(); const A=L3.A, E=RACE.ev||[], T=L3.T, LEN=T.LEN; while(AV.i<E.length){ const e=E[AV.i++]; if(e.type==='miss'&&e.t>t-1.5) AV.P.push({e}); }
  for(const P of [...AV.P]){ const e=P.e, b=A.find(x=>x.id===e.a), slut=()=>{ AV.P=AV.P.filter(x=>x!==P); }; if(!b||t>e.t+14||RACE.rod||L3.mal){ slut(); continue; } if(t<e.t-3.5) continue; if(b.lage!=='kor'||neutral) continue;
    if(!P.V){ const k=T.cor[e.ki]; P.V=k&&(avVag(T,k,e.A,e.q)||avVag(T,k)); P.bas=(e.lap-1)*LEN; if(!P.V){ slut(); continue; } } let s=b.ps-P.bas;
    if(s>P.V.sT-12){ let hit=null; for(const x of avTab()) for(const v of [0,LEN]){ const k=T.cor[x.ki], sB=(k.b>k.i?k.b-T.N:k.b)*T.ds+P.bas+v-b.ps; if(sB>4&&sB<650&&(!hit||sB<hit.d)) hit={d:sB,k,bas:P.bas+v}; } const V=hit&&avVag(T,hit.k,e.A,e.q); if(!V){ slut(); continue; } P.V=V; P.bas=hit.bas; s=b.ps-P.bas; }
    if(b.sk){ if(b.sk.forsok&&s>P.V.sB-20) omSlut(b.sk); else continue; } if(s<P.V.sB-6) continue; avStart(b,P.V,P.bas,e.e?e:{...e,e},t); e.kx=T.cor.indexOf(P.V.k); slut(); AV.B.push({e,b,av:b.av,lock:b.lock.slice()});
    if((e.mine||e.pos<=10)&&TV.cam&&L3.X<2.5&&!L3.hand) L3.hand={id:b.id,till:performance.now()+7000}; }
  for(const b of A){ if(b.avS&&!b.av&&Math.abs(b.pl)<b.w-1){ b.ut=0; b.avS=0; } if(!b.av) continue; avLive(b,A,t); if(b.lage!=='kor'){ b.av=null; b.ut=0; } }
  for(const B of [...AV.B]){ const a=B.av; if(a.tX!=null&&t>a.tX+6.2||t>a.t0+22||B.b.lage!=='kor'){ AV.B=AV.B.filter(x=>x!==B); if(a.tX!=null) avSpara(B,t); } } }
function avLive(b,A,t){ // fasen i manövern: vänta vid kanten tills det är fritt
  const a=b.av, V=a.V, s=a.s=b.ps-a.bas-a.h, LEN=V.T.LEN, u=Math.abs(b.pl)-b.w; if(a.tX==null&&s>=V.sX) a.tX=t; if(u>.4&&(!b.ute||b.ute[1]<t)) b.ute=[t,1e9]; if(b.ute&&b.ute[1]>1e8&&u<.2) b.ute[1]=t;
  a.bv=0; if(s>V.sB+15&&s<V.sX+10&&u<1.5) for(const c of A){ if(c===b||c.lage!=='kor'||(c.pl-b.pl)*V.sd<.4||(c.pl-b.pl)*V.sd>3.6&&s>V.sT) continue; const d=l3Mod(c.ps-b.ps,LEN); if(Math.abs(d)<8.5){ a.bv=d>-1.5?-1:1; break; } }
  a.hall=false; if(s>V.sP&&u>1.2&&a.h<62&&Math.sign(b.pl)===V.sd){ const fri=avFritt(V.T,b.ps+b.v*.9,V.sd>0?1:0); if(fri>2.6&&A.some(c=>{ if(c===b||c.av||c.lage!=='kor') return false; const d=l3Mod(c.ps-b.ps,LEN); return d<9&&d>-clamp(9+(c.v-b.v)*1.7,9,48)&&Math.abs(c.pl)<c.w+1; })) a.hall=true; }
  if(a.hall){ if(!a.h){ a.uP=u; } a.h+=b.v*L3DT; } if(s>V.sE+4||s>V.sX+12&&!a.h&&u<.3&&Math.abs(avLas(V,s))-b.w>2){ b.av=null; b.avS=1; b.tL=null; if(b.ute&&b.ute[1]>1e8) b.ute[1]=t; } }
function avSida(b,L){ const a=b.av, V=a.V, T=V.T, f=b.v*.1, s=a.s+f; let l; if(!a.h) l=avLas(V,s); else { const z=r3sm(V.sP,V.sE-10,s), w=T.Ws(b.ps+f), u=Math.min(Math.max(a.uP,1.6),avFritt(T,b.ps+f+4,V.sd>0?1:0)); l=r3mix(V.sd*(w+u),T.f(T.lin,b.ps+f),z); } return l; }
function avFart(b,vp){ const a=b.av; const v=avSteg(a.V,a.s,b.v,a.m,a.rho,L3DT,b.ps,b.vf); return a.bv?Math.max(5,Math.min(b.vf,b.v+a.bv*(a.bv<0?16:5)*L3DT)):a.hall?Math.min(v,Math.max(16,b.v-3*L3DT)):v; }
omTick=(function(orig){ return function(t,neutral){ orig(t,neutral); avTick(t,neutral); }; })(omTick);
const avVanta=e=>{ if(AV.P.some(p=>p.e===e)) return L3.clk<e.t+15; const B=AV.B.find(q=>q.e===e); return !!(B&&L3.clk<e.t+24); };

// ---------------------------------------------------------------- spara och spela upp
function avSpara(B,t){
  const e=B.e, T=L3.T, LEN=T.LEN, b=B.b, tc=B.av.tX, st=(OM.n0||0)*L3DT+.2, t0=Math.max(tc-7,st,(L3.n-L3M+4)*L3DT), t1=Math.min(t-.05,tc+6.2); { let mx=-9; for(let q=tc-2;q<=t1;q+=.2){ const s=b.s(q); mx=Math.max(mx,Math.abs(b.l(q))-T.Ws(s)); } if(mx<1){ e._ut=null; e.score=0; e.tyst=1; return; } } if(tc-t0<2.2||t1-tc<2) return; const n=Math.floor((t1-t0)*OMH)+1, s0=Math.round(b.s(t0)), bilar=[];
  for(const c of L3.A){ if(c.lage==='kras'||c.lage==='dnf') continue; const off=Math.round((s0-c.s(tc))/LEN)*LEN; let nara=c===b; for(let q=t0;q<=t1&&!nara;q+=1) nara=Math.abs(l3Mod(c.s(q)-b.s(q),LEN))<230; if(!nara) continue; const S=new Float32Array(n), L=new Float32Array(n); for(let i=0;i<n;i++){ S[i]=c.s(t0+i/OMH)+off-s0; L[i]=c.l(t0+i/OMH); } let hopp=0; for(let i=1;i<n;i++) if(Math.abs(S[i]-S[i-1])*OMH>130) hopp=1; if(hopp){ if(c===b) return; continue; } bilar.push({id:c.id,S,L,ty:l3Dack(c)}); }
  e.rec={t0:t0-tc,n,s0,bilar,k:e.kx,lock:[[e.a,B.lock[0]-tc,B.lock[1]-tc]],av:1}; }
function avKlipp(e,korta){ // reprisen: den sparade körningen, eller samma väg uträknad när racet inte visades i 3D
  const T=r3Track(track().id), rd=seeded(hashStr(e.type+e.a+e.t)); rd(); rd(); let R=e.rec, k=T.cor[R?R.k:e.ki]; if(!k){ const L=avTab(); k=T.cor[L.length?L[0].ki:0]||T.cor[0]; } const C={e,type:'miss',rec:1,T,cars:[],shots:[],hw:T.hw,k,sg:k.sg}, A=e.a; let F0,F1;
  if(R){ F0=R.t0+.3; F1=R.t0+(R.n-1)/OMH-.15; const las=(X,t,lin)=>{ const x=(t-R.t0)*OMH, n=X.length; if(x<=0) return lin?X[0]+(X[1]-X[0])*x:X[0]; if(x>=n-1) return lin?X[n-1]+(X[n-1]-X[n-2])*(x-n+1):X[n-1]; const i=Math.floor(x); return g3Cat(X[Math.max(0,i-1)],X[i],X[i+1],X[Math.min(n-1,i+2)],x-i); };
    R.bilar.slice().sort((p,q)=>(q.id===A)-(p.id===A)).forEach((c,i)=>C.cars.push({id:c.id,s:t=>R.s0+las(c.S,t,1),l:t=>las(c.L,t,0),hero:c.id===A?1:0,tyre:c.ty,sida:i*.1,lock:c.id===A?[R.lock[0][1],R.lock[0][2]]:null})); }
  else { const V=avVag(T,k,e.A||11,e.q??.15)||avVag(T,k); if(!V) return null; const bas=V.sB<320?T.LEN:0, m=avKor(V,e.loss||2).m, dt=1/OMH, S=[], L=[]; let s=V.sB-260, v=T.f(T.v,s); while(s<V.sE+190&&S.length<900){ S.push(s+bas); L.push(s<V.s0+2?T.f(T.lin,s):s<V.sE-4?avLas(V,s):T.f(T.lin,s)); v=s<V.sB-6?T.f(T.v,s):avSteg(V,s,v,m,1,dt); s+=v*dt; } const iX=S.findIndex(x=>x-bas>=V.sX), iB=S.findIndex(x=>x-bas>=V.sB), t0=-iX*dt, n=S.length, tB=(iB-iX)*dt, las=(X,t)=>{ const x=clamp((t-t0)/dt,0,n-1.01), i=Math.floor(x); return g3Cat(X[Math.max(0,i-1)],X[i],X[i+1],X[Math.min(n-1,i+2)],x-i); }; F0=Math.max(t0+.2,-6); F1=t0+n*dt-.3;
    C.cars.push({id:A,s:t=>las(S,t),l:t=>las(L,t),hero:1,sida:0,lock:[tB+.05,tB+1.25]}); const F=T.time(V.sB+bas), lin=x=>T.f(T.lin,x); r3Falt(e,e.t,wpAt(RACE.cars.find(c=>c.id===A),e.t).p,-6,8).forEach((q,i)=>{ let g=Math.abs(q.g)<.5?Math.sign(q.g||1)*.5:q.g; const sf=h=>t=>T.dist(F+(t-tB)-h); for(let z=0;z<10;z++){ let ok=true; const f=sf(g); for(let t=F0;t<F1&&ok;t+=.1){ const x=f(t); if(C.cars.some(c=>Math.abs(c.s(t)-x)<7.5&&Math.abs(c.l(t)-lin(x))<2.3)) ok=false; } if(ok){ C.cars.push({id:q.id,s:sf(g),l:(t,x)=>lin(x??sf(g)(t)),sida:i*.1+3}); break; } g+=q.g>0?.35:-.35; } }); }
  const u0=(()=>{ const q=C.cars[0]; for(let t=F0;t<F1;t+=.05){ const s=q.s(t); if(Math.abs(q.l(t))>T.Ws(s)+.5) return t; } return -1; })(), u1=(()=>{ const q=C.cars[0]; for(let t=F1;t>0;t-=.05){ const s=q.s(t); if(Math.abs(q.l(t))>T.Ws(s)+.3) return t; } return 2; })(); C.cars[0].ute=[u0,u1]; C.S0=C.cars[0].s; C.t0=F0; C.t1=F1;
  const ix=t=>((Math.round(C.S0(t)/T.ds)%T.N)+T.N)%T.N, sd=-k.sg, f=[A], na=surn(D(A).name), a=clamp(u0-2.6,F0,u0-1), z=Math.min(F1,Math.max(u1+1.4,2.2)), S1=(cam,t0,t1,sp,txt)=>{ t0=Math.max(F0,t0); t1=Math.min(F1,t1); if(t1-t0>.35) C.shots.push({cam,t0,t1,sp,f,txt}); };
  const r=rd(), tv={k:'tv',c:ix(u0+.2),o:14+Math.round(rd()*10),s:-sd,h:5+rd()*4}; S1(r<.55?tv:{k:'heli',s:-sd},a,Math.min(z,u1+.5,3.2),1,'');
  if(!korta){ S1(rd()<.6?{k:'onb',id:A}:{k:'spar',v:'jakt'},u0-1.7,u0+1.1,.62,'Ombord hos '+na); if(C.shots.length>1&&C.shots[1].cam.k!=='onb') C.shots[1].txt='Jaktkamera'; } S1(r<.55?{k:'heli',s:-sd,low:rd()<.5?1:0}:tv,u0-.4,Math.min(z,u0+5.4),r<.55?.75:.65,'Ultrarapid'); if(!C.shots.length) C.shots.push({cam:{k:'heli',s:1},t0:F0,t1:F1,sp:1,f,txt:''}); C.t0=Math.min(...C.shots.map(s=>s.t0)); C.t1=Math.max(...C.shots.map(s=>s.t1)); return C; }
r3Clip=(function(orig){ return function(e,korta){ if(e.type==='miss'){ const K=avKlipp(e,korta); if(K) return K; } return orig(e,korta); }; })(r3Clip);
TVL.miss=e=>[`${nm(e.a)} missar kurvan och åker rakt ut i avåkningszonen!`,`Låsta hjul för ${nm(e.a)}! Han fortsätter rakt fram.`,`${nm(e.a)} är av banan, men får med sig bilen tillbaka.`,`Bromspunkten missad av ${nm(e.a)}. Det kostar ${e.loss.toFixed(1).replace('.',',')} sekunder.`];
