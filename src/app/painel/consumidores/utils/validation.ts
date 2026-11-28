import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ValidationResult } from '@/app/painel/consumidores/types/account-card';
import { formatMoney } from './formatters';

interface ValidationContext {
  readonly selectedProduct: ProductOptionDto | undefined;
  readonly serialNumberInput: string;
}

export function validateCatalogSelection(context: ValidationContext): ValidationResult {
  const { selectedProduct, serialNumberInput } = context;

  if (!selectedProduct) {
    return {
      message: 'Selecione um equipamento ou serviço para iniciar a validação.',
      tone: 'neutral',
    };
  }

  const isHardware = selectedProduct.isHardware ?? false;
  const snTrimmed = serialNumberInput.trim();

  if (isHardware) {
    if (!snTrimmed) {
      return {
        message: `⚠️ Hardware Khroma (${selectedProduct.name}): Digite o Número de Série (S/N) para validar e liberar a habilitação.`,
        tone: 'warning',
      };
    }

    if (snTrimmed.length < 3) {
      return {
        message: '⚠️ Número de Série (S/N) deve conter ao menos 3 caracteres.',
        tone: 'warning',
      };
    }

    if (selectedProduct.currentPrice === null) {
      return {
        message: `❌ Erro de Habilitação: O equipamento "${selectedProduct.name}" não possui preço de licença vigente cadastrado pelo Suporte. Não pode ser habilitado.`,
        tone: 'error',
      };
    }

    return {
      message: `✅ Equipamento Validado com Sucesso! Tipo: Hardware Khroma | Modelo: ${selectedProduct.name} | S/N: ${snTrimmed}. Pronto para ser habilitado imediatamente!`,
      tone: 'success',
    };
  }

  if (selectedProduct.currentPrice === null) {
    return {
      message: `❌ Erro: O serviço "${selectedProduct.name}" não possui preço de licença cadastrado pelo Suporte.`,
      tone: 'error',
    };
  }

  return {
    message: `✅ Serviço Validado! Tipo: Serviço/Licença Khroma | Modelo: ${selectedProduct.name} (${formatMoney(selectedProduct.currentPrice)}/mês). Pronto para habilitação!`,
    tone: 'success',
  };
}

export function calculatePriceBreakdown(
  selectedProduct: ProductOptionDto | undefined,
  selectedServiceIds: readonly string[],
  products: readonly ProductOptionDto[],
): { readonly hardwarePrice: number; readonly servicesPrice: number; readonly totalMonthlyEstimate: number } {
  const hardwarePrice = selectedProduct?.currentPrice ?? 0;

  const servicesPrice = selectedServiceIds.reduce((sum, serviceId) => {
    const foundProduct = products.find((product) => product.id === serviceId);
    return sum + (foundProduct?.currentPrice ?? 0);
  }, 0);

  return {
    hardwarePrice,
    servicesPrice,
    totalMonthlyEstimate: hardwarePrice + servicesPrice,
  };
}

export function getValidationToneClasses(tone: ValidationResult['tone']): string {
  switch (tone) {
    case 'success':
      return 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300';
    case 'warning':
      return 'border-amber-500/30 bg-amber-500/10 text-amber-200';
    case 'error':
      return 'border-rose-500/30 bg-rose-500/10 text-rose-300';
    default:
      return 'border-[var(--border-default)] bg-[var(--surface-inset)] text-[var(--text-secondary)]';
  }
}