'use client';

import { useState, type FC, type FormEvent } from 'react';
import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError, FormFeedback } from '@/design-system/primitives/form-feedback';
import type { FormState } from '@/lib/form-state';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { CatalogFormData } from '@/app/painel/consumidores/types/account-card';
import { CRM_APP_SERVICE_CODE } from '@/modules/contracts/domain/consumer-crm';
import { ActivationPriceSummary } from './ActivationPriceSummary';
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
  readonly actionState: FormState;
  readonly actionPending: boolean;
  readonly onCancel: () => void;
  readonly hasEligibleUse?: boolean;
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
  actionState: state,
  actionPending: pending,
  onCancel,
  hasEligibleUse = false,
  disabled = false,
}) => {
  const [activateNow, setActivateNow] = useState(true);
  const selectedProduct = products.find((product) => product.id === selectedProductId);
  const isHardware = selectedProduct?.isHardware ?? false;
  const associatedServices = (selectedProduct?.associatedServices ?? []).filter(
    (srv) => srv.code !== 'KMS-0101',
  );
  const generalServices = products.filter(
    (product) => !product.isHardware && product.code !== 'KMS-0101',
  );
  const availableHardwareProducts = products.filter(
    (product) => product.isHardware && (product.availableSerials?.length ?? 0) > 0,
  );
  const hasInstalledEquipments = parentEquipments.length > 0;

  const canActivateSelectedProduct =
    selectedProduct !== undefined && selectedProduct.currentPrice !== null;
  const productPrice = selectedProduct?.currentPrice ?? 0;
  const servicesPrice = isHardware && canActivateSelectedProduct
    ? [...new Set(selectedServiceIds)].reduce((sum, serviceId) => {
        const service = products.find((product) => product.id === serviceId);
        return service && service.code !== CRM_APP_SERVICE_CODE && !service.isHardware
          ? sum + (service.currentPrice ?? 0)
          : sum;
      }, 0)
    : 0;
  const hasNewEligibleUse = canActivateSelectedProduct;
  const crmLicensePrice =
    products.find((product) => product.code === CRM_APP_SERVICE_CODE)?.currentPrice ?? null;
  const crmLicenseAmount = hasEligibleUse
    ? 0
    : hasNewEligibleUse
      ? crmLicensePrice
      : 0;
  const totalMonthlyEstimate =
    crmLicenseAmount === null ? null : productPrice + servicesPrice + crmLicenseAmount;
  const dueAtActivation =
    activateNow && canActivateSelectedProduct ? totalMonthlyEstimate : 0;
  const crmLineDetail = hasEligibleUse
    ? 'A conta já possui uso ativo; não será cobrada novamente.'
    : hasNewEligibleUse
      ? crmLicenseAmount === null
        ? 'Preço vigente indisponível no catálogo.'
        : 'Incluída na primeira ativação elegível.'
      : 'Será aplicada ao ativar o primeiro item faturável.';
  const priceNotice = selectedProduct === undefined
    ? 'Selecione um produto para calcular o valor da ativação.'
    : !canActivateSelectedProduct
      ? 'Sem preço vigente: este item não pode ser ativado e não entra na cobrança.'
      : totalMonthlyEstimate === null
        ? 'Não foi possível calcular: a licença básica do CRM não tem preço vigente.'
        : !activateNow
          ? 'A ativação foi adiada. Nenhum valor será cobrado agora.'
          : 'A primeira cobrança considera o valor integral. Depois, a recorrência é mensal.';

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

        </div>
      )}

      <label className="flex items-center gap-2 text-xs font-semibold text-[var(--text-secondary)] cursor-pointer">
        <input
          type="checkbox"
          name="status"
          value="LIGADO"
          checked={activateNow}
          onChange={(event) => setActivateNow(event.target.checked)}
          disabled={disabled}
          className="rounded border-[var(--border-default)] accent-[var(--color-primary)]"
        />
        <span>Ativar licença imediatamente (1ª licença cheia à vista, depois mensal)</span>
      </label>

      <ActivationPriceSummary
        dueNow={dueAtActivation}
        monthly={totalMonthlyEstimate}
        dueLabel={activateNow ? 'Valor estimado na ativação' : 'Valor a pagar agora'}
        monthlyLabel="Valor mensal após ativar"
        rows={[
          {
            label: isHardware ? 'Equipamento selecionado' : 'Serviço selecionado',
            amount: activateNow && canActivateSelectedProduct ? productPrice : 0,
            detail: selectedProduct?.name ?? 'Nenhum produto selecionado.',
          },
          {
            label: 'Serviços adicionais',
            amount: activateNow && canActivateSelectedProduct ? servicesPrice : 0,
            detail: `${selectedServiceIds.length} serviço(s) selecionado(s), cobrados uma única vez.`,
          },
          {
            label: 'Licença básica CRM',
            amount:
              activateNow && hasNewEligibleUse
                ? crmLicenseAmount
                : 0,
            detail: crmLineDetail,
          },
        ]}
        notice={priceNotice}
      />

      <FormFeedback ok={state.ok} message={state.message} />

      <div className="flex items-center justify-end gap-3 pt-2 border-t border-[var(--border-default)]">
        <Button type="button" variant="outline" onClick={onCancel} disabled={disabled || pending}>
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