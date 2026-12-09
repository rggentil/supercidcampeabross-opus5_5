// levels.js — three lands built with a tiny level builder.
// Grid is 14 rows tall (0 = top). Ground surface sits on row 12.
// Tiles: G ground, B brick, S stone, C chest(coin), A chest(armour/Tizona), H chest(Babieca), L chest(life),
//        U used chest, o coin, ^ spikes, W portcullis (opens when the boss falls)
function builder(w, opts) {
  const g = Array.from({ length: 14 }, () => Array(w).fill('.'));
  const L = Object.assign({ w, g, ents: [], start: 2, cp: null, goal: null, castle: null }, opts);
  const set = (x, y, c) => { if (x >= 0 && x < w && y >= 0 && y < 14) g[y][x] = c; };
  L.ground = (a, b) => { for (let x = a; x <= b; x++) for (let y = 12; y < 14; y++) set(x, y, 'G'); return L; };
  L.row = (x, y, s) => { [...s].forEach((c, i) => { if (c !== ' ') set(x + i, y, c); }); return L; };
  L.rect = (x0, y0, x1, y1, c) => { for (let x = x0; x <= x1; x++) for (let y = y0; y <= y1; y++) set(x, y, c); return L; };
  L.pillar = (x, h) => L.rect(x, 12 - h, x + 1, 11, 'S');
  L.block = (x0, x1, h) => L.rect(x0, 12 - h, x1, 11, 'S');
  L.stairs = (x, n, dir) => { for (let i = 0; i < n; i++) { const h = dir > 0 ? i + 1 : n - i; L.rect(x + i, 12 - h, x + i, 11, 'S'); } return L; };
  L.e = (type, x, y) => { L.ents.push({ type, tx: x, ty: y }); return L; };
  L.finish = (pole, castle) => { L.goal = pole; L.castle = castle; set(pole, 11, 'S'); return L; };
  return L;
}

const LEVELS = [
  () => { // 1 — Vivar: the fields of Castile
    const L = builder(210, { name: 'VIVAR', sub: 'The fields of Castile', theme: 'day', music: 'main', tr: 0, time: 300, cp: 100 });
    L.ground(0, 68).ground(72, 118).ground(122, 150).ground(154, 209);
    L.row(10, 8, 'C').row(15, 8, 'BCBAB').row(17, 4, 'C').e('boar', 21, 11);
    L.pillar(26, 2).e('boar', 30, 11).pillar(34, 3).e('boar', 38, 11).e('boar', 39, 11).pillar(42, 4);
    L.row(47, 8, 'BBBBB').row(47, 7, 'ooooo').row(50, 4, 'BCB').e('crow', 56, 6);
    L.row(60, 9, 'oooo').row(64, 8, 'C');
    L.row(76, 8, 'BBB').row(80, 5, 'BBBBBBBB').row(80, 4, 'oooooo').e('boar', 85, 4).e('boar', 84, 11).e('boar', 87, 11);
    L.row(92, 8, 'BBCB').row(94, 4, 'H').e('archer', 100, 11).row(104, 8, 'C C C').row(104, 4, 'ooooo');
    L.stairs(112, 4, 1).block(116, 118, 4).block(122, 123, 4).stairs(124, 4, -1);
    L.row(130, 8, 'BABB').e('boar', 134, 11).e('boar', 136, 11).e('crow', 140, 5).row(144, 9, 'ooo');
    L.row(158, 8, 'BBCBB').e('boar', 162, 11).e('crow', 166, 6).e('archer', 170, 11).row(172, 8, 'oooo');
    L.stairs(178, 8, 1).finish(192, 197);
    return L;
  },
  () => { // 2 — Alcocer: the besieged castle at dusk
    const L = builder(220, { name: 'ALCOCER', sub: 'The castle at dusk', theme: 'dusk', music: 'castle', tr: 0, time: 300, cp: 96 });
    L.ground(0, 40).ground(47, 90).ground(94, 121).ground(125, 140).ground(144, 219);
    L.row(8, 8, 'BCB').e('boar', 14, 11).rect(20, 9, 27, 11, 'B').e('archer', 24, 8).row(22, 5, 'A');
    L.row(33, 11, '^^^').row(43, 9, 'BB').e('crow', 45, 6);
    L.row(52, 8, 'BBBBBB').row(52, 7, 'oooooo').e('boar', 55, 11).e('boar', 58, 11).row(60, 4, 'BCCB');
    L.rect(64, 10, 70, 11, 'B').e('archer', 67, 9).row(72, 11, '^^^');
    L.row(76, 8, 'BBB').row(78, 4, 'L').e('boar', 82, 11).e('boar', 84, 11);
    L.row(98, 8, 'BBBBBBBBBB').row(99, 10, 'oooooooo').row(100, 4, 'BABB').e('archer', 110, 11).e('crow', 112, 5);
    L.stairs(116, 3, 1).block(119, 121, 3).block(125, 126, 3).stairs(127, 3, -1);
    L.row(132, 11, '^^^').e('boar', 137, 11);
    L.row(148, 8, 'BCBCB').e('boar', 152, 11).e('boar', 154, 11).e('crow', 156, 6);
    L.rect(160, 9, 166, 11, 'B').e('archer', 163, 8).row(168, 11, '^^^').row(172, 8, 'oooo').e('archer', 176, 11);
    L.row(180, 8, 'BCB').e('crow', 182, 5);
    L.stairs(186, 8, 1).finish(199, 204);
    return L;
  },
  () => { // 3 — Tévar: the pine woods, where the Count waits
    const L = builder(206, { name: 'TEVAR', sub: 'The pine woods by night', theme: 'night', music: 'main', tr: -3, time: 350, cp: 106, boss: true });
    L.ground(0, 50).ground(54, 100).ground(105, 150).ground(154, 205);
    L.row(8, 8, 'BAB').e('boar', 13, 11).e('crow', 18, 6).row(24, 11, '^^').row(28, 8, 'oooo');
    L.pillar(32, 3).e('boar', 36, 11).pillar(40, 2).e('crow', 44, 5).e('crow', 48, 7);
    L.row(58, 8, 'BBCBB').row(60, 4, 'H').e('archer', 66, 11).e('boar', 70, 11).e('boar', 72, 11);
    L.rect(76, 9, 80, 11, 'S').e('archer', 78, 8).row(82, 11, '^^^').e('crow', 86, 6).row(88, 8, 'C');
    L.row(102, 9, 'S');
    L.row(108, 8, 'BBBB').row(108, 4, 'BABB').e('boar', 112, 11).e('crow', 116, 5).e('archer', 122, 11);
    L.pillar(126, 4).e('boar', 130, 11).pillar(134, 3).row(138, 8, 'oooo').e('crow', 140, 6);
    L.row(158, 8, 'A').row(168, 8, 'SS').row(180, 8, 'SS').e('boss', 184, 11);
    L.rect(191, 2, 191, 11, 'W');
    L.finish(196, 201);
    return L;
  }
];
