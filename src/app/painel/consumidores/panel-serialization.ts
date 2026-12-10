import type { AccountDto, PanelDto } from '@/app/painel/consumidores/dto';
import type {
  RawAvailableStock,
  RawPanel,
} from '@/app/painel/consumidores/raw-panel-types';
import { toAccountDto } from './account-serialization';
import { toProductDtos } from './product-serialization';
import { buildOpenRequestMap } from './open-request-mapping';
import { buildAccountActivation } from './activation-serialization';
import { applyAccountMargins } from './margin-serialization';

/** Conta tem item ligado com preço vigente e nenhuma cobrança da 1ª licença em curso. */
function canGenerateBoleto(
  rawAccountId: string,
  charges: RawPanel['charges'],
  items: AccountDto['items'],
): boolean {
  const hasAnyCharge = charges.some(
    (charge) => charge.consumerAccountId === rawAccountId && charge.status !== 'CANCELADA',
  );
  const hasEligibleItem = items.some(
    (asset) => asset.status === 'LIGADO' && asset.currentPrice !== null && !asset.isSystemManaged,
  );
  return !hasAnyCharge && hasEligibleItem;
}

/**
 * Serialização do painel bruto → `PanelDto` (Sprints C e D).
 * Contas, opções de produto com preço vigente, estoque e estado da 1ª licença.
 */
export function toPanelDto(
  raw: RawPanel,
  now: Date,
  availableStock: readonly RawAvailableStock[] = [],
): PanelDto {
  const products = toProductDtos(raw.products, now, availableStock);
  const serialsByProduct = new Map(
    products.map((product) => [product.id, product.availableSerials ?? []]),
  );
  const baseAccounts = raw.accounts.map((account) => toAccountDto(account, now));
  const openRequestByItem = buildOpenRequestMap(baseAccounts, raw.openRequests ?? []);
  const rawAccountById = new Map(raw.accounts.map((account) => [account.id, account]));

  const accounts: AccountDto[] = baseAccounts.map((account) => {
    const rawAccount = rawAccountById.get(account.id);
    const activation = buildAccountActivation(
      raw.charges,
      account.id,
      rawAccount?.activationSplit ?? true,
    );
    const mappedAccount: AccountDto = {
      ...account,
      ...activation,
      activationSplit: rawAccount?.activationSplit ?? true,
      canGenerateBoleto: canGenerateBoleto(account.id, raw.charges, account.items),
      items: account.items.map((asset) => ({
        ...asset,
        availableSerials: asset.productId ? (serialsByProduct.get(asset.productId) ?? []) : [],
        openRequest: openRequestByItem.get(asset.id) ?? null,
      })),
    };
    return applyAccountMargins(
      mappedAccount,
      raw.activeMargins ?? [],
      raw.marginDefault ?? null,
    );
  });

  return { accounts, products };
}
