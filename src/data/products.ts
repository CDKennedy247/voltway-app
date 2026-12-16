// Fictional catalogue for Voltway, a London e-bike brand.
// Stock is hard-coded so the "back in stock" demo is repeatable.

export type Size = 'S' | 'M' | 'L' | 'XL';
export const SIZES: Size[] = ['S', 'M', 'L', 'XL'];

export type ColourId = 'stealth-black' | 'blood-red' | 'mercury-silver';

export const COLOURS: Record<ColourId, { name: string; hex: string; accent: string }> = {
  'stealth-black': { name: 'Stealth Black', hex: '#1A1A1A', accent: '#C0C0C0' },
  'blood-red': { name: 'Blood Red', hex: '#8A0303', accent: '#1A1A1A' },
  'mercury-silver': { name: 'Mercury Silver', hex: '#B8B8B8', accent: '#8A0303' },
};

/** variant key -> epoch ms when the simulated restock lands */
export type Restocks = Record<string, number>;

export type BikeStyle = 'road' | 'mtb' | 'urban' | 'gravel';

export type Product = {
  id: string;
  name: string;
  category: string;
  style: BikeStyle;
  tagline: string;
  description: string;
  price: number; // GBP
  rangeKm: number; // battery range, display only
  specs: { label: string; value: string }[];
  colours: ColourId[];
  // stock[colour][size] = units available
  stock: Record<string, Partial<Record<Size, number>>>;
};

export const PRODUCTS: Product[] = [
  {
    id: 'apex',
    name: 'Voltway Apex',
    category: 'Road e-bike',
    style: 'road',
    tagline: 'Sunday club run. Minus the headwind.',
    description:
      'A carbon road e-bike that rides like a road bike first. The hub motor is tuned to cut out cleanly at 25 km/h, so the group never knows.',
    price: 5499,
    rangeKm: 120,
    specs: [
      { label: 'Range', value: 'Up to 120 km' },
      { label: 'Motor', value: '250 W rear hub, 40 Nm' },
      { label: 'Battery', value: '360 Wh, integrated' },
      { label: 'Weight', value: '11.9 kg (size M)' },
      { label: 'Groupset', value: '2×12 electronic' },
    ],
    colours: ['blood-red', 'stealth-black'],
    stock: {
      'blood-red': { S: 3, M: 0, L: 0, XL: 2 },
      'stealth-black': { S: 1, M: 4, L: 0, XL: 0 },
    },
  },
  {
    id: 'ridgeline',
    name: 'Voltway Ridgeline',
    category: 'Electric mountain bike',
    style: 'mtb',
    tagline: 'More laps. Same legs.',
    description:
      'Full-suspension trail e-MTB with a mid-drive motor and a battery that comes out for charging in the flat, not the garage.',
    price: 5999,
    rangeKm: 100,
    specs: [
      { label: 'Range', value: 'Up to 100 km' },
      { label: 'Motor', value: '250 W mid-drive, 85 Nm' },
      { label: 'Battery', value: '630 Wh, removable' },
      { label: 'Travel', value: '150 mm front / 140 mm rear' },
      { label: 'Wheels', value: '29 in' },
    ],
    colours: ['stealth-black', 'mercury-silver'],
    stock: {
      'stealth-black': { S: 2, M: 3, L: 1, XL: 0 },
      'mercury-silver': { S: 0, M: 2, L: 2, XL: 1 },
    },
  },
  {
    id: 'commute',
    name: 'Voltway Commute',
    category: 'Urban e-bike',
    style: 'urban',
    tagline: 'Arrive at the office. Not at the shower.',
    description:
      'Belt drive, hub gears and integrated lights. Built for the Embankment at 8am and the occasional detour home.',
    price: 3999,
    rangeKm: 140,
    specs: [
      { label: 'Range', value: 'Up to 140 km' },
      { label: 'Motor', value: '250 W mid-drive, 65 Nm' },
      { label: 'Battery', value: '500 Wh, removable' },
      { label: 'Drive', value: 'Carbon belt, 5-speed hub' },
      { label: 'Lights', value: 'Integrated, battery powered' },
    ],
    colours: ['stealth-black', 'mercury-silver', 'blood-red'],
    stock: {
      'stealth-black': { S: 2, M: 5, L: 3, XL: 1 },
      'mercury-silver': { S: 1, M: 2, L: 2, XL: 0 },
      'blood-red': { S: 0, M: 1, L: 1, XL: 1 },
    },
  },
  {
    id: 'traverse',
    name: 'Voltway Traverse',
    category: 'Gravel e-bike',
    style: 'gravel',
    tagline: 'The Downs on Saturday. The café by eleven.',
    description:
      'A lightweight gravel e-bike with clearance for 45 mm tyres and enough range for a proper day out in the Surrey Hills.',
    price: 4799,
    rangeKm: 130,
    specs: [
      { label: 'Range', value: 'Up to 130 km' },
      { label: 'Motor', value: '250 W mid-drive, 50 Nm' },
      { label: 'Battery', value: '430 Wh, integrated' },
      { label: 'Tyre clearance', value: '700c × 45 mm' },
      { label: 'Groupset', value: '1×12 gravel' },
    ],
    colours: ['mercury-silver', 'blood-red'],
    stock: {
      'mercury-silver': { S: 1, M: 0, L: 2, XL: 1 },
      'blood-red': { S: 2, M: 0, L: 1, XL: 0 },
    },
  },
];

export function getProduct(id: string | undefined): Product | undefined {
  return PRODUCTS.find((p) => p.id === id);
}

export function formatPrice(gbp: number): string {
  return `£${gbp.toLocaleString('en-GB')}`;
}

/** Units in stock, taking simulated restocks into account. */
export function unitsFor(
  product: Product,
  colour: ColourId,
  size: Size,
  restocked: Restocks,
): number {
  const at = restocked[variantKey(product.id, colour, size)];
  if (at !== undefined && Date.now() >= at) return 2;
  return product.stock[colour]?.[size] ?? 0;
}

export function variantKey(productId: string, colour: ColourId, size: Size): string {
  return `${productId}:${colour}:${size}`;
}

export function isSoldOutEverywhere(product: Product, size: Size, restocked: Restocks): boolean {
  return product.colours.every((c) => unitsFor(product, c, size, restocked) === 0);
}

export function stockSummary(product: Product, restocked: Restocks): 'in' | 'low' | 'partial' {
  let soldOutVariants = 0;
  let total = 0;
  for (const c of product.colours) {
    for (const s of SIZES) {
      total += 1;
      if (unitsFor(product, c, s, restocked) === 0) soldOutVariants += 1;
    }
  }
  if (soldOutVariants === 0) return 'in';
  if (soldOutVariants >= total / 3) return 'low';
  return 'partial';
}
