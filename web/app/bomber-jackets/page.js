import CategoryPage, { categoryMetadata } from '../../components/CategoryPage';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return categoryMetadata('bomber-jackets');
}

export default function BomberJacketsPage() {
  return <CategoryPage slug="bomber-jackets" />;
}
