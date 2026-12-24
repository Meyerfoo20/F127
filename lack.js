// ================= F1 27 Manager – bilarnas lack och former =================
// S.look[stall] beskriver hur en bil är målad och byggd. Saknas den ser bilen ut som 2026 års bil.
// Riktiga stall:  {ny:nyans, c2:{1:färg,2:färg}, x:[detalj,färg], z:{zon:färg}, y:yta, f:{form}, hj, fg}
// Eget stall:     dessutom {m:mönster, c:[huvud,andra,tredje], mp:[läge,storlek], dek:[klistermärken], st:[penseldrag]}
// Former ger små för- och nackdelar som tar ut varandra. Lacken är bara utseende.

// ---------------------------------------------------------------- de riktiga lagens färgplatser (färgkoderna ur bil26.js)
const LACK26={
 mercedes:[['Svart','#07080a'],['Silver','#b9bfc3'],['Turkos','#00d7b6']], mclaren:[['Orange','#ff7a00'],['Antracit','#141518']], ferrari:[['Röd','#d80010'],['Vit','#f4f4f2'],['Bakvingens blå','#1a55c4']],
 redbull:[['Mörkblå','#14226b','#2a49bd','#0b123c','#0c1030'],['Röd','#e0102f'],['Gul','#ffc21a']], astonmartin:[['Grön','#00695c','#013a33','#0a8a78','#12a08c'],['Lime','#cedc00'],['Bakvingens blå','#5fb4e6']],
 williams:[['Blå','#0a55dc','#0a1a4a'],['Ljusblå','#19a4ea'],['Vit','#f3f6fa']], alpine:[['Blå','#0b4fd0','#0a2a86'],['Rosa','#ff7ab8']], racingbulls:[['Vit','#f2f4f8'],['Blå','#1230b8','#0b1238'],['Röd','#e4002b']],
 haas:[['Vit','#f3f3f1'],['Svart','#0c0c0e'],['Röd','#e10622']], audi:[['Silver','#a2a6a9'],['Svart','#08080a'],['Röd','#ff2d14']], cadillac:[['Ljus','#dfe1e2'],['Mörk','#09090b']]};
const LACK_NY=[['Original',0,0],['Djupare',-.055,.02],['Mörk',-.12,-.04],['Ljusare',.06,0],['Klarare',.02,.2]];
const lackRgb=h=>[1,3,5].map(i=>parseInt(h.slice(i,i+2),16)/255), lackHex=c=>'#'+c.map(v=>Math.round(clamp(v,0,1)*255).toString(16).padStart(2,'0')).join('');
function lackHsl(h){ const [r,g,b]=lackRgb(h), a=Math.max(r,g,b), i=Math.min(r,g,b), l=(a+i)/2, d=a-i; if(!d) return [0,0,l]; const s=d/(1-Math.abs(2*l-1)); return [(a===r?((g-b)/d+6)%6:a===g?(b-r)/d+2:(r-g)/d+4)/6,s,l]; }
function lackFran(H,s,l){ s=clamp(s,0,1); l=clamp(l,0,1); const f=n=>{ const k=(n+H*12)%12; return l-s*Math.min(l,1-l)*Math.max(-1,Math.min(k-3,9-k,1)); }; return lackHex([f(0),f(8),f(4)]); }
const lackSkift=(h,dl,ds)=>{ const [H,s,l]=lackHsl(h); return lackFran(H,s<.08?s:s+ds,l+dl*(.35+l)*1.15); }, lackAvst=(a,b)=>{ const x=lackRgb(a),y=lackRgb(b); return Math.hypot(x[0]-y[0],x[1]-y[1],x[2]-y[2]); };
function lackByt(id,look,h){ // vilken färg blir originalets h med den här lacken?
  const P=LACK26[id]; if(!look||!P) return h; let q=P.findIndex(p=>p.includes(h)); if(q<0){ if(lackHsl(h)[1]<.25) return h; q=P.findIndex(p=>lackAvst(p[1],h)<.16); if(q<0) return h; }
  if(q===0){ const n=LACK_NY[look.ny||0]; return look.ny?lackSkift(h,n[1],n[2]):h; } const c=look.c2&&look.c2[q]; if(!c) return h; if(h===P[q][1]||!P[q].includes(h)) return c; return lackSkift(c,lackHsl(h)[2]-lackHsl(P[q][1])[2],0); }
const LACK_HX={}, lackHx=id=>LACK_HX[id]||(LACK_HX[id]=[...new Set(L26[id].code.match(/#[0-9a-fA-F]{6}\b/g)||[])]);

// ---------------------------------------------------------------- shader: delar som är gemensamma för alla bilar
const LACK_ZON=['Nosspets','Nos','Sittbrunn','Sidokapor','Motorkåpa','Hajfena','Framvinge','Framvingens klaffar','Framvingens ändar','Bakvinge','Bakvingens ändar','Halo','Speglar'];
const lackGLSL=`
  int zon(vec3 p,float az){ if(pt==1) return 11; if(pt==8) return 12; if(pt==2) return 6; if(pt==3) return 7; if(pt==4) return 8; if(pt==5||pt==6) return 9; if(pt==7) return 10;
    if(p.x>2.3) return 0; if(p.x>.7) return 1; if(az<.0045&&p.x<-.5) return 5; if(p.x>-.56&&p.y>.6&&az<.31&&(p.y<.75||p.x>-.12)) return 2; return p.y<(p.x>-.3?.625:mix(.625,.36,clamp((-.3-p.x)/1.5,0.,1.)))?3:4; }
  float axel(float x){ return x>.62?nl(x)+.115-.03*sm(.4,2.6,x):mix(.585,.235,sm(.45,-1.5,x)); }
  float brus(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hs(i),hs(i+vec2(1.,0.)),f.x),mix(hs(i+vec2(0.,1.)),hs(i+vec2(1.,1.)),f.x),f.y); }
  float moln(vec2 p){ return brus(p)*.6+brus(p*2.3+7.)*.28+brus(p*5.1+3.)*.12; }
  float skarv(vec2 g,float s,float del){ vec2 q=vec2(g.x+g.y*.55,g.y)*s, i=floor(q), f=fract(q); float o=step(f.y,f.x); return step(hs(i+o*31.7),del); }
  vec3 extra(vec3 c,vec3 p,vec3 n,float az){ vec3 e=uXc; vec2 g=vec2(p.x,p.y+az*.5);
    if(uX==1) return mix(c,e,st(.05+.02*sm(.6,2.4,p.x)*0.-az)*st(n.y-.1)); if(uX==2) return mix(c,e,band(az-.066,.02)*st(n.y-.1));
    if(uX==3) return mix(c,e,st(.5*sm(-.35,-1.9,p.x)-abs(fract((p.x-abs(p.y-.52)*.9)*5.)-.5))); if(uX==4) return mix(c,e,step(hs(floor(g*17.)),sm(-.3,-2.,p.x)*.85));
    if(uX==5) return mix(c,e,st(p.x-2.22+az*.7)); if(uX==6) return mix(c,e,band(p.y-axel(p.x)-.05,.009)*st(abs(n.z)-.1));
    if(uX==7){ vec2 k=floor(g*12.); return mix(c,e,mod(k.x+k.y,2.)*st(-1.0-p.x+(g.y-.6)*.7)); } if(uX==8) return mix(c,e,skarv(g,7.,sm(-.2,-2.,p.x)*.8));
    float d=p.x+.55-(p.y-.6)*.9; return mix(c,e,(st(.05-abs(d))+st(.035-abs(d+.13))+st(.02-abs(d+.23)))*st(abs(n.z)-.15)*st(p.y-.3)); }`;
// eget stall: femton mönster i en och samma shader, så att byta mönster går direkt
const LACK_MON=['Pil','Tvådelad','Racingränder','Våg','Splitter','Pixlar','Tiger','Blixt','Toning','Retro','Två halvor','Ren','Rutor','Färgstänk','Kamouflage'];
const LACK_EGET=`
  vec3 a=uA, b=uB, e=uD, k=#0b0c10; if(pt==1) return k; if(pt==8) return b; if(pt==2) return k; if(pt==3) return a; if(pt==4) return mix(a,b,st(p.y-.2-(2.4-p.x)*.1)); if(pt==5) return k; if(pt==6) return a; if(pt==7) return mix(a,b,band(p.y-.70-(p.x+2.1)*.35,.03));
  vec3 c=a; float X=p.x-uMp.x, s=uMp.y; vec2 g=vec2(X,p.y+az*.5);
  if(uM==0){ c=mix(c,b,band(p.y-nl(p.x)-.05,.012+.02*sm(2.5,.7,p.x))*st(p.x-.6)); c=mix(c,b,st(p.x-2.35+az*.8)); if(p.x<.6){ float f=.56-.30*sm(.6,-1.1,X); c=mix(c,k,st(f-.05-p.y)*st(az-.15)); c=mix(c,b,band(p.y-f,.028*s)*st(az-.12)); float d=X+1.12-(p.y-.6)*.9; c=mix(c,b,st(.1*s-abs(d))*st(p.y-f)); c=mix(c,b,st(.02-abs(d-.08-.1*s))*st(p.y-f)); } return c; }
  if(uM==1){ float d=(-.1-X)+(p.y-.5)*.75; c=mix(a,b,st(d)); return mix(c,e,band(d-.075*s,.028*s)+band(d-.15*s,.012*s)); }
  if(uM==2){ float t=st(n.y-.08); c=mix(c,b,band(az-.062*s,.03*s)*t); c=mix(c,e,band(az-.108*s,.007*s)*t); return mix(c,b,st(axel(p.x)-.12-p.y)*st(abs(n.z)-.1)); }
  if(uM==3){ float f=axel(p.x)+.07*sin(X*2.6/s)+.02; c=mix(c,b,st(f-p.y)); c=mix(c,e,band(p.y-f-.035*s,.014*s+.012*sin(X*2.6/s+1.))); float h=f+.13*s+.03*sin(X*4.); return mix(c,b,band(p.y-h,.012*s)*st(p.y-f)); }
  if(uM==4){ float t=sm(1.6,-2.,X); c=mix(c,b,skarv(g,5./s,t*1.05)); return mix(c,e,skarv(g+3.3,8./s,t*.35)); }
  if(uM==5){ float t=sm(1.2,-1.9,X); vec2 q=floor(g*15./s); c=mix(c,b,step(hs(q),t*1.05)); return mix(c,e,step(hs(q+17.),t*.2)); }
  if(uM==6){ float w=X*5.5/s+sin(g.y*8.+X*2.)*.45+g.y*1.6, t=.34*sm(1.1,.25,g.y)+.06; return mix(c,b,st(t-abs(fract(w)-.5))*sm(2.3,1.6,p.x)); }
  if(uM==7){ float w=fract((X+.2)*1.15), z=(w<.68?mix(-.5,.5,w/.68):mix(.5,-.5,(w-.68)/.32))*.2*s, f=axel(p.x)+.07+z, t=(w<.68?.03:.075)*s; c=mix(c,e,band(p.y-f,t+.02)*st(abs(n.z)-.1)); return mix(c,b,band(p.y-f,t)*st(abs(n.z)-.1)); }
  if(uM==8){ float t=(X+g.y*.25); c=mix(a,b,sm(.9*s,-.7*s,t)); return mix(c,e,sm(-.9,-1.2-.9*s,t)); }
  if(uM==9){ float f=axel(p.x)+.02, w=.03*s; float t=st(abs(n.z)-.1); c=mix(c,b,band(p.y-f,w)*t); c=mix(c,e,band(p.y-f-w*2.2,w)*t); c=mix(c,mix(a,b,.5),band(p.y-f+w*2.2,w)*t); return mix(c,b,st(p.x-2.3)); }
  if(uM==10){ c=mix(a,b,step(0.,p.z)); return mix(c,e,st(.012*s-az)*st(n.y)); }
  if(uM==11){ c=mix(c,b,band(p.y-axel(p.x)-.03,.007*s)*st(abs(n.z)-.1)); return mix(c,e,st(p.x-2.34+az*.6)); }
  if(uM==12){ vec2 q=floor(g*9./s); float t=sm(.6,-1.4,X); c=mix(c,b,mod(q.x+q.y,2.)*step(hs(q+5.),t*1.3)); return mix(c,e,band(X-.55+(p.y-.5)*.5,.02)); }
  if(uM==13){ float t=sm(1.8,-1.4,X), m=moln(g*7./s); c=mix(c,b,st(m-1.02+t*.62)); float r=length(fract(g*13./s)-.5+(hs(floor(g*13./s))-.5)*.5); c=mix(c,b,st(.24*hs(floor(g*13./s)+3.)-r)*step(.25,t)); return mix(c,e,st(moln(g*8./s+20.)-1.08+t*.5)); }
  float m=moln(vec2(g.x*.8,g.y*1.3)*5.5/s); c=mix(a,b,st(m-.5)); return mix(c,e,st(moln(vec2(g.x*.8,g.y*1.3)*5.5/s+31.)-.62));`;
const lackKod=id=>{ if(id==='eget') return LACK_EGET; let c=L26[id].code; lackHx(id).forEach((h,i)=>c=c.split(h).join(`uC[${i}]`)); return c; };
const LACK_FLIP='{ float fr=1.-abs(dot(normalize(vNormal),normalize(vViewPosition))); q26.rgb=mix(q26.rgb,uF.rgb,uF.a*smoothstep(.12,.8,fr)*(1.-q26.a)); }';
const lackF=c=>new THREE.Color(c);
function lackU(o,id,D){ // alla färger som shadern behöver
  const L=o.look||{}, V4=c=>{ const v=new THREE.Vector4(0,0,0,0); if(c){ const f=lackF(c); v.set(f.r,f.g,f.b,1); } return v; }, C=id==='eget'?[]:lackHx(id).map(h=>lackF(lackByt(id,L,h))); while(C.length<9) C.push(lackF('#000000')); const y=LACK_YTA[L.y]||LACK_YTA.blank, F=V4(y.flip?L.yc||'#7b5cff':null); if(y.flip) F.w=.95;
  return {uA:{value:lackF(L.c?L.c[0]:o.c1)},uB:{value:lackF(L.c?L.c[1]:o.c2)},uD:{value:lackF(L.c&&L.c[2]||o.c2)},uC:{value:C},uZ:{value:LACK_ZON.map((_,i)=>V4(L.z&&L.z[i]))},uX:{value:L.x?L.x[0]:0},uXc:{value:lackF(L.x&&L.x[1]||'#ffffff')},uF:{value:F},uM:{value:L.m||0},uMp:{value:new THREE.Vector2(L.mp?L.mp[0]:0,L.mp?L.mp[1]:1)},dS:{value:D[0]},dT:{value:D[1]}}; }
const LACK_YTA={blank:{n:'Blank',r:.33,k:1,m:.18},matt:{n:'Matt',r:.7,k:.03,m:.02},metallic:{n:'Metallic',r:.3,k:1,m:.62},krom:{n:'Krom',r:.17,k:1,m:.9,e:2.6},flip:{n:'Skiftande',r:.28,k:1,m:.3,flip:1}};
function lackYta(m,L){ const y=L&&L.y&&L.y!=='blank'?LACK_YTA[L.y]:null; if(!y) return m; m.roughness=y.r; m.clearcoat=y.k; m.metalness=y.m; m.clearcoatRoughness=L.y==='matt'?.5:.06; m.envMapIntensity=(y.e||1.1); return m; }
const lackFalg=(o,L)=>(o.look&&o.look.fg)||(o.look&&o.look.c?o.look.c[1]:lackByt(o.id,o.look,L.rim||o.c2)), lackHjalm=(o,L)=>(o.look&&o.look.hj)||(o.look&&o.look.c?o.look.c[1]:lackByt(o.id,o.look,L.hj||o.c2));

// ---------------------------------------------------------------- former: v = vad de gör med bilen
const LACK_FORM={
 nos:{n:'Nos',cam:[-1.05,.3,4.2,[1.9,.3,0]],a:{std:{n:'Rak och låg',v:{}},bred:{n:'Bred',v:{high:.4,top:-.3}},spets:{n:'Smal spets',v:{top:.35,low:-.35}},kort:{n:'Kort och hög',v:{low:.4,high:-.35}}}},
 fv:{n:'Framvinge',cam:[-1.2,.34,3.9,[2.4,.2,0]],a:{std:{n:'Lätt böjd',v:{}},rak:{n:'Rak',v:{top:.35,low:-.35}},utat:{n:'Nedvinklade ändar',v:{high:.4,tyre:-.5}},mas:{n:'Måsvinge',v:{mid:.3,top:-.3}},fyra:{n:'Fyra element',v:{low:.45,top:-.35}}}},
 sid:{n:'Sidokapor',cam:[-.35,.34,4.6,[-.2,.45,0]],a:{std:{n:'Släta',v:{}},under:{n:'Djupt underskurna',v:{high:.4,rel:-.6}},ramp:{n:'Ränna på ovansidan',v:{mid:.3,tyre:-.5}},gal:{n:'Stora gälar',v:{rel:.8,top:-.3}}}},
 int:{n:'Luftintag',cam:[-.95,.36,3.3,[-.2,.8,0]],a:{std:{n:'Ovalt',v:{}},bred:{n:'Brett',v:{acc:.3,top:-.25}},smal:{n:'Smalt',v:{top:.3,rel:-.5}},horn:{n:'Med horn',v:{low:.35,top:-.25}}}},
 kap:{n:'Motorkåpa',cam:[.42,.36,4.4,[-1.1,.6,0]],a:{std:{n:'Låg fena',v:{}},hog:{n:'Hög fena',v:{high:.35,low:-.35}},lag:{n:'Utan fena',v:{top:.25,high:-.25}},kanon:{n:'Kylrör bakåt',v:{rel:.8,mid:-.3}}}},
 bv:{n:'Bakvinge',cam:[.72,.34,3.8,[-2,.65,0]],a:{std:{n:'Lätt skålad',v:{}},rak:{n:'Rak',v:{low:.4,top:-.3}},sked:{n:'Djupt skålad',v:{top:.35,low:-.35}},bage:{n:'Uppåtböjda ändar',v:{mid:.3,brk:-.35}}}}};
const lackForm=L=>L&&L.f?Object.keys(LACK_FORM).map(k=>L.f[k]&&L.f[k]!=='std'?'|'+k+L.f[k]:'').join(''):'';
const nosK=x=>clamp((x-1.15)/1.6,0,1);
const LACK_NOS={bred:q=>{ const k=nosK(q.x); return {...q,w:q.w*(1+.75*k),u:q.u*(1-.12*k),l:q.l*(1-.1*k),n:q.n+1.1*k}; }, spets:q=>{ const k=nosK(q.x); return {...q,x:q.x+.075*k*k,w:q.w*(1-.34*k),u:q.u*(1-.1*k),l:q.l*(1-.1*k),y:q.y-.012*k}; }, kort:q=>{ const k=nosK(q.x); return {...q,x:q.x-.19*k,y:q.y+.05*k*k,w:q.w*(1+.12*k)}; }};
const lackP=(x,a,b,c,d)=>sstep(a,b,x)*(1-sstep(c,d,x));
const LACK_SID={under:(p,x)=>{ const k=lackP(x,.6,.25,-1,-1.5); return p.map(([z,y],i)=>[i===1||i===2?Math.max(.2,z-(i===2?.2:.09)*k):z,y+(i===2?.095:i===1?.075:i===3?.02:0)*k]); }, ramp:(p,x)=>{ const k=lackP(x,.25,-.35,-1.2,-1.7); return p.map(([z,y],i)=>[i===5?z-.02*k:z,y-(i===5?.115:i===6?.03:0)*k+(i===4?.02:0)*k]); }, gal:(p,x)=>{ const k=lackP(x,.4,0,-.8,-1.4); return p.map(([z,y],i)=>[z+(i===3||i===4?.012:0)*k,y+(i>=4?.018:0)*k]); }};

// ---------------------------------------------------------------- klistermärken och penseldrag för eget stall
const LACK_SYM={stjarna:'Stjärna',blixt:'Blixt',krona:'Krona',eld:'Eld',hjarta:'Hjärta',pil:'Pil',ring:'Ring',ruta:'Målflagga',ving:'Vingar',diamant:'Diamant'};
function lackSym(x,t){ // ritas i en ruta från −1 till 1
  const P=(...q)=>{ x.beginPath(); q.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.closePath(); x.fill(); };
  if(t==='stjarna') P(...Array.from({length:10},(_,i)=>{ const a=i*Math.PI/5-Math.PI/2, r=i%2?.42:1; return [Math.cos(a)*r,Math.sin(a)*r]; }));
  else if(t==='blixt') P([.25,-1],[-.62,.16],[-.08,.16],[-.3,1],[.62,-.22],[.06,-.22]);
  else if(t==='krona'){ P([-1,-.55],[-.5,.02],[0,-.8],[.5,.02],[1,-.55],[.78,.5],[-.78,.5]); x.fillRect(-.78,.6,1.56,.2); }
  else if(t==='eld'){ x.beginPath(); x.moveTo(.05,-1); x.bezierCurveTo(.2,-.45,.8,-.2,.7,.4); x.bezierCurveTo(.62,.85,.25,1,0,1); x.bezierCurveTo(-.4,1,-.72,.72,-.7,.3); x.bezierCurveTo(-.68,0,-.45,-.15,-.42,-.45); x.bezierCurveTo(-.2,-.3,-.12,-.1,-.14,.06); x.bezierCurveTo(.12,-.2,.16,-.6,.05,-1); x.fill(); }
  else if(t==='hjarta'){ x.beginPath(); x.moveTo(0,.9); x.bezierCurveTo(-1.4,-.1,-.8,-1.05,0,-.4); x.bezierCurveTo(.8,-1.05,1.4,-.1,0,.9); x.fill(); }
  else if(t==='pil'){ P([-.9,-.8],[-.25,-.8],[.45,0],[-.25,.8],[-.9,.8],[-.2,0]); P([-.02,-.8],[.4,-.8],[1.05,0],[.4,.8],[-.02,.8],[.68,0]); }
  else if(t==='ring'){ x.beginPath(); x.arc(0,0,.95,0,Math.PI*2); x.closePath(); x.moveTo(.62,0); x.arc(0,0,.62,0,Math.PI*2,true); x.closePath(); x.fill('evenodd'); }
  else if(t==='ruta'){ for(let i=0;i<6;i++) for(let j=0;j<4;j++) if((i+j)%2===0) x.fillRect(-1.2+i*.4,-.8+j*.4,.4,.4); }
  else if(t==='ving') [1,-1].forEach(s=>{ for(let i=0;i<4;i++) P([s*.12,-.42+i*.24],[s*(1.35-i*.25),-.62+i*.3],[s*(1.05-i*.22),-.36+i*.3],[s*.12,-.22+i*.24]); });
  else P([0,-1],[.7,0],[0,1],[-.7,0]); }
const LACK_DEK=()=>[{v:'s',k:'num',x:-1.52,y:.752,h:.098},{v:'s',k:'title',x:-.3,y:.475,h:.07,r:.075},{v:'s',k:'logo',x:-.62,y:.8,h:.1},{v:'s',k:'main1',x:.9,y:.54,h:.05},{v:'s',k:'logo',x:-2.17,y:.83,h:.094},{v:'t',k:'logo',x:2.42,y:0,h:.11},{v:'t',k:'num',x:2,y:0,h:.17},{v:'b',k:'title',x:0,y:.392,h:.075}];
const LACK_DTYP={num:'Startnummer',logo:'Lagets förkortning',name:'Lagets namn',title:'Titelsponsor',main1:'Huvudpartner 1',main2:'Huvudpartner 2',tec1:'Teknikpartner 1',tec2:'Teknikpartner 2',forare:'Förarens namn',txt:'Egen text',sym:'Symbol'};
const lackDtext=(o,d)=>{ const p=o.sp||{}; return d.k==='num'?String(o.num??''):d.k==='logo'?o.short||'':d.k==='name'?o.name:d.k==='forare'?o.forare||'':d.k==='txt'?d.t||'':p[d.k]||(d.k==='title'?o.name:''); };
const LACK_TYP=[['Kursiv','900 italic','Titillium Web','normal'],['Bred','900','Archivo','expanded'],['Smal','800','Archivo','extra-condensed'],['Kontur','900 italic','Titillium Web','normal']];
function lackBotten(o,d){ const L=o.look, az=.3, z=d.v==='b'?9:d.v==='t'?(d.x>2.3?0:1):d.x<-1.95?10:d.x>2.3?0:d.x>.7?1:d.y<(d.x>-.3?.625:.625-.265*clamp((-.3-d.x)/1.5,0,1))?3:4; return L.z&&L.z[z]||(L.c?L.c[0]:o.c1); }
function lackRita(x,o,d,h){ // ett klistermärke med mitten i origo, h = höjd i pixlar; lämnar bredden i d._w
  const L=o.look, c=d.c||g3Ink(lackBotten(o,d)); x.fillStyle=c; if(d.k==='sym'){ x.save(); x.scale(h/2,h/2); lackSym(x,d.t); x.restore(); return h*1.25; }
  const T=LACK_TYP[d.s||0], t=lackDtext(o,d).toUpperCase(); if(!t) return 0; const z=h*(T[2]==='Archivo'?1.38:1.36); x.font=`${T[1]} ${z}px "${T[2]}",Inter,Arial,sans-serif`; try{ x.fontStretch=T[3]; }catch(e){} x.textAlign='center'; x.textBaseline='middle'; const w=x.measureText(t).width;
  if(d.s===3){ x.strokeStyle=c; x.lineWidth=h*.09; x.lineJoin='round'; x.strokeText(t,0,h*.06); } else x.fillText(t,0,h*.06); try{ x.fontStretch='normal'; }catch(e){} return w; }
function lackDuk(o,S,T){ // måla om dekalbilderna
  const L=o.look, W=S.width,H=S.height,PX=W/5.6,PY=(H/2)/1.2, x=S.getContext('2d'), y=T.getContext('2d'), q=T.width/1.8, TH=T.height; x.clearRect(0,0,W,H); y.clearRect(0,0,T.width,TH);
  const drag=(z,p,A)=>{ z.strokeStyle=z.fillStyle=p.c; z.lineCap=z.lineJoin='round'; z.beginPath(); const P=p.p; if(P.length<3){ const a=A(P[0],P[1]); z.arc(a[0],a[1],p.w/200*PX,0,7); z.fill(); return; } for(let i=0;i<P.length;i+=2){ const a=A(P[i],P[i+1]); if(!i) z.moveTo(a[0],a[1]); else if(i+3<P.length){ const b=A(P[i+2],P[i+3]); z.quadraticCurveTo(a[0],a[1],(a[0]+b[0])/2,(a[1]+b[1])/2); } else z.lineTo(a[0],a[1]); } z.stroke(); };
  [1,-1].forEach(s=>{ x.save(); x.translate(0,s>0?0:H/2); x.beginPath(); x.rect(0,0,W,H/2); x.clip(); const X=v=>s>0?(v+2.7)*PX:(2.9-v)*PX, Y=v=>H/2-v*PY; (L.st||[]).forEach(p=>{ if(p.v!=='s'||(p.b&&p.b!==s)) return; x.lineWidth=p.w/100*PX; drag(x,p,(a,b)=>[X(a/100),Y(b/100)]); });
    L.dek.forEach(d=>{ if(d.v!=='s'||(d.b&&d.b!==s)) return; x.save(); x.translate(X(d.x),Y(d.y)); x.rotate(-s*(d.r||0)); if(d.k==='sym'&&s<0) x.scale(-1,1); d._w=lackRita(x,o,d,d.h*PY)/PX; if(o.valt===d) lackRam(x,d._w*PX,d.h*PY); x.restore(); }); x.restore(); });
  (L.st||[]).forEach(p=>{ if(p.v!=='t') return; [1,-1].forEach(s=>{ if(p.b&&s<0) return; y.lineWidth=p.w/100*q; drag(y,p,(a,b)=>[(.9-b/100*s)*q,TH-(2.9-a/100)*q]); }); });
  L.dek.forEach(d=>{ if(d.v==='s') return; y.save(); if(d.v==='t') y.translate((.9-d.y)*q,TH-(2.9-d.x)*q); else y.translate((.9+d.x)*q,TH-(d.y+4.9)*q); y.rotate(-(d.r||0)); d._w=lackRita(y,o,d,d.h*q)/q; if(o.valt===d) lackRam(y,d._w*q,d.h*q); y.restore(); }); }
function lackRam(x,w,h){ const a=w/2+h*.22,b=h*.72; [['#000',h*.09],['#fff',h*.045]].forEach(([c,l])=>{ x.strokeStyle=c; x.lineWidth=l; x.setLineDash([]); [[-1,-1],[1,-1],[1,1],[-1,1]].forEach(([i,j])=>{ x.beginPath(); x.moveTo(i*a-i*h*.4,j*b); x.lineTo(i*a,j*b); x.lineTo(i*a,j*b-j*h*.4); x.stroke(); }); }); }
function lackDekaler(o){ const dq=o.dq||1, TW=1024*dq, k=(w,h)=>{ const c=document.createElement('canvas'); c.width=w; c.height=h; return c; }, S=k(4096*dq,2048*dq), T=k(TW,TW*5.6/1.8|0); lackDuk(o,S,T); return [S,T].map(c=>{ const t=new THREE.CanvasTexture(c); t.encoding=THREE.sRGBEncoding; t.anisotropy=8; return t; }); }

// ---------------------------------------------------------------- uppgifter om en viss bil
const lackAv=t=>t&&(S?S.look&&S.look[t.id]:t.look)||null;
function lackO(t,d){ // allt som 3D-bilen behöver veta om stallet och föraren
  const look=lackAv(t), id=L26[t.id]?t.id:'eget', a=S&&t.id===S.teamId&&S.spo&&S.spo.act||{}, sp={}; Object.entries(a).forEach(([k,v])=>{ if(v) sp[k]=v.b; }); if(id==='eget'&&S&&t.id!==S.teamId){ const r=seeded(hashStr(t.name+S.season)); r(); ['title','main1','main2'].forEach(k=>sp[k]=BRANDS[Math.floor(r()*BRANDS.length)][0]); }
  return {id,c1:t.color,c2:t.color2||CAR2[t.id]||'#111318',name:t.name,spons:t.name,short:t.short,num:d?d.num:27,forare:d?surn(d.name):'',look,sp}; }
g3Spec=(function(orig){ return function(){ const o=orig(); if(typeof STU!=='undefined'&&STU) return stSpec(o); if(!S) return OWN&&OWN.look?{...o,look:OWN.look,sp:{}}:o; const t=T(o.id==='eget'?'eget':o.id), k=lackAv(t); return k?{...o,look:k,sp:lackO(t).sp}:o; }; })(g3Spec);
// bara färgerna ändrade: måla om bilen i stället för att bygga en ny
const lackGk=o=>JSON.stringify([o.con,o.v,o.reg,o.id,lackForm(o.look),o.look&&o.look.y==='matt',o.look&&!!o.look.dek]);
function lackMala(car,o,dek){ const m=car._m, L=L26[o.id]||L26.eget, D=m._D, N=lackU(o,o.id&&L26[o.id]?o.id:'eget',D);
  ['body','halo','fwm','fwf','fwe','rwm','rwf','rwe','mir'].forEach(k=>{ const U=m[k]._u26; Object.entries(N).forEach(([n,u])=>{ if(n!=='dS'&&n!=='dT') U[n].value=u.value; }); const y=LACK_YTA[o.look&&o.look.y]||LACK_YTA.blank; m[k].roughness=y.r; m[k].clearcoat=y.k; m[k].metalness=y.m; m[k].clearcoatRoughness=o.look&&o.look.y==='matt'?.5:.06; m[k].envMapIntensity=y.e||1.1; });
  m.c1.color.set(o.look&&o.look.c?o.look.c[0]:o.c1); m.c2.color.set(lackFalg(o,L)); m.helm.color.set(lackHjalm(o,L)); if(dek!==false&&o.look&&o.look.dek){ lackDuk(o,D[0].image,D[1].image); D.forEach(t=>t.needsUpdate=true); } const f=lackFalg(o,L); if(m._f!==f){ Object.defineProperty(m,'_f',{value:f,writable:true,configurable:true,enumerable:false}); const t=m.cap.map; m.cap.map=g3Rim(o); t.dispose(); } }
g3Rebuild=(function(orig){ return function(){ const o=g3Spec(), key=JSON.stringify(o,(k,v)=>k==='_w'?undefined:v), gk=lackGk(o); if(key===G3.key) return; if(G3.car&&G3.gk===gk&&o.look){ G3.key=key; lackMala(G3.car,o); G3.rim1.color.set(o.look.c?o.look.c[0]:o.c1).lerp(new THREE.Color('#ffffff'),.7); return; } orig(); G3.key=key; G3.gk=gk; }; })(g3Rebuild);

// ---------------------------------------------------------------- bilder av bilarna när lacken inte är originalets
const LACKB={}, LACKQ=[]; let _lackT=0;
function lackFoto(t){
  const d=S?D(t.drivers[0]):null, o={...lackO(t,d),con:(S&&S.gar&&t.id===S.teamId&&S.gar.con)||t.con||'downwash',v:{fw:1,rw:1,floor:2,sp:1},reg:S&&S.season>=2035?2:0,slot:0,dq:.5};
  let car; G26Q=S&&t.id!==S.teamId?.6:1; try{ car=g3Build(o); }finally{ G26Q=1; } car.traverse(x=>{ if(x.name==='inre') x.visible=false; x.receiveShadow=false; }); const sc=new THREE.Scene(); sc.add(car); sc.add(new THREE.HemisphereLight('#dfe6ff','#1a1a22',.5)); const L=(x,y,z,i)=>{ const l=new THREE.DirectionalLight('#ffffff',i); l.position.set(x,y,z); sc.add(l); }; L(1,6,-3,1.7); L(2,2,-6,.5); L(-5,3,3,.6);
  const ut={}, ren=G3.ren, pr=ren.getPixelRatio(), sz=ren.getSize(new THREE.Vector2()), rt=ren.getRenderTarget(); ren.setRenderTarget(null); ren.setPixelRatio(1); [['sida',1500,352,11,4.5,26,[.2,.475,0],157],['snett',1300,607,47,15,13,[.33,.4,0],89]].forEach(([k,w,h,az,el,D,tg,le])=>{ const cam=new THREE.PerspectiveCamera(2*Math.atan(18/le*h/w)*180/Math.PI,w/h,1,60), a=az*Math.PI/180, e=el*Math.PI/180; cam.position.set(tg[0]+Math.sin(a)*Math.cos(e)*D,tg[1]+Math.sin(e)*D,-Math.cos(a)*Math.cos(e)*D); cam.lookAt(...tg); ren.setSize(w,h,false); ren.setClearColor(0,0); ren.render(sc,cam); ut[k]=ren.domElement.toDataURL('image/webp',.88); });
  ren.setPixelRatio(pr); ren.setSize(sz.x,sz.y,false); ren.setRenderTarget(rt); G3.w=0; if(G3.el&&G3.car) try{ ren.render(G3.scene,G3.cam); }catch(e){} car.traverse(x=>x.geometry&&x.geometry.dispose()); Object.values(car._m).forEach(m=>{ if(m.map&&m.map!==G3.carb) m.map.dispose(); m.dispose(); }); car._m._D.forEach(x=>x.dispose()); return ut; }
const lackNyk=t=>[t.id,JSON.stringify(lackAv(t),(k,v)=>k==='_w'?undefined:v),t.color,t.color2||CAR2[t.id],t.name,t.short,t.con,S&&t.id===S.teamId&&S.gar?S.gar.con:'',S?t.drivers[0]:''].join('|');
function lackNasta(){ _lackT=0; const q=LACKQ[0]; if(!q) return; const cv=G3.cv, upptagen=(cv&&cv.isConnected&&cv.parentNode&&cv.parentNode.id!=='g3-slot')||(typeof L3!=='undefined'&&(L3.on||L3.laddar))||(typeof R3!=='undefined'&&R3.on)||(typeof RI!=='undefined'&&RI.on); if(upptagen){ _lackT=setTimeout(lackNasta,1500); return; }
  LACKQ.shift(); Promise.all([g3Load(),G26.ready]).then(()=>{ if(g3Init()&&S&&S.teams[q.id]&&lackNyk(T(q.id))===q.k) try{ LACKB[q.id]={k:q.k,...lackFoto(T(q.id))}; document.querySelectorAll(`img.carimg[data-lag="${q.id}"]`).forEach(i=>i.src=i.classList.contains('car34')?LACKB[q.id].snett:LACKB[q.id].sida); document.querySelectorAll(`.lack-v[data-lag="${q.id}"]`).forEach(e=>{ const v34=e.dataset.vy==='34'; e.outerHTML=lackImg(q.id,v34,+e.dataset.w); }); }catch(e){ console.warn('foto',e); } if(LACKQ.length&&!_lackT) _lackT=setTimeout(lackNasta,220); }).catch(()=>{}); }
const lackImg=(id,v34,w)=>`<img class="carimg${v34?' car34':''}" data-lag="${id}" src="${v34?LACKB[id].snett:LACKB[id].sida}" alt="${S&&S.teams[id]?S.teams[id].name:''}" style="width:${w}px;height:auto" draggable="false">`;
carSVG=(function(orig){ return function(t,w=260,opts={}){
  if(!t||!S||G3.ok===false||!S.teams[t.id]||(t.id!=='eget'&&!lackAv(t))) return orig(t,w,opts); const k=lackNyk(T(t.id)), f=LACKB[t.id], v34=opts.vy==='34'; if(!f||f.k!==k){ if(!LACKQ.some(q=>q.id===t.id&&q.k===k)){ const i=LACKQ.findIndex(q=>q.id===t.id); if(i>=0) LACKQ.splice(i,1); LACKQ.push({id:t.id,k}); } if(!_lackT) _lackT=setTimeout(lackNasta,30); }
  return f&&f.sida?lackImg(t.id,v34,w):`<span class="lack-v" data-lag="${t.id}" data-w="${w}" data-vy="${v34?34:''}">${orig(t,w,opts)}</span>`;
}; })(carSVG);
function lackNoll(){ if(typeof R3!=='undefined'&&R3.cars){ Object.values(R3.cars).forEach(c=>{ try{ R3.scene&&R3.scene.remove(c.g); r3CarFree(c); }catch(e){} }); R3.cars={}; } if(typeof R3G!=='undefined') Object.keys(R3G).filter(k=>k.includes('|')).forEach(k=>{ Object.values(R3G[k]).forEach(g=>g&&g.dispose&&g.dispose()); delete R3G[k]; }); }

// ---------------------------------------------------------------- vad som räknas som en ändring på en riktig bil
const LACK_MAX=4;
const LACK_POST=[['ny','Nyans på grundfärgen',(l)=>l.ny||0],['c1','Andra färgen',l=>l.c2&&l.c2[1]||''],['c2','Tredje färgen',l=>l.c2&&l.c2[2]||''],['x','Detalj på karossen',l=>l.x&&l.x[0]?l.x.join():''],['fv','Framvingens färg',l=>[6,7,8].map(i=>l.z&&l.z[i]||'').join()],['bv','Bakvingens färg',l=>[9,10].map(i=>l.z&&l.z[i]||'').join()],['hal','Halo och fälgar',l=>(l.z&&l.z[11]||'')+(l.fg||'')],['y','Yta',l=>(l.y&&l.y!=='blank'?l.y:'')+(l.y==='flip'?l.yc:'')],...Object.entries(LACK_FORM).map(([k,f])=>['f_'+k,f.n,l=>l.f&&l.f[k]&&l.f[k]!=='std'?l.f[k]:''])];
const lackDiff=(a,b)=>LACK_POST.filter(([k,n,f])=>f(a||{})!==f(b||{})).map(p=>p[0]);
function lackFormEff(a,b){ const o={}; Object.entries(LACK_FORM).forEach(([k,F])=>{ const v=(l,s)=>Object.entries((F.a[l&&l.f&&l.f[k]||'std']||F.a.std).v).forEach(([q,w])=>o[q]=+((o[q]||0)+w*s).toFixed(2)); v(b,1); v(a,-1); }); Object.keys(o).forEach(k=>{ if(!o[k]) delete o[k]; }); return o; }
const lackKop=l=>JSON.parse(JSON.stringify(l||{},(k,v)=>k==='_w'?undefined:v));
function lackSatt(t,ny,effekt=true){ const f=lackAv(t), e=lackFormEff(f,ny); S.look=S.look||{}; S.look[t.id]=lackKop(ny); if(effekt&&Object.keys(e).length) try{ vnBil(t,e); }catch(x){ console.warn('form',x); } if(t.id==='eget'&&ny.c){ [t,S.custom,TEAMS.find(x=>x.id==='eget')].forEach(x=>{ if(x){ x.color=ny.c[0]; x.color2=ny.c[1]; } }); CAR2.eget=ny.c[1]; } lackNoll(); return e; }

// ---------------------------------------------------------------- de andra stallen ändrar sina bilar på vintern
const lackPal=t=>{ const P=LACK26[t.id]; return P?P.map((p,i)=>i?lackByt(t.id,lackAv(t),p[1]):p[1]):[t.color,t.color2||'#ffffff']; };
function lackAI(){ const ut={}; Object.values(S.teams).forEach(t=>{ if(t.id===S.teamId) return; const r=seeded(hashStr(t.id+'lack'+S.season)); r(); r(); const f=lackAv(t), l=lackKop(f); let n=1+(r()<.6)+(r()<.3); const P=lackPal(t), val=L=>L[Math.floor(r()*L.length)], S0=P.slice(1).filter(c=>lackAvst(c,P[0])>.25);
    const K=[['form',4],['x',2.2],['ny',LACK26[t.id]?1.4:0],['vinge',1.6],['hal',1.2],['y',.7]]; let v=0; while(n>0&&v++<14){ const tot=K.reduce((s,k)=>s+k[1],0); let q=r()*tot, i=0; while(i<K.length-1&&(q-=K[i][1])>0) i++; const k=K[i][0];
      if(k==='form'){ const g=val(Object.keys(LACK_FORM)), a=val(Object.keys(LACK_FORM[g].a)); l.f=l.f||{}; if((l.f[g]||'std')===a) continue; l.f[g]=a; } else if(k==='x'){ l.x=l.x&&r()<.35?null:[1+Math.floor(r()*9),val(S0.length?S0:['#ffffff'])]; } else if(k==='ny') l.ny=Math.floor(r()*5); else if(k==='vinge'){ l.z=l.z||{}; const c=val([P[0],...S0,null]), w=r()<.5?[7,8]:[9,10]; w.forEach(z=>{ if(c) l.z[z]=c; else delete l.z[z]; }); } else if(k==='hal'){ l.z=l.z||{}; l.z[11]=val(P); l.fg=val(S0.length?S0:P); } else l.y=val(['blank','blank','matt','matt','metallic']);
      n=n-(lackDiff(f,l).length>0?1:0); }
    const d=lackDiff(f,l); if(!d.length) return; ut[t.id]=d; lackSatt(t,l); }); return ut; }
