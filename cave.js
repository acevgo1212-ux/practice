/* 2. 협곡 비행 — 누르면 상승, 떼면 하강하며 좁아지는 협곡을 빠져나가기 */
(() => {
const A = Sky, { rnd, clamp, put, shape } = A, cx = A.cx;
const W = 800, H = 450, PX = 170;
const PLANE = ['#ffffff', '#ff4d3d', '#2a5d8a'];
let S;

function gapAt() { return Math.max(135, 270 - S.wx * .0035); }
function addCol() {
  const last = S.cols[S.cols.length - 1], x = last ? last.x + 10 : -20, g = gapAt();
  S.cv = clamp(S.cv + rnd(-.5, .5), -3.2, 3.2); S.c += S.cv;
  if (S.c < g / 2 + 18) { S.c = g / 2 + 18; S.cv = Math.abs(S.cv); }
  if (S.c > H - g / 2 - 18) { S.c = H - g / 2 - 18; S.cv = -Math.abs(S.cv); }
  S.cols.push({ x, top: S.c - g / 2, bot: S.c + g / 2 });
  const lr = S.rocks[S.rocks.length - 1];
  if (x > 900 && Math.random() < .014 && (!lr || x - lr.x > 260)) {
    const up = Math.random() < .5, h = g * rnd(.32, .5);
    S.rocks.push(up ? { x, y: S.c - g / 2 - 40, w: 28, h: h + 40 } : { x, y: S.c + g / 2 - h, w: 28, h: h + 40 });
  } else if (Math.random() < .03 && (!lr || x - lr.x > 60)) S.stars.push({ x, y: S.c + rnd(-g * .25, g * .25), got: 0 });
}
function init() {
  S = { t: 0, wx: 0, sp: 4, y: H / 2, vy: 0, cols: [], rocks: [], stars: [], bonus: 0, nstar: 0, c: H / 2, cv: 0, trail: [], next: 1000, dead: false };
  while (!S.cols.length || S.cols[S.cols.length - 1].x < W + 40) addCol();
}
function keepCols() {
  while (S.cols[S.cols.length - 1].x < S.wx + W + 40) addCol();
  while (S.cols.length > 2 && S.cols[1].x < S.wx - 20) S.cols.shift();
  S.rocks = S.rocks.filter(r => r.x + r.w > S.wx - 20);
  S.stars = S.stars.filter(s => s.x > S.wx - 30 && !s.gone);
}
const dist = () => Math.floor(S.wx / 10);
const score = () => dist() + S.bonus;
function crash() {
  if (S.dead) return;
  S.dead = true; A.boom(S.wx + PX, S.y, 45); A.sfx.hurt();
  A.end(score(), dist() + 'm 비행 · 별 ' + S.nstar + '개');
}
function update() {
  S.t++;
  if (!S.dead) {
    const hold = A.K.Space || A.K.ArrowUp || A.K.KeyW || A.ptr.down;
    S.vy = clamp(S.vy + (hold ? -.42 : .36), -6.5, 6.5); S.y += S.vy;
    S.sp = Math.min(9, 4 + S.wx * .0005); S.wx += S.sp;
    if (S.t % 3 === 0) S.trail.push({ x: S.wx + PX - 26, y: S.y + 1, l: 40 });
    const px = S.wx + PX;
    for (const c of S.cols) { if (c.x < px - 22 || c.x > px + 22) continue; if (S.y - 6 < c.top || S.y + 7 > c.bot) return crash(); }
    for (const r of S.rocks) if (px + 22 > r.x && px - 22 < r.x + r.w && S.y + 7 > r.y && S.y - 6 < r.y + r.h) return crash();
    for (const s of S.stars) if (!s.got && Math.hypot(s.x - px, s.y - S.y) < 24) { s.got = 1; S.bonus += 250; S.nstar++; A.sfx.item(); A.ring(s.x, s.y, 16); }
    if (dist() >= S.next) { A.say(S.next + 'm 돌파!', 100); S.next += 1000; }
  }
  for (const s of S.stars) if (s.got) { s.y -= 2; s.got++; if (s.got > 20) s.gone = 1; }
  for (const p of S.trail) p.l--;
  S.trail = S.trail.filter(p => p.l > 0);
  keepCols();
}
function ridge(off, base, amp, f) {
  cx.beginPath(); cx.moveTo(0, H);
  for (let x = 0; x <= W; x += 16) { const u = x + off; cx.lineTo(x, base - Math.abs(Math.sin(u * f)) * amp - Math.sin(u * f * 2.7) * amp * .3); }
  cx.lineTo(W, H); cx.closePath(); cx.fill();
}
function star(x, y, r, rot) {
  cx.beginPath();
  for (let i = 0; i < 10; i++) { const a = rot + i * Math.PI / 5, rr = i % 2 ? r * .45 : r; cx.lineTo(x + Math.cos(a) * rr, y + Math.sin(a) * rr); }
  cx.closePath(); cx.fill();
}
function draw() {
  const g = cx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3a1d5c'); g.addColorStop(.55, '#ff7b54'); g.addColorStop(1, '#ffc46b');
  cx.fillStyle = g; cx.fillRect(0, 0, W, H);
  cx.fillStyle = 'rgba(255,241,184,.85)'; cx.beginPath(); cx.arc(600, 300, 56, 0, 7); cx.fill();
  cx.fillStyle = '#b4506a'; ridge(S.wx * .15, H - 70, 90, .006);
  cx.fillStyle = '#86344f'; ridge(S.wx * .35 + 300, H - 30, 70, .01);
  cx.save(); cx.translate(-S.wx, 0);
  const cs = S.cols, a = cs[0], z = cs[cs.length - 1];
  cx.fillStyle = '#4a1a28'; cx.strokeStyle = '#e0694a'; cx.lineWidth = 4; cx.lineJoin = 'round';
  cx.beginPath(); cx.moveTo(a.x, -10); for (const c of cs) cx.lineTo(c.x, c.top); cx.lineTo(z.x, -10); cx.closePath(); cx.fill();
  cx.beginPath(); cx.moveTo(a.x, H + 10); for (const c of cs) cx.lineTo(c.x, c.bot); cx.lineTo(z.x, H + 10); cx.closePath(); cx.fill();
  cx.beginPath(); for (const c of cs) cx.lineTo(c.x, c.top); cx.stroke();
  cx.beginPath(); for (const c of cs) cx.lineTo(c.x, c.bot); cx.stroke();
  for (const r of S.rocks) { cx.fillRect(r.x, r.y, r.w, r.h); cx.strokeRect(r.x, r.y, r.w, r.h); }
  for (const s of S.stars) { cx.globalAlpha = s.got ? Math.max(0, 1 - s.got / 20) : 1; cx.fillStyle = '#ffd23f'; star(s.x, s.y, 11, S.t * .05); cx.globalAlpha = 1; }
  for (const p of S.trail) { cx.fillStyle = 'rgba(255,255,255,' + p.l / 40 * .45 + ')'; cx.beginPath(); cx.arc(p.x, p.y, 3 + (40 - p.l) * .15, 0, 7); cx.fill(); }
  if (A.mode !== 'title' && !S.dead) put(S.wx + PX, S.y, clamp(S.vy * .07, -.5, .5), 1, 1, shape.side, [...PLANE, S.t]);
  A.drawFx();
  cx.restore();
}
function hud() {
  A.text(A.num(score()), 14, 12, 26, '#fff');
  A.text(dist() + 'm', W - 14, 14, 20, '#ffd23f', 'right');
  A.small('별 ' + S.nstar + '개 · 속도 ' + S.sp.toFixed(1), W - 14, 40, '#fff', 'right');
}
A.register({
  id: 'cave', name: '협곡 비행', tag: '한 버튼 회피', w: W, h: H,
  intro: '누르고 있으면 올라가고, 떼면 내려갑니다. 점점 좁고 빨라지는 협곡을 최대한 멀리 날아가세요.',
  desc: '협곡 벽과 바위 기둥에 닿으면 끝입니다. 날아간 거리 1m당 1점, 별은 하나에 250점입니다.',
  controls: [['상승', '스페이스 · ↑ · W 누르기, 또는 화면 누르고 있기'], ['하강', '손을 떼면 저절로'], ['점수', '거리 + 별 보너스']],
  init, update, draw, hud,
  idle() { S.wx += 2; keepCols(); }
});
})();
