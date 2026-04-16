'use client';

import { useEffect, useState, useMemo } from 'react';
import { format, subDays, parseISO, startOfDay } from 'date-fns';
import { toast } from 'sonner';
import { Loader2 } from 'lucide-react';
import {
  AreaChart,
  Area,
  BarChart,
  Bar,
  PieChart,
  Pie,
  Cell,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Legend,
} from 'recharts';

import { createClient } from '@/lib/supabase/client';
import type {
  Voter,
  CommunityIssue,
  Volunteer,
  Ward,
  IssueCategory,
  VolunteerAvailability,
} from '@/types/database';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Button } from '@/components/ui/button';

const issueLabels: Record<IssueCategory, string> = {
  adolescent_pregnancy: 'Adolescent Pregnancy',
  clean_water: 'Clean Water',
  child_abuse: 'Child Abuse',
  crime: 'Crime',
  domestic_violence: 'Domestic Violence',
  drug_use: 'Drug Use',
  electricity: 'Electricity',
  housing: 'Housing',
  unemployment: 'Unemployment',
  roads: 'Roads',
  other: 'Other',
};

const availabilityLabels: Record<VolunteerAvailability, string> = {
  registration_weekend: 'Reg. Weekend',
  election_campaigning: 'Campaigning',
  election_day: 'Election Day',
  all: 'All',
};

const PIE_COLORS = ['#007A4D', '#FFB81C', '#333333', '#4AAED9'];
const BAR_COLOR = '#007A4D';
const AREA_COLOR = '#007A4D';

type DateRange = '7' | '30' | '90' | 'all';

export default function AnalyticsPage() {
  const [voters, setVoters] = useState<Voter[]>([]);
  const [issues, setIssues] = useState<CommunityIssue[]>([]);
  const [volunteers, setVolunteers] = useState<Volunteer[]>([]);
  const [wards, setWards] = useState<Ward[]>([]);
  const [loading, setLoading] = useState(true);
  const [dateRange, setDateRange] = useState<DateRange>('30');

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient();

        const [votersRes, issuesRes, volunteersRes, wardsRes] =
          await Promise.all([
            supabase
              .from('voters')
              .select('id, created_at, ward_id')
              .order('created_at', { ascending: true }),
            supabase
              .from('community_issues')
              .select('id, issue_category, created_at'),
            supabase
              .from('volunteers')
              .select('id, availability, created_at'),
            supabase.from('wards').select('id, ward_number, name'),
          ]);

        if (votersRes.error) {
          console.error('Error fetching voters:', votersRes.error);
          toast.error('Failed to load voter data');
        } else {
          setVoters((votersRes.data as Voter[]) ?? []);
        }

        if (!issuesRes.error)
          setIssues((issuesRes.data as CommunityIssue[]) ?? []);
        if (!volunteersRes.error)
          setVolunteers((volunteersRes.data as Volunteer[]) ?? []);
        if (!wardsRes.error) setWards((wardsRes.data as Ward[]) ?? []);
      } catch {
        toast.error('Failed to load analytics data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  const cutoffDate = useMemo(() => {
    if (dateRange === 'all') return null;
    return startOfDay(subDays(new Date(), parseInt(dateRange)));
  }, [dateRange]);

  // Filter data by date range
  const filteredVoters = useMemo(() => {
    if (!cutoffDate) return voters;
    return voters.filter(
      (v) => new Date(v.created_at) >= cutoffDate
    );
  }, [voters, cutoffDate]);

  const filteredIssues = useMemo(() => {
    if (!cutoffDate) return issues;
    return issues.filter(
      (i) => new Date(i.created_at) >= cutoffDate
    );
  }, [issues, cutoffDate]);

  const filteredVolunteers = useMemo(() => {
    if (!cutoffDate) return volunteers;
    return volunteers.filter(
      (v) => new Date(v.created_at) >= cutoffDate
    );
  }, [volunteers, cutoffDate]);

  // Chart 1: Voter registrations over time
  const registrationData = useMemo(() => {
    const dayMap: Record<string, number> = {};

    for (const voter of filteredVoters) {
      const day = format(new Date(voter.created_at), 'yyyy-MM-dd');
      dayMap[day] = (dayMap[day] ?? 0) + 1;
    }

    const sortedDays = Object.keys(dayMap).sort();
    let cumulative = 0;
    return sortedDays.map((day) => {
      cumulative += dayMap[day];
      return {
        date: format(parseISO(day), 'dd MMM'),
        registrations: dayMap[day],
        total: cumulative,
      };
    });
  }, [filteredVoters]);

  // Chart 2: Issues breakdown
  const issueData = useMemo(() => {
    const countMap: Record<string, number> = {};
    for (const issue of filteredIssues) {
      const cat = issue.issue_category;
      countMap[cat] = (countMap[cat] ?? 0) + 1;
    }

    return Object.entries(countMap)
      .map(([category, count]) => ({
        category: issueLabels[category as IssueCategory] ?? category,
        count,
      }))
      .sort((a, b) => b.count - a.count);
  }, [filteredIssues]);

  // Chart 3: Volunteers by availability
  const volunteerData = useMemo(() => {
    const countMap: Record<string, number> = {};
    for (const vol of filteredVolunteers) {
      const avail = vol.availability;
      countMap[avail] = (countMap[avail] ?? 0) + 1;
    }

    return Object.entries(countMap).map(([availability, count]) => ({
      name:
        availabilityLabels[availability as VolunteerAvailability] ??
        availability,
      value: count,
    }));
  }, [filteredVolunteers]);

  // Chart 4: Top wards by voter count
  const wardData = useMemo(() => {
    const countMap: Record<string, number> = {};
    for (const voter of filteredVoters) {
      if (voter.ward_id) {
        countMap[voter.ward_id] = (countMap[voter.ward_id] ?? 0) + 1;
      }
    }

    return Object.entries(countMap)
      .map(([wardId, count]) => {
        const ward = wards.find((w) => w.id === wardId);
        return {
          ward: ward ? `Ward ${ward.ward_number}` : 'Unknown',
          count,
        };
      })
      .sort((a, b) => b.count - a.count)
      .slice(0, 10);
  }, [filteredVoters, wards]);

  if (loading) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Analytics</h1>
          <p className="text-sm text-muted-foreground">
            Insights into voter registration, community issues, and volunteer
            activity
          </p>
        </div>
        <div className="flex gap-1.5">
          {(
            [
              { value: '7', label: '7 days' },
              { value: '30', label: '30 days' },
              { value: '90', label: '90 days' },
              { value: 'all', label: 'All time' },
            ] as const
          ).map((option) => (
            <Button
              key={option.value}
              variant={dateRange === option.value ? 'default' : 'outline'}
              size="sm"
              onClick={() => setDateRange(option.value)}
              className={
                dateRange === option.value
                  ? 'bg-[#007A4D] text-white hover:bg-[#005c3a]'
                  : ''
              }
            >
              {option.label}
            </Button>
          ))}
        </div>
      </div>

      {/* Summary Cards */}
      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Voters Registered
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#007A4D]">
              {filteredVoters.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Issues Reported
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold text-[#FFB81C]">
              {filteredIssues.length}
            </p>
          </CardContent>
        </Card>
        <Card>
          <CardHeader className="pb-2">
            <CardTitle className="text-sm font-medium text-muted-foreground">
              Volunteers
            </CardTitle>
          </CardHeader>
          <CardContent>
            <p className="text-3xl font-bold">{filteredVolunteers.length}</p>
          </CardContent>
        </Card>
      </div>

      {/* Charts */}
      <div className="grid gap-6 lg:grid-cols-2">
        {/* Voter Registrations Over Time */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Voter Registrations Over Time
            </CardTitle>
          </CardHeader>
          <CardContent>
            {registrationData.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                No registration data for this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <AreaChart data={registrationData}>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" />
                  <XAxis
                    dataKey="date"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                  />
                  <YAxis
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      fontSize: '12px',
                    }}
                  />
                  <Area
                    type="monotone"
                    dataKey="total"
                    stroke={AREA_COLOR}
                    fill={AREA_COLOR}
                    fillOpacity={0.15}
                    strokeWidth={2}
                    name="Total Registrations"
                  />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Community Issues Breakdown */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Community Issues Breakdown
            </CardTitle>
          </CardHeader>
          <CardContent>
            {issueData.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                No issue data for this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <BarChart
                  data={issueData}
                  layout="vertical"
                  margin={{ left: 20 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e5e7eb"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="category"
                    tick={{ fontSize: 11 }}
                    tickLine={false}
                    axisLine={false}
                    width={130}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill={BAR_COLOR}
                    radius={[0, 4, 4, 0]}
                    name="Count"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Volunteers by Availability */}
        <Card>
          <CardHeader>
            <CardTitle className="text-base">
              Volunteers by Availability
            </CardTitle>
          </CardHeader>
          <CardContent>
            {volunteerData.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                No volunteer data for this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={350}>
                <PieChart>
                  <Pie
                    data={volunteerData}
                    dataKey="value"
                    nameKey="name"
                    cx="50%"
                    cy="50%"
                    outerRadius={120}
                    innerRadius={60}
                    paddingAngle={2}
                    label={(props) =>
                      `${props.name ?? ''} ${(((props.percent as number) ?? 0) * 100).toFixed(0)}%`
                    }
                    labelLine={false}
                  >
                    {volunteerData.map((_, index) => (
                      <Cell
                        key={`cell-${index}`}
                        fill={PIE_COLORS[index % PIE_COLORS.length]}
                      />
                    ))}
                  </Pie>
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      fontSize: '12px',
                    }}
                  />
                  <Legend
                    verticalAlign="bottom"
                    height={36}
                    formatter={(value) => (
                      <span className="text-xs">{value}</span>
                    )}
                  />
                </PieChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>

        {/* Top Wards by Voter Count */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base">
              Top Wards by Voter Count
            </CardTitle>
          </CardHeader>
          <CardContent>
            {wardData.length === 0 ? (
              <div className="flex items-center justify-center py-12 text-sm text-muted-foreground">
                No ward data for this period
              </div>
            ) : (
              <ResponsiveContainer width="100%" height={300}>
                <BarChart
                  data={wardData}
                  layout="vertical"
                  margin={{ left: 10 }}
                >
                  <CartesianGrid
                    strokeDasharray="3 3"
                    stroke="#e5e7eb"
                    horizontal={false}
                  />
                  <XAxis
                    type="number"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                  />
                  <YAxis
                    type="category"
                    dataKey="ward"
                    tick={{ fontSize: 12 }}
                    tickLine={false}
                    axisLine={false}
                    width={80}
                  />
                  <Tooltip
                    contentStyle={{
                      borderRadius: '8px',
                      border: '1px solid #e5e7eb',
                      fontSize: '12px',
                    }}
                  />
                  <Bar
                    dataKey="count"
                    fill="#FFB81C"
                    radius={[0, 4, 4, 0]}
                    name="Voters"
                  />
                </BarChart>
              </ResponsiveContainer>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}
