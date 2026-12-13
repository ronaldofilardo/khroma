import {
  computeAcceptanceProofHmac,
  computeContentSha256,
} from '@/modules/compliance/domain/acceptance-proof-rules';

interface AcceptanceProofInput {
  readonly versions: readonly { readonly id: string; readonly content: string }[];
  readonly userId: string;
  readonly subjectEmail: string;
  readonly sessionId: string;
  readonly ipAddress: string | null;
  readonly ipSource: string | null;
  readonly userAgent: string | null;
  readonly acceptedAt: Date;
  readonly secret: string;
}

/** Monta os registros de aceite com hash do conteúdo e HMAC canônico. */
export function buildAcceptanceProofRecords(params: AcceptanceProofInput) {
  const acceptedAtIso = params.acceptedAt.toISOString();
  return params.versions.map((version) => {
    const contentSha256 = computeContentSha256(version.content);
    const proofHmac = computeAcceptanceProofHmac(
      {
        userId: params.userId,
        sessionId: params.sessionId,
        versionId: version.id,
        contentSha256,
        acceptedAtIso,
        ipAddress: params.ipAddress,
      },
      params.secret,
    );
    return {
      versionId: version.id,
      userId: params.userId,
      subjectEmail: params.subjectEmail,
      ipAddress: params.ipAddress,
      ipSource: params.ipSource,
      userAgent: params.userAgent,
      sessionId: params.sessionId,
      contentSha256,
      proofHmac,
      acceptedAt: params.acceptedAt,
    };
  });
}
