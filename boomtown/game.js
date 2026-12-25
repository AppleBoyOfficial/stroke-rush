"use strict";
{
const $ = id => document.getElementById(id);
const rnd = (a = 1, b = 0) => b + Math.random() * (a - b);
const calm = matchMedia("(prefers-reduced-motion: reduce)").matches;
const store = { get(k, d) { try { return JSON.parse(localStorage.getItem("boomtown-" + k)) ?? d; } catch { return d; } }, set(k, v) { try { localStorage.setItem("boomtown-" + k, JSON.stringify(v)); } catch {} } };

// ---------- Explosives (cartoon numbers: radius in voxels, push is launch speed) ----------
const ARMS = [
  { id: "cherry", name: "Cherry bomb", cost: 25, r: 2.8, push: 16, fuse: .5, tip: "Small and cheap. Good for finishing touches.",
    svg: '<circle cx="20" cy="29" r="13" fill="#d2322d"/><circle cx="15" cy="24" r="4" fill="#ff8d80"/><path d="M22 16q3-9 11-8" stroke="#3f8f45" stroke-width="3" fill="none"/><circle cx="35" cy="8" r="4" fill="#ffc72e"/>' },
  { id: "dyna", name: "Dynamite", cost: 70, r: 4.6, push: 22, fuse: 1, tip: "A classic. Hit walls low to bring down what's above.",
    svg: '<g fill="#d2322d"><rect x="8" y="14" width="8" height="26" rx="2"/><rect x="17" y="12" width="8" height="28" rx="2"/><rect x="26" y="14" width="8" height="26" rx="2"/></g><rect x="6" y="22" width="30" height="6" fill="#22222a"/><path d="M21 12q0-8 9-7" stroke="#22222a" stroke-width="2.5" fill="none"/><circle cx="32" cy="5" r="4" fill="#ffc72e"/>' },
  { id: "rocket", name: "Rocket", cost: 90, r: 3.3, push: 24, tip: "Punches straight through in the direction you're looking.",
    svg: '<g transform="rotate(45 21 21)"><path d="M21 1q8 8 8 20v9H13v-9q0-12 8-20" fill="#f7f3e8" stroke="#22222a" stroke-width="1.5"/><circle cx="21" cy="17" r="4" fill="#2f6fb5"/><path d="M13 22l-7 11h7zM29 22l7 11h-7z" fill="#d2322d"/><path d="M16 31h10l-5 12z" fill="#ffc72e"/></g>' },
  { id: "sticky", name: "Sticky charge", cost: 55, r: 4, push: 19, sticky: true, tip: "Plant as many as you like, then detonate them together.",
    svg: '<rect x="6" y="11" width="30" height="23" rx="4" fill="#4a5560"/><rect x="11" y="16" width="20" height="8" rx="1" fill="#a7e86b"/><circle cx="14" cy="29" r="2.5" fill="#d2322d"/><circle cx="21" cy="29" r="2.5" fill="#ffc72e"/><path d="M12 11V4M30 11V6" stroke="#22222a" stroke-width="2.5"/>' },
  { id: "cluster", name: "Popcorn cluster", cost: 140, r: 2.6, push: 17, fuse: .4, tip: "Pops into nine bomblets that scatter all over.",
    svg: '<path d="M9 18h24l-4 22H13z" fill="#d2322d"/><path d="M15 18l1 22h4l-1-22zM24 18l-1 22h4l2-22z" fill="#fff"/><g fill="#ffe9a8" stroke="#c9a24a"><circle cx="12" cy="15" r="6"/><circle cx="21" cy="10" r="7"/><circle cx="31" cy="15" r="6"/></g>' },
  { id: "vortex", name: "Vortex", cost: 230, r: 5.8, push: 20, fuse: .3, tip: "Sucks everything in, then spits it all back out.",
    svg: '<circle cx="21" cy="21" r="18" fill="#2b8f88"/><path d="M21 21q3-6 8-2t-3 11-15 0-1-19 20 0" stroke="#fff" stroke-width="3.5" fill="none"/><circle cx="21" cy="21" r="4" fill="#22222a"/>' },
  { id: "tiger", name: "Big Tiger", cost: 380, r: 10.5, push: 34, fuse: 1.3, tip: "The whole block. Stand back.",
    svg: '<path d="M7 11L9 2l8 5zM35 11l-2-9-8 5z" fill="#f58025"/><circle cx="21" cy="23" r="17" fill="#f58025"/><g stroke="#22222a" stroke-width="3.5" stroke-linecap="round"><path d="M21 7v7M14 9l2 5M28 9l-2 5M5 22h6M31 22h6M7 29l5-2M35 29l-5-2"/></g><circle cx="15" cy="21" r="2.5"/><circle cx="27" cy="21" r="2.5"/><path d="M15 29q6 6 12 0" stroke="#22222a" stroke-width="2.5" fill="#fff"/>' },
];
const STARS = [35, 60, 85], CHEAPEST = Math.min(...ARMS.map(a => a.cost));
const starSvg = n => [0, 1, 2].map(i => `<svg viewBox="0 0 24 24" class="${i < n ? "y" : ""}"><path d="M12 1l3.3 7.2 7.7.8-5.8 5.3 1.7 7.7L12 18l-6.900 4 1.700-7.700L1 9l7.700-.8z"/></svg>`).join("");

// ---------- Renderer ----------
let renderer;
try { renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: true, alpha: true }); }
catch (e) { $("list").textContent = "This game needs 3D graphics (WebGL), which this browser has turned off."; throw e; }
renderer.setPixelRatio(Math.min(devicePixelRatio || 1, 2));
renderer.shadowMap.enabled = true; renderer.shadowMap.autoUpdate = false;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(32, 1, 8, 1800);
scene.add(new THREE.HemisphereLight(0xfff6e0, 0x8a7a68, 2.1));
const sun = new THREE.DirectionalLight(0xfff0d0, 2.7);
sun.position.set(-34, 62, 44); sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048);
Object.assign(sun.shadow.camera, { left: -42, right: 42, top: 42, bottom: -42, near: 1, far: 170 });
sun.shadow.bias = -.0006; sun.shadow.normalBias = .15;
scene.add(sun);
const flash = new THREE.PointLight(0xffb347, 0, 60, 1.2); scene.add(flash);

// World is centred: grid (x, z) sits at (x - GX/2, z - GZ/2). K converts tuning units (about 1.5 m) to voxels.
let GX = 1, GY = 1, GZ = 1, OX = 0, OZ = 0, K = 1, waterAt = null;
const S = 14, gc = document.createElement("canvas");
gc.width = gc.height = 8;
const gx = gc.getContext("2d");
let gTex = null;
const np = document.createElement("canvas"); np.width = 2048; np.height = 64;
const npx = np.getContext("2d"), nTex = new THREE.CanvasTexture(np); nTex.colorSpace = THREE.SRGBColorSpace;
const wood = new THREE.MeshLambertMaterial({ color: 0x7a4526 });
const topMat = new THREE.MeshLambertMaterial(), slab = new THREE.Mesh(new THREE.BoxGeometry(1, 1, 1), [wood, wood, topMat, wood, new THREE.MeshLambertMaterial({ map: nTex }), wood]);
slab.position.y = -2.5; slab.receiveShadow = true; scene.add(slab);

function scorch(x, z, r) {
  const g = gx.createRadialGradient(x * S, z * S, 0, x * S, z * S, r * S);
  g.addColorStop(0, "rgba(30,24,20,.8)"); g.addColorStop(.6, "rgba(40,30,24,.5)"); g.addColorStop(1, "rgba(40,30,24,0)");
  gx.fillStyle = g; gx.fillRect((x - r) * S, (z - r) * S, r * 2 * S, r * 2 * S); gTex.needsUpdate = true;
}
function nameplate(t) {
  npx.fillStyle = "#7a4526"; npx.fillRect(0, 0, 2048, 64);
  npx.fillStyle = "#e9c46a"; npx.fillRect(780, 9, 488, 46);
  npx.fillStyle = "#3a2412"; npx.font = '30px "Bowlby One","Arial Black",sans-serif'; npx.textAlign = "center"; npx.textBaseline = "middle"; npx.fillText(t, 1024, 34, 460);
  nTex.needsUpdate = true;
}

// ---------- Voxels: state 0 standing, 1 flying, 2 at rest, 3 gone ----------
const MAX = 60000; let occ = new Int32Array(1), rub = new Float32Array(1);
const F = () => new Float32Array(MAX), X = F(), Y = F(), Z = F(), VX = F(), VY = F(), VZ = F(), RA = F(), RB = F(), WA = F(), WB = F(), AGE = F();
const st = new Uint8Array(MAX), onTop = new Uint8Array(MAX), grp = new Uint16Array(MAX);
let N = 0, act = [], groups = [], total = 1, wrecked = 0, dirty = false, dirtyT = 0, lean = [0, 0];
const mesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), new THREE.MeshLambertMaterial(), MAX);
// Every voxel picks a tile (brick, clapboard, sash window...) from a texture array, multiplied by its colour.
const AT = atlas(), atex = new THREE.DataArrayTexture(AT.data, AT.size, AT.size, AT.n);
Object.assign(atex, { magFilter: THREE.LinearFilter, minFilter: THREE.LinearMipmapLinearFilter, generateMipmaps: true, anisotropy: 4, needsUpdate: true });
const tiles = new THREE.InstancedBufferAttribute(new Float32Array(MAX), 1); mesh.geometry.setAttribute("tile", tiles);
mesh.material.onBeforeCompile = q => {
  q.uniforms.atl = { value: atex };
  q.vertexShader = q.vertexShader.replace("#include <common>", "#include <common>\nattribute float tile; varying float vTile; varying vec2 vAt;").replace("#include <begin_vertex>", "#include <begin_vertex>\nvTile = tile; vAt = uv;");
  q.fragmentShader = q.fragmentShader.replace("#include <common>", "#include <common>\nprecision highp sampler2DArray; uniform sampler2DArray atl; varying float vTile; varying vec2 vAt;").replace("#include <color_fragment>", "#include <color_fragment>\ndiffuseColor.rgb *= pow(texture(atl, vec3(vAt, floor(vTile + .5))).rgb, vec3(2.2));");
};
mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); mesh.setColorAt(0, new THREE.Color()); mesh.castShadow = mesh.receiveShadow = true; mesh.frustumCulled = false; scene.add(mesh);
const M = mesh.instanceMatrix.array, COL = mesh.instanceColor.array, tc = new THREE.Color();
const at = (x, y, z) => x + GX * (z + GZ * y);
const inside = (x, z) => x >= 0 && z >= 0 && x < GX && z < GZ;

function writeM(i, s = 1) {
  const o = i * 16, ca = Math.cos(RA[i]), sa = Math.sin(RA[i]), cb = Math.cos(RB[i]), sb = Math.sin(RB[i]);
  M[o] = cb * s; M[o + 1] = sa * sb * s; M[o + 2] = -ca * sb * s;
  M[o + 4] = 0; M[o + 5] = ca * s; M[o + 6] = sa * s;
  M[o + 8] = sb * s; M[o + 9] = -sa * cb * s; M[o + 10] = ca * cb * s;
  M[o + 12] = X[i] - OX; M[o + 13] = Y[i]; M[o + 14] = Z[i] - OZ; M[o + 15] = 1;
}

let D = null, budget = 0, free = store.get("free", false), playing = false, ended = false;
function load(d) {
  D = d; const T = d.built ||= buildDistrict(d);
  GX = d.nx; GZ = d.nz; GY = T.NY; OX = GX / 2; OZ = GZ / 2; K = 1.55 / d.s; waterAt = T.isWater;
  occ = new Int32Array(GX * GY * GZ); seen = new Uint8Array(occ.length); rub = new Float32Array(GX * GZ); act = []; N = 0; wrecked = 0; dirty = false; ended = false;
  groups = T.groups.map(g => ({ ...g, n: 0, down: 0, lay: new Uint16Array(GY), was: new Uint16Array(GY), x: 0, z: 0, top: 0 }));
  for (const [x, y, z, col, tile, gi] of T.V) {
    if (N >= MAX) break;
    const i = N++, g = groups[gi];
    X[i] = x + .5; Y[i] = y + .5; Z[i] = z + .5; VX[i] = VY[i] = VZ[i] = RA[i] = RB[i] = AGE[i] = 0; st[i] = 0; onTop[i] = 0; grp[i] = gi;
    occ[at(x, y, z)] = i + 1; tiles.array[i] = tile;
    g.n++; g.was[y]++; g.lay[y]++; g.x += X[i]; g.z += Z[i]; g.top = Math.max(g.top, y + 1);
    tc.setHex(col); const j = (1 + ((x * 13 + y * 7 + z * 5) % 9 - 4) * .008) * (y === 0 ? .8 : y === 1 ? .92 : 1);
    COL[i * 3] = tc.r * j; COL[i * 3 + 1] = tc.g * j; COL[i * 3 + 2] = tc.b * j; writeM(i);
  }
  tiles.needsUpdate = true;
  groups.forEach(g => { g.x /= g.n; g.z /= g.n; });
  total = groups.reduce((s, g) => s + (g.prop ? 0 : g.n), 0);
  mesh.count = N; mesh.instanceMatrix.needsUpdate = mesh.instanceColor.needsUpdate = true;
  gTex?.dispose(); gc.width = GX * S; gc.height = GZ * S; paintGround(gx, d, S);
  gTex = new THREE.CanvasTexture(gc); gTex.colorSpace = THREE.SRGBColorSpace; gTex.anisotropy = 8; topMat.map = gTex; topMat.needsUpdate = true;
  slab.scale.set(GX, 5, GZ); nameplate(d.name);
  const r = Math.hypot(GX, GZ) / 2 + 4; Object.assign(sun.shadow.camera, { left: -r, right: r, top: r, bottom: -r, near: 1, far: r * 4 }); sun.shadow.camera.updateProjectionMatrix(); sun.position.set(-.42, .78, .5).multiplyScalar(r * 2); renderer.shadowMap.needsUpdate = true;
  hang(d, T);
  for (const p of shots) scene.remove(p.m); shots = []; charges.forEach(c => scene.remove(c.m)); charges = []; pulls = []; later = [];
  puffs.forEach(p => p.life = 0); idle = 0;
  $("det").hidden = true; $("end").hidden = true;
  $("labels").innerHTML = groups.map((g, i) => g.prop || g.anon ? "" : `<span class="lab" data-g="${i}">${g.name}</span>`).join("");
  labs = [...$("labels").children].map(el => ({ el, g: groups[el.dataset.g], until: 0 }));
  budget = d.budget; hud();
}

function release(i, vx, vy, vz) {
  const x = X[i] | 0, y = Y[i] | 0, z = Z[i] | 0, g = groups[grp[i]];
  occ[at(x, y, z)] = 0; st[i] = 1; AGE[i] = 0;
  VX[i] = vx; VY[i] = vy; VZ[i] = vz; WA[i] = rnd(6, -6); WB[i] = rnd(6, -6);
  act.push(i); g.lay[y]--; g.down++; dirty = true;
  if (!g.prop) wrecked++;
  if (g.car && !g.boomed && g.down > g.n * .35) { g.boomed = true; later.push({ t: rnd(.35, .1), f: () => blast(g.x, 1.5, g.z, 2.2 * K, 17 * KV()) }); }
  if (!g.prop && !g.flat && !g.anon && g.down / g.n > .8) {
    g.flat = true; combo = time - comboT < 2.5 ? combo + 1 : 1; comboT = time;
    toast(combo > 1 ? `${combo}x flattened!` : `${g.name} flattened`, g.line);
  }
}
function wake(i, vx, vy, vz) {
  if (!onTop[i]) { const k = (X[i] | 0) + GX * (Z[i] | 0); if (inside(X[i], Z[i])) rub[k] = Math.max(0, rub[k] - .3); }
  onTop[i] = 0; st[i] = 1; AGE[i] = 0; VX[i] = vx; VY[i] = vy; VZ[i] = vz; WA[i] = rnd(6, -6); WB[i] = rnd(6, -6); act.push(i);
}

const KV = () => Math.max(.9, K * .8);

// ---------- Blast ----------
function blast(x, y, z, r, push, quiet) {
  const R = Math.ceil(r + 1.6), cx = Math.floor(x), cy = Math.floor(y), cz = Math.floor(z);
  lean = [x, z];
  for (let j = -R; j <= R; j++) for (let k = -R; k <= R; k++) for (let i = -R; i <= R; i++) {
    const a = cx + i, b = cy + j, c = cz + k;
    if (!inside(a, c) || b < 0 || b >= GY) continue;
    const id = occ[at(a, b, c)]; if (!id) continue;
    const v = id - 1, dx = X[v] - x, dy = Y[v] - y, dz = Z[v] - z, d = Math.hypot(dx, dy, dz) || .1;
    if (d < r * rnd(1.05, .82)) {
      const p = push * (1.15 - d / r * .75) * rnd(1.2, .7) / d;
      release(v, dx * p + rnd(3, -3), Math.abs(dy) * p * .8 + push * rnd(.55, .15), dz * p + rnd(3, -3));
    } else if (d < r + 1.6) { const o = v * 3, f = .45; COL[o] *= f; COL[o + 1] *= f; COL[o + 2] *= f; }
  }
  const r2 = r * 1.5;
  for (let v = 0; v < N; v++) if (st[v] === 1 || st[v] === 2) {
    const dx = X[v] - x, dy = Y[v] - y, dz = Z[v] - z, d = Math.hypot(dx, dy, dz) || .1; if (d > r2 || AGE[v] === 0 && st[v] === 1) continue;
    const p = push * (1 - d / r2) * rnd(1, .5) / d;
    if (st[v] === 2) wake(v, dx * p, Math.abs(dy) * p + push * .4 * (1 - d / r2), dz * p); else { VX[v] += dx * p; VY[v] += push * .3 * (1 - d / r2); VZ[v] += dz * p; }
  }
  for (const c of charges) if (!c.lit && Math.hypot(c.x - x, c.y - y, c.z - z) < r + 2 * K) { c.lit = true; later.push({ t: .12, f: () => popCharge(c) }); }
  mesh.instanceColor.needsUpdate = true;
  if (y < r && inside(x, z)) scorch(x, z, r * 1.15);
  fireball(x, y, z, r);
  flash.position.set(x - OX, y + 2, z - OZ); flash.intensity = Math.max(flash.intensity, r * 160); flash.distance = r * 8;
  shake = Math.min(2.4, shake + r / K * .16);
  if (!quiet) boom(r / K);
  if (r > 9 * K && !calm) slow = .9;
  idle = 0;
}

// ---------- Structure: anything cut off from the ground falls; badly weakened storeys topple ----------
let seen = new Uint8Array(1); const queue = new Int32Array(MAX);
function support() {
  dirty = false; const dirX = v => { const g = groups[grp[v]], a = g.x - lean[0], b = g.z - lean[1], d = Math.hypot(a, b) || 1; return [a / d, b / d]; };
  groups.forEach((g, gi) => {
    if (g.long || g.prop || g.dead) return;
    for (let y = 0; y < g.top; y++) if (g.lay[y] < g.was[y] * .36 && g.lay[y] < g.was[y] - 3) {
      let above = 0; for (let q = y + 1; q < g.top; q++) above += g.lay[q];
      if (above < 12) continue;
      for (let v = 0; v < N; v++) if (!st[v] && grp[v] === gi && Y[v] > y) { const [a, b] = dirX(v), h = (Y[v] - y) * .55; release(v, a * h + rnd(.4, -.4), 0, b * h + rnd(.4, -.4)); }
      rumble(); break;
    }
  });
  seen.fill(0); let h = 0, t = 0;
  for (let k = 0; k < GX * GZ; k++) if (occ[k]) { seen[k] = 1; queue[t++] = k; }
  while (h < t) {
    const k = queue[h++], x = k % GX, z = (k / GX | 0) % GZ, y = k / (GX * GZ) | 0;
    const go = n => { if (occ[n] && !seen[n]) { seen[n] = 1; queue[t++] = n; } };
    if (x) go(k - 1); if (x < GX - 1) go(k + 1); if (z) go(k - GX); if (z < GZ - 1) go(k + GX); if (y) go(k - GX * GZ); if (y < GY - 1) go(k + GX * GZ);
  }
  let fell = 0;
  for (let v = 0; v < N; v++) {
    if (!st[v] && !seen[at(X[v] | 0, Y[v] | 0, Z[v] | 0)]) { release(v, rnd(.5, -.5), 0, rnd(.5, -.5)); fell++; }
    else if (st[v] === 2 && onTop[v]) wake(v, 0, 0, 0);
  }
  if (fell > 60) rumble();
  checkSigns(); dirty = false;
}

// ---------- Debris ----------
function debris(dt) {
  const G = 38 * KV(), hard = 17 * KV(), soft = 4 * KV(), bounce = -7 * KV();
  let thud = 0;
  for (let q = act.length - 1; q >= 0; q--) {
    const i = act[q]; if (st[i] !== 1) { act[q] = act[act.length - 1]; act.pop(); continue; }
    AGE[i] += dt; VY[i] -= G * dt;
    let nx = X[i] + VX[i] * dt, ny = Y[i] + VY[i] * dt, nz = Z[i] + VZ[i] * dt, done = 0;
    const inb = inside(nx, nz);
    if (inb && ny < GY && ny > 0) {
      const hit = occ[at(nx | 0, ny | 0, nz | 0)];
      if (hit) {
        const sp = Math.hypot(VX[i], VY[i], VZ[i]);
        if (sp > hard && Math.random() < .2) { release(hit - 1, VX[i] * .4, VY[i] * .3, VZ[i] * .4); VX[i] *= .6; VY[i] *= .6; VZ[i] *= .6; }
        else if (inside(X[i], Z[i]) && VY[i] < 0 && occ[at(X[i] | 0, ny | 0, Z[i] | 0)]) {
          if (sp < soft || AGE[i] > 6) { done = 2; onTop[i] = 1; } else { VY[i] *= -.25; VX[i] *= .7; VZ[i] *= .7; }
        } else { VX[i] *= -.3; VZ[i] *= -.3; }
        nx = X[i]; ny = Y[i]; nz = Z[i];
      }
    }
    if (inb && !done) {
      const cx = nx | 0, cz = nz | 0, k = cx + GX * cz;
      if (waterAt && waterAt(cx, cz)) { if (ny < .1) { done = 3; if (Math.random() < .25) puff(nx, .3, nz, 1.1, .5, 2, 0, 5, 0); } }
      else if (ny < .5 + rub[k] && Y[i] > -.5) {
        ny = .5 + rub[k];
        if (VY[i] < bounce) { thud++; VY[i] *= -.28; VX[i] *= .6; VZ[i] *= .6; if (Math.random() < .05) puff(nx, ny, nz, 1.3, .7, 1, 0, 2, 0); }
        else { VY[i] = 0; VX[i] *= .8; VZ[i] *= .8; if (Math.hypot(VX[i], VZ[i]) < 1.2 || AGE[i] > 9) { done = 2; onTop[i] = 0; rub[k] = Math.min(6, rub[k] + .3); } }
      }
    }
    if (ny < -60) done = 3;
    X[i] = nx; Y[i] = ny; Z[i] = nz; RA[i] += WA[i] * dt * Math.min(1, AGE[i]); RB[i] += WB[i] * dt * Math.min(1, AGE[i]);
    if (done) { st[i] = done; act[q] = act[act.length - 1]; act.pop(); }
    writeM(i, done === 3 ? 0 : 1);
  }
  if (thud > 40) rumble();
}

// ---------- Shop signs: real names on fascia boards, which drop when their wall goes ----------
let signs = [], fallen = [];
const BOARD = [["#1f3d33", "#f3e9cf"], ["#f4efe2", "#26282b"], ["#23262a", "#f2d38a"], ["#7a2622", "#f7ead2"], ["#24446b", "#f5f1e6"], ["#efe3c4", "#5a2a20"]];
function hang(d, T) {
  signs.concat(fallen).forEach(s => { scene.remove(s.m); s.m.geometry.dispose(); s.m.material.map.dispose(); s.m.material.dispose(); }); signs = []; fallen = [];
  d.signs.forEach(([t, x, z, f, L], i) => {
    const star = t === "New York Camera", c = document.createElement("canvas"), q = c.getContext("2d"), hgt = star ? 1.7 : 1.25; c.width = 512; c.height = Math.round(512 * hgt / L);
    const [bg, fg] = star ? ["#f2b91f", "#1b1b1b"] : BOARD[i % BOARD.length]; q.fillStyle = bg; q.fillRect(0, 0, 512, c.height); q.strokeStyle = fg; q.lineWidth = 4; q.strokeRect(6, 6, 500, c.height - 12);
    let px = c.height * .66; q.font = `${star ? 800 : 700} ${px}px "Barlow Semi Condensed","Arial Narrow",sans-serif`; const w = q.measureText(t).width; if (w > 470) { px *= 470 / w; q.font = `700 ${px}px "Barlow Semi Condensed","Arial Narrow",sans-serif`; }
    q.fillStyle = fg; q.textAlign = "center"; q.textBaseline = "middle"; q.fillText(t, 256, c.height * .54);
    const map = new THREE.CanvasTexture(c); map.colorSpace = THREE.SRGBColorSpace; map.anisotropy = 8;
    const m = new THREE.Mesh(new THREE.BoxGeometry(L - .1, hgt, .25), new THREE.MeshLambertMaterial({ map })), y = T.F - 1, along = L % 2 ? 0 : -.5, dx = [0, 1, 0, -1][f], dz = [1, 0, -1, 0][f];
    m.position.set(x + .5 + dx * .66 + (f % 2 ? 0 : along) - OX, y + .5 + (star ? .2 : 0), z + .5 + dz * .66 + (f % 2 ? along : 0) - OZ); m.rotation.y = f * Math.PI / 2; m.castShadow = true; scene.add(m);
    signs.push({ m, cells: Array.from({ length: L }, (_, k) => [x + (f % 2 ? 0 : k - (L >> 1)), y, z + (f % 2 ? k - (L >> 1) : 0)]).filter(([a, b, e]) => inside(a, e) && occ[at(a, b, e)]) });
  });
}
function checkSigns() {
  signs = signs.filter(s => { if (s.cells.filter(([a, b, e]) => occ[at(a, b, e)]).length > s.cells.length * .4) return true; const p = s.m.position, a = p.x + OX - lean[0], b = p.z + OZ - lean[1], d = Math.hypot(a, b) || 1; Object.assign(s, { vx: a / d * rnd(16, 5), vy: rnd(22, 8), vz: b / d * rnd(16, 5), w: rnd(6, -6), t: 0 }); fallen.push(s); return false; });
}
function stepSigns(dt) {
  for (const s of fallen) { if (s.rest) continue; const p = s.m.position; s.t += dt; s.vy -= 38 * KV() * dt; p.x += s.vx * dt; p.y += s.vy * dt; p.z += s.vz * dt; s.m.rotation.x += s.w * dt; s.m.rotation.z += s.w * .5 * dt; const gx2 = p.x + OX, gz2 = p.z + OZ; if (inside(gx2, gz2) && p.y < .4 + rub[(gx2 | 0) + GX * (gz2 | 0)] && s.vy < 0) { p.y = .4 + rub[(gx2 | 0) + GX * (gz2 | 0)]; s.rest = true; s.m.rotation.set(-Math.PI / 2 + rnd(.2, -.2), 0, rnd(6)); } if (p.y < -60) { s.rest = true; s.m.visible = false; } }
}

// ---------- Fire and smoke ----------
const PN = 700, puffs = Array.from({ length: PN }, () => ({ life: 0, max: 1 })); let pi = 0;
const pm = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial(), PN);
pm.frustumCulled = false; pm.setColorAt(0, new THREE.Color()); scene.add(pm);
const RAMP = [[0xffffff, 0xffe45e, 0xffa01e, 0xe8481c, 0x4b3f3c, 0x7c716b], [0xd9c7a8, 0xcfbd9f, 0xc4b295, 0xb9a88d], [0xffffff, 0xcdeef5, 0x8fd6e8], [0xffffff, 0xb8fff2, 0x3fc7b8, 0x176a66]].map(r => r.map(c => new THREE.Color(c)));
function puff(x, y, z, r, life, kind, vx, vy, vz) { Object.assign(puffs[pi = (pi + 1) % PN], { x, y, z, r, life, max: life, kind, vx, vy, vz }); }
function fireball(x, y, z, r) {
  const n = Math.round(10 + r * 5);
  for (let i = 0; i < n; i++) { const a = rnd(6.3), b = rnd(1.4, -.4), s = rnd(r * 2.6); puff(x + Math.cos(a) * r * .2, y, z + Math.sin(a) * r * .2, rnd(r * .52, r * .2), rnd(1.1, .45) + r * .04, 0, Math.cos(a) * s, b * s + 3, Math.sin(a) * s); }
  for (let i = 0; i < r * 3; i++) { const a = rnd(6.3); puff(x, .6, z, rnd(r * .28, .5), rnd(1.3, .7), 1, Math.cos(a) * r * 3, rnd(2), Math.sin(a) * r * 3); }
  if (r > 9 * K) for (let i = 0; i < 40; i++) { const a = rnd(6.3); const c = i > 22; puff(x + rnd(2, -2), y + i * .5 * K, z + rnd(2, -2), rnd(3.6, 2) * K, rnd(2.6, 1.6), 0, c ? Math.cos(a) * 7 : 0, c ? 14 : 8, c ? Math.sin(a) * 7 : 0); }
}
const mt = new THREE.Matrix4();
function stepPuffs(dt) {
  puffs.forEach((p, i) => {
    let s = 0;
    if (p.life > 0) {
      p.life -= dt; const t = Math.min(.999, Math.max(0, 1 - p.life / p.max)), ramp = RAMP[p.kind], u = t * ramp.length, drag = 1 - 2.2 * dt;
      p.vx *= drag; p.vy *= drag; p.vz *= drag; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      s = p.r * (t < .2 ? .4 + t * 3 : 1.25 * (1 - t) + .001); s = Math.max(0, s);
      const a = ramp[u | 0], b = ramp[Math.min(ramp.length - 1, (u | 0) + 1)]; pm.setColorAt(i, tc.copy(a).lerp(b, u % 1));
    }
    mt.makeScale(s, s, s).setPosition((p.x || 0) - OX, p.y || 0, (p.z || 0) - OZ); pm.setMatrixAt(i, mt);
  });
  pm.instanceMatrix.needsUpdate = pm.instanceColor.needsUpdate = true;
}

// ---------- Throwing ----------
let shots = [], charges = [], pulls = [], later = [];
const mat = c => new THREE.MeshLambertMaterial({ color: c });
function model(id) {
  const g = new THREE.Group(), add = (geo, c, x = 0, y = 0, z = 0) => { const m = new THREE.Mesh(geo, mat(c)); m.position.set(x, y, z); m.castShadow = true; g.add(m); return m; };
  const ball = r => new THREE.SphereGeometry(r, 16, 12), cyl = (r, h, q = r) => new THREE.CylinderGeometry(q, r, h, 12);
  if (id === "cherry") { add(ball(.8), 0xd2322d); add(cyl(.12, 1), 0x3f8f45, 0, 1, 0); }
  else if (id === "dyna") { for (const x of [-.6, 0, .6]) add(cyl(.32, 2.2), 0xd2322d, x); add(new THREE.BoxGeometry(2, .4, .8), 0x22222a); add(cyl(.07, .8), 0xffc72e, 0, 1.4, 0); }
  else if (id === "rocket") { add(cyl(.55, 2.6), 0xf7f3e8); add(cyl(.55, 1.2, 0), 0xd2322d, 0, 1.9, 0); add(new THREE.BoxGeometry(2.2, .9, .15), 0xd2322d, 0, -1, 0); add(new THREE.BoxGeometry(.15, .9, 2.2), 0xd2322d, 0, -1, 0); }
  else if (id === "sticky") { add(new THREE.BoxGeometry(1.5, 1.5, 1.5), 0x343c44); g.led = add(ball(.42), 0xff3b30, 0, .85, 0); }
  else if (id === "cluster" || id === "kernel") { const r = id === "kernel" ? .5 : .75; add(ball(r), 0xffe9a8); for (let i = 0; i < 5; i++) add(ball(r * .7), 0xfff6d8, Math.cos(i * 1.26) * r, (i % 2 - .5) * r, Math.sin(i * 1.26) * r); }
  else if (id === "vortex") { add(ball(.8), 0x176a66); const t = add(new THREE.TorusGeometry(1.3, .16, 8, 24), 0x8ff5e6); t.rotation.x = 1.2; }
  else { add(ball(2), 0xf58025); for (const y of [-.9, 0, .9]) { const t = add(new THREE.TorusGeometry(Math.sqrt(4 - y * y), .2, 8, 28), 0x22222a, 0, y, 0); t.rotation.x = Math.PI / 2; } for (const x of [-1.1, 1.1]) add(cyl(.6, 1.1, 0), 0xf58025, x, 1.9, 0); }
  return g;
}
function fire(a, hit) {
  a.r *= K; a.push *= KV(); const m = model(a.id); m.scale.setScalar(K); scene.add(m);
  const from = cam.position.clone().sub(look).normalize().multiplyScalar(48 * K).add(new THREE.Vector3(hit.x - OX, hit.y, hit.z - OZ)); from.y = a.id === "rocket" ? from.y : Math.max(from.y - 8, 6);
  const T = a.id === "rocket" ? .38 : a.sticky ? .3 : .55;
  shots.push({ a, m, hit, t: 0, T, x0: from.x + OX, y0: from.y, z0: from.z + OZ, arc: (a.id === "rocket" ? 0 : a.sticky ? 3 : 9) * K }); idle = 0;
  whoosh(a.id === "rocket");
}
function pose(o, x, y, z) { o.m.position.set(x - OX, y, z - OZ); }
function popCharge(c) { scene.remove(c.m); charges = charges.filter(q => q !== c); $("det").hidden = !charges.length; blast(c.x, c.y, c.z, c.a.r, c.a.push); }
function land(s) {
  const { a, hit } = s, { x, y, z, d } = hit;
  if (a.id === "rocket") { scene.remove(s.m); for (let i = 0; i < 4; i++) later.push({ t: i * .07, f: () => blast(x + d.x * i * 3.6 * K, Math.max(.8, y + d.y * i * 2 * K), z + d.z * i * 3.6 * K, a.r, a.push, i % 2) }); return; }
  if (a.sticky) { charges.push({ a, m: s.m, x, y, z }); $("det").hidden = false; $("det").textContent = `Detonate ${charges.length}`; click(); return; }
  s.fuse = a.fuse; pose(s, x, y, z);
}
function goOff(s) {
  const { a, hit: { x, y, z } } = s; scene.remove(s.m);
  if (a.id === "cluster") {
    blast(x, y, z, 2.6 * K, 16 * KV());
    for (let i = 0; i < 9; i++) { const an = i / 9 * 6.283 + rnd(.4), sp = rnd(13, 5) * K, m = model("kernel"); m.scale.setScalar(K); scene.add(m); shots.push({ a, m, kernel: true, x, y: y + 2, z, vx: Math.cos(an) * sp, vy: rnd(19, 12) * KV(), vz: Math.sin(an) * sp, t: 0 }); }
  } else if (a.id === "vortex") { pulls.push({ x, y: y + 2 * K, z, t: 1.5, a }); suck(); }
  else blast(x, y, z, a.r, a.push);
}
function stepShots(dt) {
  for (const s of [...shots]) {
    s.t += dt; let gone = false;
    if (s.kernel) {
      s.vy -= 38 * KV() * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; pose(s, s.x, s.y, s.z); s.m.rotation.x += 9 * dt;
      const inb = inside(s.x, s.z);
      if (s.t > .2 && inb && (s.y < .7 || s.y < GY && occ[at(s.x | 0, Math.max(0, s.y | 0), s.z | 0)])) { scene.remove(s.m); blast(s.x, Math.max(.7, s.y), s.z, s.a.r, s.a.push); gone = true; }
      else if (s.y < -30) { scene.remove(s.m); gone = true; }
    } else if (s.fuse !== undefined) {
      s.fuse -= dt; const k = 1 + Math.max(0, .35 - s.fuse) * 1.2 * (1 + Math.sin(s.t * 50) * .3); s.m.scale.setScalar(k * K);
      if (Math.random() < dt * 30) puff(s.hit.x, s.hit.y + 1.6 * K, s.hit.z, .35 * K, .25, 0, rnd(3, -3), rnd(5), rnd(3, -3));
      if (s.fuse <= 0) { goOff(s); gone = true; }
    } else {
      const u = Math.min(1, s.t / s.T), h = s.hit, x = s.x0 + (h.x - s.x0) * u, y = s.y0 + (h.y - s.y0) * u + Math.sin(u * Math.PI) * s.arc, z = s.z0 + (h.z - s.z0) * u;
      if (s.a.id === "rocket") { s.m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(h.x - s.x0, h.y - s.y0, h.z - s.z0).normalize()); puff(x, y, z, .7 * K, .4, 0, 0, 0, 0); }
      else s.m.rotation.set(u * 6.283, u * 6.283, 0);
      pose(s, x, y, z); if (u === 1) { land(s); gone = s.fuse === undefined; }
    }
    if (gone) shots = shots.filter(q => q !== s);
  }
  for (const c of charges) c.m.led.material.color.setHex(time % .6 < .3 ? 0xff3b30 : 0x5a1512);
  for (const p of [...pulls]) {
    p.t -= dt; const r = p.a.r * 1.15; idle = 0; lean = [p.x, p.z];
    for (let v = 0; v < N; v++) {
      const dx = p.x - X[v], dy = p.y - Y[v], dz = p.z - Z[v], d = Math.hypot(dx, dy, dz) || .1;
      if (!st[v]) { if (d < r * (1.05 - p.t / 1.9) + .8 * K && Math.random() < dt * 9) release(v, -dz / d * 5 * K, 5 * K, dx / d * 5 * K); }
      else if (d < r * 1.7) {
        if (st[v] === 2) wake(v, 0, 4, 0);
        if (st[v] === 1) { const f = 95 * KV() * dt / Math.max(1, d / K * .3); VX[v] = VX[v] * .94 + dx / d * f - dz / d * f * .7; VY[v] = VY[v] * .94 + dy / d * f + 38 * KV() * dt; VZ[v] = VZ[v] * .94 + dz / d * f + dx / d * f * .7; AGE[v] = .5; }
      }
    }
    const an = rnd(6.3); puff(p.x + Math.cos(an) * r, p.y + rnd(3, -2), p.z + Math.sin(an) * r, .8 * K, .5, 3, -Math.cos(an) * r * 3 - Math.sin(an) * 9, 0, -Math.sin(an) * r * 3 + Math.cos(an) * 9);
    puff(p.x, p.y, p.z, (1.8 + rnd(.8)) * K, .15, 3, 0, 0, 0);
    if (p.t <= 0) { pulls = pulls.filter(q => q !== p); blast(p.x, p.y, p.z, p.a.r * .85, p.a.push * 1.2); }
  }
  for (const l of [...later]) if ((l.t -= dt) <= 0) { later = later.filter(q => q !== l); l.f(); }
}

// ---------- Aim: walk the grid along the view ray ----------
const ray = new THREE.Raycaster(), v2 = new THREE.Vector2();
function pick(sx, sy) {
  ray.setFromCamera(v2.set(sx / innerWidth * 2 - 1, 1 - sy / innerHeight * 2), cam);
  const o = ray.ray.origin, d = ray.ray.direction; let lx = 0, ly = 0, lz = 0;
  for (let t = 0; t < 1500; t += .2) {
    const x = o.x + OX + d.x * t, y = o.y + d.y * t, z = o.z + OZ + d.z * t;
    if (y < 0) return inside(x, z) ? { x, y: .8, z, d } : null;
    if (y < GY && inside(x, z) && occ[at(x | 0, y | 0, z | 0)]) return { x: lx || x, y: Math.max(.6, ly || y), z: lz || z, d };
    lx = x; ly = y; lz = z;
  }
  return null;
}
let arm = ARMS[1];
function shoot(sx, sy) {
  if (!playing || ended) return;
  const h = pick(sx, sy); if (!h) return;
  if (!free && arm.cost > budget) { tip("Not enough budget for that one."); return; }
  if (!free) budget -= arm.cost;
  labs.forEach(l => l.until = Math.min(l.until, time)); fire({ ...arm }, h); hud();
  if (!free && arm.cost > budget) { const b = ARMS.filter(a => a.cost <= budget).pop(); if (b) choose(b); }
}

// ---------- Camera and input ----------
const look = new THREE.Vector3(0, 5, 0); let th = .45, ph = 1.02, zoom = 1, shake = 0, spin = true;
function camera(dt) {
  if (spin && !calm) th += dt * .12;
  const asp = innerWidth / innerHeight, half = Math.tan(cam.fov * Math.PI / 360), base = Math.max(GX, GZ * .8) * .54 / (half * Math.min(asp, .82)), r = (base + 8 * K) * zoom;
  look.y = playing ? 4 * K : asp < 1 ? 2 * K : -4 * K;
  cam.position.set(look.x + Math.sin(th) * Math.sin(ph) * r, look.y + Math.cos(ph) * r, look.z + Math.cos(th) * Math.sin(ph) * r); cam.lookAt(look);
  if (!calm) { cam.position.x += rnd(shake, -shake); cam.position.y += rnd(shake, -shake); } shake *= Math.exp(-5 * dt);
}
const cv = $("c"), ptr = new Map(); let moved = 0, pinch = 0, mid = null;
cv.addEventListener("pointerdown", e => { cv.setPointerCapture(e.pointerId); ptr.set(e.pointerId, [e.clientX, e.clientY]); if (ptr.size === 1) moved = 0; else { moved = 99; pinch = 0; mid = null; } audio(); });
cv.addEventListener("pointermove", e => {
  const p = ptr.get(e.pointerId); if (!p) return; const dx = e.clientX - p[0], dy = e.clientY - p[1];
  if (ptr.size === 1) { const was = moved; moved += Math.hypot(dx, dy); if (moved > 10) { if (was <= 10) spin = false; th -= dx * .007; ph = Math.min(1.45, Math.max(.25, ph - dy * .006)); } }
  p[0] = e.clientX; p[1] = e.clientY;
  if (ptr.size === 2) {
    const [a, b] = [...ptr.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), m = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    if (pinch) zoom = Math.min(1.5, Math.max(.12, zoom * pinch / d));
    if (mid) pan(m[0] - mid[0], m[1] - mid[1]); pinch = d; mid = m;
  }
});
function pan(dx, dy) { const k = .1 * zoom * GX / 52; look.x = Math.max(-OX, Math.min(OX, look.x - (Math.cos(th) * dx + Math.sin(th) * dy) * k)); look.z = Math.max(-OZ, Math.min(OZ, look.z - (-Math.sin(th) * dx + Math.cos(th) * dy) * k)); }
const up = e => { if (ptr.delete(e.pointerId) && e.type === "pointerup" && moved <= 10 && !ptr.size) shoot(e.clientX, e.clientY); pinch = 0; mid = null; };
cv.addEventListener("pointerup", up); cv.addEventListener("pointercancel", up);
addEventListener("wheel", e => { if (playing) zoom = Math.min(1.5, Math.max(.12, zoom * (1 + e.deltaY * .001))); }, { passive: true });
addEventListener("keydown", e => {
  if (!playing || e.metaKey || e.ctrlKey) return; const n = +e.key;
  if (n >= 1 && n <= ARMS.length) choose(ARMS[n - 1]);
  else if (e.key === "ArrowLeft") th -= .12; else if (e.key === "ArrowRight") th += .12;
  else if (e.key === "ArrowUp") ph = Math.max(.25, ph - .08); else if (e.key === "ArrowDown") ph = Math.min(1.45, ph + .08);
  else if (e.key === "r") load(D); else if (e.key === "d") detonate(); else if (e.key === "Escape") menu();
});

// ---------- Sound ----------
let ac, out, noise, sound = store.get("sound", true), lastRum = 0;
function audio() {
  if (ac) { if (ac.state !== "running") ac.resume().catch(() => {}); return; }
  try {
    ac = new (window.AudioContext || window.webkitAudioContext)(); out = ac.createGain(); out.gain.value = sound ? .8 : 0;
    const c = ac.createDynamicsCompressor(); out.connect(c).connect(ac.destination);
    noise = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const d = noise.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  } catch { ac = null; }
}
function hiss(f0, f1, len, vol, type = "lowpass", delay = 0) {
  if (!ac) return; const t = ac.currentTime + delay, s = ac.createBufferSource(), f = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noise; f.type = type;
  f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + len); g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len);
  s.connect(f).connect(g).connect(out); s.start(t, rnd(1)); s.stop(t + len);
}
function tone(f0, f1, len, vol, type = "sine") {
  if (!ac) return; const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + len);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.001, t + len); o.connect(g).connect(out); o.start(t); o.stop(t + len);
}
const boom = r => { hiss(2600, 60, .5 + r * .16, Math.min(1, .45 + r * .06)); tone(150 - r * 6, 28, .4 + r * .1, .9); hiss(900, 200, .6 + r * .08, .16, "bandpass", .15); };
const rumble = () => { if (time - lastRum > .35) { lastRum = time; hiss(500, 90, .9, .4); hiss(1800, 500, .4, .1, "bandpass"); } };
const whoosh = big => hiss(500, big ? 3200 : 1500, .35, big ? .35 : .15, "bandpass"), click = () => tone(900, 500, .07, .25, "square"), suck = () => { tone(60, 420, 1.5, .4, "sawtooth"); hiss(200, 3000, 1.5, .3, "bandpass"); };

// ---------- Interface ----------
let labs = [], time = 0, combo = 0, comboT = -9, toastT = 0, idle = 0, slow = 0;
const pct = () => Math.min(100, Math.floor(wrecked / total * 100 + .001)), starsFor = p => STARS.filter(s => p >= s).length;
function hud() { $("sName").textContent = D.name; $("sCash").textContent = free ? "Free play" : "$" + budget; $("sPct").textContent = pct() + "%"; $("fill").style.width = pct() + "%"; document.querySelectorAll("#arms button").forEach((b, i) => b.disabled = !free && ARMS[i].cost > budget); }
function tip(t) { $("tip").textContent = t; }
function toast(a, b) { $("toast").children[0].textContent = a; $("toast").children[1].textContent = b || ""; $("toast").classList.add("on"); toastT = time + 2.6; }
function choose(a) { arm = a; document.querySelectorAll("#arms button").forEach((b, i) => { const on = ARMS[i] === a; b.setAttribute("aria-pressed", on); if (on) { const p = $("arms"); p.scrollTo({ left: b.offsetLeft - p.clientWidth / 2 + 42, behavior: calm ? "auto" : "smooth" }); } }); tip(a.tip); }
function detonate() { charges.forEach((c, i) => { if (!c.lit) { c.lit = true; later.push({ t: i * .09, f: () => popCharge(c) }); } }); }
function drawMenu() {
  const best = store.get("best", {});
  $("list").innerHTML = TOWN.map((d, i) => `<button data-i="${i}"><span><strong>${d.name}</strong><small>${d.blurb}</small></span><span class="stars" role="img" aria-label="${starsFor(best[d.id] || 0)} of 3 stars">${starSvg(starsFor(best[d.id] || 0))}</span></button>`).join("") + `<label><input type="checkbox" id="free" ${free ? "checked" : ""}>Free play with unlimited explosives</label>`;
}
function menu() { playing = false; spin = true; zoom = 1; look.set(0, 5, 0); drawMenu(); $("menu").hidden = false; $("hud").hidden = $("dock").hidden = true; $("end").hidden = true; labs.forEach(l => l.until = 0); }
function start(d) {
  audio(); load(d); playing = true; spin = false; th = .45; ph = 1; zoom = innerWidth < innerHeight ? .72 : .85; look.set(0, 5, 0);
  const star = groups.find(g => g.name === "New York Camera"); if (star) { look.x = (star.x - OX) * .7; look.z = (star.z - OZ) * .5; zoom *= .8; }
  $("menu").hidden = true; $("hud").hidden = $("dock").hidden = false; choose(ARMS[1]); hud(); tip("Tap to throw. Drag to turn, pinch to zoom.");
  labs.forEach(l => l.until = time + 8);
}
function finish() {
  ended = true; const p = pct(), s = starsFor(p), best = store.get("best", {}), i = TOWN.indexOf(D); best[D.id] = Math.max(best[D.id] || 0, p); store.set("best", best);
  $("eT").textContent = ["Barely a scratch", "Nice dent", "Serious rubble", "Total demolition"][s]; $("eP").textContent = p + "%"; $("eS").innerHTML = starSvg(s);
  $("eM").textContent = s < 3 ? `Flatten ${STARS[s]}% of ${D.name} for ${s ? "another" : "a"} star.` : `${D.name} is now mostly parking.`;
  const n = TOWN[(i + 1) % TOWN.length]; $("eN").textContent = `Next: ${n.name}`; $("eN").onclick = () => start(n); $("end").hidden = false;
}
$("arms").innerHTML = ARMS.map((a, i) => `<button data-i="${i}" aria-pressed="false"><svg viewBox="0 0 42 44" aria-hidden="true">${a.svg}</svg>${a.name}<b>$${a.cost}</b></button>`).join("");
$("bar").insertAdjacentHTML("beforeend", STARS.map(s => `<i style="left:${s}%"></i>`).join(""));
$("arms").onclick = e => { const b = e.target.closest("button"); if (b) choose(ARMS[b.dataset.i]); };
$("list").onclick = e => { const b = e.target.closest("button"); if (b) start(TOWN[b.dataset.i]); };
$("list").onchange = e => { free = e.target.checked; store.set("free", free); };
$("bMenu").onclick = menu; $("bReset").onclick = $("eA").onclick = () => start(D); $("det").onclick = detonate;
function soundUi() { $("bSound").setAttribute("aria-pressed", sound); $("bSound").querySelector(".w").style.display = sound ? "" : "none"; $("bSound").querySelector(".x").style.display = sound ? "none" : ""; if (out) out.gain.value = sound ? .8 : 0; }
$("bSound").onclick = () => { sound = !sound; store.set("sound", sound); audio(); soundUi(); }; soundUi();

const p3 = new THREE.Vector3();
function drawLabels() {
  for (const l of labs) {
    const g = l.g, k = g.down / g.n * 100 | 0;
    if (k !== l.k) { if (l.k !== undefined && playing) l.until = time + 2; l.k = k; l.el.textContent = k ? `${g.name} ${k}%` : g.name; }
    p3.set(g.x - OX, g.top + 2 * K, g.z - OZ).project(cam);
    const on = playing && !ended && time < l.until && Math.abs(p3.x) < 1 && p3.y < 1 - 150 / innerHeight && p3.y > -1 + 330 / innerHeight; l.el.classList.toggle("on", on); if (!on) continue;
    const w = l.w ||= l.el.offsetWidth, x = Math.max(4, Math.min(innerWidth - w - 4, (p3.x + 1) / 2 * innerWidth - w / 2)); let y = (1 - p3.y) / 2 * innerHeight - 14;
    for (const o of labs) { if (o === l) break; if (o.el.classList.contains("on") && Math.abs(o.y - y) < 25 && x < o.x + o.w && o.x < x + w) y = o.y - 26; }
    l.x = x; l.y = y; l.el.style.transform = `translate(${x}px,${y}px)`;
  }
}

// ---------- Loop ----------
function resize() { renderer.setSize(innerWidth, innerHeight, false); cam.aspect = innerWidth / innerHeight; cam.updateProjectionMatrix(); labs.forEach(l => l.w = 0); }
addEventListener("resize", resize);
const H = 1 / 60;
function step() {
  time += H; stepShots(H); if (dirty && time > dirtyT) { support(); dirtyT = time + .1; }
  debris(H); stepSigns(H); stepPuffs(H); flash.intensity *= .86; idle += H;
  if (playing && !ended && !shots.length && !charges.length && !later.length && !pulls.length && act.length < 25 && idle > 1.2 && !free && (budget < CHEAPEST || pct() >= 99)) finish();
}
let last = 0, acc = 0, shown = -1;
function frame(t) {
  requestAnimationFrame(frame); const dt = Math.min(.05, (t - last) / 1000 || 0); last = t;
  if (slow > 0) slow -= dt; acc += dt * (slow > 0 ? .3 : 1);
  const busy = act.length > 0; while (acc >= H) { step(); acc -= H; }
  if (busy || act.length) mesh.instanceMatrix.needsUpdate = true;
  if (busy || act.length || shots.length || charges.length || fallen.length) renderer.shadowMap.needsUpdate = true;
  camera(dt); drawLabels(); if (pct() !== shown) { shown = pct(); hud(); }
  if (toastT && time > toastT) { toastT = 0; $("toast").classList.remove("on"); }
  renderer.render(scene, cam);
}
load(TOWN.find(d => d.id === "palmer")); resize(); drawMenu(); requestAnimationFrame(frame);
document.fonts?.load('700 20px "Barlow Semi Condensed"').then(() => document.fonts.ready).then(() => { if (!playing) load(D); }).catch(() => {});
// Test hook for headless runs.
window.__BT = { ARMS, TOWN, start, step, blast, fire, detonate, get s() { return { pct: pct(), budget, act: act.length, ended, N, groups: groups.filter(g => !g.prop).map(g => g.name + " " + Math.round(g.down / g.n * 100)) }; }, groups: () => groups, setBudget(b) { budget = b; }, choose, shoot, spot() { for (let i = 0; i < 9999; i++) { const v = Math.random() * N | 0; if (!st[v] && !groups[grp[v]].prop && Y[v] < 6 * K) return { x: X[v], y: Math.max(1, Y[v] * .6), z: Z[v], d: { x: -.4, y: -.2, z: -.9 } }; } }, view(t, p, z, x, y) { th = t; ph = p; zoom = z; look.x = x; look.z = y; }, cam, THREE };
}
