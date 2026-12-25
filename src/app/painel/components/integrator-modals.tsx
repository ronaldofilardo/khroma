'use client';

import dynamic from 'next/dynamic';
import { Modal } from '@/design-system/primitives/modal';
import type { IntegratorItem, ManagerOption } from './integrator-fields';

const IntegratorCreateForm = dynamic(() => import('./integrator-create-form').then((mod) => mod.IntegratorCreateForm), { ssr: false });
const IntegratorEditForm = dynamic(() => import('./integrator-edit-form').then((mod) => mod.IntegratorEditForm), { ssr: false });

type ModalsProps = {
  readonly isCreateOpen: boolean;
  readonly editingIntegrator: IntegratorItem | null;
  readonly managers: readonly ManagerOption[];
  readonly isSupport: boolean;
  readonly onCloseCreate: () => void;
  readonly onCloseEdit: () => void;
};

export function IntegratorModals({
  isCreateOpen,
  editingIntegrator,
  managers,
  isSupport,
  onCloseCreate,
  onCloseEdit,
}: ModalsProps) {
  return (
    <>
      {isCreateOpen && (
        <Modal
          isOpen={true}
          onClose={onCloseCreate}
          title="Novo Integrador"
          description="Cadastre uma nova empresa integradora e vincule à carteira."
        >
          <IntegratorCreateForm
            managers={managers}
            isSupport={isSupport}
            onSuccess={onCloseCreate}
          />
        </Modal>
      )}

      {editingIntegrator && (
        <Modal
          isOpen={true}
          onClose={onCloseEdit}
          title={`Editar Integrador — ${editingIntegrator.name}`}
          description="Altere dados corporativos, responsável titular, vínculo de gestor e modalidade de cobrança."
        >
          <IntegratorEditForm
            integrator={editingIntegrator}
            managers={managers}
            isSupport={isSupport}
            onSuccess={onCloseEdit}
          />
        </Modal>
      )}
    </>
  );
}
