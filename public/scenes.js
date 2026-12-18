// Escenas de fondo animadas, dibujadas con SVG y animaciones CSS (sin imágenes externas).
// Todas usan un lienzo de 1600×900 que se recorta para cubrir la pantalla; lo importante
// queda en el centro para que también se vea en el móvil.

export const SCENES = {
  auto: 'Automático',
  room: 'Habitación japonesa',
  waves: 'Olas al atardecer',
  sakura: 'Sakura',
  bamboo: 'Bosque de bambú',
  stars: 'Cielo estrellado',
  none: 'Degradado',
};

// Escena de cada modo cuando se elige «Automático».
export const AUTO_SCENE = { focus: 'room', relax: 'waves', meditate: 'bamboo', sleep: 'stars' };

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const f1 = (n) => Math.round(n * 10) / 10;
const svg = (name, body) =>
  `<svg class="sc sc-${name}" viewBox="0 0 1600 900" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">${body}</svg>`;

// Ola repetible: varias longitudes de onda para poder desplazarla sin cortes.
function wavePath(y, amp, wl, width = 1600 + 2 * wl) {
  let d = `M0 ${y}`;
  for (let x = 0; x < width; x += wl) {
    d += ` Q${x + wl / 4} ${y - amp} ${x + wl / 2} ${y} T${x + wl} ${y}`;
  }
  return `${d} L${width} 900 L0 900 Z`;
}

// Ayudas comunes. Los degradados usan coordenadas relativas a la figura (lo único que entiende
// el renderizador de la app Android) y los colores con transparencia van en rgba().
const lin = (id, stops, x2 = 0, y2 = 1) =>
  `<linearGradient id="${id}" x1="0" y1="0" x2="${x2}" y2="${y2}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</linearGradient>`;
const rad = (id, stops) =>
  `<radialGradient id="${id}">${stops.map(([o, c, a = 1]) => `<stop offset="${o}" stop-color="${c}"${a < 1 ? ` stop-opacity="${a}"` : ''}/>`).join('')}</radialGradient>`;
const pick = (r, arr) => arr[Math.floor(r() * arr.length)];

// ---------- Olas al atardecer ----------
function waves() {
  const r = rng(7);
  const H = 530; // horizonte
  // Reflejo del sol: destellos más cortos y juntos cerca del horizonte.
  const glints = Array.from({ length: 64 }, (_, i) => {
    const t = i / 63, y = f1(H + 4 + t * t * 300);
    const w = f1((40 + t * 260) * (0.35 + r() * 0.8));
    const x = f1(800 - w / 2 + (r() - 0.5) * (50 + t * 240));
    return `<rect class="w-glint" x="${x}" y="${y}" width="${w}" height="${f1(1.5 + t * 3)}" rx="1.5" style="animation-delay:${f1(-r() * 4)}s"/>`;
  }).join('');
  // Reflejo sobre las olas cercanas: más ancho y más disperso.
  const glintsNear = Array.from({ length: 46 }, () => {
    const t = r(), y = f1(572 + t * 262), w = f1((60 + t * 200) * (0.3 + r() * 0.7));
    const x = f1(800 - w / 2 + (r() - 0.5) * (220 + t * 420));
    return `<rect class="w-glint" x="${x}" y="${y}" width="${w}" height="${f1(2 + t * 3)}" rx="2" style="animation-delay:${f1(-r() * 4)}s"/>`;
  }).join('');
  const sparkles = Array.from({ length: 140 }, () => {
    const y = H + 6 + r() ** 1.6 * 300, w = 4 + (y - H) / 14 * r();
    return `<rect x="${f1(r() * 1600)}" y="${f1(y)}" width="${f1(w)}" height="1.4" fill="rgba(255,214,180,${f1(0.12 + r() * 0.22)})"/>`;
  }).join('');
  // Capas de olas: cada una se desplaza una longitud de onda y lleva sus crestas iluminadas.
  const layers = [
    [578, 6, 400, 'wL1', 16, 0.22],
    [640, 9, 320, 'wL2', 13, 0.28],
    [718, 12, 266.67, 'wL3', 10, 0.34],
    [805, 15, 200, 'wL4', 8, 0.42],
  ].map(([y, amp, wl, fill, dur, a]) => {
    let crests = '', troughs = '';
    for (let x = 0; x < 1600 + 2 * wl; x += wl) {
      crests += `M${f1(x + wl * 0.1)} ${f1(y - amp * 0.3)} Q${f1(x + wl / 4)} ${f1(y - amp * 0.62)} ${f1(x + wl * 0.42)} ${f1(y - amp * 0.28)} `;
      troughs += `M${f1(x + wl * 0.55)} ${f1(y + amp * 0.9)} Q${f1(x + wl * 0.75)} ${f1(y + amp * 1.25)} ${f1(x + wl * 0.95)} ${f1(y + amp * 0.85)} `;
    }
    return `<g class="w-layer" style="--wl:-${wl}px;animation-duration:${dur}s">
  <path d="${wavePath(y, amp, wl)}" fill="url(#${fill})"/>
  <path d="${troughs}" fill="none" stroke="rgba(20,16,50,.35)" stroke-width="${f1(1 + amp / 6)}" stroke-linecap="round"/>
  <path d="${crests}" fill="none" stroke="rgba(255,206,170,${a})" stroke-width="${f1(1.5 + amp / 5)}" stroke-linecap="round"/>
</g>`;
  }).join('');
  // Nubes: bancos de elipses iluminadas desde abajo por el sol.
  const cloud = (cx, cy, w, h, n) => Array.from({ length: n }, (_, i) => {
    const t = n === 1 ? 0.5 : i / (n - 1);
    const rx = w * (0.22 + r() * 0.18), ry = h * (0.45 + r() * 0.5) * (1 - Math.abs(t - 0.5));
    return `<ellipse cx="${f1(cx - w / 2 + t * w)}" cy="${f1(cy - ry * 0.4 + (r() - 0.5) * h * 0.3)}" rx="${f1(rx)}" ry="${f1(Math.max(ry, h * 0.25))}" fill="url(#wCloudLit)"/>`;
  }).join('');
  const clouds = [
    cloud(300, 300, 420, 46, 7), cloud(620, 380, 300, 30, 6), cloud(1180, 330, 520, 54, 8),
    cloud(1450, 420, 260, 26, 5), cloud(150, 440, 240, 20, 5), cloud(980, 450, 220, 16, 4),
  ].join('');
  const streaks = Array.from({ length: 16 }, () => {
    const y = 60 + r() * 220, w = 160 + r() * 380;
    return `<ellipse cx="${f1(r() * 1600)}" cy="${f1(y)}" rx="${f1(w / 2)}" ry="${f1(2 + r() * 5)}" fill="url(#wStreak)" opacity="${f1(0.35 + r() * 0.5)}"/>`;
  }).join('');
  const starsSky = Array.from({ length: 40 }, () => `<circle cx="${f1(r() * 1600)}" cy="${f1(r() * 150)}" r="${f1(0.6 + r() * 1)}" fill="#fff" opacity="${f1(0.2 + r() * 0.5)}"/>`).join('');
  // Faro sobre el acantilado de la izquierda.
  const cliff = `
<path d="M0 360 L60 352 L120 338 L190 336 L238 352 L262 380 L300 420 L330 470 L352 512 L372 548 L0 548 Z" fill="#2a1d3f"/>
<path d="M190 336 L238 352 L262 380 L300 420 L330 470 L352 512 L372 548 L330 548 L310 506 L282 460 L250 416 L222 380 Z" fill="#3b2850"/>
<path d="M238 352 L262 380 L300 420 L330 470 L352 512" fill="none" stroke="rgba(255,170,130,.45)" stroke-width="2.5" stroke-linejoin="round"/>
<g stroke="rgba(10,6,24,.4)" stroke-width="2" fill="none" stroke-linecap="round">
  <path d="M40 380 l30 14 l26 -6"/><path d="M110 410 l40 10 l20 18"/><path d="M60 460 l34 -8 l36 22"/><path d="M180 470 l26 18 l40 -4"/><path d="M20 510 l50 -6 l30 14"/>
</g>
<path d="M0 352 Q 40 340 80 346 Q 120 332 160 336 Q 196 326 230 344 L 226 350 Q 196 336 160 344 Q 120 340 80 354 Q 40 348 0 360 Z" fill="#3a4a3a"/>
<g fill="#4f5f43">${Array.from({ length: 26 }, (_, i) => `<path d="M${f1(6 + i * 8.6)} ${f1(352 - Math.sin(i / 4) * 8)} l2 -${f1(6 + r() * 8)} l2 ${f1(6 + r() * 6)} Z"/>`).join('')}</g>
<g>
  <path d="M136 338 L144 230 L172 230 L180 338 Z" fill="#efe4d6"/>
  <path d="M160 230 L172 230 L180 338 L164 338 Z" fill="#cdb9b0"/>
  <path d="M140 290 L176 290 L177.6 306 L138.4 306 Z" fill="#c9463a"/><path d="M143 254 L173 254 L174.2 268 L141.8 268 Z" fill="#c9463a"/>
  <path d="M164 290 L176 290 L177.6 306 L165 306 Z" fill="#9c3430"/><path d="M162 254 L173 254 L174.2 268 L163 268 Z" fill="#9c3430"/>
  <path d="M176 238 L180 338" stroke="rgba(255,180,140,.7)" stroke-width="2"/>
  <rect x="150" y="310" width="8" height="14" rx="3" fill="#3a2a3a"/><rect x="153" y="270" width="7" height="10" rx="3" fill="#3a2a3a"/>
  <rect x="140" y="222" width="36" height="8" fill="#2e2236"/>
  <circle cx="158" cy="210" r="70" fill="url(#wBeacon)"/>
  <rect x="146" y="200" width="24" height="22" fill="#ffe7a8"/>
  <path d="M146 200 L170 200 M152 200 L152 222 M158 200 L158 222 M164 200 L164 222" stroke="#2e2236" stroke-width="2"/>
  <path d="M142 200 L158 184 L174 200 Z" fill="#2e2236"/><rect x="157" y="174" width="2" height="12" fill="#2e2236"/>
  <path d="M138 222 L178 222" stroke="#2e2236" stroke-width="3"/>
</g>
<g fill="#1f1530">
  <path d="M300 548 L318 522 L346 520 L372 548 Z"/><path d="M360 552 L380 536 L404 540 L420 556 Z"/><path d="M228 552 L246 536 L270 538 L290 556 Z"/>
</g>
<path d="M318 522 L346 520 L372 548" fill="none" stroke="rgba(255,170,130,.35)" stroke-width="2"/>`;
  // Islas lejanas en el horizonte, veladas por la bruma.
  const islands = `
<path d="M1060 530 Q1100 506 1140 512 Q1170 498 1210 508 Q1260 500 1300 516 L1330 530 Z" fill="#7a4f7f" opacity=".75"/>
<path d="M1310 530 Q1360 492 1420 500 Q1470 486 1530 504 Q1570 508 1600 500 L1600 530 Z" fill="#6a4574" opacity=".85"/>
<path d="M420 530 Q460 518 500 522 Q530 514 560 524 L580 530 Z" fill="#7d5585" opacity=".6"/>`;
  // Arena con conchas, piedras y una duna con hierba.
  const sandDots = Array.from({ length: 220 }, () => {
    const y = 866 + r() * 34;
    return `<circle cx="${f1(r() * 1600)}" cy="${f1(y)}" r="${f1(0.6 + r() * 1.4)}" fill="${pick(r, ['#c99a70', '#f0cfa4', '#a97f5c'])}" opacity="${f1(0.5 + r() * 0.5)}"/>`;
  }).join('');
  const shells = [[420, 880], [690, 888], [1040, 878], [1210, 892]].map(([x, y], i) => i % 2
    ? `<path d="M${x} ${y} q 7 -12 14 0 z" fill="#f6dcc8"/><path d="M${x + 3} ${y} l4 -8 M${x + 7} ${y} l0 -9 M${x + 11} ${y} l-4 -8" stroke="#d7a993" stroke-width="1"/>`
    : `<ellipse cx="${x}" cy="${y}" rx="7" ry="4" fill="#8f7a7a"/><ellipse cx="${x - 2}" cy="${y - 1.5}" rx="3" ry="1.4" fill="rgba(255,230,210,.5)"/>`).join('');
  const grass = Array.from({ length: 70 }, () => {
    const x = 1310 + r() * 300, h = 40 + r() * 90, lean = (r() - 0.3) * 40;
    return `<path d="M${f1(x)} 900 Q${f1(x + lean * 0.4)} ${f1(900 - h * 0.6)} ${f1(x + lean)} ${f1(900 - h)}" stroke="${pick(r, ['#2a1f2c', '#3a2a36', '#1e1622'])}" stroke-width="${f1(1.5 + r() * 2)}" fill="none" stroke-linecap="round"/>`;
  }).join('');
  const foamBubbles = Array.from({ length: 90 }, () => `<circle cx="${f1(r() * 1600)}" cy="${f1(844 + r() * 12)}" r="${f1(1 + r() * 2.5)}" fill="rgba(255,255,255,${f1(0.3 + r() * 0.5)})"/>`).join('');
  return svg('waves', `
<defs>
  ${lin('wSky', [[0, '#1b1540'], [0.28, '#3a2866'], [0.52, '#86487c'], [0.72, '#d96f6c'], [0.88, '#f6a46e'], [1, '#ffd08c']])}
  ${rad('wSun', [[0, '#fff3d0'], [0.25, '#ffd49a', 0.8], [0.6, '#ff9e6e', 0.25], [1, '#ff8a6a', 0]])}
  ${rad('wSunCore', [[0, '#fffbe8'], [0.7, '#ffe6ad'], [1, '#ffc982']])}
  ${rad('wBeacon', [[0, '#ffe7a8', 0.7], [1, '#ffe7a8', 0]])}
  ${lin('wCloudLit', [[0, '#4b2f6a', 0.55], [0.55, '#b05f86', 0.75], [1, '#ffb08a', 0.9]])}
  ${lin('wStreak', [[0, '#ffb8a6', 0], [0.5, '#ffb8a6', 0.8], [1, '#ffb8a6', 0]], 1, 0)}
  ${lin('wSea', [[0, '#d98a86'], [0.05, '#9a6596'], [0.16, '#6a4f8e'], [0.45, '#3b3471'], [1, '#141338']])}
  ${rad('wSeaGlow', [[0, '#ffc48e', 0.45], [0.5, '#ff9e7a', 0.15], [1, '#ff9e7a', 0]])}
  ${lin('wL1', [[0, '#5a4588'], [1, '#43376f']])}
  ${lin('wL2', [[0, '#463a7c'], [1, '#332b63']])}
  ${lin('wL3', [[0, '#373070'], [1, '#262158']])}
  ${lin('wL4', [[0, '#2a2560'], [1, '#18163f']])}
  ${lin('wSand', [[0, '#e6bf95'], [1, '#b48563']])}
  ${lin('wWet', [[0, '#8f6f78'], [1, '#c99d7e']])}
  ${lin('wRay', [[0, '#ffd9a8', 0.18], [1, '#ffd9a8', 0]])}
</defs>
<rect width="1600" height="${H + 10}" fill="url(#wSky)"/>
${starsSky}
<g class="w-clouds">${streaks}</g>
<circle cx="800" cy="${H - 10}" r="460" fill="url(#wSun)"/>
<g opacity=".55">
  <polygon points="792,${H - 30} 808,${H - 30} 930,0 880,0" fill="url(#wRay)"/>
  <polygon points="792,${H - 30} 808,${H - 30} 700,0 660,0" fill="url(#wRay)"/>
  <polygon points="795,${H - 30} 805,${H - 30} 1180,40 1150,10" fill="url(#wRay)"/>
  <polygon points="795,${H - 30} 805,${H - 30} 420,40 450,10" fill="url(#wRay)"/>
  <polygon points="796,${H - 30} 804,${H - 30} 1420,200 1400,170" fill="url(#wRay)"/>
  <polygon points="796,${H - 30} 804,${H - 30} 180,200 200,170" fill="url(#wRay)"/>
</g>
<circle cx="800" cy="${H - 6}" r="78" fill="url(#wSunCore)"/>
<g class="w-clouds" style="animation-delay:-30s">${clouds}</g>
${islands}
<rect y="${H}" width="1600" height="${900 - H}" fill="url(#wSea)"/>
<rect y="${H}" width="1600" height="3" fill="rgba(255,214,170,.55)"/>
<ellipse cx="800" cy="${H + 90}" rx="380" ry="130" fill="url(#wSeaGlow)"/>
${sparkles}
<g fill="#ffdca6">${glints}</g>
${cliff}
${layers}
<g fill="#ffcf9a" opacity=".75">${glintsNear}</g>
<path d="M0 846 Q400 830 800 844 T1600 838 L1600 900 L0 900 Z" fill="url(#wWet)"/>
<path d="M0 864 Q400 850 800 862 T1600 856 L1600 900 L0 900 Z" fill="url(#wSand)"/>
<path d="M0 864 Q400 850 800 862 T1600 856" fill="none" stroke="rgba(120,80,70,.35)" stroke-width="2"/>
${sandDots}
${shells}
<path d="M180 884 L 330 872 Q 338 874 334 880 L 186 894 Q 176 892 180 884 Z" fill="#6b4a3c"/>
<path d="M186 886 L 326 875" stroke="rgba(255,200,160,.4)" stroke-width="1.5"/><path d="M200 890 l 40 -4 M 260 884 l 50 -5" stroke="rgba(40,24,20,.4)" stroke-width="1.2"/>
<path class="w-foam" d="M0 850 Q200 836 400 848 T800 846 T1200 850 T1600 842" fill="none" stroke="rgba(255,255,255,.75)" stroke-width="5" stroke-linecap="round"/>
<path class="w-foam" style="animation-delay:-3.5s" d="M0 842 Q150 832 300 840 T600 838 T900 842 T1200 836 T1600 840" fill="none" stroke="rgba(255,240,230,.45)" stroke-width="3" stroke-linecap="round"/>
<g class="w-foam" style="animation-delay:-1.2s">${foamBubbles}</g>
<path d="M1300 900 Q 1380 846 1460 852 Q 1540 840 1600 846 L1600 900 Z" fill="#2c2030"/>
${grass}
<g class="w-birds" fill="none" stroke="#3b2245" stroke-width="3" stroke-linecap="round">
  <path d="M0 0 q10 -8 20 0 q10 -8 20 0"/><path d="M50 20 q8 -6 16 0 q8 -6 16 0"/><path d="M30 -30 q7 -5 14 0 q7 -5 14 0"/><path d="M84 -14 q6 -4 12 0 q6 -4 12 0"/>
</g>`);
}

// ---------- Habitación japonesa: chica dibujando ----------
function room() {
  const r = rng(11);
  const rain = Array.from({ length: 70 }, () => {
    const x = f1(275 + r() * 400);
    return `<line class="r-rain" x1="${x}" y1="100" x2="${f1(x - 6)}" y2="${f1(118 + r() * 16)}" style="animation-delay:${f1(-r() * 2)}s;animation-duration:${f1(0.8 + r() * 0.6)}s"/>`;
  }).join('');
  // Ciudad en dos planos: la lejana más clara y con menos detalle.
  const cityRow = (n, x0, step, minH, maxH, base, fill, winP, lit) => Array.from({ length: n }, (_, i) => {
    const w = step * (0.7 + r() * 0.5), h = minH + r() * (maxH - minH), x = x0 + i * step + (r() - 0.5) * 8;
    let out = `<rect x="${f1(x)}" y="${f1(base - h)}" width="${f1(w)}" height="${f1(h)}" fill="${fill}"/>`;
    if (r() < 0.35) out += `<rect x="${f1(x + w / 2 - 1)}" y="${f1(base - h - 14)}" width="2" height="14" fill="${fill}"/><circle class="r-light" cx="${f1(x + w / 2)}" cy="${f1(base - h - 15)}" r="2" fill="#ff5a5a" style="animation-delay:${f1(-r() * 9)}s"/>`;
    for (let yy = base - h + 8; yy < base - 8; yy += 10) {
      for (let xx = x + 4; xx < x + w - 6; xx += 8) {
        if (r() < winP) out += `<rect class="${r() < 0.12 ? 'r-light' : ''}" x="${f1(xx)}" y="${f1(yy)}" width="4" height="5" fill="${pick(r, lit)}" style="animation-delay:${f1(-r() * 9)}s"/>`;
      }
    }
    return out;
  }).join('');
  const cityFar = cityRow(16, 266, 27, 60, 150, 520, '#2a3264', 0.18, ['#ffd58a', '#9fc3ff']);
  const cityNear = cityRow(12, 262, 36, 40, 110, 540, '#161b38', 0.3, ['#ffd58a', '#ffe7b0', '#ffb36b']);
  const stars = Array.from({ length: 26 }, () => `<circle cx="${f1(280 + r() * 390)}" cy="${f1(150 + r() * 170)}" r="${f1(0.6 + r() * 1.2)}" fill="#fff" opacity="${f1(0.3 + r() * 0.5)}"/>`).join('');
  // Gotas quietas sobre el cristal, con su brillo.
  const drops = Array.from({ length: 34 }, () => {
    const x = 280 + r() * 390, y = 150 + r() * 380, rr = 1.6 + r() * 2.6;
    return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rr)}" ry="${f1(rr * 1.25)}" fill="rgba(190,205,255,.28)"/><circle cx="${f1(x - rr * 0.35)}" cy="${f1(y - rr * 0.45)}" r="${f1(rr * 0.35)}" fill="rgba(255,255,255,.55)"/>`;
  }).join('');
  const ribs = [-70, -52, -35, -17, 0, 17, 35, 52, 70].map((dy) => {
    const w = 62 * Math.sqrt(1 - (dy / 86) ** 2);
    return `<path d="M${f1(1080 - w)} ${210 + dy} Q1080 ${210 + dy + 8} ${f1(1080 + w)} ${210 + dy}" stroke="#8f2e1d" stroke-width="2" fill="none" opacity=".5"/>`;
  }).join('');
  // Libros con lomos decorados.
  const bookRow = (x0, base, specs) => {
    let x = x0;
    return specs.map(([w, h, c, tilt]) => {
      const bx = x; x += w + 2;
      const t = tilt ? ` transform="rotate(${tilt} ${bx + w / 2} ${base})"` : '';
      return `<g${t}><rect x="${bx}" y="${base - h}" width="${w}" height="${h}" rx="2" fill="${c}"/><rect x="${bx}" y="${base - h + 8}" width="${w}" height="3" fill="rgba(255,240,200,.5)"/><rect x="${bx}" y="${base - 14}" width="${w}" height="3" fill="rgba(255,240,200,.45)"/><rect x="${bx + w / 2 - 2}" y="${base - h * 0.62}" width="4" height="${f1(h * 0.25)}" rx="1" fill="rgba(0,0,0,.18)"/><rect x="${bx + w - 4}" y="${base - h}" width="4" height="${h}" fill="rgba(0,0,0,.15)"/></g>`;
    }).join('');
  };
  const books1 = bookRow(1252, 360, [[24, 78, '#6c8ebf'], [20, 92, '#c96f5a'], [26, 70, '#e0b45c'], [22, 86, '#7aa37a'], [24, 74, '#9b7bb8'], [18, 64, '#d98fa0'], [22, 80, '#5d7f94', 8]]);
  const books2 = [[1408, 492, 70, '#8a5a8f'], [1404, 480, 78, '#e0a85c'], [1410, 468, 66, '#5f8fa8']]
    .map(([x, y, w, c]) => `<rect x="${x}" y="${y}" width="${w}" height="12" rx="2" fill="${c}"/><rect x="${x + w - 6}" y="${y}" width="6" height="12" fill="rgba(255,240,210,.5)"/>`).join('');
  // Guirnalda de luces sobre la pared.
  // Dos tramos de cable que cuelgan entre tres clavos; las bombillas siguen la curva.
  const sag = (t) => (1 - t) * (1 - t) * 66 + 2 * (1 - t) * t * 136 + t * t * 66;
  const garland = 'M720 66 Q935 136 1150 66 Q1365 136 1580 66';
  const bulbs = Array.from({ length: 16 }, (_, i) => {
    const seg = i < 8 ? 0 : 1, t = ((i % 8) + 0.5) / 8, x = 720 + seg * 430 + t * 430, y = sag(t);
    const c = ['#ffd27a', '#ffb3a0', '#c6e3ff', '#ffe9a8'][i % 4];
    return `<circle cx="${f1(x)}" cy="${f1(y + 9)}" r="18" fill="url(#rBulbGlow)"/><rect x="${f1(x - 2)}" y="${f1(y)}" width="4" height="5" fill="#3a2a2a"/><circle class="t-star" cx="${f1(x)}" cy="${f1(y + 9)}" r="4.5" fill="${c}" opacity="1" style="animation-delay:${f1(-r() * 4)}s;animation-duration:${f1(3 + r() * 3)}s"/>`;
  }).join('') + [720, 1150, 1580].map((x) => `<circle cx="${x}" cy="66" r="3" fill="#8a7a70"/>`).join('');
  // Hojas de una planta colgante (potos).
  const vine = (x0, y0, len, side) => {
    let d = `M${x0} ${y0}`, leaves = '';
    for (let k = 1; k <= len; k++) {
      const x = x0 + Math.sin(k * 0.9) * 8 * side, y = y0 + k * 18;
      d += ` L${f1(x)} ${f1(y)}`;
      const dir = k % 2 ? 1 : -1;
      leaves += `<path d="M${f1(x)} ${f1(y)} q ${8 * dir} -10 ${16 * dir} -2 q -6 10 -${16 * dir} 2 z" fill="${k % 3 ? '#6fae6a' : '#88c47e'}"/>`;
    }
    return `<path d="${d}" stroke="#4f7d4a" stroke-width="2" fill="none"/>${leaves}`;
  };
  const motes = Array.from({ length: 16 }, () => `<circle class="b-mote" cx="${f1(380 + r() * 180)}" cy="${f1(520 + r() * 110)}" r="${f1(1 + r() * 1.5)}" fill="#fff3c8" style="animation-delay:${f1(-r() * 12)}s;animation-duration:${f1(9 + r() * 8)}s"/>`).join('');
  const boards = Array.from({ length: 9 }, (_, i) => `<path d="M0 ${790 + i * 14} L1600 ${790 + i * 14}" stroke="rgba(0,0,0,.18)" stroke-width="1.5"/>`).join('') +
    Array.from({ length: 26 }, (_, i) => `<path d="M${f1(r() * 1600)} ${776 + Math.floor(r() * 9) * 14} l0 14" stroke="rgba(0,0,0,.2)" stroke-width="1.5"/>`).join('');
  const panel = Array.from({ length: 21 }, (_, i) => `<rect x="${i * 80}" y="580" width="2" height="190" fill="rgba(0,0,0,.18)"/><rect x="${i * 80 + 2}" y="580" width="1" height="190" fill="rgba(255,220,190,.06)"/>`).join('');
  const grain = Array.from({ length: 14 }, () => {
    const y = 646 + r() * 16, x = 140 + r() * 1200;
    return `<path d="M${f1(x)} ${f1(y)} q 60 ${f1((r() - 0.5) * 4)} ${f1(120 + r() * 100)} ${f1((r() - 0.5) * 3)}" stroke="rgba(60,30,15,.35)" stroke-width="1" fill="none"/>`;
  }).join('');
  return svg('room', `
<defs>
  ${lin('rWall', [[0, '#231b31'], [0.6, '#342637'], [1, '#3f2c3a']])}
  ${lin('rNight', [[0, '#0d1230'], [0.6, '#262e5e'], [1, '#3b3a6e']])}
  ${rad('rLamp', [[0, '#ffc878', 0.55], [0.5, '#ffb062', 0.18], [1, '#ffc878', 0]])}
  ${rad('rLantern', [[0, '#ff9a5c', 0.55], [1, '#ff9a5c', 0]])}
  ${rad('rMoon', [[0, '#f6e7c1', 0.4], [1, '#f6e7c1', 0]])}
  ${rad('rBulbGlow', [[0, '#ffd890', 0.55], [1, '#ffd890', 0]])}
  ${rad('rCityGlow', [[0, '#ffb070', 0.35], [1, '#ffb070', 0]])}
  ${lin('rDesk', [[0, '#a16a45'], [1, '#6e4429']])}
  ${lin('rDeskFront', [[0, '#4f3224'], [1, '#3a241a']])}
  ${lin('rCurtain', [[0, '#7c4a5e'], [0.25, '#a8667a'], [0.5, '#7c4a5e'], [0.75, '#a8667a'], [1, '#6e3f52']], 1, 0)}
  ${lin('rLanternBody', [[0, '#b8402a'], [0.35, '#f07a52'], [0.65, '#e2603f'], [1, '#9c3220']], 1, 0)}
  ${lin('rCone', [[0, '#fff1c9', 0.35], [1, '#fff1c9', 0]])}
  ${lin('rFloor', [[0, '#3a2620'], [1, '#22161a']])}
  ${lin('rSweater', [[0, '#e8b450'], [1, '#c98f2f']])}
  ${lin('rHair', [[0, '#2a2640'], [1, '#14121f']])}
  <clipPath id="rWin"><rect x="270" y="140" width="410" height="400"/></clipPath>
</defs>
<rect width="1600" height="900" fill="url(#rWall)"/>
<rect y="576" width="1600" height="200" fill="#2c1f2a"/>${panel}
<rect y="572" width="1600" height="8" fill="#4a3330"/>
<rect y="770" width="1600" height="130" fill="url(#rFloor)"/>${boards}
<ellipse cx="900" cy="860" rx="520" ry="34" fill="#5a3a4a" opacity=".55"/>
<ellipse cx="900" cy="860" rx="500" ry="28" fill="none" stroke="rgba(240,200,170,.25)" stroke-width="3"/>

<!-- Guirnalda de luces -->
<path d="${garland}" fill="none" stroke="#6e5c5e" stroke-width="2"/>
${bulbs}

<!-- Dibujos sujetos con cinta en la pared -->
<g>
  <rect x="730" y="168" width="96" height="120" fill="#f3ead8" transform="rotate(-4 778 228)"/>
  <g transform="rotate(-4 778 228)"><circle cx="778" cy="218" r="26" fill="#f2b8c6"/><path d="M752 262 q 26 -30 52 0" fill="#9cc0a0"/><rect x="760" y="160" width="36" height="12" fill="rgba(160,210,200,.8)"/></g>
  <rect x="842" y="196" width="88" height="110" fill="#e9eef6" transform="rotate(5 886 250)"/>
  <g transform="rotate(5 886 250)"><path d="M856 280 l20 -40 l16 22 l12 -16 l18 34 z" fill="#8fa8d6"/><circle cx="912" cy="222" r="9" fill="#f5c46a"/><rect x="868" y="190" width="36" height="12" fill="rgba(240,170,190,.8)"/></g>
</g>

<!-- Ventana con lluvia nocturna -->
<rect x="250" y="120" width="450" height="440" rx="8" fill="#4e3326"/>
<rect x="256" y="126" width="438" height="428" rx="6" fill="#6a4632"/>
<g clip-path="url(#rWin)">
  <rect x="270" y="140" width="410" height="400" fill="url(#rNight)"/>
  ${stars}
  <circle cx="600" cy="215" r="80" fill="url(#rMoon)"/>
  <circle cx="600" cy="215" r="26" fill="#f6e7c1"/>
  <circle cx="592" cy="208" r="5" fill="rgba(200,180,140,.35)"/><circle cx="609" cy="223" r="3.5" fill="rgba(200,180,140,.35)"/><circle cx="604" cy="204" r="2.5" fill="rgba(200,180,140,.3)"/>
  <ellipse cx="420" cy="270" rx="90" ry="10" fill="rgba(140,150,200,.25)"/><ellipse cx="520" cy="300" rx="70" ry="7" fill="rgba(140,150,200,.2)"/>
  <path d="M270 470 L330 430 L390 452 L460 404 L540 446 L610 418 L680 448 L680 540 L270 540 Z" fill="#2c3463"/>
  <ellipse cx="475" cy="530" rx="240" ry="60" fill="url(#rCityGlow)"/>
  ${cityFar}
  ${cityNear}
  <g stroke="rgba(200,210,255,.45)" stroke-width="1.6" stroke-linecap="round">${rain}</g>
  ${drops}
  <polygon points="270,140 360,140 270,300" fill="rgba(255,255,255,.04)"/>
</g>
<rect x="470" y="140" width="10" height="400" fill="#6a4632"/><rect x="270" y="335" width="410" height="10" fill="#6a4632"/>
<rect x="472" y="140" width="3" height="400" fill="rgba(255,210,170,.18)"/><rect x="270" y="337" width="410" height="3" fill="rgba(255,210,170,.18)"/>
<!-- Cortinas -->
<path d="M226 104 L 300 104 Q 290 240 300 330 Q 286 450 304 566 L 226 566 Z" fill="url(#rCurtain)"/>
<path d="M650 104 L 724 104 L 724 566 L 646 566 Q 664 450 650 330 Q 660 240 650 104 Z" fill="url(#rCurtain)"/>
<path d="M240 110 Q 236 330 244 560 M262 110 Q 258 330 268 560 M284 110 Q 280 330 288 560 M664 110 Q 670 330 662 560 M686 110 Q 690 330 684 560 M708 110 Q 712 330 706 560" stroke="rgba(40,10,30,.35)" stroke-width="2" fill="none"/>
<rect x="214" y="96" width="522" height="10" rx="5" fill="#2e2026"/><circle cx="214" cy="101" r="8" fill="#5a3b2c"/><circle cx="736" cy="101" r="8" fill="#5a3b2c"/>
<rect x="236" y="548" width="478" height="18" rx="3" fill="#7a5038"/><rect x="236" y="548" width="478" height="4" fill="rgba(255,210,170,.25)"/>
<!-- Planta en la ventana -->
<path d="M296 548 L302 512 L338 512 L344 548 Z" fill="#c9714f"/><rect x="298" y="510" width="44" height="6" rx="2" fill="#b0603f"/>
<g fill="#5f9a5c">
  <ellipse cx="306" cy="496" rx="9" ry="22" transform="rotate(-28 306 496)"/><ellipse cx="320" cy="488" rx="9" ry="27"/><ellipse cx="335" cy="497" rx="9" ry="21" transform="rotate(30 335 497)"/>
  <ellipse cx="312" cy="484" rx="7" ry="18" transform="rotate(-10 312 484)" fill="#78b472"/><ellipse cx="328" cy="482" rx="7" ry="17" transform="rotate(14 328 482)" fill="#78b472"/>
</g>
<path d="M320 506 L320 470 M306 506 L300 480 M334 506 L342 482" stroke="#3f6e3c" stroke-width="1.5"/>
<!-- Gato dormido en el alféizar -->
<g>
  <ellipse cx="600" cy="546" rx="56" ry="8" fill="rgba(0,0,0,.25)"/>
  <path d="M552 546 Q 548 510 586 504 Q 628 498 646 520 Q 656 536 648 546 Z" fill="#e39a5c"/>
  <path d="M566 518 q 6 10 2 22 M584 508 q 6 14 2 32 M604 506 q 6 14 2 34 M622 510 q 6 14 2 30" stroke="#c07440" stroke-width="4" fill="none" stroke-linecap="round"/>
  <path d="M648 546 Q 680 546 672 530 Q 666 520 652 530" stroke="#e39a5c" stroke-width="9" fill="none" stroke-linecap="round"/>
  <circle cx="560" cy="528" r="20" fill="#eba567"/>
  <path d="M543 516 L 546 496 L 558 510 Z M 562 508 L 574 494 L 576 514 Z" fill="#eba567"/>
  <path d="M547 512 L 548 502 L 555 509 Z M 566 508 L 572 500 L 573 511 Z" fill="#f3b9b0"/>
  <path d="M549 530 q 4 3 8 0 M 563 530 q 4 3 8 0" stroke="#5a3424" stroke-width="2" fill="none" stroke-linecap="round"/>
  <ellipse cx="560" cy="536" rx="2" ry="1.5" fill="#d77a7a"/>
  <path d="M540 536 l -10 -2 M540 540 l -10 2 M580 536 l 10 -2 M580 540 l 10 2" stroke="rgba(255,240,220,.7)" stroke-width="1"/>
  <path d="M556 504 Q 600 496 640 512" stroke="rgba(255,220,180,.5)" stroke-width="2" fill="none"/>
</g>

<!-- Farolillo de papel -->
<g class="r-lantern">
  <line x1="1080" y1="0" x2="1080" y2="122" stroke="#140e14" stroke-width="3"/>
  <circle cx="1080" cy="215" r="200" fill="url(#rLantern)"/>
  <rect x="1048" y="116" width="64" height="14" rx="3" fill="#2a1a18"/><rect x="1048" y="116" width="64" height="3" fill="rgba(255,200,150,.3)"/>
  <ellipse cx="1080" cy="210" rx="62" ry="86" fill="url(#rLanternBody)"/>
  <ellipse cx="1064" cy="196" rx="20" ry="60" fill="#ffb08a" opacity=".35"/>
  ${ribs}
    <rect x="1050" y="290" width="60" height="14" rx="3" fill="#2a1a18"/>
  <line x1="1080" y1="304" x2="1080" y2="336" stroke="#c0392b" stroke-width="3"/>
  <circle cx="1080" cy="338" r="5" fill="#e0b45c"/>
  <path d="M1074 342 L 1072 378 M1078 342 L1077 380 M1082 342 L1083 380 M1086 342 L1088 378" stroke="#c0392b" stroke-width="3" stroke-linecap="round"/>
</g>

<!-- Estantería -->
<rect x="1236" y="360" width="308" height="12" fill="#6a4632"/><rect x="1236" y="370" width="308" height="4" fill="rgba(0,0,0,.25)"/>
${books1}
<path d="M1474 360 L1479 330 L1511 330 L1516 360 Z" fill="#d7c4a8"/><rect x="1476" y="328" width="38" height="5" rx="2" fill="#c4ae90"/>
<g fill="#6aa36a"><ellipse cx="1486" cy="316" rx="6" ry="15"/><ellipse cx="1498" cy="312" rx="6" ry="18"/><ellipse cx="1508" cy="318" rx="5" ry="13"/></g>
${vine(1484, 372, 9, 1)}${vine(1500, 372, 6, -1)}
<rect x="1236" y="500" width="308" height="12" fill="#6a4632"/><rect x="1236" y="510" width="308" height="4" fill="rgba(0,0,0,.25)"/>
<rect x="1258" y="450" width="42" height="50" rx="6" fill="#88b4c8" opacity=".9"/><rect x="1262" y="454" width="8" height="40" rx="3" fill="rgba(255,255,255,.35)"/>
<g stroke-linecap="round"><path d="M1268 452 l -6 -26 M1278 450 l 2 -30 M1288 452 l 8 -24" stroke="#f0c43c" stroke-width="5"/><path d="M1262 426 l -1 -4 M1280 420 l 0 -4 M1296 428 l 2 -4" stroke="#3a2a2a" stroke-width="4"/></g>
<rect x="1322" y="444" width="66" height="56" rx="3" fill="#f2e8d5"/><rect x="1330" y="452" width="50" height="40" fill="#e8a3b5"/>
<path d="M1334 488 l 14 -18 l 10 10 l 8 -8 l 12 16 z" fill="#b5637a"/><circle cx="1366" cy="464" r="5" fill="#fbe6a2"/>
${books2}
<circle cx="1504" cy="478" r="22" fill="#e9c46a"/><circle cx="1504" cy="478" r="17" fill="#fff4d6"/><path d="M1504 478 L1504 466 M1504 478 L1513 482" stroke="#3a2a2a" stroke-width="2.5" stroke-linecap="round"/>

<!-- Luz cálida del flexo -->
<circle cx="440" cy="580" r="420" fill="url(#rLamp)"/>
<polygon points="452,536 506,526 640,646 300,646" fill="url(#rCone)"/>
${motes}

<!-- Silla -->
<rect x="975" y="440" width="30" height="220" rx="12" fill="#3a2828"/><rect x="981" y="446" width="8" height="200" rx="4" fill="rgba(255,200,170,.12)"/>
<rect x="960" y="430" width="60" height="34" rx="14" fill="#4a3434"/>
<!-- Chica dibujando (cuerpo y cabeza) -->
<path d="M902 468 C 948 468, 982 515, 984 575 L 990 648 L 878 648 C 868 602, 858 545, 872 502 C 880 482, 890 470, 902 468 Z" fill="url(#rSweater)"/>
<path d="M884 520 q 30 10 92 4 M880 556 q 40 10 100 4 M878 596 q 50 8 106 4" stroke="rgba(150,90,20,.3)" stroke-width="2" fill="none"/>
<path d="M878 640 L 990 640" stroke="rgba(150,90,20,.45)" stroke-width="10"/>
<path d="M872 470 L 892 470 L 884 494 Z" fill="#f6f1e6"/>
<path d="M866 470 Q 880 482 894 468" stroke="#f6f1e6" stroke-width="5" fill="none"/>
<rect x="866" y="438" width="22" height="36" rx="8" fill="#f0caae"/><rect x="866" y="438" width="8" height="36" rx="4" fill="rgba(200,120,100,.2)"/>
<g class="r-head">
  <path d="M900 380 C 940 410, 944 470, 930 512 L 902 516 C 910 470, 900 430, 884 410 Z" fill="url(#rHair)"/>
  <ellipse cx="860" cy="404" rx="47" ry="52" fill="#f3d2b8"/>
  <path d="M815 398 Q 804 410 814 418 Z" fill="#f3d2b8"/>
  <path d="M818 380 C 818 336, 862 326, 896 343 C 928 360, 932 404, 922 450 L 904 456 C 900 432, 892 418, 880 410 L 872 388 C 858 394, 836 392, 818 380 Z" fill="url(#rHair)"/>
  <path d="M817 384 C 820 360, 844 348, 862 354 L 852 392 C 838 393, 826 391, 817 384 Z" fill="#1d1a2c"/>
  <path d="M836 352 Q 860 340 890 350 M 846 360 Q 870 352 900 366 M 902 372 Q 916 400 914 440" stroke="rgba(160,160,220,.35)" stroke-width="2" fill="none" stroke-linecap="round"/>
  <path d="M842 390 L 850 360 M 830 386 L 840 360" stroke="#2a2640" stroke-width="3" stroke-linecap="round"/>
  <ellipse cx="876" cy="414" rx="7" ry="10" fill="#efc4a6"/>
  <path class="r-eye" d="M828 404 q 7 5 14 0" stroke="#2a1e28" stroke-width="3" fill="none" stroke-linecap="round"/>
  <path d="M826 398 q 8 -4 16 -1" stroke="#2a1e28" stroke-width="1.5" fill="none" stroke-linecap="round" opacity=".6"/>
  <ellipse cx="842" cy="423" rx="8" ry="5" fill="#f2a0a0" opacity=".6"/>
  <path d="M824 436 q 5 3 10 0" stroke="#b5605e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <!-- Auriculares -->
  <path d="M846 348 C 866 318, 916 326, 924 378" stroke="#e8e2f2" stroke-width="9" fill="none" stroke-linecap="round"/>
  <path d="M846 348 C 866 318, 916 326, 924 378" stroke="#b9b0cc" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="886" cy="408" rx="16" ry="22" fill="#e8e2f2"/><ellipse cx="884" cy="408" rx="10" ry="15" fill="#c6a0d8"/><ellipse cx="890" cy="400" rx="4" ry="7" fill="rgba(255,255,255,.6)"/>
  <g fill="#f7b6cc"><circle cx="880" cy="353" r="5"/><circle cx="888" cy="349" r="5"/><circle cx="892" cy="357" r="5"/><circle cx="886" cy="363" r="5"/><circle cx="878" cy="361" r="5"/><circle cx="885" cy="356" r="3" fill="#e2608a"/></g>
</g>

<!-- Escritorio -->
<rect x="120" y="640" width="1360" height="26" rx="4" fill="url(#rDesk)"/>
${grain}
<rect x="120" y="640" width="1360" height="3" rx="1.5" fill="rgba(255,220,180,.35)"/>
<rect x="140" y="666" width="1320" height="110" fill="url(#rDeskFront)"/>
<rect x="160" y="680" width="560" height="84" rx="4" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="2"/><rect x="880" y="680" width="560" height="84" rx="4" fill="none" stroke="rgba(0,0,0,.3)" stroke-width="2"/>
<rect x="410" y="716" width="60" height="9" rx="4.5" fill="#a87650"/><rect x="1130" y="716" width="60" height="9" rx="4.5" fill="#a87650"/>
<rect x="140" y="666" width="1320" height="8" fill="rgba(0,0,0,.25)"/>

<!-- Flexo -->
<ellipse cx="360" cy="637" rx="44" ry="9" fill="#2b2330"/><ellipse cx="356" cy="634" rx="30" ry="4" fill="rgba(255,255,255,.12)"/>
<path d="M360 634 L 392 528 L 452 500" stroke="#2b2330" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M366 620 L 394 538" stroke="#a6a0b0" stroke-width="2" fill="none"/>
<circle cx="392" cy="528" r="7" fill="#3c3344"/><circle cx="392" cy="528" r="3" fill="#8a8094"/>
<path d="M436 486 L 486 474 L 510 528 L 446 540 Z" fill="#e7ddcb"/><path d="M436 486 L 486 474 L 490 484 L 440 496 Z" fill="#fff8ea"/>
<ellipse cx="478" cy="534" rx="30" ry="9" fill="#fff1c9" opacity=".95"/>

<!-- Libros, notas, lápices y té -->
<rect x="190" y="612" width="120" height="14" rx="2" fill="#7d6aa8"/><rect x="198" y="598" width="104" height="14" rx="2" fill="#e0a85c"/><rect x="186" y="626" width="130" height="14" rx="2" fill="#5f8fa8"/>
<path d="M190 615 l 116 0 M198 601 l 100 0 M186 629 l 126 0" stroke="rgba(255,255,255,.35)" stroke-width="1.5"/>
<rect x="296" y="598" width="6" height="14" fill="#f2efe6"/><rect x="304" y="626" width="8" height="14" fill="#f2efe6"/>
<rect x="232" y="588" width="34" height="10" rx="2" fill="#e85a6a"/><rect x="232" y="588" width="34" height="3" fill="rgba(255,255,255,.4)"/>
<rect x="600" y="626" width="30" height="30" fill="#f7e27a" transform="rotate(-8 615 641)"/>
<ellipse cx="540" cy="640" rx="44" ry="7" fill="#d9d2c4"/><ellipse cx="540" cy="639" rx="30" ry="3" fill="rgba(255,255,255,.4)"/>
<path d="M516 598 L 564 598 L 560 634 Q 540 642 520 634 Z" fill="#f2efe6"/>
<ellipse cx="540" cy="598" rx="24" ry="4" fill="#8a5a3a"/>
<rect x="517" y="606" width="46" height="7" fill="#7fa3c7"/>
<path d="M520 604 L 524 630" stroke="rgba(255,255,255,.6)" stroke-width="3" stroke-linecap="round"/>
<path d="M564 606 q 16 4 2 20" stroke="#f2efe6" stroke-width="5" fill="none"/>
<g stroke="rgba(255,255,255,.4)" stroke-width="3" fill="none" stroke-linecap="round">
  <path class="r-steam" d="M530 590 q -10 -18 0 -36 q 10 -18 0 -36"/>
  <path class="r-steam" style="animation-delay:-1.3s" d="M546 590 q -10 -18 0 -36 q 10 -18 0 -36"/>
  <path class="r-steam" style="animation-delay:-2.4s" d="M538 588 q 10 -18 0 -36 q -10 -18 0 -36"/>
</g>
<g stroke-linecap="round"><path d="M1150 636 l 70 -8" stroke="#4f8fd0" stroke-width="5"/><path d="M1150 636 l -6 1" stroke="#f0caae" stroke-width="4"/><path d="M1160 640 l 66 2" stroke="#e85a6a" stroke-width="5"/><path d="M1226 642 l 6 0" stroke="#3a2a2a" stroke-width="3"/></g>
<rect x="1250" y="620" width="18" height="12" rx="2" fill="#f6c0c8" transform="rotate(10 1259 626)"/>
<rect x="1290" y="596" width="36" height="44" rx="4" fill="#5d7f94"/><rect x="1290" y="596" width="36" height="6" rx="3" fill="rgba(255,255,255,.25)"/>
<g stroke-linecap="round"><path d="M1298 598 l -4 -30" stroke="#f0c43c" stroke-width="5"/><path d="M1308 598 l 0 -36" stroke="#7aa37a" stroke-width="5"/><path d="M1318 598 l 6 -28" stroke="#d98fa0" stroke-width="5"/><path d="M1294 568 l -1 -5 M1308 562 l 0 -5 M1324 570 l 1 -5" stroke="#3a2a2a" stroke-width="4"/></g>

<!-- Cuaderno de dibujo -->
<polygon points="596,644 690,644 698,616 610,614" fill="#f7f0e3" stroke="#d9ccb6"/>
<polygon points="690,644 790,644 778,614 698,616" fill="#fbf5ea" stroke="#d9ccb6"/>
<path d="M690 644 L 698 616" stroke="#c9bda8" stroke-width="2"/>
<g fill="none" stroke-linecap="round">
  <path class="r-sketch" d="M712 634 q 8 -14 20 -6 q 12 8 22 -6" stroke="#7b90c0" stroke-width="2.5"/>
  <path class="r-sketch" style="animation-delay:-3s" d="M738 624 m -7 0 a 7 5 0 1 0 14 0 a 7 5 0 1 0 -14 0" stroke="#e58a9b" stroke-width="2.5"/>
  <path d="M620 636 l 60 0 M624 630 l 48 0 M628 624 l 40 0" stroke="#c9bda8" stroke-width="2"/>
</g>

<!-- Brazo que dibuja -->
<path d="M900 498 L 832 586" stroke="#d29a37" stroke-width="34" stroke-linecap="round"/>
<path d="M906 506 L 842 588" stroke="rgba(255,230,160,.25)" stroke-width="8" stroke-linecap="round"/>
<g class="r-arm">
  <path d="M832 586 L 740 612" stroke="#dfa944" stroke-width="28" stroke-linecap="round"/>
  <path d="M760 606 L 752 608" stroke="#c98f2f" stroke-width="30" stroke-linecap="butt"/>
  <circle cx="732" cy="612" r="13" fill="#f0caae"/>
  <path d="M722 628 L 744 594" stroke="#f0c43c" stroke-width="6" stroke-linecap="round"/>
  <path d="M722 628 L 719 634" stroke="#3a2a2a" stroke-width="4" stroke-linecap="round"/>
</g>`);
}

// ---------- Sakura ----------
function sakura() {
  const r = rng(23);
  const W = 640; // orilla del lago
  // Copa de flor: sombra, cuerpo, luces y florecillas sueltas.
  const blossom = (cx, cy, n, spread) => {
    const pts = Array.from({ length: n }, () => [cx + (r() - 0.5) * spread * 2, cy + (r() - 0.5) * spread, 16 + r() * 24]);
    const shade = pts.map(([x, y, rr]) => `<circle cx="${f1(x + 4)}" cy="${f1(y + 8)}" r="${f1(rr)}" fill="#d9779a"/>`).join('');
    const body = pts.map(([x, y, rr]) => `<circle cx="${f1(x)}" cy="${f1(y)}" r="${f1(rr * 0.92)}" fill="${pick(r, ['#f4a8c0', '#f7b8cc', '#f19cb8'])}"/>`).join('');
    const light = pts.map(([x, y, rr]) => `<circle cx="${f1(x - rr * 0.3)}" cy="${f1(y - rr * 0.35)}" r="${f1(rr * 0.5)}" fill="#fcd6e2" opacity=".85"/>`).join('');
    const flowers = Array.from({ length: n * 6 }, () => {
      const [x, y, rr] = pick(r, pts), ang = r() * Math.PI * 2, d = r() * rr;
      return `<circle cx="${f1(x + Math.cos(ang) * d)}" cy="${f1(y + Math.sin(ang) * d)}" r="${f1(1.6 + r() * 2.2)}" fill="${pick(r, ['#fff4f7', '#ffe1ea', '#e2608a'])}"/>`;
    }).join('');
    return shade + body + light + flowers;
  };
  const petal = 'M0 -5 C 4 -5, 6 0, 0 5 C -6 0, -4 -5, 0 -5 Z';
  const petals = Array.from({ length: 60 }, () => {
    const x = f1(r() * 1600), drift = f1(-120 + r() * 260), dur = f1(9 + r() * 10), sc = f1(0.8 + r() * 0.8);
    return `<path class="s-petal" d="M0 ${f1(-5 * sc)} C ${f1(4 * sc)} ${f1(-5 * sc)}, ${f1(6 * sc)} 0, 0 ${f1(5 * sc)} C ${f1(-6 * sc)} 0, ${f1(-4 * sc)} ${f1(-5 * sc)}, 0 ${f1(-5 * sc)} Z" fill="${r() < 0.5 ? '#f6a9c0' : '#fbd0dd'}" style="--x:${x}px;--drift:${drift}px;animation-duration:${dur}s;animation-delay:${f1(-r() * dur)}s"/>`;
  }).join('');
  const floating = Array.from({ length: 50 }, () => {
    const x = r() * 1600, y = W + 20 + r() ** 1.5 * 240, sc = 0.6 + (y - W) / 260;
    return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(3 * sc)}" ry="${f1(1.6 * sc)}" fill="${r() < 0.5 ? '#f6a9c0' : '#fde0e8'}" opacity=".85"/>`;
  }).join('');
  const ripples = Array.from({ length: 16 }, (_, i) => `<rect class="s-ripple" x="${f1(260 + r() * 1100)}" y="${W + 30 + i * 14}" width="${f1(50 + r() * 160)}" height="2" rx="1" style="animation-delay:${f1(-r() * 6)}s"/>`).join('');
  // Pagoda de cinco pisos con barandillas, ventanas y remate.
  const cx = 1210;
  const roof = (y, w) => `<path d="M${cx - w / 2 - 14} ${y - 2} Q${cx - w / 2 + 10} ${y + 5} ${cx - w / 2 + 24} ${y - 12} L${cx + w / 2 - 24} ${y - 12} Q${cx + w / 2 - 10} ${y + 5} ${cx + w / 2 + 14} ${y - 2} L${cx + w / 2 - 8} ${y - 22} L${cx - w / 2 + 8} ${y - 22} Z" fill="#4a3b56"/>
<path d="M${cx - w / 2 - 14} ${y - 2} Q${cx - w / 2 + 10} ${y + 5} ${cx - w / 2 + 24} ${y - 12} L${cx + w / 2 - 24} ${y - 12} Q${cx + w / 2 - 10} ${y + 5} ${cx + w / 2 + 14} ${y - 2}" fill="none" stroke="#6d5a7a" stroke-width="2.5"/>
<path d="M${cx - w / 2 + 8} ${y - 22} L${cx + w / 2 - 8} ${y - 22}" stroke="rgba(255,230,240,.35)" stroke-width="2"/>`;
  const pagoda = [0, 1, 2, 3, 4].map((i) => {
    const y = 600 - i * 46, w = 150 - i * 20, bw = w - 50, x0 = cx - bw / 2;
    let slats = '';
    for (let k = 1; k < Math.floor(bw / 8); k++) slats += `<rect x="${f1(x0 + k * 8)}" y="${y + 10}" width="2" height="18" fill="rgba(40,20,30,.35)"/>`;
    return `<rect x="${f1(x0)}" y="${y}" width="${bw}" height="38" fill="#9a5552"/><rect x="${f1(x0)}" y="${y}" width="${f1(bw * 0.35)}" height="38" fill="rgba(255,220,200,.18)"/>${slats}
<rect x="${f1(x0 - 4)}" y="${y + 30}" width="${bw + 8}" height="3" fill="#5a4048"/><rect x="${f1(cx - 7)}" y="${y + 12}" width="14" height="20" fill="#3b2a36"/>${roof(y, w)}`;
  }).join('');
  const finial = `<rect x="${cx - 3}" y="330" width="6" height="64" fill="#4a3b56"/>${[338, 346, 354, 362, 370].map((y) => `<rect x="${cx - 7}" y="${y}" width="14" height="3" rx="1.5" fill="#7d6a88"/>`).join('')}<circle cx="${cx}" cy="326" r="5" fill="#d9b26a"/>`;
  const mountain = `<path d="M180 640 L560 360 Q600 328 640 328 Q680 328 720 360 L1100 640 Z" fill="url(#sMount)"/>
  <path d="M640 330 Q680 330 720 360 L1100 640 L760 640 Q700 520 680 440 Q660 380 640 330 Z" fill="rgba(70,80,140,.28)"/>
  <path d="M560 360 Q600 328 640 328 Q680 328 720 360 L700 380 L686 372 L672 398 L656 378 L640 404 L624 380 L606 396 L594 376 L578 390 Z" fill="#f6f6fc"/>
  <path d="M640 330 Q680 330 720 360 L700 380 L686 372 L672 398 L656 378 L640 404 Z" fill="#d7dcef"/>
  <path d="M606 396 L596 430 M640 404 L636 450 M672 398 L680 440 M594 376 L570 410" stroke="rgba(245,245,255,.55)" stroke-width="3" stroke-linecap="round" fill="none"/>`;
  // Colinas con bosque y cerezos lejanos.
  const farTrees = Array.from({ length: 140 }, () => {
    const x = r() * 1600, y = 600 + r() * 34 + (x > 1000 ? -10 : 0);
    const pink = r() < 0.35;
    const rx = 6 + r() * 10, ry = 5 + r() * 7, c = pink ? pick(r, ['#e7b3cc', '#dca4c2']) : pick(r, ['#8e8fb8', '#7f84ae', '#9a9cc4']);
    return `<ellipse cx="${f1(x)}" cy="${f1(y + 2)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="rgba(90,90,140,.35)"/><ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(rx)}" ry="${f1(ry)}" fill="${c}"/><ellipse cx="${f1(x - rx * 0.3)}" cy="${f1(y - ry * 0.4)}" rx="${f1(rx * 0.45)}" ry="${f1(ry * 0.4)}" fill="rgba(255,255,255,.25)"/>`;
  }).join('');
  const clouds = [[260, 120, 1.2], [520, 200, 0.8], [1360, 150, 1.4], [1100, 90, 0.7]].map(([x, y, k]) =>
    Array.from({ length: 6 }, (_, i) => `<ellipse cx="${f1(x + (i - 2.5) * 34 * k)}" cy="${f1(y + (r() - 0.5) * 10)}" rx="${f1((34 + r() * 26) * k)}" ry="${f1((14 + r() * 14) * k)}" fill="url(#sCloud)"/>`).join('')).join('');
  // Corteza: trazos a lo largo del eje del tronco.
  const bark = Array.from({ length: 34 }, () => {
    const y = 330 + r() * 560;
    const c = y > 520 ? 178 + (900 - y) / 380 * 72 : 250 + (520 - y) / 212 * 172;
    const wdt = y > 520 ? 26 + (y - 520) / 380 * 26 : 10 + (y - 330) / 190 * 16;
    const x = c + (r() - 0.5) * wdt * 1.2;
    return `<path d="M${f1(x)} ${f1(y)} q ${f1(-3 + r() * 6)} ${f1(-8 - r() * 10)} ${f1(y > 520 ? 2 : 6)} ${f1(-16 - r() * 14)}" stroke="rgba(30,15,20,.45)" stroke-width="${f1(1.2 + r() * 1.8)}" fill="none" stroke-linecap="round"/>`;
  }).join('');
  const grass = Array.from({ length: 80 }, () => {
    const x = r() * 520, h = 16 + r() * 40, l = (r() - 0.5) * 20;
    return `<path d="M${f1(x)} 900 q ${f1(l * 0.3)} ${f1(-h * 0.6)} ${f1(l)} ${f1(-h)}" stroke="${pick(r, ['#3f5f46', '#4d7353', '#33503b'])}" stroke-width="2.5" fill="none" stroke-linecap="round"/>`;
  }).join('');
  return svg('sakura', `
<defs>
  ${lin('sSky', [[0, '#8fb0e6'], [0.55, '#c9c8ec'], [1, '#fadbe5']])}
  ${lin('sLake', [[0, '#d9c6e6'], [0.4, '#b8b3dc'], [1, '#8494c8']])}
  ${lin('sMount', [[0, '#a4b0dc'], [1, '#8592c4']])}
  ${lin('sMist', [[0, '#f6e6f0', 0], [0.5, '#f6e6f0', 0.75], [1, '#f6e6f0', 0]])}
  ${rad('sSun', [[0, '#fff8ea', 0.95], [0.4, '#fff1e6', 0.5], [1, '#fff6e8', 0]])}
  ${rad('sCloud', [[0, '#ffffff', 0.85], [0.7, '#fbeaf2', 0.5], [1, '#fbeaf2', 0]])}
  ${lin('sTrunk', [[0, '#3c252c'], [0.45, '#6a4650'], [1, '#3a2229']], 1, 0)}
  ${lin('sStone', [[0, '#a7a3b4'], [1, '#6f6a80']])}
</defs>
<rect width="1600" height="${W + 20}" fill="url(#sSky)"/>
<circle cx="1000" cy="250" r="200" fill="url(#sSun)"/>
${clouds}
<path d="M0 560 Q200 480 420 520 Q560 470 700 520 L700 640 L0 640 Z" fill="#b7b9de" opacity=".8"/>
<path d="M900 540 Q1100 470 1300 510 Q1460 470 1600 500 L1600 640 L900 640 Z" fill="#b2b4da" opacity=".8"/>
${mountain}
<rect y="560" width="1600" height="70" fill="url(#sMist)"/>
<path d="M0 640 Q300 570 600 618 T1200 598 T1600 606 L1600 ${W + 20} L0 ${W + 20} Z" fill="#a9a6d2"/>
${farTrees}
<g>${pagoda}${finial}</g>
<rect x="${cx - 70}" y="636" width="140" height="10" fill="#6d5a68"/><rect x="${cx - 84}" y="644" width="168" height="8" fill="#5a4a58"/>
<rect y="${W}" width="1600" height="${900 - W}" fill="url(#sLake)"/>
<g opacity=".25" transform="translate(0 1280) scale(1 -1)">${mountain}</g>
<g opacity=".22" transform="translate(0 1296) scale(1 -1)">${pagoda}${finial}</g>
<rect y="${W}" width="1600" height="3" fill="rgba(255,255,255,.5)"/>
<!-- Torii en el agua -->
<g>
  <rect x="938" y="606" width="9" height="74" fill="#c9443a"/><rect x="997" y="606" width="9" height="74" fill="#c9443a"/>
  <rect x="926" y="618" width="92" height="7" fill="#c9443a"/>
  <path d="M916 604 Q972 612 1028 604 L1030 596 Q972 604 914 596 Z" fill="#3a2a34"/>
  <rect x="918" y="603" width="108" height="5" fill="#b5383a"/>
  <rect x="968" y="608" width="8" height="10" fill="#3a2a34"/>
  <rect x="938" y="606" width="3" height="74" fill="rgba(255,220,210,.4)"/><rect x="997" y="606" width="3" height="74" fill="rgba(255,220,210,.4)"/>
  <g opacity=".3" transform="translate(0 1360) scale(1 -1)"><rect x="938" y="606" width="9" height="74" fill="#c9443a"/><rect x="997" y="606" width="9" height="74" fill="#c9443a"/><rect x="926" y="618" width="92" height="7" fill="#c9443a"/><rect x="918" y="600" width="108" height="8" fill="#3a2a34"/></g>
  <ellipse cx="942" cy="681" rx="12" ry="2.5" fill="rgba(255,255,255,.5)"/><ellipse cx="1001" cy="681" rx="12" ry="2.5" fill="rgba(255,255,255,.5)"/>
</g>
<g fill="#fff" opacity=".6">${ripples}</g>
${floating}
<!-- Barca -->
<g>
  <path d="M520 742 Q560 760 640 756 Q676 754 690 740 Z" fill="#6a4a44"/><path d="M520 742 L690 740" stroke="#a7786a" stroke-width="3"/>
  <path d="M600 740 L 606 690" stroke="#3a2a2a" stroke-width="2.5"/>
  <path d="M530 768 Q600 776 684 764" stroke="rgba(255,255,255,.45)" stroke-width="2" fill="none"/>
  <g opacity=".25" transform="translate(0 1512) scale(1 -1)"><path d="M520 742 Q560 760 640 756 Q676 754 690 740 Z" fill="#6a4a44"/></g>
</g>
<!-- Linterna de piedra en la orilla derecha -->
<g>
  <path d="M1360 900 Q1420 836 1600 832 L1600 900 Z" fill="#59705a"/>
  <path d="M1360 900 Q1420 836 1600 832" stroke="rgba(200,230,190,.5)" stroke-width="3" fill="none"/>
  <rect x="1470" y="770" width="46" height="70" fill="url(#sStone)"/>
  <rect x="1448" y="752" width="90" height="20" rx="4" fill="#8d889c"/>
  <rect x="1460" y="700" width="66" height="52" fill="url(#sStone)"/><rect x="1478" y="712" width="30" height="28" fill="#ffe3a8"/><rect x="1478" y="712" width="30" height="28" fill="none" stroke="#5a5568" stroke-width="3"/>
  <path d="M1430 702 Q1493 660 1556 702 L1546 692 Q1493 650 1440 692 Z" fill="#7c778c"/>
  <path d="M1440 692 Q1493 640 1546 692 Z" fill="#8d889c"/><circle cx="1493" cy="650" r="9" fill="#8d889c"/>
  <path d="M1448 700 Q1493 676 1538 700" stroke="rgba(255,255,255,.3)" stroke-width="2" fill="none"/>
  <ellipse cx="1478" cy="840" rx="40" ry="6" fill="rgba(60,80,60,.6)"/>
  <circle cx="1460" cy="722" r="5" fill="#7fa57a"/><circle cx="1452" cy="736" r="7" fill="#6e9a6a"/><circle cx="1522" cy="780" r="6" fill="#7fa57a"/>
</g>
<!-- Cerezo -->
<path d="M120 900 C 150 760, 170 640, 230 520 C 270 440, 330 360, 420 300 L 430 316 C 350 380, 300 450, 268 530 C 236 620, 220 760, 230 900 Z" fill="url(#sTrunk)"/>
<path d="M300 420 C 360 330, 470 230, 640 170 L 646 184 C 490 250, 380 340, 316 432 Z" fill="#4e3238"/>
<path d="M250 500 C 200 420, 140 360, 40 330 L 40 344 C 130 374, 186 430, 236 508 Z" fill="#4e3238"/>
<path d="M420 300 C 470 270, 500 240, 520 200 L 528 206 C 508 250, 476 282, 428 312 Z M 360 370 C 330 300, 320 260, 330 220 L 340 222 C 332 262, 342 300, 370 362 Z" fill="#4e3238"/>
<path d="M150 900 C 170 770, 190 650, 246 540" stroke="rgba(255,210,220,.25)" stroke-width="5" fill="none" stroke-linecap="round"/>
${bark}
${grass}
<g class="s-tree">${blossom(560, 170, 22, 140)}${blossom(400, 280, 18, 110)}${blossom(130, 330, 14, 110)}${blossom(340, 210, 10, 80)}${blossom(1520, 60, 16, 120)}${blossom(1380, 20, 8, 80)}</g>
<g>${petals}</g>`);
}

// ---------- Bosque de bambú ----------
function bamboo() {
  const r = rng(31);
  const leaf = (x, y, len, ang, fill) => {
    const w = len * 0.13;
    return `<path d="M0 0 Q${f1(len * 0.45)} ${f1(-w)} ${f1(len)} 0 Q${f1(len * 0.45)} ${f1(w)} 0 0 Z" fill="${fill}" transform="translate(${f1(x)} ${f1(y)}) rotate(${f1(ang)})"/>`;
  };
  // Ramillete de hojas finas que salen de un nudo.
  const spray = (x, y, dir, size, fills) => {
    const n = 4 + Math.floor(r() * 3);
    let out = `<path d="M${f1(x)} ${f1(y)} q ${f1(dir * size * 0.5)} ${f1(-size * 0.15)} ${f1(dir * size * 0.9)} ${f1(size * 0.1)}" stroke="${fills[0]}" stroke-width="2" fill="none"/>`;
    for (let k = 0; k < n; k++) {
      const bx = x + dir * size * (0.3 + k * 0.14), by = y - size * 0.05 + k * 2;
      const ang = (dir > 0 ? 0 : 180) + (dir > 0 ? 1 : -1) * (10 + r() * 60) * (k % 2 ? 1 : -0.4);
      out += leaf(bx, by, size * (0.55 + r() * 0.35), ang, pick(r, fills));
    }
    return out;
  };
  const stalk = (x, w, grad, node, leafFills, sway, delay, leafy) => {
    let nodes = '';
    for (let y = 40 + r() * 80; y < 900; y += 90 + r() * 40) {
      nodes += `<rect x="${f1(x - 2)}" y="${f1(y)}" width="${f1(w + 4)}" height="${f1(Math.max(3, w / 6))}" rx="2" fill="${node}"/><rect x="${f1(x)}" y="${f1(y - 3)}" width="${f1(w)}" height="2" fill="rgba(255,255,230,.25)"/>`;
    }
    let leaves = '';
    if (leafy) for (let k = 0; k < leafy; k++) leaves += spray(x + w / 2, 60 + r() * 380, r() < 0.5 ? -1 : 1, 46 + w * 1.4, leafFills);
    return `<g class="b-sway" style="transform-origin:${f1(x + w / 2)}px 900px;animation-duration:${sway}s;animation-delay:${delay}s"><rect x="${f1(x)}" y="-20" width="${f1(w)}" height="940" rx="${f1(w / 2)}" fill="url(#${grad})"/><rect x="${f1(x + w * 0.62)}" y="-20" width="${f1(Math.max(1.5, w * 0.1))}" height="940" fill="rgba(255,255,220,.22)"/>${nodes}${leaves}</g>`;
  };
  const layer = (n, xs, w, grad, node, fills, op, leafy) => `<g opacity="${op}">${Array.from({ length: n }, (_, i) => stalk(xs(i), w * (0.85 + r() * 0.3), grad, node, fills, f1(6 + r() * 4), f1(-r() * 8), leafy)).join('')}</g>`;
  const motes = Array.from({ length: 40 }, () => `<circle class="b-mote" cx="${f1(200 + r() * 1200)}" cy="${f1(260 + r() * 600)}" r="${f1(1.2 + r() * 2.4)}" style="animation-delay:${f1(-r() * 12)}s;animation-duration:${f1(8 + r() * 8)}s"/>`).join('');
  // Copas: masa de hojas arriba que deja pasar la luz.
  const canopy = Array.from({ length: 160 }, () => {
    const x = r() * 1600, y = r() ** 2 * 150 - 10;
    return leaf(x, y, 30 + r() * 40, r() * 360, pick(r, ['#5e8e55', '#4c7a45', '#7fae6f', '#3f6b3b']));
  }).join('');
  const ferns = (cx, cy, k, flip) => Array.from({ length: 7 }, (_, i) => {
    const ang = -160 + i * 22 + (r() - 0.5) * 8, len = (60 + r() * 40) * k;
    let d = `<path d="M0 0 Q${f1(len * 0.5)} ${f1(-len * 0.12)} ${f1(len)} 0" stroke="#2f5a32" stroke-width="2.5" fill="none"/>`;
    for (let j = 1; j < 9; j++) {
      const t = j / 9, px = len * t, py = -len * 0.12 * 4 * t * (1 - t) * 0.5, l = (1 - t) * 16 * k + 4;
      d += `<path d="M${f1(px)} ${f1(py)} l ${f1(l * 0.4)} ${f1(-l)} M${f1(px)} ${f1(py)} l ${f1(l * 0.4)} ${f1(l)}" stroke="${j % 2 ? '#4f8a4a' : '#3d7339'}" stroke-width="3" stroke-linecap="round"/>`;
    }
    return `<g transform="translate(${cx} ${cy}) scale(${flip} 1) rotate(${f1(ang)})">${d}</g>`;
  }).join('');
  const stones = [[560, 860, 90, 22], [720, 812, 70, 16], [840, 780, 56, 12], [930, 758, 44, 9], [1000, 742, 34, 7]]
    .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y + 4}" rx="${rx}" ry="${ry}" fill="rgba(20,40,24,.45)"/><ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#bStone)"/><ellipse cx="${x - rx * 0.2}" cy="${y - ry * 0.35}" rx="${rx * 0.5}" ry="${ry * 0.3}" fill="rgba(255,255,240,.25)"/><path d="M${x - rx * 0.9} ${y + ry * 0.3} q ${rx * 0.4} ${ry * 0.6} ${rx * 0.9} ${ry * 0.6}" stroke="#6f9a52" stroke-width="${f1(ry * 0.35)}" fill="none" stroke-linecap="round"/>`).join('');
  const grass = Array.from({ length: 160 }, () => {
    const x = r() * 1600, base = 840 + r() * 60, h = 10 + r() * 34, l = (r() - 0.5) * 16;
    return `<path d="M${f1(x)} ${f1(base)} q ${f1(l * 0.3)} ${f1(-h * 0.6)} ${f1(l)} ${f1(-h)}" stroke="${pick(r, ['#3f6b3b', '#4f8048', '#2f5a32', '#6a9a55'])}" stroke-width="2" fill="none" stroke-linecap="round"/>`;
  }).join('');
  return svg('bamboo', `
<defs>
  ${lin('bBg', [[0, '#f1f6d8'], [0.3, '#c9dfb2'], [0.6, '#86ae7b'], [1, '#34543a']])}
  ${lin('bRay', [[0, '#fffbe0', 0.55], [1, '#fffbe0', 0]])}
  ${lin('bFog', [[0, '#eef6e8', 0], [1, '#eef6e8', 0.5]])}
  ${lin('bFog2', [[0, '#f4f8e8', 0], [0.5, '#f4f8e8', 0.55], [1, '#f4f8e8', 0]])}
  ${lin('bS0', [[0, '#c3d9b6'], [0.6, '#dcebd0'], [1, '#bad3ad']], 1, 0)}
  ${lin('bS1', [[0, '#8fb684'], [0.6, '#b4d2a6'], [1, '#86ad7a']], 1, 0)}
  ${lin('bS2', [[0, '#4f7f48'], [0.55, '#7cad6c'], [1, '#476f40']], 1, 0)}
  ${lin('bS3', [[0, '#1f4426'], [0.5, '#3f7440'], [0.7, '#4c8549'], [1, '#1c3d22']], 1, 0)}
  ${lin('bStone', [[0, '#b9bfae'], [1, '#7f8a76']])}
  ${lin('bGround', [[0, '#3e6a3c'], [1, '#1d3a22']])}
  ${lin('bLantern', [[0, '#a5aa9a'], [1, '#737c6c']])}
  ${rad('bSun', [[0, '#fffbe0', 0.9], [1, '#fffbe0', 0]])}
</defs>
<rect width="1600" height="900" fill="url(#bBg)"/>
<circle cx="820" cy="40" r="360" fill="url(#bSun)"/>
${layer(26, (i) => i * 62 + r() * 30, 9, 'bS0', '#b2cba4', ['#c3d9b6', '#b2cba4'], 0.75, 0)}
<rect y="300" width="1600" height="400" fill="url(#bFog2)"/>
${layer(16, (i) => 40 + i * 98 + r() * 40, 15, 'bS1', '#86ab7b', ['#9fc392', '#a9c79f', '#8db682'], 0.85, 1)}
<g class="b-rays"><polygon points="640,0 760,0 980,900 700,900" fill="url(#bRay)"/><polygon points="880,0 940,0 1160,900 1010,900" fill="url(#bRay)" style="animation-delay:-4s"/><polygon points="420,0 470,0 560,900 420,900" fill="url(#bRay)" style="animation-delay:-7s"/><polygon points="1100,0 1130,0 1300,900 1220,900" fill="url(#bRay)" style="animation-delay:-2s"/></g>
<path d="M0 780 Q 400 730 800 750 T 1600 740 L1600 900 L0 900 Z" fill="url(#bGround)"/>
<!-- Linterna de piedra al fondo del sendero -->
<g transform="translate(-100 0)">
  <rect x="1078" y="660" width="26" height="70" fill="url(#bLantern)"/>
  <rect x="1062" y="650" width="58" height="12" rx="3" fill="#8f9584"/>
  <rect x="1068" y="612" width="46" height="38" fill="url(#bLantern)"/><rect x="1080" y="622" width="22" height="20" fill="#fff0b8"/>
  <path d="M1048 616 Q1091 588 1134 616 L1126 606 Q1091 580 1056 606 Z" fill="#6f7868"/><path d="M1056 606 Q1091 572 1126 606 Z" fill="#8f9584"/><circle cx="1091" cy="578" r="6" fill="#8f9584"/>
  <rect x="1066" y="726" width="50" height="10" rx="3" fill="#7a8270"/>
  <path d="M1062 652 q 10 -6 20 0 M1104 730 q 10 -8 18 0" stroke="#7aa35e" stroke-width="5" fill="none" stroke-linecap="round"/>
</g>
${layer(10, (i) => 20 + i * 165 + r() * 50, 24, 'bS2', '#456e3f', ['#6a9c5e', '#5e8e55', '#7fae6f'], 0.97, 2)}
<rect y="520" width="1600" height="380" fill="url(#bFog)"/>
<path d="M0 846 Q 300 826 640 842 T 1600 836 L1600 900 L0 900 Z" fill="#2f5233"/>
<path d="M0 846 Q 300 826 640 842 T 1600 836" fill="none" stroke="rgba(190,220,150,.35)" stroke-width="3"/>
${stones}
<g fill="#fff8cc" opacity=".85">${motes}</g>
${grass}
${ferns(150, 880, 1.2, 1)}${ferns(1450, 880, 1.3, -1)}${ferns(420, 900, 0.8, 1)}${ferns(1230, 900, 0.9, -1)}
${layer(3, (i) => [40, 170, 290][i], 46, 'bS3', '#183a1f', ['#2f5a32', '#3d6b3a', '#244a29'], 1, 3)}
${layer(3, (i) => [1270, 1390, 1510][i], 46, 'bS3', '#183a1f', ['#2f5a32', '#3d6b3a', '#244a29'], 1, 3)}
<g opacity=".9">${canopy}</g>`);
}

// ---------- Cielo estrellado con aurora ----------
function stars() {
  const r = rng(47);
  const L = 712; // orilla del lago
  const starField = Array.from({ length: 230 }, () => {
    const tw = r() < 0.35;
    return `<circle ${tw ? 'class="t-star" ' : ''}cx="${f1(r() * 1600)}" cy="${f1(r() * 640)}" r="${f1(0.5 + r() * 1.3)}" fill="${pick(r, ['#ffffff', '#ffffff', '#cfe0ff', '#ffe9c8'])}" opacity="${f1(0.35 + r() * 0.6)}" ${tw ? `style="animation-delay:${f1(-r() * 5)}s;animation-duration:${f1(2.5 + r() * 3)}s"` : ''}/>`;
  }).join('');
  // Vía Láctea: banda diagonal de polvo de estrellas con zonas oscuras.
  const band = (t) => [100 + t * 1400, 40 + t * 380];
  const milkyGlow = Array.from({ length: 14 }, (_, i) => {
    const [x, y] = band(i / 13);
    return `<ellipse cx="${f1(x)}" cy="${f1(y)}" rx="${f1(120 + r() * 60)}" ry="${f1(50 + r() * 30)}" fill="url(#tMilky)" transform="rotate(15 ${f1(x)} ${f1(y)})"/>`;
  }).join('');
  const milkyStars = Array.from({ length: 420 }, () => {
    const [x, y] = band(r()), off = (r() + r() + r() - 1.5) * 70;
    return `<circle cx="${f1(x - off * 0.26)}" cy="${f1(y + off)}" r="${f1(0.35 + r() * 0.75)}" fill="#fff" opacity="${f1(0.25 + r() * 0.5)}"/>`;
  }).join('');
  const dust = Array.from({ length: 8 }, (_, i) => {
    const [x, y] = band(0.1 + i / 9);
    return `<ellipse cx="${f1(x + 10)}" cy="${f1(y + 6)}" rx="${f1(50 + r() * 50)}" ry="${f1(8 + r() * 8)}" fill="rgba(4,6,18,.18)" transform="rotate(15 ${f1(x)} ${f1(y)})"/>`;
  }).join('');
  const bright = [[230, 110], [1320, 80], [980, 210], [520, 300], [1480, 330]].map(([x, y]) =>
    `<circle cx="${x}" cy="${y}" r="9" fill="url(#tGlow)"/><path d="M${x - 9} ${y} L${x + 9} ${y} M${x} ${y - 9} L${x} ${y + 9}" stroke="rgba(255,255,255,.7)" stroke-width="1"/><circle cx="${x}" cy="${y}" r="1.8" fill="#fff"/>`).join('');
  const curtain = (x0, x1, top, bottom, id, n) => Array.from({ length: n }, () => {
    const x = x0 + r() * (x1 - x0), h = bottom - top, t = top + r() * 40;
    return `<rect x="${f1(x)}" y="${f1(t)}" width="${f1(3 + r() * 10)}" height="${f1(h * (0.6 + r() * 0.4))}" fill="url(#${id})"/>`;
  }).join('');
  const bandA = (id, d, dur, delay) => `<path class="t-aurora" d="${d}" fill="url(#${id})" style="animation-duration:${dur}s;animation-delay:${delay}s"/>`;
  const aurora = `
    ${bandA('tA1', 'M-100 340 C 200 250, 420 380, 700 300 C 980 220, 1200 340, 1700 260 L1700 140 C 1300 220, 1000 110, 700 190 C 420 260, 180 160, -100 230 Z', 22, 0)}
    ${bandA('tA2', 'M-100 400 C 300 330, 600 430, 900 360 C 1150 300, 1400 390, 1700 330 L1700 230 C 1400 300, 1100 200, 860 270 C 580 350, 260 250, -100 310 Z', 28, -9)}
    ${bandA('tA3', 'M-100 290 C 200 250, 500 230, 800 330 C 1050 400, 1300 210, 1700 240 L1700 160 C 1450 200, 1250 130, 1050 180 C 760 250, 480 150, 200 200 C 80 215, 0 205, -100 215 Z', 34, -15)}
    <g class="t-aurora" style="animation-duration:26s;animation-delay:-5s">${curtain(80, 760, 150, 360, 'tRay1', 60)}</g>
    <g class="t-aurora" style="animation-duration:31s;animation-delay:-12s">${curtain(760, 1560, 170, 380, 'tRay2', 60)}</g>`;
  // Pinos escalonados, con el borde iluminado por la aurora.
  const pine = (x, b, h, fill, rim) => {
    const tiers = 5, w = h * 0.36;
    let d = `M${f1(x)} ${f1(b - h)}`;
    for (let i = 1; i <= tiers; i++) { const y = b - h + (h * 0.9 * i) / tiers, ww = (w * i) / tiers; d += ` L${f1(x + ww)} ${f1(y)} L${f1(x + ww * 0.45)} ${f1(y - h * 0.05)}`; }
    d += ` L${f1(x + w * 0.1)} ${f1(b)} L${f1(x - w * 0.1)} ${f1(b)}`;
    for (let i = tiers; i >= 1; i--) { const y = b - h + (h * 0.9 * i) / tiers, ww = (w * i) / tiers; d += ` L${f1(x - ww * 0.45)} ${f1(y - h * 0.05)} L${f1(x - ww)} ${f1(y)}`; }
    return `<path d="${d} Z" fill="${fill}"/>${rim ? `<path d="M${f1(x)} ${f1(b - h)} L${f1(x - w * 0.2)} ${f1(b - h * 0.8)}" stroke="${rim}" stroke-width="1.5"/>` : ''}`;
  };
  const pinesFar = Array.from({ length: 60 }, (_, i) => pine(i * 27 + r() * 14, L, 30 + r() * 40, '#0a1226', null)).join('');
  const pinesNear = Array.from({ length: 22 }, (_, i) => {
    const x = i < 11 ? i * 40 + r() * 20 : 1060 + (i - 11) * 50 + r() * 20;
    return pine(x, L + 6, 70 + r() * 90, '#040712', 'rgba(110,240,190,.35)');
  }).join('');
  const reflectStars = Array.from({ length: 60 }, () => `<rect x="${f1(r() * 1600)}" y="${f1(L + 20 + r() * 170)}" width="${f1(2 + r() * 6)}" height="1.2" fill="#fff" opacity="${f1(0.15 + r() * 0.35)}"/>`).join('');
  const smoke = Array.from({ length: 6 }, (_, i) => `<circle class="b-mote" cx="${f1(1296 + i * 3)}" cy="${f1(588 - i * 14)}" r="${f1(7 + i * 2.5)}" fill="rgba(200,210,230,.18)" style="animation-delay:${f1(-i * 1.6)}s;animation-duration:10s"/>`).join('');
  return svg('stars', `
<defs>
  ${lin('tSky', [[0, '#02040c'], [0.5, '#081230'], [1, '#14295a']])}
  ${lin('tA1', [[0, '#3cf5b0', 0], [0.55, '#3cf5b0', 0.42], [1, '#3cf5b0', 0]])}
  ${lin('tA2', [[0, '#6ec3ff', 0], [0.6, '#6ec3ff', 0.32], [1, '#6ec3ff', 0]])}
  ${lin('tA3', [[0, '#b07cff', 0], [0.6, '#b07cff', 0.3], [1, '#b07cff', 0]])}
  ${lin('tRay1', [[0, '#b07cff', 0], [0.45, '#7affc8', 0.16], [1, '#3cf5b0', 0]])}
  ${lin('tRay2', [[0, '#d08cff', 0], [0.5, '#6effc0', 0.14], [1, '#3cf5b0', 0]])}
  ${rad('tMilky', [[0, '#d6d2ff', 0.26], [0.6, '#8a8ad8', 0.09], [1, '#8a8ad8', 0]])}
  ${rad('tGlow', [[0, '#ffffff', 0.8], [1, '#cfe0ff', 0]])}
  ${rad('tWindow', [[0, '#ffc870', 0.6], [1, '#ffc870', 0]])}
  ${lin('tLake', [[0, '#0f1d42'], [1, '#02040c']])}
  ${lin('tShoot', [[0, '#fff', 0], [1, '#fff']], 1, 0)}
  ${lin('tM1', [[0, '#1a2a52'], [1, '#0c1430']])}
  ${lin('tM2', [[0, '#121c3c'], [1, '#070b1d']])}
  ${lin('tHaze', [[0, '#3cf5b0', 0], [1, '#3cf5b0', 0.08]])}
</defs>
<rect width="1600" height="${L}" fill="url(#tSky)"/>
${milkyGlow}${milkyStars}${dust}
${starField}${bright}
<g class="t-auroras">${aurora}</g>
<line class="t-shoot" x1="0" y1="0" x2="140" y2="0" stroke="url(#tShoot)" stroke-width="2.5" stroke-linecap="round"/>
<rect y="${L - 260}" width="1600" height="260" fill="url(#tHaze)"/>
<!-- Cordilleras con nieve -->
<path d="M0 640 L180 520 L320 600 L520 470 L700 590 L860 500 L1040 610 L1220 480 L1420 590 L1600 520 L1600 ${L} L0 ${L} Z" fill="url(#tM1)"/>
<path d="M180 520 L224.8 545.6 L207.7 537.7 L190.7 555.9 L173.6 542.0 L156.5 560.1 L139.5 546.3 L122.4 558.4 Z M520 470 L577.6 508.4 L557.3 498.9 L537.1 515.5 L516.8 500.0 L496.5 516.5 L476.3 501.1 L456.0 511.6 Z M860 500 L917.6 535.2 L899.5 524.1 L881.3 539.1 L863.2 522.0 L845.1 536.9 L826.9 519.9 L808.8 528.8 Z M1220 480 L1284.0 515.2 L1263.7 506.3 L1243.5 523.3 L1223.2 508.4 L1202.9 525.5 L1182.7 510.5 L1162.4 521.6 Z" fill="#d3def4" opacity=".7"/>
<path d="M180 520 L224.8 545.6 L196.8 549.6 Z M520 470 L577.6 508.4 L541.6 512.4 Z M860 500 L917.6 535.2 L881.6 539.2 Z M1220 480 L1284.0 515.2 L1244.0 519.2 Z" fill="rgba(60,80,130,.35)"/>
<path d="M180 520 L320 600 L250 ${L} L214 ${L} Z M520 470 L700 590 L618 ${L} L566 ${L} Z M860 500 L1040 610 L960 ${L} L906 ${L} Z M1220 480 L1420 590 L1330 ${L} L1270 ${L} Z" fill="rgba(2,4,14,.3)"/>
<path d="M180 520 L150 540 M520 470 L486 494 M860 500 L830 520 M1220 480 L1186 504" stroke="rgba(120,255,200,.45)" stroke-width="2"/>
<path d="M0 690 L220 610 L420 670 L640 600 L880 680 L1100 620 L1340 680 L1600 630 L1600 ${L} L0 ${L} Z" fill="url(#tM2)"/>
${pinesFar}
<!-- Cabaña con la ventana encendida (cerca del centro, para que se vea en el móvil) -->
<g transform="translate(-360 0)">
  <rect x="1236" y="640" width="96" height="70" fill="#1a1420"/>
  <path d="M1224 644 L1284 600 L1344 644 Z" fill="#0d0a12"/><path d="M1224 644 L1284 600 L1344 644" stroke="rgba(200,220,255,.35)" stroke-width="2" fill="none"/>
  <rect x="1290" y="596" width="14" height="32" fill="#120d16"/>
  <circle cx="1268" cy="672" r="60" fill="url(#tWindow)"/>
  <rect x="1254" y="660" width="28" height="24" fill="#ffd27a"/><path d="M1268 660 L1268 684 M1254 672 L1282 672" stroke="#1a1420" stroke-width="3"/>
  <rect x="1300" y="668" width="18" height="42" fill="#2a1e2a"/>
  <path d="M1236 650 L1332 650 M1236 664 L1254 664 M1282 664 L1332 664 M1236 690 L1300 690" stroke="rgba(0,0,0,.4)" stroke-width="2"/>
  ${smoke}
</g>
${pinesNear}
<rect y="${L}" width="1600" height="${900 - L}" fill="url(#tLake)"/>
<g opacity=".22" transform="translate(0 ${2 * L}) scale(1 -1)"><path d="M0 640 L180 520 L320 600 L520 470 L700 590 L860 500 L1040 610 L1220 480 L1420 590 L1600 520 L1600 ${L} L0 ${L} Z" fill="#1a2a52"/></g>
<g opacity=".2" transform="translate(0 1190) scale(1 -1)">${aurora}</g>
${reflectStars}
${[0, 1, 2, 3, 4, 5].map((i) => `<rect x="${f1(898 - i * 2 + (i % 2) * 6)}" y="${L + 14 + i * 9}" width="${20 - i * 2}" height="2" fill="rgba(255,210,122,${f1(0.45 - i * 0.06)})"/>`).join('')}
<g fill="#fff" opacity=".16"><rect x="520" y="760" width="200" height="2"/><rect x="900" y="790" width="140" height="2"/><rect x="700" y="830" width="260" height="2"/><rect x="300" y="806" width="120" height="2"/><rect x="1100" y="848" width="180" height="2"/></g>
<!-- Embarcadero y canoa -->
<g transform="translate(-140 0)">
  <rect x="1060" y="${L + 8}" width="170" height="10" fill="#2a2030"/><rect x="1060" y="${L + 8}" width="170" height="2" fill="rgba(200,220,255,.3)"/>
  <rect x="1070" y="${L + 18}" width="6" height="36" fill="#1a1420"/><rect x="1130" y="${L + 18}" width="6" height="40" fill="#1a1420"/><rect x="1190" y="${L + 18}" width="6" height="34" fill="#1a1420"/>
  <path d="M1080 ${L + 40} Q1130 ${L + 56} 1200 ${L + 46} L1206 ${L + 38} Q1130 ${L + 44} 1076 ${L + 34} Z" fill="#5a2e2a"/>
  <path d="M1080 ${L + 36} Q1130 ${L + 46} 1204 ${L + 38}" stroke="rgba(255,200,160,.3)" stroke-width="1.5" fill="none"/>
</g>
<path d="M0 900 L0 820 Q 120 800 240 830 Q 330 850 420 900 Z" fill="#03050c"/>
<g fill="#070b18"><ellipse cx="80" cy="826" rx="40" ry="14"/><ellipse cx="190" cy="838" rx="30" ry="10"/><ellipse cx="300" cy="862" rx="34" ry="12"/></g>
<path d="M50 816 q 30 -10 60 0 M170 830 q 20 -6 40 0" stroke="rgba(120,200,255,.25)" stroke-width="2" fill="none"/>`);
}

const BUILDERS = { waves, room, sakura, bamboo, stars };
const cache = new Map();
export function sceneSVG(name) {
  if (!BUILDERS[name]) return '';
  if (!cache.has(name)) cache.set(name, BUILDERS[name]());
  return cache.get(name);
}
