import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Reveal from '../../components/Reveal';
import { pageMetadata } from '../../components/ContentPage';
import { SITE } from '../../lib/seo';
import { featuredFrom, loadBlogs } from '../../lib/blogLive';
import './blogs.css';

const PATH = '/blogs';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata(
  PATH,
  'Blogs',
  'Guides for custom varsity, letterman, bomber, puffer and denim jackets: design, sizing, materials, patches, production and care.',
  ['varsity jacket blog', 'letterman jacket guide', 'custom jacket tips'],
);

export default async function BlogsPage() {
  const blogs = await loadBlogs();
  const featured = featuredFrom(blogs);
  const rest = blogs.filter((post) => post.slug !== featured?.slug);
  const json = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: 'Seam & Crest blogs',
    url: `${SITE}${PATH}`,
    blogPost: blogs.map((post) => ({
      '@type': 'BlogPosting',
      headline: post.title,
      url: `${SITE}/blogs/${post.slug}`,
      image: post.image?.startsWith('http') ? post.image : `${SITE}${post.image}`,
    })),
  };

  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(json) }} />
      <Nav current={PATH} />
      <main id="top" className="blog-page">
        <header className="blog-hero">
          <div className="wrap">
            <nav className="crumbs" aria-label="Breadcrumb">
              <ol>
                <li><a href="/">Home</a></li>
                <li aria-current="page">Blogs</li>
              </ol>
            </nav>
            <h1>Blogs</h1>
            <p>Practical notes on custom varsity jackets, sizing, materials, patches, and how an order moves from proof to delivery.</p>
          </div>
        </header>
        <div className="wrap">
          {featured ? (
            <a className="blog-feature" href={`/blogs/${featured.slug}`}>
              <div className="blog-feature-media">
                {featured.image ? <img src={featured.image} alt={featured.imageAlt} /> : null}
              </div>
              <div>
                <span className="blog-kicker">Featured</span>
                <h2>{featured.title}</h2>
                <p>{featured.excerpt}</p>
                <span className="blog-more">Read the guide →</span>
              </div>
            </a>
          ) : <p className="blog-empty">No guides are published yet.</p>}
          {rest.length ? (
            <div className="blog-grid">
              {rest.map((post) => (
                <a key={post.slug} className="blog-card" href={`/blogs/${post.slug}`}>
                  <div className="blog-card-media">
                    {post.image ? <img src={post.image} alt={post.imageAlt} /> : null}
                  </div>
                  <h2>{post.title}</h2>
                  <p>{post.excerpt}</p>
                </a>
              ))}
            </div>
          ) : null}
        </div>
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
