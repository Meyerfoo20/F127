// F1 27 Manager – data (2027-säsongen, värden uppskattade utifrån formen 2026)
const COMPOUNDS = {
  S:{n:'Soft',c:'#ff2a2a',pace:-0.75,wear:3.0,dry:true},
  M:{n:'Medium',c:'#ffd400',pace:0,wear:1.9,dry:true},
  H:{n:'Hard',c:'#f2f2f2',pace:0.55,wear:1.25,dry:true},
  I:{n:'Inter',c:'#36c24a',pace:0,wear:1.6,dry:false},
  W:{n:'Wet',c:'#2f7bff',pace:0,wear:1.2,dry:false}
};

// car: aero, power, mech, rel (0-100). cash = startkassa (M€), sponsor = intäkt/race (M€), fac = startnivå anläggningar
const TEAMS = [
  {id:'mercedes',name:'Mercedes-AMG',short:'MER',color:'#27f4d2',pu:'Mercedes',car:{aero:93,power:95,mech:91,rel:90},cash:70,sponsor:5.2,fac:4,drivers:['russell','antonelli']},
  {id:'mclaren',name:'McLaren',short:'MCL',color:'#ff8000',pu:'Mercedes',car:{aero:93,power:93,mech:90,rel:88},cash:68,sponsor:5.0,fac:4,drivers:['norris','piastri']},
  {id:'ferrari',name:'Ferrari',short:'FER',color:'#e8002d',pu:'Ferrari',car:{aero:91,power:91,mech:89,rel:86},cash:72,sponsor:5.4,fac:4,drivers:['leclerc','hamilton']},
  {id:'redbull',name:'Red Bull Racing',short:'RBR',color:'#3671c6',pu:'Red Bull Ford',car:{aero:90,power:86,mech:89,rel:84},cash:70,sponsor:5.1,fac:4,drivers:['verstappen','hadjar']},
  {id:'astonmartin',name:'Aston Martin',short:'AMR',color:'#229971',pu:'Honda',car:{aero:86,power:85,mech:83,rel:80},cash:65,sponsor:4.4,fac:5,drivers:['alonso','stroll']},
  {id:'williams',name:'Williams',short:'WIL',color:'#64c4ff',pu:'Mercedes',car:{aero:84,power:93,mech:82,rel:86},cash:45,sponsor:3.6,fac:3,drivers:['albon','sainz']},
  {id:'alpine',name:'Alpine',short:'ALP',color:'#ff87bc',pu:'Mercedes',car:{aero:82,power:93,mech:81,rel:85},cash:45,sponsor:3.5,fac:3,drivers:['gasly','colapinto']},
  {id:'racingbulls',name:'Racing Bulls',short:'RB',color:'#6692ff',pu:'Red Bull Ford',car:{aero:83,power:86,mech:82,rel:84},cash:40,sponsor:3.2,fac:3,drivers:['lawson','lindblad']},
  {id:'haas',name:'Haas',short:'HAA',color:'#b6babd',pu:'Ferrari',car:{aero:81,power:91,mech:80,rel:84},cash:35,sponsor:3.0,fac:2,drivers:['camara','bearman']},
  {id:'audi',name:'Audi',short:'AUD',color:'#c4122f',pu:'Audi',car:{aero:82,power:84,mech:81,rel:79},cash:65,sponsor:4.0,fac:3,drivers:['hulkenberg','bortoleto']},
  {id:'cadillac',name:'Cadillac',short:'CAD',color:'#d4b24c',pu:'Ferrari',car:{aero:79,power:91,mech:79,rel:80},cash:60,sponsor:3.8,fac:2,drivers:['perez','bottas']}
];

// pace = kvalfart, race = racecraft/konsekvens, tyre = däckhantering, wet = regnkörning
const DRIVERS = [
  ['verstappen','Max Verstappen','NED',3,30,96,95,92,97,55],
  ['hadjar','Isack Hadjar','FRA',6,23,85,82,80,80,4],
  ['norris','Lando Norris','GBR',1,27,94,90,90,88,40],
  ['piastri','Oscar Piastri','AUS',81,26,93,91,91,86,30],
  ['leclerc','Charles Leclerc','MON',16,30,94,89,87,88,35],
  ['hamilton','Lewis Hamilton','GBR',44,42,89,91,92,94,45],
  ['russell','George Russell','GBR',63,29,93,90,88,90,30],
  ['antonelli','Kimi Antonelli','ITA',12,21,88,83,82,85,8],
  ['alonso','Fernando Alonso','ESP',14,46,87,93,90,92,20],
  ['stroll','Lance Stroll','CAN',18,29,78,78,79,81,12],
  ['gasly','Pierre Gasly','FRA',10,31,85,85,84,84,10],
  ['colapinto','Franco Colapinto','ARG',43,24,79,77,77,76,3],
  ['albon','Alexander Albon','THA',23,31,86,86,86,84,10],
  ['sainz','Carlos Sainz','ESP',55,33,88,89,88,86,14],
  ['lawson','Liam Lawson','NZL',30,25,81,80,79,79,3],
  ['lindblad','Arvid Lindblad','GBR',41,20,80,76,77,76,2],
  ['camara','Rafael Câmara','BRA',21,22,80,77,78,77,1.5],
  ['bearman','Oliver Bearman','GBR',87,22,84,81,80,80,3],
  ['hulkenberg','Nico Hülkenberg','GER',27,40,84,86,85,86,8],
  ['bortoleto','Gabriel Bortoleto','BRA',5,23,82,80,80,79,3],
  ['perez','Sergio Pérez','MEX',11,37,82,84,88,82,10],
  ['bottas','Valtteri Bottas','FIN',77,38,83,84,84,82,6],
  // Fria agenter / juniorer
  ['ocon','Esteban Ocon','FRA',31,31,83,85,84,85,8],
  ['tsunoda','Yuki Tsunoda','JPN',22,27,83,80,79,81,5],
  ['doohan','Jack Doohan','AUS',7,24,78,76,77,76,1.5],
  ['zhou','Zhou Guanyu','CHN',24,28,79,80,80,78,2],
  ['dunne','Alex Dunne','IRL',28,21,79,76,77,77,1],
  ['crawford','Jak Crawford','USA',33,22,78,77,77,76,1],
  ['fornaroli','Leonardo Fornaroli','ITA',37,22,79,77,78,76,1],
  ['iwasa','Ayumu Iwasa','JPN',40,26,79,78,78,77,1.2],
  ['browning','Luke Browning','GBR',47,25,77,76,76,76,1],
  ['martins','Victor Martins','FRA',97,26,77,77,77,76,1],
  ['miyata','Ritomo Miyata','JPN',64,27,80,79,79,78,1.2],   // Super Formula-mästare 2023, F2 med Hitech
  ['beganovic','Dino Beganovic','SWE',25,23,83,80,79,80,1.5],   // Ferrari-junior, F2-vinnare 2025–26 (pole + seger i Madrid)
  ['larsen','Alba Larsen','DEN',13,18,78,75,74,75,0.8],        // Alba Hurup Larsen, f. 2008 Roskilde. Ferrari Driver Academy, F1 Academy (MP Motorsport) – enorm potential
  ['mini','Gabriele Minì','ITA',88,22,77,75,76,75,0.8]
].map(a=>({id:a[0],name:a[1],nat:a[2],num:a[3],age:a[4],pace:a[5],race:a[6],tyre:a[7],wet:a[8],salary:a[9]}));

// [id, namn, land, varv, basvarvtid, aeroVikt, motorVikt, mekVikt, omkörning (0.03 = Monaco … 1.05 = Baku), regnchans, slitage, pitförlust]
const TRACKS = [
  ['australia','Albert Park','Australien',58,80.5,.35,.35,.30,0.6,.15,1.0,19],
  ['china','Shanghai','Kina',56,94.5,.40,.30,.30,0.9,.2,1.1,22],
  ['japan','Suzuka','Japan',53,91.5,.50,.25,.25,0.45,.25,1.2,22],
  ['bahrain','Sakhir','Bahrain',57,93.0,.30,.40,.30,1.0,.02,1.3,23],
  ['saudi','Jeddah','Saudiarabien',50,90.0,.30,.50,.20,0.85,.02,.9,20],
  ['miami','Miami','USA',57,90.5,.35,.40,.25,0.7,.2,1.0,20],
  ['canada','Montréal','Kanada',70,75.0,.25,.50,.25,0.9,.25,.9,18],
  ['monaco','Monaco','Monaco',78,73.0,.40,.10,.50,0.03,.15,.7,20],
  ['spain','Barcelona','Spanien',66,75.5,.50,.20,.30,0.45,.08,1.2,22],
  ['austria','Red Bull Ring','Österrike',71,66.5,.30,.45,.25,0.9,.2,1.0,20],
  ['britain','Silverstone','Storbritannien',52,88.0,.50,.30,.20,0.75,.3,1.2,20],
  ['belgium','Spa-Francorchamps','Belgien',44,106.0,.35,.45,.20,1.0,.35,1.0,21],
  ['hungary','Hungaroring','Ungern',70,79.0,.45,.15,.40,0.3,.1,1.1,20],
  ['netherlands','Zandvoort','Nederländerna',72,72.0,.45,.20,.35,0.28,.25,1.0,21],
  ['italy','Monza','Italien',53,81.5,.15,.65,.20,0.95,.1,.9,24],
  ['madrid','Madring','Spanien',57,90.0,.35,.35,.30,0.7,.08,1.0,21],
  ['azerbaijan','Baku','Azerbajdzjan',51,103.0,.25,.55,.20,1.05,.05,.9,20],
  ['singapore','Marina Bay','Singapore',62,93.0,.40,.15,.45,0.22,.3,1.1,28],
  ['usa','COTA','USA',56,96.0,.40,.30,.30,0.8,.1,1.1,20],
  ['mexico','Hermanos Rodríguez','Mexiko',71,78.5,.45,.30,.25,0.72,.08,.9,22],
  ['brazil','Interlagos','Brasilien',71,71.5,.35,.35,.30,0.95,.35,1.0,21],
  ['lasvegas','Las Vegas','USA',50,94.5,.20,.60,.20,1.0,.02,.8,20],
  ['qatar','Lusail','Qatar',57,83.5,.45,.25,.30,0.6,.02,1.4,26],
  ['abudhabi','Yas Marina','Förenade Arabemiraten',58,85.5,.35,.35,.30,0.7,.01,.9,22],
  ['sweden','Anderstorp','Sverige',76,70.5,.35,.35,.30,0.75,.25,1.0,20],
  ['malaysia','Sepang','Malaysia',56,93.5,.45,.30,.25,0.9,.4,1.2,22],
  ['france','Paul Ricard','Frankrike',53,92.5,.40,.40,.20,0.6,.05,1.0,24],
  ['portugal','Portimão','Portugal',66,79.5,.45,.25,.30,0.7,.12,1.0,23]
].map(a=>({id:a[0],name:a[1],country:a[2],laps:a[3],base:a[4],a:a[5],p:a[6],m:a[7],ovt:a[8],rain:a[9],wear:a[10],pit:a[11]}));
const ALLA_BANOR = TRACKS.slice();   // alla banor i spelet. TRACKS är säsongens kalender (kalender.js)
const SPRINTS = ['china','miami','canada','britain','netherlands','singapore'];

const PARTS = [
  {k:'fw',n:'Frontvinge',stat:'aero',f:0.8},
  {k:'rw',n:'Bakvinge',stat:'aero',f:0.7},
  {k:'floor',n:'Golv & diffusor',stat:'aero',f:1.2},
  {k:'sp',n:'Sidokapor & kylning',stat:'power',f:0.6},
  {k:'susp',n:'Fjädring',stat:'mech',f:1.0},
  {k:'ers',n:'ERS-integrering',stat:'power',f:0.8},
  {k:'rel',n:'Tillförlitlighetspaket',stat:'rel',f:1.6}
];
const INTENSITY = [
  {n:'Liten',cost:1.5,races:1,gain:0.22},
  {n:'Medel',cost:3.2,races:2,gain:0.5},
  {n:'Stor',cost:5.5,races:3,gain:0.9}
];
const FACILITIES = [
  {k:'design',n:'Designcenter',d:'Ökar utvecklingsvinsten för alla delar (+7%/nivå).'},
  {k:'tunnel',n:'Vindtunnel',d:'Ökar vinsten på aerodelar (+8%/nivå).'},
  {k:'cfd',n:'CFD-kluster',d:'Minskar spridningen (risken) i utvecklingsresultat.'},
  {k:'factory',n:'Fabrik',d:'Snabbare tillverkning och fler parallella projekt (nivå 3+: 3 st).'},
  {k:'sim',n:'Simulator',d:'Mer exakt setup-feedback och fler träningskörningar.'},
  {k:'pit',n:'Pitstop-träning',d:'Snabbare och säkrare pitstopp.'}
];
// Aerodynamic Testing Restrictions – multiplikator per mästerskapsplacering (1:a -> 11:e)
const ATR = [0.70,0.75,0.80,0.85,0.90,0.95,1.00,1.05,1.10,1.15,1.15,1.15];
const FIRST = ['Anna','Marco','James','Pierre','Hannah','Toto','Laura','Kenji','Elena','David','Sofia','Matteo','Rob','Claire','Andreas','Jonathan','Nina','Paul','Erik','Giulia'];
const LAST = ['Becker','Rossi','Allison','Dubois','Schmidt','Tanaka','Lambiase','Wheatley','Costa','Fry','Marshall','Lindqvist','Hughes','Bianchi','Novak','Morgan','Seidl','Ferreira','Walsh','Nyström'];
