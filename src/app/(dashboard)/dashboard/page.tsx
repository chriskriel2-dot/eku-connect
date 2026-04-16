'use client'

import { useEffect, useState, useCallback, useRef } from 'react'
import { createClient } from '@/lib/supabase/client'
import { format, subDays, startOfDay } from 'date-fns'
import {
  Users,
  UserCheck,
  MessageSquare,
  Share2,
  TrendingUp,
} from 'lucide-react'
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { Badge } from '@/components/ui/badge'
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts'
import type { Voter } from '@/types/database'

// ----------------------------------------------------------------
// Types
// ----------------------------------------------------------------

interface StatCard {
  title: string
  value: number | null
  icon: React.ElementType
  accent: string
  iconBg: string
}

interface RecentVoter extends Voter {
  wards?: { name: string } | null
}

interface ChartPoint {
  date: string
  count: number
}

// ----------------------------------------------------------------
// Skeleton helpers
// ----------------------------------------------------------------

function StatCardSkeleton() {
  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between pb-2">
        <div className="h-4 w-24 animate-pulse rounded bg-muted" />
        <div className="h-8 w-8 animate-pulse rounded-lg bg-muted" />
      </CardHeader>
      <CardContent>
        <div className="h-8 w-20 animate-pulse rounded bg-muted" />
        <div className="mt-2 h-3 w-32 animate-pulse rounded bg-muted" />
      </CardContent>
    </Card>
  )
}

function TableRowSkeleton() {
  return (
    <TableRow>
      {Array.from({ length: 5 }).map((_, i) => (
        <TableCell key={i}>
          <div className="h-4 w-full animate-pulse rounded bg-muted" />
        </TableCell>
      ))}
    </TableRow>
  )
}

function ChartSkeleton() {
  return (
    <div className="flex h-[300px] items-center justify-center">
      <div className="h-full w-full animate-pulse rounded-lg bg-muted" />
    </div>
  )
}

// ----------------------------------------------------------------
// Dashboard Page
// ----------------------------------------------------------------

export default function DashboardPage() {
  const supabase = createClient()

  const [loading, setLoading] = useState(true)
  const [stats, setStats] = useState<StatCard[]>([])
  const [recentVoters, setRecentVoters] = useState<RecentVoter[]>([])
  const [chartData, setChartData] = useState<ChartPoint[]>([])
  const [newIds, setNewIds] = useState<Set<string>>(new Set())

  // Keep a ref so the realtime callback always sees the latest voters
  const recentVotersRef = useRef<RecentVoter[]>([])
  recentVotersRef.current = recentVoters

  // ---------------------------
  // Fetch stat counts
  // ---------------------------
  const fetchStats = useCallback(async () => {
    const [voters, volunteers, campaigns, accounts] = await Promise.all([
      supabase.from('voters').select('*', { count: 'exact', head: true }),
      supabase.from('volunteers').select('*', { count: 'exact', head: true }),
      supabase
        .from('sms_campaigns')
        .select('*', { count: 'exact', head: true })
        .eq('status', 'sent'),
      supabase
        .from('social_accounts')
        .select('*', { count: 'exact', head: true }),
    ])

    setStats([
      {
        title: 'Total Voters Captured',
        value: voters.count ?? 0,
        icon: Users,
        accent: 'text-anc-green',
        iconBg: 'bg-anc-green/10',
      },
      {
        title: 'Volunteers Registered',
        value: volunteers.count ?? 0,
        icon: UserCheck,
        accent: 'text-anc-gold',
        iconBg: 'bg-anc-gold/10',
      },
      {
        title: 'SMS Campaigns Sent',
        value: campaigns.count ?? 0,
        icon: MessageSquare,
        accent: 'text-blue-600',
        iconBg: 'bg-blue-600/10',
      },
      {
        title: 'Active Social Accounts',
        value: accounts.count ?? 0,
        icon: Share2,
        accent: 'text-purple-600',
        iconBg: 'bg-purple-600/10',
      },
    ])
  }, [supabase])

  // ---------------------------
  // Fetch recent voters
  // ---------------------------
  const fetchRecentVoters = useCallback(async () => {
    const { data } = await supabase
      .from('voters')
      .select('*, wards(name)')
      .order('created_at', { ascending: false })
      .limit(10)

    if (data) {
      setRecentVoters(data as RecentVoter[])
    }
  }, [supabase])

  // ---------------------------
  // Fetch chart data (last 7 days)
  // ---------------------------
  const fetchChartData = useCallback(async () => {
    const days = 7
    const now = new Date()
    const points: ChartPoint[] = []

    // Build date buckets
    for (let i = days - 1; i >= 0; i--) {
      const day = subDays(now, i)
      const dayStart = startOfDay(day).toISOString()
      const dayEnd =
        i === 0
          ? now.toISOString()
          : startOfDay(subDays(now, i - 1)).toISOString()

      const { count } = await supabase
        .from('voters')
        .select('*', { count: 'exact', head: true })
        .gte('created_at', dayStart)
        .lt('created_at', dayEnd)

      points.push({
        date: format(day, 'EEE dd'),
        count: count ?? 0,
      })
    }

    setChartData(points)
  }, [supabase])

  // ---------------------------
  // Initial load
  // ---------------------------
  useEffect(() => {
    async function load() {
      setLoading(true)
      await Promise.all([fetchStats(), fetchRecentVoters(), fetchChartData()])
      setLoading(false)
    }
    load()
  }, [fetchStats, fetchRecentVoters, fetchChartData])

  // ---------------------------
  // Realtime subscription
  // ---------------------------
  useEffect(() => {
    const channel = supabase
      .channel('voters-realtime')
      .on(
        'postgres_changes',
        { event: 'INSERT', schema: 'public', table: 'voters' },
        async (payload) => {
          const newVoter = payload.new as RecentVoter

          // Fetch ward name for the new voter
          if (newVoter.ward_id) {
            const { data: ward } = await supabase
              .from('wards')
              .select('name')
              .eq('id', newVoter.ward_id)
              .single()
            if (ward) {
              newVoter.wards = ward
            }
          }

          // Prepend and keep only 10
          setRecentVoters((prev) => [newVoter, ...prev].slice(0, 10))

          // Mark as new for animation
          setNewIds((prev) => new Set(prev).add(newVoter.id))
          setTimeout(() => {
            setNewIds((prev) => {
              const next = new Set(prev)
              next.delete(newVoter.id)
              return next
            })
          }, 2000)

          // Refresh stats to update voter count
          fetchStats()
        }
      )
      .subscribe()

    return () => {
      supabase.removeChannel(channel)
    }
  }, [supabase, fetchStats])

  // ---------------------------
  // Render
  // ---------------------------
  return (
    <div className="space-y-8">
      {/* Page header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Dashboard</h1>
        <p className="text-muted-foreground">
          Overview of voter mobilization activity
        </p>
      </div>

      {/* Stat cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {loading
          ? Array.from({ length: 4 }).map((_, i) => (
              <StatCardSkeleton key={i} />
            ))
          : stats.map((stat) => {
              const Icon = stat.icon
              return (
                <Card key={stat.title} className="relative overflow-hidden">
                  <CardHeader className="flex flex-row items-center justify-between pb-2">
                    <CardTitle className="text-sm font-medium text-muted-foreground">
                      {stat.title}
                    </CardTitle>
                    <div className={`rounded-lg p-2 ${stat.iconBg}`}>
                      <Icon className={`h-4 w-4 ${stat.accent}`} />
                    </div>
                  </CardHeader>
                  <CardContent>
                    <div className={`text-3xl font-bold ${stat.accent}`}>
                      {stat.value?.toLocaleString() ?? '0'}
                    </div>
                  </CardContent>
                  {/* Bottom accent bar */}
                  <div
                    className={`absolute bottom-0 left-0 h-1 w-full ${stat.iconBg}`}
                    style={{ opacity: 0.6 }}
                  />
                </Card>
              )
            })}
      </div>

      {/* Chart + Recent Submissions */}
      <div className="grid gap-6 lg:grid-cols-5">
        {/* Voter registrations chart */}
        <Card className="lg:col-span-2">
          <CardHeader className="flex flex-row items-center gap-2">
            <TrendingUp className="h-4 w-4 text-anc-green" />
            <CardTitle>Registrations (Last 7 Days)</CardTitle>
          </CardHeader>
          <CardContent>
            {loading ? (
              <ChartSkeleton />
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={chartData}>
                  <defs>
                    <linearGradient
                      id="colorVoters"
                      x1="0"
                      y1="0"
                      x2="0"
                      y2="1"
                    >
                      <stop
                        offset="5%"
                        stopColor="#007A4D"
                        stopOpacity={0.3}
                      />
                      <stop
                        offset="95%"
                        stopColor="#007A4D"
                        stopOpacity={0}
                      />
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    allowDecimals={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      boxShadow: '0 2px 8px rgba(0,0,0,0.08)',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="count"
                    stroke="#007A4D"
                    strokeWidth={2}
                    fill="url(#colorVoters)"
                    name="Voters"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Recent submissions table */}
        <Card className="lg:col-span-3">
          <CardHeader className="flex flex-row items-center justify-between">
            <div className="flex items-center gap-2">
              <Users className="h-4 w-4 text-anc-green" />
              <CardTitle>Recent Submissions</CardTitle>
            </div>
            <Badge variant="secondary" className="text-xs">
              Live
            </Badge>
          </CardHeader>
          <CardContent>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>First Name</TableHead>
                  <TableHead>Last Name</TableHead>
                  <TableHead className="hidden sm:table-cell">Phone</TableHead>
                  <TableHead className="hidden md:table-cell">Ward</TableHead>
                  <TableHead>Date</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {loading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRowSkeleton key={i} />
                  ))
                ) : recentVoters.length === 0 ? (
                  <TableRow>
                    <TableCell
                      colSpan={5}
                      className="py-8 text-center text-muted-foreground"
                    >
                      No voter submissions yet
                    </TableCell>
                  </TableRow>
                ) : (
                  recentVoters.map((voter) => (
                    <TableRow
                      key={voter.id}
                      className={
                        newIds.has(voter.id)
                          ? 'animate-in fade-in slide-in-from-top-2 bg-anc-green/5 duration-500'
                          : ''
                      }
                    >
                      <TableCell className="font-medium">
                        {voter.first_name}
                      </TableCell>
                      <TableCell>{voter.last_name}</TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {voter.phone ?? '-'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {voter.wards?.name ?? '-'}
                      </TableCell>
                      <TableCell className="text-muted-foreground">
                        {format(new Date(voter.created_at), 'dd MMM, HH:mm')}
                      </TableCell>
                    </TableRow>
                  ))
                )}
              </TableBody>
            </Table>
          </CardContent>
        </Card>
      </div>
    </div>
  )
}
