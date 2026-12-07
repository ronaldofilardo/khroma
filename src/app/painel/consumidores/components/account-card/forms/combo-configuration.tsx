'use client';

import { Label } from '@/design-system/typography/label';
import { Button } from '@/design-system/primitives/button';
import { FieldError } from '@/design-system/primitives/form-feedback';
import type { ProductOptionDto } from '@/app/painel/consumidores/dto';
import type { ComboEquipmentDraft } from './ComboEquipmentDraft';
import { ComboEquipmentEditor } from './ComboEquipmentEditor';
import { INPUT_CLASS } from '../constants';

interface ComboConfigurationProps {
  readonly accountId: string;
  readonly name: string;
  readonly nameError?: string;
  readonly members: readonly ComboEquipmentDraft[];
  readonly products: readonly ProductOptionDto[];
  readonly pending: boolean;
  readonly onNameChange: (name: string) => void;
  readonly onMemberChange: (index: number, value: ComboEquipmentDraft) => void;
  readonly onMemberRemove: (index: number) => void;
  readonly onMemberAdd: () => void;
}

/** Nome do combo e lista editável de equipamentos membros. */
export function ComboConfiguration({
  accountId,
  name,
  nameError,
  members,
  products,
  pending,
  onNameChange,
  onMemberChange,
  onMemberRemove,
  onMemberAdd,
}: ComboConfigurationProps) {
  return (
    <div className="flex min-w-0 flex-col gap-3">
      <div>
        <Label htmlFor={`combo-name-${accountId}`}>Nome da personalização</Label>
        <input
          id={`combo-name-${accountId}`}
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

      <div className="flex flex-col gap-3">
        {members.map((member, index) => (
          <ComboEquipmentEditor
            key={index}
            id={`combo-${accountId}-${index}`}
            value={member}
            allMembers={members}
            memberIndex={index}
            products={products}
            disabled={pending}
            removable={members.length > 1}
            onChange={(value) => onMemberChange(index, value)}
            onRemove={() => onMemberRemove(index)}
          />
        ))}
      </div>

      <Button
        type="button"
        variant="outline"
        disabled={pending || members.length >= 20}
        onClick={onMemberAdd}
      >
        + Adicionar equipamento à personalização
      </Button>

    </div>
  );
}
