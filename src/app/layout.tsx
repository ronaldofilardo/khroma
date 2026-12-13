import type { Metadata } from 'next';
import { cookies, headers } from 'next/headers';
import './globals.css';
import { THEME_COOKIE, parseThemePreference } from '@/design-system/theme/theme';
import { THEME_INIT_SCRIPT } from '@/design-system/theme/theme-init-script';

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

export default async function RootLayout({ children }: { children: React.ReactNode }) {
  const [cookieStore, headerStore] = await Promise.all([cookies(), headers()]);
  const preference = parseThemePreference(cookieStore.get(THEME_COOKIE)?.value);
  const initialTheme = preference === 'light' || preference === 'dark' ? preference : undefined;
  const nonce = headerStore.get('x-nonce') ?? undefined;

  return (
    <html lang="pt-BR" data-theme={initialTheme} suppressHydrationWarning>
      <head>
        <script nonce={nonce} suppressHydrationWarning dangerouslySetInnerHTML={{ __html: THEME_INIT_SCRIPT }} />
      </head>
      <body>{children}</body>
    </html>
  );
}
