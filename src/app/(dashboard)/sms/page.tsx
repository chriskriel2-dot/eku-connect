'use client';

import { useEffect, useState } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { format } from 'date-fns';
import { toast } from 'sonner';
import {
  Loader2,
  Plus,
  MessageSquare,
  Send,
} from 'lucide-react';

import { createClient } from '@/lib/supabase/client';
import { smsCampaignSchema, type SmsCampaignFormData } from '@/lib/validations';
import type {
  SmsCampaign,
  SmsCampaignStatus,
  Ward,
  Zone,
  Region,
} from '@/types/database';
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog';

const statusConfig: Record<
  SmsCampaignStatus,
  { label: string; className: string }
> = {
  draft: { label: 'Draft', className: 'bg-gray-100 text-gray-800' },
  scheduled: { label: 'Scheduled', className: 'bg-blue-100 text-blue-800' },
  sending: { label: 'Sending', className: 'bg-yellow-100 text-yellow-800' },
  sent: { label: 'Sent', className: 'bg-green-100 text-green-800' },
  failed: { label: 'Failed', className: 'bg-red-100 text-red-800' },
};

export default function SmsCampaignsPage() {
  const [campaigns, setCampaigns] = useState<SmsCampaign[]>([]);
  const [loading, setLoading] = useState(true);
  const [dialogOpen, setDialogOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [targetType, setTargetType] = useState<'ward' | 'zone' | 'region'>(
    'ward'
  );
  const [wards, setWards] = useState<Ward[]>([]);
  const [zones, setZones] = useState<Zone[]>([]);
  const [regions, setRegions] = useState<Region[]>([]);
  const [sendNow, setSendNow] = useState(true);

  const {
    register,
    handleSubmit,
    reset,
    watch,
    formState: { errors },
  } = useForm<SmsCampaignFormData>({
    resolver: zodResolver(smsCampaignSchema),
    defaultValues: {
      name: '',
      message: '',
      target_ward_id: '',
      target_zone_id: '',
      target_region_id: '',
      scheduled_at: '',
    },
  });

  const messageValue = watch('message') ?? '';

  useEffect(() => {
    async function fetchData() {
      try {
        const supabase = createClient();

        const [campaignsRes, wardsRes, zonesRes, regionsRes] =
          await Promise.all([
            supabase
              .from('sms_campaigns')
              .select('*')
              .order('created_at', { ascending: false }),
            supabase.from('wards').select('*').order('ward_number'),
            supabase.from('zones').select('*').order('name'),
            supabase.from('regions').select('*').order('name'),
          ]);

        if (campaignsRes.error) {
          console.error('Error fetching campaigns:', campaignsRes.error);
          toast.error('Failed to load campaigns');
        } else {
          setCampaigns(campaignsRes.data ?? []);
        }

        if (!wardsRes.error) setWards(wardsRes.data ?? []);
        if (!zonesRes.error) setZones(zonesRes.data ?? []);
        if (!regionsRes.error) setRegions(regionsRes.data ?? []);
      } catch {
        toast.error('Failed to load data');
      } finally {
        setLoading(false);
      }
    }

    fetchData();
  }, []);

  async function onSubmit(data: SmsCampaignFormData) {
    setSubmitting(true);
    try {
      const supabase = createClient();

      const {
        data: { user },
      } = await supabase.auth.getUser();

      const insertData: Record<string, unknown> = {
        name: data.name,
        message: data.message,
        created_by: user?.id ?? null,
        status: sendNow ? 'sending' : 'scheduled',
        scheduled_at: sendNow ? null : data.scheduled_at || null,
        target_ward_id: null,
        target_zone_id: null,
        target_region_id: null,
      };

      if (targetType === 'ward' && data.target_ward_id) {
        insertData.target_ward_id = data.target_ward_id;
      } else if (targetType === 'zone' && data.target_zone_id) {
        insertData.target_zone_id = data.target_zone_id;
      } else if (targetType === 'region' && data.target_region_id) {
        insertData.target_region_id = data.target_region_id;
      }

      const { data: newCampaign, error } = await supabase
        .from('sms_campaigns')
        .insert(insertData)
        .select()
        .single();

      if (error) {
        console.error('Error creating campaign:', error);
        toast.error('Failed to create campaign');
        return;
      }

      setCampaigns((prev) => [newCampaign as SmsCampaign, ...prev]);
      toast.success('Campaign created successfully');
      setDialogOpen(false);
      reset();
      setSendNow(true);
      setTargetType('ward');
    } catch {
      toast.error('An unexpected error occurred');
    } finally {
      setSubmitting(false);
    }
  }

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">SMS Campaigns</h1>
          <p className="text-sm text-muted-foreground">
            Create and manage SMS campaigns for voter outreach
          </p>
        </div>
        <Dialog open={dialogOpen} onOpenChange={setDialogOpen}>
          <DialogTrigger asChild>
            <Button className="bg-[#007A4D] text-white hover:bg-[#005c3a]">
              <Plus className="mr-1.5 h-4 w-4" />
              New Campaign
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-lg">
            <DialogHeader>
              <DialogTitle>Create SMS Campaign</DialogTitle>
              <DialogDescription>
                Compose a message and select your target audience.
              </DialogDescription>
            </DialogHeader>
            <form onSubmit={handleSubmit(onSubmit)} className="space-y-4">
              {/* Campaign Name */}
              <div className="space-y-2">
                <Label htmlFor="name">
                  Campaign Name <span className="text-red-500">*</span>
                </Label>
                <Input
                  id="name"
                  placeholder="e.g. Voter Registration Reminder"
                  disabled={submitting}
                  aria-invalid={!!errors.name}
                  {...register('name')}
                />
                {errors.name && (
                  <p className="text-xs text-red-600">{errors.name.message}</p>
                )}
              </div>

              {/* Message */}
              <div className="space-y-2">
                <Label htmlFor="message">
                  Message <span className="text-red-500">*</span>
                </Label>
                <Textarea
                  id="message"
                  placeholder="Type your SMS message..."
                  rows={3}
                  disabled={submitting}
                  aria-invalid={!!errors.message}
                  {...register('message')}
                />
                <div className="flex items-center justify-between">
                  {errors.message ? (
                    <p className="text-xs text-red-600">
                      {errors.message.message}
                    </p>
                  ) : (
                    <span />
                  )}
                  <p
                    className={`text-xs ${
                      messageValue.length > 160
                        ? 'text-red-600 font-medium'
                        : 'text-muted-foreground'
                    }`}
                  >
                    {messageValue.length}/160
                  </p>
                </div>
              </div>

              {/* Target Type */}
              <div className="space-y-2">
                <Label>Target Audience</Label>
                <div className="flex gap-2">
                  {(['ward', 'zone', 'region'] as const).map((type) => (
                    <Button
                      key={type}
                      type="button"
                      variant={targetType === type ? 'default' : 'outline'}
                      size="sm"
                      onClick={() => setTargetType(type)}
                      className={
                        targetType === type
                          ? 'bg-[#007A4D] text-white hover:bg-[#005c3a]'
                          : ''
                      }
                    >
                      {type.charAt(0).toUpperCase() + type.slice(1)}
                    </Button>
                  ))}
                </div>
              </div>

              {/* Target Selection */}
              <div className="space-y-2">
                <Label htmlFor="target">
                  Select {targetType.charAt(0).toUpperCase() + targetType.slice(1)}
                </Label>
                {targetType === 'ward' && (
                  <select
                    id="target"
                    disabled={submitting}
                    className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"
                    {...register('target_ward_id')}
                  >
                    <option value="">Select a ward...</option>
                    {wards.map((w) => (
                      <option key={w.id} value={w.id}>
                        Ward {w.ward_number} - {w.name}
                      </option>
                    ))}
                  </select>
                )}
                {targetType === 'zone' && (
                  <select
                    id="target"
                    disabled={submitting}
                    className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"
                    {...register('target_zone_id')}
                  >
                    <option value="">Select a zone...</option>
                    {zones.map((z) => (
                      <option key={z.id} value={z.id}>
                        {z.name}
                      </option>
                    ))}
                  </select>
                )}
                {targetType === 'region' && (
                  <select
                    id="target"
                    disabled={submitting}
                    className="flex h-8 w-full rounded-lg border border-input bg-transparent px-2.5 py-1 text-sm transition-colors outline-none focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/50 disabled:cursor-not-allowed disabled:opacity-50 dark:bg-input/30"
                    {...register('target_region_id')}
                  >
                    <option value="">Select a region...</option>
                    {regions.map((r) => (
                      <option key={r.id} value={r.id}>
                        {r.name}
                      </option>
                    ))}
                  </select>
                )}
              </div>

              {/* Schedule */}
              <div className="space-y-2">
                <Label>Schedule</Label>
                <div className="flex items-center gap-3">
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={sendNow}
                      onChange={() => setSendNow(true)}
                      className="accent-[#007A4D]"
                    />
                    Send Now
                  </label>
                  <label className="flex items-center gap-2 text-sm">
                    <input
                      type="radio"
                      checked={!sendNow}
                      onChange={() => setSendNow(false)}
                      className="accent-[#007A4D]"
                    />
                    Schedule
                  </label>
                </div>
                {!sendNow && (
                  <Input
                    type="datetime-local"
                    disabled={submitting}
                    {...register('scheduled_at')}
                  />
                )}
              </div>

              <DialogFooter>
                <Button
                  type="button"
                  variant="outline"
                  onClick={() => setDialogOpen(false)}
                  disabled={submitting}
                >
                  Cancel
                </Button>
                <Button
                  type="submit"
                  disabled={submitting}
                  className="bg-[#007A4D] text-white hover:bg-[#005c3a]"
                >
                  {submitting ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-4 w-4" />
                  )}
                  {sendNow ? 'Send Campaign' : 'Schedule Campaign'}
                </Button>
              </DialogFooter>
            </form>
          </DialogContent>
        </Dialog>
      </div>

      {/* Campaigns Table */}
      {loading ? (
        <div className="flex items-center justify-center py-20">
          <Loader2 className="h-8 w-8 animate-spin text-[#007A4D]" />
        </div>
      ) : campaigns.length === 0 ? (
        <div className="flex flex-col items-center justify-center rounded-lg border border-dashed py-16">
          <MessageSquare className="mb-3 h-10 w-10 text-muted-foreground" />
          <p className="text-sm font-medium text-muted-foreground">
            No campaigns yet
          </p>
          <p className="mt-1 text-xs text-muted-foreground">
            Create your first SMS campaign to reach voters
          </p>
        </div>
      ) : (
        <div className="rounded-lg border">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Recipients</TableHead>
                <TableHead className="text-right">Delivered</TableHead>
                <TableHead className="text-right">Failed</TableHead>
                <TableHead>Created At</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {campaigns.map((campaign) => {
                const status = statusConfig[campaign.status];
                return (
                  <TableRow key={campaign.id}>
                    <TableCell className="font-medium">
                      {campaign.name}
                    </TableCell>
                    <TableCell>
                      <span
                        className={`inline-flex h-5 items-center rounded-full px-2 text-xs font-medium ${status.className}`}
                      >
                        {status.label}
                      </span>
                    </TableCell>
                    <TableCell className="text-right">
                      {campaign.recipient_count ?? 0}
                    </TableCell>
                    <TableCell className="text-right">
                      {campaign.delivered_count ?? 0}
                    </TableCell>
                    <TableCell className="text-right">
                      {campaign.failed_count ?? 0}
                    </TableCell>
                    <TableCell>
                      {format(new Date(campaign.created_at), 'dd MMM yyyy HH:mm')}
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        </div>
      )}
    </div>
  );
}
