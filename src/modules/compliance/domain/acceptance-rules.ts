/**
 * Cálculo de versões pendentes e relatório de aceites por perfil.
 * Funções puras, sem acesso a banco.
 */
import type { UserRole } from '@/server/session';
import { getRequiredDocumentTypesForUser } from './acceptance-policy-rules';

export interface CurrentLegalVersion {
  readonly id: string;
  readonly type: string;
  readonly title: string;
  readonly version: string;
  readonly content: string;
}

export interface AcceptanceReportUser {
  readonly id: string;
  readonly fullName: string;
  readonly email: string;
  readonly role: UserRole;
  readonly organizationName: string;
  readonly hasManager?: boolean;
}

export interface AcceptanceReportRow extends Omit<AcceptanceReportUser, 'id' | 'hasManager'> {
  readonly userId: string;
  readonly pendingTypes: readonly string[];
}

export function getPendingVersions(
  current: readonly CurrentLegalVersion[],
  acceptedIds: ReadonlySet<string>,
): CurrentLegalVersion[] {
  return current.filter((version) => !acceptedIds.has(version.id));
}

/** Pendentes que o usuário não confirmou no envio: o texto mudou depois que ele leu. */
export function getUnconfirmedVersionIds(
  pending: readonly CurrentLegalVersion[],
  submittedIds: readonly string[],
): string[] {
  const submitted = new Set(submittedIds);
  return pending.filter((version) => !submitted.has(version.id)).map((version) => version.id);
}

export function buildAcceptanceReportRows(
  users: readonly AcceptanceReportUser[],
  current: readonly CurrentLegalVersion[],
  acceptances: readonly { readonly userId: string | null; readonly versionId: string }[],
): AcceptanceReportRow[] {
  return users.map(({ id, hasManager = false, ...user }) => {
    const required = new Set<string>(getRequiredDocumentTypesForUser(user.role, hasManager));
    const accepted = new Set(
      acceptances.filter((entry) => entry.userId === id).map((entry) => entry.versionId),
    );
    const pendingTypes = current
      .filter((version) => required.has(version.type) && !accepted.has(version.id))
      .map((version) => version.type);
    return { ...user, userId: id, pendingTypes };
  });
}
