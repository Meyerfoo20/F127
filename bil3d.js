// ================= F1 27 Manager – 3D-bilen =================
// Bilen byggs helt i kod (inga modellfiler). Formen ändras med koncept och med varje ny specifikation.
// Lägen: studio · explosion · röntgen · vindtunnel · prestanda.  Biblioteket three.js (MIT) ligger lokalt i lib/.

const G3 = { ok:null, el:null, mode:'studio', sel:null, hov:null, yaw:-.62, pit:.2, dist:7.4, tx:0, ty:.42, tz:0, goal:null, ex:0, exT:0, spin:true, t:0, key:'', q:1 };
let _g3Load=null;
function g3Load(){ return _g3Load||(_g3Load=new Promise((res,rej)=>{ if(window.THREE) return res(); const s=document.createElement('script'); s.src='lib/three.min.js'; s.onload=res; s.onerror=rej; document.head.appendChild(s); })); }

// vilka delar som syns i 3D och var etiketten sitter
const G3P = {
  fw:   {at:[2.45,.2,.55],  cam:[-.95,.24,3.5,[2.15,.25,.1]]},
  chas: {at:[1.15,.66,0],   cam:[-.62,.42,4.3,[.85,.5,0]]},
  susp: {at:[1.7,.42,.42],  cam:[-1.2,.34,3.0,[1.6,.4,.35]]},
  brk:  {at:[1.72,.36,.84], cam:[-.4,.14,3.0,[1.7,.36,.5]]},
  sp:   {at:[.25,.6,.62],   cam:[-.42,.34,3.9,[-.15,.45,.2]]},
  floor:{at:[-.45,.08,.78], cam:[-.3,.14,4.5,[-.3,.25,.3]]},
  rel:  {at:[-.25,.55,.42], cam:[-.35,.46,3.5,[-.1,.42,.2]]},
  ers:  {at:[-.9,.66,.1],   cam:[.35,.55,3.7,[-.7,.42,0]]},
  rw:   {at:[-2.25,.93,0],  cam:[.85,.26,3.7,[-2.0,.62,0]]}
};

// ---------------------------------------------------------------- geometrihjälpare
function g3Cat(a,b,c,d,t){ const t2=t*t,t3=t2*t; return .5*((2*b)+(-a+c)*t+(2*a-5*b+4*c-d)*t2+(-a+3*b-3*c+d)*t3); }
// kropp av tvärsnitt längs x: {x,y,z,w,u,l,n,uc}  u/l = höjd upp/ned, n = kantighet, uc = underskärning
function g3Loft(st,{seg=36,sub=7,capF=true,capB=true}={}){
  const R=[], K=['x','y','z','w','u','l','n','uc'], S0=st.map(s=>({z:0,n:2.4,uc:0,...s}));
  for(let i=0;i<S0.length-1;i++){ const A=S0[Math.max(0,i-1)],B=S0[i],C=S0[i+1],E=S0[Math.min(S0.length-1,i+2)]; for(let j=0;j<sub;j++){ const o={}; K.forEach(k=>o[k]=g3Cat(A[k],B[k],C[k],E[k],j/sub)); o.w=Math.max(.002,o.w); o.u=Math.max(.002,o.u); o.l=Math.max(.002,o.l); R.push(o); } }
  R.push({...S0[S0.length-1]});
  const pos=[], uv=[], ix=[], x0=Math.min(...R.map(r=>r.x)), x1=Math.max(...R.map(r=>r.x));
  R.forEach(r=>{ for(let k=0;k<=seg;k++){ const th=-Math.PI/2+k/seg*Math.PI*2, c=Math.cos(th), s=Math.sin(th), e=2/r.n; let pz=Math.sign(c)*Math.pow(Math.abs(c),e)*r.w, py=Math.sign(s)*Math.pow(Math.abs(s),e); if(py<0) pz*=1-r.uc*Math.abs(py); pos.push(r.x,r.y+py*(py>0?r.u:r.l),r.z+pz); uv.push((r.x-x0)/(x1-x0),k/seg); } });
  const n=seg+1; for(let i=0;i<R.length-1;i++) for(let k=0;k<seg;k++){ const a=i*n+k,b=a+1,c=a+n,d=c+1; ix.push(a,b,c,b,d,c); }
  const cap=(i,rev)=>{ const r=R[i], c=pos.length/3; pos.push(r.x,r.y,r.z); uv.push((r.x-x0)/(x1-x0),.5); for(let k=0;k<seg;k++){ const a=i*n+k,b=a+1; rev?ix.push(c,b,a):ix.push(c,a,b); } };
  const asc=R[1].x>R[0].x; if(!asc) for(let i=0;i<ix.length;i+=3){ const t=ix[i+1]; ix[i+1]=ix[i+2]; ix[i+2]=t; }
  if(capF) cap(0,!asc); if(capB) cap(R.length-1,asc);
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals();
  // jämna ut skarven
  const N=g.attributes.normal; for(let i=0;i<R.length;i++){ const a=i*n,b=a+seg; const v=[N.getX(a)+N.getX(b),N.getY(a)+N.getY(b),N.getZ(a)+N.getZ(b)], l=Math.hypot(...v)||1; [a,b].forEach(q=>N.setXYZ(q,v[0]/l,v[1]/l,v[2]/l)); }
  return g;
}
// vinge: vingprofil svept i sidled. f(s) med s i [-1,1] → {x,y,z,c,a,t,k}  (c korda, a vinkel, t tjocklek, k välvning)
function g3Wing(f,n=28,m=11){
  const pos=[],uv=[],ix=[], prof=[]; for(let i=0;i<m;i++){ const u=i/(m-1); prof.push([u,1]); } for(let i=m-2;i>0;i--){ prof.push([i/(m-1),-1]); }
  const M=prof.length; for(let i=0;i<=n;i++){ const s=-1+2*i/n, o=f(s), ca=Math.cos(o.a), sa=Math.sin(o.a); prof.forEach(([u,sd])=>{ const th=o.t*(1.5*Math.sqrt(u)-.65*u-1.75*u*u+.9*u*u*u)*.9, cam=-o.k*4*u*(1-u), px=u*o.c, py=(cam+sd*th)*o.c; pos.push(o.x-(px*ca+py*sa),o.y+(px*sa-(-py)*ca),o.z); uv.push(u,i/n); }); }
  for(let i=0;i<n;i++) for(let k=0;k<M;k++){ const a=i*M+k,b=i*M+(k+1)%M,c=a+M,d=b+M; ix.push(a,b,c,b,d,c); }
  [0,n].forEach(i=>{ const c=pos.length/3; let x=0,y=0,z=0; for(let k=0;k<M;k++){ x+=pos[(i*M+k)*3]/M; y+=pos[(i*M+k)*3+1]/M; z=pos[(i*M+k)*3+2]; } pos.push(x,y,z); uv.push(.5,.5); for(let k=0;k<M;k++){ const a=i*M+k,b=i*M+(k+1)%M; i?ix.push(c,a,b):ix.push(c,b,a); } });
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); return g;
}
// platta: kontur i (x,y) extruderad i sidled, med valfri böjning
function g3Plate(pts,th,z,bend){
  const s=new THREE.Shape(); pts.forEach((p,i)=>i?(p.length>2?s.quadraticCurveTo(p[2],p[3],p[0],p[1]):s.lineTo(p[0],p[1])):s.moveTo(p[0],p[1])); s.closePath();
  const g=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:.004,bevelSize:.004,bevelSegments:1,curveSegments:10}); const P=g.attributes.position; for(let i=0;i<P.count;i++){ const x=P.getX(i),y=P.getY(i); P.setZ(i,P.getZ(i)+z+(bend?bend(x,y):0)); } g.computeVertexNormals(); return g;
}
function g3Flat(pts,y,th,lift){ const s=new THREE.Shape(); pts.forEach((p,i)=>i?s.lineTo(p[0],p[1]):s.moveTo(p[0],p[1])); s.closePath(); const g=new THREE.ExtrudeGeometry(s,{depth:th,bevelEnabled:true,bevelThickness:.005,bevelSize:.008,bevelSegments:2,curveSegments:8}); const P=g.attributes.position; for(let i=0;i<P.count;i++){ const X=P.getX(i),Z=P.getY(i),Y=P.getZ(i); P.setXYZ(i,X,y+Y+(lift?lift(X,Z):0),Z); } const I=g.index; if(I) for(let i=0;i<I.count;i+=3){ const t=I.getX(i+1); I.setX(i+1,I.getX(i+2)); I.setX(i+2,t); } else for(let i=0;i<P.count;i+=3){ for(const A of [P,g.attributes.uv]){ const k=A.itemSize; for(let q=0;q<k;q++){ const a=A.array[(i+1)*k+q]; A.array[(i+1)*k+q]=A.array[(i+2)*k+q]; A.array[(i+2)*k+q]=a; } } } g.computeVertexNormals(); return g; }
function g3Rod(a,b,r,fl=1){ const A=new THREE.Vector3(...a),B=new THREE.Vector3(...b),d=B.clone().sub(A), g=new THREE.CylinderGeometry(r,r,d.length(),10); g.scale(fl,1,1); const m=new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize())); g.applyMatrix4(m); g.translate(...A.add(B).multiplyScalar(.5).toArray()); return g; }
function g3Tube(pts,r,n=40){ return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map(p=>new THREE.Vector3(...p))),n,r,10,false); }

// ---------------------------------------------------------------- material och lackering
function g3Tex(w,h,draw){ const c=document.createElement('canvas'); c.width=w; c.height=h; draw(c.getContext('2d'),w,h); const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=8; return t; }
function g3Carbon(){ if(G3.carb) return G3.carb; const t=g3Tex(64,64,(x,w)=>{ x.fillStyle='#17181c'; x.fillRect(0,0,w,w); for(let i=0;i<8;i++) for(let j=0;j<8;j++){ x.fillStyle=(i+j)%2?'#202228':'#121317'; x.fillRect(i*8,j*8,8,8); x.fillStyle='rgba(255,255,255,.03)'; for(let k=0;k<8;k+=2) (i+j)%2?x.fillRect(i*8,j*8+k,8,1):x.fillRect(i*8+k,j*8,1,8); } }); t.wrapS=t.wrapT=THREE.RepeatWrapping; t.repeat.set(9,9); return G3.carb=t; }
const g3Ink = c => lum(c)>.55?'#0b0b0f':'#ffffff';
// text på båda sidorna av en kropp: höger sida v=.25, vänster v=.75 (roterad ett halvt varv)
function g3Side(x,w,h,u,v,fn){ [[.25,0],[.75,Math.PI]].forEach(([c,rot])=>{ x.save(); const vv=c===.25?c+v:c-v; x.translate(u*w,(1-vv)*h); x.rotate(rot); fn(x); x.restore(); }); }
function g3Livery(o){
  const c1=o.c1,c2=o.c2,dk='#0d0e12',ink=g3Ink(c1), F='Titillium Web,Inter,Arial,sans-serif';
  const base=(x,w,h,split)=>{ x.fillStyle=c1; x.fillRect(0,0,w,h); const g=x.createLinearGradient(0,0,w,0); g.addColorStop(0,'rgba(0,0,0,.28)'); g.addColorStop(.5,'rgba(0,0,0,0)'); g.addColorStop(1,'rgba(255,255,255,.08)'); x.fillStyle=g; x.fillRect(0,0,w,h);
    // mörk undersida med accentlinje, spegelvänt på båda sidor
    const V=(v)=>(1-v)*h, edge=(s)=>{ const f=u=>split(u); x.beginPath(); for(let i=0;i<=40;i++){ const u=i/40, v=s>0?f(u):1-f(u); i?x.lineTo(u*w,V(v)):x.moveTo(u*w,V(v)); } };
    [1,-1].forEach(s=>{ edge(s); x.lineTo(w,s>0?h:0); x.lineTo(0,s>0?h:0); x.closePath(); x.fillStyle=dk; x.fill(); edge(s); x.strokeStyle=c2; x.lineWidth=h*.014; x.stroke(); }); };
  const num=String(o.num||''), sp=(o.spons||'').toUpperCase(), fit=(x,t,mx,sz)=>{ x.font=`900 italic ${sz}px ${F}`; const m=x.measureText(t).width; if(m>mx) x.font=`900 italic ${sz*mx/m}px ${F}`; };
  return {
    nose:g3Tex(2048,512,(x,w,h)=>{ base(x,w,h,u=>.13+.07*u+.05*Math.sin(u*3)); x.fillStyle=c2; x.beginPath(); x.moveTo(w*.52,h*.5-h*.02); x.lineTo(w,h*.5-h*.06); x.lineTo(w,h*.5+h*.06); x.lineTo(w*.52,h*.5+h*.02); x.fill();
      g3Side(x,w,h,.36,.07,x=>{ x.fillStyle=ink; x.textAlign='center'; x.textBaseline='middle'; fit(x,o.name.toUpperCase(),w*.2,62); x.fillText(o.name.toUpperCase(),0,0); }); x.save(); x.translate(w*.8,h*.5); x.rotate(-Math.PI/2); x.fillStyle=g3Ink(c2); x.textAlign='center'; x.textBaseline='middle'; x.font=`900 italic 58px ${F}`; x.fillText(num,0,0); x.restore(); }),
    cover:g3Tex(2048,1024,(x,w,h)=>{ base(x,w,h,u=>.1+.05*u); x.fillStyle=c2; [1,-1].forEach(s=>{ const V=v=>(1-(s>0?v:1-v))*h; x.beginPath(); x.moveTo(0,V(.36)); x.lineTo(w*.55,V(.47)); x.lineTo(w*.38,V(.47)); x.lineTo(0,V(.41)); x.fill(); });
      g3Side(x,w,h,.5,.02,x=>{ x.fillStyle=ink; x.textAlign='center'; x.textBaseline='middle'; fit(x,sp,w*.42,150); x.fillText(sp,0,0); }); g3Side(x,w,h,.8,.07,x=>{ x.fillStyle=ink; x.textAlign='center'; x.textBaseline='middle'; x.font=`900 italic 170px ${F}`; x.fillText(num,0,0); }); }),
    pod:g3Tex(2048,1024,(x,w,h)=>{ base(x,w,h,u=>.14+.05*Math.sin(u*2.4)); [1,-1].forEach(s=>{ const V=v=>(1-(s>0?v:1-v))*h; x.fillStyle=c2; x.beginPath(); x.moveTo(0,V(.2)); x.bezierCurveTo(w*.2,V(.21),w*.3,V(.28),w*.4,V(.46)); x.lineTo(w*.31,V(.46)); x.bezierCurveTo(w*.24,V(.31),w*.15,V(.26),0,V(.25)); x.fill(); });
      g3Side(x,w,h,.62,.085,x=>{ x.fillStyle=ink; x.textAlign='center'; x.textBaseline='middle'; fit(x,(o.spons2||o.name).toUpperCase(),w*.36,150); x.fillText((o.spons2||o.name).toUpperCase(),0,0); }); }),
    wing:g3Tex(1024,256,(x,w,h)=>{ x.fillStyle=c1; x.fillRect(0,0,w,h); })
  };
}
function g3Mats(o){
  const env=G3.env, L=g3Livery(o), P=(map,col='#ffffff')=>new THREE.MeshPhysicalMaterial({map,color:col,metalness:.25,roughness:.38,clearcoat:1,clearcoatRoughness:.07,envMap:env,envMapIntensity:1.15,side:THREE.DoubleSide});
  const flat=(c,m=.25,r=.38)=>new THREE.MeshPhysicalMaterial({color:c,metalness:m,roughness:r,clearcoat:1,clearcoatRoughness:.08,envMap:env,envMapIntensity:1.1,side:THREE.DoubleSide});
  return { nose:P(L.nose), cover:P(L.cover), pod:P(L.pod), c1:flat(o.c1), c2:flat(o.c2), carb:new THREE.MeshPhysicalMaterial({map:g3Carbon(),color:'#d6d9e2',metalness:.15,roughness:.55,clearcoat:.12,clearcoatRoughness:.4,envMap:env,envMapIntensity:.75,side:THREE.DoubleSide}),
    dark:new THREE.MeshStandardMaterial({color:'#060608',roughness:.95,metalness:0,side:THREE.DoubleSide}), rub:new THREE.MeshStandardMaterial({color:'#17171a',roughness:.86,metalness:0,envMap:env,envMapIntensity:.35}), rim:new THREE.MeshStandardMaterial({color:'#2b2d33',roughness:.35,metalness:.85,envMap:env}), met:new THREE.MeshStandardMaterial({color:'#aab0bc',roughness:.28,metalness:1,envMap:env}),
    band:new THREE.MeshStandardMaterial({color:'#ffd400',roughness:.6,emissive:'#ffd400',emissiveIntensity:.18}), disc:new THREE.MeshStandardMaterial({color:'#3a3a40',roughness:.6,metalness:.4,emissive:'#ff4a10',emissiveIntensity:.0,envMap:env}), visor:new THREE.MeshPhysicalMaterial({color:'#15151d',metalness:.9,roughness:.08,clearcoat:1,envMap:env,envMapIntensity:1.6}),
    pu:new THREE.MeshStandardMaterial({color:'#8e95a3',roughness:.32,metalness:.95,envMap:env}), hot:new THREE.MeshStandardMaterial({color:'#b5541c',roughness:.45,metalness:.8,emissive:'#ff5a14',emissiveIntensity:.5,envMap:env}), bat:new THREE.MeshStandardMaterial({color:'#0f2f22',roughness:.4,metalness:.5,emissive:'#19e38a',emissiveIntensity:.55,envMap:env}), rad:new THREE.MeshStandardMaterial({color:'#caa25a',roughness:.4,metalness:.9,emissive:'#ff9d2e',emissiveIntensity:.18,envMap:env}), red:new THREE.MeshStandardMaterial({color:'#400',emissive:'#ff1d10',emissiveIntensity:1.6}) };
}

// ---------------------------------------------------------------- bilen
const G3CON = {
  downwash:{pod:[[.62,.5,.5,.17,.1,.1,3.2,.15],[.35,.49,.5,.235,.12,.15,3.2,.3],[-.1,.46,.49,.265,.13,.2,3,.42],[-.6,.39,.44,.25,.11,.2,2.8,.4],[-1.05,.29,.35,.2,.08,.14,2.6,.25],[-1.5,.2,.24,.13,.045,.07,2.4,.1]],wb:0},
  inwash:  {pod:[[.66,.55,.5,.17,.085,.085,3.4,.1],[.35,.53,.51,.24,.11,.12,3.2,.45],[-.1,.52,.5,.275,.11,.17,3,.72],[-.6,.49,.45,.25,.1,.22,2.8,.78],[-1.05,.42,.34,.17,.09,.2,2.6,.6],[-1.5,.32,.22,.09,.06,.12,2.4,.3]],wb:0},
  slim:    {pod:[[.5,.52,.41,.1,.13,.13,2.8,.1],[.2,.51,.41,.135,.15,.18,2.8,.3],[-.2,.48,.4,.15,.15,.22,2.7,.4],[-.65,.43,.36,.14,.13,.2,2.6,.4],[-1.05,.35,.29,.11,.1,.15,2.4,.3],[-1.45,.27,.2,.07,.06,.08,2.4,.1]],wb:0},
  kort:    {pod:[[.56,.5,.48,.17,.11,.11,3.2,.15],[.3,.5,.49,.225,.13,.16,3.1,.35],[-.1,.47,.47,.245,.13,.2,3,.5],[-.5,.41,.42,.22,.11,.19,2.8,.45],[-.9,.32,.33,.17,.08,.14,2.6,.3],[-1.28,.23,.23,.11,.05,.08,2.4,.1]],wb:-.2}
};
function g3Build(o){
  const m=g3Mats(o), car=new THREE.Group(), P={}, V=o.v||{}, C=G3CON[o.con]||G3CON.downwash, wb=C.wb, lw=o.reg>=2?-.03:0;
  const part=k=>P[k]||(P[k]=(()=>{ const g=new THREE.Group(); g.userData.k=k; car.add(g); return g; })());
  const add=(k,g,mat,side=0,name)=>{ const q=new THREE.Mesh(g,mat); q.castShadow=true; q.receiveShadow=true; q.userData={k,side}; q._mat=mat; if(name) q.name=name; part(k).add(q); return q; };
  const FX=1.72+wb*.5, RX=-1.68-wb*.5, r=seeded(hashStr((o.con||'')+'f')); r();
  // chassi och nos
  const ns=[{x:2.72+wb*.5,y:.235,w:.075,u:.03,l:.028,n:2.6},{x:2.5+wb*.5,y:.275,w:.1,u:.052,l:.046,n:2.6},{x:2.1+wb*.4,y:.36,w:.125,u:.085,l:.07,n:2.7},{x:1.72+wb*.3,y:.44,w:.15,u:.115,l:.1,n:2.9},{x:1.3+wb*.2,y:.49,w:.19,u:.145,l:.15,n:3.1},{x:.95,y:.5,w:.245,u:.165,l:.2,n:3.3},{x:.6,y:.48,w:.29,u:.18,l:.25,n:3.4},{x:.2,y:.46,w:.31,u:.2,l:.28,n:3.4},{x:-.2,y:.45,w:.315,u:.24,l:.28,n:3.2},{x:-.6,y:.44,w:.29,u:.24,l:.27,n:3}];
  add('chas',g3Loft(ns,{seg:40}),m.nose);
  // sittbrunn
  { const g=new THREE.SphereGeometry(1,30,14,0,Math.PI*2,0,Math.PI/2); g.scale(.43,.045,.2); g.translate(.2,.648,0); add('chas',g,m.dark); const s=g3Tube([[-.24,.7,.2],[.05,.695,.225],[.4,.67,.19],[.6,.655,.08],[.62,.655,0],[.6,.655,-.08],[.4,.67,-.19],[.05,.695,-.225],[-.24,.7,-.2]],.028,60); add('chas',s,m.carb); }
  { const h=new THREE.SphereGeometry(.135,28,20); h.scale(1.12,1.02,.94); h.translate(.02,.765,0); add('chas',h,m.c2); const v=new THREE.SphereGeometry(.139,28,10,-.95+Math.PI,1.9,1.25,.55); v.scale(1.12,1.02,.94); v.translate(.02,.765,0); add('chas',v,m.visor); add('chas',g3Loft([{x:-.12,y:.74,w:.17,u:.05,l:.1,n:3},{x:-.3,y:.76,w:.17,u:.07,l:.12,n:3}]),m.carb); }
  // halo
  add('chas',g3Tube([[-.34,.7,.27],[-.05,.83,.29],[.22,.885,.245],[.44,.89,.12],[.5,.888,0],[.44,.89,-.12],[.22,.885,-.245],[-.05,.83,-.29],[-.34,.7,-.27]],.03,70),m.carb); add('chas',g3Tube([[.5,.885,0],[.6,.8,0],[.72,.64,0]],.026,14),m.carb);
  // speglar, antenn
  [1,-1].forEach(s=>{ const g=new THREE.SphereGeometry(1,16,12); g.scale(.06,.035,.075); g.translate(.62,.715,.42*s); add('chas',g,m.c1,s); add('chas',g3Rod([.62,.7,.4*s],[.66,.6,.24*s],.008,1.6),m.carb,s); });
  // motorkåpa och luftintag
  const cv=V.sp||0, ch=.02*Math.sin(cv*1.7), con=o.con==='slim'?.86:1;
  add('sp',g3Loft([{x:-.2,y:.83,w:.098,u:.1,l:.12,n:2.7},{x:-.36,y:.82,w:.125*con,u:.135,l:.2,n:2.6},{x:-.75,y:.75,w:.14*con,u:.165,l:.27,n:2.5},{x:-1.15,y:.65,w:.145*con,u:.17+ch,l:.28,n:2.4},{x:-1.55+wb*-.3,y:.545,w:.115*con,u:.15,l:.23,n:2.3},{x:-1.95-wb*.4,y:.455,w:.08,u:.11,l:.14,n:2.2},{x:-2.2-wb*.5,y:.42,w:.055,u:.065,l:.075,n:2.1}],{seg:40}),m.cover);
  { const g=new THREE.CircleGeometry(1,28); g.scale(.082,.088,1); g.rotateY(Math.PI/2); g.translate(-.192,.835,0); add('sp',g,m.dark); }
  add('sp',g3Plate([[-.62,.9],[-1.3,.86,-.95,.94],[-1.98-wb*.4,.74],[-2.02-wb*.4,.55],[-1.4,.7],[-.6,.86]],.008,-.004),m.c1);
  { const g=new THREE.BoxGeometry(.13,.05,.07); g.translate(-.42,.985,0); add('sp',g,m.c2); }
  add('sp',g3Rod([-2.12-wb*.5,.44,0],[-2.34-wb*.5,.45,0],.055),m.hot);
  // sidokapor
  [1,-1].forEach(s=>{ const uc=.06*(cv%4), st=C.pod.map(([x,y,z,w,u,l,n,k],i)=>({x:x,y,z:z*s,w:w*(1-.012*(cv%5)),u,l,n,uc:Math.min(.9,k+(i>0&&i<5?uc:0))})); add('sp',g3Loft(st,{seg:40}),m.pod,s);
    const f=st[0], g=new THREE.CircleGeometry(1,30); const q=g.attributes.position; for(let i=0;i<q.count;i++){ const X=q.getX(i),Y=q.getY(i),e=2/f.n; q.setXYZ(i,Math.sign(X)*Math.pow(Math.abs(X),e)*f.w*.86,Math.sign(Y)*Math.pow(Math.abs(Y),e)*f.u*.8,0); } g.rotateY(Math.PI/2); g.translate(f.x+.006,f.y,f.z); add('sp',g,m.dark,s);
    for(let i=0;i<4;i++){ const b=new THREE.BoxGeometry(.09,.006,.12); b.rotateZ(.35); b.translate(-.35-i*.13,.565-i*.035-(o.con==='slim'?0:.02),(o.con==='slim'?.36:.42)*s); add('sp',b,m.dark,s); } });
  // golv och diffusor
  const fv=V.floor||0, hw=.77+lw; const half=[[1.0,.2],[.86,.52],[.62,.66],[.25,hw],[-.95,hw],[-1.18,.7],[-1.3,.56],[-1.42,.5],[-1.46,0]];
  add('floor',g3Flat([...half.map(p=>[p[0],p[1]]),...half.slice(0,-1).reverse().map(p=>[p[0],-p[1]])],.05,.018),m.carb);
  { const g=new THREE.BoxGeometry(2.6,.02,.3); g.translate(-.2,.036,0); add('floor',g,new THREE.MeshStandardMaterial({color:'#4a3526',roughness:.9})); }
  [1,-1].forEach(s=>{ for(let i=0;i<3+(fv%3);i++) add('floor',g3Plate([[1.0-i*.05,.05],[.98-i*.05,.2-i*.012],[.7-i*.03,.17,.86-i*.05,.23],[.62-i*.03,.05]],.006,(.3+i*.09)*s,(x)=>s*(1-x)*.22),m.carb,s);
    const nf=5+fv%5; for(let i=0;i<nf;i++){ const x=.12-i*(1.05/nf); add('floor',g3Plate([[x+.09,.055],[x+.05,.13],[x-.05,.12],[x-.06,.055]],.005,hw*s,(X,Y)=>s*(Y-.05)*.45),i%3===1&&fv?m.c2:m.carb,s); }
    add('floor',g3Tube([[.2,.075,(hw+.01)*s],[-.35,.085,(hw+.02)*s],[-.95,.08,(hw+.005)*s]],.011,20),m.carb,s); });
  { const w=.52, L=[]; const n=10, pos=[], ix=[]; for(let i=0;i<=n;i++){ const u=i/n,x=-1.44-u*.72,y=.055+.27*Math.pow(u,1.45); [-w,-w*.5,0,w*.5,w].forEach(z=>pos.push(x,y+(Math.abs(z)===w?-.004:0),z)); } for(let i=0;i<n;i++) for(let k=0;k<4;k++){ const a=i*5+k; ix.push(a,a+1,a+5,a+1,a+6,a+5); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(new Array(pos.length/3*2).fill(0).map((_,i)=>i%7/7),2)); g.setIndex(ix); g.computeVertexNormals(); add('floor',g,m.carb);
    [-w,-w*.52,-w*.2,w*.2,w*.52,w].forEach(z=>add('floor',g3Plate([[-1.5,.05],[-1.85,.13],[-2.16,.325],[-2.2,.2],[-2.12,.07]],.006,z),m.carb,Math.sign(z))); }
  // framvinge
  const wv=V.fw||0, ne=3+(wv%3===2?1:0), sp=.9+lw, fx=2.62+wb*.5;
  for(let e=0;e<ne;e++) add('fw',g3Wing(s=>{ const a=Math.abs(s), in_=clamp((a-.12)/.2,0,1), out=clamp((a-.72)/.28,0,1), tw=(wv%4)*.03; return {x:fx+.14-e*.112-a*.17-out*.05*(1+wv%2),y:.09+e*.036+(1-in_)*(e?.05:.085)*(e<2?1:.2)+out*(.03+tw*.6),z:s*sp,c:(e?.13:.2)*(1-.25*out)*(e>1?.6+.4*in_:1),a:(e?.32+e*.13:.1)-(out*.16)+tw,t:.09,k:.05+e*.015}; },44),e===0?m.carb:e===ne-1?m.c2:m.c1);
  [1,-1].forEach(s=>{ add('fw',g3Plate([[fx+.08,.055],[fx+.06,.13],[fx-.12,.255,fx+.02,.22],[fx-.4,.27],[fx-.44,.055]],.01,(sp-.005)*s,(x,y)=>s*(-(x-fx)*.07*(1+wv%3*.5)-(y-.06)*.22)),m.c1,s); add('fw',g3Plate([[fx-.05,.05],[fx-.1,.07],[fx-.45,.075],[fx-.46,.05]],.09,(sp-.09)*s+(s<0?0:0)),m.carb,s); add('fw',g3Rod([2.52+wb*.5,.24,.06*s],[2.6+wb*.5,.12,.07*s],.014,3),m.carb,s); });
  // bakvinge
  const rv=V.rw||0, rx=-2.1-wb*.5, ra=.2+(rv%4)*.05, rs=.47;
  add('rw',g3Wing(s=>({x:rx+.12,y:.82-.035*(1-s*s)*(1+(rv%3)*.35)+Math.abs(s)**6*.03,z:s*rs,c:.27,a:ra,t:.1,k:.07}),30),m.carb); add('rw',g3Wing(s=>({x:rx-.135,y:.9-.02*(1-s*s),z:s*rs,c:.15,a:ra+.38,t:.09,k:.06}),30),m.c1);
  if(rv%3===2) add('rw',g3Wing(s=>({x:rx-.27,y:.985,z:s*rs,c:.05,a:.9,t:.1,k:.02}),20),m.c2);
  add('rw',g3Wing(s=>({x:rx+.12,y:.4+.02*s*s,z:s*.36,c:.16,a:.3,t:.09,k:.06}),18),m.carb);
  [1,-1].forEach(s=>add('rw',g3Plate([[rx+.17,.98,rx+.17,.98],[rx-.3,1.0],[rx-.34,.86],[rx-.3,.62,rx-.36,.72],[rx-.12,.36],[rx+.0,.34],[rx+.06,.6,rx+.0,.5],[rx+.17,.74]],.012,(rs+.002)*s-(s<0?.012:0),(x,y)=>-s*(.98-y)*.07),m.c1,s));
  add('rw',g3Tube([[rx+.1,.42,0],[rx+.22,.62,0],[rx+.14,.8,0],[rx+.02,.86,0]],.018,24),m.carb); { const g=new THREE.BoxGeometry(.03,.05,.1); g.translate(rx-.2,.33,0); add('rw',g,m.red); }
  // hjul
  const wheel=(x,z,wd,R)=>{ const s=Math.sign(z), g=new THREE.Group(); g.position.set(x,R,z); g.userData={side:s,x0:x,z0:z}; const hw2=wd/2, pr=[[.235,-hw2*.9],[.26,-hw2],[.31,-hw2*1.02],[.345,-hw2*.93],[R,-hw2*.72],[R,hw2*.72],[.345,hw2*.93],[.31,hw2*1.02],[.26,hw2],[.235,hw2*.9]]; const L=new THREE.LatheGeometry(pr.map(p=>new THREE.Vector2(p[0],p[1])),52); L.rotateX(Math.PI/2);
    const mk=(ge,ma)=>{ const q=new THREE.Mesh(ge,ma); q.castShadow=true; q.userData={k:'wheel'}; q._mat=ma; g.add(q); return q; }; mk(L,m.rub);
    [0,Math.PI].forEach(a=>{ const T=new THREE.TorusGeometry(.297,.0085,6,40,2.2); T.rotateZ(a+.45); T.translate(0,0,s*hw2*1.02); mk(T,m.band); });
    const d=new THREE.CylinderGeometry(.236,.236,wd*.72,44,1,true); d.rotateX(Math.PI/2); mk(d,m.rim); const f=new THREE.CircleGeometry(.234,44); if(s<0) f.rotateY(Math.PI); f.translate(0,0,s*hw2*.5); mk(f,new THREE.MeshStandardMaterial({map:g3Rim(o),roughness:.4,metalness:.55,envMap:G3.env,side:THREE.DoubleSide}));
    const nt=new THREE.CylinderGeometry(.03,.036,.05,8); nt.rotateX(Math.PI/2); nt.translate(0,0,s*(hw2*.5+.02)); mk(nt,m.c2); part('wheel').add(g); return g; };
  [[FX,.79+lw,.29,.352],[FX,-.79-lw,.29,.352],[RX,.755+lw,.37,.36],[RX,-.755-lw,.37,.36]].forEach(a=>wheel(...a));
  // bromsar
  [[FX,.6],[FX,-.6],[RX,.55],[RX,-.55]].forEach(([x,z],i)=>{ const s=Math.sign(z), g=new THREE.CylinderGeometry(.165,.165,.034,40); g.rotateX(Math.PI/2); g.translate(x,.355,z); add('brk',g,m.disc,s,'disc'); const c=new THREE.CylinderGeometry(.215,.2,.13,36,1,true); c.rotateX(Math.PI/2); c.translate(x,.355,z-s*.03); add('brk',c,m.carb,s); const b=new THREE.BoxGeometry(.1,.13,.07); b.translate(x-.12,.4,z); add('brk',b,m.c2,s); add('brk',g3Plate([[x+.3,.28],[x+.28,.47],[x+.1,.5],[x+.08,.24]],.05,z-s*.09-(s<0?.05:0)),m.carb,s); });
  // fjädring
  [1,-1].forEach(s=>{ const A=(a,b,q=.012,f=2.6)=>add('susp',g3Rod(a,b,q,f),m.carb,s); A([FX+.2,.5,.15*s],[FX+.01,.5,.62*s]); A([FX-.24,.5,.17*s],[FX-.01,.5,.62*s]); A([FX+.2,.3,.13*s],[FX+.01,.2,.62*s]); A([FX-.26,.3,.16*s],[FX-.01,.2,.62*s]); A([FX-.03,.55,.16*s],[FX,.24,.58*s],.011,1.8); A([FX+.1,.42,.14*s],[FX+.1,.36,.62*s],.009,1.6);
    A([RX+.34,.46,.12*s],[RX+.02,.5,.56*s]); A([RX-.18,.46,.08*s],[RX-.02,.5,.56*s]); A([RX+.36,.24,.12*s],[RX+.02,.2,.56*s]); A([RX-.18,.24,.09*s],[RX-.02,.2,.56*s]); A([RX+.1,.5,.09*s],[RX,.24,.52*s],.011,1.8); A([RX,.34,.08*s],[RX,.355,.56*s],.02,1); });
  { const g=new THREE.CylinderGeometry(.03,.03,.26,14); g.rotateX(Math.PI/2); g.translate(FX-.05,.5,0); add('susp',g,m.c2); }
  // innandömet: kraftenhet, batteri, kylare (syns i röntgen och explosion)
  { const B=(k,x,y,z,a,b,c,ma,s=0)=>{ const g=new THREE.BoxGeometry(a,b,c); g.translate(x,y,z); return add(k,g,ma,s,'inre'); }; B('pu',-.88,.33,0,.5,.2,.3,m.pu); [1,-1].forEach(s=>{ for(let i=0;i<3;i++){ const g=new THREE.CylinderGeometry(.055,.055,.17,18); g.rotateX(s*.78); g.translate(-.74-i*.15,.47,.11*s); add('pu',g,m.pu,0,'inre'); } add('pu',g3Tube([[-.7,.42,.2*s],[-.95,.38,.24*s],[-1.2,.42,.15*s],[-1.32,.5,.05*s]],.022,24),m.hot,0,'inre'); }); { const g=new THREE.CylinderGeometry(.09,.09,.13,26); g.rotateZ(Math.PI/2); g.translate(-1.3,.52,0); add('pu',g,m.hot,0,'inre'); }
    B('pu',-1.5,.33,0,.5,.18,.16,m.met); B('ers',-.38,.2,0,.42,.12,.4,m.bat); for(let i=0;i<5;i++) B('ers',-.54+i*.08,.268,0,.05,.012,.34,m.bat); { const g=new THREE.CylinderGeometry(.055,.055,.22,18); g.rotateZ(Math.PI/2); g.translate(-.88,.22,.2); add('ers',g,m.bat,0,'inre'); }
    [1,-1].forEach(s=>{ const z=(o.con==='slim'?.38:.47)*s; const g=new THREE.BoxGeometry(.05,.3,.24); g.rotateZ(-.85); g.translate(.12,.42,z); add('rel',g,m.rad,s,'inre'); const h=new THREE.BoxGeometry(.16,.07,.13); h.translate(-.32,.44,z*.93); add('rel',h,m.met,s,'inre'); add('rel',g3Tube([[.02,.4,z*.9],[-.3,.36,z*.7],[-.62,.38,.18*s]],.016,20),m.c2,s,'inre'); }); }
  car._P=P; car._m=m; return car;
}
function g3Rim(o){ return g3Tex(256,256,(x,w)=>{ x.fillStyle='#1c1d22'; x.fillRect(0,0,w,w); x.translate(w/2,w/2); for(let i=0;i<10;i++){ x.rotate(Math.PI/5); x.fillStyle='#34363d'; x.beginPath(); x.moveTo(-9,-30); x.lineTo(-5,-122); x.lineTo(11,-122); x.lineTo(9,-30); x.fill(); } x.strokeStyle=o.c2; x.lineWidth=6; x.beginPath(); x.arc(0,0,119,0,7); x.stroke(); x.fillStyle='#0e0f12'; x.beginPath(); x.arc(0,0,34,0,7); x.fill(); }); }

// ---------------------------------------------------------------- vindtunnel: strömlinjer runt bilen
function g3Stream(){
  const B=[[1.9,.36,0,1.0,.17,.2],[.9,.44,0,1.0,.3,.33],[-.1,.45,.45,.75,.24,.36],[-.1,.45,-.45,.75,.24,.36],[-.1,.7,0,.55,.33,.24],[-1.0,.55,0,1.1,.38,.26],[1.72,.35,.79,.38,.38,.2],[1.72,.35,-.79,.38,.38,.2],[-1.68,.36,.755,.4,.4,.24],[-1.68,.36,-.755,.4,.4,.24]];
  const L=[], step=.036, S=[]; for(const y of [.1,.2,.32,.46,.62,.8,1.0,1.18]) for(let i=0;i<15;i++){ const z=-1.15+i*(2.3/14); S.push([3.5,y+.02*Math.sin(i*2.3),z+.03*Math.sin(y*30)]); }
  S.forEach(p0=>{ let [x,y,z]=p0, pts=[], sp=[]; for(let i=0;i<215;i++){ let vx=-1,vy=0,vz=0; B.forEach(b=>{ const qx=(x-b[0])/b[3],qy=(y-b[1])/b[4],qz=(z-b[2])/b[5],d=Math.hypot(qx,qy,qz); if(d<2.4){ const nx=qx/b[3],ny=qy/b[4],nz=qz/b[5],nl=Math.hypot(nx,ny,nz)||1, k=.85/Math.pow(Math.max(.8,d),3.4), dn=(-nx/nl); vx+=k*(nx/nl)*Math.max(0,-dn)*-1.0+k*(nx/nl)*Math.max(0,dn)*.0; vy+=k*ny/nl*.95; vz+=k*nz/nl*.95; const tang=1-Math.abs(nx/nl); vx-=k*.55*tang; } });
      if(x<2.9&&x>1.7){ const q=Math.exp(-Math.pow((x-2.4)/.25,2))*Math.exp(-Math.pow((y-.16)/.16,2))*clamp((1-Math.abs(z))/.15,0,1); vy+=.6*q; } if(x<-1.8&&x>-3.2){ const q=Math.exp(-Math.pow((x+2.25)/.32,2))*Math.exp(-Math.pow((y-.88)/.22,2))*clamp((.62-Math.abs(z))/.15,0,1); vy+=.75*q; } if(x<-1.7&&x>-3.4&&Math.abs(z)<.7) vy+=.34*clamp((-1.7-x)/.5,0,1)*clamp((.75-y)/.4,0,1); if(x<-2.7) { vy+=.16*Math.exp((x+2.7)*.6); }
      [.9,-.9].forEach(zv=>{ const dy=y-.2,dz=z-zv,rr=Math.hypot(dy,dz); if(x<2.4&&rr<.3){ const s=Math.sign(zv)*.5*(1-rr/.3); vy+=-dz/(rr+.03)*s; vz+=dy/(rr+.03)*s; } });
      const l=Math.hypot(vx,vy,vz); pts.push(x,y,z); sp.push(l); const h=step/Math.max(.75,l)*l; x+=vx/l*h; y+=vy/l*h; z+=vz/l*h; if(y<.025) y=.025;
      B.forEach(b=>{ const qx=(x-b[0])/b[3],qy=(y-b[1])/b[4],qz=(z-b[2])/b[5],d=Math.hypot(qx,qy,qz); if(d<1.03&&d>0){ const k=1.03/d; y=b[1]+qy*k*b[4]; z=b[2]+qz*k*b[5]; } }); if(x<-4.2) break; } L.push([pts,sp]); });
  const pos=[],nxt=[],sd=[],s=[],spd=[],off=[],ix=[]; L.forEach(([p,v],li)=>{ const n=p.length/3; for(let i=0;i<n;i++){ const j=Math.min(n-1,i+1), k=Math.max(0,i-1); for(const e of [-1,1]){ pos.push(p[i*3],p[i*3+1],p[i*3+2]); const a=i<n-1?j:i, b=i<n-1?i:k; nxt.push(p[i*3]+p[a*3]-p[b*3],p[i*3+1]+p[a*3+1]-p[b*3+1],p[i*3+2]+p[a*3+2]-p[b*3+2]); sd.push(e); s.push(i/n); spd.push(v[i]); off.push((li*.61803)%1); } if(i<n-1){ const q=pos.length/3-2; ix.push(q,q+1,q+2,q+1,q+3,q+2); } } });
  const g=new THREE.BufferGeometry(), F=(n,a,k)=>g.setAttribute(n,new THREE.Float32BufferAttribute(a,k)); F('position',pos,3); F('nxt',nxt,3); F('sd',sd,1); F('s',s,1); F('spd',spd,1); F('off',off,1); g.setIndex(ix);
  const mat=new THREE.ShaderMaterial({transparent:true,depthWrite:false,blending:THREE.AdditiveBlending,side:THREE.DoubleSide,uniforms:{t:{value:0},asp:{value:1.6},a:{value:0},w:{value:.0026}},
    vertexShader:`attribute vec3 nxt;attribute float sd,s,spd,off;uniform float asp,w;varying float vs,vp,vo;void main(){vs=s;vp=spd;vo=off;vec4 A=projectionMatrix*modelViewMatrix*vec4(position,1.);vec4 B=projectionMatrix*modelViewMatrix*vec4(nxt,1.);vec2 d=normalize((B.xy/B.w-A.xy/A.w)*vec2(asp,1.)+1e-6);vec2 n=vec2(-d.y,d.x)/vec2(asp,1.);A.xy+=n*sd*w*A.w;gl_Position=A;}`,
    fragmentShader:`uniform float t,a;varying float vs,vp,vo;vec3 ramp(float x){vec3 c0=vec3(.10,.28,1.),c1=vec3(.12,.85,1.),c2=vec3(.55,1.,.65),c3=vec3(1.,.82,.2),c4=vec3(1.,.25,.12);x=clamp(x,0.,1.)*4.;return x<1.?mix(c0,c1,x):x<2.?mix(c1,c2,x-1.):x<3.?mix(c2,c3,x-2.):mix(c3,c4,x-3.);}void main(){float f=fract(vs*2.2+vo-t*.42);float p=smoothstep(.0,.85,1.-f)*smoothstep(1.,.9,1.-f);p=pow(p,2.2);float ed=smoothstep(0.,.05,vs)*smoothstep(1.,.86,vs);float al=(.07+.62*p)*ed*a;gl_FragColor=vec4(ramp((vp-.7)*1.25)*(.55+p*.75),al);}`});
  const m=new THREE.Mesh(g,mat); m.frustumCulled=false; m.renderOrder=5; return m;
}
function g3CfdMat(){ return new THREE.ShaderMaterial({side:THREE.DoubleSide,uniforms:{t:{value:0}},vertexShader:`varying vec3 n,p,v;void main(){n=normalize(mat3(modelMatrix)*normal);vec4 w=modelMatrix*vec4(position,1.);p=w.xyz;v=normalize(cameraPosition-w.xyz);gl_Position=projectionMatrix*viewMatrix*w;}`,
  fragmentShader:`varying vec3 n,p,v;vec3 ramp(float x){vec3 c0=vec3(.07,.10,.55),c1=vec3(.05,.55,.95),c2=vec3(.15,.85,.45),c3=vec3(1.,.80,.12),c4=vec3(.95,.14,.08);x=clamp(x,0.,1.)*4.;return x<1.?mix(c0,c1,x):x<2.?mix(c1,c2,x-1.):x<3.?mix(c2,c3,x-2.):mix(c3,c4,x-3.);}void main(){vec3 N=normalize(n);if(dot(N,v)<0.)N=-N;float cp=.42+.62*N.x*abs(N.x)*1.2-.26*(1.-abs(N.x))*(.45+.55*abs(N.y));cp+=.05*sin(p.x*9.+p.y*5.)*(1.-abs(N.x));float iso=smoothstep(.47,.5,abs(fract(cp*14.)-.5));vec3 c=ramp(cp);float l=.45+.55*max(0.,dot(N,normalize(vec3(.35,.9,.45))))+.25*pow(1.-max(0.,dot(N,v)),3.);gl_FragColor=vec4(c*l*(1.-.22*iso),1.);}`}); }
function g3XMat(col){ return new THREE.ShaderMaterial({transparent:true,depthWrite:false,side:THREE.DoubleSide,blending:THREE.AdditiveBlending,uniforms:{c:{value:new THREE.Color(col)}},vertexShader:`varying vec3 n,v;void main(){vec4 m=modelViewMatrix*vec4(position,1.);n=normalize(normalMatrix*normal);v=normalize(-m.xyz);gl_Position=projectionMatrix*m;}`,fragmentShader:`uniform vec3 c;varying vec3 n,v;void main(){float f=pow(1.-abs(dot(normalize(n),v)),2.1);gl_FragColor=vec4(mix(c,vec3(1.),f*.45),.03+f*.85);}`}); }

// ---------------------------------------------------------------- scenen
function g3Init(){
  if(G3.ren) return true;
  try{
    if(THREE.ColorManagement){ THREE.ColorManagement.enabled=true; THREE.ColorManagement.legacyMode=false; }
    const cv=document.createElement('canvas'); cv.className='g3-cv'; cv.style.cssText='position:absolute;inset:0;width:100%;height:100%;display:block;touch-action:pan-y'; let ren; try{ ren=new THREE.WebGLRenderer({canvas:cv,antialias:true,alpha:true,powerPreference:'high-performance'}); }catch(e){ ren=new THREE.WebGLRenderer({canvas:cv,antialias:false,alpha:true}); } G3.ren=ren; ren.debug.checkShaderErrors=false; ren.outputEncoding=THREE.sRGBEncoding; ren.toneMapping=THREE.ACESFilmicToneMapping; ren.toneMappingExposure=1.08; ren.shadowMap.enabled=true; ren.shadowMap.type=THREE.PCFSoftShadowMap;
    G3.cv=cv; const sc=G3.scene=new THREE.Scene(); G3.cam=new THREE.PerspectiveCamera(30,1.6,.1,60);
    // ljusstudio för reflektionerna
    const es=new THREE.Scene(), box=(x,y,z,w,h,d,c,i)=>{ const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),new THREE.MeshBasicMaterial({color:new THREE.Color(c).multiplyScalar(i)})); m.position.set(x,y,z); es.add(m); }; es.add(new THREE.Mesh(new THREE.SphereGeometry(20,16,12),new THREE.MeshBasicMaterial({color:'#0a0b10',side:THREE.BackSide})));
    box(0,9,0,9,.2,1.3,'#ffffff',7); box(0,8,4.5,9,.2,.6,'#dfe9ff',5); box(0,8,-4.5,9,.2,.6,'#dfe9ff',5); box(0,3,10,12,2.6,.2,'#9fb6ff',1.3); box(0,3,-10,12,2.2,.2,'#ffd9b8',1.1); box(10,3,0,.2,3,5,'#ffffff',1.6); box(-10,3,0,.2,3,5,'#ff8a70',1.1); box(0,-6,0,20,.2,20,'#0b0b10',1);
    const pm=new THREE.PMREMGenerator(ren); G3.env=pm.fromScene(es,.03).texture; pm.dispose();
    sc.add(new THREE.HemisphereLight('#cfd9ff','#1a1a22',.35)); const k=new THREE.DirectionalLight('#ffffff',2.1); k.position.set(2.6,6.5,4.2); k.castShadow=true; k.shadow.mapSize.set(2048,2048); const q=k.shadow.camera; q.left=-4; q.right=4; q.top=3; q.bottom=-3; q.near=1; q.far=14; k.shadow.bias=-.0004; k.shadow.normalBias=.02; k.shadow.radius=5; sc.add(k); const fl2=G3.fill=new THREE.DirectionalLight('#dfe6ff',.4); sc.add(fl2);
    G3.rim1=new THREE.SpotLight('#ffffff',1.2,14,.7,.8); G3.rim1.position.set(-5,2.2,-3.6); sc.add(G3.rim1,G3.rim1.target); G3.rim2=new THREE.SpotLight('#9fc0ff',1.1,14,.7,.9); G3.rim2.position.set(5,1.6,-3.4); sc.add(G3.rim2,G3.rim2.target);
    // golv med ljuspöl
    const ft=g3Tex(1024,1024,(x,w)=>{ const g=x.createRadialGradient(w/2,w/2,20,w/2,w/2,w/2); g.addColorStop(0,'rgba(52,56,72,.86)'); g.addColorStop(.35,'rgba(26,28,38,.8)'); g.addColorStop(.75,'rgba(10,11,16,.5)'); g.addColorStop(1,'rgba(6,6,10,0)'); x.fillStyle=g; x.fillRect(0,0,w,w); x.globalCompositeOperation='source-atop'; x.strokeStyle='rgba(255,255,255,.055)'; x.lineWidth=1.5; for(let i=0;i<=40;i++){ const p=i/40*w; x.beginPath(); x.moveTo(p,0); x.lineTo(p,w); x.moveTo(0,p); x.lineTo(w,p); x.stroke(); } });
    const fl=G3.floor=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.MeshBasicMaterial({map:ft,transparent:true,depthWrite:false,toneMapped:false})); fl.rotation.x=-Math.PI/2; fl.renderOrder=1; sc.add(fl); const sh=new THREE.Mesh(new THREE.PlaneGeometry(16,16),new THREE.ShadowMaterial({opacity:.55})); sh.rotation.x=-Math.PI/2; sh.position.y=.002; sh.receiveShadow=true; sh.renderOrder=2; sc.add(sh);
    G3.cfd=g3CfdMat(); G3.ok=true; g3Bind(cv); return true;
  }catch(e){ console.warn('3D',e); G3.ok=false; G3.ren=null; G3.nar=performance.now(); return false; }
}
function g3Spec(){                                                                  // vad som ska visas just nu
  if(typeof OWN!=='undefined'&&OWN&&!S) return {c1:OWN.color,c2:OWN.color2,name:OWN.name||'Eget stall',spons:OWN.name||'',spons2:OWN.short,num:27,con:OWN.con,v:{},reg:0};
  const t=G3.team&&S.teams[G3.team]?T(G3.team):myTeam(), mine=t.id===S.teamId, g=S.gar, v={}; if(mine&&g) CPK.forEach(k=>v[k]=fitted(k,G3.slot||0).v||0); else CPK.forEach((k,i)=>v[k]=(hashStr(t.id+k)%4)+Math.floor(S.round/6)); const a=mine&&S.spo?S.spo.act:null, d=D(t.drivers[G3.slot||0]);
  return {c1:t.color,c2:(CAR2[t.id]||'#111318'),name:t.name,spons:a&&a.title?a.title.b:t.name,spons2:a&&a.main1?a.main1.b:t.short,num:d?d.num:'',con:G3.con||(mine&&g?g.con:t.con)||'downwash',v,reg:S.season>=2035?2:0};
}
function g3Rebuild(){
  const o=g3Spec(), key=JSON.stringify(o); if(key===G3.key) return; G3.key=key; if(G3.car){ [G3.car,G3.mir].forEach(c=>{ G3.scene.remove(c); }); G3.car.traverse(x=>{ if(x.geometry) x.geometry.dispose(); }); Object.values(G3.car._m).forEach(m=>{ if(m.map&&m.map!==G3.carb) m.map.dispose(); m.dispose(); }); }
  G3.car=g3Build(o); G3.scene.add(G3.car); G3.xm=g3XMat(lum(o.c1)<.18?'#8fb4ff':o.c1);
  G3.mir=G3.car.clone(true); { const a=[]; G3.car.traverse(x=>a.push(x)); let i=0; G3.mir.traverse(x=>{ x._mat=a[i++]._mat; }); } G3.mir.scale.y=-1; G3.mir.traverse(x=>{ x.castShadow=false; x.receiveShadow=false; }); G3.scene.add(G3.mir); G3.rim1.color.set(o.c1); G3.applied=''; g3Apply();
}
function g3Heat(k){ const c=typeof garRank==='function'?garRank(k):null; if(!c) return '#3a3d47'; const f=clamp((c.r-1)/(c.n-1),0,1); return f<.2?'#1fd67a':f<.4?'#9be04a':f<.6?'#ffd400':f<.8?'#ff8a3d':'#ff3b30'; }
function g3Apply(){                                                                 // material per läge
  const st=G3.mode+'|'+(G3.sel||'')+'|'+(G3.hov||''); if(!G3.car||G3.applied===st) return; G3.applied=st; const mode=G3.mode;
  [G3.car,G3.mir].forEach(c=>c.traverse(x=>{ if(!x.isMesh) return; const u=x.userData, k=u.k, inner=x.name==='inre'; if(x._own){ x._own.dispose(); x._own=null; }
    let m=x._mat, vis=true; if(mode==='tunnel') m=G3.cfd; else if(mode==='rontgen'){ if(!inner&&k!=='brk'&&k!=='susp') m=G3.xm; } else if(mode==='prestanda'&&k!=='wheel'){ const h=g3Heat(k); m=x._own=new THREE.MeshPhysicalMaterial({color:h,roughness:.45,metalness:.1,clearcoat:.6,envMap:G3.env,emissive:h,emissiveIntensity:.22,side:THREE.DoubleSide}); }
    const foc=G3.sel||G3.hov; if(foc&&mode!=='tunnel'&&k!=='wheel'){ if(k===foc){ if(m!==G3.xm){ const b=m; m=x._own=b.clone(); if(m.emissive){ m.emissive=new THREE.Color(inner?'#ffffff':'#ffffff'); m.emissiveIntensity=G3.hov===foc&&!G3.sel?.1:.055; } } } else if(G3.sel&&mode==='studio'&&m.color){ m=x._own=m.clone(); m.color=m.color.clone().multiplyScalar(.42); if(m.envMapIntensity) m.envMapIntensity*=.45; } }
    if(k==='wheel'&&(G3.sel==='brk'||G3.sel==='susp')&&mode!=='tunnel') m=G3.xm; if(inner&&!['rontgen','explosion','prestanda'].includes(mode)&&!(G3.sel===k)) vis=false; if(['sp','chas'].includes(k)&&['ers','rel'].includes(G3.sel)&&mode==='studio') m=G3.xm;
    x.material=m; x.visible=vis; x.castShadow=c===G3.car&&m!==G3.xm; }));
  G3.exT=mode==='explosion'?1:0; if(mode==='tunnel'&&!G3.stream){ G3.stream=g3Stream(); G3.scene.add(G3.stream); }
}
const G3EX={fw:[.95,.05,0,0],chas:[.12,.5,0,0],sp:[0,1.05,0,.32],floor:[0,-.0,0,0],rw:[-.8,.42,0,0],susp:[0,.3,0,.2],brk:[0,.3,0,.48],pu:[-.15,.42,0,0],ers:[0,.2,0,0],rel:[0,.46,0,.55]};
function g3Pose(){ const e=G3.ex; [G3.car,G3.mir].forEach(c=>Object.entries(Object.fromEntries(c.children.map(g=>[g.userData.k,g]))).forEach(([k,g])=>{ if(k==='wheel'){ g.children.forEach(w=>{ w.position.z=w.userData.z0+w.userData.side*.85*e; w.position.y=.352+.3*e; }); return; } const v=G3EX[k]; if(!v) return; g.position.set(v[0]*e,v[1]*e,v[2]*e); if(v[3]) g.children.forEach(m=>m.position.z=(m.userData.side||0)*v[3]*e); })); }

function g3Bind(cv){
  let d=null; const pt=e=>{ const r=cv.getBoundingClientRect(); return new THREE.Vector2((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height*2-1)); }, ray=new THREE.Raycaster();
  const hit=e=>{ if(!G3.car) return null; ray.setFromCamera(pt(e),G3.cam); const L=ray.intersectObject(G3.car,true).filter(h=>h.object.visible&&h.object.material!==G3.xm&&CP[h.object.userData.k]); return L[0]?L[0].object.userData.k:null; };
  cv.addEventListener('pointerdown',e=>{ d={x:e.clientX,y:e.clientY,yaw:G3.yaw,pit:G3.pit,m:0}; G3.spin=false; G3.goal=null; cv.setPointerCapture(e.pointerId); });
  cv.addEventListener('pointermove',e=>{ if(d){ const dx=e.clientX-d.x,dy=e.clientY-d.y; d.m=Math.max(d.m,Math.abs(dx)+Math.abs(dy)); G3.yaw=d.yaw+dx*.007; G3.pit=clamp(d.pit+dy*.005,-.02,1.35); return; } if(G3.pick){ const now=performance.now(); if(now-(G3._h||0)<50) return; G3._h=now; const k=hit(e); cv.style.cursor=k?'pointer':'grab'; if(k!==G3.hov){ G3.hov=k; g3Apply(); g3Labels(true); } } });
  cv.addEventListener('pointerup',e=>{ const q=d; d=null; if(q&&q.m<5&&G3.pick){ const k=hit(e); if(k) G3.pick(k); } }); cv.addEventListener('pointercancel',()=>d=null); cv.addEventListener('pointerleave',()=>{ if(G3.hov){ G3.hov=null; g3Apply(); g3Labels(true); } });
  cv.addEventListener('wheel',e=>{ e.preventDefault(); G3.goal=null; G3.dist=clamp(G3.dist*(1+e.deltaY*.001),2.4,11); },{passive:false}); cv.addEventListener('dblclick',()=>{ g3Home(); });
}
function g3Home(){ G3.goal={yaw:-.62,pit:.2,dist:G3.mode==='explosion'?9.6:7.4,t:[0,G3.mode==='explosion'?.85:.42,0]}; G3.spin=true; }
function g3Mode(m){ G3.mode=m; g3Apply(); if(!G3.sel){ const V={studio:[-.62,.2,7.4,[0,.42,0]],explosion:[-.75,.32,9.8,[0,.9,0]],rontgen:[-1.2,.22,6.6,[0,.42,0]],tunnel:[-1.1,.2,7.6,[-.3,.55,0]],prestanda:[-.9,.42,7.4,[0,.4,0]]}[m]; G3.goal={yaw:V[0],pit:V[1],dist:V[2],t:V[3]}; } }
function g3Select(k){ G3.sel=k; G3.hov=null; g3Apply(); g3Labels(true); if(!k) return g3Mode(G3.mode); const c=G3P[k].cam, v=G3EX[k], e=G3.exT; G3.spin=false; G3.goal={yaw:c[0],pit:c[1],dist:c[2],t:[c[3][0]+v[0]*e,c[3][1]+v[1]*e,c[3][2]]}; }

function g3Labels(force){
  const L=G3.lab; if(!L||!G3.car) return; const w=G3.cv.clientWidth,h=G3.cv.clientHeight; if(force||!L._k){ L._k=1; L.querySelectorAll('.g3-l').forEach(e=>{ const k=e.dataset.k; e.classList.toggle('on',G3.sel===k); e.classList.toggle('hov',G3.hov===k); e.classList.toggle('dim',!!G3.sel&&G3.sel!==k); }); }
  L.querySelectorAll('.g3-l').forEach(e=>{ const k=e.dataset.k, a=G3P[k].at, v=G3EX[k], p=new THREE.Vector3(a[0]+v[0]*G3.ex,a[1]+v[1]*G3.ex,a[2]+v[3]*G3.ex*(a[2]?1:0)).project(G3.cam); e.style.transform=`translate(${((p.x+1)/2*w).toFixed(1)}px,${((1-p.y)/2*h).toFixed(1)}px)`; e.style.opacity=p.z>1?0:''; });
}
function g3Frame(now){
  const el=G3.el; if(!el||!el.isConnected){ G3.run=0; return; } G3.run=requestAnimationFrame(g3Frame); if(document.hidden) return;
  const dt=Math.min(.05,(now-(G3.last||now))/1000); G3.last=now; G3.t+=dt; const w=el.clientWidth,h=el.clientHeight; if(!w||!h) return; const dpr=Math.min(2,window.devicePixelRatio||1)*G3.q; if(G3.w!==w||G3.h!==h||G3.d!==dpr){ G3.w=w; G3.h=h; G3.d=dpr; G3.ren.setPixelRatio(dpr); G3.ren.setSize(w,h,false); G3.cam.aspect=w/h; }
  // sänk upplösningen på svaga datorer
  G3.ms=(G3.ms||16)*.95+dt*50; if(G3.t>4&&!G3.lowDone&&G3.ms>34){ G3.lowDone=1; G3.q=.7; G3.mir.visible=false; }
  const k=1-Math.exp(-dt*5); if(G3.goal){ const g=G3.goal; let dy=g.yaw-G3.yaw; dy=Math.atan2(Math.sin(dy),Math.cos(dy)); G3.yaw+=dy*k; G3.pit+=(g.pit-G3.pit)*k; G3.dist+=(g.dist-G3.dist)*k; G3.tx+=(g.t[0]-G3.tx)*k; G3.ty+=(g.t[1]-G3.ty)*k; G3.tz+=(g.t[2]-G3.tz)*k; if(Math.abs(dy)<.004&&Math.abs(g.dist-G3.dist)<.01) G3.goal=null; } else if(G3.spin&&!G3.sel) G3.yaw-=dt*.09;
  G3.ex+=(G3.exT-G3.ex)*(1-Math.exp(-dt*4)); if(Math.abs(G3.ex-G3._ex)>.0005||G3._ex==null){ G3._ex=G3.ex; g3Pose(); }
  const fitD=G3.dist*Math.max(1,1.75/(w/h))*(el.dataset.fit?+el.dataset.fit*(G3.sel?.86:1):1), cp=Math.cos(G3.pit); G3.cam.position.set(G3.tx+Math.sin(-G3.yaw)*cp*fitD*1,G3.ty+Math.sin(G3.pit)*fitD,G3.tz+Math.cos(-G3.yaw)*cp*fitD); G3.cam.lookAt(G3.tx,G3.ty,G3.tz); if(G3.shift) G3.cam.setViewOffset(w,h,G3.shift*w,0,w,h); else G3.cam.clearViewOffset(); G3.fill.position.copy(G3.cam.position); G3.fill.position.y+=1.2; G3.cam.updateProjectionMatrix(); G3.cam.updateMatrixWorld();
  if(G3.stream){ const u=G3.stream.material.uniforms; u.t.value=G3.t; u.asp.value=w/h; u.a.value+=((G3.mode==='tunnel'?1:0)-u.a.value)*k; G3.stream.visible=u.a.value>.01; }
  const spin=G3.mode==='tunnel'?dt*14:0; if(spin) [G3.car,G3.mir].forEach(c=>{ const g=c.children.find(x=>x.userData.k==='wheel'); g&&g.children.forEach(x=>x.rotation.z-=spin); });
  G3.car._m.disc.emissiveIntensity=G3.mode==='tunnel'?0:.35+.25*Math.sin(G3.t*1.7);
  G3.ren.render(G3.scene,G3.cam); g3Labels();
}
// montera bilden i sidans plats (canvasen återanvänds när sidan ritas om)
function g3Update(){
  const el=document.getElementById('g3-slot'); if(!el){ G3.el=null; return; }
  if(G3.ok===false&&performance.now()-(G3.nar||0)<4000) return g3Fallback(el);
  g3Load().then(()=>{ const e=document.getElementById('g3-slot'); if(!e) return; if(!g3Init()) return g3Fallback(e); if(G3.cv.parentNode!==e) e.insertBefore(G3.cv,e.firstChild); G3.el=e; G3.lab=e.querySelector('.g3-labs'); const own=e.dataset.mode==='own'; G3.shift=own?0:+(e.dataset.shift||0); if(own){ G3.mode='studio'; G3.sel=null; G3.pick=null; } g3Rebuild(); g3Apply(); if(!G3.run){ G3.last=performance.now(); G3.run=requestAnimationFrame(g3Frame); } }).catch(e=>{ console.warn('3D',e); G3.ok=false; G3.nar=performance.now(); g3Fallback(el); });
}
function g3Fallback(el){ if(el.querySelector('.g3-fb')) return; el.insertAdjacentHTML('afterbegin',`<div class="g3-fb">${carSVG(S?myTeam():{...ownTeam()},760)}</div>`); }
afterRender=(function(orig){ return function(){ orig(); try{ g3Update(); }catch(e){ console.warn('3D',e); } }; })(afterRender);
