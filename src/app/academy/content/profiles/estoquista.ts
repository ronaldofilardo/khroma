import type { AcademyPage } from '../types';

export const ESTOQUISTA_PAGE: AcademyPage = {
  slug: 'estoquista',
  kind: 'profile',
  title: 'Manual do Estoquista',
  description: 'Conferência de entrada de equipamentos pelo leitor de QR code (scanner).',
  icon: 'scan',
  pills: ['ESTOQUISTA', 'Estoque central', 'Entrada por scanner'],
  summary:
    'O Estoquista trabalha em um shell próprio do painel: a única tela é o Leitor de Estoque, onde QR codes e números de série são conferidos contra o lote em aberto.',
  sections: [
    {
      id: 'scanner',
      title: 'Leitor de estoque (scanner QR code)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Ao entrar no painel, o ESTOQUISTA é direcionado automaticamente para /painel/distribuicao/scanner. É a tela de conferência contínua de remessas recebidas.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Selecione o lote', description: 'Cada lote traz código, produto, fornecedor e quantidade esperada.' },
            { title: 'Aponte a câmera para o QR code', description: 'Lanterna disponível; a leitura tem feedback sonoro (beep de sucesso/erro).' },
            { title: 'Alternativa: digitação manual', description: 'Sem câmera ou código danificado? Use a entrada manual de série.' },
            { title: 'Confira a gaveta de séries', description: 'Cada série escaneada aparece na lista, com opção "Remover".' },
            { title: 'Acompanhe o progresso', description: 'Contador ao vivo: registrado / esperado.' },
          ],
        },
        {
          type: 'callout',
          tone: 'ok',
          title: 'Lote concluído',
          text: 'Quando o nº de inventários registrados atinge a quantidade esperada, a câmera pausa e novas leituras são bloqueadas — selecione outro lote para continuar.',
        },
      ],
    },
    {
      id: 'rotina',
      title: 'Rotina de trabalho',
      blocks: [
        {
          type: 'checklist',
          title: 'Por lote',
          items: [
            'Conferir código, produto e quantidade esperada antes de começar.',
            'Escanear sequencialmente, sem pular equipamentos.',
            'Remover leituras erradas na hora (evita retrabalho no fechamento).',
            'Fechar o lote ao bater a quantidade e registrar pendências ao SUPORTE.',
          ],
        },
        {
          type: 'callout',
          tone: 'warn',
          text: 'O acesso exige a permissão de entrada de estoque (equipment:stock-entry). Sem ela, o sistema devolve você para a home. Divergência de quantidade? Acione o SUPORTE antes de encerrar o lote.',
        },
      ],
    },
    {
      id: 'faq',
      title: 'Perguntas frequentes do estoquista',
      blocks: [
        {
          type: 'faq',
          items: [
            { question: 'O beep não toca quando escaneio. O que fazer?', answer: 'Confira o bloqueio de permissão de áudio do navegador e se o lote está ainda em aberto — com lote concluído, a câmera fica pausada e as leituras são bloqueadas.' },
            { question: 'Escaneio a mesma série duas vezes.', answer: 'Remova a leitura duplicada na gaveta de séries antes de o lote ser concluído.' },
            { question: 'O QR code está danificado.', answer: 'Use a digitação manual do número de série (ManualSerialInput) — o resultado é o mesmo.' },
            { question: 'Recebi um equipamento fora do lote.', answer: 'Não force a leitura: registre a pendência com o SUPORTE para abrir/ajustar o lote correto.' },
          ],
        },
      ],
    },
  ],
};
