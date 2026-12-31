import { NextResponse, type NextRequest } from 'next/server';

// Only this site's own files may run. Inline scripts need the nonce, which is new for every visit.
function contentSecurityPolicy(nonce: string) {
  const dev = process.env.NODE_ENV === 'development';
  return [
    "default-src 'none'",
    `script-src 'self' 'nonce-${nonce}' 'strict-dynamic'${dev ? " 'unsafe-eval'" : ''}`,
    "script-src-attr 'none'",
    dev ? "style-src 'self' 'unsafe-inline'" : `style-src 'self' 'nonce-${nonce}'`,
    // The game sets positions and bar widths with style attributes. This allows those, not <style> blocks.
    "style-src-attr 'unsafe-inline'",
    "img-src 'self' data: blob:",
    "font-src 'self'",
    "connect-src 'self'",
    "manifest-src 'self'",
    "worker-src 'self'", // sw.js, the offline copy of the game
    "base-uri 'none'",
    "form-action 'none'",
    "frame-ancestors 'none'",
    ...(process.env.VERCEL ? ['upgrade-insecure-requests'] : []),
  ].join('; ');
}

export function proxy(request: NextRequest) {
  const nonce = Buffer.from(crypto.randomUUID()).toString('base64');
  const policy = contentSecurityPolicy(nonce);

  const headers = new Headers(request.headers);
  headers.set('Content-Security-Policy', policy); // Next.js reads the nonce from here

  const response = NextResponse.next({ request: { headers } });
  response.headers.set('Content-Security-Policy', policy);
  return response;
}

export const config = {
  matcher: ['/((?!_next/static|js/|tex/|fonts/|icons/|icon.svg|manifest.webmanifest|sw.js).*)'],
};
