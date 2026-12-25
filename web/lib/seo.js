import { SITE_URL } from './config';

export const SITE = SITE_URL;
export const BRAND_NAME = 'ATELIER 7';

export const OG_IMAGE = {
  url: '/images/varsity-real.jpg',
  alt: 'Finished custom varsity jacket',
};

export function socialMeta(title, description, path, image, social) {
  const fullTitle = title.includes(BRAND_NAME) ? title : `${title} | ${BRAND_NAME}`;
  const shareTitle = social?.title
    ? (social.title.includes(BRAND_NAME) ? social.title : `${social.title} | ${BRAND_NAME}`)
    : fullTitle;
  const shareDescription = social?.description || description;
  const photo = image?.url
    ? { url: image.url.startsWith('http') ? image.url : `${SITE}${image.url}`, alt: image.alt || title }
    : OG_IMAGE;
  return {
    openGraph: {
      title: shareTitle,
      description: shareDescription,
      url: path === '/' ? SITE : `${SITE}${path}`,
      type: 'website',
      siteName: BRAND_NAME,
      locale: 'en_US',
      images: [photo],
    },
    twitter: {
      card: 'summary_large_image',
      title: shareTitle,
      description: shareDescription,
      images: [photo.url],
    },
  };
}
