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
import { SERVER_API_URL } from "@/lib/seo";

async function loadInitialBrand() {
  try {
    const r = await fetch(`${SERVER_API_URL}/site-brand`, { cache: "no-store" });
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
  return (
    <SchoolsGate>
      <Hero initialBrand={initialBrand} />
      <SearchCard />
      <ExploreSchools />
      <BoardSchools />
      <FeaturedSchools />
      <RecommendedSchools />
      <WhyUs />
      <BudgetSearch />
      <RankingsSection />
      <Counselling />
      <NewsBlogs />
      <AboutFaq />
      <ListSchoolCta />
      <HelpCta />
    </SchoolsGate>
  );
}
