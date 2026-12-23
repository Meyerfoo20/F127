// ================= F1 27 Manager – grafik: upplösning, skärpa och jämn bild =================
// Scenen ritas i den upplösning datorn orkar och skalas skarpt upp till skärmens egna bildpunkter.
// Läget Auto mäter grafikkortet hela tiden och ändrar upplösningen åt båda håll.
const GRN={ // msaa = kantutjämning, mb = prov i rörelseoskärpan, sh = skuggornas upplösning, dpr/ut = tak för scenen och skärmen, far = hur långt bort detaljer ritas
  lag:   {n:'Låg',   q:.5, msaa:2, mb:0,  sh:1024, dpr:1,   ut:1.25, far:.55, min:.55, max:.8},
  mellan:{n:'Mellan',q:.75,msaa:2, mb:5,  sh:1536, dpr:1.25,ut:1.5,  far:.8,  min:.6,  max:1},
  hog:   {n:'Hög',   q:1,  msaa:4, mb:8,  sh:2048, dpr:1.5, ut:2,    far:1,   min:.65, max:1.15},
  ultra: {n:'Ultra', q:1,  msaa:4, mb:12, sh:4096, dpr:2,   ut:2,    far:1.35,min:.7,  max:1.35}};
const GRO=['lag','mellan','hog','ultra'], GR={s:1,niva:null,g:0,js:0,dt:0,n:0,hz:60,raw:[],sist:0,rs:0,tak:9,takT:0,ned:0,upp:0};
const grVal=()=>tvSet().graf||'auto';
function grLage(){ if(!GR.niva) grSatt(); return GRN[GR.niva]; }
function grSatt(){ // välj startläge: det sparade, eller ett rimligt för grafikkortet
  const v=grVal(); let k=v; if(v==='auto'){ k=tvSet().grafAuto; if(!GRN[k]){ let r=''; try{ const gl=G3.ren&&G3.ren.getContext(), x=gl&&gl.getExtension('WEBGL_debug_renderer_info'); r=x?gl.getParameter(x.UNMASKED_RENDERER_WEBGL):''; }catch(e){} k=/swiftshader|llvmpipe|basic render/i.test(r)?'lag':/intel|uhd|iris|radeon\(tm\) graphics|vega \d|mali|adreno/i.test(r)?'mellan':'hog'; } }
  GR.niva=k; const G=GRN[k]; GR.s=v==='auto'?clamp(tvSet().grafS||Math.min(1,G.max),G.min,G.max):v==='lag'?.75:v==='ultra'?1.35:1; if(v==='ultra'&&(window.devicePixelRatio||1)>1.4) GR.s=1; R3.q=G.q; GR.n=-20; GR.g=0; GR.ned=GR.upp=0; if(R3.sun&&R3.sun.shadow.mapSize.x!==G.sh){ R3.sun.shadow.mapSize.set(G.sh,G.sh); if(R3.sun.shadow.map){ R3.sun.shadow.map.dispose(); R3.sun.shadow.map=null; } } R3.W=0; }
// takten: på snabba skärmar visas varannan eller var tredje bild, så att varje bild hinner bli färdig i lugn och ro
function grTakt(now){
  if(GR.rs){ const d=now-GR.rs; if(d>2&&d<60){ GR.raw.push(d); if(GR.raw.length>90){ const L=GR.raw.splice(0).sort((a,b)=>a-b), m=L[18]; GR.hz=[60,75,90,100,120,144,165,180,240].reduce((a,b)=>Math.abs(1000/m-b)<Math.abs(1000/m-a)?b:a,60); } } } GR.rs=now;
  const div=tvSet().fps==='max'?1:Math.max(1,Math.floor(GR.hz/58)); GR.bud=1000/GR.hz*div; if(div>1&&now-GR.sist<(div-.5)*1000/GR.hz) return false; GR.sist=now; GR.t0=performance.now(); return true; }
function grFore(){ const gl=G3.ren.getContext(); if(GR.gl!==gl){ GR.gl=gl; GR.x=gl.getExtension('EXT_disjoint_timer_query_webgl2'); GR.f=null; } if(!GR.x) return; if(GR.f&&!GR.pa){ if(gl.getQueryParameter(GR.f,gl.QUERY_RESULT_AVAILABLE)){ if(!gl.getParameter(GR.x.GPU_DISJOINT_EXT)){ const ms=gl.getQueryParameter(GR.f,gl.QUERY_RESULT)/1e6; if(ms>.05&&ms<400) GR.g=GR.g?GR.g*.75+ms*.25:ms; } gl.deleteQuery(GR.f); GR.f=null; } } if(!GR.f&&++GR.fn%4===0||GR.fn==null){ GR.fn=GR.fn||0; GR.f=gl.createQuery(); gl.beginQuery(GR.x.TIME_ELAPSED_EXT,GR.f); GR.pa=1; } }
function grEfter(){ if(GR.pa){ GR.gl.endQuery(GR.x.TIME_ELAPSED_EXT); GR.pa=0; } if(GR.t0) GR.js=GR.js*.9+(performance.now()-GR.t0)*.1; }
// jämför med budgeten för en bild och ändra upplösningen i små steg
function grMat(dt){
  if(document.hidden||dt>250) return; GR.n++; if(GR.n<12) return; GR.dt=GR.dt?GR.dt*.94+dt*.06:dt; if(grVal()!=='auto'||GR.n<70) return; const G=grLage(), b=GR.bud||16.7, last=GR.g/b, seg=GR.dt>b*1.22, cpu=GR.js>GR.dt*.62; let s=GR.s; const nu=performance.now();
  if(GR.g){ if(last>.9||seg&&last>.55&&!cpu) s*=clamp(Math.sqrt(.76/Math.max(last,.8)),.75,.95); else if(last<.52&&!seg) s*=Math.min(1.12,Math.sqrt(.7/Math.max(.1,last))); }
  else { if(seg&&!cpu){ if(nu-GR.takT<4000) { GR.tak=GR.s-.05; } GR.hojd=0; s*=GR.dt>b*1.8?.8:.9; } else if(!seg&&GR.dt<b*1.1){ GR.hojd=(GR.hojd||0)+1; if(GR.hojd>4&&GR.s*1.07<GR.tak){ s*=1.07; GR.takT=nu; GR.hojd=0; } } }
  s=Math.round(clamp(s,G.min,G.max)*20)/20; GR.n=12; if(s!==GR.s){ GR.s=s; GR.g=0; GR.dt=0; GR.n=-6; GR.ned=GR.upp=0; tvSet().grafS=s; return; }
  const i=GRO.indexOf(GR.niva); if(s<=G.min+.001&&(GR.g?last>.9:seg&&!cpu)){ if(++GR.ned>2&&i>0) grByt(i-1); } else if(s>=G.max-.001&&GR.g&&last<.42&&i<GRO.length-1){ if(++GR.upp>6) grByt(i+1); } else GR.ned=GR.upp=0; }
function grByt(i){ const s=tvSet(); s.grafAuto=GRO[i]; delete s.grafS; tvSave(); GR.niva=null; grLage(); }
function grValj(v){ const s=tvSet(); s.graf=v; if(v==='auto'){ delete s.grafS; delete s.grafAuto; } tvSave(); GR.niva=null; GR.tak=9; grLage(); if(typeof tvPanel==='function'&&document.getElementById('tvset')){ tvPanel(); tvPanel(); } }
// skuggprogram och bilder skickas till grafikkortet innan racet visas, i stället för mitt i en kurva
async function grVarm(steg){ try{ const ren=G3.ren, sc=R3.scene; if(!ren||!sc) return; await steg('Värmer upp grafiken'); const till=[]; Object.values(R3.cars||{}).forEach(c=>{ if(!c.g.parent){ sc.add(c.g); till.push(c.g); } }); const T=new Set(); sc.traverse(o=>{ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m) for(const k in m){ const t=m[k]; if(t&&t.isTexture&&t.image&&t.version>0&&!t.isRenderTargetTexture) T.add(t); } }); }); let n=0; for(const t of T){ ren.initTexture(t); if(++n%6===0) await steg(); } ren.compile(sc,R3.cam); await steg(); till.forEach(g=>sc.remove(g)); }catch(e){ console.warn('uppvärmning',e); } }

// ---------------------------------------------------------------- inställningarna i racets panel
tvPanel=(function(orig){ return function(){ orig(); const p=document.getElementById('tvset'); if(!p) return; const v=grVal(), G=grLage(), s=tvSet(), up=R3.W?`${R3.W}×${R3.H}`:''; p.insertAdjacentHTML('afterbegin',`<div class="gr-val"><b>Grafik</b><div class="seg">${[['auto','Auto'],...GRO.map(k=>[k,GRN[k].n])].map(([k,t])=>`<button type="button" class="${v===k?'on':''}" onclick="grValj('${k}')">${t}</button>`).join('')}</div><small>${v==='auto'?`Anpassar sig efter datorn. Nu: ${G.n}${up?', '+up:''}`:up?`Ritas i ${up}`:'Fast nivå'}</small></div><label><input type="checkbox" ${s.osk!==false?'checked':''} onchange="tvOpt('osk',this.checked)"><span><b>Rörelseoskärpa</b><small>Av ger skarpare bild i fart</small></span></label><label><input type="checkbox" ${s.fps==='max'?'checked':''} onchange="tvOpt('fps',this.checked?'max':'')"><span><b>Obegränsad bildfrekvens</b><small>För skärmar över 75 Hz</small></span></label>`); }; })(tvPanel);

// ---------------------------------------------------------------- träd i tre detaljnivåer
function r3TradMin(k){ // långt bort: en handfull trianglar räcker
  const L=[]; if(k==='palm'){ L.push([new THREE.CylinderGeometry(.14,.2,7,3,1,true),'#7d6a50',r3M(0,3.5,0)]); for(let i=0;i<4;i++){ const g=new THREE.PlaneGeometry(2.9,.7,1,1); g.translate(1.4,0,0); g.rotateX(-Math.PI/2); g.rotateZ(-.32); g.computeVertexNormals(); L.push([g,i%2?'#3d5f2b':'#4a6e33',r3M(0,7,0,1,1,1,i*1.57+.4)]); } return r3MergeG(L); }
  if(k==='barr'){ L.push([new THREE.ConeGeometry(1.95,5.2,6,1,true),'#1a2f1d',r3M(0,3.6,0)],[new THREE.ConeGeometry(1.25,4.4,6,1,true),'#203a23',r3M(0,7.2,0)]); return r3MergeG(L); }
  const kl=(x,y,z,sx,sy,c)=>{ const g=new THREE.IcosahedronGeometry(1,0), P=g.attributes.position, N=g.attributes.normal; for(let i=0;i<P.count;i++){ const l=Math.hypot(P.getX(i),P.getY(i),P.getZ(i)); N.setXYZ(i,P.getX(i)/l,P.getY(i)/l+.25,P.getZ(i)/l); } L.push([g,c,r3M(x,y,z,sx,sy,sx)]); };
  if(k==='busk') kl(0,.6,0,1.75,1,'#525c30'); else { kl(0,4.6,0,2.35,2.45,'#406026'); } return r3MergeG(L); }
function grLod(m,d){ const f=grLage().far, L=m.userData.lod, c=m.userData.cull[3]*.62, e=d-c, q=e<60*f?0:e<230*f?1:2, [g,mt]=L[q]; if(m.geometry!==g) m.geometry=g; if(m.material!==mt) m.material=mt; }
function grIBild(cam,dx,dz,ch){ // ligger gruppen i sidled innanför bilden? (dx, dz från kameran)
  if(GR.fk!==cam.projectionMatrix.elements[0]+R3.clk||GR.fc!==cam){ GR.fk=cam.projectionMatrix.elements[0]+R3.clk; GR.fc=cam; const F=(GR.F=GR.F||new THREE.Frustum()).setFromProjectionMatrix((GR.M=GR.M||new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)); GR.pl=[0,1].map(i=>{ const p=F.planes[i]; return [p.normal.x,p.normal.z,p.distanceToPoint(cam.position)]; }); }
  const r=ch*.75+22; return GR.pl.every(p=>p[0]*dx+p[1]*dz+p[2]>-r); }
