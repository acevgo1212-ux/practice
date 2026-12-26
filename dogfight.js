/* 3. 공중전 — 360도로 선회하며 몰려오는 적 전투기와 싸우기 */
(() => {
const A = Sky, { rnd, clamp, put, shape, blob } = A, cx = A.cx;
const W = 600, H = 600, TAU = Math.PI * 2;
const PLAYER = ['#ffffff', '#ff4d3d', '#ffd23f'];
const FOE = ['#3a4450', '#59636e', '#ff4d3d'], ACE = ['#7b3fe4', '#4b22a0', '#ffd23f'];
const wrap = a => { while (a > Math.PI) a -= TAU; while (a < -Math.PI) a += TAU; return a; };
const hash = (i, j) => { const s = Math.sin(i * 127.1 + j * 311.7) * 43758.5453; return s - Math.floor(s); };
function seeded(s) { s = s % 2147483646 + 1; return () => (s = s * 16807 % 2147483647) / 2147483647; }
const isles = new Map();
function island(i, j) {
  const k = i + ',' + j;
  if (isles.has(k)) return isles.get(k);
  let v = null;
  if (hash(i, j) < .4) {
    const r = seeded(Math.floor(hash(j, i) * 1e6)), rad = 40 + r() * 80, pts = [];
    for (let n = 0; n < 9; n++) { const a = n / 9 * TAU, rr = rad * (.7 + r() * .5); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * .8]); }
    v = { x: i * 500 + 100 + r() * 300, y: j * 500 + 100 + r() * 300, pts };
  }
  isles.set(k, v); return v;
}
let S;
function init() {
  S = { t: 0, p: { x: 0, y: 0, a: -Math.PI / 2, sp: 4.2, hp: 5, inv: 90, cd: 0, bank: 0 }, en: [], pb: [], eb: [], items: [], wave: 0, score: 0, kills: 0, cam: { x: 0, y: -60 }, gap: 60 };
}
function spawnWave() {
  S.wave++;
  const n = Math.min(10, 1 + S.wave);
  for (let i = 0; i < n; i++) {
    const a = rnd(0, TAU), d = rnd(480, 640), ace = S.wave >= 3 && Math.random() < Math.min(.5, (S.wave - 2) * .12);
    S.en.push({ x: S.p.x + Math.cos(a) * d, y: S.p.y + Math.sin(a) * d, a: a + Math.PI, sp: (ace ? 4.4 : 3.4) + S.wave * .05, turn: ace ? .05 : .032, hp: ace ? 5 : 3, cd: rnd(60, 120), ace, hit: 0, bank: 0 });
  }
  A.say(S.wave + '차 공중전!', 110); A.sfx.warn();
}
function hurt(n) {
  const p = S.p;
  if (p.inv > 0 || A.mode !== 'play') return;
  p.hp -= n; p.inv = 50; A.sfx.hurt(); if (!A.calm) A.shake = 8; A.ring(p.x, p.y, 26);
  if (p.hp <= 0) { A.boom(p.x, p.y, 50); A.end(S.score, S.wave + '차 공중전 · ' + S.kills + '대 격추'); }
}
function kill(e) {
  A.boom(e.x, e.y, 30); S.kills++;
  S.score += (e.ace ? 500 : 200) * (1 + (S.wave - 1) * .2);
  if (Math.random() < .15) S.items.push({ x: e.x, y: e.y, t: 0 });
}
function update() {
  S.t++;
  const p = S.p, K = A.K, live = A.mode === 'play';
  if (live) {
    let tr = 0;
    if (K.ArrowLeft || K.KeyA) tr--; if (K.ArrowRight || K.KeyD) tr++;
    if (A.ptr.down) { const wx = S.cam.x + A.ptr.x - W / 2, wy = S.cam.y + A.ptr.y - H / 2; tr = clamp(wrap(Math.atan2(wy - p.y, wx - p.x) - p.a) / .07, -1, 1); }
    p.a = wrap(p.a + tr * .07); p.bank += (tr - p.bank) * .15;
    let ts = 4.2; if (K.ArrowUp || K.KeyW) ts = 6.4; if (K.ArrowDown || K.KeyS) ts = 2.8;
    p.sp += (ts - p.sp) * .06;
    p.x += Math.cos(p.a) * p.sp; p.y += Math.sin(p.a) * p.sp;
    if (p.inv > 0) p.inv--;
    if (--p.cd <= 0) {
      p.cd = 7;
      for (const o of [-7, 7]) {
        const nx = Math.cos(p.a + Math.PI / 2) * o, ny = Math.sin(p.a + Math.PI / 2) * o, v = 12 + p.sp;
        S.pb.push({ x: p.x + nx + Math.cos(p.a) * 18, y: p.y + ny + Math.sin(p.a) * 18, vx: Math.cos(p.a) * v, vy: Math.sin(p.a) * v, l: 42 });
      }
      if (S.t % 14 === 0) A.sfx.shot();
    }
    if (!S.en.length && --S.gap <= 0) { spawnWave(); S.gap = 150; }
  }
  S.cam.x += (p.x + Math.cos(p.a) * 60 - S.cam.x) * .1;
  S.cam.y += (p.y + Math.sin(p.a) * 60 - S.cam.y) * .1;
  for (const e of S.en) {
    if (e.hit) e.hit--;
    const dx = p.x - e.x, dy = p.y - e.y, dist = Math.hypot(dx, dy);
    let want = live && dist > 70 ? Math.atan2(dy, dx) : e.a;
    for (const o of S.en) if (o !== e) {
      const ox = e.x - o.x, oy = e.y - o.y, od = Math.hypot(ox, oy);
      if (od < 55 && od > 0) want = Math.atan2(Math.sin(want) + oy / od * .9, Math.cos(want) + ox / od * .9);
    }
    const d = clamp(wrap(want - e.a), -e.turn, e.turn);
    e.a = wrap(e.a + d); e.bank += (d / e.turn - e.bank) * .15;
    e.x += Math.cos(e.a) * e.sp; e.y += Math.sin(e.a) * e.sp;
    if (live && --e.cd <= 0 && dist < 400 && Math.abs(wrap(Math.atan2(dy, dx) - e.a)) < .18) {
      S.eb.push({ x: e.x + Math.cos(e.a) * 16, y: e.y + Math.sin(e.a) * 16, vx: Math.cos(e.a) * 8, vy: Math.sin(e.a) * 8, l: 60 });
      e.cd = e.ace ? 35 : 55;
    }
    if (live && p.inv <= 0 && dist < 22) { e.hp -= 3; e.hit = 5; if (e.hp <= 0) kill(e); hurt(2); }
  }
  for (const s of S.pb) {
    s.x += s.vx; s.y += s.vy; s.l--;
    for (const e of S.en) if (e.hp > 0 && Math.hypot(e.x - s.x, e.y - s.y) < 18) { e.hp--; e.hit = 4; s.l = 0; A.spark(s.x, s.y); A.sfx.hit(); if (e.hp <= 0) kill(e); break; }
  }
  for (const s of S.eb) { s.x += s.vx; s.y += s.vy; s.l--; if (live && p.inv <= 0 && Math.hypot(s.x - p.x, s.y - p.y) < 12) { s.l = 0; hurt(1); } }
  S.pb = S.pb.filter(s => s.l > 0); S.eb = S.eb.filter(s => s.l > 0); S.en = S.en.filter(e => e.hp > 0);
  for (const it of S.items) { it.t++; if (live && Math.hypot(it.x - p.x, it.y - p.y) < 28) { it.dead = 1; p.hp = Math.min(5, p.hp + 2); A.sfx.item(); A.say('수리 +2', 60); } }
  S.items = S.items.filter(i => !i.dead && i.t < 720);
}
function draw() {
  const cxm = S.cam.x, cym = S.cam.y, x0 = cxm - W / 2, y0 = cym - H / 2;
  cx.fillStyle = '#10557f'; cx.fillRect(0, 0, W, H);
  cx.save(); cx.translate(-x0, -y0);
  cx.strokeStyle = 'rgba(255,255,255,.12)'; cx.lineWidth = 2; cx.beginPath();
  for (let i = Math.floor(x0 / 70) - 1; i <= (x0 + W) / 70 + 1; i++) for (let j = Math.floor(y0 / 70) - 1; j <= (y0 + H) / 70 + 1; j++) {
    const gx = i * 70 + hash(i, j) * 60, gy = j * 70 + hash(j, i) * 60; cx.moveTo(gx, gy); cx.lineTo(gx + 10, gy);
  }
  cx.stroke();
  for (let i = Math.floor(x0 / 500) - 1; i <= (x0 + W) / 500 + 1; i++) for (let j = Math.floor(y0 / 500) - 1; j <= (y0 + H) / 500 + 1; j++) {
    const v = island(i, j); if (!v) continue;
    cx.save(); cx.translate(v.x, v.y);
    cx.fillStyle = 'rgba(120,230,235,.35)'; blob(v.pts, 1.4);
    cx.fillStyle = '#f2d38a'; blob(v.pts, 1.1);
    cx.fillStyle = '#3f9b5a'; blob(v.pts, .88);
    cx.fillStyle = '#2e7a45'; blob(v.pts, .45); cx.restore();
  }
  if (A.mode === 'title') { cx.restore(); return; }
  const p = S.p, alive = p.hp > 0;
  for (const e of S.en) put(e.x + 16, e.y + 24, e.a + Math.PI / 2, .8 * (1 - Math.abs(e.bank) * .3), .8, shape.jet, A.SHADOW, .25);
  if (alive) put(p.x + 16, p.y + 24, p.a + Math.PI / 2, .8 * (1 - Math.abs(p.bank) * .3), .8, shape.jet, A.SHADOW, .25);
  for (const it of S.items) {
    if (it.t > 600 && it.t % 20 < 10) continue;
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(it.x, it.y, 14, 0, 7); cx.fill();
    cx.fillStyle = '#8dff8a'; cx.beginPath(); cx.arc(it.x, it.y, 11.5, 0, 7); cx.fill();
    cx.fillStyle = '#0a2540'; cx.fillRect(it.x - 6, it.y - 2, 12, 4); cx.fillRect(it.x - 2, it.y - 6, 4, 12);
  }
  for (const e of S.en) put(e.x, e.y, e.a + Math.PI / 2, 1 - Math.abs(e.bank) * .3, 1, shape.jet, e.hit ? A.WHITE : e.ace ? ACE : FOE);
  if (alive && (p.inv <= 0 || Math.floor(p.inv / 5) % 2 === 0)) put(p.x, p.y, p.a + Math.PI / 2, 1 - Math.abs(p.bank) * .3, 1, shape.jet, PLAYER);
  cx.lineWidth = 3; cx.lineCap = 'round';
  cx.strokeStyle = '#fff3b0'; cx.beginPath(); for (const s of S.pb) { cx.moveTo(s.x, s.y); cx.lineTo(s.x - s.vx * .7, s.y - s.vy * .7); } cx.stroke();
  for (const s of S.eb) { cx.fillStyle = '#ff4d3d'; cx.beginPath(); cx.arc(s.x, s.y, 5, 0, 7); cx.fill(); cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(s.x, s.y, 2.5, 0, 7); cx.fill(); }
  A.drawFx();
  cx.restore();
}
function hud() {
  const p = S.p;
  A.text(A.num(S.score), 14, 12, 26, '#fff');
  A.text(S.wave + '차 · 격추 ' + S.kills, W - 14, 14, 18, '#ffd23f', 'right');
  A.small('기체', 14, 46);
  for (let i = 0; i < 5; i++) { cx.fillStyle = i < p.hp ? '#8dff8a' : 'rgba(0,0,0,.35)'; cx.fillRect(48 + i * 22, 48, 18, 10); }
  for (const e of S.en) {
    const sx = e.x - S.cam.x, sy = e.y - S.cam.y;
    if (Math.abs(sx) < W / 2 - 10 && Math.abs(sy) < H / 2 - 10) continue;
    const a = Math.atan2(sy, sx), r = Math.min((W / 2 - 22) / Math.abs(Math.cos(a) || 1e-6), (H / 2 - 22) / Math.abs(Math.sin(a) || 1e-6));
    cx.save(); cx.translate(W / 2 + Math.cos(a) * r, H / 2 + Math.sin(a) * r); cx.rotate(a);
    cx.fillStyle = e.ace ? '#c9a2ff' : '#ff4d3d'; cx.beginPath(); cx.moveTo(10, 0); cx.lineTo(-6, -7); cx.lineTo(-6, 7); cx.closePath(); cx.fill(); cx.restore();
  }
  if (!S.en.length && A.mode === 'play' && S.wave) A.small('다음 편대 접근 중…', W / 2, H - 30, '#fff', 'center');
}
A.register({
  id: 'dogfight', name: '공중전', tag: '360도 선회전', w: W, h: H,
  intro: '바다 위 어디로든 날 수 있습니다. 적 전투기 뒤를 잡고 격추하세요. 화면 가장자리 화살표가 적의 방향입니다.',
  desc: '총은 자동으로 나가고, 기체는 늘 앞으로 날아갑니다. 보라색 적은 빠르고 단단한 에이스입니다. 초록 십자는 기체를 2칸 수리합니다.',
  controls: [['선회', '← → · A D, 또는 가고 싶은 곳을 누르고 있기'], ['가속 · 감속', '↑ ↓ · W S'], ['사격', '자동 연사'], ['수리', '초록 십자 줍기']],
  init, update, draw, hud,
  idle() { S.cam.x += 1.2; S.cam.y -= .6; }
});
})();
