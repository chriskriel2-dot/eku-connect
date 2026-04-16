'use client';

import { useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { toast } from 'sonner';
import {
  Loader2,
  Search,
  CheckCircle2,
  XCircle,
  MapPin,
} from 'lucide-react';
import Link from 'next/link';

import {
  registrationCheckSchema,
  type RegistrationCheckFormData,
} from '@/lib/validations';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Button } from '@/components/ui/button';

interface VoterResult {
  found: boolean;
  voter?: {
    first_name: string;
    last_name: string;
    ward_name: string;
    ward_number: number;
    ward_id: string;
    vd_code: string | null;
    vd_name: string | null;
    is_registered_voter: boolean | null;
  };
}

export default function CheckRegistrationPage() {
  const [isLoading, setIsLoading] = useState(false);
  const [result, setResult] = useState<VoterResult | null>(null);

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<RegistrationCheckFormData>({
    resolver: zodResolver(registrationCheckSchema),
    defaultValues: {
      id_number: '',
      phone: '+27',
    },
  });

  async function onSubmit(data: RegistrationCheckFormData) {
    setIsLoading(true);
    setResult(null);

    try {
      const response = await fetch('/api/check-registration', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(data),
      });

      const json = await response.json();

      if (!response.ok) {
        toast.error(json.error || 'Failed to check registration');
        return;
      }

      setResult(json);
    } catch {
      toast.error('An unexpected error occurred. Please try again.');
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="min-h-screen bg-gray-50 px-4 py-6 sm:py-10">
      <div className="mx-auto max-w-lg">
        <Card className="overflow-hidden">
          {/* Header */}
          <div className="bg-[#007A4D] px-6 py-6 text-white">
            <h1 className="text-2xl font-bold tracking-tight">
              Check Your Registration
            </h1>
            <p className="mt-1 text-sm text-white/80">
              ANC Ekurhuleni - EKU Connect
            </p>
          </div>

          <div className="h-1 bg-[#FFB81C]" />

          <CardHeader>
            <CardTitle className="text-lg">Find Your Details</CardTitle>
            <p className="text-sm text-muted-foreground">
              Enter your ID number and phone number to check if you are
              registered in our community database.
            </p>
          </CardHeader>

          <CardContent>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-6">
              {/* ID Number */}
              <div className="space-y-2">
                <Label htmlFor="id_number">
                  SA ID Number <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="id_number"
                  type="text"
                  inputMode="numeric"
                  placeholder="Enter 13-digit ID number"
                  maxLength={13}
                  disabled={isLoading}
                  aria-invalid={!!errors.id_number}
                  {...register('id_number')}
                />
                {errors.id_number && (
                  <p className="text-xs text-red-600">
                    {errors.id_number.message}
                  </p>
                )}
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

              {/* Submit */}
              <Button
                type="submit"
                disabled={isLoading}
                className="w-full bg-[#007A4D] text-white hover:bg-[#005c3a]"
              >
                {isLoading ? (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                ) : (
                  <Search className="mr-2 h-4 w-4" />
                )}
                Check Registration
              </Button>
            </form>

            {/* Results */}
            {result && (
              <div className="mt-6">
                {result.found && result.voter ? (
                  <div className="rounded-lg border border-[#007A4D]/30 bg-[#007A4D]/5 p-5">
                    <div className="mb-4 flex items-center gap-2">
                      <CheckCircle2 className="h-5 w-5 text-[#007A4D]" />
                      <h3 className="font-semibold text-[#007A4D]">
                        Record Found
                      </h3>
                    </div>
                    <div className="space-y-3 text-sm">
                      <div>
                        <p className="text-xs font-medium uppercase text-gray-500">
                          Name
                        </p>
                        <p className="font-medium text-gray-900">
                          {result.voter.first_name} {result.voter.last_name}
                        </p>
                      </div>
                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <p className="text-xs font-medium uppercase text-gray-500">
                            Ward
                          </p>
                          <p className="font-medium text-gray-900">
                            Ward {result.voter.ward_number}
                          </p>
                          <p className="text-xs text-gray-500">
                            {result.voter.ward_name}
                          </p>
                        </div>
                        <div>
                          <p className="text-xs font-medium uppercase text-gray-500">
                            Voting District
                          </p>
                          <p className="font-medium text-gray-900">
                            {result.voter.vd_code || 'Not assigned'}
                          </p>
                          {result.voter.vd_name && (
                            <p className="text-xs text-gray-500">
                              {result.voter.vd_name}
                            </p>
                          )}
                        </div>
                      </div>
                      <div>
                        <p className="text-xs font-medium uppercase text-gray-500">
                          Registration Status
                        </p>
                        <div className="mt-1 flex items-center gap-2">
                          {result.voter.is_registered_voter ? (
                            <>
                              <span className="inline-flex h-2 w-2 rounded-full bg-[#007A4D]" />
                              <span className="text-sm font-medium text-[#007A4D]">
                                Registered Voter
                              </span>
                            </>
                          ) : (
                            <>
                              <span className="inline-flex h-2 w-2 rounded-full bg-[#FFB81C]" />
                              <span className="text-sm font-medium text-[#FFB81C]">
                                Not Yet Registered
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className="rounded-lg border border-gray-200 bg-gray-50 p-5">
                    <div className="mb-4 flex items-center gap-2">
                      <XCircle className="h-5 w-5 text-gray-400" />
                      <h3 className="font-semibold text-gray-700">
                        Not Found
                      </h3>
                    </div>
                    <p className="mb-4 text-sm text-gray-600">
                      We couldn&apos;t find your details in our database. Would
                      you like to register?
                    </p>
                    <Link href="/canvass/default">
                      <Button className="w-full bg-[#007A4D] text-white hover:bg-[#005c3a]">
                        <MapPin className="mr-2 h-4 w-4" />
                        Register Now
                      </Button>
                    </Link>
                  </div>
                )}
              </div>
            )}
          </CardContent>
        </Card>

        <p className="mt-4 text-center text-xs text-gray-500">
          Protected under the Protection of Personal Information Act (POPIA)
        </p>
      </div>
    </div>
  );
}
