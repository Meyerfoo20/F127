// ================= F1 27 Manager – professionella ikoner i stället för emojis =================
// Alla emojis i spelet (skärmar, loggar, nyheter, rutor) byts automatiskt mot linjeikoner.
const IC_P = {
  radio:'<path d="M4.9 19.1C1 15.2 1 8.8 4.9 4.9"/><path d="M7.8 16.2c-2.3-2.3-2.3-6.1 0-8.5"/><circle cx="12" cy="12" r="2"/><path d="M16.2 7.8c2.3 2.3 2.3 6.1 0 8.5"/><path d="M19.1 4.9C23 8.8 23 15.1 19.1 19"/>',
  scale:'<path d="m16 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="m2 16 3-8 3 8c-.87.65-1.92 1-3 1s-2.13-.35-3-1Z"/><path d="M7 21h10M12 3v18M3 7h2c2 0 5-1 7-2 2 1 5 2 7 2h2"/>',
  flag:'<path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z"/><path d="M4 22v-7"/>',
  chequer:'<path d="M4 22V3"/><path d="M4 3h16v11H4"/><path d="M4 8.5h16M9.3 3v11M14.6 3v11" stroke-width="1.4"/><rect x="4" y="3" width="5.3" height="5.5" fill="currentColor" stroke="none"/><rect x="14.6" y="3" width="5.4" height="5.5" fill="currentColor" stroke="none"/><rect x="9.3" y="8.5" width="5.3" height="5.5" fill="currentColor" stroke="none"/>',
  wrench:'<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94z"/>',
  cap:'<path d="M22 10v6M2 10l10-5 10 5-10 5z"/><path d="M6 12v5c3 3 9 3 12 0v-5"/>',
  alert:'<path d="m21.73 18-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3"/><path d="M12 9v4M12 17h.01"/>',
  flame:'<path d="M8.5 14.5A2.5 2.5 0 0 0 11 12c0-1.38-.5-2-1-3-1.07-2.14-.22-4.05 2-6 .5 2.5 2 4.9 4 6.5 2 1.6 3 3.5 3 5.5a7 7 0 1 1-14 0c0-1.15.43-2.29 1-3a2.5 2.5 0 0 0 2.5 2.5z"/>',
  trophy:'<path d="M6 9H4.5a2.5 2.5 0 0 1 0-5H6M18 9h1.5a2.5 2.5 0 0 0 0-5H18M4 22h16"/><path d="M10 14.66V17c0 .55-.47.98-.97 1.21C7.85 18.75 7 20.24 7 22M14 14.66V17c0 .55.47.98.97 1.21C16.15 18.75 17 20.24 17 22"/><path d="M18 2H6v7a6 6 0 0 0 12 0V2Z"/>',
  medal:'<path d="M7.21 15 2.66 7.14a2 2 0 0 1 .13-2.2L4.4 2.8A2 2 0 0 1 6 2h12a2 2 0 0 1 1.6.8l1.6 2.14a2 2 0 0 1 .14 2.2L16.79 15"/><path d="M11 12 5.12 2.2M13 12l5.88-9.8M8 7h8"/><circle cx="12" cy="17" r="5"/><path d="M12 18v-2h-.5"/>',
  pen:'<path d="M12 20h9"/><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4Z"/>',
  lights:'<rect x="6" y="2" width="12" height="20" rx="3"/><circle cx="12" cy="7" r="1.6"/><circle cx="12" cy="12" r="1.6"/><circle cx="12" cy="17" r="1.6"/>',
  shield:'<path d="M20 13c0 5-3.5 7.5-7.66 8.95a1 1 0 0 1-.67-.01C7.5 20.5 4 18 4 13V6a1 1 0 0 1 1-1c2 0 4.5-1.2 6.24-2.72a1.17 1.17 0 0 1 1.52 0C14.51 3.81 17 5 19 5a1 1 0 0 1 1 1z"/>',
  swap:'<path d="M3 12a9 9 0 0 1 9-9 9.75 9.75 0 0 1 6.74 2.74L21 8"/><path d="M21 3v5h-5M21 12a9 9 0 0 1-9 9 9.75 9.75 0 0 1-6.74-2.74L3 16"/><path d="M8 16H3v5"/>',
  timer:'<path d="M10 2h4M12 14l3-3"/><circle cx="12" cy="14" r="8"/>',
  skip:'<path d="M5 4l10 8-10 8z"/><path d="M19 5v14"/>',
  pause:'<rect x="6" y="4" width="4" height="16" rx="1"/><rect x="14" y="4" width="4" height="16" rx="1"/>',
  zap:'<path d="M4 14a1 1 0 0 1-.78-1.63l9.9-10.2a.5.5 0 0 1 .86.46l-1.92 6.02A1 1 0 0 0 13 10h7a1 1 0 0 1 .78 1.63l-9.9 10.2a.5.5 0 0 1-.86-.46l1.92-6.02A1 1 0 0 0 11 14z"/>',
  crash:'<path d="m12 2 2.2 5.3L20 6l-3.3 4.7L22 13l-5.6 1.3 1.6 5.7-5-3.2-4.3 4.2-.6-5.9L2 14l4.4-3.8L3.5 5l5.6 1.8z"/>',
  brain:'<path d="M12 5a3 3 0 1 0-5.997.125 4 4 0 0 0-2.526 5.77 4 4 0 0 0 .556 6.588A4 4 0 1 0 12 18Z"/><path d="M12 5a3 3 0 1 1 5.997.125 4 4 0 0 1 2.526 5.77 4 4 0 0 1-.556 6.588A4 4 0 1 1 12 18Z"/><path d="M12 5v13"/>',
  up:'<path d="M22 7 13.5 15.5 8.5 10.5 2 17"/><path d="M16 7h6v6"/>',
  down:'<path d="M22 17 13.5 8.5 8.5 13.5 2 7"/><path d="M16 17h6v-6"/>',
  euro:'<circle cx="12" cy="12" r="10"/><path d="M15 9.4a4 4 0 1 0 0 5.2M7 11h6M7 13h6"/>',
  exit:'<path d="M9 21H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h4"/><path d="m16 17 5-5-5-5M21 12H9"/>',
  upc:'<circle cx="12" cy="12" r="10"/><path d="m16 12-4-4-4 4M12 16V8"/>',
  factory:'<path d="M2 20a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2V8l-7 5V8l-7 5V4a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2Z"/><path d="M17 18h1M12 18h1M7 18h1"/>',
  car:'<path d="M2 15h3l2-4h7l3 4h5v2H2z"/><circle cx="7" cy="17.5" r="2"/><circle cx="17.5" cy="17.5" r="2"/><path d="M10 11V8h3"/>',
  sun:'<circle cx="12" cy="12" r="4"/><path d="M12 2v2M12 20v2M4.93 4.93l1.41 1.41M17.66 17.66l1.41 1.41M2 12h2M20 12h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41"/>',
  rain:'<path d="M4 14.9A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 2.5 8.2"/><path d="M16 14v6M8 14v6M12 16v6"/>',
  storm:'<path d="M6 16.3A7 7 0 1 1 15.7 8h1.8a4.5 4.5 0 0 1 .5 9"/><path d="m13 12-3 5h4l-3 5"/>',
  cloudsun:'<path d="M12 2v2M4.93 4.93l1.41 1.41M20 12h2M19.07 4.93l-1.41 1.41M15.95 12.65a4 4 0 0 0-5.93-4.52"/><path d="M13 22H7a5 5 0 1 1 4.9-6H13a3 3 0 0 1 0 6Z"/>',
  wind:'<path d="M17.7 7.7a2.5 2.5 0 1 1 1.8 4.3H2M9.6 4.6A2 2 0 1 1 11 8H2M12.6 19.4A2 2 0 1 0 14 16H2"/>',
  drop:'<path d="M12 22a7 7 0 0 0 7-7c0-2-1-3.9-3-5.5s-3.5-4-4-6.5c-.5 2.5-2 4.9-4 6.5C6 11.1 5 13 5 15a7 7 0 0 0 7 7z"/>',
  news:'<path d="M4 22h16a2 2 0 0 0 2-2V4a2 2 0 0 0-2-2H8a2 2 0 0 0-2 2v16a2 2 0 0 1-2 2Zm0 0a2 2 0 0 1-2-2v-9c0-1.1.9-2 2-2h2"/><path d="M18 14h-8M15 18h-5M10 6h8v4h-8z"/>',
  spark:'<path d="m12 3-1.9 5.8a2 2 0 0 1-1.3 1.3L3 12l5.8 1.9a2 2 0 0 1 1.3 1.3L12 21l1.9-5.8a2 2 0 0 1 1.3-1.3L21 12l-5.8-1.9a2 2 0 0 1-1.3-1.3Z"/>',
  star:'<path d="M12 2l3.09 6.26L22 9.27l-5 4.87 1.18 6.88L12 17.77l-6.18 3.25L7 14.14 2 9.27l6.91-1.01z"/>',
  mic:'<path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3Z"/><path d="M19 10v2a7 7 0 0 1-14 0v-2M12 19v3"/>',
  thermo:'<path d="M14 4v10.54a4 4 0 1 1-4 0V4a2 2 0 0 1 4 0Z"/>',
  save:'<path d="M15.2 3a2 2 0 0 1 1.4.6l3.8 3.8a2 2 0 0 1 .6 1.4V19a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2z"/><path d="M17 21v-7a1 1 0 0 0-1-1H8a1 1 0 0 0-1 1v7M7 3v4a1 1 0 0 0 1 1h7"/>',
  folder:'<path d="m6 14 1.5-2.9A2 2 0 0 1 9.24 10H20a2 2 0 0 1 1.94 2.5l-1.54 6a2 2 0 0 1-1.95 1.5H4a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2h3.9a2 2 0 0 1 1.69.9l.81 1.2a2 2 0 0 0 1.67.9H18a2 2 0 0 1 2 2v2"/>',
  play:'<path d="M6 3l14 9-14 9z"/>',
  trash:'<path d="M3 6h18M19 6v14c0 1-1 2-2 2H7c-1 0-2-1-2-2V6M8 6V4c0-1 1-2 2-2h4c1 0 2 1 2 2v2"/>',
  userplus:'<path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M19 8v6M22 11h-6"/>',
  brief:'<rect width="20" height="14" x="2" y="7" rx="2"/><path d="M16 21V5a2 2 0 0 0-2-2h-4a2 2 0 0 0-2 2v16"/>',
  sound:'<path d="M11 5 6 9H2v6h4l5 4z"/><path d="M15.54 8.46a5 5 0 0 1 0 7.07M19.07 4.93a10 10 0 0 1 0 14.14"/>',
  xcirc:'<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6M9 9l6 6"/>',
  swords:'<path d="M14.5 17.5 3 6V3h3l11.5 11.5M13 19l6-6M16 16l4 4M19 21l2-2M14.5 6.5 18 3h3v3l-3.5 3.5M5 14l4 4M7 17l-3 3M3 19l2 2"/>',
  sprout:'<path d="M7 20h10M10 20c5.5-2.5.8-6.4 3-10"/><path d="M9.5 9.4c1.1.8 1.8 2.2 2.3 3.7-2 .4-3.5.4-4.8-.3-1.2-.6-2.3-1.9-3-4.2 2.8-.5 4.4 0 5.5.8zM14.1 6a7 7 0 0 0-1.1 4c1.9-.1 3.3-.6 4.3-1.4 1-1 1.6-2.3 1.7-4.6-2.7.1-4 1-4.9 2z"/>',
  pin:'<path d="M20 10c0 4.99-5.54 10.19-7.4 11.8a1 1 0 0 1-1.2 0C9.54 20.19 4 14.99 4 10a8 8 0 0 1 16 0"/><circle cx="12" cy="10" r="3"/>',
  stop:'<path d="M7.86 2h8.28L22 7.86v8.28L16.14 22H7.86L2 16.14V7.86z"/><path d="M12 8v4M12 16h.01"/>',
  target:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="6"/><circle cx="12" cy="12" r="2"/>',
  dice:'<rect width="18" height="18" x="3" y="3" rx="2"/><path d="M8 8h.01M16 8h.01M12 12h.01M8 16h.01M16 16h.01"/>',
  ruler:'<path d="M21.3 15.3a2.4 2.4 0 0 1 0 3.4l-2.6 2.6a2.4 2.4 0 0 1-3.4 0L2.7 8.7a2.41 2.41 0 0 1 0-3.4l2.6-2.6a2.41 2.41 0 0 1 3.4 0Z"/><path d="m14.5 12.5 2-2M11.5 9.5l2-2M8.5 6.5l2-2M17.5 15.5l2-2"/>',
  monitor:'<rect width="20" height="14" x="2" y="3" rx="2"/><path d="M8 21h8M12 17v4"/>',
  gamepad:'<path d="M6 12h4M8 10v4M15 13h.01M18 11h.01"/><rect width="20" height="12" x="2" y="6" rx="2"/>',
  cog:'<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-4 0v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06A1.65 1.65 0 0 0 4.6 15a1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1 0-4h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06A1.65 1.65 0 0 0 9 4.6a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 4 0v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06A1.65 1.65 0 0 0 19.4 9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 0 4h-.09a1.65 1.65 0 0 0-1.51 1z"/>',
  tyre:'<circle cx="12" cy="12" r="10"/><circle cx="12" cy="12" r="4"/><path d="M12 2v6M12 16v6M2 12h6M16 12h6"/>',
  bulb:'<path d="M15 14c.2-1 .7-1.7 1.5-2.5 1-.9 1.5-2.2 1.5-3.5A6 6 0 0 0 6 8c0 1 .2 2.2 1.5 3.5.7.7 1.3 1.5 1.5 2.5M9 18h6M10 22h4"/>',
  user:'<circle cx="12" cy="8" r="5"/><path d="M20 21a8 8 0 0 0-16 0"/>',
  menu:'<path d="M4 6h16M4 12h16M4 18h16"/>',
  check:'<path d="M20 6 9 17l-5-5"/>',
  dot:'<circle cx="12" cy="12" r="5" fill="currentColor"/>',
  square:'<rect x="5" y="5" width="14" height="14" rx="2" fill="currentColor"/>',
  satellite:'<path d="M13 7 9 3 5 7l4 4M17 11l4 4-4 4-4-4M8 12l4 4 6-6-4-4Z"/><path d="m16 8 3-3M9 21a6 6 0 0 0-6-6"/>'
};
// emoji → [ikon, färg]
const EMO = {
 '🗂':['folder'],'🎚':['cog'], '📻':['radio'],'⚖':['scale'],'🏁':['chequer'],'🔧':['wrench'],'🔩':['cog'],'🎓':['cap','#8ab4ff'],'⚠':['alert','#ffb020'],'🚨':['alert','#ff5a4f'],
 '🔥':['flame','#ff7a2f'],'🏆':['trophy','#ffc83d'],'🥇':['medal','#ffc83d'],'✍':['pen'],'🚦':['lights','#ff5a4f'],'🦺':['shield','#ff9d2e'],'🛡':['shield'],
 '🔄':['swap'],'🔁':['swap'],'⏱':['timer'],'⏭':['skip'],'⏸':['pause'],'💥':['crash','#ff5a4f'],'⚡':['zap','#ffc83d'],'🧠':['brain','#d4a6ff'],
 '🚀':['up','#5cf096'],'📈':['up','#5cf096'],'📉':['down','#ff6b61'],'💶':['euro','#5cf096'],'💰':['euro','#ffc83d'],'👋':['exit'],'⬆':['upc','#5cf096'],
 '🏗':['factory'],'🏭':['factory'],'🏎':['car'],'☀':['sun','#ffc83d'],'🌧':['rain','#6fb3ff'],'🌦':['rain','#6fb3ff'],'⛈':['storm','#9aa8ff'],'💧':['drop','#6fb3ff'],'💦':['drop','#6fb3ff'],
 '🌤':['cloudsun','#ffd36e'],'⛅':['cloudsun','#ffd36e'],'🌬':['wind'],'🌀':['wind'],'📰':['news'],'🎉':['spark','#ffc83d'],'🍾':['spark','#ffc83d'],'⭐':['star','#ffc83d'],
 '🎙':['mic'],'🤒':['thermo','#ff8a80'],'🤕':['alert','#ff5a4f'],'💾':['save'],'📂':['folder'],'🎬':['play'],'🗑':['trash','#ff8a80'],'🤝':['userplus'],'🧑':['user'],'💼':['brief'],
 '🔊':['sound'],'❌':['xcirc','#ff6b61'],'⚔':['swords'],'🌱':['sprout','#5cf096'],'📍':['pin'],'🖐':['stop','#ffb020'],'🛰':['satellite'],'🎲':['dice'],'📐':['ruler'],
 '💻':['monitor'],'🎮':['gamepad'],'⚙':['cog'],'🎯':['target'],'🛞':['tyre'],'💡':['bulb','#ffd36e'],'🏳':['flag','#fff'],'🚩':['flag','#ff5a4f'],
 '🟨':['square','#ffd400'],'🟩':['square','#36c24a'],'🟣':['dot','#b14cff'],'🟡':['dot','#ffd400'],'☰':['menu']
};
function icon(name,color,cls){ const p=IC_P[name]||IC_P.dot; return `<svg class="ico ${cls||''}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"${color?` style="color:${color}"`:''} aria-hidden="true">${p}</svg>`; }
const EMO_RE = /(\u{1F9D1}‍\u{1F4BC})|([\u{1F000}-\u{1FAFF}☀-➿⬆⏩-⏺⏱⭐](?:️)?)/gu;
const KEEP = new Set(['✔','✓','✕','✖','★','☆','➜','▲','▼','▶','◀','↑','↓','→','←','➤','✦']);
function emoToHTML(t){ return t.replace(EMO_RE,(m)=>{ const base=m.replace(/️/g,''); if(KEEP.has(base)) return m; if(m.startsWith('\u{1F9D1}‍')) return icon('brief');
  const e=EMO[base]; return e?icon(e[0],e[1]):''; }); }
function stripEmo(t){ return t.replace(EMO_RE,m=>KEEP.has(m.replace(/️/g,''))?m:'').replace(/\s{2,}/g,' ').trim(); }
// byt emojis i DOM: textnoder → ikoner, attribut (title/placeholder) → utan emoji
function hasRealEmo(t){ const m=t.match(EMO_RE); return !!m && m.some(x=>!KEEP.has(x.replace(/\uFE0F/g,''))); }
function iconify(root){
  if(!root) return; const tw=document.createTreeWalker(root,NodeFilter.SHOW_TEXT,{acceptNode:n=>{ const p=n.parentNode; if(!p||/^(SCRIPT|STYLE|TEXTAREA|OPTION)$/.test(p.nodeName)||p.closest&&p.closest('svg,canvas')) return NodeFilter.FILTER_REJECT; return hasRealEmo(n.nodeValue)?NodeFilter.FILTER_ACCEPT:NodeFilter.FILTER_REJECT; }});
  const list=[]; while(tw.nextNode()) list.push(tw.currentNode);
  list.forEach(n=>{ const html=emoToHTML(n.nodeValue.replace(/&/g,'&amp;').replace(/</g,'&lt;')); const s=document.createElement('span'); s.className='icw'; s.innerHTML=html; n.parentNode.replaceChild(s,n); });
  (root.querySelectorAll?root.querySelectorAll('[title],[placeholder]'):[]).forEach(el=>{ ['title','placeholder'].forEach(a=>{ const v=el.getAttribute(a); if(v && hasRealEmo(v)) el.setAttribute(a,stripEmo(v)); }); });
}
let _icoQ=null;
const _icoNy=new Set(), _icoObs=new MutationObserver(muts=>{ // bara det som är nytt gås igenom, inte hela sidan
  muts.forEach(m=>{ if(m.type==='characterData') m.target.parentNode&&_icoNy.add(m.target.parentNode); else m.addedNodes.forEach(n=>{ if(n.nodeType===1){ if(n.className!=='icw') _icoNy.add(n); } else if(n.nodeType===3&&n.parentNode) _icoNy.add(n.parentNode); }); });
  if(_icoQ||!_icoNy.size) return; _icoQ=requestAnimationFrame(()=>{ _icoQ=null; const L=[..._icoNy]; _icoNy.clear(); L.forEach(n=>{ if(!n.isConnected||L.length<60&&L.some(q=>q!==n&&q.contains(n))) return; EMO_RE.lastIndex=0; const h=n.outerHTML||''; if(!EMO_RE.test(h)) return; EMO_RE.lastIndex=0; iconify(n); }); }); });
document.addEventListener('DOMContentLoaded',()=>{ iconify(document.body); _icoObs.observe(document.body,{childList:true,subtree:true,characterData:true}); });
if(document.body){ iconify(document.body); _icoObs.observe(document.body,{childList:true,subtree:true,characterData:true}); }
