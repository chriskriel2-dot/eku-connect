'use client';

import { useEffect, useState } from 'react';
import { toast } from 'sonner';
import { QRCodeSVG } from 'qrcode.react';
import Link from 'next/link';
import {
  Loader2,
  Copy,
  Check,
  ExternalLink,
  MapPin,
  ClipboardList,
  QrCode,
  Download,
  ClipboardPen,
} from 'lucide-react';

import { createClient } from '@/lib/supabase/client';
import type { Ward } from '@/types/database';
import {
  Card,
  CardContent,
  CardHeader,
  CardTitle,
} from '@/components/ui/card';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';

interface WardWithSubmissionCount extends Ward {
  submission_count: number;
}

export default function StreetSheetsPage() {
  const [wards, setWards] = useState<WardWithSubmissionCount[]>([]);
  const [loading, setLoading] = useState(true);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [qrWard, setQrWard] = useState<WardWithSubmissionCount | null>(null);

  useEffect(() => {
    async function fetchWards() {
      try {
        const supabase = createClient();

        // Fetch wards
        const { data: wardsData, error: wardsError } = await supabase
          .from('wards')
          .select('*')
          .order('ward_number', { ascending: true });

        if (wardsError) {
          console.error('Error fetching wards:', wardsError);
          toast.error('Failed to load wards');
          return;
        }

        // Fetch voter counts per ward
        const { data: voterCounts, error: voterError } = await supabase
          .from('voters')
          .select('ward_id');

        if (voterError) {
          console.error('Error fetching voter counts:', voterError);
        }

        // Count submissions per ward
        const countMap: Record<string, number> = {};
        if (voterCounts) {
          for (const voter of voterCounts) {
            if (voter.ward_id) {
              countMap[voter.ward_id] = (countMap[voter.ward_id] ?? 0) + 1;
            }
          }
        }

        const wardsWithCounts: WardWithSubmissionCount[] = (wardsData ?? []).map(
          (ward) => ({
            ...ward,
            submission_count: countMap[ward.id] ?? 0,
          })
        );

        setWards(wardsWithCounts);
      } catch {
        toast.error('Failed to load wards');
      } finally {
        setLoading(false);
      }
    }

    fetchWards();
  }, []);

  function getCanvassUrl(wardId: string): string {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/canvass/${wardId}`;
    }
    return `/canvass/${wardId}`;
  }

  function getWardUrl(wardId: string): string {
    if (typeof window !== 'undefined') {
      return `${window.location.origin}/ward/${wardId}`;
    }
    return `/ward/${wardId}`;
  }

  function handleDownloadQR(ward: WardWithSubmissionCount) {
    const svg = document.getElementById('qr-code-svg');
    if (!svg) return;

    const svgData = new XMLSerializer().serializeToString(svg);
    const canvas = document.createElement('canvas');
    const ctx = canvas.getContext('2d');
    const img = new Image();

    img.onload = () => {
      canvas.width = 400;
      canvas.height = 480;
      if (!ctx) return;

      // White background
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // QR code centered
      ctx.drawImage(img, 60, 20, 280, 280);

      // Ward label
      ctx.fillStyle = '#007A4D';
      ctx.font = 'bold 24px sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(`Ward ${ward.ward_number}`, canvas.width / 2, 340);

      ctx.fillStyle = '#333333';
      ctx.font = '16px sans-serif';
      ctx.fillText(ward.name, canvas.width / 2, 370);

      ctx.fillStyle = '#666666';
      ctx.font = '12px sans-serif';
      ctx.fillText('Scan to visit ward page', canvas.width / 2, 400);
      ctx.fillText('ANC Ekurhuleni - EKU Connect', canvas.width / 2, 420);

      const link = document.createElement('a');
      link.download = `ward-${ward.ward_number}-qr.png`;
      link.href = canvas.toDataURL('image/png');
      link.click();
    };

    img.src = 'data:image/svg+xml;base64,' + btoa(svgData);
  }

  async function handleCopyLink(wardId: string) {
    const url = getCanvassUrl(wardId);
    try {
      await navigator.clipboard.writeText(url);
      setCopiedId(wardId);
      toast.success('Link copied to clipboard');
      setTimeout(() => setCopiedId(null), 2000);
    } catch {
      toast.error('Failed to copy link');
    }
  }

  const filteredWards = wards.filter((ward) => {
    if (!searchQuery) return true;
    const query = searchQuery.toLowerCase();
    return (
      ward.name.toLowerCase().includes(query) ||
      String(ward.ward_number).includes(query)
    );
  });

  return (
    <div className="space-y-6">
      {/* Header */}
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Street Sheets</h1>
        <p className="text-sm text-muted-foreground">
          Share canvass form links with your ward teams for door-to-door voter
          registration
        </p>
      </div>

      {/* Search */}
      <div className="max-w-sm">
        <Input
          placeholder="Search wards..."
          value={searchQuery}
          onChange={(e) => setSearchQuery(e.target.value)}
        />
      </div>

      {/* Wards List */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
        </div>
      ) : filteredWards.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <MapPin className="mb-3 h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium text-muted-foreground">
            No wards found
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            {searchQuery
              ? 'Try adjusting your search'
              : 'Wards need to be configured in the system first'}
          </p>
        </div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {filteredWards.map((ward) => {
            const canvassUrl = getCanvassUrl(ward.id);
            return (
              <Card key={ward.id} className="relative overflow-hidden">
                <div className="absolute left-0 top-0 h-full w-1 bg-[#007A4D]" />
                <CardHeader className="pb-2">
                  <div className="flex items-center justify-between">
                    <CardTitle className="text-base">
                      Ward {ward.ward_number}
                    </CardTitle>
                    <span className="inline-flex h-5 items-center rounded-full bg-[#007A4D]/10 px-2 text-xs font-medium text-[#007A4D]">
                      {ward.submission_count} submission
                      {ward.submission_count !== 1 ? 's' : ''}
                    </span>
                  </div>
                  <p className="text-sm text-muted-foreground">{ward.name}</p>
                </CardHeader>
                <CardContent className="space-y-3">
                  {/* Canvass URL - shown prominently for sharing/QR codes */}
                  <div className="rounded-md bg-muted p-2.5">
                    <p className="mb-1 text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                      Canvass Form Link
                    </p>
                    <p className="break-all text-xs font-mono text-foreground">
                      {canvassUrl}
                    </p>
                    <p className="mt-1.5 text-[10px] text-muted-foreground">
                      Use this URL to generate a QR code for easy sharing
                    </p>
                  </div>

                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => handleCopyLink(ward.id)}
                    >
                      {copiedId === ward.id ? (
                        <Check className="mr-1.5 h-3.5 w-3.5" />
                      ) : (
                        <Copy className="mr-1.5 h-3.5 w-3.5" />
                      )}
                      {copiedId === ward.id ? 'Copied' : 'Copy Link'}
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 bg-[#007A4D] text-white hover:bg-[#005c3a]"
                      onClick={() => {
                        window.open(`/canvass/${ward.id}`, '_blank');
                      }}
                    >
                      <ExternalLink className="mr-1.5 h-3.5 w-3.5" />
                      Open Form
                    </Button>
                  </div>
                  <div className="flex gap-2">
                    <Button
                      variant="outline"
                      size="sm"
                      className="flex-1"
                      onClick={() => setQrWard(ward)}
                    >
                      <QrCode className="mr-1.5 h-3.5 w-3.5" />
                      QR Code
                    </Button>
                    <Link href={`/capture/${ward.id}`} className="flex-1">
                      <Button
                        size="sm"
                        variant="outline"
                        className="w-full border-[#007A4D] text-[#007A4D] hover:bg-[#007A4D]/5"
                      >
                        <ClipboardPen className="mr-1.5 h-3.5 w-3.5" />
                        Capture
                      </Button>
                    </Link>
                  </div>
                </CardContent>
              </Card>
            );
          })}
        </div>
      )}

      {/* Summary */}
      {!loading && filteredWards.length > 0 && (
        <div className="flex items-center gap-4 rounded-lg border bg-muted/50 p-4">
          <ClipboardList className="h-5 w-5 text-muted-foreground" />
          <div>
            <p className="text-sm font-medium">
              {filteredWards.length} ward{filteredWards.length !== 1 ? 's' : ''}
            </p>
            <p className="text-xs text-muted-foreground">
              Total submissions:{' '}
              {filteredWards.reduce((sum, w) => sum + w.submission_count, 0)}
            </p>
          </div>
        </div>
      )}

      {/* QR Code Dialog */}
      <Dialog open={!!qrWard} onOpenChange={(open) => !open && setQrWard(null)}>
        <DialogContent className="max-w-sm">
          <DialogHeader>
            <DialogTitle>
              QR Code - Ward {qrWard?.ward_number}
            </DialogTitle>
          </DialogHeader>
          {qrWard && (
            <div className="flex flex-col items-center space-y-4 py-4">
              <div className="rounded-lg border-2 border-[#007A4D]/20 bg-white p-4">
                <QRCodeSVG
                  id="qr-code-svg"
                  value={getWardUrl(qrWard.id)}
                  size={220}
                  bgColor="#ffffff"
                  fgColor="#000000"
                  level="M"
                  includeMargin={false}
                />
              </div>
              <p className="text-center text-sm text-muted-foreground">
                {qrWard.name}
              </p>
              <p className="text-center text-xs text-muted-foreground break-all">
                {getWardUrl(qrWard.id)}
              </p>
              <Button
                className="w-full bg-[#007A4D] text-white hover:bg-[#005c3a]"
                onClick={() => handleDownloadQR(qrWard)}
              >
                <Download className="mr-2 h-4 w-4" />
                Download as PNG
              </Button>
            </div>
          )}
        </DialogContent>
      </Dialog>
    </div>
  );
}
