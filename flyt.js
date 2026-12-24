// ================= F1 27 Manager – flyt i 3D =================
// 3D stängs aldrig av för att datorn är långsam eller för att något går fel. En bild som misslyckas hoppas över.
// Fortsätter felen byggs 3D-bilden om, och under tiden visas kartan. Går datorn tungt sänks bara upplösningen.
const FL={miss:0,forsok:0,vila:0,sist:0,n:0,tak:0,bra:0,tapp:0,fps:0,fn:0,ft:0};
const FLQ=[1,.72,.5,.38];

// ---------------------------------------------------------------- fel och återhämtning
const flRedo=()=>performance.now()>=FL.vila;
function flRensa(){ R3.wkey=null; R3W.key=null; R3.W=0; R3.vp=null; }
function flVila(){ FL.vila=performance.now()+Math.min(8000,500*2**FL.forsok); FL.forsok=Math.min(5,FL.forsok+1); FL.miss=0; }
function flMiss(var_,e,bort){ // en bild gick fel. Femton i rad: bygg om
  if(FL.miss<3) console.warn(var_,e); if(++FL.miss<15) return false; flVila(); flRensa(); try{ bort(); }catch(x){ console.warn('3D städning',x); } return true; }
function flLaddfel(var_,e){ console.warn(var_,e); flVila(); flRensa(); }
function flOk(){ FL.miss=0; if(FL.forsok&&performance.now()>FL.vila+6000) FL.forsok=0; }

// tappar webbläsaren grafikkortet och inte får tillbaka det görs en ny 3D-yta
function flNyYta(){ const r=G3.ren; try{ L3.on&&l3Gom(); l3Bort(); L3.laddar=null; if(R3.on) r3Stop(); }catch(e){ console.warn(e); } try{ r&&r.dispose(); }catch(e){} if(G3.cv&&G3.cv.parentNode) G3.cv.remove(); const slot=G3.el; if(G3.run) cancelAnimationFrame(G3.run); G3.run=0; G3.ren=null; G3.cv=null; G3.ok=undefined; L3.lost=0; R3.rk=null; if(R3.sun&&R3.sun.shadow.map){ R3.sun.shadow.map.dispose(); R3.sun.shadow.map=null; } ['rt','r0','r2','b1','b2'].forEach(k=>R3[k]=null); flRensa(); if(slot&&slot.isConnected&&typeof g3Update==='function') try{ g3Update(); }catch(e){ console.warn(e); } }
setInterval(()=>{ if(document.hidden||!G3.ren){ FL.tapp=0; return; } let bort=false; try{ bort=G3.ren.getContext().isContextLost(); }catch(e){ bort=true; } if(!bort){ FL.tapp=0; return; } if(++FL.tapp>=3){ FL.tapp=0; flNyYta(); } },1000);

// ---------------------------------------------------------------- upplösningen följer datorn, åt båda hållen
function flTakt(ms){ if(document.hidden||ms>400) return; FL.n++; if(FL.n<12) return; R3.ms+=(ms-R3.ms)*.05; const i=Math.max(0,FLQ.indexOf(R3.q));
  if(FL.n>60&&R3.ms>(i<2?30:45)&&i<FLQ.length-1){ if(FL.bra&&performance.now()-FL.bra<20000) FL.tak=i+1; R3.q=FLQ[i+1]; R3.ms=16; FL.n=0; FL.upp=0; return; } // tålde inte höjningen: stanna på nivån under
  if(i>FL.tak&&R3.ms<18.5){ if(++FL.upp>600){ R3.q=FLQ[i-1]; R3.ms=16; FL.n=0; FL.upp=0; FL.bra=performance.now(); } } else FL.upp=0; }

// ---------------------------------------------------------------- rita bara det som kan synas
function flIBild(cam,dx,dz,ch){ // ligger gruppen i sidled innanför bilden? dx och dz räknas från kameran
  const P=cam.projectionMatrix.elements, V=cam.matrixWorldInverse.elements, k=P[0]+P[8]*7+V[0]*3+V[2]*5+V[12]+V[14]; if(FL.k!==k||FL.c!==cam){ FL.k=k; FL.c=cam; const F=(FL.F=FL.F||new THREE.Frustum()).setFromProjectionMatrix((FL.M=FL.M||new THREE.Matrix4()).multiplyMatrices(cam.projectionMatrix,cam.matrixWorldInverse)); FL.pl=[0,1].map(i=>{ const p=F.planes[i]; return [p.normal.x,p.normal.z,p.distanceToPoint(cam.position)]; }); }
  const r=ch*.75+22; return FL.pl[0][0]*dx+FL.pl[0][1]*dz+FL.pl[0][2]>-r&&FL.pl[1][0]*dx+FL.pl[1][1]*dz+FL.pl[1][2]>-r; }

// ---------------------------------------------------------------- allt laddas till grafikkortet före start, så att det inte hackar första varvet
async function flVarm(steg){ try{ const ren=G3.ren, sc=R3.scene; if(!ren||!sc) return; await steg('Värmer upp grafiken'); const till=[]; Object.values(R3.cars||{}).forEach(c=>{ if(!c.g.parent){ sc.add(c.g); till.push(c.g); } }); const T=new Set(); sc.traverse(o=>{ (Array.isArray(o.material)?o.material:[o.material]).forEach(m=>{ if(m) for(const k in m){ const t=m[k]; if(t&&t.isTexture&&t.image&&t.version>0&&!t.isRenderTargetTexture) T.add(t); } }); }); let n=0; for(const t of T){ ren.initTexture(t); if(++n%6===0) await steg(); } ren.compile(sc,R3.cam); await steg(); till.forEach(g=>sc.remove(g)); }catch(e){ console.warn('uppvärmning',e); } }

// ---------------------------------------------------------------- vilket grafikkort ritar? Utan hårdvaruacceleration gör processorn allt, och då hjälper inget annat
function flKort(){ if(FL.kort!=null) return FL.kort; if(!G3.ren) return ''; let n=''; try{ const gl=G3.ren.getContext(), e=gl.getExtension('WEBGL_debug_renderer_info'); n=e?String(gl.getParameter(e.UNMASKED_RENDERER_WEBGL)):''; }catch(e){} FL.mjuk=/swiftshader|llvmpipe|software|basic render/i.test(n); const d=(n.match(/^ANGLE \([^,]+,\s*(.*)$/)||[0,n])[1].replace(/\((R|TM)\)/gi,'').replace(/\s*(\(0x|Direct3D|OpenGL|vs_).*$/i,'').replace(/^(NVIDIA|AMD) (?=\1|GeForce|Radeon)/i,'').replace(/\s+/g,' ').trim(); return FL.kort=(FL.mjuk?'inget grafikkort':d).slice(0,44); }
setInterval(()=>{ if(FL.sagt||!L3.on) return; flKort(); FL.sagt=1; if(FL.mjuk) toast('Webbläsaren ritar 3D utan grafikkortet. Slå på hårdvaruacceleration i webbläsarens inställningar, då blir det mycket mjukare.'); },3000);

// ---------------------------------------------------------------- bildräknaren
(function flRakna(now){ requestAnimationFrame(flRakna); if(!tvSet||!S||tvSet().fps!==true){ if(FL.el){ FL.el.remove(); FL.el=null; } FL.ft=0; return; } const pa=L3.on||R3.on||RI.on, h=pa&&document.querySelector('.h24'); if(!h){ if(FL.el){ FL.el.remove(); FL.el=null; } FL.ft=0; return; }
  if(!FL.ft){ FL.ft=now; FL.fn=0; return; } FL.fn++; if(now-FL.ft<500) return; const f=Math.round(FL.fn*1000/(now-FL.ft)); FL.ft=now; FL.fn=0; if(!FL.el||!h.contains(FL.el)){ FL.el&&FL.el.remove(); FL.el=document.createElement('div'); FL.el.id='flfps'; h.appendChild(FL.el); } FL.el.textContent=`${f} fps, ${Math.round(R3.q*100)} %${flKort()?', '+flKort():''}`; })(0);

// ---------------------------------------------------------------- mark och asfalt delas i rutor, så att bara det som är i bild ritas
function flDela(m,rut=320){ const g=m.geometry, P=g.attributes.position; if(!P||g.groups.length>1||Array.isArray(m.material)||g.drawRange.count!==Infinity) return 0; const ix=g.index?g.index.array:null, n=ix?ix.length:P.count; if(n<15000) return 0;
  const B=new Map(), X=P.array, st=P.isInterleavedBufferAttribute?0:P.itemSize; if(!st) return 0; for(let i=0;i<n;i+=3){ const a=ix?ix[i]:i, b=ix?ix[i+1]:i+1, c=ix?ix[i+2]:i+2, k=Math.floor((X[a*st]+X[b*st]+X[c*st])/3/rut)*4096+Math.floor((X[a*st+2]+X[b*st+2]+X[c*st+2])/3/rut); let L=B.get(k); if(!L) B.set(k,L=[]); L.push(a,b,c); }
  if(B.size<3||B.size>400) return 0; const del=[]; B.forEach(L=>{ const q=new THREE.BufferGeometry(); for(const k in g.attributes) q.setAttribute(k,g.attributes[k]); q.setIndex(new THREE.BufferAttribute(P.count>65535?new Uint32Array(L):new Uint16Array(L),1)); let x0=1e9,x1=-1e9,y0=1e9,y1=-1e9,z0=1e9,z1=-1e9; for(const i of L){ const x=X[i*st],y=X[i*st+1],z=X[i*st+2]; if(x<x0)x0=x; if(x>x1)x1=x; if(y<y0)y0=y; if(y>y1)y1=y; if(z<z0)z0=z; if(z>z1)z1=z; } q.boundingSphere=new THREE.Sphere(new THREE.Vector3((x0+x1)/2,(y0+y1)/2,(z0+z1)/2),Math.hypot(x1-x0,y1-y0,z1-z0)/2+4); del.push(q); });
  del.slice(1).forEach(q=>{ const c=new THREE.Mesh(q); Object.defineProperty(c,'material',{get:()=>m.material,set:()=>{}}); ['castShadow','receiveShadow'].forEach(k=>Object.defineProperty(c,k,{get:()=>m[k],set:()=>{}})); c.renderOrder=m.renderOrder; c.frustumCulled=true; c.userData.fl=1; m.add(c); }); m.userData.hel=g; m.geometry=del[0]; m.frustumCulled=true; return del.length; }
r3World=(function(orig){ return function(){ const W=orig.apply(this,arguments); if(W&&!W.fl){ W.fl=1; const L=[]; W.g.traverse(o=>{ if(o.isMesh&&!o.isInstancedMesh&&!o.userData.fl&&!o.userData.cull&&o!==W.sky&&!o.children.length) L.push(o); }); W.delade=L.map(o=>flDela(o)).filter(Boolean); } return W; }; })(r3World);
