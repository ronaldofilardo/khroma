type ServiceCategoryDefinition = {
  readonly id: string;
  readonly label: string;
  readonly codes: readonly string[];
};

type ServiceCategoryGroup<T extends { readonly code: string }> = {
  readonly id: string;
  readonly label: string;
  readonly services: readonly T[];
};

const SERVICE_CATEGORIES: readonly ServiceCategoryDefinition[] = [
  { id: 'acesso-identificacao', label: '1. Controle de Acesso & Identificação', codes: ['KMS-0102', 'KMS-0107', 'KMS-0109'] },
  { id: 'monitoramento-veicular', label: '2. Monitoramento Veicular', codes: ['KMS-0106', 'KMS-0108', 'KMS-0115'] },
  { id: 'vigilancia-perimetral', label: '3. Vigilância & Segurança Perimetral', codes: ['KMS-0104', 'KMS-0105', 'KMS-0114'] },
  { id: 'analytics-inteligencia', label: '4. Analytics & Inteligência Visual', codes: ['KMS-0110', 'KMS-0111', 'KMS-0112'] },
  { id: 'personalizacao-plataforma', label: '5. Personalização & Plataforma', codes: ['KMS-0101'] },
] as const;

export const FALLBACK_CATEGORY = { id: 'outros', label: 'Outros Serviços' } as const;

const CODE_TO_CATEGORY_ID = new Map<string, string>(
  SERVICE_CATEGORIES.flatMap((category) => category.codes.map((code) => [code, category.id] as const)),
);

function resolveServiceCategoryId(code: string): string {
  return CODE_TO_CATEGORY_ID.get(code) ?? FALLBACK_CATEGORY.id;
}

export function groupServicesByCategory<T extends { readonly code: string }>(
  services: readonly T[],
): ServiceCategoryGroup<T>[] {
  const buckets = new Map<string, T[]>();

  for (const service of services) {
    const categoryId = resolveServiceCategoryId(service.code);
    const list = buckets.get(categoryId) ?? [];
    list.push(service);
    buckets.set(categoryId, list);
  }

  const ordered = SERVICE_CATEGORIES.flatMap((category) => {
    const grouped = buckets.get(category.id);
    return grouped && grouped.length > 0 ? [{ id: category.id, label: category.label, services: grouped }] : [];
  });

  const others = buckets.get(FALLBACK_CATEGORY.id);
  if (others && others.length > 0) {
    ordered.push({ id: FALLBACK_CATEGORY.id, label: FALLBACK_CATEGORY.label, services: others });
  }
  return ordered;
}
