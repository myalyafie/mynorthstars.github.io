import type { Metadata } from 'next';

import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { EcommerceExperience } from '@/experiences/ecommerce-experience';

export const metadata: Metadata = pageMetadata('ecommerce', 'ar');

export default function EcommercePage() {
  const Component = EcommerceExperience;
  const jsonLd = pageJsonLd('ecommerce', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
