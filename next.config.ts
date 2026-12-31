import type { NextConfig } from 'next';

// The Content-Security-Policy is set in proxy.ts, because it changes on every visit.
const securityHeaders = [
  { key: 'Strict-Transport-Security', value: 'max-age=63072000; includeSubDomains' },
  { key: 'X-Content-Type-Options', value: 'nosniff' },
  { key: 'X-Frame-Options', value: 'DENY' },
  { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
  { key: 'Cross-Origin-Opener-Policy', value: 'same-origin' },
  { key: 'Cross-Origin-Resource-Policy', value: 'same-origin' },
  { key: 'X-Permitted-Cross-Domain-Policies', value: 'none' },
  {
    // Tilt steering, controllers and full screen stay allowed. Everything else the game never uses is off.
    key: 'Permissions-Policy',
    value: [
      'accelerometer=(self)',
      'gyroscope=(self)',
      'gamepad=(self)',
      'fullscreen=(self)',
      'autoplay=(self)',
      'camera=()',
      'microphone=()',
      'geolocation=()',
      'payment=()',
      'usb=()',
      'serial=()',
      'hid=()',
      'midi=()',
      'display-capture=()',
    ].join(', '),
  },
];

// Names this version for the offline copy. Set once, because the build reads this file in several processes.
const build = (process.env.NEXT_PUBLIC_BUILD ||= Date.now().toString(36));

const nextConfig: NextConfig = {
  poweredByHeader: false,
  env: { NEXT_PUBLIC_BUILD: build },
  images: { unoptimized: true }, // no image resizing, so its public endpoint stays off
  reactStrictMode: true,
  async headers() {
    return [
      { source: '/:path*', headers: securityHeaders },
      {
        // Big files that rarely change: a day in the browser, then checked again in the background.
        source: '/:dir(js/cars|tex|fonts)/:file*',
        headers: [{ key: 'Cache-Control', value: 'public, max-age=86400, stale-while-revalidate=604800' }],
      },
    ];
  },
};

export default nextConfig;
