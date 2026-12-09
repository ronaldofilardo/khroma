'use client';

import { useActionState, useEffect, useState } from 'react';
import { Modal } from '@/design-system/primitives/modal';
import { FormFeedback } from '@/design-system/primitives/form-feedback';
import { initialFormState } from '@/lib/form-state';
import type { ProductDto } from '@/app/painel/configuracoes/dto';
import {
  archiveProductAction,
  setProductActiveAction,
} from '@/app/painel/configuracoes/actions/product-lifecycle-actions';
import { ProductConfirmStepBody, type ProductLifecycleMode } from './product-confirm-step-body';
import { ProductConfirmFooter } from './product-confirm-footer';

interface ProductConfirmActionModalProps {
  readonly product: ProductDto | null;
  readonly mode: ProductLifecycleMode | null;
  readonly onClose: () => void;
}

export function ProductConfirmActionModal({ product, mode, onClose }: ProductConfirmActionModalProps) {
  if (!product || !mode) return null;
  return (
    <ProductConfirmModalContent
      key={`${mode}-${product.id}-${String(product.active)}`}
      product={product}
      mode={mode}
      onClose={onClose}
    />
  );
}

function resolveModalTitle(isDelete: boolean, targetActive: boolean): string {
  if (isDelete) return 'Confirmar Exclusão do Produto';
  return targetActive ? 'Confirmar Ativação do Produto' : 'Confirmar Inativação do Produto';
}

function ProductConfirmModalContent({
  product,
  mode,
  onClose,
}: {
  readonly product: ProductDto;
  readonly mode: ProductLifecycleMode;
  readonly onClose: () => void;
}) {
  const isDelete = mode === 'delete';
  const targetActive = !product.active;
  const [state, formAction, pending] = useActionState(
    isDelete ? archiveProductAction : setProductActiveAction,
    initialFormState,
  );
  const [step, setStep] = useState<1 | 2>(1);
  const [confirmCode, setConfirmCode] = useState('');
  const [acknowledged, setAcknowledged] = useState(false);

  useEffect(() => {
    if (state.ok) onClose();
  }, [state.ok, onClose]);

  const isSecondStepReady = isDelete
    ? confirmCode.trim().toUpperCase() === product.code.toUpperCase()
    : acknowledged;

  return (
    <Modal
      isOpen
      role="alertdialog"
      confirmOnDismiss={false}
      onClose={() => !pending && onClose()}
      title={resolveModalTitle(isDelete, targetActive)}
      description="Ação sujeita a dupla confirmação antes de gravar no catálogo oficial."
      size="md"
    >
      <form action={formAction} className="flex flex-col gap-4">
        <input type="hidden" name="productId" value={product.id} />
        <input
          type="hidden"
          name={isDelete ? 'confirmCode' : 'active'}
          value={isDelete ? confirmCode : String(targetActive)}
        />
        <ProductConfirmStepBody
          product={product}
          mode={mode}
          step={step}
          confirmCode={confirmCode}
          acknowledged={acknowledged}
          disabled={pending}
          codeError={state.fieldErrors?.['confirmCode']?.[0]}
          onConfirmCodeChange={setConfirmCode}
          onAcknowledgedChange={setAcknowledged}
        />
        <FormFeedback ok={state.ok} message={state.message} />
        <ProductConfirmFooter
          step={step}
          isDelete={isDelete}
          targetActive={targetActive}
          pending={pending}
          isSecondStepReady={isSecondStepReady}
          onContinue={() => setStep(2)}
          onCancel={onClose}
        />
      </form>
    </Modal>
  );
}
