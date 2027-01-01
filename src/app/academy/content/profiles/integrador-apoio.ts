import type { AcademySection } from '../types';

export const INTEGRADOR_APOIO_SECTIONS: readonly AcademySection[] = [
  {
    id: 'problemas-comuns',
    title: 'Deu erro ou travou? O que fazer na hora',
    blocks: [
      {
        type: 'faq',
        items: [
          { question: 'A caixa chegou, mas o aparelho não aparece para registrar GPS.', answer: 'Abra o cliente e veja o aviso azul "Equipamentos recebidos para este cliente aguardando vínculo". Clique em "Vincular agora ↓" primeiro.' },
          { question: 'Estou no subsolo e o GPS não pega sinal.', answer: 'Marque "Ambiente interno (subsolo/galpão — exige QR com GPS fraco)" e leia o QR Code da etiqueta. Sem sinal nenhum, marque "Sem sinal GPS (exige justificativa e QR/Série)".' },
          { question: 'Fiquei sem internet na casa do cliente.', answer: 'O sistema salva na fila do aparelho. Assim que voltar o sinal, abra o cliente e clique em "Sincronizar agora". Não clique em "Sair" antes disso.' },
          { question: 'O cliente pagou, mas ainda aparece "Pendente".', answer: 'Vá em Financeiro > "Cobranças aos Meus Clientes" e clique em "Atualizar status". Lembre que cobranças feitas fora do KHROMA não aparecem aqui.' },
          { question: 'Errei o CPF, CNPJ ou endereço do cliente.', answer: 'Abra o cliente, clique em "Editar dados", corrija os campos e toque em "Salvar alterações".' },
          { question: 'Por que não consigo colocar serviço no totem ou painel?', answer: 'Serviços extras só entram em câmeras. Totem e painel não recebem serviço extra. A licença CRM e a Personalização de APP valem para a conta toda.' },
          { question: 'Apareceu um erro na tela. Como avisar o suporte?', answer: 'Clique em "Reportar erro" no topo do painel. Descreva o que aconteceu (não precisa enviar imagem) e guarde o número do protocolo.' },
          { question: 'Fui desconectado sozinho do painel.', answer: 'Por segurança, a sessão expira após 30 minutos de inatividade ou 8 horas contínuas de uso. Basta entrar novamente.' },
        ],
      },
    ],
  },
  {
    id: 'rotas-complementares',
    title: 'Atalhos úteis do painel',
    blocks: [
      {
        type: 'cards',
        items: [
          { title: 'Central de Notificações', description: 'Veja pendências que exigem ação e avisos recentes.', href: '/painel/notificacoes', icon: 'inbox' },
          { title: 'Meus leads', description: 'Fila de contatos para atender e converter.', href: '/painel/meus-leads', icon: 'users' },
          { title: 'Clientes', description: 'Contas, equipamentos, localização e serviços.', href: '/painel/consumidores', icon: 'briefcase' },
        ],
      },
    ],
  },
];
