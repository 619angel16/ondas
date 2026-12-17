import { MUSIC } from './music.js';

// Biblioteca de pistas originales de Ondas.
// Cada pista es una "receta" para el generador: modo, sonido, progresión de acordes,
// transposición (semitonos), tempo relativo, brillo, densidad de notas y semilla.
// Las portadas se dibujan por código a partir de esos mismos datos.

const T = (id, name, mode, genre, mood, prog, transpose, tempo, bright, density, seed) =>
  ({ id, name, mode, genre, mood, prog, transpose, tempo, bright, density, seed });

export const TRACKS = [
  // Concentración
  T('f01', 'Flujo profundo', 'focus', 'ambient', 'Sereno', 0, 0, 1, 1, 1, 11),
  T('f02', 'Cuarzo', 'focus', 'piano', 'Claro', 1, 2, 1.02, 1.1, 1.1, 23),
  T('f03', 'Circuito suave', 'focus', 'electronic', 'Constante', 0, -2, 1.06, 1, 0.9, 37),
  T('f04', 'Biblioteca de noche', 'focus', 'piano', 'Íntimo', 2, -3, 0.95, 0.85, 0.9, 41),
  T('f05', 'Línea recta', 'focus', 'electronic', 'Enérgico', 1, 0, 1.1, 1.15, 1, 53),
  T('f06', 'Arquitecto', 'focus', 'ambient', 'Expansivo', 2, 3, 1, 1.1, 1.2, 67),
  T('f07', 'Pulso de neón', 'focus', 'electronic', 'Brillante', 2, 2, 1.08, 1.25, 1.1, 71),
  T('f08', 'Granito', 'focus', 'brown', 'Neutro', 0, 0, 1, 0.9, 1, 83),
  T('f09', 'Tinta azul', 'focus', 'piano', 'Reflexivo', 0, -1, 0.97, 0.95, 1, 97),
  T('f10', 'Lluvia en la ventana', 'focus', 'rain', 'Acogedor', 1, -2, 1, 0.9, 1, 101),
  T('f11', 'Motor silencioso', 'focus', 'electronic', 'Hipnótico', 0, 1, 1.04, 0.9, 0.8, 113),
  T('f12', 'Horizonte claro', 'focus', 'ambient', 'Luminoso', 1, 5, 1.02, 1.2, 1, 127),

  // Relajación
  T('r01', 'Marea lenta', 'relax', 'ambient', 'Tranquilo', 0, 0, 1, 1, 1, 131),
  T('r02', 'Tarde de té', 'relax', 'piano', 'Cálido', 1, 0, 1, 1.05, 1.1, 149),
  T('r03', 'Jardín de musgo', 'relax', 'ambient', 'Verde', 2, 2, 0.95, 0.9, 1, 151),
  T('r04', 'Nubes altas', 'relax', 'piano', 'Ligero', 0, 3, 1.03, 1.15, 1, 163),
  T('r05', 'Brisa salada', 'relax', 'rain', 'Fresco', 1, -2, 1, 1, 1, 173),
  T('r06', 'Ámbar', 'relax', 'electronic', 'Suave', 2, 0, 0.98, 0.85, 0.8, 181),
  T('r07', 'Hamaca', 'relax', 'piano', 'Perezoso', 2, -1, 0.92, 0.9, 0.9, 191),
  T('r08', 'Lluvia tibia', 'relax', 'rain', 'Envolvente', 0, 0, 1, 0.9, 1, 199),
  T('r09', 'Valle verde', 'relax', 'ambient', 'Abierto', 1, 4, 1, 1.1, 1.1, 211),

  // Meditación
  T('m01', 'Respiración', 'meditate', 'ambient', 'Centrado', 0, 0, 1, 1, 1, 223),
  T('m02', 'Templo vacío', 'meditate', 'ambient', 'Espacioso', 1, -2, 0.95, 0.9, 0.8, 227),
  T('m03', 'Loto', 'meditate', 'piano', 'Delicado', 2, 0, 1, 1, 1.2, 229),
  T('m04', 'Eco de cuenco', 'meditate', 'ambient', 'Resonante', 2, 3, 0.9, 1.1, 1.3, 233),
  T('m05', 'Montaña quieta', 'meditate', 'brown', 'Firme', 0, -3, 1, 0.8, 1, 239),
  T('m06', 'Luz interior', 'meditate', 'piano', 'Cálido', 1, 2, 1, 1.05, 1, 241),
  T('m07', 'Río de piedra', 'meditate', 'rain', 'Fluido', 0, 0, 1, 0.9, 1, 251),

  // Sueño
  T('s01', 'Bajo las estrellas', 'sleep', 'ambient', 'Profundo', 0, 0, 1, 1, 1, 257),
  T('s02', 'Manta de lana', 'sleep', 'piano', 'Arropado', 1, 0, 0.95, 0.9, 1, 263),
  T('s03', 'Luna nueva', 'sleep', 'ambient', 'Oscuro', 2, -2, 0.9, 0.8, 0.8, 269),
  T('s04', 'Océano oscuro', 'sleep', 'brown', 'Envolvente', 0, 0, 1, 0.85, 1, 271),
  T('s05', 'Lluvia en el tejado', 'sleep', 'rain', 'Arrullo', 1, -1, 1, 0.9, 1, 277),
  T('s06', 'Terciopelo', 'sleep', 'piano', 'Suave', 2, 2, 0.92, 0.85, 0.9, 281),
  T('s07', 'Deriva', 'sleep', 'ambient', 'Flotante', 1, 3, 0.95, 0.9, 1, 283),
  T('s08', 'Ruido de fondo', 'sleep', 'brown', 'Constante', 0, 0, 1, 0.7, 1, 293),
];

// Música libre (grabaciones): mismas pistas para la interfaz, con type 'file'.
const hash = (str) => [...str].reduce((h, c) => (Math.imul(h, 31) + c.charCodeAt(0)) >>> 0, 7) % 9973 + 1;
for (const m of MUSIC) {
  TRACKS.push({ ...m, type: 'file', genre: m.genre || 'classical', mood: m.composer, seed: hash(m.id) });
}

export const trackById = (id) => TRACKS.find((t) => t.id === id);
export const tracksForMode = (mode) => TRACKS.filter((t) => t.mode === mode);

// ---------- Portadas generativas ----------

const HUES = { focus: [232, 172], relax: [12, 38], meditate: [268, 320], sleep: [222, 250] };

function rng(seed) {
  let a = seed * 2654435761 >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const r1 = (n) => Math.round(n * 10) / 10;

export function trackArt(track) {
  const r = rng(track.seed);
  const [h1, h2] = HUES[track.mode];
  const ha = h1 + (r() * 30 - 15);
  const hb = h2 + (r() * 30 - 15);
  const dark = track.mode === 'sleep' ? 14 : 20;
  const id = `a${track.id}`;
  const blobs = Array.from({ length: 3 }, (_, i) => {
    const x = r1(15 + r() * 70), y = r1(15 + r() * 70), rad = r1(22 + r() * 22);
    const hue = i % 2 ? hb : ha;
    return `<circle cx="${x}" cy="${y}" r="${rad}" fill="hsl(${r1(hue)} 80% ${55 + i * 5}%)" opacity="${0.55 + r() * 0.3}"/>`;
  }).join('');

  let motif = '';
  const stroke = 'rgba(255,255,255,.75)';
  if (track.genre === 'ambient') {
    const cx = r1(30 + r() * 40), cy = r1(30 + r() * 40);
    motif = [1, 2, 3, 4].map((k) => `<circle cx="${cx}" cy="${cy}" r="${k * 9}" fill="none" stroke="${stroke}" stroke-width="${r1(1.6 - k * 0.25)}" opacity="${r1(1 - k * 0.2)}"/>`).join('');
  } else if (track.genre === 'piano') {
    const n = 7 + Math.floor(r() * 4);
    motif = Array.from({ length: n }, (_, i) => {
      const hgt = r1(18 + r() * 40);
      const x = r1(14 + i * (72 / n));
      return `<rect x="${x}" y="${r1(84 - hgt)}" width="${r1(72 / n - 2.4)}" height="${hgt}" rx="1.5" fill="${stroke}" opacity="${r1(0.35 + r() * 0.5)}"/>`;
    }).join('');
  } else if (track.genre === 'electronic') {
    const amp = 6 + r() * 10, f = 2 + Math.floor(r() * 3);
    const pts = Array.from({ length: 41 }, (_, i) => {
      const x = 8 + i * 2.1;
      const y = 50 + Math.sign(Math.sin((i / 40) * Math.PI * 2 * f)) * amp * (0.6 + 0.4 * Math.cos(i / 6));
      return `${r1(x)},${r1(y)}`;
    }).join(' ');
    motif = `<polyline points="${pts}" fill="none" stroke="${stroke}" stroke-width="1.8" stroke-linejoin="round"/>` +
      [0, 1, 2].map((k) => `<line x1="8" x2="92" y1="${30 + k * 20}" y2="${30 + k * 20}" stroke="${stroke}" stroke-width=".4" opacity=".35"/>`).join('');
  } else if (track.genre === 'rain') {
    motif = Array.from({ length: 26 }, () => {
      const x = r1(6 + r() * 88), y = r1(4 + r() * 80), l = r1(5 + r() * 9);
      return `<line x1="${x}" y1="${y}" x2="${r1(x - l * 0.35)}" y2="${r1(y + l)}" stroke="${stroke}" stroke-width="1.1" stroke-linecap="round" opacity="${r1(0.3 + r() * 0.6)}"/>`;
    }).join('');
  } else if (track.genre === 'classical') {
    // Pentagrama con algunas notas.
    const y0 = r1(34 + r() * 10);
    motif = [0, 1, 2, 3, 4].map((k) => `<line x1="8" x2="92" y1="${r1(y0 + k * 6)}" y2="${r1(y0 + k * 6)}" stroke="${stroke}" stroke-width=".7" opacity=".55"/>`).join('');
    const n = 4 + Math.floor(r() * 4);
    for (let i = 0; i < n; i++) {
      const x = r1(18 + i * (68 / n) + r() * 4);
      const y = r1(y0 + Math.floor(r() * 9) * 3);
      motif += `<ellipse cx="${x}" cy="${y}" rx="3.2" ry="2.3" transform="rotate(-20 ${x} ${y})" fill="${stroke}"/>` +
        `<line x1="${r1(x + 2.9)}" x2="${r1(x + 2.9)}" y1="${y}" y2="${r1(y - 15)}" stroke="${stroke}" stroke-width="1"/>`;
    }
  } else {
    motif = `<rect width="100" height="100" filter="url(#n${id})" opacity=".55"/>`;
  }

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 100 100">
<defs>
<linearGradient id="g${id}" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="hsl(${r1(ha)} 45% ${dark}%)"/><stop offset="1" stop-color="hsl(${r1(hb)} 50% ${dark - 6}%)"/></linearGradient>
<filter id="b${id}" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="9"/></filter>
<filter id="n${id}"><feTurbulence type="fractalNoise" baseFrequency=".9" numOctaves="2" seed="${track.seed}"/><feColorMatrix values="0 0 0 0 1  0 0 0 0 1  0 0 0 0 1  0 0 0 .5 0"/></filter>
</defs>
<rect width="100" height="100" fill="url(#g${id})"/>
<g filter="url(#b${id})">${blobs}</g>
${motif}
</svg>`;
}

const artCache = new Map();
export function trackArtURL(track) {
  if (!artCache.has(track.id)) artCache.set(track.id, 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(trackArt(track)));
  return artCache.get(track.id);
}

// PNG para la pantalla de bloqueo (Media Session no siempre acepta SVG).
export function trackArtPNG(track, size = 512) {
  return new Promise((resolve) => {
    const img = new Image();
    img.onload = () => {
      const c = document.createElement('canvas');
      c.width = c.height = size;
      c.getContext('2d').drawImage(img, 0, 0, size, size);
      try { resolve(c.toDataURL('image/png')); } catch (_) { resolve(null); }
    };
    img.onerror = () => resolve(null);
    img.src = trackArtURL(track);
  });
}
