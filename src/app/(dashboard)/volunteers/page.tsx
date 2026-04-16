'use client';

import { useEffect, useState, useMemo } from 'react';
import { format } from 'date-fns';
import { toast } from 'sonner';
import { Loader2, Search, Users } from 'lucide-react';

import { createClient } from '@/lib/supabase/client';
import type { Volunteer, Voter, VolunteerAvailability } from '@/types/database';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Input } from '@/components/ui/input';

interface VolunteerWithVoter extends Volunteer {
  voter: Pick<Voter, 'first_name' | 'last_name' | 'phone'> | null;
}

const availabilityLabels: Record<VolunteerAvailability, string> = {
  registration_weekend: 'Registration Weekend',
  election_campaigning: 'Election Campaigning',
  election_day: 'Election Day',
  all: 'All',
};

const availabilityColors: Record<VolunteerAvailability, string> = {
  registration_weekend: 'bg-blue-100 text-blue-800',
  election_campaigning: 'bg-purple-100 text-purple-800',
  election_day: 'bg-amber-100 text-amber-800',
  all: 'bg-[#007A4D]/10 text-[#007A4D]',
};

const availabilityFilterOptions: { value: string; label: string }[] = [
  { value: '', label: 'All Availability' },
  { value: 'registration_weekend', label: 'Registration Weekend' },
  { value: 'election_campaigning', label: 'Election Campaigning' },
  { value: 'election_day', label: 'Election Day' },
  { value: 'all', label: 'All of the Above' },
];

export default function VolunteersPage() {
  const [volunteers, setVolunteers] = useState<VolunteerWithVoter[]>([]);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState('');
  const [availabilityFilter, setAvailabilityFilter] = useState('');

  useEffect(() => {
    async function fetchVolunteers() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('volunteers')
          .select('*, voter:voters(first_name, last_name, phone)')
          .order('created_at', { ascending: false });

        if (error) {
          console.error('Error fetching volunteers:', error);
          toast.error('Failed to load volunteers');
          return;
        }

        setVolunteers((data as unknown as VolunteerWithVoter[]) ?? []);
      } catch {
        toast.error('Failed to load volunteers');
      } finally {
        setLoading(false);
      }
    }

    fetchVolunteers();
  }, []);

  const filteredVolunteers = useMemo(() => {
    return volunteers.filter((v) => {
      // Filter by availability
      if (availabilityFilter && v.availability !== availabilityFilter) {
        return false;
      }

      // Filter by search query (name)
      if (searchQuery) {
        const name = v.voter
          ? `${v.voter.first_name} ${v.voter.last_name}`.toLowerCase()
          : '';
        if (!name.includes(searchQuery.toLowerCase())) {
          return false;
        }
      }

      return true;
    });
  }, [volunteers, searchQuery, availabilityFilter]);

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Volunteers</h1>
        <p className="text-sm text-muted-foreground">
          Manage and view all registered volunteers
        </p>
      </div>

      {/* Filters */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center">
        <div className="relative flex-1">
          <Search className="absolute left-2.5 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            placeholder="Search by name..."
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            className="pl-9"
          />
        </div>
        <select
          value={availabilityFilter}
          onChange={(e) => setAvailabilityFilter(e.target.value)}
          className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 sm:w-[220px] dark:bg-input/30"
        >
          {availabilityFilterOptions.map((opt) => (
            <option key={opt.value} value={opt.value}>
              {opt.label}
            </option>
          ))}
        </select>
      </div>

      {/* Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
        </div>
      ) : filteredVolunteers.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <Users className="mb-3 h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium text-muted-foreground">
            No volunteers found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {searchQuery || availabilityFilter
              ? 'Try adjusting your search or filter criteria'
              : 'Volunteers will appear here once they register through the canvass form'}
          </p>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Phone</TableHead>
                <TableHead>Availability</TableHead>
                <TableHead>Skills</TableHead>
                <TableHead>Registered At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {filteredVolunteers.map((volunteer) => (
                <TableRow key={volunteer.id}>
                  <TableCell className="font-medium">
                    {volunteer.voter
                      ? `${volunteer.voter.first_name} ${volunteer.voter.last_name}`
                      : 'Unknown'}
                  </TableCell>
                  <TableCell>
                    {volunteer.voter?.phone ?? '-'}
                  </TableCell>
                  <TableCell>
                    <span
                      className={`inline-flex h-5 items-center rounded-full px-2 text-xs font-medium ${
                        availabilityColors[volunteer.availability] ??
                        'bg-gray-100 text-gray-800'
                      }`}
                    >
                      {availabilityLabels[volunteer.availability] ??
                        volunteer.availability}
                    </span>
                  </TableCell>
                  <TableCell className="max-w-[200px] truncate">
                    {volunteer.skills ?? '-'}
                  </TableCell>
                  <TableCell>
                    {format(new Date(volunteer.created_at), 'dd MMM yyyy')}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        </div>
      )}

      {/* Count */}
      {!loading && filteredVolunteers.length > 0 && (
        <p className="text-xs text-muted-foreground">
          Showing {filteredVolunteers.length} of {volunteers.length} volunteer
          {volunteers.length !== 1 ? 's' : ''}
        </p>
      )}
    </div>
  );
}
