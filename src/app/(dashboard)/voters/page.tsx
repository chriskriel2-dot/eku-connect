'use client'

import { useCallback, useEffect, useState } from 'react'
import { createClient } from '@/lib/supabase/client'
import type { Voter, Ward, Zone, VotingDistrict } from '@/types/database'

import { Card } from '@/components/ui/card'
import { Input } from '@/components/ui/input'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { VoterDetailDialog } from '@/components/voters/voter-detail-dialog'
import { Search, Download, ChevronLeft, ChevronRight, Filter } from 'lucide-react'

const PAGE_SIZE = 25

type VoterWithRelations = Voter & {
  ward_name?: string
  vd_code?: string
}

export default function VotersPage() {
  const supabase = createClient()

  // Filter state
  const [search, setSearch] = useState('')
  const [wardFilter, setWardFilter] = useState<string | undefined>(undefined)
  const [zoneFilter, setZoneFilter] = useState<string | undefined>(undefined)
  const [vdFilter, setVdFilter] = useState<string | undefined>(undefined)

  // Data state
  const [voters, setVoters] = useState<VoterWithRelations[]>([])
  const [wards, setWards] = useState<Ward[]>([])
  const [zones, setZones] = useState<Zone[]>([])
  const [votingDistricts, setVotingDistricts] = useState<VotingDistrict[]>([])
  const [totalCount, setTotalCount] = useState(0)
  const [page, setPage] = useState(0)

  // UI state
  const [loading, setLoading] = useState(true)
  const [exporting, setExporting] = useState(false)
  const [selectedVoter, setSelectedVoter] = useState<VoterWithRelations | null>(null)
  const [dialogOpen, setDialogOpen] = useState(false)

  // Load filter options on mount
  useEffect(() => {
    async function loadFilterOptions() {
      const [wardsRes, zonesRes, vdsRes] = await Promise.all([
        supabase.from('wards').select('*').order('name'),
        supabase.from('zones').select('*').order('name'),
        supabase.from('voting_districts').select('*').order('vd_code'),
      ])
      setWards(wardsRes.data || [])
      setZones(zonesRes.data || [])
      setVotingDistricts(vdsRes.data || [])
    }
    loadFilterOptions()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  // Fetch voters
  const fetchVoters = useCallback(async () => {
    setLoading(true)

    const from = page * PAGE_SIZE
    const to = from + PAGE_SIZE - 1

    let query = supabase
      .from('voters')
      .select('*, wards(name), voting_districts(vd_code)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(from, to)

    // Search across name, phone, email
    if (search.trim()) {
      const term = `%${search.trim()}%`
      query = query.or(
        `first_name.ilike.${term},last_name.ilike.${term},phone.ilike.${term},email.ilike.${term}`
      )
    }

    if (wardFilter) {
      query = query.eq('ward_id', wardFilter)
    }

    if (zoneFilter) {
      // Filter wards by zone, then filter voters by those wards
      const zoneWards = wards.filter((w) => w.zone_id === zoneFilter)
      const wardIds = zoneWards.map((w) => w.id)
      if (wardIds.length > 0) {
        query = query.in('ward_id', wardIds)
      } else {
        // No wards in zone, return empty
        setVoters([])
        setTotalCount(0)
        setLoading(false)
        return
      }
    }

    if (vdFilter) {
      query = query.eq('voting_district_id', vdFilter)
    }

    const { data, count, error } = await query

    if (error) {
      console.error('Error fetching voters:', error)
      setVoters([])
      setTotalCount(0)
    } else {
      const mapped: VoterWithRelations[] = (data || []).map((v: Voter & { wards?: { name: string } | null; voting_districts?: { vd_code: string } | null }) => ({
        ...v,
        ward_name: v.wards?.name || undefined,
        vd_code: v.voting_districts?.vd_code || undefined,
        wards: undefined,
        voting_districts: undefined,
      }))
      setVoters(mapped)
      setTotalCount(count || 0)
    }

    setLoading(false)
  }, [supabase, search, wardFilter, zoneFilter, vdFilter, page, wards])

  // Refetch when filters or page change
  useEffect(() => {
    fetchVoters()
  }, [fetchVoters])

  // Reset to first page when filters change
  useEffect(() => {
    setPage(0)
  }, [search, wardFilter, zoneFilter, vdFilter])

  // Filtered voting districts based on ward selection
  const filteredVDs = wardFilter
    ? votingDistricts.filter((vd) => vd.ward_id === wardFilter)
    : votingDistricts

  // Filtered wards based on zone selection
  const filteredWards = zoneFilter
    ? wards.filter((w) => w.zone_id === zoneFilter)
    : wards

  // Pagination
  const totalPages = Math.ceil(totalCount / PAGE_SIZE)
  const canGoBack = page > 0
  const canGoForward = page < totalPages - 1

  // Export CSV
  async function handleExportCSV() {
    setExporting(true)

    try {
      // Fetch all matching records (no pagination)
      let query = supabase
        .from('voters')
        .select('*, wards(name), voting_districts(vd_code)')
        .order('created_at', { ascending: false })

      if (search.trim()) {
        const term = `%${search.trim()}%`
        query = query.or(
          `first_name.ilike.${term},last_name.ilike.${term},phone.ilike.${term},email.ilike.${term}`
        )
      }

      if (wardFilter) {
        query = query.eq('ward_id', wardFilter)
      }

      if (zoneFilter) {
        const zoneWards = wards.filter((w) => w.zone_id === zoneFilter)
        const wardIds = zoneWards.map((w) => w.id)
        if (wardIds.length > 0) {
          query = query.in('ward_id', wardIds)
        }
      }

      if (vdFilter) {
        query = query.eq('voting_district_id', vdFilter)
      }

      const { data } = await query

      if (!data || data.length === 0) {
        setExporting(false)
        return
      }

      const headers = [
        'First Name',
        'Last Name',
        'Phone',
        'Email',
        'Date of Birth',
        'Home Address',
        'Township',
        'Ward',
        'Voting District',
        'Registered Voter',
        'Branch Member',
        'Created At',
      ]

      const rows = data.map((v: Voter & { wards?: { name: string } | null; voting_districts?: { vd_code: string } | null }) => [
        v.first_name,
        v.last_name,
        v.phone || '',
        v.email || '',
        v.date_of_birth || '',
        v.home_address || '',
        v.township || '',
        v.wards?.name || '',
        v.voting_districts?.vd_code || '',
        v.is_registered_voter ? 'Yes' : 'No',
        v.branch_member ? 'Yes' : 'No',
        new Date(v.created_at).toLocaleDateString('en-ZA'),
      ])

      const csvContent = [
        headers.join(','),
        ...rows.map((row: string[]) =>
          row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(',')
        ),
      ].join('\n')

      const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' })
      const url = URL.createObjectURL(blob)
      const link = document.createElement('a')
      link.href = url
      link.download = `voters-export-${new Date().toISOString().slice(0, 10)}.csv`
      document.body.appendChild(link)
      link.click()
      document.body.removeChild(link)
      URL.revokeObjectURL(url)
    } catch (err) {
      console.error('Export failed:', err)
    }

    setExporting(false)
  }

  function handleRowClick(voter: VoterWithRelations) {
    setSelectedVoter(voter)
    setDialogOpen(true)
  }

  function clearFilters() {
    setSearch('')
    setWardFilter(undefined)
    setZoneFilter(undefined)
    setVdFilter(undefined)
  }

  const hasFilters = search || wardFilter || zoneFilter || vdFilter

  return (
    <div className="space-y-6">
      {/* Page Header */}
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Voters</h1>
          <p className="text-muted-foreground text-sm">
            Manage and search voter records across all wards.
          </p>
        </div>
        <Button
          variant="outline"
          onClick={handleExportCSV}
          disabled={exporting || totalCount === 0}
        >
          <Download className="mr-2 h-4 w-4" />
          {exporting ? 'Exporting...' : 'Export CSV'}
        </Button>
      </div>

      {/* Search & Filters */}
      <Card className="p-4">
        <div className="flex flex-col gap-4">
          {/* Search Bar */}
          <div className="relative">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              placeholder="Search by name, phone, or email..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="pl-9"
            />
          </div>

          {/* Filter Row */}
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
            <div className="flex items-center gap-2 text-sm text-muted-foreground">
              <Filter className="h-4 w-4" />
              <span>Filters:</span>
            </div>

            <div className="grid grid-cols-1 gap-3 sm:grid-cols-3 flex-1">
              {/* Zone Filter */}
              <Select
                value={zoneFilter}
                onValueChange={(val) => {
                  setZoneFilter(val)
                  setWardFilter(undefined)
                  setVdFilter(undefined)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Zones" />
                </SelectTrigger>
                <SelectContent>
                  {zones.map((zone) => (
                    <SelectItem key={zone.id} value={zone.id}>
                      {zone.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Ward Filter */}
              <Select
                value={wardFilter}
                onValueChange={(val) => {
                  setWardFilter(val)
                  setVdFilter(undefined)
                }}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Wards" />
                </SelectTrigger>
                <SelectContent>
                  {filteredWards.map((ward) => (
                    <SelectItem key={ward.id} value={ward.id}>
                      {ward.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>

              {/* Voting District Filter */}
              <Select
                value={vdFilter}
                onValueChange={(val) => setVdFilter(val)}
              >
                <SelectTrigger className="w-full">
                  <SelectValue placeholder="All Voting Districts" />
                </SelectTrigger>
                <SelectContent>
                  {filteredVDs.map((vd) => (
                    <SelectItem key={vd.id} value={vd.id}>
                      {vd.vd_code} - {vd.name}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {hasFilters && (
              <Button variant="ghost" size="sm" onClick={clearFilters}>
                Clear
              </Button>
            )}
          </div>
        </div>
      </Card>

      {/* Results */}
      <Card>
        {loading ? (
          <div className="flex flex-col items-center justify-center py-16">
            <div className="h-8 w-8 animate-spin rounded-full border-4 border-[#007A4D] border-t-transparent" />
            <p className="mt-3 text-sm text-muted-foreground">Loading voters...</p>
          </div>
        ) : voters.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-16 text-center">
            <Search className="h-12 w-12 text-muted-foreground/40" />
            <h3 className="mt-4 text-lg font-semibold">No voters found</h3>
            <p className="mt-1 text-sm text-muted-foreground max-w-sm">
              {hasFilters
                ? 'Try adjusting your search or filters to find what you are looking for.'
                : 'No voter records have been added yet.'}
            </p>
            {hasFilters && (
              <Button variant="outline" size="sm" className="mt-4" onClick={clearFilters}>
                Clear filters
              </Button>
            )}
          </div>
        ) : (
          <>
            {/* Table */}
            <div className="overflow-x-auto">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Name</TableHead>
                    <TableHead className="hidden sm:table-cell">Phone</TableHead>
                    <TableHead className="hidden md:table-cell">Ward</TableHead>
                    <TableHead className="hidden md:table-cell">VD</TableHead>
                    <TableHead className="hidden lg:table-cell">Registered</TableHead>
                    <TableHead className="hidden lg:table-cell">Member</TableHead>
                    <TableHead className="hidden xl:table-cell">Created</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {voters.map((voter) => (
                    <TableRow
                      key={voter.id}
                      className="cursor-pointer hover:bg-muted/50"
                      onClick={() => handleRowClick(voter)}
                    >
                      <TableCell className="font-medium">
                        {voter.first_name} {voter.last_name}
                      </TableCell>
                      <TableCell className="hidden sm:table-cell">
                        {voter.phone || '-'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {voter.ward_name || '-'}
                      </TableCell>
                      <TableCell className="hidden md:table-cell">
                        {voter.vd_code || '-'}
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <Badge
                          variant={voter.is_registered_voter ? 'default' : 'secondary'}
                          className={voter.is_registered_voter ? 'bg-[#007A4D] text-white' : ''}
                        >
                          {voter.is_registered_voter ? 'Yes' : 'No'}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden lg:table-cell">
                        <Badge
                          variant={voter.branch_member ? 'default' : 'secondary'}
                          className={voter.branch_member ? 'bg-[#FFB81C] text-black' : ''}
                        >
                          {voter.branch_member ? 'Yes' : 'No'}
                        </Badge>
                      </TableCell>
                      <TableCell className="hidden xl:table-cell text-muted-foreground">
                        {new Date(voter.created_at).toLocaleDateString('en-ZA')}
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </div>

            {/* Pagination */}
            <div className="flex items-center justify-between border-t px-4 py-3">
              <p className="text-sm text-muted-foreground">
                Showing{' '}
                <span className="font-medium">{page * PAGE_SIZE + 1}</span>
                {' '}-{' '}
                <span className="font-medium">
                  {Math.min((page + 1) * PAGE_SIZE, totalCount)}
                </span>
                {' '}of{' '}
                <span className="font-medium">{totalCount}</span> voters
              </p>
              <div className="flex items-center gap-2">
                <Button
                  variant="outline"
                  size="icon"
                  disabled={!canGoBack}
                  onClick={() => setPage((p) => p - 1)}
                >
                  <ChevronLeft className="h-4 w-4" />
                </Button>
                <span className="text-sm text-muted-foreground min-w-[80px] text-center">
                  Page {page + 1} of {totalPages}
                </span>
                <Button
                  variant="outline"
                  size="icon"
                  disabled={!canGoForward}
                  onClick={() => setPage((p) => p + 1)}
                >
                  <ChevronRight className="h-4 w-4" />
                </Button>
              </div>
            </div>
          </>
        )}
      </Card>

      {/* Voter Detail Dialog */}
      <VoterDetailDialog
        voter={selectedVoter}
        open={dialogOpen}
        onOpenChange={setDialogOpen}
      />
    </div>
  )
}
