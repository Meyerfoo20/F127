// ================= F1 27 Manager – hela kvalet live i 3D =================
// Kvalmotorn (quali.js och quali4.js) bestämmer vad som händer: utkörning, flygande varv, sektorer, krascher och röd flagg.
// Här körs bilarna på den riktiga banan så att de följer den: ut ur boxen, utvarv, flygande varv, invarv och tillbaka.
// Kameror, bilar, rök och ljud delas med 3D-racet (L3 i live3d.js). Den som följs jagar en spökbil: snabbaste varvet hittills.

const KV={klar:false,laddar:null,id:null,kl:null,fok:null}, kvLap=()=>qLapMin()*60;
const kvPa=()=>typeof q5On==='function'&&q5On()&&!RACE&&!!document.querySelector('.h24q .h24-stage');
const kvVill=()=>kvPa()&&l3Med()&&l3Kan()&&flRedo();

// ---------------------------------------------------------------- vad gör varje bil just nu?
// k: ut (från boxen till linjen), fly, kyl (ett varv till), in, kras, gar. t0/t1 = när det började och ska vara klart (sekunder).
function kvLage(t){
  const L=QLIVE, st={}; if(!L) return st; const now=t/60, E=L.sim.events, nx={}, lap=kvLap();
  for(const e of E){ const id=e.id, m=L.mr&&L.mr[id];
    if(e.t>now){ if(id&&!nx[id]&&(['fly','in','lap','crash'].includes(e.type)||e.type==='out'&&!e.hem)) nx[id]=e; continue; }
    if(e.type==='red'){ for(const k in st) if(!(L.mr&&L.mr[k])&&['ut','fly','kyl'].includes(st[k].k)) st[k]={k:'in',t0:e.t*60,tyre:st[k].tyre,rod:1}; continue; }
    if(!id) continue; const o=st[id], ny=(k,x)=>st[id]={k,t0:e.t*60,tyre:e.tyre||(o&&o.tyre),fr:o&&o.k,...x};
    if(e.type==='out') ny(e.hem?'in':!m||!o||o.k==='gar'?'ut':'kyl'); else if(e.type==='fly'){ if(!o||!o.rod) ny('fly'); } else if(e.type==='lap'){ if(!o||!o.rod) ny('in',{e}); }
    else if(e.type==='in') ny('gar'); else if(e.type==='crash') ny('kras'); else if((e.type==='abort'||e.type==='late')&&o&&['ut','fly','kyl'].includes(o.k)) ny('in'); }
  for(const id in st){ const o=st[id], m=L.mr&&L.mr[id], n=nx[id]; if(m){ if(o.k==='gar'&&m.ph!=='gar'&&m.ph!=='tune') o.k='gar'; if(['ut','kyl','in'].includes(o.k)&&m.t1) o.t1=m.t1*60; o.sec=m.sec; if(m.snurr!=null&&m.snurr*60>=o.t0) o.snurr=m.snurr*60+lap*.12; if(m.vid!=null&&m.vid*60>=o.t0) o.vid=m.vid*60+lap*.12; }
    else if(n){ if(o.k!=='fly'){ if(n.type===(o.k==='in'?'in':'fly')) o.t1=n.t*60; } else if(n.type==='lap'){ o.sec=n.sec; if(n.mistake&&n.mistake.type==='off') o.vid=o.t0+lap*(n.mistake.sector+.45)/3; } } }
  return st;
}

// ---------------------------------------------------------------- bilarna
function kvBil(id,o){ const C=L3.C, r=seeded(hashStr(id+'kval')); r(); const b={id,rc:{id,wp:[[0,0]],tyre:kvDack(o.tyre)},rk:0,g:0,hero:D(id).team===S.teamId,S:new Float64Array(L3N),L:new Float64Array(L3N),ps:0,pl:0,v:0,o:0,vo:0,fas:0,rho:.8,r1:r(),r2:r(),lage:'kor',om:null}; b.s=t=>l3Las(b.S,t); b.l=t=>l3Las(b.L,t);
  let c=R3.cars[id]; if(!c){ c=R3.cars[id]=r3Car(id,R3.env,b.hero); c.g.userData.bil=1; } c.g.visible=true; c.fw.visible=true; c.sk=null; R3.scene.add(c.g); C.obj[id]=c; C.cars.push(b); L3.A=C.cars; l3DackFarg(b); return b; }
const kvDack=k=>(QTYRE[k]||{c:'S'}).c;
function kvBort(b){ const C=L3.C, c=C.obj[b.id]; C.cars=C.cars.filter(x=>x!==b); L3.A=C.cars; if(c) R3.scene.remove(c.g); delete C.obj[b.id]; if(L3.gpos) delete L3.gpos[b.id]; if(C.pos) delete C.pos[b.id]; }
function kvFyll(b){ b.S.fill(b.ps); b.L.fill(b.pl); for(let k=1;k<40;k++) b.S[(L3.n-k)&L3M]=b.ps-b.v*k*L3DT; }
const kvIn0=()=>(L3.T.pit[0]-L3.T.pl[0]-8)*L3.T.ds;
function kvBoxUt(b,t){ const T=L3.T, x=L3.box(b.id); const m=L3.C.cars.find(c=>c!==b&&c.lage==='depa'&&L3.box(c.id)===x&&Math.abs(l3Mod(c.ps-x,T.LEN))<16), g=m?20.2:16.6; b.ps=x; b.pl=T.pits*(T.Ws(x)+g); b.v=0; b.lage='depa'; b.pit3={L:0,fas:2,tu:t,ut:1,g}; b.fas=T.time(x); b.o=0; b.vo=0; kvFyll(b); }
function kvPlan(b,f1,t,t1,slut){ const f0=b.fas, Td=Math.max(4,t1-t), e=slut?Math.min(13,(f1-f0)*.3,Td*.4):0; b.plan={f0,f1,t0:t,t1:t+Td,e,r:(f1-f0-e)/Math.max(1,Td-e)}; b.fly=null; }
function kvOrder(b,o,t){ // ny order till bilen
  const T=L3.T, n=o.k+o.t0; if(o.k==='gar'){ b.ok=n; return; } if(b.ok===n){ if(o.k==='fly'){ if(o.vid!=null) b.vid=o.vid; if(o.snurr!=null) b.snurr=o.snurr; } if(b.k!=='fly'&&b.plan&&o.t1&&Math.abs(o.t1-(b.t1||0))>.5&&b.lage==='kor'){ b.t1=o.t1; kvMal(b,o,t); } return; } b.ok=n; b.k=o.k; b.t1=o.t1; b.vid=o.vid; b.snurr=o.snurr; if(o.k!=='gar'&&o.tyre&&b.rc.tyre!==kvDack(o.tyre)){ b.rc.tyre=kvDack(o.tyre); l3DackFarg(b); }
  if(o.k==='ut'){ kvBoxUt(b,t); return; } if(o.k==='kras'){ if(b.lage==='kor') l3Kras(b,t); return; }
  if(b.lage==='depa'){ if(o.k==='in'&&b.pit3.ut){ b.pit3.vand=1; } if(o.k!=='in'&&!b.pit3.ut) return; if(o.k==='fly'){ b.lage='kor'; b.pit3=null; b.o=b.pl-T.f(T.lin,b.ps); } else return; }
  kvMal(b,o,t);
}
function kvMal(b,o,t){ const T=L3.T, LEN=T.LEN; b.fas=T.time(b.ps);
  if(o.k==='fly'){ const v=Math.round(b.ps/LEN); b.fly={F0:v*T.lap,t0:o.t0}; b.plan=null; b.vid=o.vid; b.snurr=o.snurr; return; }
  if(o.k==='in'){ const x0=kvIn0(); let v=Math.ceil((b.ps-x0+40)/LEN); const s1=v*LEN+x0, lan=(L3.box(b.id)-x0)/21+3.5, est=(T.time(s1)-b.fas)*1.18; kvPlan(b,T.time(s1),t,o.t1?Math.max(t+est*.72,Math.min(o.t1-lan,t+est*1.6)):t+est,0); b.pv=v; return; }
  let v=Math.ceil(b.ps/LEN); if(v*LEN-b.ps<LEN*.18) v++; kvPlan(b,v*T.lap,t,o.t1||t+(v*T.lap-b.fas)*1.3,1);
}
function kvStall(){ // ställ alla bilar där kvalmotorn säger att de är just nu
  [...L3.C.cars].forEach(kvBort); const T=L3.T, t=L3.clk; L3.n=Math.round(t/L3DT); L3.sc=null; L3.hand=null; const C=L3.C; C.crash=C.skada=C.smak=C.rull=C.hit=null; C.start=0; L3.start=false; L3.nyss=1; L3.klipp=1; L3.sh=null; if(!QLIVE) return; const st=kvLage(t), X=qState();
  for(const id in st){ const o=st[id]; if(o.k==='gar'||o.k==='kras') continue; const q=qCarPos(id,X); if(!q) continue; if(o.k==='in'&&(q.pit||o.t1&&o.t1-t<26)) continue; const b=kvBil(id,o);
    if(o.k==='ut'){ kvBoxUt(b,o.t0); b.ok=o.k+o.t0; b.k='ut'; b.t1=o.t1; const u=t-o.t0-2; if(u<=0){ b.ok=null; kvOrder(b,o,t); continue; } const x1=T.pit[1]*T.ds, x=b.ps+u*21; if(x<x1){ b.ps=x; b.pl=l3Lane(b,x); b.v=21; kvFyll(b); continue; } const u1=(x1-b.ps)/21, f0=T.time(x1+30), k=clamp((u-u1)/Math.max(5,(o.t1||t+60)-o.t0-2-u1),0,.985); b.ps=T.dist(f0+(T.lap-f0)*k); }
    else if(o.k==='fly') b.ps=T.dist(T.lap+clamp((t-o.t0)/kvLap(),0,1.02)*T.lap); else b.ps=T.dist(Math.max(.02,q.f+1)*T.lap);
    b.lage='kor'; b.pit3=null; b.fas=T.time(b.ps); b.pl=T.f(T.lin,b.ps); b.v=T.f(T.v,b.ps)*(o.k==='fly'?1:.75); b.rho=o.k==='fly'?T.lap/kvLap():.75; kvFyll(b); b.ok=null; if(o.k==='ut'){ b.ok=o.k+o.t0; b.k='ut'; b.t1=o.t1; kvMal(b,o,t); } else kvOrder(b,o,t); }
}

function kvSteg(){
  const C=L3.C, T=L3.T, LEN=T.LEN, dt=L3DT, n=++L3.n, t=n*dt, A=C.cars, rl=T.lap/kvLap();
  for(const b of A){ b.xs=((b.ps%LEN)+LEN)%LEN; b.w=T.Ws(b.ps); b.lin=T.f(T.lin,b.ps); b.vf=1e9; b.und=0; }
  A.sort((a,b)=>b.xs-a.xs); const N=A.length;
  // långsamma bilar håller undan för dem på flygande varv och håller avstånd till varandra
  for(let i=0;i<N;i++){ const b=A[i]; if(b.lage==='kras') continue; for(let q=1;q<=Math.min(4,N-1);q++){ const f=A[(i-q+N)%N], ds=l3Mod(f.ps-b.ps,LEN); if(ds<=0||ds>170) break; const dl=Math.abs(f.pl-b.pl), snabb=b.fly&&b.lage==='kor';
      if(f.lage==='kras'){ if(Math.abs(f.pl)<f.w+2&&ds<90){ b.und=f.pl>b.lin?-1:1; b.undl=f.pl; if(!b.fly||ds<50) b.vf=Math.min(b.vf,Math.max(17,ds*.7)); } continue; }
      if(snabb&&!f.fly&&f.lage==='kor'){ f.vaj=t+1.2; if(ds<34&&dl<2.6){ b.und=f.pl>=b.pl?-1:1; b.undl=f.pl; } continue; } if(b.lage==='depa'!==(f.lage==='depa')) continue; if(f.lage==='depa'&&f.pit3.fas===1&&Math.abs(L3.box(f.id)-L3.box(b.id))>4) continue;
      if(dl<2.3&&ds<60) b.vf=Math.min(b.vf,Math.max(0,f.v+(ds-(b.lage==='depa'?8.5:9+b.v*.16))*1.3)); } }
  // två bilar får aldrig dela plats: den långsamma flyttar sig mest
  for(let i=0;i<N;i++) for(let q=1;q<=3&&q<N;q++){ const a=A[i], c=A[(i+q)%N], ds=l3Mod(a.ps-c.ps,LEN); if(ds>13) break; if(ds<-2||a.lage!=='kor'||c.lage!=='kor') continue; const dl=a.pl-c.pl, m=2.35-Math.abs(dl); if(m<=0) continue; let sg=dl>=0?1:-1; if(sg*a.pl>a.w-1.3&&Math.abs(dl)<.8) sg=-sg; const st=Math.min(m,ds<7?.075:.045), k=a.fly&&!c.fly?.25:c.fly&&!a.fly?.75:.5; a.o+=sg*st*k; a.pl+=sg*st*k; c.o-=sg*st*(1-k); c.pl-=sg*st*(1-k); if(a.fly===c.fly&&ds<6&&ds>2) c.v=Math.min(c.v,Math.max(0,a.v-1)); }
  for(const b of A){ if(b.lage==='kras'){ const P=b.path, p=P[clamp(Math.round((t-b.crash)*60),0,P.length-1)]; b.ps=p[5]; b.pl=p[6]; b.v=p[3]; if(t<b.crash+.5){ b.ps=b.k0[0]+b.k0[1]*(t-b.k0[3]); b.pl=b.k0[2]; } b.S[n&L3M]=b.ps; b.L[n&L3M]=b.pl; continue; }
    if(b.lage==='depa'){ kvDepa(b,t); b.S[n&L3M]=b.ps; b.L[n&L3M]=b.pl; continue; }
    const vp=T.f(T.v,b.ps), W=b.w-1.12; let F,mal; if(b.fly){ F=b.fly.F0+(t-b.fly.t0)*rl; mal=rl; } else { const p=b.plan; if(!p){ F=b.fas; mal=.7; } else if(t>p.t1-p.e){ F=p.f1-(p.t1-t); mal=1; } else { F=p.f0+p.r*(t-p.t0); mal=p.r; } if(t>(p?p.t1:0)+1&&b.k!=='in'){ F=b.fas+.2; mal=.98; } }
    b.rho+=(clamp(mal,.4,1.12)-b.rho)*dt/.5; const e=F-b.fas; b.fel=e; let vd=vp*clamp(b.rho+clamp(e*(b.fly?.55:.3),-.22,b.fly?.24:.14),.34,1.26);
    if(b.fly&&b.vid!=null&&t>b.vid-.2&&t<b.vid+16&&b.avv!==b.vid&&b.snurr==null){ // missar kurvan och fortsätter ut i avåkningszonen
      let hit=null; for(const x of avTab()) for(const u of [0,LEN]){ const k=T.cor[x.ki]; if(!k) continue; const bas=Math.floor(b.ps/LEN)*LEN+u, d=(k.b>k.i?k.b-T.N:k.b)*T.ds+bas-b.ps; if(d>-4&&d<900&&(!hit||d<hit.d)) hit={d,k,bas}; }
      if(!hit){ b.avv=b.vid; b.vb=t; } else if(hit.d<4){ b.avv=b.vid; const V=avVag(T,hit.k,4.5+b.r1*7,.12+b.r2*.2); if(V) avStart(b,V,hit.bas,{loss:1.2},t); else b.vb=t; } }
    if(b.av){ avLive(b,A,t); if(!b.fly) b.av=null; } if(b.avS&&!b.av&&Math.abs(b.pl)<b.w-.8) b.avS=0;
    // snurr: bilen tappar nästan all fart, misstag: den går brett
    let bred=0; if(b.fly&&b.snurr!=null&&t>b.snurr&&t<b.snurr+7){ const u=t-b.snurr; vd=Math.min(vd,u<2.6?Math.max(3,vp*(1-u*.42)):16+u*6); bred=r3sm(0,1.4,u)*(1-r3sm(3.6,6.6,u))*3.4; if(!b.snu){ b.snu=1; b.hit=t; b.wob=6.5; b.lock=[t,t+1.5]; } } else if(b.snu){ b.snu=0; b.hit=null; b.wob=0; b.lock=null; }
    if(b.fly&&b.vb!=null&&t>b.vb&&t<b.vb+3.2){ const u=t-b.vb; bred=Math.max(bred,r3sm(0,.8,u)*(1-r3sm(1.5,3,u))*1.9); vd*=.96; if(!b.lk){ b.lk=1; b.lock=[t,t+.7]; } } else if(b.lk&&t>b.vb+3.2){ b.lk=0; b.vb=null; b.lock=null; }
    vd=Math.max(0,Math.min(vd,b.vf)); b.v=b.av?avFart(b,vp):Math.max(0,b.v+clamp(vd-b.v,-56*dt,Math.min(15,880/Math.max(1,b.v))*dt)); b.ps+=b.v*dt; b.fas=T.time(b.ps);
    let L=b.lin; const sg=T.f(T.lin,b.ps+60)>0?1:-1; if(!b.fly){ L=b.lin*.55; const rak=1-r3sm(.0015,.005,Math.abs(T.f(T.ks,b.ps+b.v*.5))); if(b.vaj>t) L=-sg*W; else if((b.k==='ut'||b.k==='kyl')&&b.v>24&&rak>.1&&b.plan&&t<b.plan.t1-13) L+=Math.sin(t*2.1+b.r1*6)*1.7*rak; }
    else if(bred){ const ut=T.f(T.ks,b.ps)>0?-1:1; L=ut*(W+bred); } if(b.und) L=b.und>0?Math.max(L,b.undl+3.1):Math.min(L,b.undl-3.1);
    const G=W+bred; L=clamp(L,-G,G); const lin2=T.f(T.lin,b.ps), od=L-lin2, wn=b.fly?2.3:1.9, am=9*Math.min(1,b.v/14), acc=clamp((od-b.o)*wn*wn-2*wn*b.vo,-am,am), vm=Math.min(5,.17*b.v); b.vo=clamp(b.vo+acc*dt,-vm,vm); b.o+=b.vo*dt; b.pl=lin2+b.o; const Wx=b.w-.95+bred; if(b.k!=='in'&&!b.av&&!b.avS&&Math.abs(b.pl)>Wx+.6){ b.pl=clamp(b.pl,-Wx-.6,Wx+.6); b.o=b.pl-lin2; }
    if(b.av){ b.Ld=avSida(b,b.lin); omStyr(b,lin2,dt); } 
    if(b.k==='in'&&b.pv!=null&&b.ps>=b.pv*LEN+kvIn0()){ b.lage='depa'; b.pit3={L:b.pv,fas:0,o0:b.pl-lin2}; b.plan=null; b.hit=null; b.lock=null; }
    b.S[n&L3M]=b.ps; b.L[n&L3M]=b.pl; }
}
function kvDepa(b,t){ // depåfilen: ut ur boxen eller in till den
  const T=L3.T, P=b.pit3, bas=P.L*T.LEN, box=L3.box(b.id), x=b.ps-bas, x0=(T.pit[0]-2)*T.ds, x1=T.pit[1]*T.ds, xs=x1+(T.pl[1]+4)*T.ds, dt=L3DT, vp=T.f(T.v,b.ps); let vd, l; const lb=T.pits*(T.Ws(box)+13.2), lin=T.f(T.lin,b.ps), lp=l3Lane(b,x);
  if(P.ut){ if(!P.go&&t>P.tu+1.2&&!L3.C.cars.some(c=>{ if(c===b||c.lage!=='depa') return false; const d=l3Mod(c.ps-b.ps,T.LEN); return L3.box(c.id)===box?(d>-1&&d<15&&(c.pit3.go||c.pit3.tu<P.tu||c.pit3.tu===P.tu&&c.id<b.id)):c.v>1&&d>-24&&d<7&&(!c.pit3.ut||c.pit3.go); })) P.go=1; vd=!P.go?0:x<x1?Math.min(22.2,4+(x-box)*.9):vp*.8; l=r3mix(T.pits*(T.Ws(box)+P.g),lp,r3sm(1,19,x-box)); if(x>x1) l=r3mix(lp,T.pits*(T.Ws(b.ps)-1.3),r3sm(xs-20*T.ds,xs,x));
    if(x>xs){ b.lage='kor'; b.pit3=null; b.o=b.pl-lin; b.vo=0; b.rho=.7; b.fas=T.time(b.ps); const o={k:b.k==='gar'?'in':b.k,t0:t,t1:b.t1}; kvMal(b,o,t); if(P.vand) b.k='in'; } }
  else { const rem=box-x; vd=x<x0?Math.min(vp*.8,58,Math.sqrt(22.2*22.2+2*24*(x0-x))):22.2; vd=Math.min(vd,Math.sqrt(2*9*Math.max(0,rem))+.02); if(P.fas===0&&rem<.12){ P.fas=1; P.t=t; } if(P.fas===1) vd=0; const a=r3sm((T.pit[0]-T.pl[0]-8)*T.ds,(T.pit[0]-T.pl[0]+16)*T.ds,x); l=r3mix(lin+(P.o0||0),lp,a); l=r3mix(l,lb,r3sm(-19,-4,x-box)); }
  vd=Math.min(vd,Math.max(0,b.vf)); if(P.fas===1) b.v=0; else b.v=Math.max(0,b.v+clamp(vd-b.v,-38*dt,(b.v<26?9:Math.min(13,880/b.v))*dt)); b.ps+=b.v*dt; b.fas=T.time(b.ps); b.pl=l; b.o=l-lin; b.vo=0;
}

// ---------------------------------------------------------------- vem ska synas?
function kvFokus(){
  const nu=performance.now(), C=L3.C, A=C.cars, H=L3.hand; if(H&&nu<H.till){ const b=A.find(x=>x.id===H.id); if(b) return b; } L3.hand=null; if(!A.length) return null;
  const f=H24.follow&&A.find(x=>x.id===H24.follow&&x.lage!=='kras'); if(f) return f;
  const K=KV.fok, cur=K&&A.find(x=>x.id===K.id&&x.lage!=='kras'), rk=KV.rk||{}, p=b=>{ const min=D(b.id).team===S.teamId; let v=b.fly&&b.lage==='kor'?100+(min?70:0)+(KV.fr&&KV.fr[b.id]||0)*30:b.lage==='depa'?(b.pit3.ut?14:b.pit3.fas===1?-30:4):b.k==='ut'||b.k==='kyl'?22:8; if(!b.fly&&min) v+=30; return v+Math.max(0,12-(rk[b.id]||12))*1.6; };
  if(cur){ if(cur.fly&&cur.lage==='kor'){ if(D(cur.id).team===S.teamId) return cur; const m=A.find(x=>x.fly&&x.lage==='kor'&&D(x.id).team===S.teamId); if(!m) return cur; } else if(KV.kl&&KV.kl.id===cur.id&&nu<KV.kl.till) return cur; else if(nu<K.till&&!A.some(x=>x.fly&&x.lage==='kor')) return cur; }
  const b=A.filter(x=>x.lage!=='kras').sort((a,c)=>p(c)-p(a))[0]; if(!b) return null; if(!cur||b!==cur) L3.byt=1; KV.fok={id:b.id,till:nu+9000}; return b;
}
function kvTom(dtR){ // ingen bil ute: lugn helikopterbild över depån
  const T=L3.T, cam=R3.cam, V=THREE.Vector3; KV.vink=(KV.vink||0)+dtR*.05; const x=(T.pit[0]+T.pit[1])/2*T.ds, c=T.at(x,T.pits*8), y=c.y||0, i0=((Math.round(x/T.ds)%T.N)+T.N)%T.N, a=Math.atan2(-T.tx[i0]*T.pits,T.tz[i0]*T.pits)+Math.sin(KV.vink)*.95, P=new V(c.x+Math.cos(a)*150,y+(R3M[T.id].kvh||52),c.z+Math.sin(a)*150), tg=new V(c.x,y+2,c.z); if(T.ny) P.y=Math.max(P.y,T.H(P.x,P.z)+26);
  L3.kP=null; L3.klipp=1; L3.sh=null; L3.meta=null; cam.position.copy(P); cam.up.set(0,1,0); cam.lookAt(tg); cam.near=.4; l3Vy(cam,0); cam.fov=clamp(2*Math.atan(Math.tan(36*Math.PI/360)*L3.zoomK)*180/Math.PI,3,75); cam.aspect=R3.asp; cam.updateProjectionMatrix(); cam.updateMatrixWorld(); R3.tg=tg; R3.P=P.clone(); R3.fov=36; L3.skugga={x:c.x,y,z:c.z,r:4.2};
}
l3Kamera=(function(orig){ return function(dtR,X){ if(L3.kv&&!kvFokus()) return kvTom(dtR); return orig(dtR,X); }; })(l3Kamera);

// ---------------------------------------------------------------- tider under varvet och spökbilen
const kvDel=(sec,f)=>{ f=clamp(f,0,1)*3; let s=0; for(let k=0;k<3;k++){ if(sec[k]==null) return null; if(f<=k+1) return s+sec[k]*(f-k); s+=sec[k]; } return s; }, kvInv=(sec,e)=>{ let s=0; for(let k=0;k<3;k++){ if(e<=s+sec[k]||k===2) return (k+(e-s)/sec[k])/3; s+=sec[k]; } return 1; };
function kvRef(id){ // snabbaste godkända varvet hittills. Leder bilen själv jagar den sitt eget varv
  let r=null; const now=QLIVE.clock; QLIVE.sim.events.forEach(e=>{ if(e.type==='lap'&&e.t<=now-.0002&&(!r||e.total<r.total)) r=e; }); return r; }
function kvVarv(b,o){ if(!b||!o||o.k!=='fly') return null; const f=clamp((L3.clk-o.t0)/kvLap(),0,1), sec=o.sec||[], kd=Math.min(2,Math.floor(f*3)); let e=kvDel(sec,f); const ref=KV.ref; if(e==null) e=f*(ref?ref.total+.4:kvLap()); return {f,e,sec,kd,ref,d:ref?e-kvDel(ref.sec,f):null}; }
function kvSpok(b,v){ // genomskinlig bil där det snabbaste varvet hade varit
  let g=KV.sp; const vis=v&&v.ref&&v.f>.004&&v.f<.995&&tvSet().spok!==false&&b.lage==='kor'&&b.fly; if(!vis){ if(g) g.visible=false; return; }
  if(!g||KV.spEnv!==R3.env){ if(g) R3.scene.remove(g); const m=R3.cars[b.id]; g=KV.sp=new THREE.Group(); KV.spEnv=R3.env; const M=KV.spM=new THREE.MeshBasicMaterial({color:new THREE.Color(.04,.62,1.9),transparent:true,opacity:.4,fog:false,depthWrite:false}), M0=new THREE.MeshBasicMaterial({colorWrite:false}); M0.transparent=true; m.g.updateMatrixWorld(true); const inv=new THREE.Matrix4().copy(m.g.matrixWorld).invert(); m.g.traverse(q=>{ if(!q.isMesh||q===m.bl) return; [M0,M].forEach((mt,n)=>{ const c=new THREE.Mesh(q.geometry,mt); c.matrixAutoUpdate=false; c.matrix.multiplyMatrices(inv,q.matrixWorld); c.renderOrder=20+n; c.frustumCulled=false; g.add(c); }); }); g.rotation.order='YXZ'; }
  if(g.parent!==R3.scene) R3.scene.add(g); const T=L3.T, fg=kvInv(v.ref.sec,v.e), s=T.dist(b.fly.F0+clamp(fg,0,1.02)*T.lap), l=T.f(T.lin,s), p=T.at(s,l), q=T.at(s+2.5,T.f(T.lin,s+2.5)), yaw=Math.atan2(-(q.z-p.z),q.x-p.x), ds=Math.abs(s-l3Las(b.S,L3.clk)); g.position.set(p.x,0,p.z); g.rotation.set(0,yaw,0); r3Lyft(T,{g},p.x,p.z,yaw,s,l); KV.spM.opacity=.62*r3sm(1.5,6.5,ds); g.visible=KV.spM.opacity>.02&&ds<260; KV.spds=s-l3Las(b.S,L3.clk);
}

// ---------------------------------------------------------------- grafiken
function kvHud(nu){
  const el=L3.el, C=L3.C, b=L3.meta&&C.cars.find(x=>x.id===L3.meta.id), k=el.querySelector('.l3-kort'), m=el.querySelector('.l3-fart'), X=KV.X; if(!b||!X){ k.style.display='none'; m.style.display='none'; [...el.querySelector('.l3-namn').children].forEach(s=>{ s._v=0; s.style.display='none'; }); return; } k.style.display=''; m.style.display='';
  l3Namn(b,x=>KV.rk[x.id]||'–'); const o=KV.st[b.id], v=KV.v, d=D(b.id), kl=KV.kl&&KV.kl.id===b.id&&nu<KV.kl.till?KV.kl:null, ty=b.rc.tyre, pos=KV.rk[b.id];
  if(nu-(KV.hT||0)<70) return; KV.hT=nu;
  const ruta=(sec,n,f)=>[0,1,2].map(i=>{ const c=sec[i]; if(c==null||i>=n) return `<span class="${i===f?'nu':''}">S${i+1}</span>`; return `<span class="${secClass(c,b.id,i,X)}">${c.toFixed(3)}</span>`; }).join('');
  let tid='', rad='', kod=''; if(kl){ tid=`<b class="kv-t">${fmt(kl.e.total)}</b><i class="kv-d ${kl.p===1?'g':''}">${kl.gap}</i>`; rad=ruta(kl.e.sec,3,-1); }
  else if(v&&o&&o.k==='fly'){ const s=v.e, mm=Math.floor(s/60); const D0=v.ref&&v.kd>0?kvDel(v.ref.sec,v.kd/3):null, dl=D0!=null?kvDel(v.sec,v.kd/3)-D0:null; tid=`<b class="kv-t">${mm}:${(s-mm*60).toFixed(1).padStart(4,'0')}</b>${b.snu?'<i class="kv-d r">Snurrar</i>':dl!=null?`<i class="kv-d ${dl<0?'g':'r'}">${dl<0?'−':'+'}${Math.abs(dl).toFixed(3)}</i>`:''}`; rad=ruta(v.sec,v.kd,v.kd); if(v.ref) kod=`<small class="kv-m">Jagar ${v.ref.id===b.id?'sitt eget varv':code3(D(v.ref.id))} ${fmt(v.ref.total)}</small>`; }
  else { const tx=b.lage==='kras'?R3KRAS[b.kras]||'Krasch':b.lage==='depa'?(b.pit3.ut?'Lämnar boxen':b.pit3.fas===1?'I boxen':'Kör in i depån'):{ut:'Utvarv',kyl:'Kyler däcken',in:'Invarv'}[b.k]||''; const kv=o&&o.t1&&(b.k==='ut'||b.k==='kyl')?Math.max(0,o.t1-L3.clk):null; tid=`<em class="${b.lage==='kras'?'r':''}">${tx}${kv!=null?`, varvet börjar om ${Math.ceil(kv)} s`:''}</em>`; }
  const s=`<div class="l3-k kv-k" style="--tc:${teamColor(d.team)}"><b>${pos?'P'+pos:'–'}</b>${helmetSVG(d,46)}<div><strong>${surn(d.name)}</strong>${X.best[b.id]&&!(o&&o.k==='fly')?`<em>${fmt(X.best[b.id])}</em>`:''}</div><i class="tyre sm" style="--cc:${COMPOUNDS[ty].c}">${ty}</i></div><div class="kv-u">${tid}</div>${rad?`<div class="kv-s">${rad}</div>`:''}${kod}`; if(k._h!==s){ k._h=s; k.innerHTML=s; }
  const p=C.pos[b.id], kn={bana:'Bankamera',heli:'Helikopter',jakt:'Jaktbil',onb:'Ombord',flyg:'Översikt',box:'Depån',krash:''}[L3.meta.k], ms=`<b>${p?Math.round(p.sp*3.6):0}</b><small>km/h</small>${kn?`<span>${kn}</span>`:''}`; if(m._h!==ms){ m._h=ms; m.innerHTML=ms; }
}
function kvKnappar(){ const h=document.querySelector('.h24q'); let el=document.getElementById('l3rad'); if(!h||!kvPa()||!l3Kan()){ el&&el.remove(); return; } if(!el||!h.contains(el)){ el&&el.remove(); el=document.createElement('div'); el.id='l3rad'; h.appendChild(el); } const pa=l3Med(), s=`<div class="grp"><button class="${pa?'on':''}" onclick="l3Pa(true)">3D</button><button class="${pa?'':'on'}" onclick="l3Pa(false)">Karta</button></div>${L3.on&&QLIVE?`<div class="grp">${L3KAM.map(([k,n])=>`<button class="${L3.kam===k?'on':''}" onclick="l3Val('${k}')">${n}</button>`).join('')}</div><div class="grp"><button class="${tvSet().spok!==false?'on':''}" onclick="tvOpt('spok',${tvSet().spok===false});kvKnappar()" title="Genomskinlig bil som kör det snabbaste varvet">Spökbil</button><button onclick="l3Stor()" title="Tangent F">${h.classList.contains('l3stor')?'Visa paneler':'Stor bild'}</button></div>`:pa&&KV.laddar?'<small>Laddar 3D</small>':''}`; if(el._h!==s){ el._h=s; el.innerHTML=s; } }
function kvMina(){ // dina två bilar med det viktigaste: däck, kör ut, avbryt, boxa och trafikfrågor
  let el=document.getElementById('l3mina'); const h=document.querySelector('.h24q'); if(!h||!QLIVE||!h.classList.contains('l3stor')){ el&&el.remove(); return; } if(!el||!h.contains(el)){ el&&el.remove(); el=document.createElement('div'); el.id='l3mina'; el.className='kvm'; h.appendChild(el); el._p=q4Mine().map(id=>{ const q=document.createElement('div'); q.className='l3m'; q.innerHTML='<div class="l3box"></div><div class="l3bil"></div>'; el.appendChild(q); return {id,b:q.firstChild,c:q.lastChild}; }); }
  const X=KV.X||qState(), L=QLIVE; el._p.forEach(({id,b:rad,c:bil})=>{ const r=L.mr[id], d=D(id), p=X.best[id]?Object.values(X.best).filter(t=>t<X.best[id]).length+1:0, s=L.sim.session, fara=s<2&&(!p||p>QCUT[s]); if(!r) return; const kan=r.ph==='gar'&&L.clock+qUtT(r.outMode)<=L.sim.dur&&!q4Red(L.clock);
    const ko=fn=>`onclick="${fn};kvMina()"`; const bx=r.trf?`<em class="v">Trafik i S${r.trf.k+1}</em><button class="t" ${ko(`q4Traffic('${id}','through')`)}>Kör igenom</button><button class="t" ${ko(`q4Traffic('${id}','abort')`)}>Avbryt</button>`:r.ph==='gar'?qDackVal(id,r.next,`q4Set('${id}','next','#');kvMina()`)+`<button class="t kor" ${kan?'':'disabled'} ${ko(`qSendOut('${id}')`)}>Kör ut</button>`:r.ph==='fly'?`<em>${['Säker','Normal','Attack'][r.mode]}</em><button class="t" ${ko(`q4Set('${id}','mode',${(r.mode+1)%3})`)}>Byt läge</button><button class="t" ${ko(`q4Abandon('${id}')`)}>Avbryt</button><button class="t" ${ko(`qBox('${id}')`)}>Boxa</button>`:r.ph==='out'||r.ph==='cool'?`<em>Efter varvet</em><button class="t ${r.after==='again'?'on':''}" ${ko(`q4Set('${id}','after','${r.after==='again'?'box':'again'}')`)}>Ett varv till</button><button class="t" ${ko(`qBox('${id}')`)}>Boxa</button>`:`<em>${r.ph==='tune'?'Justerar bilen':'På väg in'}</em>`;
    if(rad._h!==bx){ rad._h=bx; rad.innerHTML=bx; } const tyr=r.ph==='gar'||r.ph==='tune'?r.next:r.tyre, c=kvDack(tyr), lage=r.ph==='gar'?(r.auto.length?`Ut om ${q5clk(r.auto[0].t-L.clock)}`:'I garaget'):{out:'Utvarv',cool:'Kyler däcken',fly:'Flygande varv',in:'Invarv',tune:'I garaget'}[r.ph];
    const hh=`<button onpointerdown="h24Follow('${id}')" title="Följ bilen" class="${H24.follow===id?'fo':''}" style="--tc:${teamColor(d.team)}"><b class="${fara?'fara':''}">${p?'P'+p:'–'}</b>${helmetSVG(d,40)}<span><strong>${surn(d.name)}</strong><small>${X.best[id]?fmt(X.best[id]):'Ingen tid'}  ${lage}</small></span><span class="d"><i class="tyre sm" style="--cc:${COMPOUNDS[c].c}">${c}</i></span></button>`; if(bil._h!==hh){ bil._h=hh; bil.innerHTML=hh; } });
}
l3Knappar=(function(orig){ return function(){ return document.querySelector('.h24q')?(kvKnappar(),L3.on&&kvMina()):orig(); }; })(l3Knappar);
l3Mina=(function(orig){ return function(){ return document.querySelector('.h24q')?kvMina():orig(); }; })(l3Mina);

// ---------------------------------------------------------------- ladda, visa och loopen
async function kvLadda(){
  const id=track().id, W=S.weekend, steg=()=>new Promise(r=>setTimeout(r,12)); l3Bort(); L3.laddar=null; const T=r3Track(id); if(T.ny) r3Smal(T); if(!T.pl) T.pl=[26,26]; const C={T,type:'live',live:1,cars:[],shots:[],pos:{},obj:{},e:{type:'live',a:null,t:0},k:T.cor[0],sg:1,hw:T.hw,c:null};
  await g3Load(); await G26.ready; if(!g3Init()) throw new Error('ingen 3D'); if(!L3.lost){ L3.lost=1; G3.ren.domElement.addEventListener('webglcontextrestored',()=>{ R3.wkey=null; R3W.key=null; if(L3.R||L3.kv){ l3Bort(); L3.laddar=null; } }); } await steg(); if(S.weekend!==W||RACE) return false; r3Setup(C);
  const ks=TEAMS.filter(x=>x.id!=='eget'), G=T.gar||[T.pit[0]*T.ds+24,24]; L3.box=q=>{ const k=ks.findIndex(x=>x.id===D(q).team); return G[0]+(k<0?10.5:k)*G[1]-6; }; const rk='kval'+S.season+'_'+S.round; if(R3.rk!==rk){ Object.values(R3.cars).forEach(c=>{ R3.scene.remove(c.g); r3CarFree(c); }); R3.cars={}; R3.rk=rk; }
  let n=0; for(const d of Object.values(S.drivers)) if(d.team&&!W.quali.out.includes(d.id)&&!R3.cars[d.id]){ const o=R3.cars[d.id]=r3Car(d.id,R3.env,d.team===S.teamId); o.g.userData.bil=1; if(++n%2===0) await steg(); if(S.weekend!==W||RACE) return false; }
  Object.values(R3.cars).forEach(o=>R3.scene.remove(o.g)); if(R3.crew){ R3.scene.remove(R3.crew); R3.crew=null; } if(R3.flis) R3.flis.count=0;
  Object.assign(L3,{R:null,T,C,kor:T.cor.filter(c=>c.drop>=5).sort((a,b)=>a.i-b.i),clk:0,n:0,sh:null,meta:null,ord:[],A:C.cars,sc:null,crew:null,mal:0,takt:null,hand:null,gpos:{},start:false,kam:tvSet().l3kam||'tv',sista:1}); if(!L3.kor.length) L3.kor=T.cor.slice(); await steg(); L3.pl=l3Platser(T); L3.kv={id,W,klar:1}; KV.regn=Math.round(qVatt()*4); return true;
}
function kvStarta(){ if(KV.laddar) return KV.laddar; kvKnappar(); return KV.laddar=kvLadda().then(ok=>{ KV.laddar=null; if(QLIVE) QLIVE.vanta=false; return ok; }).catch(e=>{ KV.laddar=null; flLaddfel('3D-kval',e); l3Bort(); if(QLIVE) QLIVE.vanta=false; kvKnappar(); }); }
function kvVisa(){ const h=document.querySelector('.h24q .h24-stage'); if(!h) return; let el=L3.el; if(!el){ el=L3.el=document.createElement('div'); el.id='l3'; el.innerHTML='<div class="l3-namn"></div><div class="l3-kort"></div><div class="l3-fart"></div>'; el.addEventListener('click',l3Klick); } h.appendChild(el); el.insertBefore(G3.ren.domElement,el.firstChild); G3.ren.domElement.style.cursor='default'; r3Setup(L3.C); L3.clk=QLIVE?QLIVE.clock*60:0; kvStall(); L3.last=performance.now(); L3.on=true; L3.fn=0; L3.w=0; R3.W=0; KV.X=null; kvKnappar(); }
l3Gom=(function(orig){ return function(){ if(L3.kv&&L3.C) [...L3.C.cars].forEach(kvBort); if(KV.sp) KV.sp.visible=false; return orig(); }; })(l3Gom);
l3Bort=(function(orig){ return function(){ orig(); L3.kv=null; if(KV.sp){ R3.scene&&R3.scene.remove(KV.sp); KV.sp=null; } }; })(l3Bort);
function kvTick(now){
  const el=L3.el, h=document.querySelector('.h24q .h24-stage'), sida=document.querySelector('.h24q'); if(!h) return; if(el.parentNode!==h||G3.ren.domElement.parentNode!==el){ h.appendChild(el); el.insertBefore(G3.ren.domElement,el.firstChild); L3.nyss=1; L3.klipp=1; R3.W=0; L3.yT=0; } const live=!!QLIVE; if(!sida.classList.contains('l3pa')) sida.classList.add('l3pa'); if(sida.classList.contains('l3stor')!==(live&&tvSet().l3stor!==false)){ sida.classList.toggle('l3stor',live&&tvSet().l3stor!==false); L3.yT=0; kvKnappar(); }
  const dtR=Math.min(.12,Math.max(.001,(now-L3.last)/1000)); L3.last=now; let X=0; if(live){ if(KV.live!==QLIVE){ KV.live=QLIVE; KV.kl=null; KV.fok=null; KV.sett=0; L3.clk=QLIVE.clock*60; kvStall(); } X=QLIVE.paused||QLIVE.vanta?0:QLIVE.speed; const rc=QLIVE.clock*60; if(X){ L3.clk+=dtR*X; const e=rc-L3.clk+.05*X; if(Math.abs(e)>2.5+X*1.2){ L3.clk=rc; kvStall(); } else L3.clk+=e*(1-Math.exp(-dtR*2)); } } else if(KV.live){ KV.live=null; [...L3.C.cars].forEach(kvBort); L3.ord=[]; KV.X=null; }
  L3.X=X;
  if(live){ // order till bilarna, sedan körningen
    const st=KV.st=kvLage(L3.clk+.02), C=L3.C; for(const id in st){ const o=st[id]; let b=C.cars.find(x=>x.id===id); if(b&&o.k==='ut'&&b.ok!==o.k+o.t0&&b.lage!=='depa'){ kvBort(b); b=null; } if(!b){ if(o.k!=='ut'||L3.clk-o.t0>30) continue; b=kvBil(id,o); } kvOrder(b,o,L3.clk); if(o.vid!=null) b.vid=o.vid; if(o.snurr!=null) b.snurr=o.snurr; }
    let n=0; const till=Math.round((L3.clk+L3FRAM)/L3DT); while(L3.n<till&&n++<2400) kvSteg(); L3.ord=C.cars.filter(b=>b.lage!=='kras').sort((a,b)=>b.xs-a.xs);
    for(const b of [...C.cars]){ const p=b.pit3, syns=L3.meta&&L3.meta.id===b.id; if(b.lage==='depa'&&p&&p.fas===1&&L3.clk>p.t+(syns?9:4)&&(!st[b.id]||st[b.id].k==='gar'||st[b.id].k==='in')) kvBort(b); if(b.lage==='kras'&&L3.clk>b.crash+26&&(!syns||L3.clk>b.crash+70)) kvBort(b); }
    if(now-(KV.xT||0)>140||!KV.X){ KV.xT=now; const Q=KV.X=qState(), O=Object.entries(Q.best).sort((a,b)=>a[1]-b[1]); KV.rk={}; O.forEach(([id],i)=>KV.rk[id]=i+1); KV.fr={}; C.cars.forEach(b=>{ const o=st[b.id]; if(o&&o.k==='fly') KV.fr[b.id]=(L3.clk-o.t0)/kvLap(); }); const E=QLIVE.sim.events.filter(e=>e.type==='lap'&&e.t<=QLIVE.clock); const s=E[E.length-1]; if(s&&KV.sett!==s){ KV.sett=s; const f=L3.meta&&L3.meta.id===s.id, best=Q.best[s.id], p=KV.rk[s.id]; if(f){ const a=O.find(x=>x[0]!==s.id); KV.kl={id:s.id,e:s,p,till:now+5200,gap:s.total>best+1e-6?'Ingen förbättring':p===1?(a?`P1  −${(a[1]-s.total).toFixed(3)}`:'P1'):`P${p}  +${(s.total-O[0][1]).toFixed(3)}`}; } } } }
  const W=el.clientWidth,H=el.clientHeight; if(!W||!H) return; if(L3.w!==W||L3.h!==H||now-(L3.yT||0)>600){ L3.yT=now; L3.w=W; L3.h=H; L3.yta=kvYta(W,H); const rad=document.getElementById('l3rad'); if(rad) el.style.setProperty('--kt',Math.round(rad.offsetTop+rad.offsetHeight+8)+'px'); } r3Size(W,H);
  // spökbilen räknas på bilen i bild
  if(live){ const b=L3.meta&&L3.C.cars.find(x=>x.id===L3.meta.id), o=b&&KV.st[b.id]; if(o&&o.k==='fly'){ if(KV.refN!==b.ok){ KV.refN=b.ok; KV.ref=kvRef(b.id); } else if(L3.clk-o.t0<2) KV.ref=kvRef(b.id); } else if(!b||!o) KV.refN=null; KV.v=kvVarv(b,o); if(R3.cars&&b) kvSpok(b,KV.v); else if(KV.sp) KV.sp.visible=false; } else if(KV.sp) KV.sp.visible=false;
  l3Bild(dtR,X||1); kvHud(now); if(now-(L3.minaT||0)>250){ L3.minaT=now; kvMina(); kvKnappar(); } kvLjud(dtR,X);
  flTakt(dtR*1000);
}
function kvYta(W,H){ const h=document.querySelector('.h24q'); if(h&&h.classList.contains('l3stor')) return [W>1100?220:0,0,W,H-40]; try{ return h24Area(W,H); }catch(e){ return [0,0,W,H]; } }
function kvLjud(dt,X){ const c=TV.ctx; if(!c||!TV.master) return; const s=tvSet(), pa=s.on&&X&&X<1.6&&!document.hidden&&LJ.klar&&L3.meta; TV.master.gain.setTargetAtTime(pa?1:0,c.currentTime,.12); if(!pa) return; if(c.state==='suspended') c.resume(); L3.C.shots=[{sp:1,cam:{k:L3.meta.k==='onb'?'onb':'tv',id:L3.meta.id}}]; if(L3.ljSh!==L3.sh){ L3.ljSh=L3.sh; LJ.skott=null; } LJ.mot.gain.setTargetAtTime(s.eng*2.7,c.currentTime,.15); LJ.fx.gain.setTargetAtTime(1,c.currentTime,.15); const r=REPLAY; REPLAY={r3:{C:L3.C,i:0,t:L3.clk}}; try{ ljRepris(Math.min(dt,.05)); } finally{ REPLAY=r; } }
(function kvLoop(){ requestAnimationFrame(kvLoop); if(KV.hand) return; kvEn(performance.now()); })();
function kvEn(now){
  if(!kvVill()){ if(L3.kv&&L3.on){ l3Gom(); const c=TV.ctx; if(c&&TV.master&&!RACE) TV.master.gain.setTargetAtTime(0,c.currentTime,.1); } if(L3.kv&&(RACE||!S||L3.kv.W!==S.weekend)) l3Bort(); if(kvPa()&&now-(KV.kT||0)>500){ KV.kT=now; kvKnappar(); } return; }
  if(document.hidden) return; if(L3.kv&&(L3.kv.id!==track().id||L3.kv.W!==S.weekend)) l3Bort(); if(!L3.kv){ if(!KV.laddar) kvStarta(); return; }
  try{ if(!L3.on) kvVisa(); if(L3.on) kvTick(now); flOk(); }catch(e){ flMiss('3D-kval',e,l3Bort); }
}
// kartan ritas inte när 3D visas, men minikartan följer bilarna i bilden
qMapDraw=(function(orig){ return function(X){ if(!(L3.kv&&L3.on&&kvPa())) return orig(X); h24CamUI(); { const fc=H24.follow?code3(D(H24.follow)):''; document.querySelectorAll('#qlive .ql').forEach(r=>{ const b=r.querySelector('.qn b'); r.classList.toggle('fol',!!fc&&!!b&&b.textContent===fc); }); }
  const yel=[0,1,2].map(k=>!!(X&&QLIVE&&QLIVE.sim.events.some(e=>e.type==='yellow'&&e.sector===k&&QLIVE.clock>=e.t&&QLIVE.clock<e.t+0.5))), T=L3.T; h24Mini(document.getElementById('h24qmini'),L3.C.cars.map(b=>({f:b.ps/T.LEN,col:teamColor(D(b.id).team),mine:D(b.id).team===S.teamId||b.id===H24.follow,dim:!b.fly})),{sectors:yel.map((y,k)=>y?'#ffd400':['#e10600','#00b4ff','#ffd400'][k])}); }; })(qMapDraw);
// klockan väntar tills 3D-banan är laddad, och ljudet startas av klicket
qStart=(function(orig){ return function(){ if(tvSet().on){ const c=tvAudio(); c&&c.resume&&c.resume(); } const r=orig(); if(QLIVE&&kvVill()&&!L3.kv){ const q=QLIVE; q.vanta=true; q.vantaT=performance.now(); kvStarta(); } return r; }; })(qStart);
qTick=(function(orig){ return function(){ const L=QLIVE; if(L&&L.vanta&&!L.skip){ if(performance.now()-L.vantaT<30000) return; L.vanta=false; } return orig(); }; })(qTick);
startRace=(function(orig){ return function(){ if(L3.kv) l3Bort(); return orig.apply(this,arguments); }; })(startRace);

// ---------------------------------------------------------------- kartan i kvalet: alltid hela banan, precis som i loppet
const kvKarta=()=>kvPa()&&!L3.on;
qMapDraw=(function(orig){ return function(X){ const h=document.querySelector('.h24q'), k=kvKarta(); if(h&&h.classList.contains('karta')!==k) h.classList.toggle('karta',k); if(k){ if(H24.follow){ KV.minne=H24.follow; H24.follow=null; H24.fyaw=null; H24.fc=null; H24.fOff=0; h24CamUI(); } H24.zoom=1; } else if(KV.minne&&L3.on){ H24.follow=KV.minne; KV.minne=null; } return orig(X); }; })(qMapDraw);
h24Follow=(function(orig){ return function(id){ if(id&&kvKarta()) return; return orig(id); }; })(h24Follow);
document.addEventListener('pointerdown',e=>{ if(e.target.id==='qmap'&&kvKarta()) e.stopPropagation(); },true);
