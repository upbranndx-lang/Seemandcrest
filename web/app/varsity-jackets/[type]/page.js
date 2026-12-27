import CategoryPage, { categoryMetadata } from '../../../components/CategoryPage';

export const dynamic = 'force-dynamic';
export const dynamicParams = true;

export async function generateMetadata({ params }) {
  const { type } = await params;
  return categoryMetadata(`varsity-jackets/${type}`);
}

export default async function VarsityTypePage({ params }) {
  const { type } = await params;
  return <CategoryPage slug={`varsity-jackets/${type}`} />;
}
