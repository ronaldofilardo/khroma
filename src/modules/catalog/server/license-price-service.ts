import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';

/**
 * Criação avulsa de preço de licença desativada em favor da tabela versionada
 * global de comodato (24/36/48 meses) em "Alterar Comodato".
 */
export async function createLicensePrice(session: Session, rawInput?: unknown): Promise<never> {
  assertAuthorized(session, 'config:license-price:manage');
  void rawInput;
  throw new ValidationError(
    'Alteração avulsa de preço desativada. Utilize a tabela versionada em "Alterar Comodato".',
  );
}
