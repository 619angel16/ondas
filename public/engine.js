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
  classical: 'Clásica libre',
};

// Brillo máximo para grabaciones (no se apagan tanto como la música sintetizada).
const FILE_TONE = { focus: 20000, relax: 14000, meditate: 10000, sleep: 6500 };

export const INTENSITY = { low: 0.18, medium: 0.32, high: 0.5 };

// Estructura de cada pista: secciones con su "energía" (0–1). Una sección dura
// `cycles` vueltas a la progresión (4 acordes). `prog` cambia la armonía y al
// terminar se vuelve a `loopTo` con variaciones. En Sueño la energía baja poco a poco.
export const ARRANGEMENTS = {
  focus: {
    loopTo: 1,
    sections: [
      { label: 'Intro', cycles: 2, energy: 0.25 },
      { label: 'Entrada', cycles: 3, energy: 0.5 },
      { label: 'Núcleo', cycles: 4, energy: 0.8 },
      { label: 'Variación', cycles: 3, energy: 0.7, prog: 1 },
      { label: 'Respiro', cycles: 2, energy: 0.4 },
      { label: 'Núcleo II', cycles: 4, energy: 0.9, prog: 2 },
      { label: 'Transición', cycles: 2, energy: 0.55 },
    ],
  },
  relax: {
    loopTo: 1,
    sections: [
      { label: 'Intro', cycles: 2, energy: 0.2 },
      { label: 'Calma', cycles: 3, energy: 0.45 },
      { label: 'Apertura', cycles: 3, energy: 0.65 },
      { label: 'Variación', cycles: 3, energy: 0.55, prog: 1 },
      { label: 'Respiro', cycles: 2, energy: 0.3 },
      { label: 'Apertura II', cycles: 3, energy: 0.7, prog: 2 },
    ],
  },
  meditate: {
    loopTo: 1,
    sections: [
      { label: 'Inicio', cycles: 2, energy: 0.15 },
      { label: 'Asentarse', cycles: 3, energy: 0.35 },
      { label: 'Profundidad', cycles: 4, energy: 0.5 },
      { label: 'Variación', cycles: 3, energy: 0.42, prog: 1 },
      { label: 'Quietud', cycles: 3, energy: 0.22 },
    ],
  },
  sleep: {
    loopTo: 3,
    sections: [
      { label: 'Inicio', cycles: 2, energy: 0.42 },
      { label: 'Descenso', cycles: 3, energy: 0.3 },
      { label: 'Calma', cycles: 3, energy: 0.2, prog: 1 },
      { label: 'Profundo', cycles: 4, energy: 0.12 },
      { label: 'Muy profundo', cycles: 6, energy: 0.06, prog: 2 },
    ],
  },
};

const STEPS_PER_CHORD = 16; // dos compases de corcheas
const CHORDS_PER_CYCLE = 4;
const STEPS_PER_CYCLE = STEPS_PER_CHORD * CHORDS_PER_CYCLE;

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


function playSub(ctx, dest, midi, time, dur, level = 0.06) {
  const o = ctx.createOscillator();
  o.frequency.value = mtof(midi);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(level, time + 0.6);
  env.gain.setValueAtTime(level, time + dur * 0.8);
  env.gain.linearRampToValueAtTime(0, time + dur + 0.8);
  o.connect(env).connect(dest);
  o.start(time);
  o.stop(time + dur + 0.9);
  o.onended = () => env.disconnect();
}

// "Swell" de ruido filtrado que anuncia una sección con más energía.
function playSwell(ctx, dest, buffer, time, dur = 4, level = 0.05) {
  const src = ctx.createBufferSource();
  src.buffer = buffer;
  src.loop = true;
  const filt = ctx.createBiquadFilter();
  filt.type = 'bandpass';
  filt.Q.value = 0.8;
  filt.frequency.setValueAtTime(400, time - dur);
  filt.frequency.exponentialRampToValueAtTime(5000, time);
  const env = ctx.createGain();
  env.gain.setValueAtTime(0, time - dur);
  env.gain.linearRampToValueAtTime(level, time - 0.05);
  env.gain.linearRampToValueAtTime(0, time + 1.2);
  src.connect(filt).connect(env).connect(dest);
  src.start(Math.max(ctx.currentTime, time - dur));
  src.stop(time + 1.3);
  src.onended = () => env.disconnect();
}

// ---------- Motivo melódico ----------
// Un patrón de 16 pasos (dos compases) con grados del acorde. Se repite sobre
// cada acorde, de modo que la melodía es reconocible, y muta poco a poco.

class Motif {
  constructor() {
    this.pattern = new Array(STEPS_PER_CHORD).fill(-1);
    this.octave = 12;
  }

  regenerate(density) {
    this.density = density;
    this.octave = rnd() < 0.6 ? 12 : 24;
    this.pattern = this.pattern.map((_, i) => this.newStep(i));
  }

  newStep(i) {
    const weight = i % 8 === 0 ? 1.8 : i % 4 === 0 ? 1.3 : i % 2 === 0 ? 0.9 : 0.45;
    return rnd() < this.density * weight ? Math.floor(rnd() * 6) : -1;
  }

  mutate(amount = 0.2) {
    this.pattern = this.pattern.map((v, i) => (rnd() < amount ? this.newStep(i) : v));
  }

  note(i, chord, extra = 0) {
    const d = this.pattern[i];
    if (d < 0) return null;
    const tones = chord.slice(1);
    const n = tones[d % tones.length] + (d >= tones.length ? 12 : 0);
    return n + this.octave + extra;
  }
}

// ---------- Capas por sonido ----------
// Cada capa tiene su salida (out) para hacer fundidos y reacciona a la energía
// de la sección: con poca energía solo suena lo esencial; con más, entran
// bajo, arpegios, percusión...

function createLayer(engine, genre) {
  const { ctx } = engine;
  const out = ctx.createGain();
  out.gain.value = 0;
  out.connect(engine.musicBus);
  const sources = [];
  const LEVELS = { ambient: 1.3, piano: 2.2, electronic: 2.4, rain: 2.4, brown: 2.0 };
  const layer = { out, genre, level: LEVELS[genre] || 1, chord() {}, step() {}, setEnergy() {} };

  const filter = (type, freq, q = 0.7) => {
    const f = ctx.createBiquadFilter();
    f.type = type; f.frequency.value = freq; f.Q.value = q;
    return f;
  };
  const loopNoise = (buffer, filters, level) => {
    const src = ctx.createBufferSource();
    src.buffer = buffer;
    src.loop = true;
    let node = src;
    for (const f of filters) { node.connect(f); node = f; }
    const g = ctx.createGain();
    g.gain.value = level;
    node.connect(g).connect(out);
    src.start(0, Math.random() * 5);
    sources.push(src);
    return g;
  };
  const ramp = (param, v, t, secs = 6) => {
    param.cancelScheduledValues(t);
    param.setValueAtTime(param.value, t);
    param.linearRampToValueAtTime(v, t + secs);
  };
  const arpNote = (chord, i, base) => {
    const tones = [...chord.slice(0, 4), chord[1] + 12];
    const order = [0, 1, 2, 3, 4, 3, 2, 1];
    return tones[order[(i / 2) % order.length]] + base;
  };

  if (genre === 'ambient') {
    loopNoise(engine.noise.pink, [filter('lowpass', 1200), filter('highpass', 120)], 0.025);
    layer.chord = (t, chord, dur, c) => {
      playPad(ctx, out, chord, t, dur, 0.03 + 0.025 * c.energy, 'triangle');
      if (c.energy > 0.5) playSub(ctx, out, chord[0] - 12, t, dur, 0.06 * c.energy);
    };
    layer.step = (t, i, chord, c) => {
      const n = c.motif.note(i, chord, 12);
      if (n && rnd() < 0.35 + 0.5 * c.energy) playBell(ctx, out, n, t, 0.04);
      if (c.energy > 0.6 && i % 2 === 0 && rnd() < 0.75) playPluck(ctx, out, arpNote(chord, i, 24), t, 0.022, 1.4);
    };
  } else if (genre === 'piano') {
    layer.chord = (t, chord, dur, c) => {
      playPad(ctx, out, chord.slice(0, 3), t, dur, 0.012 + 0.016 * c.energy, 'sine');
      playPluck(ctx, out, chord[0] - 12, t, 0.09, 4);
    };
    layer.step = (t, i, chord, c) => {
      // Mano izquierda: acorde partido cuando hay energía.
      if (c.energy > 0.5 && i % 2 === 0 && i > 0) playPluck(ctx, out, arpNote(chord, i, 0), t, 0.035 + 0.02 * c.energy, 2.2);
      else if (c.energy > 0.3 && i === 8) playPluck(ctx, out, chord[1] - 12, t, 0.06, 3);
      // Mano derecha: el motivo.
      const n = c.motif.note(i, chord);
      if (n) playPluck(ctx, out, n, t, 0.085, 2.8);
    };
  } else if (genre === 'electronic') {
    const warm = filter('lowpass', 2500);
    out.disconnect();
    out.connect(warm).connect(engine.musicBus);
    layer.setEnergy = (e, t) => ramp(warm.frequency, 1400 + 3200 * e, t);
    layer.chord = (t, chord, dur, c) => playPad(ctx, out, chord.slice(1), t, dur, 0.018 + 0.016 * c.energy, 'sawtooth');
    layer.step = (t, i, chord, c) => {
      const e = c.energy;
      const sd = engine.stepDur();
      if (e > 0.3 && (e > 0.65 || i % 4 === 0)) playBass(ctx, out, chord[0] - 12, t, sd * (e > 0.65 ? 0.95 : 1.9), 0.07);
      if (e > 0.5 && i % 2 === 1) playNoiseBurst(ctx, out, engine.noise.white, t, { level: 0.018 + 0.012 * e, dur: 0.03, freq: 7500 });
      if (e > 0.78 && i % 8 === 6) playNoiseBurst(ctx, out, engine.noise.white, t, { level: 0.02, dur: 0.18, freq: 6000 });
      if (e > 0.62 && c.bpm >= 60 && i % 4 === 0) playKick(ctx, out, t, c.bpm >= 80 ? 0.17 : 0.1);
      const n = c.motif.note(i, chord, 12);
      if (n && i % 2 === 0) playPluck(ctx, out, n, t, 0.045, 1.2);
    };
  } else if (genre === 'rain') {
    const rain = loopNoise(engine.noise.pink, [filter('highpass', 400), filter('lowpass', 5000)], 0.14);
    loopNoise(engine.noise.brown, [filter('lowpass', 500)], 0.07);
    layer.setEnergy = (e, t) => ramp(rain.gain, 0.1 + 0.1 * e, t, 10);
    layer.chord = (t, chord, dur, c) => playPad(ctx, out, chord.slice(0, 3), t, dur, 0.012 + 0.02 * c.energy, 'sine');
    layer.step = (t, i, chord, c) => {
      const drops = Math.floor(rnd() * (1.5 + 3 * c.energy));
      for (let k = 0; k < drops; k++) {
        playNoiseBurst(ctx, out, engine.noise.white, t + rnd() * engine.stepDur(), {
          type: 'bandpass', freq: 1500 + rnd() * 4500, q: 6, level: 0.05 + rnd() * 0.06, dur: 0.02 + rnd() * 0.03,
        });
      }
      // Un piano lejano bajo la lluvia cuando la sección lo pide.
      const n = c.energy > 0.35 ? c.motif.note(i, chord) : null;
      if (n && rnd() < 0.5) playPluck(ctx, out, n, t, 0.04, 3.2);
    };
  } else if (genre === 'brown') {
    const lp = filter('lowpass', 700);
    loopNoise(engine.noise.brown, [lp], 0.35);
    const air = loopNoise(engine.noise.pink, [filter('lowpass', 2500)], 0.03);
    layer.setEnergy = (e, t) => {
      ramp(lp.frequency, 420 + 520 * e, t, 12);
      ramp(air.gain, 0.015 + 0.035 * e, t, 12);
    };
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
    this.intensity = 'medium';
    this.volume = 0.8;
    this.layer = null;
    this.timer = null;
    this.track = null;
    this.chords = MODES.focus.progressions[0];
    this.bpm = MODES.focus.bpm;
    this.bright = 1;
    this.density = 1;
    this.energy = 0.3;
    this.motif = new Motif();
    this.section = { index: 0, cycle: 0, loop: 0 };
    this.onSection = null; // callback para la interfaz
    this.step = 0;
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

    // Reproductor de grabaciones: pasa por la misma modulación (sin reverberación).
    this.media = new Audio();
    this.media.crossOrigin = 'anonymous';
    this.media.preload = 'auto';
    this.mediaGain = ctx.createGain();
    this.mediaGain.gain.value = 0.9;
    ctx.createMediaElementSource(this.media).connect(this.mediaGain).connect(this.amGain);
    this.media.addEventListener('ended', () => this.onEnded && this.onEnded());
    this.media.addEventListener('error', () => {
      if (this.isFile && this.playing && this.onMediaError) this.onMediaError();
    });

    this.applyMode(0);
  }

  get isFile() { return !!(this.track && this.track.type === 'file'); }

  mediaProgress() {
    if (!this.media || !this.isFile) return null;
    return { current: this.media.currentTime || 0, duration: this.media.duration || this.track.duration || 0 };
  }

  fadeTo(v, secs) {
    const t = this.ctx.currentTime;
    this.fader.gain.cancelScheduledValues(t);
    this.fader.gain.setValueAtTime(this.fader.gain.value, t);
    this.fader.gain.linearRampToValueAtTime(v, t + secs);
  }

  async playMedia() {
    if (this.media.src !== this.track.url) this.media.src = this.track.url;
    // Las grabaciones de ambiente (lluvia) se repiten sin fin.
    this.media.loop = !!this.track.loop;
    try {
      await this.media.play();
    } catch (err) {
      if (err && err.name !== 'AbortError' && this.onMediaError) this.onMediaError();
    }
  }

  replay() {
    if (!this.isFile || !this.media) return;
    this.media.currentTime = 0;
    if (this.playing) this.playMedia();
  }

  get modeCfg() { return MODES[this.mode]; }
  get arrangement() { return ARRANGEMENTS[this.mode]; }
  stepDur() { return 60 / this.bpm / 2; }

  toneTarget() {
    if (this.isFile) return FILE_TONE[this.mode];
    return this.modeCfg.cutoff * this.bright * (0.6 + 0.55 * this.energy);
  }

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
    set(this.tone.frequency, this.toneTarget());
  }

  // ---- Secciones ----

  sectionInfo() {
    if (this.isFile) return null;
    const arr = this.arrangement;
    const s = arr.sections[this.section.index];
    return {
      sections: arr.sections,
      index: this.section.index,
      cycle: this.section.cycle,
      label: s.label,
      energy: s.energy,
      cycleSeconds: STEPS_PER_CYCLE * this.stepDur(),
      loop: this.section.loop,
    };
  }

  // Prepara la sección actual: energía, armonía, motivo y timbre.
  enterSection(time, { immediate = false } = {}) {
    const s = this.arrangement.sections[this.section.index];
    const prevEnergy = this.energy;
    this.energy = s.energy;
    const m = this.modeCfg;
    const progIdx = ((this.track ? this.track.prog : 0) + (s.prog || 0) + this.section.loop) % m.progressions.length;
    const transpose = this.track ? this.track.transpose || 0 : 0;
    this.chords = m.progressions[progIdx].map((c) => c.map((n) => n + transpose));
    this.motif.regenerate(m.noteProb * this.density * (0.35 + 0.9 * this.energy));

    if (this.ctx) {
      const t = Math.max(time, this.ctx.currentTime);
      const secs = immediate ? 0.5 : 8;
      for (const [param, v] of [[this.tone.frequency, this.toneTarget()], [this.reverbSend.gain, 0.45 - 0.17 * this.energy]]) {
        param.cancelScheduledValues(t);
        param.setValueAtTime(param.value, t);
        param.linearRampToValueAtTime(v, t + secs);
      }
      if (this.layer) this.layer.setEnergy(this.energy, t);
      if (!immediate && this.playing && this.energy > prevEnergy + 0.15 && this.mode !== 'sleep' && this.genre !== 'brown') {
        playSwell(this.ctx, this.layer.out, this.noise.pink, time, Math.min(6, STEPS_PER_CHORD * this.stepDur()), 0.04);
      }
    }
    if (this.onSection && !this.isFile) {
      const delay = this.ctx ? Math.max(0, (time - this.ctx.currentTime) * 1000) : 0;
      setTimeout(() => this.onSection && !this.isFile && this.onSection(this.sectionInfo()), delay);
    }
  }

  advanceCycle(time) {
    const arr = this.arrangement;
    this.section.cycle++;
    if (this.section.cycle >= arr.sections[this.section.index].cycles) {
      this.section.cycle = 0;
      this.section.index++;
      if (this.section.index >= arr.sections.length) {
        this.section.index = arr.loopTo;
        this.section.loop++;
      }
      this.enterSection(time);
    } else {
      this.motif.mutate(0.2);
      if (this.onSection) {
        const delay = Math.max(0, (time - this.ctx.currentTime) * 1000);
        setTimeout(() => this.onSection && this.onSection(this.sectionInfo()), delay);
      }
    }
  }

  // Una pista = modo + sonido + progresión + tonalidad + tempo + brillo + semilla.
  setTrack(track) {
    if (this.track && this.track.id === track.id) return;
    const wasFile = this.isFile;
    if (track.type === 'file') {
      this.track = track;
      this.mode = track.mode;
      this.genre = track.genre || 'classical';
      this.applyMode();
      if (this.playing) {
        clearInterval(this.timer);
        if (this.layer) { this.layer.stop(this.ctx.currentTime); this.layer = null; }
        // Fundido corto entre grabaciones.
        this.fadeTo(0, 0.5);
        const id = track.id;
        setTimeout(() => {
          if (!this.playing || this.track.id !== id) return;
          this.media.currentTime = 0;
          this.playMedia();
          this.fadeTo(1, 1.5);
        }, wasFile ? 550 : 50);
      }
      return;
    }
    if (wasFile && this.media) this.media.pause();
    const m = MODES[track.mode];
    this.track = track;
    this.mode = track.mode;
    this.genre = track.genre;
    this.bpm = m.bpm * (track.tempo || 1);
    this.bright = track.bright || 1;
    this.density = track.density || 1;
    rnd = mulberry32(track.seed || 1);
    this.section = { index: 0, cycle: 0, loop: 0 };
    this.step = 0;
    this.enterSection(this.ctx ? this.ctx.currentTime : 0, { immediate: true });
    this.applyMode();
    if (this.playing) {
      this.nextTime = this.ctx.currentTime + 0.1;
      this.swapLayer();
      if (wasFile) {
        this.fadeTo(1, 2);
        clearInterval(this.timer);
        this.timer = setInterval(() => this.tick(), 50);
      }
    }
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
    if (this.isFile) {
      this.applyMode(0);
      this.fadeTo(1, 1.5);
      await this.playMedia();
      return;
    }
    // Al reanudar, la pista sigue en la sección donde estaba, desde el inicio de su vuelta.
    this.step = 0;
    this.applyMode(0);
    this.swapLayer();
    this.fader.gain.cancelScheduledValues(t);
    this.fader.gain.setValueAtTime(this.fader.gain.value, t);
    this.fader.gain.linearRampToValueAtTime(1, t + 3);
    this.nextTime = t + 0.1;
    clearInterval(this.timer);
    this.timer = setInterval(() => this.tick(), 50);
    this.tick();
    if (this.onSection) this.onSection(this.sectionInfo());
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
          if (this.media) this.media.pause();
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
    this.layer.setEnergy(this.energy, t);
    this.layer.out.gain.setValueAtTime(0, t);
    this.layer.out.gain.linearRampToValueAtTime(this.layer.level, t + 2);
    // El pad arranca de inmediato en lugar de esperar al próximo acorde.
    const idx = Math.floor(this.step / STEPS_PER_CHORD) % this.chords.length;
    const remaining = STEPS_PER_CHORD - (this.step % STEPS_PER_CHORD);
    this.layer.chord(t + 0.05, this.chords[idx], remaining * this.stepDur(), this.stepCfg());
  }

  stepCfg() {
    return { energy: this.energy, bpm: this.bpm, motif: this.motif };
  }

  tick() {
    if (!this.playing || this.isFile) return;
    // En segundo plano los temporizadores se ralentizan: programamos más lejos.
    const ahead = document.hidden ? 2 : 0.3;
    while (this.nextTime < this.ctx.currentTime + ahead) {
      if (this.step > 0 && this.step % STEPS_PER_CYCLE === 0) this.advanceCycle(this.nextTime);
      const cfg = this.stepCfg();
      const i = this.step % STEPS_PER_CHORD;
      const chord = this.chords[Math.floor(this.step / STEPS_PER_CHORD) % this.chords.length];
      if (i === 0 && this.step > 0) this.layer.chord(this.nextTime, chord, STEPS_PER_CHORD * this.stepDur(), cfg);
      this.layer.step(this.nextTime, i, chord, cfg);
      this.nextTime += this.stepDur();
      this.step++;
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
