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

export default async function RootLayout({
  children,
}: Readonly<{ children: ReactNode }>) {
  return (
    <html lang="en" className={`${serif.variable} ${inter.variable}`}>
      <head>
        <link rel="ard" type="application/json" href="/.well-known/ard.json" />
        <link rel="ai-catalog" type="application/json" href="/.well-known/ai-catalog.json" />
      </head>
      <body className="flex min-h-screen flex-col bg-white text-slate-900 antialiased">
        <DynamicFavicon />
        <ThemeInjector />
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
            </GlobalEnquiryProvider>
          </CityProvider>
        </GlobalToastProvider>
      </body>
    </html>
  );
}
