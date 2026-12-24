import { decryptField } from '@/lib/encrypt';
import { maskDocument } from '@/lib/mask';

/** Mascara CPF/CNPJ do consumidor a partir de `documentEncrypted` (Fase 4b contract). */
export function maskConsumerDocument(documentEncrypted: string | null | undefined): string {
  if (!documentEncrypted) return '—';
  try {
    return maskDocument(decryptField(documentEncrypted));
  } catch {
    return '—';
  }
}
