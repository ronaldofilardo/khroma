export function validateBatchSerials({
  filledSerials,
  existingSerials,
}: {
  readonly filledSerials: readonly string[];
  readonly existingSerials: readonly string[];
}): string | null {
  const existingSet = new Set(existingSerials.map((serial) => serial.trim()));
  const seenNew = new Set<string>();

  for (const raw of filledSerials) {
    const serial = raw.trim();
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
