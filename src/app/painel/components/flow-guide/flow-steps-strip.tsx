'use client';

import { useEffect, useState } from 'react';
import { resolvePanelFlowGuide } from './role-flowchart-resolver';
import { type FlowPerspective } from './flow-perspective-switch';
import { FlowStepPopover } from './flow-step-popover';
import { FlowStepsCollapsedBar } from './flow-steps-collapsed-bar';
import { FlowStepsHeader } from './flow-steps-header';
import { FlowStepsRow } from './flow-steps-row';
import { PanelFlowchartModal } from './panel-flowchart-modal';

type FlowStepsStripProps = {
  readonly userId: string;
  readonly userRole: string;
};

function readHiddenPreference(storageKey: string): boolean {
  try {
    return window.localStorage.getItem(storageKey) === '1';
  } catch {
    return false;
  }
}

function writeHiddenPreference(storageKey: string, hidden: boolean): void {
  try {
    if (hidden) window.localStorage.setItem(storageKey, '1');
    else window.localStorage.removeItem(storageKey);
  } catch {
    // Sem suporte a localStorage: mantém apenas em memória.
  }
}

/** Faixa horizontal compacta e recolhível com alternância opcional para fluxo de apoio. */
export function FlowStepsStrip({ userId, userRole }: FlowStepsStripProps) {
  const guide = resolvePanelFlowGuide(userRole, userId);
  const [isHidden, setIsHidden] = useState(false);
  const [perspective, setPerspective] = useState<FlowPerspective>('own');
  const [activeStepId, setActiveStepId] = useState<string | null>(null);
  const [isModalOpen, setIsModalOpen] = useState(false);

  useEffect(() => {
    if (!guide) return;
    setIsHidden(readHiddenPreference(guide.storageKey));
  }, [guide]);

  if (!guide) return null;

  const isReferenceView = perspective === 'reference' && Boolean(guide.referenceView);
  const currentView = isReferenceView && guide.referenceView ? guide.referenceView : guide;
  if (currentView.stripSteps.length === 0) return null;

  const activeStep = currentView.stripSteps.find((step) => step.id === activeStepId) ?? null;
  const changePerspective = (nextPerspective: FlowPerspective) => {
    setPerspective(nextPerspective);
    setActiveStepId(null);
  };
  const toggleHidden = (nextHidden: boolean) => {
    setIsHidden(nextHidden);
    setActiveStepId(null);
    writeHiddenPreference(guide.storageKey, nextHidden);
  };

  return (
    <>
      {isHidden ? (
        <FlowStepsCollapsedBar onOpenModal={() => setIsModalOpen(true)} onExpand={() => toggleHidden(false)} />
      ) : (
        <section
          aria-label="Entenda o fluxo completo"
          onKeyDown={(event) => {
            if (event.key === 'Escape' && activeStepId) setActiveStepId(null);
          }}
          className="flex flex-col gap-3 rounded-[var(--radius-lg)] border border-[var(--border-default)] bg-[var(--surface-card)] p-4"
        >
          <FlowStepsHeader
            activePerspective={perspective}
            referenceLabel={guide.referenceLabel}
            onChangePerspective={changePerspective}
            onOpenModal={() => setIsModalOpen(true)}
            onHide={() => toggleHidden(true)}
          />
          {isReferenceView ? (
            <p className="text-xs text-[var(--text-secondary)]">
              Visualização de apoio: passos que o Integrador executa (use o manual para tirar dúvidas).
            </p>
          ) : null}
          <FlowStepsRow steps={currentView.stripSteps} activeStepId={activeStepId} onSelectStep={setActiveStepId} />
          {activeStep ? (
            <FlowStepPopover step={activeStep} manualBaseHref={currentView.manualBaseHref} hidePanelLinks={isReferenceView} onClose={() => setActiveStepId(null)} />
          ) : null}
        </section>
      )}
      <PanelFlowchartModal isOpen={isModalOpen} flowchart={currentView.flowchart} manualBaseHref={currentView.manualBaseHref} hidePanelLinks={isReferenceView} onClose={() => setIsModalOpen(false)} />
    </>
  );
}
