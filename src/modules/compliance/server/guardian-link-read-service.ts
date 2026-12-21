import { executeTenantTransaction } from '@/server/tenant-transaction';
import { assertAuthorized } from '@/server/authorize';
import { ForbiddenError } from '@/server/errors';
import { decryptField } from '@/lib/encrypt';
import { maskDocument } from '@/lib/mask';
import type { Session } from '@/server/session';
import {
  resolveGuardianLinkStage,
  type GuardianLinkStage,
} from '../domain/guardian-link-rules';

export interface GuardianLinkDto {
  readonly id: string;
  readonly minorFullName: string;
  readonly minorDocumentMasked: string | null;
  readonly guardianFullName: string;
  readonly guardianDocumentMasked: string | null;
  readonly relation: string;
  readonly active: boolean;
  readonly verifiedAt: Date | null;
  readonly createdAt: Date;
  readonly stage: GuardianLinkStage;
}

function safeMask(encrypted: string | null): string | null {
  if (!encrypted) return null;
  return maskDocument(decryptField(encrypted));
}

/** Lista vínculos de responsáveis legais com documentos sempre mascarados (LGPD). */
export async function listGuardianLinks(session: Session): Promise<GuardianLinkDto[]> {
  assertAuthorized(session, 'compliance:manage');
  if (session.scope !== 'SUPORTE') {
    throw new ForbiddenError('Acesso exclusivo do SUPORTE.');
  }

  return executeTenantTransaction(session, 'compliance:manage', async (tx) => {
    const rows = await tx.guardianLink.findMany({
      orderBy: { createdAt: 'desc' },
      take: 100,
      select: {
        id: true,
        minorFullName: true,
        minorDocumentEncrypted: true,
        guardianFullName: true,
        guardianDocumentEncrypted: true,
        relation: true,
        active: true,
        verifiedAt: true,
        createdAt: true,
      },
    });
    return rows.map((row) => ({
      id: row.id,
      minorFullName: row.minorFullName,
      minorDocumentMasked: safeMask(row.minorDocumentEncrypted),
      guardianFullName: row.guardianFullName,
      guardianDocumentMasked: safeMask(row.guardianDocumentEncrypted),
      relation: row.relation,
      active: row.active,
      verifiedAt: row.verifiedAt,
      createdAt: row.createdAt,
      stage: resolveGuardianLinkStage({ active: row.active, verifiedAt: row.verifiedAt }),
    }));
  });
}
