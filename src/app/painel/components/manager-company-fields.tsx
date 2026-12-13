'use client';

import { useRef, useState } from 'react';
import { Label } from '@/design-system/typography/label';
import { INPUT_CLASS } from '@/design-system/tokens/input';
import { CnpjField } from '@/app/painel/components/cnpj-field';
import { formatCep } from '@/lib/cep';
import { useManagerCompanyLookup } from '@/app/painel/hooks/use-manager-company-lookup';
import { ManagerCepFeedback } from './manager-cep-feedback';
import { ManagerRegistrationStatusFields } from './manager-registration-status-fields';

type Props = {
  readonly idPrefix?: string;
  readonly namePlaceholder?: string;
  readonly values?: Record<string, string>;
  readonly documentError?: string;
  readonly onStatusBlockedChange: (blocked: boolean) => void;
};

export function ManagerCompanyFields({
  idPrefix = 'mgr',
  namePlaceholder = 'Ex: Gestor Regional Sul',
  values,
  documentError,
  onStatusBlockedChange,
}: Props) {
  const nameRef = useRef<HTMLInputElement>(null);
  const streetRef = useRef<HTMLInputElement>(null);
  const numberRef = useRef<HTMLInputElement>(null);
  const cepRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const [status, setStatus] = useState(values?.['registrationStatus'] ?? '');
  const [statusDate, setStatusDate] = useState(values?.['registrationStatusDate'] ?? '');
  const { cepLoading, cepDiscrepancy, handleCnpjSuccess, checkCepDiscrepancy } = useManagerCompanyLookup();

  const isInactive = status !== '' && status.toUpperCase() !== 'ATIVA';

  return (
    <div className="flex flex-col gap-3">
      <CnpjField
        id={`${idPrefix}-document`}
        name="document"
        defaultValue={values?.['document']}
        error={documentError}
        onLookupSuccess={async (data) => {
          if (nameRef.current) nameRef.current.value = data.legalName || data.tradeName;
          if (streetRef.current) streetRef.current.value = data.street;
          if (numberRef.current) numberRef.current.value = data.number;
          if (cepRef.current) cepRef.current.value = formatCep(data.cep);
          if (phoneRef.current) phoneRef.current.value = data.phone;
          setStatus(data.status);
          setStatusDate(data.statusDate);
          onStatusBlockedChange(data.status !== '' && data.status.toUpperCase() !== 'ATIVA');
          await handleCnpjSuccess(data);
        }}
      />
      <div>
        <Label htmlFor={`${idPrefix}-name`}>Razão Social</Label>
        <input ref={nameRef} id={`${idPrefix}-name`} name="name" required placeholder={namePlaceholder} defaultValue={values?.['name']} className={INPUT_CLASS} />
      </div>
      <ManagerRegistrationStatusFields status={status} statusDate={statusDate} />
      {isInactive && (
        <p className="text-xs font-semibold text-[var(--status-danger-text)]">Cadastro bloqueado: empresa com situação cadastral {status}.</p>
      )}
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor="mgr-cep">CEP</Label>
          <input
            ref={cepRef}
            id="mgr-cep"
            name="cep"
            inputMode="numeric"
            maxLength={9}
            placeholder="00000-000"
            defaultValue={values?.['cep']}
            onChange={(event) => {
              const formatted = formatCep(event.currentTarget.value);
              event.currentTarget.value = formatted;
              void checkCepDiscrepancy(formatted);
            }}
            className={`${INPUT_CLASS} font-mono`}
          />
          <ManagerCepFeedback loading={cepLoading} discrepancy={cepDiscrepancy} />
        </div>
        <div>
          <Label htmlFor="mgr-phone">Telefone</Label>
          <input ref={phoneRef} id="mgr-phone" name="phone" maxLength={20} placeholder="(11) 99999-9999" defaultValue={values?.['phone']} className={INPUT_CLASS} />
        </div>
      </div>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
        <div className="sm:col-span-2">
          <Label htmlFor="mgr-street">Logradouro / Endereço</Label>
          <input ref={streetRef} id="mgr-street" name="street" maxLength={200} placeholder="Rua, Avenida..." defaultValue={values?.['street']} className={INPUT_CLASS} />
        </div>
        <div>
          <Label htmlFor="mgr-number">Número</Label>
          <input ref={numberRef} id="mgr-number" name="addressNumber" maxLength={20} placeholder="Ex: 100" defaultValue={values?.['addressNumber']} className={INPUT_CLASS} />
        </div>
      </div>
    </div>
  );
}
