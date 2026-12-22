import type { AcademySection } from '../types';

export const SUPORTE_FINANCEIRO_SECTIONS: readonly AcademySection[] = [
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
            definition: 'Agrupados por Integrador › Cliente opaco (sem dados pessoais). Use "Selecionar todos" e "Enviar Boleto (N · R$ X,XX)".',
          },
          {
            term: 'Retiradas de comodato (30 dias)',
            definition: 'Acompanhe prazos e acione "Iniciar retirada", "Registrar devolução", "Reinstalar" ou "Aplicar multa 20%" quando vencido.',
          },
          {
            term: 'Onboarding assistido Asaas',
            definition: 'Em /painel/faturamento/integradores/[integratorId]/asaas, salve a chave, configure o aviso automático e escolha ambiente Produção ou Sandbox (teste).',
          },
        ],
      },
    ],
  },
  {
    id: 'apuracao',
    title: 'Apuração & distribuição de receitas (/painel/apuracao)',
    blocks: [
      {
        type: 'steps',
        items: [
          { title: 'Gerar fechamentos do período', description: 'Base: licenças quitadas nos fechamentos do mês.' },
          { title: '+ Gerar Lote de Apuração (AAAA-MM)', description: 'Cada linha aceita Nº de NF opcional ("NF dispensada").' },
          { title: 'Marcar como pago e conciliar', description: 'Status PREVISTO → PAGO → CONCILIADO.' },
        ],
      },
      {
        type: 'callout',
        tone: 'trust',
        title: 'Regras de ouro',
        text: 'A taxa de R$ 2,00 fica fora da base e pertence ao SUPORTE. Participações aprovadas somam 100% da base (Gestor e Fornecedor). O integrador nunca entra na distribuição.',
      },
    ],
  },
];
