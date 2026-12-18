import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function SettlementDayField({
  idPrefix,
  defaultValue,
  error,
}: {
  readonly idPrefix: string;
  readonly defaultValue?: string;
  readonly error?: string;
}) {
  const id = `${idPrefix}-settlement-day`;
  return (
    <div>
      <Label htmlFor={id}>Dia de acerto com o KHROMA (1 a 31)</Label>
      <input
        id={id}
        name="settlementDay"
        type="number"
        inputMode="numeric"
        min={1}
        max={31}
        required
        defaultValue={defaultValue}
        placeholder="Ex: 10"
        className={INPUT_CLASS}
      />
      {error ? <p className="mt-1 text-xs text-[var(--status-danger-text)]">{error}</p> : null}
    </div>
  );
}
