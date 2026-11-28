/**
 * Regras do painel do Integrador e consumidores finais (Sprints C e D, §6.4).
 * Domínio puro: nada de Prisma, UI ou servidor (R-05).
 *
 * - Conta do consumidor final: condomínio, empresa, indústria ou residência,
 *   com dia de vencimento de livre escolha do integrador (D-25, 1..31).
 * - Ativo vinculado é o fato gerador da licença. Só item LIGADO entra no
 *   faturamento que o integrador paga ao SUPORTE e é liberado para uso;
 *   DESLIGADO não é cobrado nem liberado.
 * - Ligar recusa quando o produto não tem preço vigente (Sprint D: "licença
 *   sem preço vigente é recusada").
 */

export const ACCOUNT_KINDS = ['CONDOMINIO', 'EMPRESA', 'INDUSTRIA', 'RESIDENCIA'] as const;
type AccountKind = (typeof ACCOUNT_KINDS)[number];

export const ASSET_STATUSES = ['LIGADO', 'DESLIGADO'] as const;
export type AssetStatus = (typeof ASSET_STATUSES)[number];

const ACCOUNT_KIND_LABELS: Readonly<Record<AccountKind, string>> = {
  CONDOMINIO: 'Condomínio',
  EMPRESA: 'Empresa',
  INDUSTRIA: 'Indústria',
  RESIDENCIA: 'Residência',
};

export function getAccountKindLabel(kind: string): string {
  return ACCOUNT_KIND_LABELS[kind as AccountKind] ?? kind;
}

/** Dia do mês do vencimento: inteiro de 1 a 31 (livre escolha, D-25). */
export function getDueDayValidationError(dueDay: number): string | null {
  if (!Number.isInteger(dueDay)) return 'O dia de vencimento deve ser um número inteiro.';
  if (dueDay < 1 || dueDay > 31) {
    return 'O dia de vencimento deve estar entre 1 e 31.';
  }
  return null;
}

/**
 * Ligar um ativo exige preço vigente do produto (fato gerador licenciável).
 * Item já LIGADO ou DESLIGADO no estado pedido é conflito de estado.
 */
export function getEnableValidationError(input: {
  readonly currentStatus: AssetStatus;
  readonly desiredStatus: AssetStatus;
  readonly hasCurrentPrice: boolean;
}): string | null {
  if (input.currentStatus === input.desiredStatus) {
    return input.desiredStatus === 'LIGADO'
      ? 'Este item já está licenciado (ligado).'
      : 'Este item já está desligado.';
  }
  if (input.desiredStatus === 'LIGADO' && !input.hasCurrentPrice) {
    return 'Licença recusada: o produto não tem preço vigente. Cadastre o preço no SUPORTE antes de ligar.';
  }
  return null;
}

type BillingLine = {
  readonly status: AssetStatus;
  /** Preço mensal vigente do produto; null quando não há preço vigente. */
  readonly currentPrice: number | null;
};

/**
 * Faturamento mensal do consumidor: soma somente dos itens LIGADO com preço
 * vigente. Itens LIGADO sem preço vigente ficam de fora (não é possível
 * apurar) e devem ser sinalizados em tela.
 */
export function getMonthlyBillingTotal(lines: readonly BillingLine[]): number {
  let total = 0;
  for (const line of lines) {
    if (line.status === 'LIGADO' && line.currentPrice !== null) {
      total += line.currentPrice;
    }
  }
  return Math.round(total * 100) / 100;
}

/**
 * Valor a ser pago mensalmente pelo consumidor (total contratado de produtos e serviços):
 * soma de todos os itens vinculados que possuem preço vigente, independente de estarem
 * temporariamente ligados ou desligados.
 */
export function getContractedMonthlyTotal(lines: readonly BillingLine[]): number {
  let total = 0;
  for (const line of lines) {
    if (line.currentPrice !== null) {
      total += line.currentPrice;
    }
  }
  return Math.round(total * 100) / 100;
}

/** Itens ligados cujo produto ficou sem preço vigente: precisam de atenção. */
export function getEnabledItemsWithoutPrice(lines: readonly BillingLine[]): number {
  return lines.filter((line) => line.status === 'LIGADO' && line.currentPrice === null).length;
}
