export function buildOrgStatsMaps(params: {
  readonly consumerCounts: readonly { readonly organizationId: string; readonly _count: { readonly _all: number } }[];
  readonly itemCounts: readonly {
    readonly organizationId: string;
    readonly status: string;
    readonly _count: { readonly _all: number };
  }[];
  readonly chargeSums: readonly {
    readonly organizationId: string;
    readonly _sum: { readonly totalAmount: { toString(): string } | null };
  }[];
}) {
  const consumersByOrg = new Map(params.consumerCounts.map((row) => [row.organizationId, row._count._all]));
  const licensesOnByOrg = new Map<string, number>();
  const licensesOffByOrg = new Map<string, number>();
  for (const row of params.itemCounts) {
    const target = row.status === 'LIGADO' ? licensesOnByOrg : licensesOffByOrg;
    target.set(row.organizationId, (target.get(row.organizationId) ?? 0) + row._count._all);
  }
  const billedByOrg = new Map(
    params.chargeSums.map((row) => [row.organizationId, Number(String(row._sum.totalAmount ?? 0))]),
  );
  return { consumersByOrg, licensesOnByOrg, licensesOffByOrg, billedByOrg };
}
