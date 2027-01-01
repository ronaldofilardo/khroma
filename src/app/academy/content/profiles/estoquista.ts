import type { AcademyPage } from '../types';

export const ESTOQUISTA_PAGE: AcademyPage = {
  slug: 'estoquista',
  kind: 'profile',
  title: 'Manual do Estoquista',
  description: 'Conferência de entrada de equipamentos pelo leitor de QR code (scanner).',
  icon: 'scan',
  pills: ['ESTOQUISTA', 'Estoque central', 'Entrada por scanner'],
  summary:
    'O Estoquista usa um painel dedicado com uma única tela: o Leitor de Estoque, onde QR codes e números de série são conferidos contra o lote em aberto.',
  sections: [
    {
      id: 'scanner',
      title: 'Leitor de estoque (/painel/distribuicao/scanner)',
      blocks: [
        {
          type: 'paragraphs',
          items: [
            'Ao entrar no painel, você vai direto para o Leitor de Estoque. Este perfil é isento de aceite de termos, não usa a Central de Notificações e tem escopo restrito ao lote de recebimento ativo (sem dados pessoais de clientes ou financeiros).',
            'No cabeçalho, ao lado de "Ajuda", use "Reportar erro" para avisar o suporte sobre falhas (envia texto e rota, sem captura de tela). Sessões expiram após 30 min de inatividade ou 8 h contínuas.',
          ],
        },
        {
          type: 'steps',
          items: [
            { title: 'Selecione o lote em aberto', description: 'Confira código do lote, produto, fornecedor e quantidade esperada.' },
            { title: 'Aponte a câmera para o QR code', description: 'Use a lanterna se precisar. Cada leitura toca um beep de sucesso ou erro.' },
            { title: 'Alternativa: digitação manual', description: 'Se o código estiver danificado, digite o número de série no campo manual.' },
            { title: 'Observe reservas automáticas', description: 'Quando uma unidade já estiver reservada para pedido, a tela mostra "Reservado — Pedido PED-YYYY-NNNNN (separar para expedição)", sem dados pessoais do cliente.' },
            { title: 'Confira a gaveta de séries', description: 'Leu errado? Clique em "Estornar" na linha da série para remover do lote.' },
          ],
        },
        {
          type: 'callout',
          tone: 'ok',
          title: 'Lote concluído',
          text: 'Ao bater a quantidade esperada, a câmera pausa e novas leituras são bloqueadas. Selecione outro lote para continuar.',
        },
      ],
    },
    {
      id: 'rotina',
      title: 'Rotina e cuidados',
      blocks: [
        {
          type: 'checklist',
          title: 'Por lote',
          items: [
            'Conferir código, produto e quantidade esperada antes de começar.',
            'Separar fisicamente as unidades marcadas como "Reservado — Pedido PED-YYYY-NNNNN (separar para expedição)".',
            'Estornar leituras erradas na hora para evitar retrabalho.',
            'Avisar o SUPORTE via botão "Reportar erro" em caso de falha ou divergência de quantidade/produto fora do lote.',
          ],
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
            { question: 'O beep não toca quando escaneio.', answer: 'Confira a permissão de áudio do navegador e veja se o lote ainda está aberto.' },
            { question: 'Escaneiei a mesma série duas vezes.', answer: 'Use o botão "Estornar" na gaveta de séries antes de concluir o lote.' },
            { question: 'O QR code está rasgado ou apagado.', answer: 'Use a digitação manual do número de série — o registro funciona igual.' },
            { question: 'Preciso aceitar termos de uso ou olhar sino de avisos?', answer: 'Não. O perfil Estoquista é isento de aceite de termos e não utiliza a Central de Notificações.' },
          ],
        },
      ],
    },
  ],
};
