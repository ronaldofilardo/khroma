/**
 * Aceite de termos de uso e política de privacidade (Fase 4).
 * Gestores e integradores aceitam a versão VIGENTE para usar a plataforma.
 * Funções puras, sem acesso a banco.
 */
import type { UserRole } from '@/server/session';

export const REQUIRED_ACCEPTANCE_TYPES = ['TERMOS_DE_USO', 'POLITICA_PRIVACIDADE'] as const;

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
  readonly role: string;
  readonly organizationName: string;
}

export interface AcceptanceReportRow extends Omit<AcceptanceReportUser, 'id'> {
  readonly userId: string;
  readonly pendingTypes: readonly string[];
}

export function requiresAcceptance(role: UserRole): boolean {
  return role === 'GESTOR' || role === 'INTEGRADOR';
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
  return users.map(({ id, ...user }) => {
    const accepted = new Set(
      acceptances.filter((acceptance) => acceptance.userId === id).map((acceptance) => acceptance.versionId),
    );
    const pendingTypes = current
      .filter((version) => !accepted.has(version.id))
      .map((version) => version.type);
    return { ...user, userId: id, pendingTypes };
  });
}
