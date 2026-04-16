'use client';

import { useEffect, useState } from 'react';
import { useParams } from 'next/navigation';
import Link from 'next/link';
import { QRCodeSVG } from 'qrcode.react';
import { toast } from 'sonner';
import {
  Loader2,
  UserPlus,
  AlertTriangle,
  HandHeart,
  MapPin,
} from 'lucide-react';

import { createClient } from '@/lib/supabase/client';
import type { Ward, Branch } from '@/types/database';
import { Card, CardContent } from '@/components/ui/card';
import { WhatsAppShare } from '@/components/public/whatsapp-share';

export default function WardLandingPage() {
  const params = useParams<{ wardId: string }>();
  const wardId = params.wardId;

  const [ward, setWard] = useState<Ward | null>(null);
  const [branch, setBranch] = useState<Branch | null>(null);
  const [loading, setLoading] = useState(true);

  const pageUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/ward/${wardId}`
    : `/ward/${wardId}`;

  const canvassUrl = typeof window !== 'undefined'
    ? `${window.location.origin}/canvass/${wardId}`
    : `/canvass/${wardId}`;

  useEffect(() => {
    async function fetchWardData() {
      try {
        const supabase = createClient();

        const { data: wardData, error: wardError } = await supabase
          .from('wards')
          .select('*')
          .eq('id', wardId)
          .single();

        if (wardError || !wardData) {
          toast.error('Ward not found');
          setLoading(false);
          return;
        }

        setWard(wardData);

        const { data: branchData } = await supabase
          .from('branches')
          .select('*')
          .eq('ward_id', wardId)
          .limit(1)
          .single();

        if (branchData) {
          setBranch(branchData);
        }
      } catch {
        toast.error('Failed to load ward information');
      } finally {
        setLoading(false);
      }
    }

    if (wardId) {
      fetchWardData();
    }
  }, [wardId]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-gray-50">
        <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
      </div>
    );
  }

  if (!ward) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-gray-50 px-4">
        <MapPin className="mb-4 h-12 w-12 text-gray-400" />
        <h1 className="text-xl font-bold text-gray-900">Ward Not Found</h1>
        <p className="mt-2 text-sm text-gray-500">
          This ward does not exist or may have been removed.
        </p>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Header */}
      <div className="bg-[#007A4D] px-4 py-8 text-white">
        <div className="mx-auto max-w-lg text-center">
          <div className="mb-2 inline-block rounded-full bg-white/20 px-3 py-1 text-xs font-medium">
            ANC Ekurhuleni
          </div>
          <h1 className="text-3xl font-bold tracking-tight">
            Ward {ward.ward_number}
          </h1>
          <p className="mt-1 text-lg text-white/90">{ward.name}</p>
          {branch && (
            <p className="mt-2 text-sm text-white/70">
              {branch.name} Branch
            </p>
          )}
        </div>
      </div>

      {/* Gold accent bar */}
      <div className="h-1.5 bg-[#FFB81C]" />

      <div className="mx-auto max-w-lg px-4 py-8">
        {/* Action Buttons */}
        <div className="space-y-4">
          <Link href={`/canvass/${wardId}`} className="block">
            <Card className="border-2 border-transparent transition-all hover:border-[#007A4D] hover:shadow-md active:scale-[0.98]">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#007A4D]/10">
                  <UserPlus className="h-7 w-7 text-[#007A4D]" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Register as Voter
                  </h2>
                  <p className="text-sm text-gray-500">
                    Join your community register
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href={`/report/${wardId}`} className="block">
            <Card className="border-2 border-transparent transition-all hover:border-[#FFB81C] hover:shadow-md active:scale-[0.98]">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#FFB81C]/10">
                  <AlertTriangle className="h-7 w-7 text-[#FFB81C]" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Report a Community Issue
                  </h2>
                  <p className="text-sm text-gray-500">
                    Help us address local problems
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>

          <Link href={`/volunteer/${wardId}`} className="block">
            <Card className="border-2 border-transparent transition-all hover:border-[#007A4D] hover:shadow-md active:scale-[0.98]">
              <CardContent className="flex items-center gap-4 p-5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-full bg-[#007A4D]/10">
                  <HandHeart className="h-7 w-7 text-[#007A4D]" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-gray-900">
                    Volunteer
                  </h2>
                  <p className="text-sm text-gray-500">
                    Help with campaigns and election day
                  </p>
                </div>
              </CardContent>
            </Card>
          </Link>
        </div>

        {/* WhatsApp Share */}
        <div className="mt-8">
          <WhatsAppShare
            wardName={`Ward ${ward.ward_number} - ${ward.name}`}
            url={pageUrl}
            className="w-full"
          />
        </div>

        {/* QR Code */}
        <div className="mt-8">
          <Card>
            <CardContent className="flex flex-col items-center p-6">
              <p className="mb-4 text-sm font-medium text-gray-700">
                Scan to register
              </p>
              <div className="rounded-lg border-2 border-[#007A4D]/20 bg-white p-3">
                <QRCodeSVG
                  value={canvassUrl}
                  size={180}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="M"
                  includeMargin={false}
                />
              </div>
              <p className="mt-3 text-xs text-gray-400">
                Links to voter registration form
              </p>
            </CardContent>
          </Card>
        </div>

        {/* Footer */}
        <p className="mt-8 text-center text-xs text-gray-400">
          Protected under the Protection of Personal Information Act (POPIA)
        </p>
      </div>
    </div>
  );
}
