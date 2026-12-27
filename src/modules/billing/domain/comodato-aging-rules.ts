import { roundAmount } from './decimal-rules';

export type AgingBucketKey = 'a-vencer' | '1-30' | '31-60' | '61-90' | '90+';

export type AgingBucketSummary = {
  readonly key: AgingBucketKey;
  readonly label: string;
  readonly count: number;
  readonly amount: number;
};

export type AgingInstallmentEntry = {
  readonly dueDate: Date;
  readonly amount: number;
};

const MS_PER_DAY = 86_400_000;

const BUCKET_META: readonly { readonly key: AgingBucketKey; readonly label: string }[] = [
  { key: 'a-vencer', label: 'A vencer' },
  { key: '1-30', label: '1–30 dias' },
  { key: '31-60', label: '31–60 dias' },
  { key: '61-90', label: '61–90 dias' },
  { key: '90+', label: 'Acima de 90 dias' },
];

export function classifyAgingBucket(dueDate: Date, referenceDate: Date): AgingBucketKey {
  const diffDays = Math.floor((referenceDate.getTime() - dueDate.getTime()) / MS_PER_DAY);
  if (diffDays <= 0) return 'a-vencer';
  if (diffDays <= 30) return '1-30';
  if (diffDays <= 60) return '31-60';
  if (diffDays <= 90) return '61-90';
  return '90+';
}

export function buildAgingBuckets(
  entries: readonly AgingInstallmentEntry[],
  referenceDate: Date,
): readonly AgingBucketSummary[] {
  const counts = new Map<AgingBucketKey, number>();
  const totals = new Map<AgingBucketKey, number>();

  for (const entry of entries) {
    const key = classifyAgingBucket(entry.dueDate, referenceDate);
    counts.set(key, (counts.get(key) ?? 0) + 1);
    totals.set(key, (totals.get(key) ?? 0) + entry.amount);
  }

  return BUCKET_META.map((meta) => ({
    key: meta.key,
    label: meta.label,
    count: counts.get(meta.key) ?? 0,
    amount: roundAmount(totals.get(meta.key) ?? 0),
  }));
}
