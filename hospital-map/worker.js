/* Quickest routes on a 100 m grid of Sindh. Same rule as src/access/cost.py in the how-far-is-help repo:
   a step costs its length times the mean minutes-per-metre of the two cells, with 8 neighbours. */
'use strict';
let M, cls, fric, width, time, from, isHospital, farPeople, touched = [];
let keys = new Float32Array(1 << 16), cells = new Int32Array(1 << 16), n = 0;
const f32 = Math.fround, STEPS = [[-1, -1], [-1, 0], [-1, 1], [0, -1], [0, 1], [1, -1], [1, 0], [1, 1]];

async function bytes(name) {
  const r = await fetch('data/' + name + '.bin');
  if (!r.ok) throw new Error(name);
  return new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
}
function push(key, cell) {
  if (n === keys.length) {
    const k = new Float32Array(n * 2), c = new Int32Array(n * 2); k.set(keys); c.set(cells); keys = k; cells = c;
  }
  let i = n++;
  while (i > 0) { const p = (i - 1) >> 1; if (keys[p] <= key) break; keys[i] = keys[p]; cells[i] = cells[p]; i = p; }
  keys[i] = key; cells[i] = cell;
}
function pop() {
  const top = cells[0]; n--;
  const key = keys[n], cell = cells[n]; let i = 0;
  for (;;) {
    let c = 2 * i + 1; if (c >= n) break;
    if (c + 1 < n && keys[c + 1] < keys[c]) c++;
    if (keys[c] >= key) break;
    keys[i] = keys[c]; cells[i] = cells[c]; i = c;
  }
  keys[i] = key; cells[i] = cell;
  return top;
}
/* Search outwards from start. Stops at the first hospital, or after `limit` minutes. */
function search(start, limit, stopAtHospital) {
  for (const c of touched) time[c] = Infinity;
  touched = [start]; n = 0; time[start] = 0; from[start] = 8; push(0, start);
  const { rows, cols, height } = M;
  while (n) {
    const t = keys[0], cell = pop();
    if (t > time[cell]) continue;
    if (stopAtHospital && isHospital[cell]) return cell;
    const r = (cell / cols) | 0, c = cell - r * cols, here = fric[cls[cell]];
    for (let s = 0; s < 8; s++) {
      const dr = STEPS[s][0], dc = STEPS[s][1], rr = r + dr, cc = c + dc;
      if (rr < 0 || rr >= rows || cc < 0 || cc >= cols) continue;
      const o = rr * cols + cc, k = cls[o]; if (!k) continue;
      const w = 0.5 * (width[r] + width[rr]), step = Math.sqrt((dr * height) ** 2 + (dc * w) ** 2);
      const next = f32(t + step * 0.5 * f32(here + fric[k]));
      if (next <= limit && next < time[o]) {
        if (time[o] === Infinity) touched.push(o);
        time[o] = next; from[o] = s; push(next, o);
      }
    }
  }
  return -1;
}
/* A click on a river or a lake moves to the nearest dry cell, if there is one close by. */
function dry(cell) {
  if (cls[cell]) return cell;
  const r = (cell / M.cols) | 0, c = cell % M.cols;
  for (let d = 1; d <= 8; d++) for (let i = -d; i <= d; i++) for (const [a, b] of [[-d, i], [d, i], [i, -d], [i, d]]) {
    const rr = r + a, cc = c + b;
    if (rr >= 0 && rr < M.rows && cc >= 0 && cc < M.cols && cls[rr * M.cols + cc]) return rr * M.cols + cc;
  }
  return -1;
}
/* Everywhere reached, shrunk to 400 m squares: minutes + 1 in each, 0 where it can't be reached in time. */
function area() {
  const S = 4, { cols } = M; let x0 = 1e9, y0 = 1e9, x1 = 0, y1 = 0;
  for (const c of touched) { const y = (c / cols) | 0, x = c - y * cols; if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  x0 = (x0 / S) | 0; y0 = (y0 / S) | 0; const w = ((x1 / S) | 0) - x0 + 1, h = ((y1 / S) | 0) - y0 + 1, mins = new Uint8Array(w * h);
  for (const c of touched) { const y = (c / cols) | 0, x = c - y * cols, i = (((y / S) | 0) - y0) * w + ((x / S) | 0) - x0, t = Math.min(60, time[c]) + 1; if (!mins[i] || t < mins[i]) mins[i] = t; }
  return { x: x0 * S, y: y0 * S, w, h, size: S, mins };
}
async function load() {
  M = await (await fetch('data/meta.json')).json();
  const [c, g, p] = await Promise.all(['classes', 'gap', 'people'].map(bytes));
  cls = new Uint8Array(c); const gap = new Uint32Array(g); farPeople = new Float32Array(p);
  const far = new Int32Array(gap.length); let at = 0; gap.forEach((v, i) => { at += v; far[i] = at; });
  fric = Float32Array.from(M.speeds, v => v ? 60 / (1000 * v) : Infinity);
  width = Float64Array.from({ length: M.rows }, (_, r) => 111320 * M.res * Math.cos((M.north - (r + 0.5) * M.res) * Math.PI / 180));
  time = new Float32Array(cls.length).fill(Infinity); from = new Uint8Array(cls.length); isHospital = new Uint8Array(cls.length);
  for (const h of M.hospitals) isHospital[h[0]] = 1;
  M.far = far;
  postMessage({ type: 'ready', far, people: farPeople });
}
onmessage = e => {
  const { type, id, cell } = e.data;
  if (type === 'score') {
    const got = new Set();
    for (const c of e.data.cells) { const s = dry(c); if (s < 0) continue; search(s, 60, false); M.far.forEach((f, i) => { if (time[f] <= 60) got.add(i); }); }
    let total = 0; got.forEach(i => { total += farPeople[i]; });
    return postMessage({ type, total });
  }
  const start = dry(cell);
  if (start < 0) return postMessage({ type, id, water: true });
  if (type === 'nearest') {
    const end = search(start, Infinity, true);
    if (end < 0) return postMessage({ type, id, start, none: true });
    const path = []; let at = end, road = 0, foot = 0;
    while (at !== start) {
      path.push(at); const s = STEPS[from[at]], back = at - s[0] * M.cols - s[1];
      if (cls[at] > 1 && cls[back] > 1) road += time[at] - time[back]; else foot += time[at] - time[back];
      at = back;
    }
    path.push(start);
    postMessage({ type, id, start, end, minutes: time[end], road, foot, path: Int32Array.from(path) });
  } else {
    search(start, 60, false);
    const hit = [], mins = []; M.far.forEach((c, i) => { if (time[c] <= 60) { hit.push(i); mins.push(time[c]); } });
    postMessage({ type, id, start, hit, mins, area: area() });
  }
};
load().catch(() => postMessage({ type: 'failed' }));
