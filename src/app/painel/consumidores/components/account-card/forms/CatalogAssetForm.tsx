'use client';

import type { FC, FormEvent } from 'react';
import { useActionState } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import { createContractItemAction } from '@/app/painel/consumidores/actions';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { CatalogFormData } from '@/app/painel/consumidores/types/account-card';
import { ValidationPanel } from '../ValidationPanel';
import { ServiceCheckboxList } from '../ServiceCheckboxList';
import { formatMoney } from '@/app/painel/consumidores/utils/formatters';
import { INPUT_CLASS } from '../constants';

interface CatalogAssetFormProps {
  readonly accountId: string;
  readonly products: readonly ProductOptionDto[];
  readonly parentEquipments?: readonly {
    readonly id: string;
    readonly description: string;
    readonly productLabel: string;
    readonly serialNumber?: string | null;
  }[];
  readonly selectedProductId: string;
  readonly onProductChange: (productId: string) => void;
  readonly serialNumberInput: string;
  readonly onSerialNumberChange: (value: string) => void;
  readonly descriptionInput: string;
  readonly onDescriptionChange: (value: string) => void;
  readonly selectedServiceIds: string[];
  readonly onServiceIdsChange: (ids: string[]) => void;
  readonly onSubmit: (data: CatalogFormData) => void;
  readonly hasCrmService?: boolean;
  readonly disabled?: boolean;
}

interface ValidationResult {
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
    message: `✅ Equipamento Validado com Sucesso! Tipo: Hardware Khroma | Modelo: ${productName} | S/N: ${serialNumber.trim()}. Pronto para ser habilitado imediatamente!`,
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

function computeValidation(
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

/* eslint-disable complexity, max-lines-per-function */
export const CatalogAssetForm: FC<CatalogAssetFormProps> = ({
  accountId,
  products,
  parentEquipments = [],
  selectedProductId,
  onProductChange,
  serialNumberInput,
  onSerialNumberChange,
  descriptionInput,
  onDescriptionChange,
  selectedServiceIds,
  onServiceIdsChange,
  onSubmit,
  hasCrmService = false,
  disabled = false,
}) => {
  const [state, , pending] = useActionState(createContractItemAction, initialFormState);

  const selectedProduct = products.find((product) => product.id === selectedProductId);
  const isHardware = selectedProduct?.isHardware ?? false;
  const associatedServices = (selectedProduct?.associatedServices ?? []).filter(
    (srv) => srv.code !== 'KMS-0101',
  );
  const generalServices = products.filter((product) => !product.isHardware);
  const availableHardwareProducts = products.filter(
    (product) => product.isHardware && (product.availableSerials?.length ?? 0) > 0,
  );
  const hasInstalledEquipments = parentEquipments.length > 0;

  const hardwarePrice = selectedProduct?.currentPrice ?? 0;
  const servicesPrice = selectedServiceIds.reduce((sum, serviceId) => {
    const foundProduct = products.find((product) => product.id === serviceId);
    return sum + (foundProduct?.currentPrice ?? 0);
  }, 0);
  const crmSoftwareFee = (!hasCrmService && isHardware) ? 39 : 0;
  const totalMonthlyEstimate = hardwarePrice + servicesPrice + crmSoftwareFee;

  const availableSerials = selectedProduct?.availableSerials ?? [];
  const hasHardwareStock = !isHardware || availableSerials.length > 0;

  const validation = computeValidation(
    selectedProduct,
    serialNumberInput,
    isHardware,
    hasHardwareStock,
  );

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const formData = new FormData(event.currentTarget);
    onSubmit({
      consumerAccountId: accountId,
      productId: formData.get('productId') as string,
      description: formData.get('description') as string,
      serialNumber: formData.get('serialNumber') as string,
      serviceIds: formData.getAll('serviceIds') as string[],
      status: (formData.get('status') as 'LIGADO' | 'DESLIGADO') ?? 'LIGADO',
      parentItemId: (formData.get('parentItemId') as string) || undefined,
    });
  };

  return (
    <form onSubmit={handleSubmit} className="flex flex-col gap-4">
      <input type="hidden" name="consumerAccountId" value={accountId} />

      <div>
        <Label htmlFor={`modal-asset-product-${accountId}`}>
          Produto / Serviço do Catálogo
        </Label>
        <select
          id={`modal-asset-product-${accountId}`}
          name="productId"
          required
          value={selectedProductId}
          onChange={(changeEvent) => onProductChange(changeEvent.target.value)}
          disabled={disabled}
          className={INPUT_CLASS}
        >
          <option value="">
            {hasInstalledEquipments
              ? 'Selecione um equipamento ou serviço…'
              : 'Selecione um equipamento em estoque…'}
          </option>
          {availableHardwareProducts.length > 0 && (
            <optgroup label="Equipamentos Homologados em Estoque">
              {availableHardwareProducts.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.code} — {product.name} ({product.availableSerials?.length} em estoque)
                </option>
              ))}
            </optgroup>
          )}
          {hasInstalledEquipments && generalServices.length > 0 && (
            <optgroup label="Serviços & Softwares Khroma">
              {generalServices.map((product) => (
                <option key={product.id} value={product.id}>
                  {product.code} — {product.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>
        {!hasInstalledEquipments && (
          <div className="mt-2 rounded-md border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-xs text-indigo-300">
            ℹ️ <strong>Equipamento Necessário:</strong> Este consumidor ainda não possui equipamentos instalados. Para vincular serviços e licenças Khroma, instale primeiro um equipamento físico homologado ou cadastre um equipamento Não-Khroma.
          </div>
        )}
        {availableHardwareProducts.length === 0 && (
          <div className="mt-2 flex flex-col sm:flex-row sm:items-center justify-between gap-2 rounded-md border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-300">
            <span>Você não possui totens físicos em estoque consignado.</span>
            <a
              href="/painel/equipamentos"
              className="font-bold underline hover:text-amber-200 transition-colors self-start sm:self-auto"
            >
              Pedir Remessa ao Gestor / Suporte →
            </a>
          </div>
        )}
        <FieldError message={state.fieldErrors?.['productId']?.[0]} />
      </div>

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <Label htmlFor={`modal-asset-desc-${accountId}`}>Identificação / Local do Ativo</Label>
          <input
            id={`modal-asset-desc-${accountId}`}
            name="description"
            required
            value={descriptionInput}
            onChange={(changeEvent) => onDescriptionChange(changeEvent.target.value)}
            placeholder="Ex: Portaria Principal — Totem 01"
            disabled={disabled}
            className={INPUT_CLASS}
          />
          <FieldError message={state.fieldErrors?.['description']?.[0]} />
        </div>

        <div>
          <Label htmlFor={`modal-asset-sn-${accountId}`}>
            Número de Série (S/N) {isHardware ? '(Obrigatório — Em Estoque)' : '(Opcional)'}
          </Label>
          {isHardware ? (
            availableSerials.length > 0 ? (
              <select
                id={`modal-asset-sn-${accountId}`}
                name="serialNumber"
                required
                value={serialNumberInput}
                onChange={(changeEvent) => onSerialNumberChange(changeEvent.target.value)}
                disabled={disabled}
                className={`${INPUT_CLASS} font-mono`}
              >
                <option value="">Selecione o S/N no seu estoque consignado...</option>
                {availableSerials.map((record) => (
                  <option key={record.serialNumber} value={record.serialNumber}>
                    {record.serialNumber} {record.batchCode ? `(Lote: ${record.batchCode})` : ''}
                  </option>
                ))}
              </select>
            ) : (
              <div className="rounded border border-amber-500/40 bg-amber-500/10 p-2 text-xs text-amber-500 dark:text-amber-400 font-semibold">
                ⚠️ Nenhum totem deste modelo em estoque consignado. Solicite ao Distribuidor.
              </div>
            )
          ) : (
            <input
              id={`modal-asset-sn-${accountId}`}
              name="serialNumber"
              value={serialNumberInput}
              onChange={(changeEvent) => onSerialNumberChange(changeEvent.target.value)}
              placeholder="Opcional para serviços"
              disabled={disabled}
              className={INPUT_CLASS}
            />
          )}
          <FieldError message={state.fieldErrors?.['serialNumber']?.[0]} />
        </div>
      </div>

      <ValidationPanel
        message={validation.message}
        tone={validation.tone}
        price={validation.price}
      />

      {!isHardware && selectedProduct && parentEquipments.length > 0 && (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs">
          <Label htmlFor={`modal-asset-parent-${accountId}`}>
            Vincular este Serviço a um Equipamento da Conta (Opcional)
          </Label>
          <select
            id={`modal-asset-parent-${accountId}`}
            name="parentItemId"
            disabled={disabled}
            className={`${INPUT_CLASS} mt-1`}
          >
            <option value="">Serviço Avulso (sem equipamento pai vinculado)</option>
            {parentEquipments.map((parent) => (
              <option key={parent.id} value={parent.id}>
                {parent.description} ({parent.productLabel}) {parent.serialNumber ? `— S/N: ${parent.serialNumber}` : ''}
              </option>
            ))}
          </select>
          <p className="mt-1.5 text-[11px] text-[var(--text-muted)]">
            Permite acoplar a licença deste serviço Khroma diretamente a um Totem Khroma ou Equipamento de Terceiros existente.
          </p>
        </div>
      )}

      {isHardware && selectedProduct && (
        <div className="rounded-lg border border-[var(--border-default)] bg-[var(--surface-inset)] p-3 text-xs flex flex-col gap-2.5">
          {hasCrmService ? (
            <div className="rounded border border-emerald-500/30 bg-emerald-500/10 p-2 text-emerald-400 text-xs flex items-center justify-between">
              <span className="font-semibold">✓ Licença de Uso do CRM / App Khroma</span>
              <span className="text-[11px] font-mono font-bold">R$ 39,00/mês (Ativa na Conta)</span>
            </div>
          ) : (
            <div className="rounded border border-indigo-500/30 bg-indigo-500/10 p-2.5 text-indigo-300 text-xs flex items-center justify-between">
              <div>
                <span className="font-bold block text-[var(--text-primary)]">🛡️ Licença de Uso do CRM / App Khroma (Obrigatória)</span>
                <span className="text-[10px] text-[var(--text-secondary)]">Ativação automática na conta deste condomínio no 1º equipamento.</span>
              </div>
              <span className="font-mono font-bold text-emerald-400 whitespace-nowrap">+ R$ 39,00/mês</span>
            </div>
          )}

          <div className="flex items-center justify-between pb-2 border-b border-[var(--border-subtle)]">
            <span className="font-semibold text-[var(--text-primary)]">
              ⚡ Cardápio de Serviços Adicionais Homologados (Opcional):
            </span>
            <span className="text-[10px] text-[var(--text-muted)] font-medium">
              {selectedServiceIds.length} selecionado(s)
            </span>
          </div>

          {associatedServices.length === 0 ? (
            <p className="mt-2.5 text-[11px] text-[var(--text-muted)] italic">
              Este equipamento não possui serviços adicionais opcionais homologados no cardápio pelo Suporte.
            </p>
          ) : (
            <ServiceCheckboxList
              services={associatedServices}
              selectedIds={selectedServiceIds}
              onChange={onServiceIdsChange}
              label="Serviços Homologados"
            />
          )}

          {totalMonthlyEstimate > 0 && (
            <div className="mt-2.5 pt-2 border-t border-[var(--border-subtle)] flex items-center justify-between font-medium">
              <span className="text-[var(--text-secondary)]">Total Mensal do Equipamento + Serviços:</span>
              <span className="font-mono font-bold text-emerald-400 text-sm">
                {formatMoney(totalMonthlyEstimate)}/mês
              </span>
            </div>
          )}
        </div>
      )}

      <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
        <input
          type="checkbox"
          name="status"
          value="LIGADO"
          defaultChecked
          disabled={disabled}
          className="rounded border-[var(--border-default)] accent-[var(--color-primary)]"
        />
        <span>Ativar licença imediatamente (1ª licença cheia à vista, depois mensal)</span>
      </label>

      <FormFeedback ok={state.ok} message={state.message} />

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
        <Button type="button" variant="outline" onClick={() => {}} disabled={disabled || pending}>
          Cancelar
        </Button>
        <Button type="submit" disabled={disabled || pending || (isHardware && !hasHardwareStock)}>
          {pending ? 'Vinculando…' : '+ Vincular à Conta'}
        </Button>
      </div>
    </form>
  );
};
/* eslint-enable complexity, max-lines-per-function */