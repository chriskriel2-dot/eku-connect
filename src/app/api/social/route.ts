import { NextRequest, NextResponse } from 'next/server'
import { createClient } from '@/lib/supabase/server'
import { createAdminClient } from '@/lib/supabase/admin'
import { z } from 'zod'

const createPostSchema = z.object({
  platform: z.enum(['facebook', 'instagram', 'both']),
  content: z.string().min(1).max(2200),
  image_url: z.string().url().optional().nullable(),
  branch_id: z.string().uuid().optional().nullable(),
  ward_id: z.string().uuid().optional().nullable(),
  zone_id: z.string().uuid().optional().nullable(),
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
    const parsed = createPostSchema.safeParse(body)

    if (!parsed.success) {
      return NextResponse.json({ error: 'Validation failed', details: parsed.error.flatten() }, { status: 400 })
    }

    const admin = createAdminClient()

    const { data: post, error } = await admin
      .from('social_posts')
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

    // Audit log
    await admin.from('audit_logs').insert({
      user_id: user.id,
      action: 'create',
      table_name: 'social_posts',
      record_id: post.id,
      ip_address: request.headers.get('x-forwarded-for') || request.headers.get('x-real-ip'),
      user_agent: request.headers.get('user-agent'),
    })

    return NextResponse.json(post, { status: 201 })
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
    const platform = searchParams.get('platform')
    const page = parseInt(searchParams.get('page') || '0')
    const pageSize = 25

    let query = supabase
      .from('social_posts')
      .select('*', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(page * pageSize, (page + 1) * pageSize - 1)

    if (status) query = query.eq('status', status)
    if (platform) query = query.eq('platform', platform)

    const { data, error, count } = await query

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 })
    }

    return NextResponse.json({ data, count })
  } catch {
    return NextResponse.json({ error: 'Internal server error' }, { status: 500 })
  }
}
