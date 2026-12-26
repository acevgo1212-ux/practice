/* 5. 항모 착륙 — 속도와 자세를 맞춰 흔들리는 항공모함 갑판에 내려앉기 */
(() => {
const A = Sky, { rnd, clamp, put, shape } = A, cx = A.cx;
const W = 800, H = 450, SEA = 392, SLOPE = .1;
const PLANE = ['#ffffff', '#ff4d3d', '#2a5d8a'];
let S;
function init() { S = { round: 1, lives: 3, score: 0, t: 0, landed: 0 }; setup(); }
function setup() {
  const r = S.round;
  S.deckLen = Math.max(150, 250 - r * 12);
  S.wind = +(rnd(.3, 1) * Math.min(1.4, r * .3)).toFixed(1);
  S.wave = 1.5 + r * 1.1;
  S.cx0 = 1500 + r * 120;
  S.p = { x: 0, y: 130, vx: 4.6, vy: 0, pitch: 0, thr: .6, fuel: 100, wire: 0, tvy: 0 };
  S.cam = 0; S.wait = 0; S.phase = 'fly';
}
function deck() { const x0 = S.cx0 + 70; return { x0, x1: x0 + S.deckLen, y: 330 + Math.sin(S.t * .03) * S.wave }; }
function crash(msg) {
  if (S.phase === 'crash') return;
  S.phase = 'crash'; S.wait = 130; S.lives--;
  A.boom(S.p.x, S.p.y, 45); A.sfx.hurt(); A.say(msg, 120);
  if (S.lives <= 0) A.end(S.score, S.landed + '회 착함 성공');
}
function update() {
  S.t++;
  const p = S.p, K = A.K, live = A.mode === 'play', d = deck();
  if (S.phase === 'fly' && live) {
    if (A.ptr.down) { p.pitch += (clamp((H * .5 - A.ptr.y) / H * .9, -.35, .35) - p.pitch) * .08; p.thr = clamp(A.ptr.x / W, 0, 1); }
    else {
      let pu = 0, th = 0;
      if (K.ArrowUp || K.KeyW) pu++; if (K.ArrowDown || K.KeyS) pu--;
      if (K.ArrowRight || K.KeyD) th++; if (K.ArrowLeft || K.KeyA) th--;
      p.pitch = clamp(p.pitch + pu * .01, -.35, .35); p.thr = clamp(p.thr + th * .012, 0, 1);
    }
    if (p.fuel <= 0) p.thr = 0;
    p.fuel = Math.max(0, p.fuel - (.02 + p.thr * .05));
    p.vx = Math.max(.5, p.vx + (1.4 + p.thr * 5.4 - p.vx) * .012 - p.pitch * .02);
    let lift = .13 * (p.vx / 4.6) * (1 + p.pitch * 3);
    p.stall = p.vx < 2.3; if (p.stall) lift *= .45;
    p.vy = (p.vy + .13 - lift) * .965;
    p.x += p.vx - S.wind * .35; p.y = Math.max(15, p.y + p.vy);
    const bot = p.y + 9;
    if (p.x >= d.x1 && p.x <= d.x1 + 40 && bot > d.y - 70) crash('함교에 충돌');
    else if (p.x >= d.x0 && p.x <= d.x1 && bot >= d.y) {
      if (p.vy > 2) crash('너무 세게 내려앉았어요');
      else if (p.pitch < -.1) crash('기수부터 처박혔어요');
      else {
        p.tvy = p.vy; p.vy = 0; p.y = d.y - 9; S.phase = 'roll';
        const w = Math.floor((p.x - d.x0) / 22); p.wire = w < 4 ? w + 1 : 0;
        A.sfx.hit(); A.say(p.wire ? p.wire + '번 와이어 걸림!' : '와이어를 놓쳤어요!', 90);
      }
    }
    else if (p.x >= S.cx0 && p.x < d.x0 && bot >= d.y) crash('함미에 충돌');
    else if (bot >= SEA) crash('바다에 추락');
    else if (p.x > d.x1 + 80) { S.phase = 'go'; S.wait = 90; A.say('복행! 다시 접근하세요', 90); }
  } else if (S.phase === 'roll') {
    p.y = d.y - 9; p.pitch *= .9;
    p.vx -= p.wire ? .14 : .045; p.x += Math.max(0, p.vx);
    if (p.x > d.x1 - 4) crash('갑판 끝까지 밀려 함교에 충돌');
    else if (p.vx <= 0) {
      p.vx = 0; S.phase = 'ok'; S.wait = 150; S.landed++;
      const pts = 500 * S.round + [0, 600, 900, 1500, 900][p.wire] + Math.round(Math.max(0, 2 - p.tvy) * 300) + Math.round(p.fuel * 5);
      S.score += pts; A.say('착함 성공! +' + A.num(pts), 140); A.sfx.win();
    }
  } else if (S.phase === 'ok') { p.y = d.y - 9; if (--S.wait <= 0) { S.round++; setup(); A.say(S.round + '번째 착함 — 바람 ' + S.wind, 110); } }
  else if (S.phase === 'go') { if (--S.wait <= 0) setup(); }
  else if (S.phase === 'crash') { if (--S.wait <= 0 && S.lives > 0) setup(); }
  S.cam += (clamp(p.x - 260, 0, S.cx0 + S.deckLen + 260 - W) - S.cam) * .15;
}
function draw() {
  const g = cx.createLinearGradient(0, 0, 0, SEA); g.addColorStop(0, '#7fc4ef'); g.addColorStop(1, '#fde3bd');
  cx.fillStyle = g; cx.fillRect(0, 0, W, SEA);
  cx.fillStyle = 'rgba(255,244,214,.9)'; cx.beginPath(); cx.arc(650, 120, 40, 0, 7); cx.fill();
  cx.fillStyle = 'rgba(255,255,255,.85)';
  for (let i = 0; i < 5; i++) { const x = ((i * 330 - S.cam * .25) % 1650 + 1650) % 1650 - 200, y = 50 + (i * 61) % 140; cx.beginPath(); for (const [dx, dy, r] of [[0, 0, 20], [26, -9, 26], [54, 0, 20]]) { cx.moveTo(x + dx + r, y + dy); cx.arc(x + dx, y + dy, r, 0, 7); } cx.fill(); }
  const d = deck(), p = S.p, dy = d.y - 330;
  cx.save(); cx.translate(-S.cam, 0);
  if (S.phase === 'fly' && A.mode !== 'title') {
    cx.strokeStyle = 'rgba(255,255,255,.45)'; cx.lineWidth = 2; cx.setLineDash([6, 10]);
    cx.beginPath(); cx.moveTo(d.x0 + 35, d.y - 10); cx.lineTo(d.x0 + 35 - 1100, d.y - 10 - 1100 * SLOPE); cx.stroke(); cx.setLineDash([]);
  }
  cx.fillStyle = '#59636e'; cx.beginPath();
  cx.moveTo(S.cx0, d.y); cx.lineTo(d.x1 + 110, d.y); cx.lineTo(d.x1 + 80, SEA + 30); cx.lineTo(S.cx0 + 24, SEA + 30); cx.closePath(); cx.fill();
  cx.fillStyle = '#3b434c'; cx.fillRect(S.cx0, d.y - 3, d.x1 + 110 - S.cx0, 6);
  cx.fillStyle = '#fff'; for (let x = d.x0; x < d.x1 - 10; x += 26) cx.fillRect(x, d.y - 3, 14, 2);
  cx.fillStyle = '#ffd23f'; for (let i = 0; i < 4; i++) cx.fillRect(d.x0 + 11 + i * 22, d.y - 5, 2, 5);
  cx.fillStyle = '#ff4d3d'; cx.fillRect(d.x0 - 4, d.y - 3, 4, 6);
  cx.fillStyle = '#6c7682'; cx.fillRect(d.x1, d.y - 70, 40, 70);
  cx.fillStyle = '#bfe9ff'; for (const y of [-60, -44]) cx.fillRect(d.x1 + 6, d.y + y, 28, 7);
  cx.strokeStyle = '#3b434c'; cx.lineWidth = 3; cx.beginPath(); cx.moveTo(d.x1 + 20, d.y - 70); cx.lineTo(d.x1 + 20, d.y - 96); cx.stroke();
  if (S.t % 40 < 20) { cx.fillStyle = '#ff4d3d'; cx.beginPath(); cx.arc(d.x1 + 20, d.y - 98, 3, 0, 7); cx.fill(); }
  cx.fillStyle = '#e8eef2'; cx.font = '22px "Black Han Sans",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle'; cx.fillText('07', d.x1 + 60, d.y + 25 + dy * 0);
  if (A.mode !== 'title' && S.phase !== 'crash') {
    if (S.phase !== 'fly' || p.y > d.y - 90) { cx.strokeStyle = '#333'; cx.lineWidth = 2; cx.beginPath(); cx.moveTo(p.x - 1, p.y + 5); cx.lineTo(p.x - 3, p.y + 10); cx.moveTo(p.x + 9, p.y + 5); cx.lineTo(p.x + 9, p.y + 10); cx.stroke(); }
    put(p.x, p.y, -p.pitch, 1, 1, shape.side, [...PLANE, S.t]);
  }
  A.drawFx();
  cx.restore();
  const sg = cx.createLinearGradient(0, SEA, 0, H); sg.addColorStop(0, '#2a7fb3'); sg.addColorStop(1, '#0d3b66');
  cx.fillStyle = sg; cx.fillRect(0, SEA, W, H - SEA);
  cx.strokeStyle = 'rgba(255,255,255,.35)'; cx.lineWidth = 2; cx.beginPath();
  for (let x = 0; x <= W; x += 8) cx.lineTo(x, SEA + Math.sin((x + S.cam) * .05 + S.t * .08) * 2.5);
  cx.stroke();
}
function gauge(label, val, txt, x, y, ok) {
  A.small(label, x, y);
  cx.fillStyle = 'rgba(0,20,40,.45)'; cx.fillRect(x + 54, y + 3, 110, 10);
  cx.fillStyle = ok; cx.fillRect(x + 54, y + 3, 110 * clamp(val, 0, 1), 10);
  A.small(txt, x + 172, y);
}
function hud() {
  const p = S.p, d = deck();
  A.text(A.num(S.score), 14, 12, 26, '#fff');
  A.text(S.round + '번째 착함', W - 14, 14, 20, '#ffd23f', 'right');
  A.small('바람 ← ' + S.wind + ' · 남은 기체 ' + S.lives, W - 14, 42, '#fff', 'right');
  const sinkCol = p.vy < 1.4 ? '#8dff8a' : p.vy < 2 ? '#ffd23f' : '#ff4d3d';
  const spdCol = p.vx < 2.3 ? '#ff4d3d' : p.vx < 5.2 ? '#8dff8a' : '#ffd23f';
  gauge('속도', p.vx / 7, Math.round(p.vx * 30) + 'kt', 14, 52, spdCol);
  gauge('강하율', Math.max(0, p.vy) / 3, p.vy.toFixed(1), 14, 72, sinkCol);
  gauge('추력', p.thr, Math.round(p.thr * 100) + '%', 14, 92, '#6fe3ff');
  gauge('연료', p.fuel / 100, Math.round(p.fuel) + '%', 14, 112, p.fuel < 20 ? '#ff4d3d' : '#ffd23f');
  A.small('자세 ' + (p.pitch * 57.3 > 0 ? '+' : '') + Math.round(p.pitch * 57.3) + '°', 14, 132);
  if (S.phase === 'fly') {
    if (p.stall) A.text('실속!', W / 2, 70, 30, '#ff4d3d', 'center');
    const dist = d.x0 + 35 - p.x;
    if (dist > 0) {
      const diff = clamp(p.y - (d.y - 10 - dist * SLOPE), -80, 80), col = Math.abs(diff) < 15 ? '#8dff8a' : Math.abs(diff) < 40 ? '#ffd23f' : '#ff4d3d';
      cx.fillStyle = 'rgba(0,20,40,.45)'; cx.fillRect(W - 44, H / 2 - 90, 20, 180);
      cx.fillStyle = 'rgba(255,255,255,.7)'; cx.fillRect(W - 50, H / 2 - 1, 32, 2);
      cx.fillStyle = col; cx.beginPath(); cx.arc(W - 34, H / 2 + diff, 9, 0, 7); cx.fill();
      A.small('활공각', W - 34, H / 2 + 96, '#fff', 'center');
      A.small(diff > 15 ? '너무 낮음' : diff < -15 ? '너무 높음' : '좋음', W - 34, H / 2 + 112, col, 'center');
      A.small('갑판까지 ' + Math.round(dist * 2) + 'm', W / 2, H - 28, '#fff', 'center');
    }
  }
}
A.register({
  id: 'landing', name: '항모 착륙', tag: '정밀 조종', w: W, h: H,
  intro: '파도에 흔들리는 항공모함에 내려앉으세요. 점선 활공로를 따라 천천히 내려가 앞쪽 와이어를 잡으면 멈춥니다.',
  desc: '강하율이 2를 넘거나 기수가 숙여진 채 닿으면 부서집니다. 3번 와이어가 최고 점수입니다. 와이어를 놓치면 갑판이 모자랄 수 있어요. 착함할수록 갑판이 짧아지고 바람과 파도가 세집니다. 기체는 3대입니다.',
  controls: [['기수', '↑ 들기 · ↓ 숙이기 (W S)'], ['추력', '→ 올리기 · ← 내리기 (D A)'], ['터치', '누른 채 위아래로 기수, 좌우로 추력'], ['도움말', '오른쪽 공이 초록색이면 활공각이 딱 맞음']],
  init, update, draw, hud, peek: () => S,
  idle() { S.t++; S.cam = S.cx0 - 300; }
});
})();
