'use client';

import { useCallback, useState } from 'react';
import { cnpjSchema, normalizeCnpj } from '@/lib/cnpj';
import type { CnpjLookupResult } from '@/lib/lookup/cnpj-service';

export function useCnpjLookup() {
  const [data, setData] = useState<CnpjLookupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [lastQueried, setLastQueried] = useState('');

  const lookup = useCallback(
    async (rawCnpj: string): Promise<CnpjLookupResult | null> => {
      const digits = normalizeCnpj(rawCnpj);
      if (digits.length !== 14 || !cnpjSchema.safeParse(digits).success) {
        setData(null);
        setError(null);
        setLastQueried('');
        return null;
      }
      if (digits === lastQueried) return data;

      setLastQueried(digits);
      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/lookup/cnpj/${digits}`);
        const json = (await res.json()) as { ok: boolean; data?: CnpjLookupResult; error?: string };
        if (!res.ok || !json.ok || !json.data) {
          setData(null);
          setError(json.error ?? 'CNPJ não encontrado.');
          return null;
        }
        setData(json.data);
        return json.data;
      } catch {
        setData(null);
        setError('Erro ao consultar CNPJ.');
        return null;
      } finally {
        setLoading(false);
      }
    },
    [data, lastQueried],
  );

  return { data, loading, error, lookup };
}
