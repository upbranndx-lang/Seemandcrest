import { notFound } from 'next/navigation';
import Nav from '../../../components/Nav';
import Footer from '../../../components/Footer';
import Reveal from '../../../components/Reveal';
import ProductView from '../../../components/ProductView';
import ProductReviews from '../../../components/ProductReviews';
import { allProductSlugs, findProduct, productFromLive } from '../../../lib/products';
import { fetchProduct, fetchReviews } from '../../../lib/api';
import { SITE, socialMeta } from '../../../lib/seo';
import './product-page.css';

async function loadProduct(slug) {
  try {
    const live = await fetchProduct(slug);
    if (live === null) return null;
    return productFromLive(live);
  } catch {
    return findProduct(slug);
  }
}

export const dynamicParams = true;
export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return allProductSlugs().map((slug) => ({ slug }));
}

function productDescription(product) {
  return `${product.name} is a made-to-order ${product.categoryName.toLowerCase().replace(/s$/, '')} in ${product.material}, colour ${product.colorName}. From $${product.price}. Sizes XS–6XL. Production usually takes 10–12 days after you approve the proof.`;
}

function metaDescription(product) {
  return product.seoDescription || product.description || productDescription(product);
}

function pageTitle(product) {
  return product.seoTitle || product.name;
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) return {};
  const title = pageTitle(product);
  const description = metaDescription(product);
  const photo = product.views?.find((view) => view.src);
  const keywords = String(product.seoKeywords || '').split(',').map((item) => item.trim()).filter(Boolean);
  return {
    title,
    description,
    ...(keywords.length ? { keywords } : {}),
    alternates: { canonical: `/products/${slug}` },
    ...socialMeta(
      title,
      description,
      `/products/${slug}`,
      photo ? { url: photo.src, alt: photo.alt || product.imageAlt || product.name } : undefined,
      { title: product.ogTitle, description: product.ogDescription },
    ),
  };
}

export default async function ProductPage({ params }) {
  const { slug } = await params;
  const product = await loadProduct(slug);
  if (!product) notFound();
  let reviews = [];
  try {
    reviews = await fetchReviews({ product: slug });
  } catch {
    reviews = [];
  }

  const crumbs = [
    ['Home', '/'],
    ...(product.parent ? [[product.parent.name, product.parent.href]] : []),
    [product.categoryName, product.categoryHref],
    [product.name, `/products/${slug}`],
  ];
  const photos = (product.views || []).filter((view) => view.src);
  const photo = photos[0]?.src;
  const customSchema = (() => {
    const raw = String(product.schemaJson || '').trim();
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [];
    }
  })();
  const schema = [
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: crumbs.map(([name, href], index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name,
        item: `${SITE}${href}`,
      })),
    },
    ...(customSchema.length ? customSchema : [{
      '@context': 'https://schema.org',
      '@type': 'Product',
      name: product.name,
      description: product.description || metaDescription(product),
      sku: product.sku || product.slug,
      brand: { '@type': 'Brand', name: 'ATELIER 7' },
      color: product.colorName,
      material: product.material,
      image: photos.length ? photos.map((view) => view.src) : undefined,
      offers: {
        '@type': 'Offer',
        priceCurrency: 'USD',
        price: String(product.price),
        availability: 'https://schema.org/MadeToOrder',
        url: `${SITE}/products/${slug}`,
        itemCondition: 'https://schema.org/NewCondition',
      },
      ...(product.reviews ? {
        aggregateRating: {
          '@type': 'AggregateRating',
          ratingValue: String(product.rating),
          reviewCount: String(product.reviews),
        },
      } : {}),
    }]),
    {
      '@context': 'https://schema.org',
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: `How do I choose a size for the ${product.name}?`,
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Each size shows the chest measurement it fits. Use the size guide for chest, shoulder, sleeve, and length, or enter height and weight for an estimate.',
          },
        },
        {
          '@type': 'Question',
          name: 'How long does production take?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'This jacket is made to order. Production usually takes 10–12 days after you approve the proof, then shipping takes 3–10 business days.',
          },
        },
        {
          '@type': 'Question',
          name: 'Can I customize this jacket?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. You can add a name, patches, or a team logo. There is no minimum order.',
          },
        },
      ],
    },
  ];

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }} />
      <Nav current={product.categoryHref} />
      <main id="top" className="pp-page">
        <div className="wrap">
          <nav className="crumbs" aria-label="Breadcrumb">
            <ol>
              {crumbs.map(([name, href], i) => (
                i === crumbs.length - 1
                  ? <li key={href} aria-current="page">{name}</li>
                  : <li key={href}><a href={href}>{name}</a></li>
              ))}
            </ol>
          </nav>
        </div>
        <ProductView product={product} />
        <div className="wrap">
          <ProductReviews slug={slug} name={product.name} initialReviews={reviews} />
        </div>
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
