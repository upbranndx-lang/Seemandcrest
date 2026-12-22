import ContentPage, { Section, CTA, pageMetadata } from '../../components/ContentPage';
import ReviewCards from '../../components/ReviewCards';
import { fetchReviews } from '../../lib/api';

const PATH = '/reviews';
export const dynamic = 'force-dynamic';
export const metadata = pageMetadata(
  PATH,
  'Customer Reviews',
  'Customer reviews for custom varsity and letterman jackets from Seam & Crest — design, materials, patches, fit, and delivery.',
  ['custom varsity jacket reviews', 'letterman jacket reviews', 'customer reviews'],
);

export default async function ReviewsPage() {
  let reviews = [];
  let failed = false;
  try {
    reviews = await fetchReviews();
  } catch {
    failed = true;
  }

  return (
    <ContentPage
      path={PATH}
      title="Customer Reviews"
      intro="What customers said about designing a jacket, approving the proof, and receiving the finished order."
    >
      <Section id="all-reviews">
        {failed ? (
          <p className="reviews-empty">Reviews could not be loaded right now. Please try again shortly.</p>
        ) : reviews.length ? (
          <ReviewCards reviews={reviews} />
        ) : (
          <p className="reviews-empty">No customer reviews are published yet.</p>
        )}
      </Section>
      <CTA
        title="Ready to design yours?"
        text="Open the varsity design lab, set colors, materials, and patches, and see the total before you order."
        primary={['Design your own', '/design-your-own/varsity-jackets']}
        secondary={['Contact us', '/contact-us']}
      />
    </ContentPage>
  );
}
