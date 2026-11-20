'use client'

import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import EnquiryModal from './EnquiryModal'

export interface TargetEnquirySchool {
  id: number | string
  name: string
  city?: string
  initialClass?: string
}

interface GlobalEnquiryContextType {
  openEnquiry: (school: TargetEnquirySchool) => void
  closeEnquiry: () => void
  isOpen: boolean
  targetSchool: TargetEnquirySchool | null
}

const GlobalEnquiryContext = createContext<GlobalEnquiryContextType>({
  openEnquiry: () => {},
  closeEnquiry: () => {},
  isOpen: false,
  targetSchool: null,
})

export const useGlobalEnquiry = () => useContext(GlobalEnquiryContext)

/** Programmatically trigger enquiry form from anywhere in the app */
export function triggerSchoolEnquiry(school: TargetEnquirySchool) {
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent('gurukul_open_enquiry', { detail: school }))
  }
}

export function GlobalEnquiryProvider({ children }: { children: ReactNode }) {
  const [targetSchool, setTargetSchool] = useState<TargetEnquirySchool | null>(null)
  const [isOpen, setIsOpen] = useState(false)

  const openEnquiry = (school: TargetEnquirySchool) => {
    setTargetSchool(school)
    setIsOpen(true)
  }

  const closeEnquiry = () => {
    setIsOpen(false)
  }

  useEffect(() => {
    const handleEvent = (e: Event) => {
      const customEvent = e as CustomEvent<TargetEnquirySchool>
      if (customEvent.detail?.id && customEvent.detail?.name) {
        openEnquiry(customEvent.detail)
      }
    }
    window.addEventListener('gurukul_open_enquiry', handleEvent)
    return () => {
      window.removeEventListener('gurukul_open_enquiry', handleEvent)
    }
  }, [])

  return (
    <GlobalEnquiryContext.Provider value={{ openEnquiry, closeEnquiry, isOpen, targetSchool }}>
      {children}
      {targetSchool && (
        <EnquiryModal
          isOpen={isOpen}
          onClose={closeEnquiry}
          schoolId={Number(targetSchool.id)}
          schoolName={targetSchool.name}
          schoolCity={targetSchool.city ?? ''}
          initialClass={targetSchool.initialClass || 'Class 1'}
        />
      )}
    </GlobalEnquiryContext.Provider>
  )
}
