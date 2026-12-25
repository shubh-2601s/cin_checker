import type { Metadata, Viewport } from 'next';
import { IBM_Plex_Mono, IBM_Plex_Sans } from 'next/font/google';
import './globals.css';

const ibmPlexSans = IBM_Plex_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-sans',
  display: 'swap',
});

const ibmPlexMono = IBM_Plex_Mono({
  subsets: ['latin'],
  weight: ['400', '500', '600'],
  variable: '--font-ibm-plex-mono',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'CIN & LLPIN Checker | filesure.in',
  description:
    'Validate Indian CINs and LLPINs in bulk and decode every segment instantly in your browser. Pasted data never leaves your device.',
  applicationName: 'CIN & LLPIN Checker',
  keywords: [
    'CIN checker',
    'LLPIN checker',
    'Corporate Identity Number India',
    'MCA CIN validator',
    'filesure',
  ],
  openGraph: {
    title: 'CIN & LLPIN Checker | filesure.in',
    description:
      'Validate Indian CINs and LLPINs in bulk and decode every segment in your browser. Data never leaves your device.',
    type: 'website',
    locale: 'en_IN',
    siteName: 'filesure.in',
  },
  robots: {
    index: true,
    follow: true,
  },
};

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#FFFFFF',
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className={`${ibmPlexSans.variable} ${ibmPlexMono.variable}`}>
      <body className="min-h-screen bg-white text-[#14213D] antialiased">
        {children}
      </body>
    </html>
  );
}
