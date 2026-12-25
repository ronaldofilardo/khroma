'use client';

import dynamic from 'next/dynamic';
import { Modal } from '@/design-system/primitives/modal';
import type { ManagerItem } from './manager-types';
import type { IntegratorItem } from './integrator-fields';

const ManagerCreateForm = dynamic(() => import('./manager-create-form').then((mod) => mod.ManagerCreateForm), { ssr: false });
const ManagerEditForm = dynamic(() => import('./manager-edit-form').then((mod) => mod.ManagerEditForm), { ssr: false });
const IntegratorEditForm = dynamic(() => import('./integrator-edit-form').then((mod) => mod.IntegratorEditForm), { ssr: false });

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
      {isCreateOpen && (
        <Modal
          isOpen={true}
          onClose={onCloseCreate}
          title="Novo Gestor (Master)"
          description="Cadastre uma nova empresa parceira regional com perfil de acesso Master."
        >
          <ManagerCreateForm onSuccess={onCloseCreate} />
        </Modal>
      )}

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
