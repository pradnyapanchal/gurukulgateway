// // import type { MetadataRoute } from 'next'
// // import { SITE_URL } from '@/lib/seo'

// // /** /robots.txt: public pages are crawlable; private areas are not; the sitemap is announced. */
// // export default function robots(): MetadataRoute.Robots {
// //   return {
// //     rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/owner', '/account', '/login', '/register', '/api/', '/admissions/track'] }],
// //     sitemap: `${SITE_URL}/sitemap.xml`,
// //   }
// // }

// import type { MetadataRoute } from "next";
// import { SITE_URL } from "@/lib/seo";

// /** /robots.txt: public pages are crawlable; private areas are not; the sitemap address is announced. */
// export default function robots(): MetadataRoute.Robots {
//   return {
//     rules: [
//       {
//         userAgent: "*",
//         allow: "/",
//         disallow: [
//           "/admin",
//           "/owner",
//           "/account",
//           "/login",
//           "/register",
//           "/api/",
//           "/admissions/track",
//         ],
//       },
//     ],
//     sitemap: `${SITE_URL}/sitemap.xml`,
//   };
// }






























// // import type { MetadataRoute } from 'next'
// // import { SITE_URL } from '@/lib/seo'

// // /** /robots.txt: public pages are crawlable; private areas are not; the sitemap is announced. */
// // export default function robots(): MetadataRoute.Robots {
// //   return {
// //     rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/owner', '/account', '/login', '/register', '/api/', '/admissions/track'] }],
// //     sitemap: `${SITE_URL}/sitemap.xml`,
// //   }
// // }

// import type { MetadataRoute } from "next";
// import { SITE_URL } from "@/lib/seo";

// /** /robots.txt: public pages are crawlable; private areas are not; the sitemap address is announced. */
// export default function robots(): MetadataRoute.Robots {
//   return {
//     rules: [
//       {
//         userAgent: "*",
//         allow: "/",
//         disallow: [
//           "/admin",
//           "/owner",
//           "/account",
//           "/login",
//           "/register",
//           "/api/",
//           "/admissions/track",
//         ],
//       },
//     ],
//     sitemap: `${SITE_URL}/sitemap.xml`,
//   };
// }



































// import type { MetadataRoute } from 'next'
// import { SITE_URL } from '@/lib/seo'

// /** /robots.txt: public pages are crawlable; private areas are not; the sitemap is announced. */
// export default function robots(): MetadataRoute.Robots {
//   return {
//     rules: [{ userAgent: '*', allow: '/', disallow: ['/admin', '/owner', '/account', '/login', '/register', '/api/', '/admissions/track'] }],
//     sitemap: `${SITE_URL}/sitemap.xml`,
//   }
// }

import type { MetadataRoute } from "next";
import { SITE_URL } from "@/lib/seo";

/** /robots.txt: public pages are crawlable; private areas are not; the sitemap address is announced. */
export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: [
          "/super-admin",
          "/admin",
          "/owner",
          "/account",
          "/login",
          "/register",
          "/forgot-password",
          "/school/register",
          "/admissions/manage",
          "/admissions/track",
          "/api/",
        ],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
