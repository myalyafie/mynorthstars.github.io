import { describe, expect, it } from 'vitest';

import {
  BUSINESS_ORDER,
  BUSINESSES,
  EMAILS,
  GROUP,
  GROUP_EMAIL,
  brandFor,
  businessForPath,
  emailFor
} from './index';

describe('businessForPath', () => {
  it('returns Travel only for the home page', () => {
    expect(businessForPath('/')).toBe('travel');
    expect(businessForPath('/index.html')).toBe('travel');
  });

  it('returns null for pages that belong to no business', () => {
    expect(businessForPath('/privacy/')).toBeNull();
    expect(businessForPath('/terms/')).toBeNull();
    expect(businessForPath('/travel-guide/')).toBeNull();
    expect(businessForPath('/booking-confirmed/')).toBeNull();
  });

  it('returns the matching sibling for its route', () => {
    expect(businessForPath('/medical/')).toBe('medical');
    expect(businessForPath('/medical')).toBe('medical');
    expect(businessForPath('/medical/consultation/')).toBe('medical');
    expect(businessForPath('/ecommerce/')).toBe('ecommerce');
    expect(businessForPath('/ecommerce')).toBe('ecommerce');
    expect(businessForPath('/ecommerce/checkout/')).toBe('ecommerce');
    expect(businessForPath('/ventures/')).toBe('ventures');
  });

  it('returns null on the group page', () => {
    expect(businessForPath('/group/')).toBeNull();
    expect(businessForPath('/group')).toBeNull();
    expect(businessForPath('/group.html')).toBeNull();
  });

  it('keeps Travel as the default business', () => {
    expect(BUSINESS_ORDER[0]).toBe('travel');
  });
});

describe('brands', () => {
  it('exposes the parent and the four siblings exactly once', () => {
    expect(GROUP.name).toBe('Alyafie Group');
    expect(BUSINESS_ORDER.map((key) => BUSINESSES[key].name)).toEqual([
      'Alyafie Travel',
      'Al-Gharamah Medical Tourism',
      'Alyafie eCommerce',
      'Alyafie Ventures'
    ]);
  });

  it('resolves every brand key', () => {
    expect(brandFor('group')).toBe(GROUP);
    expect(brandFor('travel')).toBe(BUSINESSES.travel);
  });
});

describe('email architecture', () => {
  it('gives every business its own info, sales and contact mailbox', () => {
    expect(EMAILS.travel).toEqual({
      info: 'info@alyafie.my',
      sales: 'sales@alyafie.my',
      contact: 'contact@alyafie.my'
    });
    expect(EMAILS.ecommerce).toEqual({
      info: 'info@alyafie.my',
      sales: 'sales@alyafie.my',
      contact: 'contact@alyafie.my'
    });
    expect(EMAILS.ventures).toEqual({
      info: 'info@alyafie.my',
      sales: 'sales@alyafie.my',
      contact: 'contact@alyafie.my'
    });
    expect(EMAILS.medical).toEqual({
      info: 'info@alyafie.my',
      sales: 'sales@alyafie.my',
      contact: 'contact@alyafie.my'
    });
  });

  it('keeps group@ as the parent inbox', () => {
    expect(GROUP_EMAIL).toBe('group@alyafie.my');
    expect(EMAILS.group.info).toBe(GROUP_EMAIL);
    expect(EMAILS.group.sales).toBe(GROUP_EMAIL);
    expect(EMAILS.group.contact).toBe('contact@alyafie.my');
    expect(emailFor('group', 'info')).toBe(GROUP_EMAIL);
  });

  it('shares the general info, sales and contact inboxes across all businesses', () => {
    BUSINESS_ORDER.forEach((key) => {
      expect(EMAILS[key].info).toBe('info@alyafie.my');
      expect(EMAILS[key].sales).toBe('sales@alyafie.my');
      expect(EMAILS[key].contact).toBe('contact@alyafie.my');
    });
  });
});
