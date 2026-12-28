import { notFound } from 'next/navigation';
import Nav from './Nav';
import Footer from './Footer';
import CategoryGrid from './CategoryGrid';
import CategoryCards from './CategoryCards';
import CategoryHubSections, { hubFaqs } from './CategoryHubSections';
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
  const faqs = c.subs?.length ? hubFaqs(c) : [];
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
      ...(faqs.length ? [{
        '@type': 'FAQPage',
        mainEntity: faqs.map(([q, a]) => ({
          '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a },
        })),
      }] : []),
    ],
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
      <Nav current={path} />
      <main id="top" className={c.subs?.length ? 'cat-page cat-hub' : 'cat-page'}>
        <header className="cat-hero">
          <div className={c.subs?.length ? 'wrap glass' : 'wrap'}>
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
            {c.subs?.length ? <p className="cat-hub-kicker">Seam & Crest collections</p> : null}
            <h1>{c.subs?.length ? `Shop ${c.name} collections` : c.name}</h1>
            {c.subs?.length ? (
              <p className="cat-hub-lead">{c.subs.length} collections, made to order in your colours.</p>
            ) : c.intro ? <p className="cat-intro">{c.intro}</p> : null}
          </div>
        </header>

        <div className="wrap cat-section">
          {c.subs?.length ? (
            <CategoryCards items={c.subs} />
          ) : (
            <CategoryGrid slug={slug} category={{
              short: c.short,
              style: c.style || 'varsity',
              products: (c.products || []).map((p) => ({
                slug: p.slug, name: p.name, mat: p.mat, colorName: p.colorName, color: p.color,
                price: p.price, rating: p.rating, reviews: p.reviews, leather: p.leather,
              })),
            }} />
          )}
        </div>

        {c.subs?.length ? <CategoryHubSections category={c} /> : null}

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
