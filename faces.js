// ================= Egna bilder: förarporträtt & stallogotyper =================
// Lägg bilder i  img/forare/<id>.png  och  img/stall/<id>.png  (png, jpg, jpeg eller webp).
// Saknas en bild används den ritade hjälmen / emblemet. Se img/LÄS MIG.txt för alla filnamn.
const FACE = {}, LOGO = {};
let _faceTimer = 0;
function probeImage(map, dir, id){
  const exts=['png','jpg','jpeg','webp']; let i=0; const img=new Image();
  img.onload=()=>{ map[id]=img.src; clearTimeout(_faceTimer); _faceTimer=setTimeout(()=>{ if(!RACE) render(); },200); };
  img.onerror=()=>{ if(++i<exts.length) img.src=`${dir}/${id}.${exts[i]}`; };
  img.src=`${dir}/${id}.${exts[0]}`;
}
DRIVERS.forEach(d=>probeImage(FACE,'img/forare',d.id));
TEAMS.forEach(t=>probeImage(LOGO,'img/stall',t.id));

const _helmetSVG = helmetSVG;
// vilket stall föraren har på sig på fotot (null = juniorserie → färgas alltid när han kör F1)
const PHOTO_TEAM = {}; TEAMS.forEach(t=>t.drivers.forEach(id=>PHOTO_TEAM[id]=t.id)); PHOTO_TEAM.ocon='haas'; PHOTO_TEAM.larsen='ferrari';
function bodyDonor(d){
  if(!d.team || !S || !S.teams[d.team] || PHOTO_TEAM[d.id]===d.team || typeof FACE_META==='undefined' || !FACE_META[d.id]) return null;
  const cands=Object.keys(PHOTO_TEAM).filter(id=>PHOTO_TEAM[id]===d.team && id!==d.id && id!=='larsen' && FACE[id] && FACE_META[id]).sort((x,y)=>FACE_META[y].n-FACE_META[x].n);
  return cands[0]||null;
}
function swapHTML(d, cls, style){
  // huvudet (med hals) ligger UNDER den huvudlösa dräkten – kragen hamnar framför halsen
  const don=bodyDonor(d); const mh=FACE_META[d.id], mb=FACE_META[don];
  const s=Math.max(0.9,Math.min(1.12,(mb.hw||30)/(mh.hw||30)));
  const ah=(mh.c||mh.n+8), ab=(mb.c||mb.n+8);           // ankare = kragens överkant mitt fram
  const dx=(mb.x-mh.x), dy=(ab-ah)+0.8;
  return `<span class="${cls} swap" style="${style}" title="${d.name} – ${S.teams[d.team].name}">`+
    `<span class="shw" style="left:${dx}%;top:${dy}%;transform:scale(${s.toFixed(3)});transform-origin:${mh.x}% ${ah}%"><img src="img/forare/huvud/${d.id}.png" alt="${d.name}"></span>`+
    `<img class="sb" src="img/forare/kropp/${don}.png" alt=""></span>`;
}
function faceHTML(d, size, cls='face'){
  const tc=teamColor(d.team);
  if(bodyDonor(d)) return swapHTML(d, cls, `--tc:${tc};width:${size}px;height:${size}px`);
  return `<img class="${cls}" src="${FACE[d.id]}" width="${size}" height="${size}" style="--tc:${tc}" alt="${d.name}">`;
}
function kitColor(){ return null; }
helmetSVG = function(d, size=44){
  if(FACE[d.id]) return faceHTML(d,size);
  return _helmetSVG(d, size);
};
const _teamBadge = teamBadge;
teamBadge = function(t, size=40){
  if(LOGO[t.id]) return `<img class="logoimg" src="${LOGO[t.id]}" width="${size}" height="${size}" alt="${t.name}">`;
  return _teamBadge(t, size);
};
