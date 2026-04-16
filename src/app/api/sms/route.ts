import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { z } from 'zod'

const createCampaignSchema = z.object({
  name: z.string().min(1),
  message: z.string().min(1).max(160),
  target_ward_id: z.string().uuid().optional().nullable(),
  target_zone_id: z.string().uuid().optional().nullable(),
  target_region_id: z.string().uuid().optional().nullable(),
  scheduled_at: z.string().optional().nullable(),
})

export async function POST(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const body = await request.json()
    const parsed = createCampaignSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const admin = createAdminClient()

    // Create campaign
    const { data: campaign, error } = await admin
      .from('sms_campaigns')
      .insert({
        ...parsed.data,
        created_by: user.id,
        status: parsed.data.scheduled_at ? 'scheduled' : 'draft',
      })
      .select()
      .single()

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    // If sending now, fetch recipients and populate sms_recipients
    if (!parsed.data.scheduled_at) {
      let voterQuery = admin.from('voters').select('id, phone').not('phone', 'is', null)

      if (parsed.data.target_ward_id) {
        voterQuery = voterQuery.eq('ward_id', parsed.data.target_ward_id)
      } else if (parsed.data.target_zone_id) {
        const { data: wards } = await admin
          .from('wards')
          .select('id')
          .eq('zone_id', parsed.data.target_zone_id)
        if (wards) {
          voterQuery = voterQuery.in('ward_id', wards.map(w => w.id))
        }
      }

      const { data: voters } = await voterQuery

      if (voters && voters.length > 0) {
        const recipients = voters.map(v => ({
          campaign_id: campaign.id,
          voter_id: v.id,
          phone: v.phone!,
          status: 'pending' as const,
        }))

        await admin.from('sms_recipients').insert(recipients)
        await admin
          .from('sms_campaigns')
          .update({ recipient_count: voters.length })
          .eq('id', campaign.id)
      }
    }

    // Audit log
    await admin.from('audit_logs').insert({
      user_id: user.id,
      action: 'create',
      table_name: 'sms_campaigns',
      record_id: campaign.id,
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      user_agent: request.headers.get('user-agent'),
    })

    return NextResponse.json(campaign, { status: 201 })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}

export async function GET(request: NextRequest) {
  try {
    const supabase = await createClient()
    const { data: { user } } = await supabase.auth.getUser()

    if (!user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
    }

    const { searchParams } = new URL(request.url)
    const status = searchParams.get('status')
    const page = parseInt(searchParams.get('page') || '0')
    const pageSize = 25

    let query = supabase
      .from('sms_campaigns')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * pageSize, (page + 1) * pageSize - 1)

    if (status) {
      query = query.eq('status', status)
    }

    const { data, error, count } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, count })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
