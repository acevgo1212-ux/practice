/* 하늘 오락실 — 공통 엔진: 캔버스, 입력, 소리, 폭발 효과, 게임 전환 */
(() => {
const $ = i => document.getElementById(i);
const cv = $('game'), cx = cv.getContext('2d'), stage = $('stage');
const ov = $('ov'), ovt = $('ovt'), ovm = $('ovm'), go = $('go'), act = $('act');
const dpr = Math.min(window.devicePixelRatio || 1, 2);
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const rnd = (a, b) => a + Math.random() * (b - a);
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;

/* ---------- 소리 ---------- */
let ac = null, muted = false;
function audio() { try { ac = ac || new (window.AudioContext || window.webkitAudioContext)(); ac.resume(); } catch (e) {} }
function tone(f, d, vol, type, f2) {
  if (!ac || muted) return;
  const t = ac.currentTime, o = ac.createOscillator(), g = ac.createGain();
  o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(vol, t); g.gain.exponentialRampToValueAtTime(.0001, t + d);
  o.connect(g).connect(ac.destination); o.start(t); o.stop(t + d + .02);
}
function noise(d, vol, freq = 800) {
  if (!ac || muted) return;
  const n = Math.floor(ac.sampleRate * d), b = ac.createBuffer(1, n, ac.sampleRate), a = b.getChannelData(0);
  for (let i = 0; i < n; i++) a[i] = (Math.random() * 2 - 1) * (1 - i / n) ** 2;
  const s = ac.createBufferSource(), g = ac.createGain(), f = ac.createBiquadFilter();
  s.buffer = b; f.type = 'lowpass'; f.frequency.value = freq; g.gain.value = vol;
  s.connect(f).connect(g).connect(ac.destination); s.start();
}
const sfx = {
  shot: () => tone(1200, .05, .015, 'square', 500),
  hit: () => tone(300, .04, .02, 'square', 200),
  boom: r => noise(.25 + r * .012, Math.min(.5, .12 + r * .01)),
  item: () => { tone(660, .08, .06, 'triangle'); setTimeout(() => tone(990, .12, .06, 'triangle'), 70); },
  hurt: () => { noise(.5, .5); tone(220, .4, .08, 'sawtooth', 60); },
  bomb: () => { noise(1.2, .6); tone(120, 1, .12, 'sine', 40); },
  warn: () => { tone(440, .25, .06, 'square'); setTimeout(() => tone(440, .25, .06, 'square'), 350); },
  drop: () => tone(900, .5, .04, 'triangle', 180),
  flak: () => noise(.18, .12, 1600),
  win: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, .18, .07, 'triangle'), i * 110))
};

/* ---------- 기체 그림 (모두 원점 중심) ---------- */
function jet(c, a, b, d) { // 위를 향한 전투기
  c.fillStyle = b; c.beginPath(); c.moveTo(0, -6); c.lineTo(23, 8); c.lineTo(23, 13); c.lineTo(0, 9); c.lineTo(-23, 13); c.lineTo(-23, 8); c.closePath(); c.fill();
  c.beginPath(); c.moveTo(0, 10); c.lineTo(10, 22); c.lineTo(-10, 22); c.closePath(); c.fill();
  c.fillStyle = a; c.beginPath(); c.ellipse(0, 2, 5.5, 21, 0, 0, 7); c.fill();
  c.fillStyle = d; c.fillRect(-23, 8, 5, 5); c.fillRect(18, 8, 5, 5);
  c.beginPath(); c.ellipse(0, -7, 2.8, 6.5, 0, 0, 7); c.fill();
}
function scout(c, a, b) {
  c.fillStyle = a; c.beginPath(); c.moveTo(0, -17); c.lineTo(16, 10); c.lineTo(5, 6); c.lineTo(0, 13); c.lineTo(-5, 6); c.lineTo(-16, 10); c.closePath(); c.fill();
  c.fillStyle = b; c.beginPath(); c.ellipse(0, -3, 2.6, 5.5, 0, 0, 7); c.fill();
}
function gunship(c, a, b, d) {
  c.fillStyle = a; c.fillRect(-26, -4, 52, 9); c.fillRect(-17, -15, 8, 26); c.fillRect(9, -15, 8, 26); c.fillRect(-12, 13, 24, 4);
  c.beginPath(); c.ellipse(0, 0, 6.5, 17, 0, 0, 7); c.fill();
  c.fillStyle = b; c.beginPath(); c.ellipse(0, -7, 3, 5, 0, 0, 7); c.fill();
  c.fillStyle = d; c.fillRect(-26, -4, 4, 9); c.fillRect(22, -4, 4, 9); c.fillRect(-19, -17, 12, 2); c.fillRect(7, -17, 12, 2);
}
function bomberTop(c, a, b, d) {
  c.fillStyle = a; c.beginPath(); c.moveTo(-42, -3); c.lineTo(42, -3); c.lineTo(38, 9); c.lineTo(-38, 9); c.closePath(); c.fill();
  for (const x of [-28, -14, 14, 28]) c.fillRect(x - 3.5, -12, 7, 16);
  c.beginPath(); c.ellipse(0, 0, 8.5, 31, 0, 0, 7); c.fill(); c.fillRect(-17, 23, 34, 5);
  c.fillStyle = b; c.beginPath(); c.ellipse(0, -21, 4, 6, 0, 0, 7); c.fill();
  c.fillStyle = d; c.fillRect(-42, 0, 7, 5); c.fillRect(35, 0, 7, 5); c.fillRect(-3, 10, 6, 8);
}
function side(c, a, b, d, t) { // 오른쪽을 향한 옆모습 프로펠러기, t = 프로펠러 위상
  c.fillStyle = b; c.beginPath(); c.moveTo(-19, -2); c.lineTo(-27, -15); c.lineTo(-19, -15); c.lineTo(-9, -2); c.closePath(); c.fill();
  c.fillStyle = a; c.beginPath(); c.ellipse(0, 0, 25, 6.5, 0, 0, 7); c.fill();
  c.fillStyle = b; c.beginPath(); c.moveTo(-8, 1); c.lineTo(10, 1); c.lineTo(3, 9); c.lineTo(-11, 9); c.closePath(); c.fill();
  c.fillRect(-27, -2, 9, 3);
  c.fillStyle = d; c.beginPath(); c.ellipse(5, -4, 7, 4, 0, Math.PI, 0); c.fill();
  c.fillStyle = '#3a3a3a'; c.fillRect(23, -2, 4, 4);
  c.fillStyle = 'rgba(230,240,255,.65)'; c.beginPath(); c.ellipse(27, 0, 1.8, 2 + Math.abs(Math.sin((t || 0) * .9)) * 11, 0, 0, 7); c.fill();
}
function put(x, y, rot, sx, sy, fn, cols, alpha) {
  cx.save(); cx.translate(x, y); cx.rotate(rot); cx.scale(sx, sy);
  if (alpha != null) cx.globalAlpha = alpha;
  fn(cx, ...cols); cx.restore();
}
function blob(pts, s) {
  cx.beginPath(); const n = pts.length;
  for (let i = 0; i <= n; i++) {
    const a = pts[i % n], b = pts[(i + 1) % n], mx = (a[0] + b[0]) / 2 * s, my = (a[1] + b[1]) / 2 * s;
    if (!i) cx.moveTo(mx, my); else cx.quadraticCurveTo(a[0] * s, a[1] * s, mx, my);
  }
  cx.closePath(); cx.fill();
}

/* ---------- 공개 API ---------- */
const A = window.Sky = {
  cx, rnd, clamp, calm, put, blob, sfx,
  shape: { jet, scout, gunship, bomberTop, side },
  SHADOW: ['#001426', '#001426', '#001426', 0],
  WHITE: ['#fff', '#fff', '#fff', 0],
  K: {}, ptr: { down: false, x: 0, y: 0, type: 'mouse' },
  mode: 'title', W: 480, H: 720, shake: 0, flash: 0, fx: [], banner: { txt: '', t: 0 },
  games: [],
  register(g) { this.games.push(g); },
  say(txt, t = 140) { this.banner = { txt, t }; },
  num: n => Math.floor(n).toLocaleString('ko-KR'),
  boom(x, y, r) {
    const n = Math.min(70, r * 1.4);
    for (let i = 0; i < n; i++) {
      const a = rnd(0, 6.28), s = rnd(.5, r * .18 + .5);
      A.fx.push({ x, y, vx: Math.cos(a) * s, vy: Math.sin(a) * s, l: rnd(25, 55), m: 55, r: rnd(2, 2 + r * .18), c: ['#fff3b0', '#ffd23f', '#ff8a3d', '#ff4d3d'][i % 4] });
    }
    A.fx.push({ x, y, ring: 1, l: 22, m: 22, r });
    if (!calm) A.shake = Math.max(A.shake, r * .22);
    sfx.boom(r);
  },
  spark(x, y) { for (let i = 0; i < 3; i++) A.fx.push({ x, y, vx: rnd(-2, 2), vy: rnd(-3, 0), l: 10, m: 10, r: 2, c: '#fff3b0' }); },
  ring(x, y, r) { A.fx.push({ x, y, ring: 1, l: 20, m: 20, r }); },
  drawFx() {
    cx.globalCompositeOperation = 'lighter';
    for (const f of A.fx) {
      const k = f.l / f.m;
      if (f.ring) { cx.strokeStyle = 'rgba(255,230,160,' + k + ')'; cx.lineWidth = 3; cx.beginPath(); cx.arc(f.x, f.y, f.r * (1 + (1 - k) * 1.6), 0, 7); cx.stroke(); }
      else { cx.fillStyle = f.c; cx.globalAlpha = Math.min(1, k * 1.5); cx.beginPath(); cx.arc(f.x, f.y, f.r * (.4 + k * .6), 0, 7); cx.fill(); cx.globalAlpha = 1; }
    }
    cx.globalCompositeOperation = 'source-over';
  },
  text(s, x, y, size, col, align = 'left', base = 'top') {
    cx.font = size + 'px "Black Han Sans",sans-serif'; cx.textAlign = align; cx.textBaseline = base;
    cx.fillStyle = 'rgba(0,20,40,.55)'; cx.fillText(s, x + 2, y + 2);
    cx.fillStyle = col; cx.fillText(s, x, y);
  },
  small(s, x, y, col = '#fff', align = 'left') {
    cx.font = '13px "Noto Sans KR",sans-serif'; cx.textAlign = align; cx.textBaseline = 'top';
    cx.fillStyle = 'rgba(0,20,40,.55)'; cx.fillText(s, x + 1, y + 1);
    cx.fillStyle = col; cx.fillText(s, x, y);
  },
  end(score, msg) {
    if (A.mode !== 'play') return;
    A.mode = 'over';
    const id = cur.id, nb = score > (bests[id] || 0);
    if (nb) { bests[id] = Math.floor(score); saveBests(); }
    setTimeout(() => {
      if (A.mode !== 'over') return;
      ovt.textContent = '게임 끝';
      ovm.textContent = A.num(score) + '점 · ' + msg + (nb ? ' — 새 최고 기록!' : '');
      go.textContent = '다시 출격'; ov.hidden = false;
    }, 900);
  }
};

/* ---------- 최고 점수 ---------- */
let bests = {};
try { bests = JSON.parse(localStorage.getItem('sky-bests') || '{}') || {}; const old = +localStorage.getItem('sky-best'); if (old > (bests.shooter || 0)) bests.shooter = old; } catch (e) {}
function saveBests() { try { localStorage.setItem('sky-bests', JSON.stringify(bests)); } catch (e) {} showBests(); }
function showBests() {
  $('bests').innerHTML = A.games.map(g => `<li class="${g === cur ? 'on' : ''}"><span>${g.name}</span><b>${A.num(bests[g.id] || 0)}</b></li>`).join('');
}

/* ---------- 게임 전환 ---------- */
let cur = null;
function select(id) {
  const g = A.games.find(x => x.id === id) || A.games[0];
  if (g === cur) return;
  cur = g; A.W = g.w; A.H = g.h;
  cv.width = g.w * dpr; cv.height = g.h * dpr; cx.setTransform(dpr, 0, 0, dpr, 0, 0);
  stage.style.setProperty('--ar', g.w / g.h);
  stage.style.setProperty('--mw', g.w > g.h ? '900px' : '560px');
  A.mode = 'title'; A.fx = []; A.shake = 0; A.flash = 0; A.banner.t = 0; A.K = {};
  g.init();
  ovt.textContent = g.name; ovm.textContent = g.intro; go.textContent = '출격하기'; ov.hidden = false;
  act.hidden = !g.action; if (g.action) act.textContent = g.action.label;
  for (const b of document.querySelectorAll('#tabs button')) b.setAttribute('aria-pressed', b.dataset.id === g.id);
  $('iname').textContent = g.name; $('idesc').textContent = g.desc;
  $('ictl').innerHTML = g.controls.map(([k, v]) => `<dt>${k}</dt><dd>${v}</dd>`).join('');
  showBests();
  if (location.hash.slice(1) !== g.id) location.hash = g.id;
}
function start() { audio(); A.fx = []; A.shake = 0; A.flash = 0; A.banner.t = 0; cur.init(); A.mode = 'play'; ov.hidden = true; cur.start?.(); }
function pause() {
  if (A.mode === 'play') { A.mode = 'pause'; ovt.textContent = '일시정지'; ovm.textContent = '준비되면 계속하세요.'; go.textContent = '계속하기'; ov.hidden = false; }
  else if (A.mode === 'pause') { A.mode = 'play'; ov.hidden = true; }
}
go.onclick = () => { if (A.mode === 'pause') pause(); else start(); };
act.onclick = () => { audio(); if (A.mode === 'play') cur.action?.fn(); };
$('pause').onclick = pause;
$('snd').onclick = () => { muted = !muted; $('snd').textContent = muted ? '소리 꺼짐' : '소리 켜짐'; audio(); };

/* ---------- 입력 ---------- */
addEventListener('keydown', e => {
  if (A.mode === 'play' && /^(Arrow|Space)/.test(e.code)) e.preventDefault();
  if (e.repeat && A.K[e.code]) return;
  A.K[e.code] = true;
  if (e.code === 'KeyP' || e.code === 'Escape') return pause();
  if (A.mode === 'play') cur.key?.(e.code);
  else if ((e.code === 'Enter' || e.code === 'Space') && !ov.hidden && document.activeElement !== go && !(document.activeElement instanceof HTMLButtonElement)) { e.preventDefault(); go.click(); }
});
addEventListener('keyup', e => { A.K[e.code] = false; });
addEventListener('blur', () => { A.K = {}; A.ptr.down = false; if (A.mode === 'play') pause(); });
document.addEventListener('visibilitychange', () => { if (document.hidden && A.mode === 'play') pause(); });
function pos(e) { const r = cv.getBoundingClientRect(); return { x: (e.clientX - r.left) / r.width * A.W, y: (e.clientY - r.top) / r.height * A.H }; }
let downAt = 0, downPos = null;
cv.addEventListener('pointerdown', e => {
  if (A.mode !== 'play') return;
  audio(); cv.setPointerCapture(e.pointerId);
  const q = pos(e); Object.assign(A.ptr, q, { down: true, type: e.pointerType });
  downAt = performance.now(); downPos = q; cur.pointer?.('down', A.ptr);
});
cv.addEventListener('pointermove', e => { const q = pos(e); A.ptr.x = q.x; A.ptr.y = q.y; if (A.ptr.down && A.mode === 'play') cur.pointer?.('move', A.ptr); });
function up() {
  if (!A.ptr.down) return;
  A.ptr.down = false;
  if (A.mode !== 'play') return;
  cur.pointer?.('up', A.ptr);
  if (downPos && performance.now() - downAt < 260 && Math.hypot(A.ptr.x - downPos.x, A.ptr.y - downPos.y) < 14) cur.tap?.();
}
cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up);

/* ---------- 반복 ---------- */
let last = performance.now(), acc = 0;
function loop(ts) {
  acc += Math.min(100, ts - last); last = ts;
  while (acc >= 1000 / 60) {
    acc -= 1000 / 60;
    if (A.mode === 'play' || A.mode === 'over') {
      cur.update();
      for (const f of A.fx) { f.l--; if (!f.ring) { f.x += f.vx; f.y += f.vy; f.vx *= .95; f.vy *= .95; } }
      A.fx = A.fx.filter(f => f.l > 0);
      A.shake = A.shake > .3 ? A.shake * .88 : 0;
      if (A.flash > 0) A.flash -= .04;
      if (A.banner.t > 0) A.banner.t--;
    } else if (A.mode === 'title') cur.idle?.();
  }
  cx.save();
  if (A.shake) cx.translate(rnd(-A.shake, A.shake), rnd(-A.shake, A.shake));
  cur.draw();
  cx.restore();
  if (A.mode !== 'title') {
    cur.hud?.();
    if (A.banner.t > 0) {
      cx.globalAlpha = Math.min(1, A.banner.t / 30);
      const size = Math.min(38, A.W / (A.banner.txt.length * .8));
      cx.font = size + 'px "Black Han Sans",sans-serif'; cx.textAlign = 'center'; cx.textBaseline = 'middle';
      cx.fillStyle = '#ff4d3d'; cx.fillText(A.banner.txt, A.W / 2 + 3, A.H * .38 + 3);
      cx.fillStyle = '#ffd23f'; cx.fillText(A.banner.txt, A.W / 2, A.H * .38);
      cx.globalAlpha = 1;
    }
    if (A.flash > 0) { cx.fillStyle = 'rgba(255,255,255,' + A.flash + ')'; cx.fillRect(0, 0, A.W, A.H); }
  }
  requestAnimationFrame(loop);
}

A.boot = () => {
  $('tabs').innerHTML = A.games.map(g => `<button type="button" class="alt" data-id="${g.id}" aria-pressed="false">${g.name}<small>${g.tag}</small></button>`).join('');
  for (const b of document.querySelectorAll('#tabs button')) b.onclick = () => select(b.dataset.id);
  addEventListener('hashchange', () => select(location.hash.slice(1)));
  const run = d => {
    for (const [k, v] of Object.entries((d && d.best) || {})) if (+v > (bests[k] || 0)) bests[k] = +v;
    select(location.hash.slice(1) || (d && d.game) || A.games[0].id);
    requestAnimationFrame(loop);
  };
  window.claude?.hot?.snapshot?.(() => ({ best: bests, game: cur && cur.id }));
  window.claude?.hot?.ready ? window.claude.hot.ready(run) : run(window.claude?.hot?.data ?? {});
};
})();
