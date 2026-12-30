// import type { Metadata, Viewport } from "next";
// import { Inter, Source_Serif_4 } from "next/font/google";
// import type { ReactNode } from "react";
// import "./globals.css";
// import { CityProvider } from "./CityContext";
// import CityPicker from "./CityPicker";
// import FloatingButtons from "./FloatingButtons";
// import Footer from "./Footer";
// import Navbar from "./Navbar";
// import { SchoolsProvider } from "@/components/schools/SchoolsContext";
// import { loadSchools } from "@/lib/schools.server";
// import SectionLinks from "./SectionLinks";
// import SiteChrome from "./SiteChrome";
// import TopBar from "./TopBar";
// import TopProgressBar from "./TopProgressBar";
import FirstVisitWelcome from "./FirstVisitWelcome";
import DynamicFavicon from "@/components/ui/DynamicFavicon";
import ThemeInjector from "./ThemeInjector";
import { DEFAULT_THEME, type ThemeConfig } from "@/lib/site-studio-defaults";
import { SERVER_API_URL } from "@/lib/seo";

// const serif = Source_Serif_4({
//   subsets: ["latin"],
//   variable: "--font-serif",
//   display: "swap",
// });

// const inter = Inter({
//   subsets: ["latin"],
//   variable: "--font-inter",
//   display: "swap",
// });

// export const viewport: Viewport = { width: "device-width", initialScale: 1 };

// export const metadata: Metadata = {
//   title: "GurukulGateway: Better Schools",
//   description: "Discover, compare, and choose the right school for your child.",
// };
// import type { ApiSchool } from "@/lib/api";

// export default async function RootLayout({
//   children,
// }: Readonly<{ children: ReactNode }>) {
//   let schools: ApiSchool[] = [];
//   try {
//     schools = await loadSchools();
//   } catch (e) {
//     // Backend down or rate-limited: the site still opens, with an empty list.
//     console.error("Could not load schools", e);
//   }

//   return (
//     <html lang="en" className={`${serif.variable} ${inter.variable}`}>
//       <body>
//         <SchoolsProvider schools={schools}>
//           <CityProvider>
//             <TopProgressBar />
//             <SiteChrome
//               top={
//                 <>
//                   <TopBar />
//                   <Navbar />
//                 </>
//               }
//               bottom={
//                 <>
//                   <Footer />
//                   <FloatingButtons />
//                   <CityPicker />
//                   <SectionLinks />
                  <FirstVisitWelcome />
//                 </>
//               }
//             >
//               {children}
//             </SiteChrome>
//           </CityProvider>
//         </SchoolsProvider>
//       </body>
//     </html>
//   );
// }

import type { Metadata, Viewport } from "next";
import { Inter, Source_Serif_4 } from "next/font/google";
import type { ReactNode } from "react";
import "./globals.css";
import { CityProvider } from "./CityContext";
import CityPicker from "./CityPicker";
import FloatingButtons from "./FloatingButtons";
import Footer from "./Footer";
import Navbar from "./Navbar";
import SectionLinks from "./SectionLinks";
import SiteChrome from "./SiteChrome";
import TopBar from "./TopBar";
import TopProgressBar from "./TopProgressBar";
import RegisterPrompt from "./RegisterPrompt";
import { GlobalEnquiryProvider } from "@/components/common/GlobalEnquiryModal";
import { GlobalToastProvider } from "@/components/common/GlobalToast";
import { SiteBrandProvider, type SiteBrandData } from "./SiteBrandContext";

// Serif for the big section headings, Inter for everything else.
const serif = Source_Serif_4({
  subsets: ["latin"],
  variable: "--font-serif",
  display: "swap",
});

const inter = Inter({
  subsets: ["latin"],
  variable: "--font-inter",
  display: "swap",
});

export const viewport: Viewport = { width: "device-width", initialScale: 1 };
export const metadata: Metadata = {
  title: "GurukulGateway: Better Schools",
  description: "Discover, compare, and choose the right school for your child.",
  icons: {
    icon: "/G.png",
    shortcut: "/G.png",
    apple: "/G.png",
  },
};

async function loadSsrThemeCss(): Promise<{ css: string; hasTheme: boolean; brand: SiteBrandData | null }> {
  try {
    const res = await fetch(`${SERVER_API_URL}/site-brand`, {
      next: { revalidate: 60, tags: ["site-brand"] },
      signal: AbortSignal.timeout(2_500),
    });
    if (!res.ok) return { css: "", hasTheme: false, brand: null };
    const raw = await res.json();
    const data = raw?.data && typeof raw.data === "object" ? raw.data : raw;
    if (!data || typeof data !== "object") return { css: "", hasTheme: false, brand: null };
    if (!data.theme || typeof data.theme !== "object") {
      return { css: "", hasTheme: false, brand: data as SiteBrandData };
    }
    const t: ThemeConfig = { ...DEFAULT_THEME, ...data.theme };
    const safe = (v: unknown, fb: string) =>
      String(v || fb).replace(/[{}<>;"\n\r]/g, "").trim() || fb;
    const css = `:root{--gg-primary:${safe(t.primary, DEFAULT_THEME.primary)};--gg-accent:${safe(t.accent, DEFAULT_THEME.accent)};--gg-hero-bg:${safe(t.heroBg, DEFAULT_THEME.heroBg)};--gg-topbar-bg:${safe(t.topbarBg, DEFAULT_THEME.topbarBg)};--gg-topbar-text:${safe(t.topbarText, DEFAULT_THEME.topbarText)};--gg-header-bg:${safe(t.headerBg, DEFAULT_THEME.headerBg)};--gg-header-text:${safe(t.headerText, DEFAULT_THEME.headerText)};--gg-page-bg:${safe(t.pageBg, DEFAULT_THEME.pageBg)};--gg-card-bg:${safe(t.cardBg, DEFAULT_THEME.cardBg)};--gg-heading-text:${safe(t.headingText, DEFAULT_THEME.headingText)};--gg-body-text:${safe(t.bodyText, DEFAULT_THEME.bodyText)};--gg-footer-bg:${safe(t.footerBg, DEFAULT_THEME.footerBg)};--gg-footer-text:${safe(t.footerText, DEFAULT_THEME.footerText)};--gg-btn-radius:${safe(t.btnRadius, DEFAULT_THEME.btnRadius)};--gg-font-heading:${safe(t.headingFont, DEFAULT_THEME.headingFont)};--gg-font-body:${safe(t.bodyFont, DEFAULT_THEME.bodyFont)};}`;
    return { css, hasTheme: true, brand: data as SiteBrandData };
  } catch {
    return { css: "", hasTheme: false, brand: null };
  }
}

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  const { css: ssrThemeCss, hasTheme: hasSsrTheme, brand: ssrBrand } = await loadSsrThemeCss();
  return (
    <html lang="en" className={`${serif.variable} ${inter.variable}`}>
      <head>
        <link rel="ard" type="application/json" href="/.well-known/ard.json" />
        <link rel="ai-catalog" type="application/json" href="/.well-known/ai-catalog.json" />
        {ssrThemeCss && <style id="gg-ssr-theme" dangerouslySetInnerHTML={{ __html: ssrThemeCss }} />}
        <style>{`html.gg-restoring-scroll,html.gg-restoring-scroll body{scroll-behavior:auto!important;}html.gg-restoring-scroll main,html.gg-restoring-scroll footer,html.gg-restoring-scroll [data-gg-loading]{opacity:0!important;}`}</style>
      </head>
      <body className="flex min-h-screen flex-col bg-white text-slate-900 antialiased">
        <script
          dangerouslySetInnerHTML={{
            __html: `(function(){try{if('scrollRestoration' in window.history){window.history.scrollRestoration='manual';}var p=location.pathname||'/';var slug=p.replace(new RegExp('^/+|/+$','g'),'');var secMap={search:1,categories:1,boards:1,featured:1,recommended:1,'why-us':1,budget:1,rankings:1};var key='gg_scroll_'+p+(location.search||'');var nav=performance.getEntriesByType&&performance.getEntriesByType('navigation')[0];var isReloadOrBack=!nav||nav.type==='reload'||nav.type==='back_forward';var raw=sessionStorage.getItem(key);var hasSaved=false;if(raw){try{var st=raw.charAt(0)==='{'?JSON.parse(raw):{y:Number(raw)};hasSaved=Boolean(st&&((st.y>20)||st.secId));}catch(e){}}var hasTarget=Boolean(secMap[slug]||(location.hash&&location.hash.length>1));if((isReloadOrBack&&hasSaved)||(!hasSaved&&hasTarget)){document.documentElement.classList.add('gg-restoring-scroll');setTimeout(function(){document.documentElement.classList.remove('gg-restoring-scroll');},1800);}}catch(e){}})();`,
          }}
        />
        <DynamicFavicon />
        <ThemeInjector hasSsrTheme={hasSsrTheme} />
        <SiteBrandProvider initialBrand={ssrBrand}>
          <GlobalToastProvider>
          <CityProvider>
            <GlobalEnquiryProvider>
              <TopProgressBar />
              <SiteChrome
                top={
                  <>
                    <TopBar />
                    <Navbar />
                  </>
                }
                bottom={
                  <>
                    <Footer />
                    <FloatingButtons />
                    <CityPicker />
                    <SectionLinks />
                    <RegisterPrompt />
                  </>
                }
              >
                {children}
              </SiteChrome>
              <script
                dangerouslySetInnerHTML={{
                  __html: `(function(){var r=document.documentElement;var done=false;try{if(!r.classList.contains('gg-restoring-scroll'))return;if(document.querySelector('[data-gg-loading]'))return;var p=location.pathname||'/';var key='gg_scroll_'+p+(location.search||'');var raw=sessionStorage.getItem(key);var targetY=-1;if(raw){var st=raw.charAt(0)==='{'?JSON.parse(raw):{y:Number(raw)};if(st&&st.secId){var el=document.getElementById(st.secId);if(el&&el.getBoundingClientRect().height>=24){targetY=Math.max(0,Math.round(el.getBoundingClientRect().top+window.scrollY-132+(st.secOffset||0)));}}if(targetY<0&&st&&st.y>0)targetY=Math.round(st.y);}else{var id=(location.hash&&location.hash.length>1)?location.hash.slice(1):p.replace(new RegExp('^/+|/+$','g'),'');var el2=id?document.getElementById(id):null;if(el2){var hdr=document.querySelector('header');var hh=hdr?hdr.getBoundingClientRect().height:124;targetY=Math.max(0,Math.round(el2.getBoundingClientRect().top+window.scrollY-hh-8));}}var maxS=Math.max(0,r.scrollHeight-window.innerHeight);if(targetY>=0&&maxS>=targetY-40){window.__ggPreRestored=true;var prev=r.style.scrollBehavior;r.style.scrollBehavior='auto';window.scrollTo(0,Math.min(targetY,maxS));r.style.scrollBehavior=prev;done=true;}}catch(e){done=true;}finally{if(done)r.classList.remove('gg-restoring-scroll');}})();`,
                }}
              />
            </GlobalEnquiryProvider>
          </CityProvider>
        </GlobalToastProvider>
        </SiteBrandProvider>
      </body>
    </html>
  );
}
