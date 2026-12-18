import type { AccountDto } from '@/app/painel/consumidores/dto';
import { summarizeAccountOperationalStatus } from './account-status-summary';

export type AccountListFilter = {
  readonly term: string;
  readonly pendingOnly: boolean;
};

/** Conta com algo exigindo ação do integrador ou do SUPORTE. */
export function isAccountPending(account: AccountDto): boolean {
  return summarizeAccountOperationalStatus(account).hasPending;
}

function normalize(value: string): string {
  return value
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/** Busca por nome (sem acento/caixa) e pendências primeiro, depois A–Z. */
export function filterAccounts(
  accounts: readonly AccountDto[],
  filter: AccountListFilter,
): readonly AccountDto[] {
  const term = normalize(filter.term.trim());
  return accounts
    .filter((account) => (filter.pendingOnly ? isAccountPending(account) : true))
    .filter((account) => term.length === 0 || normalize(account.name).includes(term))
    .sort(
      (left, right) =>
        Number(isAccountPending(right)) - Number(isAccountPending(left)) ||
        left.name.localeCompare(right.name, 'pt-BR'),
    );
}
