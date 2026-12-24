import Nav from '../../../components/Nav';
import Footer from '../../../components/Footer';
import DesignLab from '../../../components/DesignLab';
import Reveal from '../../../components/Reveal';
import { BRAND } from '../../../lib/jacket';
import { SITE, socialMeta } from '../../../lib/seo';
import '../../account.css';
import './designer.css';
import './lab.css';

const PATH = '/design-your-own/varsity-jackets';
const URL = `${SITE}${PATH}`;
const TITLE = 'Design Your Own Varsity Jacket';
const DESCRIPTION =
  'Design a custom varsity or letterman jacket online. Melton wool, leather sleeves, live preview, honest pricing — no fake discounts. Made to order.';

export const metadata = {
  title: TITLE,
  description: DESCRIPTION,
  keywords: [
    'design your own varsity jacket',
    'custom letterman jacket builder',
    'varsity jacket design lab',
    'custom wool leather varsity',
    'letterman jacket online',
  ],
  alternates: { canonical: PATH },
  ...socialMeta(TITLE, DESCRIPTION, PATH),
};

// Figtree is the designer's own font, the rest are its lettering choices
const FONTS =
  'https://fonts.googleapis.com/css2?family=Figtree:wght@300;400;500;600&family=Syne:wght@700;800&family=Graduate&family=Courgette&family=Merienda+One&family=Satisfy&family=Lobster+Two:wght@700&family=Pinyon+Script&family=Yellowtail&family=Kaushan+Script&family=Bungee&family=Pacifico&family=Oswald:wght@600&family=Rye&family=Alfa+Slab+One&display=swap';

const LAB_JSON = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${URL}#webpage`,
      url: URL,
      name: 'Design Your Own Varsity Jacket',
      description:
        'Interactive varsity and letterman jacket design lab with live preview and honest pricing.',
      isPartOf: { '@id': `${SITE}/#website` },
      about: { '@type': 'Thing', name: 'Custom varsity jacket' },
    },
    {
      '@type': 'HowTo',
      name: 'How to design a letterman jacket online',
      description: `Use the ${BRAND} varsity design lab to configure materials, colours, patches, and size.`,
      step: [
        { '@type': 'HowToStep', name: 'Pick a varsity build', text: 'Choose the body material, sleeves, and collar.' },
        { '@type': 'HowToStep', name: 'Set materials and colour', text: 'Select fabrics, body colour, hardware, and lining.' },
        { '@type': 'HowToStep', name: 'Add names and patches', text: 'Add monogram, patches, and details with live preview.' },
        { '@type': 'HowToStep', name: 'Size and order', text: 'Choose size or custom measure, then place your order.' },
      ],
      totalTime: 'PT15M',
    },
    {
      '@type': 'FAQPage',
      mainEntity: [
        {
          '@type': 'Question',
          name: 'Is this only for varsity jackets?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'Yes. The lab is locked to varsity and letterman styles so every control stays relevant.',
          },
        },
        {
          '@type': 'Question',
          name: 'How much does a custom varsity jacket cost?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'The running total updates live as you configure materials and details.',
          },
        },
        {
          '@type': 'Question',
          name: 'Do you use fake sale prices?',
          acceptedAnswer: {
            '@type': 'Answer',
            text: 'No. ATELIER 7 shows honest live totals with a price breakdown — no crossed-out discount theatre.',
          },
        },
      ],
    },
  ],
};

export default async function VarsityDesignPage({ searchParams }) {
  const sp = await searchParams;
  const start = typeof sp?.start === 'string' ? sp.start : undefined;
  const type = typeof sp?.type === 'string' ? sp.type : undefined;

  return (
    <>
      <link rel="stylesheet" href={FONTS} precedence="default" />
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(LAB_JSON) }}
      />
      <Nav variant="lab" />
      <main id="top">
        <DesignLab start={start} type={type} />
      </main>
      <Footer />
      <Reveal />
    </>
  );
}
