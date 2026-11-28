'use client';

import { useCallback, useState } from 'react';
import { formatCep, normalizeCep } from '@/lib/cep';
import type { CnpjLookupResult } from '@/lib/lookup/cnpj-service';
import { useCepLookup } from '@/app/painel/hooks/use-cep-lookup';

function normalizeText(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .trim()
    .toUpperCase();
}

export function useManagerCompanyLookup() {
  const { loading: cepLoading, error: cepError, lookup: lookupCep } = useCepLookup();
  const [cnpjData, setCnpjData] = useState<CnpjLookupResult | null>(null);
  const [cepDiscrepancy, setCepDiscrepancy] = useState<string | null>(null);

  const checkCepDiscrepancy = useCallback(
    async (rawCep: string, expectedCity?: string, expectedState?: string) => {
      const digits = normalizeCep(rawCep);
      if (digits.length !== 8) {
        setCepDiscrepancy(null);
        return null;
      }
      const cepResult = await lookupCep(digits);
      if (!cepResult) {
        setCepDiscrepancy('CEP não encontrado na base de CEPs.');
        return null;
      }
      const refCity = expectedCity ?? cnpjData?.city ?? '';
      const refState = expectedState ?? cnpjData?.state ?? '';
      if (refState && normalizeText(cepResult.state) !== normalizeText(refState)) {
        setCepDiscrepancy(`Discrepância: CEP pertence a ${cepResult.city}/${cepResult.state}, mas o CNPJ é de ${refCity}/${refState}.`);
      } else {
        setCepDiscrepancy(null);
      }
      return cepResult;
    },
    [cnpjData, lookupCep],
  );

  const handleCnpjSuccess = useCallback(
    async (data: CnpjLookupResult) => {
      setCnpjData(data);
      if (data.cep) {
        await checkCepDiscrepancy(formatCep(data.cep), data.city, data.state);
      }
    },
    [checkCepDiscrepancy],
  );

  return { cnpjData, cepLoading, cepError, cepDiscrepancy, handleCnpjSuccess, checkCepDiscrepancy };
}
