// ================= F1 27 Manager – platserna runt banorna (Miami, Montréal, Monaco, Barcelona, Spielberg) =================
// Stora hus, tunnlar, bryggor och båtar på sina riktiga lägen, uppmätta i flygbilder. Allt i meter i banans koordinater.
const r3Bat=()=>{ // båtskrov, längd 1 (för = +x), bredd 1, höjd 1
  const pr=[[-.5,.4],[-.1,.5],[.2,.46],[.38,.28],[.5,0]], P=[],I=[],C=[], ring=(y,k,x0)=>{ const o=[]; pr.forEach(([x,z])=>o.push([x*(x>0?1-x0:1),y,z*k])); [...pr].reverse().slice(1).forEach(([x,z])=>o.push([x*(x>0?1-x0:1),y,-z*k])); return o; }, v=(p,c)=>{ P.push(...p); C.push(c,c,c*1.01); return P.length/3-1; };
  const A=ring(0,.8,.12), B=ring(.42,1,0), n=A.length; for(let i=0;i<n;i++){ const j=(i+1)%n, a=v(A[i],.86), b=v(A[j],.86), c=v(B[i],.93), d=v(B[j],.93); I.push(a,c,b,b,c,d); } const o=v([0,.4,0],.78); for(let i=0;i<n;i++){ const j=(i+1)%n, a=v(B[i],.78), b=v(B[j],.78); I.push(o,b,a); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); return g.toNonIndexed(); };
function r3BatGeo(stor){
  const L=[], B=(x,y,z,sx,sy,sz,c)=>L.push([new THREE.BoxGeometry(1,1,1),c,r3M(x,y,z,sx,sy,sz)]);
  if(stor){ B(-.12,.52,0,.56,.2,.74,'#f4f5f6'); B(-.11,.535,0,.565,.075,.745,'#1c2530'); B(-.16,.71,0,.38,.18,.6,'#f7f8f8'); B(-.15,.72,0,.385,.07,.605,'#1c2530'); B(-.2,.88,0,.2,.14,.42,'#f4f5f6'); B(-.22,1.02,0,.02,.2,.05,'#e3e6e9'); } else { B(-.05,.6,0,.34,.36,.62,'#eef0f1'); B(0,.64,0,.26,.2,.64,'#25303c'); }
  const g=r3MergeG(L), h=r3Bat(); h.computeVertexNormals(); const a=g.index?g.toNonIndexed():g, o=new THREE.BufferGeometry();
  ['position','normal','color'].forEach(k=>{ const A=h.attributes[k].array, B_=a.attributes[k].array, F=new Float32Array(A.length+B_.length); F.set(A); F.set(B_,A.length); o.setAttribute(k,new THREE.BufferAttribute(F,3)); }); return o;
}
function r3Batar(W,L){ // [x,z,längd,bredd,vinkel,(höjd)]
  const m=new THREE.MeshStandardMaterial({vertexColors:true,roughness:.35,side:THREE.DoubleSide}), f=k=>L.filter(b=>(b[2]>13)===k).map(([x,z,l,b,v,y])=>({x,z,y:y??W.T.grd.vat-.2,r:v,s:[l,k?clamp(l*.24,3.4,13):2.1,k?clamp(b,l*.17,l*.27):Math.max(2.3,b)],c:'#ffffff'})), S=f(true), s=f(false);
  if(S.length) r3Inst(W,r3BatGeo(true),m,S,{far:1800}); if(s.length) r3Inst(W,r3BatGeo(false),m,s,{far:520,shadow:false});
}
function r3HusNy(W,L,tak){ // hus med fönster: [x,z,längd,djup,vinkel,höjd,färg,(bas)]
  const T=W.T, b=new THREE.BoxGeometry(1,1,1); b.translate(0,.5,0); r3Inst(W,b,r3HusMat(W.M),L.map(([x,z,l,d,v,h,c,y])=>({x,z,y:(y??T.H(x,z))-2,r:v,s:[l,h+2,d],c})),{far:2600,chunk:400});
  if(tak){ const R=L.filter((q,i)=>q[5]<34&&i%5!==2).map(([x,z,l,d,v,h,c,y],i)=>({x,z,y:(y??T.H(x,z))+h-.02,r:v,s:[l+1.2,.9,d+1.2],c:tak[i%tak.length]})); r3Inst(W,b,new THREE.MeshStandardMaterial({roughness:.9}),R,{far:2600,chunk:400,shadow:false}); }
  L.forEach(([x,z,l,d,v,h])=>{ const n=Math.max(1,Math.round(l/Math.max(8,d))); for(let i=0;i<n;i++){ const o=((i+.5)/n-.5)*l; W.obs.push([x+Math.cos(v)*o,z-Math.sin(v)*o,Math.max(d,l/n)*.56,h]); } });
}
function r3Mesh(W,L,o={}){ const m=new THREE.Mesh(r3MergeG(L),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.65,...o})); m.castShadow=m.receiveShadow=true; W.g.add(m); return m; }
function r3Lada(L,x,y,z,sx,sy,sz,v,c){ L.push([new THREE.BoxGeometry(1,1,1),c,new THREE.Matrix4().makeRotationY(v).setPosition(x,y,z).multiply(r3M(0,0,0,sx,sy,sz))]); }
// hus som fyller staden bakom banan: bara där flygbilden visar tak och torg, aldrig på gator, i parker eller nära banan
function r3StadNy(W,st,h0,h1,P,tak){
  const T=W.T, m=T.karta, r=seeded(hashStr(T.id+'stad')), L=[], N=T.N, c=16, G=new Map(), nk=(x,z)=>Math.floor(x/64)+'|'+Math.floor(z/64), in_=o=>{ const k=nk(o[0],o[1]); (G.get(k)||G.set(k,[]).get(k)).push(o); }; W.obs.forEach(in_);
  const krock=(x,z,R)=>{ for(let i=-1;i<2;i++) for(let j=-1;j<2;j++){ const A=G.get(nk(x+i*64,z+j*64)); if(A&&A.some(o=>Math.hypot(o[0]-x,o[1]-z)<o[2]*.8+R)) return true; } return false; };
  for(let z=m.z+20;z<m.z+m.h-20;z+=st) for(let x=m.x+20;x<m.x+m.w-20;x+=st){
    const X=x+(r()-.5)*st*.4, Z=z+(r()-.5)*st*.4; let n=0; for(let a=0;a<8;a++) if(T.kl(X+Math.cos(a*.785)*c*.5,Z+Math.sin(a*.785)*c*.5)===5) n++; if(T.kl(X,Z)!==5||n<5) continue;
    let bd=1e9,bi=0; for(let j=0;j<N;j+=2){ const d=Math.hypot(T.X[j]-X,T.Z[j]-Z); if(d<bd){ bd=d; bi=j; } } const R=c*.62; if(bd<T.w[bi]+6+R||krock(X,Z,R)) continue; const nara=bd<60;
    L.push([X,Z,c*(.85+r()*.5),c*(.8+r()*.3),Math.atan2(-T.tz[bi],T.tx[bi])+(nara?0:Math.floor(r()*3)*.4),h0+(h1-h0)*Math.pow(r(),1.6)*(nara?.7:1),P[Math.floor(r()*P.length)]]); in_([X,Z,c*.7,30]); }
  r3HusNy(W,L,tak); return L.length;
}
// bergen runt Monaco: sluttningar i norr, väster och söder med hus som glesnar uppåt
function r3Berget(W){
  const T=W.T, G=T.grd, x0=G.x, x1=G.x+(G.w-1)*G.c, z0=G.z, z1=G.z+(G.h-1)*G.c, n=74, S=70, X0=x0-2600, Z0=z0-2100, P=[],C=[],I=[], a=new THREE.Color('#59663f'), b=new THREE.Color('#8d8778'), c0=new THREE.Color('#847967'), k=new THREE.Color(), bul=(x,z)=>.5+.5*Math.sin(x*.0043+1.3)*Math.cos(z*.0037-.6)+.22*Math.sin(x*.011+z*.009);
  const kust=(x,z)=>x-(z<z0?x1-60+(z0-z)*.32:z>z1?x0+260-(z-z1)*.1:x1), H=(x,z)=>{ const d=Math.hypot(Math.max(0,x0-x),Math.max(0,z0-z,(z-z1)*.8)), k2=kust(x,z); if(d<=0) return -40; const h=G.H0-.6+d*.36*(.55+.75*bul(x,z))*(1-r3sm(900,2400,d)*.45); return r3mix(h,-14,r3sm(-240,20,k2)); };
  for(let j=0;j<=n;j++) for(let i=0;i<=n;i++){ const x=X0+i*S*(.98), z=Z0+j*S, y=H(x,z), r=clamp((y-G.H0)/330,0,1); P.push(x,y,z); k.copy(c0).lerp(a,r3sm(.02,.25,r)).lerp(b,r3sm(.55,1,r)*.8*bul(x*3,z*3)).multiplyScalar(.62); C.push(k.r,k.g,k.b); if(i<n&&j<n){ const q=j*(n+1)+i; I.push(q,q+n+1,q+1,q+1,q+n+1,q+n+2); } }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); g.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); g.setIndex(I); g.computeVertexNormals(); const m=new THREE.Mesh(g,r3Brus(new THREE.MeshStandardMaterial({vertexColors:true,roughness:1}),.5)); m.frustumCulled=false; W.g.add(m);
  const r=seeded(4711), L=[], Pf=['#cdb287','#c99a6b','#d8c39a','#b97f5e','#cfc7b4','#c2a271']; for(let q=0;q<5200&&L.length<1100;q++){ const x=x0-1300+r()*(x1-x0+1500), z=z0-1300+r()*(z1-z0+2100), y=H(x,z), d=Math.hypot(Math.max(0,x0-x),Math.max(0,z0-z,z-z1)); if(d<12||kust(x,z)>-90||y<G.H0-1||r()>Math.exp(-d/520)) continue; L.push({x,z,y:y-4,r:r()*6,s:[13+r()*13,(d<260?14:8)+r()*(d<400?30:12),11+r()*8],c:Pf[q%6]}); } const h=new THREE.BoxGeometry(1,1,1); h.translate(0,.5,0); r3Inst(W,h,r3HusMat(W.M),L,{far:2600,chunk:600,shadow:false});
}
// tunneln under hotellet: tak, stödmur mot berget, pelare mot havet, ljusrader
function r3TunnelNy(W){
  const T=W.T, [i0,i1]=T.ny.tun, N=T.N, g=new THREE.Group(), P=[],C=[],I=[], tak=5.5, A=i=>-(T.w[i]+T.D[0][i]+1.1), B=i=>T.w[i]+T.D[1][i]+1.0, y0=i=>T.h[i];
  const band=(cols,c)=>{ const k=new THREE.Color(c), n=cols.length; for(let i=i0;i<=i1;i++){ const j=(i+N)%N; cols.forEach(([l,y])=>{ const q=typeof l==='function'?l(j):l; P.push(T.X[j]-T.tz[j]*q,y0(j)+y,T.Z[j]+T.tx[j]*q); C.push(k.r,k.g,k.b); }); if(i<i1) for(let q=0;q<n-1;q++){ const e=P.length/3-n+q; I.push(e,e+1,e+n,e+1,e+n+1,e+n); } } };
  band([[A,tak],[B,tak]],'#8d8a83'); band([[A,tak],[A,tak+1.5]],'#cfc6b4'); band([[A,tak+1.5],[i=>B(i)+16,tak+1.5]],'#bdb3a1'); band([[B,-1],[B,tak+1.5]],'#b4b0a7'); band([[A,-1],[A,.9]],'#a9a69e');
  const geo=new THREE.BufferGeometry(); geo.setAttribute('position',new THREE.Float32BufferAttribute(P,3)); geo.setAttribute('color',new THREE.Float32BufferAttribute(C,3)); geo.setIndex(I); geo.computeVertexNormals(); const m=new THREE.Mesh(geo,new THREE.MeshStandardMaterial({vertexColors:true,roughness:.85,side:THREE.DoubleSide,emissive:'#ffd9a0',emissiveIntensity:.1})); m.castShadow=m.receiveShadow=true; m.frustumCulled=false; g.add(m);
  const L=[]; for(let i=i0;i<=i1;i+=2){ const p=T.at0(i*T.ds,A(i)+.1); r3Lada(L,p.x,y0(i)+tak/2,p.z,.6,tak,.8,Math.atan2(-T.tz[i],T.tx[i]),'#c9c1b0'); }
  [i0,i1].forEach(i=>{ const v=Math.atan2(-T.tz[i],T.tx[i]), q=T.at0(i*T.ds,(A(i)+B(i))/2+4); r3Lada(L,q.x,y0(i)+tak+1.4,q.z,.8,2.8,B(i)-A(i)+9,v,'#d9d0bd'); });
  const q=new THREE.Mesh(r3MergeG(L),new THREE.MeshStandardMaterial({vertexColors:true,roughness:.8})); q.castShadow=q.receiveShadow=true; g.add(q);
  const lm=new THREE.InstancedMesh(new THREE.BoxGeometry(2.2,.08,.35),new THREE.MeshBasicMaterial({color:new THREE.Color(2.6,2.2,1.6)}),(i1-i0+1)*2), M=new THREE.Matrix4(); let k=0; for(let i=i0;i<=i1;i++) [-2.6,2.6].forEach(l=>{ const p=T.at0(i*T.ds,l); M.makeRotationY(Math.atan2(-T.tz[i],T.tx[i])).setPosition(p.x,y0(i)+tak-.08,p.z); lm.setMatrixAt(k++,M); }); lm.frustumCulled=false; g.add(lm);
  W.g.add(g); W.tunnel={g,i0,i1,tak,A,B};
}
// taket lyfts bort när kameran står utanför tunneln och tittar på en bil där inne
function r3TunnelVis(C,sh){
  const W=R3W, U=W.tunnel; if(!U||!C||C.T!==W.T) return; const T=C.T, cam=R3.cam.position, p=C.pos[(sh.f||[])[0]]||Object.values(C.pos)[0]; if(!p) return;
  let bd=1e9,bi=0; for(let i=U.i0-6;i<=U.i1+6;i++){ const d=Math.hypot(T.X[i]-cam.x,T.Z[i]-cam.z); if(d<bd){ bd=d; bi=i; } }
  const l=(cam.x-T.X[bi])*-T.tz[bi]+(cam.z-T.Z[bi])*T.tx[bi], y=cam.y-T.h[bi], inne=l>U.A(bi)+.2&&l<U.B(bi)-.2&&y<U.tak-.1&&bd<14, i=((p.i%T.N)+T.N)%T.N, bil=i>=U.i0-2&&i<=U.i1+2;
  U.g.visible=inne||!bil;
}
function r3PlatsNy(W){
  const T=W.T, id=T.id, E=T.ny, vit='#d9d8d2'; W.tunnel=null; if(E.tun) r3TunnelNy(W);
  if(id==='miami'){ // arenan, den konstgjorda marinan och motorvägsrampen bredvid bakrakan
    const L=[], A=[-171.2,-.1,250,278,1.038], y=T.H(-171,0), v=A[4], c=Math.cos(v), q=-Math.sin(v), at=(a,b)=>[A[0]+c*a-q*b,A[1]+q*a+c*b], ut=(a,b,sx,sz,yy,h,col)=>{ const [x,z]=at(a,b); r3Lada(L,x,y+yy,z,sx,h,sz,v,col); };
    ut(0,0,206,232,17,34,'#c9ccd0'); [[-94,0,62,278],[94,0,62,278]].forEach(([a,b,sx,sz])=>ut(a,b,sx,sz,38,3,'#f6f7f8')); [[0,-107,126,64],[0,107,126,64]].forEach(([a,b,sx,sz])=>ut(a,b,sx,sz,38,3,'#f6f7f8')); ut(0,0,126,150,34.2,.8,'#2f6f86'); ut(0,0,84,118,34.5,.9,'#39743a'); ut(0,0,204.4,230.4,8,1.2,'#5aa9c9'); ut(0,0,204.6,230.6,22,2,'#46505c');
    [[-208.6,-127.9],[-43.9,-26.6],[-293.7,15],[-128,117]].forEach(([x,z])=>{ L.push([new THREE.CylinderGeometry(.7,2.4,66,10),'#eef0f2',r3M(x,y+46,z)]); for(let k=0;k<4;k++){ const a=k*1.57+.8, dx=Math.cos(a)*34, dz=Math.sin(a)*34, h=36, l=Math.hypot(34,h), M=new THREE.Matrix4().lookAt(new THREE.Vector3(),new THREE.Vector3(dx,-h,dz),new THREE.Vector3(0,1,0)); L.push([new THREE.BoxGeometry(.3,.3,l),'#dfe3e6',M.setPosition(x+dx/2,y+77-h/2,z+dz/2)]); } });
    r3Mesh(W,L); for(let a=-3;a<=3;a++) for(let b=-3;b<=3;b++){ const [x,z]=at(a*36,b*40); W.obs.push([x,z,27,39]); }
    const rr=[]; for(let s=3592;s<3985;s+=12){ const o=T.Ws(s)+16.5, p=T.at(s+6,-o), v=Math.atan2(-p.tz,p.tx), h=r3mix(7.4,2.6,r3sm(3780,3985,s)); r3Lada(rr,p.x,p.y+h/2-.4,p.z,12.4,h+.8,14,v,'#b9b6ae'); [-7,7].forEach(d=>{ const w=T.at(s+6,-(o+d)); r3Lada(rr,w.x,p.y+h+.5,w.z,12.4,1.1,.35,v,'#cfccc4'); }); W.obs.push([p.x,p.z,8,h+1.4]); } r3Mesh(W,rr);
    const B_=[]; for(let k=0;k<10;k++){ const s=1460+k*24, p=T.at(s,-(T.Ws(s)+T.D[0][Math.round(s/T.ds)]+4.2)); B_.push([p.x,p.z,15+k%3*3,4.4,Math.atan2(-p.tz,p.tx),p.y-.3]); } r3Batar(W,B_);
  }
  if(id==='canada'){ // paviljongerna från världsutställningen, skylinen på andra sidan floden
    const L=[], y=T.H(0,20), [px,pz]=[.6,18], cyl=(x,z,r0,r1,h,yy,c,n=40)=>L.push([new THREE.CylinderGeometry(r0,r1,h,n),c,r3M(x,yy,z)]); cyl(px,pz,30,26,24,y+12,'#d9d3c4'); for(let k=0;k<44;k++){ const a=k/44*6.283; r3Lada(L,px+Math.cos(a)*32,y+15,pz+Math.sin(a)*32,2.6,30,.5,-a,k%2?'#f2efe6':'#e3ddcc'); } cyl(px,pz,18,24,9,y+30,'#c7b071');
    r3Lada(L,-18.5,y+10,126.4,46,20,46,.02,'#c8a64f'); r3Lada(L,-18.5,y+14,126.4,50,3,50,.02,'#e6cd83'); W.obs.push([px,pz,34,36],[-18.5,126.4,32,22]); r3Mesh(W,L,{roughness:.45});
    const r=seeded(77), S=[]; for(let k=0;k<150;k++){ const u=r(), a=2.55+r()*1.35, R=1750+r()*900, x=Math.cos(a)*R, z=Math.sin(a)*R*1.05, c=Math.exp(-Math.pow((a-3.15)*2.2,2)); S.push({x,z,y:-2,r:u*.5,s:[26+r()*26,12+r()*24+c*r()*150,24+r()*20],c:['#8d98a5','#a7a49c','#76808c','#b9b5aa','#98a2ae'][k%5]}); }
    const b=new THREE.BoxGeometry(1,1,1); b.translate(0,.5,0); r3Inst(W,b,r3HusMat(W.M),S,{far:4200,shadow:false}); const st=[]; for(let k=0;k<26;k++){ const a=2.3+k*.075; r3Lada(st,Math.cos(a)*1700,0,Math.sin(a)*1780,150,7,90,-a+1.57,'#4c6b3a'); } for(let k=0;k<26;k++) r3Lada(st,1000+Math.sin(k)*20,0,-1300+k*104,90,8,112,0,'#4f6d3b'); r3Mesh(W,st);
  }
  if(id==='spain'){ // det höga tornet vid huvudläktaren
    const L=[], x=246.8, z=-281.6, y=T.H(x,z); r3Lada(L,x,y+19,z,7,38,7,.996,'#c4c0b6'); r3Lada(L,x,y+40,z,17,5,13,.996,'#dcd9d0'); r3Lada(L,x,y+40.4,z,17.3,1.9,13.3,.996,'#1f2a33'); r3Lada(L,x,y+43,z,18,.8,14,.996,'#c9352c'); r3Mesh(W,L); W.obs.push([x,z,9,44]);
  }
  if(id==='monaco'){ // hotellen, kasinot, hamnen med båtarna på sina platser, badet och staden bakom
    r3HusNy(W,[[104.7,-235.6,62,70,.92,24,'#d9c7a0'],[-62,-200,38,70,1.03,26,'#d6c298'],[197.6,-262,34,40,.88,16,'#d5bf95'],[347,-352,74,34,.634,20,vit],[312,-318,44,40,.256,12,vit],[193.7,-70,104,14,.354,7,vit]]);
    const L=[], k=[225.2,-296.6,139.9,39,.882], y=T.H(k[0],k[1]), c=Math.cos(k[4]), q=-Math.sin(k[4]); r3Lada(L,k[0],y+7.5,k[1],112,17,36,k[4],'#dcc592'); r3Lada(L,k[0],y+17,k[1],104,3,31,k[4],'#8fb39f');
    [-44,-15,15,44].forEach(o=>{ const x=k[0]+c*o, z=k[1]+q*o; r3Lada(L,x,y+20.5,z,18,6,20,k[4],'#7fa890'); L.push([new THREE.ConeGeometry(8,7,4),'#6f9a82',new THREE.Matrix4().makeRotationY(k[4]+.785).setPosition(x,y+27,z)]); W.obs.push([x,z,20,26]); }); [-52,52].forEach(o=>{ const x=k[0]+c*o, z=k[1]+q*o; r3Lada(L,x,y+13,z,7,26,7,k[4],'#e3cfa0'); L.push([new THREE.ConeGeometry(4.6,8,8),'#6f9a82',r3M(x,y+30,z)]); });
    E.bry.forEach(([x0,z0,x1,z1,w])=>r3Lada(L,(x0+x1)/2,T.grd.vat+.35,(z0+z1)/2,Math.hypot(x1-x0,z1-z0),1.7,w,Math.atan2(-(z1-z0),x1-x0),'#b9b1a3'));
    r3Lada(L,-312.3,T.H(-312,229)+.25,229.4,21,.5,52,.11,'#d9cfbd'); r3Lada(L,-312.3,T.H(-312,229)+.42,229.4,18,.3,49,.11,'#2fb4d8'); r3Mesh(W,L);
    const B=bdA(E.bat,Int16Array), S=[]; for(let i=0;i<B.length;i+=5) S.push([B[i]/10,B[i+1]/10,B[i+2]/10,B[i+3]/10,B[i+4]/200]); r3Batar(W,S); W.husNy=r3StadNy(W,21,15,38,['#cdb287','#c99a6b','#d8c39a','#b97f5e','#cfc7b4','#c2a271','#d3b88f'],['#b5623f','#a8573a','#c07a52','#9c9184']); r3Berget(W);
  }
}
r3World=(function(orig){ return function(id,rain){ const nytt=R3W.key!==id+'|'+Math.round(rain*4); if(nytt) R3W.tunnel=null; const W=orig(id,rain); if(nytt&&W.T.ny) r3PlatsNy(W); return W; }; })(r3World);
r3Cam=(function(orig){ return function(C,sh,t,dt,first){ orig(C,sh,t,dt,first); r3TunnelVis(C,sh); }; })(r3Cam);
