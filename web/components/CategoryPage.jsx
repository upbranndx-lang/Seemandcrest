import { notFound } from 'next/navigation';
import Nav from './Nav';
import Footer from './Footer';
import CategoryGrid from './CategoryGrid';
import { loadCategory } from '../lib/categoryLive';
import { categoryHtml } from '../lib/categoryHtml';
import { SITE, socialMeta } from '../lib/seo';

export async function categoryMetadata(slug) {
  const c = await loadCategory(slug);
  if (!c) return {};
  const path = `/${slug}`;
  return {
    title: c.title,
    description: c.description,
    keywords: c.keywords,
    alternates: { canonical: path },
    ...socialMeta(c.title, c.description, path, undefined, { title: c.ogTitle, description: c.ogDescription }),
  };
}

export default async function CategoryPage({ slug }) {
  const c = await loadCategory(slug);
  if (!c) notFound();
  const path = `/${slug}`;
  const url = `${SITE}${path}`;
  const crumbs = [['Home', '/'], ...(c.parent ? [[c.parent.name, c.parent.href]] : []), [c.name, path]];
  const content = categoryHtml(c.content);

  const customSchema = (() => {
    const raw = String(c.schemaJson || '').trim();
    if (!raw) return [];
    try {
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [parsed];
    } catch {
      return [];
    }
  })();
  const json = customSchema.length ? customSchema : {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BreadcrumbList',
        itemListElement: crumbs.map(([name, href], i) => ({
          '@type': 'ListItem', position: i + 1, name, item: `${SITE}${href === '/' ? '' : href}`,
        })),
      },
      {
        '@type': 'CollectionPage',
        '@id': `${url}#webpage`,
        url,
        name: c.name,
        description: c.description,
      },
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
      <Nav current={path} />
      <main id="top" className="cat-page">
        <header className="cat-hero">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <ol>
                {crumbs.map(([name, href], i) =>
                  i === crumbs.length - 1 ? (
                    <li key={href} aria-current="page">{name}</li>
                  ) : (
                    <li key={href}><a href={href}>{name}</a></li>
                  ),
                )}
              </ol>
            </nav>
            <h1>{c.name}</h1>
            {c.subs?.length ? (
              <nav className="cat-subs" aria-label="Shop by style">
                {c.subs.map((s) => (
                  <a key={s.slug} href={`/${s.slug}`}>{s.name}</a>
                ))}
              </nav>
            ) : null}
          </div>
        </header>

        <div className="wrap cat-section">
          <CategoryGrid slug={slug} category={{
            short: c.short,
            style: c.style || 'varsity',
            products: (c.products || []).map((p) => ({
              slug: p.slug, name: p.name, mat: p.mat, colorName: p.colorName, color: p.color,
              price: p.price, rating: p.rating, reviews: p.reviews, leather: p.leather,
            })),
          }} />
        </div>

        {content ? (
          <section className="cat-copy" aria-label={`${c.name} details`}>
            <div className="wrap" dangerouslySetInnerHTML={{ __html: content }} />
          </section>
        ) : null}
      </main>
      <Footer />
    </>
  );
}
