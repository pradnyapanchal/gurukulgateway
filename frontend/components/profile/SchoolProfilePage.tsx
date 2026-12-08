'use client'

import { useEffect } from 'react'
import type { SchoolExtrasData } from "@/lib/api";
import type { ListedSchool } from "@/components/schools/types";
import AdmissionForm from "./AdmissionForm";
import Alumni from "./AlumniSection";
import { buildProfile } from "./data";
import Facilities from "./FacilitiesSection";
import FeeStructure from "./FeeStructure";
import { Overview } from "./OverviewSections";
import Photos from "./PhotosSection";
import ProfileFaqs from "./ProfileFaqs";
import ProfileHero from "./ProfileHero";
import ProfileTabs from "./ProfileTabs";
import CategoryContactBar from "@/components/common/CategoryContactBar";
import Results from "./RelatedSections";
import Reviews from "./ReviewsSection";
import { ToastProvider } from "./Toast";
import { AdmissionsModalProvider } from "./AdmissionsModalContext";
import { alumniOf, resultsOf } from "./extras";

/** Full school profile: summary hero, sticky tabs, then one section per tab. */
export default function SchoolProfilePage({
  school,
  extras = null,
}: Readonly<{ school: ListedSchool; extras?: SchoolExtrasData | null }>) {
  const profile = buildProfile(school);
  const { achievers } = alumniOf(school);
  const results = resultsOf(school);
  const hasAlumni = achievers.length > 0;
  // School results only show when explicitly enabled by school owner or super admin
  const hasResults = Boolean((school as any).showResults || (extras as any)?.showResults) && results.length > 0;

  useEffect(() => {
    // When opening a new profile page, always scroll to the top immediately.
    // This fixes the bug where previous page scroll position caused the new profile to render at the footer.
    if (typeof window !== 'undefined') {
      const hash = window.location.hash
      if (!hash || hash === '#' || hash === '#top') {
        window.scrollTo({ top: 0, left: 0, behavior: 'instant' })
      }
    }
  }, [school.id, (school as any).slug])

  return (
    <ToastProvider>
      <AdmissionsModalProvider school={school}>
        <div className="bg-[#f6f8fc]">
          <ProfileHero school={school} profile={profile} />
        <div className="container-x">
          <CategoryContactBar
            category={(school.type || "boarding").toLowerCase()}
            state={school.state || ""}
            city={school.city || ""}
            placement="detail"
          />
        </div>
          <ProfileTabs hasAlumni={hasAlumni} hasResults={hasResults} />
          <Overview school={school} profile={profile} />
          <AdmissionForm
            school={school}
            applicationFee={profile.applicationFee}
          />
          <FeeStructure school={school} />
          <Facilities school={school} facilities={extras?.facilities} />
          <Photos school={school} photos={extras?.photos} />
          <Reviews
            school={school}
            reviews={extras?.reviews}
            summary={extras?.reviewSummary}
          />
          {hasAlumni && <Alumni school={school} />}
          <Results school={school} />
          <ProfileFaqs faqs={profile.faqs} school={school} />
        </div>
      </AdmissionsModalProvider>
    </ToastProvider>
  );
}
