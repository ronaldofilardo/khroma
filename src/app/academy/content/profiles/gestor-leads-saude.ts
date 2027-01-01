import type { AcademySection } from '../types';

export const GESTOR_LEADS_SAUDE_SECTIONS: readonly AcademySection[] = [
  {
    id: 'saude-financeira',
    title: 'Saúde Financeira (/painel/saude-financeira)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A aba "Saúde Financeira" reúne o acompanhamento regional sem exibir valores cobrados pelo integrador ao cliente final.',
          'Alterne entre as abas "Integradores" e "Clientes em atenção" para priorizar quem precisa de apoio.',
        ],
      },
      {
        type: 'defgrid',
        title: 'Indicadores de leitura rápida',
        items: [
          { term: 'Semáforo de saúde', definition: '"Saudável" (verde), "Atenção" (amarelo) ou "Crítico" (vermelho).' },
          { term: 'Situação do fechamento', definition: '"Em dia", "Pendente" ou "Atrasado".' },
          { term: 'Conexão Asaas', definition: 'Mostra se o integrador não usa Asaas, está habilitado sem conectar, conectado ou com erro de conexão.' },
          { term: 'Atualização dos dados', definition: 'Os dados dependem do aviso automático do Asaas e da revisão feita pelo integrador (o gestor não dispara revisão manual).' },
        ],
      },
    ],
  },
  {
    id: 'meus-leads',
    title: 'Leads da região (meus leads)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Contatos capturados na sua região em /painel/meus-leads. O gestor distribui os atendimentos entre os integradores da carteira.',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Vincule o lead a um integrador', description: 'Use o campo "Vincular/Alterar" na coluna Integrador / Ações.' },
          { title: 'Acompanhe ou descarte', description: 'O Gestor delega o lead ao integrador responsável ou descarta quando não há qualificação. A conversão em cliente é exclusiva do Integrador.' },
          { title: 'Acompanhe o status', description: 'Sem Rota → Atribuído → Convertido ou Descartado.' },
        ],
      },
      {
        type: 'callout',
        tone: 'accent',
        text: 'O coordenador da região acompanha e faz triagem dos leads em modo somente leitura. Vincular ou descartar fica com o Gestor; converter em cliente fica exclusivamente com o Integrador.',
      },
    ],
  },
];
