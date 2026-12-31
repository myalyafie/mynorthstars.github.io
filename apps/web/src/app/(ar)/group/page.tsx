import type { Metadata } from 'next';

import { jsonLdHtml } from '@/lib/json-ld';
import { pageJsonLd, pageMetadata } from '@/lib/pages';
import { GroupExperience } from '@/experiences/group-experience';

export const metadata: Metadata = pageMetadata('group', 'ar');

export default function GroupPage() {
  const Component = GroupExperience;
  const jsonLd = pageJsonLd('group', 'ar');
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: jsonLdHtml(jsonLd) }} />
      <Component locale="ar" />
    </>
  );
}
