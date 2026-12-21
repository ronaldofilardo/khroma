'use client';

import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';

export type ManagerOption = {
  readonly id: string;
  readonly name: string;
};

export type IntegratorItem = {
  readonly id: string;
  readonly name: string;
  readonly paymentFlow?: 'DIRETO' | 'VIA_INTEGRADOR' | null;
  readonly managerId?: string | null;
  readonly inCustody?: boolean;
  readonly settlementDay?: number | null;
  readonly isBlocked?: boolean;
  readonly users: readonly {
    readonly id: string;
    readonly fullName: string;
    readonly email: string;
    readonly role?: string;
    readonly status?: string;
  }[];
};

export function ManagerSelectField({
  managers,
  defaultValue,
}: {
  readonly managers: readonly ManagerOption[];
  readonly defaultValue?: string;
}) {
  return (
    <div>
      <Label htmlFor="int-manager">Vincular ao Gestor</Label>
      <select
        id="int-manager"
        name="managerOrganizationId"
        defaultValue={defaultValue}
        className={INPUT_CLASS}
      >
        <option value="">Sem gestor (Custódia Direta SUPORTE)</option>
        {managers.map((managerOrg) => (
          <option key={managerOrg.id} value={managerOrg.id}>
            {managerOrg.name}
          </option>
        ))}
      </select>
    </div>
  );
}

export function PaymentFlowField({ selectedFlow }: { readonly selectedFlow: string }) {
  return (
    <div className="rounded border border-dashed border-[var(--border-default)] p-2 text-xs">
      <span className="font-semibold text-[var(--color-text-primary)]">Modalidade de Cobrança do Cliente Final:</span>
      <div className="mt-1 flex flex-col gap-1">
        <label className="flex items-center gap-1.5">
          <input type="radio" name="paymentFlow" value="DIRETO" defaultChecked={selectedFlow === 'DIRETO'} />
          <span>
            <strong>Via Asaas (conta própria do integrador):</strong> emite links na conta Asaas dele,
            com taxa de R$ 2,00 por parcela paga no fechamento mensal.
          </span>
        </label>
        <label className="flex items-center gap-1.5">
          <input
            type="radio"
            name="paymentFlow"
            value="VIA_INTEGRADOR"
            defaultChecked={selectedFlow === 'VIA_INTEGRADOR'}
          />
          <span>
            <strong>Cobrança própria (por fora):</strong> integrador cobra o cliente fora do Asaas, sem
            taxa operacional.
          </span>
        </label>
      </div>
    </div>
  );
}
