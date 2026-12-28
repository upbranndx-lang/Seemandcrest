import { notFound } from 'next/navigation';
import Nav from '../../../components/Nav';
import Footer from '../../../components/Footer';
import Reveal from '../../../components/Reveal';
import { pageMetadata } from '../../../components/ContentPage';
import { SITE } from '../../../lib/seo';
import { BLOGS } from '../../../lib/blogs';
import { loadBlog, loadBlogs } from '../../../lib/blogLive';
import '../blogs.css';

export const dynamic = 'force-dynamic';

export function generateStaticParams() {
  return BLOGS.map((post) => ({ slug: post.slug }));
}

export async function generateMetadata({ params }) {
  const { slug } = await params;
  const post = await loadBlog(slug);
  if (!post) return {};
  return pageMetadata(`/blogs/${post.slug}`, post.seo_title || post.title, post.seo_description || post.excerpt, ['custom varsity jacket', 'letterman jacket']);
}

export default async function BlogPostPage({ params }) {
  const { slug } = await params;
  const post = await loadBlog(slug);
  if (!post) notFound();
  const related = (await loadBlogs()).filter((item) => item.slug !== post.slug).slice(0, 3);
  const crumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: SITE },
      { '@type': 'ListItem', position: 2, name: 'Blogs', item: `${SITE}/blogs` },
      { '@type': 'ListItem', position: 3, name: post.title, item: `${SITE}/blogs/${post.slug}` },
    ],
  };
  const article = {
    '@context': 'https://schema.org',
    '@type': 'BlogPosting',
    headline: post.title,
    description: post.excerpt,
    image: post.image?.startsWith('http') ? post.image : `${SITE}${post.image}`,
    url: `${SITE}/blogs/${post.slug}`,
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify([crumbs, article]) }} />
      <Nav current="/blogs" />
      <main id="top" className="blog-page">
        <article className="blog-article">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <ol>
                <li><a href="/">Home</a></li>
                <li><a href="/blogs">Blogs</a></li>
                <li aria-current="page">{post.title}</li>
              </ol>
            </nav>
            <span className="blog-kicker">Guide</span>
            <h1>{post.title}</h1>
            <p className="blog-article-lead">{post.excerpt}</p>
            {post.image ? (
              <div className="blog-article-hero">
                <img src={post.image} alt={post.imageAlt} />
              </div>
            ) : null}
            <div className="blog-prose">
              {post.sections.map(([title, text]) => (
                <section key={title}>
                  <h2>{title}</h2>
                  <p>{text}</p>
                </section>
              ))}
              {post.links.length ? (
                <div className="blog-links">
                  {post.links.map(([label, href]) => (
                    <a key={`${label}-${href}`} href={href}>{label}</a>
                  ))}
                </div>
              ) : null}
            </div>
            {related.length ? (
              <section className="blog-related" aria-labelledby="blog-related-heading">
                <h2 id="blog-related-heading">More guides</h2>
                <div className="blog-grid">
                  {related.map((item) => (
                    <a key={item.slug} className="blog-card" href={`/blogs/${item.slug}`}>
                      <div className="blog-card-media">
                        {item.image ? <img src={item.image} alt={item.imageAlt} /> : null}
                      </div>
                      <h2>{item.title}</h2>
                      <p>{item.excerpt}</p>
                    </a>
                  ))}
                </div>
              </section>
            ) : null}
          </div>
        </article>
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
