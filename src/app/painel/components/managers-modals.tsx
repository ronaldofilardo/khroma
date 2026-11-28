'use client';

import { Modal } from '@/design-system/primitives/modal';
import type { ManagerItem } from './manager-types';
import type { IntegratorItem } from './integrator-fields';
import { ManagerCreateForm } from './manager-create-form';
import { ManagerEditForm } from './manager-edit-form';
import { IntegratorEditForm } from './integrator-edit-form';

export function ManagersModals({
  isCreateOpen,
  editingManager,
  editingIntegrator,
  managers,
  onCloseCreate,
  onCloseEditManager,
  onCloseEditIntegrator,
}: {
  readonly isCreateOpen: boolean;
  readonly editingManager: ManagerItem | null;
  readonly editingIntegrator: IntegratorItem | null;
  readonly managers: readonly ManagerItem[];
  readonly onCloseCreate: () => void;
  readonly onCloseEditManager: () => void;
  readonly onCloseEditIntegrator: () => void;
}) {
  return (
    <>
      <Modal
        isOpen={isCreateOpen}
        onClose={onCloseCreate}
        title="Novo Gestor (Master)"
        description="Cadastre uma nova empresa parceira regional com perfil de acesso Master."
      >
        <ManagerCreateForm onSuccess={onCloseCreate} />
      </Modal>

      {editingManager && (
        <Modal
          isOpen={true}
          onClose={onCloseEditManager}
          title={`Editar Gestor — ${editingManager.name}`}
          description="Altere dados corporativos, titular e área de responsabilidade."
        >
          <ManagerEditForm managerOrg={editingManager} onSuccess={onCloseEditManager} />
        </Modal>
      )}

      {editingIntegrator && (
        <Modal
          isOpen={true}
          onClose={onCloseEditIntegrator}
          title={`Editar Integrador — ${editingIntegrator.name}`}
          description="Altere dados cadastrais, vínculo de gestor ou modalidade de cobrança."
        >
          <IntegratorEditForm
            integrator={editingIntegrator}
            managers={managers}
            isSupport={true}
            onSuccess={onCloseEditIntegrator}
          />
        </Modal>
      )}
    </>
  );
}
