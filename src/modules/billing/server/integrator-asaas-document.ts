import { decryptField, normalizeDocument } from '@/lib/encrypt';
import { ValidationError } from '@/server/errors';

export type ConsumerDocumentSource = {
  readonly documentEncrypted?: string | null;
  readonly document?: string | null;
  readonly responsibleCpfEncrypted?: string | null;
};

function safeDecrypt(stored: string | null | undefined): string | null {
  if (!stored) return null;
  try {
    return decryptField(stored);
  } catch {
    return null;
  }
}

function isValidCpfOrCnpjDigits(digits: string): boolean {
  return digits.length === 11 || digits.length === 14;
}

/**
 * Resolvedor canônico de CPF/CNPJ do consumidor final para envio ao Asaas.
 * Prioridade: documentEncrypted → document → responsibleCpfEncrypted.
 */
export function resolveConsumerCpfCnpj(account: ConsumerDocumentSource): string {
  const candidates = [
    safeDecrypt(account.documentEncrypted),
    account.document ?? null,
    safeDecrypt(account.responsibleCpfEncrypted),
  ];
  for (const candidate of candidates) {
    if (!candidate) continue;
    const digits = normalizeDocument(candidate);
    if (isValidCpfOrCnpjDigits(digits)) return digits;
  }
  throw new ValidationError(
    'CPF/CNPJ do cliente final ausente ou inválido. Complete o cadastro do cliente antes de gerar o link no Asaas.',
  );
}
