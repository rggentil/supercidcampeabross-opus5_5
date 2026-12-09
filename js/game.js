// game.js — state, input, physics and rules
const TS = 16, VW = 384, VH = 224, ROWS = 14;
const SOLID = new Set(['G', 'B', 'S', 'U', 'C', 'A', 'H', 'L', 'W']);
const CHESTS = 'CAHL';

// ---------- input ----------
const keys = {}, pressed = {};
const KEYMAP = { ArrowLeft: 'left', KeyA: 'left', ArrowRight: 'right', KeyD: 'right', ArrowUp: 'jump', KeyW: 'jump', Space: 'jump', KeyZ: 'jump',
  KeyX: 'b', KeyJ: 'b', ShiftLeft: 'b', ShiftRight: 'b', ArrowDown: 'down', KeyS: 'down', Enter: 'start', KeyP: 'pause', Escape: 'pause', KeyM: 'mute' };
function press(k) { if (!keys[k]) pressed[k] = true; keys[k] = true; SFX.unlock(); }
function release(k) { keys[k] = false; }
addEventListener('keydown', e => { const k = KEYMAP[e.code]; if (!k) return; e.preventDefault(); if (!e.repeat) press(k); });
addEventListener('keyup', e => { const k = KEYMAP[e.code]; if (k) { e.preventDefault(); release(k); } });

// ---------- state ----------
const G = { state: 'title', t: 0, stateT: 0, lvl: 0, score: 0, coins: 0, lives: 3, power: 0, time: 0, timeAcc: 0, cpHit: false,
  paused: false, combo: 0, shake: 0, phase: 0, hi: 0 };
try { G.hi = +localStorage.getItem('supercid.hi') || 0; } catch (e) {}
function saveHi() { if (G.score > G.hi) { G.hi = G.score; try { localStorage.setItem('supercid.hi', String(G.hi)); } catch (e) {} } }
let L = null, P = null, cam = 0;

const DEF = { boar: { w: 14, h: 11 }, crow: { w: 14, h: 10 }, archer: { w: 12, h: 22 }, boss: { w: 20, h: 30, hp: 6 } };
function makeEnt(type, tx, ty) {
  const d = DEF[type], y = (ty + 1) * TS - d.h;
  return { type, w: d.w, h: d.h, x: tx * TS + (TS - d.w) / 2, y, baseY: y, vx: 0, vy: 0, dir: -1, active: false, dead: 0, t: 0, hp: d.hp || 1, cd: 60, inv: 0, aim: 0, jt: 0 };
}

function startGame() {
  Object.assign(G, { score: 0, coins: 0, lives: 3, power: 0, lvl: 0, cpHit: false, paused: false });
  loadLevel(0);
}

function loadLevel(i) {
  const d = LEVELS[i]();
  L = Object.assign({}, d, { g: d.g.map(r => r.slice()), ents: [], items: [], parts: [], bumps: [], tiles: SPR.tiles[d.theme], bg: SPR.themes[d.theme],
    goalOn: !d.boss, flagY: 2 * TS + 2, towerFlag: 0, bossOn: false });
  const sx = (G.cpHit && d.cp) ? d.cp : d.start;
  P = { x: sx * TS + 2, y: 12 * TS - 22, w: 12, h: 22, vx: 0, vy: 0, dir: 1, onG: true, power: G.power, inv: 0, ride: 0, atk: 0, atkCd: 0, anim: 0, jbuf: 0, coy: 0, hidden: false };
  for (const e of d.ents) { const ent = makeEnt(e.type, e.tx, e.ty); if (e.type === 'boss' || Math.abs(ent.x - P.x) > 120) L.ents.push(ent); }
  G.time = d.time; G.timeAcc = 0; G.combo = 0; G.shake = 0;
  cam = Math.max(0, Math.min(P.x - 150, L.w * TS - VW));
  G.state = 'card'; G.stateT = 0; SFX.stopMusic();
}

// ---------- physics ----------
const tileAt = (tx, ty) => (ty < 0 || ty >= ROWS || tx < 0 || tx >= L.w) ? '.' : L.g[ty][tx];
function solid(tx, ty) { if (tx < 0 || tx >= L.w) return true; if (ty < 0 || ty >= ROWS) return false; return SOLID.has(L.g[ty][tx]); }
const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;
function moveX(e) {
  e.x += e.vx; const t = Math.floor(e.y / TS), b = Math.floor((e.y + e.h - 0.01) / TS);
  if (e.vx > 0) { const tx = Math.floor((e.x + e.w - 0.01) / TS); for (let ty = t; ty <= b; ty++) if (solid(tx, ty)) { e.x = tx * TS - e.w; return 1; } }
  else if (e.vx < 0) { const tx = Math.floor(e.x / TS); for (let ty = t; ty <= b; ty++) if (solid(tx, ty)) { e.x = (tx + 1) * TS; return -1; } }
  return 0;
}
function moveY(e) {
  e.y += e.vy; e.onG = false;
  const l = Math.floor(e.x / TS), r = Math.floor((e.x + e.w - 0.01) / TS);
  if (e.vy >= 0) { const ty = Math.floor((e.y + e.h) / TS); for (let tx = l; tx <= r; tx++) if (solid(tx, ty)) { e.y = ty * TS - e.h; e.vy = 0; e.onG = true; return null; } }
  else { const ty = Math.floor(e.y / TS), cx = Math.floor((e.x + e.w / 2) / TS); let hit = null;
    if (solid(cx, ty)) hit = cx; else for (let tx = l; tx <= r; tx++) if (solid(tx, ty)) { hit = tx; break; }
    if (hit !== null) { e.y = (ty + 1) * TS; e.vy = 0; return [hit, ty]; } }
  return null;
}

// ---------- rules ----------
function popText(s, x, y) { L.parts.push({ type: 'text', s, x, y, t: 0 }); }
function addScore(n, x, y) { G.score += n; if (x !== undefined) popText(String(n), x, y); }
function addCoin() { G.coins++; G.score += 200; SFX.coin(); if (G.coins >= 100) { G.coins -= 100; G.lives++; SFX.life(); popText('1UP', P.x, P.y - 8); } }
function coinPop(tx, ty) { L.parts.push({ type: 'coin', x: tx * TS + 4, y: ty * TS - 8, vy: -5, t: 0 }); }
function debris(tx, ty, col) { for (let i = 0; i < 4; i++) L.parts.push({ type: 'deb', col, x: tx * TS + (i % 2) * 8 + 4, y: ty * TS + (i >> 1) * 8 + 4, vx: (i % 2 ? 1.4 : -1.4), vy: (i >> 1 ? -4 : -6), t: 0 }); }

function hitBlock(tx, ty) {
  const c = L.g[ty][tx];
  for (const e of L.ents) if (!e.dead && e.active && e.type !== 'boss' && e.type !== 'arrow' && e.x + e.w > tx * TS && e.x < tx * TS + TS && Math.abs(e.y + e.h - ty * TS) < 4) killEnt(e, 'flip', 100);
  if (tileAt(tx, ty - 1) === 'o') { L.g[ty - 1][tx] = '.'; addCoin(); coinPop(tx, ty - 1); }
  if (CHESTS.includes(c)) {
    L.g[ty][tx] = 'U'; L.bumps.push({ tx, ty, t: 0 });
    if (c === 'C') { addCoin(); coinPop(tx, ty); }
    else { const kind = c === 'A' ? (P.power >= 1 ? 'tizona' : 'shield') : c === 'H' ? 'shoe' : 'cross';
      L.items.push({ kind, x: tx * TS + 1, y: ty * TS, by: ty * TS, w: 14, h: 14, vx: 0, vy: 0, emerge: 14 }); SFX.sprout(); }
  } else if (c === 'B') {
    if (P.power >= 1) { L.g[ty][tx] = '.'; debris(tx, ty, L.theme === 'night' ? '#9a8f86' : '#d2a35c'); G.score += 50; SFX.brk(); }
    else { L.bumps.push({ tx, ty, t: 0 }); SFX.bump(); }
  } else SFX.bump();
}

function collect(it) {
  it.gone = true;
  if (it.kind === 'shield') { P.power = Math.max(P.power, 1); SFX.power(); popText('SHIELD', it.x - 8, it.y); }
  if (it.kind === 'tizona') { P.power = 2; SFX.power(); popText('TIZONA!', it.x - 12, it.y); }
  if (it.kind === 'shoe') { P.ride = 660; SFX.horse(); popText('BABIECA!', it.x - 16, it.y); }
  if (it.kind === 'cross') { G.lives++; SFX.life(); popText('1UP', it.x, it.y); return; }
  G.power = P.power; addScore(1000);
}

function killEnt(e, how, pts) {
  if (e.type === 'arrow' || e.type === 'mace') { e.gone = true; return; }
  e.dead = 1; e.how = how;
  if (how === 'flip') { e.vy = -4; e.vx = P.x < e.x ? 1 : -1; SFX.kick(); }
  if (pts) addScore(pts, e.x, e.y - 4);
}

function hurtBoss(e) {
  if (e.inv > 0 || e.dead) return;
  e.hp--; e.inv = 70; G.shake = 8; SFX.bossHit();
  if (e.hp <= 0) {
    killEnt(e, 'flip', 5000); G.shake = 24;
    for (let y = 0; y < ROWS; y++) for (let x = 0; x < L.w; x++) if (L.g[y][x] === 'W') { L.g[y][x] = '.'; debris(x, y, '#3a3a44'); }
    L.goalOn = true; SFX.stopMusic(); SFX.power(); setTimeout(() => { if (G.state === 'play') SFX.music('main', L.tr); }, 1500);
    for (const m of L.ents) if (m.type === 'mace') m.gone = true;
  }
}

function hurt() {
  if (P.inv > 0 || P.ride > 0 || G.state !== 'play') return;
  if (P.power > 0) { P.power--; G.power = P.power; P.inv = 120; SFX.hurt(); } else die();
}
function die() { if (G.state !== 'play') return; G.state = 'dying'; G.stateT = 0; P.vy = -6; P.vx = 0; P.ride = 0; SFX.die(); }

// ---------- updates ----------
function updPlayer() {
  const run = keys.b, maxV = P.ride > 0 ? 3.3 : run ? 2.6 : 1.6, acc = P.onG ? 0.14 : 0.09;
  if (keys.left && !keys.right) { P.vx -= acc * (P.vx > 0 && P.onG ? 2.5 : 1); P.dir = -1; if (P.vx < -maxV) P.vx = Math.min(P.vx + 0.1, -maxV); }
  else if (keys.right && !keys.left) { P.vx += acc * (P.vx < 0 && P.onG ? 2.5 : 1); P.dir = 1; if (P.vx > maxV) P.vx = Math.max(P.vx - 0.1, maxV); }
  else if (P.onG) { P.vx *= 0.8; if (Math.abs(P.vx) < 0.05) P.vx = 0; }
  P.jbuf = pressed.jump ? 7 : Math.max(0, P.jbuf - 1);
  P.coy = P.onG ? 6 : Math.max(0, P.coy - 1);
  if (P.jbuf > 0 && P.coy > 0) { P.vy = -(6.4 + Math.abs(P.vx) * 0.26); P.jbuf = 0; P.coy = 0; P.onG = false; SFX.jump(); }
  P.vy = Math.min(P.vy + ((keys.jump && P.vy < 0) ? 0.32 : 0.75), 7);
  if (pressed.b && P.power >= 2 && P.atkCd <= 0 && P.ride <= 0) { P.atk = 16; P.atkCd = 22; SFX.slash(); }
  if (P.atkCd > 0) P.atkCd--;
  if (moveX(P)) P.vx = 0;
  if (P.vy < 0) { // corner correction: slip past block corners instead of bonking
    const ty = Math.floor((P.y + P.vy) / TS), l = Math.floor(P.x / TS), r = Math.floor((P.x + P.w - 0.01) / TS);
    if (l !== r && solid(l, ty) !== solid(r, ty)) { const o = solid(l, ty) ? (l + 1) * TS - P.x : P.x + P.w - r * TS; if (o <= 4) P.x += solid(l, ty) ? o : -o; }
  }
  const hit = moveY(P); if (hit) hitBlock(hit[0], hit[1]);
  if (P.onG) G.combo = 0;
  P.anim += Math.abs(P.vx) * 0.5;
  // coins and spikes
  const l = Math.floor(P.x / TS), r = Math.floor((P.x + P.w - 0.01) / TS), t = Math.floor(P.y / TS), b = Math.floor((P.y + P.h - 0.01) / TS);
  for (let tx = l; tx <= r; tx++) for (let ty = t; ty <= b; ty++) {
    const c = tileAt(tx, ty);
    if (c === 'o') { L.g[ty][tx] = '.'; addCoin(); }
    if (c === '^' && P.y + P.h > ty * TS + 8) { if (P.ride > 0) P.vy = -5; else { hurt(); if (G.state === 'play') P.vy = -5; } }
  }
  if (P.atk > 0) { P.atk--; if (P.atk > 3 && P.atk < 14) {
    const box = { x: P.dir > 0 ? P.x + P.w - 2 : P.x - 22, y: P.y + 2, w: 24, h: 18 };
    for (const e of L.ents) if (!e.dead && !e.gone && e.active && overlap(box, e)) { if (e.type === 'boss') hurtBoss(e); else killEnt(e, 'flip', 200); }
  } }
  if (P.inv > 0) P.inv--;
  if (P.ride > 0 && --P.ride === 0) SFX.hurt();
  if (L.cp && P.x > L.cp * TS) G.cpHit = true;
  if (P.y > VH + 24) die();
}

function updEnt(e) {
  if (!e.active) { if (e.x < cam + VW + 24) { e.active = true; if (e.type === 'boss') { L.bossOn = true; SFX.music('boss'); } } else return; }
  e.t++;
  if (e.dead) { e.dead++; if (e.how === 'flip') { e.vy += 0.4; e.y += e.vy; e.x += e.vx; } if (e.dead > (e.how === 'flip' ? 120 : 30)) e.gone = true; return; }
  if (e.inv > 0) e.inv--;
  if (e.type === 'boar') {
    if (!e.vx) e.vx = -0.6; e.vy = Math.min(e.vy + 0.4, 6);
    const h = moveX(e); if (h) e.vx = h > 0 ? -0.6 : 0.6; moveY(e); e.dir = e.vx > 0 ? 1 : -1;
  } else if (e.type === 'crow') {
    if (!e.vx) e.vx = -0.8; e.x += e.vx; e.y = e.baseY + Math.sin(e.t * 0.06) * 18;
    if (e.x < P.x - 150) e.vx = 0.8; else if (e.x > P.x + 220 && e.vx > 0) e.vx = -0.8; e.dir = e.vx > 0 ? 1 : -1;
  } else if (e.type === 'archer') {
    e.vy = Math.min(e.vy + 0.4, 6); moveY(e); e.dir = P.x < e.x ? -1 : 1;
    if (--e.cd <= 0 && Math.abs(P.x - e.x) < 230) { e.aim = 26; e.cd = 150; }
    if (e.aim > 0 && --e.aim === 0) { L.ents.push({ type: 'arrow', x: e.x + (e.dir > 0 ? e.w : -10), y: e.y + 12, w: 10, h: 3, vx: e.dir * 2.4, vy: 0, dir: e.dir, active: true, dead: 0, t: 0 }); SFX.arrow(); }
  } else if (e.type === 'arrow') {
    e.x += e.vx; if (solid(Math.floor((e.x + (e.vx > 0 ? e.w : 0)) / TS), Math.floor((e.y + 1) / TS)) || e.x < cam - 40 || e.x > cam + VW + 40) e.gone = true;
  } else if (e.type === 'mace') {
    e.vy += 0.25; e.x += e.vx; e.y += e.vy; if (e.y > VH + 20) e.gone = true;
  } else if (e.type === 'boss') {
    const spd = 0.6 + (6 - e.hp) * 0.15; e.vy = Math.min(e.vy + 0.4, 7);
    if (e.onG) { e.dir = P.x + P.w / 2 < e.x + e.w / 2 ? -1 : 1; e.vx = e.dir * spd;
      if (++e.jt > 110 - (6 - e.hp) * 10) { e.jt = 0; e.vy = -7.5; e.vx = e.dir * (spd + 0.9); } }
    moveX(e); const air = !e.onG; moveY(e); if (air && e.onG) { G.shake = 8; SFX.bump(); }
    if (e.hp <= 4 && --e.cd <= 0) { e.cd = 95; L.ents.push({ type: 'mace', x: e.x + e.w / 2 - 4, y: e.y + 4, w: 8, h: 8, vx: e.dir * 2.1, vy: -5.5, active: true, dead: 0, t: 0 }); SFX.kick(); }
  }
  if (e.y > VH + 32) e.gone = true;
}

function touchFoes() {
  for (const e of L.ents) {
    if (e.dead || e.gone || !e.active || !overlap(P, e)) continue;
    if (e.type === 'arrow' || e.type === 'mace') { if (P.ride <= 0) hurt(); e.gone = true; continue; }
    if (P.ride > 0) { if (e.type === 'boss') { hurtBoss(e); P.vy = -5; } else killEnt(e, 'flip', 200); continue; }
    if (P.vy > 0 && (P.y + P.h - e.y) < Math.max(9, P.vy + 5)) {
      if (e.type === 'boss') { hurtBoss(e); P.vy = -6.5; }
      else { G.combo++; killEnt(e, 'squash', [100, 200, 400, 800, 1000][Math.min(G.combo - 1, 4)]); SFX.stomp(); P.vy = keys.jump ? -7 : -4.5; }
    } else if (!(e.type === 'boss' && e.inv > 40)) hurt();
  }
}

function updWorld() {
  for (const it of L.items) {
    if (it.emerge > 0) { it.emerge--; it.y = it.by - (14 - it.emerge); if (!it.emerge && it.kind !== 'tizona') it.vx = 1.1; continue; }
    if (it.kind !== 'tizona') { it.vy = Math.min(it.vy + 0.35, 6); if (moveX(it)) it.vx = -it.vx; moveY(it); if (it.kind === 'shoe' && it.onG) it.vy = -4.5; }
    if (it.y > VH + 20) it.gone = true;
    if (G.state === 'play' && overlap(P, it)) collect(it);
  }
  for (const p of L.parts) { p.t++;
    if (p.type === 'coin') { p.y += p.vy; p.vy += 0.35; if (p.t > 28) p.gone = true; }
    else if (p.type === 'deb') { p.x += p.vx; p.y += p.vy; p.vy += 0.35; if (p.y > VH) p.gone = true; }
    else if (p.type === 'text') { p.y -= 0.5; if (p.t > 50) p.gone = true; } }
  for (const b of L.bumps) b.t++;
  L.bumps = L.bumps.filter(b => b.t < 10); L.items = L.items.filter(i => !i.gone); L.parts = L.parts.filter(p => !p.gone); L.ents = L.ents.filter(e => !e.gone);
  if (G.shake > 0) G.shake--;
}

function updCamera() {
  const target = Math.max(0, Math.min(P.x + P.w / 2 - VW * 0.42, L.w * TS - VW));
  cam += (target - cam) * 0.18; if (Math.abs(target - cam) < 0.3) cam = target;
}

function updClear() {
  G.stateT++;
  if (G.phase === 0) { // slide down the banner pole
    P.y = Math.min(P.y + 2.5, 11 * TS - P.h); L.flagY = Math.min(L.flagY + 2.5, 10 * TS);
    if (P.y >= 11 * TS - P.h && L.flagY >= 10 * TS) { G.phase = 1; G.stateT = 0; }
  } else if (G.phase === 1) { // walk to the castle
    if (G.stateT > 15) { P.dir = 1; P.vx = 1.3; P.vy = Math.min(P.vy + 0.75, 7); moveX(P); moveY(P); P.anim += 0.65; }
    if (P.x > L.castle * TS + 2) { P.hidden = true; G.phase = 2; G.stateT = 0; }
  } else if (G.phase === 2) { // count the time left
    L.towerFlag = Math.min(L.towerFlag + 0.5, 14);
    if (G.time > 0) { const d = Math.min(G.time, 2); G.time -= d; G.score += d * 50; if (G.stateT % 3 === 0) SFX.tick(); }
    else { G.phase = 3; G.stateT = 0; }
  } else if (G.stateT > 100) {
    G.lvl++; G.cpHit = false; G.power = P.power;
    if (G.lvl >= LEVELS.length) { G.state = 'win'; G.stateT = 0; saveHi(); SFX.win(); } else loadLevel(G.lvl);
  }
}

function update() {
  G.t++;
  if (pressed.mute) setMuted(!SFX.muted);
  const go = pressed.start || pressed.jump;
  switch (G.state) {
    case 'title': if (go) startGame(); break;
    case 'card': if (++G.stateT > 140) { G.state = 'play'; SFX.music(L.music, L.tr); } break;
    case 'play':
      if (pressed.pause) setPaused(!G.paused);
      if (G.paused) break;
      updPlayer(); for (const e of L.ents) updEnt(e); if (G.state === 'play') touchFoes(); updWorld(); updCamera();
      if (G.state === 'play' && ++G.timeAcc >= 24) { G.timeAcc = 0; if (--G.time <= 0) { G.time = 0; die(); } }
      if (G.state === 'play' && L.goalOn && P.x + P.w > L.goal * TS - 2) {
        G.state = 'clear'; G.stateT = 0; G.phase = 0; P.vx = 0; P.vy = 0; P.ride = 0; P.atk = 0; P.x = L.goal * TS + 9; P.dir = -1;
        addScore(P.y < 64 ? 5000 : P.y < 112 ? 2000 : P.y < 150 ? 800 : 400, P.x + 12, P.y); SFX.clear();
      }
      break;
    case 'clear': updClear(); updWorld(); updCamera(); break;
    case 'dying':
      if (++G.stateT > 30) { P.vy += 0.35; P.y += P.vy; }
      updWorld();
      if (G.stateT > 170) { G.lives--; G.power = 0; if (G.lives <= 0) { G.state = 'over'; G.stateT = 0; saveHi(); SFX.over(); } else loadLevel(G.lvl); }
      break;
    case 'over': case 'win': if (++G.stateT > 90 && go) { G.state = 'title'; G.stateT = 0; } break;
  }
  for (const k in pressed) pressed[k] = false;
}

function setPaused(v) {
  if (G.state !== 'play') return; G.paused = v;
  if (v) SFX.stopMusic(); else SFX.music(L.bossOn && L.ents.some(e => e.type === 'boss' && !e.dead) ? 'boss' : L.music, L.tr);
}
function setMuted(v) { if (SFX.muted !== v) SFX.toggleMute(); const b = document.getElementById('btnMute'); if (b) b.textContent = 'Sound: ' + (v ? 'off' : 'on'); }
