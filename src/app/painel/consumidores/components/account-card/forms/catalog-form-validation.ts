import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';

/** Resultado da validação exibida no painel do formulário de catálogo. */
export interface ValidationResult {
  readonly message: string;
  readonly tone: 'neutral' | 'success' | 'warning' | 'error';
  readonly price?: string;
}

function getHardwareValidation(
  productName: string,
  serialNumber: string,
  price: number | null,
  hasStock: boolean,
): ValidationResult {
  if (!hasStock) {
    return {
      message: `❌ Estoque Indisponível: Você não possui nenhum totem "${productName}" em seu estoque consignado. Solicite uma remessa ao seu Gestor Distribuidor antes de vincular.`,
      tone: 'error',
    };
  }
  if (!serialNumber.trim()) {
    return {
      message: `⚠️ Hardware Khroma (${productName}): Selecione o Número de Série (S/N) disponível em seu estoque para vincular.`,
      tone: 'warning',
    };
  }
  if (price === null) {
    return {
      message: `❌ Erro de Habilitação: O equipamento "${productName}" não possui preço de licença vigente cadastrado pelo Suporte. Não pode ser habilitado.`,
      tone: 'error',
    };
  }
  return {
    message: `✅ Equipamento Validado com Sucesso! Tipo: Hardware Khroma | Modelo: ${productName} | S/N: ${serialNumber.trim()}. Pronto para vincular à conta e solicitar a 1ª licença!`,
    tone: 'success',
    price: formatMoney(price),
  };
}

function getServiceValidation(productName: string, price: number | null): ValidationResult {
  if (price === null) {
    return {
      message: `❌ Erro: O serviço "${productName}" não possui preço de licença cadastrado pelo Suporte.`,
      tone: 'error',
    };
  }
  return {
    message: `✅ Serviço Validado! Tipo: Serviço/Licença Khroma | Modelo: ${productName} (${formatMoney(price)}/mês). Pronto para habilitação!`,
    tone: 'success',
    price: formatMoney(price),
  };
}

/** Validação do item selecionado: estoque, S/N e preço vigente. */
export function computeValidation(
  selectedProduct: ProductOptionDto | undefined,
  serialNumberInput: string,
  isHardware: boolean,
  hasStock: boolean,
): ValidationResult {
  if (!selectedProduct) {
    return {
      message: 'Selecione um equipamento ou serviço para iniciar a validação.',
      tone: 'neutral',
    };
  }

  const productName = selectedProduct.name;
  const productCurrentPrice = selectedProduct.currentPrice;

  if (isHardware) {
    return getHardwareValidation(productName, serialNumberInput, productCurrentPrice, hasStock);
  }

  return getServiceValidation(productName, productCurrentPrice);
}
