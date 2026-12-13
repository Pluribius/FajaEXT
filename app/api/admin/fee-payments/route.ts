import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const userId = searchParams.get('userId');
    const supabase = getAdminClient();

    let query = supabase
      .from('payment_status')
      .select('*'); // Removed bank_accounts(*) since the table was dropped

    if (userId) {
      query = query.eq('id', userId);
    }

    const { data, error } = await query;
    if (error) {
      return NextResponse.json({ success: false, error: error.message, records: [] }, { status: 200 });
    }

    return NextResponse.json({ success: true, records: data || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error', records: [] }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    // Add allowUnverifiedPayment to destructuring
    const { userId, paymentState, allowUnverifiedPayment, confirmedBy } = body;

    if (!userId) {
      return NextResponse.json({ success: false, error: 'userId requerido' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const updates: Record<string, any> = {};

    if (paymentState) {
      updates.payment_state = paymentState;
      if (paymentState === 'pending_review') {
        updates.user_submitted_at = new Date().toISOString();
      }
      if (paymentState === 'approved') {
        updates.confirmed_at = new Date().toISOString();
        if (confirmedBy) updates.confirmed_by = confirmedBy;
      }
      if (paymentState === 'unassigned' || paymentState === 'pending') {
        updates.reference_code = null;
        updates.payment_date = null;
        updates.payment_method = null;
        updates.user_submitted_at = null;
        updates.exchange_rate_used = null;
      }

    }

    if (allowUnverifiedPayment !== undefined) {
      updates.allow_unverified_payment = Boolean(allowUnverifiedPayment);
    }

    if (Object.keys(updates).length === 0) {
      return NextResponse.json({ success: false, error: 'No hay datos para actualizar' }, { status: 400 });
    }

    const { data, error } = await supabase
      .from('payment_status')
      .upsert({ id: userId, ...updates })
      .select('*')
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, record: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
