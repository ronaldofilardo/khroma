import { decryptField } from '@/lib/encrypt';
import { maskDocument } from '@/lib/mask';

/**
 * Mascara CPF/CNPJ do consumidor priorizando `documentEncrypted` (Fase 4b)
 * com fallback para o campo legado em texto claro durante a transição.
 */
export function maskConsumerDocument(
  documentEncrypted: string | null | undefined,
  legacyDocument: string | null | undefined,
): string {
  if (documentEncrypted) {
    try {
      return maskDocument(decryptField(documentEncrypted));
    } catch {
      // Fall through to legacy column if encrypted payload cannot be decoded.
    }
  }
  return legacyDocument ? maskDocument(legacyDocument) : '—';
}
