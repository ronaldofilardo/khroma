/**
 * Mascaramento de exibição (SB-17, R-38).
 * Operação de apresentação apenas. Não substitui criptografia em repouso.
 */

export function maskCpf(cpf: string): string {
  const digits = cpf.replace(/\D/g, '');
  if (digits.length !== 11) return '***';
  return `***.${digits.slice(3, 6)}.${digits.slice(6, 9)}-**`;
}

export function maskCnpj(cnpj: string): string {
  const digits = cnpj.replace(/\D/g, '');
  if (digits.length !== 14) return '***';
  return `**.${digits.slice(2, 5)}.${digits.slice(5, 8)}/****-**`;
}

export function maskDocument(document: string): string {
  const digits = document.replace(/\D/g, '');
  if (digits.length === 11) return maskCpf(digits);
  if (digits.length === 14) return maskCnpj(digits);
  return '***';
}

export function maskEmail(email: string): string {
  const [localPart, domain] = email.split('@');
  if (localPart === undefined || domain === undefined || localPart.length === 0) return '***';
  const visible = localPart.slice(0, 1);
  return `${visible}${'*'.repeat(Math.max(localPart.length - 1, 2))}@${domain}`;
}

export function maskPhone(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length < 8) return '***';
  return `(${digits.slice(0, 2)}) ****-${digits.slice(-4)}`;
}
