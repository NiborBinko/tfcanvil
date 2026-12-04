const M64 = (1n << 64n) - 1n;
const M32 = (1n << 32n) - 1n;
const GOLDEN = BigInt.asUintN(64, -7046029254386353131n);
const SILVER = 7640891576956012809n;
const u64 = x => x & M64;
function rotl(x, n){ x = u64(x); return u64((x << BigInt(n)) | (x >> BigInt(64 - n))); }
function mixStafford13(x){
  x = u64(x);
  x = u64(u64(x ^ (x >> 30n)) * BigInt.asUintN(64, -4658895280553007687n));
  x = u64(u64(x ^ (x >> 27n)) * BigInt.asUintN(64, -7723592293110705685n));
  return u64(x ^ (x >> 31n));
}
function upgrade128(seed){
  seed = u64(seed);
  const i = u64(seed ^ SILVER);
  const j = u64(i + GOLDEN);
  return [mixStafford13(i), mixStafford13(j)];
}
class Xoro {
  constructor(lo, hi){
    this.lo = u64(lo); this.hi = u64(hi);
    if ((this.lo | this.hi) === 0n){ this.lo = GOLDEN; this.hi = SILVER; }
  }
  nextLong(){
    const i = this.lo, j = this.hi;
    const k = u64(rotl(u64(i + j), 17) + i);
    let j2 = j ^ i;
    this.lo = u64(rotl(i, 49) ^ j2 ^ u64(j2 << 21n));
    this.hi = rotl(j2, 28);
    return k;
  }
  nextInt(bound){
    if (bound === undefined) return Number(this.nextLong() & M32);
    return this.nextIntBound(bound);
  }
  nextIntBound(bound){
    let i = this.nextInt();
    let j = BigInt(i) * BigInt(bound);
    let k = j & M32;
    if (k < BigInt(bound)){
      const l = ((0x100000000n - BigInt(bound)) & M32) % BigInt(bound);
      while (k < l){ i = this.nextInt(); j = BigInt(i) * BigInt(bound); k = j & M32; }
    }
    return Number(j >> 32n);
  }
}
function targetFor(seed, recipeId){
  const [a, b] = upgrade128(seed);
  const base = new Xoro(a, b);
  const sl = base.nextLong(), sh = base.nextLong();
  const h = DATA.hashes[recipeId];
  const r = new Xoro(BigInt(h[0]) ^ sl, BigInt(h[1]) ^ sh);
  return 40 + r.nextInt(74);
}
function parseSeed(str){
  str = (str || "").trim().replace(/[,_]/g, "");
  if (str === "") str = "0";
  if (!/^-?\d+$/.test(str)) return null;
  let v = BigInt(str);
  if (v > (1n << 63n) - 1n && v < (1n << 64n)) v -= (1n << 64n);  // unsigned form
  if (v < -(1n << 63n) || v > (1n << 63n) - 1n) return null;
  return v;
}

const tb = document.getElementById("tb");
const emptyEl = document.getElementById("empty");
const statEl = document.getElementById("stat");
const seedEl = document.getElementById("seed");
const qEl = document.getElementById("q");
const sortEl = document.getElementById("sort");
const clearBtn = document.getElementById("clearfavs");
const warnEl = document.getElementById("favwarn");
const warnCount = document.getElementById("favcount");

/* ---------- favorites (persisted in localStorage, memory fallback) ---------- */
const FAV_KEY = "tfc_anvil_favs";
let favs = (() => {
  try {
    const s = localStorage.getItem(FAV_KEY);
    if (s) return new Set(JSON.parse(s).filter(x => typeof x === "string"));
  } catch (e) { /* file:// or storage disabled */ }
  return new Set();
})();
function saveFavs(){
  try { localStorage.setItem(FAV_KEY, JSON.stringify([...favs])); } catch (e) {}
}
function syncFavUI(){
  clearBtn.hidden = favs.size === 0;
  warnCount.textContent = favs.size;
}
clearBtn.addEventListener("click", () => { warnEl.hidden = false; });
document.getElementById("favno").addEventListener("click", () => { warnEl.hidden = true; });
document.getElementById("favyes").addEventListener("click", () => {
  favs.clear(); saveFavs(); warnEl.hidden = true; syncFavUI(); render();
});

/* ---------- mod filter: pack presets (row 1) + sources (row 2) ---------- */
const MOD_KEY = "tfc_anvil_mods";
const ALL_MODS = DATA.srcs.map(s => s[0]);
let enabled = new Set(ALL_MODS);
try {
  const raw = localStorage.getItem(MOD_KEY);
  if (raw !== null){
    const arr = JSON.parse(raw);
    if (Array.isArray(arr)) enabled = new Set(arr.filter(x => ALL_MODS.includes(x)));
  }
} catch (e) { /* file:// or storage disabled */ }
function saveMods(){ try { localStorage.setItem(MOD_KEY, JSON.stringify([...enabled])); } catch (e) {} }

const PACKS = [
  { id: "all",     name: "All packs",    mods: null },
  { id: "htfc4",   name: "HTFC4",        mods: [
    "Advanced Chimneys", "Advanced TFC Tech Unofficial", "ButchersDelight",
    "Chisels & Bits TFC", "Create", "Create Ore Excavation", "Create Stuff 'N Additions",
    "Create: Steam 'n' Rails", "Create: The Factory Must Grow", "Create: Vintage Improvements",
    "Farmer's Respite", "Firma: Civilization", "Firmalife", "HardRock Tools & Materials",
    "HardRock pack (datapack)", "Immersive Aircraft", "Immersive Engineering",
    "Lithic Coin Mod", "Macaw's Roofs", "Mekanism: Generators",
    "PneumaticCraft: Repressurized", "Precision Prospecting", "Sacks 'N Such",
    "Sewing Kit", "Spartan Weaponry TFC", "Spindles TFC", "Supplementaries",
    "TFC + IE Crossover", "TFC Artisanal", "TFC Cast Iron Grill", "TFC Hot or Not",
    "TFC Metal Items", "TFC Metal Tools", "TFC More Items", "TFC Muskets",
    "TFC Water Flasks", "TerraFirmaCraft", "Tree Tap"
  ]},
  { id: "tfg",     name: "TFG Modern",   mods: [
    "ArborFirmaCraft", "Create Deco", "Firma: Civilization", "Firmalife",
    "Roads and Roofs TFC", "Sacks 'N Such", "TFC Hot or Not", "TFC Scraping Knives",
    "TFC Water Flasks", "TerraFirmaCraft", "TerraFirmaGreg-Core"
  ]},
  { id: "htfc3",   name: "HardRock TF3", mods: [
    "Advanced Chimneys", "Advanced TFC Tech Unofficial", "ButchersDelight",
    "Chisels & Bits TFC", "Create", "Create Deco", "Create Ore Excavation",
    "Create Stuff 'N Additions", "Create: Copycats+", "Create: Steam 'n' Rails",
    "Create: Steam Powered", "Ex Nihilo: Sequentia", "Farmer's Respite", "Firmalife",
    "HardRock pack (datapack)", "Immersive Aircraft", "Immersive Engineering",
    "Macaw's Roofs", "Mekanism: Generators", "Myrtrees", "PneumaticCraft: Repressurized",
    "Precision Prospecting", "Sewing Kit", "Supplementaries", "TFC + IE Crossover",
    "TFC Cast Iron Grill", "TFC Water Flasks", "TerraFirmaCraft", "Water Strainer"
  ]},
  { id: "tfcr",    name: "TFC Reloaded", mods: [
    "Firmalife", "Metallum", "Quark", "TFC Cast Iron Grill", "TFC Water Flasks",
    "TerraFirmaCraft"
  ]},
  { id: "tfcr2",   name: "TFC Rebirth 2", mods: [
    "Advanced TFC Tech Unofficial", "ArborFirmaCraft", "Cuisine TFC", "Farmers TFC",
    "Firmalife", "Kaleidoscope TFC Cookery", "Precision Prospecting",
    "Roads and Roofs TFC", "TFC + IE Crossover", "TFC Aeronautics",
    "TFC Cast Iron Grill", "TFC Super Hammer", "TFC Water Flasks",
    "TerraFirmaCraft", "TerraFirmaCraft: Glass Workshop", "tfcmusic"
  ]},
  { id: "atfc",    name: "ATFC Classic", mods: [
    "TFC Integration", "TFC Water Flasks", "TerraFirmaCraft"
  ]},
  { id: "vanilla", name: "Vanilla TFC",  mods: ["TerraFirmaCraft"] },
  { id: "create",  name: "Create stack", mods: [
    "Create", "Create: The Factory Must Grow", "Create: Vintage Improvements",
    "Create: Steam 'n' Rails", "Create Ore Excavation", "Create Stuff 'N Additions"
  ]},
  { id: "ie",      name: "IE stack",     mods: ["Immersive Engineering", "TFC + IE Crossover"] }
];
function packSet(p){ return p.mods ? new Set(p.mods) : new Set(ALL_MODS); }
function packMatches(p){
  const s = packSet(p);
  if (s.size !== enabled.size) return false;
  for (const m of s) if (!enabled.has(m)) return false;
  return true;
}
function currentPack(){ return PACKS.find(packMatches) || null; }

const modsBtn = document.getElementById("modsbtn");
const modsPanel = document.getElementById("modspanel");
const modsList = document.getElementById("modslist");
const modsN = document.getElementById("modsn");
const packsEl = document.getElementById("modspacks");
packsEl.innerHTML = PACKS.map(p =>
  `<label title="${esc(p.name)}: ${p.mods ? p.mods.length + " sources" : "all " + ALL_MODS.length + " sources"}">` +
  `<input type="radio" name="modpack" value="${esc(p.id)}">` +
  `<span>${esc(p.name)}</span></label>`).join("") +
  `<span class="modp-custom" id="modscustom" hidden>Custom</span>`;
modsList.innerHTML = DATA.srcs.map(([n, c]) =>
  `<label title="${esc(n)}"><input type="checkbox" value="${esc(n)}"${enabled.has(n) ? " checked" : ""}>` +
  `<span class="nm">${esc(n)}</span><span class="cnt">${c}</span></label>`).join("");
function syncModsUI(){
  modsN.textContent = enabled.size;
  const cur = currentPack();
  for (const r of packsEl.querySelectorAll("input[type=radio]"))
    r.checked = !!cur && r.value === cur.id;
  packsEl.querySelector("#modscustom").hidden = !!cur;
}
function applyEnabled(next){
  enabled = new Set(next);
  for (const cb of modsList.querySelectorAll("input")) cb.checked = enabled.has(cb.value);
  saveMods(); syncModsUI(); render();
}
modsList.addEventListener("change", e => {
  const cb = e.target;
  if (!cb || cb.type !== "checkbox") return;
  if (cb.checked) enabled.add(cb.value); else enabled.delete(cb.value);
  saveMods(); syncModsUI(); render();
});
packsEl.addEventListener("change", e => {
  const r = e.target;
  if (!r || r.type !== "radio") return;
  const pack = PACKS.find(p => p.id === r.value);
  if (!pack) return;
  applyEnabled(packSet(pack));
});
function setAllMods(on){
  applyEnabled(on ? ALL_MODS : []);
}
document.getElementById("modsall").addEventListener("click", () => setAllMods(true));
document.getElementById("modsnone").addEventListener("click", () => setAllMods(false));
function closeMods(){
  modsPanel.hidden = true;
  modsBtn.setAttribute("aria-expanded", "false");
}
modsBtn.addEventListener("click", e => {
  e.stopPropagation();
  const open = modsPanel.hidden;
  modsPanel.hidden = !open;
  modsBtn.setAttribute("aria-expanded", String(open));
});
document.addEventListener("click", e => {
  if (!modsPanel.hidden && !e.target.closest(".mods")) closeMods();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !modsPanel.hidden) closeMods();
});

/* ---------- seed memory: history + one default ---------- */
const SEED_HIST_KEY = "tfc_anvil_seed_history";
const SEED_DEF_KEY = "tfc_anvil_default_seed";
let seedDef = null;
let seedHist = [];
try {
  const d = localStorage.getItem(SEED_DEF_KEY);
  if (d && parseSeed(d) !== null) seedDef = d;
  const h = localStorage.getItem(SEED_HIST_KEY);
  if (h) seedHist = [...new Set(JSON.parse(h).filter(x => typeof x === "string" && x.trim() && parseSeed(x) !== null))].slice(0, 20);
} catch (e) { /* file:// or storage disabled */ }
function saveSeedHist(){ try { localStorage.setItem(SEED_HIST_KEY, JSON.stringify(seedHist)); } catch (e) {} }
function saveSeedDef(){ try {
  if (seedDef !== null) localStorage.setItem(SEED_DEF_KEY, seedDef);
  else localStorage.removeItem(SEED_DEF_KEY);
} catch (e) {} }
function pushSeedHist(v){
  v = String(v).trim();
  if (!v || parseSeed(v) === null) return;
  seedHist = [v, ...seedHist.filter(x => x !== v)].slice(0, 20);
  saveSeedHist();
}
/* first visit = 0, otherwise the saved default loads automatically */
seedEl.value = seedDef || "0";

const seedHistEl = document.getElementById("seedhist");
const setDefBtn = document.getElementById("setdef");
function syncSetDefBtn(){
  const on = seedDef !== null && seedEl.value.trim() === seedDef;
  setDefBtn.classList.toggle("on", on);
  setDefBtn.innerHTML = on ? "&#9733; Default" : "&#9734; Set default";
  setDefBtn.title = on
    ? "This seed loads automatically next time — click to clear it"
    : "Save the current seed as the default that loads next time";
}
function renderSeedHist(){
  if (!seedHist.length){
    seedHistEl.innerHTML = '<div class="hist-empty">No seeds typed yet.</div>';
    return;
  }
  seedHistEl.innerHTML = seedHist.map(s =>
    `<button class="hist-item${s === seedDef ? " def" : ""}" data-v="${esc(s)}">` +
    `<span>${esc(s)}</span>${s === seedDef ? '<span class="st">&#9733;</span>' : ""}</button>`).join("");
}
function openSeedHist(){ renderSeedHist(); seedHistEl.hidden = false; }
function closeSeedHist(){ seedHistEl.hidden = true; }
seedEl.addEventListener("focus", openSeedHist);
seedEl.addEventListener("click", openSeedHist);
seedEl.addEventListener("input", syncSetDefBtn);
seedEl.addEventListener("change", () => {
  pushSeedHist(seedEl.value);
  renderSeedHist();
  syncSetDefBtn();
});
seedHistEl.addEventListener("click", e => {
  const item = e.target.closest(".hist-item");
  if (!item) return;
  seedEl.value = item.dataset.v;
  pushSeedHist(seedEl.value);
  closeSeedHist();
  syncSetDefBtn();
  render();
});
setDefBtn.addEventListener("click", () => {
  const v = seedEl.value.trim();
  if (seedDef !== null && v === seedDef){
    seedDef = null; saveSeedDef(); syncSetDefBtn(); renderSeedHist();
    return;
  }
  if (parseSeed(v) === null){
    setDefBtn.innerHTML = "&#9888; invalid seed";
    setTimeout(syncSetDefBtn, 1200);
    return;
  }
  seedDef = v;
  saveSeedDef();
  pushSeedHist(v);
  renderSeedHist();
  syncSetDefBtn();
});
document.addEventListener("click", e => {
  if (!seedHistEl.hidden && !e.target.closest(".seed")) closeSeedHist();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape" && !seedHistEl.hidden) closeSeedHist();
});
syncSetDefBtn();

/* ---------- fast site-styled tooltips (replaces the slow native title) ---------- */
const tipEl = document.createElement("div");
tipEl.id = "tip";
document.body.appendChild(tipEl);
const tipTitles = new WeakMap();
let tipCur = null, tipTimer = 0;
function tipHide(){
  clearTimeout(tipTimer); tipTimer = 0;
  tipEl.classList.remove("on");
  if (tipCur){
    const t = tipTitles.get(tipCur);
    if (t !== undefined){
      if (tipCur.isConnected) tipCur.title = t;
      tipTitles.delete(tipCur);
    }
    tipCur = null;
  }
}
function tipPlace(el){
  const r = el.getBoundingClientRect();
  const tw = tipEl.offsetWidth, th = tipEl.offsetHeight;
  let left = Math.max(8, Math.min(r.left + r.width / 2 - tw / 2, window.innerWidth - tw - 8));
  let top = r.top - th - 8;
  if (top < 8) top = Math.min(r.bottom + 8, window.innerHeight - th - 8);
  tipEl.style.left = Math.round(left) + "px";
  tipEl.style.top = Math.round(top) + "px";
}
function tipShow(el){
  const text = tipTitles.has(el) ? tipTitles.get(el) : el.getAttribute("title");
  if (!text) return;
  if (!tipTitles.has(el)){ tipTitles.set(el, text); el.removeAttribute("title"); }
  tipCur = el;
  tipEl.textContent = text;
  tipPlace(el);
  clearTimeout(tipTimer);
  tipTimer = setTimeout(() => { if (tipCur === el) tipEl.classList.add("on"); }, 100);
}
document.addEventListener("pointerover", e => {
  if (e.target && e.target.closest && e.target.closest(".morewrap")){ tipHide(); return; }
  const el = e.target && e.target.closest ? e.target.closest("[title]") : null;
  if (!el){ if (tipCur && !(e.target && tipCur.contains(e.target))) tipHide(); return; }
  if (el === tipCur) return;
  tipHide();
  tipShow(el);
});
document.addEventListener("pointerout", e => {
  if (tipCur && !tipCur.contains(e.relatedTarget)) tipHide();
});
document.addEventListener("pointerdown", tipHide);
window.addEventListener("scroll", tipHide, true);
document.addEventListener("mouseleave", tipHide);
window.addEventListener("blur", tipHide);

/* ---------- +N material options menu ---------- */
let matCloseTimer = 0;
function cancelMatClose(){
  if (matCloseTimer){ clearTimeout(matCloseTimer); matCloseTimer = 0; }
}
function scheduleMatClose(){
  cancelMatClose();
  matCloseTimer = setTimeout(() => { matCloseTimer = 0; closeMatMenus(); }, 800);
}
function closeMatMenus(except){
  cancelMatClose();
  for (const w of document.querySelectorAll(".morewrap.open")){
    if (w === except) continue;
    w.classList.remove("open");
    const m = w.querySelector(".matmenu"); if (m) m.hidden = true;
    const b = w.querySelector(".more"); if (b) b.setAttribute("aria-expanded", "false");
  }
}
function openMatMenu(w){
  if (!w || w.classList.contains("open")) return;
  closeMatMenus(w);
  w.classList.add("open");
  const m = w.querySelector(".matmenu"); if (m) m.hidden = false;
  const b = w.querySelector(".more"); if (b) b.setAttribute("aria-expanded", "true");
}
document.addEventListener("pointerover", e => {
  const w = e.target && e.target.closest ? e.target.closest(".morewrap") : null;
  if (w){ cancelMatClose(); openMatMenu(w); }
});
document.addEventListener("pointerout", e => {
  const w = e.target && e.target.closest ? e.target.closest(".morewrap") : null;
  if (!w) return;
  if (e.relatedTarget && w.contains(e.relatedTarget)) { cancelMatClose(); return; }
  scheduleMatClose();
});
document.addEventListener("click", e => {
  const chip = e.target && e.target.closest ? e.target.closest(".more") : null;
  if (chip){
    e.stopPropagation();
    const w = chip.closest(".morewrap");
    if (w.classList.contains("open")) closeMatMenus(); else openMatMenu(w);
    return;
  }
  if (!(e.target && e.target.closest && e.target.closest(".morewrap"))) closeMatMenus();
});
document.addEventListener("keydown", e => {
  if (e.key === "Escape") closeMatMenus();
});
window.addEventListener("scroll", e => {
  const t = e.target;
  if (t && t.closest && t.closest(".morewrap")) return;
  closeMatMenus();
}, true);

/* ---------- search haystack (built once) ---------- */
for (const r of DATA.rows){
  const mats = (r.mats || []).map(m => {
    const d = DATA.mats[m];
    return ((d && d.n) || m) + " " + m;
  }).join(" ");
  r._s = (r.name + " " + r.id + " " + (r.inp || "") + " " + (r.rawInp || "") +
          " " + mats).toLowerCase();
}

// keep the sticky table header flush under the (variable-height) sticky banner
function syncStickyOffset(){
  const h = document.querySelector("header");
  if (h) document.documentElement.style.setProperty("--hh", h.offsetHeight + "px");
}
syncStickyOffset();
window.addEventListener("resize", syncStickyOffset);
if (window.ResizeObserver) new ResizeObserver(syncStickyOffset).observe(document.querySelector("header"));

const cache = new Map();
function planFor(row, seed){
  const key = row.id + "|" + seed;
  if (cache.has(key)) return cache.get(key);
  const t = targetFor(seed, row.id);
  const path = DATA.solutions[row.rules.join(",")][String(t)];
  cache.set(key, { t, path });
  if (cache.size > 5000) cache.clear();
  return { t, path };
}

const DELTAS = { HIT_LIGHT:-3, HIT_MEDIUM:-6, HIT_HARD:-9, DRAW:-15,
                 PUNCH:2, BEND:7, UPSET:13, SHRINK:16 };

function esc(s){ return String(s).replace(/[&<>"]/g, c =>
  ({"&":"&amp;","<":"&lt;",">":"&gt;","\"":"&quot;"}[c])); }

const STAR = '<svg viewBox="0 0 24 24" aria-hidden="true"><path class="star" ' +
  'd="M12 2.6l2.85 6.02 6.65.9-4.83 4.66 1.2 6.57L12 17.65l-5.87 3.1 1.2-6.57L2.5 9.52l6.65-.9z"/></svg>';

function matIcon(m, cls){
  const d = DATA.mats[m];
  if (!d) return "";
  return `<img class="${cls}" src="${d.i}" alt="" loading="lazy" title="${esc(d.n)}">`;
}
function madeFrom(r){
  const list = r.mats || [];
  if (!list.length) return '<span class="none">—</span>';
  /* show one material (with its chain); the rest live behind a +N menu */
  const first = list[0];
  const rest = list.slice(1);
  const ch = DATA.chains[first];
  const line = (ch && ch.length > 1)
    ? ch.map(m => matIcon(m, "mi")).join('<span class="mchev">›</span>')
    : matIcon(first, "mi");
  const more = rest.length
    ? `<span class="morewrap"><button type="button" class="more" aria-haspopup="menu" ` +
      `aria-expanded="false" title="Show the other ${rest.length} option(s)">+${rest.length}</button>` +
      `<div class="matmenu" role="menu" hidden>${rest.map(m => {
        const d = DATA.mats[m];
        return `<span class="mopt"><img src="${d.i}" alt="" loading="lazy"><span>${esc(d.n)}</span></span>`;
      }).join("")}</div></span>`
    : "";
  const title = (r.rawInp || r.inp || "") + (list.length
    ? "\n" + list.map(m => (DATA.mats[m] && DATA.mats[m].n) || m).join(", ")
    : "");
  return `<div class="mwrap" title="${esc(title)}">
      <div class="mlines"><div class="mline">${line}${more}</div></div>
      <span class="marrow">&rarr;</span>
      <img class="mic" src="${r.icon}" alt="" loading="lazy" title="${esc(r.name)}">
    </div>`;
}

function dupScore(x){
  const r = x.r;
  let s = 0;
  const rns = r.id.split(":")[0];
  const pns = r.product ? r.product.split(":")[0] : "";
  if (r.product && rns === pns) s += 100;
  if (pns === "tfc" || pns === "minecraft") s += 10;
  if (rns !== "hardrock") s += 5;
  return s;
}
function dupWinner(a, b){
  const sa = dupScore(a), sb = dupScore(b);
  if (sa !== sb) return sa > sb ? a : b;
  return a.r.id <= b.r.id ? a : b;
}
function render(){
  tipHide();
  closeMatMenus();
  const seed = parseSeed(seedEl.value);
  const q = qEl.value.trim().toLowerCase();
  const mode = sortEl.value;
  if (seed === null){
    statEl.innerHTML = "<b style='color:#fb923c'>invalid seed</b>";
    return;
  }
  const rows = [];
  for (const r of DATA.rows){
    if (!enabled.has(r.src)) continue;
    if (q && !r._s.includes(q)) continue;
    if (mode === "favorites" && !favs.has(r.id)) continue;
    const p = planFor(r, seed);
    rows.push({ r, p });
  }
  if (mode !== "favorites"){
    const collapse = (keyFn) => {
      const by = new Map();
      for (const item of rows){
        const k = keyFn(item.r);
        const prev = by.get(k);
        by.set(k, prev ? dupWinner(prev, item) : item);
      }
      rows.length = 0;
      for (const v of by.values()) rows.push(v);
    };
    collapse(r => (r.product || r.id) + "\u0000" + r.count);
    collapse(r => r.name.toLowerCase() + "\u0000" + r.count);
  }
  rows.sort((a, b) => {
    if (mode === "target") return a.p.t - b.p.t || a.r.name.localeCompare(b.r.name);
    if (mode === "steps")  return (a.p.path ? a.p.path.length : 99) - (b.p.path ? b.p.path.length : 99)
                                 || a.r.name.localeCompare(b.r.name);
    if (mode === "tier")   return a.r.tier - b.r.tier || a.r.name.localeCompare(b.r.name);
    return a.r.name.localeCompare(b.r.name);
  });

  const out = [];
  for (const { r, p } of rows){
    const steps = p.path;
    const chips = steps.map((s, i) => {
      const cls = i >= steps.length - 3 ? "st fin"
                : (DELTAS[s] < 0 ? "st neg" : "st pos");
      return `<span class="${cls}" title="${esc(DATA.stepFull[s])} (${DELTAS[s] > 0 ? "+" : ""}${DELTAS[s]})">` +
             `<img class="sic" src="${DATA.stepIcons[s]}" alt="" loading="lazy">` +
             `<span class="slb">${esc(DATA.stepAbbr[s])}</span></span>`;
    }).join('<span class="arrow">›</span>');
    const on = favs.has(r.id);
    out.push(`<tr>
      <td class="item" data-label="Item"><div class="iwrap">
        <div class="itxt">
          <div class="nm"><button class="fav" data-id="${esc(r.id)}" aria-pressed="${on}" ` +
            `title="${on ? "Remove from favorites" : "Add to favorites"}" aria-label="favorite">${STAR}</button>` +
            `${esc(r.name)}${r.count > 1 ? ` <span class="badge">×${r.count}</span>` : ""}</div>
          <small>${esc(r.id)}</small>
          <small class="meta"><span class="badge tier">Tier ${r.tier}</span></small>
        </div>
        </div></td>
      <td class="made" data-label="Made from">${madeFrom(r)}</td>
      <td class="steps-cell" data-label="Step order"><div class="steps" title="Click to copy this sequence">${chips}</div></td>
      <td class="n" data-label="Steps"><span class="nsteps">${steps.length}<small>steps</small></span>` +
        `<span class="ntarget" title="Exact target work (anvil GUI: 13 + work px)">target ${p.t}</span></td>
    </tr>`);
  }
  tb.innerHTML = out.join("");
  emptyEl.hidden = rows.length > 0;
  emptyEl.textContent = enabled.size === 0
    ? "No mods selected — open Mods and tick at least one."
    : (mode === "favorites" && !q
      ? "No favorites yet — click a star to add one."
      : "No items match.");
  const ts = rows.map(x => x.p.t);
  statEl.innerHTML = `<b>${rows.length}</b> recipes &middot; mods <b>${enabled.size}</b>/${ALL_MODS.length}` +
    ` &middot; favorites <b>${favs.size}</b>` +
    (ts.length ? ` &middot; target range <b>${Math.min(...ts)}–${Math.max(...ts)}</b>` : "");
  syncFavUI();
}

function copyText(t){
  const fallback = () => new Promise((res, rej) => {
    const ta = document.createElement("textarea");
    ta.value = t;
    ta.style.cssText = "position:fixed;opacity:0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy") ? res() : rej(new Error("copy")); }
    catch (e) { rej(e); }
    ta.remove();
  });
  if (navigator.clipboard && window.isSecureContext)
    return navigator.clipboard.writeText(t).catch(fallback);
  return fallback();
}
tb.addEventListener("click", e => {
  const fav = e.target.closest(".fav");
  if (fav){
    e.preventDefault();
    const id = fav.dataset.id;
    if (favs.has(id)) favs.delete(id); else favs.add(id);
    saveFavs();
    const on = favs.has(id);
    fav.setAttribute("aria-pressed", String(on));
    fav.title = on ? "Remove from favorites" : "Add to favorites";
    if (sortEl.value === "favorites") render();
    else {
      statEl.innerHTML = statEl.innerHTML.replace(/favorites <b>\d+<\/b>/,
        `favorites <b>${favs.size}</b>`);
      syncFavUI();
    }
    return;
  }
  const box = e.target.closest(".steps");
  if (!box) return;
  const seq = [...box.querySelectorAll(".st")].map(x => x.textContent).join(" -> ");
  // always select the chips, so Ctrl/Cmd+C works even if clipboard access is denied
  const range = document.createRange();
  range.selectNodeContents(box);
  const sel = window.getSelection();
  sel.removeAllRanges();
  sel.addRange(range);
  const flash = label => {
    box.classList.add("copied");
    box.setAttribute("data-flash", label);
    setTimeout(() => { box.classList.remove("copied"); box.removeAttribute("data-flash"); }, 1400);
  };
  copyText(seq).then(() => flash("copied ✓"), () => flash("selected ✓"));
});

/* ================= view tabs ================= */
const TAB_KEY = "tfc_anvil_tab";
const VIEWS = ["home", "anvil", "alloy", "rocks", "faq"];
let curView = "home";
try { const t = localStorage.getItem(TAB_KEY); if (t && VIEWS.includes(t)) curView = t; } catch (e) {}
function paintHome(){ /* banners set in HTML; no DATA dependency */ }
function setView(v, save){
  if (!VIEWS.includes(v)) v = "home";
  curView = v;
  document.getElementById("view-home").hidden  = v !== "home";
  document.getElementById("view-anvil").hidden = v !== "anvil";
  document.getElementById("view-alloy").hidden  = v !== "alloy";
  document.getElementById("view-rocks").hidden  = v !== "rocks";
  document.getElementById("view-faq").hidden    = v !== "faq";
  document.getElementById("anvilctl").hidden    = v !== "anvil";
  document.body.classList.remove("view-home","view-anvil","view-alloy","view-rocks","view-faq");
  document.body.classList.add("view-" + v);
  const alloyMain = document.getElementById("view-alloy");
  if (alloyMain) alloyMain.classList.toggle("alloy-layout", v === "alloy");
  for (const b of document.querySelectorAll(".tab"))
    b.setAttribute("aria-current", b.dataset.view === v ? "page" : "false");
  if (save){ try { localStorage.setItem(TAB_KEY, v); } catch (e) {} }
  if (v === "home") paintHome();
  else if (v === "alloy") renderAlloy();
  else if (v === "rocks") renderRocks();
  syncStickyOffset();
}
document.getElementById("tabs").addEventListener("click", e => {
  const b = e.target.closest(".tab");
  if (b) setView(b.dataset.view, true);
});
document.getElementById("homeopts").addEventListener("click", e => {
  const b = e.target.closest(".homeopt");
  if (b) setView(b.dataset.view, true);
});

/* ================= alloy calculator ================= */
const alloySel   = document.getElementById("alloysel");
const alloyVarEl = document.getElementById("alloyvar");
const alloyResEl = document.getElementById("alloyres");
const alloyRowsEl= document.getElementById("alloyrows");
const alloyOutEl = document.getElementById("alloyout");
const A = DATA.alloys;
const CH = DATA.ironchains;
const alloyState = { id: A.default, variant: 0, locks: null };

function isChainId(id){ return typeof id === "string" && id.startsWith("chain:"); }

alloySel.innerHTML =
  `<optgroup label="Crucible alloys">` +
    A.alloys.slice().sort((x, y) => x.n.localeCompare(y.n))
      .map(a => `<option value="${esc(a.id)}">${esc(a.n)}</option>`).join("") +
  `</optgroup><optgroup label="Iron &amp; steel — production chains">` +
    CH.chains.slice().sort((x, y) => x.n.localeCompare(y.n))
      .map(c => `<option value="${esc(c.id)}">${esc(c.n)}</option>`).join("") +
  `</optgroup>`;
alloySel.value = A.default;

function curAlloy(){ return A.alloys.find(a => a.id === alloyState.id) || A.alloys[0]; }
function curContents(){
  const a = curAlloy();
  return a.variants ? a.variants[alloyState.variant].contents : a.contents;
}
function resetLocks(){ alloyState.locks = curContents().map(() => null); }

alloySel.addEventListener("change", () => {
  alloyState.id = alloySel.value;
  alloyState.variant = 0;
  if (!isChainId(alloyState.id)) resetLocks();
  renderAlloy();
});
alloyVarEl.addEventListener("click", e => {
  const b = e.target.closest("button[data-v]");
  if (!b) return;
  alloyState.variant = +b.dataset.v;
  resetLocks();
  renderAlloy();
});
alloyRowsEl.addEventListener("input", e => {
  const inp = e.target;
  if (!inp.classList || !inp.classList.contains("alock")) return;
  const i = +inp.dataset.i;
  const raw = inp.value.trim();
  let v = null;
  if (raw !== ""){
    const f = Number(raw);
    if (isFinite(f)) v = Math.max(0, Math.floor(f));
  }
  alloyState.locks[i] = v;
  inp.closest(".arow").classList.toggle("locked", v !== null);
  const clr = inp.closest(".lockbox").querySelector(".aclr");
  if (clr) clr.hidden = v === null;
  updateAlloyOut();
});
alloyRowsEl.addEventListener("change", e => {
  const inp = e.target;
  if (!inp.classList || !inp.classList.contains("alock")) return;
  if (inp.value.trim() === "") return;
  const f = Number(inp.value);
  if (isFinite(f)) inp.value = String(Math.max(0, Math.floor(f)));
});
alloyRowsEl.addEventListener("click", e => {
  const c = e.target.closest(".aclr");
  if (!c) return;
  const inp = c.closest(".lockbox").querySelector("input");
  inp.value = "";
  inp.dispatchEvent(new Event("input", { bubbles: true }));
});

/* LP: components a_k, min_k/max_k fractions of total T, locked amounts L.
   Constraints (fractions):  min_k*T <= a_k <= max_k*T  →  for unlocked x (m vars)
   with fixed Lsum = Σ locked:  mn*Σx <= x_j + mn*Lsum   and  mx*Σx >= x_j + mx*Lsum
   Vertex-enumerate all m-row subsets of the linear constraint set. */
function alloySolve(contents, locks){
  const n = contents.length, eps = 1e-7, CAP = 1e6;
  const un = [], lk = [];
  let Lsum = 0;
  for (let i = 0; i < n; i++){
    if (locks[i] == null) un.push(i);
    else { lk.push(i); Lsum += locks[i]; }
  }
  const m = un.length;

  if (m === 0){                                   // all locked
    if (Lsum <= 0) return { feasible: false, allLocked: true, tLo: Lsum };
    for (let k = 0; k < n; k++){
      const a = locks[k];
      if (a < contents[k].min * Lsum - eps || a > contents[k].max * Lsum + eps)
        return { feasible: false, allLocked: true, tLo: Lsum };
    }
    return { feasible: true, allLocked: true, tLo: Lsum };
  }
  if (lk.length === 0){                           // none locked: per-1-ingot windows
    const sMin = contents.reduce((s, c) => s + c.min, 0);
    const sMax = contents.reduce((s, c) => s + c.max, 0);
    return {
      feasible: sMin <= 1 + eps && sMax >= 1 - eps,
      noneLocked: true,
      per100: contents.map(c => [c.min * 100, c.max * 100]),
    };
  }
  const pos = {};
  un.forEach((idx, j) => pos[idx] = j);
  const ones = () => new Array(m).fill(1);

  const rows = [];
  for (let k = 0; k < n; k++){
    const mn = contents[k].min, mx = contents[k].max;
    if (k in pos){
      const j = pos[k];
      let a1 = ones().map(v => v * mn); a1[j] -= 1;
      rows.push({ a: a1, b: -mn * Lsum });
      let a2 = ones().map(v => -v * mx); a2[j] += 1;
      rows.push({ a: a2, b: mx * Lsum });
    } else {
      const L = locks[k];
      rows.push({ a: ones().map(v =>  v * mn), b: L - mn * Lsum });
      rows.push({ a: ones().map(v => -v * mx), b: mx * Lsum - L });
    }
  }
  for (let j = 0; j < m; j++){
    const a = new Array(m).fill(0); a[j] = -1;      // x >= 0
    rows.push({ a, b: 0 });
  }
  rows.push({ a: ones(), b: CAP - Lsum });          // T <= CAP
  const R = rows.length;

  const seen = new Set(), pts = [], chosen = new Array(m);
  function solveSys(idx){
    const M = idx.map(i => rows[i].a.slice());
    const bv = idx.map(i => rows[i].b);
    for (let c = 0; c < m; c++){
      let p = c;
      for (let r = c + 1; r < m; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      if (Math.abs(M[p][c]) < 1e-12) return null;
      if (p !== c){ const t = M[p]; M[p] = M[c]; M[c] = t; const t2 = bv[p]; bv[p] = bv[c]; bv[c] = t2; }
      for (let r = 0; r < m; r++){
        if (r === c) continue;
        const f = M[r][c] / M[c][c];
        if (!f) continue;
        for (let cc = c; cc < m; cc++) M[r][cc] -= f * M[c][cc];
        bv[r] -= f * bv[c];
      }
    }
    const x = new Array(m);
    for (let r = 0; r < m; r++){
      x[r] = bv[r] / M[r][r];
      if (!isFinite(x[r])) return null;
    }
    return x;
  }
  function feasibleX(x){
    for (const row of rows){
      let s = 0;
      for (let j = 0; j < m; j++) s += row.a[j] * x[j];
      if (s > row.b + 1e-6) return false;
    }
    return true;
  }
  (function rec(start, depth){
    if (depth === m){
      const x = solveSys(chosen.slice(0, m));
      if (x && feasibleX(x)){
        const key = x.map(v => Math.round(v * 1e6)).join(",");
        if (!seen.has(key)){ seen.add(key); pts.push(x); }
      }
      return;
    }
    for (let i = start; i <= R - (m - depth); i++){
      chosen[depth] = i;
      rec(i + 1, depth + 1);
    }
  })(0, 0);

  if (!pts.length) return { feasible: false };
  const ranges = new Array(n).fill(null);
  for (let k = 0; k < n; k++){
    if (k in pos){
      const j = pos[k];
      let lo = Infinity, hi = -Infinity;
      for (const p of pts){ lo = Math.min(lo, p[j]); hi = Math.max(hi, p[j]); }
      ranges[k] = [lo, hi];
    } else ranges[k] = [locks[k], locks[k]];
  }
  let tLo = Infinity, tHi = -Infinity;
  for (const p of pts){
    const t = Lsum + p.reduce((s, v) => s + v, 0);
    tLo = Math.min(tLo, t); tHi = Math.max(tHi, t);
  }
  if (tHi <= eps) return { feasible: false };
  return { feasible: true, ranges, tLo, tHi };
}

function rngTxt(lo, hi){
  if (lo == null || hi == null) return "—";
  const a = Math.ceil(lo - 1e-9), b = Math.floor(hi + 1e-9);
  if (a > b) return "—";
  return a + " – " + b;
}
function ingTxt(t){
  const v = Math.round(t) / 100;
  return String(Math.round(v * 100) / 100);
}

function updateAlloyOut(){
  const contents = curContents(), locks = alloyState.locks;
  const res = alloySolve(contents, locks);
  const rows = alloyRowsEl.querySelectorAll(".arow");
  const lockedCount = locks.filter(v => v != null).length;

  rows.forEach((row, i) => {
    const cell = row.querySelector(".aval");
    cell.classList.remove("ok", "bad");
    if (res.allLocked){
      const t = res.tLo, c = contents[i], v = locks[i];
      const pct = t > 0 ? (100 * v) / t : 0;
      const ok = v >= c.min * t - 1e-6 && v <= c.max * t + 1e-6;
      cell.classList.add(ok ? "ok" : "bad");
      cell.textContent = v + " mB · " + pct.toFixed(1) + " % " + (ok ? "✓" : "✗");
    } else if (!res.feasible){
      cell.textContent = "—";
    } else if (res.noneLocked){
      const [lo, hi] = res.per100[i];
      const txt = rngTxt(lo, hi);
      cell.textContent = txt === "—" ? "—" : txt + " mB";
      if (txt === "—") cell.classList.add("bad");
    } else if (res.ranges && res.ranges[i]){
      const [lo, hi] = res.ranges[i];
      const txt = rngTxt(lo, hi);
      cell.textContent = txt === "—" ? "—" : txt + " mB";
      if (txt === "—") cell.classList.add("bad");
    } else cell.textContent = "—";
  });

  let cls = "aout", html = "";
  if (res.allLocked && res.feasible){
    cls += " ok";
    html = `<div class="atotal">VALID · ${res.tLo} mB · ${ingTxt(res.tLo)} ingots</div>` +
      `<div class="ahint">Every component sits inside its recipe window.</div>`;
  } else if (res.allLocked && !res.feasible){
    cls += " bad";
    html = `<div class="atotal">INVALID</div>` +
      `<div class="ahint">These locked amounts don't satisfy the recipe — see the ✗ rows above.</div>`;
  } else if (res.noneLocked){
    if (res.feasible){
      html = `<div class="atotal">Per 1 ingot (100 mB)</div>` +
        `<div class="ahint">Each row is that metal's allowed window for a single ingot. Type a value into a box to lock it and solve an exact batch.</div>`;
    } else {
      cls += " bad";
      html = `<div class="atotal">IMPOSSIBLE</div>` +
        `<div class="ahint">This recipe's percentages can't add up to a full ingot.</div>`;
    }
  } else if (res.feasible){
    const lo = Math.ceil(res.tLo - 1e-9), hi = Math.floor(res.tHi + 1e-9);
    if (lo > hi){
      cls += " bad";
      html = `<div class="atotal">IMPOSSIBLE</div>` +
        `<div class="ahint">No whole-mB batch fits these locks.</div>`;
    } else {
      html = `<div class="atotal">Total: ${lo} – ${hi} mB · ${ingTxt(lo)} – ${ingTxt(hi)} ingots</div>` +
        `<div class="ahint">${lockedCount} component${lockedCount === 1 ? "" : "s"} locked — every value shown above can appear in a valid mix.</div>`;
    }
  } else {
    cls += " bad";
    html = `<div class="atotal">IMPOSSIBLE</div>` +
      `<div class="ahint">These locked amounts can't form a valid alloy — adjust or clear them.</div>`;
  }
  alloyOutEl.className = cls;
  alloyOutEl.innerHTML = html;
}

function renderAlloy(){
  if (isChainId(alloyState.id)){ renderChain(); return; }
  document.getElementById("chainfoot").hidden = true;
  alloyRowsEl.className = "alist";
  const a = curAlloy();
  const contents = curContents();
  if (!alloyState.locks || alloyState.locks.length !== contents.length) resetLocks();

  alloyResEl.innerHTML =
    (a.i ? `<img src="${a.i}" alt="" loading="lazy">` : "") +
    `<span>${esc(a.n)}</span>` +
    `<small>${esc(a.id)}${a.variants ? " · " + esc(a.variants[alloyState.variant].label) + " variant" : ""} · 100 mB per ingot</small>`;

  if (a.variants){
    alloyVarEl.hidden = false;
    alloyVarEl.innerHTML = `<span class="lb">Variant</span>` + a.variants.map((v, i) =>
      `<button type="button" class="btn sm${i === alloyState.variant ? " on" : ""}" data-v="${i}">${esc(v.label)}</button>`).join("");
  } else {
    alloyVarEl.hidden = true;
    alloyVarEl.innerHTML = "";
  }

  alloyRowsEl.innerHTML = contents.map((c, i) => {
    const lock = alloyState.locks[i];
    return `<div class="arow${lock != null ? " locked" : ""}">
      <img class="aic" src="${c.i}" alt="" loading="lazy">
      <div class="amet"><div class="anm">${esc(c.n)}</div>
        <div class="awin">${c.min * 100} – ${c.max * 100} % window · ${esc(c.m)}</div></div>
      <div class="lockbox">
        <input class="alock" data-i="${i}" type="number" inputmode="numeric" min="0" step="1"
          placeholder="mB" value="${lock != null ? lock : ""}"
          title="Type mB to lock this component; clear to unlock">
        <button type="button" class="btn sm aclr" ${lock != null ? "" : "hidden"}
          title="Unlock this component">&#10005;</button>
      </div>
      <div class="aval" data-i="${i}"></div>
    </div>`;
  }).join("");

  updateAlloyOut();
}

function renderChain(){
  const c = CH.chains.find(x => x.id === alloyState.id) || CH.chains[0];
  document.getElementById("chainfoot").hidden = false;
  alloyVarEl.hidden = true;
  alloyVarEl.innerHTML = "";

  alloyResEl.innerHTML =
    `<img src="${CH.ic[c.ic]}" alt="" loading="lazy">` +
    `<span>${esc(c.n)}</span>` +
    `<small>${esc(c.item)} · production chain</small>`;

  const chip = ch =>
    `<span class="cchip" title="${esc(ch.ic)}">` +
      `<img src="${CH.ic[ch.ic]}" alt="" loading="lazy">` +
      `<span>${esc(ch.n)}</span>` +
      (ch.q ? `<span class="q">${esc(ch.q)}</span>` : "") +
    `</span>`;

  alloyRowsEl.className = "alist chain";
  alloyRowsEl.innerHTML = c.steps.map((s, i) => {
    const h = [];
    h.push(`<div class="chead">` +
      `<span class="cnum">${i + 1}</span>` +
      `<img class="cmi" src="${CH.ic[s.mi]}" alt="" loading="lazy">` +
      `<span class="cm">${esc(s.m)}</span>` +
      (s.t ? `<span class="ct">${esc(s.t)}</span>` : "") +
      (s.pack ? `<span class="badge pack">PACK</span>` : "") +
    `</div>`);
    h.push(`<div class="cflow">` +
      `<div class="cgrp"><span class="clab">In</span><div class="cchips">${(s.in || []).map(chip).join("")}</div></div>` +
      `<span class="carr">&rarr;</span>` +
      `<div class="cgrp"><span class="clab">Out</span><div class="cchips">${(s.out || []).map(chip).join("")}</div></div>` +
    `</div>`);
    if (s.note) h.push(`<div class="cnote">${esc(s.note)}</div>`);
    if (s.alts && s.alts.length) h.push(
      `<div class="calts"><span class="clab">Alternates</span>` +
      s.alts.map(a => `<div class="li">${esc(a)}</div>`).join("") + `</div>`);
    if (s.alloy) h.push(
      `<div class="cknow"><button type="button" class="btn sm" data-gotoalloy="${esc(s.alloy)}">` +
      `Open in calculator · ${esc(s.alloy)}</button></div>`);
    return `<div class="cstep">${h.join("")}</div>`;
  }).join("");

  const rel = (c.see || []).map(id => CH.chains.find(x => x.id === id)).filter(Boolean);
  alloyOutEl.className = "aout";
  alloyOutEl.innerHTML =
    `<div class="atotal">Related chains</div>` +
    (rel.length ? `<div class="arel">` + rel.map(t =>
      `<button type="button" class="btn sm" data-gochain="${esc(t.id)}">${esc(t.n)}</button>`
      ).join("") + `</div>` : "") +
    `<div class="ahint">Steps are the pack's own recipes — jar lookup with pack overrides winning — ` +
    `so tiers, temperatures and amounts match the game.</div>`;
}

document.getElementById("view-alloy").addEventListener("click", e => {
  const g = e.target.closest("[data-gotoalloy]");
  if (g){
    alloyState.id = g.getAttribute("data-gotoalloy");
    alloyState.variant = 0;
    resetLocks();
    alloySel.value = alloyState.id;
    renderAlloy();
    return;
  }
  const k = e.target.closest("[data-gochain]");
  if (k){
    alloyState.id = k.getAttribute("data-gochain");
    alloySel.value = alloyState.id;
    renderAlloy();
  }
});

/* ================= rocks & ores ================= */
const rockq     = document.getElementById("rockq");
const rockgrid  = document.getElementById("rockgrid");
const rockstat  = document.getElementById("rockstat");
const rockempty = document.getElementById("rockempty");
function renderRocks(){
  const R = DATA.rocks;
  const q = rockq.value.trim().toLowerCase();
  let shownRocks = 0, shownPairs = 0;
  const parts = [];
  for (const fid of R.order){
    const fam = R.families[fid];
    const cards = [];
    for (const rid of fam.rocks){
      const rock = R.rocks[rid];
      const rockHit = !q || (rock.n + " " + rid).toLowerCase().includes(q);
      const rows = [];
      for (const [mid, ranges, surf] of rock.o){
        const min = R.minerals[mid];
        if (!q || rockHit || (min.n + " " + mid).toLowerCase().includes(q)){
          const h = (surf ? `<span class="sf">surface</span> · ` : "") +
            ranges.map(([x, y]) => x + " – " + y).join(", ");
          rows.push(`<div class="orow"><div class="top">` +
            (min.i ? `<img src="${min.i}" alt="" loading="lazy">` : "") +
            `<span class="onm">${esc(min.n)}</span></div>` +
            `<div class="oh">${h}</div></div>`);
        }
      }
      if (!rows.length) continue;
      shownRocks++; shownPairs += rows.length;
      cards.push(`<section class="rock">` +
        `<header class="rockhead">` +
        (rock.i ? `<img src="${rock.i}" alt="" loading="lazy">` : "") +
        `<span class="rn">${esc(rock.n)}</span>` +
        `<span class="rc">${rows.length}</span></header>` +
        rows.join("") + `</section>`);
    }
    if (cards.length)
      parts.push(`<div class="fam">${esc(fam.n)} <span>· ${cards.length} rock${cards.length > 1 ? "s" : ""}</span></div>` +
        `<div class="rgrid">${cards.join("")}</div>`);
  }
  rockgrid.innerHTML = parts.join("");
  rockempty.hidden = shownRocks > 0;
  const totalRocks  = Object.keys(R.rocks).length;
  const totalMin    = Object.keys(R.minerals).length;
  const totalPairs  = Object.values(R.rocks).reduce((s, r) => s + r.o.length, 0);
  rockstat.innerHTML = q
    ? `<b>${shownRocks}</b> rock${shownRocks === 1 ? "" : "s"} · <b>${shownPairs}</b> hit${shownPairs === 1 ? "" : "s"}`
    : `<b>${totalRocks}</b> rocks · <b>${totalMin}</b> ores · <b>${totalPairs}</b> occurrences`;
}
rockq.addEventListener("input", renderRocks);

seedEl.addEventListener("input", render);
qEl.addEventListener("input", render);
sortEl.addEventListener("change", render);
syncFavUI();
syncModsUI();
render();
setView(curView, false);
