'use client';

import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function ManagerRegionalFields({
  values,
}: {
  readonly values?: Readonly<Record<string, string>>;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <div>
        <Label htmlFor="mgr-commission">Comissão da Carteira (%)</Label>
        <input
          id="mgr-commission"
          name="commissionPercent"
          type="number"
          step="0.1"
          min="0"
          max="100"
          placeholder="Ex: 20"
          defaultValue={values?.['commissionPercent'] ?? 20}
          className={INPUT_CLASS}
        />
        <span className="text-[11px] text-[var(--color-text-secondary)]">% sobre o bruto dos seus integradores.</span>
      </div>
      <div>
        <Label htmlFor="mgr-region">Região / Área de Atuação</Label>
        <input
          id="mgr-region"
          name="regionName"
          placeholder="Ex: Grande São Paulo & Vale"
          defaultValue={values?.['regionName']}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <Label htmlFor="mgr-ddds">DDDs sob Responsabilidade</Label>
        <input
          id="mgr-ddds"
          name="assignedDdds"
          placeholder="Ex: 11, 12, 19"
          defaultValue={values?.['assignedDdds']}
          className={INPUT_CLASS}
        />
        <span className="text-[11px] text-[var(--color-text-secondary)]">Leads destes DDDs vão para este Gestor.</span>
      </div>
    </div>
  );
}
