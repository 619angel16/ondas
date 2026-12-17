// Worker de Ondas: protege la app con contraseña (HTTP Basic Auth) y sirve
// los archivos estáticos de /public. La contraseña es el secreto APP_PASSWORD
// del Worker; si no existe, el sitio queda abierto.

const SECURITY_HEADERS = {
  'X-Robots-Tag': 'noindex, nofollow',
  'X-Content-Type-Options': 'nosniff',
  'Referrer-Policy': 'no-referrer',
  'Permissions-Policy': 'camera=(), microphone=(), geolocation=()',
};

function safeEqual(a, b) {
  const enc = new TextEncoder();
  const x = enc.encode(a);
  const y = enc.encode(b);
  let diff = x.length ^ y.length;
  for (let i = 0; i < Math.max(x.length, y.length); i++) diff |= (x[i] || 0) ^ (y[i] || 0);
  return diff === 0;
}

function isAuthorized(request, password) {
  const header = request.headers.get('Authorization') || '';
  if (!header.startsWith('Basic ')) return false;
  try {
    const bytes = Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0));
    const decoded = new TextDecoder().decode(bytes);
    return safeEqual(decoded.slice(decoded.indexOf(':') + 1), password);
  } catch (_) {
    return false;
  }
}

export default {
  async fetch(request, env) {
    // /sw.js queda libre para que el navegador siempre pueda actualizar el service
    // worker (no contiene datos privados).
    const { pathname } = new URL(request.url);
    if (env.APP_PASSWORD && pathname !== '/sw.js' && !isAuthorized(request, env.APP_PASSWORD)) {
      return new Response('Acceso restringido', {
        status: 401,
        headers: {
          ...SECURITY_HEADERS,
          'WWW-Authenticate': 'Basic realm="Ondas", charset="UTF-8"',
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'no-store',
        },
      });
    }

    const assetResponse = await env.ASSETS.fetch(request);
    const response = new Response(assetResponse.body, assetResponse);
    for (const [k, v] of Object.entries(SECURITY_HEADERS)) response.headers.set(k, v);
    if (pathname === '/sw.js') response.headers.set('Cache-Control', 'no-cache');
    return response;
  },
};
