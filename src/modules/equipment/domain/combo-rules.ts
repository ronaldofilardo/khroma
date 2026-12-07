type AssembleComboCheckInput = {
  readonly parentSerial: string;
  readonly componentSerials: readonly string[];
  readonly parentStatus: string;
  readonly parentDistributorId: string | null;
};

export function validateComboAssembly(check: AssembleComboCheckInput): {
  readonly valid: boolean;
  readonly error?: string;
} {
  const cleanParent = check.parentSerial.trim();
  if (!cleanParent) return { valid: false, error: 'Número de série do equipamento principal é obrigatório.' };
  if (check.parentStatus !== 'ESTOQUE_GESTOR') {
    return { valid: false, error: 'O equipamento deve estar disponível em estoque do distribuidor.' };
  }
  if (!check.parentDistributorId) {
    return { valid: false, error: 'Equipamento sem distribuidor associado.' };
  }
  if (!check.componentSerials || check.componentSerials.length === 0) {
    return { valid: false, error: 'Adicione ao menos um componente (ex: câmera) à personalização.' };
  }

  const seen = new Set<string>();
  seen.add(cleanParent);

  for (const rawComp of check.componentSerials) {
    const componentSerial = rawComp.trim();
    if (!componentSerial) return { valid: false, error: 'Serial de componente não pode ser vazio.' };
    if (seen.has(componentSerial)) {
      return { valid: false, error: `Serial duplicado ou idêntico ao equipamento principal: ${componentSerial}` };
    }
    seen.add(componentSerial);
  }

  return { valid: true };
}

export function validateComboReceiptVerification(
  expectedSerials: readonly string[],
  scannedSerials: readonly string[],
): { readonly verified: boolean; readonly missingSerials: readonly string[]; readonly unexpectedSerials: readonly string[] } {
  const expectedSet = new Set(expectedSerials.map((serial) => serial.trim()));
  const scannedSet = new Set(scannedSerials.map((serial) => serial.trim()));

  const missingSerials = [...expectedSet].filter((serial) => !scannedSet.has(serial));
  const unexpectedSerials = [...scannedSet].filter((serial) => !expectedSet.has(serial));

  return {
    verified: missingSerials.length === 0 && unexpectedSerials.length === 0,
    missingSerials,
    unexpectedSerials,
  };
}
