'use client'

import { useEffect, useState } from 'react'
import { usePathname } from 'next/navigation'
import { Sidebar } from '@/components/layout/sidebar'
import { Header } from '@/components/layout/header'
import { createClient } from '@/lib/supabase/client'
import type { Profile, UserRole } from '@/types/database'

const pageTitles: Record<string, string> = {
  '/dashboard': 'Dashboard',
  '/voters': 'Voter Management',
  '/street-sheets': 'Street Sheets',
  '/capture': 'Voter Capture',
  '/volunteers': 'Volunteers',
  '/sms': 'SMS Campaigns',
  '/social': 'Social Media',
  '/analytics': 'Analytics',
  '/compliance': 'Compliance & POPIA',
  '/settings': 'Settings',
}

function getPageTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname]
  const basePath = '/' + pathname.split('/')[1]
  if (pageTitles[basePath]) return pageTitles[basePath]
  return 'EKU Connect'
}

interface DashboardLayoutProps {
  children: React.ReactNode
}

export function DashboardLayout({ children }: DashboardLayoutProps) {
  const pathname = usePathname()
  const [profile, setProfile] = useState<Profile | null>(null)
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    async function loadProfile() {
      try {
        const supabase = createClient()
        const {
          data: { user },
        } = await supabase.auth.getUser()

        if (user) {
          const { data } = await supabase
            .from('profiles')
            .select('*')
            .eq('id', user.id)
            .single()

          if (data) {
            setProfile(data as Profile)
          }
        }
      } catch (error) {
        console.error('Failed to load profile:', error)
      } finally {
        setLoading(false)
      }
    }

    loadProfile()
  }, [])

  const userRole: UserRole = profile?.role || 'canvasser'
  const pageTitle = getPageTitle(pathname)

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Sidebar */}
      <Sidebar
        currentPath={pathname}
        userRole={userRole}
        profile={profile}
      />

      {/* Main content area */}
      <div className="lg:pl-64">
        <Header
          title={pageTitle}
          profile={profile}
          currentPath={pathname}
          userRole={userRole}
        />

        <main className="p-4 sm:p-6 lg:p-8">
          {loading ? (
            <div className="flex items-center justify-center py-12">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-anc-green border-t-transparent" />
            </div>
          ) : (
            children
          )}
        </main>
      </div>
    </div>
  )
}

export default DashboardLayout
