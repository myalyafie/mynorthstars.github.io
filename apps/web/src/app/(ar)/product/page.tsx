import type { Metadata } from 'next';

import { pageMetadata } from '@/lib/pages';
import { ProductQueryExperience } from '@/experiences/product-query-experience';

export const metadata: Metadata = pageMetadata('product', 'ar');

export default function ProductQueryPage() {
  return <ProductQueryExperience locale="ar" />;
}
