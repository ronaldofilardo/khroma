import { redirect } from 'next/navigation';
import { tryAuthenticateRequest } from '@/server/authenticate';

export const dynamic = 'force-dynamic';

/** Raiz do sistema: redireciona direto para o painel (autenticado) ou tela de entrada. */
export default async function HomePage() {
  const session = await tryAuthenticateRequest();
  redirect(session !== null ? '/painel' : '/entrar');
}
