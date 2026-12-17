// Exporta el catálogo de la web (modos, pistas, grabaciones, frases y escenas)
// a los assets de la app Android, para que ambas compartan los mismos datos.
// Uso (desde la raíz del repo):  node android/tools/export-catalog.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

const here = dirname(fileURLToPath(import.meta.url));
const root = join(here, '..', '..');
const pub = (f) => pathToFileURL(join(root, 'public', f)).href;

const { MODES, GENRES, INTENSITY, ARRANGEMENTS } = await import(pub('engine.js'));
const { TRACKS } = await import(pub('tracks.js'));
const { QUOTES } = await import(pub('quotes.js'));
const { SCENES, AUTO_SCENE, sceneSVG } = await import(pub('scenes.js'));

const assets = join(here, '..', 'app', 'src', 'main', 'assets');
mkdirSync(join(assets, 'scenes'), { recursive: true });

const catalog = {
  modes: MODES,
  modeOrder: Object.keys(MODES),
  genres: GENRES,
  intensity: INTENSITY,
  arrangements: ARRANGEMENTS,
  fileTone: { focus: 20000, relax: 14000, meditate: 10000, sleep: 6500 },
  tracks: TRACKS.map((t) => ({ type: 'synth', ...t })),
  quotes: QUOTES,
  scenes: SCENES,
  autoScene: AUTO_SCENE,
};
writeFileSync(join(assets, 'catalog.json'), JSON.stringify(catalog));

for (const name of Object.keys(SCENES)) {
  const svg = sceneSVG(name);
  if (svg) writeFileSync(join(assets, 'scenes', `${name}.svg`), svg);
}
console.log(`${TRACKS.length} pistas, ${QUOTES.length} frases, ${Object.keys(SCENES).length - 2} escenas exportadas`);
