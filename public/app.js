import { Engine, MODES, GENRES } from './engine.js';
import { TRACKS, trackById, tracksForMode, trackArtURL, trackArtPNG } from './tracks.js';
import { quotesForMode } from './quotes.js';
import { createVisualizer } from './viz.js';
import { AUTO_SCENE, sceneSVG } from './scenes.js';

const $ = (s) => document.querySelector(s);
const $$ = (s) => [...document.querySelectorAll(s)];
const safeParse = (s) => { try { return JSON.parse(s) || {}; } catch (_) { return {}; } };

const engine = new Engine();
const viz = createVisualizer($('#viz'), engine);

// ---------- Ajustes guardados ----------
const SETTINGS_KEY = 'ondas.settings';
const STATS_KEY = 'ondas.stats';
const defaults = {
  mode: 'focus',
  trackByMode: { focus: 'f01', relax: 'r01', meditate: 'm01', sleep: 's01' },
  filter: 'all',
  favorites: [],
  intensity: 'medium',
  timer: '0',
  volume: 0.8,
  autoNext: true,
  scene: 'auto',
  showQuotes: true,
};
const saved = safeParse(localStorage.getItem(SETTINGS_KEY));
const settings = { ...defaults, ...saved, trackByMode: { ...defaults.trackByMode, ...(saved.trackByMode || {}) } };
if (!MODES[settings.mode]) settings.mode = 'focus';
if (!Array.isArray(settings.favorites)) settings.favorites = [];
const saveSettings = () => localStorage.setItem(SETTINGS_KEY, JSON.stringify(settings));

engine.intensity = settings.intensity;
engine.volume = settings.volume;

const isFav = (id) => settings.favorites.includes(id);

// ---------- Temporizador (estado) ----------
const POMODORO = { work: 25 * 60, rest: 5 * 60 };
const timer = { remaining: null, phase: 'work', lastTick: null };
let elapsed = 0;
let trackElapsed = 0;

// ---------- Pistas ----------
function currentTrack(mode = settings.mode) {
  const t = trackById(settings.trackByMode[mode]);
  return t && t.mode === mode ? t : tracksForMode(mode)[0];
}

function restTrack() {
  return TRACKS.find((t) => t.mode === 'relax' && isFav(t.id)) || currentTrack('relax');
}

const activeTrack = () => (timer.phase === 'rest' ? restTrack() : currentTrack());

function filteredTracks() {
  const list = tracksForMode(settings.mode);
  if (settings.filter === 'all') return list;
  if (settings.filter === 'fav') return list.filter((t) => isFav(t.id));
  if (settings.filter === 'recordings') return list.filter((t) => t.type === 'file');
  return list.filter((t) => t.genre === settings.filter);
}

// ---------- Escenas de fondo ----------
let currentScene = null;
function applyScene() {
  const name = settings.scene === 'auto' ? AUTO_SCENE[activeTrack().mode] : settings.scene;
  if (name === currentScene) return;
  currentScene = name;
  const el = $('#scene');
  el.classList.remove('on');
  document.body.classList.toggle('has-scene', name !== 'none');
  // Fundido: se apaga la escena anterior y se enciende la nueva.
  setTimeout(() => {
    if (currentScene !== name) return;
    el.innerHTML = sceneSVG(name);
    if (name !== 'none') requestAnimationFrame(() => el.classList.add('on'));
  }, el.innerHTML ? 600 : 0);
}

function syncEngine() {
  const t = activeTrack();
  engine.setTrack(t);
  applyScene();
  renderSections(engine.sectionInfo());
  document.body.dataset.mode = t.mode;
  renderNowPlaying();
  renderList();
  updateMediaSession();
  renderClock();
  if (quoteViewOpen()) renderQuoteChrome();
}

function playTrack(id) {
  const t = trackById(id);
  if (!t) return;
  settings.trackByMode[t.mode] = id;
  settings.mode = t.mode;
  saveSettings();
  trackElapsed = 0;
  if (timer.phase === 'rest') resetTimer();
  setChecked('.modes', 'data-mode', settings.mode);
  syncEngine();
  if (!engine.playing) togglePlay();
}

function stepTrack(dir) {
  if (timer.phase === 'rest') return;
  const list = filteredTracks().length ? filteredTracks() : tracksForMode(settings.mode);
  const idx = list.findIndex((t) => t.id === currentTrack().id);
  const next = list[(idx + dir + list.length) % list.length];
  settings.trackByMode[settings.mode] = next.id;
  saveSettings();
  trackElapsed = 0;
  syncEngine();
}

const mmss = (sec) => `${Math.floor(sec / 60)}:${String(Math.floor(sec % 60)).padStart(2, '0')}`;

// Grabaciones: una sola barra con el tiempo transcurrido.
function renderFileProgress() {
  const p = engine.mediaProgress();
  const t = activeTrack();
  const dur = (p && p.duration) || t.duration || 0;
  const cur = p ? p.current : 0;
  if (!$('#segs .seg.file')) $('#segs').innerHTML = '<span class="seg file current" style="flex:1"><i></i></span>';
  $('#segs .seg.file i').style.width = `${dur ? Math.min(100, (cur / dur) * 100) : 0}%`;
  $('#segLabel').textContent = t.loop ? `${mmss(cur)} · en bucle` : `${mmss(cur)} / ${mmss(dur)}`;
}

// Estructura de la pista: un segmento por sección, el actual con su progreso.
function renderSections(info) {
  if (!info) { renderFileProgress(); return; }
  const total = info.sections.reduce((n, s) => n + s.cycles, 0);
  $('#segs').innerHTML = info.sections.map((s, i) => {
    const state = i < info.index ? 'done' : i === info.index ? 'current' : '';
    return `<span class="seg ${state}" style="flex:${s.cycles / total}" title="${s.label}"><i></i></span>`;
  }).join('');
  const cur = $('#segs .seg.current i');
  if (cur && engine.playing) {
    // Rellena el segmento actual al ritmo de la música.
    const start = info.cycle / info.sections[info.index].cycles;
    const end = (info.cycle + 1) / info.sections[info.index].cycles;
    cur.style.width = `${start * 100}%`;
    requestAnimationFrame(() => requestAnimationFrame(() => {
      cur.style.transition = `width ${info.cycleSeconds}s linear`;
      cur.style.width = `${end * 100}%`;
    }));
  }
  const loop = info.loop ? ` · vuelta ${info.loop + 1}` : '';
  $('#segLabel').textContent = `${info.label}${loop}`;
}
engine.onSection = renderSections;
// Al terminar una grabación pasa a la siguiente pista de la lista (en el descanso, la repite).
engine.onEnded = () => (timer.phase === 'rest' ? engine.replay() : stepTrack(1));
let mediaErrors = 0;
engine.onMediaError = () => {
  $('#phase').textContent = 'No se pudo cargar la grabación; pasando a la siguiente…';
  if (++mediaErrors <= 3) setTimeout(() => stepTrack(1), 1500);
};

const playIcon = '<svg viewBox="0 0 24 24" width="22" height="22"><path d="M8 5.5v13l10.5-6.5z" fill="currentColor"/></svg>';
const eqIcon = '<span class="eq"><i></i><i></i><i></i></span>';

function renderNowPlaying() {
  const t = activeTrack();
  $('#nowArt').src = trackArtURL(t);
  $('#nowName').textContent = t.name;
  const rest = timer.phase === 'rest' ? 'Descanso · ' : '';
  const lic = $('#nowLicense');
  if (t.type === 'file') {
    const perf = t.performer && t.performer !== '—' ? ` · ${t.performer}` : '';
    $('#nowMeta').textContent = `${rest}${t.composer}${perf}`;
    lic.hidden = false;
    lic.innerHTML = `${t.license} · <a href="${t.page}" target="_blank" rel="noopener">Ver en Wikimedia Commons</a>`;
  } else {
    $('#nowMeta').textContent = `${rest}${GENRES[t.genre]} · ${t.mood} · ${MODES[t.mode].name}`;
    lic.hidden = true;
  }
  const fav = isFav(t.id);
  $('#favBtn').setAttribute('aria-pressed', String(fav));
  $('#favBtn').setAttribute('aria-label', fav ? 'Quitar de favoritas' : 'Añadir a favoritas');
}

function renderList() {
  const list = filteredTracks();
  const playingId = activeTrack().id;
  $('#libCount').textContent = `${list.length} de ${tracksForMode(settings.mode).length}`;
  $('#emptyList').hidden = list.length > 0;
  $('#trackList').innerHTML = list.map((t) => `
    <li>
      <button class="track${t.id === playingId ? ' current' : ''}" data-id="${t.id}" aria-label="Reproducir ${t.name}">
        <span class="thumb"><img src="${trackArtURL(t)}" alt="" loading="lazy" width="160" height="160" />
          <span class="thumb-play" aria-hidden="true">${t.id === playingId && engine.playing ? eqIcon : playIcon}</span>
          ${isFav(t.id) ? '<span class="track-fav" title="Favorita">♥</span>' : ''}
        </span>
        <span class="track-name">${t.name}</span>
        <span class="track-meta">${t.type === 'file' ? `${t.composer} · ${t.loop ? 'Bucle' : mmss(t.duration)}` : `${GENRES[t.genre]} · ${t.mood}`}</span>
      </button>
    </li>`).join('');
}

$('#trackList').addEventListener('click', (e) => {
  const b = e.target.closest('[data-id]');
  if (!b) return;
  if (b.dataset.id === activeTrack().id && engine.playing) togglePlay();
  else playTrack(b.dataset.id);
});

$('#prevBtn').addEventListener('click', () => stepTrack(-1));
$('#nextBtn').addEventListener('click', () => stepTrack(1));
$('#favBtn').addEventListener('click', () => {
  const id = activeTrack().id;
  settings.favorites = isFav(id) ? settings.favorites.filter((x) => x !== id) : [...settings.favorites, id];
  saveSettings();
  renderNowPlaying();
  renderList();
});

// ---------- Temporizador ----------
function resetTimer() {
  timer.phase = 'work';
  if (settings.timer === '0') timer.remaining = null;
  else if (settings.timer === 'pomodoro') timer.remaining = POMODORO.work;
  else timer.remaining = Number(settings.timer) * 60;
}

const fmt = (sec) => {
  sec = Math.max(0, Math.ceil(sec));
  const h = Math.floor(sec / 3600);
  const m = Math.floor((sec % 3600) / 60);
  const s = sec % 60;
  return (h ? `${h}:` : '') + `${String(m).padStart(h ? 2 : 1, '0')}:${String(s).padStart(2, '0')}`;
};

const clockText = () => (timer.remaining == null ? (elapsed ? fmt(elapsed) : '∞') : fmt(timer.remaining));

function renderClock() {
  const playing = engine.playing;
  const text = clockText();
  $('#clock').textContent = text;
  let phase;
  if (!playing) phase = elapsed ? 'En pausa' : 'Pulsa play para empezar';
  else if (settings.timer === 'pomodoro') phase = timer.phase === 'rest' ? 'Descanso · respira y estírate' : `Bloque de ${MODES[settings.mode].name.toLowerCase()}`;
  else if (timer.remaining != null) phase = 'Tiempo restante';
  else phase = 'Tiempo de sesión';
  $('#phase').textContent = phase;
  $('#qClock').textContent = text;
  document.title = playing ? `${text} · ${activeTrack().name} · Ondas` : 'Ondas · Música para concentrarte';
}

setInterval(() => {
  if (!engine.playing) { timer.lastTick = null; return; }
  const now = performance.now();
  const dt = timer.lastTick ? (now - timer.lastTick) / 1000 : 0;
  timer.lastTick = now;
  elapsed += dt;
  addStat(engine.mode, activeTrack().id, dt);

  if (timer.remaining != null) {
    timer.remaining -= dt;
    if (timer.remaining <= 0) { onTimerEnd(); return; }
  }
  if (engine.isFile) renderFileProgress();
  // Las pistas que no terminan solas (sintetizadas o en bucle) cambian cada 10 minutos.
  if ((!engine.isFile || activeTrack().loop) && settings.autoNext && timer.phase === 'work') {
    trackElapsed += dt;
    if (trackElapsed >= 10 * 60) stepTrack(1);
  }
  renderClock();
}, 1000);

async function onTimerEnd() {
  if (settings.timer === 'pomodoro') {
    engine.chime();
    timer.phase = timer.phase === 'work' ? 'rest' : 'work';
    timer.remaining = POMODORO[timer.phase];
    trackElapsed = 0;
    syncEngine();
    notify(timer.phase === 'rest' ? '¡Bloque completado! Toca descansar 5 minutos.' : 'Descanso terminado. Volvemos al trabajo.');
  } else {
    timer.remaining = 0;
    await engine.stop(8);
    engine.chime();
    setPlayingUI(false);
    notify('Sesión terminada.');
    elapsed = 0;
    resetTimer();
    renderClock();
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
stats.tracks ||= {};
const dayKey = (d = new Date()) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
let unsaved = 0;
function addStat(mode, trackId, sec) {
  const k = dayKey();
  stats.days[k] ||= {};
  stats.days[k][mode] = (stats.days[k][mode] || 0) + sec;
  stats.tracks[trackId] = (stats.tracks[trackId] || 0) + sec;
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
const minLabel = (sec) => { const min = Math.round(sec / 60); return min >= 60 ? `${(min / 60).toFixed(1)} h` : `${min} min`; };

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
    const pct = ((totals[m] || 0) / max) * 100;
    return `<li><span>${MODES[m].name}</span><div class="bar"><i style="width:${pct}%"></i></div><em>${minLabel(totals[m] || 0)}</em></li>`;
  }).join('');

  const top = Object.entries(stats.tracks).filter(([id, s]) => trackById(id) && s >= 30).sort((a, b) => b[1] - a[1]).slice(0, 5);
  $('#sTop').innerHTML = top.length
    ? top.map(([id, s]) => { const t = trackById(id); return `<li><img src="${trackArtURL(t)}" alt="" width="36" height="36"/><span>${t.name}</span><em>${minLabel(s)}</em></li>`; }).join('')
    : '<li class="muted">Todavía no hay datos.</li>';
}

$('#statsBtn').addEventListener('click', () => { saveStats(); renderStats(); $('#stats').showModal(); });
$('#resetStats').addEventListener('click', () => {
  if (confirm('¿Borrar todo el historial de escucha?')) {
    stats.days = {};
    stats.tracks = {};
    saveStats();
    renderStats();
  }
});

// ---------- Controles ----------
function setChecked(container, attr, value) {
  $$(`${container} [${attr}]`).forEach((b) => b.setAttribute('aria-checked', String(b.getAttribute(attr) === value)));
}

function selectMode(mode) {
  if (!MODES[mode]) return;
  settings.mode = mode;
  saveSettings();
  setChecked('.modes', 'data-mode', mode);
  trackElapsed = 0;
  syncEngine();
  if (quoteViewOpen()) showQuote(1, true);
}

$$('.modes [data-mode]').forEach((b) => b.addEventListener('click', () => selectMode(b.dataset.mode)));

$$('#filters [data-filter]').forEach((b) => b.addEventListener('click', () => {
  settings.filter = b.dataset.filter;
  saveSettings();
  setChecked('#filters', 'data-filter', settings.filter);
  renderList();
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
  syncEngine();
  if (settings.timer !== '0' && 'Notification' in window && Notification.permission === 'default') {
    Notification.requestPermission().catch(() => {});
  }
}));

$$('#scenes [data-scene]').forEach((b) => b.addEventListener('click', () => {
  settings.scene = b.dataset.scene;
  saveSettings();
  setChecked('#scenes', 'data-scene', settings.scene);
  applyScene();
}));

$('#autoNext').addEventListener('change', (e) => {
  settings.autoNext = e.target.checked;
  trackElapsed = 0;
  saveSettings();
});

$('#volume').addEventListener('input', (e) => {
  settings.volume = Number(e.target.value);
  engine.setVolume(settings.volume);
  saveSettings();
});

function setPlayingUI(on) {
  document.body.classList.toggle('playing', on);
  const label = on ? 'Pausar' : 'Reproducir';
  $('#play').setAttribute('aria-label', label);
  $('#qPlay').setAttribute('aria-label', label);
  if ('mediaSession' in navigator) navigator.mediaSession.playbackState = on ? 'playing' : 'paused';
  renderSections(engine.sectionInfo());
  renderList();
  renderClock();
}

async function togglePlay() {
  if (engine.playing) {
    setPlayingUI(false);
    await engine.stop();
  } else {
    if (timer.remaining === 0) resetTimer();
    engine.setTrack(activeTrack());
    await engine.start();
    setPlayingUI(true);
    viz.start();
  }
}

$('#play').addEventListener('click', togglePlay);
$('#qPlay').addEventListener('click', togglePlay);

addEventListener('keydown', (e) => {
  if (e.target.closest('input, dialog') || e.metaKey || e.ctrlKey || e.altKey) return;
  if (e.code === 'Space') { e.preventDefault(); togglePlay(); return; }
  const key = e.key.toLowerCase();
  if (key === 'n') stepTrack(1);
  else if (key === 'f') (quoteViewOpen() ? closeQuotes() : openQuotes(true));
  else if (key === 'e') (quoteViewOpen() ? closeQuotes() : openQuotes(false));
  else if (key === 'escape' && quoteViewOpen()) closeQuotes();
  else if (quoteViewOpen() && key === 'arrowright') showQuote(1);
  else if (quoteViewOpen() && key === 'arrowleft') showQuote(-1);
  else {
    const n = Number(e.key);
    const keys = Object.keys(MODES);
    if (n >= 1 && n <= keys.length) selectMode(keys[n - 1]);
  }
});

// ---------- Modo Frases ----------
const QUOTE_SECONDS = 40;
const quote = { list: [], index: 0, timer: null, wakeLock: null };
const quoteViewOpen = () => !$('#quoteView').hidden;

function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

function renderQuoteChrome() {
  const t = activeTrack();
  $('#qArt').src = trackArtURL(t);
  $('#qTrack').textContent = t.name;
  $('#qMode').textContent = timer.phase === 'rest' ? 'Descanso' : MODES[t.mode].name;
}

function showQuote(dir = 1, reshuffle = false) {
  const animate = quote.timer !== null;
  if (reshuffle || !quote.list.length) {
    quote.list = shuffle(quotesForMode(activeTrack().mode));
    quote.index = 0;
  } else {
    quote.index = (quote.index + dir + quote.list.length) % quote.list.length;
  }
  const q = quote.list[quote.index];
  const body = $('.q-body');
  const apply = () => {
    $('#qText').textContent = q.text;
    $('#qAuthor').textContent = q.author === 'Ondas' ? '' : `— ${q.author}`;
    body.classList.remove('fade');
  };
  if (animate) { body.classList.add('fade'); setTimeout(apply, 450); } else apply();
  restartQuoteTimer();
}

function restartQuoteTimer() {
  clearInterval(quote.timer);
  const bar = $('#qBar');
  bar.style.transition = 'none';
  bar.style.width = '0%';
  requestAnimationFrame(() => requestAnimationFrame(() => {
    bar.style.transition = `width ${QUOTE_SECONDS}s linear`;
    bar.style.width = '100%';
  }));
  quote.timer = setInterval(() => settings.showQuotes && showQuote(1), QUOTE_SECONDS * 1000);
}

async function requestWakeLock() {
  try {
    if ('wakeLock' in navigator) {
      quote.wakeLock = await navigator.wakeLock.request('screen');
      quote.wakeLock.addEventListener('release', () => { quote.wakeLock = null; });
    }
  } catch (_) {}
}

// La vista inmersiva sirve para las frases y para ver la escena; las frases se pueden ocultar.
function setQuotesVisible(on) {
  settings.showQuotes = on;
  saveSettings();
  $('#quoteView').classList.toggle('no-quotes', !on);
  $('#qToggle').setAttribute('aria-pressed', String(on));
  clearInterval(quote.timer);
  quote.timer = null;
  if (on) showQuote(1, true);
}

function openQuotes(withQuotes = true) {
  $('#quoteView').hidden = false;
  document.body.classList.add('quotes-open');
  renderQuoteChrome();
  setQuotesVisible(withQuotes);
  $('#qClose').focus();
  requestWakeLock();
}

function closeQuotes() {
  clearInterval(quote.timer);
  quote.timer = null;
  $('#quoteView').hidden = true;
  document.body.classList.remove('quotes-open');
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  if (quote.wakeLock) quote.wakeLock.release().catch(() => {});
  $('#quotesBtn').focus();
}

$('#quotesBtn').addEventListener('click', () => openQuotes(true));
$('#sceneBtn').addEventListener('click', () => openQuotes(false));
$('#qToggle').addEventListener('click', () => setQuotesVisible(!settings.showQuotes));
$('#qClose').addEventListener('click', closeQuotes);
$('#qNext').addEventListener('click', () => showQuote(1));
$('#qPrev').addEventListener('click', () => showQuote(-1));
$('#qFull').addEventListener('click', () => {
  if (document.fullscreenElement) document.exitFullscreen().catch(() => {});
  else if ($('#quoteView').requestFullscreen) $('#quoteView').requestFullscreen().catch(() => {});
});
document.addEventListener('visibilitychange', () => {
  if (!document.hidden && quoteViewOpen() && !quote.wakeLock) requestWakeLock();
});

// ---------- Media Session (pantalla de bloqueo) ----------
let artToken = 0;
async function updateMediaSession() {
  if (!('mediaSession' in navigator)) return;
  const t = activeTrack();
  const meta = t.type === 'file'
    ? { title: t.name, artist: t.composer, album: `Ondas · ${MODES[t.mode].name}` }
    : { title: t.name, artist: `Ondas · ${MODES[t.mode].name}`, album: GENRES[t.genre] };
  navigator.mediaSession.metadata = new MediaMetadata({ ...meta, artwork: [{ src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' }] });
  const token = ++artToken;
  const png = await trackArtPNG(t);
  if (png && token === artToken) {
    navigator.mediaSession.metadata = new MediaMetadata({ ...meta, artwork: [{ src: png, sizes: '512x512', type: 'image/png' }] });
  }
}
if ('mediaSession' in navigator) {
  const set = (a, fn) => { try { navigator.mediaSession.setActionHandler(a, fn); } catch (_) {} };
  set('play', () => !engine.playing && togglePlay());
  set('pause', () => engine.playing && togglePlay());
  set('stop', () => engine.playing && togglePlay());
  set('nexttrack', () => stepTrack(1));
  set('previoustrack', () => stepTrack(-1));
}

// ---------- Arranque ----------
setChecked('.modes', 'data-mode', settings.mode);
setChecked('#filters', 'data-filter', settings.filter);
setChecked('#intensity', 'data-level', settings.intensity);
setChecked('#timers', 'data-timer', settings.timer);
$('#volume').value = settings.volume;
$('#autoNext').checked = settings.autoNext;
setChecked('#scenes', 'data-scene', settings.scene);
resetTimer();
syncEngine();
viz.resize();

if ('serviceWorker' in navigator && location.protocol === 'https:') {
  navigator.serviceWorker.register('/sw.js').catch(() => {});
}
