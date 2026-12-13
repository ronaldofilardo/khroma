'use client';

import { FieldError } from '@/design-system/primitives/form-feedback';
import { formatMoney } from '@/lib/format';
import type { LinkDto } from '@/app/painel/configuracoes/dto';

export function CompanyProductReplacementWarning({
  existingLink,
  errorMessage,
}: {
  readonly existingLink: LinkDto;
  readonly errorMessage?: string;
}) {
  return (
    <div className="rounded-lg border-2 border-[var(--status-pending-border)] bg-[var(--status-pending-surface)] p-3.5 text-xs text-[var(--text-primary)] flex flex-col gap-2.5 shadow-xs">
      <div className="font-bold flex items-center gap-2 text-[var(--status-pending-text)] text-xs uppercase tracking-wide">
        <span className="flex h-5 w-5 items-center justify-center rounded-full bg-[var(--status-pending-surface)] text-[var(--status-pending-text)] font-black text-[11px]">!</span>
        <span>Trava de Segurança: Troca de Concessionária / Vigência</span>
      </div>
      <div className="space-y-1.5 text-xs text-[var(--text-secondary)] leading-relaxed">
        <p className="m-0">
          O produto selecionado já possui a concessionária{' '}
          <strong className="text-[var(--text-primary)]">{existingLink.companyName}</strong> com vigência ativa (Custo Comodato:{' '}
          <strong className="text-[var(--text-primary)]">{formatMoney(existingLink.repassAmount)}</strong>).
        </p>
        <p className="m-0 font-medium text-[var(--text-primary)]">Ao confirmar esta operação:</p>
        <ul className="list-disc list-inside space-y-0.5 text-[11px] pl-1 text-[var(--text-secondary)]">
          <li>O vínculo anterior com <strong className="text-[var(--text-primary)]">{existingLink.companyName}</strong> será <strong className="text-[var(--status-pending-text)]">encerrado na data de hoje</strong> no catálogo.</li>
          <li>Esta concessionária assumirá a vigência imediata como fornecedora responsável.</li>
          <li>O histórico anterior permanece salvo para auditoria, relatórios e prestação de contas.</li>
        </ul>
      </div>
      <div className="pt-2 border-t border-[var(--status-pending-border)]">
        <label className="flex items-start gap-2.5 font-bold cursor-pointer text-[var(--text-primary)] select-none">
          <input
            type="checkbox"
            name="confirmReplacement"
            value="true"
            required
            className="mt-0.5 h-4 w-4 rounded border-[var(--status-pending-border)] text-[var(--status-pending-text)] focus:ring-[var(--status-pending-text)]"
          />
          <span className="text-xs">
            Estou ciente e CONFIRMO a substituição da concessionária anterior ({existingLink.companyName}) e o encerramento da vigência anterior.
          </span>
        </label>
        {errorMessage && <FieldError message={errorMessage} />}
      </div>
    </div>
  );
}
