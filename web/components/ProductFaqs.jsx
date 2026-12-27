export default function ProductFaqs({ faqs }) {
  if (!faqs?.length) return null;
  return (
    <section id="product-faqs" className="pp-faq" aria-labelledby="pp-faq-heading">
      <h2 id="pp-faq-heading">Frequently asked questions</h2>
      <div className="faq">
        {faqs.map((item) => (
          <details key={item.q}>
            <summary>{item.q}</summary>
            <p>{item.a}</p>
          </details>
        ))}
      </div>
    </section>
  );
}
