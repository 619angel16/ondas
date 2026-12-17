// Visualizador circular: anillos que respiran y una onda radial según el espectro.
export function createVisualizer(canvas, engine) {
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

  return { resize, draw, start: drawLoop };
}
