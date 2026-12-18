# Waves

Música generativa para **concentrarte, relajarte, meditar y dormir**, hecha para uso personal.

> Antes se llamaba Ondas. Por dentro conserva ese nombre en las claves de los ajustes guardados y
> en el paquete `app.ondas` de Android, para no perder los ajustes, las estadísticas ni la app
> instalada. El repositorio y el Worker de Cloudflare ya se llaman `waves`.

Todo el sonido se sintetiza en tu navegador con la Web Audio API: no hay archivos de audio,
cada sesión es distinta y no se acaba nunca.

## Cómo funciona

- **Modos**: cada uno tiene su tempo, armonía, brillo y una **modulación de amplitud (AM)**
  a una frecuencia distinta:

  | Modo          | Modulación | Tempo  |
  |---------------|-----------:|-------:|
  | Concentración |      14 Hz | 92 bpm |
  | Relajación    |      10 Hz | 66 bpm |
  | Meditación    |       6 Hz | 54 bpm |
  | Sueño         |       3 Hz | 46 bpm |

- **Biblioteca de 36 pistas originales** con nombre y portada propias (generadas por código).
  Cada pista es una receta para el generador: sonido (Ambiente, Piano, Electrónica, Lluvia,
  Ruido marrón), progresión de acordes, tonalidad, tempo, brillo y semilla.
- **Pistas que evolucionan**: cada pista tiene estructura (intro, entrada, núcleo,
  variación, respiro…) con una "energía" por sección. Con poca energía suenan pocas cosas;
  con más entran bajo, arpegios, percusión o más lluvia, el filtro se abre y cambia la
  armonía. La melodía es un motivo que se repite y muta poco a poco. En Sueño la energía
  va bajando hasta quedar un fondo muy suave.
- **Grabaciones reales (99)**: además de la clásica, 32 pistas de ambiente (Stellardrone,
  Scott Buckley, Kevin MacLeod…), lo-fi (Purrple Cat), piano y grabaciones de lluvia que
  suenan en bucle, todas con licencia libre. El filtro «Grabaciones» muestra solo estas.
- **Clásica libre**: 67 grabaciones de dominio público o con licencia libre (CC0, CC BY,
  CC BY-SA) de Wikimedia Commons, repartidas por modo: Variaciones Goldberg (Kimiko
  Ishizaka, CC0), nocturnos y preludios de Chopin, Satie, Debussy, Vivaldi, Mozart, Bach,
  Brahms, Dvořák… Pasan por la misma modulación de amplitud. Cada pista muestra su
  licencia y enlaza a su página en Commons (ahí están intérprete y atribución completos).
- **Sonando ahora** con portada, pista anterior/siguiente, favoritas y filtros por sonido.
  Opcionalmente cambia de pista cada 10 minutos.
- **Escenas de fondo animadas y detalladas** (dibujadas con SVG, sin imágenes externas):
  Habitación japonesa (una chica con auriculares dibuja junto a la ventana mientras llueve,
  con un gato dormido, farolillo, guirnalda de luces y té humeante), Olas al atardecer (faro,
  nubes iluminadas y reflejos del sol), Sakura (cerezo, pagoda, torii en el lago y linterna de
  piedra), Bosque de bambú (sendero de piedras, helechos y rayos de luz) y Cielo estrellado
  (Vía Láctea, aurora y una cabaña junto al lago).
  «Automático» elige una según el modo. El botón «Escena» (o la tecla `E`) la muestra a
  pantalla completa, con o sin frases.
- **Modo Frases**: pantalla inmersiva con 135 citas célebres que rotan cada 40 s (de Séneca,
  Marco Aurelio, Lao Tse, Cervantes, Machado, Shakespeare, Thoreau…), adaptadas al modo.
  Solo citas reales de autores conocidos o de textos clásicos, sin frases inventadas. Mantiene la pantalla encendida y admite
  pantalla completa.
- **Intensidad de modulación**: baja, media o alta (profundidad de la AM).
- **Temporizador**: sin límite, Pomodoro 25/5 (el descanso cambia a música de relajación),
  30, 60 o 90 minutos con fundido al final y campana.
- **Estadísticas**: minutos de hoy, de la semana, racha de días y total por modo
  (se guardan solo en tu navegador).
- **App instalable (PWA)**: funciona sin conexión y se puede añadir a la pantalla de inicio.
- **Atajos**: `Espacio` reproduce/pausa, `N` siguiente pista, `1`–`4` cambian de modo,
  `F` abre o cierra el modo Frases (`←` `→` cambian de frase, `Esc` sale).

> Nota: la modulación de amplitud es una técnica de diseño sonoro. No es un tratamiento
> médico ni hay garantía de efectos concretos.

## Estructura

```
public/           Sitio estático (lo que se publica)
  index.html      Interfaz
  styles.css      Estilos
  app.js          Lógica de la interfaz, temporizador, estadísticas, visualizador
  engine.js       Motor de audio generativo
  tracks.js       Biblioteca de pistas y portadas generativas
  music.js        Catálogo de música libre (Wikimedia Commons)
  quotes.js       Frases del modo Frases
  viz.js          Visualizador circular
  scenes.js       Escenas de fondo animadas
  sw.js           Service worker (modo sin conexión)
src/
  worker.js       Worker de Cloudflare: contraseña de acceso y archivos estáticos
wrangler.toml     Configuración del Worker
android/          App nativa para Android, Waves (Kotlin + Jetpack Compose)
```

## Privacidad: contraseña

El sitio pide usuario y contraseña con el secreto `APP_PASSWORD` del Worker. El usuario puede ser cualquiera; solo se comprueba la contraseña. Si el secreto falta, el sitio publicado no se abre (responde «Falta configurar la contraseña»); solo en local (`wrangler dev`) funciona sin él.

Para crearla, cambiarla o quitarla: panel de Cloudflare → Workers & Pages → ondas →
Settings → **Variables and Secrets** (no en *Build → Variables*, que solo existen durante
la compilación). El cambio se aplica al momento.

## Desarrollo local

```bash
npm install
npm run dev
```

Para probar la contraseña en local, crea un archivo `.dev.vars` con `APP_PASSWORD=loquesea`.

## Despliegue

El repositorio está conectado a Cloudflare (Workers Builds): cada `push` a `main` se
publica solo con `npx wrangler deploy`. Toda la configuración está en `wrangler.toml`.

## App para Android

En `android/` está la app nativa, **Waves**, hecha con **Kotlin y Jetpack Compose**. Comparte
con la web el catálogo (modos, 135 pistas, 135 frases) y las escenas.

- **Instalar**: en GitHub → *Releases*, descarga el último `Waves-android-v1.0.N.apk` desde
  el móvil y ábrelo (la primera vez Android pide permitir instalar apps de esa fuente).
  Cada versión nueva se instala encima de la anterior sin perder ajustes ni estadísticas
  (por dentro conserva el identificador `app.ondas`, así actualiza la versión ya instalada).
- **Actualizaciones automáticas**: al abrir la app comprueba si hay versión nueva en
  *Releases*; si la hay, aparece un aviso arriba con *Actualizar* → *Instalar*. También en
  Ajustes → *Buscar actualizaciones*. Necesita el secreto `UPDATE_TOKEN` (ver abajo).
- **Sonido**: el motor generativo está portado a Kotlin y sintetiza el audio muestra a muestra
  (pads, piano, campanas, bajo, percusión, lluvia, ruido marrón, reverberación y
  compresor). Las pistas generadas y las grabaciones de Wikimedia Commons pasan por el
  mismo reproductor (Media3/ExoPlayer) y por la misma **modulación de amplitud** en tiempo
  real, que sigue al modo y a la intensidad.
- **En segundo plano**: la música sigue con la pantalla apagada, con controles en la
  notificación, la pantalla de bloqueo y los auriculares; se pausa al desconectarlos.
- **Todo lo de la web**: modos, biblioteca con portadas y filtros, favoritas, estructura de
  la pista, temporizador y Pomodoro con campana y aviso, cambio de pista cada 10 minutos,
  escenas animadas (las mismas, dibujadas con Canvas; el fondo se cambia en Ajustes o con el
  botón de paisaje en la vista a pantalla completa), frases y estadísticas.

### Actualizaciones automáticas: configuración (una sola vez)

El repositorio es privado, así que la app necesita un token de **solo lectura** para ver las
versiones publicadas:

1. GitHub → *Settings* → *Developer settings* → *Personal access tokens* → *Fine-grained tokens*
   → *Generate new token*.
2. *Repository access*: **Only select repositories** → `ondas`. *Permissions* → *Repository
   permissions* → **Contents: Read-only**. Elige la caducidad (por ejemplo, un año).
3. En este repositorio: *Settings* → *Secrets and variables* → *Actions* → *New repository
   secret*, con nombre `UPDATE_TOKEN` y el token como valor.
4. *Actions* → *App Android* → *Run workflow* (o cualquier push que toque `android/`).

Sin el secreto el APK se publica igual, pero la app dirá que las actualizaciones no están
configuradas. Avisos: el token va dentro del APK (quien tuviera el APK podría leer el código
del repositorio, solo leer), así que no lo compartas; y cuando caduque, crea otro, actualiza
el secreto e instala a mano la siguiente versión una vez.

Estructura:

```
android/
  tools/export-catalog.mjs   Copia el catálogo y las escenas de public/ a los assets
  app/src/main/java/app/ondas/
    audio/      Sintetizador (Synth, Dsp), fuente WAV para ExoPlayer, AM, campana
    playback/   Conductor (lista, temporizador, estadísticas) y servicio multimedia
    update/     Búsqueda, descarga e instalación de versiones nuevas
    ui/         Pantallas en Compose, escenas SVG animadas, portadas, visualizador
```

Compilar en local (JDK 17 y Android SDK):

```bash
cd android && ./gradlew assembleDebug
```

El flujo `.github/workflows/android.yml` vuelve a exportar el catálogo, pasa las pruebas
del sintetizador y publica el APK firmado en *Releases* cada vez que cambian `android/` o
el catálogo de `public/`. En paralelo pasa pruebas de interfaz con Robolectric (cambiar el
fondo, textos con letra grande) y guarda capturas como artefacto. La clave de firma
(`android/app/ondas.keystore`) está en el repo a propósito: es una app de uso personal y así
todas las versiones se pueden actualizar.

## Música libre: créditos

Las grabaciones se reproducen directamente desde `upload.wikimedia.org`. Entre ellas, la
clásica original tiene: 26 en dominio público, 23 CC0, 4 CC BY 3.0 (Gymnopédies de Kevin MacLeod; *La catedral
sumergida* de Ivan Ilic), 1 CC BY 1.0 (Robert Köbler, órgano), 3 CC BY-SA 3.0 (Michel
Rondeau; La Pianista; Virtual Philharmonic Orchestra) y 2 CC BY-SA 4.0 (Patrizia Prati).
Las ampliaciones posteriores (8 de clásica, CC0/dominio público, y 32 de ambiente, lo-fi,
piano y lluvia, con CC BY 3.0/4.0, CC BY-SA 3.0/4.0, CC0, dominio público y Licencia Arte
Libre) muestran su licencia y autor en la app. La lista completa, con autor e enlace a cada
archivo, está en `public/music.js`.
