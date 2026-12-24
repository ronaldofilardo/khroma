import type { Metadata } from 'next';
import { JetBrains_Mono, Plus_Jakarta_Sans } from 'next/font/google';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/design-system/theme/theme-init-script';
import { WebVitalsReporter } from '@/app/components/web-vitals-reporter';

const khromaSans = Plus_Jakarta_Sans({
  subsets: ['latin'],
  variable: '--font-khroma-sans',
  display: 'swap',
});

const khromaMono = JetBrains_Mono({
  subsets: ['latin'],
  variable: '--font-khroma-mono',
  display: 'swap',
});

/**
 * Layout raiz (R-13). `lang` explícito para leitor de tela e SEO.
 * suppressHydrationWarning: o script de init define data-theme no <html> antes da hidratação.
 * Rodapé de identificação (CF-08) entra quando o controlador fornecer os dados.
 */
export const metadata: Metadata = {
  title: {
    default: 'KHROMA CRM',
    template: '%s · KHROMA CRM',
  },
  description: 'Gestão de licenciamento e operação comercial KHROMA.',
  robots: { index: false, follow: false },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="pt-BR"
      className={`${khromaSans.variable} ${khromaMono.variable}`}
      suppressHydrationWarning
    >
      <head>
        <script suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>
        <WebVitalsReporter />
        {children}
      </body>
    </html>
  );
}
