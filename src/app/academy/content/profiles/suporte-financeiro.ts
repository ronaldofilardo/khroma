import type { AcademySection } from '../types';

export const SUPORTE_FINANCEIRO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'financeiro-executivo',
    title: 'Visão Executiva (/painel/financeiro-executivo)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Painel estratégico exclusivo do SUPORTE em 3 abas: Resumo Executivo · Comodato & Margens · Simulador Mensal.',
        ],
      },
      {
        type: 'defgrid',
        title: 'Abas da Visão Executiva',
        items: [
          {
            term: 'Resumo Executivo',
            definition:
              'Indicadores principais, banner de atenção financeira, gráfico Caixa vs. Competência e barra de divisão de receita com taxa operacional líquida.',
          },
          {
            term: 'Comodato & Margens',
            definition:
              'Aging de comodato, inventário e pedidos em aberto, retiradas urgentes e tabela de margens por serviço.',
          },
          {
            term: 'Simulador Mensal',
            definition:
              'Projeção de caixa e receita a partir do catálogo ativo para apoiar decisões de precificação e crescimento.',
          },
        ],
      },
    ],
  },
  {
    id: 'faturamento',
    title: 'Central de faturamento (/painel/faturamento)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Quatro abas: Integradores & Saúde · Ativações (1ªs Licenças) · Fechamento & Acertos · Carteira & Repasses.',
          'Use o botão "Verificar vencimentos e bloqueios" no topo para disparar a verificação manual de vencimentos, sem depender de agendamento automático.',
        ],
      },
      {
        type: 'table',
        caption: 'Ações principais do fechamento e ativações',
        columns: ['Ação', 'Quando usar'],
        rows: [
          ['Emitir cobrança', 'Status GERADO após a data de corte.'],
          ['Quitar fechamento', 'Após confirmação do pagamento do integrador.'],
          ['Emitir complementar', 'Quando há contestações confirmadas pendentes.'],
          ['Enviar boleto / Confirmar ativação', 'Para a 1ª licença do cliente.'],
        ],
      },
      {
        type: 'defgrid',
        title: 'Comodato, retiradas e onboarding Asaas',
        items: [
          {
            term: 'Boletos de Comodato em lote',
            definition:
              'Agrupados por Integrador › Cliente opaco (sem dados pessoais). Use "Selecionar todos" e "Enviar Boleto (N · R$ X,XX)".',
          },
          {
            term: 'Retiradas de comodato (30 dias)',
            definition:
              'Acompanhe prazos e acione "Iniciar retirada", "Registrar devolução", "Reinstalar" ou "Aplicar multa 20%" quando vencido.',
          },
          {
            term: 'Onboarding assistido Asaas',
            definition:
              'Em /painel/faturamento/integradores/[integratorId]/asaas, salve a chave, configure o aviso automático e escolha ambiente Produção ou Sandbox (teste).',
          },
        ],
      },
    ],
  },
];
