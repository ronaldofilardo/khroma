import type { AccountDto } from '@/app/painel/consumidores/dto';

const PENDING_STEP_LABEL: Readonly<Record<string, string>> = {
  SOLICITACAO: 'Aguardando boleto',
  BOLETO_ENVIADO: 'Informar pagamento',
  PAGO_INFORMADO: 'Aguardando ativação',
};

function activationAlert(account: AccountDto): string | null {
  if (account.activationStep !== null) {
    return PENDING_STEP_LABEL[account.activationStep] ?? null;
  }
  const pending = account.items.filter(
    (asset) => asset.status === 'LIGADO' && asset.activationStatus === 'AGUARDANDO_PAGAMENTO',
  ).length;
  return pending > 0 ? `${pending} licença(s) aguardando pagamento` : null;
}

export function AccountLicenseCount({ account }: { readonly account: AccountDto }) {
  const activeCount = account.items.filter(
    (asset) => asset.status === 'LIGADO' && asset.activationStatus === 'ATIVO',
  ).length;
  const totalLabel = account.items.length === 1 ? '1 item' : `${account.items.length} itens`;
  return (
    <div className="mt-0.5 flex flex-wrap items-center gap-x-2 text-xs text-[var(--text-muted)]">
      <span>{totalLabel}</span>
      <span aria-hidden>·</span>
      <span>{activeCount} ativo(s)</span>
      <span aria-hidden>·</span>
      <span>Vence dia {account.dueDay}</span>
    </div>
  );
}

export function AccountPendingAlerts({ account }: { readonly account: AccountDto }) {
  const activation = activationAlert(account);
  const hasAlerts = activation !== null || account.enabledWithoutPrice > 0;
  if (!hasAlerts) return null;

  return (
    <div className="flex flex-wrap items-center gap-1.5">
      {activation !== null && (
        <span className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          {activation}
        </span>
      )}
      {account.enabledWithoutPrice > 0 && (
        <span className="rounded border border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] px-2 py-0.5 text-[10px] font-semibold text-[var(--status-pending-text)]">
          {account.enabledWithoutPrice} sem preço
        </span>
      )}
    </div>
  );
}
