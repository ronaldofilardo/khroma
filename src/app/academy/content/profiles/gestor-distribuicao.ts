import type { AcademySection } from '../types';

export const GESTOR_DISTRIBUICAO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'equipe',
    title: 'Equipe interna — coordenadores (/painel/equipe)',
    blocks: [
      {
        type: 'steps',
        items: [
          { title: 'Clique em "+ Novo Coordenador"', description: 'Preencha nome completo, e-mail e senha inicial (mínimo 8 caracteres).' },
          { title: 'Confirme em "Cadastrar Coordenador"', description: 'O coordenador passa a triar leads da região sem acesso a financeiro ou estoque.' },
        ],
      },
    ],
  },
  {
    id: 'distribuicao',
    title: 'Estoque de distribuição (distribuidores autorizados)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'Visível apenas para distribuidores autorizados em /painel/distribuicao, nas abas: Estoque & Rastreamento, Pedidos de Integradores e Meus Pedidos ao Suporte.',
        ],
      },
      {
        type: 'checklist',
        title: 'Escalonamento de faltantes e recebimento',
        items: [
          'Quando faltar estoque local, o banner indica a quantidade e exibe "Enviar tudo que falta ao Suporte".',
          'No modal "Enviar faltantes ao Suporte Central", revise os itens e clique em "Confirmar envio".',
          'Ao confirmar o recebimento físico, as unidades ficam reservadas em ordem de chegada (FIFO) e os pedidos de origem reabrem automaticamente.',
        ],
      },
    ],
  },
  {
    id: 'rotas-complementares',
    title: 'Atalhos úteis',
    blocks: [
      {
        type: 'cards',
        items: [
          { title: 'Saúde Financeira', description: 'Semáforo de integradores e clientes em atenção.', href: '/painel/saude-financeira', icon: 'shield' },
          { title: 'Central de Notificações', description: 'Pendências que exigem ação e avisos da região.', href: '/painel/notificacoes', icon: 'inbox' },
          { title: 'Equipe', description: 'Coordenadores vinculados à carteira.', href: '/painel/equipe', icon: 'users' },
        ],
      },
    ],
  },
];
