import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { SignalSimulatorCard } from './components/SignalSimulatorCard';

export const metadata = {
  title: 'Simulador de Sinal de Licença (TOT01 + MON01) — KHROMA CRM',
};

export default async function SimuladorPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'SUPORTE' && session.role !== 'GESTOR') {
    redirect('/painel');
  }

  return (
    <div className="flex flex-col gap-6">
      <div>
        <Heading as="h1" variant="h2">
          Simulador de Sinal de Licença (VMS / Vigilância)
        </Heading>
        <Text tone="secondary" className="mt-1">
          Simulação do sinal de autorização para o produto <strong>TOT01</strong> (Totem com câmera sem IA, Comodato 24m) e serviço <strong>MON01</strong> (Monitoramento).
        </Text>
      </div>

      <div className="rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-900/40 dark:bg-amber-950/20 p-4 text-amber-900 dark:text-amber-200 text-xs leading-relaxed">
        <strong>Regra de Ouro da Parceria:</strong> O sistema parceiro é responsável pelo armazenamento e processamento das imagens. O CRM Khroma apenas emite o sinal de habilitação. Se o integrador estiver inadimplente com o comodato/licença ou o consumidor bloqueado, o CRM comanda o corte imediato das imagens.
      </div>

      <SignalSimulatorCard />
    </div>
  );
}
