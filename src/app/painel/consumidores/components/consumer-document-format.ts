/** Formatação e identificação de CPF/CNPJ do formulário de consumidor. */

export function formatCpfCnpj(rawValue: string): string {
  const digits = rawValue.replace(/\D/g, '').slice(0, 14);
  if (digits.length <= 11) {
    return digits
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d)/, '$1.$2')
      .replace(/(\d{3})(\d{1,2})$/, '$1-$2');
  }
  return digits
    .replace(/^(\d{2})(\d)/, '$1.$2')
    .replace(/^(\d{2})\.(\d{3})(\d)/, '$1.$2.$3')
    .replace(/\.(\d{3})(\d)/, '.$1/$2')
    .replace(/(\d{4})(\d)/, '$1-$2');
}

export function getPersonBadge(digitsLen: number): string | null {
  if (digitsLen > 11) return '🏢 Pessoa Jurídica (CNPJ)';
  if (digitsLen === 11) return '🧑 Pessoa Física (CPF)';
  return null;
}
