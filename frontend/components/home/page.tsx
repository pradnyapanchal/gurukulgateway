// import BoardSchools from "./BoardSchools";
// import StateTiles from "./StateTiles";
// import BudgetSearch from "./BudgetSearch";
// import AboutFaq from "./AboutFaq";
// import Counselling from "./Counselling";
// import HelpCta from "./HelpCta";
// import ListSchoolCta from "./ListSchoolCta";
// import NewsBlogs from "./NewsBlogs";
// import ExploreSchools from "./ExploreSchools";
// import FeaturedSchools from "./FeaturedSchools";
// import Hero from "./Hero";
// import RankingsSection from "./RankingsSection";
// import RecommendedSchools from "./RecommendedSchools";
// import SearchCard from "./SearchCard";
// import WhyUs from "./WhyUs";

// export default function HomePage() {
//   return (
//     <>
//       <Hero />
//       <SearchCard />
//       <ExploreSchools />
//       <BoardSchools />
//       <StateTiles />
//       <FeaturedSchools />
//       <RecommendedSchools />
//       <WhyUs />
//       <BudgetSearch />
//       <RankingsSection />
//       <Counselling />
//       <NewsBlogs />
//       <AboutFaq />
//       <ListSchoolCta />
//       <HelpCta />
//     </>
//   );
// }

import BoardSchools from "./BoardSchools";
import BudgetSearch from "./BudgetSearch";
import AboutFaq from "./AboutFaq";
import Counselling from "./Counselling";
import HelpCta from "./HelpCta";
import ListSchoolCta from "./ListSchoolCta";
import NewsBlogs from "./NewsBlogs";
import ExploreSchools from "./ExploreSchools";
import FeaturedSchools from "./FeaturedSchools";
import Hero from "./Hero";
import RankingsSection from "./RankingsSection";
import RecommendedSchools from "./RecommendedSchools";
import SchoolsGate from "@/components/schools/SchoolsGate";
import SearchCard from "./SearchCard";
import WhyUs from "./WhyUs";
import HomepageEditorial from "./HomepageEditorial";
import { HomeSectionsProvider, type SectionMap } from "./SectionHeading";
import { SERVER_API_URL } from "@/lib/seo";

const DEFAULT_ORDER = [
  "categories",
  "boards",
  "featured",
  "recommended",
  "why_us",
  "budget",
  "rankings",
  "counselling",
  "blogs",
  "faq",
];

async function loadInitialBrand() {
  try {
    const r = await fetch(`${SERVER_API_URL}/site-brand`, { next: { revalidate: 30, tags: ["site-brand"] } });
    if (!r.ok) return undefined;
    const raw = await r.json();
    const d = raw?.data && typeof raw.data === "object" ? raw.data : raw;
    return d && typeof d === "object" ? d : undefined;
  } catch {
    return undefined;
  }
}

export default async function HomePage() {
  const initialBrand = await loadInitialBrand();
  const sections = (initialBrand?.sections || {}) as SectionMap;
  const rawOrder = Array.isArray(initialBrand?.sectionOrder) ? (initialBrand.sectionOrder as string[]) : [];
  const order = [
    ...rawOrder.filter((id) => DEFAULT_ORDER.includes(id)),
    ...DEFAULT_ORDER.filter((id) => !rawOrder.includes(id)),
  ];

  const renderSection = (id: string) => {
    if (sections[id]?.enabled === false) return null;
    switch (id) {
      case "categories": return <ExploreSchools key={id} />;
      case "boards": return <BoardSchools key={id} />;
      case "featured": return <FeaturedSchools key={id} />;
      case "recommended": return <RecommendedSchools key={id} />;
      case "why_us": return <WhyUs key={id} />;
      case "budget": return <BudgetSearch key={id} />;
      case "rankings": return <RankingsSection key={id} />;
      case "counselling": return <Counselling key={id} />;
      case "blogs": return <NewsBlogs key={id} />;
      case "faq": return (
        <div key={id}>
          <AboutFaq />
          <HomepageEditorial />
        </div>
      );
      default: return null;
    }
  };

  return (
    <SchoolsGate showcase>
      <HomeSectionsProvider initialSections={sections}>
        <Hero initialBrand={initialBrand} />
        <SearchCard />
        {order.map(renderSection)}
        <ListSchoolCta />
        <HelpCta />
      </HomeSectionsProvider>
    </SchoolsGate>
  );
}
