import { Oxanium, Plus_Jakarta_Sans, JetBrains_Mono } from 'next/font/google';
import './globals.css';

const oxanium = Oxanium({
  subsets: ['latin'],
  weight: ['600', '700', '800'],
  variable: '--font-display',
});

const jakarta = Plus_Jakarta_Sans({
  subsets: ['latin'],
  weight: ['400', '500', '600', '700'],
  variable: '--font-sans',
});

const jetbrains = JetBrains_Mono({
  subsets: ['latin'],
  weight: ['500', '700'],
  variable: '--font-mono',
});

export const metadata = {
  title: 'Morning Raid — Boss Battle Chore RPG',
  description: 'Defeat morning chore monsters with real-time battle widgets and AI verification.',
};

export const viewport = {
  width: 'device-width',
  initialScale: 1,
  themeColor: '#070b14',
};

export default function Layout({ children }) {
  return (
    <html
      lang="en"
      className={`${oxanium.variable} ${jakarta.variable} ${jetbrains.variable}`}
    >
      <body>{children}</body>
    </html>
  );
}
