export type DistributionActor = 'SUPORTE' | 'FORNECEDOR' | 'GESTOR';

export type ParticipationRule = {
  readonly actor: DistributionActor;
  readonly role: string;
  /** Percentual legado de referência (0–100). */
  readonly sharePercent: number;
  /** Valor absoluto em R$ por licença para atores fixos (Fornecedores). */
  readonly shareAmount?: number;
  /** FORNECEDOR: empresa responsável vinculada ao produto. */
  readonly companyId?: string | null;
  /** Rótulo de apresentação (nome do Fornecedor, por exemplo). */
  readonly label?: string;
};

export type BaseContribution = {
  readonly reportId: string;
  /** Integrador dono do relatório de fechamento. */
  readonly organizationId: string;
  /** Carteira regional (relatório sem gestor é custódia do SUPORTE, D-04). */
  readonly managerId: string | null;
  readonly managerName?: string | null;
  /** Percentual cadastrado no Gestor (`Organization.commissionPercent`). */
  readonly managerCommissionPercent?: number;
  readonly licenseCount: number;
  /** Unidades efetivas ponderadas (pro-rata no 2º ciclo, cheia nos demais). */
  readonly effectiveLicenseUnits?: number;
  readonly amount: number;
};

export type DistributionLineDraft = {
  readonly actor: DistributionActor;
  readonly role: string;
  readonly actorOrgId: string | null;
  readonly actorCompanyId: string | null;
  readonly sharePercent: number;
  /** Parcela da base que originou o valor (total do produto ou da carteira). */
  readonly baseAmount: number;
  readonly amount: number;
  readonly description: string;
};

export type DistributionComputation = {
  readonly baseAmount: number;
  readonly licenseCount: number;
  readonly reportCount: number;
  readonly lines: readonly DistributionLineDraft[];
};

export type ValidationResult =
  | { readonly ok: true; readonly rules: readonly ParticipationRule[] }
  | { readonly ok: false; readonly reason: string };
