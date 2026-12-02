// ─────────────────────────────────────────────────────────────
//  CONFIGURAÇÃO DA MARCA — edite aqui o nome, textos e regras.
// ─────────────────────────────────────────────────────────────
export const config = {
  brand: {
    name: 'OMBRE',                     // ← troque pelo nome da sua marca
    house: 'Maison',                   // aparece como "Maison OMBRE" em textos
    collection: 'Collection I — Lumière',
    season: 'Autumn / Winter 2027',
    tagline: 'Sculpted in shadow. Revealed in light.',
    about:
      'OMBRE is a house built on contrast. Each piece is conceived in darkness and finished by hand in our atelier, ' +
      'in numbered editions that are never repeated. We do not follow seasons — we compose them.',
    email: 'clientservices@example.com',
    instagram: 'https://instagram.com/',
    announcement: 'Complimentary express shipping & returns across Canada',
  },

  currency: 'CAD',
  locale: 'en-CA',

  shipping: {
    flatRate: 0,     // CAD — 0 = envio sempre cortesia
    freeOver: 0,
  },

  // Impostos sobre vendas por província (GST/HST/PST/QST).
  // Confirme com seu contador — regras de isenção podem variar.
  taxRates: {
    AB: { label: 'GST 5%', rate: 0.05 },
    BC: { label: 'GST 5% + PST 7%', rate: 0.12 },
    MB: { label: 'GST 5% + RST 7%', rate: 0.12 },
    NB: { label: 'HST 15%', rate: 0.15 },
    NL: { label: 'HST 15%', rate: 0.15 },
    NS: { label: 'HST 14%', rate: 0.14 },
    NT: { label: 'GST 5%', rate: 0.05 },
    NU: { label: 'GST 5%', rate: 0.05 },
    ON: { label: 'HST 13%', rate: 0.13 },
    PE: { label: 'HST 15%', rate: 0.15 },
    QC: { label: 'GST 5% + QST 9.975%', rate: 0.14975 },
    SK: { label: 'GST 5% + PST 6%', rate: 0.11 },
    YT: { label: 'GST 5%', rate: 0.05 },
  },

  provinces: {
    AB: 'Alberta', BC: 'British Columbia', MB: 'Manitoba', NB: 'New Brunswick',
    NL: 'Newfoundland and Labrador', NS: 'Nova Scotia', NT: 'Northwest Territories',
    NU: 'Nunavut', ON: 'Ontario', PE: 'Prince Edward Island', QC: 'Quebec',
    SK: 'Saskatchewan', YT: 'Yukon',
  },

  categories: ['Evening', 'Outerwear', 'Tailoring', 'Knitwear', 'Leather Goods'],

  // Silhuetas usadas como imagem provisória enquanto não há fotos reais.
  silhouettes: ['gown', 'dress', 'coat', 'cape', 'blazer', 'trouser', 'knit', 'corset', 'bag'],
};
