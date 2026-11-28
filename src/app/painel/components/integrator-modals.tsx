'use client';

import { Modal } from '@/design-system/primitives/modal';
import { IntegratorCreateForm } from './integrator-create-form';
import { IntegratorEditForm } from './integrator-edit-form';
import type { IntegratorItem, ManagerOption } from './integrator-fields';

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
      <Modal
        isOpen={isCreateOpen}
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
