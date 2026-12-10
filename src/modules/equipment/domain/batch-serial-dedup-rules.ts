/** Normaliza número de série removendo espaços laterais e convertendo para maiúsculas. */
export function normalizeSerialNumber(rawSerial: string): string {
  return rawSerial.trim().toUpperCase();
}

export type SerialDedupResult = {
  readonly duplicates: readonly string[];
  readonly duplicateSet: ReadonlySet<string>;
};

/** Encontra todos os números de série repetidos (case-insensitive) entre grupos do lote. */
export function findDuplicateSerialEntries(
  serialLists: readonly (readonly string[])[],
): SerialDedupResult {
  const seen = new Set<string>();
  const duplicateSet = new Set<string>();
  const duplicates: string[] = [];

  for (const serialGroup of serialLists) {
    for (const rawSerial of serialGroup) {
      const normalized = normalizeSerialNumber(rawSerial);
      if (!normalized) continue;
      if (seen.has(normalized)) {
        if (!duplicateSet.has(normalized)) {
          duplicateSet.add(normalized);
          duplicates.push(normalized);
        }
        continue;
      }
      seen.add(normalized);
    }
  }

  return { duplicates, duplicateSet };
}

/** Retorna o primeiro número de série duplicado encontrado entre grupos, ou null. */
export function findFirstDuplicateSerial(serialLists: readonly (readonly string[])[]): string | null {
  const result = findDuplicateSerialEntries(serialLists);
  return result.duplicates[0] ?? null;
}
