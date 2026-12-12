import type { Metadata, Viewport } from 'next';
import { Inter, Space_Grotesk } from 'next/font/google';
import { AppProviders } from '@/providers/app-providers';
import { ServiceWorkerRegister } from '@/components/pwa/service-worker-register';
import { VercelAnalytics } from '@/components/analytics';
import { THEME_INIT_SCRIPT } from '@/lib/theme';
import { SIDEBAR_INIT_SCRIPT } from '@/lib/sidebar';
import './globals.css';

const inter = Inter({ subsets: ['latin'], variable: '--font-inter' });
const spaceGrotesk = Space_Grotesk({
  subsets: ['latin'],
  variable: '--font-space-grotesk',
});

export const metadata: Metadata = {
  title: 'Capiconta',
  description: 'Seu dinheiro, de boa.',
  applicationName: 'Capiconta',
  appleWebApp: {
    capable: true,
    title: 'Capiconta',
    statusBarStyle: 'default',
  },
  formatDetection: { telephone: false },
};

export const viewport: Viewport = {
  themeColor: '#12221d',
  // Libera o env(safe-area-inset-*) que a barra inferior já usa
  viewportFit: 'cover',
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    // data-theme e data-sidebar são definidos pelo script antes da hidratação, por isso o aviso é suprimido
    <html lang="pt-BR" className={`${inter.variable} ${spaceGrotesk.variable}`} suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT + SIDEBAR_INIT_SCRIPT }} />
      </head>
      <body className="font-sans antialiased">
        <AppProviders>{children}</AppProviders>
        <ServiceWorkerRegister />
        <VercelAnalytics />
      </body>
    </html>
  );
}