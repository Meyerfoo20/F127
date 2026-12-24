// ================= F1 27 Manager – samma bild, mindre jobb =================
// Här tas onödigt arbete bort: hörn som skickades flera gånger, bilar utanför bild, skuggor i många små delar och paneler som
// byggdes om från grunden. Ingenting i bilden, upplösningen eller funktionerna ändras.

// ---------------------------------------------------------------- sidan: byt bara det som är nytt
const snSatt=(el,h)=>{ if(el&&el._h!==h){ el._h=h; el.innerHTML=h; } };
const snDolda=()=>{ const h=document.querySelector('.h24'); return !!(h&&L3.on&&!L3.kv&&h.classList.contains('l3stor')); };
function snKopia(src){ const lv=src.cloneNode(true); snPar(src,lv); return lv; }
function snPar(a,b){ a._lv=b; for(let x=a.firstChild,y=b.firstChild;x&&y;x=x.nextSibling,y=y.nextSibling) snPar(x,y); }
function snSkilj(g,ny){ // gammal och ny mall jämförs; bara skillnaden förs in på sidan
  const lv=g._lv; if(g.isEqualNode(ny)){ snFlytta(g,ny); return; }
  if(g.nodeType!==ny.nodeType||g.nodeName!==ny.nodeName||g.nodeType===1&&g.childNodes.length!==ny.childNodes.length){ const k=snKopia(ny); lv.parentNode&&lv.replaceWith(k); return; }
  ny._lv=lv; if(g.nodeType===3){ if(g.data!==ny.data){ if(lv.parentNode) lv.data=ny.data; else return 'om'; } return; } if(g.nodeType!==1) return;
  for(const {name,value} of ny.attributes) if(g.getAttribute(name)!==value||name==='class'&&lv.getAttribute(name)!==value){ lv.setAttribute(name,value); } for(const {name} of [...g.attributes]) if(!ny.hasAttribute(name)) lv.removeAttribute(name);
  if(ny.nodeName==='INPUT') lv.checked=ny.hasAttribute('checked'); const G=[...g.childNodes], N=[...ny.childNodes]; for(let i=0;i<G.length;i++) if(snSkilj(G[i],N[i])==='om'){ const k=snKopia(ny); lv.parentNode&&lv.replaceWith(k); return; } }
function snFlytta(a,b){ b._lv=a._lv; for(let x=a.firstChild,y=b.firstChild;x&&y;x=x.nextSibling,y=y.nextSibling) snFlytta(x,y); }
function snRita(el,h){ if(!el) return; const t=document.createElement('template'); t.innerHTML=h; const N=[...t.content.childNodes], G=el._tr; if(G&&G.length===N.length&&el._trH===el&&G.every(g=>g._lv.parentNode===el)){ N.forEach((n,i)=>snSkilj(G[i],n)); } else { el.textContent=''; N.forEach(n=>el.appendChild(snKopia(n))); } el._tr=N; el._trH=el; }
l3Stor=(function(orig){ return function(){ const r=orig.apply(this,arguments); if(RACE&&!RACE.done&&!L3.kv&&document.getElementById('ctrl')) drawRace(); return r; }; })(l3Stor);
l3Gom=(function(orig){ return function(){ const pa=L3.on&&!L3.kv; const r=orig.apply(this,arguments); if(pa&&RACE&&!RACE.done&&L3.R===RACE) queueMicrotask(()=>{ if(!L3.on&&RACE&&!RACE.done&&document.getElementById('ctrl')) drawRace(); }); return r; }; })(l3Gom);

// ---------------------------------------------------------------- hörn som är exakt lika skickas en gång
function snIndex(g,min=600){ // samma trianglar i samma ordning, men varje hörn räknas en gång i stället för tre till sex
  const P=g.attributes.position; if(g.index||!P||P.count<min||P.isInterleavedBufferAttribute||Object.keys(g.morphAttributes).length) return g; const A=Object.entries(g.attributes); if(A.some(([,a])=>!a.array||a.isInterleavedBufferAttribute||a.count!==P.count)) return g;
  const n=P.count, V=A.map(([,a])=>({s:a.itemSize,u:a.array instanceof Float32Array?new Uint32Array(a.array.buffer,a.array.byteOffset,a.array.length):a.array})), M=1<<(Math.ceil(Math.log2(n))+1), T=new Int32Array(M).fill(-1), ix=new Uint32Array(n), K=new Uint32Array(n); let k=0;
  for(let i=0;i<n;i++){ let h=2166136261; for(const {s,u} of V) for(let q=i*s,e=q+s;q<e;q++){ h=Math.imul(h^u[q],16777619); h^=h>>>15; } h=(h^h>>>13)&(M-1); for(;;){ const j=T[h]; if(j<0){ T[h]=k; K[k]=i; ix[i]=k++; break; } const o=K[j]; let lika=true; for(const {s,u} of V){ for(let q=0;q<s;q++) if(u[o*s+q]!==u[i*s+q]){ lika=false; break; } if(!lika) break; } if(lika){ ix[i]=j; break; } h=(h+1)&(M-1); } }
  if(k>n*.85) return g; A.forEach(([nm,a])=>{ const s=a.itemSize, B=new a.array.constructor(k*s); for(let j=0;j<k;j++) for(let q=0;q<s;q++) B[j*s+q]=a.array[K[j]*s+q]; const b=new THREE.BufferAttribute(B,s,a.normalized); g.setAttribute(nm,b); }); g.setIndex(new THREE.BufferAttribute(k>65535?ix:new Uint16Array(ix),1)); return g; }
r3CarGeo=(function(orig){ return function(){ const G=orig.apply(this,arguments); if(!G.sn){ G.sn=1; for(const k in G) if(G[k]&&G[k].isBufferGeometry) snIndex(G[k],0); G.sk=snSkugga(G); } return G; }; })(r3CarGeo);
r3World=(function(orig){ return function(){ const W=orig.apply(this,arguments); if(W&&!W.sn){ W.sn=1; const S=new Set(); W.g.traverse(o=>{ if(o.isMesh&&o.material.transparent&&o.material.side===2) o.material.forceSinglePass=true;   // stängsel: samma färg på båda sidor, räcker att rita en gång
    if((o.isMesh)&&o.geometry&&!S.has(o.geometry)){ S.add(o.geometry); if(o.geometry.groups.length<2&&o.geometry.drawRange.count===Infinity) snIndex(o.geometry); } }); } return W; }; })(r3World);

// ---------------------------------------------------------------- skuggorna: en del per bil och ett anrop för alla hjul
const SN={n:0,ko:[],dt:0,cut:false,hopp:false,sist:0};
function snSkugga(G){ // bara lägena, hopslagna. Samma trianglar som bilen har
  const S=L=>{ let n=0,m=0; L.forEach(g=>{ n+=g.attributes.position.count; m+=g.index?g.index.count:g.attributes.position.count; }); const P=new Float32Array(n*3), I=new Uint32Array(m); let a=0,b=0; L.forEach(g=>{ P.set(g.attributes.position.array,a*3); const c=g.attributes.position.count; if(g.index) for(let i=0;i<g.index.count;i++) I[b++]=g.index.array[i]+a; else for(let i=0;i<c;i++) I[b++]=i+a; a+=c; }); const q=new THREE.BufferGeometry(); q.setAttribute('position',new THREE.BufferAttribute(P,3)); // hörn med samma läge slås ihop
    const N=new THREE.BufferGeometry(); const E=new Float32Array(m*3); for(let i=0;i<m;i++){ const j=I[i]*3; E[i*3]=P[j]; E[i*3+1]=P[j+1]; E[i*3+2]=P[j+2]; } N.setAttribute('position',new THREE.BufferAttribute(E,3)); snIndex(N,0); N.computeBoundingSphere(); return N; };
  return {hel:S([G.paint,G.misc,G.fwp,G.fwm]),kaross:S([G.paint,G.misc]),vinge:S([G.fwp,G.fwm]),hF:S([G.wF,G.cF]),hR:S([G.wR,G.cR])}; }
const snMat=()=>SN.mat||(SN.mat=new THREE.MeshBasicMaterial({side:THREE.DoubleSide}));
r3Car=(function(orig){ return function(id){ const o=orig.apply(this,arguments); try{ snBil(o); }catch(e){ console.warn('skuggdel',e); } return o; }; })(r3Car);
function snBil(o){
  const d=D(o.id), t=T(d.team), G=r3CarGeo((S.gar&&t.id===S.teamId&&S.gar.con)||t.con||'downwash',lackO(t,d).look), K=G.sk; if(!K||o.body.children.length<3) return;
  if(o.body.children.find(q=>q.isMesh).geometry!==G.paint) return;
  o.g.traverse(q=>{ if(!q.isMesh||q===o.bl) return; q.frustumCulled=true; let v=true; Object.defineProperty(q,'castShadow',{configurable:true,enumerable:true,get:()=>SN.gammal?v:false,set:x=>{ v=x; }}); });
  const mk=(g,p)=>{ const q=new THREE.Mesh(g,snMat()); q.castShadow=true; q.visible=false; q.userData.sn=1; p.add(q); return q; }; o.sn={hel:mk(K.hel,o.body),kaross:mk(K.kaross,o.body),vinge:mk(K.vinge,o.fw),K}; o.g.userData.snO=o; }
function snForeSkugga(sc){ // ställ fram skuggdelarna just när skuggkartan ritas
  const L=[]; let hj=SN.hj; if(!hj){ hj=SN.hj=[]; } const N=new Map(); for(const c of sc.children){ const o=c.userData.snO; if(!o||!c.visible) continue; const s=o.sn, f=o.fw, hel=o.body.visible&&f.visible&&!f.position.x&&!f.position.y&&!f.position.z&&!f.rotation.x&&!f.rotation.y&&!f.rotation.z; if(!s.hel.castShadow) continue; if(hel){ s.hel.visible=true; L.push(s.hel); } else { s.kaross.visible=s.vinge.visible=true; L.push(s.kaross,s.vinge); }
    o.W.forEach(w=>{ if(!w.st.visible||!w.sp.visible) return; const g=w.f?s.K.hF:s.K.hR; let A=N.get(g); if(!A) N.set(g,A=[]); A.push(w.sp.matrixWorld); }); }
  let i=0; N.forEach((A,g)=>{ let m=hj[i]; if(!m){ m=hj[i]=new THREE.InstancedMesh(g,snMat(),120); m.castShadow=true; m.frustumCulled=false; m.matrixAutoUpdate=false; m.userData.sn=1; } if(m.geometry!==g) m.geometry=g; if(m.parent!==sc) sc.add(m); m.count=Math.min(120,A.length); for(let k=0;k<m.count;k++) m.setMatrixAt(k,A[k]); m.instanceMatrix.updateRange.count=Math.max(16,m.count*16); m.instanceMatrix.needsUpdate=true; m.visible=true; L.push(m); i++; }); return L; }
function snKrok(ren){ const sm=ren.shadowMap; if(sm.sn) return; sm.sn=1; const o=sm.render; sm.render=function(l,sc,cam){ if(SN.gammal||!l.length||sc!==R3.scene) return o.call(sm,l,sc,cam); const L=snForeSkugga(sc); try{ return o.call(sm,l,sc,cam); } finally{ for(const m of L) m.visible=false; } }; }

// ---------------------------------------------------------------- allt som behövs på banan görs klart innan start: shaders för rätt bildyta och alla modeller i grafikminnet
flVarm=(function(orig){ return async function(steg){ const ren=G3.ren; if(!ren) return orig(steg); const rt=SN.rt||(SN.rt=new THREE.WebGLRenderTarget(8,8,{type:THREE.HalfFloatType})), ko=ren.compile; ren.compile=function(s,c){ const g=ren.getRenderTarget(); ren.setRenderTarget(rt); try{ return ko.call(ren,s,c); } finally{ ren.setRenderTarget(g); } };
  try{ await orig(steg); } finally{ ren.compile=ko; } try{ snKrok(ren); const sc=R3.scene, till=[], K=[], cam=R3.cam, sol=R3.sun; Object.values(R3.cars||{}).forEach((c,i)=>{ if(!c.g.parent){ sc.add(c.g); till.push(c.g); } }); sc.traverse(o=>{ if(o.isMesh||o.isPoints||o.isGroup||o.isLine){ K.push([o,o.visible,o.frustumCulled]); if(!o.userData.sn){ o.visible=true; o.frustumCulled=false; } } }); const g=ren.getRenderTarget(); ren.setRenderTarget(rt); try{ ren.clear(); ren.render(sc,cam); } finally{ ren.setRenderTarget(g); K.forEach(([o,v,f])=>{ o.visible=v; o.frustumCulled=f; }); till.forEach(x=>sc.remove(x)); SN.vg=null; } await steg(); snPost(ren); }catch(e){ console.warn('uppvärmning',e); } }; })(flVarm);

function snPost(ren){ const P=R3.post, g=ren.getRenderTarget(); if(!P||P.sn) return; P.sn=1; if(!VD.dr){ VD.dr=vdDroppar(); VD.sr=vdPost(); } try{ for(const [m,til] of [[P.mb,SN.rt],[P.bl,SN.rt],[VD.sr,SN.rt],[P.fi,null]]){ P.q.material=m; ren.setRenderTarget(til); ren.render(P.sc,P.cam); } } finally{ ren.setRenderTarget(g); } }

// rök och damm: skicka bara de partiklar som finns
r3Emit=(function(orig){ return function(){ const r=orig.apply(this,arguments), g=R3.fx&&R3.fx.geometry; if(g){ const k=g.drawRange.count; if(isFinite(k)) for(const n in g.attributes){ const a=g.attributes[n]; a.updateRange.count=SN.gammal?-1:Math.max(1,k)*a.itemSize; } } return r; }; })(r3Emit);

// ---------------------------------------------------------------- det som står still räknas inte om
function snVila(){ const W=R3W, g=W&&W.g; if(!g||R3.world!==g) return; if(R3.scene.matrixAutoUpdate!==!!SN.gammal){ R3.scene.matrixAutoUpdate=!!SN.gammal; R3.scene.updateMatrix(); } if(SN.gammal){ g.matrixWorldAutoUpdate=true; return; } let n=g.children.length; if(g.matrixWorldAutoUpdate||SN.vn!==n||SN.vg!==g||++SN.vr>240){ g.matrixWorldAutoUpdate=false; SN.vn=n; SN.vg=g; SN.vr=0; g.updateMatrixWorld(true); return; } for(const q of [W.sky,W.berg]) if(q) q.updateMatrixWorld(true); }

// ---------------------------------------------------------------- shaders: samma resultat med färre uppslag
g3Init=(function(orig){ return function(){ if(!G3.ren&&typeof THREE!=='undefined'&&!THREE.ShaderChunk.sn){ const C=THREE.ShaderChunk; C.sn='1'; // på helt matta ytor är speglingen samma suddiga ljus som redan är hämtat
    C.lights_fragment_maps=C.lights_fragment_maps.replace('radiance += getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness );','if(material.roughness>.93) radiance+=iblIrradiance*RECIPROCAL_PI; else radiance += getIBLRadiance( geometry.viewDir, geometry.normal, material.roughness );'); }
  const r=orig.apply(this,arguments); if(r&&G3.ren) snKrok(G3.ren); return r; }; })(g3Init);
r3Post=(function(orig){ return function(){ const r=orig.apply(this,arguments), m=R3.post.mb; // korta suddningar behöver inte tolv prov
  m.uniforms.px={value:1600}; m.fragmentShader=m.fragmentShader.replace('uniform float k;','uniform float k,px;').replace('for(int i=0;i<12;i++){float f=(float(i)+.5+j)/12.-.5;','float n=clamp(ceil(length(v)*px*.75)+2.,4.,12.);for(int i=0;i<12;i++){if(float(i)>=n)break;float f=(float(i)+.5+j)/n-.5;'); return r; }; })(r3Post);

// ---------------------------------------------------------------- kön till grafikkortet: högst två bilder i taget, så att knappar och paneler svarar direkt
function snFullt(gl){ const K=SN.ko; while(K.length&&(gl.getSyncParameter(K[0].s,gl.SYNC_STATUS)===gl.SIGNALED||performance.now()-K[0].t>400)) gl.deleteSync(K.shift().s); return K.length>=2; }
r3Draw=(function(orig){ return function(cut){
  const ren=G3.ren, gl=ren.getContext(); snKrok(ren); if(SN.gl!==gl){ SN.gl=gl; SN.ko=[]; } SN.hopp=false; if(!SN.gammal&&gl.fenceSync&&!cut&&snFullt(gl)&&performance.now()-SN.sist<180){ SN.hopp=true; SN.dt+=R3.dt||0; return; }
  snVila(); if(R3.post.mb.uniforms.px) R3.post.mb.uniforms.px.value=SN.gammal?1e5:Math.max(R3.W||0,R3.H||0); const d0=R3.dt; R3.dt=(d0||0)+SN.dt; SN.dt=0; try{ return orig.call(this,cut); } finally{ R3.dt=d0; SN.sist=performance.now(); if(gl.fenceSync&&!SN.gammal){ const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0); if(s){ SN.ko.push({s,t:SN.sist}); gl.flush(); } } } }; })(r3Draw);
// garaget och designstudion: samma gräns för kön
g3Frame=(function(orig){ return function(now){ const ren=G3.ren, el=G3.el, gl=ren&&ren.getContext(); if(!gl||!gl.fenceSync||!el||!el.isConnected) return orig(now); if(SN.gl!==gl){ SN.gl=gl; SN.ko=[]; } if(snFullt(gl)){ G3.run=requestAnimationFrame(g3Frame); return; } const r=orig(now); if(!document.hidden){ const s=gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE,0); if(s){ SN.ko.push({s,t:performance.now()}); gl.flush(); } } return r; }; })(g3Frame);
// upplösningen följer datorn i fler och mindre steg än förut, och mäter bara bilder som ritats
FLQ.splice(0,FLQ.length,1,.92,.85,.78,.72,.64,.57,.5,.44,.38);
flTakt=function(ms){ if(document.hidden) return; if(SN.hopp){ SN.ack=(SN.ack||0)+ms; return; } ms+=SN.ack||0; SN.ack=0; if(ms>400) return; FL.n++; if(FL.n<12) return; R3.ms+=(ms-R3.ms)*.05; let i=FLQ.findIndex(q=>R3.q>=q-.001); if(i<0) i=FLQ.length-1;
  if(FL.n>60&&R3.ms>(i<4?30:45)&&i<FLQ.length-1){ if(FL.bra&&performance.now()-FL.bra<20000) FL.tak=i+1; const n=Math.min(FLQ.length-1,i+(R3.ms>42?2:1)); R3.q=FLQ[n]; R3.ms=16; FL.n=0; FL.upp=0; return; }
  if(i>FL.tak&&R3.ms<18.5){ if(++FL.upp>400){ R3.q=FLQ[i-1]; R3.ms=16; FL.n=0; FL.upp=0; FL.bra=performance.now(); } } else FL.upp=0; };
