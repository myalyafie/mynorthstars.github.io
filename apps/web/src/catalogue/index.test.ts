import { describe, expect, it } from 'vitest';

import {
  BOOKABLE_PRODUCTS,
  CATALOGUE,
  COUNTRIES,
  DESTINATION_COUNTRIES,
  PACKAGES,
  PACKAGE_TYPES,
  PAYMENT_LINKS,
  SECOND_HOME_PACKAGES,
  SERVICES,
  packagesByCountry,
  productById
} from './index';

const EXPECTED_PRICE_ARRAY = [
  4900, 5900, 7900, 180, 150, 1200, 10, 2500, 2200, 3990, 4890, 6990, 4100, 4800, 4390
];

const EXPECTED_BOOKABLE_IDS = [
  'malaysia-0',
  'malaysia-1',
  'malaysia-2',
  'malaysia-3',
  'malaysia-4',
  'malaysia-5',
  'malaysia-9',
  'malaysia-10',
  'malaysia-11',
  'malaysia-12',
  'malaysia-13',
  'malaysia-14',
  'services-0',
  'services-1',
  'services-2',
  'services-3',
  'services-4',
  'services-5'
];

describe('catalogue structure', () => {
  it('has 15 Malaysia-only packages, 15 services and 18 bookable Travel products', () => {
    expect(PACKAGES).toHaveLength(15);
    expect(SERVICES).toHaveLength(15);
    expect(CATALOGUE).toHaveLength(30);
    expect(BOOKABLE_PRODUCTS).toHaveLength(18);
    expect(COUNTRIES).toEqual([{ key: 'malaysia', label: 'ماليزيا' }]);
  });

  it('keeps the 3 second-home explorer packages for Alyafie Ventures only', () => {
    expect(SECOND_HOME_PACKAGES.map((p) => p.id)).toEqual([
      'malaysia-6',
      'malaysia-7',
      'malaysia-8'
    ]);
    for (const id of ['malaysia-6', 'malaysia-7', 'malaysia-8']) {
      expect(
        BOOKABLE_PRODUCTS.some((p) => p.id === id),
        id
      ).toBe(false);
    }
  });

  it('keeps unique ids and the expected bookable id set', () => {
    expect(new Set(CATALOGUE.map((p) => p.id)).size).toBe(CATALOGUE.length);
    expect(BOOKABLE_PRODUCTS.map((p) => p.id)).toEqual(EXPECTED_BOOKABLE_IDS);
  });

  it('matches the expected price array exactly', () => {
    expect(PACKAGES.map((p) => p.myr)).toEqual(EXPECTED_PRICE_ARRAY);
  });

  it('keeps the expected country associations (Malaysia only)', () => {
    expect(packagesByCountry('malaysia')).toHaveLength(12);
    expect(PACKAGES.every((p) => p.country === 'malaysia')).toBe(true);
  });

  it('finds products by id', () => {
    expect(productById('malaysia-2')?.myr).toBe(7900);
    expect(productById('services-5')?.kind).toBe('service');
    expect(productById('missing')).toBeUndefined();
  });
});

describe('payments', () => {
  it('only references catalogue products', () => {
    for (const key of Object.keys(PAYMENT_LINKS.byPackage)) {
      expect(productById(key.split(':')[0] ?? ''), key).toBeDefined();
    }
  });
});

describe('search integration data', () => {
  it('derives package-type options that all match products', () => {
    expect(PACKAGE_TYPES.length).toBeGreaterThan(0);
    for (const type of PACKAGE_TYPES) {
      expect(
        PACKAGES.some((p) => p.title === type),
        type
      ).toBe(true);
    }
  });

  it('maps every destination option', () => {
    for (const destination of [
      'ماليزيا',
      'كوالالمبور',
      'بوتراجايا',
      'جنتنغ هايلاندز',
      'صنواي لاجون',
      'إيبوه',
      'كاميرون هايلاندز',
      'بانكور',
      'ميلاكا',
      'بورت ديكسون',
      'ديسارو كوست',
      'بينانج',
      'لنكاوي',
      'ريدانغ',
      'بيرهنتيان',
      'كوتا كينابالو',
      'كيندانسانغ',
      'جميع الوجهات'
    ]) {
      expect(DESTINATION_COUNTRIES[destination], destination).toBeDefined();
    }
  });
});
