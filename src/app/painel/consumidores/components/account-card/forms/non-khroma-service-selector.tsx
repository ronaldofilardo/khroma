'use client';

import { Label } from '@/design-system/typography/label';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { INPUT_CLASS } from '../constants';

/** Seletor do serviço Khroma contratado para o equipamento de terceiros. */
export function NonKhromaServiceSelector({
  accountId,
  services,
  selectedId,
  disabled,
  error,
  onChange,
}: {
  readonly accountId: string;
  readonly services: readonly ProductOptionDto[];
  readonly selectedId: string;
  readonly disabled: boolean;
  readonly error?: string;
  readonly onChange: (serviceId: string) => void;
}) {
  return (
    <div>
      <Label htmlFor={`nonk-service-${accountId}`}>
        Serviço Khroma Contratado para este Equipamento (Obrigatório)
      </Label>
      <select
        id={`nonk-service-${accountId}`}
        name="serviceId"
        required
        value={selectedId}
        disabled={disabled}
        className={INPUT_CLASS}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">Selecione o serviço da plataforma Khroma…</option>
        {services.map((srv) => (
          <option key={srv.id} value={srv.id}>
            {srv.code} — {srv.name}{' '}
            {srv.currentPrice !== null ? `(${formatMoney(srv.currentPrice)}/mês)` : '(sem preço)'}
          </option>
        ))}
      </select>
      <FieldError message={error} />
    </div>
  );
}
