'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { formatMoney } from '@/lib/format';
import type { CompanyDto, LinkDto, ParticipationDto } from '@/app/painel/configuracoes/dto';
import type { FormState } from '@/lib/form-state';

export function CompanyIdentityFields({
  company,
  state,
}: {
  readonly company: CompanyDto;
  readonly state: FormState;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor="edit-comp-name">Razão Social</Label>
        <input id="edit-comp-name" name="name" required defaultValue={company.name} className={INPUT_CLASS} />
        <FieldError message={state.fieldErrors?.['name']?.[0]} />
      </div>
      <div>
        <Label htmlFor="edit-comp-doc">CNPJ da Concessionária (Protegido)</Label>
        <input
          id="edit-comp-doc"
          disabled
          value={company.documentMasked ?? '***'}
          className={`${INPUT_CLASS} opacity-75 font-mono cursor-not-allowed`}
        />
        <span className="text-[10px] text-[var(--text-muted)] mt-0.5 block">Chave fiscal protegida com hash e criptografia.</span>
      </div>
    </div>
  );
}

export function CompanyLinkedProducts({
  companyLinks,
  participations,
}: {
  readonly companyLinks: readonly LinkDto[];
  readonly participations: readonly ParticipationDto[];
}) {
  if (companyLinks.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      {companyLinks.map((link) => {
        const supplierPart = participations.find(
          (rule) => rule.productId === link.productId && rule.actor === 'FORNECEDOR' && rule.usable,
        );
        return (
          <div
            key={link.id}
            className="flex items-center justify-between p-2.5 rounded-lg bg-[var(--surface-card)] border border-[var(--border-default)] shadow-2xs"
          >
            <div className="flex items-center gap-2.5">
              <span className="font-mono font-bold text-xs text-[var(--status-info-text)] bg-[var(--status-info-surface)] px-2 py-0.5 rounded border border-[var(--status-info-border)]">
                {link.productCode}
              </span>
              <span className="text-[var(--text-primary)] font-medium text-xs">{link.productLabel}</span>
            </div>
            <div className="flex items-center gap-3">
              <span className="text-xs text-[var(--text-secondary)]">
                Comodato: <strong className="text-[var(--text-primary)]">{formatMoney(link.repassAmount)}</strong>
              </span>
              {supplierPart && (
                <span className="text-xs text-[var(--status-active-text)] font-medium">
                  Licença: <strong>{formatMoney(supplierPart.shareAmount)}</strong>
                </span>
              )}
              <button
                type="submit"
                name="unlinkProductId"
                value={link.productId}
                className="text-xs text-[var(--status-danger-text)] hover:text-[var(--status-danger-text)] font-semibold underline ml-2 cursor-pointer"
                title="Encerra a vigência deste vínculo na data de hoje mantendo histórico"
              >
                Desvincular
              </button>
            </div>
          </div>
        );
      })}
    </div>
  );
}
