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

// ---------- Olas al atardecer ----------
function waves() {
  const r = rng(7);
  const glints = Array.from({ length: 14 }, (_, i) => {
    const y = 532 + i * 17;
    const w = f1(150 - i * 8 + r() * 30);
    return `<rect class="w-glint" x="${f1(800 - w / 2 + (r() * 40 - 20))}" y="${y}" width="${w}" height="3" rx="1.5" style="animation-delay:${f1(-r() * 4)}s"/>`;
  }).join('');
  const layers = [
    [578, 6, 400, '#4c3d7e', 16],
    [640, 9, 320, '#3a316f', 13],
    [718, 12, 266.67, '#2b265f', 10],
    [805, 15, 200, '#1f1c4d', 8],
  ].map(([y, amp, wl, fill, dur], i) =>
    `<g class="w-layer" style="--wl:-${wl}px;animation-duration:${dur}s"><path d="${wavePath(y, amp, wl)}" fill="${fill}" stroke="rgba(255,205,185,${0.18 + i * 0.05})" stroke-width="2"/></g>`).join('');
  const clouds = [[300, 210, 180, 26], [560, 150, 130, 18], [1150, 190, 210, 28], [1400, 120, 140, 18]]
    .map(([x, y, rx, ry]) => `<ellipse cx="${x}" cy="${y}" rx="${rx}" ry="${ry}" fill="url(#wCloud)"/>`).join('');
  return svg('waves', `
<defs>
  <linearGradient id="wSky" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#21184a"/><stop offset=".45" stop-color="#753f7a"/>
    <stop offset=".78" stop-color="#e07a6e"/><stop offset="1" stop-color="#f8bd7c"/>
  </linearGradient>
  <radialGradient id="wSun"><stop offset="0" stop-color="#fff1cc"/><stop offset=".35" stop-color="#ffc98a" stop-opacity=".8"/><stop offset="1" stop-color="#ff9a6a" stop-opacity="0"/></radialGradient>
  <radialGradient id="wCloud"><stop offset="0" stop-color="#ffb4a6" stop-opacity=".55"/><stop offset="1" stop-color="#ffb4a6" stop-opacity="0"/></radialGradient>
  <linearGradient id="wSea" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6e5292"/><stop offset=".35" stop-color="#3b3471"/><stop offset="1" stop-color="#15153a"/></linearGradient>
  <linearGradient id="wSand" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2b98f"/><stop offset="1" stop-color="#b98a62"/></linearGradient>
</defs>
<rect width="1600" height="560" fill="url(#wSky)"/>
<g class="w-clouds">${clouds}</g>
<circle cx="800" cy="520" r="300" fill="url(#wSun)"/>
<circle cx="800" cy="508" r="74" fill="#ffe2a8"/>
<rect y="530" width="1600" height="370" fill="url(#wSea)"/>
<g fill="#ffd9a0">${glints}</g>
${layers}
<path d="M0 858 Q400 838 800 852 T1600 846 L1600 900 L0 900 Z" fill="url(#wSand)"/>
<path class="w-foam" d="M0 850 Q200 836 400 848 T800 846 T1200 850 T1600 842" fill="none" stroke="rgba(255,255,255,.7)" stroke-width="5" stroke-linecap="round"/>
<g class="w-birds" fill="none" stroke="#3b2245" stroke-width="3" stroke-linecap="round">
  <path d="M0 0 q10 -8 20 0 q10 -8 20 0"/><path d="M50 20 q8 -6 16 0 q8 -6 16 0"/><path d="M30 -30 q7 -5 14 0 q7 -5 14 0"/>
</g>`);
}

// ---------- Habitación japonesa: chica dibujando ----------
function room() {
  const r = rng(11);
  const rain = Array.from({ length: 46 }, () => {
    const x = f1(275 + r() * 400);
    return `<line class="r-rain" x1="${x}" y1="100" x2="${f1(x - 6)}" y2="128" style="animation-delay:${f1(-r() * 2)}s;animation-duration:${f1(0.8 + r() * 0.6)}s"/>`;
  }).join('');
  const city = Array.from({ length: 12 }, (_, i) => {
    const w = 26 + r() * 26, h = 50 + r() * 90, x = 270 + i * 36;
    let lights = '';
    for (let k = 0; k < 4; k++) {
      if (r() < 0.55) lights += `<rect class="${r() < 0.3 ? 'r-light' : ''}" x="${f1(x + 5 + r() * (w - 14))}" y="${f1(540 - h + 8 + r() * (h - 24))}" width="5" height="6" fill="#ffd58a" style="animation-delay:${f1(-r() * 9)}s"/>`;
    }
    return `<rect x="${f1(x)}" y="${f1(540 - h)}" width="${f1(w)}" height="${f1(h)}" fill="#1a2040"/>${lights}`;
  }).join('');
  const stars = Array.from({ length: 16 }, () => `<circle cx="${f1(280 + r() * 390)}" cy="${f1(150 + r() * 160)}" r="${f1(0.8 + r() * 1.2)}" fill="#fff" opacity="${f1(0.4 + r() * 0.5)}"/>`).join('');
  const ribs = [-60, -40, -20, 0, 20, 40, 60].map((dy) => {
    const w = 62 * Math.sqrt(1 - (dy / 86) ** 2);
    return `<path d="M${f1(1080 - w)} ${210 + dy} Q1080 ${210 + dy + 8} ${f1(1080 + w)} ${210 + dy}" stroke="#a63a25" stroke-width="2" fill="none" opacity=".55"/>`;
  }).join('');
  const books = [[1255, 78, '#6c8ebf'], [1281, 92, '#c96f5a'], [1309, 70, '#e0b45c'], [1331, 86, '#7aa37a'], [1359, 74, '#9b7bb8'], [1385, 64, '#d98fa0']]
    .map(([x, h, c]) => `<rect x="${x}" y="${360 - h}" width="24" height="${h}" rx="2" fill="${c}"/>`).join('');
  return svg('room', `
<defs>
  <linearGradient id="rWall" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#271e34"/><stop offset="1" stop-color="#3d2b3b"/></linearGradient>
  <linearGradient id="rNight" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#121834"/><stop offset="1" stop-color="#2e3667"/></linearGradient>
  <radialGradient id="rLamp"><stop offset="0" stop-color="#ffc878" stop-opacity=".5"/><stop offset="1" stop-color="#ffc878" stop-opacity="0"/></radialGradient>
  <radialGradient id="rLantern"><stop offset="0" stop-color="#ff9a5c" stop-opacity=".55"/><stop offset="1" stop-color="#ff9a5c" stop-opacity="0"/></radialGradient>
  <radialGradient id="rMoon"><stop offset="0" stop-color="#f6e7c1" stop-opacity=".35"/><stop offset="1" stop-color="#f6e7c1" stop-opacity="0"/></radialGradient>
  <linearGradient id="rDesk" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#94613f"/><stop offset="1" stop-color="#6e4429"/></linearGradient>
  <clipPath id="rWin"><rect x="270" y="140" width="410" height="400"/></clipPath>
</defs>
<rect width="1600" height="900" fill="url(#rWall)"/>
<rect y="770" width="1600" height="130" fill="#241820"/>

<!-- Ventana con lluvia nocturna -->
<rect x="256" y="126" width="438" height="428" rx="8" fill="#5a3b2c"/>
<g clip-path="url(#rWin)">
  <rect x="270" y="140" width="410" height="400" fill="url(#rNight)"/>
  ${stars}
  <circle cx="600" cy="215" r="70" fill="url(#rMoon)"/>
  <circle cx="600" cy="215" r="26" fill="#f6e7c1"/>
  <path d="M270 470 L340 420 L400 450 L470 400 L560 455 L620 425 L680 450 L680 540 L270 540 Z" fill="#232a52"/>
  ${city}
  <g stroke="rgba(200,210,255,.5)" stroke-width="2" stroke-linecap="round">${rain}</g>
</g>
<rect x="470" y="140" width="10" height="400" fill="#5a3b2c"/>
<rect x="270" y="335" width="410" height="10" fill="#5a3b2c"/>
<rect x="240" y="548" width="470" height="16" rx="3" fill="#6c4835"/>
<!-- Planta en la ventana -->
<path d="M300 548 L306 516 L334 516 L340 548 Z" fill="#c9714f"/>
<g fill="#5f9a5c"><ellipse cx="310" cy="500" rx="9" ry="20" transform="rotate(-25 310 500)"/><ellipse cx="322" cy="494" rx="9" ry="24"/><ellipse cx="334" cy="502" rx="9" ry="19" transform="rotate(28 334 502)"/></g>

<!-- Farolillo de papel -->
<g class="r-lantern">
  <line x1="1080" y1="0" x2="1080" y2="122" stroke="#140e14" stroke-width="3"/>
  <circle cx="1080" cy="215" r="190" fill="url(#rLantern)"/>
  <rect x="1050" y="118" width="60" height="12" rx="3" fill="#2a1a18"/>
  <ellipse cx="1080" cy="210" rx="62" ry="86" fill="#e2603f"/>
  <ellipse cx="1064" cy="196" rx="20" ry="60" fill="#ff9d78" opacity=".35"/>
  ${ribs}
  <rect x="1052" y="290" width="56" height="12" rx="3" fill="#2a1a18"/>
  <line x1="1080" y1="302" x2="1080" y2="338" stroke="#c0392b" stroke-width="3"/>
  <rect x="1074" y="334" width="12" height="22" rx="3" fill="#c0392b"/>
</g>

<!-- Estantería -->
<rect x="1240" y="360" width="300" height="12" fill="#5a3b2c"/>
${books}
<path d="M1478 360 L1482 334 L1508 334 L1512 360 Z" fill="#d7c4a8"/>
<g fill="#6aa36a"><ellipse cx="1488" cy="322" rx="6" ry="14"/><ellipse cx="1500" cy="318" rx="6" ry="17"/></g>
<rect x="1240" y="500" width="300" height="12" fill="#5a3b2c"/>
<rect x="1262" y="452" width="40" height="48" rx="6" fill="#88b4c8" opacity=".85"/>
<rect x="1330" y="446" width="64" height="54" rx="3" fill="#f2e8d5"/><rect x="1338" y="454" width="48" height="38" fill="#e8a3b5"/>
<circle cx="1452" cy="480" r="20" fill="#e9c46a"/>

<!-- Luz cálida del flexo -->
<circle cx="420" cy="560" r="360" fill="url(#rLamp)"/>

<!-- Chica dibujando (silla, cuerpo y cabeza) -->
<rect x="975" y="460" width="28" height="200" rx="10" fill="#3a2828"/>
<path d="M902 468 C 948 468, 982 515, 984 575 L 990 648 L 878 648 C 868 602, 858 545, 872 502 C 880 482, 890 470, 902 468 Z" fill="#dfa944"/>
<path d="M872 470 L 892 470 L 884 492 Z" fill="#f6f1e6"/>
<rect x="866" y="438" width="22" height="36" rx="8" fill="#f0caae"/>
<g class="r-head">
  <ellipse cx="860" cy="404" rx="47" ry="52" fill="#f3d2b8"/>
  <path d="M815 398 Q 804 410 814 418 Z" fill="#f3d2b8"/>
  <path d="M818 380 C 818 336, 862 326, 896 343 C 928 360, 932 404, 922 450 L 904 456 C 900 432, 892 418, 880 410 L 872 388 C 858 394, 836 392, 818 380 Z" fill="#1d1a2c"/>
  <path d="M817 384 C 820 360, 844 348, 862 354 L 852 392 C 838 393, 826 391, 817 384 Z" fill="#1d1a2c"/>
  <ellipse cx="876" cy="414" rx="7" ry="10" fill="#efc4a6"/>
  <path class="r-eye" d="M828 404 q 7 5 14 0" stroke="#2a1e28" stroke-width="3" fill="none" stroke-linecap="round"/>
  <ellipse cx="842" cy="423" rx="8" ry="5" fill="#f2a0a0" opacity=".6"/>
  <path d="M824 436 q 5 3 10 0" stroke="#b5605e" stroke-width="2.5" fill="none" stroke-linecap="round"/>
  <g fill="#f7b6cc"><circle cx="884" cy="361" r="5"/><circle cx="892" cy="357" r="5"/><circle cx="896" cy="365" r="5"/><circle cx="890" cy="371" r="5"/><circle cx="882" cy="369" r="5"/><circle cx="889" cy="364" r="3" fill="#e2608a"/></g>
</g>

<!-- Escritorio -->
<rect x="120" y="640" width="1360" height="26" rx="4" fill="url(#rDesk)"/>
<rect x="140" y="666" width="1320" height="110" fill="#4a2f22"/>
<rect x="690" y="700" width="60" height="8" rx="4" fill="#8a5b3d"/><rect x="1120" y="700" width="60" height="8" rx="4" fill="#8a5b3d"/>

<!-- Flexo -->
<ellipse cx="360" cy="637" rx="42" ry="8" fill="#2b2330"/>
<path d="M360 634 L 392 528 L 452 500" stroke="#2b2330" stroke-width="7" fill="none" stroke-linecap="round" stroke-linejoin="round"/>
<path d="M436 486 L 486 474 L 510 528 L 446 540 Z" fill="#e7ddcb"/>
<ellipse cx="478" cy="534" rx="30" ry="9" fill="#fff1c9" opacity=".9"/>

<!-- Libros y té -->
<rect x="190" y="612" width="120" height="14" rx="2" fill="#7d6aa8"/><rect x="198" y="598" width="104" height="14" rx="2" fill="#e0a85c"/><rect x="186" y="626" width="130" height="14" rx="2" fill="#5f8fa8"/>
<ellipse cx="540" cy="640" rx="40" ry="6" fill="#d9d2c4"/>
<path d="M516 598 L 564 598 L 560 634 Q 540 642 520 634 Z" fill="#f2efe6"/>
<rect x="517" y="606" width="46" height="7" fill="#7fa3c7"/>
<path d="M564 606 q 16 4 2 20" stroke="#f2efe6" stroke-width="5" fill="none"/>
<g stroke="rgba(255,255,255,.4)" stroke-width="3" fill="none" stroke-linecap="round">
  <path class="r-steam" d="M530 590 q -10 -18 0 -36 q 10 -18 0 -36"/>
  <path class="r-steam" style="animation-delay:-1.3s" d="M546 590 q -10 -18 0 -36 q 10 -18 0 -36"/>
  <path class="r-steam" style="animation-delay:-2.4s" d="M538 588 q 10 -18 0 -36 q -10 -18 0 -36"/>
</g>

<!-- Cuaderno de dibujo -->
<polygon points="596,642 690,642 698,616 610,614" fill="#f7f0e3" stroke="#d9ccb6"/>
<polygon points="690,642 790,642 778,614 698,616" fill="#fbf5ea" stroke="#d9ccb6"/>
<g fill="none" stroke-linecap="round">
  <path class="r-sketch" d="M712 634 q 8 -14 20 -6 q 12 8 22 -6" stroke="#7b90c0" stroke-width="2.5"/>
  <path class="r-sketch" style="animation-delay:-3s" d="M738 624 m -7 0 a 7 5 0 1 0 14 0 a 7 5 0 1 0 -14 0" stroke="#e58a9b" stroke-width="2.5"/>
  <path d="M620 634 l 60 0 M624 628 l 48 0 M628 622 l 40 0" stroke="#c9bda8" stroke-width="2"/>
</g>

<!-- Brazo que dibuja -->
<path d="M900 498 L 832 586" stroke="#d29a37" stroke-width="34" stroke-linecap="round"/>
<g class="r-arm">
  <path d="M832 586 L 740 612" stroke="#dfa944" stroke-width="28" stroke-linecap="round"/>
  <circle cx="732" cy="612" r="13" fill="#f0caae"/>
  <path d="M722 628 L 744 594" stroke="#f0c43c" stroke-width="6" stroke-linecap="round"/>
  <path d="M722 628 L 719 634" stroke="#3a2a2a" stroke-width="4" stroke-linecap="round"/>
</g>`);
}

// ---------- Sakura ----------
function sakura() {
  const r = rng(23);
  const blossom = (cx, cy, n, spread) => Array.from({ length: n }, () => {
    const c = ['#f7b8cc', '#f39bb7', '#fbd3df', '#f5a8c2'][Math.floor(r() * 4)];
    return `<circle cx="${f1(cx + (r() - 0.5) * spread * 2)}" cy="${f1(cy + (r() - 0.5) * spread)}" r="${f1(18 + r() * 26)}" fill="${c}" opacity="${f1(0.75 + r() * 0.25)}"/>`;
  }).join('');
  const petals = Array.from({ length: 42 }, () => {
    const x = f1(r() * 1600), drift = f1(-120 + r() * 260), dur = f1(9 + r() * 10), size = f1(4 + r() * 4);
    return `<ellipse class="s-petal" rx="${size}" ry="${f1(size * 0.6)}" fill="${r() < 0.5 ? '#f6a9c0' : '#fbd0dd'}" style="--x:${x}px;--drift:${drift}px;animation-duration:${dur}s;animation-delay:${f1(-r() * dur)}s"/>`;
  }).join('');
  const ripples = Array.from({ length: 10 }, (_, i) => `<rect class="s-ripple" x="${f1(300 + r() * 1000)}" y="${680 + i * 20}" width="${f1(60 + r() * 140)}" height="2" rx="1" style="animation-delay:${f1(-r() * 6)}s"/>`).join('');
  // Tejado curvo con aleros levantados.
  const roof = (y, w) => `<path d="M${1210 - w / 2 - 12} ${y - 2} Q${1210 - w / 2 + 10} ${y + 4} ${1210 - w / 2 + 22} ${y - 12} L${1210 + w / 2 - 22} ${y - 12} Q${1210 + w / 2 - 10} ${y + 4} ${1210 + w / 2 + 12} ${y - 2} L${1210 + w / 2 - 8} ${y - 22} L${1210 - w / 2 + 8} ${y - 22} Z"/>`;
  const pagoda = [0, 1, 2, 3, 4].map((i) => {
    const y = 600 - i * 46, w = 150 - i * 20;
    return `<rect x="${1210 - (w - 50) / 2}" y="${y}" width="${w - 50}" height="38"/>${roof(y, w)}`;
  }).join('');
  const mountain = `<path d="M200 640 L560 360 Q600 330 640 330 Q680 330 720 360 L1080 640 Z" fill="#8f9cc8"/>
  <path d="M560 360 Q600 330 640 330 Q680 330 720 360 L692 386 L666 372 L640 394 L614 372 L588 388 Z" fill="#f4f4fb"/>`;
  return svg('sakura', `
<defs>
  <linearGradient id="sSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9bb5e6"/><stop offset="1" stop-color="#f8d8e3"/></linearGradient>
  <linearGradient id="sLake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#d2bfe0"/><stop offset="1" stop-color="#8f9fcf"/></linearGradient>
  <radialGradient id="sSun"><stop offset="0" stop-color="#fff6e8" stop-opacity=".9"/><stop offset="1" stop-color="#fff6e8" stop-opacity="0"/></radialGradient>
</defs>
<rect width="1600" height="660" fill="url(#sSky)"/>
<circle cx="1000" cy="250" r="160" fill="url(#sSun)"/>
${mountain}
<path d="M0 640 Q300 560 600 620 T1200 600 T1600 610 L1600 660 L0 660 Z" fill="#b2a5d0"/>
<g fill="#6a4f6d">${pagoda}<rect x="1207" y="350" width="6" height="40"/></g>
<rect y="640" width="1600" height="260" fill="url(#sLake)"/>
<g opacity=".25" transform="translate(0 1280) scale(1 -1)">${mountain}</g>
<g fill="#fff" opacity=".6">${ripples}</g>
<path d="M120 900 C 150 760, 170 640, 230 520 C 270 440, 330 360, 420 300 L 430 316 C 350 380, 300 450, 268 530 C 236 620, 220 760, 230 900 Z" fill="#4e3238"/>
<path d="M300 420 C 360 330, 470 230, 640 170 L 646 184 C 490 250, 380 340, 316 432 Z" fill="#4e3238"/>
<path d="M250 500 C 200 420, 140 360, 40 330 L 40 344 C 130 374, 186 430, 236 508 Z" fill="#4e3238"/>
<g class="s-tree">${blossom(560, 170, 22, 140)}${blossom(400, 280, 16, 110)}${blossom(130, 330, 14, 110)}${blossom(1520, 60, 16, 120)}</g>
<g>${petals}</g>`);
}

// ---------- Bosque de bambú ----------
function bamboo() {
  const r = rng(31);
  const stalk = (x, w, color, node, sway, delay) => {
    let nodes = '';
    for (let y = 60 + r() * 60; y < 900; y += 100 + r() * 30) nodes += `<rect x="${f1(x - 2)}" y="${f1(y)}" width="${f1(w + 4)}" height="5" rx="2" fill="${node}"/>`;
    const leaves = Array.from({ length: 3 }, () => {
      const ly = f1(80 + r() * 300), dir = r() < 0.5 ? -1 : 1;
      return `<ellipse cx="${f1(x + w / 2 + dir * 34)}" cy="${ly}" rx="38" ry="7" fill="${color}" transform="rotate(${dir * (18 + r() * 20)} ${f1(x + w / 2)} ${ly})"/>`;
    }).join('');
    return `<g class="b-sway" style="transform-origin:${f1(x + w / 2)}px 900px;animation-duration:${sway}s;animation-delay:${delay}s"><rect x="${f1(x)}" y="-20" width="${f1(w)}" height="940" rx="${f1(w / 2)}" fill="${color}"/>${nodes}${leaves}</g>`;
  };
  const layer = (n, xs, w, color, node, op) => `<g opacity="${op}">${Array.from({ length: n }, (_, i) => stalk(xs(i), w, color, node, f1(6 + r() * 4), f1(-r() * 8))).join('')}</g>`;
  const motes = Array.from({ length: 30 }, () => `<circle class="b-mote" cx="${f1(200 + r() * 1200)}" cy="${f1(300 + r() * 560)}" r="${f1(1.5 + r() * 2.5)}" style="animation-delay:${f1(-r() * 12)}s;animation-duration:${f1(8 + r() * 8)}s"/>`).join('');
  return svg('bamboo', `
<defs>
  <linearGradient id="bBg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#e2f0d6"/><stop offset=".55" stop-color="#7fa877"/><stop offset="1" stop-color="#2a4a31"/></linearGradient>
  <linearGradient id="bRay" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#fffbe0" stop-opacity=".5"/><stop offset="1" stop-color="#fffbe0" stop-opacity="0"/></linearGradient>
  <linearGradient id="bFog" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#eef6e8" stop-opacity="0"/><stop offset="1" stop-color="#eef6e8" stop-opacity=".45"/></linearGradient>
</defs>
<rect width="1600" height="900" fill="url(#bBg)"/>
${layer(16, (i) => 40 + i * 98 + r() * 40, 16, '#a9c79f', '#93b58a', 0.7)}
<g class="b-rays"><polygon points="640,0 760,0 980,900 700,900" fill="url(#bRay)"/><polygon points="880,0 940,0 1160,900 1010,900" fill="url(#bRay)" style="animation-delay:-4s"/><polygon points="420,0 470,0 560,900 420,900" fill="url(#bRay)" style="animation-delay:-7s"/></g>
${layer(10, (i) => 20 + i * 165 + r() * 50, 26, '#5e8e55', '#4c7a45', 0.95)}
<rect y="520" width="1600" height="380" fill="url(#bFog)"/>
<g fill="#fff8cc" opacity=".8">${motes}</g>
${layer(3, (i) => [40, 170, 290][i], 44, '#2e5a33', '#244a29', 1)}
${layer(3, (i) => [1270, 1390, 1510][i], 44, '#2e5a33', '#244a29', 1)}
<path d="M0 860 Q400 830 800 850 T1600 840 L1600 900 L0 900 Z" fill="#203a25"/>`);
}

// ---------- Cielo estrellado con aurora ----------
function stars() {
  const r = rng(47);
  const starField = Array.from({ length: 150 }, () => {
    const tw = r() < 0.4;
    return `<circle ${tw ? 'class="t-star" ' : ''}cx="${f1(r() * 1600)}" cy="${f1(r() * 600)}" r="${f1(0.6 + r() * 1.4)}" fill="#fff" opacity="${f1(0.4 + r() * 0.6)}" ${tw ? `style="animation-delay:${f1(-r() * 5)}s;animation-duration:${f1(2.5 + r() * 3)}s"` : ''}/>`;
  }).join('');
  const band = (id, d, dur, delay) => `<path class="t-aurora" d="${d}" fill="url(#${id})" style="animation-duration:${dur}s;animation-delay:${delay}s"/>`;
  const aurora = `
    ${band('tA1', 'M-100 340 C 200 250, 420 380, 700 300 C 980 220, 1200 340, 1700 260 L1700 140 C 1300 220, 1000 110, 700 190 C 420 260, 180 160, -100 230 Z', 22, 0)}
    ${band('tA2', 'M-100 400 C 300 330, 600 430, 900 360 C 1150 300, 1400 390, 1700 330 L1700 230 C 1400 300, 1100 200, 860 270 C 580 350, 260 250, -100 310 Z', 28, -9)}
    ${band('tA3', 'M-100 290 C 200 250, 500 230, 800 330 C 1050 400, 1300 210, 1700 240 L1700 160 C 1450 200, 1250 130, 1050 180 C 760 250, 480 150, 200 200 C 80 215, 0 205, -100 215 Z', 34, -15)}`;
  const pines = Array.from({ length: 26 }, (_, i) => {
    const x = i * 64 + r() * 30, h = 50 + r() * 60, b = 712;
    return `<path d="M${f1(x)} ${b} L${f1(x + 16)} ${f1(b - h)} L${f1(x + 32)} ${b} Z"/>`;
  }).join('');
  return svg('stars', `
<defs>
  <linearGradient id="tSky" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#03060f"/><stop offset="1" stop-color="#0f1d42"/></linearGradient>
  <linearGradient id="tA1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#3cf5b0" stop-opacity="0"/><stop offset=".55" stop-color="#3cf5b0" stop-opacity=".38"/><stop offset="1" stop-color="#3cf5b0" stop-opacity="0"/></linearGradient>
  <linearGradient id="tA2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#6ec3ff" stop-opacity="0"/><stop offset=".6" stop-color="#6ec3ff" stop-opacity=".3"/><stop offset="1" stop-color="#6ec3ff" stop-opacity="0"/></linearGradient>
  <linearGradient id="tA3" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b07cff" stop-opacity="0"/><stop offset=".6" stop-color="#b07cff" stop-opacity=".28"/><stop offset="1" stop-color="#b07cff" stop-opacity="0"/></linearGradient>
  <linearGradient id="tLake" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#0c1736"/><stop offset="1" stop-color="#03060f"/></linearGradient>
  <linearGradient id="tShoot" x1="0" y1="0" x2="1" y2="0"><stop offset="0" stop-color="#fff" stop-opacity="0"/><stop offset="1" stop-color="#fff"/></linearGradient>
</defs>
<rect width="1600" height="720" fill="url(#tSky)"/>
${starField}
<g class="t-auroras">${aurora}</g>
<line class="t-shoot" x1="0" y1="0" x2="140" y2="0" stroke="url(#tShoot)" stroke-width="2.5" stroke-linecap="round"/>
<path d="M0 640 L180 520 L320 600 L520 470 L700 590 L860 500 L1040 610 L1220 480 L1420 590 L1600 520 L1600 720 L0 720 Z" fill="#0b1230"/>
<path d="M0 690 L220 610 L420 670 L640 600 L880 680 L1100 620 L1340 680 L1600 630 L1600 720 L0 720 Z" fill="#070b1d"/>
<g fill="#050815">${pines}</g>
<rect y="712" width="1600" height="188" fill="url(#tLake)"/>
<g opacity=".2" transform="translate(0 1190) scale(1 -1)">${aurora}</g>
<g fill="#fff" opacity=".35"><rect x="520" y="760" width="200" height="2"/><rect x="900" y="790" width="140" height="2"/><rect x="700" y="830" width="260" height="2"/></g>`);
}

const BUILDERS = { waves, room, sakura, bamboo, stars };
const cache = new Map();
export function sceneSVG(name) {
  if (!BUILDERS[name]) return '';
  if (!cache.has(name)) cache.set(name, BUILDERS[name]());
  return cache.get(name);
}
