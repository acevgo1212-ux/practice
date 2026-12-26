/* 1. 요격 작전 — 세로 슈팅 */
(() => {
const A = Sky, { rnd, put, shape, blob } = A, cx = A.cx;
const W = 480, H = 720;
const T = { scout: { hp: 1, r: 15, score: 100 }, gun: { hp: 4, r: 20, score: 300 }, bomber: { hp: 14, r: 32, score: 800 } };
const SHAPE = { scout: [shape.scout, ['#7b3fe4', '#e9d8ff']], gun: [shape.gunship, ['#5d6b2f', '#ffd23f', '#ff4d3d']], bomber: [shape.bomberTop, ['#6c7a89', '#bfe9ff', '#ff4d3d']] };
const ITEM = { P: '#ffd23f', S: '#6fe3ff', B: '#ff9a5c', H: '#8dff8a' };
const PLAYER = ['#ffffff', '#ff4d3d', '#ffd23f'];

/* 배경 */
function mkIsland(y) { const n = 9, r = rnd(28, 70), pts = []; for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2, rr = r * rnd(.7, 1.2); pts.push([Math.cos(a) * rr, Math.sin(a) * rr * .8]); } return { x: rnd(0, W), y, pts, r }; }
function mkCloud(y) { const p = [], n = 4 + Math.floor(rnd(0, 4)); for (let i = 0; i < n; i++) p.push([rnd(-40, 40), rnd(-14, 14), rnd(16, 32)]); return { x: rnd(-20, W + 20), y, p }; }
const isl = [0, 1, 2, 3].map(i => mkIsland(i * 230 - 120));
const clouds = [0, 1, 2].map(i => mkCloud(i * 280 - 100));
const glints = Array.from({ length: 46 }, () => ({ x: rnd(0, W), y: rnd(0, H), l: rnd(6, 16) }));
function scrollBg(sp) {
  for (const g of glints) { g.y += sp; if (g.y > H) { g.y -= H + 10; g.x = rnd(0, W); } }
  for (let i = 0; i < isl.length; i++) { isl[i].y += sp; if (isl[i].y > H + isl[i].r * 1.6) isl[i] = mkIsland(-isl[i].r * 1.6 - rnd(0, 120)); }
  for (let i = 0; i < clouds.length; i++) { clouds[i].y += sp * 2.6; if (clouds[i].y > H + 80) clouds[i] = mkCloud(-80 - rnd(0, 200)); }
}
function drawSea() {
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#0a3a63'); g.addColorStop(1, '#137099');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  cx.strokeStyle = 'rgba(255,255,255,.13)'; cx.lineWidth = 2; cx.beginPath();
  for (const s of glints) { cx.moveTo(s.x, s.y); cx.lineTo(s.x + s.l, s.y); } cx.stroke();
  for (const i of isl) {
    cx.save(); cx.translate(i.x, i.y);
    cx.fillStyle = 'rgba(120,230,235,.35)'; blob(i.pts, 1.4);
    cx.fillStyle = '#f2d38a'; blob(i.pts, 1.1);
    cx.fillStyle = '#3f9b5a'; blob(i.pts, .88);
    cx.fillStyle = '#2e7a45'; blob(i.pts, .45); cx.restore();
  }
}
function drawClouds() { cx.fillStyle = 'rgba(255,255,255,.32)'; for (const c of clouds) { cx.beginPath(); for (const [dx, dy, r] of c.p) { cx.moveTo(c.x + dx + r, c.y + dy); cx.arc(c.x + dx, c.y + dy, r, 0, 7); } cx.fill(); } }

/* 상태 */
let S, drag = null;
function init() {
  S = { t: 0, score: 0, lives: 3, bombs: 2, level: 1, lt: 0, boss: null, spawn: 60,
    p: { x: W / 2, y: H - 110, tx: W / 2, ty: H - 110, inv: 120, pw: 1, shield: 0, cd: 0, bank: 0 }, pb: [], eb: [], en: [], items: [] };
  drag = null;
}
function mk(k, x, y, o) { const d = T[k]; return Object.assign({ k, x, y, x0: x, hp: Math.ceil(d.hp * (1 + (S.level - 1) * .35)), r: d.r, t: 0, hit: 0, cd: rnd(40, 100) }, o); }
function spawnWave() {
  const L = S.level, r = Math.random();
  if (r < .45) { const x0 = rnd(70, W - 70), n = 4 + Math.min(3, L), amp = rnd(40, 90); for (let i = 0; i < n; i++) S.en.push(mk('scout', x0, -30 - i * 34, { amp, ph: i * .45 })); S.spawn = 75; }
  else if (r < .82) { const n = 1 + (L > 1 ? 1 : 0) + (Math.random() < .4 ? 1 : 0); for (let i = 0; i < n; i++) S.en.push(mk('gun', rnd(50, W - 50), -40 - i * 60, { stop: rnd(100, 280) })); S.spawn = 110; }
  else { S.en.push(mk('bomber', rnd(80, W - 80), -60)); S.spawn = 150; }
  S.spawn = Math.max(35, S.spawn - L * 8);
}
function shoot(x, y, a, s, big) { S.eb.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, r: big ? 7 : 4.5 }); }
function aim(e, s, n = 1, sp = .22) { const a = Math.atan2(S.p.y - e.y, S.p.x - e.x); for (let i = 0; i < n; i++) shoot(e.x, e.y + 10, a + (i - (n - 1) / 2) * sp, s); }
function fan(x, y, n, a0, sp, s, big) { for (let i = 0; i < n; i++) shoot(x, y, a0 - sp / 2 + sp * i / (n - 1), s, big); }
function item(x, y, k) { S.items.push({ x, y, k, t: 0 }); }
function kill(e) {
  A.boom(e.x, e.y, e.r); S.score += T[e.k].score * S.level;
  const r = Math.random();
  if (e.k === 'bomber') item(e.x, e.y, r < .6 ? 'P' : 'S');
  else if (e.k === 'gun' && r < .18) item(e.x, e.y, 'P');
  else if (r < .035) item(e.x, e.y, r < .015 ? 'H' : 'B');
}
function hurt() {
  const p = S.p; if (p.inv > 0 || A.mode !== 'play') return;
  if (p.shield) { p.shield = 0; p.inv = 60; A.sfx.hit(); A.ring(p.x, p.y, 30); return; }
  A.boom(p.x, p.y, 40); A.sfx.hurt(); S.lives--; p.pw = Math.max(1, p.pw - 1); p.inv = 150; S.eb = [];
  if (S.lives <= 0) A.end(S.score, S.level + '단계까지 도달');
}
function useBomb() {
  if (A.mode !== 'play' || S.bombs <= 0) return;
  S.bombs--; A.flash = 1; S.eb = []; A.sfx.bomb(); if (!A.calm) A.shake = 14;
  for (const e of S.en) { e.hp -= 20; e.hit = 6; if (e.hp <= 0) kill(e); }
  if (S.boss) { S.boss.hp -= S.boss.max * .08; S.boss.hit = 8; }
}
function spawnBoss() { const hp = 260 + S.level * 140; S.boss = { x: W / 2, y: -140, hp, max: hp, t: 0, hit: 0 }; A.say('경고! 거대 요새 접근', 160); A.sfx.warn(); }

function update() {
  S.t++; S.lt++;
  scrollBg(.9);
  const p = S.p, K = A.K, live = A.mode === 'play';
  if (live) {
    let dx = 0, dy = 0;
    if (K.ArrowLeft || K.KeyA) dx--; if (K.ArrowRight || K.KeyD) dx++; if (K.ArrowUp || K.KeyW) dy--; if (K.ArrowDown || K.KeyS) dy++;
    const ox = p.x;
    if (dx || dy) { const m = Math.hypot(dx, dy); p.x += dx / m * 5.6; p.y += dy / m * 5.6; p.tx = p.x; p.ty = p.y; }
    else { p.x += (p.tx - p.x) * .45; p.y += (p.ty - p.y) * .45; }
    p.x = Math.max(22, Math.min(W - 22, p.x)); p.y = Math.max(40, Math.min(H - 30, p.y));
    p.bank += (Math.max(-1, Math.min(1, (p.x - ox) / 5)) - p.bank) * .2;
    if (p.inv > 0) p.inv--;
    if (--p.cd <= 0) {
      p.cd = 6;
      const B = (x, a) => S.pb.push({ x: p.x + x, y: p.y - 20, vx: Math.sin(a) * 13, vy: -Math.cos(a) * 13 });
      if (p.pw === 1) B(0, 0);
      else if (p.pw === 2) { B(-6, 0); B(6, 0); }
      else if (p.pw === 3) { B(0, 0); B(-9, -.12); B(9, .12); }
      else { B(-5, 0); B(5, 0); B(-12, -.14); B(12, .14); B(-17, -.3); B(17, .3); }
      if (S.t % 12 === 0) A.sfx.shot();
    }
    if (!S.boss) { if (S.lt > 40 * 60) spawnBoss(); else if (--S.spawn <= 0) spawnWave(); }
  }
  const L = S.level;
  for (const e of S.en) {
    e.t++; if (e.hit) e.hit--;
    if (e.k === 'scout') { e.y += 2.5 + L * .2; e.x = e.x0 + Math.sin(e.t * .045 + e.ph) * e.amp; if (live && L >= 2 && --e.cd <= 0 && e.y > 0) { aim(e, 3); e.cd = 170; } }
    else if (e.k === 'gun') { if (e.t < 420) { e.y += (e.stop - e.y) * .03; e.x += Math.sin(e.t * .02) * 1.1; } else e.y += 2.6; if (live && --e.cd <= 0 && e.y > 20) { aim(e, 3.3, L > 2 ? 3 : 1); e.cd = Math.max(45, 90 - L * 8); } }
    else { e.y += .7; e.x += Math.sin(e.t * .012) * .6; if (live && --e.cd <= 0 && e.y > 0) { fan(e.x, e.y + 20, 5 + Math.min(4, L), Math.PI / 2, 1.3, 2.6); e.cd = 110; } }
    if (live && p.inv <= 0 && Math.hypot(e.x - p.x, e.y - p.y) < e.r * .7 + 8) { e.hp -= 10; if (e.hp <= 0) kill(e); hurt(); }
  }
  const b = S.boss;
  if (b) {
    b.t++; if (b.hit) b.hit--;
    if (b.y < 130) b.y += 1.3;
    else if (live) {
      b.x = W / 2 + Math.sin(b.t * .011) * 120;
      const mad = b.hp < b.max / 2 ? 2 : 1, ph = Math.floor(b.t / 320) % 3;
      if (ph === 0 && b.t % Math.ceil(9 / mad) === 0) { const a = b.t * .16; shoot(b.x, b.y + 20, a, 2.5); shoot(b.x, b.y + 20, a + Math.PI, 2.5); }
      if (ph === 1 && b.t % Math.ceil(56 / mad) === 0) { const a = Math.atan2(p.y - b.y, p.x - b.x); fan(b.x, b.y + 30, 7, a, 1, 3.2, true); }
      if (ph === 2 && b.t % Math.ceil(16 / mad) === 0) { shoot(b.x - 70, b.y + 10, Math.PI / 2 + rnd(-.25, .25), 3.4); shoot(b.x + 70, b.y + 10, Math.PI / 2 + rnd(-.25, .25), 3.4); }
    }
    if (b.hp <= 0) {
      for (let i = 0; i < 8; i++) setTimeout(() => A.boom(b.x + rnd(-90, 90), b.y + rnd(-40, 40), rnd(30, 60)), i * 110);
      A.boom(b.x, b.y, 80); S.score += 5000 * S.level;
      item(b.x - 30, b.y, 'P'); item(b.x + 30, b.y, 'H'); item(b.x, b.y + 20, 'B');
      S.boss = null; S.level++; S.lt = 0; S.spawn = 180; S.eb = [];
      A.say(S.level + '단계 돌입!', 150); A.sfx.win();
    }
  }
  for (const s of S.pb) {
    s.x += s.vx; s.y += s.vy;
    for (const e of S.en) { if (e.hp > 0 && Math.abs(e.x - s.x) < e.r + 3 && Math.abs(e.y - s.y) < e.r + 6) { e.hp--; e.hit = 4; s.dead = 1; A.spark(s.x, s.y); if (e.hp <= 0) kill(e); break; } }
    if (!s.dead && b && b.hp > 0 && b.y > -40 && Math.abs(s.x - b.x) < 100 && Math.abs(s.y - b.y) < 36) { b.hp--; b.hit = 3; s.dead = 1; A.spark(s.x, s.y); if (b.t % 5 === 0) A.sfx.hit(); }
  }
  S.pb = S.pb.filter(s => !s.dead && s.y > -20 && s.x > -20 && s.x < W + 20);
  S.en = S.en.filter(e => e.hp > 0 && e.y < H + 70);
  for (const s of S.eb) { s.x += s.vx; s.y += s.vy; if (live && p.inv <= 0 && Math.hypot(s.x - p.x, s.y - p.y) < s.r * .7 + 5) { s.dead = 1; hurt(); } }
  S.eb = S.eb.filter(s => !s.dead && s.y > -30 && s.y < H + 30 && s.x > -30 && s.x < W + 30);
  for (const it of S.items) {
    it.t++; it.y += 1.4; it.x += Math.sin(it.t * .05) * .8;
    if (live && Math.hypot(it.x - p.x, it.y - p.y) < 28) {
      it.dead = 1; A.sfx.item();
      if (it.k === 'P') { if (p.pw < 4) p.pw++; else S.score += 1000; }
      if (it.k === 'S') p.shield = 1;
      if (it.k === 'B') S.bombs = Math.min(5, S.bombs + 1);
      if (it.k === 'H') S.lives = Math.min(6, S.lives + 1);
    }
  }
  S.items = S.items.filter(i => !i.dead && i.y < H + 30);
}

function draw() {
  drawSea();
  if (A.mode === 'title') { drawClouds(); return; }
  const p = S.p, b = S.boss, alive = A.mode !== 'over';
  for (const e of S.en) put(e.x + 18, e.y + 28, Math.PI, .8, .8, SHAPE[e.k][0], A.SHADOW, .25);
  if (b) put(b.x + 30, b.y + 44, Math.PI, 2.1, 2.1, shape.bomberTop, A.SHADOW, .25);
  if (alive) put(p.x + 16, p.y + 26, 0, .8 * (1 - Math.abs(p.bank) * .3), .8, shape.jet, A.SHADOW, .25);
  drawClouds();
  for (const it of S.items) {
    const pulse = 1 + Math.sin(it.t * .15) * .08;
    cx.save(); cx.translate(it.x, it.y); cx.scale(pulse, pulse);
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(0, 0, 14, 0, 7); cx.fill();
    cx.fillStyle = ITEM[it.k]; cx.beginPath(); cx.arc(0, 0, 11.5, 0, 7); cx.fill();
    cx.fillStyle = '#0a2540'; cx.font = '16px "Black Han Sans",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
    cx.fillText(it.k === 'H' ? '+' : it.k, 0, 1); cx.restore();
  }
  for (const e of S.en) { const [fn, cols] = SHAPE[e.k]; put(e.x, e.y, Math.PI, 1, 1, fn, e.hit ? A.WHITE : cols); }
  if (b) {
    put(b.x, b.y, Math.PI, 2.5, 2.5, shape.bomberTop, b.hit ? A.WHITE : ['#3d4652', '#ff4d3d', '#ffd23f']);
    if (b.t % 30 < 15) { cx.fillStyle = '#ff4d3d'; for (const x of [-70, -35, 35, 70]) { cx.beginPath(); cx.arc(b.x + x, b.y + 4, 4, 0, 7); cx.fill(); } }
  }
  cx.fillStyle = '#fff3b0'; for (const s of S.pb) cx.fillRect(s.x - 2, s.y - 9, 4, 14);
  cx.fillStyle = '#ffd23f'; for (const s of S.pb) cx.fillRect(s.x - 1, s.y - 12, 2, 4);
  if (alive && (p.inv <= 0 || Math.floor(p.inv / 5) % 2 === 0)) {
    const fl = 8 + Math.random() * 7;
    cx.fillStyle = '#ffb13d'; cx.beginPath(); cx.moveTo(p.x - 4, p.y + 20); cx.lineTo(p.x, p.y + 20 + fl); cx.lineTo(p.x + 4, p.y + 20); cx.fill();
    put(p.x, p.y, 0, 1 - Math.abs(p.bank) * .3, 1, shape.jet, PLAYER);
    if (p.shield) { cx.strokeStyle = 'rgba(111,227,255,' + (.6 + Math.sin(S.t * .2) * .3) + ')'; cx.lineWidth = 3; cx.beginPath(); cx.arc(p.x, p.y + 2, 30, 0, 7); cx.stroke(); }
  }
  for (const s of S.eb) {
    cx.fillStyle = '#ff4d3d'; cx.beginPath(); cx.arc(s.x, s.y, s.r + 2, 0, 7); cx.fill();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(s.x, s.y, s.r - 1, 0, 7); cx.fill();
  }
  A.drawFx();
}
function hud() {
  const p = S.p, b = S.boss;
  A.text(A.num(S.score), 14, 12, 26, '#fff');
  A.text(S.level + '단계 · 무기 ' + p.pw, W - 14, 14, 18, '#ffd23f', 'right');
  if (!b) {
    const k = Math.min(1, S.lt / (40 * 60));
    cx.fillStyle = 'rgba(0,0,0,.3)'; cx.fillRect(14, 46, 130, 6); cx.fillStyle = '#ff4d3d'; cx.fillRect(14, 46, 130 * k, 6);
    A.small('보스까지', 150, 41);
  } else {
    cx.fillStyle = 'rgba(0,0,0,.35)'; cx.fillRect(60, 48, W - 120, 10); cx.fillStyle = '#ff4d3d'; cx.fillRect(60, 48, (W - 120) * Math.max(0, b.hp / b.max), 10);
    A.small('거대 요새', W / 2, 62, '#fff', 'center');
  }
  for (let i = 0; i < S.lives; i++) put(24 + i * 26, H - 26, 0, .45, .45, shape.jet, PLAYER);
  for (let i = 0; i < S.bombs; i++) {
    cx.fillStyle = '#ff9a5c'; cx.beginPath(); cx.arc(W - 24 - i * 24, H - 26, 9, 0, 7); cx.fill();
    cx.fillStyle = '#0a2540'; cx.font = '12px "Black Han Sans",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('B', W - 24 - i * 24, H - 25);
  }
}

A.register({
  id: 'shooter', name: '요격 작전', tag: '세로 슈팅', w: W, h: H,
  intro: '바다 위를 날며 적 편대를 격추하세요. 40초마다 거대 요새가 나타납니다.',
  desc: '총은 자동으로 나갑니다. 피하면서 아이템을 모아 무기를 키우세요. 보스를 쓰러뜨리면 다음 단계로 넘어갑니다.',
  controls: [['이동', '방향키 · WASD, 또는 화면 드래그'], ['사격', '자동 연사'], ['폭탄', 'X 키 또는 아래 버튼'], ['아이템', 'P 무기 강화 · S 보호막 · B 폭탄 · + 생명']],
  action: { label: '폭탄 (X)', fn: useBomb },
  init, update, draw, hud, idle: () => scrollBg(.9),
  key: c => { if (c === 'KeyX') useBomb(); },
  pointer(type, q) {
    if (type === 'down') drag = { x: q.x, y: q.y, px: S.p.x, py: S.p.y };
    else if (type === 'move' && drag) { const k = q.type === 'mouse' ? 1 : 1.3; S.p.tx = drag.px + (q.x - drag.x) * k; S.p.ty = drag.py + (q.y - drag.y) * k; }
    else drag = null;
  }
});
})();
