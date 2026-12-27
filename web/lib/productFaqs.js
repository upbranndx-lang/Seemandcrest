export function faqList(value) {
  const rows = Array.isArray(value) ? value : [];
  return rows
    .map((item) => ({
      q: String(item?.q || '').trim(),
      a: String(item?.a || '').trim(),
    }))
    .filter((item) => item.q && item.a)
    .slice(0, 12);
}

export function defaultProductFaqs(product) {
  const name = product?.name || 'this jacket';
  return [
    {
      q: `How do I choose a size for the ${name}?`,
      a: 'Each size shows the chest measurement it fits. Use the size guide, or open Size Advisor and enter height, weight, shape, and fit.',
    },
    {
      q: 'How long does production take?',
      a: 'This jacket is made to order. Production usually takes 10–12 days after you approve the proof, then shipping takes 3–10 business days.',
    },
    {
      q: 'Can I customize this jacket?',
      a: 'Yes. You can add a name, patches, or a team logo. There is no minimum order.',
    },
    {
      q: 'What if the size is not right?',
      a: 'If there is a size issue, contact us within 7 days of delivery and we will help you sort it out.',
    },
  ];
}

export function shownProductFaqs(product) {
  const custom = faqList(product?.faqs);
  return custom.length ? custom : defaultProductFaqs(product);
}
