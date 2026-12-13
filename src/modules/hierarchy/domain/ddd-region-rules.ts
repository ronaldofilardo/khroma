const DDD_PREFIX_GROUP: Readonly<Record<string, string>> = {
  '1': 'SP (Capital/Interior)',
  '2': 'RJ / ES',
  '3': 'MG',
  '4': 'PR / SC',
  '5': 'RS',
  '6': 'Centro-Oeste / Norte',
  '7': 'BA / SE',
  '8': 'Nordeste (PE/CE/PB/RN/AL/PI)',
  '9': 'Norte / MA',
};

/** Extrai o DDD (2 dígitos) a partir do telefone cadastrado, removendo DDI 55 quando presente. */
export function extractPhoneDdd(phone: string | null | undefined): string | null {
  if (!phone) return null;
  const digits = phone.replace(/\D/g, '');
  const local = digits.startsWith('55') && digits.length >= 12 ? digits.slice(2) : digits;
  if (local.length < 10) return null;
  const ddd = local.slice(0, 2);
  const numeric = Number(ddd);
  return numeric >= 11 && numeric <= 99 ? ddd : null;
}

/** Rótulo regional derivado unicamente do DDD do telefone. */
export function resolveDddRegionLabel(ddd: string | null): string {
  if (!ddd) return 'Sem DDD';
  const group = DDD_PREFIX_GROUP[ddd.charAt(0)];
  return group ? `DDD ${ddd} · ${group}` : `DDD ${ddd}`;
}
