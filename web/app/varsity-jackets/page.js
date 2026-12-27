import CategoryPage, { categoryMetadata } from '../../components/CategoryPage';

export const dynamic = 'force-dynamic';

export function generateMetadata() {
  return categoryMetadata('varsity-jackets');
}

export default function VarsityJacketsPage() {
  return <CategoryPage slug="varsity-jackets" />;
}
