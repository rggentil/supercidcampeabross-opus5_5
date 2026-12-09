// render.js — drawing, screens, HUD, main loop and page controls
const cv = document.getElementById('game'), ctx = cv.getContext('2d');
const SCALE = 3; cv.width = VW * SCALE; cv.height = VH * SCALE;
const FONT = '"Press Start 2P", monospace';
const R = Math.round;

function txt(s, x, y, col = '#fff', align = 'left', size = 8, outline = '#1a1210') {
  ctx.font = size + 'px ' + FONT; ctx.textAlign = align; ctx.textBaseline = 'top';
  ctx.fillStyle = outline; for (const [dx, dy] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1]]) ctx.fillText(s, x + dx, y + dy);
  ctx.fillStyle = col; ctx.fillText(s, x, y);
}
const blink = () => (G.t >> 5) % 2 === 0;

function drawBg(bg, c) {
  ctx.drawImage(bg.sky, 0, 0);
  for (const ly of bg.layers) { const off = -((c * ly.f) % 512); for (let x = off; x < VW; x += 512) ctx.drawImage(ly.c, R(x), 0); }
}

function drawTiles() {
  const T = L.tiles, x0 = Math.max(0, Math.floor(cam / TS)), x1 = Math.min(L.w - 1, x0 + VW / TS + 1);
  for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) {
    const c = L.g[ty][tx]; if (c === '.') continue;
    let img = null, ox = 0, oy = 0;
    if (c === 'G') img = tileAt(tx, ty - 1) === 'G' ? T.earth : T.top;
    else if (c === 'B') img = T.brick; else if (c === 'S') img = T.stone; else if (c === 'U') img = T.used;
    else if (CHESTS.includes(c)) img = T.chest[(G.t >> 3) % 4]; else if (c === '^') img = T.spike; else if (c === 'W') img = T.gate;
    else if (c === 'o') { img = SPR.coins[(G.t >> 3) % 4]; ox = 4; oy = 3; }
    const b = L.bumps.find(b => b.tx === tx && b.ty === ty); if (b) oy -= R(Math.sin(b.t / 10 * Math.PI) * 5);
    if (img) ctx.drawImage(img, R(tx * TS - cam + ox), ty * TS + oy);
  }
}

function drawGoal() {
  if (L.goal == null) return;
  const px = R(L.goal * TS + 7 - cam);
  ctx.fillStyle = '#1a1210'; ctx.fillRect(px - 1, 2 * TS - 1, 4, 9 * TS + 1);
  ctx.fillStyle = '#e9e2cf'; ctx.fillRect(px, 2 * TS, 2, 9 * TS);
  ctx.fillStyle = '#f2c14e'; ctx.beginPath(); ctx.arc(px + 1, 2 * TS - 3, 3, 0, 7); ctx.fill();
  if (L.goalOn) { // banner of Castile: crimson field, golden castle
    const fy = R(L.flagY), fx = px - 18;
    ctx.fillStyle = '#1a1210'; ctx.fillRect(fx - 1, fy - 1, 20, 14);
    ctx.fillStyle = '#b3202a'; ctx.fillRect(fx, fy, 18, 12); ctx.fillStyle = '#f2c14e';
    ctx.fillRect(fx + 5, fy + 5, 8, 5); ctx.fillRect(fx + 4, fy + 3, 2, 2); ctx.fillRect(fx + 8, fy + 2, 2, 3); ctx.fillRect(fx + 12, fy + 3, 2, 2);
  }
  // castle
  const cx = R(L.castle * TS + 8 - cam), base = 12 * TS, col = L.theme === 'night' ? '#8f857c' : L.theme === 'dusk' ? '#c08a5a' : '#d8b073';
  const box = (x, y, w, h) => { ctx.fillStyle = '#1a1210'; ctx.fillRect(x - 1, y - 1, w + 2, h + 1); ctx.fillStyle = col; ctx.fillRect(x, y, w, h);
    ctx.fillStyle = 'rgba(0,0,0,.18)'; for (let yy = y + 6; yy < y + h; yy += 8) ctx.fillRect(x, yy, w, 1);
    for (let i = 0; i < w; i += 8) { ctx.fillStyle = '#1a1210'; ctx.fillRect(x + i - 1, y - 6, 6, 6); ctx.fillStyle = col; ctx.fillRect(x + i, y - 5, 4, 5); } };
  box(cx - 40, base - 56, 80, 56); box(cx - 14, base - 84, 28, 28);
  ctx.fillStyle = '#1a1210'; ctx.fillRect(cx - 10, base - 28, 20, 28); ctx.beginPath(); ctx.arc(cx, base - 28, 10, Math.PI, 0); ctx.fill();
  ctx.fillRect(cx - 30, base - 44, 6, 10); ctx.fillRect(cx + 24, base - 44, 6, 10); ctx.fillRect(cx - 3, base - 76, 6, 10);
  ctx.fillStyle = '#e9e2cf'; ctx.fillRect(cx, base - 110, 2, 22);
  const tf = R(L.towerFlag); if (tf > 0) { ctx.fillStyle = '#b3202a'; ctx.fillRect(cx + 2, base - 90 - tf, 14, 8); ctx.fillStyle = '#f2c14e'; ctx.fillRect(cx + 7, base - 87 - tf, 4, 3); }
}

function drawFlipped(img, x, y, how, t) {
  if (how === 'squash') { ctx.drawImage(img, R(x), R(y + img.height / 2), img.width, R(img.height / 2)); return; }
  if (how === 'flip') { ctx.save(); ctx.translate(R(x), R(y + img.height)); ctx.scale(1, -1); ctx.drawImage(img, 0, 0); ctx.restore(); return; }
  ctx.drawImage(img, R(x), R(y));
}

function drawEnts() {
  for (const e of L.ents) {
    if (!e.active && e.type !== 'boss') continue;
    const x = e.x - cam, d = e.dir > 0 ? 0 : 1, f = (e.t >> 3) % 2;
    if (x < -40 || x > VW + 40) continue;
    if (e.type === 'boar') drawFlipped(SPR.boar[f][d], x - 1, e.y - 1, e.dead && e.how);
    else if (e.type === 'crow') drawFlipped(SPR.crow[f][d], x - 1, e.y - 1, e.dead && e.how);
    else if (e.type === 'archer') drawFlipped(SPR.archer[e.aim > 0 ? 1 : 0][d], x - 2, e.y - 2, e.dead && e.how);
    else if (e.type === 'arrow') { ctx.fillStyle = '#5a3519'; ctx.fillRect(R(x), R(e.y + 1), 10, 1); ctx.fillStyle = '#d8dce2';
      ctx.fillRect(R(e.vx > 0 ? x + 9 : x - 1), R(e.y), 2, 3); ctx.fillStyle = '#f1ece0'; ctx.fillRect(R(e.vx > 0 ? x : x + 8), R(e.y), 2, 3); }
    else if (e.type === 'mace') { const cx = R(x + 4), cy = R(e.y + 4); ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.arc(cx, cy, 5, 0, 7); ctx.fill();
      ctx.fillStyle = '#8d8f96'; ctx.beginPath(); ctx.arc(cx, cy, 4, 0, 7); ctx.fill(); ctx.fillStyle = '#d8dce2';
      for (let a = 0; a < 6; a++) { const an = a + e.t * 0.3; ctx.fillRect(R(cx + Math.cos(an) * 5) - 1, R(cy + Math.sin(an) * 5) - 1, 2, 2); } }
    else if (e.type === 'boss') {
      if (e.inv > 0 && (G.t >> 2) % 2) continue;
      const img = SPR.boss[d], bx = x - 2, by = e.y - 2;
      if (!e.dead) { const hx = R(e.dir > 0 ? bx + 22 : bx + 2), sw = Math.sin(e.t * 0.15) * 3; // mace in hand
        ctx.fillStyle = '#5a3519'; ctx.fillRect(hx, R(by + 6 + sw), 2, 12); ctx.fillStyle = '#1a1210'; ctx.beginPath(); ctx.arc(hx + 1, R(by + 5 + sw), 5, 0, 7); ctx.fill();
        ctx.fillStyle = '#8d8f96'; ctx.beginPath(); ctx.arc(hx + 1, R(by + 5 + sw), 4, 0, 7); ctx.fill(); }
      drawFlipped(img, bx, by, e.dead && e.how);
    }
  }
}

function drawItems() {
  for (const it of L.items) {
    const img = SPR.items[it.kind], x = R(it.x - 1 - cam), y = R(it.y - 1);
    if (it.emerge > 0) { ctx.save(); ctx.beginPath(); ctx.rect(x - 2, 0, 20, it.by); ctx.clip(); ctx.drawImage(img, x, y); ctx.restore(); }
    else ctx.drawImage(img, x, y);
  }
}

function drawPlayer() {
  if (P.hidden) return;
  if (P.inv > 0 && (G.t >> 2) % 2 && G.state === 'play') return;
  const d = P.dir > 0 ? 0 : 1, pw = Math.min(P.power, 2);
  if (G.state === 'dying') { ctx.drawImage(SPR.cid.jump[0][0], R(P.x - 2 - cam), R(P.y - 2)); return; }
  if (P.ride > 0) {
    if (P.ride < 120 && (G.t >> 2) % 2) { ctx.globalAlpha = 0.5; }
    const moving = Math.abs(P.vx) > 0.3 && P.onG, hx = R(P.x + P.w / 2 - 12 - cam), hy = R(P.y + P.h - 16);
    ctx.drawImage(SPR.horse[moving ? (G.t >> 2) % 2 : 0][d], hx, hy);
    ctx.drawImage(SPR.cidTop[pw][d], R(P.x + P.w / 2 - 8 - cam + (d ? 1 : -1)), hy - 11);
    ctx.globalAlpha = 1; return;
  }
  let f = 'stand';
  if (G.state === 'clear' && G.phase === 0) f = 'jump';
  else if (!P.onG) f = 'jump'; else if (Math.abs(P.vx) > 0.2) f = (P.anim >> 2) % 2 ? 'walk1' : 'walk2';
  ctx.drawImage(SPR.cid[f][pw][d], R(P.x - 2 - cam), R(P.y - 2));
  if (P.atk > 3) { // Tizona swing
    const p = (16 - P.atk) / 12, a = -1.7 + p * 2.6, hx = P.dir > 0 ? P.x + P.w - cam : P.x - cam, hy = P.y + 12;
    const ex = hx + Math.cos(a) * 17 * P.dir, ey = hy + Math.sin(a) * 17;
    ctx.strokeStyle = 'rgba(255,255,255,.55)'; ctx.lineWidth = 3; ctx.beginPath();
    if (P.dir > 0) ctx.arc(hx, hy, 15, -1.7, a); else ctx.arc(hx, hy, 15, Math.PI + 1.7, Math.PI - a, true); ctx.stroke();
    ctx.strokeStyle = '#e4eaee'; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(hx, hy); ctx.lineTo(ex, ey); ctx.stroke();
    ctx.fillStyle = '#f2c14e'; ctx.fillRect(R(hx) - 2, R(hy) - 1, 4, 3);
  }
}

function drawParts() {
  for (const p of L.parts) {
    const x = p.x - cam;
    if (p.type === 'coin') ctx.drawImage(SPR.coins[(p.t >> 2) % 4], R(x), R(p.y));
    else if (p.type === 'deb') { ctx.fillStyle = '#1a1210'; ctx.fillRect(R(x) - 1, R(p.y) - 1, 6, 6); ctx.fillStyle = p.col; ctx.fillRect(R(x), R(p.y), 4, 4); }
    else if (p.type === 'text') txt(p.s, R(x), R(p.y), '#fff6c8', 'left', 8);
  }
}

function drawHud() {
  ctx.fillStyle = '#3a0a0e'; ctx.fillRect(0, 0, VW, 15); ctx.fillStyle = '#b8862a'; ctx.fillRect(0, 15, VW, 1);
  ctx.drawImage(SPR.helm, 5, 4); txt('x' + G.lives, 15, 4);
  ctx.drawImage(SPR.coins[0], 44, 3); txt('x' + String(G.coins).padStart(2, '0'), 54, 4, '#f2c14e');
  if (P && P.power >= 1) ctx.drawImage(SPR.items.shield, 92, 1, 11, 11);
  if (P && P.power >= 2) ctx.drawImage(SPR.items.tizona, 104, 1, 11, 11);
  txt((G.lvl + 1) + ' ' + L.name, VW / 2, 4, '#f6ead0', 'center');
  txt(String(G.score).padStart(6, '0'), VW - 108, 4, '#fff');
  ctx.drawImage(SPR.glass, VW - 38, 4); txt(String(Math.max(0, G.time)).padStart(3, '0'), VW - 29, 4, G.time <= 60 && blink() ? '#ff7a6a' : '#fff');
  if (P && P.ride > 0) { ctx.fillStyle = '#1a1210'; ctx.fillRect(VW / 2 - 41, 17, 82, 5); ctx.fillStyle = '#f1ece0'; ctx.fillRect(VW / 2 - 40, 18, 80 * P.ride / 660, 3); }
  const boss = L.bossOn && L.ents.find(e => e.type === 'boss' && !e.dead);
  if (boss) { txt('COUNT BERENGUER', VW / 2, VH - 22, '#f2c14e', 'center');
    for (let i = 0; i < 6; i++) { ctx.fillStyle = '#1a1210'; ctx.fillRect(VW / 2 - 37 + i * 12, VH - 11, 10, 6); ctx.fillStyle = i < boss.hp ? '#c0222c' : '#4a2a2a'; ctx.fillRect(VW / 2 - 36 + i * 12, VH - 10, 8, 4); } }
}

function drawLevel() {
  const sh = G.shake > 0 ? R((Math.random() - 0.5) * 4) : 0;
  ctx.save(); ctx.translate(0, sh);
  drawBg(L.bg, cam); drawGoal(); drawItems(); drawTiles(); drawEnts(); drawPlayer(); drawParts();
  ctx.restore(); drawHud();
  if (G.paused) { ctx.fillStyle = 'rgba(0,0,0,.55)'; ctx.fillRect(0, 0, VW, VH); txt('PAUSED', VW / 2, 96, '#f2c14e', 'center', 16); txt('Press P to ride on', VW / 2, 124, '#fff', 'center'); }
}

function drawTitle() {
  const bg = SPR.themes.day, T = SPR.tiles.day, sc = G.t * 0.6;
  drawBg(bg, sc);
  for (let x = -(sc % 16); x < VW; x += 16) { ctx.drawImage(T.top, R(x), 12 * TS); ctx.drawImage(T.earth, R(x), 13 * TS); }
  ctx.fillStyle = '#e8b13c'; ctx.fillRect(38, 26, VW - 76, 96); ctx.fillStyle = 'rgba(92,14,20,.92)'; ctx.fillRect(40, 28, VW - 80, 92);
  txt('SUPER CID', VW / 2, 38, '#f2c14e', 'center', 24, '#5a1a0a');
  txt('CAMPEADOR', VW / 2, 70, '#ffffff', 'center', 16, '#5a1a0a');
  txt('A PIXEL CANTAR DE MIO CID', VW / 2, 98, '#f1d9a8', 'center', 8);
  ctx.drawImage(SPR.horse[(G.t >> 3) % 2][0], 64, 12 * TS - 16); ctx.drawImage(SPR.cidTop[2][0], 69, 12 * TS - 27);
  ctx.drawImage(SPR.boar[(G.t >> 3) % 2][1], 300, 12 * TS - 12); ctx.drawImage(SPR.crow[(G.t >> 3) % 2][1], 330, 150 + R(Math.sin(G.t / 20) * 8));
  if (blink()) txt('PRESS ENTER OR TAP', VW / 2, 140, '#fff', 'center');
  txt('HI ' + String(G.hi).padStart(6, '0'), VW / 2, 160, '#f2c14e', 'center');
}

function drawCard() {
  ctx.fillStyle = '#140608'; ctx.fillRect(0, 0, VW, VH);
  txt('LAND ' + (G.lvl + 1), VW / 2, 62, '#f2c14e', 'center', 8);
  txt(L.name, VW / 2, 80, '#fff', 'center', 24, '#5a1a0a');
  txt(L.sub, VW / 2, 116, '#f1d9a8', 'center', 8);
  ctx.drawImage(SPR.cid.stand[Math.min(G.power, 2)][0], VW / 2 - 30, 140); txt('x ' + G.lives, VW / 2 - 6, 150, '#fff');
  if (L.boss) txt('The Count of Barcelona waits ahead', VW / 2, 186, '#ff9a8a', 'center', 8);
}

function drawEnd(win) {
  if (win) {
    drawBg(SPR.themes.dusk, G.t * 0.3); const T = SPR.tiles.dusk;
    for (let x = 0; x < VW; x += 16) { ctx.drawImage(T.top, x, 12 * TS); ctx.drawImage(T.earth, x, 13 * TS); }
    ctx.drawImage(SPR.horse[(G.t >> 3) % 2][0], 170, 12 * TS - 16); ctx.drawImage(SPR.cidTop[2][0], 175, 12 * TS - 27);
    ctx.fillStyle = 'rgba(26,10,8,.55)'; ctx.fillRect(30, 24, VW - 60, 108);
    txt('VALENCIA IS YOURS,', VW / 2, 36, '#f2c14e', 'center', 16, '#5a1a0a'); txt('MIO CID!', VW / 2, 58, '#f2c14e', 'center', 16, '#5a1a0a');
    txt('Your honour is restored and the', VW / 2, 86, '#fff', 'center'); txt('songs of your deeds will be sung.', VW / 2, 98, '#fff', 'center');
    txt('SCORE ' + String(G.score).padStart(6, '0'), VW / 2, 116, '#f2c14e', 'center');
  } else {
    ctx.fillStyle = '#140608'; ctx.fillRect(0, 0, VW, VH);
    txt('GAME OVER', VW / 2, 80, '#c0222c', 'center', 24, '#000');
    txt('SCORE ' + String(G.score).padStart(6, '0'), VW / 2, 120, '#fff', 'center');
    txt('HI ' + String(G.hi).padStart(6, '0'), VW / 2, 136, '#f2c14e', 'center');
  }
  if (G.stateT > 90 && blink()) txt('PRESS ENTER', VW / 2, win ? 150 : 170, '#fff', 'center');
}

function render() {
  ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0); ctx.imageSmoothingEnabled = false;
  if (G.state === 'title') drawTitle();
  else if (G.state === 'card') drawCard();
  else if (G.state === 'over') drawEnd(false);
  else if (G.state === 'win') drawEnd(true);
  else drawLevel();
}

// ---------- main loop ----------
{
  let last = performance.now(), acc = 0; const STEP = 1000 / 60;
  const frame = now => { acc += Math.min(100, now - last); last = now; while (acc >= STEP) { update(); acc -= STEP; } render(); requestAnimationFrame(frame); };
  requestAnimationFrame(frame);
  if (document.fonts && document.fonts.load) document.fonts.load('8px "Press Start 2P"').catch(() => {});

  // page controls
  const menuGo = () => { SFX.unlock(); if (G.state === 'title' || ((G.state === 'over' || G.state === 'win') && G.stateT > 90)) { pressed.start = true; } };
  cv.addEventListener('pointerdown', () => { cv.focus(); menuGo(); });
  for (const b of document.querySelectorAll('#pad button')) {
    const k = b.dataset.k, on = e => { e.preventDefault(); b.classList.add('on'); press(k); }, off = e => { e.preventDefault(); b.classList.remove('on'); release(k); };
    b.addEventListener('pointerdown', on); b.addEventListener('pointerup', off); b.addEventListener('pointercancel', off); b.addEventListener('pointerleave', off);
    b.addEventListener('contextmenu', e => e.preventDefault());
  }
  const btn = (id, fn) => document.getElementById(id).addEventListener('click', () => { SFX.unlock(); fn(); cv.focus(); });
  btn('btnStart', () => { if (G.state === 'play' && G.paused) setPaused(false); else if (G.state !== 'play' && G.state !== 'card' && G.state !== 'clear' && G.state !== 'dying') { G.state = 'title'; startGame(); } });
  btn('btnPause', () => setPaused(!G.paused));
  btn('btnMute', () => setMuted(!SFX.muted));
  btn('btnFull', () => { const f = document.getElementById('frame'); try { const r = document.fullscreenElement ? document.exitFullscreen() : f.requestFullscreen(); if (r && r.catch) r.catch(() => {}); } catch (e) {} });
  addEventListener('blur', () => { if (G.state === 'play' && !G.paused) setPaused(true); for (const k in keys) keys[k] = false; });
}
