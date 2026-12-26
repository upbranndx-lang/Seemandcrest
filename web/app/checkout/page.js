import Nav from '../../components/Nav';
import Footer from '../../components/Footer';
import Reveal from '../../components/Reveal';
import Checkout from '../../components/Checkout';
import { fetchProduct } from '../../lib/api';
import { SIZES } from '../../lib/categories';
import './checkout.css';

export const metadata = {
  title: 'Checkout',
  alternates: { canonical: '/checkout' },
  robots: { index: false, follow: false },
};

async function directItem({ product, size, quantity = '1' }) {
  if (typeof product !== 'string' || !product || product.length > 80 || !SIZES.includes(size)
    || typeof quantity !== 'string' || !/^(?:[1-9]|10)$/.test(quantity)) return null;
  const live = await fetchProduct(product);
  return live && {
    slug: live.slug, size, quantity: Number(quantity), name: live.name,
    price: live.price, colorName: live.color_name, image: live.images?.[0],
  };
}

export default async function CheckoutPage({ searchParams }) {
  const query = await searchParams;
  const direct = 'product' in query || 'size' in query || 'quantity' in query;
  let item;
  let error;
  if (direct) {
    try {
      item = await directItem(query);
      if (!item) error = 'This selection is unavailable. Choose a jacket and size again.';
    } catch {
      error = 'We couldn’t check this jacket’s price. Refresh the page to try again.';
    }
  }

  return (
    <>
      <Nav current="/checkout" />
      <main id="top" className="wrap checkout">
        {error ? (
          <div className="co-card co-message">
            <h1>Checkout</h1>
            <p role="alert">{error}</p>
            <a className="btn" href="/varsity-jackets">Browse jackets</a>
          </div>
        ) : <Checkout key={item ? `${item.slug}-${item.size}-${item.quantity}` : 'cart'} directItem={item} />}
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
