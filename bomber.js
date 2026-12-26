/* 4. 폭격 임무 — 고도를 조절하며 지상 목표에 폭탄을 떨어뜨리기 */
(() => {
const A = Sky, { rnd, clamp, put, shape } = A, cx = A.cx;
const W = 800, H = 450, PX = 180;
const PLANE = ['#6b7a3a', '#4f5c2a', '#bfe9ff'];
const ground = x => 385 + Math.sin(x * .004) * 14 + Math.sin(x * .011 + 1) * 6;
const TY = {
  truck: { w: 36, score: 150, ref: 1, hp: 1, sp: -.6, name: '트럭' },
  tank: { w: 42, score: 250, ref: 1, hp: 1, sp: -.3, name: '전차' },
  aa: { w: 30, score: 400, ref: 2, hp: 1, sp: 0, name: '대공포' },
  depot: { w: 74, score: 700, ref: 3, hp: 2, sp: 0, name: '보급창' }
};
let S, drag = null;
function init() {
  S = { t: 0, wx: 0, sp: 2.4, y: 150, ty: 150, hp: 3, inv: 0, bombs: 10, cd: 0, falling: [], tg: [], shells: [], bursts: [], crates: [], pops: [], score: 0, hits: 0, spawn: 40, crateT: 900 };
  drag = null;
}
function spawn() {
  const r = Math.random(), late = S.t > 1800;
  const k = r < .3 ? 'truck' : r < .55 ? 'tank' : r < (late ? .85 : .75) ? 'aa' : 'depot';
  S.tg.push({ k, x: S.wx + W + 60, w: TY[k].w, hp: TY[k].hp, cd: rnd(60, 120), hit: 0 });
  S.spawn = rnd(70, 130) * Math.max(.55, 1 - S.t / 9000);
}
function drop() {
  if (A.mode !== 'play' || S.cd > 0 || S.bombs <= 0) return;
  S.bombs--; S.cd = 16;
  S.falling.push({ x: S.wx + PX, y: S.y + 12, vx: S.sp, vy: 0 });
  A.sfx.drop();
}
function destroy(t) {
  const d = TY[t.k];
  S.score += d.score; S.bombs += d.ref; S.hits++;
  A.boom(t.x, ground(t.x) - 10, t.k === 'depot' ? 60 : 40);
  S.pops.push({ x: t.x, y: ground(t.x) - 50, txt: '+' + d.score + ' · 폭탄 +' + d.ref, l: 60 });
}
function hurt() {
  if (S.inv > 0 || A.mode !== 'play') return;
  S.hp--; S.inv = 60; A.sfx.hurt(); if (!A.calm) A.shake = 8;
  if (S.hp <= 0) { A.boom(S.wx + PX, S.y, 50); A.end(S.score, '대공포에 격추 · 목표 ' + S.hits + '개 파괴'); }
}
function fireFlak(t) {
  const gx = t.x, gy = ground(t.x) - 20, px = S.wx + PX, py = S.y;
  const T = Math.hypot(px - gx, py - gy) / 6;
  const err = (ground(px) - S.y) * .12;
  const ax = px + S.sp * T + rnd(-err, err), ay = py + rnd(-err, err) * .6;
  const a = Math.atan2(ay - gy, ax - gx);
  S.shells.push({ x: gx, y: gy, vx: Math.cos(a) * 6, vy: Math.sin(a) * 6, f: Math.hypot(ax - gx, ay - gy) / 6 });
}
function update() {
  S.t++;
  const live = A.mode === 'play' && S.hp > 0, K = A.K;
  S.sp = Math.min(4, 2.4 + S.t * .0002); S.wx += S.sp;
  if (live) {
    let d = 0; if (K.ArrowUp || K.KeyW) d--; if (K.ArrowDown || K.KeyS) d++;
    if (d) S.ty = S.y + d * 4;
    S.ty = clamp(S.ty, 50, 265); S.y += (S.ty - S.y) * .2;
    if (S.cd > 0) S.cd--; if (S.inv > 0) S.inv--;
  }
  if (--S.spawn <= 0) spawn();
  if (--S.crateT <= 0) { S.crates.push({ x: S.wx + W * rnd(.55, 1), y: -20 }); S.crateT = 1500; }
  for (const b of S.falling) {
    b.vy += .16; b.x += b.vx; b.y += b.vy; b.vx *= .995;
    const gy = ground(b.x);
    if (b.y >= gy) {
      b.dead = 1; A.boom(b.x, gy, 26);
      for (const t of S.tg) if (t.hp > 0 && Math.abs(t.x - b.x) < t.w / 2 + 22) { t.hp--; t.hit = 8; if (t.hp <= 0) destroy(t); }
    }
  }
  S.falling = S.falling.filter(b => !b.dead);
  for (const t of S.tg) {
    t.x += TY[t.k].sp; if (t.hit) t.hit--;
    if (live && t.k === 'aa' && t.hp > 0) { const sx = t.x - S.wx; if (sx > 40 && sx < W - 20 && --t.cd <= 0) { fireFlak(t); t.cd = rnd(80, 130) * Math.max(.5, 1 - S.t / 8000); } }
  }
  S.tg = S.tg.filter(t => t.hp > 0 && t.x > S.wx - 80);
  for (const s of S.shells) { s.x += s.vx; s.y += s.vy; if (--s.f <= 0) { s.dead = 1; S.bursts.push({ x: s.x, y: s.y, l: 32 }); A.sfx.flak(); } }
  S.shells = S.shells.filter(s => !s.dead);
  for (const b of S.bursts) { b.l--; if (live && b.l > 18 && Math.hypot(b.x - (S.wx + PX), b.y - S.y) < 30) hurt(); }
  S.bursts = S.bursts.filter(b => b.l > 0);
  for (const c of S.crates) {
    c.y += .9;
    if (live && Math.hypot(c.x - (S.wx + PX), c.y - S.y) < 34) { c.dead = 1; S.bombs += 6; A.sfx.item(); A.say('보급 상자 — 폭탄 +6', 90); }
    if (c.y > ground(c.x) - 8 || c.x < S.wx - 40) c.dead = 1;
  }
  S.crates = S.crates.filter(c => !c.dead);
  for (const p of S.pops) { p.l--; p.y -= .6; }
  S.pops = S.pops.filter(p => p.l > 0);
  if (live && S.bombs === 0 && !S.falling.length && !S.crates.length) A.end(S.score, '폭탄 소진 · 목표 ' + S.hits + '개 파괴');
}
function drawTarget(t) {
  const x = t.x, g = ground(x), white = t.hit % 2 === 1;
  cx.save(); cx.translate(x, g);
  if (t.k === 'truck') {
    cx.fillStyle = white ? '#fff' : '#7a6a4a'; cx.fillRect(-8, -18, 26, 13);
    cx.fillStyle = white ? '#fff' : '#5e5238'; cx.fillRect(-18, -14, 11, 9);
    cx.fillStyle = '#bfe9ff'; cx.fillRect(-16, -13, 5, 4);
    cx.fillStyle = '#222'; for (const w of [-12, 4, 13]) { cx.beginPath(); cx.arc(w, -4, 4, 0, 7); cx.fill(); }
  } else if (t.k === 'tank') {
    cx.fillStyle = '#2f3524'; cx.fillRect(-21, -8, 42, 8);
    cx.fillStyle = white ? '#fff' : '#55603a'; cx.fillRect(-19, -14, 38, 7);
    cx.beginPath(); cx.arc(0, -14, 9, Math.PI, 0); cx.fill();
    cx.fillRect(-26, -19, 20, 3);
  } else if (t.k === 'aa') {
    const a = Math.atan2(S.y - (g - 18), S.wx + PX - x);
    cx.strokeStyle = '#333'; cx.lineWidth = 3;
    for (const o of [-3, 3]) { cx.beginPath(); cx.moveTo(o, -16); cx.lineTo(o + Math.cos(a) * 22, -16 + Math.sin(a) * 22); cx.stroke(); }
    cx.fillStyle = white ? '#fff' : '#6b6b6b'; cx.beginPath(); cx.moveTo(-15, 0); cx.lineTo(15, 0); cx.lineTo(9, -14); cx.lineTo(-9, -14); cx.closePath(); cx.fill();
    cx.fillStyle = '#ff4d3d'; cx.beginPath(); cx.arc(0, -15, 4, 0, 7); cx.fill();
  } else {
    cx.fillStyle = white ? '#fff' : t.hp < 2 ? '#5b3a2c' : '#8a5a44'; cx.fillRect(-37, -36, 74, 36);
    cx.fillStyle = '#4a2f24'; cx.beginPath(); cx.moveTo(-41, -36); cx.lineTo(0, -50); cx.lineTo(41, -36); cx.closePath(); cx.fill();
    cx.fillStyle = '#3a2a22'; cx.fillRect(-10, -20, 20, 20);
    cx.fillStyle = '#ffd23f'; cx.fillRect(-30, -28, 10, 6); cx.fillRect(20, -28, 10, 6);
    if (t.hp < 2) { cx.fillStyle = 'rgba(60,60,60,.5)'; for (let i = 0; i < 3; i++) { cx.beginPath(); cx.arc(10 + i * 6, -56 - i * 10 - (S.t % 30) * .3, 8 + i * 3, 0, 7); cx.fill(); } }
  }
  cx.restore();
}
function draw() {
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#5fb6ea'); g.addColorStop(1, '#dff3ff');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  cx.fillStyle = 'rgba(255,255,255,.8)';
  for (let i = 0; i < 6; i++) { const x = ((i * 260 - S.wx * .3) % 1560 + 1560) % 1560 - 200, y = 40 + (i * 53) % 120; cx.beginPath(); for (const [dx, dy, r] of [[0, 0, 22], [24, -8, 26], [50, 2, 20], [26, 8, 20]]) { cx.moveTo(x + dx + r, y + dy); cx.arc(x + dx, y + dy, r, 0, 7); } cx.fill(); }
  cx.fillStyle = '#9fcf8f'; cx.beginPath(); cx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) { const u = x + S.wx * .4; cx.lineTo(x, 330 - Math.abs(Math.sin(u * .005)) * 50 - Math.sin(u * .013) * 12); }
  cx.lineTo(W, H); cx.fill();
  cx.save(); cx.translate(-S.wx, 0);
  cx.fillStyle = '#5aa34f'; cx.beginPath(); cx.moveTo(S.wx - 10, H);
  for (let x = S.wx - 10; x <= S.wx + W + 10; x += 10) cx.lineTo(x, ground(x));
  cx.lineTo(S.wx + W + 10, H); cx.closePath(); cx.fill();
  cx.strokeStyle = '#3f7f3a'; cx.lineWidth = 4; cx.beginPath();
  for (let x = S.wx - 10; x <= S.wx + W + 10; x += 10) cx.lineTo(x, ground(x));
  cx.stroke();
  if (A.mode === 'title') { cx.restore(); return; }
  for (const t of S.tg) drawTarget(t);
  for (const c of S.crates) {
    cx.strokeStyle = '#fff'; cx.lineWidth = 1.5; cx.beginPath(); cx.moveTo(c.x - 14, c.y - 22); cx.lineTo(c.x - 6, c.y - 6); cx.moveTo(c.x + 14, c.y - 22); cx.lineTo(c.x + 6, c.y - 6); cx.stroke();
    cx.fillStyle = '#fff'; cx.beginPath(); cx.arc(c.x, c.y - 22, 16, Math.PI, 0); cx.fill();
    cx.fillStyle = '#ff4d3d'; cx.beginPath(); cx.arc(c.x, c.y - 22, 16, Math.PI * 1.33, Math.PI * 1.67); cx.lineTo(c.x, c.y - 22); cx.fill();
    cx.fillStyle = '#c8913c'; cx.fillRect(c.x - 9, c.y - 8, 18, 16); cx.fillStyle = '#7a5520'; cx.fillRect(c.x - 9, c.y - 1, 18, 2);
  }
  if (S.hp > 0 && A.mode === 'play' && S.bombs > 0) {
    let x = S.wx + PX, y = S.y + 12, vx = S.sp, vy = 0;
    for (let i = 0; i < 300 && y < ground(x); i++) { vy += .16; x += vx; y += vy; vx *= .995; }
    cx.strokeStyle = 'rgba(255,77,61,.9)'; cx.lineWidth = 3; const gy = ground(x);
    cx.beginPath(); cx.moveTo(x - 7, gy - 7); cx.lineTo(x + 7, gy + 7); cx.moveTo(x + 7, gy - 7); cx.lineTo(x - 7, gy + 7); cx.stroke();
  }
  for (const b of S.falling) put(b.x, b.y, Math.atan2(b.vy, b.vx), 1, 1, c => { c.fillStyle = '#2a2a2a'; c.beginPath(); c.ellipse(0, 0, 8, 3.5, 0, 0, 7); c.fill(); c.fillRect(-11, -4, 3, 8); }, []);
  cx.fillStyle = '#333'; for (const s of S.shells) { cx.beginPath(); cx.arc(s.x, s.y, 2.5, 0, 7); cx.fill(); }
  for (const b of S.bursts) {
    const k = b.l / 32;
    cx.fillStyle = 'rgba(70,70,70,' + k * .7 + ')'; cx.beginPath(); cx.arc(b.x, b.y, 30 * (1.2 - k * .4), 0, 7); cx.fill();
    if (b.l > 22) { cx.fillStyle = '#ffb13d'; cx.beginPath(); cx.arc(b.x, b.y, 12, 0, 7); cx.fill(); }
  }
  if (S.hp > 0 && (S.inv <= 0 || Math.floor(S.inv / 5) % 2 === 0)) {
    const px = S.wx + PX;
    put(px, S.y, (S.ty - S.y) * .01, 1.5, 1.5, shape.side, [...PLANE, S.t]);
    cx.fillStyle = '#ffd23f'; cx.beginPath(); cx.arc(px - 22, S.y - 1, 3, 0, 7); cx.fill();
  }
  A.drawFx();
  for (const p of S.pops) { cx.globalAlpha = Math.min(1, p.l / 20); A.text(p.txt, p.x, p.y, 16, '#ffd23f', 'center', 'middle'); cx.globalAlpha = 1; }
  cx.restore();
}
function hud() {
  A.text(A.num(S.score), 14, 12, 26, '#fff');
  A.text('폭탄 ' + S.bombs, W - 14, 12, 24, S.bombs <= 2 ? '#ff4d3d' : '#ffd23f', 'right');
  A.small('기체', 14, 46);
  for (let i = 0; i < 3; i++) { cx.fillStyle = i < S.hp ? '#8dff8a' : 'rgba(0,0,0,.35)'; cx.fillRect(48 + i * 22, 48, 18, 10); }
  A.small('파괴 ' + S.hits + ' · 고도 ' + Math.round((ground(S.wx + PX) - S.y) * 3) + 'm', W - 14, 42, '#fff', 'right');
}
A.register({
  id: 'bomber', name: '폭격 임무', tag: '타이밍 폭격', w: W, h: H,
  intro: '폭탄은 앞으로 날아가며 떨어집니다. 빨간 X 표시를 목표에 맞춰 투하하세요. 목표를 부수면 폭탄을 돌려받습니다.',
  desc: '폭탄이 다 떨어지면 끝납니다. 대공포는 폭탄 2개, 보급창은 3개를 돌려줍니다(두 번 맞혀야 함). 높이 날면 대공포가 덜 정확하지만 조준도 어려워집니다. 낙하산 상자는 폭탄 6개입니다.',
  controls: [['고도', '↑ ↓ · W S, 또는 화면 위아래 드래그'], ['투하', '스페이스 · X, 화면 탭, 또는 아래 버튼'], ['보급', '낙하산 상자에 닿기']],
  action: { label: '투하 (스페이스)', fn: drop },
  init, update, draw, hud,
  idle() { S.wx += 1.5; },
  key: c => { if (c === 'Space' || c === 'KeyX') drop(); },
  tap: drop,
  pointer(type, q) {
    if (type === 'down') drag = { y: q.y, sy: S.y };
    else if (type === 'move' && drag) S.ty = drag.sy + (q.y - drag.y) * 1.2;
    else drag = null;
  }
});
})();
