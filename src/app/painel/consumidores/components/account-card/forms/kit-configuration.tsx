'use client';

import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { KitEquipmentDraft } from './KitEquipmentDraft';
import { KitEquipmentEditor } from './KitEquipmentEditor';
import { INPUT_CLASS } from '../constants';

interface KitConfigurationProps {
  readonly accountId: string;
  readonly name: string;
  readonly showName?: boolean;
  readonly allowEmpty?: boolean;
  readonly nameError?: string;
  readonly members: readonly KitEquipmentDraft[];
  readonly products: readonly ProductOptionDto[];
  readonly pending: boolean;
  readonly onNameChange: (name: string) => void;
  readonly onMemberChange: (index: number, value: KitEquipmentDraft) => void;
  readonly onMemberRemove: (index: number) => void;
  readonly onMemberAdd: () => void;
  readonly onMemberExpand?: (index: number) => void;
}

/** Nome do kit (na criação) e lista editável de novos equipamentos membros. */
export function KitConfiguration({
  accountId,
  name,
  showName = true,
  allowEmpty = false,
  nameError,
  members,
  products,
  pending,
  onNameChange,
  onMemberChange,
  onMemberRemove,
  onMemberAdd,
  onMemberExpand,
}: KitConfigurationProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      {showName && (
        <div>
          <Label htmlFor={`kit-name-${accountId}`}>Nome do kit</Label>
          <input
            id={`kit-name-${accountId}`}
            name="name"
            required
            minLength={2}
            maxLength={160}
            value={name}
            disabled={pending}
            onChange={(event) => onNameChange(event.target.value)}
            className={INPUT_CLASS}
          />
          <FieldError message={nameError} />
        </div>
      )}

      {members.length > 0 && (
        <div className="flex flex-col gap-3">
          {members.map((member, index) => (
            <KitEquipmentEditor
              key={index}
              id={`kit-${accountId}-${index}`}
              value={member}
              allMembers={members}
              memberIndex={index}
              products={products}
              disabled={pending}
              removable={allowEmpty || members.length > 1}
              onChange={(value) => onMemberChange(index, value)}
              onRemove={() => onMemberRemove(index)}
              onExpandUnits={onMemberExpand ? () => onMemberExpand(index) : undefined}
            />
          ))}
        </div>
      )}

      <Button
        type="button"
        variant="outline"
        disabled={pending || members.length >= 20}
        onClick={onMemberAdd}
      >
        + Adicionar equipamento ao kit
      </Button>
    </div>
  );
}
