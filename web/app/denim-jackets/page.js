import CategoryPage, { categoryMetadata } from '../../components/CategoryPage';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return categoryMetadata('denim-jackets');
}

export default function DenimJacketsPage() {
  return <CategoryPage slug="denim-jackets" />;
}
