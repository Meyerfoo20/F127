// ================= F1 27 Manager – filmintro v2 (≈23 s) =================
// Canvas-bakgrund + DOM-lager + syntetiserad musik i 128,6 BPM där varje klipp ligger på takten.
// Esc / mellanslag / "Hoppa över" avbryter. ☰-menyn → 4 visar introt igen.

// ---------- Ny, detaljerad F1-bil (nosen åt höger) – används i hela spelet ----------
let _carUid = 0;
carSVG = function(t, w=260, opts={}){
  const c=t.color, d=shade(c,-90), l=shade(c,60), acc=lum(c)>0.6?'#111':'#fff', u='cv'+(++_carUid);
  const spin = opts.spin ? 'class="wspin"' : '';
  const wheel=(cx,cy,r)=>`<g transform="translate(${cx} ${cy})"><circle r="${r}" fill="#0b0b0b"/><circle r="${r-3}" fill="none" stroke="#e10600" stroke-width="1.6" opacity=".9"/>
    <g ${spin}><circle r="${r*0.58}" fill="url(#rim${u})"/>${[0,60,120].map(a=>`<rect x="${-r*0.55}" y="-1.6" width="${r*1.1}" height="3.2" fill="#555" transform="rotate(${a})"/>`).join('')}<circle r="${r*0.16}" fill="#c9a400"/></g></g>`;
  return `<svg class="carsvg" width="${w}" height="${w*0.25}" viewBox="0 0 600 150"><defs>
   <linearGradient id="b${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${l}"/><stop offset=".45" stop-color="${c}"/><stop offset="1" stop-color="${d}"/></linearGradient>
   <linearGradient id="s${u}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${shade(c,-30)}"/><stop offset="1" stop-color="${shade(c,-120)}"/></linearGradient>
   <radialGradient id="rim${u}"><stop offset="0" stop-color="#3a3a3a"/><stop offset="1" stop-color="#151515"/></radialGradient></defs>
   <ellipse cx="310" cy="140" rx="285" ry="8" fill="rgba(0,0,0,.55)"/>
   <path d="M60 120 L540 122 L540 127 L60 126 Z" fill="#111"/>
   <path d="M40 30 L118 26 L118 38 L40 42 Z" fill="#141414"/><path d="M44 46 L112 43 L112 50 L44 53 Z" fill="${c}"/>
   <path d="M34 22 L50 22 L58 104 L42 108 Z" fill="url(#s${u})"/>
   <path d="M70 104 L72 72 L124 64 L200 54 L238 42 L262 36 L276 44 L300 60 L332 61 L364 67 L432 79 L500 93 L560 104 L586 110 L586 117 L522 119 L470 113 L180 114 L110 111 Z" fill="url(#b${u})" stroke="rgba(0,0,0,.6)" stroke-width="1.5"/>
   <path d="M186 100 Q228 74 330 75 L404 88 L384 106 L198 110 Z" fill="url(#s${u})" opacity=".9"/>
   <path d="M120 82 L470 92" stroke="${acc}" stroke-width="3" opacity=".85"/><path d="M200 62 L300 66" stroke="${l}" stroke-width="2" opacity=".6"/>
   <rect x="250" y="38" width="16" height="10" rx="3" fill="#0b0b0b"/>
   <circle cx="314" cy="54" r="11" fill="${acc}" stroke="#000" stroke-width="1.5"/><path d="M306 52 L322 50 L322 56 L306 57 Z" fill="#0b0b18"/>
   <path d="M282 60 Q312 30 350 60" fill="none" stroke="#151515" stroke-width="6" stroke-linecap="round"/>
   <text x="230" y="102" font-size="20" font-weight="900" font-style="italic" font-family="Titillium Web,sans-serif" fill="${acc}">${t.short}</text>
   <path d="M494 120 L598 117 L598 125 L490 128 Z" fill="#141414"/><path d="M500 113 L594 110 L594 115 L500 118 Z" fill="${c}"/><path d="M584 98 L597 98 L599 127 L587 127 Z" fill="url(#s${u})"/>
   ${wheel(122,108,35)}${wheel(506,111,31)}</svg>`;
};

(function(){
  const BEAT = 1400/3;                                   // 466.7 ms → 128,6 BPM
  const PRE = 3300, T_LIGHTS_OUT = PRE + 3200, T_TEAMS = T_LIGHTS_OUT + 4*BEAT, SCENE = 3*BEAT;
  let AC=null, master=null, timers=[], ended=true, raf=0, t0Audio=0, startMs=0;
  const VIS = { mode:'dark', color:'#e10600', t:0 };
  const at = (ms,fn) => timers.push(setTimeout(fn,ms));

  // ===================== MUSIK & LJUD =====================
  function audioInit(){
    try{
      AC=new (window.AudioContext||window.webkitAudioContext)();
      const comp=AC.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=4;
      master=AC.createGain(); master.gain.value=0.8; master.connect(comp).connect(AC.destination);
    }catch(e){ AC=null; }
  }
  const nbuf = (()=>{ let b=null; return ()=>{ if(b) return b; b=AC.createBuffer(1,AC.sampleRate*2,AC.sampleRate); const x=b.getChannelData(0); for(let i=0;i<x.length;i++) x[i]=Math.random()*2-1; return b; }; })();
  function env(g,t,a,peak,dcy){ g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(peak,t+a); g.gain.exponentialRampToValueAtTime(0.0001,t+a+dcy); }
  function kick(t,v=1){ const o=AC.createOscillator(), g=AC.createGain(); o.frequency.setValueAtTime(150,t); o.frequency.exponentialRampToValueAtTime(42,t+0.18); env(g,t,0.003,v,0.32); o.connect(g).connect(master); o.start(t); o.stop(t+0.4); }
  function noiseHit(t,{type='highpass',f=7000,q=0.7,v=0.2,d=0.05,a=0.002}={}){ const s=AC.createBufferSource(); s.buffer=nbuf(); const fl=AC.createBiquadFilter(); fl.type=type; fl.frequency.value=f; fl.Q.value=q; const g=AC.createGain(); env(g,t,a,v,d); s.connect(fl).connect(g).connect(master); s.start(t,Math.random()); s.stop(t+a+d+0.05); }
  const hat=(t,open)=>noiseHit(t,{f:8000,v:open?0.12:0.07,d:open?0.16:0.035});
  const clap=t=>{ [0,0.012,0.024].forEach(o=>noiseHit(t+o,{type:'bandpass',f:1500,q:0.9,v:0.35,d:0.09})); };
  function bass(t,f,d){ const o=AC.createOscillator(), o2=AC.createOscillator(), fl=AC.createBiquadFilter(), g=AC.createGain(); o.type='sawtooth'; o2.type='square'; o.frequency.value=f; o2.frequency.value=f/2;
    fl.type='lowpass'; fl.Q.value=6; fl.frequency.setValueAtTime(1600,t); fl.frequency.exponentialRampToValueAtTime(180,t+d); env(g,t,0.005,0.28,d); [o,o2].forEach(x=>{ x.connect(fl); x.start(t); x.stop(t+d+0.05); }); fl.connect(g).connect(master); }
  function pad(t,freqs,d,v=0.06){ freqs.forEach(f=>[-6,6].forEach(det=>{ const o=AC.createOscillator(), fl=AC.createBiquadFilter(), g=AC.createGain(); o.type='sawtooth'; o.frequency.value=f; o.detune.value=det; fl.type='lowpass'; fl.frequency.value=1800;
    g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(v,t+0.6); g.gain.setValueAtTime(v,t+d-1); g.gain.exponentialRampToValueAtTime(0.0001,t+d); o.connect(fl).connect(g).connect(master); o.start(t); o.stop(t+d+0.1); })); }
  function riser(t,d){ const s=AC.createBufferSource(); s.buffer=nbuf(); s.loop=true; const fl=AC.createBiquadFilter(); fl.type='bandpass'; fl.Q.value=3; fl.frequency.setValueAtTime(300,t); fl.frequency.exponentialRampToValueAtTime(9000,t+d); const g=AC.createGain(); g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.35,t+d); g.gain.linearRampToValueAtTime(0.0001,t+d+0.02); s.connect(fl).connect(g).connect(master); s.start(t); s.stop(t+d+0.05); }
  function impact(t,v=1){ kick(t,v); const o=AC.createOscillator(), g=AC.createGain(); o.frequency.setValueAtTime(90,t); o.frequency.exponentialRampToValueAtTime(28,t+1.2); env(g,t,0.005,0.7*v,1.3); o.connect(g).connect(master); o.start(t); o.stop(t+1.5);
    noiseHit(t,{type:'lowpass',f:3000,v:0.45*v,d:1.4,a:0.004}); }
  function passby(t){ const o=AC.createOscillator(), o2=AC.createOscillator(), fl=AC.createBiquadFilter(), g=AC.createGain(), p=AC.createStereoPanner?AC.createStereoPanner():null; o.type='sawtooth'; o2.type='square';
    [[o,1],[o2,2.01]].forEach(([x,m])=>{ x.frequency.setValueAtTime(330*m,t); x.frequency.linearRampToValueAtTime(380*m,t+0.38); x.frequency.exponentialRampToValueAtTime(190*m,t+0.85); x.connect(fl); x.start(t); x.stop(t+0.95); });
    fl.type='lowpass'; fl.frequency.value=2400; g.gain.setValueAtTime(0.0001,t); g.gain.exponentialRampToValueAtTime(0.16,t+0.38); g.gain.exponentialRampToValueAtTime(0.0001,t+0.92);
    if(p){ p.pan.setValueAtTime(-0.9,t); p.pan.linearRampToValueAtTime(0.9,t+0.9); fl.connect(g).connect(p).connect(master); } else fl.connect(g).connect(master); }
  function beep(t){ const o=AC.createOscillator(), g=AC.createGain(); o.type='square'; o.frequency.value=440; env(g,t,0.004,0.16,0.22); o.connect(g).connect(master); o.start(t); o.stop(t+0.3); }

  function scheduleMusic(){
    if(!AC) return; const T=s=>t0Audio+s/1000, b=BEAT/1000;
    // startljus: pip + hjärtslag
    // vindtunneln: luftbrus, hjärtslag och en svepande ton
    riser(T(0),PRE/1000*0.95); [0,700,1400,2100].forEach((ms,i)=>kick(T(ms),0.35+i*0.1)); pad(T(0),[110,164.8],PRE/1000,0.03); impact(T(PRE-120),0.6);
    for(let i=0;i<5;i++){ beep(T(PRE+400+i*520)); kick(T(PRE+400+i*520),0.45); }
    riser(T(PRE+1500),(T_LIGHTS_OUT-PRE-1500)/1000);
    impact(T(T_LIGHTS_OUT),1.2);
    const A=55, notes=[A,A,A*1.189,A,A*0.891,A,A*1.498,A*1.335];   // A-moll-figur
    const endBeat=Math.round((T_TEAMS+11*SCENE-T_LIGHTS_OUT)/BEAT);
    for(let k=0;k<endBeat;k++){
      const t=T(T_LIGHTS_OUT)+k*b;
      const intro = k<4;                                  // titeln: bara kick + bas
      kick(t, k%3===0?1:0.85);
      if(!intro && k%2===1) clap(t);
      hat(t+b/2, k%4===3); if(!intro) hat(t+b/4);
      bass(t, notes[(k*2)%8], b*0.45); bass(t+b/2, notes[(k*2+1)%8], b*0.45);
    }
    pad(T(T_LIGHTS_OUT), [220,261.6,329.6], (T_TEAMS-T_LIGHTS_OUT)/1000+0.3, 0.035);
    for(let i=0;i<11;i++){ const ts=T(T_TEAMS+i*SCENE); impact(ts,0.55); passby(ts+0.12); }
    const tOut=T(T_TEAMS+11*SCENE); impact(tOut,1.1); pad(tOut,[220,277.2,329.6,440],3.4,0.05); riser(tOut+0.9,1.5); impact(tOut+2.4,1.3);
  }

  // ===================== CANVAS-BAKGRUND =====================
  const stars = Array.from({length:420},()=>({x:Math.random()*2-1,y:Math.random()*2-1,z:Math.random()}));
  const motes = Array.from({length:90},()=>({x:Math.random(),y:Math.random(),r:Math.random()*3+1,s:Math.random()*0.3+0.1}));
  function draw(){
    const cv=document.getElementById('icv'); if(!cv){ raf=0; return; }
    const dpr=Math.min(2,window.devicePixelRatio||1), W=innerWidth, H=innerHeight;
    if(cv.width!==W*dpr){ cv.width=W*dpr; cv.height=H*dpr; }
    const x=cv.getContext('2d'); x.setTransform(dpr,0,0,dpr,0,0);
    const now=performance.now(), t=(now-startMs)/1000, c=VIS.color;
    x.fillStyle='rgba(0,0,0,.35)'; x.fillRect(0,0,W,H);
    if(VIS.mode==='dark'){
      x.fillStyle='#000'; x.fillRect(0,0,W,H);
      const g=x.createRadialGradient(W/2,H*0.42,10,W/2,H*0.42,W*0.5); g.addColorStop(0,'rgba(120,0,0,.25)'); g.addColorStop(1,'transparent'); x.fillStyle=g; x.fillRect(0,0,W,H);
    }
    if(VIS.mode==='tunnel'){
      x.fillStyle='#030306'; x.fillRect(0,0,W,H);
      const cx=W/2, cy=H*0.56, cw=Math.min(W*0.62,980), ch=cw*0.16, tt=(now-VIS.t)/1000;
      const g=x.createRadialGradient(cx,cy,20,cx,cy,W*0.55); g.addColorStop(0,'rgba(40,60,90,.35)'); g.addColorStop(1,'transparent'); x.fillStyle=g; x.fillRect(0,0,W,H);
      x.lineCap='round';
      for(let k=0;k<46;k++){ const y0=H*0.18+k*(H*0.68/46), dy=y0-cy, side=Math.sign(dy)||1;
        x.beginPath(); for(let px=-20;px<=W+20;px+=14){ const nx=(px-cx)/(cw*0.55); const bump=Math.exp(-nx*nx*2.2)*ch*1.4/(1+Math.abs(dy)/(ch*1.6)); const wake=px>cx?Math.sin(px*0.02-tt*6+k)*Math.min(1,(px-cx)/cw)*6:0;
          const py=y0+side*bump+wake; px<0?x.moveTo(px,py):x.lineTo(px,py); }
        const a=0.08+0.35*Math.exp(-Math.abs(dy)/(ch*2.2)); x.strokeStyle=`rgba(190,225,255,${a})`; x.lineWidth=Math.abs(dy)<ch*1.2?1.6:1;
        x.setLineDash([28+k%3*10,18+k%5*6]); x.lineDashOffset=-(tt*(520+(k%7)*40)); x.stroke(); }
      x.setLineDash([]);
      // golvreflex + skanningslinje
      const sy=(tt*0.35%1)*H; const sg=x.createLinearGradient(0,sy-40,0,sy+40); sg.addColorStop(0,'transparent'); sg.addColorStop(.5,'rgba(120,200,255,.06)'); sg.addColorStop(1,'transparent'); x.fillStyle=sg; x.fillRect(0,sy-40,W,80);
    }
    if(VIS.mode==='warp'){
      const sp=0.012+Math.min(1,(now-VIS.t)/900)*0.035;
      x.lineCap='round';
      stars.forEach(s=>{ const pz=s.z; s.z-=sp; if(s.z<=0.02){ s.x=Math.random()*2-1; s.y=Math.random()*2-1; s.z=1; return; }
        const sx=W/2+s.x/s.z*W*0.5, sy=H/2+s.y/s.z*H*0.5, px=W/2+s.x/pz*W*0.5, py=H/2+s.y/pz*H*0.5;
        x.strokeStyle=`rgba(255,${120+Math.random()*100|0},${90},${Math.min(1,(1-s.z)*1.4)})`; x.lineWidth=(1-s.z)*3; x.beginPath(); x.moveTo(px,py); x.lineTo(sx,sy); x.stroke(); });
    }
    if(VIS.mode==='team'){
      // perspektivgolv i stallets färg
      const hz=H*0.62, sc=(now/1000*2.6)%1;
      x.fillStyle='rgba(0,0,0,.25)'; x.fillRect(0,hz,W,H-hz);
      x.strokeStyle=c; x.globalAlpha=0.5; x.lineWidth=1.5;
      for(let i=0;i<14;i++){ const p=Math.pow((i+sc)/14,2.2); const y=hz+(H-hz)*p; x.globalAlpha=0.08+p*0.5; x.beginPath(); x.moveTo(0,y); x.lineTo(W,y); x.stroke(); }
      for(let i=-14;i<=14;i++){ x.globalAlpha=0.25; x.beginPath(); x.moveTo(W/2+i*18,hz); x.lineTo(W/2+i*W*0.13,H); x.stroke(); }
      x.globalAlpha=1;
      const hg=x.createLinearGradient(0,hz-120,0,hz+20); hg.addColorStop(0,'transparent'); hg.addColorStop(1,c+'66'); x.fillStyle=hg; x.fillRect(0,hz-120,W,140);
      // fartstreck
      for(let i=0;i<26;i++){ const y=(i*97.13)%H, len=80+(i*37)%200, xx=((now*(1.2+(i%5)*0.35))+i*311)%(W+len*2)-len; x.strokeStyle=i%3?'rgba(255,255,255,.18)':c; x.lineWidth=i%4?1:2; x.beginPath(); x.moveTo(xx,y); x.lineTo(xx+len,y); x.stroke(); }
    }
    if(VIS.mode==='outro'){
      x.fillStyle='rgba(0,0,0,.2)'; x.fillRect(0,0,W,H);
      motes.forEach(m=>{ m.y-=m.s*0.004; if(m.y<0) m.y=1; const g=x.createRadialGradient(m.x*W,m.y*H,0,m.x*W,m.y*H,m.r*4); g.addColorStop(0,'rgba(255,200,80,.6)'); g.addColorStop(1,'transparent'); x.fillStyle=g; x.fillRect(m.x*W-m.r*4,m.y*H-m.r*4,m.r*8,m.r*8); });
    }
    // progress
    const pb=document.querySelector('#intro .ibar i'); if(pb && !ended) pb.style.width=Math.min(100,(now-startMs)/(T_TEAMS+11*SCENE+3800)*100)+'%';
    raf=requestAnimationFrame(draw);
  }

  // ===================== SCENER =====================
  const $s = () => document.querySelector('#intro .layer');
  const split = (txt,cls='',delay=0,step=28) => [...txt].map((ch,i)=>`<span class="${cls}" style="animation-delay:${delay+i*step}ms">${ch===' '?'&nbsp;':ch}</span>`).join('');
  const face = (d,cls) => (typeof FACE!=='undefined' && FACE[d.id]) ? (bodyDonor(d)?swapHTML(d,cls,''):`<img class="${cls}" src="${FACE[d.id]}" alt="">`) : `<div class="${cls} hel">${_helmetSVG({...d,team:null},300)}</div>`;
  const logo = t => (typeof LOGO!=='undefined' && LOGO[t.id]) ? `<img src="${LOGO[t.id]}" alt="">` : _teamBadge(t,170);
  // sämsta → bästa stall (efter bilbetyg), så att det bästa stallet avslutar
  const carRate = t => { const c=(S&&S.teams[t.id])?S.teams[t.id].car:t.car; return c.aero*0.4+c.power*0.35+c.mech*0.25; };
  const lineup = () => [...TEAMS].sort((a,b)=>carRate(a)-carRate(b)).map(t=>({t, rate:carRate(t), ds:((S&&S.teams[t.id])?S.teams[t.id].drivers:t.drivers).map(id=>(S&&S.drivers[id])||DRIVERS.find(x=>x.id===id)).filter(Boolean)}));
  function scene(html,cls){ const l=$s(); if(!l) return; l.className='layer '+cls; l.innerHTML=html; }
  function wipe(color){ const w=document.createElement('div'); w.className='iwipe'; w.style.setProperty('--wc',color); w.innerHTML='<i></i><i></i><i></i>'; document.getElementById('intro')?.appendChild(w); setTimeout(()=>w.remove(),700); }
  function shake(){ const i=document.getElementById('intro'); if(!i) return; i.classList.remove('kick'); void i.offsetWidth; i.classList.add('kick'); }

  function sTunnel(){
    VIS.mode='tunnel'; VIS.t=performance.now();
    const dark={color:'#15161c',short:'',name:''};
    scene(`<div class="tun-car">${carSVG(dark,Math.min(980,innerWidth*0.62))}</div>
      <div class="tun-cap"><small>${split('FIA FORMULA ONE WORLD CHAMPIONSHIP','tc1',250,26)}</small><b>${split('2027','tc2',1300,140)}</b></div>
      <div class="tun-hud"><span>AERO&nbsp;LOAD</span><i><u></u></i><span>V&nbsp;MAX&nbsp;<em>347</em>&nbsp;KM/H</span></div>`,'sc-tunnel');
  }
  function sLights(){
    VIS.mode='dark';
    scene(`<div class="lgantry">${[0,1,2,3,4].map(i=>`<div class="lp"><i></i><i></i><i class="l" id="il${i}"></i><i class="l" id="il${i}b"></i></div>`).join('')}</div>
      <div class="lrefl">${[0,1,2,3,4].map(i=>`<i id="ir${i}"></i>`).join('')}</div>
      <div class="lcap">${split('FORMULA 1 · SÄSONGEN 2027','lc',300,40)}</div>`,'sc-lights');
    for(let i=0;i<5;i++) at(400+i*520,()=>{ ['il'+i,'il'+i+'b','ir'+i].forEach(id=>document.getElementById(id)?.classList.add('on')); });
  }
  function sTitle(){
    VIS.mode='warp'; VIS.t=performance.now(); shake();
    scene(`<div class="ttl"><div class="tlogo"><span class="logo xl">F1</span></div>
      <h1 class="glitch" data-t="27 MANAGER">${split('27 MANAGER','tch',250,55)}</h1>
      <div class="ttag">${split('DIN TUR ATT ERÖVRA VÄRLDEN','tg',900,30)}</div></div><div class="flare"></div>`,'sc-title');
  }
  function sTeam(i,L){
    const {t,ds}=L[i]; VIS.mode='team'; VIS.color=t.color; shake();
    const ov=L[i].rate.toFixed(0);
    scene(`<div class="tglow" style="--tc:${t.color}"></div>
      <div class="tmarq" style="--tc:${t.color}"><div>${(t.name.toUpperCase()+' · ').repeat(6)}</div></div>
      <div class="tidx"><small>RANK</small>${String(L.length-i).padStart(2,'0')}${i===L.length-1?'<em>FAVORITEN</em>':''}</div>
      ${ds.map((d,k)=>`<div class="drv ${k?'r':'l'}" style="--tc:${t.color}"><div class="dnum">${d.num}</div>${face(d,'dimg')}
        <div class="dplate"><span>${split(d.name.split(' ').slice(0,-1).join(' ').toUpperCase(),'dp',380+k*90,22)}</span><b>${split(d.name.split(' ').slice(-1)[0].toUpperCase(),'dp2',440+k*90,30)}</b><i></i></div></div>`).join('')}
      <div class="tmid"><div class="tlg" style="--tc:${t.color}">${logo(t)}</div>
        <h2 class="tnm">${split(t.name.toUpperCase(),'tn',120,32)}</h2>
        <div class="tinfo"><span>${t.pu.toUpperCase()}</span><i></i><span>BILBETYG ${ov}</span></div></div>
      <div class="pcar"><div class="pcar-in">${carSVG(t,Math.min(1000,innerWidth*0.6),{spin:true})}</div></div>
      <div class="lsweep" style="--tc:${t.color}"></div><div class="scanl"></div>`,'sc-team cine');
  }
  function sOutro(L){
    VIS.mode='outro'; shake();
    const all=L.flatMap(x=>x.ds.map(d=>({d,t:x.t})));
    scene(`<div class="grid22">${all.map((x,i)=>`<div class="g22" style="--tc:${x.t.color};animation-delay:${80+i*40}ms">${face(x.d,'g22i')}<b>${code3(x.d)}</b></div>`).join('')}</div>
      <div class="fin"><div class="chrome"><span class="logo xl">F1</span><i class="shine"></i></div><h1>${split('27 MANAGER','fc',1700,45)}</h1><div class="fin-line"></div><p>${split('SÄSONGEN 2027 · LIGHTS OUT AND AWAY WE GO','fp',2300,24)}</p></div><div class="flare late"></div>`,'sc-outro');
  }

  // ===================== KÖR =====================
  function finish(){
    if(ended) return; ended=true; timers.forEach(clearTimeout); timers=[];
    const el=document.getElementById('intro'); document.removeEventListener('keydown',keyh);
    if(!el) return; el.classList.add('out');
    if(master&&AC){ try{ master.gain.setTargetAtTime(0.0001,AC.currentTime,0.25); }catch(e){} }
    setTimeout(()=>{ el.remove(); cancelAnimationFrame(raf); raf=0; try{ AC&&AC.close(); }catch(e){} AC=null; },900);
  }
  function keyh(e){ if(['Escape',' ','Enter'].includes(e.key)){ e.preventDefault(); finish(); } }
  function run(){
    if(!ended) return; ended=false;
    const el=document.getElementById('intro');
    el.innerHTML=`<canvas id="icv"></canvas><div class="layer"></div><div class="vign"></div><div class="grain"></div><div class="lbox t"></div><div class="lbox b"></div>
      <div class="ibar"><i></i></div><button class="iskip" onclick="F1Intro.skip()">Hoppa över ▸▸</button>`;
    audioInit(); if(AC){ t0Audio=AC.currentTime+0.08; scheduleMusic(); }
    startMs=performance.now()+80; if(!raf) raf=requestAnimationFrame(draw);
    const L=lineup();
    at(80,sTunnel);
    at(80+PRE-160,()=>wipe('#000'));
    at(80+PRE,sLights);
    at(80+T_LIGHTS_OUT,()=>{ document.querySelectorAll('#intro .on').forEach(e=>e.classList.remove('on')); flash(); sTitle(); });
    L.forEach((x,i)=>{ at(80+T_TEAMS+i*SCENE-160,()=>wipe(x.t.color)); at(80+T_TEAMS+i*SCENE,()=>sTeam(i,L)); });
    const tO=80+T_TEAMS+11*SCENE; at(tO-160,()=>wipe('#e10600')); at(tO,()=>sOutro(L));
    at(tO+3800,finish);
    document.addEventListener('keydown',keyh);
  }
  function flash(){ const f=document.createElement('div'); f.className='iflash'; document.getElementById('intro')?.appendChild(f); setTimeout(()=>f.remove(),700); }
  function splash(){
    document.getElementById('intro')?.remove();
    const el=document.createElement('div'); el.id='intro';
    el.innerHTML=`<div class="isplash" onclick="F1Intro.start()"><div class="spl-bg"></div><span class="logo xl">F1</span><h1>27 MANAGER</h1><div class="ipress">▶ Klicka för att starta</div><small>🔊 Slå på ljudet · Esc hoppar över</small></div>`;
    document.body.appendChild(el);
  }
  window.F1Intro = { start:run, skip:finish, replay:()=>{ ended=true; timers.forEach(clearTimeout); timers=[]; splash(); } };
  window.addEventListener('load',()=>{ if(!/nointro/.test(location.search)) splash(); });
})();
