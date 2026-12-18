'use client';

import type { AccountCommercialTermsDto } from '@/app/painel/consumidores/margin-dto';

type Props = {
  readonly dueDay: number;
  readonly commercialTerms?: AccountCommercialTermsDto;
  readonly hasUnsavedTerms?: boolean;
};

/** Informa ao Integrador as condições comerciais que serão travadas ao enviar o pedido ao Gestor/Suporte. */
export function CommercialTermsLockNotice({ dueDay, commercialTerms, hasUnsavedTerms = false }: Props) {
  if (commercialTerms?.isLocked) return null;

  const termMonths = commercialTerms?.contractTermMonths ?? 24;
  const marginPercent = commercialTerms?.marginPercent ?? 0;
  const includeProducts = commercialTerms?.includeProductsInMargin ?? true;
  const marginBaseLabel = includeProducts ? 'Equipamentos + Serviços' : 'Apenas Serviços';

  return (
    <div className="flex flex-col gap-1.5 rounded-lg border border-[var(--status-info-border)] bg-[var(--status-info-surface)] p-2.5 text-xs">
      <p className="font-semibold text-[var(--status-info-text)]">
        Ao enviar esta solicitação, as condições comerciais desta conta serão travadas:
      </p>
      <p className="text-[var(--text-primary)]">
        Comodato <strong>{termMonths}x</strong> · Vencimento <strong>Dia {dueDay}</strong> · Margem{' '}
        <strong>{marginPercent.toFixed(2)}%</strong> ({marginBaseLabel})
      </p>
      {hasUnsavedTerms && (
        <p className="font-semibold text-[var(--status-danger-text)]">
          Salve ou descarte as alterações comerciais pendentes na faixa superior antes de enviar o pedido.
        </p>
      )}
    </div>
  );
}
