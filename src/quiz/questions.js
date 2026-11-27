// Perguntas baseadas EXCLUSIVAMENTE no conteúdo dos áudios do documentário.
// `scene` = capítulo cujo cenário 3D aparece ao fundo da fase.
export const QUESTIONS = [
  {
    chapter: '01', topic: 'HISTÓRIA DA TOMOGRAFIA', scene: 'historia',
    q: 'Segundo o documentário, em que ano aconteceu a descoberta do raio-X?',
    options: ['1895', '1905', '1945', '1960'],
    answer: 0,
    explain: 'Em 1895 foi a descoberta do raio-X — ela revolucionou a medicina ao permitir ver o interior do corpo sem cirurgia.',
  },
  {
    chapter: '01', topic: 'A ESCALA DE HOUNSFIELD', scene: 'hounsfield',
    q: 'Na escala de Hounsfield, qual é o valor da ÁGUA?',
    options: ['0 HU', '−1000 HU', '+1000 HU', '+60 HU'],
    answer: 0,
    explain: 'A água fica exatamente no zero (cinza neutro). O ar vai para −1000 HU (preto) e ossos e metais ficam acima de +1000 HU.',
  },
  {
    chapter: '02', topic: 'O QUE É TOMOGRAFIA', scene: 'oque',
    q: 'A tomografia computadorizada é um exame de imagem que utiliza…',
    options: ['Raio-X e processamento computacional', 'Ímãs e ondas de rádio', 'Ultrassom e gel condutor', 'Luz visível e lentes'],
    answer: 0,
    explain: 'Ela usa raio-X e processamento computacional para produzir imagens detalhadas das estruturas internas do organismo.',
  },
  {
    chapter: '02', topic: 'O QUE É TOMOGRAFIA', scene: 'oque',
    q: 'Qual lei física explica como a intensidade da radiação diminui ao atravessar um material?',
    options: ['Lei de Beer-Lambert', 'Lei de Ohm', 'Lei de Hooke', 'Lei da Gravitação'],
    answer: 0,
    explain: 'A lei de Beer-Lambert demonstra matematicamente como a intensidade da radiação diminui ao atravessar determinado material.',
  },
  {
    chapter: '03', topic: 'ENTENDENDO UM RAIO-X', scene: 'raiox',
    q: 'Na imagem de raio-X, o que o BRANCO representa?',
    options: ['Materiais densos, como os ossos', 'Acúmulo de ar', 'Tecidos moles', 'Áreas sem tecido'],
    answer: 0,
    explain: 'O branco representa materiais densos, como os ossos. Áreas cinzentas são tecidos moles e as escuras, ar ou áreas menos densas.',
  },
  {
    chapter: '04', topic: 'ESTRUTURA DA MÁQUINA', scene: 'estrutura',
    q: 'Como se chama o túnel em formato de anel do tomógrafo?',
    options: ['Gantry', 'Colimador', 'Bobina', 'Console'],
    answer: 0,
    explain: 'O gantry é o túnel em formato de anel. Dentro dele ficam, frente a frente, o tubo de raio-X e o detector.',
  },
  {
    chapter: '04', topic: 'ESTRUTURA DA MÁQUINA', scene: 'estrutura',
    q: 'Por que é preciso tirar brincos, zíperes e chaves antes do exame?',
    options: [
      'O metal bloqueia o raio-X e cria artefatos que borram a imagem',
      'Os ímãs do tomógrafo puxariam o metal',
      'O metal faz o tubo girar mais devagar',
      'O metal desliga os detectores da máquina',
    ],
    answer: 0,
    explain: 'O tomógrafo não tem ímãs. O metal é denso demais: o detector fica “cego” e surgem raios em formato de estrela que borram a imagem.',
  },
  {
    chapter: '05', topic: 'PROCESSO DA TOMOGRAFIA', scene: 'processo',
    q: 'O que é a ATENUAÇÃO da radiação?',
    options: [
      'A redução da intensidade ao atravessar os tecidos',
      'O aumento da energia dos raios X',
      'A rotação da mesa do paciente',
      'A cor que a imagem recebe no monitor',
    ],
    answer: 0,
    explain: 'Parte da radiação é absorvida ou interage com os tecidos, e sua intensidade diminui: essa redução é a atenuação.',
  },
  {
    chapter: '06', topic: 'ONDE É UTILIZADA', scene: 'usos',
    q: 'Na segurança aeroportuária, para que a tomografia é utilizada?',
    options: ['Analisar bagagens em diferentes ângulos', 'Medir a altura dos passageiros', 'Estudar rochas e minerais', 'Avaliar tumores'],
    answer: 0,
    explain: 'Alguns equipamentos de aeroporto usam a tomografia para analisar bagagens em diferentes ângulos e ver os objetos no interior.',
  },
  {
    chapter: '07', topic: 'CUIDADOS COM A TOMOGRAFIA', scene: 'cuidados',
    q: 'Quanto MAIS radiação consegue atravessar uma estrutura, ela aparece na imagem…',
    options: ['Mais escura', 'Mais clara', 'Colorida', 'Invisível'],
    answer: 0,
    explain: 'Quanto mais radiação atravessa, mais escura a estrutura aparece; quanto mais ela absorve, mais clara.',
  },
];
