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

- **Sonidos**: Ambiente, Piano, Electrónica, Lluvia y Ruido marrón.
- **Intensidad de modulación**: baja, media o alta (profundidad de la AM).
- **Temporizador**: sin límite, Pomodoro 25/5 (el descanso cambia a música de relajación),
  30, 60 o 90 minutos con fundido al final y campana.
- **Estadísticas**: minutos de hoy, de la semana, racha de días y total por modo
  (se guardan solo en tu navegador).
- **App instalable (PWA)**: funciona sin conexión y se puede añadir a la pantalla de inicio.
- **Atajos**: `Espacio` reproduce/pausa, `1`–`4` cambian de modo.

> Nota: la modulación de amplitud es una técnica de diseño sonoro. No es un tratamiento
> médico ni hay garantía de efectos concretos.

## Estructura

```
public/           Sitio estático (lo que se publica)
  index.html      Interfaz
  styles.css      Estilos
  app.js          Lógica de la interfaz, temporizador, estadísticas, visualizador
  engine.js       Motor de audio generativo
  sw.js           Service worker (modo sin conexión)
functions/
  _middleware.js  Contraseña de acceso (Cloudflare Pages Functions)
```

## Privacidad: contraseña

El sitio pide usuario y contraseña si existe el secreto `APP_PASSWORD` en el proyecto de
Cloudflare Pages. El usuario puede ser cualquiera; solo se comprueba la contraseña.

Cambiarla:

```bash
npx wrangler pages secret put APP_PASSWORD --project-name ondas
npm run deploy
```

Para quitarla, borra el secreto en el panel de Cloudflare (Workers y Pages → ondas →
Configuración → Variables y secretos) y vuelve a desplegar.

## Desarrollo local

```bash
npm install
npm run dev
```

Para probar la contraseña en local, crea un archivo `.dev.vars` con `APP_PASSWORD=loquesea`.

## Despliegue

```bash
npx wrangler login   # una vez
npm run deploy
```

También hay un workflow de GitHub Actions (`.github/workflows/deploy.yml`) que despliega
en cada push a `main` si añades los secretos `CLOUDFLARE_API_TOKEN` y
`CLOUDFLARE_ACCOUNT_ID` en el repositorio (Settings → Secrets and variables → Actions).
Sin esos secretos, el workflow se salta el despliegue.
