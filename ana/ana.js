/* AnA. 亞納蓋尼西｜工作坊 AI 導覽助理
 * 全身 3D、可用滑鼠或手指拖曳到畫面任何位置；跟著導覽飛進各工作區並做出對應動作；
 * 用自然語言對話導覽。在 Claude 上開啟時由 Claude 理解問題，其他地方使用內建的中文意圖辨識。 */
(function () {
'use strict';
const A = window.AETHER, E3 = window.AnA3D;
if (!A || !E3) return;

const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const STORE = 'aetheris.ana.v1';
const PAD = { l: 84, r: 84, t: 74, b: 26 };
const strip = s => String(s || '').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
const $q = (el, s) => el.querySelector(s);
const SUMMARY = A.STOPS.length - 1;

/* ---------- DOM ---------- */
const root = document.createElement('div');
root.className = 'ana'; root.id = 'ana';
root.innerHTML = `<span class="ana-shadow" aria-hidden="true"></span>
<canvas class="ana-gl" aria-hidden="true"></canvas>
<img class="ana-still" src="ana/ana-still.webp" alt="" hidden>
<canvas class="ana-fx" aria-hidden="true"></canvas>
<button type="button" class="ana-hit" aria-label="AI 助理 AnA.：點一下開啟對話，可拖曳到任何位置" aria-expanded="false" aria-controls="anaChat"></button>
<span class="ana-pin" aria-hidden="true" hidden><svg viewBox="0 0 16 16"><path d="M9.6 1.8 14.2 6.4l-2.1.6-2.5 2.5.3 3-1.5 1.5-2.6-2.6L3 14.2l-1.2-.1-.1-1.2 2.8-2.8-2.6-2.6 1.5-1.5 3 .3L8.9 3.9z" fill="currentColor"/></svg></span>`;
const bubble = document.createElement('div');
bubble.className = 'ana-bubble'; bubble.setAttribute('role', 'status'); bubble.hidden = true;
const chat = document.createElement('section');
chat.className = 'ana-chat'; chat.id = 'anaChat'; chat.hidden = true;
chat.setAttribute('role', 'dialog'); chat.setAttribute('aria-label', '與 AI 助理 AnA. 對話');
chat.innerHTML = `<header class="ana-h"><img src="ana/ana-avatar.webp" alt="" width="40" height="40"><div><b>AnA. 亞納蓋尼西</b><small id="anaMode">AI 導覽助理</small></div>
<button type="button" class="ana-hb" data-ana="rest" aria-label="收起 AnA.">收起</button><button type="button" class="ana-hb ana-x" data-ana="close" aria-label="關閉對話"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M4 4l8 8M12 4l-8 8" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"/></svg></button></header>
<div class="ana-log" role="log" aria-live="polite"></div>
<div class="ana-chips"></div>
<form class="ana-form"><label class="ana-sr" for="anaIn">跟 AnA. 說想去哪裡</label><input id="anaIn" type="text" autocomplete="off" enterkeyhint="send" maxlength="200" placeholder="例如：帶我去看台電時光機"><button type="submit" aria-label="送出"><svg viewBox="0 0 16 16" aria-hidden="true"><path d="M2.5 8h10M8.5 3.5 13 8l-4.5 4.5" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round"/></svg></button></form>`;
const call = document.createElement('button');
call.type = 'button'; call.className = 'ana-call'; call.hidden = true;
call.innerHTML = '<img src="ana/ana-avatar.webp" alt="" width="30" height="30"><span>呼叫 AnA.</span>';
document.body.append(root, bubble, chat, call);

const glc = $q(root, '.ana-gl'), fxc = $q(root, '.ana-fx'), still = $q(root, '.ana-still'), hit = $q(root, '.ana-hit'), pin = $q(root, '.ana-pin');
const log = $q(chat, '.ana-log'), chipsEl = $q(chat, '.ana-chips'), form = $q(chat, '.ana-form'), input = $q(chat, '#anaIn');

/* ---------- model ---------- */
const rig = E3.rig({ zoom: 1.1, pitch: .1 });
const F = E3.fx();
let R = null;
try { R = E3.renderer(glc); } catch (e) { R = null; }
if (!R) { still.hidden = false; root.classList.add('no-gl'); }
const fctx = fxc.getContext('2d');
let D = { W: 136, H: 170 }, dpr = 1, feetY = 150, headY = 40;
rig.onFx = (type, v) => { const p = E3.project(rig.pose, v, D.W, D.H); F.spawn(type, p.x + PAD.l, p.y + PAD.t, A.isMobile ? .8 : 1); };

function measure() {
  D = A.isMobile ? { W: 100, H: 125 } : { W: 136, H: 170 };
  dpr = Math.min(window.devicePixelRatio || 1, 1.5);
  const rest = Object.assign({}, rig.pose, { yaw: 0, lean: 0, jump: 0, time: 0, walk: 0 });
  feetY = E3.project(rest, [0, -1.06, 0], D.W, D.H).y;
  headY = E3.project(rest, [0, .55, .2], D.W, D.H).y;
  Object.assign(glc.style, { left: PAD.l + 'px', top: PAD.t + 'px', width: D.W + 'px', height: D.H + 'px' });
  Object.assign(still.style, { left: PAD.l + 'px', top: PAD.t + 'px', width: D.W + 'px', height: D.H + 'px' });
  const fw = D.W + PAD.l + PAD.r, fh = D.H + PAD.t + PAD.b;
  root.style.width = fw + 'px'; root.style.height = fh + 'px';
  fxc.width = Math.round(fw * dpr); fxc.height = Math.round(fh * dpr); fxc.style.width = fw + 'px'; fxc.style.height = fh + 'px';
  Object.assign(hit.style, { left: (PAD.l + D.W * .17) + 'px', top: (PAD.t + D.H * .08) + 'px', width: (D.W * .66) + 'px', height: (feetY - D.H * .08) + 'px' });
  const sh = $q(root, '.ana-shadow'); Object.assign(sh.style, { left: (PAD.l + D.W * .22) + 'px', top: (PAD.t + feetY - 7) + 'px', width: (D.W * .56) + 'px' });
  Object.assign(pin.style, { left: (PAD.l + D.W * .78) + 'px', top: (PAD.t + feetY - 18) + 'px' });
  if (R) R.size(D.W * dpr, D.H * dpr);
}

/* ---------- position: the anchor is the point between AnA.'s feet ---------- */
let anchor = { x: -999, y: -999 }, pinned = false, flight = null, shown = false;
function clampAnchor(x, y) {
  const minX = D.W / 2 + 4, maxX = innerWidth - D.W / 2 - 4;
  const minY = feetY + 4, maxY = innerHeight - (D.H - feetY) - 2;
  return { x: clamp(x, minX, Math.max(minX, maxX)), y: clamp(y, minY, Math.max(minY, maxY)) };
}
function apply() {
  root.style.transform = `translate3d(${Math.round(anchor.x - D.W / 2 - PAD.l)}px,${Math.round(anchor.y - feetY - PAD.t)}px,0)`;
  if (!bubble.hidden) placeBubble();
  if (!chat.hidden) placeChat();
}
function place(x, y) { anchor = clampAnchor(x, y); apply(); }
function save() { try { localStorage.setItem(STORE, JSON.stringify({ pinned, fx: anchor.x / innerWidth, fy: anchor.y / innerHeight })); } catch (e) {} }
function load() { try { return JSON.parse(localStorage.getItem(STORE) || 'null'); } catch (e) { return null; } }
function homeSpot() { const L = A.layout(); return { x: innerWidth - D.W / 2 - (A.isMobile ? 4 : 22), y: L.top + feetY + (A.isMobile ? 4 : 12) }; }
function zoneSpot(r, z) {
  if (A.isMobile) return { x: r.right - D.W / 2 + 6, y: r.bottom - 2 };
  const z0 = A.ZONES[z], inset = Math.min(40, r.width * .04);
  return z0 && z0.side === 'right' ? { x: r.left + D.W / 2 + inset, y: r.bottom - r.height * .03 } : { x: r.right - D.W / 2 - inset, y: r.bottom - r.height * .03 };
}
function followSpot() {
  const s = A.STOPS[A.cur], r = s && s.zone ? A.closeupRect() : null;
  return r ? zoneSpot(r, s.zone) : homeSpot();
}
const ease = p => p < .5 ? 4 * p * p * p : 1 - Math.pow(-2 * p + 2, 3) / 2;
function flyTo(spot, done) {
  const to = clampAnchor(spot.x, spot.y), from = Object.assign({}, anchor);
  if (flight) { cancelAnimationFrame(flight.raf); flight = null; }
  const dx = to.x - from.x, dy = to.y - from.y, dist = Math.hypot(dx, dy);
  if (reduce || dist < 6 || from.x < -500) { place(to.x, to.y); if (done) done(); return; }
  const dur = clamp(420 + dist * .85, 520, 1350), arc = Math.min(90, dist * .25), t0 = performance.now();
  rig.stop(); rig.state('fly', { dir: Math.sign(dx) * Math.min(1, Math.abs(dx) / 160) });
  root.classList.add('flying');
  flight = { raf: 0 };
  const step = now => {
    const p = clamp((now - t0) / dur, 0, 1), e = ease(p);
    place(from.x + dx * e, from.y + dy * e - Math.sin(Math.PI * p) * arc);
    if (p < 1) { flight.raf = requestAnimationFrame(step); return; }
    flight = null; root.classList.remove('flying');
    if (rig.stateName === 'fly') rig.state(null);
    if (done) done(); else rig.play('drop');
  };
  flight.raf = requestAnimationFrame(step);
}

/* ---------- what AnA. says and does at each stop ---------- */
const ZLINE = { 1: '中央指揮工作站，AI 工具都從這裡調度！', 2: '模型實驗區：先拆題、再推演……有了！', 3: '視覺創作區，我也來畫一筆！', 4: '文案企劃區，重點我幫你記下來。',
  5: '遊戲開發區，先試玩一局！', 6: '網站開發區，敲幾行程式碼。', 7: '3D 列印區，工具夾出動！', 8: '展示發表區，換我上台簡報！', 9: '生活支援區，先來杯咖啡。' };
let greeted = false;
function perform(i) {
  const s = A.STOPS[i]; if (!s) return;
  idleT = 0;
  if (s.zone) { rig.play('z' + s.zone); say(ZLINE[s.zone], `${s.no}｜${strip(s.title)}`); }
  else if (s.kind === 'summary') { rig.play('cheer'); say('全部逛完了，一起慶祝！', '想重看哪一站，跟我說就好'); }
  else { rig.play('greet'); say(greeted ? '回到入口大廳囉。' : '嗨，我是 AnA.！', greeted ? '想去哪一區，點我告訴我' : '點我聊天，或把我拖到任何地方'); greeted = true; }
}

/* ---------- speech bubble ---------- */
let bubbleTimer = 0;
function say(line, sub) {
  if (!chat.hidden || root.classList.contains('off')) return;
  bubble.textContent = '';
  const b = document.createElement('b'); b.textContent = line; bubble.append(b);
  if (sub) { const sm = document.createElement('small'); sm.textContent = sub; bubble.append(sm); }
  bubble.hidden = false; bubble.classList.remove('show'); placeBubble();
  requestAnimationFrame(() => bubble.classList.add('show'));
  clearTimeout(bubbleTimer); bubbleTimer = setTimeout(hideBubble, 5200);
}
function hideBubble() { clearTimeout(bubbleTimer); bubble.classList.remove('show'); bubble.hidden = true; }
function placeBubble() {
  const bw = bubble.offsetWidth, bh = bubble.offsetHeight, topY = anchor.y - feetY + D.H * .04;
  let x = clamp(anchor.x - bw / 2, 8, innerWidth - bw - 8), y = topY - bh - 6;
  bubble.classList.toggle('below', y < A.layout().top + 4);
  if (y < A.layout().top + 4) y = anchor.y + 8;
  bubble.style.left = x + 'px'; bubble.style.top = y + 'px';
  bubble.style.setProperty('--tx', clamp(anchor.x - x, 16, bw - 16) + 'px');
}
bubble.addEventListener('click', () => { hideBubble(); openChat(); });

/* ---------- drag with mouse or finger ---------- */
let drag = null, justDragged = false;
hit.addEventListener('pointerdown', e => {
  if (e.button > 0) return;
  e.preventDefault(); e.stopPropagation();
  try { hit.setPointerCapture(e.pointerId); } catch (er) {}
  drag = { id: e.pointerId, sx: e.clientX, sy: e.clientY, ox: anchor.x - e.clientX, oy: anchor.y - e.clientY, moved: false, lx: e.clientX, lt: performance.now(), vx: 0 };
});
hit.addEventListener('pointermove', e => {
  if (!drag || e.pointerId !== drag.id) return;
  if (!drag.moved && Math.hypot(e.clientX - drag.sx, e.clientY - drag.sy) > 6) {
    drag.moved = true; if (flight) { cancelAnimationFrame(flight.raf); flight = null; root.classList.remove('flying'); }
    rig.stop(); rig.state('drag', { vx: 0 }); hideBubble(); root.classList.add('dragging');
  }
  if (!drag.moved) return;
  const now = performance.now(), dt = Math.max(1, now - drag.lt);
  drag.vx = drag.vx * .7 + ((e.clientX - drag.lx) / dt * 1000) * .3; drag.lx = e.clientX; drag.lt = now;
  place(e.clientX + drag.ox, e.clientY + drag.oy); rig.state('drag', { vx: drag.vx });
});
function endDrag(e, cancel) {
  if (!drag || (e && e.pointerId !== drag.id)) return;
  const moved = drag.moved; drag = null;
  if (moved) {
    justDragged = true; setTimeout(() => { justDragged = false; }, 50);
    root.classList.remove('dragging'); rig.state(null); rig.play('drop'); idleT = 0;
    pinned = true; pin.hidden = false; save(); renderChips();
  }
}
hit.addEventListener('pointerup', e => endDrag(e));
hit.addEventListener('pointercancel', e => endDrag(e, true));
hit.addEventListener('click', e => { e.stopPropagation(); if (justDragged) return; chat.hidden ? openChat() : closeChat(); });
hit.addEventListener('keydown', e => {
  const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
  if (!k) return;
  e.preventDefault(); e.stopPropagation();
  const st = e.shiftKey ? 48 : 14; place(anchor.x + k[0] * st, anchor.y + k[1] * st);
  pinned = true; pin.hidden = false; save(); renderChips();
});
// keep the page's own shortcuts (arrows, space, Esc) from firing while AnA.'s controls have focus
[root, chat].forEach(el => el.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !chat.hidden) { e.preventDefault(); closeChat(); }
  e.stopPropagation();
}));

/* head follows the mouse */
let lookIdle = 0;
addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || drag) return;
  const hx = anchor.x, hy = anchor.y - feetY + headY;
  rig.look(-(e.clientX - hx) / 380, -(e.clientY - hy) / 320); lookIdle = 0;
}, { passive: true });

/* ---------- render loop ---------- */
let last = performance.now(), acc = 0, idleT = 0, nextIdle = 6 + Math.random() * 4, lastIdle = '';
function frame(now) {
  const dt = Math.min(.1, (now - last) / 1000); last = now;
  if (!document.hidden && shown && !root.classList.contains('off')) {
    lookIdle += dt; if (lookIdle > 2.5) rig.look(0, 0);
    if (!rig.busy() && !drag && !flight && document.activeElement !== input) {
      idleT += dt;
      if (!reduce && idleT > nextIdle) {
        const pool = E3.IDLE.filter(n => n !== lastIdle); lastIdle = pool[Math.floor(Math.random() * pool.length)];
        rig.play(lastIdle); idleT = 0; nextIdle = 7 + Math.random() * 6;
      }
    }
    acc += dt;
    if (acc >= 1 / 30 || reduce) {
      rig.update(reduce ? 1 / 30 : acc); F.update(acc); acc = 0;
      if (R) R.render(rig.pose);
      else still.style.transform = `translateY(${(-rig.pose.jump * 40).toFixed(1)}px) rotate(${(-rig.pose.lean * 30).toFixed(1)}deg)`;
      fctx.setTransform(dpr, 0, 0, dpr, 0, 0); fctx.clearRect(0, 0, fxc.width, fxc.height); if (F.count) F.draw(fctx, 1);
      root.style.setProperty('--lift', (rig.pose.jump * 40 + (flight || drag ? 18 : 0)).toFixed(1));
    }
  }
  requestAnimationFrame(frame);
}

/* ---------- follow the tour ---------- */
addEventListener('aether:go', e => {
  hideBubble();
  const s = A.STOPS[e.detail.i];
  if (!pinned && !s.zone && shown) setTimeout(() => { if (!pinned && A.cur === e.detail.i && !drag) flyTo(homeSpot()); }, 500);
});
addEventListener('aether:arrive', e => {
  const s = A.STOPS[e.detail.i];
  if (!shown) show();
  if (!s.zone) setTimeout(() => { if (A.cur === e.detail.i) perform(e.detail.i); }, pinned ? 200 : 700);
});
addEventListener('aether:closeup', e => {
  const i = A.cur, s = A.STOPS[i]; if (!s || s.zone !== e.detail.z) return;
  if (!shown) show();
  if (pinned || drag) { perform(i); return; }
  flyTo(zoneSpot(e.detail.rect, s.zone), () => { rig.play('drop'); setTimeout(() => { if (A.cur === i) perform(i); }, 380); });
});
function show() {
  shown = true; measure();
  const sv = load();
  if (sv && sv.pinned) { pinned = true; pin.hidden = false; place(sv.fx * innerWidth, sv.fy * innerHeight); }
  else { const h = followSpot(); place(h.x, h.y); }
  root.classList.add('on'); renderChips();
}
let rsT = 0;
addEventListener('resize', () => {
  clearTimeout(rsT);
  rsT = setTimeout(() => {
    if (!shown) return;
    const fx = anchor.x / (root._vw || innerWidth), fy = anchor.y / (root._vh || innerHeight);
    measure();
    if (pinned) place(fx * innerWidth, fy * innerHeight); else { const h = followSpot(); place(h.x, h.y); }
    root._vw = innerWidth; root._vh = innerHeight;
  }, 160);
});

/* ---------- rest / call back ---------- */
function rest() { closeChat(); hideBubble(); root.classList.add('off'); call.hidden = false; call.focus({ preventScroll: true }); }
call.addEventListener('click', e => { e.stopPropagation(); call.hidden = true; root.classList.remove('off'); rig.play('greet'); hit.focus({ preventScroll: true }); });

/* ---------- chat ---------- */
const history = [];
let welcomed = false, busy = false;
function openChat() {
  hideBubble();
  chat.hidden = false; hit.setAttribute('aria-expanded', 'true'); placeChat();
  if (!welcomed) {
    welcomed = true;
    addMsg('ana', '嗨！我是 AnA.（亞納蓋尼西），這間工作坊的 AI 導覽助理。想去哪一區、想看哪個作品，直接告訴我就好，例如「帶我去看台電時光機」或「下一站」。也可以把我拖到畫面上任何地方。');
    rig.play('greet');
  }
  renderChips();
  if (!A.isMobile) input.focus({ preventScroll: true });
}
function closeChat() { if (chat.hidden) return; chat.hidden = true; hit.setAttribute('aria-expanded', 'false'); if (rig.stateName === 'listen' || rig.stateName === 'talk') rig.state(null); }
function placeChat() {
  if (A.isMobile) { chat.style.left = ''; chat.style.top = ''; return; }
  const w = chat.offsetWidth || 340, h = chat.offsetHeight || 420, L = A.layout();
  const leftSide = anchor.x > innerWidth / 2;
  let x = leftSide ? anchor.x - D.W / 2 - w + 6 : anchor.x + D.W / 2 - 6;
  x = clamp(x, 10, innerWidth - w - 10);
  let y = clamp(anchor.y - feetY - 10, L.top + 8, Math.max(L.top + 8, innerHeight - h - L.bottom - 6));
  chat.style.left = x + 'px'; chat.style.top = y + 'px';
}
chat.addEventListener('click', e => {
  e.stopPropagation();
  const b = e.target.closest('[data-ana]'); if (!b) return;
  const k = b.dataset.ana;
  if (k === 'close') { closeChat(); hit.focus({ preventScroll: true }); }
  else if (k === 'rest') rest();
  else if (k === 'say') send(b.dataset.text || b.textContent);
  else if (k === 'go') { const i = +b.dataset.i; A.go(i, b.dataset.tab || null); collapseOnMobile(); }
});
chat.addEventListener('pointerdown', e => e.stopPropagation());
form.addEventListener('submit', e => { e.preventDefault(); e.stopPropagation(); const t = input.value.trim(); if (!t) return; input.value = ''; send(t); });
input.addEventListener('focus', () => { if (!rig.busy()) rig.state('listen'); });
input.addEventListener('blur', () => { if (rig.stateName === 'listen') rig.state(null); });

function addMsg(role, text, acts) {
  const m = document.createElement('div'); m.className = 'msg msg-' + role;
  const p = document.createElement('p'); p.textContent = text; m.append(p);
  if (acts && acts.length) {
    const box = document.createElement('div'); box.className = 'acts';
    acts.forEach(a => {
      let el;
      if (a.href) { el = document.createElement('a'); el.href = a.href; el.target = '_blank'; el.rel = 'noopener'; }
      else { el = document.createElement('button'); el.type = 'button'; el.dataset.ana = a.go != null ? 'go' : 'say'; if (a.go != null) { el.dataset.i = a.go; if (a.tab) el.dataset.tab = a.tab; } if (a.text) el.dataset.text = a.text; }
      el.textContent = a.label; box.append(el);
    });
    m.append(box);
  }
  log.append(m); log.scrollTop = log.scrollHeight; if (!chat.hidden) placeChat();
  history.push({ role: role === 'me' ? 'user' : 'assistant', content: text }); if (history.length > 12) history.shift();
  if (role === 'ana') { const dur = clamp(text.length * 55, 900, 3200); if (!rig.act && rig.stateName !== 'fly') { rig.state('talk'); setTimeout(() => { if (rig.stateName === 'talk') rig.state(null); }, dur); } }
  return m;
}
function renderChips() {
  const base = A.cur === 0 ? ['帶我逛一圈', '有哪些區域？', '看看商標設計'] : ['這一站在講什麼？', '下一站', A.auto ? '暫停導覽' : '帶我逛一圈'];
  if (pinned) base.push('回到導覽位置');
  chipsEl.textContent = '';
  base.forEach(t => { const b = document.createElement('button'); b.type = 'button'; b.dataset.ana = 'say'; b.textContent = t; chipsEl.append(b); });
}
addEventListener('aether:go', () => renderChips());
addEventListener('aether:auto', () => renderChips());
function collapseOnMobile() { if (A.isMobile) setTimeout(closeChat, 900); }

/* ---------- understanding: built-in Chinese intent matching ---------- */
const normz = s => String(s || '').toLowerCase().replace(/臺/g, '台').replace(/[\s，。！？、,.!?~～「」『』"'：:；;（）()【】\-_/]/g, '');
const ALIAS = [
  ['entrance', ['入口', '大廳', '首頁', '起點', '門口', '回到開頭']],
  ['toolbox', ['ai工具', '工具入門', '工具箱', 'suno', 'prezi', 'chatpdf', 'notebooklm', '中央指揮', '指揮工作站', '指揮站', '指揮區']],
  ['prompt', ['prompt', '提示詞', '提示工程', '研究指令', '專業指令', '普通提問', '文案寫作', '編輯企劃', '文案區', '寫作區', '文案']],
  ['research', ['chatgpt', 'gemini', '角色扮演', '多模型', '多ai', 'ai研究', '模型實驗', '研究與模型', '實驗區']],
  ['web', ['世德介紹', '世德網站', '世德工業研究', '企業研究', '互動網站', 'pdf到互動', '網站開發', '系統整合', '網站區', '世德工業'], null, 'sumeeko_analysis'],
  ['factory', ['職涯app', '2.5d', '機台安全', '3d列印', '原型製作', '列印區', '3d區']],
  ['sumeeko', ['sumeeko', '智慧工廠', '遊戲開發', '互動設計', '遊戲區', '線上互動', '遊戲']],
  ['garden', ['劉虔瑋', '財富花園', 'wealthgarden', '生活與設施', '生活區', '設施支援', '咖啡', '理財'], 'tg', 'garden'],
  ['garden', ['短影音企劃', '測試影片', 'markus', '角色設定'], 'tv'],
  ['garden', ['釀字', '煙波', 'brewink', '台酒', '墨水'], 'tb', 'brewink'],
  ['garden', ['應用案例'], 'tk'],
  ['press', ['夏承樟', '蒸汽印刷', '印刷機', '訂單管理', '訂單系統', '視覺創作', '插畫', '繪製區', '視覺區'], 'hs', 'steam'],
  ['press', ['智學羅盤', 'ai智學', '羅盤', '備課'], 'hc', 'compass'],
  ['ritual', ['吳俊傑', '心智模型', '孫武', '拿破崙', '陸軍棋', '軍棋', '對弈', '下棋', '展示交流', '發表區', '展示區']],
  ['ritual', ['潘淑君', '熊貓的釀酒莊園', '釀酒莊園', '熊貓莊園', '音樂餐酒館', '餐酒館', 'pandaestate', '熊貓'], null, 'panda'],
  ['jim', ['徐嘉敬', '阿美', 'jim', 'youtube', '世德短影音', 'vlog', '短影音'], 'j2'],
  ['jim', ['youtube匯入', '匯入notebooklm'], 'j1'],
  ['web', ['台電', '台灣電力', '時光機', '時光巡禮', '電力發展', '電力史', '喬納森', '電力'], null, 'taipower'],
  ['summary', ['總結', '學習總結', '結論', '收穫', '學到什麼', '學習心得']]
];
const STOP_LINK = { web: 'sumeeko_analysis', sumeeko: 'sumeeko', garden: 'garden', press: 'steam' };
const idx = id => A.STOPS.findIndex(s => s.id === id);
function findTarget(n) {
  let best = null;
  ALIAS.forEach(([id, words, tab, link]) => words.forEach(w => { if (n.includes(w) && (!best || w.length > best.len)) best = { i: idx(id), tab: tab || null, link: link || STOP_LINK[id] || null, len: w.length }; }));
  if (best && best.i >= 0) return best;
  const circ = '①②③④⑤⑥⑦⑧⑨'.split('');
  let m = n.match(/第?([1-9])(號)?區/) || n.match(/zone([1-9])/);
  let z = m ? +m[1] : (circ.findIndex(c => n.includes(c)) + 1);
  if (z > 0) { const i = A.STOPS.findIndex(s => s.zone === z); if (i >= 0) return { i, tab: null, link: null, len: 1 }; }
  m = n.match(/第?0?([1-9]|1[0-9])(站|號站)/) || n.match(/step0?([1-9]|1[0-9])/);
  if (m) { const i = A.STOPS.findIndex(s => s.no && +s.no === +m[1]); if (i >= 0) return { i, tab: null, link: null, len: 1 }; }
  return null;
}
const CMD = [
  ['auto_off', /(停止|暫停|關掉|關閉|取消|不要)(自動)?(導覽|播放|輪播)|停下來|先停|stop/],
  ['auto_on', /自動(導覽|播放|輪播)|帶我(逛|走|看)(一圈|一遍|全部|所有|一下)|逛一圈|導覽一下|開始導覽|全部(看|逛)|從頭(看|逛|開始)|tour/],
  ['next', /下一(站|個|區|頁|步)|往下(一|走)|繼續|next/],
  ['prev', /上一(站|個|區|頁|步)|前一(站|個)|往回|previous|返回上/],
  ['brand', /商標|品牌|logo|標誌|註冊計畫/],
  ['fullscreen', /全螢幕|fullscreen/],
  ['sound_off', /(關|關閉|靜音|停止|關掉)(背景)?(音樂|聲音|音效)|靜音/],
  ['sound_on', /(開|打開|播放|開啟)(背景)?(音樂|聲音|音效)/],
  ['follow', /跟(著)?我|跟隨|回到導覽位置|回原位|回去原位|跟著導覽|解除固定|不要固定/],
  ['open', /(打開|開啟|連到|進入)(.*)(網站|網頁|連結|app|系統)|開網站|去網站/],
  ['whoami', /你是誰|你叫什麼|自我介紹|你的名字|介紹(一下)?你自己|ana是誰|亞納是誰|亞納蓋尼西是/],
  ['help', /怎麼(用|操作|導覽)|幫助|使用說明|help|你(可以|會|能)(做|幹|幫)?(什麼|甚麼|啥)|有什麼功能/],
  ['list', /(有)?哪些(區|站|作品|地方|成果|工作區)|目錄|地圖|所有(的)?(區|站|作品)|幾(站|區|個區|個站)|導覽路線|清單/],
  ['here', /(這|此)(裡|站|區|頁|個)(是|在|講|介紹)?(什麼|甚麼|啥|哪)|在講什麼|在說什麼|介紹(一下)?(這|此)|這是什麼|現在(在)?哪|我在哪/],
  ['act', /跳舞|轉圈|跳一下|表演|唱歌|哼歌|揮手|打招呼|睡覺|打瞌睡|伸懶腰|喝咖啡|畫畫|打電動|寫程式|做簡報|伸出工具/],
  ['hello', /^(嗨|哈囉|哈啰|你好|您好|hi|hello|hey|安安|早安|午安|晚安|ana)/],
  ['thanks', /謝謝|感謝|thank|讚|太棒|好棒|可愛|厲害/]
];
const WEAK = new Set(['here', 'help', 'list', 'hello', 'thanks', 'act', 'whoami']);
function understand(text) {
  const n = normz(text), target = findTarget(n);
  for (const [k, re] of CMD) {
    if (!re.test(n)) continue;
    if (k === 'open' && !(target && target.link)) continue;
    if (WEAK.has(k) && target) return { cmd: 'go', target, n };
    return { cmd: k, target, n };
  }
  if (target) return { cmd: 'go', target, n };
  return { cmd: null, n };
}
function bigrams(s) { const o = new Set(); for (let i = 0; i < s.length - 1; i++) o.add(s.slice(i, i + 2)); return o; }
const CORPUS = A.STOPS.map((s, i) => { const al = ALIAS.filter(a => idx(a[0]) === i).map(a => a[1].join('')).join(''); return bigrams(normz(strip(s.title) + strip(s.lead) + strip(s.why) + al + (s.zone ? A.ZONES[s.zone].name : ''))); });
function guess(n) {
  const q = bigrams(n); if (q.size < 2) return null;
  let best = -1, sc = 0;
  CORPUS.forEach((c, i) => { let k = 0; q.forEach(b => { if (c.has(b)) k++; }); const v = k / q.size; if (v > sc) { sc = v; best = i; } });
  return sc >= .34 ? best : null;
}

/* ---------- replies ---------- */
const stopName = i => { const s = A.STOPS[i]; return s.zone ? `${s.no}「${strip(s.title)}」` : (s.kind === 'summary' ? '「學習總結」' : '「入口大廳」'); };
function describe(i) {
  const s = A.STOPS[i];
  if (s.kind === 'cover') return '這裡是入口大廳：蒼穹創意科技工作坊是一間個人 AI 工作室，九個工作區放著 AI 研究、網站與 App、遊戲、角色設計和短影音等作品。說「帶我逛一圈」我就開始導覽。';
  if (s.kind === 'summary') return '這是最後的學習總結：從認識 AI、協作 AI、實踐 AI 到把 AI 帶進真實企業的四個階段。想重看哪一站都可以跟我說。';
  return `這裡是${A.ZONES[s.zone].name}，第 ${s.no} 站「${strip(s.title)}」。${strip(s.lead)}`;
}
function linkActs(i, linkKey) { const k = linkKey || STOP_LINK[A.STOPS[i] && A.STOPS[i].id]; return k && A.LINKS[k] ? [{ label: '開啟作品網站', href: A.LINKS[k] }] : []; }
const ACT_WORD = [[/跳舞|轉圈|跳一下|表演/, 'spin', '看我轉一圈！'], [/唱歌|哼歌/, 'hum', '啦啦啦～'], [/揮手|打招呼/, 'greet', '哈囉！'], [/睡覺|打瞌睡/, 'doze', '那我小睡一下……'],
  [/伸懶腰/, 'stretch', '伸——個——懶腰！'], [/喝咖啡/, 'z9', '咖啡時間！'], [/畫畫/, 'z3', '我來畫一筆！'], [/打電動/, 'z5', '來一局！'], [/寫程式/, 'z6', '敲敲程式碼。'], [/做簡報/, 'z8', '換我上台！'], [/伸出工具/, 'z7', '工具夾出動！']];

function run(u) {
  const t = u.target;
  switch (u.cmd) {
    case 'go': {
      if (t.i === A.cur) { if (t.tab) A.go(t.i, t.tab); return { say: '我們就在這裡喔！' + describe(t.i), acts: linkActs(t.i, t.link) }; }
      A.go(t.i, t.tab); collapseOnMobile();
      const s = A.STOPS[t.i];
      return { say: s.zone ? `好，帶你去${A.ZONES[s.zone].name}的第 ${s.no} 站「${strip(s.title)}」！` : `好，帶你去${stopName(t.i)}！`, acts: linkActs(t.i, t.link) };
    }
    case 'next': if (A.cur >= SUMMARY) return { say: '已經是最後一站囉，說「帶我逛一圈」可以從頭開始。' }; A.next(); collapseOnMobile(); return { say: `下一站：${stopName(A.cur)}。` };
    case 'prev': if (A.cur <= 0) return { say: '這裡是入口，前面沒有站了。' }; A.prev(); collapseOnMobile(); return { say: `回到上一站：${stopName(A.cur)}。` };
    case 'auto_on': A.setAuto(true); collapseOnMobile(); return { say: '自動導覽開始！每一站停留約 9 秒，想停下來就說「暫停」。' };
    case 'auto_off': A.setAuto(false); return { say: '好，導覽暫停。想繼續時說「下一站」或「帶我逛一圈」。' };
    case 'brand': A.brand(); return { say: '打開「品牌與商標」：星芒 A 的商標設計，還有商標註冊計畫書。' };
    case 'fullscreen': A.fullscreen(); return { say: '切換全螢幕。' };
    case 'sound_on': A.sound(true); return { say: '背景音樂開啟。' };
    case 'sound_off': A.sound(false); return { say: '已經靜音。' };
    case 'follow': pinned = false; pin.hidden = true; save(); renderChips(); { const h = followSpot(); flyTo(h); } return { say: '好，我回到導覽位置，之後會跟著你飛到每個工作區。' };
    case 'open': { const href = A.LINKS[t.link]; let ok = false; try { const w = window.open(href, '_blank'); if (w) { w.opener = null; ok = true; } } catch (e) {} if (t.i !== A.cur) A.go(t.i, t.tab); return { say: ok ? '已在新分頁開啟作品網站，這一站的介紹也幫你打開了。' : '作品網站在這裡：', acts: [{ label: '開啟作品網站', href }] }; }
    case 'whoami': rig.play('greet'); return { say: '我是 AnA.，全名亞納蓋尼西（Αναγέννηση，希臘文的「文藝復興」）。我是這間工作坊的 AI 導覽助理：會帶你逛九個工作區、介紹每一站，也會在每一區做不同的事，例如喝咖啡、打電動、伸出工具夾。' };
    case 'help': return { say: '你可以這樣跟我說：「帶我逛一圈」、「帶我去遊戲區」、「台電時光機在哪」、「這一站在講什麼」、「下一站」、「打開財富花園網站」、「看看商標設計」。也可以把我拖到任何位置，說「回到導覽位置」我就會再跟著你。' };
    case 'list': return { say: '工作坊共有 9 個工作區、10 站：工具入門（01–03）、智慧研究（04–06）、專案實作（07–10），最後是學習總結。想先去哪一區？',
      acts: Object.keys(A.ZONES).map(z => ({ label: A.ZONES[z].name, go: A.STOPS.findIndex(s => s.zone === +z) })) };
    case 'here': return { say: describe(A.cur), acts: linkActs(A.cur) };
    case 'act': { const hitA = ACT_WORD.find(a => a[0].test(u.n)); if (hitA) { rig.play(hitA[1]); return { say: hitA[2] }; } break; }
    case 'hello': rig.play('greet'); return { say: '哈囉！想去哪裡逛？可以說「帶我逛一圈」，或直接說想看的作品。' };
    case 'thanks': rig.play('cheer'); return { say: '不客氣！還想看什麼都可以叫我。' };
  }
  return null;
}
function fallback(n) {
  const g = guess(n);
  if (g != null) return { say: `你是想看${stopName(g)}嗎？`, acts: [{ label: '帶我去', go: g }] };
  rig.play('look');
  return { say: '這個我還不太懂。可以說「帶我去遊戲區」、「下一站」或「有哪些區域？」，我就知道怎麼帶路了。', acts: [{ label: '有哪些區域？', text: '有哪些區域？' }] };
}

/* ---------- Claude (only where the page runs inside Claude) ---------- */
let samplerP = null;
function sampler() {
  if (!samplerP) samplerP = (window.claude && typeof window.claude.use === 'function') ? Promise.resolve(window.claude.use('sample')).catch(() => null) : Promise.resolve(null);
  return samplerP;
}
sampler().then(s => { if (s) $q(chat, '#anaMode').textContent = 'AI 導覽助理・由 Claude 理解你的問題'; });
const ACTIONS_OK = ['next', 'prev', 'auto_on', 'auto_off', 'brand', 'fullscreen', 'follow'];
function siteMap() {
  return A.STOPS.map((s, i) => s.zone ? `${s.id}｜${A.ZONES[s.zone].name}｜${s.no} ${strip(s.title)}｜${strip(s.lead).slice(0, 70)}` : `${s.id}｜${s.kind === 'cover' ? '入口大廳' : '學習總結'}`).join('\n');
}
async function askClaude(text, sample) {
  const convo = history.slice(-7, -1).map(h => `${h.role === 'user' ? '使用者' : 'AnA.'}：${h.content}`).join('\n');
  const prompt = `你是「蒼穹創意科技工作坊」網站的 AI 導覽助理 AnA.（亞納蓋尼西，Αναγέννηση），一個可愛、熱心的小機器人。請用繁體中文口語回覆，1 到 3 句，80 字以內。
只談這個網站與導覽；網站沒有的內容就說不知道，不要編造。
網站站點（id｜區域｜編號 標題｜重點）：
${siteMap()}
目前所在站：${A.STOPS[A.cur].id}
可執行動作：${ACTIONS_OK.join(', ')}（brand 打開品牌與商標視窗；follow 讓 AnA. 回到導覽位置）
使用者想去某站或想看某作品時，把 go 設為該站 id；只想聊天就設為 null。
${convo ? '先前對話：\n' + convo + '\n' : ''}使用者：${text}
只輸出 JSON：{"say":"回覆文字","go":"站點 id 或 null","action":"上列動作之一或 null"}`;
  const ac = new AbortController(); const to = setTimeout(() => ac.abort(), 25000);
  try {
    let v = null;
    try { v = await sample.json(prompt, { modelTier: 'quick', cache: false, signal: ac.signal }); }
    catch (e) { if (e && (e.code === 'not_granted' || e.code === 'rate_limited')) throw e; const r = await sample(prompt, { modelTier: 'quick', cache: false, signal: ac.signal }); v = JSON.parse(String(r.text || '').replace(/^[^{]*/, '').replace(/[^}]*$/, '')); }
    return v && typeof v === 'object' ? v : null;
  } finally { clearTimeout(to); }
}
async function send(text) {
  if (busy) return;
  addMsg('me', text);
  if (rig.stateName === 'listen') rig.state(null);
  const u = understand(text);
  let r = u.cmd ? run(u) : null;
  if (r) { addMsg('ana', r.say, r.acts); return; }
  const sample = await sampler();
  if (sample) {
    busy = true; chat.classList.add('busy');
    const tip = document.createElement('div'); tip.className = 'msg msg-ana typing'; tip.setAttribute('aria-label', 'AnA. 正在想'); tip.innerHTML = '<i></i><i></i><i></i>'; log.append(tip); log.scrollTop = log.scrollHeight;
    rig.play('z2');
    try {
      const v = await askClaude(text, sample);
      tip.remove();
      if (v && typeof v.say === 'string' && v.say.trim()) {
        const gi = typeof v.go === 'string' ? idx(v.go) : -1, acts = [];
        if (gi >= 0 && gi !== A.cur) { A.go(gi); collapseOnMobile(); acts.push(...linkActs(gi)); }
        if (ACTIONS_OK.includes(v.action)) run({ cmd: v.action, n: '' });
        addMsg('ana', v.say.trim().slice(0, 240), acts);
      } else { const f = fallback(u.n); addMsg('ana', f.say, f.acts); }
    } catch (e) {
      tip.remove();
      if (e && e.code === 'not_granted') { samplerP = Promise.resolve(null); $q(chat, '#anaMode').textContent = 'AI 導覽助理'; }
      const f = fallback(u.n); addMsg('ana', f.say, f.acts);
    } finally { busy = false; chat.classList.remove('busy'); rig.stop(); }
    return;
  }
  const f = fallback(u.n); addMsg('ana', f.say, f.acts);
}

/* ---------- start ---------- */
measure();
requestAnimationFrame(t => { last = t; requestAnimationFrame(frame); });
window.AnA = { rig, play: n => rig.play(n), open: openChat, say: (t) => { openChat(); addMsg('ana', t); }, understand };
})();
