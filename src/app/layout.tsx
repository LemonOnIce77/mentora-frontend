
import type { Metadata } from 'next';
import type { ReactNode } from 'react';
import { Plus_Jakarta_Sans } from 'next/font/google';
import SessionProvider from '@/components/SessionProvider';
import './globals.css';

const plusJakartaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700', '800'],
  variable: '--font-sans',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Mentora - Peer-to-Peer Skill Exchange Mahasiswa',
  description:
    'Belajar bareng mahasiswa lain, berkembang lewat skill. Platform peer-to-peer mentoring dan pertukaran keahlian mahasiswa.',
  icons: {
    icon: '/Mentora.svg',
    shortcut: '/Mentora.svg',
  },
};

export default function RootLayout({
  children,
}: {
  children: ReactNode;
}) {
  return (
    <html lang="id" className={plusJakartaSans.variable}>
      <body className="min-h-screen flex flex-col font-sans antialiased">
        <SessionProvider>{children}</SessionProvider>
      </body>
    </html>
  );
}
