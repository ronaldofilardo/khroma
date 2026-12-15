import { assertAuthorized } from '@/server/authorize';
import { ValidationError } from '@/server/errors';
import type { Session } from '@/server/session';
import { executeTenantTransaction } from '@/server/tenant-transaction';
import {
  upsertActiveMarginForProductsInTx,
  type UpsertMarginInput,
} from '@/modules/billing/server/integrator-margin-upsert-tx';

type ParsedMarginFormInput = {
  readonly marginPercent?: number;
  readonly includeProducts: boolean;
};

/** Lê os campos opcionais de margem do FormData. */
export function parseOptionalMarginInput(formData: FormData): ParsedMarginFormInput {
  const rawPercent = formData.get('marginPercent');
  const includeProducts = formData.get('includeProductsInMargin') !== 'false';

  if (rawPercent === null || String(rawPercent).trim() === '') {
    return { includeProducts };
  }
  const marginPercent = Number(String(rawPercent).replace(',', '.'));
  if (!Number.isFinite(marginPercent) || marginPercent < 0 || marginPercent > 999.99) {
    throw new ValidationError('Percentual de margem inválido (informe entre 0% e 999,99%).');
  }
  return { marginPercent: Number(marginPercent.toFixed(2)), includeProducts };
}

/** Trava os termos na 1ª inserção e aplica a margem travada nos produtos elegíveis. */
export async function upsertActiveMarginForProducts(
  session: Session,
  input: UpsertMarginInput,
): Promise<number> {
  assertAuthorized(session, 'margin:create');
  assertAuthorized(session, 'margin:activate');

  return executeTenantTransaction(session, 'margin:activate', (tx) =>
    upsertActiveMarginForProductsInTx(tx, session, input),
  );
}
