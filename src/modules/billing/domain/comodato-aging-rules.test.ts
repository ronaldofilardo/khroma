import { describe, expect, it } from 'vitest';
import { buildAgingBuckets, classifyAgingBucket } from './comodato-aging-rules';

const REF_DATE = new Date('2026-12-26T12:00:00Z');

describe('comodato-aging-rules', () => {
  it.each([
    ['2026-12-30T12:00:00Z', 'a-vencer'],
    ['2026-12-26T12:00:00Z', 'a-vencer'],
    ['2026-12-10T12:00:00Z', '1-30'],
    ['2026-11-10T12:00:00Z', '31-60'],
    ['2026-10-10T12:00:00Z', '61-90'],
    ['2026-08-01T12:00:00Z', '90+'],
  ] as const)('classifies %s into bucket %s', (dueIso, expected) => {
    expect(classifyAgingBucket(new Date(dueIso), REF_DATE)).toBe(expected);
  });

  it('aggregates counts and rounded amounts across all five buckets', () => {
    const buckets = buildAgingBuckets(
      [
        { dueDate: new Date('2026-12-30T12:00:00Z'), amount: 100.1 },
        { dueDate: new Date('2026-12-15T12:00:00Z'), amount: 200.25 },
        { dueDate: new Date('2026-12-10T12:00:00Z'), amount: 50.05 },
        { dueDate: new Date('2026-08-01T12:00:00Z'), amount: 300 },
      ],
      REF_DATE,
    );

    expect(buckets).toHaveLength(5);
    expect(buckets[0]).toEqual({ key: 'a-vencer', label: 'A vencer', count: 1, amount: 100.1 });
    expect(buckets[1]).toEqual({ key: '1-30', label: '1–30 dias', count: 2, amount: 250.3 });
    expect(buckets[2]).toEqual({ key: '31-60', label: '31–60 dias', count: 0, amount: 0 });
    expect(buckets[4]).toEqual({ key: '90+', label: 'Acima de 90 dias', count: 1, amount: 300 });
  });
});
