// ================= F1 27 Manager – däckdata per bana (baserat på Pirelli 2026) =================
// c = Pirellis blandningar (hård, medium, mjuk), k = slitagenivå (styr hur länge däcken håller),
// stops = vanligaste strategin, maxStint = regel om max antal varv per däckset.
const TYRE_DATA = {
  australia:  {c:[3,4,5], k:92,  stops:1, deg:'Låg–medel', note:'Vanns 2026 på ett stopp'},
  china:      {c:[2,3,4], k:95,  stops:1, deg:'Medel',     note:'Ett stopp räckte för de flesta 2026'},
  japan:      {c:[1,2,3], k:98,  stops:1, deg:'Medel',     note:'Hårdaste blandningarna – snabba kurvor, ett stopp'},
  bahrain:    {c:[2,3,4], k:130, stops:2, deg:'Mycket hög', note:'Det mest slitande underlaget på kalendern'},
  saudi:      {c:[3,4,5], k:85,  stops:1, deg:'Låg',       note:'Slät gatubana – långa stinter'},
  miami:      {c:[3,4,5], k:92,  stops:1, deg:'Låg–medel', note:'Oftast ett stopp'},
  canada:     {c:[3,4,5], k:100, stops:1, deg:'Medel',     note:'Ett stopp, safety car avgör ofta'},
  monaco:     {c:[3,4,5], k:78,  stops:1, deg:'Mycket låg', note:'Nästan inget slitage – positionen är allt'},
  spain:      {c:[2,3,4], k:132, stops:2, deg:'Mycket hög', note:'Rekordvärme 2026 – Pirelli: minst två stopp'},
  austria:    {c:[3,4,5], k:110, stops:1, deg:'Medel–hög', note:'På gränsen mellan ett och två stopp'},
  britain:    {c:[1,2,3], k:112, stops:2, deg:'Hög',       note:'Två stopp snabbast, ett stopp möjligt med däckvård'},
  belgium:    {c:[2,3,4], k:92,  stops:1, deg:'Låg–medel', note:'Ett stopp, regn kan ändra allt'},
  hungary:    {c:[3,4,5], k:122, stops:2, deg:'Hög',       note:'Högre slitage än väntat 2026 – två stopp'},
  netherlands:{c:[2,3,4], k:100, stops:1, deg:'Medel',     note:'Ett stopp, svårt att köra om'},
  italy:      {c:[3,4,5], k:88,  stops:1, deg:'Låg',       note:'Medium–Hard på ett stopp är standard'},
  madrid:     {c:[2,3,4], k:104, stops:1, deg:'Medel–hög', note:'Hård-däcket bar ett stopp vid premiären 2026'},
  azerbaijan: {c:[3,4,5], k:82,  stops:1, deg:'Mycket låg', note:'Mjuka däcken klarar långa stinter'},
  singapore:  {c:[3,4,5], k:90,  stops:1, deg:'Låg–medel', note:'Ett stopp, gärna under safety car'},
  usa:        {c:[2,3,4], k:100, stops:1, deg:'Medel',     note:'Ett stopp, ojämnt underlag'},
  mexico:     {c:[3,4,5], k:92,  stops:1, deg:'Låg–medel', note:'Hög höjd – lite grepp, ett stopp'},
  brazil:     {c:[3,4,5], k:118, stops:2, deg:'Hög',       note:'Oftast två stopp'},
  lasvegas:   {c:[3,4,5], k:90,  stops:1, deg:'Låg',       note:'Kallt – risk för grening, ett stopp'},
  qatar:      {c:[1,2,3], k:128, stops:2, deg:'Mycket hög', note:'Regel: max 25 varv per däckset – minst två stopp', maxStint:25},
  abudhabi:   {c:[3,4,5], k:86,  stops:1, deg:'Låg',       note:'Ett stopp till säsongsfinalen'},
  sweden:     {c:[2,3,4], k:104, stops:1, deg:'Medel–hög', note:'Långa doserade kurvor sliter på vänster framdäck'},
  malaysia:   {c:[2,3,4], k:122, stops:2, deg:'Hög',       note:'Hetta och grov asfalt – oftast två stopp'},
  france:     {c:[2,3,4], k:96,  stops:1, deg:'Medel',     note:'Slät asfalt, ett stopp brukar räcka'},
  portugal:   {c:[1,2,3], k:98,  stops:1, deg:'Medel',     note:'Hal och slät asfalt – svårt att få värme i däcken'}
};
TRACKS.forEach(t=>{ const d=TYRE_DATA[t.id]; if(!d) return; t.tyre=d; t.wear=+(d.k/t.laps).toFixed(3); if(d.maxStint) t.maxStint=d.maxStint; });
const degTxt = tr => (tr.tyre ? tr.tyre.deg : (tr.wear>1.15?'Högt':tr.wear<0.95?'Lågt':'Medel'));
const cName = (tr,k) => tr.tyre ? 'C'+tr.tyre.c[{H:0,M:1,S:2}[k]] : '';
function tyreInfoHTML(tr){
  if(!tr.tyre) return '';
  return `<div class="tyinfo"><div class="ty-c">${['S','M','H'].map(k=>`<span><i class="tyre sm" style="--cc:${COMPOUNDS[k].c}">${k}</i>${cName(tr,k)}</span>`).join('')}</div>
    <div class="ty-t"><span><b>${tr.tyre.stops===1?'Normalt 1 stopp':'Normalt 2 stopp'}</b> · Slitage ${tr.tyre.deg.toLowerCase()}${tr.maxStint?` · max ${tr.maxStint} varv/set`:''} · Pirelli-data 2026</span><small>${tr.tyre.note}</small></div></div>`;
}
