'use client'

import { useEffect, useState } from 'react'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { Badge } from '@/components/ui/badge'
import { Separator } from '@/components/ui/separator'
import { createClient } from '@/lib/supabase/client'
import type { Voter, CommunityIssue } from '@/types/database'

interface VoterDetailDialogProps {
  voter: (Voter & { ward_name?: string; vd_code?: string }) | null
  open: boolean
  onOpenChange: (open: boolean) => void
}

const issueCategoryLabels: Record<string, string> = {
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
}

export function VoterDetailDialog({ voter, open, onOpenChange }: VoterDetailDialogProps) {
  const [issues, setIssues] = useState<CommunityIssue[]>([])
  const [loadingIssues, setLoadingIssues] = useState(false)

  useEffect(() => {
    if (!voter || !open) {
      setIssues([])
      return
    }

    async function fetchIssues() {
      setLoadingIssues(true)
      const supabase = createClient()
      const { data } = await supabase
        .from('community_issues')
        .select('*')
        .eq('voter_id', voter!.id)
        .order('created_at', { ascending: false })

      setIssues(data || [])
      setLoadingIssues(false)
    }

    fetchIssues()
  }, [voter, open])

  if (!voter) return null

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-lg max-h-[85vh] overflow-y-auto">
        <DialogHeader>
          <DialogTitle className="text-lg">
            {voter.first_name} {voter.last_name}
          </DialogTitle>
        </DialogHeader>

        <div className="space-y-4">
          {/* Contact Details */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-2">Contact Details</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <DetailRow label="Phone" value={voter.phone} />
              <DetailRow label="Email" value={voter.email} />
              <DetailRow label="Date of Birth" value={voter.date_of_birth ? new Date(voter.date_of_birth).toLocaleDateString('en-ZA') : null} />
              <DetailRow label="Township" value={voter.township} />
            </div>
          </div>

          {/* Address */}
          {voter.home_address && (
            <div>
              <h4 className="text-sm font-semibold text-muted-foreground mb-2">Address</h4>
              <p className="text-sm">{voter.home_address}</p>
            </div>
          )}

          <Separator />

          {/* Electoral Details */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-2">Electoral Details</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <DetailRow label="Ward" value={voter.ward_name} />
              <DetailRow label="Voting District" value={voter.vd_code} />
            </div>
            <div className="flex gap-2 mt-3">
              <Badge variant={voter.is_registered_voter ? 'default' : 'secondary'}>
                {voter.is_registered_voter ? 'Registered Voter' : 'Not Registered'}
              </Badge>
              <Badge variant={voter.branch_member ? 'default' : 'secondary'}>
                {voter.branch_member ? 'Branch Member' : 'Not a Member'}
              </Badge>
            </div>
          </div>

          <Separator />

          {/* Consent */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-2">Consent</h4>
            <div className="grid grid-cols-2 gap-x-4 gap-y-2 text-sm">
              <DetailRow label="Consent Given" value={voter.consent_given ? 'Yes' : 'No'} />
              <DetailRow
                label="Consent Date"
                value={voter.consent_timestamp ? new Date(voter.consent_timestamp).toLocaleDateString('en-ZA') : null}
              />
            </div>
          </div>

          <Separator />

          {/* Community Issues */}
          <div>
            <h4 className="text-sm font-semibold text-muted-foreground mb-2">Community Issues</h4>
            {loadingIssues ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground py-2">
                <div className="h-4 w-4 animate-spin rounded-full border-2 border-current border-t-transparent" />
                Loading issues...
              </div>
            ) : issues.length === 0 ? (
              <p className="text-sm text-muted-foreground">No community issues reported.</p>
            ) : (
              <div className="space-y-2">
                {issues.map((issue) => (
                  <div
                    key={issue.id}
                    className="rounded-md border p-3 text-sm"
                  >
                    <div className="flex items-center justify-between mb-1">
                      <Badge variant="outline">
                        {issueCategoryLabels[issue.issue_category] || issue.issue_category}
                      </Badge>
                      <span className="text-xs text-muted-foreground">
                        {new Date(issue.created_at).toLocaleDateString('en-ZA')}
                      </span>
                    </div>
                    {issue.notes && (
                      <p className="text-muted-foreground mt-1">{issue.notes}</p>
                    )}
                  </div>
                ))}
              </div>
            )}
          </div>

          {/* Metadata */}
          <div className="pt-2 border-t text-xs text-muted-foreground">
            <div className="flex justify-between">
              <span>Created: {new Date(voter.created_at).toLocaleDateString('en-ZA')}</span>
              <span>Updated: {new Date(voter.updated_at).toLocaleDateString('en-ZA')}</span>
            </div>
          </div>
        </div>
      </DialogContent>
    </Dialog>
  )
}

function DetailRow({ label, value }: { label: string; value: string | null | undefined }) {
  return (
    <>
      <span className="text-muted-foreground">{label}</span>
      <span>{value || '-'}</span>
    </>
  )
}
