import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { StudioTheme } from '@/studio/StudioTheme';

const sans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
});

const mono = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-mono',
});

export const metadata: Metadata = {
  title: 'Hydrilla AI — 3D Reel Studio',
  description: 'Hydrilla AI — Professional Image to 3D Generation Reel Studio',
  other: { 'page-type': 'software', 'site-kind': 'software' },
  icons: { icon: '/logo/hydsvg.svg' },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-type="software" className={`${sans.variable} ${mono.variable}`}>
      <body className={sans.className}><StudioTheme>{children}</StudioTheme></body>
    </html>
  );
}
