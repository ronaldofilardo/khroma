import { describe, expect, it } from 'vitest';
import {
  computeAcceptanceProofHmac,
  computeContentSha256,
  computeSnapshotSha256,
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

  it('gera snapshotSha256 determinístico independente da ordem das chaves', () => {
    const hashA = computeSnapshotSha256({ commissionPercent: '10', usesAsaas: true });
    const hashB = computeSnapshotSha256({ usesAsaas: true, commissionPercent: '10' });
    expect(hashA).toHaveLength(64);
    expect(hashA).toBe(hashB);
  });

  it('altera o HMAC quando conteúdo, sessão, IP, snapshot ou segredo mudam', () => {
    const baseline = computeAcceptanceProofHmac(basePayload, 'secret-1');
    const snapshotHash = computeSnapshotSha256({ commissionPercent: '10' });
    expect(computeAcceptanceProofHmac({ ...basePayload, contentSha256: computeContentSha256('Outro') }, 'secret-1')).not.toBe(baseline);
    expect(computeAcceptanceProofHmac({ ...basePayload, sessionId: 'session-2' }, 'secret-1')).not.toBe(baseline);
    expect(computeAcceptanceProofHmac({ ...basePayload, ipAddress: '189.10.20.31' }, 'secret-1')).not.toBe(baseline);
    expect(computeAcceptanceProofHmac({ ...basePayload, snapshotSha256: snapshotHash }, 'secret-1')).not.toBe(baseline);
    expect(computeAcceptanceProofHmac(basePayload, 'secret-2')).not.toBe(baseline);
  });
});
