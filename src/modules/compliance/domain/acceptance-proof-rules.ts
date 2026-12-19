import { createHash, createHmac } from 'node:crypto';

interface AcceptanceProofPayload {
  readonly userId: string;
  readonly sessionId: string;
  readonly versionId: string;
  readonly contentSha256: string;
  readonly acceptedAtIso: string;
  readonly ipAddress: string | null;
  readonly snapshotSha256?: string | null;
}

function canonicalizeValue(value: unknown): unknown {
  if (Array.isArray(value)) return value.map(canonicalizeValue);
  if (value !== null && typeof value === 'object') {
    const sorted: Record<string, unknown> = {};
    for (const key of Object.keys(value as Record<string, unknown>).sort()) {
      sorted[key] = canonicalizeValue((value as Record<string, unknown>)[key]);
    }
    return sorted;
  }
  return value;
}

/** Hash SHA-256 do texto exato exibido ao usuário no momento do aceite. */
export function computeContentSha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

/** Hash SHA-256 determinístico do snapshot comercial congelado no aceite. */
export function computeSnapshotSha256(snapshot: Record<string, unknown>): string {
  return createHash('sha256')
    .update(JSON.stringify(canonicalizeValue(snapshot)), 'utf8')
    .digest('hex');
}

/** Assinatura HMAC-SHA256 canônica (retrocompatível quando snapshotSha256 é nulo). */
export function computeAcceptanceProofHmac(
  payload: AcceptanceProofPayload,
  secret: string,
): string {
  const parts = [
    payload.userId,
    payload.sessionId,
    payload.versionId,
    payload.contentSha256,
    payload.acceptedAtIso,
    payload.ipAddress ?? '',
  ];
  if (payload.snapshotSha256) parts.push(payload.snapshotSha256);
  return createHmac('sha256', secret).update(parts.join('|'), 'utf8').digest('hex');
}
