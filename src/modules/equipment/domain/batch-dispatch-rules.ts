export type BatchDispatchEntry = {
  readonly requestId: string;
  readonly serialNumbers: readonly string[];
};

export function sortBatchDispatchEntries<T extends BatchDispatchEntry>(
  entries: readonly T[],
): T[] {
  return [...entries].sort((first, second) => first.requestId.localeCompare(second.requestId));
}

export function validateBatchDispatchEntries(entries: readonly BatchDispatchEntry[]): {
  readonly valid: boolean;
  readonly error?: string;
} {
  if (entries.length === 0) {
    return { valid: false, error: 'Selecione ao menos um pedido com seriais para despachar em lote.' };
  }

  const seenRequests = new Set<string>();
  const seenSerials = new Set<string>();

  for (const entry of entries) {
    if (!entry.requestId.trim()) {
      return { valid: false, error: 'Pedido inválido na seleção em lote.' };
    }
    if (seenRequests.has(entry.requestId)) {
      return { valid: false, error: 'Há pedidos duplicados na seleção em lote.' };
    }
    seenRequests.add(entry.requestId);

    const uniqueSerials = [...new Set(entry.serialNumbers.map((serial) => serial.trim()).filter(Boolean))];
    if (uniqueSerials.length === 0) {
      return { valid: false, error: 'Cada pedido selecionado deve possuir ao menos um S/N.' };
    }
    for (const serial of uniqueSerials) {
      if (seenSerials.has(serial)) {
        return { valid: false, error: `O S/N ${serial} está atribuído a mais de um pedido no lote.` };
      }
      seenSerials.add(serial);
    }
  }

  return { valid: true };
}
