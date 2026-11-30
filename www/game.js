(() => {
  'use strict';

  const SKINS = [
    { id: 'azul',    need: 0,     c: ['#bfe6ff', '#7cc4ff', '#3d8fd6'] },
    { id: 'menta',   need: 500,   c: ['#c9ffe9', '#6fe3b5', '#25a37a'] },
    { id: 'rosa',    need: 1500,  c: ['#ffd6ea', '#ff8cc2', '#d64a8a'] },
    { id: 'sol',     need: 3000,  c: ['#fff2c2', '#ffd055', '#d99a12'] },
    { id: 'lavanda', need: 6000,  c: ['#e8dcff', '#b49bff', '#7457d6'] },
    { id: 'coral',   need: 10000, c: ['#ffe0d4', '#ff9a76', '#d6532a'] },
    { id: 'neve',    need: 20000, c: ['#ffffff', '#dfe7f2', '#9fb0c8'] },
    { id: 'noite',   need: 50000, c: ['#9aa7ff', '#4b57c9', '#1e2470'] },
  ];
  const SIZES = { s: 44, m: 56, l: 72 };
  const MILESTONES = [100, 500, 1000, 2500, 5000, 10000, 25000, 50000, 100000];

  const store = {
    get(k, d) { try { const v = localStorage.getItem('bolha.' + k); return v === null ? d : JSON.parse(v); } catch { return d; } },
    set(k, v) { try { localStorage.setItem('bolha.' + k, JSON.stringify(v)); } catch {} },
  };

  const state = {
    total: store.get('total', 0),
    sheets: store.get('sheets', 0),
    best: store.get('best', null),
    skin: store.get('skin', 'azul'),
    size: store.get('size', 'm'),
    sound: store.get('sound', true),
    haptic: store.get('haptic', true),
    session: 0,
    remaining: 0,
    sheetStart: 0,
  };

  const $ = (id) => document.getElementById(id);
  const board = $('board');
  const fmt = (n) => n.toLocaleString('pt-BR');

  // ---------- Audio: synthesized pop, no files needed ----------
  let ctx = null, noiseBuf = null;
  function audio() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const len = Math.floor(ctx.sampleRate * 0.08);
      noiseBuf = ctx.createBuffer(1, len, ctx.sampleRate);
      const d = noiseBuf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3);
    }
    if (ctx.state === 'suspended') ctx.resume();
    return ctx;
  }
  function popSound() {
    if (!state.sound) return;
    const a = audio(); if (!a) return;
    const t = a.currentTime;
    const src = a.createBufferSource(); src.buffer = noiseBuf;
    src.playbackRate.value = 0.8 + Math.random() * 0.6;
    const bp = a.createBiquadFilter(); bp.type = 'bandpass';
    bp.frequency.value = 900 + Math.random() * 1400; bp.Q.value = 1.2;
    const g = a.createGain();
    g.gain.setValueAtTime(0.9, t); g.gain.exponentialRampToValueAtTime(0.001, t + 0.09);
    src.connect(bp).connect(g).connect(a.destination);
    src.start(t); src.stop(t + 0.1);
  }

  // ---------- Haptics ----------
  function buzz() {
    if (!state.haptic) return;
    const H = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.Haptics;
    if (H) { H.impact({ style: 'LIGHT' }).catch(() => {}); return; }
    if (navigator.vibrate) navigator.vibrate(12);
  }

  // ---------- Toast ----------
  let toastT;
  function toast(msg) {
    const el = $('toast'); el.textContent = msg; el.classList.add('show');
    clearTimeout(toastT); toastT = setTimeout(() => el.classList.remove('show'), 1800);
  }

  // ---------- Skins ----------
  function applySkin() {
    const s = SKINS.find((x) => x.id === state.skin) || SKINS[0];
    const r = document.documentElement.style;
    r.setProperty('--b1', s.c[0]); r.setProperty('--b2', s.c[1]); r.setProperty('--b3', s.c[2]);
    r.setProperty('--accent', s.c[1]);
  }
  function renderSkins() {
    const wrap = $('skins'); wrap.innerHTML = '';
    for (const s of SKINS) {
      const b = document.createElement('button');
      b.className = 'skin' + (s.id === state.skin ? ' sel' : '') + (state.total < s.need ? ' locked' : '');
      b.style.background = `radial-gradient(circle at 32% 28%,#fff 0 9%,${s.c[0]} 22%,${s.c[1]} 58%,${s.c[2]})`;
      b.dataset.need = s.need >= 1000 ? String(s.need / 1000).replace('.', ',') + ' mil' : String(s.need);
      b.setAttribute('aria-label', state.total < s.need ? `Bloqueada: estoure ${fmt(s.need)} bolhas` : `Cor ${s.id}`);
      b.onclick = () => {
        if (state.total < s.need) { toast(`Estoure ${fmt(s.need)} bolhas para liberar`); return; }
        state.skin = s.id; store.set('skin', s.id); applySkin(); renderSkins();
      };
      wrap.appendChild(b);
    }
  }

  // ---------- Board ----------
  function layout() {
    const cell = SIZES[state.size] || SIZES.m;
    const gap = Math.round(cell * 0.12);
    const w = board.clientWidth - 16, h = board.clientHeight - 16;
    const cols = Math.max(3, Math.floor((w + gap) / (cell + gap)));
    const rows = Math.max(3, Math.floor((h + gap) / (cell + gap)));
    board.style.setProperty('--cell', cell + 'px');
    board.style.setProperty('--gap', gap + 'px');
    board.style.setProperty('--cols', cols);
    return cols * rows;
  }
  function newSheet(animate = true) {
    const n = layout();
    board.innerHTML = '';
    const frag = document.createDocumentFragment();
    for (let i = 0; i < n; i++) {
      const b = document.createElement('div');
      b.className = 'bubble';
      if (animate) b.style.animationDelay = (i % 12) * 12 + 'ms';
      frag.appendChild(b);
    }
    board.appendChild(frag);
    board.classList.toggle('sheet-in', animate);
    state.remaining = n;
    state.sheetStart = 0;
  }

  function pop(el) {
    if (!el || !el.classList.contains('bubble') || el.classList.contains('popped')) return;
    el.classList.add('popped', 'pop-anim');
    setTimeout(() => el.classList.remove('pop-anim'), 200);
    popSound(); buzz();
    if (!state.sheetStart) state.sheetStart = performance.now();
    state.session++; state.total++; state.remaining--;
    updateHud();
    if (MILESTONES.includes(state.total)) toast(`🎉 ${fmt(state.total)} bolhas estouradas!`);
    const unlocked = SKINS.find((s) => s.need === state.total && s.need > 0);
    if (unlocked) setTimeout(() => toast('Nova cor liberada no menu!'), 1900);
    if (state.remaining === 0) sheetDone();
  }

  function sheetDone() {
    state.sheets++; store.set('sheets', state.sheets);
    const secs = (performance.now() - state.sheetStart) / 1000;
    let msg = `Folha completa em ${secs.toFixed(1)}s`;
    if (state.best === null || secs < state.best) { state.best = secs; store.set('best', secs); msg = `Novo recorde: ${secs.toFixed(1)}s!`; }
    toast(msg); updateHud();
    setTimeout(() => newSheet(true), 700);
  }

  let saveT;
  function updateHud() {
    $('session').textContent = fmt(state.session);
    $('total').textContent = fmt(state.total);
    $('sheets').textContent = fmt(state.sheets);
    clearTimeout(saveT); saveT = setTimeout(() => store.set('total', state.total), 300);
  }

  // Tap and drag across bubbles to pop many at once
  const active = new Set();
  board.addEventListener('pointerdown', (e) => {
    active.add(e.pointerId);
    audio();
    pop(document.elementFromPoint(e.clientX, e.clientY));
  });
  board.addEventListener('pointermove', (e) => {
    if (!active.has(e.pointerId)) return;
    pop(document.elementFromPoint(e.clientX, e.clientY));
  });
  const end = (e) => active.delete(e.pointerId);
  window.addEventListener('pointerup', end);
  window.addEventListener('pointercancel', end);

  // ---------- Menu ----------
  function openMenu() {
    renderSkins();
    $('optSound').checked = state.sound; $('optHaptic').checked = state.haptic;
    document.querySelectorAll('#sizeSeg button').forEach((b) => b.classList.toggle('sel', b.dataset.size === state.size));
    $('bestTime').textContent = state.best === null ? '—' : state.best.toFixed(1) + 's';
    $('menu').classList.remove('hidden');
  }
  const closeMenu = () => $('menu').classList.add('hidden');
  $('menuBtn').onclick = openMenu;
  $('closeMenu').onclick = closeMenu;
  $('menu').addEventListener('click', (e) => { if (e.target.id === 'menu') closeMenu(); });
  $('newSheet').onclick = () => { closeMenu(); newSheet(true); };
  $('optSound').onchange = (e) => { state.sound = e.target.checked; store.set('sound', state.sound); };
  $('optHaptic').onchange = (e) => { state.haptic = e.target.checked; store.set('haptic', state.haptic); if (state.haptic) buzz(); };
  document.querySelectorAll('#sizeSeg button').forEach((b) => {
    b.onclick = () => {
      state.size = b.dataset.size; store.set('size', state.size);
      document.querySelectorAll('#sizeSeg button').forEach((x) => x.classList.toggle('sel', x === b));
      newSheet(true);
    };
  });

  // Android back button closes the menu instead of leaving the app
  const App = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (App && App.addListener) {
    App.addListener('backButton', () => {
      if (!$('menu').classList.contains('hidden')) closeMenu(); else App.exitApp();
    });
  }

  let rt;
  window.addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => newSheet(false), 200); });
  document.addEventListener('visibilitychange', () => { if (document.hidden) store.set('total', state.total); });

  applySkin();
  updateHud();
  newSheet(true);
})();
