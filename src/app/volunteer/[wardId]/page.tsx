'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, Send, CheckCircle2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import {
  volunteerFormSchema,
  type VolunteerFormData,
  volunteerAvailabilityOptions,
} from '@/lib/validations';
import { createClient } from '@/lib/supabase/client';
import type { Ward } from '@/types/database';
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
import { Textarea } from '@/components/ui/textarea';
import { WhatsAppShare } from '@/components/public/whatsapp-share';

export default function VolunteerSignupPage() {
  const params = useParams<{ wardId: string }>();
  const wardId = params.wardId;

  const [ward, setWard] = useState<Ward | null>(null);
  const [isLoading, setIsLoading] = useState(false);
  const [loadingWard, setLoadingWard] = useState(true);
  const [submitted, setSubmitted] = useState(false);

  const pageUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/ward/${wardId}`
    : `/ward/${wardId}`;

  const {
    register,
    handleSubmit,
    control,
    formState: { errors },
  } = useForm<VolunteerFormData>({
    resolver: zodResolver(volunteerFormSchema),
    defaultValues: {
      first_name: '',
      last_name: '',
      phone: '+27',
      email: '',
      availability: undefined,
      skills: '',
      consent_given: false,
    },
  });

  useEffect(() => {
    async function fetchWard() {
      try {
        const supabase = createClient();
        const { data } = await supabase
          .from('wards')
          .select('*')
          .eq('id', wardId)
          .single();
        if (data) setWard(data);
      } catch {
        // Non-critical
      } finally {
        setLoadingWard(false);
      }
    }
    if (wardId) fetchWard();
  }, [wardId]);

  async function onSubmit(data: VolunteerFormData) {
    setIsLoading(true);
    try {
      const response = await fetch('/api/volunteers', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          ward_id: wardId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || 'Failed to submit');
        return;
      }

      setSubmitted(true);
    } catch {
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  if (submitted) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50 px-4">
        <div className="mx-auto max-w-md text-center">
          <div className="mx-auto mb-6 flex h-20 w-20 items-center justify-center rounded-full bg-[#007A4D]/10">
            <CheckCircle2 className="h-10 w-10 text-[#007A4D]" />
          </div>
          <h1 className="text-2xl font-bold text-gray-900">
            Thank You for Volunteering!
          </h1>
          <p className="mt-3 text-gray-600">
            Your volunteer registration has been received. We will be in touch
            with you about upcoming opportunities.
          </p>
          <div className="mt-8 space-y-3">
            <Link href={`/ward/${wardId}`}>
              <Button className="w-full bg-[#007A4D] text-white hover:bg-[#005c3a]">
                <ArrowLeft className="mr-2 h-4 w-4" />
                Back to Ward Page
              </Button>
            </Link>
            <WhatsAppShare
              wardName={ward ? `Ward ${ward.ward_number} - ${ward.name}` : 'our ward'}
              url={pageUrl}
              className="w-full"
            />
          </div>
          <p className="mt-6 text-xs text-gray-400">
            Protected under the Protection of Personal Information Act (POPIA)
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-2xl">
        <Card className="overflow-hidden">
          {/* Header */}
          <div className="bg-[#007A4D] px-6 py-6 text-white">
            <Link
              href={`/ward/${wardId}`}
              className="mb-3 inline-flex items-center text-sm text-white/70 hover:text-white"
            >
              <ArrowLeft className="mr-1 h-4 w-4" />
              Back to ward
            </Link>
            <h1 className="text-2xl font-bold tracking-tight">
              Volunteer Sign Up
            </h1>
            {!loadingWard && ward && (
              <p className="mt-1 text-sm text-white/80">
                Ward {ward.ward_number} - {ward.name}
              </p>
            )}
          </div>

          <div className="h-1 bg-[#FFB81C]" />

          <CardHeader>
            <CardTitle className="text-lg">Your Information</CardTitle>
            <p className="text-sm text-muted-foreground">
              Sign up to volunteer for community activities and election events.
              No login required.
            </p>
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

              {/* Availability */}
              <div className="space-y-2">
                <Label htmlFor="availability">
                  Availability <span className="text-red-500">*</span>
                </Label>
                <select
                  id="availability"
                  disabled={isLoading}
                  className="flex h-10 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  {...register('availability')}
                >
                  {volunteerAvailabilityOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.availability && (
                  <p className="text-xs text-red-600">
                    {errors.availability.message}
                  </p>
                )}
              </div>

              {/* Skills */}
              <div className="space-y-2">
                <Label htmlFor="skills">Skills (optional)</Label>
                <Textarea
                  id="skills"
                  placeholder="e.g. Driving, first aid, event coordination, social media..."
                  rows={3}
                  disabled={isLoading}
                  {...register('skills')}
                />
                <p className="text-xs text-muted-foreground">
                  Tell us about any skills that could help the community
                </p>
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
                        personal information for volunteer coordination and
                        community communication purposes. You may request
                        deletion of your data at any time by contacting your
                        branch. <span className="text-red-500">*</span>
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

              {/* Submit */}
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#007A4D] text-white hover:bg-[#005c3a]"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Send className="mr-2 h-4 w-4" />
                )}
                Sign Up as Volunteer
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* WhatsApp + POPIA footer */}
        <div className="mt-6 space-y-4">
          <WhatsAppShare
            wardName={ward ? `Ward ${ward.ward_number} - ${ward.name}` : 'our ward'}
            url={pageUrl}
            className="w-full"
          />
          <p className="text-center text-xs text-gray-500">
            Protected under the Protection of Personal Information Act (POPIA)
          </p>
        </div>
      </div>
    </div>
  );
}
