const TEST_FALLBACK_SECRET = 'khroma-test-acceptance-proof-secret';

/** Resolve segredo HMAC para prova de aceite. Fail-closed fora de ambiente de teste. */
export function resolveAcceptanceProofSecret(): string {
  const configured = process.env.ACCEPTANCE_PROOF_SECRET ?? process.env.SESSION_SECRET;
  if (configured && configured.trim().length >= 16) {
    return configured.trim();
  }
  if (process.env.NODE_ENV === 'test') {
    return TEST_FALLBACK_SECRET;
  }
  throw new Error('ACCEPTANCE_PROOF_SECRET não configurado para assinatura de aceite.');
}
