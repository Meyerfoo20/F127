// ================= F1 27 Manager – 2026 års bil =================
// Ersätter karossen i bil3d.js med en bil efter 2026 års regler: kortare, smalare, låg nos, tredelad framvinge,
// skivor framför sidokaporna, platt golv och ingen nedre bakvinge. Lackeringen räknas ut i bilens egna koordinater
// (x framåt, y uppåt, z åt höger), så linjerna löper obrutna från nos till akter.

// ---------------------------------------------------------------- lagens lackeringar (GLSL)
// liv() får punkten p, normalen n, az=|z| och del pt: 0 kaross 1 halo 2 framvinge huvudplan 3 framvinge klaffar
// 4 framvinge ändplatta 5 bakvinge huvudplan 6 bakvinge klaffar 7 bakvinge ändplatta 8 speglar
const L26 = {
 mercedes:{rim:'#00d7b6',hj:'#c4c9cc',ink:'#e8ecee',num:'#00d7b6',code:`
  vec3 k=#07080a, si=#b9bfc3, g=#00d7b6; if(pt>4) return pt==7?mix(k,g,band(p.y-.62-(p.x+2.1)*.3,.012)):k; if(pt==4) return mix(k,g,band(p.x-2.42-(p.y-.1)*.5,.02)); if(pt>1) return pt==3?mix(k,si,.12):k; if(pt==1) return k;
  float t=sm(.75,2.0,p.x); vec3 c=mix(k,si,t*sm(.0,.1,p.y-nl(p.x)));
  float cut=fract((p.x*1.0+az*.9)*7.); c=mix(c,si,st(.13-abs(cut-.5))*st(n.y-.55)*st(az-.36)*sm(-.6,.4,p.x)*.8);
  float f=p.x>.62?nl(p.x)+.115-.03*sm(.4,2.6,p.x):mix(.585,.235,sm(.45,-1.5,p.x))+.03*sin(p.x*2.6); c=mix(c,g,band(p.y-f,p.x>.62?.011:.012+.03*sm(.3,-.6,p.x))*st(abs(n.z)-.12));
  vec2 q=vec2(p.x+p.y*.0,p.y)*26.; q.x+=mod(floor(q.y),2.)*.5; vec2 e=fract(q)-.5; float r=length(e), a=atan(e.x,e.y); c=mix(c,si,.26*st(.34*pow(abs(cos(a*1.5)),5.)-r+.03)*st(-.55-p.x)*st(p.y-f-.07)*sm(-.5,-1.3,p.x)); return c;`,
  dec:[['num',-1.52,.752,.098,'#e8ecee'],['logo',-.62,.79,.15,'#e8ecee'],['name',-.5,.385,.062,'#e8ecee'],['s1',.9,.505,.055,'#e8ecee'],['rw',.075,'#e8ecee']],top:[['logo',2.5,.13,'#0b0c0e'],['num',2.05,.17,'#00d7b6']]},
 mclaren:{rim:'#ff8000',hj:'#ff8000',ink:'#ffffff',num:'#ffffff',code:`
  vec3 k=#141518, o=#ff7a00; if(pt==1) return k; if(pt==8) return o; if(pt==7) return st(p.y-.69-(p.x+2.1)*.35)>.5?o:k; if(pt==6||pt==5) return k; if(pt==4) return mix(k,o,st(p.y-.13-(2.6-p.x)*.12)); if(pt==3) return o; if(pt==2) return k;
  float top=p.y-nl(p.x)-.085; vec3 c=mix(k,o,p.x>.75?st(max(top,p.x-1.95)):1.); c=mix(c,k,st(.045-az)*st(p.x-.6)*st(1.9-p.x));
  float d=p.x+p.y*1.15; if(p.x<.72){ c=o; c=mix(c,k,st(d+.02)*st(.47-d)*st(.56-p.y)); c=mix(c,k,st(.0-d)*st(d+.68)*st(p.y-.35)); c=mix(c,k,st(.36-p.y)*st(-.1-d)*st(d+.42)); c=mix(c,k,st(.36-p.y)*st(-.62-d)*st(d+.98)); c=mix(c,k,st(p.y-.845)*st(p.x+.7)); c=mix(c,k,st(-1.12-d)*st(d+1.24)); } return c;`,
  dec:[['num',-1.52,.752,.098,'#ffffff'],['logo',-1.08,.70,.13,'#ff8000'],['name',-.14,.468,.07,'#ffffff'],['s1',.9,.5,.05,'#ffffff'],['rw',.09,'#141518']],top:[['logo',2.45,.12,'#141518'],['num',2.1,.15,'#ffffff']]},
 ferrari:{rim:'#ffd400',hj:'#dc0014',ink:'#ffffff',num:'#ffffff',code:`
  vec3 r=#d80010, w=#f4f4f2, k=#0b0b0d; if(pt==1) return k; if(pt>=2&&pt<=7) return pt==6&&n.x<-.2?#1a55c4:k; if(pt==8) return r;
  float b=max(max(.60+.05*sm(.1,-.5,p.x)-.00*p.x-p.y,p.x-.42),-(p.x+1.12+(p.y-.72)*-1.0)); float d=-b; if(p.x>.3) d=min(d,az-.17);
  vec3 c=mix(r,w,st(d)); c=mix(c,w,band(d+.022,.0045)); return c;`,
  dec:[['num',-1.52,.752,.098,'#ffffff'],['logo',-.66,.775,.15,null],['name',-.45,.43,.085,'#ffffff'],['s1',.9,.5,.055,'#ffffff'],['rw',.085,null]],top:[['logo',1.25,.15,null],['num',2.0,.17,'#ffffff']]},
 redbull:{rim:'#ffc906',hj:'#ffc906',ink:'#ffffff',num:'#ffffff',code:`
  vec3 b=#14226b, y=#ffc21a, r=#e0102f; vec2 g=floor(vec2(p.x*30.,p.y*46.)); float h=hs(vec2(floor(g.x/2.),g.y)); vec3 c=mix(b,#2a49bd,step(.72,h)*.5*(pt==0?1.:0.)); c=mix(c,#0b123c,step(h,.2)*.5);
  if(pt==1) return #0c1030; if(pt==8) return b; if(pt==2) return #0c1030; if(pt==3) return mix(b,r,band(az-.72,.03)); if(pt==4||pt==7) return mix(b,r,band(p.y-(pt==4?.2:.66)-(p.x-(pt==4?2.4:-2.1))*.3,.012)); if(pt>4) return b;
  float tip=p.x-2.2-az*.9; c=mix(c,#ffffff,st(tip+.03)); c=mix(c,r,st(tip+.018)); c=mix(c,y,st(tip-.05)); float a=p.x+1.0-(p.y-.8)*.9, h2=.625+.05*sm(.0,-1.2,p.x); if(p.x<.6){ c=mix(c,#ffffff,st(a+.115)*st(p.y-h2+.018)); c=mix(c,r,st(a+.095)*st(p.y-h2)); c=mix(c,y,st(a)*st(p.y-h2)); } return c;`,
  dec:[['num',-1.52,.752,.098,'#ffffff'],['logo',-.68,.775,.15,'#e0102f'],['name',-.35,.45,.09,'#ffffff'],['s1',.9,.5,.055,'#ffffff'],['rw',.075,'#ffffff']],top:[['logo',2.0,.12,'#ff2a3c'],['num',1.55,.16,'#ffffff']]},
 astonmartin:{rim:'#cedc00',hj:'#cedc00',ink:'#ffffff',num:'#cedc00',code:`
  vec3 g=#00695c, d=#013a33, l=#cedc00, k=#07100e; if(pt==1) return g; if(pt==2||pt==5) return k; if(pt==6) return n.x<-.2?#5fb4e6:k; if(pt==7||pt==4) return mix(g,k,st((pt==4?.13:.6)-p.y)); if(pt==3) return d; if(pt==8) return g;
  vec3 c=mix(g,#0a8a78,sm(.4,1.,n.y)*.6); c=mix(c,d,sm(-1.,-1.9,p.x)); vec2 q=vec2(p.x,p.y)*24.; q.x+=mod(floor(q.y),2.)*.5; vec2 e=fract(q)-vec2(.5,.0); c=mix(c,#12a08c,.55*band(length(e)-.55,.06)*st(p.y-.55)*sm(-.85,-1.3,p.x)*(1.-sm(-1.5,-2.,p.x)));
  c=mix(c,l,band(p.y-nl(p.x)-.05,.007)*st(p.x-.62)); float f=mix(.60,.40,sm(.5,-.9,p.x)); c=mix(c,l,band(p.y-f,.006)*st(az-.3)*sm(-1.1,-.9,p.x)); vec2 u=vec2(p.x+az*.2,az)*30.; c=mix(c,l,st(.46*sm(-.75,.5,p.x)-length(fract(u)-.5))*st(n.y-.6)*st(az-.42)*st(p.x+.8)); return c;`,
  dec:[['num',-1.52,.752,.098,'#ffffff'],['logo',-.95,.7,.17,'#ffffff'],['name',-.45,.42,.08,'#ffffff'],['s1',.9,.51,.055,'#ffffff'],['rw',.075,'#ffffff']],top:[['logo',2.42,.17,'#ffffff'],['num',1.98,.17,'#cedc00']]},
 williams:{rim:'#ffffff',hj:'#0c5fe0',ink:'#ffffff',num:'#ffffff',code:`
  vec3 b=#0a55dc, c2=#19a4ea, w=#f3f6fa, k=#0a0c12, na=#0a1a4a; if(pt==1) return k; if(pt==8) return b; if(pt==2) return w; if(pt==3) return k; if(pt==4) return mix(k,b,st(p.y-.2)); if(pt==5) return k; if(pt==6) return w; if(pt==7) return mix(na,w,st(p.y-.76));
  vec3 c=b; if(p.x<.62){ float f=.555-.02*sin(p.x*3.); c=mix(c,k,band(p.y-f+.012,.012)*st(az-.2)*st(p.x+1.3)); c=mix(c,c2,st(f-.026-p.y)*st(az-.2)); float s=(-.12-p.x)*.9-(p.y-.24)*1.1; c=mix(c,k,st(s+.03)*st(f-.026-p.y)); c=mix(c,w,st(s)*st(f-.04-p.y)); }
  c=mix(c,k,st(p.x+.62+(.9-p.y)*.4)*st(p.y-.73)*st(-.21-p.x)); c=mix(c,#b8733a,st(p.x+.3)*st(p.y-.73)*st(-.21-p.x)); c=mix(c,w,band(p.y-nl(p.x)-.045,.004)*st(p.x-.62)); c=mix(c,#e01e2b,band(p.y-nl(p.x)-.03,.003)*st(p.x-.62)); return c;`,
  dec:[['num',-1.52,.752,.098,'#ffffff'],['logo',-.95,.69,.13,'#ffffff'],['name',-.82,.40,.072,'#0a1a4a'],['s1',.9,.525,.045,'#ffffff'],['rw',.075,'#0a1a4a']],top:[['logo',2.45,.13,'#ffffff'],['num',2.0,.17,'#ffffff']]},
 alpine:{rim:'#ff87bc',hj:'#ff87bc',ink:'#ffffff',num:'#ffffff',code:`
  vec3 b=#0b4fd0, p1=#ff7ab8, k=#0a0d18, na=#0a2a86; if(pt==1||pt==4||pt==8) return p1; if(pt==2) return k; if(pt==3) return mix(p1,b,st(.45-az)); if(pt==7) return mix(k,p1,st(p.y-.66)); if(pt==5) return k; if(pt==6) return b;
  vec3 c=mix(b,na,sm(.62,.32,p.y)*.55); c=mix(c,p1,st(p.x-2.18+(p.y-.3)*1.1)); float d=p.x+.78-(p.y-.35)*.95; c=mix(c,p1,st(.17-abs(d))*st(.68-p.y)*st(-.2-p.x)); c=mix(c,k,st(-(d+.22))*st(p.y-.3)); c=mix(c,b,st(-(d+.22))*band(d+.3,.03)); c=mix(c,p1,band(p.y-nl(p.x)-.04,.006)*st(p.x-.62)); return c;`,
  dec:[['num',-1.52,.752,.098,'#ffffff'],['logo',-.7,.45,.15,'#ffffff'],['name',.0,.45,.085,'#ff87bc'],['s1',.9,.525,.045,'#ffffff'],['rw',.08,'#0a0d18']],top:[['logo',2.45,.14,'#0a2a86'],['num',1.95,.17,'#ffffff']]},
 racingbulls:{rim:'#e4002b',hj:'#1634cb',ink:'#0b1b6b',num:'#e4002b',vit:1,code:`
  vec3 w=#f2f4f8, b=#1230b8, r=#e4002b, k=#0b1238; if(pt==1) return k; if(pt==8) return w; if(pt==2) return b; if(pt==3||pt==4) return w; if(pt==5) return b; if(pt==6) return w; if(pt==7) return mix(b,w,st(p.y-.72-(p.x+2.1)*.4));
  vec3 c=w; float f=nl(p.x)+.07; c=mix(c,b,st(p.x-.62)*st(f-p.y)); c=mix(c,b,st(p.x-1.2)*st(.05-az+.04*(p.x-1.2))*st(n.y-.3)); c=mix(c,r,st(p.x-2.42+az)); if(p.x<.62){ float s=.58-.33*sm(.6,-.75,p.x), u=.30+.34*sm(-.35,-1.6,p.x); c=mix(c,b,st(.045+.0*p.x-abs(p.y-s))*st(az-.12)); c=mix(c,b,st(u-p.y)*st(-.55-p.x)); c=mix(c,r,band(p.y-s-.06,.006)*st(az-.12)*st(p.x+1.1)); } return c;`,
  dec:[['num',-1.52,.752,.098,'#e4002b'],['logo',-.9,.735,.17,'#1230b8'],['name',-.62,.47,.058,'#0b1b6b'],['s1',.9,.545,.045,'#0b1b6b'],['rw',.075,'#0b1b6b']],top:[['logo',1.95,.15,'#ffffff'],['num',2.3,.14,'#e4002b']]},
 haas:{rim:'#e6002b',hj:'#e6002b',ink:'#0c0c0e',num:'#0c0c0e',code:`
  vec3 w=#f3f3f1, k=#0c0c0e, r=#e10622; if(pt==1||pt==8) return pt==1?w:k; if(pt==2) return w; if(pt==3) return mix(w,r,st(sin(az*20.)-.2)); if(pt==4) return r; if(pt==5) return k; if(pt==6) return mix(r,w,st(sin((p.z+p.x)*24.)-.1)); if(pt==7) return mix(w,k,st(.6-p.y));
  vec3 c=w; float f=nl(p.x)+.05; c=mix(c,k,st(p.x-.55)*st(f-p.y)); c=mix(c,r,st(p.x-.55)*band(p.y-f-.012-.03*sm(1.9,.7,p.x),.008+.03*sm(1.9,.7,p.x))*st(2.3-p.x)); if(p.x<.55){ c=mix(c,k,st(.055-abs(p.y-.60-.02*p.x))*st(az-.18)*st(p.x+.25+(p.y-.6)*2.)); float d=p.x+.86-(p.y-.6)*.9; c=mix(c,r,st(.12-abs(d))*st(p.y-.47)); c=mix(c,k,st(.03-abs(d-.17))*st(p.y-.47)); c=mix(c,r,st(p.y-.8)*st(p.x+.52)); c=mix(c,k,st(-1.05-p.x)*st(.32+(-1.05-p.x)*.22-p.y)); } return c;`,
  dec:[['num',-1.52,.752,.098,'#0c0c0e'],['logo',-1.22,.645,.12,'#e10622'],['name',-.42,.465,.10,'#0c0c0e'],['s1',.9,.572,.04,'#0c0c0e'],['rw',.075,'#0c0c0e']],top:[['logo',2.42,.13,'#e10622'],['num',2.0,.17,'#0c0c0e']]},
 audi:{rim:'#ff3a22',hj:'#ff3a22',ink:'#101114',num:'#ffffff',code:`
  vec3 s=#a2a6a9, k=#08080a, r=#ff2d14; if(pt==1||pt==8) return pt==1?s:k; if(pt==3) return s; if(pt>1) return k;
  vec3 c=s; float cut=-.42-p.x; float f=.50; c=mix(c,k,st(cut)); c=mix(c,r,st(cut)*st(f-p.y)*st(p.x+1.22)); return c;`,
  dec:[['num',-1.52,.752,.098,'#ffffff'],['logo',-.98,.715,.13,'#ff3a22'],['name',.08,.505,.07,'#101114'],['s1',.9,.515,.055,'#101114'],['rw',.075,'#ffffff']],top:[['logo',2.42,.17,'#101114'],['num',2.0,.17,'#ff2d14']]},
 cadillac:{rim:'#d9dbdd',hj:'#d9dbdd',ink:'#ffffff',num:'#ffffff',code:`
  vec3 w=#dfe1e2, k=#09090b; float R=step(0.,p.z); vec3 A=mix(w,k,R), B=mix(k,w,R); if(pt==1||pt==8) return A; if(pt==2) return k; if(pt==3||pt==4) return A; if(pt==5) return k; if(pt==6||pt==7) return A;
  vec3 c=A; float ch=abs(fract((p.x+az*1.4)*5.)-.5)*2.; c=mix(c,B,st(sm(.16,-.02,p.z*(R*2.-1.))*1.0-.05-ch)*st(p.x-.6)*st(n.y-.35)); float f=.49-.10*sm(.4,-1.2,p.x); if(p.x<.6){ c=mix(c,B,st(f-p.y)*st(az-.15)*st(.16+p.x*.0-abs(p.x+p.y*.0-.0)*.0)*R*0.); c=mix(c,k,(1.-R)*st(f-p.y)); float z=fract((p.x-abs(p.y-.55)*.9)*9.); c=mix(c,B,st(sm(-.75,-1.75,p.x)*.98-.06-z)*st(p.y-f)); } return c;`,
  dec:[['num',-1.52,.752,.098,'@'],['logo',-.66,.8,.13,'@'],['name',-.32,.505,.075,'@'],['s1',.9,.52,.055,'@'],['rw',.075,'@']],top:[['logo',2.4,.15,'#8d9296'],['num',1.98,.17,'#8d9296']]},
 eget:{code:`LACK_EGET`,
  dec:[['num',-1.52,.752,.098,'@'],['logo',-.62,.80,.10,'@'],['name',-.3,.475,.07,'@'],['s1',.9,.54,.05,'@'],['rw',.075,'@']],top:[['logo',2.42,.11,'@b'],['num',2.0,.17,'@']]}
};

const G26 = {x0:-2.7,x1:2.9,y1:1.2,zw:1.8,logo:{}};
function g26Img(id){ return new Promise(r=>{ if(typeof LOGO26==='undefined'||!LOGO26[id]) return r(); const i=new Image(); i.onload=()=>{ G26.logo[id]=i; r(); }; i.onerror=()=>r(); i.src=LOGO26[id]; }); }
G26.ready=Promise.all([...Object.keys(L26).map(g26Img),Promise.race([document.fonts?document.fonts.load('italic 900 60px "Titillium Web"').catch(()=>0):0,new Promise(r=>setTimeout(r,1500))])]);

const g26Lin = h => { const f=i=>{ const v=parseInt(h.slice(i,i+2),16)/255; return (v<=.04045?v/12.92:Math.pow((v+.055)/1.055,2.4)).toFixed(5); }; return `vec3(${f(1)},${f(3)},${f(5)})`; };
const g26Hex = s => s.replace(/#[0-9a-fA-F]{6}\b/g,g26Lin);
// gemensam GLSL: hjälpfunktioner, lagets lackering, kolfiber under, dekaler
function g26Code(id){ return g26Hex(`
  uniform int pt; uniform vec3 uA,uB,uD,uXc; uniform vec3 uC[9]; uniform vec4 uZ[13]; uniform vec4 uF; uniform vec2 uMp; uniform int uM,uX; uniform sampler2D dS,dT; varying vec3 vP26,vN26;
  float st(float d){ return clamp(.5+d/max(fwidth(d),1e-5),0.,1.); }
  float band(float d,float w){ return st(w-abs(d)); }
  float sm(float a,float b,float x){ return b>a?smoothstep(a,b,x):1.-smoothstep(b,a,x); }
  float hs(vec2 p){ return fract(sin(dot(p,vec2(12.99,78.23)))*43758.55); }
  float nl(float x){ return x>.6? mix(.185,.44,pow(clamp((2.76-x)/1.7,0.,1.),.82))-.05*(1.-smoothstep(.6,1.1,x)) : mix(.17,.39,smoothstep(-1.3,.6,x)); }
  ${lackGLSL}
  vec3 liv(vec3 p,vec3 n,float az){ ${lackKod(id)} }
  vec4 paint26(vec3 p,vec3 n){ float az=abs(p.z), carb=0.; vec3 c=liv(p,n,az); if(pt==0&&uX>0) c=extra(c,p,n,az); { vec4 z=uZ[zon(p,az)]; c=mix(c,z.rgb,z.a); }
    if(pt==0){ carb=max(st(nl(p.x)-p.y),p.x<.62?st(-n.y-.55)*st(.5-p.y):0.); c=mix(c,#0c0d10,carb);
      float L=5.6; vec2 s=vec2(p.z>0.?(p.x+2.7)/L:(2.9-p.x)/L,p.y/1.2); vec4 d=texture2D(dS,vec2(s.x,p.z>0.?.5+.5*s.y:.5*s.y)); c=mix(c,d.rgb,d.a*smoothstep(.22,.4,n.z*sign(p.z)));
      vec4 t=texture2D(dT,vec2((.9-p.z)/1.8,(2.9-p.x)/L)); c=mix(c,t.rgb,t.a*smoothstep(.55,.75,n.y)*step(.6,p.x)); }
    else if(pt==5||pt==6){ vec2 s=vec2(n.x<0.?p.z:-p.z,(p.y-.74)*.8-(p.x+1.95)*.62); vec4 t=texture2D(dT,vec2((.9+s.x)/1.8,(s.y+4.9)/5.6)); c=mix(c,t.rgb,t.a*step(n.x,-.05)*step(0.,s.y)*step(s.y,.7)*step(p.x,-1.9)); }
    else if(pt==7){ float o=n.z*sign(p.z); vec2 s=vec2(p.z>0.?(p.x+2.7)/5.6:(2.9-p.x)/5.6,p.y/1.2); vec4 d=texture2D(dS,vec2(s.x,p.z>0.?.5+.5*s.y:.5*s.y)); c=mix(c,d.rgb,d.a*step(.5,o)); }
    float lu=dot(c,vec3(.2126,.7152,.0722)); c=max(vec3(0.),mix(vec3(lu),c,1.12))*mix(.66,.8,smoothstep(.5,.9,min(c.r,min(c.g,c.b)))); return vec4(c,carb); }`); }

// dekaler: egna loggfiler, nummer, lagnamn och spelets sponsor som ren text
function g26Decals(o,id){
  if(o.look&&o.look.dek) return lackDekaler(o);
  const L=L26[id], F='Titillium Web,Inter,Arial,sans-serif', dq=o.dq||1, W=4096*dq,H=2048*dq,PX=W/5.6, PY=(H/2)/1.2, im=G26.logo[id], ink=g3Ink(o.c1);
  const tint=(im,col)=>{ const c=document.createElement('canvas'), N=1024; c.width=c.height=N; const x=c.getContext('2d'); x.imageSmoothingQuality='high'; if(!col){ x.drawImage(im,0,0,N,N); return c; }
    if(!im._m){ const fin=id==='astonmartin'||id==='cadillac', k=document.createElement('canvas'); k.width=k.height=N; const y=k.getContext('2d'); y.imageSmoothingQuality='high'; y.filter=fin?'blur(1.5px)':'blur(3px)'; y.drawImage(im,0,0,N,N); const d=y.getImageData(0,0,N,N), a=d.data; for(let i=3;i<a.length;i+=4) a[i]=clamp((a[i]-(fin?60:112))*(fin?1.5:3.4)+(fin?70:112),0,255); y.putImageData(d,0,0); im._m=k; }   // skarpa kanter av de små loggfilerna
    x.drawImage(im._m,0,0); x.globalCompositeOperation='source-in'; x.fillStyle=col; x.fillRect(0,0,N,N); return c; };
  const col=(c,s)=>c&&c[0]==='#'?lackByt(id,o.look,c):c==='@'?(id==='cadillac'?(s>0?'#e6e8e9':'#0b0b0d'):ink):c==='@b'?g3Ink(o.c2):c;
  const txt=(x,t,cx,cy,h,c,mx)=>{ if(!t) return; t=String(t).toUpperCase(); x.font=`900 italic ${h*1.36}px ${F}`; const m=x.measureText(t).width; if(mx&&m>mx) x.font=`900 italic ${h*1.36*mx/m}px ${F}`; x.fillStyle=c; x.textAlign='center'; x.textBaseline='middle'; x.fillText(t,cx,cy+h*.06); };
  if(im&&!im._b){ const c=document.createElement('canvas'); c.width=c.height=128; const x=c.getContext('2d'); x.drawImage(im,0,0,128,128); const d=x.getImageData(0,0,128,128).data; let a=128,b=128,e=0,f=0; for(let i=0;i<16384;i++) if(d[i*4+3]>60){ const u=i%128,v=i>>7; a=Math.min(a,u); e=Math.max(e,u+1); b=Math.min(b,v); f=Math.max(f,v+1); } im._b=[a,b,e-a,f-b]; }
  const mark=(x,cx,cy,h,c)=>{ if(im){ const [a,b,w,v]=im._b, k=Math.min(h*1.3/Math.sqrt(w*v),h*1.25/v), q=tint(im,c); x.imageSmoothingQuality='high'; x.drawImage(q,a*8,b*8,w*8,v*8,cx-w*k/2,cy-v*k/2,w*k,v*k); } else txt(x,o.short||o.name.slice(0,3),cx,cy,h*.8,c||'#fff'); };
  const S=g3Tex(W,H,x=>{ [1,-1].forEach(s=>{ x.save(); x.translate(0,s>0?0:H/2); x.beginPath(); x.rect(0,0,W,H/2); x.clip(); const X=v=>s>0?(v+2.7)*PX:(2.9-v)*PX, Y=v=>H/2-v*PY; x.save();
      L.dec.forEach(d=>{ if(d[0]==='rw'){ mark(x,X(-2.17),Y(.83),d[1]*PY*1.25,col(d[2],s)); return; } const [k,dx,dy,h,c]=d, C=col(c,s); if(k==='num') txt(x,o.num,X(dx),Y(dy),h*PY,C); else if(k==='logo') mark(x,X(dx),Y(dy),h*PY,C); else if(k==='name'){ x.save(); x.translate(X(dx),Y(dy)); x.rotate(-s*.075); txt(x,o.spons||o.name,0,0,h*PY,C,.62*PX); x.restore(); } else txt(x,o.spons2&&o.spons2!==o.short?o.spons2:o.forare||'',X(dx),Y(dy),h*PY,C,.36*PX); }); x.restore(); x.restore(); }); });
  const TW=1024*dq,TH=TW*5.6/1.8|0, q=TW/1.8, T=g3Tex(TW,TH,x=>L.top.forEach(([k,dx,h,c])=>{ const y=TH-(2.9-dx)*q, C=col(c,1); if(k==='num') txt(x,o.num,TW/2,y,h*q,C); else mark(x,TW/2,y,h*q,C); }));
  // toppbildens v räknas från nosen: nospetsen ligger nederst i duken
  return [S,T];
}
function g26Paint(o,id,D,pt){
  const ma=new THREE.MeshPhysicalMaterial({color:'#ffffff',metalness:.18,roughness:.33,clearcoat:1,clearcoatRoughness:.06,envMap:G3.env,envMapIntensity:1.1,side:THREE.DoubleSide});
  const U={pt:{value:pt},...lackU(o,id,D)}, code=g26Code(id); lackYta(ma,o.look);
  const hook=sh=>{ Object.assign(sh.uniforms,U); sh.vertexShader='varying vec3 vP26,vN26;\n'+sh.vertexShader.replace('#include <begin_vertex>','#include <begin_vertex>\n vP26=position; vN26=normal;');
    sh.fragmentShader=code+'\n'+sh.fragmentShader.replace('#include <color_fragment>','#include <color_fragment>\n vec4 q26=paint26(vP26,normalize(vN26)); '+LACK_FLIP+' diffuseColor.rgb*=q26.rgb;').replace('#include <roughnessmap_fragment>','#include <roughnessmap_fragment>\n roughnessFactor=mix(roughnessFactor,.55,q26.a);').replace('#include <clearcoat_normal_fragment_begin>','#include <clearcoat_normal_fragment_begin>'); };
  const wire=m=>{ m.onBeforeCompile=hook; m.customProgramCacheKey=()=>'b26'+id; m.clone=function(){ return wire(new THREE.MeshPhysicalMaterial().copy(this)); }; m._u26=U; return m; };
  return wire(ma);
}
g3Mats=(function(orig){ return function(o){
  const id=o.id&&L26[o.id]&&o.id!=='eget'?o.id:'eget', L=L26[id], D=g26Decals(o,id), keep=g3Livery; g3Livery=()=>({nose:null,cover:null,pod:null}); let m; try{ m=orig(o); }finally{ g3Livery=keep; }
  ['nose','cover','pod'].forEach(k=>{ m[k].dispose(); delete m[k]; }); m._id=id; Object.defineProperty(m,'_id',{enumerable:false}); Object.defineProperty(m,'_D',{value:D,enumerable:false});
  ['body','halo','fwm','fwf','fwe','rwm','rwf','rwe','mir'].forEach((k,i)=>m[k]=g26Paint(o,id,D,i)); m.body.addEventListener('dispose',()=>D.forEach(t=>t.dispose()));
  m.golv=m.carb.clone(); m.golv.color.set('#6a6d76'); m.golv.roughness=.72; m.golv.clearcoat=0; m.golv.envMapIntensity=.32; m.hot2=m.met.clone(); m.hot2.color.set('#5a4a44'); m.hot2.roughness=.45; m.red.color.set('#200'); m.red.emissive.set('#d40000'); m.red.emissiveIntensity=.85; m.c2.color.set(lackFalg(o,L)); m.helm=m.c1.clone(); m.helm.color.set(lackHjalm(o,L)); m.band.color.set('#f2c200'); m.band.emissiveIntensity=.1; return m;
}; })(g3Mats);

// ---------------------------------------------------------------- yta av tvärsnitt: st=[{x,p:[[z,y],...]}], samma antal punkter i varje snitt
let G26Q=1; const g26n=(n,min=3)=>Math.max(min,Math.round(n*G26Q));      // detaljnivå: 1 i verkstaden, lägre i repriserna
function g26Skin(st,s=1,{sx=8,sp=6}={}){ sx=g26n(sx,2); sp=g26n(sp,2);
  const pos=[],uv=[],ix=[], n=st[0].p.length, R=[]; for(let i=0;i<st.length-1;i++){ const q=[-1,0,1,2].map(k=>st[clamp(i+k,0,st.length-1)]); for(let j=0;j<sx+(i===st.length-2?1:0);j++){ const t=j/sx; R.push({x:g3Cat(q[0].x,q[1].x,q[2].x,q[3].x,t),p:q[1].p.map((_,k)=>[0,1].map(c=>g3Cat(q[0].p[k][c],q[1].p[k][c],q[2].p[k][c],q[3].p[k][c],t)))}); } }
  const M=(n-1)*sp+1; R.forEach((r,i)=>{ for(let k=0;k<M;k++){ const a=Math.min(n-2,Math.floor(k/sp)), t=k/sp-a, q=[-1,0,1,2].map(d=>r.p[clamp(a+d,0,n-1)]); pos.push(r.x,g3Cat(q[0][1],q[1][1],q[2][1],q[3][1],t),s*Math.max(0,g3Cat(q[0][0],q[1][0],q[2][0],q[3][0],t))); uv.push(1-i/(R.length-1),k/(M-1)); } });
  for(let i=0;i<R.length-1;i++) for(let k=0;k<M-1;k++){ const a=i*M+k,b=a+1,c=a+M,d=c+1; s>0?ix.push(a,b,c,b,d,c):ix.push(a,c,b,b,c,d); }
  const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals();
  // skarven i mitten får rak normal
  const N=g.attributes.normal,P=g.attributes.position; for(let i=0;i<N.count;i++) if(Math.abs(P.getZ(i))<1e-5){ const l=Math.hypot(N.getX(i),N.getY(i))||1; N.setXYZ(i,N.getX(i)/l,N.getY(i)/l,0); } return g;
}
const g26Pod = {                                                                    // sidokapans snitt för de fyra koncepten
  downwash:p=>p,
  inwash:(p,x)=>p.map(([z,y],i)=>[z+(i>=2&&i<=4?.02*sstep(-.2,-1.2,x):0)-(i===1||i===2?.06*sstep(.5,0,x):0),y+(i>=2?.07*sstep(.1,-.9,x):0)]),
  slim:(p,x)=>p.map(([z,y],i)=>[i?Math.min(z,.25+(z-.25)*.72):z,y+(i>=3?.03:0)]),
  kort:(p,x)=>p.map(([z,y],i)=>[z*(1-.12*sstep(-.4,-1.2,x)),y-(i>=3?.05*sstep(-.1,-1,x):0)])
};
function sstep(a,b,x){ const t=clamp((x-a)/(b-a),0,1); return t*t*(3-2*t); }

// vänd normalerna utåt (lackeringen behöver veta vad som är ovansida)
function g26Ut(g){ const N=g.attributes.normal,P=g.attributes.position; let z=0,q=0; for(let i=0;i<P.count;i++) z+=P.getZ(i)/P.count; for(let i=0;i<P.count;i++) q+=N.getZ(i)*(P.getZ(i)-z); if(q<0){ for(let i=0;i<N.array.length;i++) N.array[i]*=-1; const I=g.index; for(let i=0;i<I.count;i+=3){ const t=I.getX(i+1); I.setX(i+1,I.getX(i+2)); I.setX(i+2,t); } } return g; }
g3Loft=(f=>(a,b={})=>g26Ut(f(a,G26Q===1?b:{...b,seg:g26n(b.seg||36,8),sub:g26n(b.sub||7,2)})))(g3Loft);
g3Wing=(f=>(a,n=28,m=11)=>f(a,g26n(n,6),G26Q===1?m:7))(g3Wing);
g3Tube=(f=>(p,r,n=40)=>G26Q===1?f(p,r,n):new THREE.TubeGeometry(new THREE.CatmullRomCurve3(p.map(q=>new THREE.Vector3(...q))),g26n(n,6),r,6,false))(g3Tube);
g3Rod=(f=>(a,b,r,fl=1)=>{ if(G26Q===1) return f(a,b,r,fl); const A=new THREE.Vector3(...a),d=new THREE.Vector3(...b).sub(A),g=new THREE.CylinderGeometry(r,r,d.length(),5,1,true); g.scale(fl,1,1); g.applyMatrix4(new THREE.Matrix4().makeRotationFromQuaternion(new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0,1,0),d.clone().normalize()))); g.translate(A.x+d.x/2,A.y+d.y/2,A.z+d.z/2); return g; })(g3Rod);

g3Build=function(o){
  const m=g3Mats(o), car=new THREE.Group(), P={}, V=o.v||{}, con=G3CON[o.con]?o.con:'downwash', lw=o.reg>=2?-.03:0, F=(o.look&&o.look.f)||{};
  const part=k=>P[k]||(P[k]=(()=>{ const g=new THREE.Group(); g.userData.k=k; car.add(g); return g; })());
  const add=(k,g,mat,side=0,name)=>{ const q=new THREE.Mesh(g,mat); q.castShadow=true; q.receiveShadow=true; q.userData={k,side}; q._mat=mat; if(name) q.name=name; part(k).add(q); return q; };
  const FX=1.7, RX=-1.7, mv=(g,x,y,z)=>{ g.translate(x,y,z); return g; };
  // ---- nos och chassi: låg spets, jämn båge upp mot sittbrunnen
  add('chas',g3Loft([{x:2.765,y:.2,w:.03,u:.014,l:.014,n:2.2},{x:2.745,y:.202,w:.072,u:.034,l:.03,n:2.3},{x:2.66,y:.214,w:.108,u:.052,l:.045,n:2.5},{x:2.4,y:.268,w:.132,u:.072,l:.062,n:2.7},{x:2.0,y:.355,w:.155,u:.1,l:.09,n:2.9},{x:1.6,y:.425,w:.18,u:.128,l:.13,n:3.1},{x:1.2,y:.47,w:.21,u:.148,l:.17,n:3.2},{x:.85,y:.485,w:.245,u:.163,l:.205,n:3.3},{x:.5,y:.475,w:.285,u:.172,l:.24,n:3.3},{x:.1,y:.45,w:.305,u:.185,l:.27,n:3.2},{x:-.3,y:.44,w:.3,u:.19,l:.28,n:3},{x:-.6,y:.42,w:.26,u:.18,l:.27,n:2.8}].map(LACK_NOS[F.nos]||(q=>q)),{seg:56,sub:9}),m.body);
  // sittbrunn: mörk öppning, höga sidor, nackstöd, ratt
  { const g=new THREE.SphereGeometry(1,36,14,0,Math.PI*2,0,Math.PI/2); g.scale(.42,.03,.185); add('chas',mv(g,.17,.632,0),m.dark);
    [1,-1].forEach(s=>add('chas',g3Loft([{x:.66,y:.61,z:.15*s,w:.03,u:.02,l:.04,n:2.2},{x:.42,y:.625,z:.205*s,w:.045,u:.035,l:.06,n:2.3},{x:.12,y:.64,z:.232*s,w:.052,u:.062,l:.07,n:2.4},{x:-.14,y:.65,z:.228*s,w:.06,u:.09,l:.08,n:2.5},{x:-.36,y:.655,z:.19*s,w:.075,u:.095,l:.09,n:2.5},{x:-.55,y:.64,z:.15*s,w:.07,u:.07,l:.09,n:2.4}],{seg:26,sub:7}),m.body,s));
    add('chas',g3Loft([{x:-.14,y:.68,w:.16,u:.07,l:.06,n:3},{x:-.3,y:.69,w:.17,u:.08,l:.08,n:3}]),m.carb); const b=new THREE.BoxGeometry(.025,.1,.2); b.rotateZ(.35); add('chas',mv(b,.4,.655,0),m.dark); }
  // hjälm
  { const h=new THREE.SphereGeometry(.128,32,24); h.scale(1.14,1.02,.94); add('chas',mv(h,.02,.745,0),m.helm); const v=new THREE.SphereGeometry(.132,28,10,-.95+Math.PI,1.9,1.22,.5); v.scale(1.14,1.02,.94); add('chas',mv(v,.02,.745,0),m.visor); }
  // halo i lagets färg, bredare och plattare än ett rör
  { const fl=(g,cy)=>{ const p=g.attributes.position; for(let i=0;i<p.count;i++) p.setY(i,cy(p.getX(i),p.getY(i))); g.computeVertexNormals(); return g; };
    add('chas',g3Tube([[-.42,.7,.235],[-.22,.775,.262],[.02,.825,.262],[.25,.85,.222],[.45,.858,.12],[.52,.858,0],[.45,.858,-.12],[.25,.85,-.222],[.02,.825,-.262],[-.22,.775,-.262],[-.42,.7,-.235]],.028,90),m.halo); add('chas',g3Loft([{x:.5,y:.85,w:.034,u:.03,l:.03,n:2.2},{x:.6,y:.79,w:.026,u:.045,l:.045,n:2.1},{x:.7,y:.705,w:.024,u:.05,l:.05,n:2.1},{x:.82,y:.63,w:.028,u:.03,l:.05,n:2.1}],{seg:22,sub:6}),m.halo); }
  // speglar på skaft, antenner
  [1,-1].forEach(s=>{ add('chas',g3Loft([{x:.63,y:.715,z:.5*s,w:.095,u:.024,l:.024,n:2.6},{x:.58,y:.717,z:.505*s,w:.108,u:.036,l:.034,n:2.8},{x:.52,y:.717,z:.51*s,w:.108,u:.036,l:.034,n:3}],{seg:24,sub:4}),m.mir,s); add('chas',g3Rod([.57,.69,.47*s],[.6,.6,.27*s],.007,2.4),m.carb,s); add('chas',g3Rod([.57,.7,.55*s],[.42,.565,.56*s],.006,2.2),m.carb,s); });
  add('chas',g3Rod([1.72,.545,0],[1.7,.68,0],.004),m.dark); add('chas',g3Rod([1.72,.68,0],[1.77,.68,0],.003),m.dark); add('chas',g3Rod([1.0,.64,.0],[.97,.8,0],.0025),m.dark);
  // ---- motorkåpa: axlar som rinner ut i sidokaporna
  const cv=V.sp||0, sl=con==='slim'?.92:1, ch=.012*Math.sin(cv*1.7);
  [1,-1].forEach(s=>add('sp',g26Skin([
    {x:-.27,p:[[.27,.42],[.275,.58],[.215,.69],[.125,.765],[.098,.86],[.07,.935],[0,.96]]},
    {x:-.52,p:[[.33,.34],[.325,.53],[.245,.655],[.135,.75],[.1,.845],[.062,.918],[0,.94]]},
    {x:-.85,p:[[.36,.26],[.35,.46],[.255,.59],[.135,.69+ch],[.082,.785+ch],[.045,.856],[0,.873]]},
    {x:-1.2,p:[[.32,.21],[.31,.38],[.215,.51],[.108,.6+ch],[.056,.69+ch],[.027,.757],[0,.768]]},
    {x:-1.55,p:[[.235,.2],[.232,.32],[.16,.43],[.082,.51],[.04,.585],[.018,.64],[0,.65]]},
    {x:-1.9,p:[[.14,.23],[.142,.31],[.106,.39],[.06,.445],[.03,.495],[.014,.53],[0,.537]]},
    {x:-2.12,p:[[.085,.28],[.088,.32],[.07,.37],[.045,.405],[.024,.435],[.011,.452],[0,.456]]}].map(q=>({x:q.x,p:q.p.map(([z,y])=>[z*sl,y])})),s),m.body));
  // luftintag på ben, med mellanrum mot nackstödet
  const iw=F.int==='bred'?1.42:F.int==='smal'?.74:1, iu=F.int==='bred'?.86:F.int==='smal'?1.16:1, im=F.int==='bred'?3.2:F.int==='smal'?1.9:2.5; add('sp',g3Loft([{x:-.165,y:.862,w:.085*iw,u:.082*iu,l:.088,n:im},{x:-.2,y:.862,w:.098*iw,u:.095*iu,l:.1,n:im},{x:-.3,y:.86,w:.106*(1+(iw-1)*.7),u:.1*(1+(iu-1)*.6),l:.108,n:im},{x:-.44,y:.85,w:.1,u:.095,l:.12,n:2.4}],{seg:36,sub:5,capF:false,capB:false}),m.body);
  { const g=new THREE.CircleGeometry(1,30); g.scale(.083*iw,.082*iu,1); g.rotateY(Math.PI/2); add('sp',mv(g,-.185,.86,0),m.dark); add('sp',g3Rod([-.17,.775,0],[-.17,.94,0],.006,2),m.carb); [1,-1].forEach(s=>add('sp',g3Rod([-.24,.79,.06*s],[-.3,.66,.11*s],.013,2.4),m.body,s)); }
  if(F.int==='horn') [1,-1].forEach(s=>{ add('sp',g3Wing(k=>({x:-.27-.05*(k+1)*.5,y:.905+.035*(k+1)*.5,z:s*(.085+.085*(k+1)),c:.12*(1-.22*(k+1)),a:-.12,t:.1,k:.03}),12),m.rwf,s); add('sp',g3Plate([[-.3,.925],[-.33,.972],[-.42,.972],[-.42,.925]],.006,.252*s-(s<0?.006:0)),m.rwf,s); });
  // hajfena
  if(F.kap==='hog') add('sp',g3Plate([[-.5,.93],[-1.0,.952,-.75,.968],[-1.86,.925,-1.45,.945],[-1.98,.50,-1.9,.75],[-1.4,.60],[-.8,.8]],.006,-.003),m.body);
  else if(F.kap!=='lag') add('sp',g3Plate([[-.55,.915],[-1.2,.862,-.85,.918],[-1.80,.80,-1.5,.822],[-1.93,.50,-1.84,.7],[-1.4,.60],[-.8,.8]],.006,-.003),m.body);
  if(F.kap==='kanon') [1,-1].forEach(s=>{ add('sp',g3Loft([{x:-.62,y:.6,z:.2*s,w:.03,u:.02,l:.05,n:2.3},{x:-.85,y:.585,z:.215*s,w:.075,u:.065,l:.09,n:2.4},{x:-1.25,y:.52,z:.205*s,w:.085,u:.078,l:.1,n:2.4},{x:-1.62,y:.445,z:.165*s,w:.07,u:.066,l:.075,n:2.4},{x:-1.78,y:.415,z:.145*s,w:.058,u:.056,l:.056,n:2.3}],{seg:26,sub:6,capB:false}),m.body,s); const g=new THREE.CircleGeometry(.054,20); g.rotateY(-Math.PI/2); add('sp',mv(g,-1.765,.415,.145*s),m.dark,s); });
  // T-kamera
  add('sp',g3Rod([-.36,.94,0],[-.36,1.0,0],.02,1.8),m.carb); add('sp',g3Wing(s=>({x:-.28+.02*(1-s*s),y:1.012,z:s*.15,c:.13*(1-.35*s*s),a:0,t:.26,k:0}),18),o.slot?m.band:m.carb); [1,-1].forEach(s=>{ const g=new THREE.SphereGeometry(.014,12,10); add('sp',mv(g,-.33,1.032,.035*s),m.dark,s); });
  add('sp',g3Rod([-2.06,.4,0],[-2.34,.415,0],.045),m.hot2); { const g=new THREE.CircleGeometry(.036,20); g.rotateY(-Math.PI/2); add('sp',mv(g,-2.343,.415,0),m.dark); }
  // ---- sidokapor
  const cf=g26Pod[con]; [1,-1].forEach(s=>{ const q=.012*(cv%5), S0=[
    {x:.60,p:[[.27,.455],[.42,.45],[.6,.462],[.652,.505],[.615,.552],[.45,.568],[.26,.585]]},
    {x:.52,p:[[.27,.42],[.41,.425],[.61,.442],[.682,.505],[.638,.572],[.46,.592],[.26,.608]]},
    {x:.28,p:[[.26,.31],[.37,.35],[.59,.395],[.7,.49],[.655,.582],[.47,.612],[.26,.635]]},
    {x:-.1,p:[[.25,.21],[.34,.27],[.565,.335],[.702,.45],[.655,.56],[.47,.605],[.255,.645]]},
    {x:-.55,p:[[.24,.15],[.33,.19],[.53,.255],[.67,.375],[.62,.49],[.45,.55],[.24,.615]]},
    {x:-1.0,p:[[.2,.12],[.3,.14],[.45,.185],[.56,.28],[.51,.39],[.365,.46],[.19,.53]]},
    {x:-1.42,p:[[.12,.13],[.21,.135],[.32,.16],[.385,.215],[.35,.3],[.25,.36],[.12,.43]]},
    {x:-1.78,p:[[.06,.19],[.11,.19],[.175,.2],[.205,.235],[.185,.285],[.13,.325],[.06,.37]]}];
    const st=S0.map(({x,p})=>({x:con==='kort'?x*.9:x,p:cf(p,x).map(([z,y],i)=>[Math.max(.02,z-(i===1||i===2?q:0)),y])})).map(r=>LACK_SID[F.sid]?{x:r.x,p:LACK_SID[F.sid](r.p,r.x)}:r); if(F.sid==='gal') for(let i=0;i<7;i++){ const x=.12-i*.125, k=st.findIndex(r=>r.x<x), A=st[k-1],B=st[k],u=(A.x-x)/(A.x-B.x), L=j=>[0,1].map(c=>A.p[j][c]+(B.p[j][c]-A.p[j][c])*u), a=L(4), b=L(5), g=new THREE.BoxGeometry(.05,.012,Math.hypot(a[0]-b[0],a[1]-b[1])*.92); g.rotateZ(-.32); g.rotateX(s*Math.atan2(b[1]-a[1],a[0]-b[0])); add('sp',mv(g,x,(a[1]+b[1])/2+.017,s*(a[0]+b[0])/2),m.dark,s); } add('sp',g26Skin(st,s,{sx:9,sp:8}),m.body,s);
    // intagets mörka öppning
    { const f=st[0], c=f.p.reduce((a,b)=>[a[0]+b[0]/7,a[1]+b[1]/7],[0,0]), sh=new THREE.Shape(new THREE.SplineCurve([...f.p,f.p[0]].map(([z,y])=>new THREE.Vector2(c[0]+(z-c[0])*.95,c[1]+(y-c[1])*.86))).getPoints(48)), g=new THREE.ShapeGeometry(sh); g.rotateY(-Math.PI/2); if(s<0) g.scale(1,1,-1); add('sp',mv(g,f.x-.012,0,0),m.dark,s); }
    for(let i=0;i<4+cv%3;i++) add('sp',g3Plate([[-.62-i*.06,.0],[-.60-i*.06,.10],[-.613-i*.06,.10],[-.633-i*.06,.0]],.004,0).applyMatrix4(new THREE.Matrix4().makeRotationX(s*.95)).translate(0,.60-i*.012,.265*s),m.dark,s); });
  // ---- golv: platt, smalt och trappat, med skivorna framför
  const fv=V.floor||0, hw=.72+lw, half=[[.98,.0],[.96,.18],[.8,.4],[.6,.6],[.42,hw],[-.42,hw],[-.45,hw-.02],[-.7,hw-.015],[-.73,hw-.035],[-.98,hw-.03],[-1.01,hw-.05],[-1.24,hw-.06],[-1.32,.55],[-1.45,.5],[-1.5,0]];
  add('floor',g3Flat([...half,...half.slice(1,-1).reverse().map(p=>[p[0],-p[1]])],.045,.016,(x,z)=>Math.abs(z)>hw-.09&&x<.4?.018*((Math.abs(z)-hw+.09)/.09):0),m.golv); { const g=new THREE.BoxGeometry(2.4,.02,.28); add('floor',mv(g,-.25,.032,0),new THREE.MeshStandardMaterial({color:'#4a3526',roughness:.9})); }
  [1,-1].forEach(s=>{ const nb=3+fv%3;                                              // stående skiva med fotplatta och lameller
    add('floor',g3Plate([[1.03,.06],[1.05,.2],[.98,.37,1.05,.35],[.7,.4],[.6,.33,.6,.4],[.55,.06]],.008,.66*s,(x,y)=>s*(-.10*Math.pow(clamp((x-.55)/.5,0,1),1.6)+.03*(y-.06))),m.carb,s);
    add('floor',g3Flat([[1.12,.52*s],[1.04,.70*s],[.6,.8*s],[.5,.76*s],[.52,.66*s],[.95,.55*s]],.05,.01,(x,z)=>Math.max(0,Math.abs(z)-.7)*.55),m.carb,s);
    for(let i=0;i<nb;i++) add('floor',g3Wing(k=>({x:1.09-.0*k,y:.11+i*(.24/nb),z:s*(.5+k*.075),c:.16,a:-.18,t:.06,k:-.08}),6),m.carb,s);
    add('floor',g3Rod([.8,.38,.66*s],[.72,.5,.26*s],.006,2.4),m.carb,s);
    const nf=3+fv%4; for(let i=0;i<nf;i++){ const x=-.42-i*(.8/nf); add('floor',g3Plate([[x+.1,.058],[x+.06,.10],[x-.04,.095],[x-.05,.058]],.005,(hw-.05)*s,(X,Y)=>s*(Y-.05)*.6),m.carb,s); }
    add('floor',g3Rod([-1.3,.07,.53*s],[-1.28,.33,.17*s],.0035),m.met,s); });
  { const w=.5, n=12, pos=[], ix=[], uv=[]; for(let i=0;i<=n;i++){ const u=i/n,x=-1.42-u*.68,y=.045+.2*Math.pow(u,1.35); [-w,-w*.5,0,w*.5,w].forEach(z=>{ pos.push(x,y,z); uv.push(u,z); }); } for(let i=0;i<n;i++) for(let k=0;k<4;k++){ const a=i*5+k; ix.push(a,a+1,a+5,a+1,a+6,a+5); } const g=new THREE.BufferGeometry(); g.setAttribute('position',new THREE.Float32BufferAttribute(pos,3)); g.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2)); g.setIndex(ix); g.computeVertexNormals(); add('floor',g,m.golv); [-w,-w*.42,w*.42,w].forEach(z=>add('floor',g3Plate([[-1.45,.045],[-1.8,.11],[-2.1,.25],[-2.13,.15],[-2.06,.05]],.006,z),m.carb,Math.sign(z))); }
  // ---- framvinge: tre element, höga utåtböjda ändplattor med fotplatta
  const wv=V.fw||0, sp=.865+lw, fx=2.7, tw=(wv%4)*.03, un=a=>Math.exp(-a*a*26);
  const el=(e,mt)=>add('fw',g3Wing(k=>{ const a=Math.abs(k), out=sstep(.6,1,a), wave=.022*(F.fv==='rak'?0:F.fv==='mas'?2.5:1)*Math.sin(clamp((a-.15)/.85,0,1)*Math.PI*1.1)-(F.fv==='utat'?.03*sstep(.5,1,a)*e*.5:0), uc=F.fv==='utat'&&e?1-.42*sstep(.45,1,a):F.fv==='rak'?1.08:1; return [
      {x:fx-.02-a*.22,y:.082+.05*un(a)+wave*.6,z:k*sp,c:.21-.02*out,a:.1+tw*.4,t:.075,k:.05},
      {x:fx-.185-a*.23+.01*out,y:.118+.012*un(a)+wave+.004*out,z:k*sp,c:.15*uc*(a<.16?.55+a*2.8:1),a:.38+tw-.1*out,t:.075,k:.07},
      {x:fx-.31-a*.235+.02*out,y:.182+wave*1.25+.012*out,z:k*sp,c:.13*uc*(a<.16?.4+a*3.75:1),a:.62+tw-.18*out,t:.07,k:.07},
      {x:fx-.405-a*.235+.02*out,y:.252+wave*1.3+.01*out,z:k*sp,c:.085*(a<.2?.3+a*3.5:1),a:.86+tw-.2*out,t:.07,k:.06}][e]; },60),mt); el(0,m.fwm); el(1,m.fwf); el(2,m.fwf); if(F.fv==='fyra') el(3,m.fwf);
  [1,-1].forEach(s=>{ const ex=fx-.2;
    { const T=[[.045,.085],[0,.125],[-.08,.165],[-.18,.215],[-.29,.275],[-.38,.325],[-.44,.35]], kx=.1+(wv%3)*.025+(F.fv==='utat'?.11:F.fv==='rak'?-.07:0); [0,.007].forEach(o2=>add('fw',g26Skin(T.map(([dx,top],i)=>{ const f=Math.pow(i/6,1.6)*.05; return {x:ex+dx,p:[0,.2,.45,.7,1].map(k=>[sp-.004+o2+f+kx*Math.pow(k*(top-.055)/.3,1.7),.055+k*(top-.055)])}; }),s,{sx:5,sp:5}),m.fwe,s)); }
    add('fw',g3Flat([[ex+.06,(sp-.06)*s],[ex+.02,(sp+.015)*s],[ex-.42,(sp+.075)*s],[ex-.46,(sp+.06)*s],[ex-.44,(sp-.08)*s]],.05,.008,(x,z)=>.05*Math.pow(clamp((Math.abs(z)-sp)/.08,0,1),2)),m.carb,s);
    add('fw',g3Wing(k=>({x:ex-.12-.05*Math.abs(k),y:.17+.03*k*s,z:s*(sp+.055)+k*.05,c:.17,a:.42,t:.05,k:.08}),10),m.carb,s);
    add('fw',g3Plate([[2.63,.19],[2.5,.24],[2.44,.12],[2.62,.11]],.012,.055*s-(s<0?.012:0)),m.carb,s); add('fw',g3Rod([2.42,.19,.52*s],[2.33,.23,.52*s],.006,2),m.met,s); });
  // ---- bakvinge: tre element på två svanhalsar, ingen nedre vinge
  const rv=V.rw||0, rx=-2.0, ra=.1+(rv%4)*.035, rs=.53+lw, dk=F.bv==='rak'?0:F.bv==='sked'?3.1:1, dip=k=>.03*(1-k*k)*(1+(rv%3)*.3)*dk-(F.bv==='bage'?.05*Math.pow(Math.abs(k),3)-.012:0);
  add('rw',g3Wing(k=>({x:rx+.02,y:.79-dip(k),z:k*rs,c:.24,a:ra,t:.085,k:.07}),34),m.rwm); add('rw',g3Wing(k=>({x:rx-.2,y:.835-dip(k)*.6,z:k*rs,c:.13,a:ra+.36,t:.08,k:.07}),34),m.rwf); add('rw',g3Wing(k=>({x:rx-.305,y:.9-dip(k)*.3,z:k*rs,c:.085,a:ra+.68,t:.08,k:.06}),34),m.rwf);
  [1,-1].forEach(s=>{ add('rw',g3Plate(F.bv==='bage'?[[rx+.13,.78],[rx+.02,.985,rx+.13,.96],[rx-.3,1.03,rx-.12,1.02],[rx-.43,.9,rx-.42,1.02],[rx-.3,.66,rx-.42,.76],[rx-.12,.6],[rx+.06,.69,rx+.0,.62]]:F.bv==='rak'?[[rx+.13,.7],[rx+.13,.955],[rx-.41,.955],[rx-.41,.6],[rx+.02,.6]]:[[rx+.1,.74],[rx+.08,.9,rx+.12,.86],[rx-.1,.955,rx+.03,.95],[rx-.4,.965],[rx-.41,.72],[rx-.33,.6,rx-.4,.65],[rx-.12,.6],[rx+.04,.67,rx-.02,.62]],.009,rs*s-(s<0?.009:0),(x,y)=>s*(y-.9)*.12),m.rwe,s);
    add('rw',g3Plate([[rx-.12,.61],[rx-.32,.61],[rx-.26,.3,rx-.32,.45],[rx-.16,.2],[rx-.08,.2],[rx-.13,.4,rx-.16,.3]],.007,(rs-.05)*s-(s<0?.007:0),(x,y)=>-s*Math.pow(clamp((.61-y)/.41,0,1),1.4)*.05),m.carb,s); { const g=new THREE.BoxGeometry(.012,.14,.012); add('rw',mv(g,rx-.41,.84,rs*s),m.red,s); }
    { const h=dip(0)-.03; add('rw',g3Tube([[rx+.0,.42,.05*s],[rx+.13,.6,.055*s],[rx+.11,.78-h*.7,.06*s],[rx+.0,.845-h,.06*s],[rx-.06,.80-h,.06*s]],.012,30),m.carb,s); } });
  { const g=new THREE.BoxGeometry(.03,.07,.09); add('rw',mv(g,-2.36,.33,0),m.red); add('rw',g3Loft([{x:-1.95,y:.33,w:.09,u:.07,l:.07,n:3},{x:-2.35,y:.33,w:.05,u:.045,l:.045,n:3}]),m.carb); add('rw',g3Loft([{x:rx-.16,y:.925,w:.02,u:.02,l:.03,n:2.2},{x:rx-.3,y:.95,w:.028,u:.024,l:.03,n:2.2},{x:rx-.38,y:.95,w:.018,u:.016,l:.02,n:2.2}],{seg:18}),m.carb); }
  // ---- hjul: smalare däck, släta navkapslar
  const rimT=g3Rim(o), wheel=(x,z,wd,R)=>{ const s=Math.sign(z), g=new THREE.Group(), h=wd/2; g.position.set(x,R,z); g.userData={side:s,x0:x,z0:z};
    const pr=[[.232,-h*.86],[.245,-h*.96],[.275,-h],[.31,-h*.985],[.333,-h*.93],[R-.006,-h*.84],[R,-h*.72],[R,h*.72],[R-.006,h*.84],[.333,h*.93],[.31,h*.985],[.275,h],[.245,h*.96],[.232,h*.86]], L=new THREE.LatheGeometry(pr.map(p=>new THREE.Vector2(p[0],p[1])),g26n(72,20)); L.rotateX(Math.PI/2);
    const mk=(ge,ma)=>{ const q=new THREE.Mesh(ge,ma); q.castShadow=true; q.userData={k:'wheel'}; q._mat=ma; g.add(q); return q; }; mk(L,m.rub);
    [.35,.35+Math.PI].forEach(a=>{ const T=new THREE.RingGeometry(.292,.31,g26n(40,10),1,a,1.75); if(s<0) T.rotateY(Math.PI); T.translate(0,0,s*(h*.993+.0015)); mk(T,m.band); });
    const d=new THREE.CylinderGeometry(.234,.234,wd*.86,g26n(56,16),1,true); d.rotateX(Math.PI/2); mk(d,m.rim); const pf=[[.001,.62],[.05,.62],[.075,.6],[.11,.66],[.2,.72],[.222,.7],[.233,.8]].map(([r,k])=>new THREE.Vector2(r,k*h)), f=new THREE.LatheGeometry(pf,g26n(64,20)); f.rotateX(Math.PI/2); if(s<0) f.rotateY(Math.PI);
    { const p=f.attributes.position,u=f.attributes.uv; for(let i=0;i<p.count;i++) u.setXY(i,.5+p.getX(i)/.468,.5+p.getY(i)/.468); } mk(f,m.cap); const nt=new THREE.CylinderGeometry(.018,.03,.05,18); nt.rotateX(s*Math.PI/2); nt.translate(0,0,s*h*.7); mk(nt,m.met); const ib=new THREE.CircleGeometry(.232,g26n(40,16)); if(s>0) ib.rotateY(Math.PI); ib.translate(0,0,-s*h*.5); mk(ib,m.dark); part('wheel').add(g); };
  m.cap=new THREE.MeshPhysicalMaterial({map:rimT,roughness:.38,metalness:.25,clearcoat:.8,clearcoatRoughness:.12,envMap:G3.env,envMapIntensity:.9,side:THREE.DoubleSide});
  [[FX,.81+lw,.28,.352],[FX,-.81-lw,.28,.352],[RX,.765+lw,.37,.355],[RX,-.765-lw,.37,.355]].forEach(a=>wheel(...a));
  // ---- bromsar med kanaler
  [[FX,.62],[FX,-.62],[RX,.56],[RX,-.56]].forEach(([x,z],i)=>{ const s=Math.sign(z), g=new THREE.CylinderGeometry(.165,.165,.034,44); g.rotateX(Math.PI/2); add('brk',mv(g,x,.353,z),m.disc,s,'disc'); const c=new THREE.CylinderGeometry(.215,.2,.12,40,1,true); c.rotateX(Math.PI/2); add('brk',mv(c,x,.353,z-s*.03),m.carb,s); const b=new THREE.BoxGeometry(.1,.13,.07); add('brk',mv(b,x-.12,.4,z),m.c2,s);
    add('brk',g3Plate(i<2?[[x+.23,.24],[x+.25,.42],[x+.08,.56,x+.2,.55],[x-.2,.53],[x-.24,.3],[x-.1,.18]]:[[x+.26,.26],[x+.24,.46],[x+.06,.5],[x+.05,.24]],.02,z-s*.1-(s<0?.02:0)),m.carb,s); });
  // ---- fjädring
  [1,-1].forEach(s=>{ const A=(a,b,q=.0105,f=2.7)=>add('susp',g3Rod(a,b,q,f),m.carb,s), W=.63*s; A([FX+.24,.49,.14*s],[FX+.02,.5,W]); A([FX-.26,.52,.16*s],[FX-.02,.5,W]); A([FX+.2,.31,.12*s],[FX+.02,.2,W]); A([FX-.3,.3,.15*s],[FX-.02,.2,W]); A([FX-.03,.54,.15*s],[FX,.23,.6*s],.011,1.8); A([FX+.12,.4,.13*s],[FX+.12,.36,W],.009,1.8);
    A([RX+.36,.42,.17*s],[RX+.02,.5,.58*s]); A([RX-.16,.42,.09*s],[RX-.02,.5,.58*s]); A([RX+.38,.22,.18*s],[RX+.02,.2,.58*s]); A([RX-.18,.24,.09*s],[RX-.02,.2,.58*s]); A([RX+.1,.44,.12*s],[RX,.24,.54*s],.011,1.8); A([RX,.34,.1*s],[RX,.355,.58*s],.02,1); });
  { const g=new THREE.CylinderGeometry(.028,.028,.22,14); g.rotateX(Math.PI/2); add('susp',mv(g,FX-.05,.46,0),m.c2); }
  // ---- innandömet (röntgen och explosion)
  { const B=(k,x,y,z,a,b,c,ma,s=0)=>add(k,mv(new THREE.BoxGeometry(a,b,c),x,y,z),ma,s,'inre'); B('pu',-.88,.33,0,.5,.2,.3,m.pu); [1,-1].forEach(s=>{ for(let i=0;i<3;i++){ const g=new THREE.CylinderGeometry(.055,.055,.17,18); g.rotateX(s*.78); add('pu',mv(g,-.74-i*.15,.47,.11*s),m.pu,0,'inre'); } add('pu',g3Tube([[-.7,.42,.2*s],[-.95,.38,.24*s],[-1.2,.42,.15*s],[-1.32,.46,.05*s]],.022,24),m.hot,0,'inre'); }); { const g=new THREE.CylinderGeometry(.08,.08,.13,26); g.rotateZ(Math.PI/2); add('pu',mv(g,-1.3,.47,0),m.hot,0,'inre'); }
    B('pu',-1.5,.32,0,.5,.17,.15,m.met); B('ers',-.38,.2,0,.46,.13,.42,m.bat); for(let i=0;i<5;i++) B('ers',-.54+i*.08,.272,0,.05,.012,.36,m.bat); { const g=new THREE.CylinderGeometry(.06,.06,.26,18); g.rotateZ(Math.PI/2); add('ers',mv(g,-.88,.22,.2),m.bat,0,'inre'); }
    [1,-1].forEach(s=>{ const z=(con==='slim'?.38:.46)*s; const g=new THREE.BoxGeometry(.05,.26,.24); g.rotateZ(-.85); add('rel',mv(g,.12,.45,z),m.rad,s,'inre'); add('rel',mv(new THREE.BoxGeometry(.16,.07,.13),-.32,.42,z*.93),m.met,s,'inre'); add('rel',g3Tube([[.02,.42,z*.9],[-.3,.38,z*.7],[-.62,.38,.18*s]],.016,20),m.c2,s,'inre'); }); }
  car._P=P; car._m=m; return car;
};
g3Rim=function(o){ const L=L26[o.id]||L26.eget, c=lackFalg(o,L), vit=L.vit; return g3Tex(512,512,(x,w)=>{ x.fillStyle=vit?'#e9ebef':'#141518'; x.fillRect(0,0,w,w); x.translate(w/2,w/2); const ring=(r,b,s)=>{ x.strokeStyle=s; x.lineWidth=b; x.beginPath(); x.arc(0,0,r,0,7); x.stroke(); }; ring(238,16,vit?'#b9bdc6':'#1f2126'); ring(214,2.5,vit?'#c5c9d1':'#2a2c33'); ring(70,26,c); ring(52,3,'#000'); x.fillStyle='#0c0d10'; x.beginPath(); x.arc(0,0,50,0,7); x.fill(); x.fillStyle=vit?'#9da2ad':'#050506'; for(let i=0;i<9;i++){ const a=i/9*Math.PI*2; x.beginPath(); x.arc(Math.cos(a)*168,Math.sin(a)*168,6,0,7); x.fill(); } }); };
g3Spec=(function(orig){ return function(){ const o=orig(); if(typeof OWN!=='undefined'&&OWN&&!S) return {...o,id:'eget',short:OWN.short,slot:0}; const t=G3.team&&S.teams[G3.team]?T(G3.team):myTeam(); const d=D(t.drivers[G3.slot||0]); return {...o,id:t.id,short:t.short,slot:G3.slot||0,forare:d?d.name.split(' ').slice(1).join(' ')||d.name:''}; }; })(g3Spec);
g3Update=(function(orig){ return function(){ G26.ready.then(()=>orig()); }; })(g3Update);
g3Rebuild=(function(orig){ return function(){ orig(); if(G3.rim1) G3.rim1.color.lerp(new THREE.Color('#ffffff'),.7); }; })(g3Rebuild);

