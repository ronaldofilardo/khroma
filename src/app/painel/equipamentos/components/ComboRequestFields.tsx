'use client';

import { useState } from 'react';
import { INPUT_CLASS } from '@/design-system/tokens/input';

type ConsumerOption = { readonly id: string; readonly name: string };
type ProductOption = { readonly id: string; readonly code: string; readonly name: string };

type ComboRequestFieldsProps = {
  readonly consumerAccounts: readonly ConsumerOption[];
  readonly cameraProducts: readonly ProductOption[];
};

export function ComboRequestFields({ consumerAccounts, cameraProducts }: ComboRequestFieldsProps) {
  const [isCombo, setIsCombo] = useState(false);

  return (
    <div className="rounded-lg border border-[var(--border-subtle)] bg-[var(--surface-subtle)] p-3">
      <label className="flex items-center gap-2 cursor-pointer font-semibold text-[var(--text-primary)]">
        <input
          type="checkbox"
          checked={isCombo}
          onChange={(event) => setIsCombo(event.target.checked)}
          className="h-4 w-4 rounded border-[var(--border-default)] text-indigo-600 focus:ring-indigo-500"
        />
        <span>🛠️ Solicitar Montado como Personalização (Equipamento + Câmeras)</span>
      </label>
      <input type="hidden" name="isCombo" value={isCombo ? 'true' : 'false'} />

      {isCombo && (
        <div className="mt-3 flex flex-col gap-3 border-t border-[var(--border-subtle)] pt-3">
          <div>
            <label htmlFor="combo-consumer" className="block font-semibold mb-1 text-[var(--text-primary)]">
              👤 Cliente Destinatário:
            </label>
            <select id="combo-consumer" name="consumerAccountId" required={isCombo} className={INPUT_CLASS}>
              <option value="">Selecione o cliente atendido...</option>
              {consumerAccounts.map((consumer) => (
                <option key={consumer.id} value={consumer.id}>{consumer.name}</option>
              ))}
            </select>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label htmlFor="combo-cam-prod" className="block font-semibold mb-1 text-[var(--text-primary)]">
                📷 Modelo das Câmeras:
              </label>
              <select id="combo-cam-prod" name="comboCameraProductId" required={isCombo} className={INPUT_CLASS}>
                <option value="">Selecione a câmera...</option>
                {cameraProducts.map((prod) => (
                  <option key={prod.id} value={prod.id}>{prod.code} — {prod.name}</option>
                ))}
              </select>
            </div>

            <div>
              <label htmlFor="combo-cams-count" className="block font-semibold mb-1 text-[var(--text-primary)]">
                Qtd. Câmeras (1 a 8):
              </label>
              <input
                id="combo-cams-count"
                type="number"
                name="comboCamerasCount"
                min={1}
                max={8}
                defaultValue={4}
                required={isCombo}
                className={INPUT_CLASS}
              />
            </div>
          </div>
          <p className="text-[11px] text-[var(--text-secondary)] italic">
            ℹ️ O Gestor Distribuidor fará o pareamento e montagem física das câmeras no equipamento antes do despacho.
          </p>
        </div>
      )}
    </div>
  );
}
