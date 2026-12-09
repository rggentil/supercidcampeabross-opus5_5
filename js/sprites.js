// sprites.js — every sprite, tile and background is drawn in code
const PAL = {
  k:'#1a1210', h:'#9aa4ad', H:'#e4eaee', s:'#eab58a', S:'#c98d64', w:'#f1ece0', W:'#b9b2a4',
  r:'#c0222c', R:'#7a1218', y:'#f2c14e', Y:'#b8862a', m:'#707a86', M:'#4a515b', b:'#5f3b20',
  c:'#2f5596', C:'#1c3156', g:'#3f8f3a', G:'#245a26', n:'#8a5a32', N:'#5a3519', o:'#efe6cf',
  t:'#262233', p:'#d77a8a', e:'#ffffff'
};
const mkC = (w, h) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return c; };
function fromMap(rows, scale = 1) {
  const h = rows.length, w = Math.max(...rows.map(r => r.length));
  const c = mkC(w * scale, h * scale), x = c.getContext('2d');
  rows.forEach((r, j) => { for (let i = 0; i < r.length; i++) { const p = PAL[r[i]]; if (p) { x.fillStyle = p; x.fillRect(i * scale, j * scale, scale, scale); } } });
  return c;
}
function flipC(c) { const f = mkC(c.width, c.height), x = f.getContext('2d'); x.translate(c.width, 0); x.scale(-1, 1); x.drawImage(c, 0, 0); return f; }
const pair = c => [c, flipC(c)]; // [facing right, facing left]
function stack(...layers) { // layers: [canvas, dx, dy]
  const c = mkC(layers[0][0].width, layers[0][0].height), x = c.getContext('2d');
  layers.forEach(([img, dx, dy]) => x.drawImage(img, dx || 0, dy || 0)); return c;
}
function rng(seed) { return () => { seed |= 0; seed = seed + 0x6D2B79F5 | 0; let t = Math.imul(seed ^ seed >>> 15, 1 | seed); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }

// ---------- El Cid (16x24, facing right) ----------
const CID_BODY = [
  "......kkkk......", ".....khHHHk.....", "....khhhHHHk....", "....khhhhhHk....",
  "...kkkkkkkkkk...", "...kmmmsssshk...", "...kmmmsskshk...", "...kmmssssssk...",
  "...kmmwwwwSsk...", "..kckmwwwwwwk...", ".kcckmwwwwwwk...", ".kcckkwwwwwk....",
  ".kcckrrkwwkrk...", ".kckrrryrrrrsk..", ".kckryyyyrrrsk..", ".kckrrryrrrrk...",
  ".kckrrryrrrrk...", ".kkkyyyyyyyyk..."];
const CID_LEGS = {
  stand: ["..kmmmkmmmk.....", "..kmmk.kmmk.....", "..kmmk.kmmk.....", "..kbbk.kbbk.....", "..kbbbkkbbbk....", "..kkkk.kkkkk...."],
  walk1: ["..kmmmkmmmk.....", ".kmmk...kmmk....", ".kmmk...kmmk....", "kbbk.....kbbk...", "kbbbk....kbbbk..", "kkkk.....kkkkk.."],
  walk2: ["...kmmmmmk......", "...kmmkmmk......", "....kmmmk.......", "....kbbbk.......", "....kbbbbk......", "....kkkkkk......"],
  jump:  ["..kmmmkmmmk.....", ".kmmk..kmmk.....", "kbbk...kmmk.....", "kbbk....kbbk....", "kkk.....kbbbk...", ".........kkkk..."]
};
const SHIELD_OV = [".kkkkk.", "kyyyyyk", "kyrrryk", "kyyryyk", "kyyryyk", ".kyryk.", ".kyyyk.", "..kyk..", "...k..."];
const SWORD_OV = ["..............H.", "..............HM", "..............HM", "..............HM", "..............HM",
  "..............HM", "..............HM", "..............HM", "..............HM", "..............HM", "............yyyy", "..............N."];

// ---------- Babieca (24x16) ----------
const HORSE_TOP = [
  "...................kk...", "..................kwwk..", ".................kwwwwk.", "................kwwwkwwk",
  "..kkk..........kwwwwwwWk", ".kwwWk........kwwwwkkkk.", "kwWkWk.kkkkkkkwwwwk.....", "kWk.kkkrrrrrrrkwwwk.....",
  "kk..kwyyyyyyyykwwwk.....", "...kwwwwwwwwwwwwwwk.....", "...kwwwwwwwwwwwwwWk.....", "...kWwwkkkkkkkkWWWk....."];
const HORSE_LEGS = [
  ["...kWk.kWk...kWkkWk.....", "..kWk..kWk...kWk.kWk....", "..kWk...kWk..kWk..kWk...", "..kk....kkk..kk....kk..."],
  ["....kWkWk.....kWWk......", "....kWkWk.....kWWk......", "...kWk.kWk...kWkkWk.....", "...kk...kk...kk..kk....."]];

// ---------- Foes ----------
const BOAR = ["................", "....kkkkkkk.....", "..kkNNNNNNNkk...", ".kNNnnnnnnnNNk..", "kNnnnnnnnnnnnNk.", "kNnnnnnnnnnnnnkk",
  "kNnnnnnnnnnnkrnk", ".kNnnnnnnnnnnnnk", ".kNNnnnnnnnnnpnk"];
const BOAR_LEGS = [["..kNNkkkkNNkkok.", "..kNk...kNk.....", "..kk....kk......"], ["..kNNkkkkNNkkok.", "...kNk..kNk.....", "...kk...kk......"]];
const CROW = [
  ["....k...........", "....kk..........", "....ktk.........", ".....ktk........", ".....kttk.......", "..kkkkttkkk.....",
   ".kttttttttkk....", "kttttttttttrkyy.", ".kkttttttttkyk..", "...kkkttkkk.....", ".....kk.kk......", "................"],
  ["................", "................", "................", "................", "................", "..kkkkkkkkk.....",
   ".kttttttttkk....", "kttttttttttrkyy.", ".kkttttttttkyk..", "....kttk........", "....ktk.........", "....kk.........."]];
const ARCHER = [
  "................", "................", ".....kkkkk......", "....khhhhhk.....", "...khhhhhhhk....", "..kkkkkkkkkkk...",
  "....kssssssk....", "....ksssksk.....", "....kssssssk....", "....kkSsssk.....", "...kgGkkkkGk.k..", "..kgggGggggk..k.",
  "..kgggGggggsk.k.", "..kgggGgggggk..k", "..kgggGgggggk..k", "..kgggGggggsk.k.", "..knnnnnnnnk.k..", "..kgggggggk.k...",
  "...kMMkMMk......", "...kMMkMMk......", "...kMMkMMk......", "...kbbkbbk......", "...kbbbkbbbk....", "...kkkk.kkkk...."];
const BOSS = [
  "...kkkkk....", "..khhhhhk...", ".khhhhhhHk..", ".khkkkkkkk..", ".khhhhhhhk..", ".kkkkkkkkk..", "kyryryryryk.",
  "kyryryryrysk", "kyryryryrysk", "kyryryryryk.", "kkkkkkkkkkk.", ".kyryryryk..", ".kmmmkmmmk..", ".kmmk.kmmk..",
  ".kbbk.kbbk..", "kkkkk.kkkkk."];

// ---------- Items & icons ----------
const ITEM_SHIELD = ["...kkkkkkkk.....", "..kyyyyyyyyk....", "..kyyrrrryyk....", "..kyyyrryyyk....", "..kyyyrryyyk....", "..kyyyrryyyk....",
  "...kyyrryyk.....", "...kyyrryyk.....", "....kyyyyk......", "....kyyyyk......", ".....kyyk.......", "......kk........"];
const ITEM_SWORD = ["............kk..", "...........kHk..", "..........kHMk..", ".........kHMk...", "........kHMk....", ".......kHMk.....",
  "..k...kHMk......", "..kk.kHMk.......", "...kkHMk........", "...kykk.........", "..kyykkk........", ".kNkk..k........", "kNk.............", "kk.............."];
const ITEM_SHOE = ["..kkk....kkk....", ".kyyyk..kyyyk...", ".kyeyk..kyeyk...", ".kyyyk..kyyyk...", ".kyyyk..kyyyk...", ".kyeyk..kyeyk...",
  ".kyyyykkyyyyk...", "..kyyyyyyyyk....", "..kYyeyyeyYk....", "...kYYYYYYk.....", "....kkkkkk......"];
const ITEM_CROSS = [".....kkk........", ".....kyyk.......", ".....kyyk.......", "..kkkkyykkkk....", "..kyyyrryyyk....", "..kkkkyykkkk....",
  ".....kyyk.......", ".....kyyk.......", ".....kyyk.......", ".....kYYk.......", ".....kkkk......."];
const ICON_HELM = ["..kkkk..", ".khHHk..", "khhhHHk.", "khhhhhk.", "kkkkkkk.", "kmssshk.", "kmwwwwk.", ".kkkkk.."];
const ICON_GLASS = ["kkkkkk", "kyyyyk", ".kyyk.", "..kk..", ".k..k.", "kyyyyk", "kkkkkk"];

// ---------- Tiles (16x16) ----------
function tile(draw) { const c = mkC(16, 16), x = c.getContext('2d'); draw(x); return c; }
function speckle(x, seed, cols, n) { const r = rng(seed); for (let i = 0; i < n; i++) { x.fillStyle = cols[i % cols.length]; x.fillRect(r() * 16 | 0, r() * 16 | 0, 1 + (r() * 2 | 0), 1); } }
function makeTiles(theme) {
  const earth = theme.earth || ['#9a5b2e', '#6e3d1c', '#b8743c'], grass = theme.grass || ['#4c9a2a', '#7cc44a', '#2f6b1c'];
  const T = {};
  T.earth = tile(x => { x.fillStyle = earth[0]; x.fillRect(0, 0, 16, 16); speckle(x, 7, [earth[1], earth[2]], 26); });
  T.top = tile(x => { x.drawImage(T.earth, 0, 0); x.fillStyle = grass[0]; x.fillRect(0, 0, 16, 5);
    x.fillStyle = grass[1]; x.fillRect(0, 0, 16, 2); x.fillStyle = grass[2];
    for (let i = 0; i < 16; i += 3) x.fillRect(i, 5, 2, 1 + (i % 2)); });
  T.brick = tile(x => { x.fillStyle = theme.brick || '#d2a35c'; x.fillRect(0, 0, 16, 16); x.fillStyle = 'rgba(255,240,200,.35)';
    x.fillRect(0, 0, 16, 1); x.fillRect(0, 8, 16, 1); x.fillStyle = theme.mortar || '#7a5226';
    x.fillRect(0, 7, 16, 1); x.fillRect(0, 15, 16, 1); x.fillRect(4, 0, 1, 7); x.fillRect(12, 8, 1, 7); });
  T.stone = tile(x => { x.fillStyle = '#8d8f96'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#c3c6cc'; x.fillRect(0, 0, 16, 2); x.fillRect(0, 0, 2, 16);
    x.fillStyle = '#55575e'; x.fillRect(0, 14, 16, 2); x.fillRect(14, 0, 2, 16); x.fillStyle = '#6f7178'; x.fillRect(5, 6, 4, 1); x.fillRect(8, 7, 1, 3); });
  T.used = tile(x => { x.fillStyle = '#5a3a22'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#3a2412'; x.strokeStyle = '#3a2412'; x.lineWidth = 1;
    x.strokeRect(0.5, 0.5, 15, 15); [[2, 2], [12, 2], [2, 12], [12, 12]].forEach(([a, b]) => x.fillRect(a, b, 2, 2)); });
  T.chest = [0, 1, 2, 1].map(f => tile(x => {
    x.fillStyle = '#a8161f'; x.fillRect(0, 0, 16, 16); x.fillStyle = '#e8a93a'; x.fillRect(0, 0, 16, 1); x.fillRect(0, 0, 1, 16);
    x.fillStyle = '#5a0a0f'; x.fillRect(0, 15, 16, 1); x.fillRect(15, 0, 1, 16);
    x.fillStyle = ['#f2c14e', '#ffe39a', '#fff6d8'][f]; // golden castle of Castile
    x.fillRect(4, 6, 8, 6); x.fillRect(3, 4, 2, 2); x.fillRect(7, 3, 2, 3); x.fillRect(11, 4, 2, 2); x.fillRect(4, 12, 8, 1);
    x.fillStyle = '#5a0a0f'; x.fillRect(7, 9, 2, 3); }));
  T.spike = tile(x => { for (let i = 0; i < 4; i++) { x.fillStyle = '#c9ccd2'; x.beginPath(); x.moveTo(i * 4, 16); x.lineTo(i * 4 + 2, 7); x.lineTo(i * 4 + 4, 16); x.fill();
    x.fillStyle = '#6b6e75'; x.fillRect(i * 4 + 2, 9, 1, 7); } });
  T.gate = tile(x => { x.fillStyle = '#2c2c33'; for (let i = 1; i < 16; i += 5) x.fillRect(i, 0, 2, 16); x.fillRect(0, 4, 16, 2); x.fillRect(0, 11, 16, 2);
    x.fillStyle = '#6a6a75'; for (let i = 1; i < 16; i += 5) x.fillRect(i, 0, 1, 16); });
  return T;
}

function makeCoins() {
  return [8, 6, 2, 6].map(wd => { const c = mkC(8, 10), x = c.getContext('2d'), o = (8 - wd) / 2;
    x.fillStyle = '#7a4d0a'; x.fillRect(o, 1, wd, 8); x.fillRect(o + (wd > 2 ? 1 : 0), 0, Math.max(wd - 2, 1), 10);
    x.fillStyle = '#f2c14e'; if (wd > 2) { x.fillRect(o + 1, 1, wd - 2, 8); x.fillStyle = '#ffe9a6'; x.fillRect(o + 1, 1, 1, 7); }
    if (wd >= 6) { x.fillStyle = '#b8862a'; x.fillRect(3.5, 3, 1, 4); x.fillRect(2.5, 4, 3, 1); } return c; });
}

// ---------- Parallax backgrounds (tile every 512 px) ----------
function makeTheme(t) {
  const W = 512, H = 224, sky = mkC(384, 224), sx = sky.getContext('2d');
  const g = sx.createLinearGradient(0, 0, 0, 224); t.sky.forEach((c, i) => g.addColorStop(i / (t.sky.length - 1), c));
  sx.fillStyle = g; sx.fillRect(0, 0, 384, 224);
  const R = rng(t.seed);
  if (t.stars) for (let i = 0; i < 90; i++) { sx.fillStyle = R() < 0.2 ? '#fff6c8' : '#9fb0e8'; sx.fillRect(R() * 384 | 0, R() * 140 | 0, 1, 1); }
  if (t.orb) { const [ox, oy, rr, col, glow] = t.orb; const rg = sx.createRadialGradient(ox, oy, 0, ox, oy, rr * 3);
    rg.addColorStop(0, glow); rg.addColorStop(1, glow.replace(/[0-9.]+\)$/, '0)')); sx.fillStyle = rg; sx.fillRect(0, 0, 384, 224);
    sx.fillStyle = col; sx.beginPath(); sx.arc(ox, oy, rr, 0, 7); sx.fill(); }
  const layer = draw => { const c = mkC(W, H), x = c.getContext('2d'); draw(x, rng(t.seed + c.width)); return c; };
  const wave = (x, base, amp, ks, col) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H);
    for (let i = 0; i <= W; i += 4) { let y = base; ks.forEach(([k, a, p]) => y -= Math.sin(i / W * Math.PI * 2 * k + p) * amp * a); x.lineTo(i, y); }
    x.lineTo(W, H); x.fill(); };
  const castle = (x, cx, base, s, col) => { x.fillStyle = col; x.fillRect(cx, base - 22 * s, 40 * s, 22 * s);
    [[0, 34], [16, 44], [32, 30]].forEach(([dx, h]) => { x.fillRect(cx + dx * s - 2 * s, base - h * s, 12 * s, h * s);
      for (let i = 0; i < 3; i++) x.fillRect(cx + dx * s - 2 * s + i * 4.5 * s, base - h * s - 3 * s, 3 * s, 3 * s); }); };
  const pine = (x, px, base, h, col) => { x.fillStyle = col; for (let i = 0; i < 3; i++) { const w = h * (0.5 - i * 0.12), y = base - h * (0.25 + i * 0.25);
    x.beginPath(); x.moveTo(px - w / 2, y + h * 0.35); x.lineTo(px, y - h * 0.15); x.lineTo(px + w / 2, y + h * 0.35); x.fill(); } x.fillRect(px - 1, base - h * 0.2, 3, h * 0.2); };
  const poplar = (x, px, base, h, col) => { x.fillStyle = col; x.beginPath(); x.ellipse(px, base - h / 2, h / 6, h / 2, 0, 0, 7); x.fill(); };
  const cloud = (x, cx, cy, s) => { x.fillStyle = 'rgba(255,255,255,.92)'; [[0, 0, 10], [10, -5, 12], [22, 0, 9], [11, 3, 10]].forEach(([a, b, r]) => { x.beginPath(); x.arc(cx + a * s, cy + b * s, r * s, 0, 7); x.fill(); }); };

  const L = t.layers.map(([kind, f, col, extra]) => ({ f, c: layer((x, r) => {
    if (kind === 'clouds') for (let i = 0; i < 5; i++) cloud(x, 40 + i * 100 + r() * 30, 30 + r() * 50, 0.8 + r() * 0.6);
    if (kind === 'mount') { wave(x, 150, 34, [[2, 1, 0], [5, 0.45, 1], [9, 0.2, 2]], col); if (extra) wave(x, 168, 14, [[3, 1, 1]], extra); }
    if (kind === 'hills') wave(x, 178, 12, [[2, 1, 1.5], [4, 0.5, 0]], col);
    if (kind === 'castles') { wave(x, 186, 8, [[2, 1, 0.5]], col); castle(x, 60, 182, 1.2, col); castle(x, 330, 186, 0.8, col); if (extra) for (let i = 0; i < 12; i++) poplar(x, 20 + i * 42 + r() * 10, 190, 26 + r() * 14, extra); }
    if (kind === 'pines') { wave(x, 190, 6, [[3, 1, 0]], col); for (let i = 0; i < 26; i++) pine(x, i * 20 + r() * 8, 194, extra[0] + r() * extra[1], col); }
  }) }));
  return { sky, layers: L };
}

const THEMES = {
  day: { seed: 3, sky: ['#4ea6e0', '#9fd6f2', '#dff3fb'], orb: [320, 40, 12, '#fff3b0', 'rgba(255,240,170,.45)'],
    layers: [['clouds', 0.08], ['mount', 0.15, '#8cadc9', '#a9c3d6'], ['castles', 0.3, '#c99a45', '#6f8f3a'], ['hills', 0.5, '#79a948']] },
  dusk: { seed: 11, sky: ['#2e1b4f', '#a2406a', '#f28a4c', '#ffd27a'], orb: [90, 150, 22, '#ffe2a0', 'rgba(255,170,90,.5)'],
    earth: ['#7d4a2c', '#552f19', '#9c6338'], grass: ['#7a8a2a', '#a8b84a', '#4f5c18'], brick: '#c99060', mortar: '#6b3f22',
    layers: [['mount', 0.12, '#7a3d63', '#8f4a6a'], ['castles', 0.28, '#4a2340'], ['hills', 0.5, '#3a1f33']] },
  night: { seed: 21, sky: ['#070b24', '#17204d', '#2b3a72'], stars: true, orb: [300, 46, 14, '#f3f0d8', 'rgba(200,210,255,.3)'],
    earth: ['#5b4636', '#3b2b20', '#776050'], grass: ['#2f6b4a', '#4f9a6a', '#1c4430'], brick: '#9a8f86', mortar: '#4a403a',
    layers: [['mount', 0.12, '#1f2a5a', '#25336a'], ['pines', 0.3, '#14204a', [34, 20]], ['pines', 0.55, '#0c1532', [46, 22]]] }
};

// ---------- Build everything once ----------
const SPR = (() => {
  const S = { cid: {}, tiles: {}, themes: {} };
  const shield = fromMap(SHIELD_OV), sword = fromMap(SWORD_OV);
  for (const k in CID_LEGS) {
    const base = fromMap(CID_BODY.concat(CID_LEGS[k]));
    S.cid[k] = [pair(base), pair(stack([base], [shield, 0, 10])), pair(stack([base], [shield, 0, 10], [sword, 0, 2]))];
  }
  const cidTop = fromMap(CID_BODY);
  S.cidTop = [pair(cidTop), pair(stack([cidTop], [shield, 0, 10])), pair(stack([cidTop], [shield, 0, 10], [sword, 0, 2]))];
  S.horse = HORSE_LEGS.map(l => pair(fromMap(HORSE_TOP.concat(l))));
  S.boar = BOAR_LEGS.map(l => pair(fromMap(BOAR.concat(l))));
  S.crow = CROW.map(m => pair(fromMap(m)));
  const archer = fromMap(ARCHER);
  const aim = stack([archer]); { const x = aim.getContext('2d'); x.fillStyle = '#5a3519'; x.fillRect(9, 13, 7, 1); x.fillStyle = '#c9ccd2'; x.fillRect(15, 12, 1, 3); }
  S.archer = [pair(archer), pair(aim)];
  S.boss = pair(fromMap(BOSS, 2));
  S.items = { shield: fromMap(ITEM_SHIELD), tizona: fromMap(ITEM_SWORD), shoe: fromMap(ITEM_SHOE), cross: fromMap(ITEM_CROSS) };
  S.helm = fromMap(ICON_HELM); S.glass = fromMap(ICON_GLASS);
  S.coins = makeCoins();
  for (const k in THEMES) { S.themes[k] = makeTheme(THEMES[k]); S.tiles[k] = makeTiles(THEMES[k]); }
  return S;
})();
