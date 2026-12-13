import { describe, expect, it } from 'vitest';
import {
  computeAcceptanceProofHmac,
  computeContentSha256,
} from './acceptance-proof-rules';

const basePayload = {
  userId: 'user-1',
  sessionId: 'session-1',
  versionId: 'version-1',
  contentSha256: computeContentSha256('Termos vigentes de uso.'),
  acceptedAtIso: '2026-12-13T12:00:00.000Z',
  ipAddress: '189.10.20.30',
};

describe('acceptance-proof-rules', () => {
  it('gera hash SHA-256 e assinatura HMAC determinísticos para os mesmos dados', () => {
    const hashA = computeContentSha256('Política de privacidade');
    const hashB = computeContentSha256('Política de privacidade');
    const hmacA = computeAcceptanceProofHmac(basePayload, 'secret-1');
    const hmacB = computeAcceptanceProofHmac(basePayload, 'secret-1');

    expect(hashA).toHaveLength(64);
    expect(hashA).toBe(hashB);
    expect(hmacA).toHaveLength(64);
    expect(hmacA).toBe(hmacB);
  });

  it('altera o HMAC quando conteúdo, sessão, IP ou segredo mudam', () => {
    const baseline = computeAcceptanceProofHmac(basePayload, 'secret-1');
    const changedContent = computeAcceptanceProofHmac(
      { ...basePayload, contentSha256: computeContentSha256('Outro texto') },
      'secret-1',
    );
    const changedSession = computeAcceptanceProofHmac(
      { ...basePayload, sessionId: 'session-2' },
      'secret-1',
    );
    const changedIp = computeAcceptanceProofHmac(
      { ...basePayload, ipAddress: '189.10.20.31' },
      'secret-1',
    );
    const changedSecret = computeAcceptanceProofHmac(basePayload, 'secret-2');

    expect(changedContent).not.toBe(baseline);
    expect(changedSession).not.toBe(baseline);
    expect(changedIp).not.toBe(baseline);
    expect(changedSecret).not.toBe(baseline);
  });
});
