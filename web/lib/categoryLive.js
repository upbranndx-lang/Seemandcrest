import { CATEGORIES, CATEGORY_LIST, renderForStyle } from './categories';
import { fetchCategories, fetchCategory } from './api';

const DESIGN = '/design-your-own/varsity-jackets';

export const RESERVED_PATHS = new Set([
  'about', 'admin', 'api', 'bulk-orders', 'cart', 'checkout', 'contact-us', 'customer-photos',
  'design-your-own', 'faqs', 'forgot-password', 'how-to-customize', 'login', 'materials-colors',
  'patches-embroidery', 'privacy', 'products', 'profile', 'reset-password', 'returns', 'reviews',
  'shipping', 'signup', 'size-guide', 'terms', 'track-order',
]);

const splitKeywords = (value) => String(value || '').split(',').map((item) => item.trim()).filter(Boolean);

function parentOf(live, list) {
  if (!live?.parent_path) return null;
  const parent = list.find((item) => item.path === live.parent_path) || CATEGORIES[live.parent_path];
  return { name: parent?.name || live.parent_path, href: `/${live.parent_path}` };
}

function blankCategory(live, list) {
  return {
    slug: live.path,
    name: live.name,
    short: live.short || live.name,
    render: renderForStyle(live.style),
    parent: parentOf(live, list),
    design: String(live.path).startsWith('varsity') ? DESIGN : null,
    title: live.seo_title || live.name,
    description: live.seo_description || live.intro || live.name,
    keywords: splitKeywords(live.seo_keywords),
    intro: live.intro || '',
    content: live.content || '',
    products: [],
    materials: [],
    guide: [],
    faq: [],
    style: live.style || 'varsity',
    ogTitle: live.og_title || '',
    ogDescription: live.og_description || '',
    schemaJson: live.schema_json || '',
  };
}

export function mergeCategory(path, live, list = []) {
  const local = CATEGORIES[path];
  if (!local && !live) return null;
  if (!local) return blankCategory(live, list);
  if (!live) return { ...local, content: '', ogTitle: '', ogDescription: '', schemaJson: '', style: local.slug.includes('bomber') ? 'bomber' : local.slug.includes('puffer') ? 'puffer' : local.slug.includes('denim') ? 'denim' : 'varsity' };
  return {
    ...local,
    name: live.name || local.name,
    short: live.short || local.short,
    intro: live.intro || local.intro,
    content: live.content || '',
    title: live.seo_title || local.title,
    description: live.seo_description || local.description,
    keywords: splitKeywords(live.seo_keywords).length ? splitKeywords(live.seo_keywords) : local.keywords,
    parent: live.parent_path ? parentOf(live, list) : local.parent || null,
    ogTitle: live.og_title || '',
    ogDescription: live.og_description || '',
    schemaJson: live.schema_json || '',
    style: live.style || 'varsity',
  };
}

export async function loadCategory(path) {
  const local = CATEGORIES[path] || null;
  let live = null;
  let list = [];
  let apiOk = false;
  try {
    [live, list] = await Promise.all([fetchCategory(path), fetchCategories()]);
    apiOk = true;
  } catch {
    live = null;
  }
  if (apiOk && !live) return null;
  if (live && live.active === false) return null;
  const category = mergeCategory(path, live, list);
  if (!category) return null;
  const tops = (list.length ? list.filter((item) => !item.parent_path) : CATEGORY_LIST.map((item) => ({ path: item.slug, name: item.name })));
  category.others = tops.filter((item) => item.path !== path).map((item) => ({ slug: item.path, name: item.name }));
  if (live?.parent_path) {
    category.subs = null;
  } else if (list.length) {
    const children = list.filter((item) => item.parent_path === path);
    if (children.length) {
      category.subs = children.map((item) => ({
        slug: item.path,
        name: item.short || item.name,
        blurb: item.intro || CATEGORIES[item.path]?.intro || '',
      }));
    }
  }
  return category;
}

export function categoryView(category) {
  if (!category) return null;
  const { render, ...rest } = category;
  return rest;
}
