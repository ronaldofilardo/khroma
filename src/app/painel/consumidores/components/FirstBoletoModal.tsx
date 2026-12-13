'use client';

import { Button } from '@/design-system/primitives/button';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { Modal } from '@/design-system/primitives/modal';
import type { FormState } from '@/lib/form-state';
import type { AccountDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { computeFirstBoletoTotals } from './first-boleto-totals';

/** Modal de geração do 1º boleto (único ou separado: equipamentos × serviços). */
export function FirstBoletoModal({
  account,
  split,
  onSplitChange,
  state,
  pending,
  formAction,
  onClose,
}: {
  readonly account: AccountDto;
  readonly split: boolean;
  readonly onSplitChange: (value: boolean) => void;
  readonly state: FormState;
  readonly pending: boolean;
  readonly formAction: (formData: FormData) => void;
  readonly onClose: () => void;
}) {
  const totals = computeFirstBoletoTotals(account);

  return (
    <Modal
      isOpen
      onClose={() => !pending && onClose()}
      title="Gerar 1º Boleto"
      description="Emita um único boleto para o kit + serviços, ou separe equipamentos de serviços."
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="consumerAccountId" value={account.id} />
        <input type="hidden" name="split" value={split ? '1' : '0'} />

        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
          <div className="flex justify-between text-[var(--text-secondary)]">
            <span>Total a faturar (1ª licença)</span>
            <strong className="text-[var(--text-primary)]">{formatMoney(totals.total)}/mês</strong>
          </div>
          {split && (
            <>
              <div className="mt-1 flex justify-between text-[var(--text-secondary)]">
                <span>Equipamentos</span>
                <span>{formatMoney(totals.equipment)}/mês</span>
              </div>
              <div className="flex justify-between text-[var(--text-secondary)]">
                <span>Serviços</span>
                <span>{formatMoney(totals.services)}/mês</span>
              </div>
            </>
          )}
          {totals.crm > 0 && (
            <div className="mt-1.5 flex justify-between text-[11px] text-[var(--text-muted)]">
              <span>Inclui Licença CRM / App (KMS-0101){split ? ' em Serviços' : ''}</span>
              <span>{formatMoney(totals.crm)}/mês</span>
            </div>
          )}
        </div>

        <label className="flex cursor-pointer items-center gap-2 text-sm font-semibold text-[var(--text-primary)]">
          <input
            type="checkbox"
            checked={split}
            disabled={pending}
            onChange={(event) => onSplitChange(event.target.checked)}
            className="accent-[var(--color-primary)]"
          />
          Separar equipamentos × serviços (2 boletos)
        </label>

        <FormFeedback ok={state.ok} message={state.message} />

        <div className="flex items-center justify-end gap-3 border-t border-[var(--border-default)] pt-3">
          <Button type="button" variant="outline" onClick={onClose} disabled={pending}>
            Cancelar
          </Button>
          <Button
            type="submit"
            disabled={pending || totals.total === 0}
            className="bg-[var(--accent-brand)] hover:bg-[var(--accent-brand-hover)] text-[var(--accent-brand-contrast)] font-medium"
          >
            {pending ? 'Gerando…' : split ? 'Gerar 2 Boletos' : 'Gerar Boleto Único'}
          </Button>
        </div>
      </form>
    </Modal>
  );
}
