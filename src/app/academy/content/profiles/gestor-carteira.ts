import type { AcademySection } from '../types';

export const GESTOR_CARTEIRA_SECTIONS: readonly AcademySection[] = [
  {
    id: 'visao-geral',
    title: 'Visão geral — minha carteira regional (/painel)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'No primeiro acesso, aceite os termos vigentes na tela "Aceite os termos para continuar".',
          'A home "Minha Carteira Regional" mostra a saúde operacional e a adimplência dos integradores com quantidades, status e prazos — sem valores monetários cobrados dos clientes finais.',
          'Os atalhos rápidos abrem "+ Novo Integrador" e "+ Novo Coordenador". O sino no topo leva à Central de Notificações (/painel/notificacoes).',
        ],
      },
      {
        type: 'checklist',
        title: 'Ao iniciar o dia',
        items: [
          'Confira o sino de notificações (Pendências que exigem ação e Avisos).',
          'Revise a tabela de saúde dos integradores e alertas de atenção.',
          'Conclua etapas pendentes do guia de primeiros passos, se houver.',
          'Verifique novos contatos em "Leads da Região".',
        ],
      },
    ],
  },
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
          { title: 'Atenda e converta', description: 'Com status Atribuído, aparecem "✓ Converter em Cliente" e "Descartar".' },
          { title: 'Acompanhe o status', description: 'Sem Rota → Atribuído → Convertido ou Descartado.' },
        ],
      },
      {
        type: 'callout',
        tone: 'accent',
        text: 'O coordenador da região acompanha e faz triagem dos leads da região, mas não troca o integrador nem converte/descarta sem permissão específica — essas ações ficam com o Gestor ou o Integrador.',
      },
    ],
  },
];
