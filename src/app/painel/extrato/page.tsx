import { redirect } from 'next/navigation';
import { authenticateRequest } from '@/server/authenticate';
import { hasRolePermission } from '@/server/role-permissions';
import { listManagerStatement } from '@/modules/distribution/server/distribution-panel-read-service';
import { getGestorPortfolioFinancialSummary } from '@/modules/billing/server/gestor-financial-360-read';
import { Heading } from '@/design-system/typography/heading';
import { Text } from '@/design-system/typography/text';
import { PortfolioFinancialSummaryCard } from './components/PortfolioFinancialSummaryCard';
import { IntegratorFinancialRankingCard } from './components/IntegratorFinancialRankingCard';
import { StatementTable, type StatementLineDto } from './components/StatementTable';

export const metadata = { title: 'Extrato Financeiro 360 & Repasse — KHROMA CRM' };

function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function TotalCard({ label, value }: { readonly label: string; readonly value: number }) {
  return (
    <div className="flex-1 rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface-subtle)] p-4">
      <div className="text-xs text-[var(--color-text-secondary)]">{label}</div>
      <div className="mt-1 text-lg font-semibold">{formatMoney(value)}</div>
    </div>
  );
}

export default async function ExtratoPage() {
  let session;
  try {
    session = await authenticateRequest();
  } catch {
    redirect('/entrar');
  }

  if (session.role !== 'GESTOR' || !hasRolePermission(session.role, 'distribution:read')) {
    redirect('/painel');
  }

  const [distributionData, financialSummary] = await Promise.all([
    listManagerStatement(session),
    getGestorPortfolioFinancialSummary(session),
  ]);

  const lines: StatementLineDto[] = distributionData.lines.map((raw) => ({
    id: raw.id,
    period: raw.run.period,
    productCode: raw.run.productCode,
    productName: raw.run.productName,
    runStatus: raw.run.status,
    description: raw.description,
    sharePercent: Number(String(raw.sharePercent)),
    baseAmount: Number(String(raw.baseAmount)),
    amount: Number(String(raw.amount)),
    status: raw.status,
  }));

  return (
    <div className="flex flex-col gap-8">
      <div>
        <Heading as="h1" variant="h2">
          Gestão Financeira 360 & Extrato de Repasse
        </Heading>
        <Text tone="secondary" className="mt-1">
          Acompanhamento integral do faturamento da sua carteira de integradores, inadimplência e apuração de repasses.
        </Text>
      </div>

      <PortfolioFinancialSummaryCard summary={financialSummary} />

      <IntegratorFinancialRankingCard integrators={financialSummary.integrators} />

      <div className="rounded-[var(--radius-lg)] border border-[var(--color-border-subtle)] bg-[var(--color-surface)] p-5 shadow-sm">
        <Heading as="h2" variant="h3" className="mb-1">
          Repasses da Distribuição Khroma
        </Heading>
        <Text tone="secondary" className="mb-4 text-xs">
          Comissões de distribuição apuradas pelo SUPORTE para os produtos sob sua gestão.
        </Text>

        <div className="flex flex-wrap gap-4 mb-6">
          <TotalCard label="Previsto" value={distributionData.totals.PREVISTO} />
          <TotalCard label="Pago" value={distributionData.totals.PAGO} />
          <TotalCard label="Conciliado" value={distributionData.totals.CONCILIADO} />
          <TotalCard label="Total da carteira" value={distributionData.total} />
        </div>

        <StatementTable lines={lines} />
      </div>
    </div>
  );
}
