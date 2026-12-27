import CategoryPage, { categoryMetadata } from '../../components/CategoryPage';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return categoryMetadata('puffer-jackets');
}

export default function PufferJacketsPage() {
  return <CategoryPage slug="puffer-jackets" />;
}
