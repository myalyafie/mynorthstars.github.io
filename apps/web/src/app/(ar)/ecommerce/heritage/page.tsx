import type { Metadata } from 'next';

import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { HeritageExperience } from '@/experiences/heritage-experience';

export const metadata: Metadata = pageMetadata('ecommerce/heritage', 'ar');

export default function HeritageStorePage() {
  const jsonLd = pageJsonLd('ecommerce/heritage', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <HeritageExperience locale="ar" />
    </>
  );
}
