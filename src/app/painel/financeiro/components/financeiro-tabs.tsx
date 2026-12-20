'use client';

import { useState } from 'react';
import type { AccountOptionDto, ChargeDto, ReportDto } from '@/app/painel/financeiro/dto';
import type { ComodatoChargeDto } from '@/app/painel/financeiro/comodato-serialization';
import type { IntegratorAsaasAccountSummary } from '@/modules/billing/server/integrator-asaas-account-service';
import { ChargesSection } from './charges-section';
import { ReportSection } from './report-section';
import { ComodatoChargesSection } from './comodato-charges-section';
import { AsaasAccountCard } from './asaas-account-card';
import { AsaasSyncBar } from './asaas-sync-bar';
import { AsaasGenerateLinkForm } from './asaas-generate-link-form';

type ActiveTab = 'khroma_b2b' | 'clientes_b2c';

export function FinanceiroTabs({
  charges,
  accounts,
  reports,
  comodatoCharges,
  canManage,
  asaasAccount,
}: {
  readonly charges: readonly ChargeDto[];
  readonly accounts: readonly AccountOptionDto[];
  readonly reports: readonly ReportDto[];
  readonly comodatoCharges: readonly ComodatoChargeDto[];
  readonly canManage: boolean;
  readonly asaasAccount?: IntegratorAsaasAccountSummary | null;
}) {
  const [activeTab, setActiveTab] = useState<ActiveTab>('khroma_b2b');
  const activationCharges = charges.filter((entry) => entry.split !== 'UNICO');
  const consumerCharges = charges.filter((entry) => entry.split === 'UNICO');

  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-wrap gap-2 border-b border-[var(--border-subtle)] pb-2">
        <button
          type="button"
          onClick={() => setActiveTab('khroma_b2b')}
          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
            activeTab === 'khroma_b2b'
              ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
              : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
          }`}
        >
          A Pagar à Khroma (Suporte)
        </button>
        <button
          type="button"
          onClick={() => setActiveTab('clientes_b2c')}
          className={`rounded-md px-3.5 py-1.5 text-xs font-bold transition-colors ${
            activeTab === 'clientes_b2c'
              ? 'bg-[var(--accent-brand)] text-[var(--accent-brand-contrast)]'
              : 'border border-[var(--border-subtle)] text-[var(--text-secondary)] hover:bg-[var(--surface-subtle)]'
          }`}
        >
          Cobranças aos Meus Clientes
        </button>
      </div>

      {activeTab === 'khroma_b2b' ? (
        <div className="flex flex-col gap-6">
          <ComodatoChargesSection comodatoCharges={comodatoCharges} />
          <ReportSection reports={reports} charges={charges} canManage={canManage} />
          {activationCharges.length > 0 && (
            <ChargesSection charges={activationCharges} accounts={accounts} canManage={canManage} />
          )}
        </div>
      ) : (
        <div className="flex flex-col gap-6">
          {canManage && asaasAccount && <AsaasAccountCard account={asaasAccount} />}
          {asaasAccount && (
            <AsaasSyncBar
              charges={consumerCharges}
              lastSyncAt={asaasAccount.lastSyncAt}
              canManage={canManage}
            />
          )}
          {canManage && asaasAccount?.status === 'CONNECTED' && (
            <AsaasGenerateLinkForm accounts={accounts} />
          )}
          <ChargesSection charges={consumerCharges} accounts={accounts} canManage={canManage} />
        </div>
      )}
    </div>
  );
}
