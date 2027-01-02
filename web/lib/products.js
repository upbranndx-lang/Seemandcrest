import { CATEGORIES, renderForStyle } from './categories';
import { SEED } from './seed';
import { COL, DEF, jsvg } from './jacket';

export function productImages(live) {
  return Array.isArray(live?.images) ? live.images.filter((url) => typeof url === 'string' && url) : [];
}

function photoViews(images, name, alt, alts) {
  const fallback = alt || name;
  return images.map((src, i) => ({
    id: `photo-${i}`,
    label: i === 0 ? 'Photo' : `Photo ${i + 1}`,
    src,
    alt: String(alts?.[src] || '').trim() || (i === 0 ? fallback : `${fallback} ${i + 1}`),
  }));
}

function seoFromLive(live) {
  return {
    sku: live?.sku || '',
    description: live?.description || '',
    seoTitle: live?.seo_title || '',
    seoDescription: live?.seo_description || '',
    seoKeywords: live?.seo_keywords || '',
    imageAlt: live?.image_alt || '',
    imageAlts: live?.image_alts && typeof live.image_alts === 'object' && !Array.isArray(live.image_alts) ? live.image_alts : {},
    ogTitle: live?.og_title || '',
    ogDescription: live?.og_description || '',
    schemaJson: live?.schema_json || '',
    features: featureList(live?.features),
    faqs: Array.isArray(live?.faqs) ? live.faqs : [],
  };
}

export function featureList(value) {
  return String(value || '').split(/\r?\n/).map((item) => item.trim()).filter(Boolean).slice(0, 20);
}

function localCatalogProduct(slug) {
  for (const category of Object.values(CATEGORIES)) {
    const product = category.products?.find((item) => item.slug === slug);
    if (product) return product;
  }
  return null;
}

function colorFromName(name) {
  if (!name) return '';
  if (COL[name]) return COL[name];
  const first = String(name).split(/[\/|,]/)[0].trim();
  return COL[first] || '';
}

export function catalogCard(live, local) {
  const base = local || localCatalogProduct(live.slug) || {};
  return {
    ...base,
    slug: live.slug,
    name: live.name || base.name,
    price: live.price ?? base.price,
    compare_at_price: live.compare_at_price,
    rating: Number(live.rating ?? base.rating ?? 4.5),
    reviews: live.reviews ?? base.reviews ?? 0,
    colorName: live.color_name || base.colorName,
    mat: live.leather_label || base.mat,
    leather: live.leather || base.leather,
    color: base.color || colorFromName(live.color_name) || '#14110f',
    images: productImages(live),
    image_alt: live.image_alt || '',
    image_alts: live.image_alts && typeof live.image_alts === 'object' && !Array.isArray(live.image_alts) ? live.image_alts : {},
  };
}

function categoryForLive(live) {
  if (live.category && CATEGORIES[live.category]) return CATEGORIES[live.category];
  if (live.category) {
    const name = live.category.split('/').pop().replace(/-/g, ' ').replace(/\b\w/g, (letter) => letter.toUpperCase());
    return { slug: live.category, name, render: renderForStyle(live.style), parent: live.category.includes('/') ? { name: live.category.split('/')[0].replace(/-/g, ' '), href: `/${live.category.split('/')[0]}` } : null };
  }
  if (live.style === 'bomber') return CATEGORIES['bomber-jackets'];
  if (live.style === 'puffer') return CATEGORIES['puffer-jackets'];
  if (live.style === 'denim') return CATEGORIES['denim-jackets'];
  return CATEGORIES['varsity-jackets'];
}

export function productFromLive(live) {
  const local = findProduct(live.slug);
  if (local) return applyLiveProduct(local, live);
  const category = categoryForLive(live);
  const card = catalogCard(live);
  const href = `/${category.slug}`;
  return {
    slug: live.slug,
    name: live.name,
    price: live.price,
    compare_at_price: live.compare_at_price,
    rating: Number(live.rating ?? 4.5),
    reviews: live.reviews ?? 0,
    material: card.mat,
    colorName: card.colorName,
    color: card.color,
    categoryName: category.name,
    categoryHref: href,
    parent: category.parent || null,
    designHref: category.design || (String(category.slug).startsWith('varsity') ? '/design-your-own/varsity-jackets' : null),
    style: live.style || 'varsity',
    category: live.category || category.slug,
    bullets: featureList(live.features).length ? featureList(live.features) : [
      card.mat,
      `${card.colorName} colourway`,
      'Made to order, sizes XS–6XL',
    ],
    views: productImages(live).length
      ? photoViews(productImages(live), live.name, live.image_alt, live.image_alts)
      : [{ id: 'front', label: 'Front', svg: category.render(card) }],
    ...seoFromLive(live),
  };
}

const DESIGN = '/design-your-own/varsity-jackets';

function seedDesign(product) {
  return {
    ...structuredClone(DEF),
    style: 'varsity',
    leatherType: product.leather || 'cow',
    colorName: product.color_name,
    color: COL[product.color_name] || '#14110f',
    collar: 'Mandarin',
    cuffs: 'Ribbed',
    pockets: 'Standard',
  };
}

export function productHref(slug) {
  return `/products/${slug}`;
}

export function applyLiveProduct(product, live) {
  if (!product || !live) return product;
  const material = live.leather_label || product.material;
  const colorName = live.color_name || product.colorName;
  return {
    ...product,
    name: live.name || product.name,
    price: live.price ?? product.price,
    compare_at_price: live.compare_at_price,
    rating: Number(live.rating ?? product.rating),
    reviews: live.reviews ?? product.reviews,
    material,
    colorName,
    color: product.color || COL[colorName] || '#14110f',
    style: live.style || product.style || 'varsity',
    category: live.category || product.category,
    bullets: featureList(live.features).length ? featureList(live.features) : [
      material,
      `${colorName} colourway`,
      'Made to order, sizes XS–6XL',
    ],
    images: productImages(live),
    views: productImages(live).length ? photoViews(productImages(live), live.name || product.name, live.image_alt, live.image_alts) : product.views,
    ...seoFromLive(live),
  };
}

export function findProduct(slug) {
  const categories = Object.values(CATEGORIES).filter((cat) => cat.slug !== 'varsity-jackets');
  for (const category of categories) {
    const product = category.products.find((item) => item.slug === slug);
    if (product) {
      return {
        slug,
        name: product.name,
        price: product.price,
        rating: product.rating,
        reviews: product.reviews,
        material: product.mat,
        colorName: product.colorName,
        color: product.color,
        categoryName: category.name,
        categoryHref: `/${category.slug}`,
        parent: category.parent || null,
        designHref: category.design || (category.slug.startsWith('varsity') ? DESIGN : null),
        style: category.slug.includes('bomber') ? 'bomber' : category.slug.includes('puffer') ? 'puffer' : category.slug.includes('denim') ? 'denim' : 'varsity',
        bullets: [
          product.mat,
          `${product.colorName} colourway`,
          'Made to order, sizes XS–6XL',
        ],
        views: [
          { id: 'front', label: 'Front', svg: category.render(product) },
        ],
      };
    }
  }

  const seed = SEED.find((item) => item.slug === slug);
  if (!seed) return null;
  const design = seedDesign(seed);
  return {
    slug,
    name: seed.name,
    price: seed.price,
    rating: seed.rating,
    reviews: 100,
    material: seed.leather_label,
    colorName: seed.color_name,
    color: COL[seed.color_name] || '#14110f',
    categoryName: 'Varsity Jackets',
    categoryHref: '/varsity-jackets',
    parent: null,
    designHref: `${DESIGN}?start=${encodeURIComponent(seed.slug)}`,
    bullets: [
      seed.leather_label,
      `${seed.color_name} colourway`,
      'Made to order, sizes XS–6XL',
    ],
    views: [
      { id: 'front', label: 'Front', svg: jsvg(design) },
      { id: 'back', label: 'Back', svg: jsvg(design, { back: true }) },
    ],
  };
}

export function allProductSlugs() {
  const slugs = new Set(SEED.map((item) => item.slug));
  Object.values(CATEGORIES).forEach((category) => {
    category.products.forEach((product) => slugs.add(product.slug));
  });
  return [...slugs];
}
