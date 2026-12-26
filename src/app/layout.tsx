import type { Metadata } from 'next';
import '@fontsource-variable/plus-jakarta-sans';
import '@fontsource-variable/jetbrains-mono';
import './globals.css';
import { THEME_INIT_SCRIPT } from '@/design-system/theme/theme-init-script';
import { WebVitalsReporter } from '@/app/components/web-vitals-reporter';

/**
 * Layout raiz (R-13). `lang` explícito para leitor de tela e SEO.
 * suppressHydrationWarning: o script de init define data-theme no <html> antes da hidratação.
 * Fontes servidas localmente via @fontsource-variable (zero dependência externa no build).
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
    <html lang="pt-BR" suppressHydrationWarning>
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
