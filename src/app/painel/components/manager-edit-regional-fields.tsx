'use client';

import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function ManagerEditRegionalFields({
  commissionPercent,
  regionName,
  assignedDdds,
}: {
  readonly commissionPercent: number;
  readonly regionName: string;
  readonly assignedDdds: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      <div>
        <Label htmlFor="edit-mgr-commission">Comissão da Carteira (%)</Label>
        <input
          id="edit-mgr-commission"
          name="commissionPercent"
          type="number"
          step="0.1"
          min="0"
          max="100"
          defaultValue={commissionPercent}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <Label htmlFor="edit-mgr-region">Região de Atuação</Label>
        <input
          id="edit-mgr-region"
          name="regionName"
          defaultValue={regionName}
          className={INPUT_CLASS}
        />
      </div>
      <div>
        <Label htmlFor="edit-mgr-ddds">DDDs sob Responsabilidade</Label>
        <input
          id="edit-mgr-ddds"
          name="assignedDdds"
          defaultValue={assignedDdds}
          className={INPUT_CLASS}
        />
      </div>
    </div>
  );
}
