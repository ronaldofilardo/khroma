import type { Metadata } from 'next';
import { tryAuthenticateRequest } from '@/server/authenticate';
import './academy.css';
import { AcademyShell } from './components/academy-shell';

/**
 * Layout do Academy — rota pública com exibição condicional do manual SUPORTE.
 * Aplica o tema escopado `.academy-theme` e a sidebar fixa.
 */
export const metadata: Metadata = {
  title: 'Academy',
  description:
    'Central de ajuda do KHROMA CRM: manuais por perfil, jornada guiada, glossário, modelos de mensagem e atendimento.',
  robots: { index: true, follow: true },
};

export default async function AcademyLayout({ children }: { children: React.ReactNode }) {
  const session = await tryAuthenticateRequest({ touchSession: false });
  const showSupportManual = session?.role === 'SUPORTE';

  return <AcademyShell showSupportManual={showSupportManual}>{children}</AcademyShell>;
}
