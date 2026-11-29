import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { listSupportBilling } from '@/modules/billing/server/support-billing';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { ChargesTable } from '@/app/painel/faturamento/charges-table';
import { FeeLedgerCard } from '@/app/painel/faturamento/fee-ledger-card';
import { ReportsTable } from '@/app/painel/faturamento/reports-table';

export const metadata = { title: 'Faturamento — KHROMA CRM' };

/**
 * Visão do SUPORTE (Sprints E/F): fechamentos dos integradores, cobranças
 * dos consumidores e ledger da taxa operacional. Somente leitura — o estado
 * muda pelo webhook ou pelas ações do próprio integrador.
 */
export default async function FaturamentoPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.scope !== 'SUPORTE') {
    redirect('/painel');
  }

  const data = await listSupportBilling(session);

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Faturamento
        </Heading>
        <Text tone="secondary" className="mt-1">
          Fechamentos dos integradores (licenças ligadas + taxas), cobranças dos consumidores e
          ledger da taxa operacional de R$ 2,00. Quitações chegam pelo webhook do Asaas.
        </Text>
      </div>

      <FeeLedgerCard entries={data.feeEntries} />
      <ReportsTable reports={data.reports} orgNames={data.orgNames} />
      <ChargesTable charges={data.charges} orgNames={data.orgNames} />
    </div>
  );
}
