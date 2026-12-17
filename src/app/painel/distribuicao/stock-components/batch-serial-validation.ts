import { normalizeSerialNumber } from '@/modules/equipment/domain/batch-serial-dedup-rules';

export function validateBatchSerials({
  filledSerials,
  existingSerials,
}: {
  readonly filledSerials: readonly string[];
  readonly existingSerials: readonly string[];
}): string | null {
  const existingSet = new Set(existingSerials.map(normalizeSerialNumber));
  const seenNew = new Set<string>();

  for (const raw of filledSerials) {
    const serial = normalizeSerialNumber(raw);
    if (!serial) continue;
    if (existingSet.has(serial)) {
      return `Número de série já cadastrado neste lote: ${serial}`;
    }
    if (seenNew.has(serial)) {
      return `Número de série duplicado entre os novos campos: ${serial}`;
    }
    seenNew.add(serial);
  }
  return null;
}
