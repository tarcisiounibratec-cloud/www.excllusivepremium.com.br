export type ServiceId =
  | "ppf"
  | "polimento"
  | "polimento_express"
  | "vitrificacao"
  | "lavagem"
  | "revenda";

export type VehicleSize = "hatch_sedan" | "suv_picape";

export type AppointmentStatus =
  | "Agendado"
  | "Em Execução"
  | "Concluído"
  | "Cancelado";

export type PriceDisplayMode = "fixed" | "range" | "starting_from";

export interface ServiceSizePrice {
  min: number;
  max: number;
  mode: PriceDisplayMode;
  label: string;
}

export type ServicePricingMap = Record<
  ServiceId,
  Record<VehicleSize, ServiceSizePrice>
>;

export interface ServiceItem {
  id: ServiceId;
  code: string;
  name: string;
  shortName: string;
  tagline: string;
  summary: string;
  durationLabel: string;
  durabilityLabel: string;
  imageUrl: string;
  imageAlt: string;
  prices: Record<VehicleSize, ServiceSizePrice>;
  steps: string[];
  benefits: string[];
  recommendedFor: string;
}

export interface FaqItem {
  id: string;
  category:
    | "PPF"
    | "Vitrificação"
    | "Polimento"
    | "Lavagem & Revenda"
    | "Agendamento"
    | "Cursos";
  question: string;
  answer: string;
}

export type TrainingModality = "individual" | "turma";

export type TrainingFocus =
  | "completo"
  | "tecnico"
  | "gestao_pos_venda";

export type TrainingLeadStatus =
  | "Pendente"
  | "Em Contato"
  | "Confirmado"
  | "Arquivado";

export interface TrainingEnrollmentRecord {
  id: string;
  protocol: string;
  studentName: string;
  phone: string;
  modality: TrainingModality;
  focus: TrainingFocus;
  experienceLevel: string;
  status: TrainingLeadStatus;
  createdAt: string;
}

export interface StagePhotoRecord {
  id: string;
  stageIndex: number;
  imageUrl: string;
  caption?: string;
  watermarked: boolean;
  createdAt: string;
  whatsappNotifiedAt?: string;
}

export interface BeforeAfterItem {
  id: string;
  serviceId: ServiceId;
  title: string;
  vehicleModel: string;
  summary: string;
  beforeImageUrl: string;
  afterImageUrl: string;
  watermarked: boolean;
  createdAt: string;
}

export interface ServiceReviewRecord {
  id: string;
  clientName: string;
  vehicleModel: string;
  serviceId: ServiceId;
  serviceName: string;
  rating: number;
  message: string;
  createdAt: string;
}

export type MaintenanceMilestoneKind =
  | "inspecao_15_20d"
  | "manutencao_3m"
  | "manutencao_6m";

export type MaintenanceMilestoneStatus =
  | "Pendente"
  | "Agendado"
  | "Lembrete Enviado"
  | "Concluído";

export type ClientHealthStatus = "verde" | "amarelo" | "vermelho";

export interface MaintenanceMilestoneRecord {
  kind: MaintenanceMilestoneKind;
  title: string;
  dueDate: string;
  windowEndDate?: string;
  scheduledDate?: string;
  scheduledTimeSlot?: string;
  priceBrl: number;
  priceLabel: string;
  mandatory: boolean;
  status: MaintenanceMilestoneStatus;
  lastReminderSentAt?: string;
  completedDate?: string;
  notes?: string;
}

export interface MaintenancePlanRecord {
  deliveredDate: string;
  inspectionDate?: string;
  milestones: MaintenanceMilestoneRecord[];
}

export interface AppointmentRecord {
  id: string;
  protocol: string;
  clientName: string;
  phone: string;
  vehicleModel: string;
  plate: string;
  vehicleSize: VehicleSize;
  serviceId: ServiceId;
  serviceName: string;
  date: string;
  timeSlot: string;
  estimatedPriceLabel: string;
  status: AppointmentStatus;
  stageIndex: number;
  notes?: string;
  stagePhotos?: Record<string, StagePhotoRecord[]>;
  deliveredDate?: string;
  maintenancePlan?: MaintenancePlanRecord;
  createdAt: string;
}

export const SERVICE_STAGES = [
  "Check-in & Inspeção",
  "Descontaminação Técnica",
  "Execução em Estúdio",
  "Inspeção LED & Entrega",
] as const;

export const TIME_SLOTS = [
  "08:00",
  "09:30",
  "11:00",
  "13:30",
  "15:00",
  "16:30",
] as const;

export const STUDIO_INFO = {
  brandName: "Excllusive Embelezamento Automotivo",
  shortBrand: "EXCLLUSIVE",
  slogan: "Seu carro novo de novo",
  city: "João Pessoa, Paraíba",
  address: "Av. Etelvina Macedo de Mendonça, 238 — Torre, João Pessoa - PB",
  cep: "Bairro da Torre",
  reference: "Estúdio climatizado na Torre, João Pessoa - PB",
  phoneDisplay: "(83) 98813-3869",
  phoneHref: "tel:+5583988133869",
  whatsappNumber: "5583988133869",
  email: "atendimento@excllusiveestetica.com.br",
  instagram: "@excllusive.premium",
  hoursWeek: "Segunda a Sexta · 08h00 às 18h00",
  hoursSaturday: "Sábado · 08h00 às 13h00",
  digitalSupport: "Chat Automatizado & Agendamento · 24 horas",
  logoUrl: "/assets/aistudio/logo_Excllusive_BG_Preto_48508191.png",
  founderPhotoUrl: "/assets/aistudio/image_33ce36eb.png",
  heroImageUrl: "/src/assets/images/hero_detailing_studio_1797281702932.jpg",
};

export const SERVICES_CATALOG: ServiceItem[] = [
  {
    id: "ppf",
    code: "01",
    name: "Aplicação de PPF",
    shortName: "PPF",
    tagline: "Blindagem invisível autorregenerativa contra impactos e riscos",
    summary:
      "Película de poliuretano termoplástico transparente instalada com precisão milimétrica sobre a pintura original. Absorve impactos de pedras em rodovias, previne arranhões de estacionamento e regenera micro-marcas com o calor do sol.",
    durationLabel: "2 a 4 dias úteis",
    durabilityLabel: "Garantia de 7 a 10 anos",
    imageUrl: "/src/assets/images/model_ppf_studio_1797283602287.jpg",
    imageAlt:
      "Especialista Excllusive aplicando película protetora PPF transparente em SUV preto sob iluminação LED hexagonal",
    prices: {
      hatch_sedan: {
        min: 4800,
        max: 11500,
        mode: "starting_from",
        label: "A partir de R$ 4.800 (Frontal)",
      },
      suv_picape: {
        min: 5600,
        max: 13800,
        mode: "starting_from",
        label: "A partir de R$ 5.600 (Frontal)",
      },
    },
    steps: [
      "Lavagem detalhada e descontaminação completa das bordas e vincos",
      "Correção de pintura prévia para selar o verniz sem imperfeições",
      "Corte computadorizado específico para o modelo do veículo (sem lâmina na lataria)",
      "Aplicação em cabine climatizada e inspeção final com luz de detalhamento",
    ],
    benefits: [
      "Autorregeneração térmica de riscos superficiais",
      "Proteção física real contra cascalho, insetos e pequenos esbarrões",
      "Bloqueio UV que evita desbotamento e preserva o valor de revenda",
    ],
    recommendedFor:
      "Carros 0 km, veículos de estrada (BR-101/BR-230) e pinturas escuras ou exclusivas.",
  },
  {
    id: "polimento",
    code: "02",
    name: "Polimento Técnico",
    shortName: "Polimento",
    tagline: "Correção de verniz em múltiplos estágios e brilho profundo",
    summary:
      "Restauração técnica da transparência e reflexo da pintura através de máquinas roto-orbitais e compostos abrasivos controlados. Medimos a espessura do verniz painel por painel para remover hologramas, oxidação e riscos sem agredir a originalidade.",
    durationLabel: "1 a 2 dias úteis",
    durabilityLabel: "Remoção de até 90% dos defeitos",
    imageUrl: "/src/assets/images/model_polimento_studio_1797283603072.jpg",
    imageAlt:
      "Especialista Excllusive realizando polimento técnico com politriz em veículo SUV preto no estúdio",
    prices: {
      hatch_sedan: {
        min: 850,
        max: 1250,
        mode: "range",
        label: "R$ 850 a R$ 1.250",
      },
      suv_picape: {
        min: 1150,
        max: 1650,
        mode: "range",
        label: "R$ 1.150 a R$ 1.650",
      },
    },
    steps: [
      "Mapeamento digital da espessura de verniz em toda a carroceria",
      "Descontaminação com clay bar e removedor ferroso",
      "Etapas de corte, refino e lustro com boinas dedicadas",
      "Inspeção com lâmpada Scangrip e proteção selante inicial",
    ],
    benefits: [
      "Eliminação de teias de aranha (swirl marks) e manchas de sol",
      "Nivelamento óptico para reflexo espelhado sem hologramas",
      "Base ideal para receber vitrificação cerâmica",
    ],
    recommendedFor:
      "Veículos com pintura opaca, riscos de lava-jato ou manchas de chuva ácida.",
  },
  {
    id: "polimento_express",
    code: "03",
    name: "Polimento Express",
    shortName: "Pol. Express",
    tagline: "Praticidade e brilho intenso em etapa única no mesmo dia",
    summary:
      "Desenvolvido para quem busca praticidade e brilho imediato sem deixar o carro parado por dias. Em um único estágio técnico com composto lustro de alta performance e proteção selante, renovamos o reflexo da pintura e eliminamos marcas leves do dia a dia.",
    durationLabel: "3h30 a 5h (mesmo dia)",
    durabilityLabel: "Realce imediato + selante 6 meses",
    imageUrl: "/src/assets/images/model_polimento_studio_1797283603072.jpg",
    imageAlt:
      "Especialista Excllusive realizando polimento express com politriz roto-orbital para brilho rápido e praticidade",
    prices: {
      hatch_sedan: {
        min: 450,
        max: 580,
        mode: "range",
        label: "R$ 450 a R$ 580",
      },
      suv_picape: {
        min: 550,
        max: 690,
        mode: "range",
        label: "R$ 550 a R$ 690",
      },
    },
    steps: [
      "Lavagem técnica prévia e descontaminação rápida da pintura",
      "Polimento em etapa única (one-step) com boina híbrida para corte leve e lustro",
      "Remoção de resíduos e inspeção de reflexo sob iluminação LED",
      "Aplicação de selante sintético de proteção e brilho molhado",
    ],
    benefits: [
      "Entrega no mesmo dia com praticidade para a rotina em João Pessoa",
      "Devolve profundidade de cor e brilho espelhado rapidamente",
      "Excelente custo-benefício para manutenção estética periódica",
    ],
    recommendedFor:
      "Quem precisa de praticidade, brilho renovado rápido e entrega no mesmo dia.",
  },
  {
    id: "vitrificacao",
    code: "04",
    name: "Vitrificação Cerâmica",
    shortName: "Vitrificação",
    tagline: "Escudo nanocerâmico 9H contra maresia, sol e sujeira",
    summary:
      "Aplicação de coating cerâmico de alta concentração de sílica (SiO₂) que se funde quimicamente ao verniz. Cria uma barreira hidrofóbica essencial para o clima litorâneo de João Pessoa, protegendo contra maresia, radiação UV intensa e sujeira pesada.",
    durationLabel: "1 a 2 dias úteis",
    durabilityLabel: "Proteção de 3 a 5 anos",
    imageUrl: "/src/assets/images/model_vitrificacao_studio_1797283603331.jpg",
    imageAlt:
      "Especialista Excllusive aplicando vitrificação cerâmica 9H em capô preto espelhado no estúdio",
    prices: {
      hatch_sedan: {
        min: 1400,
        max: 1900,
        mode: "range",
        label: "R$ 1.400 a R$ 1.900",
      },
      suv_picape: {
        min: 1750,
        max: 2400,
        mode: "range",
        label: "R$ 1.750 a R$ 2.400",
      },
    },
    steps: [
      "Lavagem técnica e descontaminação química/mecânica completa",
      "Polimento técnico de refino para maximizar o brilho antes da selagem",
      "Aplicação controlada do coating 9H em estúdio livre de poeira",
      "Tempo de cura monitorado por infravermelho e entrega certificada",
    ],
    benefits: [
      "Efeito hidrofóbico extremo: água e lama escorrem com facilidade",
      "Resistência química contra maresia do litoral e fezes de aves",
      "Facilita muito as lavagens semanais e mantém brilho molhado duradouro",
    ],
    recommendedFor:
      "Quem mora próximo ao litoral, estaciona ao sol ou quer manter o carro impecável por anos.",
  },
  {
    id: "lavagem",
    code: "05",
    name: "Lavagem Premium",
    shortName: "Lavagem",
    tagline: "Higienização externa e interna segura com zero atrito",
    summary:
      "Esqueça escovas agressivas e produtos ácidos. Nossa Lavagem Premium utiliza pré-lavagem em neve (snow foam) com pH neutro, dois baldes com separador de partículas, pincelamento milimétrico de frisos e acabamento nobre em plásticos e pneus.",
    durationLabel: "2h30 a 3h30",
    durabilityLabel: "Manutenção segura e cera líquida",
    imageUrl: "/src/assets/images/model_lavagem_studio_1797283602017.jpg",
    imageAlt:
      "Especialista Excllusive realizando acabamento detalhado com pincel e microfibra na Lavagem Premium",
    prices: {
      hatch_sedan: {
        min: 150,
        max: 150,
        mode: "fixed",
        label: "R$ 150",
      },
      suv_picape: {
        min: 150,
        max: 150,
        mode: "fixed",
        label: "R$ 150",
      },
    },
    steps: [
      "Pré-lavagem com snow foam pH neutro para soltar areia e fuligem sem esfregar",
      "Limpeza detalhada de rodas, pinças e caixas de roda com descontaminante ferroso",
      "Pincelamento de emblemas, grades, borrachas e cantos de porta",
      "Aspiração interna criteriosa, limpeza de painel e selante líquido na pintura",
    ],
    benefits: [
      "Preserva vitrificação, PPF ou pintura original sem criar micro-riscos",
      "Condicionamento acetinado de pneus e plásticos sem aspecto oleoso",
      "Interior higienizado com fragrância leve e toque seco",
    ],
    recommendedFor:
      "Manutenção quinzenal ou mensal de veículos vitrificados, com PPF ou carros de uso diário.",
  },
  {
    id: "revenda",
    code: "06",
    name: "Preparação para Revenda",
    shortName: "Revenda",
    tagline: "Valorização estética imediata para vender mais rápido e melhor",
    summary:
      "Pacote completo desenhado para quem vai anunciar o carro ou entregar na troca. Recuperamos a aparência de carro novo por dentro e por fora: revitalização de pintura, faróis, motor, plásticos externos e higienização interna profunda.",
    durationLabel: "1 dia útil (6h a 8h)",
    durabilityLabel: "Valorização estética imediata",
    imageUrl: "/assets/aistudio/image_33ce36eb.png",
    imageAlt:
      "Especialista Excllusive no estúdio de preparação automotiva com equipamentos profissionais",
    prices: {
      hatch_sedan: {
        min: 950,
        max: 950,
        mode: "fixed",
        label: "R$ 950",
      },
      suv_picape: {
        min: 950,
        max: 950,
        mode: "fixed",
        label: "R$ 950",
      },
    },
    steps: [
      "Lavagem técnica completa + limpeza segura e condicionamento do cofre do motor",
      "Higienização de bancos (tecido ou couro), teto, carpetes e saídas de ar",
      "Polimento comercial de brilho + revitalização de faróis amarelados",
      "Restauração de plásticos externos e ensaio de entrega pronto para fotos de anúncio",
    ],
    benefits: [
      "Aumenta a percepção de cuidado e reduz margem de pechincha na negociação",
      "Elimina odores internos, manchas de estofado e opacidade dos faróis",
      "Entrega rápida no mesmo dia com resultado visual impactante",
    ],
    recommendedFor:
      "Proprietários que vão anunciar em portais ou concessionárias e buscam valorização máxima.",
  },
];

export const FAQ_ITEMS: FaqItem[] = [
  {
    id: "faq-1",
    category: "PPF",
    question: "Qual é a diferença entre PPF e Vitrificação Cerâmica?",
    answer:
      "O PPF é uma película física transparente de poliuretano que absorve impactos de pedras, evita arranhões profundos e se autorregenera com o calor. Já a vitrificação cerâmica é um revestimento líquido químico (SiO₂) que cria brilho espelhado, intensa repelência à água e proteção contra sol, maresia e seiva, mas não impede batidas de pedra. Muitos clientes combinam PPF na frente e vitrificação no restante do carro.",
  },
  {
    id: "faq-2",
    category: "PPF",
    question: "O PPF amarela com o sol forte de João Pessoa ou estraga a pintura?",
    answer:
      "Não. Utilizamos películas de poliuretano TPU premium com filtro UV estabilizado e garantia de 7 a 10 anos contra amarelamento, bolhas ou rachaduras. Quando removido corretamente no futuro, o verniz original abaixo estará intacto como no dia da aplicação.",
  },
  {
    id: "faq-3",
    category: "Vitrificação",
    question: "Quanto tempo dura a vitrificação e quais cuidados devo ter depois?",
    answer:
      "Dependendo do pacote escolhido, a proteção dura de 3 a 5 anos. Após a aplicação, recomendamos aguardar 7 dias antes da primeira lavagem e utilizar sempre lava-jatos que trabalhem com shampoo pH neutro (ou nossa Lavagem Premium) para manter o efeito hidrofóbico no auge.",
  },
  {
    id: "faq-4",
    category: "Polimento",
    question: "O polimento técnico afina demais ou danifica o verniz do carro?",
    answer:
      "Não quando feito com medição técnica. Antes de encostar a politriz, medimos a espessura da pintura em micrômetros em todo o veículo para escolher boinas e compostos que corrigem os defeitos removendo uma fração mínima e segura do verniz.",
  },
  {
    id: "faq-5",
    category: "Lavagem & Revenda",
    question: "A Preparação para Revenda inclui limpeza do motor e higienização de bancos?",
    answer:
      "Sim. O pacote de Preparação para Revenda inclui limpeza técnica segura do cofre do motor (sem jato de pressão direto em módulos eletrônicos), higienização dos bancos com hidratação de couro ou extração em tecido, revitalização dos plásticos, polimento de brilho e restauração de faróis.",
  },
  {
    id: "faq-6",
    category: "Lavagem & Revenda",
    question: "Quanto tempo leva a Lavagem Premium e posso aguardar no local?",
    answer:
      "A Lavagem Premium (R$ 150) leva entre 2h30 e 3h30 porque cada emblema, caixa de roda e canto interno é detalhado manualmente sem pressa. Você pode aguardar na nossa área climatizada com Wi-Fi na Torre ou acompanhar o andamento pelo histórico de atendimento no site.",
  },
  {
    id: "faq-7",
    category: "Agendamento",
    question: "Como funciona o agendamento online e o acompanhamento do serviço?",
    answer:
      "Basta preencher o formulário de agendamento neste site escolhendo serviço, porte do veículo, data e horário. Você recebe na hora um código de protocolo (ex: EXC-2026-0145) e pode consultar na aba Histórico de Atendimento a placa ou o protocolo para acompanhar em qual etapa seu carro está.",
  },
  {
    id: "faq-8",
    category: "Agendamento",
    question: "Preciso pagar sinal antecipado para reservar horário?",
    answer:
      "Para Lavagem Premium, Polimento Técnico, Polimento Express, Vitrificação e Preparação para Revenda, o agendamento direto garante sua vaga sem cobrança antecipada. Para aplicação de PPF (que envolve reserva de material sob medida), nossa equipe confirma o corte após a inspeção inicial.",
  },
  {
    id: "faq-9",
    category: "Cursos",
    question: "Como funciona o método de treinamento 'Seja Excllusivo'?",
    answer:
      "O método 'Seja Excllusivo' condensa 16 anos de experiência prática em estética automotiva de alto padrão. O aluno aprende presencialmente no estúdio na Torre desde a execução técnica (PPF, polimento, vitrificação, lavagem e preparação para revenda) até precificação lucrativa, atendimento e pós-venda.",
  },
  {
    id: "faq-10",
    category: "Cursos",
    question: "Posso fazer o curso 'Seja Excllusivo' de forma individual ou em turma?",
    answer:
      "Sim. Oferecemos tanto o formato Individual (mentoria 1-on-1 personalizada no seu ritmo e foco de negócio) quanto em Turmas reduzidas (prática intensiva em veículos reais com troca de experiências e certificado oficial).",
  },
];

export const TRAINING_PROGRAM = {
  methodName: "Seja Excllusivo",
  yearsExperience: 16,
  imageUrl: "/src/assets/images/seja_excllusivo_training_1797283605781.jpg",
  imageAlt:
    "Instrutor Excllusive ensinando medição de verniz e polimento técnico para alunos no estúdio",
  modalities: [
    {
      id: "individual" as TrainingModality,
      title: "Treinamento Individual",
      subtitle: "Imersão 1-on-1 exclusiva",
      duration: "2 a 4 dias (agenda sob medida)",
      description:
        "Acompanhamento individual direto na bancada e nos carros do estúdio, adaptado ao seu nível técnico e aos objetivos da sua operação.",
      highlights: [
        "100% do tempo prático focado nas suas maiores dúvidas",
        "Análise direta de estrutura, equipamentos e tabela de preços para sua cidade",
        "Datas flexíveis combinadas diretamente com o instrutor",
      ],
    },
    {
      id: "turma" as TrainingModality,
      title: "Treinamento em Turmas",
      subtitle: "Turmas reduzidas em estúdio",
      duration: "3 dias intensivos (prática em veículos reais)",
      description:
        "Capacitação presencial em grupos pequenos para garantir que cada aluno opere máquinas, aplique proteção e domine atendimento e pós-venda.",
      highlights: [
        "Máximo de 4 alunos por turma para prática real sem fila",
        "Networking com outros profissionais e troca de experiências de mercado",
        "Certificado oficial do método Seja Excllusivo + apostila técnica",
      ],
    },
  ],
  pillars: [
    {
      code: "01",
      title: "Execução Técnica dos Serviços",
      description:
        "Domínio prático completo: lavagem técnica sem atrito, descontaminação, medição de verniz, polimento técnico e express, vitrificação 9H, preparação para revenda e introdução à aplicação de PPF.",
    },
    {
      code: "02",
      title: "Precificação e Gestão Lucrativa",
      description:
        "Aprenda a calcular custo real de hora de estúdio, consumo de insumos, margem por serviço, criação de pacotes por porte de veículo e estratégias para não competir por preço baixo.",
    },
    {
      code: "03",
      title: "Atendimento, Vendas e Pós-Venda",
      description:
        "Roteiro de inspeção na recepção do veículo, apresentação consultiva de valor, entrega documentada sob iluminação LED e protocolo de pós-venda para gerar recorrência e indicações.",
    },
  ],
};

export const INITIAL_APPOINTMENTS: AppointmentRecord[] = [
  {
    id: "seed-1",
    protocol: "EXC-2026-0104",
    clientName: "Rafael Albuquerque",
    phone: "(83) 99641-2218",
    vehicleModel: "Porsche Macan S",
    plate: "QSA4B21",
    vehicleSize: "suv_picape",
    serviceId: "vitrificacao",
    serviceName: "Vitrificação Cerâmica",
    date: "2026-12-14",
    timeSlot: "09:30",
    estimatedPriceLabel: "R$ 1.750 a R$ 2.400",
    status: "Em Execução",
    stageIndex: 2,
    notes: "Aplicação de coating 9H 5 anos + proteção nos vidros.",
    createdAt: "2026-12-14T09:15:00.000Z",
  },
  {
    id: "seed-2",
    protocol: "EXC-2026-0103",
    clientName: "Camila Nóbrega",
    phone: "(83) 99105-7740",
    vehicleModel: "Toyota Corolla Cross XRX",
    plate: "RGL8E19",
    vehicleSize: "suv_picape",
    serviceId: "ppf",
    serviceName: "Aplicação de PPF",
    date: "2026-12-16",
    timeSlot: "08:00",
    estimatedPriceLabel: "A partir de R$ 5.600 (Frontal)",
    status: "Agendado",
    stageIndex: 0,
    notes: "Pacote PPF Frontal completo + conchas das maçanetas.",
    createdAt: "2026-12-13T18:40:00.000Z",
  },
  {
    id: "seed-3",
    protocol: "EXC-2026-0098",
    clientName: "Lucas Montenegro",
    phone: "(83) 98824-3190",
    vehicleModel: "Honda Civic Touring",
    plate: "NPO2C77",
    vehicleSize: "hatch_sedan",
    serviceId: "revenda",
    serviceName: "Preparação para Revenda",
    date: "2026-12-11",
    timeSlot: "08:00",
    estimatedPriceLabel: "R$ 950",
    status: "Concluído",
    stageIndex: 3,
    notes: "Higienização interna, faróis e polimento comercial concluídos.",
    createdAt: "2026-12-10T14:20:00.000Z",
  },
];

export const DEFAULT_SERVICE_PRICING: ServicePricingMap =
  SERVICES_CATALOG.reduce((acc, item) => {
    acc[item.id] = {
      hatch_sedan: { ...item.prices.hatch_sedan },
      suv_picape: { ...item.prices.suv_picape },
    };
    return acc;
  }, {} as ServicePricingMap);

export const INITIAL_TRAINING_ENROLLMENTS: TrainingEnrollmentRecord[] = [
  {
    id: "trn-seed-1",
    protocol: "SEJ-2026-001",
    studentName: "Matheus Cavalcanti",
    phone: "(83) 99318-4420",
    modality: "individual",
    focus: "completo",
    experienceLevel: "Dono de estética ou loja automotiva",
    status: "Em Contato",
    createdAt: "2026-12-13T11:20:00.000Z",
  },
  {
    id: "trn-seed-2",
    protocol: "SEJ-2026-002",
    studentName: "Fernanda Queiroz",
    phone: "(83) 98752-1904",
    modality: "turma",
    focus: "tecnico",
    experienceLevel: "Iniciante (quero entrar no mercado)",
    status: "Pendente",
    createdAt: "2026-12-14T16:45:00.000Z",
  },
];

export const INITIAL_BEFORE_AFTER: BeforeAfterItem[] = [
  {
    id: "ba-seed-ppf",
    serviceId: "ppf",
    title: "Blindagem Frontal com Película TPU",
    vehicleModel: "Toyota Corolla Cross XRX",
    summary:
      "Descontaminação de bordas e aplicação de PPF autorregenerativo em capô, para-choque e retrovisores sem lâmina na lataria.",
    beforeImageUrl: "/src/assets/images/service_ppf_film_1797281703456.jpg",
    afterImageUrl: "/src/assets/images/model_ppf_studio_1797283602287.jpg",
    watermarked: false,
    createdAt: "2026-12-11T15:00:00.000Z",
  },
  {
    id: "ba-seed-polimento",
    serviceId: "polimento",
    title: "Correção de Verniz em 3 Estágios",
    vehicleModel: "BMW 320i M Sport",
    summary:
      "Remoção de teias de aranha e hologramas de lavagem com nivelamento óptico e brilho profundo.",
    beforeImageUrl:
      "/src/assets/images/service_polimento_lavagem_1797281704364.jpg",
    afterImageUrl: "/src/assets/images/model_polimento_studio_1797283603072.jpg",
    watermarked: false,
    createdAt: "2026-12-12T10:30:00.000Z",
  },
  {
    id: "ba-seed-vitrificacao",
    serviceId: "vitrificacao",
    title: "Proteção Nanocerâmica 9H Antimarésia",
    vehicleModel: "Porsche Macan S",
    summary:
      "Preparo de verniz em estúdio fechado e cura controlada de coating 9H com alta hidrofobia para o litoral de João Pessoa.",
    beforeImageUrl:
      "/src/assets/images/service_ceramic_vitrificacao_1797281704821.jpg",
    afterImageUrl:
      "/src/assets/images/model_vitrificacao_studio_1797283603331.jpg",
    watermarked: false,
    createdAt: "2026-12-13T17:20:00.000Z",
  },
];

export const INITIAL_REVIEWS: ServiceReviewRecord[] = [
  {
    id: "rev-seed-1",
    clientName: "Rafael Albuquerque",
    vehicleModel: "Porsche Macan S",
    serviceId: "vitrificacao",
    serviceName: "Vitrificação Cerâmica",
    rating: 5,
    message:
      "Recebi as fotos de cada etapa pelo WhatsApp e acompanhei no site até a inspeção no LED. O brilho molhado e a proteção contra a maresia superaram todas as expectativas.",
    createdAt: "2026-12-14T18:10:00.000Z",
  },
  {
    id: "rev-seed-2",
    clientName: "Lucas Montenegro",
    vehicleModel: "Honda Civic Touring",
    serviceId: "revenda",
    serviceName: "Preparação para Revenda",
    rating: 5,
    message:
      "Fiz a preparação de R$ 950 antes de anunciar meu Civic. O motor, os bancos e os faróis ficaram impecáveis e consegui fechar a venda no mesmo fim de semana.",
    createdAt: "2026-12-12T14:40:00.000Z",
  },
  {
    id: "rev-seed-3",
    clientName: "Beatriz Medeiros",
    vehicleModel: "Jeep Compass Longitude",
    serviceId: "polimento_express",
    serviceName: "Polimento Express",
    rating: 5,
    message:
      "Precisava de algo rápido no mesmo dia e o Polimento Express tirou toda a opacidade da pintura preta. Atendimento transparente na Torre.",
    createdAt: "2026-12-10T17:05:00.000Z",
  },
];

