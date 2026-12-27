import { notFound } from 'next/navigation';
import CategoryPage, { categoryMetadata } from '../../components/CategoryPage';
import { RESERVED_PATHS } from '../../lib/categoryLive';

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateMetadata({ params }) {
  const { slug } = await params;
  if (RESERVED_PATHS.has(slug)) return {};
  return categoryMetadata(slug);
}

export default async function DynamicCategoryPage({ params }) {
  const { slug } = await params;
  if (RESERVED_PATHS.has(slug)) notFound();
  return <CategoryPage slug={slug} />;
}
