import { VARSITY_MENU } from './categories';

export const DESIGN = '/design-your-own/varsity-jackets';

export const MENUS = [
  { label: 'Varsity Jackets', href: '/varsity-jackets', items: VARSITY_MENU },
  {
    label: 'Other Styles',
    items: [
      ['Bomber Jackets', '/bomber-jackets'],
      ['Puffer Jackets', '/puffer-jackets'],
      ['Denim Jackets', '/denim-jackets'],
    ],
  },
  { label: 'Design Your Own', items: [['Letterman Jacket', DESIGN]] },
  { label: 'Bulk Orders', href: '/bulk-orders' },
  {
    label: 'Support',
    items: [
      ['Size Guide', '/size-guide'],
      ['Materials & Colors', '/materials-colors'],
      ['Embroidery & Patches', '/patches-embroidery'],
      ['How to Customize', '/how-to-customize'],
      ['Blogs', '/blogs'],
      ['Jacket Care', '/jacket-care'],
      ['FAQs', '/faqs'],
      ['Customer Reviews', '/reviews'],
      ['Photo Gallery', '/customer-photos'],
      ['Track Your Order', '/track-order'],
      ['Contact Us', '/contact-us'],
    ],
  },
];

export const menu = (label) => MENUS.find((m) => m.label === label);

export function menusWithCategories(categories) {
  if (!categories?.length) return MENUS;
  const visible = categories.filter((item) => item.active !== false);
  const varsityItems = visible
    .filter((item) => item.parent_path === 'varsity-jackets')
    .map((item) => [item.short || item.name, `/${item.path}`]);
  const otherItems = visible
    .filter((item) => !item.parent_path && item.path !== 'varsity-jackets')
    .map((item) => [item.name, `/${item.path}`]);
  return MENUS.map((entry) => {
    if (entry.label === 'Varsity Jackets' && varsityItems.length) return { ...entry, items: varsityItems };
    if (entry.label === 'Other Styles' && otherItems.length) return { ...entry, items: otherItems };
    return entry;
  });
}
