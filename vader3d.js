// ================= F1 27 Manager – levande väder i 3D =================
// Samma prognos som styr racet (S.fc.race) styr bilden: molnen drar in några varv före regnet, regnet blöter banan,
// och när det slutar växer ett torrt spår fram där bilarna kör. Inget laddas om, allt ligger i delade värden (VDU).
const VDU={wet:{value:0},torr:{value:0},regn:{value:0},t:{value:0}}, VD={s:null,mal:null,tv:null,bl:[],lins:0,laj:0,env:null};

// ---------------------------------------------------------------- läget: hur är vädret i det här ögonblicket?
// regn = hur mycket som faller, vat = hur blöt banan är, torr = hur långt torrspåret kommit, mol = moln, front = regnridå på väg in
function vdFran(A,x){
  const n=A.length-1, r=q=>{ q=clamp(q,0,n); const i=Math.min(n-1,Math.floor(q)); return n<1?A[0]||0:r3mix(A[i],A[i+1],q-i); }, v=r(x); let topp=v; for(let i=Math.floor(x);i>=0&&(A[i]>.015||i===Math.floor(x));i--) topp=Math.max(topp,A[i]);
  const upp=r(x+.5)-r(x-.5), kvar=topp>.02?v/topp:1, faller=v<.015?0:upp>=-.001?1:r3sm(.74,.97,kvar); let mol=0, nara=0; for(let j=-5;j<=7;j+=.5){ const a=r3sm(.02,.28,r(x+j)); mol=Math.max(mol,a*(j<=0?1-r3sm(1,5.5,-j):1-r3sm(.4,7.5,j)*.96)); if(j>0&&r(x+j)>v+.04) nara=Math.max(nara,a*(1-j/6)); }
  return {regn:v*faller,vat:v,torr:(1-faller)*r3sm(.1,.62,1-kvar),mol,front:clamp(nara,0,1)*(1-faller)};
}
function vdLage(C){
  if(VD.tv) return VD.tv; const w=S&&S.weekend&&S.weekend.weather, id=C&&C.T?C.T.id:'x', b=.1+.24*((hashStr(id+(S?S.season+'_'+S.round:''))%100)/100); let o;
  const race=S&&S.fc&&S.fc.race&&S.fc.round===S.round&&!L3.kv&&(RACE||S.weekend&&S.weekend.stage==='race');
  if(race){ let x=RACE?RACE.lap:0; if(C&&C.type==='live'){ const l=L3.ord&&L3.ord[0]; if(l&&C.T) x=1+Math.max(0,l.ps)/C.T.LEN; } else if(C&&C.e&&C.e.lap!=null&&C.type!=='vis') x=C.e.lap+.5; if(RACE) x=Math.min(x,RACE.laps); o=vdFran(S.fc.race,x); }
  else { const r=clamp(w?w.rain:0,0,1), p=S&&S.fc&&S.fc.q&&L3.kv?S.fc.q.prob/100:0; o={regn:r,vat:r,torr:0,mol:Math.max(r3sm(.02,.3,r),p*.55),front:0}; }
  o.mol=Math.max(b,o.mol); return o;
}
// ---------------------------------------------------------------- ljus, dis och himmel
function vdSatt(v){
  const W=R3W, M=W.M; if(!M||!R3.scene) return; const st=r3sm(.35,.97,v.mol), n=M.natt, c=VD.c||(VD.c=[0,0,0].map(()=>new THREE.Color())), yta=v.vat<.004?0:1-Math.exp(-v.vat*4.6);
  VDU.wet.value=yta; VDU.torr.value=v.torr; VDU.regn.value=v.regn; W.rain=v.vat; W.regnar=v.regn;
  const f=R3.scene.fog; if(f){ f.color.copy(c[0].set(M.dim)).lerp(c[1].set(n?'#141821':'#8f999f'),clamp(st*.7+v.regn*.4,0,.95)); f.density=(n?.0009:.00055)+st*.00016+Math.pow(v.regn,.8)*.0025+yta*.0002*(1-v.torr); }
  R3.sun.intensity=M.si*(n?1-v.regn*.12:1-.87*st); R3.sun.color.set(M.sc).lerp(c[1].set('#dfe6ec'),n?0:st*.7); R3.hem.color.set(n?'#b9bfcc':M.sky[1]).lerp(c[1].set('#ffffff'),n?0:.35).lerp(c[1].set('#c6ced5'),n?0:st*.75); R3.hem.intensity=M.amb*(1+(n?.15:.3)*st);
  let bl=0; const t=R3.clk||0; VD.bl.forEach(b=>{ const u=t-b.t; if(u>=0&&u<.7) bl=Math.max(bl,b.k*(Math.exp(-u*16)+.75*Math.exp(-Math.pow((u-.16)*22,2))+.4*Math.exp(-Math.pow((u-.34)*16,2)))); }); R3.hem.intensity+=bl*(n?1.1:.9);
  const u=W.sky&&W.sky.material.uniforms; if(u&&u.mol){ u.mol.value=v.mol; u.regn.value=v.regn; u.front.value=v.front; u.bl.value=bl; u.tid.value=t; }
  if(W.berg&&W.berg.material&&W.berg.material.color){ const m=W.berg.material; if(!m.userData.bas) m.userData.bas=m.color.clone(); m.color.copy(m.userData.bas).multiplyScalar(n?1:1-.38*st); }
  if(W.asf) W.asf.material.envMapIntensity=r3mix(.35,n?.22:.85,yta); R3.fx.material.uniforms.lj.value=(n?.62:M.kvall?.8:1)*(1-(n?0:st*.3)); R3.post.fi.uniforms.ex.value=n?1.0:M.kvall?.86:.76+st*.13; VD.st=st; VD.yta=yta;
}
function vdTick(C,dt,snabb){
  const m=vdLage(C); if(!VD.s||snabb||VD.C!==C) VD.s={...m}; else { const k=1-Math.exp(-dt/.8); for(const q in m) VD.s[q]+=(m[q]-VD.s[q])*k; } VD.C=C; const v=VD.s;
  if(v.regn>.5&&!VD.tv&&Math.random()<dt/20){ const k=.5+Math.random()*.7; VD.bl=VD.bl.filter(b=>R3.clk-b.t<2); VD.bl.push({t:R3.clk,k}); vdMuller(k); }
  vdSatt(v); if(VD.envM!=null&&Math.abs(v.mol-VD.envM)>.24&&R3.clk-(VD.envT||0)>5) vdEnv(v); vdLjud(v);
}
// omgivningen som speglas i lack och vatten byts när molnen kommit eller gått
function vdEnv(v){
  const M=R3W.M, es=new THREE.Scene(), sk=r3Sky(M); Object.assign(sk.material.uniforms.mol,{value:v.mol}); sk.material.uniforms.regn.value=v.regn; sk.material.uniforms.front.value=v.front; es.add(sk);
  const gm=new THREE.Mesh(new THREE.CircleGeometry(90,24).rotateX(-Math.PI/2),new THREE.MeshBasicMaterial({color:new THREE.Color(M.natt?'#23252a':'#5a5b5e')})); gm.position.y=-1.2; es.add(gm); if(M.natt) for(let i=0;i<14;i++){ const b=new THREE.Mesh(new THREE.BoxGeometry(7,.5,2),new THREE.MeshBasicMaterial({color:new THREE.Color(26,28,32)})); b.position.set((i-7)*11,13,i%2?13:-13); es.add(b); }
  const pm=new THREE.PMREMGenerator(G3.ren), rt=pm.fromScene(es,.02,.1,200), ny=rt.texture, gl=R3.env; pm.dispose(); es.traverse(o=>{ if(o.geometry) o.geometry.dispose(); if(o.material) o.material.dispose(); });
  const byt=o=>o&&o.traverse&&o.traverse(q=>{ (Array.isArray(q.material)?q.material:[q.material]).forEach(m=>{ if(m&&m.envMap&&m.envMap===gl) m.envMap=ny; }); }); if(gl){ byt(R3.scene); Object.values(R3.cars||{}).forEach(o=>byt(o.g)); if(L3.scO) byt(L3.scO.g); }
  if(typeof KV!=='undefined'&&KV.spEnv===gl) KV.spEnv=ny; const g=VD.envG; VD.envG=VD.envRT; VD.envRT=rt; if(g) g.dispose(); R3.env=ny; R3.scene.environment=ny; VD.envM=v.mol; VD.envT=R3.clk||0;
}
// ---------------------------------------------------------------- himlen: två molnlager som driver, regnridå och blixtar
r3Sky=function(M){
  const c=h=>new THREE.Color(h), e=M.sol[0]*Math.PI/180,a=M.sol[1]*Math.PI/180, sd=new THREE.Vector3(Math.cos(e)*Math.sin(a),Math.sin(e),-Math.cos(e)*Math.cos(a)), va=((S&&S.fc?S.fc.wind*37+S.round*71:40)%360)*Math.PI/180;
  const m=new THREE.ShaderMaterial({side:THREE.BackSide,depthWrite:false,fog:false,uniforms:{a:{value:c(M.sky[0])},b:{value:c(M.sky[1])},c:{value:c(M.sky[2])},sd:{value:sd},sc:{value:c(M.sc)},nT:{value:r3Noise()},nt:{value:M.natt?1:0},dm:{value:c(M.dim)},dk:{value:0},mol:{value:.2},regn:{value:0},front:{value:0},bl:{value:0},tid:{value:0},wd:{value:new THREE.Vector2(Math.cos(va),Math.sin(va))},g1:{value:c(M.natt?'#1d222d':'#a3adb4')},g2:{value:c(M.natt?'#0c0f15':'#59636c')}},vertexShader:'varying vec3 d;void main(){d=position;vec4 p=projectionMatrix*mat4(mat3(modelViewMatrix))*vec4(position,1.);gl_Position=p.xyww;}',
    fragmentShader:`uniform vec3 a,b,c,sd,sc,dm,g1,g2;uniform sampler2D nT;uniform float nt,dk,mol,regn,front,bl,tid;uniform vec2 wd;varying vec3 d;
      float fb(vec2 q){return texture2D(nT,q*.13).r*.5+texture2D(nT,q*.31+.37).r*.27+texture2D(nT,q*.77+.11).r*.15+texture2D(nT,q*1.9).g*.08;}
      void main(){vec3 D=normalize(d);float h=max(D.y,0.);vec3 k=mix(c,b,smoothstep(0.,.16,h));k=mix(k,a,smoothstep(.1,.75,h));
      float e=dot(normalize(D.xz+1e-5),wd), lm=clamp(mol*1.62-.56+e*.85*(1.-mol)*smoothstep(.36,.6,mol)*(1.-D.y*.7),0.,1.); lm=smoothstep(0.,1.,lm);
      float s=max(dot(D,sd),0.);if(nt<.5)k+=sc*(pow(s,900.)*14.*(1.-smoothstep(.2,.6,lm))+(pow(s,24.)*.28+pow(s,5.)*.08)*(1.-lm*.9));
      vec2 q=D.xz/(D.y+.18)-wd*tid*.006; float f=fb(q), f2=fb(q*.62+wd*tid*.002+7.3); float hz=smoothstep(.0,.14,D.y);
      vec3 gr=mix(g1,g2,clamp(lm*.75+regn*.35,0.,1.));
      k=mix(k,gr*(nt<.5?1.04:1.),lm*.9);
      float tk=smoothstep(.56-lm*.34,.78-lm*.22,f)*hz; float sk=smoothstep(.36,.72,f2);
      vec3 ljus=mix(mix(c,vec3(1.),.6),g1*1.18,lm), mork=mix(mix(b,c,.45)*.72,g2*.82,lm); vec3 mc=mix(ljus,mork,clamp(sk*.8+(f-.5)*.9+lm*.1,0.,1.)); if(nt<.5)mc+=sc*pow(s,7.)*.22*(1.-lm);
      if(nt<.5)k=mix(k,mc,tk*mix(.72,.88,lm));else k=mix(k,k*1.6+.008,tk*.6);
      float az=atan(D.z,D.x), rn=texture2D(nT,vec2(az*.9+tid*.002,.3)).r*.6+texture2D(nT,vec2(az*3.1,.7+D.y*.2)).r*.4, rd=max(front*smoothstep(.15,.9,e),regn*.55);
      k=mix(k,gr*mix(.92,.72,rn),rd*smoothstep(.3,.02,D.y)*(.45+.5*rn));
      k+=vec3(.62,.74,1.)*bl*(.25+.9*tk*sk)*(nt<.5?.55:.4);
      k=mix(k,dm,dk*(1.-smoothstep(-.01,.11,D.y)));gl_FragColor=vec4(k,1.);}`});
  const s=new THREE.Mesh(new THREE.SphereGeometry(100,32,20),m); s.frustumCulled=false; s.renderOrder=50; /* himlen ritas sist, bara där inget annat täcker */ s.userData.sd=sd; return s;
};
// ---------------------------------------------------------------- fallande regn runt kameran
function vdDroppar(){
  const n=5200, g=new THREE.InstancedBufferGeometry(), A=new Float32Array(n*4), r=seeded(77); for(let i=0;i<n*4;i++) A[i]=r(); g.setAttribute('position',new THREE.Float32BufferAttribute([-1,0,0,1,0,0,1,1,0,-1,1,0],3)); g.setIndex([0,1,2,0,2,3]); g.setAttribute('s',new THREE.InstancedBufferAttribute(A,4)); g.instanceCount=n;
  const m=new THREE.ShaderMaterial({transparent:true,depthWrite:false,uniforms:{cp:{value:new THREE.Vector3()},cv:{value:new THREE.Vector3()},vel:{value:new THREE.Vector3(1.5,-10,1)},t:{value:0},n:{value:0},px:{value:new THREE.Vector2(1600,900)},nf:{value:1.4},fa:{value:new THREE.Color(.8,.85,.9)}},
    vertexShader:`attribute vec4 s;uniform vec3 cp,cv,vel;uniform float t,n,nf;uniform vec2 px;varying float al;varying float vx;
      void main(){vec3 B=vec3(38.,20.,38.);vec3 p=mod(s.xyz*B+vel*t*(.82+.36*s.w)-cp,B)-B*.5+cp;vec3 e=p-(vel*(.82+.36*s.w)-cv)*.019;vec4 a=projectionMatrix*viewMatrix*vec4(p,1.),b=projectionMatrix*viewMatrix*vec4(e,1.);
      float D=a.w;al=smoothstep(nf*.6,nf*1.6,D)*(1.-smoothstep(13.,19.,D))*step(fract(s.w*7.31+s.x),n);if(al<=0.||a.w<.3||b.w<.3){gl_Position=vec4(2.,2.,2.,1.);return;}
      vec2 u=(b.xy/b.w-a.xy/a.w)*px;vec2 q=normalize(vec2(-u.y,u.x)+1e-5);float w=max(.75,.0055*projectionMatrix[1][1]*px.y*.5/D);vec4 c=mix(a,b,position.y);c.xy+=q*position.x*w/px*c.w*1.;al*=min(1.,.5+.9/w)*(1.-.35*position.y);vx=position.x;gl_Position=c;}`,
    fragmentShader:'uniform vec3 fa;varying float al,vx;void main(){gl_FragColor=vec4(fa,al*.34*(1.-vx*vx*.8));}'});
  const o=new THREE.Mesh(g,m); o.frustumCulled=false; o.renderOrder=30; return o;
}
// ---------------------------------------------------------------- speglingar i den blöta asfalten (asfalten skriver sin blankhet i alfakanalen, .55-1)
function vdPost(){
  const V='varying vec2 u;void main(){u=uv;gl_Position=vec4(position.xy,0.,1.);}';
  return new THREE.ShaderMaterial({depthTest:false,depthWrite:false,uniforms:{c:{value:null},d:{value:null},iv:{value:new THREE.Matrix4()},vp:{value:new THREE.Matrix4()},cp:{value:new THREE.Vector3()},f:{value:new THREE.Vector3()},nT:{value:r3Noise()},t:{value:0},rg:{value:0}},vertexShader:V,fragmentShader:`uniform sampler2D c,d,nT;uniform mat4 iv,vp;uniform vec3 cp,f;uniform float t,rg;varying vec2 u;
    vec3 W(vec2 g,float z){vec4 p=iv*vec4(g*2.-1.,z*2.-1.,1.);return p.xyz/p.w;}
    void main(){vec4 A=texture2D(c,u);gl_FragColor=A;if(A.a<.53||A.a>.985)return;float z=texture2D(d,u).r;if(z>.99999)return;vec3 p=W(u,z),v=p-cp;float L=length(v);v/=L;float ref=(1.-A.a)/.45;
      vec2 n=(texture2D(nT,p.xz*.55+t*.013).rg-.5)*(.05-.03*ref)+(texture2D(nT,p.xz*2.3-t*.21).rg-.5)*.05*rg*(1.-smoothstep(10.,60.,L));vec3 r=reflect(v,normalize(vec3(n.x,1.,n.y)));r.y=max(r.y,.015);
      float j=fract(sin(dot(gl_FragCoord.xy,vec2(12.98,78.2)))*43758.5),s=.22+.0012*L,hit=0.;vec2 g=u;for(int i=0;i<20;i++){vec3 q=p+r*s*(1.+j*.2);vec4 k=vp*vec4(q,1.);if(k.w<=.1)break;g=k.xy/k.w*.5+.5;if(g.x<0.||g.x>1.||g.y>1.||g.y<0.)break;float dz=texture2D(d,g).r;if(dz<.99999){vec3 w=W(g,dz);float a=dot(q-cp,f),b=dot(w-cp,f);if(a>b+.01&&a-b<.7+s*.45&&w.y>p.y+.04){hit=1.;break;}}s*=1.32;}
      if(hit<.5)return;float sp=(.0012+.0022*min(1.,s*.12))*(1.4-ref);vec3 R=vec3(0.);for(int i=-2;i<=2;i++)R+=min(texture2D(c,g+vec2(float(i)*sp*.25,float(i)*sp*1.6)).rgb,vec3(5.));R*=.2;
      float fr=.10+.90*pow(1.-max(0.,-v.y),3.2);vec2 ka=smoothstep(vec2(0.),vec2(.08),g)*smoothstep(vec2(0.),vec2(.08),1.-g);gl_FragColor=vec4(mix(A.rgb,R*.9,clamp(ref*fr*1.15,0.,.85)*ka.x*ka.y*(1.-smoothstep(25.,60.,s))),A.a);}`});
}
// ---------------------------------------------------------------- varje bildruta, strax före ritningen
function vdRita(cut){
  const cam=R3.cam, sc=R3.scene, t=(R3.clk||0), inne=VD.inne!=null&&Math.abs(t-VD.inne)<.12, v=VD.s||{regn:0}, dt=Math.max(.004,Math.min(.1,R3.dt||.016)); VDU.t.value=t%600; if(R3W.sky&&R3W.sky.material.uniforms.tid) R3W.sky.material.uniforms.tid.value=t; if(!VD.dr){ VD.dr=vdDroppar(); VD.sr=vdPost(); } if(VD.dr.parent!==sc) sc.add(VD.dr);
  const u=VD.dr.material.uniforms, vi=S&&S.fc?S.fc.wind/3.6*.55:2, wd=R3W.sky&&R3W.sky.material.uniforms.wd.value; const P=cam.position; if(!VD.kp||cut||VD.kp.distanceTo(P)>14){ VD.kp=P.clone(); if(!VD.kv||cut) VD.kv=new THREE.Vector3(); } else { const w=P.clone().sub(VD.kp).multiplyScalar(1/dt); if(w.length()>95) w.setLength(95); VD.kv.lerp(w,Math.min(1,dt*9)); VD.kp.copy(P); }
  u.cp.value.copy(P); u.cv.value.copy(VD.kv); u.t.value=t%900; u.px.value.set(R3.W||1600,R3.H||900); u.n.value=inne?0:Math.min(1,Math.pow(v.regn,.75)*1.15); u.nf.value=clamp(.5/Math.tan(cam.fov*Math.PI/360),1.1,8); if(wd) u.vel.value.set(-wd.x*vi,-9.6,-wd.y*vi); const n=R3W.M&&R3W.M.natt; u.fa.value.setRGB(n?.62:.74,n?.66:.79,n?.72:.84); VD.dr.visible=u.n.value>.01;
  // droppar på linsen: fylls på i regn och av plask från bilen framför, rinner av när det slutar
  const k=VD.kam||'', mal=inne?0:(({onb:.75,jakt:.45,bana:.42,grid:.42,box:.35,heli:.12,krash:.3,flyg:0})[k]??.5)*Math.min(1,v.regn*1.7+(k==='onb'||k==='jakt'?(VD.plask||0)*.55:0)); if(cut) VD.lins=mal; else VD.lins+=(mal-VD.lins)*(1-Math.exp(-dt/(mal>VD.lins?1.2:4.5))); const f=R3.post.fi.uniforms; if(f.ln){ f.ln.value=VD.lins; f.lv.value=k==='onb'||k==='jakt'&&VD.kv.length()>25?1:0; f.t.value=t%60; } VD.laj=clamp(v.regn*.55,0,1);
}
const vdBlot=()=>VD.yta>.03&&VD.sr;
r3TunnelVis=(function(orig){ return function(C,sh){ const r=orig(C,sh), L=R3W.tunnlar; if(L&&L.length&&C&&C.T===R3W.T&&VD.s&&VD.s.regn>.01){ const T=C.T, cam=R3.cam.position; for(const U of L){ let bd=1e9,bi=0; for(let i=U.i0-2;i<=U.i1+2;i++){ const d=Math.hypot(T.X[i]-cam.x,T.Z[i]-cam.z); if(d<bd){ bd=d; bi=i; } } const l=(cam.x-T.X[bi])*-T.tz[bi]+(cam.z-T.Z[bi])*T.tx[bi], y=cam.y-T.h[bi]; if(bd<14&&bi>U.i0&&bi<U.i1&&l>U.A(bi)&&l<U.B(bi)&&y<U.tak) VD.inne=R3.clk||0; } } return r; }; })(r3TunnelVis);

// ---------------------------------------------------------------- plask: två hjulplymer, en hög kvast bakom bilen och småstänk vid däcken
function vdPlask(C,t,put,at,W,H,trail){
  const v=VD.s; if(!v||VD.yta<.05) return; const kp=R3.cam.position, n=R3W.M.natt, lista=C.cars.map(c=>({c,p:C.pos[c.id]})).filter(q=>q.p&&q.p.sp>11&&!(q.c.crash!=null&&t>q.c.crash)).map(q=>({...q,d:Math.hypot(q.p.x-kp.x,q.p.z-kp.z)})).filter(q=>q.d<650).sort((a,b)=>a.d-b.d); let pl=0; const f=n?[.36,.38,.43]:[.70,.735,.77];
  const tat=({jakt:.5,heli:.72,flyg:.72,bana:.85}[VD.kam]||1);   // följekameror ska se bilen genom plasket
  lista.forEach(({c,p,d},i)=>{ // hur mycket vatten ligger där bilen kör? på torrspåret nästan inget
    const lin=C.T.f(C.T.lin,c.s?c.s(t):p.s), av=Math.abs(p.l-lin), tr=v.torr*Math.exp(-Math.pow(av/(1.1+v.torr*1.5),4)), vatten=VD.yta*(1-.94*tr)*(.35+.65*Math.min(1,v.vat*1.9)); if(vatten<.05) return; const nara=i<4&&d<140, rt=nara?46:i<9?22:10, liv=nara?2.0:1.6;
    if(d<45&&d>1) pl=Math.max(pl,vatten*r3sm(45,8,d)*Math.min(1,p.sp/45));
    trail(c,-99,t,rt,liv,(te,ag,k)=>{ const q=at(c,te); if(q.sp<11) return; const z=k%3-1, w=W(q,-2.3,z*.72), fart=Math.min(1.15,q.sp/62), hog=z===0?1.35:.8, med=q.sp*.30*(1-Math.exp(-ag*2.6))/2.6*2.2, a=tat*vatten*fart*(z===0?.74:.7)*Math.pow(1-ag/liv,1.3)*r3sm(0,.05,ag)*(nara?1:i<9?1.25:1.7), sp=ag*(.8+1.5*fart);
      const st=.95+ag*(3.6+2.4*H(k,5))*fart*(nara?1:1.5); put(w[0]+Math.cos(q.yaw)*med+(H(k,1)-.5)*sp*2.2,Math.max(st*.40,.28+hog*fart*(3.4*ag-1.15*ag*ag)*(.55+.6*H(k,2))),w[1]-Math.sin(q.yaw)*med+(H(k,3)-.5)*sp*2.2,st,f[0],f[1],f[2],a,H(k,4)*6+ag*.7); });
    if(nara) trail(c,-99,t,90,.34,(te,ag,k)=>{ const q=at(c,te); if(q.sp<11) return; const s=k%2?1:-1, fr=k%4<2, w=W(q,fr?1.5:-1.6,s*(1.0+ag*(2.6+2.4*H(k,1)))), b=q.sp*.55*ag; put(w[0]+Math.cos(q.yaw)*b,Math.max(.03,.12+(1.1+2.2*H(k,2))*ag-5*ag*ag),w[1]-Math.sin(q.yaw)*b,.16+ag*1.1,f[0],f[1],f[2],vatten*.85*Math.min(1,q.sp/50)*(1-ag/.34),H(k,4)*6); }); });
  VD.plask=pl;
}
// ---------------------------------------------------------------- ljud: regn mot marken, tätare ombord, och åska
function vdLjud(v){
  const c=TV.ctx; if(!c||!TV.master||c.state!=='running') return; if(!VD.lj||VD.lj.c!==c){ if(v.regn<.02) return; const n=c.sampleRate*3, b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0); let l=0; for(let i=0;i<n;i++){ const w=Math.random()*2-1; l=l*.6+w*.4; d[i]=l*.7+(Math.random()<.0035?(Math.random()*2-1)*1.6:0); } for(let i=0;i<2000;i++) d[i]=d[i]*i/2000+d[n-2000+i]*(1-i/2000); const s=c.createBufferSource(), hp=c.createBiquadFilter(), lp=c.createBiquadFilter(), g=c.createGain(); s.buffer=b; s.loop=true; s.loopEnd=(n-2000)/c.sampleRate; hp.type='highpass'; hp.frequency.value=500; lp.type='lowpass'; lp.frequency.value=6500; g.gain.value=0; s.connect(hp); hp.connect(lp); lp.connect(g); g.connect(TV.master); s.start(); VD.lj={c,g,lp}; }
  const inne=VD.inne!=null&&Math.abs((R3.clk||0)-VD.inne)<.12, k=VD.kam==='onb'?.8:1; VD.lj.g.gain.setTargetAtTime(inne?0:Math.pow(v.regn,.7)*.16*k,c.currentTime,.4); VD.lj.lp.frequency.setTargetAtTime(VD.kam==='onb'?3200:6500,c.currentTime,.3);
}
function vdTyst(){ if(VD.lj) try{ VD.lj.g.gain.setTargetAtTime(0,VD.lj.c.currentTime,.2); }catch(e){} }
function vdMuller(k){ const c=TV.ctx; if(!c||!TV.master||c.state!=='running') return; const n=c.sampleRate*4, b=c.createBuffer(1,n,c.sampleRate), d=b.getChannelData(0); let l=0; for(let i=0;i<n;i++){ const u=i/n; l=l*.985+(Math.random()*2-1)*.015; d[i]=l*9*Math.min(1,u*25)*Math.pow(1-u,2.2)*(.65+.35*Math.sin(u*31+Math.sin(u*11)*3)); } const s=c.createBufferSource(), f=c.createBiquadFilter(), g=c.createGain(); s.buffer=b; f.type='lowpass'; f.frequency.value=170; g.gain.value=.5*k; s.connect(f); f.connect(g); g.connect(TV.master); s.start(c.currentTime+.7+Math.random()*2); }
