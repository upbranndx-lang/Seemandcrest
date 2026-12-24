import { fileURLToPath } from 'node:url';

export default {
  reactStrictMode: false, // the studio engine attaches DOM listeners once; strict-mode double effects would duplicate them
  turbopack: { root: fileURLToPath(new URL('.', import.meta.url)) },
  async rewrites() {
    return [{ source: '/favicon.ico', destination: '/icon.png' }];
  },
  async headers() {
    return [{
      source: '/:path*',
      headers: [
        { key: 'X-Robots-Tag', value: 'noindex, nofollow, noarchive' },
        { key: 'X-Frame-Options', value: 'SAMEORIGIN' }, // no other site can put the sign-in page inside its own
        { key: 'X-Content-Type-Options', value: 'nosniff' },
        { key: 'Referrer-Policy', value: 'strict-origin-when-cross-origin' },
      ],
    }];
  },
};
