import { useState, useEffect, useRef, useCallback } from "react";

const WORLD_W = 3200;
const WORLD_H = 560;

// ─── TIME OF DAY ─────────────────────────────────────────────────────────────
function getTimeOfDay(h) {
  if (h >= 5 && h < 7)   return "dawn";
  if (h >= 7 && h < 11)  return "morning";
  if (h >= 11 && h < 15) return "midday";
  if (h >= 15 && h < 18) return "afternoon";
  if (h >= 18 && h < 20) return "dusk";
  if (h >= 20 && h < 22) return "evening";
  return "night";
}

const TIME_SKY = {
  dawn:      { top:"#0d0520", mid:"#7a2a50", bot:"#e07830", sunY:88,  sunR:"#ff9040", haze:"rgba(255,100,50,0.10)",  stars:true,  label:"Dawn",      moon:false },
  morning:   { top:"#0d2a50", mid:"#1e6aaa", bot:"#78c0e8", sunY:62,  sunR:"#fff5a0", haze:"rgba(255,220,120,0.05)", stars:false, label:"Morning",   moon:false },
  midday:    { top:"#062040", mid:"#1a5a9a", bot:"#a0d8f0", sunY:18,  sunR:"#ffffff",  haze:"rgba(255,255,255,0.03)",stars:false, label:"Midday",    moon:false },
  afternoon: { top:"#0d2a50", mid:"#1e6090", bot:"#8ab8da", sunY:55,  sunR:"#ffe080",  haze:"rgba(255,180,60,0.07)", stars:false, label:"Afternoon", moon:false },
  dusk:      { top:"#080318", mid:"#501840", bot:"#d04820", sunY:90,  sunR:"#ff5010",  haze:"rgba(200,50,10,0.14)",  stars:true,  label:"Dusk",      moon:false },
  evening:   { top:"#03060f", mid:"#0c1230", bot:"#1e1848", sunY:105, sunR:"#ff3300",  haze:"rgba(10,0,30,0.28)",    stars:true,  label:"Evening",   moon:true  },
  night:     { top:"#010208", mid:"#04091a", bot:"#080e24", sunY:120, sunR:"transparent",haze:"rgba(0,5,25,0.50)",   stars:true,  label:"Night",     moon:true  },
};

// ─── CAMOUFLAGE PER RARITY ───────────────────────────────────────────────────
// opacity, size scale, label visibility distance
const CAMO = {
  common:   { baseOpacity: 0.72, sizeScale: 0.85, labelDist: 55 },
  uncommon: { baseOpacity: 0.55, sizeScale: 0.80, labelDist: 40 },
  rare:     { baseOpacity: 0.40, sizeScale: 0.75, labelDist: 28 },
  epic:     { baseOpacity: 0.28, sizeScale: 0.68, labelDist: 18 },
};

const RARITY = {
  common:   { color:"#a0d878", label:"Common",   lockMs:1200 },
  uncommon: { color:"#6ec6e8", label:"Uncommon", lockMs:900  },
  rare:     { color:"#d078e0", label:"Rare",     lockMs:620  },
  epic:     { color:"#ffd700", label:"Epic",     lockMs:420  },
};

// ─── BIOMES ───────────────────────────────────────────────────────────────────
const BIOMES = {
  polar: {
    name:"Arctic Tundra", locationLabel:"Norway", accent:"#7ecef4",
    ambience:"❄️ Arctic winds carve the ice shelf",
    birds:[
      { name:"Snowy Owl",          rarity:"rare",     points:150, speed:0.55, latin:"Bubo scandiacus",                   size:44 },
      { name:"Arctic Tern",        rarity:"common",   points:40,  speed:3.2,  latin:"Sterna paradisaea",                 size:20 },
      { name:"White-tailed Eagle", rarity:"rare",     points:140, speed:1.3,  latin:"Haliaeetus albicilla",              size:30 },
      { name:"Gyrfalcon",          rarity:"epic",     points:300, speed:4.0,  latin:"Falco rusticolus",                  size:28 },
      { name:"Atlantic Puffin",    rarity:"uncommon", points:80,  speed:2.4,  latin:"Fratercula arctica",                size:26 },
      { name:"Snow Bunting",       rarity:"common",   points:30,  speed:2.8,  latin:"Plectrophenax nivalis",             size:17 },
      { name:"Ptarmigan",          rarity:"common",   points:35,  speed:0.7,  latin:"Lagopus muta",                     size:23 },
      { name:"Common Raven",       rarity:"common",   points:28,  speed:1.9,  latin:"Corvus corax",                     size:25 },
    ]
  },
  temperate: {
    name:"Temperate Forest", locationLabel:"Central Europe", accent:"#ffd700",
    ambience:"🌳 A mossy silence broken only by wings",
    birds:[
      { name:"European Robin",           rarity:"common",   points:25,  speed:2.0, latin:"Erithacus rubecula",    size:17 },
      { name:"Tawny Owl",                rarity:"rare",     points:100, speed:0.5, latin:"Strix aluco",           size:30 },
      { name:"Common Kingfisher",        rarity:"uncommon", points:80,  speed:3.4, latin:"Alcedo atthis",         size:19 },
      { name:"Peregrine Falcon",         rarity:"rare",     points:120, speed:4.5, latin:"Falco peregrinus",      size:25 },
      { name:"Great Spotted Woodpecker", rarity:"uncommon", points:65,  speed:0.8, latin:"Dendrocopos major",     size:21 },
    ]
  },
  tropical: {
    name:"Tropical Rainforest", locationLabel:"Amazon", accent:"#39ff14",
    ambience:"🌿 The canopy breathes and calls",
    birds:[
      { name:"Scarlet Macaw",       rarity:"rare",     points:130, speed:1.6, latin:"Ara macao",              size:29 },
      { name:"Resplendent Quetzal", rarity:"epic",     points:350, speed:0.8, latin:"Pharomachrus mocinno",   size:25 },
      { name:"Harpy Eagle",         rarity:"epic",     points:280, speed:2.6, latin:"Harpia harpyja",         size:32 },
      { name:"Toco Toucan",         rarity:"uncommon", points:80,  speed:1.3, latin:"Ramphastos toco",        size:25 },
      { name:"Hoatzin",             rarity:"common",   points:45,  speed:0.6, latin:"Opisthocomus hoazin",    size:23 },
    ]
  },
  desert: {
    name:"Arid Desert", locationLabel:"Sahara", accent:"#ff6b35",
    ambience:"☀️ Heat-shimmer bends the horizon",
    birds:[
      { name:"Roadrunner",           rarity:"uncommon", points:70,  speed:2.6, latin:"Geococcyx californianus",         size:23 },
      { name:"Elf Owl",              rarity:"rare",     points:110, speed:0.4, latin:"Micrathene whitneyi",             size:17 },
      { name:"Cactus Wren",          rarity:"common",   points:35,  speed:1.5, latin:"Campylorhynchus brunneicapillus", size:19 },
      { name:"Lappet-faced Vulture", rarity:"rare",     points:130, speed:1.0, latin:"Torgos tracheliotos",            size:28 },
    ]
  },
};

function getBiome(lat, lon) {
  if (Math.abs(lat) > 58) return "polar";
  if (Math.abs(lat) < 23) return "tropical";
  if (lat > 20 && lat < 40 && lon > -20 && lon < 50) return "desert";
  return "temperate";
}

// ─── WIKIPEDIA + GBIF ────────────────────────────────────────────────────────
async function fetchBirdData(latinName, commonName) {
  const res = { summary:null, gbif:null };
  const tryWiki = async name => {
    try {
      const r = await fetch(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(name.replace(/ /g,"_"))}`,{headers:{Accept:"application/json"}});
      if (r.ok) { const d = await r.json(); return d.extract ? d.extract.split(".").slice(0,3).join(".")+"." : null; }
    } catch {}
    return null;
  };
  res.summary = (await tryWiki(latinName)) || (await tryWiki(commonName));
  try {
    const r = await fetch(`https://api.gbif.org/v1/species/match?name=${encodeURIComponent(latinName)}&rank=SPECIES`);
    if (r.ok) { const d = await r.json(); res.gbif = { family:d.family||null, order:d.order||null }; }
  } catch {}
  return res;
}

// ─── REALISTIC BIRD SVGs ─────────────────────────────────────────────────────
const BIRD_SVGS = {
  "Snowy Owl": ({sz}) => (
    <svg width={sz} height={sz*.78} viewBox="0 0 48 38">
      <ellipse cx="24" cy="23" rx="13" ry="12" fill="#dde8ee" stroke="#bbc8d0" strokeWidth=".4"/>
      <ellipse cx="24" cy="13" rx="9" ry="8" fill="#eaf2f8"/>
      {[[19,21,2.2,1.4],[27,20,1.8,1.2],[23,25,2,1.3],[21,17,1.5,1]].map(([x,y,rx,ry],i)=>(
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#aabbc8" opacity=".5"/>
      ))}
      <circle cx="20.5" cy="13" r="3.2" fill="#e8c818"/><circle cx="27.5" cy="13" r="3.2" fill="#e8c818"/>
      <circle cx="20.5" cy="13" r="1.9" fill="#111"/><circle cx="27.5" cy="13" r="1.9" fill="#111"/>
      <circle cx="21.2" cy="12.3" r=".6" fill="white"/><circle cx="28.2" cy="12.3" r=".6" fill="white"/>
      <path d="M22,16.5 L26,16.5 L24,19Z" fill="#c89820"/>
      <path d="M19,7 L17.5,4 L21,7Z M29,7 L30.5,4 L27,7Z" fill="#d8e4ec"/>
      <path d="M12,23 Q9,30 13,33 Q18,31 24,31 Q30,31 35,33 Q39,30 36,23" fill="#ccd8e0" stroke="#aab8c0" strokeWidth=".4"/>
      <path d="M19,34 L17,37 M22,34 L21,37 M26,34 L27,37 M29,34 L31,37" stroke="#b89028" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  ),
  "Arctic Tern": ({sz}) => (
    <svg width={sz*1.7} height={sz*.6} viewBox="0 0 60 22">
      <ellipse cx="27" cy="13" rx="14" ry="5.5" fill="#f5f5f5" stroke="#ddd" strokeWidth=".3"/>
      <ellipse cx="40" cy="8" rx="9" ry="6.5" fill="#1a1a1a"/><ellipse cx="40" cy="11" rx="6.5" ry="3.5" fill="#f5f5f5"/>
      <path d="M15,11 Q8,5 2,8 Q8,15 15,13Z" fill="#e0e0e0" stroke="#ccc" strokeWidth=".3"/>
      <path d="M14,12 L3,9 M14,14 L3,17" stroke="#e5e5e5" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M48,9 L58,11 L48,13Z" fill="#cc1800"/>
      <circle cx="43" cy="9" r="1.3" fill="#111"/><circle cx="43.5" cy="8.6" r=".4" fill="white"/>
    </svg>
  ),
  "White-tailed Eagle": ({sz}) => (
    <svg width={sz*2} height={sz} viewBox="0 0 68 36">
      <ellipse cx="34" cy="21" rx="15" ry="10" fill="#4a3010" stroke="#2a1800" strokeWidth=".4"/>
      <ellipse cx="50" cy="14" rx="9" ry="8" fill="#b89840"/>
      <path d="M21,19 Q6,10 1,15 Q3,24 12,22 Q16,22 21,20Z" fill="#2a1800"/>
      <path d="M21,21 Q6,30 3,34 Q10,36 16,28 Q18,25 21,23Z" fill="#3a2008"/>
      <path d="M20,19 L5,15 L7,23 L20,21Z" fill="#e0e0d8"/>
      <path d="M57,13 L68,17 L57,18Z" fill="#c8a020"/>
      <circle cx="53" cy="13" r="2" fill="#d4c030"/><circle cx="53" cy="13" r="1.1" fill="#111"/>
      {[0,1,2,3,4].map(i=>(<line key={i} x1={1+i*2} y1={15+i*.4} x2={i*2-1} y2={17+i*.4} stroke="#1a1000" strokeWidth="1.1" strokeLinecap="round"/>))}
    </svg>
  ),
  "Gyrfalcon": ({sz}) => (
    <svg width={sz*1.5} height={sz} viewBox="0 0 52 36">
      <ellipse cx="29" cy="23" rx="13" ry="10" fill="#b8b8b0"/>
      <ellipse cx="40" cy="14" rx="9" ry="8" fill="#c0c0b8"/>
      {[0,1,2,3].map(i=>(<path key={i} d={`M18,${19+i*3} Q29,${18+i*3} 40,${20+i*3}`} stroke="#6a6a60" strokeWidth=".7" fill="none"/>))}
      <path d="M40,15 Q42.5,18 41,21" stroke="#333" strokeWidth="1.6" fill="none" strokeLinecap="round"/>
      <path d="M46,12 L52,15 Q50,18 46,16Z" fill="#c89820"/>
      <path d="M18,21 Q7,14 2,18 Q5,27 13,24 Q16,23 18,22Z" fill="#a0a098"/>
      <path d="M18,23 L4,21 L5,27 L18,25Z" fill="#a8a8a0"/>
      <circle cx="42" cy="13" r="1.9" fill="#c8a020"/><circle cx="42" cy="13" r="1.1" fill="#111"/><circle cx="42.5" cy="12.4" r=".4" fill="white"/>
    </svg>
  ),
  "Atlantic Puffin": ({sz}) => (
    <svg width={sz} height={sz*1.15} viewBox="0 0 36 42">
      <ellipse cx="18" cy="27" rx="11" ry="13" fill="#111"/>
      <ellipse cx="18" cy="29" rx="7" ry="10" fill="#f0f0f0"/>
      <ellipse cx="18" cy="13" rx="9" ry="8.5" fill="#111"/>
      <ellipse cx="18" cy="14" rx="6.5" ry="5.5" fill="#f0f0f0"/>
      <path d="M23,14 L35,12 L35,19 L23,18Z" fill="#ff5500"/>
      <path d="M23,14 L35,12 L35,14.5 L23,15.5Z" fill="#cc3300"/>
      <line x1="23" y1="16" x2="35" y2="15" stroke="#ffcc00" strokeWidth=".8"/>
      <path d="M23,14 L23,18" stroke="#aaa" strokeWidth=".5"/>
      <circle cx="18" cy="12" r="2.8" fill="#111"/><circle cx="18" cy="12" r="1.6" fill="#cc2200"/><circle cx="18" cy="12" r=".9" fill="#111"/>
      <circle cx="18.6" cy="11.4" r=".4" fill="white"/>
      <path d="M8,25 Q3,20 3,29 Q6,33 10,31Z" fill="#111"/>
      <path d="M13,39 Q11,41 9,42 M16,39 Q15,42 13,43" stroke="#ff5500" strokeWidth="1.5" strokeLinecap="round"/>
      <path d="M20,39 Q22,41 24,42 M22,39 Q23,42 26,43" stroke="#ff5500" strokeWidth="1.5" strokeLinecap="round"/>
    </svg>
  ),
  "Snow Bunting": ({sz}) => (
    <svg width={sz*1.4} height={sz*.72} viewBox="0 0 44 26">
      <ellipse cx="25" cy="15" rx="11" ry="7.5" fill="#f0f0ea"/>
      <ellipse cx="34" cy="11" rx="7" ry="5.5" fill="#f0f0ea"/>
      <path d="M16,12 Q25,8 34,10 Q32,5 22,5 Q13,7 16,12Z" fill="#111"/>
      <path d="M15,15 Q6,10 2,13 Q6,19 13,17Z" fill="#111"/>
      <path d="M15,16 Q9,19 7,23 Q12,23 15,19Z" fill="#e0e0d8"/>
      <path d="M15,15 L3,12 L4,18 L15,16Z" fill="#111"/>
      <path d="M38,11 L44,12 L38,13Z" fill="#b89820"/>
      <circle cx="36" cy="10" r="1.2" fill="#111"/><circle cx="36.4" cy="9.6" r=".4" fill="white"/>
    </svg>
  ),
  "Ptarmigan": ({sz}) => (
    <svg width={sz*1.3} height={sz*.82} viewBox="0 0 46 32">
      <ellipse cx="25" cy="19" rx="14" ry="10" fill="#c0a070"/>
      <ellipse cx="35" cy="13" rx="9" ry="7" fill="#b89860"/>
      {[[19,17,2.5,1.5],[24,13,2,1.3],[30,19,2.2,1.4],[25,23,2,1.2],[31,15,1.8,1.1]].map(([x,y,rx,ry],i)=>(
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#6a4020" opacity=".45"/>
      ))}
      <path d="M35,9 Q38,7 39,10" stroke="#cc1800" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      <path d="M41,12 L47,13 L41,14Z" fill="#3a2008"/>
      <path d="M18,29 Q15,32 13,32 M22,29 Q21,32 19,32" stroke="#c0a060" strokeWidth="1.2" strokeLinecap="round"/>
      <path d="M14,19 Q6,15 2,18 Q5,25 12,23Z" fill="#a88850"/>
      <path d="M13,19 L2,16 L3,22 L13,21Z" fill="#111"/>
      <circle cx="37" cy="12" r="1.6" fill="#8a1800"/><circle cx="37" cy="12" r=".8" fill="#111"/>
    </svg>
  ),
  "Common Raven": ({sz}) => (
    <svg width={sz*1.6} height={sz*.85} viewBox="0 0 54 32">
      <ellipse cx="29" cy="19" rx="15" ry="10" fill="#0d0d0d"/>
      <ellipse cx="40" cy="12" rx="10" ry="7.5" fill="#141414"/>
      <path d="M25,14 Q32,10 38,13" stroke="#2a2a5a" strokeWidth="1" fill="none" opacity=".6"/>
      <path d="M47,10 Q54,13 51,16 Q48,15 47,14Z" fill="#0d0d0d"/>
      <path d="M47,10 Q54,13 52,14" stroke="#2a2a2a" strokeWidth=".5" fill="none"/>
      {[0,1,2].map(i=>(<path key={i} d={`M${37+i*2},${14+i} Q${38+i*2},${16+i} ${37+i*2},${17+i}`} stroke="#1a1a1a" strokeWidth="1" fill="none"/>))}
      <path d="M16,19 Q5,12 2,17 Q4,25 12,23 Q15,22 16,21Z" fill="#0d0d0d"/>
      <path d="M16,19 L2,17 L4,23 L16,21Z" fill="#080808"/>
      <circle cx="42" cy="10.5" r="2.2" fill="#111"/><circle cx="42" cy="10.5" r="1.3" fill="#222"/><circle cx="42.6" cy="9.9" r=".5" fill="white" opacity=".8"/>
    </svg>
  ),
  "European Robin": ({sz}) => (
    <svg width={sz*1.25} height={sz} viewBox="0 0 42 38">
      <ellipse cx="23" cy="23" rx="12" ry="11" fill="#4a3010"/>
      <ellipse cx="32" cy="15" rx="8" ry="7" fill="#4a3010"/>
      <ellipse cx="23" cy="25" rx="8" ry="8" fill="#d85010"/>
      <ellipse cx="31" cy="17" rx="5" ry="4.5" fill="#d85010"/>
      <path d="M13,23 Q6,18 2,22 Q6,29 12,27Z" fill="#3a2008"/>
      <path d="M13,23 L2,21 L3,27 L13,25Z" fill="#3a2008"/>
      <path d="M38,15 L44,16 L38,17Z" fill="#2a1808"/>
      <circle cx="34" cy="14" r="2.1" fill="#111"/><circle cx="34.5" cy="13.5" r=".6" fill="white"/>
    </svg>
  ),
  "Tawny Owl": ({sz}) => (
    <svg width={sz*.95} height={sz} viewBox="0 0 36 42">
      <ellipse cx="18" cy="27" rx="13" ry="13" fill="#7a4e20"/>
      <ellipse cx="18" cy="15" rx="11" ry="10" fill="#6a4018"/>
      {[[13,21],[18,18],[23,21],[15,27],[21,27],[18,31]].map(([x,y],i)=>(
        <path key={i} d={`M${x},${y-2.5} L${x},${y+3.5}`} stroke="#2a1008" strokeWidth="1.3"/>
      ))}
      <ellipse cx="18" cy="15" rx="8" ry="8" fill="none" stroke="#b08050" strokeWidth="1"/>
      <circle cx="14" cy="14" r="3.2" fill="#0d0d0d"/><circle cx="22" cy="14" r="3.2" fill="#0d0d0d"/>
      <circle cx="14.9" cy="13.2" r=".9" fill="white"/><circle cx="22.9" cy="13.2" r=".9" fill="white"/>
      <path d="M15.5,17 L20.5,17 L18,20Z" fill="#b89030"/>
      <path d="M6,27 Q2,23 2,31 Q5,35 8,33Z" fill="#6a4018"/>
      <path d="M30,27 Q34,23 34,31 Q31,35 28,33Z" fill="#6a4018"/>
      <path d="M13,40 Q11,42 9,42 M16,40 L14,44" stroke="#7a5828" strokeWidth="1.2" strokeLinecap="round"/>
      <path d="M20,40 Q22,42 24,42 M23,40 L25,44" stroke="#7a5828" strokeWidth="1.2" strokeLinecap="round"/>
    </svg>
  ),
  "Common Kingfisher": ({sz}) => (
    <svg width={sz*1.5} height={sz*.82} viewBox="0 0 50 30">
      <ellipse cx="29" cy="17" rx="13" ry="9" fill="#0068b0"/>
      <ellipse cx="38" cy="12" rx="8" ry="7" fill="#0080c8"/>
      <path d="M18,13 Q29,8 38,10 Q36,5 25,5 Q16,8 18,13Z" fill="#00a8c0"/>
      <ellipse cx="25" cy="19" rx="9" ry="6" fill="#d05c18"/>
      <ellipse cx="37" cy="14" rx="3.5" ry="2.5" fill="#d05c18"/>
      <ellipse cx="34" cy="15.5" rx="2.2" ry="2.2" fill="#e8e8e0"/>
      <path d="M44" ><animate/></path>
      <path d="M43,11 L56,13 L43,15Z" fill="#111"/>
      <path d="M18,17 Q7,13 3,17 Q7,23 16,21Z" fill="#0058a0"/>
      <path d="M17,17 L5,15 L6,21 L17,19Z" fill="#0078b8"/>
      <circle cx="40" cy="10.5" r="1.9" fill="#111"/><circle cx="40.5" cy="10" r=".5" fill="white"/>
    </svg>
  ),
  "Peregrine Falcon": ({sz}) => (
    <svg width={sz*1.65} height={sz} viewBox="0 0 56 38">
      <ellipse cx="31" cy="23" rx="15" ry="11" fill="#5a6878"/>
      <ellipse cx="42" cy="14" rx="10" ry="9" fill="#6a7888"/>
      <path d="M19,19 Q31,13 42,15 Q40,8 27,8 Q17,12 19,19Z" fill="#384858"/>
      <ellipse cx="27" cy="25" rx="10" ry="8" fill="#e0d8c0"/>
      {[0,1,2,3].map(i=>(<path key={i} d={`M18,${21+i*3} Q27,${20+i*3} 36,${22+i*3}`} stroke="#7a6a50" strokeWidth=".8" fill="none"/>))}
      <path d="M42,15.5 Q44.5,19 42.5,22" stroke="#111" strokeWidth="2.8" fill="none" strokeLinecap="round"/>
      <path d="M48,12 L57,15 Q55,18 50,17Z" fill="#c09820"/>
      <path d="M19,23 Q6,16 2,21 Q5,29 14,27Z" fill="#485868"/>
      <path d="M19,25 Q8,31 5,36 Q13,36 17,29Z" fill="#586878"/>
      <path d="M18,23 L4,20 L5,27 L18,25Z" fill="#485868"/>
      <line x1="5" y1="22" x2="18" y2="23.5" stroke="#384858" strokeWidth="1"/>
      <circle cx="44" cy="12.5" r="2.3" fill="#c8a020"/><circle cx="44" cy="12.5" r="1.3" fill="#111"/><circle cx="44.6" cy="11.9" r=".45" fill="white"/>
    </svg>
  ),
  "Great Spotted Woodpecker": ({sz}) => (
    <svg width={sz} height={sz*1.35} viewBox="0 0 38 50">
      <ellipse cx="19" cy="31" rx="11" ry="16" fill="#111"/>
      <ellipse cx="14" cy="29" rx="4.5" ry="5.5" fill="#f0f0f0"/>
      <ellipse cx="24" cy="29" rx="4.5" ry="5.5" fill="#f0f0f0"/>
      <ellipse cx="19" cy="41" rx="5.5" ry="5" fill="#cc1800"/>
      <ellipse cx="19" cy="15" rx="9" ry="8" fill="#111"/>
      <ellipse cx="21" cy="16" rx="4.5" ry="3.5" fill="#f0f0f0"/>
      <ellipse cx="17" cy="11" rx="3.2" ry="2.8" fill="#cc1800"/>
      <rect x="9" y="13" width="6.5" height="3.5" rx="1" fill="#f0f0f0"/>
      <path d="M26" ></path>
      <path d="M25,15 L36,13 L36,17Z" fill="#3a3a38"/>
      <circle cx="22" cy="14" r="2" fill="#cc2200"/><circle cx="22" cy="14" r="1.1" fill="#111"/>
      <path d="M14,46 L10,54 M19,46 L19,54 M24,46 L28,54" stroke="#111" strokeWidth="1.6" strokeLinecap="round"/>
    </svg>
  ),
  "Scarlet Macaw": ({sz}) => (
    <svg width={sz*1.45} height={sz*1.65} viewBox="0 0 50 60">
      <path d="M17,48 L6,70 M21,48 L15,72 M25,48 L23,72" stroke="#1034aa" strokeWidth="2.2" strokeLinecap="round"/>
      <ellipse cx="25" cy="31" rx="13" ry="17" fill="#cc0800"/>
      <path d="M14,27 Q9,22 5,25 Q7,31 14,29Z" fill="#d8bc00"/>
      <path d="M14,29 Q4,25 2,31 Q5,37 13,35Z" fill="#1034aa"/>
      <path d="M14,23 Q12,16 17,16 Q21,18 14,24Z" fill="#188800"/>
      <ellipse cx="32" cy="16" rx="11" ry="10" fill="#cc0800"/>
      <ellipse cx="34" cy="17" rx="6" ry="5" fill="#f0ece0"/>
      <path d="M40,13 Q48,16 46,21 Q42,19 40,19Z" fill="#c09820"/>
      <path d="M40,19 Q42,21 44,23 Q42,23 40,21Z" fill="#2a1808"/>
      <circle cx="35" cy="15" r="2.4" fill="#d8c000"/><circle cx="35" cy="15" r="1.3" fill="#111"/>
      <circle cx="35.5" cy="14.4" r=".45" fill="white"/>
      <ellipse cx="21" cy="46" rx="9" ry="4.5" fill="#cc0800"/>
    </svg>
  ),
  "Resplendent Quetzal": ({sz}) => (
    <svg width={sz*1.25} height={sz*2.1} viewBox="0 0 44 76">
      <path d="M15,52 Q4,64 7,80 Q12,72 15,60" stroke="#005828" strokeWidth="2.8" fill="none" strokeLinecap="round"/>
      <path d="M21,52 Q14,68 16,82 Q21,74 21,60" stroke="#009040" strokeWidth="2.8" fill="none" strokeLinecap="round"/>
      <path d="M27,52 Q34,68 31,82 Q27,74 27,60" stroke="#005828" strokeWidth="2.8" fill="none" strokeLinecap="round"/>
      <ellipse cx="21" cy="33" rx="13" ry="19" fill="#009848"/>
      <ellipse cx="21" cy="39" rx="9" ry="13" fill="#bb1800"/>
      <path d="M10,31 Q2,26 2,35 Q6,41 12,39Z" fill="#009040"/>
      <ellipse cx="21" cy="13" rx="10" ry="9" fill="#00b058"/>
      <path d="M17,9 Q19,2 21,0 Q23,2 25,9" stroke="#00c870" strokeWidth="2.2" fill="none" strokeLinecap="round"/>
      <path d="M27,13 L34,14 L27,15Z" fill="#d8c000"/>
      <circle cx="25" cy="11.5" r="2.2" fill="#111"/><circle cx="25.5" cy="11" r=".6" fill="white"/>
      <path d="M15,48 Q10,52 10,56 Q16,54 18,50Z" fill="#f0f0f0"/>
    </svg>
  ),
  "Harpy Eagle": ({sz}) => (
    <svg width={sz*1.85} height={sz} viewBox="0 0 66 42">
      <ellipse cx="33" cy="27" rx="18" ry="13" fill="#2a2a2a"/>
      <ellipse cx="46" cy="15" rx="12" ry="10" fill="#b8b8b2"/>
      <ellipse cx="28" cy="29" rx="11" ry="10" fill="#eee8d8"/>
      <path d="M17,24 Q5,16 1,22 Q3,32 12,30 Q15,29 17,27Z" fill="#1a1a1a"/>
      <path d="M17,27 Q5,33 3,39 Q11,40 17,32Z" fill="#2a2a2a"/>
      <path d="M49,24 Q61,16 65,22 Q63,32 54,30 Q51,29 49,27Z" fill="#1a1a1a"/>
      <path d="M49,27 Q61,33 63,39 Q55,40 49,32Z" fill="#2a2a2a"/>
      <ellipse cx="46" cy="15" rx="8" ry="8" fill="none" stroke="#888" strokeWidth=".8"/>
      <path d="M38,8 Q40,3 42,8" stroke="#2a2a2a" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M42,8 Q44,3 46,8" stroke="#2a2a2a" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M46,8 Q48,3 50,8" stroke="#2a2a2a" strokeWidth="1.8" strokeLinecap="round"/>
      <path d="M50,11 L60,15 Q58,20 54,19Z" fill="#3a3a38"/>
      <path d="M15,27 L2,25 L3,33 L15,31Z" fill="#1a1a1a"/>
      <line x1="4" y1="28" x2="15" y2="29" stroke="#111" strokeWidth=".8"/>
      <circle cx="49" cy="12.5" r="2.7" fill="#c8a020"/><circle cx="49" cy="12.5" r="1.5" fill="#111"/><circle cx="49.6" cy="11.8" r=".55" fill="white"/>
    </svg>
  ),
  "Toco Toucan": ({sz}) => (
    <svg width={sz*1.65} height={sz} viewBox="0 0 58 38">
      <ellipse cx="27" cy="23" rx="15" ry="12" fill="#0d0d0d"/>
      <ellipse cx="36" cy="13" rx="10" ry="9" fill="#0d0d0d"/>
      <ellipse cx="27" cy="25" rx="10" ry="9" fill="#f0f0f0"/>
      <ellipse cx="35" cy="16" rx="6" ry="5.5" fill="#f0f0f0"/>
      <ellipse cx="36" cy="17" rx="3.5" ry="2.5" fill="#cc1800"/>
      <path d="M44,10 L62,12 Q62,21 58,23 Q52,21 44,19Z" fill="#d86800"/>
      <path d="M44,10 L62,12 L62,14.5 Q55,13 44,12Z" fill="#aa4800"/>
      <circle cx="40" cy="11" r="3.2" fill="#0058b8"/>
      <circle cx="40" cy="11" r="2.1" fill="#0d0d0d"/>
      <circle cx="40.6" cy="10.4" r=".6" fill="white"/>
      <path d="M14,23 Q6,18 2,23 Q6,29 12,27Z" fill="#0d0d0d"/>
      <path d="M13,23 L2,21 L3,27 L13,25Z" fill="#cc1800"/>
    </svg>
  ),
  "Hoatzin": ({sz}) => (
    <svg width={sz*1.45} height={sz} viewBox="0 0 52 38">
      <ellipse cx="27" cy="23" rx="15" ry="11" fill="#7a5828"/>
      <ellipse cx="38" cy="14" rx="10" ry="8" fill="#6a4a18"/>
      {[14,18,22,26,30,34].map((x,i)=>(<line key={i} x1={x} y1={19} x2={x-2} y2={30} stroke="#3a2008" strokeWidth=".8"/>))}
      {[30,34,38,42,46].map((x,i)=>(<line key={i} x1={x} y1={12} x2={x-2+i*.5} y2={2} stroke="#c09840" strokeWidth="1.5" strokeLinecap="round"/>))}
      <ellipse cx="40" cy="14" rx="6" ry="5" fill="#3a70c8"/>
      <circle cx="42" cy="12.5" r="2.2" fill="#cc1800"/><circle cx="42" cy="12.5" r="1.1" fill="#111"/>
      <path d="M46,14 L53,15 L46,16Z" fill="#2a1808"/>
      <path d="M14,23 Q6,18 2,23 Q5,29 13,27Z" fill="#6a4818"/>
      <ellipse cx="22" cy="25" rx="9" ry="7" fill="#c8a860"/>
    </svg>
  ),
  "Roadrunner": ({sz}) => (
    <svg width={sz*1.9} height={sz*.82} viewBox="0 0 66 30">
      <ellipse cx="33" cy="18" rx="17" ry="10" fill="#5a4020"/>
      <ellipse cx="46" cy="12" rx="11" ry="8" fill="#6a5030"/>
      {[[25,14],[31,12],[38,16],[29,20],[40,20]].map(([x,y],i)=>(
        <path key={i} d={`M${x},${y-2} L${x-1},${y+3}`} stroke="#e8e0c0" strokeWidth=".8"/>
      ))}
      {[42,46,50,54,58].map((x,i)=>(<line key={i} x1={x} y1={10} x2={x+i*.5} y2={2} stroke="#2a1808" strokeWidth="1.5" strokeLinecap="round"/>))}
      <path d="M48,11 Q52,9 54,12" stroke="#004ab0" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      <path d="M48,12.5 Q52,10.5 54,13.5" stroke="#cc3800" strokeWidth="1" fill="none" strokeLinecap="round"/>
      <path d="M54,12 L68,13 L54,14Z" fill="#2a1808"/>
      <path d="M18,18 L2,12 M18,19 L2,19 M18,20 L2,26" stroke="#3a2808" strokeWidth="2" strokeLinecap="round"/>
      <line x1="27" y1="28" x2="25" y2="34" stroke="#7a6040" strokeWidth="1.5" strokeLinecap="round"/>
      <line x1="35" y1="28" x2="37" y2="34" stroke="#7a6040" strokeWidth="1.5" strokeLinecap="round"/>
      <circle cx="51" cy="11" r="2.4" fill="#e8c800"/><circle cx="51" cy="11" r="1.3" fill="#111"/>
    </svg>
  ),
  "Elf Owl": ({sz}) => (
    <svg width={sz*.82} height={sz} viewBox="0 0 30 38">
      <ellipse cx="15" cy="23" rx="11" ry="13" fill="#7a6040"/>
      <ellipse cx="15" cy="13" rx="9" ry="8" fill="#6a5030"/>
      {[[11,17,1.6,1],[19,17,1.5,.9],[13,23,1.5,1],[17,25,1.6,1],[15,19,1.4,.9]].map(([x,y,rx,ry],i)=>(
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="#e8d8a8" opacity=".7"/>
      ))}
      <path d="M10,9.5 Q12.5,8 15,9.5" stroke="#e8e0d8" strokeWidth="1.2" fill="none"/>
      <path d="M15,9.5 Q17.5,8 20,9.5" stroke="#e8e0d8" strokeWidth="1.2" fill="none"/>
      <circle cx="11.5" cy="12" r="3" fill="#d8b800"/><circle cx="18.5" cy="12" r="3" fill="#d8b800"/>
      <circle cx="11.5" cy="12" r="1.8" fill="#111"/><circle cx="18.5" cy="12" r="1.8" fill="#111"/>
      <circle cx="12.2" cy="11.3" r=".55" fill="white"/><circle cx="19.2" cy="11.3" r=".55" fill="white"/>
      <path d="M13,15 L17,15 L15,17.5Z" fill="#b89020"/>
    </svg>
  ),
  "Cactus Wren": ({sz}) => (
    <svg width={sz*1.35} height={sz*.82} viewBox="0 0 48 30">
      <ellipse cx="27" cy="17" rx="13" ry="10" fill="#7a5828"/>
      <ellipse cx="38" cy="11" rx="9" ry="7" fill="#8a6838"/>
      <path d="M31,7 Q38,5 44,7" stroke="#e8e0d0" strokeWidth="1.5" fill="none" strokeLinecap="round"/>
      {[[23,19],[27,21],[31,19],[25,23],[29,23]].map(([x,y],i)=>(
        <circle key={i} cx={x} cy={y} r="1.3" fill="#2a1808"/>
      ))}
      {[16,18,20,22].map((y,i)=>(<path key={i} d={`M14,${y} Q18,${y-1} 25,${y}`} stroke="#2a1808" strokeWidth=".7" fill="none"/>))}
      <path d="M44,9 L55,10 Q55,12.5 50,12.5 Q46,12 44,11Z" fill="#2a1808"/>
      <path d="M15,17 Q7,13 3,17 Q7,23 14,21Z" fill="#6a4818"/>
      <path d="M15,15 L3,8" stroke="#5a3808" strokeWidth="2.5" strokeLinecap="round"/>
      <line x1="7" y1="10" x2="9" y2="12.5" stroke="#e8e0d0" strokeWidth=".8"/>
      <circle cx="40" cy="10" r="1.9" fill="#aa1800"/><circle cx="40" cy="10" r="1" fill="#111"/>
    </svg>
  ),
  "Lappet-faced Vulture": ({sz}) => (
    <svg width={sz*2.1} height={sz*1.2} viewBox="0 0 74 46">
      <ellipse cx="37" cy="29" rx="17" ry="13" fill="#1e1008"/>
      <path d="M22,27 Q7,18 2,23 Q4,33 13,31 Q17,30 22,28Z" fill="#1e1008"/>
      <path d="M22,29 Q9,35 5,41 Q13,41 18,33 Q20,31 22,31Z" fill="#2a1808"/>
      <path d="M52,27 Q67,18 72,23 Q70,33 61,31 Q57,30 52,28Z" fill="#1e1008"/>
      <path d="M52,29 Q65,35 69,41 Q61,41 56,33 Q54,31 52,31Z" fill="#2a1808"/>
      <ellipse cx="37" cy="31" rx="11" ry="9" fill="#d8d0c0"/>
      <ellipse cx="37" cy="23" rx="9" ry="4.5" fill="#e8e0d0"/>
      <ellipse cx="52" cy="15" rx="10" ry="8" fill="#c81818"/>
      <path d="M44,17 Q40,21 42,26" stroke="#aa0808" strokeWidth="2.2" fill="none"/>
      <path d="M60,17 Q64,21 62,26" stroke="#aa0808" strokeWidth="2.2" fill="none"/>
      <path d="M58,12 L70,16 Q68,21 64,19 Q60,17 58,15Z" fill="#b89020"/>
      <circle cx="54" cy="12" r="2.7" fill="#d8c800"/><circle cx="54" cy="12" r="1.5" fill="#111"/><circle cx="54.6" cy="11.3" r=".55" fill="white"/>
      <path d="M22,29 L7,27 L9,35 L22,33Z" fill="#1e1008"/>
    </svg>
  ),
};

function BirdSVG({ name, sz }) {
  const C = BIRD_SVGS[name];
  if (!C) return (
    <svg width={sz*1.2} height={sz*.72} viewBox="0 0 44 26">
      <ellipse cx="25" cy="14" rx="12" ry="8" fill="#888"/>
      <ellipse cx="35" cy="9" rx="7.5" ry="6" fill="#888"/>
      <path d="M15,14 Q6,10 2,14 Q6,20 13,18Z" fill="#777"/>
      <path d="M14,14 L2,12 L3,18 L14,16Z" fill="#777"/>
      <path d="M40,9 L46,10 L40,11Z" fill="#c89820"/>
      <circle cx="37" cy="8.5" r="1.6" fill="#111"/><circle cx="37.5" cy="8" r=".5" fill="white"/>
    </svg>
  );
  return <C sz={sz}/>;
}

// ─── DRAMATIC LANDSCAPE ───────────────────────────────────────────────────────
function PolarLandscape({ sky, tod }) {
  const W = WORLD_W, H = WORLD_H;
  // 6 layers of depth
  const peaks = [
    // Layer 1 - very distant, hazy peaks
    `M0,${H*.48} C200,${H*.25} 340,${H*.36} 500,${H*.28} C660,${H*.18} 800,${H*.32} 960,${H*.22} C1120,${H*.12} 1260,${H*.26} 1440,${H*.16} C1600,${H*.06} 1740,${H*.20} 1920,${H*.12} C2080,${H*.02} 2220,${H*.18} 2400,${H*.10} C2560,${H*.00} 2700,${H*.15} 2900,${H*.08} C3040,${H*.02} 3150,${H*.12} ${W},${H*.10} L${W},${H} L0,${H}Z`,
    // Layer 2 - mid mountains
    `M0,${H*.55} C180,${H*.35} 300,${H*.48} 460,${H*.38} C620,${H*.27} 760,${H*.42} 920,${H*.32} C1080,${H*.22} 1200,${H*.38} 1380,${H*.28} C1560,${H*.18} 1700,${H*.34} 1860,${H*.25} C2020,${H*.15} 2160,${H*.32} 2340,${H*.22} C2500,${H*.12} 2640,${H*.30} 2800,${H*.20} C2960,${H*.10} 3080,${H*.26} ${W},${H*.18} L${W},${H} L0,${H}Z`,
    // Layer 3 - foreground crags
    `M0,${H*.68} C150,${H*.52} 280,${H*.62} 440,${H*.52} C600,${H*.42} 740,${H*.58} 900,${H*.48} C1060,${H*.38} 1200,${H*.55} 1360,${H*.46} C1520,${H*.36} 1660,${H*.54} 1820,${H*.44} C1980,${H*.34} 2120,${H*.52} 2280,${H*.42} C2440,${H*.32} 2580,${H*.50} 2740,${H*.40} C2900,${H*.30} 3040,${H*.48} ${W},${H*.38} L${W},${H} L0,${H}Z`,
  ];
  // Fjord water
  const fjord = `M0,${H*.78} C300,${H*.74} 600,${H*.80} 900,${H*.76} C1200,${H*.72} 1500,${H*.78} 1800,${H*.74} C2100,${H*.70} 2400,${H*.77} 2700,${H*.73} C2900,${H*.70} 3050,${H*.75} ${W},${H*.72} L${W},${H} L0,${H}Z`;
  // Ice shelf / foreground ground
  const shelf = `M0,${H*.84} C400,${H*.80} 800,${H*.86} 1200,${H*.82} C1600,${H*.78} 2000,${H*.85} 2400,${H*.81} C2700,${H*.77} 2950,${H*.83} ${W},${H*.80} L${W},${H} L0,${H}Z`;

  // Icebergs in fjord
  const icebergs = [[200,H*.73,30,22],[550,H*.74,18,14],[900,H*.72,40,28],[1400,H*.73,22,16],[1900,H*.71,36,25],[2400,H*.73,28,20],[2800,H*.72,20,15],[3100,H*.73,32,24]];
  // Spruce trees
  const trees = [120,240,380,510,650,800,960,1110,1280,1440,1620,1790,1960,2140,2320,2500,2680,2860,3050].map((x,i)=>{
    const h2=55+Math.sin(i*2.4)*22; const y=H*.78-h2; return {x,y,h:h2,i};
  });
  // Snow details on ground
  const snowBumps = [160,420,700,980,1260,1540,1820,2100,2380,2660,2940,3120].map((x,i)=>({x,y:H*.82,rx:40+i%3*18,ry:10+i%2*4}));

  return (
    <svg width={W} height={H} style={{position:"absolute",bottom:0,left:0,display:"block",userSelect:"none"}}>
      <defs>
        <linearGradient id="pSky" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={sky.top}/><stop offset="55%" stopColor={sky.mid}/><stop offset="100%" stopColor={sky.bot}/>
        </linearGradient>
        <linearGradient id="pm1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#8ab8d8" stopOpacity=".25"/><stop offset="100%" stopColor="#5a8aa8" stopOpacity=".2"/></linearGradient>
        <linearGradient id="pm2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#5a8aa8"/><stop offset="100%" stopColor="#3a6888"/></linearGradient>
        <linearGradient id="pm3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4a7898"/><stop offset="100%" stopColor="#2a5878"/></linearGradient>
        <linearGradient id="pFjord" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0a2848"/><stop offset="100%" stopColor="#061828"/></linearGradient>
        <linearGradient id="pShelf" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c8dce8"/><stop offset="100%" stopColor="#98b8cc"/></linearGradient>
        <radialGradient id="pSun" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={sky.sunR} stopOpacity="1"/><stop offset="60%" stopColor={sky.sunR} stopOpacity=".45"/><stop offset="100%" stopColor={sky.sunR} stopOpacity="0"/></radialGradient>
        <filter id="haze"><feGaussianBlur stdDeviation="3"/></filter>
        <filter id="haze2"><feGaussianBlur stdDeviation="1.5"/></filter>
        <filter id="bigBlur"><feGaussianBlur stdDeviation="7"/></filter>
        <linearGradient id="aurGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgba(40,220,140,0)" /><stop offset="40%" stopColor="rgba(40,220,140,0.07)"/><stop offset="100%" stopColor="rgba(40,220,140,0)"/></linearGradient>
        <linearGradient id="aurGrad2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgba(80,140,255,0)"/><stop offset="40%" stopColor="rgba(80,140,255,0.05)"/><stop offset="100%" stopColor="rgba(80,140,255,0)"/></linearGradient>
      </defs>

      {/* Sky */}
      <rect width={W} height={H} fill="url(#pSky)"/>

      {/* Stars */}
      {sky.stars && Array.from({length:120},(_,i)=>(
        <circle key={i} cx={(i*839+100)%W} cy={(i*317+30)%230} r={i%8===0?1.4:i%3===0?1:0.6} fill="white" opacity={.25+((i*137)%100)/300}/>
      ))}

      {/* Moon */}
      {sky.moon && <><ellipse cx={400} cy={65} rx={18} ry={18} fill="#f0f0e0" opacity={.92}/><ellipse cx={409} cy={61} rx={14} ry={14} fill={sky.mid} opacity={.95}/></>}

      {/* Aurora */}
      {(tod==="night"||tod==="evening"||tod==="dawn") && <>
        <ellipse cx={800} cy={160} rx={700} ry={100} fill="url(#aurGrad)" filter="url(#bigBlur)"/>
        <ellipse cx={2000} cy={130} rx={900} ry={110} fill="url(#aurGrad2)" filter="url(#bigBlur)"/>
        <ellipse cx={3000} cy={180} rx={600} ry={90} fill="url(#aurGrad)" filter="url(#bigBlur)" opacity={.7}/>
      </>}

      {/* Sun glow */}
      {sky.sunY < 100 && tod!=="night" && <><ellipse cx={1800} cy={sky.sunY} rx={80} ry={80} fill="url(#pSun)" filter="url(#bigBlur)" opacity={.55}/><ellipse cx={1800} cy={sky.sunY} rx={22} ry={22} fill={sky.sunR} opacity={.9}/></>}

      {/* Mountain layers */}
      <path d={peaks[0]} fill="url(#pm1)" filter="url(#haze)"/>
      <path d={peaks[1]} fill="url(#pm2)" opacity={.78}/>
      {/* Snow caps on layer 2 */}
      {[[500,H*.28],[960,H*.22],[1440,H*.16],[1920,H*.12],[2400,H*.10],[2900,H*.08]].map(([cx,cy],i)=>(
        <ellipse key={i} cx={cx} cy={cy} rx={60+i*5} ry={18+i*2} fill="rgba(220,238,255,0.85)" filter="url(#haze2)"/>
      ))}
      <path d={peaks[2]} fill="url(#pm3)" opacity={.88}/>
      {/* Snow caps on layer 3 */}
      {[[460,H*.52],[920,H*.48],[1380,H*.46],[1860,H*.44],[2340,H*.42],[2800,H*.40]].map(([cx,cy],i)=>(
        <ellipse key={i} cx={cx} cy={cy} rx={44} ry={13} fill="rgba(215,235,255,0.82)" filter="url(#haze2)"/>
      ))}

      {/* Spruce trees */}
      {trees.map(({x,y,h:th,i})=>(
        <g key={i} opacity={.9}>
          <rect x={x-3} y={y+th-12} width={6} height={14} fill="#1a0e06"/>
          <polygon points={`${x},${y} ${x-16},${y+th*.42} ${x+16},${y+th*.42}`} fill="#1a4028"/>
          <polygon points={`${x},${y+th*.18} ${x-22},${y+th*.55} ${x+22},${y+th*.55}`} fill="#1a4028" opacity={.9}/>
          <polygon points={`${x},${y+th*.38} ${x-26},${y+th*.78} ${x+26},${y+th*.78}`} fill="#1a4028" opacity={.8}/>
          <polygon points={`${x},${y} ${x-8},${y+th*.22} ${x+8},${y+th*.22}`} fill="rgba(212,235,252,0.78)"/>
          <polygon points={`${x},${y+th*.18} ${x-12},${y+th*.42} ${x+12},${y+th*.42}`} fill="rgba(212,235,252,0.55)"/>
        </g>
      ))}

      {/* Fjord */}
      <path d={fjord} fill="url(#pFjord)"/>
      {/* Fjord reflections */}
      {[0,1,2,3,4,5].map(i=>(
        <line key={i} x1={200+i*500} y1={H*.76+i*1.5} x2={420+i*500} y2={H*.77+i*1.5} stroke="rgba(120,180,220,0.2)" strokeWidth="1.2"/>
      ))}

      {/* Icebergs */}
      {icebergs.map(([x,y,rx,ry],i)=>(
        <g key={i}>
          <ellipse cx={x} cy={y} rx={rx} ry={ry} fill="rgba(200,228,245,0.9)"/>
          <ellipse cx={x} cy={y+ry*.6} rx={rx*.7} ry={ry*.4} fill="rgba(180,215,235,0.6)"/>
          <path d={`M${x-rx*.5},${y} L${x},${y-ry*1.4} L${x+rx*.5},${y}`} fill="rgba(220,240,255,0.88)"/>
        </g>
      ))}

      {/* Ice shelf / foreground */}
      <path d={shelf} fill="url(#pShelf)"/>
      {/* Snow texture bumps */}
      {snowBumps.map(({x,y,rx,ry},i)=>(
        <ellipse key={i} cx={x} cy={y} rx={rx} ry={ry} fill="rgba(255,255,255,0.25)"/>
      ))}
      {/* Cracks in ice */}
      {[300,700,1100,1500,1900,2300,2700,3050].map((x,i)=>(
        <path key={i} d={`M${x},${H*.82} Q${x+30},${H*.84} ${x+60},${H*.81}`} stroke="rgba(100,150,190,0.35)" strokeWidth=".8" fill="none"/>
      ))}

      {/* Time overlay */}
      <rect width={W} height={H} fill={sky.haze}/>
    </svg>
  );
}

function TemperateLandscape({ sky, tod }) {
  const W = WORLD_W, H = WORLD_H;
  const hills = [
    `M0,${H*.52} C200,${H*.30} 380,${H*.42} 580,${H*.32} C780,${H*.22} 960,${H*.38} 1160,${H*.28} C1360,${H*.18} 1540,${H*.35} 1740,${H*.25} C1940,${H*.15} 2120,${H*.33} 2320,${H*.23} C2520,${H*.13} 2700,${H*.31} 2900,${H*.21} C3050,${H*.12} 3140,${H*.28} ${W},${H*.20} L${W},${H} L0,${H}Z`,
    `M0,${H*.64} C250,${H*.46} 450,${H*.58} 650,${H*.48} C850,${H*.38} 1050,${H*.55} 1250,${H*.45} C1450,${H*.35} 1650,${H*.52} 1850,${H*.42} C2050,${H*.32} 2250,${H*.50} 2450,${H*.40} C2650,${H*.30} 2850,${H*.48} 3050,${H*.38} C3150,${H*.28} 3180,${H*.44} ${W},${H*.35} L${W},${H} L0,${H}Z`,
    `M0,${H*.76} C300,${H*.62} 550,${H*.72} 800,${H*.62} C1050,${H*.52} 1300,${H*.68} 1550,${H*.58} C1800,${H*.48} 2050,${H*.65} 2300,${H*.55} C2550,${H*.45} 2800,${H*.63} 3050,${H*.53} C3150,${H*.43} 3180,${H*.60} ${W},${H*.50} L${W},${H} L0,${H}Z`,
  ];
  const river = `M0,${H*.82} C250,${H*.80} 400,${H*.83} 600,${H*.80} C800,${H*.77} 900,${H*.81} 1100,${H*.78} C1300,${H*.75} 1500,${H*.80} 1700,${H*.77} C1900,${H*.74} 2100,${H*.79} 2300,${H*.76} C2500,${H*.73} 2700,${H*.78} 2900,${H*.75} C3050,${H*.72} 3150,${H*.77} ${W},${H*.74} L${W},${H} L0,${H}Z`;
  const ground = `M0,${H*.86} C350,${H*.82} 700,${H*.87} 1050,${H*.83} C1400,${H*.79} 1750,${H*.85} 2100,${H*.81} C2450,${H*.77} 2750,${H*.84} 3000,${H*.80} C3100,${H*.78} 3160,${H*.83} ${W},${H*.80} L${W},${H} L0,${H}Z`;

  // Dense forest - multiple tree types + sizes
  const bigTrees = [80,180,290,420,560,710,870,1040,1220,1410,1610,1820,2040,2270,2510,2760,3010].map((x,i)=>{
    const h2=70+Math.sin(i*1.9)*28; return {x,h:h2,y:H*.76-h2,canopy:30+Math.sin(i*2.3)*12,i};
  });
  const ferns = [140,280,430,590,760,940,1130,1340,1560,1790,2040,2300,2580,2870].map((x,i)=>({x,y:H*.82+2,w:16+i%3*5}));

  return (
    <svg width={W} height={H} style={{position:"absolute",bottom:0,left:0,display:"block",userSelect:"none"}}>
      <defs>
        <linearGradient id="tSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sky.top}/><stop offset="55%" stopColor={sky.mid}/><stop offset="100%" stopColor={sky.bot}/></linearGradient>
        <linearGradient id="th1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#4a6838" stopOpacity=".20"/><stop offset="100%" stopColor="#384a28" stopOpacity=".18"/></linearGradient>
        <linearGradient id="th2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#3a6028"/><stop offset="100%" stopColor="#284818"/></linearGradient>
        <linearGradient id="th3" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2a5020"/><stop offset="100%" stopColor="#1a3810"/></linearGradient>
        <linearGradient id="tRiver" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#1a5078"/><stop offset="100%" stopColor="#0e3050"/></linearGradient>
        <linearGradient id="tGround" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#2a5818"/><stop offset="100%" stopColor="#1a3e08"/></linearGradient>
        <radialGradient id="tSun" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={sky.sunR} stopOpacity="1"/><stop offset="60%" stopColor={sky.sunR} stopOpacity=".4"/><stop offset="100%" stopColor={sky.sunR} stopOpacity="0"/></radialGradient>
        <filter id="haze"><feGaussianBlur stdDeviation="3"/></filter>
        <filter id="haze2"><feGaussianBlur stdDeviation="1.5"/></filter>
        <filter id="bigBlur"><feGaussianBlur stdDeviation="8"/></filter>
      </defs>
      <rect width={W} height={H} fill="url(#tSky)"/>
      {sky.stars && Array.from({length:80},(_,i)=>(<circle key={i} cx={(i*739)%W} cy={(i*311)%180} r={i%5===0?1.2:.6} fill="white" opacity={.2+((i*137)%100)/350}/>))}
      {sky.moon && <><ellipse cx={500} cy={70} rx={16} ry={16} fill="#f0f0e0" opacity={.9}/><ellipse cx={508} cy={66} rx={13} ry={13} fill={sky.mid} opacity={.95}/></>}
      {sky.sunY<100 && tod!=="night" && <><ellipse cx={2200} cy={sky.sunY} rx={70} ry={70} fill="url(#tSun)" filter="url(#bigBlur)" opacity={.5}/><ellipse cx={2200} cy={sky.sunY} rx={20} ry={20} fill={sky.sunR} opacity={.88}/></>}
      {/* Mist in valleys */}
      {[300,900,1600,2300,2900].map((x,i)=>(<ellipse key={i} cx={x} cy={H*.65} rx={250} ry={35} fill="rgba(200,220,200,0.08)" filter="url(#haze)"/>))}
      <path d={hills[0]} fill="url(#th1)" filter="url(#haze)"/>
      <path d={hills[1]} fill="url(#th2)" opacity={.8}/>
      <path d={hills[2]} fill="url(#th3)" opacity={.9}/>
      {/* Deciduous trees - oak-like canopies */}
      {bigTrees.map(({x,y,h:th,canopy,i})=>(
        <g key={i} opacity={.92}>
          <rect x={x-4} y={y+th-15} width={8} height={17} fill="#2a1a08"/>
          <ellipse cx={x} cy={y+canopy} rx={canopy+8} ry={canopy+2} fill="#1a4a10" opacity={.7}/>
          <ellipse cx={x-10} cy={y+canopy-8} rx={canopy} ry={canopy-2} fill="#1e5212" opacity={.85}/>
          <ellipse cx={x+12} cy={y+canopy-5} rx={canopy-4} ry={canopy-2} fill="#184a0e" opacity={.8}/>
          <ellipse cx={x} cy={y+canopy-12} rx={canopy-6} ry={canopy-4} fill="#226016" opacity={.9}/>
        </g>
      ))}
      {/* Undergrowth ferns */}
      {ferns.map(({x,y,w},i)=>(
        <g key={i}>
          <path d={`M${x},${y} Q${x-w},${y-12} ${x-w*.6},${y}`} stroke="#1a5010" strokeWidth="1.5" fill="none"/>
          <path d={`M${x},${y} Q${x+w},${y-14} ${x+w*.7},${y}`} stroke="#1a5010" strokeWidth="1.5" fill="none"/>
          <path d={`M${x},${y} Q${x},${y-16} ${x+4},${y}`} stroke="#226018" strokeWidth="1.3" fill="none"/>
        </g>
      ))}
      {/* River */}
      <path d={river} fill="url(#tRiver)"/>
      {[0,1,2,3].map(i=>(<line key={i} x1={150+i*700} y1={H*.79+i*1.5} x2={380+i*700} y2={H*.80+i*1.5} stroke="rgba(100,180,220,0.2)" strokeWidth="1.2"/>))}
      <path d={ground} fill="url(#tGround)"/>
      {/* Ground flowers/patches */}
      {[200,500,900,1400,1900,2400,2900].map((x,i)=>(<ellipse key={i} cx={x} cy={H*.84} rx={30} ry={8} fill="rgba(255,220,80,0.18)"/>))}
      <rect width={W} height={H} fill={sky.haze}/>
    </svg>
  );
}

function TropicalLandscape({ sky, tod }) {
  const W = WORLD_W, H = WORLD_H;
  const canopy = `M0,${H*.38} C150,${H*.22} 300,${H*.32} 450,${H*.20} C600,${H*.10} 750,${H*.26} 900,${H*.16} C1050,${H*.06} 1200,${H*.22} 1350,${H*.14} C1500,${H*.04} 1650,${H*.20} 1800,${H*.12} C1950,${H*.02} 2100,${H*.18} 2250,${H*.10} C2400,${H*.02} 2550,${H*.18} 2700,${H*.10} C2850,${H*.02} 2980,${H*.16} ${W},${H*.10} L${W},${H} L0,${H}Z`;
  const midLayer = `M0,${H*.56} C200,${H*.40} 380,${H*.52} 560,${H*.42} C740,${H*.32} 920,${H*.48} 1100,${H*.38} C1280,${H*.28} 1460,${H*.46} 1640,${H*.36} C1820,${H*.26} 2000,${H*.44} 2180,${H*.34} C2360,${H*.24} 2540,${H*.42} 2720,${H*.32} C2900,${H*.22} 3040,${H*.40} ${W},${H*.32} L${W},${H} L0,${H}Z`;
  const ground = `M0,${H*.84} C350,${H*.80} 700,${H*.86} 1050,${H*.82} C1400,${H*.78} 1750,${H*.85} 2100,${H*.81} C2450,${H*.77} 2750,${H*.84} 3000,${H*.80} C3150,${H*.78} 3180,${H*.83} ${W},${H*.80} L${W},${H} L0,${H}Z`;
  const river = `M0,${H*.88} C300,${H*.85} 600,${H*.90} 900,${H*.87} C1200,${H*.84} 1500,${H*.89} 1800,${H*.86} C2100,${H*.83} 2400,${H*.88} 2700,${H*.85} C2950,${H*.82} 3100,${H*.87} ${W},${H*.84} L${W},${H} L0,${H}Z`;

  // Giant palms + emergent trees
  const palms = [100,260,440,640,860,1100,1360,1640,1940,2260,2600,2960].map((x,i)=>{
    const h2=90+Math.sin(i*1.7)*30; const lean=(i%3-1)*12; return {x,h:h2,lean,i};
  });
  // Hanging vines
  const vines = [180,380,600,850,1120,1410,1720,2050,2400,2780].map((x,i)=>({x,len:60+i%3*25,sw:40+i%4*15}));

  return (
    <svg width={W} height={H} style={{position:"absolute",bottom:0,left:0,display:"block",userSelect:"none"}}>
      <defs>
        <linearGradient id="trSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sky.top}/><stop offset="55%" stopColor={sky.mid}/><stop offset="100%" stopColor={sky.bot}/></linearGradient>
        <linearGradient id="trC" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0a3808" stopOpacity=".92"/><stop offset="100%" stopColor="#062808" stopOpacity=".88"/></linearGradient>
        <linearGradient id="trM" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0c4a0a"/><stop offset="100%" stopColor="#083808"/></linearGradient>
        <linearGradient id="trG" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#084008"/><stop offset="100%" stopColor="#052a05"/></linearGradient>
        <linearGradient id="trR" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#0a3028"/><stop offset="100%" stopColor="#061818"/></linearGradient>
        <radialGradient id="trSun" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={sky.sunR} stopOpacity="1"/><stop offset="60%" stopColor={sky.sunR} stopOpacity=".4"/><stop offset="100%" stopColor={sky.sunR} stopOpacity="0"/></radialGradient>
        <filter id="haze"><feGaussianBlur stdDeviation="3"/></filter>
        <filter id="bigBlur"><feGaussianBlur stdDeviation="8"/></filter>
        <linearGradient id="ffGrad" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="rgba(30,220,80,0)"/><stop offset="50%" stopColor="rgba(30,220,80,0.06)"/><stop offset="100%" stopColor="rgba(30,220,80,0)"/></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#trSky)"/>
      {sky.stars && Array.from({length:60},(_,i)=>(<circle key={i} cx={(i*839)%W} cy={(i*317)%160} r={i%5===0?1.2:.6} fill="white" opacity={.2+((i*137)%100)/350}/>))}
      {sky.moon && <><ellipse cx={600} cy={60} rx={15} ry={15} fill="#f0f0e0" opacity={.85}/><ellipse cx={608} cy={56} rx={12} ry={12} fill={sky.mid} opacity={.92}/></>}
      {sky.sunY<100 && tod!=="night" && <><ellipse cx={1600} cy={sky.sunY} rx={65} ry={65} fill="url(#trSun)" filter="url(#bigBlur)" opacity={.48}/><ellipse cx={1600} cy={sky.sunY} rx={18} ry={18} fill={sky.sunR} opacity={.86}/></>}
      {/* Heat shimmer / humidity haze */}
      {[400,900,1500,2100,2700].map((x,i)=>(<ellipse key={i} cx={x} cy={H*.48} rx={300} ry={50} fill="rgba(20,100,30,0.12)" filter="url(#haze)"/>))}
      {/* Fireflies at dusk/night */}
      {(tod==="evening"||tod==="night"||tod==="dusk") && Array.from({length:25},(_,i)=>(
        <circle key={i} cx={(i*613+100)%W} cy={H*.5+(i*317)%200} r={2} fill="#88ff44" opacity={.5+((i*137)%100)/200}/>
      ))}
      <path d={canopy} fill="url(#trC)"/>
      <path d={midLayer} fill="url(#trM)" opacity={.92}/>
      {/* Giant emergent tree trunks */}
      {palms.map(({x,h:th,lean,i})=>(
        <g key={i}>
          <path d={`M${x},${H*.84} Q${x+lean*2},${H*.84-th*.5} ${x+lean*4},${H*.84-th}`} stroke="#1a2a10" strokeWidth="10" fill="none" strokeLinecap="round"/>
          <path d={`M${x},${H*.84} Q${x+lean*2},${H*.84-th*.5} ${x+lean*4},${H*.84-th}`} stroke="#2a3a18" strokeWidth="7" fill="none" strokeLinecap="round"/>
          {/* Fronds */}
          {[-50,-30,-15,0,15,30,50].map((a,j)=>(
            <path key={j} d={`M${x+lean*4},${H*.84-th} Q${x+lean*4+Math.cos(a*Math.PI/180)*45},${H*.84-th-Math.sin(Math.abs(a)*Math.PI/180)*25} ${x+lean*4+Math.cos(a*Math.PI/180)*80},${H*.84-th+Math.sin(Math.abs(a)*0.03)*30}`} stroke="#0a4808" strokeWidth="3" fill="none" strokeLinecap="round"/>
          ))}
        </g>
      ))}
      {/* Hanging vines */}
      {vines.map(({x,len,sw},i)=>(
        <path key={i} d={`M${x},${H*.38} Q${x+sw*.3},${H*.38+len*.5} ${x+sw*.1},${H*.38+len}`} stroke="#184a10" strokeWidth="1.5" fill="none" opacity={.6}/>
      ))}
      <path d={ground} fill="url(#trG)"/>
      <path d={river} fill="url(#trR)"/>
      {[0,1,2].map(i=>(<line key={i} x1={200+i*900} y1={H*.86+i*1} x2={450+i*900} y2={H*.87+i*1} stroke="rgba(80,160,120,0.18)" strokeWidth="1"/>))}
      {/* Jungle floor foliage */}
      {[100,350,650,1000,1400,1800,2250,2700,3100].map((x,i)=>(
        <g key={i}>
          <path d={`M${x},${H*.84} Q${x-28},${H*.76} ${x-8},${H*.84}`} stroke="#0a5010" strokeWidth="4" fill="none" strokeLinecap="round"/>
          <path d={`M${x},${H*.84} Q${x+32},${H*.75} ${x+10},${H*.84}`} stroke="#0e5a12" strokeWidth="4" fill="none" strokeLinecap="round"/>
          <path d={`M${x},${H*.84} Q${x+5},${H*.72} ${x+12},${H*.84}`} stroke="#0c4e0e" strokeWidth="3.5" fill="none" strokeLinecap="round"/>
        </g>
      ))}
      <rect width={W} height={H} fill={sky.haze}/>
    </svg>
  );
}

function DesertLandscape({ sky, tod }) {
  const W = WORLD_W, H = WORLD_H;
  // Towering mesa formations
  const mesa1 = `M0,${H*.58} C80,${H*.58} 80,${H*.28} 140,${H*.28} L200,${H*.28} C260,${H*.28} 260,${H*.58} ${W*.1},${H*.58} Z`;
  const mesas = [
    { x:0,   top:H*.30, w:220 },{ x:300,  top:H*.22, w:180 },{ x:580,  top:H*.35, w:260 },
    { x:920,  top:H*.18, w:200 },{ x:1200, top:H*.28, w:300 },{ x:1580, top:H*.20, w:220 },
    { x:1880, top:H*.32, w:280 },{ x:2240, top:H*.16, w:240 },{ x:2560, top:H*.26, w:200 },
    { x:2840, top:H*.22, w:260 },{ x:3080, top:H*.30, w:200 },
  ];
  const dunes = [
    `M0,${H*.72} C250,${H*.62} 500,${H*.76} 750,${H*.65} C1000,${H*.55} 1250,${H*.70} 1500,${H*.60} C1750,${H*.50} 2000,${H*.67} 2250,${H*.57} C2500,${H*.47} 2750,${H*.65} 3000,${H*.55} C3100,${H*.48} 3160,${H*.62} ${W},${H*.55} L${W},${H} L0,${H}Z`,
    `M0,${H*.82} C300,${H*.78} 600,${H*.85} 900,${H*.80} C1200,${H*.75} 1500,${H*.83} 1800,${H*.78} C2100,${H*.73} 2400,${H*.82} 2700,${H*.77} C2950,${H*.72} 3100,${H*.80} ${W},${H*.76} L${W},${H} L0,${H}Z`,
  ];
  // Cacti
  const cacti = [60,240,480,740,1020,1330,1660,2010,2380,2770,3000].map((x,i)=>({x,h:50+Math.sin(i*2.1)*22,i}));

  return (
    <svg width={W} height={H} style={{position:"absolute",bottom:0,left:0,display:"block",userSelect:"none"}}>
      <defs>
        <linearGradient id="dSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={sky.top}/><stop offset="55%" stopColor={sky.mid}/><stop offset="100%" stopColor={sky.bot}/></linearGradient>
        <linearGradient id="dMesa" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c87830"/><stop offset="100%" stopColor="#8a4818"/></linearGradient>
        <linearGradient id="dDune1" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#d8a050"/><stop offset="100%" stopColor="#b07830"/></linearGradient>
        <linearGradient id="dDune2" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor="#c09040"/><stop offset="100%" stopColor="#a06828"/></linearGradient>
        <radialGradient id="dSun" cx="50%" cy="50%" r="50%"><stop offset="0%" stopColor={sky.sunR} stopOpacity="1"/><stop offset="55%" stopColor={sky.sunR} stopOpacity=".5"/><stop offset="100%" stopColor={sky.sunR} stopOpacity="0"/></radialGradient>
        <filter id="haze"><feGaussianBlur stdDeviation="3.5"/></filter>
        <filter id="bigBlur"><feGaussianBlur stdDeviation="9"/></filter>
        <linearGradient id="dShadow" x1="0" y1="0" x2="1" y2="0"><stop offset="0%" stopColor="rgba(0,0,0,0.35)"/><stop offset="100%" stopColor="rgba(0,0,0,0)"/></linearGradient>
      </defs>
      <rect width={W} height={H} fill="url(#dSky)"/>
      {sky.stars && Array.from({length:100},(_,i)=>(<circle key={i} cx={(i*839)%W} cy={(i*317)%200} r={i%6===0?1.3:.6} fill="white" opacity={.25+((i*137)%100)/280}/>))}
      {sky.moon && <><ellipse cx={2600} cy={70} rx={16} ry={16} fill="#f0f0e0" opacity={.88}/><ellipse cx={2608} cy={66} rx={13} ry={13} fill={sky.mid} opacity={.92}/></>}
      {/* Blazing sun */}
      {sky.sunY<100 && tod!=="night" && <>
        <ellipse cx={2400} cy={sky.sunY} rx={100} ry={100} fill="url(#dSun)" filter="url(#bigBlur)" opacity={.65}/>
        <ellipse cx={2400} cy={sky.sunY} rx={28} ry={28} fill={sky.sunR} opacity={.95}/>
        {/* Sun rays */}
        {tod==="midday" && Array.from({length:12},(_,i)=>{
          const a=i*30*Math.PI/180;
          return <line key={i} x1={2400+Math.cos(a)*32} y1={sky.sunY+Math.sin(a)*32} x2={2400+Math.cos(a)*55} y2={sky.sunY+Math.sin(a)*55} stroke="rgba(255,250,200,0.5)" strokeWidth="1.5"/>;
        })}
      </>}
      {/* Heat shimmer */}
      {tod!=="night" && tod!=="evening" && [300,800,1400,2000,2600].map((x,i)=>(
        <ellipse key={i} cx={x} cy={H*.85} rx={300} ry={20} fill="rgba(255,220,120,0.10)" filter="url(#haze)"/>
      ))}
      {/* Distant hazy mesas */}
      {mesas.map(({x,top,w},i)=>(
        <g key={i}>
          <rect x={x} y={top} width={w} height={H-top} fill="url(#dMesa)" opacity={i<5?.5:.75}/>
          <rect x={x} y={top} width={w} height={8} fill="rgba(220,160,80,0.6)"/>
          <rect x={x} y={top} width={w*.35} height={H-top} fill="url(#dShadow)" opacity={.5}/>
          {/* Stratification lines */}
          {[H*.35,H*.42,H*.50,H*.58].filter(y=>y>top+10).map((y,j)=>(
            <line key={j} x1={x} y1={y} x2={x+w} y2={y} stroke="rgba(100,40,10,0.35)" strokeWidth="1.2"/>
          ))}
        </g>
      ))}
      {/* Sand dunes */}
      <path d={dunes[0]} fill="url(#dDune1)"/>
      <path d={dunes[1]} fill="url(#dDune2)"/>
      {/* Dune ridges (light edges) */}
      {[130,450,820,1240,1700,2200,2720].map((x,i)=>(
        <path key={i} d={`M${x},${H*.72-i*2} Q${x+180},${H*.68-i*2} ${x+360},${H*.73-i*2}`} stroke="rgba(255,230,160,0.45)" strokeWidth="1.2" fill="none"/>
      ))}
      {/* Cacti */}
      {cacti.map(({x,h:th,i})=>(
        <g key={i}>
          <rect x={x-5} y={H*.82-th} width={10} height={th} rx="4" fill="#486018"/>
          {/* Arms */}
          {i%2===0 && <>
            <rect x={x-18} y={H*.82-th*.65} width={14} height={7} rx="3" fill="#486018"/>
            <rect x={x-18} y={H*.82-th*.65-22} width={7} height={22} rx="3" fill="#486018"/>
          </>}
          {i%2!==0 && <>
            <rect x={x+9} y={H*.82-th*.55} width={14} height={7} rx="3" fill="#486018"/>
            <rect x={x+16} y={H*.82-th*.55-18} width={7} height={18} rx="3" fill="#486018"/>
          </>}
          {/* Spines */}
          {[0,1,2,3].map(j=>(<line key={j} x1={x} y1={H*.82-th*.2-j*th*.18} x2={x-8} y2={H*.82-th*.2-j*th*.18-4} stroke="#c8c090" strokeWidth=".7"/>))}
        </g>
      ))}
      {/* Scattered rocks */}
      {[180,460,780,1120,1500,1920,2380,2860].map((x,i)=>(
        <ellipse key={i} cx={x} cy={H*.84} rx={12+i%3*8} ry={6+i%2*3} fill="#7a5030" opacity={.8}/>
      ))}
      <rect width={W} height={H} fill={sky.haze}/>
    </svg>
  );
}

function Landscape({ biomeKey, tod }) {
  const sky = TIME_SKY[tod];
  if (biomeKey==="polar")    return <PolarLandscape sky={sky} tod={tod}/>;
  if (biomeKey==="temperate") return <TemperateLandscape sky={sky} tod={tod}/>;
  if (biomeKey==="tropical")  return <TropicalLandscape sky={sky} tod={tod}/>;
  return <DesertLandscape sky={sky} tod={tod}/>;
}

// ─── MAIN APP ─────────────────────────────────────────────────────────────────
export default function WildLens() {
  const [biomeKey, setBiomeKey] = useState("polar");
  const [locLabel, setLocLabel] = useState("Norway");
  const [locLoading, setLocLoading] = useState(false);
  const [score, setScore] = useState(0);
  const [streak, setStreak] = useState(0);
  const [captured, setCaptured] = useState([]);
  const [targeting, setTargeting] = useState(null);
  const [aiRes, setAiRes] = useState(null);
  const [loading, setLoading] = useState(false);
  const [showJournal, setShowJournal] = useState(false);
  const [worldX, setWorldX] = useState(0);
  const [toast, setToast] = useState(null);
  const [tod, setTod] = useState("morning");
  const [hour, setHour] = useState(9);
  const [hoverBirdId, setHoverBirdId] = useState(null);

  const birdData = useRef([]);
  const [birdTick, setBirdTick] = useState(0);
  const rafRef = useRef(null);
  const worldXRef = useRef(0);
  const dragging = useRef(false);
  const dragStartX = useRef(0);
  const worldStartX = useRef(0);
  const touchStartX = useRef(0);

  useEffect(() => {
    const h = new Date().getHours();
    setHour(h); setTod(getTimeOfDay(h));
  }, []);

  const spawnBirds = useCallback((bk) => {
    const b = BIOMES[bk];
    const out = [];
    b.birds.forEach((bird, i) => {
      const cnt = bird.rarity==="common"?3:bird.rarity==="uncommon"?2:1;
      for (let j=0; j<cnt; j++) {
        const dir = j%2===0?1:-1;
        out.push({
          ...bird, id:`${bk}-${i}-${j}`,
          x:100+Math.random()*(WORLD_W-200),
          y:55+Math.random()*270,
          vx:dir*bird.speed*(0.55+Math.random()*.9),
          vy:(Math.random()-.5)*bird.speed*.42,
          bob:Math.random()*Math.PI*2,
          captured:false, flip:dir<0,
          // Each bird gets a random "hide" phase - sometimes perches still
          restTimer: Math.random()*8,
          resting: Math.random()<.25,
        });
      }
    });
    birdData.current = out;
    setBirdTick(t=>t+1);
  }, []);

  useEffect(()=>{ spawnBirds(biomeKey); },[biomeKey]);

  useEffect(()=>{
    let frame=0;
    function tick(){
      rafRef.current=requestAnimationFrame(tick);
      birdData.current.forEach(b=>{
        if(b.captured) return;
        // Rest behavior - birds occasionally perch still
        b.restTimer -= 0.016;
        if(b.restTimer<=0) {
          b.resting = !b.resting;
          b.restTimer = b.resting ? (2+Math.random()*4) : (3+Math.random()*6);
        }
        if(b.resting) {
          b.vx *= 0.92; b.vy *= 0.92;
        } else {
          b.x+=b.vx; b.y+=b.vy;
        }
        b.bob+=0.042;
        const bobY = b.resting?Math.sin(b.bob)*1.5:Math.sin(b.bob)*4.5;
        if(b.x<30){b.vx=Math.abs(b.vx)*.9;b.flip=false;}
        if(b.x>WORLD_W-70){b.vx=-Math.abs(b.vx)*.9;b.flip=true;}
        if(b.y<48) b.vy=Math.abs(b.vy)*.8;
        if(b.y>308) b.vy=-Math.abs(b.vy)*.8;
        if(!b.resting){
          if(Math.random()<.004) b.vx+=(Math.random()-.5)*.55;
          if(Math.random()<.003) b.vy+=(Math.random()-.5)*.32;
          const mag=Math.sqrt(b.vx*b.vx+b.vy*b.vy);
          if(mag>b.speed){b.vx=b.vx/mag*b.speed;b.vy=b.vy/mag*b.speed;}
        }
        b.renderY=b.y+bobY;
      });
      frame++;
      if(frame%3===0) setBirdTick(t=>t+1);
    }
    rafRef.current=requestAnimationFrame(tick);
    return()=>cancelAnimationFrame(rafRef.current);
  },[]);

  const showToast = useCallback((msg)=>{setToast(msg);setTimeout(()=>setToast(null),3000);},[]);

  const detectLocation=()=>{
    if(!navigator.geolocation){showToast("Geolocation not supported");return;}
    setLocLoading(true);
    navigator.geolocation.getCurrentPosition(
      async({coords:{latitude:lat,longitude:lon}})=>{
        const bk=getBiome(lat,lon); setBiomeKey(bk); setCaptured([]);
        try{
          const r=await fetch(`https://nominatim.openstreetmap.org/reverse?lat=${lat}&lon=${lon}&format=json`);
          const d=await r.json();
          setLocLabel(d.address?.city||d.address?.town||d.address?.county||d.address?.country||BIOMES[bk].locationLabel);
        }catch{setLocLabel(BIOMES[bk].locationLabel);}
        const h=new Date().getHours(); setHour(h); setTod(getTimeOfDay(h));
        setLocLoading(false); showToast(`📍 ${BIOMES[bk].name} detected!`);
      },
      ()=>{setLocLoading(false);showToast("Location access denied");},{timeout:8000}
    );
  };

  const onPD=e=>{if(targeting||e.target.closest("button"))return;dragging.current=true;dragStartX.current=e.clientX;worldStartX.current=worldXRef.current;};
  const onPM=e=>{if(!dragging.current)return;const dx=e.clientX-dragStartX.current;const nx=Math.max(0,Math.min(WORLD_W-window.innerWidth,worldStartX.current-dx));worldXRef.current=nx;setWorldX(nx);};
  const onPU=()=>{dragging.current=false;};
  const onTS=e=>{touchStartX.current=e.touches[0].clientX;worldStartX.current=worldXRef.current;};
  const onTM=e=>{if(targeting)return;const dx=e.touches[0].clientX-touchStartX.current;const nx=Math.max(0,Math.min(WORLD_W-window.innerWidth,worldStartX.current-dx));worldXRef.current=nx;setWorldX(nx);};

  const handleTap=bird=>{if(!bird.captured)setTargeting({...bird});};

  const handleCapture=async bird=>{
    birdData.current=birdData.current.map(b=>b.id===bird.id?{...b,captured:true}:b);
    setBirdTick(t=>t+1); setLoading(true);
    const already=captured.find(c=>c.name===bird.name);
    const mult=already?.5:1;
    const sBonus=streak>=2?Math.floor(streak*.1*bird.points):0;
    const earned=Math.floor(bird.points*mult)+sBonus;
    const biome=BIOMES[biomeKey];
    const [bioData,aiResp]=await Promise.all([
      fetchBirdData(bird.latin,bird.name),
      fetch("https://api.anthropic.com/v1/messages",{
        method:"POST",headers:{"Content-Type":"application/json"},
        body:JSON.stringify({model:"claude-sonnet-4-20250514",max_tokens:280,
          messages:[{role:"user",content:`Birdwatching game: player spotted and photographed ${bird.name} (${bird.latin}) in ${biome.name}. ${already?"Repeat sighting.":"First discovery!"} Time: ${tod}. Return ONLY JSON: {"exclamation":"3-5 word excitement","fact":"One fascinating behavior or adaptation, one sentence","rarity_flavor":"8-word poetic phrase"}`}]
        })
      }).then(r=>r.json()).catch(()=>null)
    ]);
    let ai={exclamation:"Magnificent find!",fact:`The ${bird.name} is a remarkable species.`,rarity_flavor:"A jewel of the natural world"};
    if(aiResp?.content){try{ai=JSON.parse(aiResp.content.find(b=>b.type==="text")?.text?.replace(/```json|```/g,"").trim()||"{}");}catch{}}
    const nc=[...captured];
    if(!already) nc.push({...bird,count:1});
    else{const idx=nc.findIndex(c=>c.name===bird.name);if(idx>=0)nc[idx]={...nc[idx],count:nc[idx].count+1};}
    setAiRes({...ai,earned,isNew:!already,wikiSummary:bioData.summary,gbif:bioData.gbif,bird});
    setScore(s=>s+earned); setStreak(s=>s+1); setCaptured(nc);
    setTargeting(null); setLoading(false);
  };

  const biome=BIOMES[biomeKey];
  const uniqueSpecies=captured.length;
  const totalSpecies=biome.birds.length;
  const todInfo=TIME_SKY[tod];
  const minimapW=130;
  const viewW=typeof window!=="undefined"?window.innerWidth:400;
  const thumbW=Math.max(18,(viewW/WORLD_W)*minimapW);
  const thumbX=(worldX/WORLD_W)*minimapW;

  return (
    <div style={{width:"100%",height:"100vh",overflow:"hidden",position:"relative",userSelect:"none",fontFamily:"'DM Mono',monospace",cursor:dragging.current?"grabbing":"grab",background:"#020408"}}
      onPointerDown={onPD} onPointerMove={onPM} onPointerUp={onPU} onPointerLeave={onPU}
      onTouchStart={onTS} onTouchMove={onTM}>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Playfair+Display:ital,wght@0,400;0,700;1,400&family=DM+Mono:wght@300;400;500&family=Instrument+Serif:ital@0;1&display=swap');
        @keyframes slideUp{from{transform:translateY(16px);opacity:0}to{transform:translateY(0);opacity:1}}
        @keyframes toastIn{0%{transform:translateY(-12px);opacity:0}15%,82%{transform:translateY(0);opacity:1}100%{transform:translateY(-8px);opacity:0}}
        @keyframes spin{from{transform:rotate(0deg)}to{transform:rotate(360deg)}}
        @keyframes flashFade{0%{opacity:1}100%{opacity:0}}
        @keyframes birdReveal{from{opacity:0;transform:scale(.9)}to{opacity:1;transform:scale(1)}}
        ::-webkit-scrollbar{width:3px}::-webkit-scrollbar-thumb{background:rgba(255,255,255,.18);border-radius:2px}
      `}</style>

      {/* WORLD */}
      <div style={{position:"absolute",top:0,left:-worldX,width:WORLD_W,height:"100vh"}}>
        <Landscape biomeKey={biomeKey} tod={tod}/>

        {/* BIRDS */}
        {birdData.current.map(bird=>{
          const camo=CAMO[bird.rarity];
          const isHovered=hoverBirdId===bird.id;
          const sz=Math.round(bird.size*camo.sizeScale);
          const opacity=bird.captured?0.2:isHovered?Math.min(camo.baseOpacity+0.3,0.92):camo.baseOpacity;
          const showLabel=!bird.captured&&isHovered;
          return (
            <div key={bird.id} style={{position:"absolute",left:bird.x,top:bird.renderY??bird.y,zIndex:5}}
              onMouseEnter={()=>setHoverBirdId(bird.id)} onMouseLeave={()=>setHoverBirdId(null)}>
              {/* SVG - flipped separately */}
              <div onClick={()=>!bird.captured&&handleTap(bird)}
                style={{cursor:bird.captured?"default":"crosshair",
                  transform:bird.flip?"scaleX(-1)":"scaleX(1)",
                  opacity,
                  filter:bird.captured?"grayscale(1)":isHovered?`drop-shadow(0 0 8px ${RARITY[bird.rarity].color}80) drop-shadow(0 3px 12px rgba(0,0,0,.6))`:"drop-shadow(0 2px 6px rgba(0,0,0,0.4))",
                  display:"inline-block",transition:"opacity .25s,filter .25s"
                }}>
                <BirdSVG name={bird.name} sz={sz}/>
              </div>
              {/* Label - only on hover, NOT inside flipped div */}
              {showLabel && (
                <div style={{position:"absolute",bottom:-20,left:"50%",transform:"translateX(-50%)",
                  background:"rgba(0,0,0,0.80)",backdropFilter:"blur(6px)",
                  border:`1px solid ${RARITY[bird.rarity].color}70`,
                  borderRadius:8,padding:"2px 8px",fontSize:9,
                  color:RARITY[bird.rarity].color,whiteSpace:"nowrap",
                  letterSpacing:.6,pointerEvents:"none",animation:"birdReveal .18s ease"
                }}>
                  {bird.name}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* TOP HUD */}
      <div style={{position:"absolute",top:0,left:0,right:0,padding:"12px 16px 28px",background:"linear-gradient(180deg,rgba(0,0,0,.72) 0%,transparent 100%)",zIndex:10,display:"flex",justifyContent:"space-between",alignItems:"flex-start",pointerEvents:"none"}}>
        <div>
          <div style={{fontFamily:"'Playfair Display',serif",fontSize:22,color:"#fff",letterSpacing:.8,textShadow:"0 2px 14px rgba(0,0,0,.8)"}}>WildLens</div>
          <div style={{fontSize:9,color:"rgba(255,255,255,.48)",letterSpacing:2,textTransform:"uppercase",marginTop:2}}>{biome.name} · {locLabel}</div>
          <div style={{display:"flex",alignItems:"center",gap:6,marginTop:4}}>
            <span style={{fontSize:13}}>{tod==="dawn"?"🌅":tod==="morning"?"🌤":tod==="midday"?"☀️":tod==="afternoon"?"🌇":tod==="dusk"?"🌆":tod==="evening"?"🌙":"🌃"}</span>
            <span style={{fontSize:9,color:"rgba(255,255,255,.38)",letterSpacing:2,textTransform:"uppercase"}}>{todInfo.label} · {hour}:00</span>
          </div>
        </div>
        <div style={{textAlign:"right",display:"flex",flexDirection:"column",gap:3,alignItems:"flex-end"}}>
          <div style={{fontSize:28,color:"#fff",fontFamily:"'DM Mono',monospace",textShadow:`0 0 22px ${biome.accent}`}}>{score.toLocaleString()}</div>
          {streak>=2&&<div style={{fontSize:10,color:"#ff9a00"}}>🔥 ×{streak}</div>}
          <div style={{background:"rgba(128,232,160,.11)",border:"1px solid rgba(128,232,160,.32)",borderRadius:20,padding:"3px 12px",display:"flex",alignItems:"center",gap:5}}>
            <span style={{fontSize:11}}>🦜</span>
            <span style={{fontSize:12,color:"#80e8a0",fontWeight:"bold"}}>{uniqueSpecies}</span>
            <span style={{fontSize:9,color:"rgba(128,232,160,.45)"}}>/ {totalSpecies}</span>
          </div>
        </div>
      </div>

      {/* MINIMAP */}
      <div style={{position:"absolute",top:76,left:"50%",transform:"translateX(-50%)",zIndex:12,display:"flex",flexDirection:"column",alignItems:"center",gap:3,pointerEvents:"none"}}>
        <div style={{fontSize:8,color:"rgba(255,255,255,.28)",letterSpacing:2,textTransform:"uppercase"}}>← drag to explore →</div>
        <div style={{width:minimapW,height:16,background:"rgba(0,0,0,.55)",backdropFilter:"blur(8px)",border:"1px solid rgba(255,255,255,.14)",borderRadius:8,position:"relative",overflow:"hidden"}}>
          <svg width={minimapW} height={16} style={{position:"absolute",top:0,left:0}}>
            <path d={`M0,16 L${minimapW*.08},9 L${minimapW*.16},11 L${minimapW*.26},5 L${minimapW*.36},9 L${minimapW*.46},4 L${minimapW*.56},8 L${minimapW*.66},3 L${minimapW*.76},7 L${minimapW*.86},5 L${minimapW*.95},8 L${minimapW},7 L${minimapW},16Z`} fill="rgba(255,255,255,.1)"/>
            {/* Bird dots on minimap */}
            {birdData.current.filter(b=>!b.captured).map(b=>(
              <circle key={b.id} cx={(b.x/WORLD_W)*minimapW} cy={8+(b.y/400)*4} r={1.2} fill={RARITY[b.rarity].color} opacity={.7}/>
            ))}
          </svg>
          <div style={{position:"absolute",top:1,height:14,left:thumbX,width:thumbW,background:`rgba(${biome.accent.replace(/#/,"").match(/.{2}/g)?.map(h=>parseInt(h,16)).join(",")||"126,206,244"},.35)`,borderRadius:6,border:`1px solid ${biome.accent}70`}}/>
        </div>
        <div style={{fontSize:8,color:"rgba(255,255,255,.22)",letterSpacing:1}}>hover birds to reveal · tap to photograph</div>
      </div>

      {/* BOTTOM HUD */}
      <div style={{position:"absolute",bottom:0,left:0,right:0,padding:"14px 16px 20px",background:"linear-gradient(0deg,rgba(0,0,0,.68) 0%,transparent 100%)",zIndex:10,display:"flex",justifyContent:"space-between",alignItems:"flex-end"}}>
        <div>
          <div style={{fontSize:9,color:"rgba(255,255,255,.38)",fontStyle:"italic",letterSpacing:1,marginBottom:6}}>{biome.ambience}</div>
          <div style={{width:130}}>
            <div style={{display:"flex",justifyContent:"space-between",marginBottom:3}}>
              <span style={{fontSize:8,color:"rgba(255,255,255,.28)",letterSpacing:1}}>JOURNAL</span>
              <span style={{fontSize:8,color:"#80e8a0"}}>{uniqueSpecies}/{totalSpecies}</span>
            </div>
            <div style={{height:3,background:"rgba(255,255,255,.08)",borderRadius:2}}>
              <div style={{height:3,background:`linear-gradient(90deg,#80e8a0,${biome.accent})`,borderRadius:2,width:`${(uniqueSpecies/totalSpecies)*100}%`,transition:"width .6s"}}/>
            </div>
          </div>
        </div>
        <div style={{display:"flex",gap:8}}>
          <button onClick={e=>{e.stopPropagation();detectLocation();}} style={{background:"rgba(255,255,255,.09)",border:"1px solid rgba(255,255,255,.20)",borderRadius:20,padding:"8px 14px",color:"#fff",fontSize:11,cursor:"pointer",letterSpacing:.7,display:"flex",alignItems:"center",gap:6}}>
            {locLoading?<div style={{width:10,height:10,border:"2px solid rgba(255,255,255,.2)",borderTopColor:"#fff",borderRadius:"50%",animation:"spin .8s linear infinite"}}/>:"📍"} My Location
          </button>
          <button onClick={e=>{e.stopPropagation();setShowJournal(v=>!v);}} style={{background:"rgba(255,255,255,.09)",border:`1px solid ${showJournal?"rgba(128,232,160,.38)":"rgba(255,255,255,.20)"}`,borderRadius:20,padding:"8px 14px",color:showJournal?"#80e8a0":"#fff",fontSize:11,cursor:"pointer",letterSpacing:.7}}>
            📚 Journal
          </button>
        </div>
      </div>

      {/* VIEWFINDER */}
      {targeting&&!loading&&!aiRes&&(
        <CameraOverlay target={targeting} biome={biome} worldX={worldX}
          onCapture={handleCapture} onCancel={()=>{setTargeting(null);setStreak(0);}}/>
      )}

      {/* LOADING */}
      {loading&&(
        <div style={{position:"absolute",inset:0,zIndex:22,background:"rgba(0,0,0,.75)",backdropFilter:"blur(6px)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",gap:14}}>
          <div style={{width:44,height:44,border:"3px solid rgba(255,255,255,.1)",borderTopColor:biome.accent,borderRadius:"50%",animation:"spin .8s linear infinite"}}/>
          <div style={{color:"rgba(255,255,255,.6)",fontSize:11,letterSpacing:3,textTransform:"uppercase"}}>Identifying species…</div>
        </div>
      )}

      {/* RESULT */}
      {aiRes&&<ResultCard data={aiRes} score={score} streak={streak} uniqueSpecies={uniqueSpecies} totalSpecies={totalSpecies} accent={biome.accent} onContinue={()=>setAiRes(null)}/>}

      {/* JOURNAL */}
      {showJournal&&<JournalPanel captured={captured} biome={biome} score={score} streak={streak} uniqueSpecies={uniqueSpecies} totalSpecies={totalSpecies} onClose={()=>setShowJournal(false)}/>}

      {/* TOAST */}
      {toast&&<div style={{position:"absolute",top:64,left:"50%",transform:"translateX(-50%)",background:"rgba(0,0,0,.88)",backdropFilter:"blur(10px)",border:"1px solid rgba(255,255,255,.16)",borderRadius:20,padding:"8px 20px",color:"#fff",fontSize:12,zIndex:35,animation:"toastIn 3s ease forwards",whiteSpace:"nowrap"}}>{toast}</div>}
    </div>
  );
}

// ─── VIEWFINDER ───────────────────────────────────────────────────────────────
// ─── CAMERA OVERLAY ────────────────────────────────────────────────────────────
function CameraOverlay({ target, biome, onCapture, onCancel }) {
  const VW = Math.min(window.innerWidth - 16, 440);
  const VH = Math.round(VW * 0.70);
  const r    = RARITY[target.rarity];
  const camo = CAMO[target.rarity];
  const sz   = Math.round(target.size * (camo.sizeScale + 0.14));

  // Difficulty by rarity
  const focusW = target.rarity==="epic" ? 52 : target.rarity==="rare" ? 68 : target.rarity==="uncommon" ? 88 : 108;
  const focusH = Math.round(focusW * 0.65);
  const lockMs = target.rarity==="epic" ? 860 : target.rarity==="rare" ? 580 : target.rarity==="uncommon" ? 340 : 180;

  // Scene type from bird zone
  const zone = target.zone || "mid";
  const sceneType = zone==="ground" ? "ground"
                  : zone==="shore"  ? "water"
                  : zone==="canopy" || zone==="low" ? "forest"
                  : "sky";
  const zoneKey = biome?.key || "temperate";

  // ── State (minimal — only what drives React renders) ──────────────────────
  const [birdPos,      setBirdPos]      = useState({ x: -sz*3, y: VH*0.5 });
  const [birdFlip,     setBirdFlip]     = useState(false);
  const [focusPos,     setFocusPos]     = useState({ x:(VW-focusW)/2, y:(VH-focusH)/2 });
  const [inFocus,      setInFocus]      = useState(false);
  const [lockProgress, setLockProgress] = useState(0);
  const [done,         setDone]         = useState(false);
  const [flashOn,      setFlashOn]      = useState(false);
  const [wobble,       setWobble]       = useState({ x:0, y:0 });

  // ── Refs (mutable, no re-render) ────────────────────────────────────────────
  const doneRef     = useRef(false);
  const rafRef      = useRef(null);
  const lockRef     = useRef(null);     // timestamp when lock started
  const focusRef    = useRef({ x:(VW-focusW)/2, y:(VH-focusH)/2 });
  const draggingRef = useRef(false);
  const dragOff     = useRef({ x:0, y:0 });
  const leafT       = useRef(0);        // for Scene animation, driven by RAF not state

  // Bird motion state (all in refs — zero React renders from movement)
  const bx  = useRef(-sz*3);
  const by  = useRef(VH*0.5);
  const bvx = useRef(0);
  const bvy = useRef(0);
  const phase      = useRef("fly");    // fly | perch | hop
  const phaseT     = useRef(0);        // seconds remaining in this phase
  const perchX     = useRef(VW*0.5);
  const perchY     = useRef(VH*0.5);
  const svgRef     = useRef(null);     // direct DOM ref for scene animation

  // Camera shake (separate interval, light)
  useEffect(() => {
    const iv = setInterval(() =>
      setWobble({ x:(Math.random()-.5)*2.5, y:(Math.random()-.5)*1.5 }), 120);
    return () => clearInterval(iv);
  }, []);

  // ── Main RAF loop ────────────────────────────────────────────────────────────
  useEffect(() => {
    const spd = Math.max(0.4, Math.min(1.3, target.speed || 0.7));

    // Initial position: bird flies in from left
    const startY = sceneType==="forest" ? VH*0.30 + Math.random()*VH*0.22
                 : sceneType==="water"  ? VH*0.60 + Math.random()*VH*0.08
                 : sceneType==="ground" ? VH*0.68 + Math.random()*VH*0.06
                 : VH*0.12 + Math.random()*VH*0.32;

    bx.current  = -sz * 2;
    by.current  = startY;
    bvx.current = spd * 3.5;
    bvy.current = 0;
    phase.current  = "fly";
    phaseT.current = 0;

    // Perch destination
    perchX.current = VW*0.25 + Math.random()*VW*0.50;
    perchY.current = startY + (Math.random()-.5)*40;

    let lastTime = 0;
    let jukeTimer = 0;        // seconds until next possible juke
    let inFrameTime = 0;      // how long bird has been inside viewfinder

    function tick(ts) {
      if (doneRef.current) return;
      const dt = lastTime ? Math.min((ts - lastTime) / 1000, 0.05) : 1/60;
      lastTime = ts;
      leafT.current += dt;
      jukeTimer = Math.max(0, jukeTimer - dt);

      let cx = bx.current, cy = by.current;
      let vx = bvx.current, vy = bvy.current;
      phaseT.current = Math.max(0, phaseT.current - dt);

      // Check if bird is visible in the frame right now
      const fp0 = focusRef.current;
      const bcx0 = cx + sz*0.5, bcy0 = cy + sz*0.4;
      const inFrame = bcx0 > -sz && bcx0 < VW+sz && bcy0 > -sz && bcy0 < VH+sz;
      const inFocusBox = bcx0 > fp0.x && bcx0 < fp0.x+focusW && bcy0 > fp0.y && bcy0 < fp0.y+focusH;

      if (inFrame) {
        inFrameTime += dt;
      } else {
        inFrameTime = 0;
      }

      // ── PHASE: fly ──────────────────────────────────────────────────────
      if (phase.current === "fly") {
        // Base movement
        cx += vx * 60 * dt;
        cy += vy * 60 * dt;

        // Wing-beat undulation (always present)
        cy += Math.sin(leafT.current * 9) * spd * 2.0 * dt * 60;

        // ── IN-FRAME EVASION ─────────────────────────────────────────────
        // When bird is visible and timer allows, make a random juke
        if (inFrame && jukeTimer <= 0) {
          const jukeProbability = inFocusBox ? 0.025 : 0.008; // much higher chance if focused
          if (Math.random() < jukeProbability) {
            // Pick a juke type
            const roll = Math.random();
            if (roll < 0.35) {
              // Sharp vertical dip or rise
              vy += (Math.random() > 0.5 ? 1 : -1) * spd * (1.5 + Math.random() * 2.5);
            } else if (roll < 0.65) {
              // Sudden speed burst — dart forward fast
              vx *= 1.6 + Math.random() * 0.8;
              jukeTimer = 0.4 + Math.random() * 0.5;
            } else if (roll < 0.82) {
              // Tight direction reversal — bird doubles back
              vx = -vx * (0.7 + Math.random() * 0.4);
              vy += (Math.random() - 0.5) * spd * 2;
              jukeTimer = 0.6 + Math.random() * 0.4;
            } else {
              // Slow hover — bird nearly stops mid-air
              vx *= 0.25;
              vy += (Math.random() > 0.5 ? 1 : -1) * spd;
              jukeTimer = 0.3 + Math.random() * 0.4;
            }
          }

          // Add general turbulence while in frame — constant slight wobble
          if (inFrame) {
            vx += (Math.random() - 0.5) * spd * 0.18;
            vy += (Math.random() - 0.5) * spd * 0.14;
          }
        }

        // Speed cap — prevent going too fast or reversing unnaturally far
        const maxSpd = spd * 7;
        const spd2 = Math.sqrt(vx*vx + vy*vy);
        if (spd2 > maxSpd) { vx = vx/spd2*maxSpd; vy = vy/spd2*maxSpd; }

        // Gentle drag so bird doesn't accelerate forever
        vx *= 0.992;
        vy *= 0.988;

        // Zone Y constraints
        if (sceneType==="water")  cy = Math.max(VH*0.56, Math.min(VH*0.70, cy));
        if (sceneType==="ground") cy = Math.max(VH*0.64, Math.min(VH*0.78, cy));
        if (sceneType==="sky")    cy = Math.max(VH*0.06, Math.min(VH*0.52, cy));
        // Bounce off top/bottom if needed
        if (cy < 4)    { cy = 4;    vy = Math.abs(vy) * 0.5; }
        if (cy > VH-4) { cy = VH-4; vy = -Math.abs(vy) * 0.5; }

        // Land when reaching perch zone
        const nearPerch = Math.abs(cx - perchX.current) < 60 && Math.abs(cy - perchY.current) < 50;
        if (nearPerch && sceneType !== "sky") {
          cx = perchX.current; cy = perchY.current;
          vx = 0; vy = 0;
          phase.current = "perch";
          phaseT.current = 1.6 + Math.random() * 2.2;
        }

        // Off-screen: re-enter
        if (cx > VW + sz*2) {
          cx = -sz*2; vx = spd * (2.8 + Math.random() * 1.2);
          cy = startY + (Math.random() - 0.5) * 70;
          perchX.current = VW*0.2 + Math.random()*VW*0.6;
          perchY.current = cy;
          inFrameTime = 0;
        } else if (cx < -sz*3) {
          cx = VW+sz*2; vx = -spd * (2.8 + Math.random() * 1.2);
          cy = startY + (Math.random() - 0.5) * 70;
          perchX.current = VW*0.2 + Math.random()*VW*0.6;
          perchY.current = cy;
          inFrameTime = 0;
        }

      // ── PHASE: perch ────────────────────────────────────────────────────
      } else if (phase.current === "perch") {
        cx = perchX.current;
        cy = perchY.current + Math.sin(leafT.current * 2.5) * 1.0;
        // Occasional fidget while perched
        if (Math.random() < 0.004) {
          cx += (Math.random() - 0.5) * 6;
          cy += (Math.random() - 0.5) * 4;
        }

        if (phaseT.current <= 0) {
          if (Math.random() < 0.55 && sceneType !== "sky") {
            const nx = Math.max(sz*1.5, Math.min(VW-sz*1.5, perchX.current + (Math.random()-.5)*110));
            const ny = Math.max(sz, Math.min(VH-sz*1.5, perchY.current + (Math.random()-.5)*55));
            perchX.current = nx; perchY.current = ny;
            vx = (nx - cx) * 1.8;
            vy = (ny - cy) * 1.2 - spd * 35;
            phase.current = "hop";
            phaseT.current = 0.35 + Math.random()*0.3;
          } else {
            vx = (Math.random()>0.5 ? 1 : -1) * spd * (3.2 + Math.random() * 1.2);
            vy = (Math.random() - 0.5) * spd * 1.5;
            phase.current = "fly";
            phaseT.current = 0;
            jukeTimer = 0.3; // brief grace period before first juke after launch
          }
        }

      // ── PHASE: hop ──────────────────────────────────────────────────────
      } else if (phase.current === "hop") {
        cx += vx * dt;
        cy += vy * dt;
        vy += spd * 120 * dt;
        cy += Math.sin(leafT.current * 14) * 1.5 * dt * 60;

        const near = Math.abs(cx - perchX.current) < 12 && cy >= perchY.current - 8;
        if (near || phaseT.current <= 0) {
          cx = perchX.current; cy = perchY.current;
          vx = 0; vy = 0;
          phase.current = "perch";
          phaseT.current = 1.2 + Math.random() * 2.0;
        }
      }

      bx.current = cx; by.current = cy;
      bvx.current = vx; bvy.current = vy;

      // ── Focus / lock check ─────────────────────────────────────────────
      const bcx = cx + sz*0.5, bcy = cy + sz*0.4;
      const fp  = focusRef.current;
      const hit = bcx > fp.x && bcx < fp.x+focusW && bcy > fp.y && bcy < fp.y+focusH;

      let prog = 0;
      if (hit) {
        if (!lockRef.current) lockRef.current = Date.now();
        const elapsed = Date.now() - lockRef.current;
        prog = Math.min(1, elapsed / lockMs);
        if (elapsed >= lockMs && !doneRef.current) {
          doneRef.current = true;
          setDone(true); setFlashOn(true);
          cancelAnimationFrame(rafRef.current);
          setTimeout(()=>setFlashOn(false), 300);
          setTimeout(()=>onCapture(target), 680);
          return;
        }
      } else {
        lockRef.current = null;
      }

      // Animate SVG foliage directly on DOM (no React state = no re-render)
      if (svgRef.current) {
        const leaves = svgRef.current.querySelectorAll('[data-leaf]');
        leaves.forEach((el, i) => {
          const sway = Math.sin(leafT.current * 1.1 + i * 0.7) * 3.5;
          el.setAttribute('transform', `translate(${sway},0)`);
        });
      }

      setBirdPos({ x:cx, y:cy });
      setBirdFlip(vx < -0.05);
      setInFocus(hit);
      setLockProgress(prog);

      rafRef.current = requestAnimationFrame(tick);
    }

    rafRef.current = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafRef.current);
  }, []);

  const viewRef     = useRef(null);
  const storedRect  = useRef(null);
  const justDragged = useRef(false);   // prevent click-snap firing right after a drag ends

  // ── Focus box dragging ───────────────────────────────────────────────────────
  const onFocusPD = (e) => {
    e.stopPropagation();
    draggingRef.current = true;
    justDragged.current = false;
    storedRect.current = viewRef.current?.getBoundingClientRect() || null;
    const rect = storedRect.current;
    if (rect) {
      dragOff.current = {
        x: e.clientX - rect.left - focusRef.current.x,
        y: e.clientY - rect.top  - focusRef.current.y,
      };
    }
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const onViewPointerMove = (e) => {
    if (!draggingRef.current) return;
    e.stopPropagation();
    justDragged.current = true;
    const rect = storedRect.current;
    if (!rect) return;
    const pos = {
      x: Math.max(0, Math.min(VW - focusW, e.clientX - rect.left - dragOff.current.x)),
      y: Math.max(0, Math.min(VH - focusH, e.clientY - rect.top  - dragOff.current.y)),
    };
    focusRef.current = pos;
    setFocusPos(pos);
  };

  const onViewPointerUp = () => {
    draggingRef.current = false;
    storedRect.current = null;
    // Small delay so the click event that fires after pointerup doesn't snap
    setTimeout(() => { justDragged.current = false; }, 80);
  };

  const onViewClick = (e) => {
    if (done || justDragged.current) return;
    const rect = viewRef.current?.getBoundingClientRect();
    if (!rect) return;
    const pos = {
      x: Math.max(0, Math.min(VW - focusW, e.clientX - rect.left - focusW / 2)),
      y: Math.max(0, Math.min(VH - focusH, e.clientY - rect.top  - focusH / 2)),
    };
    focusRef.current = pos;
    setFocusPos(pos);
  };

  const handleShoot = (e) => {
    e.stopPropagation();
    if (!inFocus || doneRef.current) return;
    doneRef.current = true; setDone(true); setFlashOn(true);
    cancelAnimationFrame(rafRef.current);
    setTimeout(()=>setFlashOn(false), 280);
    setTimeout(()=>onCapture(target), 650);
  };

  // ── Scene backgrounds (static SVG — no state, no re-renders) ────────────────
  // data-leaf attrs are targeted by the RAF for direct DOM animation
  const sceneEl = (() => {
    const W=VW, H=VH;
    const g1 = zoneKey==="polar"?"#1a3020":zoneKey==="alpine"?"#1e3428":"#1c4a10";
    const g2 = zoneKey==="polar"?"#243828":zoneKey==="alpine"?"#283e30":"#256018";
    const g3 = zoneKey==="polar"?"#304832":zoneKey==="alpine"?"#344a38":"#2e7020";
    const gnd = zoneKey==="polar"?"#182018":zoneKey==="alpine"?"#1e2e18":"#1c3a10";

    if (sceneType==="forest") return (
      <svg ref={svgRef} width={W} height={H} style={{position:"absolute",inset:0,display:"block"}}>
        {/* Sky */}
        <rect width={W} height={H} fill={zoneKey==="polar"?"#0a1828":zoneKey==="alpine"?"#0c1e2c":"#0e1e14"}/>
        {/* Far canopy */}
        {Array.from({length:Math.ceil(W/120)},(_,i)=>(
          <ellipse key={i} cx={60+i*120} cy={H*0.30+Math.sin(i*1.7)*14} rx={52+i%3*18} ry={40+i%2*14} fill={g1} opacity={.72}/>
        ))}
        {/* Tree trunks */}
        {Array.from({length:Math.ceil(W/160)},(_,i)=>(
          <g key={i}>
            <rect x={80+i*160-5} y={H*0.28} width={10} height={H*0.52} rx={4} fill="#120c06" opacity={.9}/>
            <rect x={80+i*160-2} y={H*0.28} width={4}  height={H*0.52} rx={2} fill="#1e1408" opacity={.4}/>
          </g>
        ))}
        {/* Mid canopy — animated via data-leaf DOM targets */}
        {Array.from({length:Math.ceil(W/140)},(_,i)=>(
          <g key={i} data-leaf="1">
            <ellipse cx={70+i*140}    cy={H*0.26+Math.sin(i*1.9)*10} rx={46+i%3*16} ry={34+i%2*12} fill={g2} opacity={.88}/>
            <ellipse cx={70+i*140-16} cy={H*0.20+Math.sin(i*2.3)*10} rx={34+i%2*12} ry={26+i%3*8}  fill={g3} opacity={.82}/>
            <ellipse cx={70+i*140+18} cy={H*0.22+Math.sin(i*1.6)*10} rx={30+i%3*10} ry={22+i%2*8}  fill={g3} opacity={.78}/>
            <ellipse cx={70+i*140-8}  cy={H*0.16+Math.sin(i*2.1)*8}  rx={14+i%2*6} ry={9+i%2*4}   fill="rgba(80,180,40,.22)"/>
          </g>
        ))}
        {/* Ground */}
        <path d={`M0,${H*0.72} C${W*0.2},${H*0.68} ${W*0.5},${H*0.74} ${W*0.8},${H*0.70} C${W*0.9},${H*0.68} ${W},${H*0.72} L${W},${H} L0,${H}Z`} fill={gnd}/>
        {/* Ground grass tufts */}
        {Array.from({length:Math.ceil(W/24)},(_,i)=>{
          const x=i*24+6, gy=H*0.73+Math.sin(i*1.9)*3;
          return (<g key={i}><path d={`M${x},${gy} Q${x-3},${gy-10} ${x-1},${gy-13}`} stroke={g2} strokeWidth={1.5} fill="none" strokeLinecap="round"/><path d={`M${x+5},${gy} Q${x+8},${gy-9} ${x+6},${gy-12}`} stroke={g3} strokeWidth={1.4} fill="none" strokeLinecap="round"/></g>);
        })}
        {/* Foreground foliage (occludes bird — key for camouflage!) */}
        {Array.from({length:Math.ceil(W/110)},(_,i)=>(
          <g key={i} data-leaf="1">
            <ellipse cx={20+i*110}    cy={H*0.44+Math.sin(i*2.2)*14} rx={36+i%4*14} ry={26+i%3*10} fill={g1} opacity={.94}/>
            <ellipse cx={20+i*110+22} cy={H*0.37+Math.sin(i*1.8)*12} rx={28+i%3*10} ry={20+i%2*8}  fill={g2} opacity={.90}/>
            <path d={`M${20+i*110+10},${H*0.42} Q${20+i*110},${H*0.32} ${20+i*110+16},${H*0.30} Q${20+i*110+30},${H*0.32} ${20+i*110+22},${H*0.42}Z`} fill={g3} opacity={.82}/>
            <path d={`M${20+i*110+30},${H*0.40} Q${20+i*110+20},${H*0.30} ${20+i*110+36},${H*0.28} Q${20+i*110+50},${H*0.30} ${20+i*110+42},${H*0.40}Z`} fill={g3} opacity={.78}/>
          </g>
        ))}
        {/* Dappled light */}
        {Array.from({length:6},(_,i)=>(<ellipse key={i} cx={W*0.08+i*W*0.14} cy={H*0.52+Math.sin(i*2.1)*16} rx={11+i%3*5} ry={7+i%2*4} fill="rgba(255,240,180,.06)"/>))}
      </svg>
    );

    if (sceneType==="water") {
      const sky   = zoneKey==="polar"?"#061828":zoneKey==="alpine"?"#0c1e30":"#0e2040";
      const bank  = zoneKey==="polar"?"#1e2c22":zoneKey==="alpine"?"#243036":"#263c1c";
      const water = zoneKey==="polar"?"#0a1c38":"#0e2848";
      return (
        <svg ref={svgRef} width={W} height={H} style={{position:"absolute",inset:0,display:"block"}}>
          <rect width={W} height={H} fill={sky}/>
          {/* Far bank */}
          <path d={`M0,${H*0.44} C${W*0.15},${H*0.38} ${W*0.40},${H*0.44} ${W*0.65},${H*0.40} C${W*0.82},${H*0.36} ${W},${H*0.42} L${W},${H*0.58} L0,${H*0.58}Z`} fill={bank} opacity={.80}/>
          {/* Far reeds */}
          {Array.from({length:Math.ceil(W/22)},(_,i)=>{
            const x=i*22+8, h=H*0.11+Math.sin(i*2.3)*H*0.04;
            return (<g key={i} data-leaf="1"><line x1={x} y1={H*0.58} x2={x} y2={H*0.58-h} stroke="#1a3020" strokeWidth={2}/><ellipse cx={x} cy={H*0.58-h-4} rx={2.5} ry={6} fill="#1e3820"/></g>);
          })}
          {/* Water */}
          <rect x={0} y={H*0.56} width={W} height={H-H*0.56} fill={water}/>
          <rect x={0} y={H*0.56} width={W} height={H*0.10} fill="rgba(100,180,240,.07)"/>
          {/* Ripples */}
          {Array.from({length:10},(_,i)=>(<path key={i} d={`M${i*(W/9)},${H*0.63+i%3*7} Q${i*(W/9)+W/18},${H*0.62+i%3*7} ${i*(W/9)+W/9},${H*0.63+i%3*7}`} stroke="rgba(140,210,255,.16)" strokeWidth={1.2} fill="none"/>))}
          {/* Lily pads */}
          {[W*0.10,W*0.26,W*0.48,W*0.68,W*0.84].map((x,i)=>(<g key={i}><ellipse cx={x} cy={H*0.68+i%2*9} rx={13+i%3*5} ry={7+i%2*4} fill="#1a4820" opacity={.84}/></g>))}
          {/* Near bank */}
          <path d={`M0,${H*0.76} C${W*0.2},${H*0.72} ${W*0.5},${H*0.78} ${W*0.8},${H*0.74} L${W},${H*0.76} L${W},${H} L0,${H}Z`} fill="#243a18"/>
          {/* Near reeds — animated */}
          {Array.from({length:Math.ceil(W/20)},(_,i)=>{
            const x=i*20+5, h=H*0.13+Math.sin(i*1.9)*H*0.04;
            return (<g key={i} data-leaf="1"><line x1={x} y1={H*0.76} x2={x} y2={H*0.76-h} stroke="#1c3818" strokeWidth={2.2} strokeLinecap="round"/><ellipse cx={x} cy={H*0.76-h-3} rx={2.2} ry={5.5} fill="#162e14"/></g>);
          })}
        </svg>
      );
    }

    if (sceneType==="ground") {
      const sky = zoneKey==="polar"?"#06101e":zoneKey==="alpine"?"#0c1828":"#0c1820";
      const grn = zoneKey==="polar"?"#1a2016":"#1e3010";
      return (
        <svg ref={svgRef} width={W} height={H} style={{position:"absolute",inset:0,display:"block"}}>
          <rect width={W} height={H} fill={sky}/>
          {Array.from({length:Math.ceil(W/80)},(_,i)=>(<ellipse key={i} cx={40+i*80} cy={H*0.50+Math.sin(i*2.1)*12} rx={38+i%4*14} ry={18+i%3*8} fill="#1e3810" opacity={.70}/>))}
          <path d={`M0,${H*0.54} C${W*0.25},${H*0.52} ${W*0.5},${H*0.56} ${W*0.75},${H*0.53} C${W*0.88},${H*0.51} ${W},${H*0.54} L${W},${H} L0,${H}Z`} fill={grn}/>
          {[W*0.08,W*0.22,W*0.40,W*0.57,W*0.73,W*0.89].map((x,i)=>(<ellipse key={i} cx={x} cy={H*0.70+i%3*6} rx={8+i%3*5} ry={5+i%2*3} fill={zoneKey==="polar"?"#4060a0":"#5a5040"} opacity={.74}/>))}
          {/* Mid grass */}
          {Array.from({length:Math.ceil(W/20)},(_,i)=>{
            const x=i*20+5, gy=H*0.62+Math.sin(i*1.8)*4;
            return (<g key={i}><path d={`M${x},${gy} Q${x-4},${gy-13} ${x-1},${gy-17}`} stroke="#2a5c14" strokeWidth={1.8} fill="none" strokeLinecap="round"/><path d={`M${x+6},${gy} Q${x+10},${gy-12} ${x+7},${gy-16}`} stroke="#266018" strokeWidth={1.7} fill="none" strokeLinecap="round"/></g>);
          })}
          {/* Foreground grass — animated */}
          {Array.from({length:Math.ceil(W/16)},(_,i)=>{
            const x=i*16+5, gy=H*0.74+Math.sin(i*2.2)*3;
            return (<g key={i} data-leaf="1"><path d={`M${x},${gy} Q${x-5},${gy-15} ${x-2},${gy-20}`} stroke="#1e5010" strokeWidth={2} fill="none" strokeLinecap="round"/><path d={`M${x+7},${gy} Q${x+11},${gy-14} ${x+8},${gy-19}`} stroke="#1c5214" strokeWidth={2} fill="none" strokeLinecap="round"/></g>);
          })}
        </svg>
      );
    }

    // Sky scene
    const skyTop = zoneKey==="polar"?"#030810":zoneKey==="alpine"?"#050c18":"#060e20";
    const skyBot = zoneKey==="polar"?"#0a1828":zoneKey==="alpine"?"#0c1c30":"#0e2038";
    return (
      <svg ref={svgRef} width={W} height={H} style={{position:"absolute",inset:0,display:"block"}}>
        <defs><linearGradient id="cSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stopColor={skyTop}/><stop offset="100%" stopColor={skyBot}/></linearGradient></defs>
        <rect width={W} height={H} fill="url(#cSky)"/>
        <path d={`M0,${H*0.54} L${W*0.08},${H*0.28} L${W*0.18},${H*0.42} L${W*0.30},${H*0.18} L${W*0.42},${H*0.34} L${W*0.55},${H*0.12} L${W*0.68},${H*0.30} L${W*0.80},${H*0.16} L${W*0.90},${H*0.36} L${W},${H*0.22} L${W},${H} L0,${H}Z`}
          fill={zoneKey==="polar"?"#1e2e48":"#1a2838"} opacity={.80}/>
        {[W*0.14,W*0.46,W*0.78].map((cx,i)=>(<g key={i} opacity={.60}><ellipse cx={cx} cy={H*0.10+i*14} rx={55+i*16} ry={17+i*5} fill="rgba(255,255,255,.16)"/><ellipse cx={cx+22} cy={H*0.07+i*14} rx={36+i*10} ry={11+i*4} fill="rgba(255,255,255,.12)"/></g>))}
        <path d={`M0,${H*0.70} C${W*0.3},${H*0.66} ${W*0.6},${H*0.72} ${W},${H*0.68} L${W},${H} L0,${H}Z`} fill={zoneKey==="polar"?"#182030":"#162038"} opacity={.90}/>
      </svg>
    );
  })();

  const focusColor = inFocus ? (lockProgress>0.6 ? "#00ff88" : "#ffd700") : r.color;
  const perim      = 2*(focusW+focusH-4);
  const statusText = inFocus
    ? lockProgress>0.5 ? "◉ HOLD STEADY" : "◎ IN FRAME — HOLD"
    : phase.current==="perch" ? "● PERCHED — MOVE BOX ONTO BIRD" : "▸ TRACK THE BIRD";

  return (
    <div style={{position:"absolute",inset:0,zIndex:20,
      background:"rgba(0,0,0,.76)",backdropFilter:"blur(3px)",
      display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center"}}>

      {/* VIEWFINDER */}
      <div ref={viewRef} onClick={onViewClick}
        style={{
        position:"relative",width:VW,height:VH,overflow:"hidden",
        border:"2px solid rgba(255,255,255,.35)",borderRadius:12,
        cursor:done?"default":"crosshair",
        transform:`translate(${wobble.x}px,${wobble.y}px)`,
        transition:"transform 0.10s linear",userSelect:"none",
        boxShadow:`0 0 0 1px rgba(0,0,0,.9), 0 0 40px ${biome.accent||r.color}18`,
      }}>
        {/* Scene */}
        {sceneEl}

        {/* Scanlines */}
        <div style={{position:"absolute",inset:0,zIndex:8,pointerEvents:"none",
          backgroundImage:"repeating-linear-gradient(0deg,rgba(0,0,0,.05) 0,rgba(0,0,0,.05) 1px,transparent 1px,transparent 3px)"}}/>

        {/* Flash */}
        {flashOn && <div style={{position:"absolute",inset:0,background:"white",zIndex:30}}/>}

        {/* Vignette */}
        <div style={{position:"absolute",inset:0,pointerEvents:"none",zIndex:9,
          background:`radial-gradient(ellipse ${focusW*2.4}px ${focusH*2.4}px at ${focusPos.x+focusW/2}px ${focusPos.y+focusH/2}px, transparent 26%, rgba(0,0,0,.58) 100%)`}}/>

        {/* Bird */}
        <div style={{
          position:"absolute",left:birdPos.x,top:birdPos.y,
          pointerEvents:"none",zIndex:done?11:10,
        }}>
          <div style={{
            transform:`scaleX(${birdFlip?-1:1})`,
            opacity:done?1:camo.baseOpacity+0.16,
            filter:done
              ? `drop-shadow(0 0 24px ${r.color}) brightness(1.6)`
              : inFocus
              ? `drop-shadow(0 0 7px ${focusColor}90)`
              : `drop-shadow(0 1px 5px rgba(0,0,0,.75))`,
            transition:"filter .1s, opacity .1s",
            display:"inline-block",
          }}>
            <BirdSVG name={target.name} sz={sz}/>
          </div>
        </div>

        {/* Draggable focus box */}
        <div
          onPointerDown={onFocusPD}
          onPointerMove={onViewPointerMove}
          onPointerUp={onViewPointerUp}
          onPointerCancel={onViewPointerUp}
          style={{position:"absolute",left:focusPos.x,top:focusPos.y,
            width:focusW,height:focusH,zIndex:12,cursor:"move",touchAction:"none"}}>
          <svg width={focusW} height={focusH} style={{position:"absolute",inset:0,overflow:"visible"}}>
            <rect x={1} y={1} width={focusW-2} height={focusH-2} fill="none" stroke={`${focusColor}28`} strokeWidth={1}/>
            {lockProgress>0 && (
              <rect x={1} y={1} width={focusW-2} height={focusH-2} fill="none"
                stroke={focusColor} strokeWidth={2.5}
                strokeDasharray={`${lockProgress*perim} ${perim}`}
                strokeLinecap="round"
                style={{filter:`drop-shadow(0 0 4px ${focusColor})`}}/>
            )}
          </svg>
          {[{t:0,l:0},{t:0,r:0},{b:0,l:0},{b:0,r:0}].map((p,i)=>(
            <div key={i} style={{
              position:"absolute",width:12,height:12,
              top:p.t!=null?-1:"auto",bottom:p.b!=null?-1:"auto",
              left:p.l!=null?-1:"auto",right:p.r!=null?-1:"auto",
              borderTop:p.t!=null?`2.5px solid ${focusColor}`:"none",
              borderBottom:p.b!=null?`2.5px solid ${focusColor}`:"none",
              borderLeft:p.l!=null?`2.5px solid ${focusColor}`:"none",
              borderRight:p.r!=null?`2.5px solid ${focusColor}`:"none",
              transition:"border-color .12s",
              boxShadow:inFocus?`0 0 5px ${focusColor}50`:"none",
            }}/>
          ))}
          <div style={{position:"absolute",top:"50%",left:"50%",transform:"translate(-50%,-50%)",
            width:4,height:4,borderRadius:"50%",background:focusColor,
            boxShadow:inFocus?`0 0 7px ${focusColor}`:"none"}}/>
          {lockProgress>0.05 && (
            <div style={{position:"absolute",bottom:-18,left:"50%",transform:"translateX(-50%)",
              fontSize:9,color:focusColor,letterSpacing:2,whiteSpace:"nowrap",
              fontFamily:"'DM Mono',monospace",textShadow:"0 1px 4px rgba(0,0,0,.9)"}}>
              {Math.round(lockProgress*100)}%
            </div>
          )}
        </div>

        {/* Grid */}
        <svg style={{position:"absolute",inset:0,width:"100%",height:"100%",pointerEvents:"none",zIndex:7}}>
          <line x1={VW/3} y1={0} x2={VW/3} y2={VH} stroke="rgba(255,255,255,.04)" strokeWidth={1}/>
          <line x1={VW*2/3} y1={0} x2={VW*2/3} y2={VH} stroke="rgba(255,255,255,.04)" strokeWidth={1}/>
          <line x1={0} y1={VH/3} x2={VW} y2={VH/3} stroke="rgba(255,255,255,.04)" strokeWidth={1}/>
          <line x1={0} y1={VH*2/3} x2={VW} y2={VH*2/3} stroke="rgba(255,255,255,.04)" strokeWidth={1}/>
        </svg>

        {/* Corner accents */}
        {[{t:8,l:8},{t:8,r:8},{b:8,l:8},{b:8,r:8}].map((p,i)=>(
          <div key={i} style={{position:"absolute",width:16,height:16,zIndex:13,pointerEvents:"none",
            top:p.t!=null?p.t:"auto",bottom:p.b!=null?p.b:"auto",
            left:p.l!=null?p.l:"auto",right:p.r!=null?p.r:"auto",
            borderTop:p.t!=null?`2px solid ${biome.accent||r.color}`:"none",
            borderBottom:p.b!=null?`2px solid ${biome.accent||r.color}`:"none",
            borderLeft:p.l!=null?`2px solid ${biome.accent||r.color}`:"none",
            borderRight:p.r!=null?`2px solid ${biome.accent||r.color}`:"none",
          }}/>
        ))}

        {/* Status */}
        {!done && (
          <div style={{position:"absolute",bottom:8,left:0,right:0,textAlign:"center",
            fontSize:9,letterSpacing:2,textTransform:"uppercase",pointerEvents:"none",zIndex:13,
            color:inFocus?focusColor:"rgba(255,255,255,.28)",
            textShadow:"0 1px 6px rgba(0,0,0,.9)"}}>
            {statusText}
          </div>
        )}
        {done && (
          <div style={{position:"absolute",top:"50%",left:"50%",
            transform:"translate(-50%,-50%)",fontSize:22,color:"#fff",
            fontFamily:"'Playfair Display',serif",textShadow:`0 0 30px ${r.color}`,
            letterSpacing:3,zIndex:14,whiteSpace:"nowrap"}}>
            ✦ CAPTURED
          </div>
        )}
      </div>

      {/* Controls */}
      <div style={{marginTop:11,display:"flex",alignItems:"center",gap:8}}>
        <button onClick={handleShoot} disabled={!inFocus||done} style={{
          width:56,height:56,borderRadius:"50%",
          background:inFocus&&!done?`radial-gradient(circle,${focusColor},${focusColor}70)`:"rgba(255,255,255,.09)",
          border:`3px solid ${inFocus&&!done?focusColor:"rgba(255,255,255,.16)"}`,
          cursor:inFocus&&!done?"pointer":"default",fontSize:23,
          display:"flex",alignItems:"center",justifyContent:"center",
          boxShadow:inFocus&&!done?`0 0 20px ${focusColor}80`:"none",transition:"all .12s",
        }}>📷</button>
        <div style={{background:"rgba(0,0,0,.60)",backdropFilter:"blur(8px)",
          border:`1px solid ${r.color}38`,borderRadius:18,padding:"7px 14px",
          display:"flex",gap:10,alignItems:"center"}}>
          <BirdSVG name={target.name} sz={20}/>
          <div>
            <div style={{color:"#fff",fontSize:11,fontFamily:"'Playfair Display',serif"}}>{target.name}</div>
            <div style={{color:r.color,fontSize:8,letterSpacing:.8}}>◆ {r.label} · +{target.points}pts</div>
          </div>
        </div>
        <button onClick={onCancel} style={{background:"rgba(255,255,255,.07)",
          border:"1px solid rgba(255,255,255,.14)",borderRadius:18,padding:"8px 14px",
          color:"rgba(255,255,255,.5)",fontSize:11,cursor:"pointer"}}>✕</button>
      </div>
    </div>
  );
}


function ResultCard({data,score,streak,uniqueSpecies,totalSpecies,accent,onContinue}){
  const bird=data.bird;
  const r=RARITY[bird.rarity];
  return (
    <div style={{position:"absolute",inset:0,zIndex:28,background:"rgba(0,0,0,.80)",backdropFilter:"blur(12px)",display:"flex",flexDirection:"column",alignItems:"center",justifyContent:"center",padding:16,animation:"slideUp .3s ease"}}>
      <div style={{maxWidth:360,width:"100%",background:"rgba(4,12,26,.97)",border:`1px solid ${r.color}50`,borderRadius:22,padding:24,textAlign:"center",boxShadow:`0 0 70px ${r.color}16`,overflowY:"auto",maxHeight:"90vh"}}>
        <div style={{marginBottom:10}}><BirdSVG name={bird.name} sz={bird.size||30}/></div>
        {data.isNew&&<div style={{background:`${r.color}18`,border:`1px solid ${r.color}80`,borderRadius:20,padding:"3px 14px",fontSize:10,color:r.color,letterSpacing:2,marginBottom:10,display:"inline-block"}}>✦ NEW SPECIES ✦</div>}
        <div style={{fontFamily:"'Instrument Serif',serif",fontSize:22,color:"#fff",marginBottom:4,fontStyle:"italic"}}>{data.exclamation}</div>
        <div style={{color:r.color,fontSize:9,letterSpacing:2,marginBottom:14}}>{r.label} · {bird.latin}</div>
        {data.wikiSummary&&(
          <div style={{background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.08)",borderRadius:10,padding:"10px 14px",marginBottom:12,textAlign:"left"}}>
            <div style={{color:accent,fontSize:8,letterSpacing:2,marginBottom:5,textTransform:"uppercase"}}>📚 Wikipedia</div>
            <div style={{color:"rgba(255,255,255,.68)",fontSize:11,lineHeight:1.68,fontStyle:"italic"}}>{data.wikiSummary.length>260?data.wikiSummary.slice(0,260)+"…":data.wikiSummary}</div>
          </div>
        )}
        {data.gbif&&(data.gbif.family||data.gbif.order)&&(
          <div style={{display:"flex",gap:8,justifyContent:"center",marginBottom:12,flexWrap:"wrap"}}>
            {data.gbif.order&&<span style={{background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.1)",borderRadius:20,padding:"2px 10px",fontSize:9,color:"rgba(255,255,255,.48)"}}>Order: {data.gbif.order}</span>}
            {data.gbif.family&&<span style={{background:"rgba(255,255,255,.06)",border:"1px solid rgba(255,255,255,.1)",borderRadius:20,padding:"2px 10px",fontSize:9,color:"rgba(255,255,255,.48)"}}>Family: {data.gbif.family}</span>}
          </div>
        )}
        <div style={{color:"rgba(255,255,255,.62)",fontSize:11,lineHeight:1.68,marginBottom:14,fontStyle:"italic"}}>{data.fact}</div>
        <div style={{display:"flex",justifyContent:"center",gap:18,marginBottom:14,borderTop:"1px solid rgba(255,255,255,.08)",paddingTop:14}}>
          {[{v:`+${data.earned}`,l:"POINTS",c:"#ffd700"},{v:score.toLocaleString(),l:"TOTAL",c:accent},{v:uniqueSpecies,l:"SPECIES",c:"#80e8a0"},...(streak>=2?[{v:`🔥${streak}`,l:"STREAK",c:"#ff9a00"}]:[])].map((item,i)=>(
            <div key={i} style={{textAlign:"center"}}>
              <div style={{fontSize:24,color:item.c,fontFamily:"'DM Mono',monospace",fontWeight:"bold"}}>{item.v}</div>
              <div style={{fontSize:8,color:"rgba(255,255,255,.32)",letterSpacing:1}}>{item.l}</div>
            </div>
          ))}
        </div>
        <div style={{marginBottom:14}}>
          <div style={{height:4,background:"rgba(255,255,255,.08)",borderRadius:2}}>
            <div style={{height:4,background:`linear-gradient(90deg,#80e8a0,${accent})`,borderRadius:2,width:`${(uniqueSpecies/totalSpecies)*100}%`,transition:"width .6s"}}/>
          </div>
          <div style={{textAlign:"right",fontSize:8,color:"rgba(255,255,255,.28)",marginTop:3}}>{uniqueSpecies} / {totalSpecies} species</div>
        </div>
        {data.rarity_flavor&&<div style={{color:r.color,fontSize:10,fontStyle:"italic",opacity:.78,marginBottom:16}}>{data.rarity_flavor}</div>}
        <button onClick={onContinue} style={{background:`linear-gradient(135deg,${accent}48,${accent}26)`,border:`1px solid ${accent}68`,borderRadius:30,padding:"12px 32px",color:"#fff",fontSize:12,cursor:"pointer",letterSpacing:2,width:"100%"}}>CONTINUE →</button>
      </div>
    </div>
  );
}

// ─── JOURNAL ─────────────────────────────────────────────────────────────────
function JournalPanel({captured,biome,score,streak,uniqueSpecies,totalSpecies,onClose}){
  return (
    <div onClick={e=>e.stopPropagation()} style={{position:"absolute",top:60,right:0,width:"min(340px,100vw)",height:"calc(100vh - 118px)",background:"rgba(3,8,20,.97)",backdropFilter:"blur(18px)",borderLeft:"1px solid rgba(255,255,255,.08)",zIndex:18,overflowY:"auto",padding:18,animation:"slideUp .25s ease"}}>
      <div style={{display:"flex",justifyContent:"space-between",alignItems:"center",marginBottom:12}}>
        <div><div style={{fontFamily:"'Playfair Display',serif",fontSize:17,color:"#fff"}}>Field Journal</div><div style={{fontSize:9,color:"rgba(255,255,255,.32)",letterSpacing:2,textTransform:"uppercase"}}>{biome.name}</div></div>
        <button onClick={onClose} style={{background:"rgba(255,255,255,.08)",border:"1px solid rgba(255,255,255,.14)",borderRadius:20,padding:"5px 12px",color:"rgba(255,255,255,.48)",fontSize:11,cursor:"pointer"}}>✕</button>
      </div>
      <div style={{display:"flex",gap:8,marginBottom:14}}>
        {[{l:"SPECIES",v:`${uniqueSpecies}/${totalSpecies}`,c:"#80e8a0"},{l:"SCORE",v:score.toLocaleString(),c:biome.accent},{l:"STREAK",v:`🔥${streak}`,c:"#ff9a00"}].map((s,i)=>(
          <div key={i} style={{flex:1,background:"rgba(255,255,255,.04)",border:"1px solid rgba(255,255,255,.08)",borderRadius:10,padding:"8px 6px",textAlign:"center"}}>
            <div style={{fontSize:13,color:s.c,fontFamily:"'DM Mono',monospace",fontWeight:"bold"}}>{s.v}</div>
            <div style={{fontSize:7,color:"rgba(255,255,255,.28)",letterSpacing:1,marginTop:2}}>{s.l}</div>
          </div>
        ))}
      </div>
      <div style={{height:3,background:"rgba(255,255,255,.08)",borderRadius:2,marginBottom:16}}>
        <div style={{height:3,background:`linear-gradient(90deg,#80e8a0,${biome.accent})`,borderRadius:2,width:`${(uniqueSpecies/totalSpecies)*100}%`,transition:"width .6s"}}/>
      </div>
      {captured.length===0&&<div style={{textAlign:"center",color:"rgba(255,255,255,.28)",fontSize:12,marginTop:40,lineHeight:2.3}}>No birds captured yet.<br/>Hover over movement in the<br/>landscape to reveal birds!</div>}
      <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:10,marginBottom:16}}>
        {captured.map((bird,i)=>{
          const r=RARITY[bird.rarity];
          return (
            <div key={i} style={{background:"rgba(255,255,255,.04)",border:`1px solid ${r.color}28`,borderRadius:12,padding:10}}>
              <BirdSVG name={bird.name} sz={22}/>
              <div style={{fontFamily:"'Playfair Display',serif",fontSize:11,color:"#fff",marginTop:5}}>{bird.name}</div>
              <div style={{fontSize:8,color:"rgba(255,255,255,.28)",fontStyle:"italic",marginBottom:4}}>{bird.latin}</div>
              <div style={{display:"flex",justifyContent:"space-between",alignItems:"center"}}>
                <span style={{color:r.color,fontSize:8}}>◆ {r.label}</span>
                <span style={{color:biome.accent,fontSize:10,fontFamily:"'DM Mono',monospace"}}>×{bird.count}</span>
              </div>
            </div>
          );
        })}
      </div>
      {biome.birds.filter(b=>!captured.find(c=>c.name===b.name)).length>0&&(
        <>
          <div style={{fontSize:9,color:"rgba(255,255,255,.2)",letterSpacing:2,textTransform:"uppercase",textAlign:"center",margin:"10px 0"}}>— Still to find —</div>
          <div style={{display:"grid",gridTemplateColumns:"1fr 1fr",gap:8}}>
            {biome.birds.filter(b=>!captured.find(c=>c.name===b.name)).map((bird,i)=>{
              const r=RARITY[bird.rarity];
              return (
                <div key={i} style={{background:"rgba(255,255,255,.02)",border:"1px solid rgba(255,255,255,.06)",borderRadius:10,padding:10,opacity:.48}}>
                  <div style={{fontSize:18,filter:"grayscale(1)",marginBottom:4}}>❓</div>
                  <div style={{color:"rgba(255,255,255,.28)",fontSize:10}}>Unknown</div>
                  <div style={{color:r.color,fontSize:8,letterSpacing:1}}>◆ {r.label}</div>
                </div>
              );
            })}
          </div>
        </>
      )}
      <div style={{textAlign:"center",fontSize:8,color:"rgba(255,255,255,.14)",marginTop:20,letterSpacing:1}}>Data: Wikipedia · GBIF · AI analysis</div>
    </div>
  );
}
