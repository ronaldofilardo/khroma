'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeCep } from '@/lib/cep';
import type { CepLookupResult } from '@/lib/lookup/cep-service';

export function useCepLookup() {
  const [data, setData] = useState<CepLookupResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const lastQueriedRef = useRef('');
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const lookup = useCallback(
    async (rawCep: string) => {
      const digits = normalizeCep(rawCep);
      if (digits.length < 8) {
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
        const res = await fetch(`/api/lookup/cep/${digits}`, { signal: controller.signal });
        const json = (await res.json()) as { ok: boolean; data?: CepLookupResult; error?: string };
        if (controller.signal.aborted) return null;
        if (!res.ok || !json.ok || !json.data) {
          setData(null);
          setError(json.error ?? 'CEP não encontrado.');
          return null;
        }
        lastQueriedRef.current = digits;
        setData(json.data);
        return json.data;
      } catch (err) {
        if (err instanceof DOMException && err.name === 'AbortError') return null;
        setData(null);
        setError('Erro ao consultar CEP.');
        return null;
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    },
    [data],
  );

  return { data, loading, error, lookup };
}
