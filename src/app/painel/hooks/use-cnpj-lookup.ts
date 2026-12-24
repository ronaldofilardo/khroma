'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { cnpjSchema, normalizeCnpj } from '@/lib/cnpj';
import type { CnpjLookupResult } from '@/lib/lookup/cnpj-service';

export function useCnpjLookup() {
  const [data, setData] = useState<CnpjLookupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastQueriedRef = useRef('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const lookup = useCallback(
    async (rawCnpj: string): Promise<CnpjLookupResult | null> => {
      const digits = normalizeCnpj(rawCnpj);
      if (digits.length !== 14 || !cnpjSchema.safeParse(digits).success) {
        abortRef.current?.abort();
        setData(null);
        setError(null);
        lastQueriedRef.current = '';
        return null;
      }
      if (digits === lastQueriedRef.current) return data;

      abortRef.current?.abort();
      const controller = new AbortController();
      abortRef.current = controller;

      setLoading(true);
      setError(null);
      try {
        const res = await fetch(`/api/lookup/cnpj/${digits}`, { signal: controller.signal });
        const json = (await res.json()) as { ok: boolean; data?: CnpjLookupResult; error?: string };
        if (controller.signal.aborted) return null;
        if (!res.ok || !json.ok || !json.data) {
          setData(null);
          setError(json.error ?? 'CNPJ não encontrado.');
          return null;
        }
        lastQueriedRef.current = digits;
        setData(json.data);
        return json.data;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return null;
        setData(null);
        setError('Erro ao consultar CNPJ.');
        return null;
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [data],
  );

  return { data, loading, error, lookup };
}
