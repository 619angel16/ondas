import { Engine, MODES, GENRES } from './engine.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];

const engine = new Engine();

// ---------- Ajustes guardados ----------
const SETTINGS_KEY = 'ondas.settings';
const STATS_KEY = 'ondas.stats';
const defaults = { mode: 'focus', genre: 'ambient', intensity: 'medium', timer: '0', volume: 0.8 };
const settings = { ...defaults, ...safeParse(localStorage.getItem(SETTINGS_KEY)) };
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

function safeParse(s) {
  try { return JSON.parse(s) || {}; } catch (_) { return {}; }
}

engine.mode = settings.mode;
engine.genre = settings.genre;
engine.intensity = settings.intensity;
engine.volume = settings.volume;

// ---------- Estado del temporizador ----------
const POMODORO = { work: 25 * 60, rest: 5 * 60 };
const timer = { remaining: null, phase: 'work', lastTick: null };

function resetTimer() {
  timer.phase = 'work';
  if (settings.timer === '0') timer.remaining = null;
  else if (settings.timer === 'pomodoro') timer.remaining = POMODORO.work;
  else timer.remaining = Number(settings.timer) * 60;
  syncEngineMode();
  renderClock();
}

function syncEngineMode() {
  engine.setMode(timer.phase === 'rest' ? 'relax' : settings.mode);
  updateMediaSession();
}

const fmt = (sec) => {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  const mm = String(m).padStart(h ? 2 : 1, '0');
  return (h ? `${h}:` : '') + `${mm}:${String(s).padStart(2, '0')}`;
};

let elapsed = 0;
function renderClock() {
  const clock = $('#clock');
  const phase = $('#phase');
  const playing = engine.playing;
  if (timer.remaining == null) {
    clock.textContent = elapsed ? fmt(elapsed) : '∞';
    phase.textContent = playing ? `${MODES[settings.mode].name} · ${GENRES[settings.genre]}` : elapsed ? 'En pausa' : 'Pulsa play para empezar';
  } else {
    clock.textContent = fmt(timer.remaining);
    if (settings.timer === 'pomodoro') {
      phase.textContent = timer.phase === 'rest' ? 'Descanso · respira y estírate' : `Bloque de ${MODES[settings.mode].name.toLowerCase()}`;
    } else {
      phase.textContent = playing ? `${MODES[settings.mode].name} · ${GENRES[settings.genre]}` : 'En pausa';
    }
    if (!playing && !elapsed) phase.textContent = 'Pulsa play para empezar';
  }
  document.title = playing ? `${clock.textContent} · Ondas` : 'Ondas · Música para concentrarte';
}

setInterval(() => {
  if (!engine.playing) { timer.lastTick = null; return; }
  const now = performance.now();
  const dt = timer.lastTick ? (now - timer.lastTick) / 1000 : 0;
  timer.lastTick = now;
  elapsed += dt;
  addStat(engine.mode, dt);

  if (timer.remaining != null) {
    timer.remaining -= dt;
    if (timer.remaining <= 0) onTimerEnd();
  }
  renderClock();
}, 1000);

async function onTimerEnd() {
  if (settings.timer === 'pomodoro') {
    engine.chime();
    timer.phase = timer.phase === 'work' ? 'rest' : 'work';
    timer.remaining = POMODORO[timer.phase];
    syncEngineMode();
    notify(timer.phase === 'rest' ? '¡Bloque completado! Toca descansar 5 minutos.' : 'Descanso terminado. Volvemos al trabajo.');
  } else {
    timer.remaining = 0;
    await engine.stop(8);
    engine.chime();
    setPlayingUI(false);
    notify('Sesión terminada.');
    elapsed = 0;
    resetTimer();
  }
}

function notify(text) {
  if (document.hidden && 'Notification' in window && Notification.permission === 'granted') {
    try { new Notification('Ondas', { body: text, icon: '/icons/icon-192.png', silent: true }); } catch (_) {}
  }
}

// ---------- Estadísticas ----------
const stats = safeParse(localStorage.getItem(STATS_KEY));
stats.days ||= {};
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let unsaved = 0;
function addStat(mode, sec) {
  const k = dayKey();
  stats.days[k] ||= {};
  stats.days[k][mode] = (stats.days[k][mode] || 0) + sec;
  unsaved += sec;
  if (unsaved > 10) saveStats();
}
function saveStats() {
  unsaved = 0;
  localStorage.setItem(STATS_KEY, JSON.stringify(stats));
}
addEventListener('pagehide', saveStats);
document.addEventListener('visibilitychange', () => document.hidden && saveStats());

const daySum = (k) => Object.values(stats.days[k] || {}).reduce((a, b) => a + b, 0);

function renderStats() {
  const today = new Date();
  $('#sToday').textContent = Math.round(daySum(dayKey(today)) / 60);
  let week = 0;
  for (let i = 0; i < 7; i++) {
    const d = new Date(today);
    d.setDate(d.getDate() - i);
    week += daySum(dayKey(d));
  }
  $('#sWeek').textContent = Math.round(week / 60);

  let streak = 0;
  const d = new Date(today);
  if (daySum(dayKey(d)) < 60) d.setDate(d.getDate() - 1); // hoy aún no cuenta
  while (daySum(dayKey(d)) >= 60) { streak++; d.setDate(d.getDate() - 1); }
  $('#sStreak').textContent = streak;

  const totals = {};
  for (const day of Object.values(stats.days)) for (const [m, s] of Object.entries(day)) totals[m] = (totals[m] || 0) + s;
  const max = Math.max(1, ...Object.values(totals));
  $('#sModes').innerHTML = Object.keys(MODES).map((m) => {
    const min = Math.round((totals[m] || 0) / 60);
    const pct = ((totals[m] || 0) / max) * 100;
    const label = min >= 60 ? `${(min / 60).toFixed(1)} h` : `${min} min`;
    return `<li><span>${MODES[m].name}</span><div class="bar"><i style="width:${pct}%"></i></div><em>${label}</em></li>`;
  }).join('');
}

$('#statsBtn').addEventListener('click', () => { saveStats(); renderStats(); $('#stats').showModal(); });
$('#resetStats').addEventListener('click', () => {
  if (confirm('¿Borrar todo el historial de escucha?')) {
    stats.days = {};
    saveStats();
    renderStats();
  }
});

// ---------- Controles ----------
function setChecked(container, attr, value) {
  $$(`${container} [${attr}]`).forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute(attr) === value)));
}

function selectMode(mode) {
  settings.mode = mode;
  saveSettings();
  document.body.dataset.mode = timer.phase === 'rest' ? 'relax' : mode;
  setChecked('.modes', 'data-mode', mode);
  syncEngineMode();
  renderClock();
}

$$('.modes [data-mode]').forEach((b) => b.addEventListener('click', () => selectMode(b.dataset.mode)));

$$('#genres [data-genre]').forEach((b) => b.addEventListener('click', () => {
  settings.genre = b.dataset.genre;
  saveSettings();
  setChecked('#genres', 'data-genre', settings.genre);
  engine.setGenre(settings.genre);
  updateMediaSession();
  renderClock();
}));

$$('#intensity [data-level]').forEach((b) => b.addEventListener('click', () => {
  settings.intensity = b.dataset.level;
  saveSettings();
  setChecked('#intensity', 'data-level', settings.intensity);
  engine.setIntensity(settings.intensity);
}));

$$('#timers [data-timer]').forEach((b) => b.addEventListener('click', () => {
  settings.timer = b.dataset.timer;
  saveSettings();
  setChecked('#timers', 'data-timer', settings.timer);
  elapsed = 0;
  resetTimer();
  document.body.dataset.mode = settings.mode;
  if (settings.timer !== '0' && 'Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
}));

$('#volume').addEventListener('input', (e) => {
  settings.volume = Number(e.target.value);
  engine.setVolume(settings.volume);
  saveSettings();
});

function setPlayingUI(on) {
  document.body.classList.toggle('playing', on);
  $('#play').setAttribute('aria-label', on ? 'Pausar' : 'Reproducir');
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
  renderClock();
}

async function togglePlay() {
  if (engine.playing) {
    setPlayingUI(false);
    await engine.stop();
  } else {
    if (timer.remaining === 0) resetTimer();
    await engine.start();
    setPlayingUI(true);
    drawLoop();
  }
}

$('#play').addEventListener('click', togglePlay);

addEventListener('keydown', (e) => {
  if (e.target.closest('input, dialog')) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); }
  const n = Number(e.key);
  const keys = Object.keys(MODES);
  if (n >= 1 && n <= keys.length) selectMode(keys[n - 1]);
});

// ---------- Media Session (controles en pantalla de bloqueo) ----------
function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: `${MODES[engine.mode].name} · ${GENRES[settings.genre]}`,
    artist: 'Ondas',
    album: 'Música generativa',
    artwork: [
      { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
      { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
    ],
  });
}
if ('mediaSession' in navigator) {
  navigator.mediaSession.setActionHandler('play', () => !engine.playing && togglePlay());
  navigator.mediaSession.setActionHandler('pause', () => engine.playing && togglePlay());
  navigator.mediaSession.setActionHandler('stop', () => engine.playing && togglePlay());
}

// ---------- Visualizador ----------
const canvas = $('#viz');
const c2d = canvas.getContext('2d');
let raf = null;
let freq = null;
const energy = new Float32Array(16);
let phase = 0;
const reduceMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function resize() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const r = canvas.getBoundingClientRect();
  canvas.width = r.width * dpr;
  canvas.height = r.height * dpr;
  draw();
}
addEventListener('resize', resize);

function cssVar(name) { return getComputedStyle(document.body).getPropertyValue(name).trim(); }

function draw() {
  const w = canvas.width, h = canvas.height;
  const cx = w / 2, cy = h / 2;
  const base = Math.min(w, h) * 0.24;
  c2d.clearRect(0, 0, w, h);
  const accent = cssVar('--accent');
  const accent2 = cssVar('--accent-2');

  let bins = null;
  if (engine.analyser && engine.playing) {
    freq ||= new Uint8Array(engine.analyser.frequencyBinCount);
    engine.analyser.getByteFrequencyData(freq);
    bins = freq;
  }

  // Anillos que "respiran" lentamente (sin parpadeo rápido).
  const breath = reduceMotion ? 0 : Math.sin(phase * 0.6) * 0.5 + 0.5;
  for (let k = 3; k >= 1; k--) {
    c2d.beginPath();
    c2d.arc(cx, cy, base * (1 + k * 0.28 + breath * 0.05 * k), 0, Math.PI * 2);
    c2d.strokeStyle = accent;
    c2d.globalAlpha = 0.07 + (engine.playing ? 0.05 : 0);
    c2d.lineWidth = 1.5 * (devicePixelRatio || 1);
    c2d.stroke();
  }
  c2d.globalAlpha = 1;

  // Onda radial a partir del espectro: 16 bandas logarítmicas suavizadas,
  // repetidas de forma simétrica alrededor del círculo.
  const BANDS = 16;
  for (let k = 0; k < BANDS; k++) {
    let target = 0;
    if (bins) {
      const lo = Math.floor(2 * Math.pow(160, k / BANDS));
      const hi = Math.max(lo + 1, Math.floor(2 * Math.pow(160, (k + 1) / BANDS)));
      let sum = 0;
      for (let j = lo; j < hi; j++) sum += bins[j];
      target = Math.min(1, (sum / (hi - lo) / 255) * (1 + k * 0.12));
    }
    energy[k] += (target - energy[k]) * 0.12;
  }
  const N = 180;
  c2d.beginPath();
  for (let i = 0; i <= N; i++) {
    const a = (i / N) * Math.PI * 2;
    // Posición en las bandas: sube y baja 3 veces por vuelta (forma de flor suave).
    const pos = (0.5 - 0.5 * Math.cos(a * 3 + phase * 0.1)) * (BANDS - 1);
    const k0 = Math.floor(pos);
    const f = pos - k0;
    const v = energy[k0] * (1 - f) + energy[Math.min(BANDS - 1, k0 + 1)] * f;
    const wobble = Math.sin(a * 6 + phase) * 0.015 + Math.sin(a * 3 - phase * 0.7) * 0.015;
    const r = base * (1.18 + v * 0.5 + wobble);
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    i ? c2d.lineTo(x, y) : c2d.moveTo(x, y);
  }
  const grad = c2d.createLinearGradient(0, 0, w, h);
  grad.addColorStop(0, accent);
  grad.addColorStop(1, accent2);
  c2d.strokeStyle = grad;
  c2d.lineWidth = 2.5 * (devicePixelRatio || 1);
  c2d.globalAlpha = engine.playing ? 0.9 : 0.4;
  c2d.stroke();
  c2d.globalAlpha = 1;
}

function drawLoop() {
  cancelAnimationFrame(raf);
  const loop = () => {
    phase += reduceMotion ? 0 : 0.012;
    draw();
    if (engine.playing || (engine.fader && engine.fader.gain.value > 0.01)) raf = requestAnimationFrame(loop);
  };
  raf = requestAnimationFrame(loop);
}

// ---------- Arranque ----------
function restoreUI() {
  setChecked('.modes', 'data-mode', settings.mode);
  setChecked('#genres', 'data-genre', settings.genre);
  setChecked('#intensity', 'data-level', settings.intensity);
  setChecked('#timers', 'data-timer', settings.timer);
  $('#volume').value = settings.volume;
  document.body.dataset.mode = settings.mode;
  resetTimer();
  resize();
}
restoreUI();

// El fondo cambia con la fase del Pomodoro.
const observer = new MutationObserver(() => draw());
observer.observe(document.body, { attributes: true, attributeFilter: ['data-mode'] });
setInterval(() => {
  const wanted = timer.phase === 'rest' ? 'relax' : settings.mode;
  if (document.body.dataset.mode !== wanted) document.body.dataset.mode = wanted;
}, 1000);

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
