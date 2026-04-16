import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { volunteerFormSchema } from '@/lib/validations';
import type { VolunteerAvailability } from '@/types/database';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const parsed = volunteerFormSchema.safeParse(body);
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

    // Create voter record for the volunteer
    const { data: voter, error: voterError } = await supabase
      .from('voters')
      .insert({
        first_name: data.first_name,
        last_name: data.last_name,
        phone: data.phone,
        email: data.email || null,
        ward_id: wardId || null,
        consent_given: true,
        consent_timestamp: new Date().toISOString(),
        consent_ip: ip,
      })
      .select()
      .single();

    if (voterError) {
      console.error('Error creating voter for volunteer:', voterError);
      return NextResponse.json(
        { error: 'Failed to save volunteer' },
        { status: 500 }
      );
    }

    // Create volunteer record
    const { data: volunteer, error: volunteerError } = await supabase
      .from('volunteers')
      .insert({
        voter_id: voter.id,
        availability: data.availability as VolunteerAvailability,
        skills: data.skills || null,
      })
      .select()
      .single();

    if (volunteerError) {
      console.error('Error creating volunteer:', volunteerError);
      return NextResponse.json(
        { error: 'Failed to save volunteer record' },
        { status: 500 }
      );
    }

    // Log consent
    await supabase.from('consent_records').insert({
      voter_id: voter.id,
      consent_given: true,
      consent_type: 'popia_volunteer',
      ip_address: ip,
      user_agent: userAgent,
    });

    // Audit log
    await supabase.from('audit_logs').insert({
      action: 'create',
      table_name: 'volunteers',
      record_id: volunteer.id,
      ip_address: ip,
      user_agent: userAgent,
    });

    return NextResponse.json({ volunteer }, { status: 201 });
  } catch (error) {
    console.error('Unexpected error in POST /api/volunteers:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
