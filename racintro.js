// ================= F1 27 Manager – sändningen före racet: flygningar över banan, startgriden, formationsvarvet och startljusen =================
// Klippt i takt med musiken (intro/racemusik.mp3, 126 slag i minuten). Allt visas i samma 3D-bana som repriserna.
const RI={on:false}, RIT=240/126;   // en takt i sekunder
// gp = loppets namn · dron = flygning lågt över banan [från m, till m, namn, ev. höjd] · mark = vad helikoptern cirklar runt: ['s',meter längs banan,meter åt sidan] eller ['w',x,z], sedan höjd på blickpunkten, radie, flyghöjd, namn
const RIB={
  australia:{gp:'Australiens',stad:'Melbourne',dron:[3020,3700,'Kurva 9 och 10'],mark:['s',3250,0,6,300,95,'Albert Park']},
  china:{gp:'Kinas',stad:'Shanghai',dron:[430,1080,'Kurva 1 till 4'],mark:['s',150,40,12,260,95,'Shanghai International Circuit']},
  japan:{gp:'Japans',stad:'Suzuka',dron:[760,1480,'S-kurvorna'],mark:['s',4905,0,4,230,95,'Suzuka']},
  bahrain:{gp:'Bahrains',stad:'Sakhir',dron:[560,1230,'Kurva 1 till 3'],mark:['s',553,77,18,190,75,'Sakhir']},
  saudi:{gp:'Saudiarabiens',stad:'Jeddah',dron:[950,1700,'Svepen längs lagunen'],mark:['s',3000,0,5,330,130,'Jeddah Corniche Circuit']},
  miami:{gp:'Miamis',stad:'Miami',dron:[1080,1760,'Svepen i första sektorn'],mark:['w',-171,0,25,330,140,'Miami Gardens']},
  canada:{gp:'Kanadas',stad:'Montréal',dron:[3480,4180,'Sista chikanen'],mark:['w',.6,18,15,230,85,'Île Notre-Dame']},
  monaco:{gp:'Monacos',stad:'Monte Carlo',dron:[1960,2620,'Tabac och simbassängen'],mark:['w',225,-296,12,240,110,'Casinot i Monte Carlo']},
  spain:{gp:'Barcelonas',stad:'Barcelona',dron:[760,1420,'Kurva 1 till 3'],mark:['w',246.8,-281.6,18,250,85,'Circuit de Barcelona-Catalunya']},
  austria:{gp:'Österrikes',stad:'Spielberg',dron:[960,1580,'Backen upp till kurva 3'],mark:['s',2500,0,3,330,130,'Spielberg']},
  britain:{gp:'Storbritanniens',stad:'Silverstone',dron:[3560,4230,'Maggotts och Becketts'],mark:['s',170,40,8,270,90,'Silverstone']},
  belgium:{gp:'Belgiens',stad:'Spa-Francorchamps',dron:[860,1560,'Eau Rouge och Raidillon'],mark:['s',1150,0,8,280,120,'Ardennerna']},
  hungary:{gp:'Ungerns',stad:'Budapest',dron:[480,1180,'Kurva 1 till 3'],mark:['s',120,0,6,300,110,'Hungaroring']},
  netherlands:{gp:'Nederländernas',stad:'Zandvoort',dron:[520,1180,'Hugenholtz'],mark:['s',3690,0,4,240,85,'Dynerna i Zandvoort']},
  italy:{gp:'Italiens',stad:'Monza',dron:[3680,4320,'Ascari'],mark:['s',2500,0,4,330,120,'Kungliga parken i Monza']},
  madrid:{gp:'Spaniens',stad:'Madrid',dron:[2430,3080,'La Monumental'],mark:['s',2731,-60,4,250,100,'La Monumental']},
  azerbaijan:{gp:'Azerbajdzjans',stad:'Baku',dron:[2560,3080,'Slottet i gamla stan'],mark:['p','torn',0,14,210,95,'Gamla stan i Baku']},
  singapore:{gp:'Singapores',stad:'Singapore',dron:[2720,3330,'Runt Marina Bay'],mark:['p','mbs',0,95,520,210,'Marina Bay']},
  usa:{gp:'USA:s',stad:'Austin',dron:[60,720,'Backen upp till kurva 1'],mark:['p','torn',0,38,230,90,'Circuit of the Americas']},
  mexico:{gp:'Mexikos',stad:'Mexico City',dron:[3560,4200,'Foro Sol'],mark:['s',3860,-60,8,250,100,'Foro Sol']},
  brazil:{gp:'São Paulos',stad:'São Paulo',dron:[180,840,'Senna-S'],mark:['s',1640,60,3,300,120,'Interlagos']},
  lasvegas:{gp:'Las Vegas',stad:'Las Vegas',dron:[4030,4760,'Las Vegas Boulevard'],mark:['p','sph',0,34,250,85,'Las Vegas']},
  qatar:{gp:'Qatars',stad:'Lusail',dron:[3640,4330,'Kurva 12 till 14'],mark:['s',820,0,4,270,100,'Lusail']},
  abudhabi:{gp:'Abu Dhabis',stad:'Abu Dhabi',dron:[4330,4690,'Under hotellet',5.6],mark:['p','hB',0,22,300,85,'Yas Marina']}
};
const riInst=()=>tvSet().intro||'hel', riPa=()=>riInst()!=='av'&&typeof r3Ok==='function'&&r3Ok()&&typeof BD!=='undefined'&&!!BD[track().id]&&!!RIB[track().id];
const riSteg=(a,b,x)=>{ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }, riMix=(a,b,t)=>a+(b-a)*t, riTid=t=>{ if(!t||t>900) return ''; const m=Math.floor(t/60), s=t-m*60; return (m?m+':':'')+(m&&s<10?'0':'')+s.toFixed(3); };
const riTal=(x,d=0)=>x.toLocaleString('sv-SE',{minimumFractionDigits:d,maximumFractionDigits:d});

// ---------------------------------------------------------------- scenen
function riKlipp(){ // alla bilar på sina startplatser. t < -20 stilla · runt 0 starten · från 100 formationsvarvet
  const T=r3Track(track().id), G=[...RACE.cars].sort((a,b)=>a.gridPos-b.gridPos), C={T,type:'intro',e:{type:'intro',a:G[0].id,t:0},cars:[],shots:[],start:1,klar:1e9,k:T.cor[0],sg:1,hw:T.hw,G}; if(T.ny) r3Smal(T);
  // en bit av banan utan broar och utan tvära kurvor till formationsvarvet
  const over=(T.ny&&T.ny.br||[]).map(b=>b[0]*T.ds); let bs=0,bv=1e9; for(let s=500;s<T.LEN-100;s+=40){ let v=0; for(let d=-60;d<=330;d+=15){ const i=((Math.round((s+d)/T.ds)%T.N)+T.N)%T.N; v+=Math.max(0,Math.abs(T.kap[i])-.004)*60; } over.forEach(o=>{ if(o>s-70&&o<s+340) v+=3; }); r3Tun(T.ny||{}).forEach(t=>{ if(t[1]*T.ds>s-300&&t[0]*T.ds<s+360) v+=9; }); if(v<bv){ bv=v; bs=s; } } C.form=bs; const V=34;
  G.forEach((c,i)=>{ const g0=r3GridS(i), lg=r3GridL(T,i), rd=seeded(hashStr(c.id+'ri')); rd(); const re=.17+rd()*.16, ac=10.6+rd()*1.1, f=rd()*6.3; C.cars.push({id:c.id,rk:i,hero:i<4||D(c.id).team===S.teamId,sida:(i%2?1:-1)*T.pits*9,s:t=>t<-20?g0:t<60?g0+.5*ac*Math.pow(Math.max(0,t-re),2):bs+V*(t-100)-i*17,l:(t,s)=>t<60?lg:clamp(T.f(T.lin,s)*.35+Math.sin(t*2.15+f+i*.8)*Math.min(2.4,T.Ws(s)*.42),-T.Ws(s)+1.3,T.Ws(s)-1.3),spinS:[.12,.9]}); }); return C;
}
function riFolk(C){ // mekaniker, däckvärmare, vagnar och paraplyer runt bilarna på griden
  const T=C.T, g=new THREE.Group(), P=[],V=[],K=[],U=[], fc=S.fc, varm=fc&&fc.raceS&&fc.raceS.temp>=28, regn=R3W.rain>.1, B=(L,x,y,z,sx,sy,sz,rx=0,ry=0,rz=0)=>L.push([new THREE.BoxGeometry(1,1,1),'#ffffff',r3M(x,y,z,sx,sy,sz,rx,ry,rz)]), hud=['#e2b596','#c98f68','#8d5a3b','#efcbb0','#5f3b28'];
  C.G.forEach((c,i)=>{ const s0=r3GridS(i), lg=r3GridL(T,i), ut=Math.sign(lg)||1, t=TEAMS.find(x=>x.id===D(c.id).team)||myTeam(), col='#'+new THREE.Color(t.color).lerp(new THREE.Color('#15171c'),.38).getHexString(), rd=seeded(hashStr(c.id+'folk')); rd(); const at=(dx,dl)=>{ const p=T.at(s0+dx,lg+dl), a=Math.atan2(-p.tz,p.tx); return {x:p.x,y:p.y||0,z:p.z,a}; };
    [[1.75,1.55],[-1.55,1.6],[-.1,1.5],[-3.35,.55],[-3.5,-.5]].forEach(([dx,dl],k)=>{ if(k===2&&rd()<.3) return; const p=at(dx+(rd()-.5)*.3,ut*dl+(rd()-.5)*.2), mot=k<3?(ut>0?Math.PI/2:-Math.PI/2):0; P.push({...p,r:p.a+mot+(rd()-.5)*.7,c:col,h:.95+rd()*.09,v:rd()<2?1:-1,hy:hud[Math.floor(rd()*5)]}); });
    [[1.7,.81],[1.7,-.81],[-1.7,.765],[-1.7,-.765]].forEach(([dx,dl],k)=>{ const p=at(dx,dl); V.push({...p,r:p.a,c:t.color,k:k<2?1:1.08}); }); const q=at(-2.7,ut*2.0); K.push({...q,r:q.a,c:col}); if(varm||regn){ const u=at(-.15,0); U.push({...u,r:u.a+rd()*6,c:t.color}); } });
  const M=(L0,L,f,o={},fk='c')=>{ if(!L.length) return; const m=new THREE.InstancedMesh(r3MergeG(L0),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,...o}),L.length), A=new THREE.Matrix4(), q=new THREE.Quaternion(), e=new THREE.Euler(), c=new THREE.Color(); L.forEach((p,i)=>{ q.setFromEuler(e.set(0,p.r,0)); const [y,sk]=f(p); A.compose(new THREE.Vector3(p.x,p.y+y,p.z),q,new THREE.Vector3(...sk)); m.setMatrixAt(i,A); m.setColorAt(i,c.set(fk?p[fk]:'#ffffff')); }); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; g.add(m); };
  { // en människa i tre delar: overall i lagets färg, hud och resten. x framåt, z åt sidan
    const ov=[],hy=[],sv=[], rot=(L,p,q,r0,r1,c='#ffffff',n=8)=>{ const v=new THREE.Vector3(q[0]-p[0],q[1]-p[1],q[2]-p[2]), l=v.length(), m=new THREE.Matrix4().compose(new THREE.Vector3((p[0]+q[0])/2,(p[1]+q[1])/2,(p[2]+q[2])/2),new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),v.normalize()),new THREE.Vector3(1,1,1)); L.push([new THREE.CylinderGeometry(r1,r0,l,n),c,m]); }, kula=(L,p,r,c='#ffffff',s=[1,1,1])=>L.push([new THREE.SphereGeometry(r,10,8),c,r3M(p[0],p[1],p[2],...s)]);
    ov.push([new THREE.LatheGeometry([[.001,.84],[.165,.85],[.16,.98],[.15,1.08],[.175,1.25],[.19,1.38],[.15,1.47],[.07,1.51],[.001,1.52]].map(q=>new THREE.Vector2(...q)),14),'#ffffff',r3M(0,0,0,.68,1,1.12)]);
    [-1,1].forEach(z=>{ rot(ov,[-.01,.5,z*.1],[0,.9,z*.09],.068,.09); rot(ov,[-.04,.1,z*.115],[-.01,.52,z*.1],.056,.068); const ax=[0,1.4,z*.205], ab=z>0?[.06,1.12,z*.27]:[-.03,1.12,z*.255], ha=z>0?[.27,1.16,z*.13]:[.09,.9,z*.24]; kula(ov,ax,.066); rot(ov,ax,ab,.058,.047); kula(ov,ab,.046); rot(ov,ab,ha,.046,.037); kula(hy,ha,.045); sv.push([new THREE.BoxGeometry(.27,.09,.1),'#101114',r3M(.04,.045,z*.115)]); });
    rot(hy,[0,1.48,0],[.01,1.58,0],.052,.05); kula(hy,[.012,1.665,0],.1,'#ffffff',[1,1.22,.88]); sv.push([new THREE.SphereGeometry(.108,12,7,0,6.3,0,1.35),'#1a1c21',r3M(-.006,1.69,0,1.05,1.05,.95)]); sv.push([new THREE.BoxGeometry(.1,.014,.13),'#1a1c21',r3M(.125,1.715,0,1,1,1,0,0,-.12)]); [-1,1].forEach(z=>sv.push([new THREE.CylinderGeometry(.048,.052,.04,12),'#0c0d10',r3M(0,1.665,z*.1,1,1,1,0,1.5708)])); sv.push([new THREE.TorusGeometry(.112,.011,5,14,Math.PI),'#0c0d10',r3M(0,1.68,0,1,1.05,1,1.5708)]); sv.push([new THREE.CylinderGeometry(.166,.17,.045,14),'#101114',r3M(0,.99,0,.7,1,1.12)]);
    const f=p=>[0,[p.h,p.h,p.h*p.v]], ds={side:THREE.DoubleSide}; M(ov,P,f,ds); M(hy,P,f,{...ds,roughness:.65},'hy'); M(sv,P,f,ds,null); }
  { const cy=(r,b,z,c)=>[new THREE.CylinderGeometry(r,r,b,24),c,r3M(0,0,z,1,1,1,0,1.5708)], f=p=>[.386,[1,1,p.k]]; M([cy(.384,.42,0,'#15161a'),cy(.12,.43,0,'#2b2d33')],V,f,{roughness:.95},null); M([cy(.389,.07,.13,'#ffffff'),cy(.389,.07,-.13,'#ffffff')],V,f,{roughness:.8}); }
  { const f=()=>[0,[1,1,1]], L=[], L2=[]; B(L,0,.52,0,.95,.62,.52); M(L,K,f,{roughness:.5}); B(L2,0,.86,0,.99,.06,.56); B(L2,.2,1.08,0,.34,.4,.06); [.38,.55,.7].forEach(y=>B(L2,0,y,0,.86,.012,.535)); [-.36,.36].forEach(x=>[-.2,.2].forEach(z=>L2.push([new THREE.CylinderGeometry(.1,.1,.05,10),'#ffffff',r3M(x,.1,z,1,1,1,0,1.5708)]))); L2.forEach(q=>q[1]='#131418'); M(L2,K,f,{roughness:.6},null); }
  M([[new THREE.ConeGeometry(1.05,.34,8,1,true),'#ffffff',r3M(0,2.32,0)],[new THREE.CylinderGeometry(.018,.018,1.2,6),'#22242a',r3M(0,1.8,0)]],U,()=>[0,[1,1,1]],{side:THREE.DoubleSide,roughness:.7}); return g;
}
// fri sikt från P till Q över hus, läktare och träd (höjder över marken)
function riSikt(O,P,Q){ const dx=Q[0]-P[0],dz=Q[2]-P[2],L2=dx*dx+dz*dz||1,L=Math.sqrt(L2); for(const b of O){ const ex=b[0]-P[0],ez=b[1]-P[2],u=(ex*dx+ez*dz)/L2; if(u<-.02||u>.86) continue; if(Math.abs(ex*dz-ez*dx)/L<b[2]+1.5){ const y=riMix(P[1],Q[1],clamp(u,0,1)); if(y<b[3]+1.5&&!(b[4]>y)) return 0; } } return 1; }
function riBana(T,W){ // helikoptern: bästa startvinkel, riktning och höjd runt en punkt
  const O=W.obs.filter(b=>b[3]>7), H=(x,z)=>T.H?T.H(x,z):0;
  return (x,z,fh,R,alt,svep,o={})=>{ const y0=H(x,z), sd=W.sky.userData.sd, al=Math.atan2(sd.z,sd.x); let best=null,bv=-1e9; for(const kA of [1,1.3,1.7,2.3]) for(let a=0;a<18;a++) for(const d of [1,-1]){ const a0=a*.349; let v=-(kA-1)*2.2; for(let q=0;q<=6;q++){ const u=q/6, w=a0+d*svep*u, r=R*riMix(o.r0||1,o.r1||1,u), h=alt*kA*riMix(o.h0||1,o.h1||1,u), p=[x+Math.cos(w)*r,h,z+Math.sin(w)*r]; if(O.some(b=>Math.hypot(b[0]-p[0],b[1]-p[2])<b[2]+16&&h<b[3]+12&&!(b[4]>h+8))) v-=8; v+=riSikt(O,p,[x,fh+4,z]); v+=.22*Math.cos(w-al)*(W.M.natt?0:1); if(o.ax) v+=o.ax[1]*Math.abs(Math.cos(w-o.ax[0])); } if(v>bv){ bv=v; best={a0,d,kA}; } }
    return u=>{ const k=u, w=best.a0+best.d*svep*k, r=R*riMix(o.r0||1,o.r1||1,k), px=x+Math.cos(w)*r, pz=z+Math.sin(w)*r; return {p:[px,Math.max(y0+alt*best.kA*riMix(o.h0||1,o.h1||1,k),H(px,pz)+14),pz],q:[x,y0+fh,z],f:o.f||42}; }; };
}
function riPlan(C,W,lage){
  const T=C.T, B=RIB[T.id], G=C.G, orb=riBana(T,W), A=(s,l)=>{ const p=T.at(s,l); return {x:p.x,y:p.y||0,z:p.z}; }, pk=T.ny&&T.ny.pk||{}, L=[], hel=lage!=='kort', my=myTeam().drivers.filter(id=>G.some(c=>c.id===id)).sort((a,b)=>G.findIndex(c=>c.id===a)-G.findIndex(c=>c.id===b));
  let cx=0,cz=0,x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(let i=0;i<T.N;i++){ x0=Math.min(x0,T.X[i]); x1=Math.max(x1,T.X[i]); z0=Math.min(z0,T.Z[i]); z1=Math.max(z1,T.Z[i]); } cx=(x0+x1)/2; cz=(z0+z1)/2; const stor=Math.max(x1-x0,z1-z0);
  const del=(n,takt,o)=>L.push({n,d:takt*RIT,t:-30,stilla:1,langt:1.5,solR:3,folk:1,pub:.2,...o});
  // 1. inflygning
  { let sx=0,sz=0,sm=0; for(let i=0;i<T.N;i+=3){ const x=T.X[i]-cx, z=T.Z[i]-cz; sx+=x*x; sz+=z*z; sm+=x*z; } const ax=.5*Math.atan2(2*sm,sx-sz), av=Math.sqrt((sx-sz)**2+4*sm*sm)/(sx+sz), f0=orb(cx,cz,0,clamp(stor*.55,380,820),clamp(stor*.23,150,320),.5,{r0:1.3,r1:.84,h0:1.3,h1:.84,f:46,ax:[ax,av*1.3]}), f=u=>({...f0(u),vrid:.11,vup:-.035}); del('titel',3,{cam:f,m:0,langt:2.4}); }
  if(hel){ // 2. landmärket
    const m=B.mark, c=m[0]==='s'?A(m[1],m[2]):m[0]==='p'&&pk[m[1]]?(q=>Array.isArray(q[0])?{x:q[0][0],z:q[0][1]}:{x:q[0],z:q[1]})(pk[m[1]]):m[0]==='w'?{x:m[1],z:m[2]}:{x:cx,z:cz}; del('plats',3,{cam:orb(c.x,c.z,m[3],m[4],m[5],.62,{r0:1.08,r1:.92,f:40}),m:3,langt:1.8,txt:m[6]});
    // 3. låg flygning genom den mest kända delen
    const [a,b,nm,lag]=B.dron, over=(W.over||[]).map(([s,ty])=>[s,ty==='g'?0:ty==='h'?13:4]), mj=(s,w)=>{ let x=0,y=0,z=0; for(let k=-3;k<=3;k++){ const p=T.at(s+k*w,0); x+=p.x/7; y+=(p.y||0)/7; z+=p.z/7; } return [x,y,z]; }, hj=s=>{ if(lag) return lag; let h=12.5; over.forEach(([o,x])=>{ let d=s-o; d-=Math.round(d/T.LEN)*T.LEN; h=Math.max(h,12.5+x*Math.exp(-d*d/2600)*1.15); }); return h; };
    del('kurva',4,{cam:(u,t)=>{ const s=riMix(a,b,u*.94+.06*u*u), p=mj(s,7), h=hj(s), q=mj(s+58,8), i=((Math.round((s+20)/T.ds)%T.N)+T.N)%T.N; return {p:[p[0],p[1]+h,p[2]],q:[q[0],q[1]+1.5,q[2]],f:62,rull:clamp(T.ks[i]*7,-.16,.16),s}; },m:6,txt:nm,sol:0,solR:2.6});
    // 4. banan uppifrån med fakta
    del('fakta',4,{cam:orb(cx,cz,-30,clamp(stor*.5,360,760),clamp(stor*.52,420,800),.3,{f:48}),m:10,langt:2.6});
  }
  // 5. ner mot griden, vädret
  const hinder=u=>{ const k=riSteg(0,1,u), p=A(riMix(86,24,k),T.pits*-1*riMix(10,1.5,k)), y=riMix(38,8.6,k); return W.obs.some(b=>Math.hypot(b[0]-p.x,b[1]-p.z)<Math.min(b[2],40)&&y<b[3]+2&&!(b[4]>y+2)); }, bak=(W.over||[]).some(([s,ty])=>ty!=='g'&&s>14&&s<110)||[0,.2,.4,.5,.6,.7,.8,.9,1].some(hinder); // står en byggnad i vägen kommer kameran bakifrån i stället
  RI.bak=bak; if(hel) del('vader',3,{cam:bak?u=>{ const k=riSteg(0,1,u), p=A(riMix(-262,-196,k),T.pits*-1*riMix(8,1,k)), q=A(riMix(-120,-150,k),0); return {p:[p.x,p.y+riMix(40,9.5,k),p.z],q:[q.x,q.y+1,q.z],f:riMix(50,46,k)}; }:u=>{ const k=riSteg(0,1,u), s=riMix(86,24,k), p=A(s,T.pits*-1*riMix(10,1.5,k)), q=A(-46,0); return {p:[p.x,p.y+riMix(38,8.6,k),p.z],q:[q.x,q.y+1,q.z],f:riMix(50,42,k)}; },m:14,solR:2.2,pub:.3});
  // 6. startgriden rad för rad: första raden får två takter
  const rad=x=>clamp(Math.floor(x)-1,0,10);
  if(hel) del('grid',12,{cam:(u,t)=>{ const k=t/RIT-1.45, r=.5*(k+Math.sqrt(k*k+.7)), s=7.8-16*Math.min(r,10.4), p=A(s,0), q=A(s-14.5,0); return {p:[p.x,p.y+2.9,p.z],q:[q.x,q.y+.1,q.z],f:46}; },rad:t=>rad(t/RIT),m:17,langt:1,solR:1,pub:.34});
  del('tavla',3,{cam:u=>{ const s=riMix(-64,-104,u), p=A(s,0), q=A(s-26,0); return {p:[p.x,p.y+46,p.z],q:[q.x,q.y,q.z],f:50}; },m:29,solR:2.4,pub:.34});
  // 7. dina förare
  if(hel) my.forEach((id,n)=>{ const i=G.findIndex(c=>c.id===id), s=r3GridS(i), l=r3GridL(T,i), sg=-Math.sign(l)||1; del('mitt',2,{cam:u=>{ const p=A(s+riMix(7.4,5.2,u),l+sg*riMix(1.6,3.1,u)), q=A(s+.3,l+sg*.1); return {p:[p.x,p.y+riMix(1.55,1.15,u),p.z],q:[q.x,q.y+.62,q.z],f:40,vrid:.2}; },id,m:32+n*2,langt:1,solR:.6,pub:.34}); });
  // 8. ställningen, när säsongen har kommit igång
  if(hel&&S.round>0&&Object.values(S.drivers).some(d=>d.points>0)) del('vm',3,{cam:u=>{ const l0=r3GridL(T,0), p=A(riMix(5.4,3.4,u),l0-Math.sign(l0)*riMix(.4,2.6,u)), q=A(-13,l0*.2); return {p:[p.x,p.y+riMix(.7,1.15,u),p.z],q:[q.x,q.y+.85,q.z],f:44,vrid:.17}; },m:36,langt:1,solR:1.3,pub:.36});
  // 9. formationsvarvet: helikopter, sedan precis framför ledaren
  if(hel){ const f=C.form; del('form',2,{t:100,stilla:0,folk:0,ljud:1,cam:(u,t)=>{ const s=f+34*t, p=A(s+34,riMix(-9,7,u)), q=A(s-20,0); return {p:[p.x,p.y+riMix(24,17,u),p.z],q:[q.x,q.y+.5,q.z],f:44}; },m:39,solR:2.2}); del('form',2,{t:100+2*RIT,stilla:0,folk:0,ljud:1,kvar:1,cam:(u,t)=>{ const s=f+34*(t+2*RIT), p=A(s+riMix(17,11.5,u),riMix(1.6,-1.2,u)), q=A(s-9,0); return {p:[p.x,p.y+riMix(2.6,1.7,u),p.z],q:[q.x,q.y+.6,q.z],f:46}; },m:41,langt:1,solR:1.7}); }
  // 10. ljusen
  if(tvSet().start){ const hall=.55+Math.random()*1.35, in_=-(hall+4+1.5); C.tand=(i,t)=>t<0&&t>-(hall+4-i); C.hall=hall; const pol=r3GridL(T,0);
    del('ljus',1,{d:-in_-hall-1.1,t:in_,stilla:0,folk:0,ljud:1,m:null,cam:u=>{ const p=A(riMix(-22,-19.5,u),riMix(0,pol*.35,u)), q=A(9,0); return {p:[p.x,p.y+riMix(2.3,1.7,u),p.z],q:[q.x,q.y+4.1,q.z],f:riMix(44,38,u)}; },langt:1,solR:1.2,pub:.42}); const t2=-hall-1.1;
    del('ljus',1,{d:hall+1.1+(typeof l3Med==='function'&&l3Med()&&l3Kan()?.05:2.5),t:t2,stilla:0,folk:0,ljud:1,kvar:1,m:null,cam:(u,t)=>{ const p=A(7.4,-T.pits*(T.W(7)-.5)), q=A(-19,r3GridL(T,0)*.3), g=riSteg(hall+1.1,hall+3.2,t); return {p:[p.x,p.y+riMix(1.9,1.1,u),p.z],q:[q.x,q.y+.8,q.z],f:riMix(37,56,g)}; },langt:1,solR:1.7,pub:.42}); }
  return L;
}

// ---------------------------------------------------------------- grafiken
function riKarta(T,o={}){ // banan som linje: ritas upp, med start och eventuella kurvnummer
  let x0=1e9,x1=-1e9,z0=1e9,z1=-1e9; for(let i=0;i<T.N;i++){ x0=Math.min(x0,T.X[i]); x1=Math.max(x1,T.X[i]); z0=Math.min(z0,T.Z[i]); z1=Math.max(z1,T.Z[i]); } const k=100/Math.max(x1-x0,z1-z0), X=x=>((x-x0)*k+8), Z=z=>((z-z0)*k+8), w=(x1-x0)*k+16, h=(z1-z0)*k+16; let d=''; for(let i=0;i<T.N;i+=4) d+=(i?'L':'M')+X(T.X[i]).toFixed(1)+' '+Z(T.Z[i]).toFixed(1); d+='Z'; RI.kx=i=>[X(T.X[i]),Z(T.Z[i])];
  const nr=o.nr&&T.ny&&T.ny.k?T.ny.k.map((i,n)=>{ const a=[-T.tz[i],T.tx[i]], s=T.ks[i]>0?-1:1; return `<text x="${(X(T.X[i])+a[0]*s*5).toFixed(1)}" y="${(Z(T.Z[i])+a[1]*s*5+1.3).toFixed(1)}" style="animation-delay:${(.9+i/T.N*1.9).toFixed(2)}s">${n+1}</text>`; }).join(''):'', a=[-T.tz[0],T.tx[0]];
  return `<svg class="ri-karta" viewBox="0 0 ${w.toFixed(1)} ${h.toFixed(1)}"><path class="u" d="${d}"/><path class="o" pathLength="1" d="${d}"/><line x1="${X(T.X[0])-a[0]*3.4}" y1="${Z(T.Z[0])-a[1]*3.4}" x2="${X(T.X[0])+a[0]*3.4}" y2="${Z(T.Z[0])+a[1]*3.4}"/>${nr}${o.prick?'<circle r="2.6"/>':''}</svg>`;
}
function riKvalTid(id){ const q=S.weekend.quali&&S.weekend.quali.times[id]||[], n=q.length; return n?{t:q[n-1],s:n}:null; }
function riDack(id){ const c=RACE.cars.find(x=>x.id===id), k=COMPOUNDS[c&&c.tyre]; return k?`<span class="ri-dack" style="--dc:${k.c}"><i></i>${{S:'Mjuka',M:'Medium',H:'Hårda',I:'Intermediates',W:'Regndäck'}[c.tyre]||k.n}</span>`:''; }
const riTc=d=>{ const c=teamColor(d.team); return `--tc:${c}`; };
function riKort(c,i,sida){ const d=D(c.id), q=riKvalTid(c.id), p=d.name.split(' '), e=surn(d.name); return `<article class="ri-kort ${sida}${d.team===S.teamId?' min':''}" style="${riTc(d)}"><b class="nr">${i+1}</b><div class="bild">${helmetSVG(d,150)}</div><div class="txt"><small>${p.slice(0,-1).join(' ')||'&nbsp;'}</small><strong>${e}</strong><span>${teamBadge(T(d.team),24)}${T(d.team).name}</span></div><div class="tid"><b>${q?riTid(q.t):'Ingen tid'}</b><small>${q?'Q'+q.s:''}</small>${riDack(c.id)}</div></article>`; }
function riGrafik(P){ // vad som ligger över bilden i varje del
  const C=RI.C, T_=C.T, B=RIB[T_.id], tr=track(), G=C.G;
  if(P.n==='titel') return `<div class="ri-titel"><small>Race ${S.round+1} av ${TRACKS.length}</small><h1><span>${B.gp}</span><span>Grand Prix</span></h1><p>${B.stad} <i></i> ${tr.laps} varv <i></i> Säsongen ${S.season}</p></div>`;
  if(P.n==='plats') return `<div class="ri-skylt"><b>${P.txt}</b><span>${tr.country}</span></div>`;
  if(P.n==='kurva') return `<div class="ri-skylt"><b>${P.txt}</b><span>${B.stad}</span></div><div class="ri-mini">${riKarta(T_,{prick:1})}</div>`;
  if(P.n==='fakta'){ const h=T_.h?Math.round(Math.max(...T_.h)-Math.min(...T_.h)):0, v=Math.round(Math.max(...T_.v)*3.6), k=T_.ny&&T_.ny.k.length, q=riKvalTid(G[0].id), R=[['Banlängd',riTal(R3LEN[T_.id]/1000,3),'km'],['Racedistans',riTal(R3LEN[T_.id]*tr.laps/1000,1),'km'],['Kurvor',k,'st'],['Höjdskillnad',h,'m'],['Toppfart',v,'km/h'],['Poletid',q?riTid(q.t):'–','']]; return `<section class="ri-fakta"><h2>${tr.name}</h2><dl>${R.map(([a,b,c],i)=>`<div style="animation-delay:${.25+i*.16}s"><dt>${a}</dt><dd>${b}<em>${c}</em></dd></div>`).join('')}</dl></section><div class="ri-stor">${riKarta(T_,{nr:1})}</div>`; }
  if(P.n==='vader'){ const f=getFC(), r=S.weekend.weather.rain, m=Math.max(...f.segs.map(s=>s.prob)); return `<section class="ri-vader"><h2>Väder vid start</h2><div class="nu"><strong>${f.raceS.temp}°</strong><p><b>${r>.6?'Kraftigt regn':r>.25?'Regn':r>.05?'Lätt regn':m>55?'Torrt, regn på väg':'Torrt'}</b><span>Asfalt ${f.raceS.track}°</span><span>Vind ${f.wind} km/h</span></p></div><div class="risk"><small>Regnrisk under racet</small><div>${f.segs.map((s,i)=>`<i style="--h:${Math.max(3,s.prob)}%;animation-delay:${.35+i*.07}s"><b>${s.prob}</b></i>`).join('')}</div><p><span>Varv 1</span><span>Varv ${tr.laps}</span></p></div></section>`; }
  if(P.n==='grid') return `<div class="ri-rubrik"><b>Startgrid</b><span>${B.gp} Grand Prix</span></div><div class="ri-rad"></div>`;
  if(P.n==='tavla') return `<section class="ri-tavla"><header><b>Startgrid</b><span>${B.gp} Grand Prix</span></header><ol>${G.map((c,i)=>{ const d=D(c.id), q=riKvalTid(c.id); return `<li class="${i%2?'j':'u'}${d.team===S.teamId?' min':''}" style="${riTc(d)};animation-delay:${(i*.035).toFixed(2)}s"><b>${i+1}</b>${helmetSVG(d,44)}<strong>${surn(d.name)}</strong><span>${T(d.team).short}</span><em>${q?riTid(q.t):''}</em></li>`; }).join('')}</ol></section>`;
  if(P.n==='mitt'){ const d=D(P.id), i=G.findIndex(c=>c.id===P.id), q=riKvalTid(P.id), p0=riKvalTid(G[0].id), pl=driverOrder().findIndex(x=>x.id===P.id)+1; return `<article class="ri-forare" style="${riTc(d)}"><div class="bild">${helmetSVG(d,210)}</div><div class="txt"><small>${teamBadge(T(d.team),30)}${T(d.team).name}</small><strong>${d.name}</strong><ul><li><span>Startar</span><b>P${i+1}</b></li>${q?`<li><span>${i&&p0&&q.s===p0.s?'Efter pole':'Kvaltid'}</span><b>${i&&p0&&q.s===p0.s?'+'+(q.t-p0.t).toFixed(3):riTid(q.t)}</b></li>`:''}<li><span>Däck</span>${riDack(P.id)}</li>${S.round>0?`<li><span>VM</span><b>P${pl}</b></li>`:''}</ul></div></article>`; }
  if(P.n==='vm'){ const O=driverOrder(), V=O.slice(0,5), mitt=O.find(d=>d.team===S.teamId); if(mitt&&!V.includes(mitt)) V.push(mitt); return `<section class="ri-vm"><h2>Förar-VM</h2><ol>${V.map((d,i)=>`<li class="${d.team===S.teamId?'min':''}" style="${riTc(d)};animation-delay:${(.1+i*.09).toFixed(2)}s"><b>${O.indexOf(d)+1}</b>${helmetSVG(d,52)}<strong>${surn(d.name)}</strong><em>${d.points} p</em></li>`).join('')}</ol></section>`; }
  if(P.n==='form') return `<div class="ri-skylt"><b>Formationsvarv</b><span>${B.gp} Grand Prix</span></div>`;
  if(P.n==='ljus') return `<div class="ri-ljus">${'<i></i>'.repeat(5)}</div>`;
  return '';
}

// ---------------------------------------------------------------- uppspelning
function riStart(klar,utan){
  const B=RIB[track().id], el=document.createElement('div'); el.id='ri'; el.className='lad'; el.innerHTML=`<div class="ri-hud"></div><div class="ri-tona"></div><div class="ri-ladda"><small>Sändningen startar</small><b>${B.gp} Grand Prix</b><span></span></div><div class="ri-knappar"><button type="button" data-a="nasta">Nästa</button><button type="button" data-a="ljus">${tvSet().start?'Till startljusen':'Till racet'}</button></div>`; document.body.appendChild(el); document.documentElement.classList.add('ri-pa');
  Object.assign(RI,{on:true,el,klar,utan,R:RACE,C:null,L:null,i:-1,kor:false,mus:null,slutar:false,n:0}); el.querySelector('.ri-knappar').onclick=e=>{ const b=e.target.closest('button'); if(b) b.dataset.a==='nasta'?riNasta():riHoppa(); }; RI.tang=e=>{ if(!RI.on||/INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return; if(e.key==='Escape'){ e.preventDefault(); e.stopImmediatePropagation(); riHoppa(); } else if(e.key==='ArrowRight'||e.key===' '||e.key==='Enter'){ e.preventDefault(); e.stopImmediatePropagation(); riNasta(); } }; document.addEventListener('keydown',RI.tang,true);
  try{ const a=RI.mus=new Audio('intro/racemusik.mp3'); a.preload='auto'; a.volume=0; }catch(e){}
  const ld=el.querySelector('.ri-ladda span'), steg=txt=>new Promise((ok,nej)=>{ if(txt) ld.textContent=txt; setTimeout(()=>RI.el===el&&RI.on?ok():nej(new Error('avbrutet')),24); }), R=RACE;
  steg('Hämtar banan').then(()=>{ RI.C=riKlipp(); return r3Load(RI.C,steg); }).then(()=>steg('Kopplar upp kamerorna')).then(()=>{ { const w=[]; let pt=null; R3W.g.traverse(o=>{ const m=o.material; if(o.isPoints&&m.map) pt=m; else if(m&&m.isMeshStandardMaterial&&m.roughness<=.2) w.push([m,m.envMapIntensity??1]); }); RI.nat={w,pt,ps:pt?pt.size:0,hem:R3.hem.intensity}; } RI.fog=R3.scene.fog.density; R3W.sky.material.uniforms.dm.value.copy(R3.scene.fog.color); RI.folk=riFolk(RI.C); R3.scene.add(RI.folk); RI.L=riPlan(RI.C,R3W,riInst()); el.insertBefore(G3.ren.domElement,el.firstChild); G3.ren.domElement.style.cursor='default'; RI.kor=true; RI.last=performance.now(); riDel(0); el.classList.remove('lad'); RI.raf=requestAnimationFrame(riTick); }).catch(e=>{ if(!RI.on||RI.el!==el||RACE!==R) return; console.warn('Introt',e); R3.fel=R3.fel||/3D|WebGL/i.test(String(e)); riStada(); utan(); });
}
function riDel(i){ // byt till del i
  const P=RI.L[i]; if(!P) return riSlut(); RI.i=i; RI.tt=0; RI.ny=true; const hud=RI.el.querySelector('.ri-hud'); if(!P.kvar){ [...hud.children].forEach(x=>{ x.classList.add('ut'); setTimeout(()=>x.remove(),420); }); const d=document.createElement('div'); d.className='ri-del d-'+P.n; d.innerHTML=riGrafik(P); hud.appendChild(d); RI.d=d; RI.radn=-1; RI.tn=-1; }
  if(i){ const t=RI.el.querySelector('.ri-tona'); t.classList.remove('on'); void t.offsetWidth; if(P.n!=='ljus'||!P.kvar) t.classList.add('on'); }
  const a=RI.mus; if(a){ if(P.m==null) RI.ton=true; else { RI.ton=false; const m=P.m*RIT; if(a.paused||Math.abs(a.currentTime-m)>.14){ try{ a.currentTime=m; }catch(e){} } const p=a.paused&&a.play(); p&&p.catch&&p.catch(()=>{}); } }
  if(P.n==='ljus') RI.el.querySelector('.ri-knappar').innerHTML='<button type="button" data-a="ljus">Hoppa över</button>';
}
function riNasta(){ if(!RI.kor) return; const n=RI.L[RI.i].n; let i=RI.i+1; while(RI.L[i]&&RI.L[i].kvar) i++; n==='ljus'||!RI.L[i]?riSlut():riDel(i); }
function riHoppa(){ if(!RI.kor){ const u=RI.utan; riStada(); return u(); } const j=RI.L.findIndex(p=>p.n==='ljus'); j<0||RI.L[RI.i].n==='ljus'?riSlut():riDel(j); }
function riSlut(){ if(RI.slutar||!RI.on) return; RI.slutar=true; const el=RI.el, k=RI.klar, R=RI.R; el.classList.add('slut'); if(RACE===R) k(); setTimeout(()=>{ if(RI.el===el) riStada(); },380); }
function riStada(){ // ta bort allt efter introt
  cancelAnimationFrame(RI.raf); document.removeEventListener('keydown',RI.tang,true); const a=RI.mus; if(a){ let v=a.volume; const f=()=>{ v-=.06; if(v<=0){ a.pause(); a.src=''; } else { a.volume=v; setTimeout(f,40); } }; f(); } if(RI.folk){ R3.scene&&R3.scene.remove(RI.folk); RI.folk.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); }); } Object.values(R3.cars||{}).forEach(o=>{ const g=o.g||o; if(g.position) g.visible=true; }); RI.el&&RI.el.remove(); document.documentElement.classList.remove('ri-pa'); if(RI.fog&&R3.scene&&R3.scene.fog) riLuft(0); RI.fog=0; Object.assign(RI,{on:false,kor:false,el:null,folk:null,C:null,L:null,mus:null}); G3.w=0; G3.d=0; R3.vp=null; LJ.klipp=null; LJ.skott=null;
}
function riTick(now){
  if(!RI.on) return; RI.raf=requestAnimationFrame(riTick); if(RACE!==RI.R||!RI.el.isConnected||!document.querySelector('.h24')) return riStada(); const dt=Math.min(1.2,Math.max(.001,(now-RI.last)/1000)); RI.last=now; if(RI.slutar) return; try{ riBild(dt,true); }catch(e){ console.warn('Introt',e); const u=RI.utan; riStada(); return u(); }
}
function riBild(dt,spela){ // en bildruta
  let P=RI.L[RI.i]; if(spela&&!RI.ny) RI.tt+=dt; if(RI.tt>=P.d){ riDel(RI.i+1); if(RI.slutar) return; P=RI.L[RI.i]; } const first=RI.ny, tt=RI.tt, u=clamp(tt/P.d,0,1), C=RI.C; RI.ny=false; const v=P.cam(u,tt), t=P.stilla?P.t:P.t+tt, el=RI.el, ledare=C.cars[0].id;
  const sh=RI.sh={cam:{k:'fri',v},t0:P.t,t1:P.t+P.d,sp:1,f:[ledare],stilla:P.stilla,langt:P.langt,solR:P.solR,sol:{x:v.q[0],y:v.q[1],z:v.q[2]}}; if(P.n==='kurva'){ const a=(v.p[0]+v.q[0])/2, b=(v.p[2]+v.q[2])/2; sh.sol={x:a,y:v.q[1],z:b}; } C.shots=[sh]; { const hojd=v.p[1]-(C.T.H?C.T.H(v.p[0],v.p[2]):0), k=riSteg(25,110,hojd); riLuft(k); } RI.t=t; RI.folk.visible=!!P.folk;
  r3Size(el.clientWidth,el.clientHeight); r3Frame(C,sh,t,Math.min(dt,.05),first); riHud(P,tt,t,v); riLjud(dt,P);
  RI.n++; if(!first&&RI.n>10&&dt<.4){ R3.ms=R3.ms*.94+dt*1000*.06; if(RI.n>45&&R3.ms>30&&R3.q>.5){ R3.q=R3.q>.8?.72:.5; R3.ms=16; RI.n=0; } }
}
function riLuft(k){ // högt upp: mindre dis, och på natten mer sken från banan och staden
  const n=RI.nat, natt=R3W.M.natt; R3.scene.fog.density=RI.fog*(1-(.48+.3*Math.min(1,R3W.rain*1.6))*k); R3W.sky.material.uniforms.dk.value=k*.92; if(!n) return; R3.hem.intensity=n.hem*(natt?1+1.5*k:1); if(n.pt) n.pt.size=n.ps*(natt?1+1.7*k:1); if(natt) n.w.forEach(([m,e])=>m.envMapIntensity=e*(1-.93*k));
}
function riHud(P,tt,t,v){ const d=RI.d; if(!d) return;
  if(P.n==='grid'){ const r=P.rad(tt); if(r!==RI.radn){ RI.radn=r; const G=RI.C.G, a=G[r*2], b=G[r*2+1], e=d.querySelector('.ri-rad'), vA=RI.C.T.pits<0; e.innerHTML=(a?riKort(a,r*2,vA?'v':'h'):'')+(b?riKort(b,r*2+1,vA?'h':'v'):''); } }
  if(P.n==='kurva'){ const c=d.querySelector('circle'), T=RI.C.T, i=((Math.round(v.s/T.ds)%T.N)+T.N)%T.N, p=RI.kx(i); c&&(c.setAttribute('cx',p[0]),c.setAttribute('cy',p[1])); }
  if(P.n==='ljus'){ let n=0; for(let i=0;i<5;i++) if(RI.C.tand(i,t)) n++; if(t>=0) n=0; if(n!==RI.tn){ const f=RI.tn; RI.tn=n; d.querySelectorAll('.ri-ljus i').forEach((x,i)=>x.classList.toggle('on',i<n)); if(n>f&&n) tvBeep(620,.14,.09,'square'); if(t>=0&&f>0) d.querySelector('.ri-ljus').classList.add('go'); } }
}
function riLjud(dt,P){ // musik, publik och motorer
  const s=tvSet(), a=RI.mus; if(a){ const mal=!s.on||RI.ton?0:(s.mus??.7)*.85; a.volume=clamp(a.volume+(mal-a.volume)*(1-Math.exp(-dt*(RI.ton?1.5:6))),0,1); if(RI.ton&&a.volume<.01&&!a.paused) a.pause(); }
  const c=TV.ctx; if(!c||!LJ.klar) return; if(c.state==='suspended') c.resume(); const T0=c.currentTime; TV.master.gain.setTargetAtTime(s.on?1:0,T0,.1); LJ.mot.gain.setTargetAtTime(s.eng*2.7*(P.n==='form'?.62:1),T0,.15); LJ.fx.gain.setTargetAtTime(1,T0,.15);
  if(P.ljud){ const r=REPLAY; REPLAY={r3:{C:RI.C,i:0,t:RI.t}}; try{ ljRepris(Math.min(dt,.05)); } finally{ REPLAY=r; } } else { ljTyst(); ljSatt(LJ.skrik,0); ljSatt(LJ.grus,0); ljSatt(LJ.vind,P.n==='kurva'?.05:.015); } ljPublik(P.pub);
}

// ---------------------------------------------------------------- inkoppling
r3Cam=(function(orig){ return function(C,sh,t,dt,first){ if(sh.cam.k!=='fri') return orig(C,sh,t,dt,first); const v=sh.cam.v, cam=R3.cam, k=R3.clk; cam.position.set(...v.p); cam.up.set(0,1,0); cam.lookAt(v.q[0]+Math.sin(k*.9)*.04,v.q[1]+Math.sin(k*1.3)*.03,v.q[2]); if(v.rull) cam.rotateZ(-v.rull); if(v.vrid) cam.rotateY(v.vrid); if(v.vup) cam.rotateX(v.vup); if(Math.abs(cam.fov-v.f)>.01||cam.aspect!==R3.asp){ cam.fov=v.f; cam.aspect=R3.asp; cam.updateProjectionMatrix(); } cam.updateMatrixWorld(); if(RI.C===C){ const g=R3.cars, d2=o=>(o.position.x-v.p[0])**2+(o.position.z-v.p[2])**2; C.cars.forEach(c=>{ const o=g[c.id]&&(g[c.id].g||g[c.id]); if(o&&o.position) o.visible=d2(o)<176400; }); if(RI.folk&&RI.sh&&RI.L){ const m=C.T.at(-85,0); RI.folk.visible=!!RI.L[RI.i].folk&&(m.x-v.p[0])**2+(m.z-v.p[2])**2<211600; } } R3.tg=new THREE.Vector3(...v.q); R3.P=cam.position.clone(); R3.fov=v.f; r3TunnelVis(C,sh); }; })(r3Cam);
tvStart=(function(orig){ return function(){ if(!document.querySelector('.h24')||!RACE||RACE.lap>0||RACE.fastSim||RACE.ri||!riPa()) return orig(); const R=RACE; R.ri=1; R.hold=true; riStart(()=>{ R.hold=false; },()=>{ if(RACE===R) orig(); }); }; })(tvStart);
startRace=(function(orig){ return function(){ if(RI.on) riStada(); const r=orig.apply(this,arguments); try{ if(RACE&&riPa()&&document.querySelector('.h24')) RACE.hold=true; }catch(e){} return r; }; })(startRace);
tvEngine=(function(orig){ return function(dt){ if(RI.on) return; return orig(dt); }; })(tvEngine);
drawMap=(function(orig){ return function(cv){ if(RI.on&&!RI.slutar) return; return orig(cv); }; })(drawMap);
[['simToEnd',f=>simToEnd=f],['closeWeekend',f=>closeWeekend=f]].forEach(([n,set])=>{ const o=n==='simToEnd'?simToEnd:closeWeekend; set(function(){ if(RI.on) riStada(); return o.apply(this,arguments); }); });
document.addEventListener('visibilitychange',()=>{ if(!RI.on||!RI.mus) return; if(document.hidden) RI.mus.pause(); else if(RI.kor&&!RI.ton){ RI.last=performance.now(); const P=RI.L[RI.i]; try{ RI.mus.currentTime=P.m*RIT+RI.tt; RI.mus.play().catch(()=>{}); }catch(e){} } });
tvPanel=(function(orig){ return function(){ orig(); const p=document.getElementById('tvset'); if(!p) return; const s=tvSet(), v=riInst(), sl=p.querySelectorAll('.sl'); sl.length&&sl[sl.length-1].insertAdjacentHTML('afterend',`<div class="sl"><b>Musik före racet</b><input type="range" min="0" max="1" step=".05" value="${s.mus??.7}" oninput="tvOpt('mus',+this.value)"></div>`); p.insertAdjacentHTML('beforeend',`<div class="ri-val"><span><b>Sändning före racet</b><small>Banan, griden och formationsvarvet</small></span><div class="seg">${[['hel','Hel'],['kort','Kort'],['av','Av']].map(([k,t])=>`<button type="button" class="${v===k?'on':''}" onclick="tvOpt('intro','${k}');this.parentNode.querySelectorAll('button').forEach(b=>b.classList.toggle('on',b===this))">${t}</button>`).join('')}</div></div>`); }; })(tvPanel);
