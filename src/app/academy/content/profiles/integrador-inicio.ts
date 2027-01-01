import type { AcademySection } from '../types';

export const INTEGRADOR_INICIO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'visao-geral',
    title: 'Primeiros passos e tela inicial (/painel)',
    blocks: [
      {
        type: 'paragraphs',
        items: [
          'No primeiro acesso, você vê a tela "Aceite os termos para continuar". Leia e aceite para abrir o painel.',
          'No topo, a faixa recolhível "Entenda o fluxo completo" mostra cada etapa da rotina ("Ver mapa completo" / "Ocultar"), com atalhos diretos para este manual e para o painel.',
          'A tela inicial mostra 3 cartões ("Clientes ativos", "Ativos vinculados" e "Leads em aberto"), atalhos rápidos, o sino de avisos e o botão "Reportar erro" (envia descrição e rota sem imagem, gerando protocolo para o suporte).',
        ],
      },
      {
        type: 'steps',
        items: [
          { title: 'Aceite os termos de uso', description: 'Role o texto e confirme o aceite no primeiro acesso.' },
          { title: 'Siga o guia de primeiros passos', description: 'Conclua Termo de Adesão, Configuração de Cobrança e 1º Cliente.' },
          { title: 'Trabalha sozinho? Marque a opção', description: 'Em Equipe Técnica, clique em "Eu realizo as instalações (Sem equipe adicional)".' },
          { title: 'Atenção à sessão', description: 'O sistema desconecta após 30 min de inatividade ou 8 h contínuas de uso.' },
        ],
      },
    ],
  },
];
