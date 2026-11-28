'use client';

import { useActionState } from 'react';
import { initialFormState } from '@/lib/form-state';
import {
  createDocumentVersionAction,
  createGuardianLinkAction,
} from '@/app/painel/compliance/compliance-actions';
import type { ComplianceManagerProps } from './compliance-types';
import { LegalDocumentsSection } from './legal-documents-section';
import { GuardianLinksSection } from './guardian-links-section';

export function ComplianceManager({
  documents,
  guardianLinks,
  isSupport,
}: ComplianceManagerProps) {
  const [docState, docAction, isDocPending] = useActionState(
    createDocumentVersionAction,
    initialFormState,
  );
  const [guardianState, guardianAction, isGuardianPending] = useActionState(
    createGuardianLinkAction,
    initialFormState,
  );

  return (
    <div className="flex flex-col gap-10">
      <LegalDocumentsSection
        documents={documents}
        isSupport={isSupport}
        docState={docState}
        docAction={docAction}
        isDocPending={isDocPending}
      />

      {isSupport && (
        <GuardianLinksSection
          guardianLinks={guardianLinks}
          guardianState={guardianState}
          guardianAction={guardianAction}
          isGuardianPending={isGuardianPending}
        />
      )}
    </div>
  );
}
