import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { communityIssueFormSchema } from '@/lib/validations';
import type { IssueCategory } from '@/types/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const parsed = communityIssueFormSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const data = parsed.data;
    const wardId = body.ward_id as string | undefined;

    const supabase = createAdminClient();

    const ip = request.headers.get('x-forwarded-for') ?? request.headers.get('x-real-ip') ?? null;
    const userAgent = request.headers.get('user-agent') ?? null;

    // Create a minimal voter record to link the issue to
    // (community issues require a voter_id foreign key)
    const { data: voter, error: voterError } = await supabase
      .from('voters')
      .insert({
        first_name: 'Anonymous',
        last_name: 'Reporter',
        phone: data.contact_number || null,
        ward_id: wardId || null,
        consent_given: true,
        consent_timestamp: new Date().toISOString(),
        consent_ip: ip,
      })
      .select()
      .single();

    if (voterError) {
      console.error('Error creating voter for issue report:', voterError);
      return NextResponse.json(
        { error: 'Failed to save report' },
        { status: 500 }
      );
    }

    // Create the community issue
    const { data: issue, error: issueError } = await supabase
      .from('community_issues')
      .insert({
        voter_id: voter.id,
        ward_id: wardId || null,
        issue_category: data.issue_category as IssueCategory,
        notes: data.description,
      })
      .select()
      .single();

    if (issueError) {
      console.error('Error creating community issue:', issueError);
      return NextResponse.json(
        { error: 'Failed to save community issue' },
        { status: 500 }
      );
    }

    // Log consent
    await supabase.from('consent_records').insert({
      voter_id: voter.id,
      consent_given: true,
      consent_type: 'popia_issue_report',
      ip_address: ip,
      user_agent: userAgent,
    });

    // Audit log
    await supabase.from('audit_logs').insert({
      action: 'create',
      table_name: 'community_issues',
      record_id: issue.id,
      ip_address: ip,
      user_agent: userAgent,
    });

    return NextResponse.json({ issue }, { status: 201 });
  } catch (error) {
    console.error('Unexpected error in POST /api/community-issues:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
