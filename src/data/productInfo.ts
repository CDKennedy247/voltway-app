// Placeholder buying information for the product page accordions.
// Voltway is fictional: figures are illustrative, not offers.
import { formatPrice, type Product } from '@/data/products';

export type InfoBlock =
  | { kind: 'text'; text: string }
  | { kind: 'qa'; q: string; a: string }
  | { kind: 'row'; label: string; value: string }
  | { kind: 'note'; text: string };

export type InfoSection = { id: string; title: string; blocks: InfoBlock[] };

export function infoSections(product: Product): InfoSection[] {
  const basicRateSaving = Math.round(product.price * 0.28); // 20% income tax + 8% employee NI
  const higherRateSaving = Math.round(product.price * 0.42); // 40% income tax + 2% employee NI
  const monthly12 = Math.ceil(product.price / 12);
  const monthly36 = Math.ceil((product.price * 1.155) / 36); // ~9.9% APR over 3 years, illustrative

  return [
    {
      id: 'faq',
      title: 'FAQ',
      blocks: [
        {
          kind: 'qa',
          q: 'Do I need a licence, tax or insurance?',
          a: 'No. Voltway bikes meet UK EAPC rules (250 W motor, assistance up to 15.5 mph), so in law they are bicycles. Riders must be 14 or over.',
        },
        {
          kind: 'qa',
          q: 'How long does the battery take to charge?',
          a: 'Around 4 to 5 hours from empty with the supplied charger, or 80% in about 2.5 hours.',
        },
        {
          kind: 'qa',
          q: 'Can I ride it in the rain?',
          a: 'Yes. The motor and battery are sealed to IP67. Avoid pressure washers and store the battery indoors in winter.',
        },
        {
          kind: 'qa',
          q: "What if the size isn't right?",
          a: 'Free size exchange within 30 days, as long as the bike has done under 50 km. Not sure? Book a free fit at our London studio.',
        },
      ],
    },
    {
      id: 'warranty',
      title: 'Warranty',
      blocks: [
        { kind: 'row', label: 'Frame', value: 'Lifetime, original owner' },
        { kind: 'row', label: 'Motor and electronics', value: '2 years' },
        { kind: 'row', label: 'Battery', value: '2 years or 500 cycles, to 70% capacity' },
        { kind: 'row', label: 'Components', value: '2 years' },
        {
          kind: 'text',
          text: 'Includes a free 6-week safety check at any Voltway partner workshop. Register your bike in the app to activate cover.',
        },
      ],
    },
    {
      id: 'cycle-to-work',
      title: 'Cycle to Work Schemes',
      blocks: [
        {
          kind: 'text',
          text: "Get the bike through your employer's salary sacrifice scheme and pay from your gross salary, spread over 12 months.",
        },
        { kind: 'row', label: 'Basic-rate taxpayer saves about', value: formatPrice(basicRateSaving) },
        { kind: 'row', label: 'Higher-rate taxpayer saves about', value: formatPrice(higherRateSaving) },
        {
          kind: 'text',
          text: "We accept vouchers from all major UK Cycle to Work providers. Ask your employer whether their scheme has a limit above the bike's price.",
        },
        { kind: 'note', text: 'Savings are illustrative and depend on your tax position and your employer’s scheme.' },
      ],
    },
    {
      id: 'finance',
      title: 'Finance',
      blocks: [
        { kind: 'row', label: '12 months at 0% APR', value: `${formatPrice(monthly12)}/month` },
        { kind: 'row', label: '36 months at 9.9% APR', value: `${formatPrice(monthly36)}/month` },
        {
          kind: 'text',
          text: 'No deposit needed. Apply at checkout and get a decision in minutes.',
        },
        {
          kind: 'note',
          text: 'Credit subject to status and affordability. UK residents aged 18 and over. Illustrative figures for a fictional brand.',
        },
      ],
    },
  ];
}
