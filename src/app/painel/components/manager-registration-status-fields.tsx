import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export function ManagerRegistrationStatusFields({
  status,
  statusDate,
}: {
  readonly status: string;
  readonly statusDate: string;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <div>
        <Label htmlFor="mgr-reg-status">Situação Cadastral</Label>
        <input
          id="mgr-reg-status"
          name="registrationStatus"
          readOnly
          value={status}
          placeholder="Validado via CNPJ"
          className={`${INPUT_CLASS} opacity-75 cursor-not-allowed`}
        />
      </div>
      <div>
        <Label htmlFor="mgr-reg-date">Data Situação Cadastral</Label>
        <input
          id="mgr-reg-date"
          name="registrationStatusDate"
          readOnly
          value={statusDate}
          placeholder="—"
          className={`${INPUT_CLASS} opacity-75 cursor-not-allowed`}
        />
      </div>
    </div>
  );
}
