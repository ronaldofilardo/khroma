import type { Metadata } from 'next';
import './globals.css';

/**
 * Layout raiz (R-13). `lang` explícito para leitor de tela e SEO.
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
    <html lang="pt-BR">
      <body>{children}</body>
    </html>
  );
}
