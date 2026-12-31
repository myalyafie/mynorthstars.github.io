import type { Metadata } from 'next';

import { RestaurantExperience } from '@/experiences/restaurant-experience';
import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';

export const metadata: Metadata = pageMetadata('restaurant', 'ar');

export default function RestaurantPage() {
  const jsonLd = pageJsonLd('restaurant', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <RestaurantExperience locale="ar" />
    </>
  );
}
