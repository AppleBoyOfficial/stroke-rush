"use strict";
// Turns town-data.js (real footprints, LiDAR roof heights, streets, shop positions) into voxels.
// Tile numbers index the texture atlas drawn by atlas() below.
const TILE = { plain: 0, brick: 1, clap: 2, stone: 3, stucco: 4, winT: 5, winB: 6, shop: 7, shingle: 8, slate: 9, leaf: 10, plank: 11, metal: 12, door: 13, timber: 14, gravel: 15, win: 16, ashlar: 17, stripe: 18, bark: 19 };

function atlas(size = 64) {
  const n = Object.keys(TILE).length, data = new Uint8Array(size * size * 4 * n), c = document.createElement("canvas"); c.width = c.height = size;
  const g = c.getContext("2d", { willReadFrequently: true }); let seed = 7; const r = () => (seed = seed * 16807 % 2147483647) / 2147483647;
  const box = (x, y, w, h, v) => { g.fillStyle = typeof v === "number" ? `rgb(${v},${v},${v})` : v; g.fillRect(x, y, w, h); };
  const noise = (a, k = 700) => { for (let i = 0; i < k; i++) { g.fillStyle = r() < .5 ? `rgba(0,0,0,${a})` : `rgba(255,255,255,${a})`; g.fillRect(r() * size, r() * size, 2, 2); } };
  const sash = (y0, h, sill) => { box(0, 0, 64, 64, 225); box(6, y0, 52, h, "#fbf8ee"); box(11, y0 ? y0 + 6 : 0, 42, h - (y0 || sill ? 6 : 0), "#3d5563"); g.fillStyle = "#6f8d9c"; g.beginPath(); g.moveTo(14, 64); g.lineTo(40, 0); g.lineTo(52, 0); g.lineTo(26, 64); g.fill(); box(30, 0, 4, 64, "#fbf8ee"); };
  const P = {
    plain() { box(0, 0, 64, 64, 246); noise(.03); },
    brick() { box(0, 0, 64, 64, 205); for (let y = 0; y < 8; y++) for (let x = -1; x < 4; x++) box(x * 16 + (y % 2 ? 8 : 0) + 1, y * 8 + 1, 14, 6, 215 + r() * 40 | 0); noise(.05); },
    clap() { box(0, 0, 64, 64, 250); for (let y = 0; y < 64; y += 13) { box(0, y, 64, 2, 170); box(0, y + 2, 64, 2, 225); } },
    stone() { box(0, 0, 64, 64, 165); [[1, 1, 26, 17], [29, 1, 34, 12], [1, 20, 16, 20], [19, 20, 24, 14], [29, 15, 34, 4], [45, 20, 18, 22], [19, 36, 24, 12], [1, 42, 16, 21], [19, 50, 28, 13], [45, 44, 18, 5], [49, 50, 14, 13]].forEach(b => box(...b, 205 + r() * 50 | 0)); noise(.07); },
    stucco() { box(0, 0, 64, 64, 244); noise(.045, 1500); },
    winT() { sash(5, 59); }, winB() { sash(0, 58, 1); box(2, 54, 60, 7, "#fffdf5"); box(2, 61, 60, 3, 150); box(11, 0, 42, 4, "#fbf8ee"); },
    win() { box(0, 0, 64, 64, 225); box(8, 5, 48, 52, "#fbf8ee"); box(13, 10, 38, 42, "#3d5563"); g.fillStyle = "#6f8d9c"; g.beginPath(); g.moveTo(16, 52); g.lineTo(34, 10); g.lineTo(46, 10); g.lineTo(28, 52); g.fill(); box(30, 10, 4, 42, "#fbf8ee"); box(13, 29, 38, 4, "#fbf8ee"); box(5, 57, 54, 5, "#fffdf5"); },
    shop() { box(0, 0, 64, 64, "#2f434e"); const q = g.createLinearGradient(0, 0, 0, 64); q.addColorStop(0, "#ffdf9e"); q.addColorStop(1, "#c98f4f"); g.globalAlpha = .55; g.fillStyle = q; g.fillRect(3, 3, 58, 58); g.globalAlpha = 1; g.fillStyle = "rgba(255,255,255,.28)"; g.beginPath(); g.moveTo(8, 61); g.lineTo(38, 3); g.lineTo(52, 3); g.lineTo(22, 61); g.fill(); box(0, 0, 64, 3, 40); box(0, 0, 3, 64, 40); },
    shingle() { box(0, 0, 64, 64, 190); for (let y = 0; y < 5; y++) for (let x = -1; x < 6; x++) box(x * 13 + (y % 2) * 6 + 1, y * 13, 12, 11, 205 + r() * 50 | 0); noise(.05); },
    slate() { box(0, 0, 64, 64, 175); for (let y = 0; y < 4; y++) for (let x = -1; x < 8; x++) box(x * 9 + (y % 2) * 4 + 1, y * 16, 8, 15, 200 + r() * 55 | 0); },
    leaf() { box(0, 0, 64, 64, 175); for (let i = 0; i < 150; i++) { const v = 165 + r() * 90 | 0; g.fillStyle = `rgb(${v},${v},${v})`; g.beginPath(); g.ellipse(r() * 64, r() * 64, 6, 3.5, r() * 6, 0, 7); g.fill(); } },
    plank() { box(0, 0, 64, 64, 235); for (let y = 0; y < 64; y += 16) box(0, y, 64, 2, 150); noise(.06); },
    metal() { box(0, 0, 64, 64, 235); for (let x = 0; x < 64; x += 16) { box(x, 0, 2, 64, 160); box(x + 2, 0, 2, 64, 255); } },
    door() { box(0, 0, 64, 64, 235); box(8, 4, 48, 60, 200); box(13, 10, 17, 22, 245); box(34, 10, 17, 22, 245); box(13, 38, 17, 22, 245); box(34, 38, 17, 22, 245); box(49, 34, 5, 5, "#ffd35c"); },
    timber() { box(0, 0, 64, 64, "#fbf1d8"); g.strokeStyle = "#3a2a20"; g.lineWidth = 9; g.beginPath(); g.moveTo(0, 64); g.lineTo(64, 0); g.stroke(); box(0, 0, 9, 64, "#3a2a20"); box(0, 0, 64, 7, "#3a2a20"); },
    gravel() { box(0, 0, 64, 64, 215); noise(.11, 1400); },
    ashlar() { box(0, 0, 64, 64, 195); box(1, 1, 62, 30, 246); box(1, 33, 30, 30, 238); box(33, 33, 30, 30, 250); noise(.03); },
    stripe() { box(0, 0, 64, 64, 255); g.fillStyle = "#fff"; box(0, 0, 32, 64, 255); g.globalAlpha = .0; g.globalAlpha = 1; box(32, 0, 32, 64, 120); },
    bark() { box(0, 0, 64, 64, 200); for (let i = 0; i < 26; i++) box(r() * 64, r() * 50, 3, 14, 140 + r() * 90 | 0); },
  };
  Object.keys(TILE).forEach((k, i) => { g.globalAlpha = 1; P[k](); const d = g.getImageData(0, 0, size, size).data; for (let y = 0; y < size; y++) data.set(d.subarray(y * size * 4, (y + 1) * size * 4), (i * size + size - 1 - y) * size * 4); });
  return { data, size, n };
}

const WALLS = {   // wall colours, tile, trim
  brick: [[0xa14b35, 0x9a4632, 0xad5a40, 0x8f3f2e], TILE.brick, 0xf3ecd9], dark: [[0x7a4a38, 0x6d4033], TILE.brick, 0xd9cdb4], paint: [[0xeee8da, 0xdcd9cf, 0xc9d2d0], TILE.brick, 0xffffff],
  clap: [[0xf4efe0, 0xe9d9a6, 0xbfcdd2, 0xc9c3a5, 0xd9b8a0], TILE.clap, 0xffffff], stucco: [[0xe8d9b8, 0xdccbb0, 0xf0e6d0], TILE.stucco, 0xf8f2e4], stone: [[0xbba98a, 0xb09d80], TILE.stone, 0xf5efdf],
  lime: [[0xe3d8bf, 0xd8cdb4], TILE.ashlar, 0xf3ead6], cream: [[0xf0dfb0], TILE.brick, 0xffffff], tudor: [[0xb9a383], TILE.stone, 0x3a2a20], conc: [[0xc9c5bc, 0xb8b8b4], TILE.stucco, 0xe6e2d8], steel: [[0x57534f], TILE.metal, 0x3b3937],
};
const AWN = [0x2f5d50, 0x8e2f2b, 0x274b73, 0x30302f, 0xc7772e, 0x5b3a63], LEAVES = [0x5f8f3a, 0x74a043, 0xc98a2b, 0xd06a2a, 0xb8482a, 0xd9ab3a, 0x4f7f3c], CARS = [0xd8dadb, 0x30343a, 0x9aa1a6, 0xb3312c, 0x2f5f94, 0xf2f2ee, 0x5b6b5a];
const bytes = s => Uint8Array.from(atob(s), c => c.charCodeAt(0)), bit = (a, i) => a[i >> 3] >> (7 - (i & 7)) & 1;

function buildDistrict(d) {
  const { nx, nz, s } = d, H = bytes(d.h), ID = bytes(d.b), shop = bytes(d.shop), water = d.wmask ? bytes(d.wmask) : null, NY = Math.min(70, Math.ceil(30 / s) + 8);
  const map = new Map(), groups = [], F = Math.max(2, Math.round(3.2 / s)), key = (x, y, z) => x + nx * (z + nz * y);
  const hash = (a, b = 0, c = 0) => { let h = (a * 374761393 + b * 668265263 + c * 2147483647) | 0; h = Math.imul(h ^ h >>> 13, 1274126177); return ((h ^ h >>> 16) >>> 0) / 4294967296; };
  let g = -1;
  const group = (name, o = {}) => { groups.push({ name, ...o }); g = groups.length - 1; };
  const set = (x, y, z, c, t = 0) => { x = Math.round(x); y = Math.round(y); z = Math.round(z); if (x >= 0 && y >= 0 && z >= 0 && x < nx && y < NY && z < nz) map.set(key(x, y, z), [x, y, z, c, t, g]); };
  const solid = (x, y, z, w, h, e, c, t) => { for (let j = 0; j < h; j++) for (let k = 0; k < e; k++) for (let i = 0; i < w; i++) set(x + i, y + j, z + k, c, t); };
  const id = (x, z) => x < 0 || z < 0 || x >= nx || z >= nz ? -1 : ID[x + nx * z], hh = (x, z) => H[x + nx * z];
  const DIR = [[0, 1], [1, 0], [0, -1], [-1, 0]], signCells = new Set(), p = s < .9 ? 3 : 2;
  for (const [, x, z, f, L] of d.signs) for (let i = -(L >> 1); i < L - (L >> 1); i++) signCells.add(f % 2 ? x + nx * (z + i) : x + i + nx * z);

  d.bl.forEach((b, bi) => {
    const [cols, tile, trim] = WALLS[b.st], wall = cols[Math.floor(hash(bi, b.n) * cols.length)], awn = AWN[Math.floor(hash(bi, 5) * AWN.length)];
    group(b.name || "Building", { line: b.line, anon: !b.name, prop: !!b.prop, bld: true });
    const roofT = b.flat ? TILE.gravel : b.roof === "slate" ? TILE.slate : TILE.shingle, roofC = b.st === "steel" ? 0x46423f : b.flat ? [0xb9b4aa, 0x8f8d89, 0xcfcac0][bi % 3] : b.roof === "slate" ? 0x67717b : [0x5d5a58, 0x6b5648, 0x59636b][bi % 3];
    const dark = b.st === "tudor";
    for (let z = 0; z < nz; z++) for (let x = 0; x < nx; x++) {
      if (id(x, z) !== bi + 1) continue;
      const h = hh(x, z); let open = [], party = false, low = h, edge = false;
      DIR.forEach(([a, c], f) => { const q = id(x + a, z + c); if (q === -1) { open.push(f); edge = true; } else if (!q) open.push(f); else if (q !== bi + 1) { if (hh(x + a, z + c) < h) open.push(f); party = true; } else low = Math.min(low, hh(x + a, z + c)); });
      const f = open[0], u = f === undefined ? 0 : f % 2 ? z : x, corner = open.length > 1, sh = !b.noshop && !edge && shop[(x + nx * z) >> 3] >> (7 - ((x + nx * z) & 7)) & 1, sign = signCells.has(x + nx * z), seg = Math.floor(u / 7);
      for (let y = 0; y < h; y++) {
        const fy = y % F, top = y === h - 1;
        if (open.length || party) {
          let c = wall, t = tile;
          if (!open.length) { set(x, y, z, 0xa98f7c, TILE.brick); if (top) set(x, y, z, roofC, roofT); continue; }
          if (sh && y < F) {
            if (y === 0) { c = dark ? 0x9a8768 : trim; t = TILE.plain; } else if (y === F - 1) { c = sign ? 0x24272b : [awn, trim, 0x2b2f33][seg % 3 < 0 ? 0 : seg % 3]; t = TILE.plain; }
            else if (u % 7 === 3) { c = awn; t = TILE.door; } else if (corner || u % 7 === 0) { c = trim; t = TILE.plain; } else { c = 0xffffff; t = TILE.shop; }
            if (y === 0 && u % 7 === 3) { c = awn; t = TILE.door; }
          } else if (b.st === "steel") { c = y < 1 ? 0xb9b4aa : 0x9fc0cc; t = y < 1 ? TILE.stucco : u % 3 ? TILE.shop : TILE.metal; if (y >= h - 2) { c = wall; t = TILE.metal; } }
          else {
            if (top && b.flat) { c = trim; t = TILE.plain; }
            else if (top) { c = roofC; t = roofT; }
            else if (corner && (b.st === "brick" || b.st === "stone") && y % 2) { c = trim; t = TILE.plain; }
            else if (y > 0 && y < h - 1 && !corner && u % p === 1) {
              if (F >= 4) { if (fy === 1) t = TILE.winB; else if (fy === 2 && y < h - 2 + (b.flat ? 1 : 0)) t = TILE.winT; } else if (fy === 1) t = TILE.win;
              if (y === h - 2 && t === TILE.winB && F >= 4) t = TILE.win;
              if (t >= TILE.winT && t <= TILE.winB || t === TILE.win) c = hash(x, y, z) < .0 ? c : lighten(wall, .35);
            }
            if (dark && y >= F && t === tile && !top) { c = 0xffffff; t = fy === 0 || u % p === 0 ? TILE.timber : TILE.stucco; if (t === TILE.stucco) c = 0xf4e6c4; }
            if (b.noshop && y < Math.min(2, F - 1) && !corner && u % 17 === 8) { c = 0x2f4a3c; t = TILE.door; }
          }
          set(x, y, z, c, t);
        } else if (top) set(x, y, z, roofC, roofT);
        else if (y >= low - 1) set(x, y, z, b.flat ? wall : roofC, b.flat ? tile : roofT);
        else if (fy === F - 1 && y < h - 2 && (F * 7 + x + (z % 6 === 0 ? 1 : 0) * 99) % 3 === 0) set(x, y, z, 0xb98a56, TILE.plank);
        else if (fy === F - 1 && y < h - 2 && z % 6 === 0) set(x, y, z, 0xa97b4a, TILE.plank);
      }
      if (b.flat && open.length && !b.prop) { set(x, h, z, trim, TILE.plain); }
      if (sh && open.length && !sign && !corner && F > 2 && seg % 3 === 0 && f !== undefined) { const [a, c] = DIR[f]; if (!id(x + a, z + c)) set(x + a, F - 1, z + c, awn, TILE.stripe); }
      if (b.flat && !open.length && !party && b.n > 90 && hash(x >> 2, z >> 2, bi) < .05) { set(x, h, z, 0xb8bdbf, TILE.metal); if (hash(x >> 2, z >> 2, 3) < .5) set(x, h + 1, z, 0xa7adb0, TILE.metal); }
      if (!b.flat && !open.length && b.n > 60 && hash(x >> 1, z >> 1, bi + 9) < .012) solid(x, h, z, 1, Math.ceil(2 / s), 1, 0x8f4534, TILE.brick);
    }
  });

  const free = (x, z, r) => { for (let k = -r; k <= r; k++) for (let i = -r; i <= r; i++) if (id(Math.round(x + i), Math.round(z + k)) !== 0) return false; return true; };
  const at = d.at, m = v => Math.max(1, Math.round(v / s));
  if (at.gate) {
    group("FitzRandolph Gate", { line: "Legend says you graduate if you walk back out. You blew right through it.", long: true }); const [x, z] = at.gate.map(Math.round);
    for (const [i, h] of [[-11, 4], [-5, 7], [4, 7], [10, 4]]) { solid(x + i, 0, z, 2, h, 2, 0xe6dcc3, TILE.ashlar); solid(x + i, h, z, 2, 1, 2, 0xf6efdf); if (h > 5) { set(x + i, h + 1, z, 0xb7a988, TILE.stone); set(x + i + 1, h + 1, z, 0xb7a988, TILE.stone); set(x + i, h + 2, z, 0xb7a988); } }
    for (let i = -9; i < 10; i++) if (![-5, -4, 4, 5].includes(i)) { const mid = i > -5 && i < 4, h = mid ? 6 - Math.round(Math.abs(i + .5) / 2) : 3; set(x + i, 0, z, 0x23262a); for (let y = 1; y < h; y++) if (i % 2 || y === h - 1 || y === 2) set(x + i, y, z, y === h - 1 && mid ? 0xc9a24a : 0x23262a, TILE.metal); }
  }
  if (at.monument) {
    group("Battle Monument", { line: "Washington crossed the Delaware for this?" }); const [x, z] = at.monument.map(Math.round), L = 0xe9dfc8;
    solid(x - 7, 0, z - 4, 14, 1, 9, 0xcfc3a8, TILE.ashlar); solid(x - 5, 1, z - 3, 10, 1, 7, L, TILE.ashlar); solid(x - 4, 2, z - 2, 8, 9, 5, L, TILE.ashlar); solid(x - 3, 11, z - 2, 6, 2, 5, L, TILE.ashlar); solid(x - 2, 13, z - 1, 4, 1, 3, 0xf7f0e0, TILE.ashlar);
    for (let y = 2; y < 8; y++) for (let i = -3; i < 3; i++) if ((i * 5 + y * 3 + 40) % 7 < 4) set(x + i, y, z + 3, 0xd2c5a6, TILE.stone);
    solid(x - 1, 6, z + 3, 2, 3, 1, 0xfaf4e6); set(x - 1, 9, z + 3, 0xd8ccb0);
  }
  if (at.tiger) { group("Palmer Square Tiger", { line: "Here, kitty kitty." }); const [x, z] = at.tiger.map(Math.round); solid(x - 2, 0, z, 5, 1, 2, 0xa99f8c, TILE.stone); solid(x - 2, 1, z, 4, 1, 2, 0x8a5a2f); solid(x - 1, 1, z, 1, 1, 2, 0x5b3a20); set(x + 2, 2, z, 0x8a5a2f); set(x + 2, 1, z, 0x8a5a2f); set(x + 2, 2, z + 1, 0x8a5a2f); set(x + 1, 2, z, 0x5b3a20); }
  if (d.id === "lake") {
    group("Washington Road Bridge", { line: "Bridge out. Way out.", long: true }); const z0 = 11, W = 7, top = 5, a = 18, e = 98;
    for (let x = 5; x < nx - 1; x++) for (let k = 0; k < W; k++) {
      const z = z0 + k, over = x >= a && x < e, ramp = x < a ? Math.max(0, top - Math.ceil((a - x) / 3)) : x >= e ? Math.max(0, top - Math.ceil((x - e + 1) / 3)) : top; if (ramp < 1) continue;
      const u = (x - a) % 16, cut = over && u > 1 && u < 15 ? Math.min(top - 1, Math.round(4.2 * Math.sqrt(1 - ((u - 8) / 6.6) ** 2) || 0)) : 0, side = k === 0 || k === W - 1;
      for (let y = cut; y < ramp; y++) if (side || y === ramp - 1 || u < 2 || y === cut) set(x, y, z, y === ramp - 1 && !side ? 0x6a6d72 : (hash(x, y, z) < .3 ? 0xa39579 : 0xbfb193), y === ramp - 1 && !side ? TILE.gravel : TILE.stone);
      if (side) set(x, ramp, z, 0xd6cab0, TILE.ashlar);
    }
    group("Racing shells", { line: "Oars, meet everywhere.", long: true });
    for (const [x, z, c] of [[44, 52, 0xf5f0df], [60, 66, 0xf58025], [40, 84, 0xf5f0df], [70, 92, 0x26282c]]) { solid(x, 0, z, 11, 1, 1, c); for (let i = 1; i < 10; i++) { set(x + i, 1, z, 0x3a3f45); if (i < 9) solid(x + i, 0, i % 2 ? z + 1 : z - 3, 1, 1, 3, 0xe9a35f); } }
    group("Boathouse docks", { line: "Docked. Then undocked.", long: true });
    for (let z = 92; z < 112; z++) for (let x = 25; x < 40; x++) if (water && bit(water, x + nx * z) && !bit(water, x - 4 + nx * z)) set(x, 0, z, 0xb8a27e, TILE.plank);
  }
  if (d.rails.length) {
    group("The Dinky", { line: "This service is delayed. Indefinitely.", long: true }); const r = d.rails.flat(), x = Math.round(r[0][0]) - 1, z0 = Math.min(nz - 28, Math.round(Math.min(...r.map(q => q[1]))) + 2);
    for (let k = 0; k < 26; k++) for (let i = 0; i < 3; i++) for (let y = 0; y < 5; y++) { const side = i !== 1 || k === 0 || k === 25; if (!side && y !== 1 && y !== 4) continue; const w = y === 2 || y === 3; set(x + i, y, z0 + k, y === 0 ? 0x2c2e31 : y === 4 ? 0xa9afb2 : w && k % 7 !== 3 ? 0xffffff : y === 1 && k % 2 ? 0xcfd4d6 : 0xd9dddf, w && k % 7 !== 3 && y === 3 ? TILE.win : TILE.metal); if (y === 1 && side) set(x + i, y, z0 + k, k % 9 < 1 ? 0xf58025 : k % 9 < 2 ? 0x2f5f94 : 0xd3d8da, TILE.metal); }
  }

  // Parked cars and lamps beside streets that run along the grid.
  const main = d.lines.filter(l => !l[0] && !l[2] && l[1] > 5 / s); let n = 0;
  for (const l of main) for (let i = 1; i < l[3].length; i++) {
    const [x1, z1] = l[3][i - 1], [x2, z2] = l[3][i], len = Math.hypot(x2 - x1, z2 - z1), ax = (x2 - x1) / len, az = (z2 - z1) / len, ow = l[1] / 2;
    for (let q = m(4); q < len - m(4); q += m(6.4)) for (const sd of [-1, 1]) {
      const cx = x1 + ax * q - az * sd * (ow - m(1.4)), cz = z1 + az * q + ax * sd * (ow - m(1.4)); n++;
      if (Math.abs(ax) < .97 && Math.abs(az) < .97 || d.id === "lake" || cx < 3 || cz < 3 || cx > nx - 4 || cz > nz - 4) continue;
      if (n % 5 === 0) { const lx = x1 + ax * q - az * sd * (ow + 1.4), lz = z1 + az * q + ax * sd * (ow + 1.4); if (free(lx, lz, 1)) { group("Lamp", { prop: true }); solid(lx, 0, lz, 1, m(3.6), 1, 0x2a2d30, TILE.metal); set(lx, m(3.6), lz, 0xfff0c0); } }
      if (hash(n, 3) < .42 || !free(cx, cz, 1)) continue;
      const X = Math.abs(ax) > .9, Lc = m(4.6), W = m(1.8), c = CARS[Math.floor(hash(n, 8) * CARS.length)], put = (a, y, b, c, t) => X ? set(cx - Lc / 2 + a, y, cz - W / 2 + b, c, t) : set(cx - W / 2 + b, y, cz - Lc / 2 + a, c, t);
      group("Car", { prop: true, car: true }); for (let a = 0; a < Lc; a++) for (let b = 0; b < W; b++) { put(a, 0, b, (a === 1 || a === Lc - 2) ? 0x1d1e20 : c, 0); if (a > 0 && a < Lc - 1) put(a, 1, b, a === 1 || a === Lc - 2 ? 0x54707e : c, a === 1 || a === Lc - 2 ? 0 : TILE.plain); }
    }
  }
  d.trees.forEach(([x, z, h, r], i) => {
    if (id(x, z) || map.has(key(x, 0, z))) return; group("Tree", { prop: true }); const c = LEAVES[Math.floor(hash(x, z) * LEAVES.length)], ry = Math.max(1.5, Math.min(h * .36, r * 1.25)), cy = h - ry, R = Math.ceil(r);
    solid(x, 0, z, 1, Math.max(1, Math.round(cy)), 1, 0x6b5340, TILE.bark);
    for (let y = Math.floor(cy - ry); y <= h; y++) for (let k = -R; k <= R; k++) for (let e = -R; e <= R; e++) {
      const q = Math.hypot(e / r, k / r, (y - cy) / ry) + hash(x + e, y, z + k) * .28; if (q > 1.05 || q < .55 && (e || k) && (k || y !== Math.round(cy)) || y < 1) continue;
      if (!map.has(key(x + e, y, z + k)) && id(x + e, z + k) >= 0) set(x + e, y, z + k, lighten(c, (hash(e, y, k + i) - .45) * .3), TILE.leaf);
    }
  });

  // Drop anything not connected to the ground.
  const seen = new Set(), queue = []; for (const [k, v] of map) if (v[1] === 0) { seen.add(k); queue.push(k); }
  while (queue.length) { const k = queue.pop(), [x, y, z] = map.get(k); for (const [q, ok] of [[k - 1, x], [k + 1, x < nx - 1], [k - nx, z], [k + nx, z < nz - 1], [k - nx * nz, y], [k + nx * nz, y < NY - 1]]) if (ok && !seen.has(q) && map.has(q)) { seen.add(q); queue.push(q); } }
  const V = []; for (const [k, v] of map) if (seen.has(k)) V.push(v);
  return { V, groups, NY, F, isWater: water ? (x, z) => bit(water, x + nx * z) : null };
}
function lighten(c, a) { const f = v => Math.max(0, Math.min(255, Math.round(a > 0 ? v + (255 - v) * a : v * (1 + a)))); return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); }

// Streets, sidewalks, lawns and water, drawn at S pixels per voxel.
function paintGround(g, d, S) {
  const { nx, nz, s } = d, town = !["monument", "lake", "dinky"].includes(d.id), path = (l, w, c, dash = []) => { g.strokeStyle = c; g.lineWidth = w * S; g.setLineDash(dash.map(v => v * S)); g.beginPath(); l.forEach(([x, z], i) => g[i ? "lineTo" : "moveTo"](x * S, z * S)); g.stroke(); };
  g.lineJoin = "round"; g.lineCap = "butt"; g.fillStyle = town ? "#b9ad9a" : "#7da352"; g.fillRect(0, 0, nx * S, nz * S);
  const speck = (n, cs, r) => { for (let i = 0; i < n; i++) { g.fillStyle = cs[i % cs.length]; g.fillRect((i * 7919 % 9973) / 9973 * nx * S, (i * 6101 % 9967) / 9967 * nz * S, r * S, r * S); } };
  const lawn = (x, z, w, e) => { g.fillStyle = "#7da352"; g.beginPath(); g.roundRect(x * S, z * S, w * S, e * S, 2 * S); g.fill(); };
  if (town) { g.fillStyle = "#a39885"; g.globalAlpha = .35; for (let x = 0; x < nx; x += 2) g.fillRect(x * S, 0, 1, nz * S); for (let z = 0; z < nz; z += 2) g.fillRect(0, z * S, nx * S, 1); g.globalAlpha = 1; } else speck(2600, ["#89b05d", "#6f9548", "#94b866"], .7);
  if (d.id === "nassau") { g.fillStyle = "#7da352"; g.fillRect(0, 101 * S, nx * S, nz * S); }
  if (d.id === "garden") lawn(-3, 100, nx + 6, 20);
  if (d.id === "palmer") { lawn(37, 41, 39, 35); lawn(60, 93, 12, 38); }
  d.trees.forEach(([x, z, , r]) => { if (town) { g.fillStyle = "#6f7f4a"; g.beginPath(); g.arc((x + .5) * S, (z + .5) * S, 1.1 * S, 0, 7); g.fill(); } else { g.fillStyle = "rgba(200,120,40,.16)"; g.beginPath(); g.arc((x + .5) * S, (z + .5) * S, r * S, 0, 7); g.fill(); } });
  for (const p of d.water) { g.beginPath(); p.forEach(([x, z], i) => g[i ? "lineTo" : "moveTo"](x * S, z * S)); g.closePath(); g.fillStyle = "#3d7f95"; g.fill(); g.strokeStyle = "#8f8a62"; g.lineWidth = S; g.setLineDash([]); g.stroke(); g.save(); g.clip(); speck(900, ["#4c91a7", "#5da3b7", "#357388"], .5); for (let i = 0; i < 260; i++) { g.fillStyle = "rgba(190,226,232,.35)"; g.fillRect(i * 7919 % 997 / 997 * nx * S, i * 6101 % 991 / 991 * nz * S, 4 * S, .22 * S); } g.restore(); }
  const cars = d.lines.filter(l => !l[0]);
  for (const l of cars) path(l[3], l[1] + (l[2] ? .5 : 5 / s), l[2] ? "#a7a096" : "#cfc6b5");
  for (const l of d.lines) if (l[0] && !l[4]) path(l[3], Math.max(1.4, l[1]), "#cfc4ae");
  for (const l of cars) path(l[3], l[1] + .5, "#e4ddcf");
  for (const l of cars) path(l[3], l[1], l[2] ? "#77777a" : "#55585d");
  for (const l of cars) if (!l[2] && l[1] > 8 / s) { path(l[3].map(([x, z]) => [x, z - .22]), .16, "#e8bf3e"); path(l[3].map(([x, z]) => [x, z + .22]), .16, "#e8bf3e"); }
  for (const l of d.lines) if (l[4]) path(l[3], 3 / s, "#eeeae0", [.55, .55]);
  for (const r of d.rails) { path(r, 3.4 / s, "#8b8175"); path(r, 2.5 / s, "#5e4837", [.4, .6]); path(r.map(([x, z]) => [x - .8, z]), .2, "#d7dadc"); path(r.map(([x, z]) => [x + .8, z]), .2, "#d7dadc"); }
  const done = new Set(); g.setLineDash([]); g.textAlign = "center"; g.textBaseline = "middle";
  for (const l of [...cars].sort((a, b) => len(b[3]) - len(a[3]))) { const nm = l[5]; if (!nm || done.has(nm) || len(l[3]) < 16) continue; done.add(nm); const a = l[3][0], b = l[3][l[3].length - 1]; let t = Math.atan2(b[1] - a[1], b[0] - a[0]); if (t > Math.PI / 2 + .1 || t <= -Math.PI / 2 + .1) t += Math.PI; const m = l[3][l[3].length >> 1], mid = l[3].length > 2 ? m : [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2]; g.save(); g.translate(mid[0] * S, mid[1] * S); g.rotate(t); g.translate(0, l[1] * .25 * S); g.fillStyle = "rgba(255,255,255,.8)"; g.font = `700 ${Math.min(2.6, l[1] * .33) * S}px "Barlow Semi Condensed",Arial Narrow,sans-serif`; g.fillText(nm.replace("Street", "St").replace("Road", "Rd"), 0, 0); g.restore(); }
  function len(p) { return Math.hypot(p[0][0] - p[p.length - 1][0], p[0][1] - p[p.length - 1][1]); }
}
