import {
  computeAcceptanceProofHmac,
  computeContentSha256,
} from '@/modules/compliance/domain/acceptance-proof-rules';
import {
  isSnapshotDocumentType,
  type CommercialSnapshotResult,
} from '@/modules/compliance/server/commercial-snapshot-builder';

interface AcceptanceProofInput {
  readonly versions: readonly { readonly id: string; readonly type?: string; readonly content: string }[];
  readonly userId: string;
  readonly subjectEmail: string;
  readonly sessionId: string;
  readonly ipAddress: string | null;
  readonly ipSource: string | null;
  readonly userAgent: string | null;
  readonly acceptedAt: Date;
  readonly secret: string;
  readonly snapshot?: CommercialSnapshotResult | null;
}

/** Monta os registros de aceite com hash do conteúdo, snapshot comercial e HMAC canônico. */
export function buildAcceptanceProofRecords(params: AcceptanceProofInput) {
  const acceptedAtIso = params.acceptedAt.toISOString();
  return params.versions.map((version) => {
    const useSnapshot =
      params.snapshot && version.type ? isSnapshotDocumentType(version.type) : false;
    const snapshotSha256 = useSnapshot && params.snapshot ? params.snapshot.snapshotSha256 : null;
    const commercialSnapshot =
      useSnapshot && params.snapshot ? params.snapshot.commercialSnapshot : undefined;
    const contentSha256 = computeContentSha256(version.content);
    const proofHmac = computeAcceptanceProofHmac(
      {
        userId: params.userId,
        sessionId: params.sessionId,
        versionId: version.id,
        contentSha256,
        acceptedAtIso,
        ipAddress: params.ipAddress,
        snapshotSha256,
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
      commercialSnapshot,
      snapshotSha256,
      proofHmac,
      acceptedAt: params.acceptedAt,
    };
  });
}
