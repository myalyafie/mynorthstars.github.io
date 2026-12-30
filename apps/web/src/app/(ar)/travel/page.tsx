import type { Metadata } from 'next';

import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { TravelExperience } from '@/experiences/travel-experience';

export const metadata: Metadata = pageMetadata('travel', 'ar');

export default function TravelPage() {
  const jsonLd = pageJsonLd('travel', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <TravelExperience locale="ar" />
    </>
  );
}
