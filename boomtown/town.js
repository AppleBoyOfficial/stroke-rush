// The five districts, built from 1-unit voxels. Each landmark is a group.
// Grid: x 0..51 (left-right), z 0..39 (back-front), y up. Loosely modelled, not to scale.
const GX = 52, GY = 44, GZ = 40;

const C = {
  brick: 0xa8492f, brick2: 0xbf6240, brick3: 0x8c3b2c, cream: 0xf3e3b8, white: 0xf7f3e8, stone: 0xc9b896,
  stone2: 0xa99d86, lime: 0xe6dcc3, slate: 0x4a5560, black: 0x22222a, iron: 0x2b2f33, glass: 0x8fd6e8,
  lit: 0xffe08a, orange: 0xf58025, wood: 0x9a6a3c, plank: 0xb98a56, trunk: 0x6b4428, green: 0x3f8f45,
  green2: 0x5bab4c, fall: 0xe0872b, fall2: 0xd4532a, red: 0xd2322d, blue: 0x2f6fb5, teal: 0x2b8f88,
  yellow: 0xffc72e, grey: 0x9aa0a3, silver: 0xcfd6d9, copper: 0x6fb59b, pink: 0xf2a0a8,
};

function builder() {
  const cells = new Map(), groups = [];
  let g = -1;
  const T = {
    cells, groups,
    // opts: name, line (shown when flattened), prop (not scored), long (no layer-collapse rule), car
    group(name, opts = {}) { groups.push({ name, ...opts }); g = groups.length - 1; return g; },
    set(x, y, z, c) {
      if (x < 0 || y < 0 || z < 0 || x >= GX || y >= GY || z >= GZ) return;
      cells.set(x + GX * (z + GZ * y), { x, y, z, c, g });
    },
    cut(x, y, z) { cells.delete(x + GX * (z + GZ * y)); },
    box(x, y, z, w, h, d, c) {
      for (let j = 0; j < h; j++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) T.set(x + i, y + j, z + k, c);
    },
    // Hollow building with floors, windows and a roof.
    house(x, z, w, d, h, o) {
      const { wall, trim = C.white, win = C.glass, roof = "flat", rc = C.slate, shop, base, tudor, y0 = 0 } = o;
      for (let y = 0; y < h; y++) for (let k = 0; k < d; k++) for (let i = 0; i < w; i++) {
        const edgeX = i === 0 || i === w - 1, edgeZ = k === 0 || k === d - 1;
        if (!edgeX && !edgeZ) { if (y % 4 === 3) T.set(x + i, y0 + y, z + k, C.plank); continue; }
        const u = edgeZ ? i : k, len = edgeZ ? w : d, corner = edgeX && edgeZ, fy = y % 4;
        let c = wall;
        if (base && y < 1) c = base;
        if (corner && o.quoin) c = trim;
        if (tudor && y > 3 && (u % 3 === 0 || fy === 3)) c = C.black;
        if (!corner && (fy === 1 || fy === 2) && u % 3 === 1 && u < len - 1) c = (i * 7 + k * 3 + y) % 5 === 0 ? C.lit : win;
        if (y === h - 1) c = trim;
        if (shop && k === d - 1 && y < 3 && !corner) c = y === 0 ? trim : i % 4 === 0 ? trim : C.glass;
        if (k === d - 1 && !shop && y < 3 && Math.abs(i - (w - 1) / 2) < 1) c = o.door || C.black;
        T.set(x + i, y0 + y, z + k, c);
      }
      if (shop) for (let i = 0; i < w; i++) T.set(x + i, y0 + 3, z + d, i % 2 ? C.white : shop);
      const t = y0 + h;
      if (roof === "flat") {
        T.box(x, t - 1, z, w, 1, d, rc);
        for (let i = 0; i < w; i++) { T.set(x + i, t, z, trim); T.set(x + i, t, z + d - 1, trim); }
        for (let k = 0; k < d; k++) { T.set(x, t, z + k, trim); T.set(x + w - 1, t, z + k, trim); }
      } else if (roof === "gable") {          // ridge runs left-right
        for (let j = 0; ; j++) {
          const a = z - 1 + j, b = z + d - j; if (a > b) break;
          for (let i = 0; i < w; i++) for (let k = a; k <= b; k++) {
            if (k <= a + 1 || k >= b - 1) T.set(x + i, t + j, k, rc);
            else if (i === 0 || i === w - 1) T.set(x + i, t + j, k, wall);
          }
        }
      } else if (roof === "front") {          // gable faces the viewer
        for (let j = 0; ; j++) {
          const a = x - 1 + j, b = x + w - j; if (a > b) break;
          for (let k = 0; k < d; k++) for (let i = a; i <= b; i++) {
            if (i <= a + 1 || i >= b - 1) T.set(i, t + j, z + k, rc);
            else if (k === 0 || k === d - 1) T.set(i, t + j, z + k, tudor && (i + j) % 3 === 0 ? C.black : wall);
          }
        }
      } else if (roof === "hip") {
        for (let j = 0; ; j++) {
          const a = x - 1 + j, b = x + w - j, e = z - 1 + j, f = z + d - j; if (a > b || e > f) break;
          for (let k = e; k <= f; k++) for (let i = a; i <= b; i++)
            if (i <= a + 1 || i >= b - 1 || k <= e + 1 || k >= f - 1) T.set(i, t + j, k, rc);
        }
      }
    },
    chimney(x, y, z, h) { T.box(x, y, z, 2, h, 1, C.brick3); T.box(x, y + h, z, 2, 1, 1, C.stone); },
    tree(x, z, c = C.green, s = 0) {
      T.group("Tree", { prop: true });
      const h = 3 + s;
      T.box(x, 0, z, 1, h + 1, 1, C.trunk);
      for (let y = 0; y < 5; y++) for (let k = -2; k <= 2; k++) for (let i = -2; i <= 2; i++) {
        const r = [1.6, 2.4, 2.4, 1.9, 1][y];
        if (i * i + k * k <= r * r) T.set(x + i, h + y, z + k, (i * 3 + k * 5 + y * 7) % 4 ? c : lighten(c));
      }
    },
    lamp(x, z) { T.group("Lamp", { prop: true }); T.box(x, 0, z, 1, 5, 1, C.iron); T.set(x, 5, z, C.lit); },
    car(x, z, c) {
      T.group("Car", { prop: true, car: true });
      T.box(x, 0, z, 5, 1, 3, C.black); T.box(x, 1, z, 5, 1, 3, c); T.box(x + 1, 2, z, 3, 1, 3, C.glass); T.box(x + 1, 3, z, 3, 1, 3, c);
    },
  };
  return T;
}
function lighten(c) { const f = v => Math.min(255, Math.round(v * 1.18 + 8)); return (f(c >> 16) << 16) | (f((c >> 8) & 255) << 8) | f(c & 255); }

// Ground painters receive p(x, z, w, d, colour) in grid units.
const GRASS = "#7fb24a", ROAD = "#5b5f66", WALK = "#d9cdb4", BRICKWALK = "#c4785a", WATER = "#2b87a8";
const grass = p => { p(0, 0, GX, GZ, GRASS); for (let i = 0; i < 260; i++) p((i * 37 % 520) / 10, (i * 91 % 400) / 10, .5, .5, i % 2 ? "#8cc055" : "#72a341"); };
function road(p, z, d) {
  p(0, z - 1, GX, d + 2, WALK); p(0, z, GX, d, ROAD);
  for (let x = 1; x < GX; x += 4) p(x, z + d / 2 - .15, 2, .3, "#ffd34d");
}

const DISTRICTS = [
  {
    id: "nassau", name: "Nassau Street", budget: 1000,
    blurb: "Shops, cinema, famous gate",
    ground(p) { grass(p); p(0, 5, GX, 18, WALK); road(p, 23, 9); for (let i = 0; i < 6; i++) p(24.5, 23.4 + i * 1.5, 4, .8, "#fff"); p(22, 33, 8, 7, BRICKWALK); },
    build(T) {
      T.group("Lower Pyne", { line: "Tudor? More like two-door. Now no door." });
      T.house(2, 9, 12, 11, 12, { wall: C.cream, trim: C.black, tudor: true, base: C.stone, roof: "front", rc: C.brick3, shop: C.orange });
      T.group("Coffee House", { line: "That espresso shot was fatal." });
      T.house(16, 10, 6, 10, 9, { wall: C.teal, shop: C.white, rc: C.slate });
      T.group("Record Shop", { line: "A smash hit. Straight off the charts." });
      T.house(22, 10, 6, 10, 12, { wall: C.brick2, shop: C.blue, rc: C.slate });
      T.group("Garden Theatre", { line: "Roll credits." });
      T.house(30, 8, 11, 12, 11, { wall: C.brick, trim: C.lime, rc: C.slate });
      T.box(31, 4, 20, 9, 2, 3, C.white); T.box(31, 6, 20, 9, 1, 3, C.red);
      for (let i = 0; i < 9; i += 2) T.set(31 + i, 3, 22, C.yellow);
      T.box(31, 3, 20, 1, 1, 2, C.red); T.box(35, 7, 20, 1, 8, 1, C.red); T.box(34, 9, 20, 3, 5, 1, C.yellow);
      T.group("Bookstore", { line: "Plot twist: no more shelves." });
      T.house(43, 10, 8, 10, 8, { wall: C.stone, shop: C.green, roof: "gable", rc: C.slate });
      T.group("FitzRandolph Gate", { line: "Legend says you never leave through it. You left through it." , long: true });
      for (const x of [15, 20, 30, 35]) { const h = x === 20 || x === 30 ? 9 : 6; T.box(x, 0, 35, 2, h, 2, C.lime); T.box(x, h, 35, 2, 1, 2, C.white); if (h > 6) { T.box(x, h + 1, 35, 2, 1, 1, C.stone2); T.set(x, h + 2, 35, C.stone2); } }
      for (let x = 17; x < 35; x++) if (![20, 21, 30, 31].includes(x)) { T.set(x, 0, 35, C.iron); const h = x > 21 && x < 30 ? 7 - Math.round(Math.abs(x - 25.5) / 2) + 1 : 4; for (let y = 1; y < h; y++) if (x % 2 || y === h - 1 || y === 2) T.set(x, y, 35, y === h - 1 ? C.yellow : C.iron); }
      T.car(6, 24, C.red); T.car(33, 28, C.blue); T.car(44, 24, C.yellow);
      T.tree(8, 36, C.fall); T.tree(43, 36, C.fall2); T.tree(4, 4, C.green, 1); T.tree(20, 5, C.green2, 1); T.tree(46, 4, C.fall, 1);
      T.lamp(15, 21); T.lamp(29, 21); T.lamp(42, 21);
    },
  },
  {
    id: "palmer", name: "Palmer Square", budget: 1350,
    blurb: "The inn, the big tree, a tiger",
    ground(p) { p(0, 0, GX, GZ, BRICKWALK); for (let z = 0; z < GZ; z++) p(0, z, GX, .12, "#b0674b"); p(15, 18, 22, 16, ROAD); p(17, 20, 18, 12, WALK); p(18, 21, 16, 10, GRASS); },
    build(T) {
      T.group("Nassau Inn", { line: "Late checkout: denied." });
      T.house(13, 4, 26, 9, 12, { wall: C.stone, trim: C.white, roof: "gable", rc: C.slate, quoin: true, base: C.stone2 });
      T.house(20, 10, 12, 6, 12, { wall: C.brick2, trim: C.white, roof: "front", rc: C.slate, door: C.green });
      T.box(21, 0, 16, 1, 4, 2, C.white); T.box(30, 0, 16, 1, 4, 2, C.white); T.box(21, 4, 16, 10, 1, 2, C.white);
      T.chimney(15, 15, 8, 6); T.chimney(35, 15, 8, 6);
      T.group("Sweater Shop", { line: "It unraveled." });
      T.house(1, 14, 9, 9, 9, { wall: C.white, trim: C.lime, shop: C.blue, roof: "gable", rc: C.brick3 });
      T.group("Ice Cream Parlor", { line: "Rocky road, literally." });
      T.house(1, 26, 9, 9, 8, { wall: C.pink, shop: C.red, rc: C.white });
      T.box(4, 8, 30, 3, 2, 3, C.plank); T.box(3, 10, 29, 5, 3, 5, C.pink); T.box(4, 13, 30, 3, 1, 3, C.white); T.set(5, 14, 31, C.red);
      T.group("Post Office", { line: "Return to sender." });
      T.house(42, 14, 9, 9, 8, { wall: C.brick, trim: C.white, roof: "hip", rc: C.slate, quoin: true });
      T.group("Toy Shop", { line: "Batteries not included. Walls no longer included." });
      T.house(42, 26, 9, 9, 10, { wall: C.yellow, trim: C.white, shop: C.teal, rc: C.slate });
      T.group("The Big Tree", { line: "Timber!" });
      T.box(26, 0, 25, 2, 20, 2, C.trunk);
      for (let y = 3; y < 22; y++) { const r = (22 - y) / 19 * 5.2 * (y % 4 === 3 ? 1.15 : .9 - (y % 4) * .03) + .5; for (let k = -6; k <= 7; k++) for (let i = -6; i <= 7; i++) { const q = Math.hypot(i - .5, k - .5); if (q <= r && q > r - 2.4) T.set(26 + i, y, 25 + k, (i * 5 + k * 3 + y * 7) % 11 === 0 ? [C.yellow, C.red, C.orange][(y + i + 20) % 3] : C.green); } }
      T.box(26, 22, 25, 2, 2, 2, C.yellow);
      T.group("Bronze Tiger", { line: "Here, kitty kitty." });
      T.box(30, 0, 36, 8, 2, 3, C.stone2);
      for (const x of [31, 36]) { T.set(x, 2, 36, C.wood); T.set(x, 2, 38, C.wood); }
      T.box(31, 3, 36, 6, 2, 3, C.wood); for (const x of [32, 34]) T.box(x, 3, 36, 1, 2, 3, C.black);
      T.box(36, 5, 36, 2, 2, 3, C.wood); T.set(36, 7, 36, C.black); T.set(36, 7, 38, C.black); T.box(30, 5, 37, 1, 3, 1, C.wood); T.set(30, 4, 37, C.wood); T.set(30, 3, 37, C.wood);
      T.car(18, 34, C.teal); T.tree(13, 37, C.fall); T.tree(47, 38, C.fall2); T.tree(5, 5, C.green2, 1); T.tree(46, 6, C.fall, 1);
      T.lamp(12, 24); T.lamp(39, 24); T.lamp(25, 37);
    },
  },
  {
    id: "monument", name: "Monument Park", budget: 1100,
    blurb: "Battle Monument and Morven",
    ground(p) { grass(p); road(p, 32, 6); p(23, 14, 6, 18, WALK); p(18, 12, 16, 12, WALK); p(8, 20, 3, 12, "#dcc79a"); p(41, 22, 4, 10, WALK); },
    build(T) {
      T.group("Battle Monument", { line: "Washington crossed the Delaware for this?" });
      T.box(20, 0, 14, 12, 1, 9, C.stone); T.box(21, 1, 15, 10, 1, 7, C.lime);
      T.box(22, 2, 16, 8, 17, 5, C.lime); T.box(23, 19, 16, 6, 3, 5, C.lime); T.box(24, 22, 17, 4, 2, 3, C.white);
      for (let y = 3; y < 13; y++) for (let x = 23; x < 29; x++) if ((x * 5 + y * 3) % 7 < 4) T.set(x, y, 21, C.stone);
      T.box(25, 12, 21, 2, 4, 1, C.white); T.set(25, 16, 21, C.stone2); T.box(23, 19, 21, 6, 1, 1, C.stone);
      T.group("Morven", { line: "Five governors lived here. Zero can now." });
      T.house(3, 9, 12, 9, 9, { wall: C.cream, trim: C.white, roof: "gable", rc: C.slate, door: C.green });
      T.house(0, 11, 3, 6, 5, { wall: C.cream, roof: "gable", rc: C.slate }); T.house(15, 11, 3, 6, 5, { wall: C.cream, roof: "gable", rc: C.slate });
      for (const x of [4, 7, 10, 13]) T.box(x, 0, 19, 1, 4, 1, C.white); T.box(3, 4, 18, 12, 1, 2, C.white);
      T.chimney(4, 11, 13, 6); T.chimney(12, 11, 13, 6);
      T.group("Monument Hall", { line: "Meeting adjourned." });
      T.house(35, 8, 16, 11, 9, { wall: C.brick, trim: C.white, roof: "hip", rc: C.slate, quoin: true, base: C.stone });
      for (const x of [39, 42, 44, 47]) T.box(x, 0, 21, 1, 7, 1, C.white); T.box(38, 7, 19, 11, 1, 3, C.white); for (let j = 0; j < 4; j++) T.box(39 + j, 8 + j, 19, 9 - j * 2, 1, 3, C.white);
      T.box(41, 14, 12, 4, 4, 4, C.white); T.box(42, 18, 13, 2, 3, 2, C.copper); T.box(42, 21, 13, 1, 2, 1, C.yellow);
      T.group("Farmers Market", { line: "Extremely locally sourced splinters." });
      [[3, C.red], [9, C.orange], [15, C.teal]].forEach(([x, c]) => { for (const [i, k] of [[0, 0], [4, 0], [0, 3], [4, 3]]) T.box(x + i, 0, 26 + k, 1, 4, 1, C.wood); T.box(x, 1, 29, 5, 1, 1, C.plank); for (let i = 0; i < 5; i++) T.box(x + i, 4, 25, 1, 1, 6, i % 2 ? C.white : c); T.box(x + 1, 5, 26, 3, 1, 4, c); });
      T.car(12, 33, C.white); T.car(34, 35, C.red);
      T.tree(33, 27, C.fall); T.tree(48, 28, C.fall2); T.tree(38, 4, C.fall, 1); T.tree(26, 5, C.green2, 2); T.tree(10, 4, C.fall2, 1); T.tree(20, 9, C.fall);
      T.lamp(22, 29); T.lamp(30, 29);
    },
  },
  {
    id: "dinky", name: "Dinky Station", budget: 1050,
    blurb: "A tiny train, plus hoagies",
    ground(p) { grass(p); p(0, 14, GX, 10, WALK); p(0, 24, GX, 7, "#8d8274"); for (let x = 0; x < GX; x += 2) p(x + .4, 24.6, .9, 5.6, "#6a4a30"); p(0, 25.5, GX, .4, "#d5dadd"); p(0, 29, GX, .4, "#d5dadd"); p(0, 34, GX, 6, ROAD); for (let x = 1; x < GX; x += 4) p(x, 36.8, 2, .3, "#ffd34d"); },
    build(T) {
      T.group("The Dinky", { line: "This service is delayed. Indefinitely.", long: true });
      for (const x of [3, 22]) {
        T.box(x, 0, 26, 18, 1, 3, C.black); T.box(x, 1, 25, 18, 1, 5, C.silver);
        for (let i = 0; i < 18; i++) for (let y = 2; y < 6; y++) for (const z of [25, 29]) T.set(x + i, y, z, y === 2 ? C.orange : y === 5 ? C.silver : i % 6 === 2 ? C.blue : i % 3 ? C.glass : C.silver);
        for (const i of [0, 17]) T.box(x + i, 2, 25, 1, 4, 5, C.silver);
        T.box(x + (x > 9 ? 17 : 0), 3, 26, 1, 2, 3, C.glass); T.box(x, 6, 25, 18, 1, 5, C.grey); T.box(x + 5, 7, 26, 6, 1, 3, C.slate);
      }
      T.box(21, 1, 26, 1, 3, 3, C.black);
      T.group("Station", { line: "Mind the gap. It's all gap." });
      T.house(3, 9, 14, 9, 6, { wall: C.slate, trim: C.stone, rc: C.black, win: C.lit });
      T.box(2, 7, 8, 18, 1, 14, C.white); for (const [x, z] of [[18, 9], [18, 20], [3, 20], [10, 20]]) T.box(x, 0, z, 1, 7, 1, C.stone);
      T.group("Hoagie Shop", { line: "Extra everything, coming right up." });
      T.house(22, 9, 10, 9, 6, { wall: C.brick2, trim: C.cream, shop: C.red, roof: "hip", rc: C.brick3 });
      T.box(25, 7, 18, 4, 2, 1, C.yellow); T.box(25, 4, 18, 4, 3, 1, C.red);
      T.group("McCarter Theatre", { line: "Brought the house down." });
      T.house(35, 5, 16, 13, 12, { wall: C.stone, trim: C.lime, roof: "gable", rc: C.slate, quoin: true });
      T.house(37, 16, 5, 4, 12, { wall: C.brick2, trim: C.lime, roof: "front", rc: C.slate, door: C.wood });
      T.house(44, 16, 5, 4, 12, { wall: C.brick2, trim: C.lime, roof: "front", rc: C.slate, door: C.wood });
      T.group("Bike Racks", { line: "Wheely gone." });
      for (let i = 0; i < 6; i++) { T.box(4 + i * 3, 0, 32, 1, 3, 1, C.teal); T.box(4 + i * 3, 2, 32, 3, 1, 1, i % 2 ? C.red : C.blue); }
      T.car(30, 35, C.orange); T.car(8, 35, C.white); T.car(43, 35, C.teal);
      T.tree(5, 4, C.fall, 1); T.tree(20, 4, C.fall2, 1); T.tree(30, 5, C.green2, 1); T.tree(36, 32, C.fall); T.tree(48, 32, C.fall2);
      T.lamp(20, 22); T.lamp(33, 22);
    },
  },
  {
    id: "lake", name: "Lake Carnegie", budget: 1500,
    blurb: "Bridge, boathouse, rowing shells",
    water: (x, z) => z > 5 && z < 27 && x > 5 && x < 46,
    ground(p) { grass(p); p(5, 5, 42, 23, "#d8c48a"); p(6, 6, 40, 21, WATER); for (let i = 0; i < 90; i++) p(6.5 + i * 73 % 370 / 10, 6.5 + i * 47 % 200 / 10, 2, .22, "#5db4cc"); p(0, 12, 6, 7, ROAD); p(46, 12, 6, 7, ROAD); p(20, 27, 4, 13, "#dcc79a"); },
    build(T) {
      T.group("Stone Arch Bridge", { line: "Bridge out. Way out.", long: true });
      for (let x = 0; x < GX; x++) for (let z = 12; z < 19; z++) {
        const u = ((x - 4) % 11 + 11) % 11, inArch = x >= 4 && x < 48, top = inArch && u > 1 ? Math.sqrt(Math.max(0, 22 - (u - 6) ** 2)) + 3 : 0;
        for (let y = 0; y < 9; y++) if (y >= top && (z === 12 || z === 18 || y > 7 || (u < 2) || y < top + 1)) T.set(x, y, z, y === 8 ? C.slate : (x + y * 2 + z) % 5 === 0 ? C.stone2 : top && y < top + 1 ? C.lime : C.stone);
        if (z === 12 || z === 18) { T.set(x, 9, z, C.stone); if (x % 11 === 4) T.box(x, 10, z, 1, 2, 1, C.lime); }
      }
      T.group("Boathouse", { line: "Way enough! That's rowing for stop." });
      T.house(27, 29, 17, 9, 8, { wall: C.brick, trim: C.white, roof: "gable", rc: C.slate, quoin: true, base: C.stone });
      for (const x of [29, 34, 39]) T.box(x, 0, 29, 3, 3, 1, C.white);
      T.house(33, 34, 5, 5, 8, { wall: C.white, trim: C.orange, roof: "front", rc: C.slate, door: C.orange });
      T.group("Dock", { line: "Docked. Then undocked.", long: true });
      T.box(28, 0, 22, 14, 1, 6, C.plank);
      T.group("Racing Shells", { line: "Oars, meet everywhere." , long: true });
      [[9, 23, C.yellow], [9, 9, C.orange], [28, 8, C.white]].forEach(([x, z, c]) => { T.box(x, 0, z, 16, 1, 1, c); for (let i = 3; i < 14; i += 3) { T.set(x + i, 1, z, C.black); T.box(x + i, 0, z + (i % 2 ? 1 : -2), 1, 1, 2, C.red); } });
      T.group("Finish Tower", { line: "Photo finish." });
      for (const [i, k] of [[0, 0], [4, 0], [0, 4], [4, 4]]) T.box(10 + i, 0, 30 + k, 1, 9, 1, C.wood);
      T.box(10, 4, 30, 5, 1, 5, C.plank); T.house(10, 30, 5, 5, 5, { wall: C.white, trim: C.orange, y0: 9, roof: "hip", rc: C.orange });
      T.car(21, 14, C.red);
      // Lift the car onto the bridge deck.
      for (const [k, v] of [...T.cells]) if (v.g === T.groups.length - 1) { T.cells.delete(k); }
      T.box(21, 9, 14, 5, 1, 3, C.black); T.box(21, 10, 14, 5, 1, 3, C.red); T.box(22, 11, 14, 3, 1, 3, C.glass);
      T.tree(3, 6, C.fall, 1); T.tree(3, 24, C.fall2, 1); T.tree(5, 34, C.fall); T.tree(48, 7, C.fall2, 1); T.tree(48, 25, C.fall, 1); T.tree(48, 35, C.green2); T.tree(14, 3, C.fall2); T.tree(26, 2, C.green2); T.tree(38, 3, C.fall);
    },
  },
];
