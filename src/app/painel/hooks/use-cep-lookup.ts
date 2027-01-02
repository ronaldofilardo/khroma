'use client';

import { useCallback, useEffect, useRef, useState } from 'react';
import { normalizeCep } from '@/lib/cep';
import type { CepLookupResult } from '@/lib/lookup/cep-service';

type CepLookupState =
  | { readonly status: 'idle' }
  | { readonly status: 'loading' }
  | { readonly status: 'success'; readonly data: CepLookupResult }
  | { readonly status: 'error'; readonly message: string };

export function useCepLookup() {
  const [state, setState] = useState<CepLookupState>({ status: 'idle' });
  const lastQueriedRef = useRef('');
  const lastDataRef = useRef<CepLookupResult | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  useEffect(() => () => abortRef.current?.abort(), []);

  const lookup = useCallback(async (rawCep: string) => {
    const digits = normalizeCep(rawCep);
    if (digits.length < 8) {
      abortRef.current?.abort();
      lastQueriedRef.current = '';
      lastDataRef.current = null;
      setState({ status: 'idle' });
      return null;
    }
    if (digits === lastQueriedRef.current) return lastDataRef.current;

    abortRef.current?.abort();
    const controller = new AbortController();
    abortRef.current = controller;
    setState({ status: 'loading' });

    try {
      const res = await fetch(`/api/lookup/cep/${digits}`, { signal: controller.signal });
      const json = (await res.json()) as { ok: boolean; data?: CepLookupResult; error?: string };
      if (controller.signal.aborted) return null;
      if (!res.ok || !json.ok || !json.data) {
        lastDataRef.current = null;
        setState({ status: 'error', message: json.error ?? 'CEP não encontrado.' });
        return null;
      }
      lastQueriedRef.current = digits;
      lastDataRef.current = json.data;
      setState({ status: 'success', data: json.data });
      return json.data;
    } catch (err) {
      if (err instanceof DOMException && err.name === 'AbortError') return null;
      lastDataRef.current = null;
      setState({ status: 'error', message: 'Erro ao consultar CEP.' });
      return null;
    }
  }, []);

  return {
    data: state.status === 'success' ? state.data : null,
    loading: state.status === 'loading',
    error: state.status === 'error' ? state.message : null,
    lookup,
  };
}
