import type { MetadataRoute } from 'next';

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: '*',
        allow: ['/', '/dashboard', '/login'],
        disallow: ['/admin', '/kurir', '/member'],
      },
    ],
  };
}
