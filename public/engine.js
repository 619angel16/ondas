// Motor de audio generativo de Ondas.
// Toda la música se sintetiza en el navegador con la Web Audio API:
// acordes, melodías y texturas se generan en tiempo real y pasan por una
// modulación de amplitud (AM) cuya frecuencia depende del modo elegido.

export const MODES = {
  focus: {
    name: 'Concentración',
    amRate: 14,
    depthScale: 1,
    bpm: 92,
    cutoff: 2600,
    noteProb: 0.42,
    progressions: [
      [
        [50, 57, 60, 65, 69], // Rem9
        [46, 53, 57, 62, 65], // Sib maj7
        [53, 60, 64, 67, 72], // Fa maj7
        [48, 55, 59, 64, 67], // Do maj7
      ],
      [[45, 52, 55, 60, 64], [41, 48, 53, 57, 64], [48, 55, 59, 64, 67], [43, 50, 55, 59, 64]],
      [[52, 55, 59, 62, 66], [48, 52, 55, 59, 64], [50, 54, 57, 62, 64], [45, 52, 55, 59, 64]],
    ],
  },
  relax: {
    name: 'Relajación',
    amRate: 10,
    depthScale: 0.85,
    bpm: 66,
    cutoff: 1800,
    noteProb: 0.28,
    progressions: [
      [
        [52, 59, 63, 66, 71], // Mi maj9
        [54, 61, 64, 69, 73], // Fa#m11
        [49, 56, 61, 64, 68], // Do#m7
        [45, 52, 57, 61, 64], // La maj7
      ],
      [[50, 54, 57, 61, 64], [47, 54, 57, 62, 66], [43, 50, 54, 59, 62], [45, 52, 57, 59, 64]],
      [[41, 48, 52, 57, 60], [40, 47, 50, 55, 59], [38, 45, 53, 57, 64], [36, 43, 50, 52, 59]],
    ],
  },
  meditate: {
    name: 'Meditación',
    amRate: 6,
    depthScale: 0.7,
    bpm: 54,
    cutoff: 1300,
    noteProb: 0.16,
    progressions: [
      [
        [48, 55, 60, 62, 67], // Do sus2
        [48, 55, 60, 64, 67], // Do
        [46, 53, 58, 62, 65], // Sib
        [48, 55, 60, 62, 67], // Do sus2
      ],
      [[50, 57, 62, 64, 69], [50, 57, 62, 66, 69], [50, 57, 60, 64, 69], [50, 57, 62, 64, 69]],
      [[45, 52, 57, 59, 64], [45, 52, 57, 60, 64], [43, 50, 55, 59, 62], [45, 52, 57, 59, 64]],
    ],
  },
  sleep: {
    name: 'Sueño',
    amRate: 3,
    depthScale: 0.5,
    bpm: 46,
    cutoff: 850,
    noteProb: 0.1,
    progressions: [
      [
        [45, 52, 55, 60, 64], // Lam9
        [41, 48, 52, 57, 60], // Fa maj7
        [43, 50, 55, 59, 62], // Sol
        [40, 47, 52, 55, 59], // Mim7
      ],
      [[41, 48, 52, 57, 60], [38, 45, 50, 53, 57], [36, 43, 48, 52, 55], [41, 48, 53, 57, 60]],
      [[43, 50, 55, 59, 62], [40, 47, 52, 55, 59], [36, 43, 48, 52, 59], [38, 45, 50, 54, 57]],
    ],
  },
};

export const GENRES = {
  ambient: 'Ambiente',
  piano: 'Piano',
  electronic: 'Electrónica',
  rain: 'Lluvia',
  brown: 'Ruido marrón',
};

export const INTENSITY = { low: 0.18, medium: 0.32, high: 0.5 };

const STEPS_PER_CHORD = 16; // dos compases de corcheas

const mtof = (m) => 440 * Math.pow(2, (m - 69) / 12);
// Generador pseudoaleatorio con semilla: cada pista tiene su "huella".
function mulberry32(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
let rnd = Math.random;
const pick = (arr) => arr[Math.floor(rnd() * arr.length)];

function makeNoiseBuffer(ctx, type, seconds = 6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    if (type === 'white') {
      for (let i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    } else if (type === 'pink') {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.969 * b2 + w * 0.153852;
        b3 = 0.8665 * b3 + w * 0.3104856;
        b4 = 0.55 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.016898;
        d[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.11;
        b6 = w * 0.115926;
      }
    } else {
      let last = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        last = (last + 0.02 * w) / 1.02;
        d[i] = last * 3.5;
      }
    }
    // Fundido en los bordes para que el bucle no haga clic.
    const f = Math.floor(ctx.sampleRate * 0.05);
    for (let i = 0; i < f; i++) {
      const g = i / f;
      d[i] *= g;
      d[len - 1 - i] *= g;
    }
  }
  return buf;
}

function makeImpulse(ctx, seconds = 3.5, decay = 2.6) {
  const len = Math.floor(ctx.sampleRate * seconds);
  const buf = ctx.createBuffer(2, len, ctx.sampleRate);
  for (let ch = 0; ch < 2; ch++) {
    const d = buf.getChannelData(ch);
    for (let i = 0; i < len; i++) {
      d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, decay);
    }
  }
  return buf;
}

// ---------- Instrumentos ----------

function playPad(ctx, dest, notes, time, dur, level = 0.05, type = 'triangle') {
  const attack = Math.min(2.5, dur * 0.35);
  const release = 3;
  const end = time + dur + release;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(level, time + attack);
  env.gain.setValueAtTime(level, time + dur);
  env.gain.linearRampToValueAtTime(0, end);
  env.connect(dest);
  for (const n of notes) {
    for (const det of [-6, 6]) {
      const o = ctx.createOscillator();
      o.type = type;
      o.frequency.value = mtof(n);
      o.detune.value = det + (rnd() * 4 - 2);
      o.connect(env);
      o.start(time);
      o.stop(end + 0.05);
    }
  }
  setTimeout(() => env.disconnect(), (end - ctx.currentTime + 1) * 1000);
}

function playPluck(ctx, dest, midi, time, level = 0.12, decay = 2.4) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = rnd() * 0.8 - 0.4;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(level, time + 0.008);
  env.gain.exponentialRampToValueAtTime(0.0008, time + decay);
  env.connect(pan).connect(dest);
  const f = mtof(midi);
  [[1, 1], [2, 0.32], [3, 0.12], [4, 0.05]].forEach(([h, a]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.type = 'sine';
    o.frequency.value = f * h;
    g.gain.value = a;
    o.connect(g).connect(env);
    o.start(time);
    o.stop(time + decay + 0.05);
  });
  setTimeout(() => pan.disconnect(), (time + decay - ctx.currentTime + 1) * 1000);
}

function playBell(ctx, dest, midi, time, level = 0.05, decay = 5) {
  const pan = ctx.createStereoPanner();
  pan.pan.value = rnd() * 1.2 - 0.6;
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(level, time + 0.02);
  env.gain.exponentialRampToValueAtTime(0.0005, time + decay);
  env.connect(pan).connect(dest);
  const f = mtof(midi);
  [[1, 1], [2.76, 0.25], [5.4, 0.06]].forEach(([r, a]) => {
    const o = ctx.createOscillator();
    const g = ctx.createGain();
    o.frequency.value = f * r;
    g.gain.value = a;
    o.connect(g).connect(env);
    o.start(time);
    o.stop(time + decay + 0.05);
  });
  setTimeout(() => pan.disconnect(), (time + decay - ctx.currentTime + 1) * 1000);
}

function playNoiseBurst(ctx, dest, buffer, time, { dur = 0.04, level = 0.05, freq = 8000, q = 0.8, type = 'highpass' } = {}) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  const filt = ctx.createBiquadFilter();
  filt.type = type;
  filt.frequency.value = freq;
  filt.Q.value = q;
  const env = ctx.createGain();
  env.gain.setValueAtTime(level, time);
  env.gain.exponentialRampToValueAtTime(0.0005, time + dur);
  src.connect(filt).connect(env).connect(dest);
  src.start(time, rnd() * (buffer.duration - 1));
  src.stop(time + dur + 0.02);
  src.onended = () => env.disconnect();
}

function playBass(ctx, dest, midi, time, dur, level = 0.09) {
  const o = ctx.createOscillator();
  o.type = 'sawtooth';
  o.frequency.value = mtof(midi);
  const filt = ctx.createBiquadFilter();
  filt.type = 'lowpass';
  filt.Q.value = 4;
  filt.frequency.setValueAtTime(900, time);
  filt.frequency.exponentialRampToValueAtTime(140, time + dur * 0.9);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(level, time + 0.01);
  env.gain.exponentialRampToValueAtTime(0.001, time + dur);
  o.connect(filt).connect(env).connect(dest);
  o.start(time);
  o.stop(time + dur + 0.05);
  o.onended = () => env.disconnect();
}

function playKick(ctx, dest, time, level = 0.22) {
  const o = ctx.createOscillator();
  o.frequency.setValueAtTime(110, time);
  o.frequency.exponentialRampToValueAtTime(42, time + 0.18);
  const env = ctx.createGain();
  env.gain.setValueAtTime(level, time);
  env.gain.exponentialRampToValueAtTime(0.001, time + 0.35);
  o.connect(env).connect(dest);
  o.start(time);
  o.stop(time + 0.4);
  o.onended = () => env.disconnect();
}

// ---------- Capas por género ----------
// Cada capa tiene una salida propia (out) para poder hacer fundidos
// al cambiar de género sin cortar el sonido.

class Melody {
  constructor() { this.last = null; }
  next(chord, low = 12, high = 24) {
    const pool = [];
    for (const n of chord) { pool.push(n + low); pool.push(n + high); }
    pool.sort((a, b) => a - b);
    if (this.last == null) { this.last = pick(pool); return this.last; }
    // Paso cercano a la nota anterior: melodías suaves y predecibles.
    const near = pool.filter((n) => Math.abs(n - this.last) <= 7 && n !== this.last);
    this.last = pick(near.length ? near : pool);
    return this.last;
  }
}

function createLayer(engine, genre) {
  const { ctx } = engine;
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(engine.musicBus);
  const sources = [];
  const melody = new Melody();
  const LEVELS = { ambient: 1.3, piano: 2.2, electronic: 2.4, rain: 2.4, brown: 2.0 };
  const layer = { out, genre, level: LEVELS[genre] || 1, chord() {}, step() {} };

  const loopNoise = (buffer, filters, level) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    let node = src;
    for (const f of filters) { node.connect(f); node = f; }
    const g = ctx.createGain();
    g.gain.value = level;
    node.connect(g).connect(out);
    src.start();
    sources.push(src);
    return g;
  };
  const filter = (type, freq, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    return f;
  };

  if (genre === 'ambient') {
    layer.chord = (t, chord, dur) => playPad(ctx, out, chord, t, dur, 0.045, 'triangle');
    layer.step = (t, i, chord, mode) => {
      if (rnd() < mode.noteProb * 0.45) playBell(ctx, out, melody.next(chord, 12, 24), t, 0.045);
    };
    loopNoise(engine.noise.pink, [filter('lowpass', 1200), filter('highpass', 120)], 0.025);
  } else if (genre === 'piano') {
    layer.chord = (t, chord, dur) => {
      playPad(ctx, out, chord.slice(0, 3), t, dur, 0.025, 'sine');
      playPluck(ctx, out, chord[0] - 12, t, 0.1, 4);
    };
    layer.step = (t, i, chord, mode) => {
      const strong = i % 4 === 0;
      if (rnd() < mode.noteProb * (strong ? 1.5 : 0.8)) playPluck(ctx, out, melody.next(chord, 12, 24), t, 0.09, 2.8);
    };
  } else if (genre === 'electronic') {
    layer.chord = (t, chord, dur) => playPad(ctx, out, chord.slice(1), t, dur, 0.03, 'sawtooth');
    layer.step = (t, i, chord, mode) => {
      const stepDur = engine.stepDur();
      if (mode.bpm >= 80 || i % 2 === 0) playBass(ctx, out, chord[0] - 12, t, stepDur * 0.95, 0.07);
      if (i % 2 === 1) playNoiseBurst(ctx, out, engine.noise.white, t, { level: 0.025, dur: 0.03, freq: 7500 });
      if (mode.bpm >= 60 && i % 4 === 0) playKick(ctx, out, t, mode.bpm >= 80 ? 0.18 : 0.1);
      if (i % 2 === 0 && rnd() < mode.noteProb * 0.7) playPluck(ctx, out, melody.next(chord, 24, 24), t, 0.045, 1.2);
    };
    // La capa electrónica pasa por un filtro propio para sonar redonda.
    const warm = filter('lowpass', 3500);
    out.disconnect();
    out.connect(warm).connect(engine.musicBus);
  } else if (genre === 'rain') {
    loopNoise(engine.noise.pink, [filter('highpass', 400), filter('lowpass', 5000)], 0.16);
    loopNoise(engine.noise.brown, [filter('lowpass', 500)], 0.07);
    layer.chord = (t, chord, dur) => playPad(ctx, out, chord.slice(0, 3), t, dur, 0.022, 'sine');
    layer.step = (t) => {
      const drops = 1 + Math.floor(rnd() * 3);
      for (let k = 0; k < drops; k++) {
        playNoiseBurst(ctx, out, engine.noise.white, t + rnd() * engine.stepDur(), {
          type: 'bandpass', freq: 1500 + rnd() * 4500, q: 6, level: 0.05 + rnd() * 0.06, dur: 0.02 + rnd() * 0.03,
        });
      }
    };
  } else if (genre === 'brown') {
    loopNoise(engine.noise.brown, [filter('lowpass', 700)], 0.35);
    loopNoise(engine.noise.pink, [filter('lowpass', 2500)], 0.03);
  }

  layer.stop = (when) => {
    out.gain.cancelScheduledValues(when);
    out.gain.setValueAtTime(out.gain.value, when);
    out.gain.linearRampToValueAtTime(0, when + 1.5);
    setTimeout(() => {
      sources.forEach((s) => { try { s.stop(); } catch (_) {} });
      out.disconnect();
    }, 2500);
  };
  return layer;
}

// ---------- Motor ----------

export class Engine {
  constructor() {
    this.ctx = null;
    this.playing = false;
    this.mode = 'focus';
    this.genre = 'ambient';
    this.track = null;
    this.chords = MODES.focus.progressions[0];
    this.bpm = MODES.focus.bpm;
    this.bright = 1;
    this.density = 1;
    this.intensity = 'medium';
    this.volume = 0.8;
    this.layer = null;
    this.timer = null;
  }

  init() {
    if (this.ctx) return;
    const ctx = (this.ctx = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'playback' }));
    this.noise = {
      white: makeNoiseBuffer(ctx, 'white'),
      pink: makeNoiseBuffer(ctx, 'pink'),
      brown: makeNoiseBuffer(ctx, 'brown'),
    };

    this.musicBus = ctx.createGain();
    this.reverb = ctx.createConvolver();
    this.reverb.buffer = makeImpulse(ctx);
    this.reverbSend = ctx.createGain();
    this.reverbSend.gain.value = 0.35;

    // Modulación de amplitud: ganancia base + LFO sinusoidal.
    this.amGain = ctx.createGain();
    this.lfo = ctx.createOscillator();
    this.lfoDepth = ctx.createGain();
    this.lfo.connect(this.lfoDepth).connect(this.amGain.gain);
    this.lfo.start();

    this.tone = ctx.createBiquadFilter();
    this.tone.type = 'lowpass';
    this.tone.Q.value = 0.5;

    this.fader = ctx.createGain();
    this.fader.gain.value = 0;
    this.vol = ctx.createGain();
    this.vol.gain.value = this.volume;
    this.compressor = ctx.createDynamicsCompressor();
    this.compressor.threshold.value = -18;
    this.compressor.ratio.value = 3;
    this.analyser = ctx.createAnalyser();
    this.analyser.fftSize = 1024;
    this.analyser.smoothingTimeConstant = 0.85;

    this.musicBus.connect(this.amGain);
    this.musicBus.connect(this.reverbSend).connect(this.reverb).connect(this.amGain);
    this.amGain.connect(this.tone).connect(this.fader).connect(this.compressor).connect(this.vol).connect(this.analyser);
    this.analyser.connect(ctx.destination);

    this.applyMode(0);
  }

  get modeCfg() { return MODES[this.mode]; }
  stepDur() { return 60 / this.bpm / 2; }

  applyMode(ramp = 2) {
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    const m = this.modeCfg;
    const depth = INTENSITY[this.intensity] * m.depthScale;
    const set = (param, v) => {
      param.cancelScheduledValues(t);
      param.setValueAtTime(param.value, t);
      if (ramp) param.linearRampToValueAtTime(v, t + ramp); else param.setValueAtTime(v, t);
    };
    set(this.lfo.frequency, m.amRate);
    set(this.lfoDepth.gain, depth / 2);
    set(this.amGain.gain, 1 - depth / 2);
    set(this.tone.frequency, m.cutoff * this.bright);
  }

  async start() {
    this.init();
    if (navigator.audioSession) {
      try { navigator.audioSession.type = 'playback'; } catch (_) {}
    }
    await this.ctx.resume();
    if (this.playing) return;
    this.playing = true;
    const t = this.ctx.currentTime;
    this.swapLayer();
    this.fader.gain.cancelScheduledValues(t);
    this.fader.gain.setValueAtTime(this.fader.gain.value, t);
    this.fader.gain.linearRampToValueAtTime(1, t + 3);
    this.step = 0;
    this.nextTime = t + 0.1;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 50);
    this.tick();
  }

  stop(fade = 1.5) {
    if (!this.ctx || !this.playing) return Promise.resolve();
    this.playing = false;
    const t = this.ctx.currentTime;
    this.fader.gain.cancelScheduledValues(t);
    this.fader.gain.setValueAtTime(this.fader.gain.value, t);
    this.fader.gain.linearRampToValueAtTime(0, t + fade);
    clearInterval(this.timer);
    return new Promise((resolve) => {
      setTimeout(() => {
        if (!this.playing) {
          if (this.layer) { this.layer.stop(this.ctx.currentTime); this.layer = null; }
          this.ctx.suspend();
        }
        resolve();
      }, fade * 1000 + 200);
    });
  }

  swapLayer() {
    const t = this.ctx.currentTime;
    if (this.layer) this.layer.stop(t);
    this.layer = createLayer(this, this.genre);
    this.layer.out.gain.setValueAtTime(0, t);
    this.layer.out.gain.linearRampToValueAtTime(this.layer.level, t + 2);
    // Arranca el pad de inmediato en lugar de esperar al próximo acorde.
    const idx = Math.floor((this.step || 0) / STEPS_PER_CHORD) % this.chords.length;
    const remaining = STEPS_PER_CHORD - ((this.step || 0) % STEPS_PER_CHORD);
    this.layer.chord(t + 0.05, this.chords[idx], remaining * this.stepDur());
  }

  tick() {
    if (!this.playing) return;
    // En segundo plano los temporizadores se ralentizan: programamos más lejos.
    const ahead = document.hidden ? 2 : 0.3;
    const cfg = { noteProb: this.modeCfg.noteProb * this.density, bpm: this.bpm };
    while (this.nextTime < this.ctx.currentTime + ahead) {
      const i = this.step % STEPS_PER_CHORD;
      const chord = this.chords[Math.floor(this.step / STEPS_PER_CHORD) % this.chords.length];
      if (i === 0) this.layer.chord(this.nextTime, chord, STEPS_PER_CHORD * this.stepDur());
      this.layer.step(this.nextTime, i, chord, cfg);
      this.nextTime += this.stepDur();
      this.step++;
    }
  }

  // Una pista = modo + sonido + progresión + tonalidad + tempo + brillo + semilla.
  setTrack(track) {
    if (this.track && this.track.id === track.id) return;
    const m = MODES[track.mode];
    this.track = track;
    this.mode = track.mode;
    this.genre = track.genre;
    const prog = m.progressions[(track.prog || 0) % m.progressions.length];
    this.chords = prog.map((c) => c.map((n) => n + (track.transpose || 0)));
    this.bpm = m.bpm * (track.tempo || 1);
    this.bright = track.bright || 1;
    this.density = track.density || 1;
    rnd = mulberry32(track.seed || 1);
    this.applyMode();
    if (this.playing) {
      this.step = 0;
      this.nextTime = this.ctx.currentTime + 0.1;
      this.swapLayer();
    }
  }

  setIntensity(level) {
    this.intensity = level;
    this.applyMode(1);
  }

  setVolume(v) {
    this.volume = v;
    if (this.ctx) this.vol.gain.setTargetAtTime(v, this.ctx.currentTime, 0.05);
  }

  chime() {
    this.init();
    const ctx = this.ctx;
    const play = () => {
      const t = ctx.currentTime + 0.05;
      const g = ctx.createGain();
      g.gain.value = 1.4;
      g.connect(this.vol);
      playBell(ctx, g, 76, t, 0.12, 4);
      playBell(ctx, g, 83, t + 0.35, 0.1, 4);
      playBell(ctx, g, 88, t + 0.7, 0.08, 5);
      setTimeout(() => {
        g.disconnect();
        if (!this.playing) ctx.suspend();
      }, 7000);
    };
    if (ctx.state === 'suspended') ctx.resume().then(play); else play();
  }
}
