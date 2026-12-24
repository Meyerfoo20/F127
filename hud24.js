// ================= F1 27 Manager – HUD 24: race och kval i "manager-broadcast"-stil =================
// Lutad 3D-bana som fyller skärmen, tidtagningstorn till vänster, förarpaneler i underkant,
// minikarta + info uppe till höger. Bygger på samma id:n/klasser som övriga lager (strategi, radio, racefx m.fl.).

const H24 = { yaw:null, yawFor:'', tilt:0.98, drag:null, cache:null };

// ---------------------------------------------------------------- 3D-scen (delas av race och kval)
function h24Size(cv){
  const dpr=window.devicePixelRatio||1, W=cv.clientWidth||cv.parentElement.clientWidth, H=cv.clientHeight||cv.parentElement.clientHeight;
  if(cv.width!==Math.round(W*dpr)||cv.height!==Math.round(H*dpr)){ cv.width=Math.round(W*dpr); cv.height=Math.round(H*dpr); }
  const ctx=cv.getContext('2d'); ctx.setTransform(dpr,0,0,dpr,0,0); return {ctx,W,H};
}
function h24RawProj(x,y,yaw,tilt){
  const c=Math.cos(yaw), s=Math.sin(yaw); const x1=x*c-y*s, y1=x*s+y*c;
  const z=1.75-y1*Math.sin(tilt); const F=1/z; return [x1*F, y1*Math.cos(tilt)*F, F];
}
// bästa kameravinkel: banan så stor som möjligt i ytan
function h24AutoYaw(pts,W,H){
  let best=0, bs=-1;
  for(let k=0;k<36;k++){ const yaw=k/36*Math.PI*2; let a=1e9,b=-1e9,c=1e9,d=-1e9;
    pts.forEach(p=>{ const q=h24RawProj(p[0]-0.5,p[1]-0.5,yaw,H24.tilt); a=Math.min(a,q[0]); b=Math.max(b,q[0]); c=Math.min(c,q[1]); d=Math.max(d,q[1]); });
    const sc=Math.min(W/(b-a),H/(d-c)); if(sc>bs){ bs=sc; best=yaw; } }
  return best;
}
// kerbfärger per bana, kontrollerade mot luftbilder och bilder från banorna. Rött/vitt är vanligast; bara undantagen står här.
const KERB_COLORS = {
  default:  ['#b30d15','#ececec'],           // Shanghai, Suzuka, Bahrain, Montréal, Monaco, Barcelona, Spielberg, Budapest, Zandvoort, Monza, Baku, Singapore, Austin, Mexico City, Las Vegas, Abu Dhabi, Portimão
  australia:['#17803c','#dba400'],           // Albert Park: grönt/gult
  saudi:    ['#0c4a38','#ececec'],           // Jeddah: mörkgrönt/vitt
  miami:    ['#b8480c','#ececec'],           // Miami: orange/vitt
  britain:  ['#08090b','#ececec'],           // Silverstone: svart/vitt
  belgium:  ['#a81219','#db9f00'],           // Spa: rött/gult
  madrid:   ['#b30d15','#dba000','#ececec'], // Madring: rött/gult/vitt
  brazil:   ['#137233','#dba400'],           // Interlagos: grönt/gult
  sweden:   ['#0a4aa6','#e0a800'],           // Anderstorp: blått/gult
  malaysia: ['#027d79','#ececec'],           // Sepang: turkost/vitt
  france:   ['#980f2b','#ececec'],           // Paul Ricard: mörkrött/vitt
  qatar:    ['#4a1521','#ececec'],           // Lusail: vinrött/vitt
};
// målad remsa bakom kerbsen, och avvikande färg mitt på de inre kerbsen
const KERB_BAND = {china:'#0c6a48',austria:'#0b7a50',italy:'#0f6238',spain:'#0f8038',usa:'#b3301c',miami:'#4fb4c6',qatar:'#26348c',abudhabi:'#1f62a8',portugal:'#0d9160',france:'#3f78bd',madrid:['#dba000','#a30f18']};
const KERB_APEX = {spain:'#dba000'};
function h24KerbCol(){ return KERB_COLORS[track().id]||KERB_COLORS.default; }
// hitta kurvorna i GPS-layouten och lägg kerbs där de sitter på riktiga banor
function h24Kerbs(){
  const G=h24Geo(); if(G.kerbs) return G.kerbs;
  const N=G.N, W=G.world, ang=i=>{ const A=W[(i-1+N)%N], B=W[i], C2=W[(i+1)%N]; let d=Math.atan2(C2[1]-B[1],C2[0]-B[0])-Math.atan2(B[1]-A[1],B[0]-A[0]); while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; return d; };
  const h=[...Array(N)].map((_,i)=>ang(i)), hs=h.map((_,i)=>{ let s=0; for(let k=-3;k<=3;k++) s+=h[(i+k+N)%N]; return s/7; });
  const TH=0.02, runs=[]; let i0=-1;
  // börja utanför en kurva så att ingen kurva delas vid start/mål
  let st=0; while(st<N && Math.abs(hs[st])>TH) st++;
  for(let j=0;j<=N;j++){ const i=(st+j)%N, on=j<N && Math.abs(hs[i])>TH, sg=Math.sign(hs[i]);
    if(on && i0<0){ i0=j; } else if(i0>=0 && (!on || Math.sign(hs[(st+i0)%N])!==sg)){ runs.push([i0,j-1]); i0=on?j:-1; } }
  // slå ihop korta avbrott med samma riktning
  const m=[]; runs.forEach(r=>{ const p=m[m.length-1]; const sg=x=>Math.sign(hs[(st+x)%N]); if(p && r[0]-p[1]<=3 && sg(r[0])===sg(p[0])) p[1]=r[1]; else m.push([...r]); });
  const K=[];
  m.forEach(([a,b])=>{ let tot=0, mx=0, ap=a; for(let j=a;j<=b;j++){ const v=hs[(st+j)%N]; tot+=h[(st+j)%N]; if(Math.abs(v)>mx){ mx=Math.abs(v); ap=j; } }
    if(Math.abs(tot)<0.5) return;                                   // rak/svag böj – inga kerbs
    const sg=Math.sign(tot), L=b-a+1, k1=Math.max(2,Math.min(5,Math.round(L*0.25)));
    const R=(x,y,out)=>K.push({a:st+x,b:st+y,sgn:out?-sg:sg,out});
    R(ap-k1, ap+k1, false);                                          // apex – insidan
    R(ap+1, b+Math.max(3,Math.min(8,Math.round(L*0.4))), true);     // utgång – utsidan
    if(Math.abs(tot)>1.0) R(a-4, a+1, true);                         // inbromsning i skarp kurva – utsidan
  });
  G.kerbs=K; return K;
}
// banans geometri (per bana)
function h24Geo(){
  const tr=track(); if(H24.geo && H24.geo.id===tr.id) return H24.geo;
  const pts=trackShape(tr.id), N=pts.length, world=pts.map(p=>[p[0]-0.5,p[1]-0.5]);
  const nrm=world.map((p,i)=>{ const A=world[(i-1+N)%N], B=world[(i+1)%N]; const dx=B[0]-A[0], dy=B[1]-A[1], l=Math.hypot(dx,dy)||1; return [-dy/l,dx/l]; });
  const curv=world.map((p,i)=>{ const A=world[(i-3+N)%N], B=world[(i+3)%N]; const a1=Math.atan2(p[1]-A[1],p[0]-A[0]), a2=Math.atan2(B[1]-p[1],B[0]-p[0]); let da=a2-a1; while(da>Math.PI) da-=Math.PI*2; while(da<-Math.PI) da+=Math.PI*2; return da; });
  const cen=world.reduce((m,q)=>[m[0]+q[0]/N,m[1]+q[1]/N],[0,0]);
  const n0=nrm[0]; const side=((cen[0]-world[0][0])*n0[0]+(cen[1]-world[0][1])*n0[1])>0?1:-1;
  H24.geo={id:tr.id,pts,world,nrm,curv,N,side,hw:0.0105}; return H24.geo;
}
const h24Ang=(a,b)=>{ let d=a-b; while(d>Math.PI) d-=Math.PI*2; while(d<-Math.PI) d+=Math.PI*2; return d; };
// kamera: hela banan (cachad) eller följ en bil (räknas varje bildruta, mjukt)
function h24Cam(W,H,area,fol){
  const G=h24Geo();
  if(H24.yawFor!==G.id){ H24.yawFor=G.id; H24.yaw=h24AutoYaw(G.pts,area[2]-area[0],area[3]-area[1]); H24.cache=null; }
  const [x0,y0,x1,y1]=area, aw=x1-x0, ah=y1-y0;
  let P;
  if(fol){
    const tgt=Math.atan2(-fol.dx,-fol.dy);
    H24.fyaw = H24.fyaw==null ? tgt : H24.fyaw + h24Ang(tgt,H24.fyaw)*0.06;
    H24.fc = H24.fc ? [H24.fc[0]+(fol.x-H24.fc[0])*0.25, H24.fc[1]+(fol.y-H24.fc[1])*0.25] : [fol.x,fol.y];
    if(Math.hypot(fol.x-H24.fc[0],fol.y-H24.fc[1])>0.15) H24.fc=[fol.x,fol.y];
    const yaw=H24.fyaw+(H24.fOff||0), tilt=1.12, cx=H24.fc[0], cy=H24.fc[1], k=Math.min(aw*0.9,ah*1.6)*4*(H24.zoom||1), ox=x0+aw/2, oy=y0+ah*0.62;
    P=(x,y)=>{ const q=h24RawProj(x-cx,y-cy,yaw,tilt); return [ox+q[0]*k, oy+q[1]*k, q[2]*k]; };
    H24.cache=null;
    const proj=G.world.map(p=>P(p[0],p[1])); const avg=proj.reduce((s,p)=>s+p[2],0)/G.N;
    return {...G,P,proj,avg,fol:true,cx,cy};
  }
  H24.fyaw=null; H24.fc=null;
  const key=G.id+'|'+Math.round(W)+'|'+Math.round(H)+'|'+area.join(',');
  const C=H24.cache; if(C && C.key===key && C.yaw===H24.yaw) return C;
  const yaw=H24.yaw, tilt=H24.tilt;
  let a=1e9,b=-1e9,c=1e9,d=-1e9;
  G.world.forEach(p=>{ const q=h24RawProj(p[0],p[1],yaw,tilt); a=Math.min(a,q[0]); b=Math.max(b,q[0]); c=Math.min(c,q[1]); d=Math.max(d,q[1]); });
  const k=Math.min(aw/(b-a),ah/(d-c))*0.94, ox=x0+(aw-(b-a)*k)/2-a*k, oy=y0+(ah-(d-c)*k)/2-c*k;
  P=(x,y)=>{ const q=h24RawProj(x,y,yaw,tilt); return [ox+q[0]*k, oy+q[1]*k, q[2]*k]; };
  const proj=G.world.map(p=>P(p[0],p[1])); const avg=proj.reduce((s,p)=>s+p[2],0)/G.N;
  H24.cache={...G,key,yaw,P,proj,avg,cx:0,cy:0}; return H24.cache;
}
function h24At(C,f){ f=((f%1)+1)%1; const x=f*C.N, i=Math.floor(x)%C.N, j=(i+1)%C.N, t=x-Math.floor(x), A=C.world[i], B=C.world[j];
  return { x:A[0]+(B[0]-A[0])*t, y:A[1]+(B[1]-A[1])*t, dx:B[0]-A[0], dy:B[1]-A[1], n:C.nrm[i] }; }
// depåfilen: infart vid PIT_E, boxarna vid mållinjen (f=1/0), utfart vid PIT_X. Sidoförskjutningen tonas mjukt in och ut.
const PIT_E=23/24, PIT_X=1/24, PIT_LEN=1-PIT_E+PIT_X;
function h24PitS(f){ f=((f%1)+1)%1; return f>=PIT_E? f-PIT_E : f<=PIT_X? f+1-PIT_E : null; }
function h24PitW(f){ const s=h24PitS(f); if(s==null) return 0; const r=0.02, sm=t=>{ t=Math.max(0,Math.min(1,t)); return t*t*(3-2*t); }; return sm(s/r)*sm((PIT_LEN-s)/r); }
function h24PitAt(C,f){ const off=ff=>{ const q=h24At(C,ff), w=h24PitW(ff)*C.hw*2.7*C.side; return [q.x+q.n[0]*w, q.y+q.n[1]*w, q]; };
  const a=off(f), b=off(f+0.002); return {...a[2], x:a[0], y:a[1], dx:b[0]-a[0], dy:b[1]-a[1]}; }

function h24Bana(ctx,W,H,C,P,wet,warn,opt){ // allt som står still: marken, banan, kerbs, depåfilen och sektorerna
  ctx.clearRect(0,0,W,H);
  // himmel/mark
  const tc=opt.tc||'#e10600';
  let g=ctx.createLinearGradient(0,0,0,H); g.addColorStop(0,'#15171b'); g.addColorStop(0.35,'#191c20'); g.addColorStop(1,'#1f2227'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  const cxy=P(0,0); g=ctx.createRadialGradient(cxy[0],cxy[1],10,cxy[0],cxy[1],Math.max(W,H)*0.6); g.addColorStop(0,'rgba(255,255,255,.035)'); g.addColorStop(1,'transparent'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
  // markrutnät i perspektiv
  ctx.lineWidth=1;
  { const R=C.fol?0.5:1, st=C.fol?0.025:0.1, gx=Math.round(C.cx/st)*st, gy=Math.round(C.cy/st)*st, n=Math.round(R/st);
    for(let i=-n;i<=n;i++){ const vx=gx+i*st, vy=gy+i*st, maj=Math.round((C.fol?vx/0.1:i))%5===0;
      let a=P(vx,gy-R), b=P(vx,gy+R); ctx.strokeStyle=`rgba(255,255,255,${maj?0.07:0.035})`; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke();
      a=P(gx-R,vy); b=P(gx+R,vy); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); } }
  // dimma mot horisonten
  g=ctx.createLinearGradient(0,0,0,H*0.55); g.addColorStop(0,'rgba(23,25,29,.95)'); g.addColorStop(1,'rgba(23,25,29,0)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H*0.55);

  // bana i bitar (linjebredd följer perspektivet)
  ctx.lineJoin='round'; ctx.lineCap='round';
  const N=C.N, step=8;
  const band=(wMul,col,alpha=1)=>{ ctx.strokeStyle=col; ctx.globalAlpha=alpha;
    for(let s=0;s<N;s+=step){ ctx.beginPath(); let sc=0; for(let i=s;i<=s+step;i++){ const p=C.proj[i%N]; i===s?ctx.moveTo(p[0],p[1]):ctx.lineTo(p[0],p[1]); sc+=p[2]; } ctx.lineWidth=C.hw*2*wMul*sc/(step+1); ctx.stroke(); }
    ctx.globalAlpha=1; };
  band(3.4,'#141a16');                                   // gräs/avåkningszon
  band(2.5,'#2a2a31');                                   // grus/asfaltkant
  band(1.32,warn?'#ffd400':'#d9d9e0',warn?0.9:0.75);     // vita kantlinjer
  band(1.12,wet>0.2?'#1d2532':'#30303a');                // asfalt
  // ideallinje – svag glans
  band(0.22,wet>0.2?'rgba(120,160,220,.25)':'rgba(0,0,0,.25)');
  // kerbs: placerade efter banans riktiga kurvgeometri (apex på insidan, utgång/inbromsning på utsidan)
  { const K=h24Kerbs(), col=h24KerbCol(); ctx.lineCap='butt';
    K.forEach(k=>{ for(let i=k.a;i<k.b;i++){ for(let h=0;h<2;h++){
      const t0=i+h/2, t1=i+(h+1)/2, A=h24At(C,t0/N), B=h24At(C,t1/N), o=C.hw*(k.out?1.17:1.12)*k.sgn;
      const a=P(A.x+A.n[0]*o,A.y+A.n[1]*o), b=P(B.x+B.n[0]*o,B.y+B.n[1]*o);
      ctx.strokeStyle=col[(i*2+h)%col.length]; ctx.lineWidth=Math.max(1.4,C.hw*(k.out?0.42:0.34)*a[2]); ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); } } }); }
  ctx.lineCap='round';
  // depåfil
  ctx.beginPath(); for(let i=0;i<=60;i++){ const q=h24PitAt(C,PIT_E+PIT_LEN*i/60); const p=P(q.x,q.y); i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1]); }
  ctx.strokeStyle='#26262e'; ctx.lineWidth=C.hw*1.2*P(h24PitAt(C,0).x,h24PitAt(C,0).y)[2]; ctx.stroke(); ctx.setLineDash([4,5]); ctx.strokeStyle='rgba(255,255,255,.35)'; ctx.lineWidth=1; ctx.stroke(); ctx.setLineDash([]);
  for(let i=0;i<10;i++){ const q=h24PitAt(C,PIT_E+0.028+i*0.003), o=C.hw*0.55*C.side, a=P(q.x+q.n[0]*o,q.y+q.n[1]*o), b=P(q.x+q.n[0]*o*1.9,q.y+q.n[1]*o*1.9);
    ctx.strokeStyle='rgba(255,255,255,.22)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); }
  { const q=h24PitAt(C,0.985), p=P(q.x+q.n[0]*C.hw*1.6*C.side,q.y+q.n[1]*C.hw*1.6*C.side); ctx.font='800 10px Archivo,sans-serif'; ctx.textAlign='center'; ctx.fillStyle='rgba(255,255,255,.55)'; ctx.fillText('PIT',p[0],p[1]); }
  // start/mål – rutig linje
  { const q=h24At(C,0); for(let j=-4;j<4;j++){ for(let r=0;r<2;r++){ const o1=j/4*C.hw*1.1, o2=(j+1)/4*C.hw*1.1, l=Math.hypot(q.dx,q.dy)||1, tx=q.dx/l*C.hw*0.28, ty=q.dy/l*C.hw*0.28;
      const c=[[o1,r],[o2,r],[o2,r+1],[o1,r+1]].map(([o,rr])=>P(q.x+q.n[0]*o+tx*rr,q.y+q.n[1]*o+ty*rr));
      ctx.beginPath(); c.forEach((p,i)=>i?ctx.lineTo(p[0],p[1]):ctx.moveTo(p[0],p[1])); ctx.closePath(); ctx.fillStyle=(j+r)%2?'#fff':'#111'; ctx.fill(); } } }
  // sektorgränser
  (opt.sectors||['#e10600','#00b4ff','#ffd400']).forEach((col,k)=>{ if(!k) return; const q=h24At(C,k/3); const a=P(q.x+q.n[0]*C.hw*1.5,q.y+q.n[1]*C.hw*1.5), b=P(q.x-q.n[0]*C.hw*1.5,q.y-q.n[1]*C.hw*1.5);
    ctx.strokeStyle=col; ctx.lineWidth=2; ctx.lineCap='butt'; ctx.beginPath(); ctx.moveTo(a[0],a[1]); ctx.lineTo(b[0],b[1]); ctx.stroke(); ctx.lineCap='round';
    const t=P(q.x-q.n[0]*C.hw*3.2,q.y-q.n[1]*C.hw*3.2); ctx.font='800 10px Archivo,sans-serif'; ctx.textAlign='center'; ctx.fillStyle=col; ctx.fillText('S'+(k+1),t[0],t[1]); });

  // vinjett
  g=ctx.createRadialGradient(W/2,H/2,Math.min(W,H)*0.35,W/2,H/2,Math.max(W,H)*0.75); g.addColorStop(0,'transparent'); g.addColorStop(1,'rgba(0,0,0,.55)'); ctx.fillStyle=g; ctx.fillRect(0,0,W,H);
}
function h24Scene(cv, opt){
  const {ctx,W,H}=h24Size(cv); if(W<50||H<50) return null;
  const area=opt.area||[0,0,W,H];
  let fol=null; if(opt.follow){ const fc=(opt.cars||[]).find(c=>c.id===opt.follow); if(fc){ const G=h24Geo(); fol=fc.pit?h24PitAt(G,fc.f):h24At(G,fc.f); } }
  const C=h24Cam(W,H,area,fol), P=C.P, wet=opt.wet||0, warn=opt.warn;
  const now=performance.now(), dpr=cv.width/W;
  const nyckel=C.fol?null:[C.key,C.yaw,dpr,warn?1:0,wet>0.2?1:0,(opt.sectors||[]).join(),h24KerbCol().join()].join('|'); let B=H24.bg; const duk=ctx;
  if(!nyckel||!B||B.k!==nyckel) h24Bana(nyckel?(B=H24.bg=H24.bg&&H24.bg.cv?H24.bg:{cv:document.createElement('canvas')},B.cv.width=cv.width,B.cv.height=cv.height,B.k=nyckel,B.x=B.cv.getContext('2d'),B.x.setTransform(dpr,0,0,dpr,0,0),B.x):ctx,W,H,C,P,wet,warn,opt);
  if(nyckel){ duk.save(); duk.setTransform(1,0,0,1,0,0); duk.globalCompositeOperation='copy'; duk.drawImage(B.cv,0,0); duk.restore(); }

  // bilar
  const cars=(opt.cars||[]).map(c=>{ const q=c.pit?h24PitAt(C,c.f):h24At(C,c.f); const p=P(q.x,q.y); return {...c,q,p,mine:c.mine||c.id===opt.follow}; }).sort((a,b)=>a.p[1]-b.p[1]);
  H24.hits=cars.map(c=>({id:c.id,x:c.p[0],y:c.p[1]-6}));
  cars.forEach(c=>{ const {q,p}=c, l=Math.hypot(q.dx,q.dy)||1, ux=q.dx/l, uy=q.dy/l, L=C.hw*(c.mine?1.9:1.6), Wd=C.hw*0.62;
    const corner=(a,b)=>P(q.x+ux*a+(-uy)*b, q.y+uy*a+ux*b);
    // skugga
    ctx.fillStyle='rgba(0,0,0,.45)'; ctx.beginPath(); ctx.ellipse(p[0],p[1]+1.5,L*p[2]*0.75,Wd*p[2]*1.1,Math.atan2(corner(1,0)[1]-p[1],corner(1,0)[0]-p[0]),0,7); ctx.fill();
    const body=[corner(L*0.55,0),corner(L*0.15,Wd*0.55),corner(-L*0.5,Wd*0.75),corner(-L*0.5,-Wd*0.75),corner(L*0.15,-Wd*0.55)];
    ctx.beginPath(); body.forEach((pp,i)=>i?ctx.lineTo(pp[0],pp[1]):ctx.moveTo(pp[0],pp[1])); ctx.closePath();
    ctx.fillStyle=c.col; ctx.globalAlpha=c.dim?0.55:1; ctx.fill(); ctx.lineWidth=c.mine?1.6:0.8; ctx.strokeStyle=c.mine?'#fff':'rgba(0,0,0,.8)'; ctx.stroke(); ctx.globalAlpha=1;
    if(c.mine){ const r=(10+Math.sin(now/220)*3)*Math.max(0.7,p[2]/C.avg); ctx.beginPath(); ctx.ellipse(p[0],p[1],r*1.5,r*0.75,0,0,7); ctx.strokeStyle=c.col; ctx.globalAlpha=.6; ctx.lineWidth=1.5; ctx.stroke(); ctx.globalAlpha=1; }
    if(c.ring){ ctx.beginPath(); ctx.ellipse(p[0],p[1],L*p[2]*0.9,L*p[2]*0.5,0,0,7); ctx.strokeStyle=c.ring; ctx.lineWidth=1.6; ctx.stroke(); }
  });
  // namnskyltar (stolpe + skylt), med enkel krockhantering
  const placed=[]; const pri=c=>(c.mine?0:c.tag?1:2)*100+(c.pos||50);
  const tagCars=[...cars].filter(c=>c.label).sort((a,b)=>pri(a)-pri(b));
  const draw=[];
  tagCars.forEach(c=>{ const big=c.mine, fs=big?12:10, h=big?20:16; ctx.font=`800 ${fs}px Archivo,sans-serif`;
    const lw=ctx.measureText(c.label).width, pw=c.pos!=null?(big?22:18):0, w=lw+pw+(big?12:9), stick=big?30:20;
    const x=Math.round(c.p[0]-w/2), y=Math.round(c.p[1]-stick-h);
    const r={x,y,w,h}; const hit=placed.some(o=>!(r.x+r.w<o.x||o.x+o.w<r.x||r.y+r.h<o.y||o.y+o.h<r.y));
    if(hit && !big && !c.tag) return; placed.push(r); draw.push({c,r,fs,pw,stick,big}); });
  draw.reverse().forEach(({c,r,fs,pw,stick,big})=>{
    ctx.strokeStyle=big?'#fff':'rgba(255,255,255,.4)'; ctx.lineWidth=1; ctx.beginPath(); ctx.moveTo(c.p[0],c.p[1]-2); ctx.lineTo(c.p[0],r.y+r.h); ctx.stroke();
    ctx.fillStyle=big?'rgba(8,8,12,.94)':'rgba(8,8,12,.82)'; ctx.fillRect(r.x,r.y,r.w,r.h);
    if(pw){ ctx.fillStyle=c.col; ctx.fillRect(r.x,r.y,pw,r.h); ctx.fillStyle=lum(c.col)>0.6?'#000':'#fff'; ctx.textAlign='center'; ctx.textBaseline='middle'; ctx.font=`900 ${fs}px Archivo,sans-serif`; ctx.fillText(c.pos,r.x+pw/2,r.y+r.h/2+1); }
    else { ctx.fillStyle=c.col; ctx.fillRect(r.x,r.y,3,r.h); }
    ctx.fillStyle='#fff'; ctx.textAlign='left'; ctx.textBaseline='middle'; ctx.font=`800 ${fs}px Archivo,sans-serif`; ctx.fillText(c.label,r.x+(pw||3)+(big?6:4),r.y+r.h/2+1);
    if(big){ ctx.fillStyle=c.col; ctx.fillRect(r.x,r.y+r.h-2,r.w,2); }
  });
  ctx.textBaseline='alphabetic';
  // regn
  if(wet>0.05){ ctx.strokeStyle=`rgba(160,195,255,${0.12+wet*0.3})`; ctx.lineWidth=1; const t=now/8; ctx.beginPath(); for(let i=0;i<wet*220;i++){ const x=(i*97.3+t*0.5)%W, y=(i*53.7+t*2.2)%H; ctx.moveTo(x,y); ctx.lineTo(x-4,y+13); } ctx.stroke(); }
  if(opt.red){ ctx.fillStyle='rgba(225,6,0,.10)'; ctx.fillRect(0,0,W,H); }
  return C;
}

// minikarta (platt, norr upp) – sektorer + prickar
function h24Mini(cv, cars, opt={}){
  if(!cv) return; const {ctx,W,H}=h24Size(cv); ctx.clearRect(0,0,W,H);
  const pts=trackShape(track().id), N=pts.length, pad=10, sc=Math.min(W,H)-pad*2, ox=(W-sc)/2, oy=(H-sc)/2, P=p=>[ox+p[0]*sc, oy+p[1]*sc];
  const at=f=>{ f=((f%1)+1)%1; const x=f*N, i=Math.floor(x)%N, j=(i+1)%N, t=x-Math.floor(x); return P([pts[i][0]+(pts[j][0]-pts[i][0])*t, pts[i][1]+(pts[j][1]-pts[i][1])*t]); };
  ctx.lineJoin='round'; ctx.lineCap='round';
  ctx.beginPath(); pts.forEach((p,i)=>{ const q=P(p); i?ctx.lineTo(q[0],q[1]):ctx.moveTo(q[0],q[1]); }); ctx.closePath(); ctx.strokeStyle='rgba(255,255,255,.08)'; ctx.lineWidth=9; ctx.stroke();
  const sec=opt.sectors||['#e10600','#00b4ff','#ffd400'];
  for(let k=0;k<3;k++){ ctx.beginPath(); for(let i=Math.floor(k*N/3);i<=Math.floor((k+1)*N/3);i++){ const q=P(pts[i%N]); i===Math.floor(k*N/3)?ctx.moveTo(q[0],q[1]):ctx.lineTo(q[0],q[1]); } ctx.strokeStyle=opt.warn?'#ffd400':sec[k]; ctx.lineWidth=3; ctx.stroke(); }
  const s0=P(pts[0]); ctx.fillStyle='#fff'; ctx.fillRect(s0[0]-1.5,s0[1]-5,3,10);
  [...cars].sort((a,b)=>(a.mine?1:0)-(b.mine?1:0)).forEach(c=>{ const [x,y]=at(c.f); ctx.beginPath(); ctx.arc(x,y,c.mine?5:3.4,0,7); ctx.fillStyle=c.col; ctx.globalAlpha=c.dim?0.5:1; ctx.fill(); ctx.globalAlpha=1; ctx.lineWidth=c.mine?1.6:0.8; ctx.strokeStyle=c.mine?'#fff':'rgba(0,0,0,.7)'; ctx.stroke(); });
}

// kamera: dra = vrid, klick på bil = följ, hovring = infokort, dubbelklick = standardvinkel, Esc = hela banan
function h24HitAt(cv,e){ const r=cv.getBoundingClientRect(), x=e.clientX-r.left, y=e.clientY-r.top; let best=null, bd=22;
  (H24.hits||[]).forEach(h=>{ const d=Math.hypot(h.x-x,h.y-y); if(d<bd){ bd=d; best=h.id; } }); return best; }
function h24Follow(id){ H24.follow = (id && H24.follow!==id) ? id : null; H24.fOff=0; H24.fyaw=null; H24.fc=null; h24CamUI(); try{ if(RACE) drawRace(); }catch(e){} }
function h24BindDrag(cv){
  if(!cv || cv._h24) return; cv._h24=1;
  cv.addEventListener('pointerdown',e=>{ H24.drag={x:e.clientX,y:e.clientY,yaw:H24.yaw,off:H24.fOff||0,moved:false}; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove',e=>{
    if(H24.drag){ const dx=e.clientX-H24.drag.x; if(Math.abs(dx)+Math.abs(e.clientY-H24.drag.y)>4){ H24.drag.moved=true; cv.style.cursor='grabbing'; }
      if(H24.follow) H24.fOff=H24.drag.off+dx*0.006; else H24.yaw=H24.drag.yaw+dx*0.006; return; }
    const id=h24HitAt(cv,e); cv.style.cursor=id?'pointer':'grab'; h24Tip(id,e); });
  const up=e=>{ const d=H24.drag; H24.drag=null; cv.style.cursor=''; if(d && !d.moved){ const id=h24HitAt(cv,e); if(id) h24Follow(id); } };
  cv.addEventListener('pointerup',up); cv.addEventListener('pointercancel',()=>{ H24.drag=null; });
  cv.addEventListener('pointerleave',()=>h24Tip(null));
  cv.addEventListener('dblclick',()=>{ H24.yawFor=''; H24.fOff=0; });
  cv.addEventListener('wheel',e=>{ if(!H24.follow) return; e.preventDefault(); H24.zoom=clamp((H24.zoom||1)*(1-e.deltaY*0.0015),0.4,3); },{passive:false});
}
document.addEventListener('keydown',e=>{ if(e.key==='Escape' && H24.follow && document.querySelector('.h24')) h24Follow(null); });
// klick i tidtagningstornet = följ den bilen
document.addEventListener('click',e=>{ const row=e.target.closest&&e.target.closest('.h24 .tw-row[data-id], .h24 .ql'); if(!row || e.target.closest('button')) return;
  let id=row.dataset.id; if(!id){ const cd=row.querySelector('.qn b'); id=cd&&Object.values(S.drivers).find(d=>d.team&&code3(d)===cd.textContent)?.id; }
  if(id) h24Follow(id); });
// infokort vid hovring
function h24Tip(id,e){
  let el=document.getElementById('h24tip'); const host=document.querySelector('.h24'); if(!host) return;
  if(!el){ el=document.createElement('div'); el.id='h24tip'; host.appendChild(el); }
  if(!id){ el.style.display='none'; H24.tipId=null; return; }
  const html=(H24.info&&H24.info(id))||''; if(!html){ el.style.display='none'; return; }
  if(el._h!==html){ el._h=html; el.innerHTML=html; } H24.tipId=id;
  const r=host.getBoundingClientRect(); el.style.display='block'; el.style.left=Math.min(r.width/ytaZ()-260,(e.clientX-r.left)/ytaZ()+16)+'px'; el.style.top=Math.max(60,(e.clientY-r.top)/ytaZ()-20)+'px';
  el.style.setProperty('--tc',teamColor(D(id).team));
}
// kameraväljare i toppremsan
function h24CamUI(){
  const el=document.getElementById('h24cam'); if(!el) return;
  const mine=myTeam().drivers, f=H24.follow, other=f&&!mine.includes(f);
  const h=`<small>Kamera</small><button class="${!f?'on':''}" onclick="h24Follow(null)">Bana</button>${mine.map(id=>`<button class="${f===id?'on':''}" onclick="h24Follow('${id}')">${code3(D(id))}</button>`).join('')}${other?`<button class="on" onclick="h24Follow(null)">${code3(D(f))} ✕</button>`:''}`;
  if(el._h!==h){ el._h=h; el.innerHTML=h; }
}

// ---------------------------------------------------------------- RACE: skärm
function h24Area(W,H){
  const ui=document.querySelector('.h24'); if(!ui) return [0,0,W,H];
  const r0=ui.getBoundingClientRect(), R=sel=>{ const e=ui.querySelector(sel); return e?e.getBoundingClientRect():null; };
  const t=R('.tower'), rr=R('.h24-right'), d=R('.h24-dock'), top=R('.h24-top'), mid=R('.h24:not(.h24q) .h24-mid');
  const L=t?t.right-r0.left+14:0, Rt=rr?rr.left-r0.left-14:W, T=top?top.bottom-r0.top+6:0, B=d?Math.min(d.top,mid&&mid.height?mid.top:1e9)-r0.top+30:H;
  const k=ui.classList.contains('karta'); // låst karta: hela banan måste synas ovanför panelerna
  return [L,T,Math.max(L+200,Rt),Math.max(T+160,k?B-58:B)].map(Math.round);
}

raceScreen = function(){
  const tr=track(), tm=myTeam();
  return `<div class="h24" style="--tc:${tm.color}">
   <section class="mapzone h24-stage"><canvas id="map"></canvas>
     <div id="h24pit"></div>
   </section>
   <header class="h24-top">
     <div class="h24-gp">${trackSVG(tr.id,30,'#fff')}<div><small>${tr.name} · Omkörning: ${ovtTxt(tr.ovt)}</small><b>${tr.country} ${spTitel()}</b></div></div>
     <div class="h24-cam" id="h24cam"></div>
     <div class="h24-flagwrap"><span id="flag"></span></div>
     <div class="h24-wx"><span id="wx" class="wx"></span></div>
   </header>
   <section class="tower">
     <div class="tw-head"><div class="tw-lap"><small>VARV</small><b id="lapno"></b></div><div class="tw-gp"><span>${tr.country.slice(0,3).toUpperCase()}</span></div></div>
     <div class="lapprog"><i id="lapbar"></i></div>
     <div class="tw-tabs"><button class="${GAPMODE==='int'?'on':''}" onclick="GAPMODE='int';this.classList.add('on');this.nextElementSibling.classList.remove('on');drawRace()">Intervall</button><button class="${GAPMODE==='lead'?'on':''}" onclick="GAPMODE='lead';this.classList.add('on');this.previousElementSibling.classList.remove('on');drawRace()">Ledaren</button></div>
     <div id="lbt" class="tw-rows"></div>
   </section>
   <aside class="h24-right">
     <div class="h24-mini"><canvas id="h24mini"></canvas><small>Bankarta</small></div>
     <div class="ov-tl"></div>
     <div class="ov-tr"><div id="ovfast"></div><div id="ovpit"></div><div id="ovbattle"></div></div>
     <section class="side"><div class="logbox"><h3>Racekontroll</h3><ul id="log"></ul></div></section>
   </aside>
   <div class="h24-dock">
     <div id="ctrl"></div>
     <div class="h24-mid">
       <div class="ov-b"><div class="seg speed">${SPEEDS.map(([n,ms])=>`<button class="${RACE_MS===ms?'on':''}" onclick="raceSpeed(${ms})">${n}</button>`).join('')}<button onclick="simToEnd()" title="Simulera till mål">⏭</button></div></div>
       <div class="ticker" id="ticker"></div>
     </div>
   </div>
  </div><div id="podium"></div>`;
};

function h24TyreCar(c,col){
  const wl=clamp(100-c.wear,0,100), wc=c.wear>75?'#ff3b30':c.wear>50?'#ffd400':'#36c24a', cc=COMPOUNDS[c.tyre].c;
  const t=(x,y)=>`<rect x="${x}" y="${y}" width="16" height="24" rx="4" fill="${wc}" fill-opacity=".9" stroke="${cc}" stroke-width="2"/>`;
  return `<svg viewBox="0 0 90 120" class="h24-carsvg">
    <path d="M45 4 L52 24 L54 46 L64 52 L64 86 L56 112 L34 112 L26 86 L26 52 L36 46 L38 24 Z" fill="${col}" fill-opacity=".22" stroke="${col}" stroke-width="1.5"/>
    <rect x="22" y="2" width="46" height="6" rx="2" fill="${col}" fill-opacity=".55"/><rect x="24" y="110" width="42" height="7" rx="2" fill="${col}" fill-opacity=".55"/>
    <circle cx="45" cy="62" r="6" fill="#0b0b10" stroke="${col}" stroke-width="1.5"/>
    ${t(4,22)}${t(70,22)}${t(4,80)}${t(70,80)}
    <text x="45" y="94" text-anchor="middle" class="h24-carpct">${Math.round(wl)}%</text></svg>`;
}

function h24Rader(el,L){ // byter bara de rader i tornet som har ändrats
  if(el.children.length!==L.length||el._src==null){ el.innerHTML=L.join(''); el._src=L; el._tr=[]; return; } L.forEach((h,i)=>{ if(el._src[i]===h&&el.children[i]) return; const t=document.createElement('template'); t.innerHTML=h; const ny=t.content.firstElementChild, g=el._tr[i]; if(g&&g.live===el.children[i]&&g.src.getAttribute('data-id')===ny.getAttribute('data-id')){ snSkilj(g.src,ny); g.src=ny; } else { const lv=snKopia(ny); el.children[i].replaceWith(lv); el._tr[i]={src:ny,live:lv}; } }); el._src=L; }
drawRace = function(){
  if(!RACE || !$('#lbt')) return;
  const tr=track(); const w=S.weekend.weather.rain;
  $('#lapno').textContent=`${Math.min(RACE.lap,RACE.laps)}/${RACE.laps}`;
  snSatt($('#flag'),RACE.sc?'<span class="flag y">SAFETY CAR</span>':RACE.vsc?'<span class="flag y">VIRTUELL SC</span>':RACE.done?'<span class="flag c">MÅLGÅNG</span>':'<span class="flag g">GRÖN FLAGG</span>');
  snSatt($('#wx'),`${typeof wxIcon==='function'?wxIcon(w*100):''} ${weatherTxt(w)} · ${Math.round(w*100)}%`+(S.weekend.weather.trend>0.008?' <b class="up-w">↑ regn</b>':S.weekend.weather.trend<-0.008?' <b class="dn-w">↓ torkar</b>':''));
  const ord=[...RACE.cars].sort((a,b)=>(a.out?1:0)-(b.out?1:0)||a.t-b.t); const lead=ord[0];
  RACE.prevPos=RACE.prevPos||{}; RACE.chg=RACE.chg||{}; const tnow=performance.now(), changed={};
  ord.forEach((c,i)=>{ const p=RACE.prevPos[c.id]; if(p!=null && p!==i && RACE.lap>0) RACE.chg[c.id]={d:p>i?'gain':'loss',at:tnow}; RACE.prevPos[c.id]=i; const g=RACE.chg[c.id]; if(g && tnow-g.at<2600) changed[c.id]=g.d; });
  h24Rader($('#lbt'),ord.map((c,i)=>{ const d=D(c.id); const gap=c.t-lead.t; const int=i?c.t-ord[i-1].t:0; const mine=d.team===S.teamId;
    let g; if(c.out) g='<span class="out">DNF</span>'; else if(i===0) g='<span class="lead">LEDARE</span>';
    else { const v=GAPMODE==='int'?int:gap, fr=GAPMODE==='int'?ord[i-1]:lead, vt=clamp(fr.last||tr.base,tr.base,tr.base*1.6); /* varvad räknas mot den bil som kolumnen gäller */ g = v>=vt?`+${Math.floor(v/vt)} V`:(GAPMODE==='int'&&int<1?`<b class="drs">+${v.toFixed(1)}</b>`:'+'+v.toFixed(1)); }
    const mv=c.gridPos-i;
    return `<div class="tw-row ${mine?'me':''} ${c.out?'dim':''} ${changed[c.id]||''} ${H24.follow===c.id?'fol':''}" data-id="${c.id}" style="--tc:${teamColor(d.team)}">
      <span class="tw-pos ${i<3&&!c.out?'p'+(i+1):''}">${i+1}</span><i class="tw-bar"></i><span class="tw-face">${helmetSVG(d,24)}</span>
      <span class="tw-name"><b>${code3(d)}</b>${c.ersMode===3&&!c.out&&!RACE.sc&&!RACE.vsc?'<em class="ot">OT</em>':''}${RACE.fastest.id===c.id?'<em class="fl">FL</em>':''}${c.pitNext?'<em class="pitn">PIT</em>':''}${c.penT>0&&!c.out?`<em class="penb" title="Straff – avtjänas vid nästa depåstopp eller läggs på sluttiden">+${c.penT}s</em>`:''}</span>
      <span class="tw-mv ${mv>0?'up':mv<0?'down':''}">${mv>0?'▲'+mv:mv<0?'▼'+(-mv):''}</span>
      <span class="tw-gap">${g}</span>
      <span class="tw-ty"><i class="tyre sm" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i><small>${c.out?'':c.age}</small></span></div>`; }));
  const fl=RACE.fastest.id?D(RACE.fastest.id):null;
  const fp=RACE.fastPit; const op=document.getElementById('ovpit');
  if(op) snSatt(op,fp?`<div class="ovcard pitc" style="--tc:${teamColor(D(fp.id).team)}"><small>Snabbaste depåstopp</small><div>${helmetSVG(D(fp.id),26)}<b>${code3(D(fp.id))}</b><span>${fp.stat.toFixed(2)} s</span></div></div>`:'');
  h24PitCard(); h24CamUI();
  snSatt($('#ovfast'),fl?`<div class="ovcard" style="--tc:${teamColor(fl.team)}"><small>Snabbaste varv</small><div>${helmetSVG(fl,26)}<b>${code3(fl)}</b><span>${fmt(RACE.fastest.t)}</span></div></div>`:'');
  const battles=[]; for(let i=1;i<ord.length;i++){ const a=ord[i-1],b=ord[i]; if(!a.out&&!b.out&&b.t-a.t<0.6) battles.push([i,a,b]); }
  const bt=battles.find(([i,a,b])=>D(a.id).team===S.teamId||D(b.id).team===S.teamId)||battles[0];
  snSatt($('#ovbattle'),bt&&!RACE.done&&!RACE.sc?`<div class="ovcard battle"><small>Kamp om P${bt[0]}</small><div>${helmetSVG(D(bt[1].id),26)}<b>${code3(D(bt[1].id))}</b><span class="vs">${(bt[2].t-bt[1].t).toFixed(2)}s</span><b>${code3(D(bt[2].id))}</b>${helmetSVG(D(bt[2].id),26)}</div></div>`:'');
  snSatt($('#ticker'),RACE.log[0]?`<span class="tk-l">Racekontroll</span><span class="tk-t">${RACE.log[0].replace(/<\/?li>/g,'')}</span>`:'');
  snSatt($('#log'),RACE.log.slice(0,30).join(''));
  if(RACE.done){ $('#ctrl').innerHTML=`<div class="res"><h3>Resultat</h3><div class="res-row">${myTeam().drivers.map(id=>`<div class="rescard" style="--tc:${teamColor(D(id).team)}">${helmetSVG(D(id),64)}<div><b>${D(id).name}</b><span class="bigpos">${RACE.result.indexOf(id)<RACE.finishers?'P'+(RACE.result.indexOf(id)+1):'DNF'}</span><small>+${RACE.pts[id]||0} poäng</small></div></div>`).join('')}</div><button class="primary big glow" onclick="closeWeekend()">Fortsätt</button></div>`; showPodium(); return; }
  if(snDolda()){ const q=$('#ctrl'); if(q.firstChild) q.textContent=''; q._tr=null; return; }   // panelerna är undanfällda: inget att rita
  snRita($('#ctrl'),myTeam().drivers.map((id,k)=>{const c=RACE.cars.find(x=>x.id===id);const d=D(id);const pos=ord.indexOf(c)+1; const col=teamColor(d.team);
   if(c.out) return `<div class="pw out h24-pw${k}" style="--tc:${col}"><div class="pw-h">${helmetSVG(d,46)}<div class="pw-id"><b>${d.name}</b><small>Utgått – ${c.out}</small></div></div></div>`;
   const ahead=ord[pos-2], behind=ord[pos]; const wl=Math.round(100-c.wear);
   const tb=(H24.tab||{})[id]||0;
   return `<div class="pw h24-pw${k} t${tb}" data-id="${id}" style="--tc:${col}">
    <div class="pw-h"><span class="bigpos">P${pos}</span>${helmetSVG(d,40)}<div class="pw-id"><b>${d.name}</b>
      <small>${ahead?'▲ '+code3(D(ahead.id))+' <b>'+(c.t-ahead.t).toFixed(1)+'</b>':'Leder racet'}${behind&&!behind.out?' · ▼ '+code3(D(behind.id))+' <b>'+(behind.t-c.t).toFixed(1)+'</b>':''}</small></div>
      <div class="pw-tyre"><i class="tyre lg" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i><small>${c.age} v</small></div></div>
    ${h24Tabs(id,tb,['Däck & strategi','Körstil & depå','ERS & bränsle'],'h24Tab')}
    <div class="h24-car">${h24TyreCar(c,col)}</div>
    <div class="h24-kv"><span><small>Senaste</small><b>${c.last?fmt(c.last):'–'}</b></span><span><small>Bästa</small><b>${c.best<900?fmt(c.best):'–'}</b></span><span><small>ERS</small><b>${Math.round(c.ers??100)}%</b></span><span><small>Bränsle</small><b class="${fuelDelta(c)<0.15?'neg':''}">${fuelDelta(c)>=0?'+':''}${fuelDelta(c).toFixed(1)}</b></span></div>
    <div class="pw-wear"><small>Däck</small><div class="wear lg"><i style="width:${wl}%;background:${c.wear>75?'#e10600':c.wear>50?'#ffd400':'#36c24a'}"></i></div><b>${wl}%</b></div>
    <div class="h24-lbl">Körstil</div>
    <div class="seg full mode">${['Attack','Normal','Spara'].map((n,i)=>`<button class="m${i} ${c.mode===i?'on':''}" onclick="setMode('${id}',${i})">${n}</button>`).join('')}</div>
    <div class="seg full pitrow"><span>BOX</span>${Object.keys(COMPOUNDS).map(k=>`<button class="${c.pitNext===k?'on':''}" title="${COMPOUNDS[k].n}" onclick="pitOrder('${id}','${k}')"><i class="tyre" style="--cc:${COMPOUNDS[k].c}">${k}</i></button>`).join('')}</div>
    <label class="auto"><input type="checkbox" ${autoPlayer[id]?'checked':''} onchange="autoPlayer['${id}']=this.checked"> Strategen sköter stoppen</label>
    ${h24Energy(c)}</div>`}).join('')
   + `<button class="sm order" onclick="teamOrder()">Stallorder: byt plats</button>`);
};

// ERS & bränsle-fliken
function h24Energy(c){
  const id=c.id, e=Math.round(c.ers??100), fd=fuelDelta(c), ec=e>50?'#36c24a':e>20?'#ffd400':'#ff3b30', fc=fd<0?'#ff3b30':fd<0.3?'#ffd400':'#36c24a';
  const warn=(fd<0.2)||(e<15&&!c.eAuto);
  const fw=clamp((fd+1)/3*100,2,100);
  return `<div class="h24-en ${warn?'warn':''}">
    <div class="en-row"><small>Batteri</small><div class="en-bar"><i style="width:${e}%;background:${ec}"></i></div><b>${e}%</b></div>
    <div class="seg full ers">${ERS_MODES.map((m,i)=>`<button class="e${i} ${c.ersMode===i?'on':''}" title="${m.d>0?'Laddar':'Förbrukar'} ~${Math.abs(m.d)}%/varv · ${m.t>0?'+':''}${m.t.toFixed(2)} s" onclick="setErs('${id}',${i})">${m.n}</button>`).join('')}</div>
    <div class="en-row"><small>Bränsle</small><div class="en-bar fuel"><u></u><i style="width:${fw}%;background:${fc}"></i></div><b style="color:${fc}">${fd>=0?'+':''}${fd.toFixed(2)} v</b></div>
    <div class="seg full fuelm">${FUEL_MODES.map((m,i)=>`<button class="f${i} ${c.fuelMode===i?'on':''}" title="${m.k<1?'Sparar':'Drar'} bränsle · ${m.t>0?'+':''}${m.t.toFixed(2)} s/varv" onclick="setFuel('${id}',${i})">${m.n}</button>`).join('')}</div>
    <label class="eauto"><input type="checkbox" ${c.eAuto?'checked':''} onchange="setEAuto('${id}',this.checked)"> Ingenjören sköter ERS och bränsle${c._lico?' <em class="lico">LIFT & COAST</em>':''}</label></div>`;
}
// depåkort: visas för dina stopp (och kort för det snabbaste)
function h24PitCard(){
  const el=document.getElementById('h24pit'); if(!el) return;
  const mine=myTeam().drivers, recs=(RACE.pitLog||[]).filter(r=>mine.includes(r.id) && RACE.lap-r.lap<=1);
  const h=recs.map(r=>{ const d=D(r.id), tot=r.lane+r.stat+r.stack+(r.served||0), seg=(v,c,l)=>v>0.05?`<i style="flex:${v};background:${c}" title="${l}: ${v.toFixed(1)} s"></i>`:'';
    const cls=r.issue||r.unsafe?'bad':r.stat<2.3?'good':'';
    return `<div class="pc ${cls}" style="--tc:${teamColor(d.team)}"><div class="pc-h"><small>Depåstopp · varv ${r.lap}</small><b>${code3(d)}</b>
      <i class="tyre sm" style="--cc:${COMPOUNDS[r.from].c}">${r.from}</i>→<i class="tyre sm" style="--cc:${COMPOUNDS[r.to].c}">${r.to}</i><strong>${r.stat.toFixed(2)} s</strong></div>
      <div class="pc-bar">${seg(r.lane,'rgba(255,255,255,.18)','Depåfil')}${seg(r.stat,r.issue?'#ff3b30':'var(--tc)','Stillastående')}${seg(r.stack,'#ffd400','Dubbelstopp')}${seg(r.served||0,'#b14cff','Straff')}</div>
      <div class="pc-k"><span>Depåfil ${r.lane.toFixed(1)} s</span><span>Stilla ${r.stat.toFixed(2)} s</span>${r.stack?`<span class="y">Väntan ${r.stack.toFixed(1)} s</span>`:''}<span>Totalt ${tot.toFixed(1)} s</span></div>
      ${r.ev.length?`<div class="pc-ev">${r.ev.join(' · ')}</div>`:''}</div>`; }).join('');
  if(el._h!==h){ el._h=h; el.innerHTML=h; }
}
// infokort för en bil i racet
function h24RaceInfo(id){
  if(!RACE) return ''; const c=RACE.cars.find(x=>x.id===id); if(!c) return ''; const d=D(id), ord=RACE.cars.filter(x=>!x.out).sort((a,b)=>a.t-b.t), p=ord.indexOf(c), lead=ord[0], mine=d.team===S.teamId;
  return `<div class="tp-h">${helmetSVG(d,34)}<div><b>${d.name}</b><small>${T(d.team).name}</small></div><span class="tp-p">P${p+1}</span></div>
    <div class="tp-g"><span><small>Till ledaren</small><b>${p?'+'+(c.t-lead.t).toFixed(1):'—'}</b></span><span><small>Senaste</small><b>${c.last?fmt(c.last):'–'}</b></span>
    <span><small>Däck</small><b><i class="tyre sm" style="--cc:${COMPOUNDS[c.tyre].c}">${c.tyre}</i> ${c.age} v · ${Math.round(100-c.wear)}%</b></span><span><small>Stopp</small><b>${c.pits||0}</b></span>
    <span><small>ERS</small><b>${Math.round(c.ers??0)}% · ${ERS_MODES[c.ersMode??1].n}</b></span>${mine?`<span><small>Bränsle</small><b>${fuelDelta(c)>=0?'+':''}${fuelDelta(c).toFixed(2)} v</b></span>`:''}</div>
    <div class="tp-f">${H24.follow===id?'Klicka för att släppa':'Klicka för att följa'}</div>`;
}

// flikar i förarpanelerna (ingen scroll – växla vy i stället)
function h24Tabs(id,cur,names,fn){ return `<div class="h24-tabs">${names.map((n,i)=>`<button data-t="${i}" class="${cur===i?'on':''}" onclick="${fn}('${id}',${i})">${n}</button>`).join('')}</div>`; }
function h24Tab(id,t){ (H24.tab=H24.tab||{})[id]=t; const el=document.querySelector(`#ctrl .pw[data-id="${id}"]`); if(!el) return;
  el.classList.remove('t0','t1','t2'); el.classList.add('t'+t); el.querySelectorAll('.h24-tabs button').forEach(b=>b.classList.toggle('on',+b.dataset.t===t)); }

// bilpositioner för scenen: läses direkt ur bilarnas tidslinjer i motor.js
function h24RaceCars(){
  const now=raceClock(), live=!REPLAY, ord=RACE.cars.filter(c=>!c.out||(REPLAY&&c.outT>now)).map(c=>({c,w:wpAt(c,now)})).sort((a,b)=>b.w.p-a.w.p||a.c.t-b.c.t);
  return ord.map(({c,w},p)=>{ const d=D(c.id), mine=d.team===S.teamId, duel=live&&RACE.lap>1&&RACE.duels&&RACE.duels.some(x=>x.n>8&&(x.a===c.id||x.b===c.id)&&(x.pos<4||D(x.a).team===S.teamId||D(x.b).team===S.teamId));
    return { id:c.id, f:w.p, pit:w.pit, col:teamColor(d.team), mine, pos:p+1, label:code3(d), tag:p<3||duel, ring:w.pit?'#ffd400':duel?'#ffffff':null }; });
}
drawMap = function(cv){
  if(!RACE) return;
  const W=cv.clientWidth, H=cv.clientHeight; h24BindDrag(cv);
  const cars=h24RaceCars();
  if(H24.follow && !cars.some(c=>c.id===H24.follow)) h24Follow(null);
  H24.info=h24RaceInfo;
  h24Scene(cv,{cars, follow:H24.follow, wet:S.weekend.weather.rain, warn:RACE.sc||RACE.vsc, tc:myTeam().color, area:h24Area(W,H)});
  if(H24.tipId){ const el=document.getElementById('h24tip'); const h=h24RaceInfo(H24.tipId); if(el&&el._h!==h){ el._h=h; el.innerHTML=h; } }
  h24Mini(document.getElementById('h24mini'), cars.map(c=>c.id===H24.follow?{...c,mine:true}:c), {warn:RACE.sc||RACE.vsc});
  const lb=document.getElementById('lapbar'); if(lb) lb.style.width=((RACE.lap-1+(RACE.done?1:lapFrac()))/RACE.laps*100)+'%';
};

// helskärmsläge utan sidomeny under race och livekval
afterRender = (function(orig){ return function(){
  orig();
  const on=!!document.querySelector('.h24'); document.body.classList.toggle('h24mode', on);
}; })(afterRender);

