// ================= F1 27 Manager – filmintro v3 =================
// Själva filmen (intro/intro.mp4) är gjord i Blender och Remotion. Här spelas den upp, och i stallavsnittet
// läggs dina egna förarbilder ovanpå i takt med klippen, så att de alltid visar vem som kör var just nu.
// Esc / mellanslag / "Hoppa över" avbryter. Menyn → "Visa introt" visar den igen.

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
  const FPS=30, FILM='intro/intro.mp4', POSTER='intro/omslag.jpg';
  const TEAM_AT=672, TEAM_LEN=28, SLUT=1168;            // bildrutor i filmen: första stallet, längd per stall, slut
  const ORDNING=['audi','cadillac','racingbulls','haas','astonmartin','alpine','williams','redbull','ferrari','mclaren','mercedes'];   // samma ordning som i filmen
  let vid=null, raf=0, ended=true, cur=-1;

  const face = (d,cls) => (typeof FACE!=='undefined' && FACE[d.id]) ? (bodyDonor(d)?swapHTML(d,cls,''):`<img class="${cls}" src="${FACE[d.id]}" alt="">`) : `<div class="${cls} hel">${_helmetSVG({...d,team:null},270)}</div>`;
  const forare = id => { const t=(S&&S.teams&&S.teams[id])||TEAMS.find(x=>x.id===id); return t?t.drivers.map(x=>(S&&S.drivers&&S.drivers[x])||DRIVERS.find(y=>y.id===x)).filter(Boolean).slice(0,2):[]; };
  function drivers(k){
    const box=document.getElementById('iv-drv'); if(!box) return; if(k<0||k>=ORDNING.length){ box.innerHTML=''; return; }
    const id=ORDNING[k], t=(S&&S.teams&&S.teams[id])||TEAMS.find(x=>x.id===id); if(!t) return;
    box.innerHTML=forare(id).map((d,i)=>{ const n=d.name.split(' '), e=n.pop(); return `<div class="iv-d ${i?'r':'l'}" style="--tc:${t.color}">${face(d,'iv-f')}<div class="iv-n"><em>${d.num}</em><span>${n.join(' ')}</span><b>${e}</b></div></div>`; }).join('');
  }
  function fit(){ const st=document.getElementById('iv-st'); if(!st) return; const k=Math.min(innerWidth/1920,innerHeight/1080); st.style.transform=`translate(-50%,-50%) scale(${k})`; }
  function loop(){
    if(ended||!vid) return; const f=vid.currentTime*FPS, k=f>=TEAM_AT&&f<TEAM_AT+TEAM_LEN*ORDNING.length?Math.floor((f-TEAM_AT)/TEAM_LEN):-1;
    if(k!==cur){ cur=k; drivers(k); }
    const pb=document.querySelector('#intro .iv-bar i'); if(pb&&vid.duration) pb.style.width=(vid.currentTime/vid.duration*100)+'%';
    if(f>=SLUT) return finish(); raf=requestAnimationFrame(loop);
  }
  function finish(){
    if(ended) return; ended=true; cancelAnimationFrame(raf); document.removeEventListener('keydown',keyh); removeEventListener('resize',fit);
    const el=document.getElementById('intro'), v=vid; vid=null; if(el) el.classList.add('out');
    if(v){ const v0=v.volume, t0=performance.now(); (function dn(){ const u=(performance.now()-t0)/500; if(u<1){ v.volume=v0*(1-u); requestAnimationFrame(dn); } else { v.pause(); v.removeAttribute('src'); v.load(); } })(); }
    setTimeout(()=>el&&el.remove(),900);
  }
  function keyh(e){ if(['Escape',' ','Enter'].includes(e.key)){ e.preventDefault(); finish(); } }
  function run(){
    if(!ended) return; const el=document.getElementById('intro'); if(!el) return; ended=false; cur=-1;
    el.innerHTML=`<div class="iv-st" id="iv-st"><video id="iv-v" src="${FILM}" playsinline preload="auto"></video><div id="iv-drv"></div></div><div class="iv-bar"><i></i></div><button class="iv-skip" onclick="F1Intro.skip()">Hoppa över</button>`;
    vid=document.getElementById('iv-v'); vid.volume=.85; vid.onended=finish; vid.onerror=()=>{ console.warn('Introfilmen kunde inte spelas: '+FILM); finish(); };
    // förladda ansiktena så att inget blinkar i stallavsnittet
    ORDNING.forEach(id=>forare(id).forEach(d=>{ if(typeof FACE!=='undefined'&&FACE[d.id]) new Image().src=FACE[d.id]; }));
    fit(); addEventListener('resize',fit); document.addEventListener('keydown',keyh);
    const p=vid.play(); if(p&&p.catch) p.catch(()=>{ if(ended||!vid) return; vid.muted=true; vid.play().catch(finish); });   // spärrat ljud: spela tyst hellre än inte alls
    raf=requestAnimationFrame(loop);
  }
  function splash(){
    document.getElementById('intro')?.remove(); ended=true;
    const el=document.createElement('div'); el.id='intro';
    el.innerHTML=`<div class="iv-splash" onclick="F1Intro.start()"><div class="iv-pic" style="background-image:url(${POSTER})"></div><button class="iv-go">Starta</button><small>Filmen har ljud. Esc hoppar över.</small></div>`;
    document.body.appendChild(el);
  }
  window.F1Intro = { start:run, skip:finish, replay:()=>{ if(!ended) finish(); setTimeout(splash,ended?0:950); } };
  window.addEventListener('load',()=>{ if(!/nointro/.test(location.search)) splash(); });
})();
