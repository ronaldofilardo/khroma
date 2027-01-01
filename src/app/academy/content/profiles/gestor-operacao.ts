import type { AcademySection } from '../types';

export const GESTOR_OPERACAO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'integradores',
    title: 'Integradores & onboarding Asaas (/painel/integradores)',
    blocks: [
      {
        type: 'checklist',
        title: 'Ações disponíveis',
        items: [
          '"+ Novo Integrador" — cadastra parceiro e define se ele pode usar cobrança via Asaas.',
          '"Ver Detalhes" — abre a visão do integrador com Saúde, Financeiro B2B, Clientes, Equipamentos e Alterações.',
          '"Editar Integrador" — atualiza dados cadastrais e habilita ou desabilita o uso do Asaas.',
          'Botão de status — ativa ou suspende o integrador.',
          'Onboarding assistido do Asaas (/painel/faturamento/integradores/[integratorId]/asaas): cole a chave e clique em "Salvar e configurar webhook".',
        ],
      },
      {
        type: 'callout',
        tone: 'warn',
        text: 'A gestão de custódia de carteira é exclusiva do suporte. Integradores em custódia exibem apenas o status correspondente.',
      },
    ],
  },
  {
    id: 'contestacoes',
    title: 'Contestações de fechamento (/painel/contestacoes)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Disputas sobre o fechamento mensal, nas abas "Abertas" e "Resolvidas". Cada grupo exibe o valor congelado e o SLA (prazo de resposta).',
        ],
      },
      {
        type: 'table',
        caption: 'SLA e ações',
        columns: ['Situação', 'O que fazer'],
        rows: [
          ['Dentro do prazo', 'Avalie e clique em Confirmar ou Cancelar.'],
          ['SLA < 48h', 'Priorize: o vencimento está próximo.'],
          ['SLA estourado', 'Escalonada ao suporte — acompanhe a decisão.'],
        ],
      },
      {
        type: 'paragraphs',
        items: [
          'Cancelar exige observação com pelo menos 5 caracteres e reduz a base de repasse. Com 2+ itens, use "Confirmar todas na cobrança" ou "Cancelar todas".',
        ],
      },
    ],
  },
];
