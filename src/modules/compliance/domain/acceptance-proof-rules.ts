import { createHash, createHmac } from 'node:crypto';

interface AcceptanceProofPayload {
  readonly userId: string;
  readonly sessionId: string;
  readonly versionId: string;
  readonly contentSha256: string;
  readonly acceptedAtIso: string;
  readonly ipAddress: string | null;
}

/** Hash SHA-256 do texto exato exibido ao usuário no momento do aceite. */
export function computeContentSha256(content: string): string {
  return createHash('sha256').update(content, 'utf8').digest('hex');
}

/** Assinatura HMAC-SHA256 canônica vinculando usuário, sessão, versão, conteúdo e data. */
export function computeAcceptanceProofHmac(
  payload: AcceptanceProofPayload,
  secret: string,
): string {
  const canonical = [
    payload.userId,
    payload.sessionId,
    payload.versionId,
    payload.contentSha256,
    payload.acceptedAtIso,
    payload.ipAddress ?? '',
  ].join('|');
  return createHmac('sha256', secret).update(canonical, 'utf8').digest('hex');
}
