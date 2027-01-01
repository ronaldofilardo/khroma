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
          { title: 'Confirme em "Cadastrar Coordenador"', description: 'O coordenador passa a triar leads da região em modo somente leitura, sem acesso a financeiro ou estoque.' },
        ],
      },
    ],
  },
  {
    id: 'distribuicao',
    title: 'Estoque & Equipamentos da carteira (/painel/distribuicao)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'A rota /painel/distribuicao adapta o modo de exibição conforme o credenciamento do gestor:',
        ],
      },
      {
        type: 'defgrid',
        title: 'Dois modos de acesso',
        items: [
          {
            term: 'Distribuidor Autorizado (4 abas)',
            definition:
              'Abre em "Visão Consolidada" (padrão), seguida por "Estoque & Rastreamento", "Pedidos de Integradores" e "Meus Pedidos ao Suporte".',
          },
          {
            term: 'Gestor não-distribuidor (somente leitura)',
            definition:
              'Menu "Equipamentos & Pedidos" com as abas "Rastreio por Série" e "Pedidos dos Integradores", cobrindo toda a carteira — inclusive envios diretos do suporte central.',
          },
        ],
      },
      {
        type: 'checklist',
        title: 'Escalonamento de faltantes e recebimento (distribuidor)',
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
          { title: 'Central de Notificações', description: 'Pendências e avisos proativos da região.', href: '/painel/notificacoes', icon: 'inbox' },
          { title: 'Equipe', description: 'Coordenadores vinculados à carteira.', href: '/painel/equipe', icon: 'users' },
        ],
      },
    ],
  },
];
