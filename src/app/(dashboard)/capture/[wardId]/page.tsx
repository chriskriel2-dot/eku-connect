'use client';

import { useEffect, useState, useCallback } from 'react';
import { useParams } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  Loader2,
  Send,
  SkipForward,
  Users,
  Shield,
} from 'lucide-react';

import {
  canvassFormSchema,
  issueCategoryOptions,
  volunteerAvailabilityOptions,
} from '@/lib/validations';
import { z } from 'zod';

type CanvassFormInput = z.input<typeof canvassFormSchema>;
import { createClient } from '@/lib/supabase/client';
import type { VotingDistrict, Profile } from '@/types/database';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';
import { Checkbox } from '@/components/ui/checkbox';
import { Badge } from '@/components/ui/badge';

const defaultValues: CanvassFormInput = {
  first_name: '',
  last_name: '',
  phone: '+27',
  date_of_birth: '',
  email: '',
  home_address: '',
  township: '',
  voting_district_id: '',
  is_registered_voter: false,
  branch_member: false,
  community_issues: [],
  volunteer_availability: '',
  consent_given: false,
};

export default function CanvasserCapturePage() {
  const params = useParams<{ wardId: string }>();
  const wardId = params.wardId;

  const [isLoading, setIsLoading] = useState(false);
  const [votingDistricts, setVotingDistricts] = useState<VotingDistrict[]>([]);
  const [loadingDistricts, setLoadingDistricts] = useState(true);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [todayCount, setTodayCount] = useState(0);
  const [justSubmitted, setJustSubmitted] = useState(false);

  const {
    register,
    handleSubmit,
    control,
    reset,
    formState: { errors },
  } = useForm<CanvassFormInput>({
    resolver: zodResolver(canvassFormSchema),
    defaultValues,
  });

  // Load profile and today's count
  useEffect(() => {
    async function loadProfile() {
      try {
        const supabase = createClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setLoadingProfile(false);
          return;
        }

        const { data } = await supabase
          .from('profiles')
          .select('*')
          .eq('id', user.id)
          .single();

        if (data) {
          setProfile(data as Profile);
        }

        // Count today's captures by this user
        const todayStart = new Date();
        todayStart.setHours(0, 0, 0, 0);

        const { count } = await supabase
          .from('voters')
          .select('*', { count: 'exact', head: true })
          .eq('created_by', user.id)
          .gte('created_at', todayStart.toISOString());

        setTodayCount(count ?? 0);
      } catch (error) {
        console.error('Failed to load profile:', error);
      } finally {
        setLoadingProfile(false);
      }
    }

    loadProfile();
  }, []);

  // Load voting districts
  useEffect(() => {
    async function fetchVotingDistricts() {
      try {
        const supabase = createClient();
        const { data, error } = await supabase
          .from('voting_districts')
          .select('*')
          .eq('ward_id', wardId)
          .order('name');

        if (error) {
          console.error('Error fetching voting districts:', error);
          toast.error('Failed to load voting districts');
          return;
        }

        setVotingDistricts(data ?? []);
      } catch {
        toast.error('Failed to load voting districts');
      } finally {
        setLoadingDistricts(false);
      }
    }

    if (wardId) {
      fetchVotingDistricts();
    }
  }, [wardId]);

  const handleNextVoter = useCallback(() => {
    reset(defaultValues);
    setJustSubmitted(false);
    // Focus the first name field
    setTimeout(() => {
      const el = document.getElementById('first_name');
      if (el) el.focus();
    }, 100);
  }, [reset]);

  async function onSubmit(data: CanvassFormInput) {
    setIsLoading(true);

    try {
      const response = await fetch('/api/voters', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          ward_id: wardId,
          created_by: profile?.id,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || 'Failed to submit form');
        return;
      }

      setTodayCount((prev) => prev + 1);
      setJustSubmitted(true);
      toast.success(
        `Voter captured! (${todayCount + 1} today)`,
        { duration: 2000 }
      );
    } catch {
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  if (loadingProfile) {
    return (
      <div className="flex items-center justify-center py-20">
        <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
      </div>
    );
  }

  return (
    <div className="mx-auto max-w-2xl space-y-4">
      {/* Canvasser header bar */}
      <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <Badge
            variant="outline"
            className="border-[#007A4D] bg-[#007A4D]/10 text-[#007A4D]"
          >
            <Shield className="mr-1 h-3 w-3" />
            Canvasser Mode
          </Badge>
          {profile && (
            <span className="text-sm text-muted-foreground">
              {profile.full_name}
            </span>
          )}
        </div>
        <div className="flex items-center gap-2 rounded-lg border bg-[#FFB81C]/10 border-[#FFB81C]/30 px-3 py-2">
          <Users className="h-4 w-4 text-[#FFB81C]" />
          <span className="text-sm font-semibold text-gray-900">
            {todayCount}
          </span>
          <span className="text-sm text-muted-foreground">
            captured today
          </span>
        </div>
      </div>

      {/* Success + Next voter bar */}
      {justSubmitted && (
        <div className="flex items-center gap-3 rounded-lg border border-[#007A4D]/30 bg-[#007A4D]/5 p-4">
          <div className="flex-1">
            <p className="text-sm font-medium text-[#007A4D]">
              Voter captured successfully!
            </p>
            <p className="text-xs text-muted-foreground">
              Ready for the next door?
            </p>
          </div>
          <Button
            onClick={handleNextVoter}
            className="bg-[#007A4D] text-white hover:bg-[#005c3a]"
          >
            <SkipForward className="mr-2 h-4 w-4" />
            Next Voter
          </Button>
        </div>
      )}

      <Card className="overflow-hidden">
        {/* Header */}
        <div className="bg-[#007A4D] px-6 py-4 text-white">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight">
                Voter Capture Form
              </h1>
              <p className="mt-0.5 text-sm text-white/80">
                Door-to-door canvassing
              </p>
            </div>
          </div>
        </div>
        <div className="h-1 bg-[#FFB81C]" />

        <CardHeader className="pb-3">
          <CardTitle className="text-lg">Personal Information</CardTitle>
        </CardHeader>

        <CardContent>
          <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
            {/* Name Fields */}
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="space-y-2">
                <Label htmlFor="first_name">
                  First Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="first_name"
                  placeholder="First name"
                  disabled={isLoading}
                  aria-invalid={!!errors.first_name}
                  {...register('first_name')}
                />
                {errors.first_name && (
                  <p className="text-xs text-red-600">
                    {errors.first_name.message}
                  </p>
                )}
              </div>

              <div className="space-y-2">
                <Label htmlFor="last_name">
                  Last Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="last_name"
                  placeholder="Last name"
                  disabled={isLoading}
                  aria-invalid={!!errors.last_name}
                  {...register('last_name')}
                />
                {errors.last_name && (
                  <p className="text-xs text-red-600">
                    {errors.last_name.message}
                  </p>
                )}
              </div>
            </div>

            {/* Phone */}
            <div className="space-y-2">
              <Label htmlFor="phone">
                Phone Number <span className="text-red-500">*</span>
              </Label>
              <Input
                id="phone"
                type="tel"
                placeholder="+27612345678"
                disabled={isLoading}
                aria-invalid={!!errors.phone}
                {...register('phone')}
              />
              {errors.phone && (
                <p className="text-xs text-red-600">
                  {errors.phone.message}
                </p>
              )}
            </div>

            {/* Date of Birth */}
            <div className="space-y-2">
              <Label htmlFor="date_of_birth">Date of Birth</Label>
              <Input
                id="date_of_birth"
                type="date"
                disabled={isLoading}
                {...register('date_of_birth')}
              />
            </div>

            {/* Email */}
            <div className="space-y-2">
              <Label htmlFor="email">Email (optional)</Label>
              <Input
                id="email"
                type="email"
                placeholder="you@example.com"
                disabled={isLoading}
                aria-invalid={!!errors.email}
                {...register('email')}
              />
              {errors.email && (
                <p className="text-xs text-red-600">
                  {errors.email.message}
                </p>
              )}
            </div>

            {/* Home Address */}
            <div className="space-y-2">
              <Label htmlFor="home_address">Home Address</Label>
              <Input
                id="home_address"
                placeholder="Street address"
                disabled={isLoading}
                {...register('home_address')}
              />
            </div>

            {/* Township */}
            <div className="space-y-2">
              <Label htmlFor="township">Township</Label>
              <Input
                id="township"
                placeholder="Township / area"
                disabled={isLoading}
                {...register('township')}
              />
            </div>

            {/* Voting District */}
            <div className="space-y-2">
              <Label htmlFor="voting_district_id">Voting District</Label>
              <select
                id="voting_district_id"
                disabled={isLoading || loadingDistricts}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                {...register('voting_district_id')}
              >
                <option value="">
                  {loadingDistricts
                    ? 'Loading districts...'
                    : 'Select voting district'}
                </option>
                {votingDistricts.map((vd) => (
                  <option key={vd.id} value={vd.id}>
                    {vd.vd_code} - {vd.name}
                  </option>
                ))}
              </select>
              {errors.voting_district_id && (
                <p className="text-xs text-red-600">
                  {errors.voting_district_id.message}
                </p>
              )}
            </div>

            {/* Registered Voter + Branch Member */}
            <div className="space-y-3">
              <Controller
                control={control}
                name="is_registered_voter"
                render={({ field }) => (
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="is_registered_voter"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                    <Label
                      htmlFor="is_registered_voter"
                      className="cursor-pointer font-normal"
                    >
                      Are you a registered voter?
                    </Label>
                  </div>
                )}
              />

              <Controller
                control={control}
                name="branch_member"
                render={({ field }) => (
                  <div className="flex items-center gap-3">
                    <Checkbox
                      id="branch_member"
                      checked={field.value}
                      onCheckedChange={field.onChange}
                      disabled={isLoading}
                    />
                    <Label
                      htmlFor="branch_member"
                      className="cursor-pointer font-normal"
                    >
                      Are you a member of this branch?
                    </Label>
                  </div>
                )}
              />
            </div>

            {/* Community Issues */}
            <div className="space-y-3">
              <Label className="text-base font-semibold">
                Community Issues
              </Label>
              <p className="text-xs text-muted-foreground">
                Select all issues affecting your community
              </p>
              <Controller
                control={control}
                name="community_issues"
                render={({ field }) => (
                  <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                    {issueCategoryOptions.map((option) => {
                      const isChecked =
                        field.value?.includes(option.value) ?? false;
                      return (
                        <div
                          key={option.value}
                          className="flex items-center gap-3"
                        >
                          <Checkbox
                            id={`issue-${option.value}`}
                            checked={isChecked}
                            onCheckedChange={(checked) => {
                              const current = field.value ?? [];
                              if (checked) {
                                field.onChange([...current, option.value]);
                              } else {
                                field.onChange(
                                  current.filter(
                                    (v: string) => v !== option.value
                                  )
                                );
                              }
                            }}
                            disabled={isLoading}
                          />
                          <Label
                            htmlFor={`issue-${option.value}`}
                            className="cursor-pointer font-normal"
                          >
                            {option.label}
                          </Label>
                        </div>
                      );
                    })}
                  </div>
                )}
              />
            </div>

            {/* Volunteer Availability */}
            <div className="space-y-2">
              <Label htmlFor="volunteer_availability">
                Volunteer Availability
              </Label>
              <select
                id="volunteer_availability"
                disabled={isLoading}
                className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                {...register('volunteer_availability')}
              >
                {volunteerAvailabilityOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </div>

            {/* POPIA Consent */}
            <div className="rounded-lg border border-[#FFB81C]/50 bg-[#FFB81C]/5 p-4">
              <Controller
                control={control}
                name="consent_given"
                render={({ field }) => (
                  <div className="flex items-start gap-3">
                    <Checkbox
                      id="consent_given"
                      checked={field.value === true}
                      onCheckedChange={(checked) => {
                        field.onChange(checked === true ? true : undefined);
                      }}
                      disabled={isLoading}
                      className="mt-0.5"
                    />
                    <Label
                      htmlFor="consent_given"
                      className="cursor-pointer text-sm font-normal leading-relaxed"
                    >
                      I consent to ANC Ekurhuleni storing and using my
                      personal information for voter outreach and community
                      communication purposes. You may request deletion of
                      your data at any time by contacting your branch.{' '}
                      <span className="text-red-500">*</span>
                    </Label>
                  </div>
                )}
              />
              {errors.consent_given && (
                <p className="mt-2 text-xs text-red-600">
                  {errors.consent_given.message}
                </p>
              )}
            </div>

            {/* Submit + Next Voter buttons */}
            <div className="flex gap-3">
              <Button
                type="submit"
                disabled={isLoading}
                className="flex-1 bg-[#007A4D] text-white hover:bg-[#005c3a]"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Submit
              </Button>
              {justSubmitted && (
                <Button
                  type="button"
                  onClick={handleNextVoter}
                  variant="outline"
                  className="flex-1 border-[#007A4D] text-[#007A4D] hover:bg-[#007A4D]/5"
                >
                  <SkipForward className="mr-2 h-4 w-4" />
                  Next Voter
                </Button>
              )}
            </div>
          </form>
        </CardContent>
      </Card>

      <p className="text-center text-xs text-gray-500">
        Protected under the Protection of Personal Information Act (POPIA)
      </p>
    </div>
  );
}
