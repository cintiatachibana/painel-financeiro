// ─── Regras de categorização ──────────────────────────────────────────────────
// A ordem importa: a primeira regra que bater vence.
const CATEGORIES = [
  { name: 'Investimentos', keywords: ['XP INVESTIMENTOS','TESOURO DIRETO','NUINVEST','TED ENVIADA XP','RICO ','CLEAR CORRETORA','BTG PACTUAL INVEST','WARREN','KINVO'] },
  { name: 'Receitas',      keywords: ['CREDITO SALARIO','PIX RECEBIDO','TED RECEBIDA','CREDITO PLR','SALARIO','PAGAMENTO RECEBIDO'] },
  { name: 'Moradia',       keywords: ['CONDOMINIO','FINANCIAMENTO IMOB','ENEL ENERGIA','ENERGIA ELETRICA','CPFL','COMGAS','SABESP','CEDAE','EMBASA','ALUGUEL','SINISTRO IMO'] },
  { name: 'Saúde',         keywords: ['BRADESCO SAUDE','UNIMED','AMIL','SULAMERICA SAUDE','HAPVIDA','NOTREDAME','DROGASIL','DROGA','FARMACIA','ULTRAFARMA','DROGARIA','SMART FIT','ACADEMIA','GYMPASS','BIOLAB','LABORATORIO','CLINICA','HOSPITAL','MEDICO','DENTISTA','FISIO'] },
  { name: 'Alimentação',   keywords: ['PAO DE ACUCAR','CARREFOUR','EXTRA HIPER','HORTIFRUTI','PADARIA','SUPERMERCADO','PREZUNIC','MUNDO VERDE','ATACADAO','ST MARCHE','MINUTO PAGO','SACOLAO','FEIRA','MERCADINHO','QUITANDA','TENDA ATACADO','ASSAI','SAMS CLUB'] },
  { name: 'Delivery',      keywords: ['IFOOD','RAPPI','UBER EATS','JAMES DELIVERY'] },
  { name: 'Transporte',    keywords: ['UBER','99APP','CABIFY','POSTO ','SHELL','IPIRANGA','PETROBRAS','BR DISTRIBUIDORA','COMBUSTIVEL','GASOLINA','ESTACIONAMENTO','ESTAPAR','MULTIPARK','YELLOW','BIKITCHOU','BICICLETA'] },
  { name: 'Educação',      keywords: ['ESCOLA','COLEGIO','UNIVERSIDADE','FACULDADE','CURSO','BILINGUE','CURSINHO','WIZARD','CCAA','KUMON','FISK','UNIP','ANHANGUERA'] },
  { name: 'Assinaturas',   keywords: ['NETFLIX','SPOTIFY','DISNEYPLUS','DISNEY+','HBO','GLOBOPLAY','AMAZON PRIME','YOUTUBE PREMIUM','APPLE MUSIC','VIVO CELULAR','CLARO NET','TIM ','OI MOVEL','SKY','NEXTEL','DEEZER','PARAMOUNT'] },
  { name: 'Compras',       keywords: ['AMAZON BR','MAGAZINE LUIZA','MAGALU','SEPHORA','CENTAURO','MERCADO LIVRE','SHOPEE','RENNER','ZARA','LOJAS AMERICANAS','SUBMARINO','AMERICANAS','NETSHOES','KABUM','HERING','C&A','RIACHUELO','SHEIN'] },
  { name: 'Lazer',         keywords: ['RESTAURANTE','FASANO','MOCOTO','MANI','DOM ','FIGUEIRA','TORDESILHAS','OUTBACK','COCO BAMBU','MADERO','CINEMARK','CINEMA','TEATRO','SHOW ','INGRESSO','FLORICULTURA','LIVRARIA','CULTURA','SARAIVA','BAR ','CHOPERIA','ADEGA','SPA'] },
  { name: 'Empregada',     keywords: ['DIARISTA','FAXINEIRA','LIMPEZA DOMEST','CLEUSA','EMPREGADA'] },
];

const CATEGORY_COLORS = {
  'Moradia':      '#3b82f6',
  'Saúde':        '#ef4444',
  'Alimentação':  '#f59e0b',
  'Delivery':     '#f97316',
  'Transporte':   '#8b5cf6',
  'Educação':     '#06b6d4',
  'Assinaturas':  '#ec4899',
  'Compras':      '#84cc16',
  'Lazer':        '#14b8a6',
  'Empregada':    '#a855f7',
  'Investimentos':'#10b981',
  'Receitas':     '#22c55e',
  'Outros':       '#94a3b8',
};

const ALL_CATEGORY_NAMES = [
  'Moradia','Saúde','Alimentação','Delivery','Transporte','Educação',
  'Assinaturas','Compras','Lazer','Empregada','Investimentos','Receitas','Outros'
];

const VARIABLE_CATEGORIES = ['Delivery','Alimentação','Transporte','Lazer','Compras','Assinaturas'];

function categorize(description) {
  const upper = description.toUpperCase();
  for (const cat of CATEGORIES) {
    if (cat.keywords.some(kw => upper.includes(kw.toUpperCase()))) return cat.name;
  }
  return 'Outros';
}

function getCategoryColor(cat) {
  return CATEGORY_COLORS[cat] || CATEGORY_COLORS['Outros'];
}
