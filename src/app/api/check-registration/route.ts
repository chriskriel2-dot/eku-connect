import { NextRequest, NextResponse } from 'next/server';
import { createAdminClient } from '@/lib/supabase/admin';
import { registrationCheckSchema } from '@/lib/validations';

export async function POST(request: NextRequest) {
  try {
    const body = await request.json();

    const parsed = registrationCheckSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: 'Validation failed', details: parsed.error.flatten() },
        { status: 400 }
      );
    }

    const { phone } = parsed.data;

    const supabase = createAdminClient();

    // Look up voter by phone number (ID number is used for verification
    // but we match on phone since the voters table doesn't store ID numbers)
    const { data: voter, error } = await supabase
      .from('voters')
      .select(`
        first_name,
        last_name,
        phone,
        ward_id,
        voting_district_id,
        is_registered_voter,
        wards (
          id,
          ward_number,
          name
        ),
        voting_districts (
          vd_code,
          name
        )
      `)
      .eq('phone', phone)
      .limit(1)
      .single();

    if (error || !voter) {
      return NextResponse.json({ found: false });
    }

    const ward = voter.wards as unknown as { id: string; ward_number: number; name: string } | null;
    const vd = voter.voting_districts as unknown as { vd_code: string; name: string } | null;

    return NextResponse.json({
      found: true,
      voter: {
        first_name: voter.first_name,
        last_name: voter.last_name,
        ward_name: ward?.name ?? 'Unknown',
        ward_number: ward?.ward_number ?? 0,
        ward_id: ward?.id ?? '',
        vd_code: vd?.vd_code ?? null,
        vd_name: vd?.name ?? null,
        is_registered_voter: voter.is_registered_voter,
      },
    });
  } catch (error) {
    console.error('Unexpected error in POST /api/check-registration:', error);
    return NextResponse.json(
      { error: 'Internal server error' },
      { status: 500 }
    );
  }
}
