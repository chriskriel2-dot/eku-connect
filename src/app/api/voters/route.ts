import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { createClient } from '@/lib/supabase/server';
import { canvassFormSchema } from '@/lib/validations';
import type { IssueCategory, VolunteerAvailability } from '@/types/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    // Validate with the canvass form schema
    const parsed = canvassFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wardId = body.ward_id as string | undefined;
    const createdBy = body.created_by as string | undefined;

    // Use admin client to bypass RLS for public form submissions
    const supabase = createAdminClient();

    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;
    const userAgent = request.headers.get('user-agent') ?? null;

    // 1. Create voter record
    const { data: voter, error: voterError } = await supabase
      .from('voters')
      .insert({
        first_name: data.first_name,
        last_name: data.last_name,
        phone: data.phone,
        email: data.email || null,
        date_of_birth: data.date_of_birth || null,
        home_address: data.home_address || null,
        township: data.township || null,
        ward_id: wardId || null,
        voting_district_id: data.voting_district_id || null,
        is_registered_voter: data.is_registered_voter,
        branch_member: data.branch_member,
        consent_given: true,
        consent_timestamp: new Date().toISOString(),
        consent_ip: ip,
        created_by: createdBy || null,
      })
      .select()
      .single();

    if (voterError) {
      console.error('Error creating voter:', voterError);
      return NextResponse.json(
        { error: 'Failed to save voter record' },
        { status: 500 }
      );
    }

    // 2. Save community issues
    if (data.community_issues && data.community_issues.length > 0) {
      const issueRecords = data.community_issues.map((category: string) => ({
        voter_id: voter.id,
        ward_id: wardId || null,
        issue_category: category as IssueCategory,
      }));

      const { error: issuesError } = await supabase
        .from('community_issues')
        .insert(issueRecords);

      if (issuesError) {
        console.error('Error saving community issues:', issuesError);
        // Non-critical, continue
      }
    }

    // 3. Save volunteer record if availability selected
    if (data.volunteer_availability) {
      const { error: volunteerError } = await supabase
        .from('volunteers')
        .insert({
          voter_id: voter.id,
          availability: data.volunteer_availability as VolunteerAvailability,
        });

      if (volunteerError) {
        console.error('Error saving volunteer record:', volunteerError);
        // Non-critical, continue
      }
    }

    // 4. Log consent record
    const { error: consentError } = await supabase
      .from('consent_records')
      .insert({
        voter_id: voter.id,
        consent_given: true,
        consent_type: 'popia_canvass',
        ip_address: ip,
        user_agent: userAgent,
      });

    if (consentError) {
      console.error('Error logging consent:', consentError);
      // Non-critical, continue
    }

    // 5. Log to audit
    const { error: auditError } = await supabase.from('audit_logs').insert({
      action: 'create',
      table_name: 'voters',
      record_id: voter.id,
      ip_address: ip,
      user_agent: userAgent,
    });

    if (auditError) {
      console.error('Error logging audit:', auditError);
      // Non-critical, continue
    }

    return NextResponse.json({ voter }, { status: 201 });
  } catch (error) {
    console.error('Unexpected error in POST /api/voters:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}

export async function GET(request: NextRequest) {
  try {
    // Require authentication for listing voters
    const supabase = await createClient();

    const {
      data: { user },
      error: authError,
    } = await supabase.auth.getUser();

    if (authError || !user) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 401 });
    }

    const { searchParams } = new URL(request.url);
    const search = searchParams.get('search') ?? '';
    const wardId = searchParams.get('ward_id') ?? '';
    const page = parseInt(searchParams.get('page') ?? '1', 10);
    const limit = parseInt(searchParams.get('limit') ?? '50', 10);
    const offset = (page - 1) * limit;

    let query = supabase
      .from('voters')
      .select('*, voting_districts(vd_code, name)', { count: 'exact' })
      .order('created_at', { ascending: false })
      .range(offset, offset + limit - 1);

    if (wardId) {
      query = query.eq('ward_id', wardId);
    }

    if (search) {
      query = query.or(
        `first_name.ilike.%${search}%,last_name.ilike.%${search}%,phone.ilike.%${search}%`
      );
    }

    const { data: voters, error, count } = await query;

    if (error) {
      console.error('Error fetching voters:', error);
      return NextResponse.json(
        { error: 'Failed to fetch voters' },
        { status: 500 }
      );
    }

    return NextResponse.json({
      voters,
      total: count,
      page,
      limit,
    });
  } catch (error) {
    console.error('Unexpected error in GET /api/voters:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
