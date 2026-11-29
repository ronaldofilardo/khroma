const VALID_DDDS = new Set([
  '11', '12', '13', '14', '15', '16', '17', '18', '19',
  '21', '22', '24', '27', '28',
  '31', '32', '33', '34', '35', '37', '38',
  '41', '42', '43', '44', '45', '46', '47', '48', '49',
  '51', '53', '54', '55',
  '61', '62', '63', '64', '65', '66', '67', '68', '69',
  '71', '73', '74', '75', '77', '79',
  '81', '82', '83', '84', '85', '86', '87', '88', '89',
  '91', '92', '93', '94', '95', '96', '97', '98', '99',
]);

/** Extrai o DDD de um telefone brasileiro nos formatos nacionais e E.164. */
export function extractDddFromPhone(phone: string): string | null {
  const digits = phone.replace(/\D/g, '');
  let candidate = '';
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    candidate = digits.slice(2, 4);
  } else if (digits.length === 10 || digits.length === 11) {
    candidate = digits.slice(0, 2);
  }
  return VALID_DDDS.has(candidate) ? candidate : null;
}

/** Normaliza o telefone para formato canônico E.164 brasileiro (+55...). */
export function normalizePhoneE164(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.startsWith('55') && (digits.length === 12 || digits.length === 13)) {
    return `+${digits}`;
  }
  if (digits.length === 10 || digits.length === 11) {
    return `+55${digits}`;
  }
  return phone.trim();
}

/** Verifica se um lead é duplicado dentro de uma janela temporal (em horas). */
export function isDuplicateLead(
  lastCreatedAt: Date,
  now: Date = new Date(),
  windowHours = 24,
): boolean {
  const diffMs = Math.abs(now.getTime() - lastCreatedAt.getTime());
  return diffMs <= windowHours * 60 * 60 * 1000;
}
