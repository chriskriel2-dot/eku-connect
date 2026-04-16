'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import { useForm, Controller } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import { Loader2, Send, CheckCircle2, ArrowLeft } from 'lucide-react';
import Link from 'next/link';

import {
  communityIssueFormSchema,
  type CommunityIssueFormData,
  issueCategoryOptions,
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

export default function ReportIssuePage() {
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
  } = useForm<CommunityIssueFormData>({
    resolver: zodResolver(communityIssueFormSchema),
    defaultValues: {
      issue_category: undefined,
      description: '',
      contact_number: '',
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
        // Ward info is non-critical for the form
      } finally {
        setLoadingWard(false);
      }
    }
    if (wardId) fetchWard();
  }, [wardId]);

  async function onSubmit(data: CommunityIssueFormData) {
    setIsLoading(true);
    try {
      const response = await fetch('/api/community-issues', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...data,
          ward_id: wardId,
        }),
      });

      const result = await response.json();

      if (!response.ok) {
        toast.error(result.error || 'Failed to submit report');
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
          <h1 className="text-2xl font-bold text-gray-900">Thank You!</h1>
          <p className="mt-3 text-gray-600">
            Your community issue has been reported. We will review it and take
            appropriate action.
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
              Report a Community Issue
            </h1>
            {!loadingWard && ward && (
              <p className="mt-1 text-sm text-white/80">
                Ward {ward.ward_number} - {ward.name}
              </p>
            )}
          </div>

          <div className="h-1 bg-[#FFB81C]" />

          <CardHeader>
            <CardTitle className="text-lg">Issue Details</CardTitle>
            <p className="text-sm text-muted-foreground">
              Tell us about the issue affecting your community. No login
              required.
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* Issue Category */}
              <div className="space-y-2">
                <Label htmlFor="issue_category">
                  Issue Category <span className="text-red-500">*</span>
                </Label>
                <select
                  id="issue_category"
                  disabled={isLoading}
                  className="flex h-10 w-full rounded-lg border border-input bg-transparent px-3 py-2 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50"
                  {...register('issue_category')}
                >
                  <option value="">Select a category...</option>
                  {issueCategoryOptions.map((option) => (
                    <option key={option.value} value={option.value}>
                      {option.label}
                    </option>
                  ))}
                </select>
                {errors.issue_category && (
                  <p className="text-xs text-red-600">
                    {errors.issue_category.message}
                  </p>
                )}
              </div>

              {/* Description */}
              <div className="space-y-2">
                <Label htmlFor="description">
                  Description <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="description"
                  placeholder="Describe the issue in detail..."
                  rows={4}
                  disabled={isLoading}
                  aria-invalid={!!errors.description}
                  {...register('description')}
                />
                {errors.description && (
                  <p className="text-xs text-red-600">
                    {errors.description.message}
                  </p>
                )}
              </div>

              {/* Contact Number */}
              <div className="space-y-2">
                <Label htmlFor="contact_number">
                  Contact Number (optional)
                </Label>
                <Input
                  id="contact_number"
                  type="tel"
                  placeholder="+27612345678"
                  disabled={isLoading}
                  aria-invalid={!!errors.contact_number}
                  {...register('contact_number')}
                />
                {errors.contact_number && (
                  <p className="text-xs text-red-600">
                    {errors.contact_number.message}
                  </p>
                )}
                <p className="text-xs text-muted-foreground">
                  Only if you&apos;d like us to follow up with you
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
                        I consent to ANC Ekurhuleni storing and processing this
                        report for community development purposes. Contact
                        information, if provided, will only be used to follow up
                        on this issue.{' '}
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
                Submit Report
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
