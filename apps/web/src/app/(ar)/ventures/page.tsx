import type { Metadata } from 'next';

import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { VenturesExperience } from '@/experiences/ventures-experience';

export const metadata: Metadata = pageMetadata('ventures', 'ar');

export default function VenturesPage() {
  const Component = VenturesExperience;
  const jsonLd = pageJsonLd('ventures', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
