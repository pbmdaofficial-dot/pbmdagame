import type { Metadata, Viewport } from 'next';
import './globals.css';

const title = 'Karachi: City of Lights';
const description =
  'A 3D open-world driving and flying game set in Karachi and Islamabad, played in the browser. Drive, fly, take fares and play story missions around Rashid Minhas Road and Gulshan-e-Iqbal.';
const host = process.env.VERCEL_PROJECT_PRODUCTION_URL;

export const metadata: Metadata = {
  metadataBase: new URL(host ? `https://${host}` : 'http://localhost:3000'),
  title,
  description,
  alternates: { canonical: '/' },
  openGraph: { title, description, type: 'website', url: '/' },
  icons: { icon: '/icon.svg', apple: '/icons/apple-180.png' },
  appleWebApp: { capable: true, title: 'Karachi', statusBarStyle: 'black-translucent' },
  referrer: 'strict-origin-when-cross-origin',
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  viewportFit: 'cover',
  themeColor: '#0e141d',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-build={process.env.NEXT_PUBLIC_BUILD}>
      <body className="intro">{children}</body>
    </html>
  );
}
