'use client';

import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function ProductHardwareOptions({
  isHardware,
  onHardwareChange,
  hasComodato,
  onComodatoChange,
  showComodato,
  defaultValueMonths,
}: {
  readonly isHardware: boolean;
  readonly onHardwareChange: (checked: boolean) => void;
  readonly hasComodato: boolean;
  readonly onComodatoChange: (checked: boolean) => void;
  readonly showComodato: boolean;
  readonly defaultValueMonths?: string;
}) {
  return (
    <div className="rounded border border-dashed border-gray-300 p-2.5 bg-gray-50 flex flex-col gap-2 text-xs">
      <span className="font-semibold text-gray-700">Modelo Operacional:</span>
      <div className="flex flex-wrap items-center gap-4">
        <label className="flex items-center gap-1.5 cursor-pointer">
          <input
            type="checkbox"
            name="isHardware"
            value="true"
            checked={isHardware}
            onChange={(event) => onHardwareChange(event.target.checked)}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-gray-800 font-medium">Hardware Khroma (Equipamento Físico)</span>
        </label>
        <label className={`flex items-center gap-1.5 ${isHardware ? 'cursor-pointer' : 'cursor-not-allowed opacity-50'}`}>
          <input
            type="checkbox"
            name="hasComodato"
            value="true"
            disabled={!isHardware}
            checked={hasComodato}
            onChange={(event) => onComodatoChange(event.target.checked)}
            className="rounded border-gray-300 text-indigo-600 focus:ring-indigo-500"
          />
          <span className="text-gray-800 font-medium">Fornecido em Comodato</span>
        </label>
      </div>
      {showComodato && (
        <div className="w-48 mt-1">
          <Label htmlFor="create-prod-months">Prazo Comodato (meses)</Label>
          <input
            id="create-prod-months"
            name="comodatoMonths"
            type="number"
            min={1}
            max={120}
            placeholder="Ex: 12"
            defaultValue={defaultValueMonths}
            className={INPUT_CLASS}
          />
        </div>
      )}
    </div>
  );
}
