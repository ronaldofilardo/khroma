'use client';

import { useState } from 'react';
import { INPUT_CLASS } from '@/design-system/tokens/input';

type ConsumerOption = { readonly id: string; readonly name: string };
type ProductOption = { readonly id: string; readonly code: string; readonly name: string };

type KitRequestFieldsProps = {
  readonly isKit: boolean;
  readonly onToggleKit: (nextValue: boolean) => void;
  readonly quantity: number;
  readonly selectedProduct?: ProductOption;
  readonly consumerAccounts: readonly ConsumerOption[];
  readonly cameraProducts: readonly ProductOption[];
};

export function KitRequestFields({
  isKit,
  onToggleKit,
  quantity,
  selectedProduct,
  consumerAccounts,
  cameraProducts,
}: KitRequestFieldsProps) {
  const [camerasCount, setCamerasCount] = useState(4);
  const [selectedCameraId, setSelectedCameraId] = useState('');
  const safeQuantity = Number.isFinite(quantity) && quantity > 0 ? quantity : 1;
  const safeCameras = Number.isFinite(camerasCount) && camerasCount > 0 ? camerasCount : 1;
  const selectedCamera = cameraProducts.find((prod) => prod.id === selectedCameraId);

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
      <label className="flex items-center gap-2 cursor-pointer font-semibold text-[var(--text-primary)]">
        <input
          type="checkbox"
          checked={isKit}
          onChange={(event) => onToggleKit(event.target.checked)}
          className="h-4 w-4 rounded border-[var(--border-default)] text-[var(--status-info-text)] focus:ring-[var(--status-info-text)]"
        />
        <span>Solicitar Montado como Kit (Equipamento + Câmeras)</span>
      </label>
      <input type="hidden" name="isKit" value={isKit ? 'true' : 'false'} />

      {isKit && (
        <div className="mt-3 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-3">
          <div>
            <label htmlFor="kit-consumer" className="block font-semibold mb-1 text-[var(--text-primary)]">
              Cliente Destinatário:
            </label>
            <select id="kit-consumer" name="consumerAccountId" required={isKit} className={INPUT_CLASS}>
              <option value="">Selecione o cliente atendido...</option>
              {consumerAccounts.map((consumer) => (
                <option key={consumer.id} value={consumer.id}>{consumer.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="kit-cam-prod" className="block font-semibold mb-1 text-[var(--text-primary)]">
                Modelo das Câmeras:
              </label>
              <select
                id="kit-cam-prod"
                name="kitCameraProductId"
                value={selectedCameraId}
                onChange={(event) => setSelectedCameraId(event.target.value)}
                required={isKit}
                className={INPUT_CLASS}
              >
                <option value="">Selecione a câmera...</option>
                {cameraProducts.map((prod) => (
                  <option key={prod.id} value={prod.id}>{prod.code} — {prod.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="kit-cams-count" className="block font-semibold mb-1 text-[var(--text-primary)]">
                Qtd. Câmeras por kit (1 a 8):
              </label>
              <input
                id="kit-cams-count"
                type="number"
                name="kitCamerasCount"
                min={1}
                max={8}
                value={camerasCount}
                onChange={(event) => setCamerasCount(Number(event.target.value))}
                required={isKit}
                className={INPUT_CLASS}
              />
            </div>
          </div>

          <div className="rounded border border-[var(--status-info-border)] bg-[var(--status-info-surface)] px-2.5 py-1.5 text-[11px] font-medium text-[var(--status-info-text)]">
            Total do pedido: <strong>{safeQuantity} {safeQuantity === 1 ? 'kit' : 'kits'}</strong> = {safeQuantity}× {selectedProduct?.code ?? 'equipamento'} + {safeQuantity * safeCameras}× {selectedCamera?.code ?? 'câmera(s)'}
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] italic">
            ℹ️ O Gestor Distribuidor fará o pareamento e montagem física das câmeras no equipamento antes do despacho.
          </p>
        </div>
      )}
    </div>
  );
}
