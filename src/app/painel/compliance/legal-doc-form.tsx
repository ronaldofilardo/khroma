'use client';

import type { LegalDocFormProps } from './compliance-types';

export function LegalDocForm({ docState, docAction, isDocPending }: LegalDocFormProps) {
  return (
    <div className="mt-4 rounded-lg border border-dashed border-[var(--color-border-strong)] bg-[var(--color-surface-subtle)] p-6">
      <h3 className="font-bold text-sm text-[var(--color-text-primary)]">
        Publicar Nova Versão de Documento
      </h3>

      {docState.ok && docState.message && (
        <div className="mt-3 rounded bg-[var(--status-active-surface)] p-3 text-sm text-[var(--status-active-text)]">{docState.message}</div>
      )}
      {!docState.ok && docState.message && (
        <div className="mt-3 rounded bg-[var(--status-danger-surface)] p-3 text-sm text-[var(--status-danger-text)]">{docState.message}</div>
      )}

      <form action={docAction} className="mt-3 grid grid-cols-1 gap-3 md:grid-cols-2">
        <div>
          <label htmlFor="docType" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Tipo de Documento
          </label>
          <select id="docType" name="type" className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs">
            <option value="TERMOS_DE_USO">Termos de Uso da Plataforma</option>
            <option value="POLITICA_PRIVACIDADE">Política de Privacidade (LGPD)</option>
            <option value="CONTRATO_GESTOR">Contrato de Parceria com Gestor</option>
            <option value="CONTRATO_INTEGRADOR">Contrato de Credenciamento de Integrador</option>
            <option value="CONTRATO_CONSUMIDOR">Contrato Padrão do Consumidor</option>
            <option value="AUTORIZACAO_RESPONSAVEL">Termo de Autorização de Responsável Legal</option>
          </select>
        </div>

        <div>
          <label htmlFor="docTitle" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Título Exibido
          </label>
          <input
            id="docTitle"
            type="text"
            name="title"
            required
            placeholder="ex: Termos e Condições Gerais"
            className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs"
          />
        </div>

        <div>
          <label htmlFor="docVersion" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Versão (ex: 1.0, 2.0)
          </label>
          <input
            id="docVersion"
            type="text"
            name="version"
            required
            defaultValue="1.0"
            className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs font-mono"
          />
        </div>

        <div>
          <label htmlFor="docStatus" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Status Inicial
          </label>
          <select id="docStatus" name="status" className="mt-1 w-full rounded border border-[var(--border-default)] px-2 py-1.5 text-xs">
            <option value="PENDENTE_VALIDACAO_JURIDICA">Pendente Validação Jurídica (D-30)</option>
            <option value="VIGENTE">Vigente Imediato</option>
            <option value="RASCUNHO">Rascunho Interno</option>
          </select>
        </div>

        <div className="md:col-span-2">
          <label htmlFor="docContent" className="block text-xs font-semibold text-[var(--color-text-primary)]">
            Texto Completo / Cláusulas
          </label>
          <textarea
            id="docContent"
            name="content"
            rows={4}
            required
            placeholder="Insira o texto integral do contrato ou termo..."
            className="mt-1 w-full rounded border border-[var(--border-default)] p-2 text-xs font-mono"
          />
        </div>

        <div className="md:col-span-2">
          <button
            type="submit"
            disabled={isDocPending}
            className="rounded bg-[var(--color-primary)] px-4 py-2 text-xs font-semibold text-[var(--accent-brand-contrast)] hover:opacity-90 disabled:opacity-50"
          >
            {isDocPending ? 'Publicando...' : 'Publicar Versão'}
          </button>
        </div>
      </form>
    </div>
  );
}
