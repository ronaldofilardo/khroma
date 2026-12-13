'use server';

import { authenticateRequest } from '@/server/authenticate';
import { translateErrorMessage } from '@/lib/error-translator';
import { listIntegratorAssets } from '@/modules/hierarchy/server/manager-assets-service';
import type { IntegratorAssetsSummaryDto } from '@/modules/hierarchy/server/integrator-assets-dto';

export type LoadAssetsResult =
  | { readonly ok: true; readonly data: IntegratorAssetsSummaryDto }
  | { readonly ok: false; readonly error: string };

export async function getIntegratorAssetsAction(
  integratorId: string,
): Promise<LoadAssetsResult> {
  try {
    const session = await authenticateRequest();
    const data = await listIntegratorAssets(session, integratorId);
    return { ok: true, data };
  } catch (error) {
    return { ok: false, error: translateErrorMessage(error) };
  }
}
