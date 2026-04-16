'use client'

import Link from 'next/link'
import {
  LayoutDashboard,
  Users,
  ClipboardList,
  UserCheck,
  MessageSquare,
  Share2,
  BarChart3,
  Shield,
  Settings,
  Menu,
} from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { ScrollArea } from '@/components/ui/scroll-area'
import { Separator } from '@/components/ui/separator'
import {
  Sheet,
  SheetContent,
  SheetTrigger,
  SheetTitle,
} from '@/components/ui/sheet'
import type { Profile, UserRole } from '@/types/database'

const navigation = [
  { name: 'Dashboard', href: '/dashboard', icon: LayoutDashboard },
  { name: 'Voters', href: '/voters', icon: Users },
  { name: 'Street Sheets', href: '/street-sheets', icon: ClipboardList },
  { name: 'Volunteers', href: '/volunteers', icon: UserCheck },
  { name: 'SMS Campaigns', href: '/sms', icon: MessageSquare },
  { name: 'Social Media', href: '/social', icon: Share2 },
  { name: 'Analytics', href: '/analytics', icon: BarChart3 },
  { name: 'Compliance', href: '/compliance', icon: Shield },
  { name: 'Settings', href: '/settings', icon: Settings },
]

function formatRole(role: UserRole): string {
  return role
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}

interface SidebarProps {
  currentPath: string
  userRole: UserRole
  profile?: Profile | null
}

function SidebarContent({ currentPath, userRole, profile }: SidebarProps) {
  return (
    <div className="flex h-full flex-col bg-gray-900">
      {/* Logo / Brand */}
      <div className="flex h-16 items-center gap-2 px-6">
        <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-anc-green">
          <span className="text-sm font-bold text-white">EK</span>
        </div>
        <div className="flex flex-col">
          <span className="text-base font-semibold text-white">
            EKU Connect
          </span>
          <span className="text-[10px] leading-none text-gray-400">
            ANC Ekurhuleni
          </span>
        </div>
      </div>

      <Separator className="bg-gray-800" />

      {/* Navigation */}
      <ScrollArea className="flex-1 px-3 py-4">
        <nav className="flex flex-col gap-1">
          {navigation.map((item) => {
            const isActive = currentPath === item.href || currentPath.startsWith(item.href + '/')
            return (
              <Link
                key={item.name}
                href={item.href}
                className={cn(
                  'group flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors',
                  isActive
                    ? 'bg-anc-green/10 text-anc-green'
                    : 'text-gray-400 hover:bg-gray-800 hover:text-white'
                )}
              >
                <item.icon
                  className={cn(
                    'h-5 w-5 shrink-0',
                    isActive ? 'text-anc-green' : 'text-gray-500 group-hover:text-gray-300'
                  )}
                />
                {item.name}
                {isActive && (
                  <div className="ml-auto h-1.5 w-1.5 rounded-full bg-anc-green" />
                )}
              </Link>
            )
          })}
        </nav>
      </ScrollArea>

      <Separator className="bg-gray-800" />

      {/* User Info */}
      <div className="p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-full bg-gray-700 text-sm font-medium text-white">
            {profile?.full_name
              ? profile.full_name
                  .split(' ')
                  .map((n) => n[0])
                  .join('')
                  .toUpperCase()
                  .slice(0, 2)
              : 'U'}
          </div>
          <div className="flex flex-1 flex-col overflow-hidden">
            <span className="truncate text-sm font-medium text-white">
              {profile?.full_name || 'User'}
            </span>
            <Badge
              variant="secondary"
              className="mt-0.5 w-fit bg-anc-green/20 text-anc-green text-[10px] hover:bg-anc-green/20"
            >
              {formatRole(userRole)}
            </Badge>
          </div>
        </div>
      </div>
    </div>
  )
}

export function Sidebar({ currentPath, userRole, profile }: SidebarProps) {
  return (
    <>
      {/* Desktop sidebar */}
      <aside className="hidden lg:fixed lg:inset-y-0 lg:z-40 lg:flex lg:w-64 lg:flex-col">
        <SidebarContent
          currentPath={currentPath}
          userRole={userRole}
          profile={profile}
        />
      </aside>

      {/* Mobile sidebar */}
      <div className="lg:hidden">
        <MobileSidebar
          currentPath={currentPath}
          userRole={userRole}
          profile={profile}
        />
      </div>
    </>
  )
}

export function MobileSidebar({ currentPath, userRole, profile }: SidebarProps) {
  return (
    <Sheet>
      <SheetTrigger asChild>
        <Button variant="ghost" size="icon" className="text-gray-600">
          <Menu className="h-6 w-6" />
          <span className="sr-only">Open sidebar</span>
        </Button>
      </SheetTrigger>
      <SheetContent side="left" className="w-64 p-0 bg-gray-900 border-gray-800">
        <SheetTitle className="sr-only">Navigation Menu</SheetTitle>
        <SidebarContent
          currentPath={currentPath}
          userRole={userRole}
          profile={profile}
        />
      </SheetContent>
    </Sheet>
  )
}

export default Sidebar
