import type { Metadata, Viewport } from 'next'
import { Inter, Source_Serif_4 } from 'next/font/google'
import type { ReactNode } from 'react'
import './globals.css'
import { CityProvider } from './CityContext'
import CityPicker from './CityPicker'
import FloatingButtons from './FloatingButtons'
import Footer from './Footer'
import Navbar from './Navbar'
import { SchoolsProvider } from '@/components/schools/SchoolsContext'
import { loadSchools } from '@/lib/schools.server'
import SectionLinks from './SectionLinks'
import SiteChrome from './SiteChrome'
import TopBar from './TopBar'
import TopProgressBar from './TopProgressBar'

// Serif for the big section headings, Inter for everything else.
const serif = Source_Serif_4({
  subsets: ['latin'],
  variable: '--font-serif',
  display: 'swap',
})

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
})

export const viewport: Viewport = { width: 'device-width', initialScale: 1 }

export const metadata: Metadata = {
  title: 'GurukulGateway: Better Schools',
  description: 'Discover, compare, and choose the right school for your child.',
}

export default async function RootLayout({ children }: Readonly<{ children: ReactNode }>) {
  const schools = await loadSchools()
  return (
    <html lang="en" className={`${serif.variable} ${inter.variable}`}>
      <body>
        <SchoolsProvider schools={schools}>
          <CityProvider>
            <TopProgressBar />
            <SiteChrome
              top={<><TopBar /><Navbar /></>}
              bottom={<><Footer /><FloatingButtons /><CityPicker /><SectionLinks /></>}
            >
              {children}
            </SiteChrome>
          </CityProvider>
        </SchoolsProvider>
      </body>
    </html>
  )
}
