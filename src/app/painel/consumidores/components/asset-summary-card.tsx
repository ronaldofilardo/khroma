'use client';

import type { AssetDto } from '@/app/painel/consumidores/dto';

export function formatMoney(amount: number): string {
  return amount.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

/** Resumo do ativo exibido dentro do modal de confirmação. */
export function AssetSummaryCard({ asset }: { readonly asset: AssetDto }) {
  return (
    <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-sm">
      <div className="font-semibold text-[var(--text-primary)]">{asset.description}</div>
      <div className="text-xs text-[var(--text-secondary)] mt-0.5">{asset.productLabel}</div>
      {asset.serialNumber && (
        <div className="text-xs font-mono text-[var(--status-info-text)] mt-1">S/N: {asset.serialNumber}</div>
      )}
      <div className="mt-2 text-xs font-semibold text-[var(--status-active-text)]">
        Valor mensal:{' '}
        {asset.currentPrice !== null
          ? `${formatMoney(asset.currentPrice)}/mês`
          : 'sem preço cadastrado'}
      </div>
    </div>
  );
}

/** Texto de consequência: ativação imediata ou cancelamento imediato. */
export function ConsequenceNotice({
  asset,
  enabling,
}: {
  readonly asset: AssetDto;
  readonly enabling: boolean;
}) {
  if (enabling) {
    return (
      <p className="text-sm text-[var(--text-secondary)]">
        Ao solicitar, o ativo entra na apuração de licença deste consumidor e o valor de{' '}
        <strong className="text-[var(--text-primary)]">
          {asset.currentPrice !== null ? formatMoney(asset.currentPrice) : 'R$ 0,00'}/mês
        </strong>{' '}
        passará a ser faturado. O boleto da 1ª licença é enviado pelo SUPORTE; a licença só é
        liberada depois que você informar o pagamento e o SUPORTE confirmar.
      </p>
    );
  }

  return (
    <div className="rounded-md border border-[var(--status-danger-border)] bg-[var(--status-danger-surface)] p-3 text-sm text-[var(--status-danger-text)]">
      <p className="font-bold">Cancelamento Imediato do Serviço:</p>
      <p className="mt-1 text-xs text-[var(--status-danger-text)]">
        O item deixará de ser cobrado no faturamento e todos os acessos, recursos ou retransmissões
        associadas a esta licença serão <strong>interrompidos imediatamente</strong>.
      </p>
    </div>
  );
}
