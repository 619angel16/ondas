# Ondas

Música generativa para **concentrarte, relajarte, meditar y dormir**, hecha para uso personal.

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
- **Escenas de fondo animadas** (dibujadas con SVG, sin imágenes externas): Habitación
  japonesa (una chica dibuja junto a la ventana mientras llueve, con farolillo y té
  humeante), Olas al atardecer, Sakura, Bosque de bambú y Cielo estrellado con aurora.
  «Automático» elige una según el modo. El botón «Escena» (o la tecla `E`) la muestra a
  pantalla completa, con o sin frases.
- **Modo Frases**: pantalla inmersiva con más de 80 frases que rotan cada 40 s (autores clásicos y
  pausas de respiración), adaptadas al modo. Mantiene la pantalla encendida y admite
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
```

## Privacidad: contraseña

El sitio pide usuario y contraseña si el Worker tiene el secreto `APP_PASSWORD`. El usuario puede ser cualquiera; solo se comprueba la contraseña.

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

## Música libre: créditos

Las grabaciones se reproducen directamente desde `upload.wikimedia.org`. Entre ellas, la
clásica original tiene: 26 en dominio público, 23 CC0, 4 CC BY 3.0 (Gymnopédies de Kevin MacLeod; *La catedral
sumergida* de Ivan Ilic), 1 CC BY 1.0 (Robert Köbler, órgano), 3 CC BY-SA 3.0 (Michel
Rondeau; La Pianista; Virtual Philharmonic Orchestra) y 2 CC BY-SA 4.0 (Patrizia Prati).
Las ampliaciones posteriores (8 de clásica, CC0/dominio público, y 32 de ambiente, lo-fi,
piano y lluvia, con CC BY 3.0/4.0, CC BY-SA 3.0/4.0, CC0, dominio público y Licencia Arte
Libre) muestran su licencia y autor en la app. La lista completa, con autor e enlace a cada
archivo, está en `public/music.js`.
