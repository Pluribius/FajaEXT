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
      .select('*, bank_accounts(*)');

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
    const { userId, paymentState, bankAccountId, confirmationCode, receiptUrl, confirmedBy } = body;
    if (!userId || !paymentState) {
      return NextResponse.json({ success: false, error: 'userId y paymentState requeridos' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const updates: Record<string, any> = {
      payment_state: paymentState,
    };

    if (paymentState === 'pending' && bankAccountId) {
      updates.bank_account_id = bankAccountId;
      updates.bank_details_sent_at = new Date().toISOString();
    }
    if (paymentState === 'in_review') {
      if (confirmationCode !== undefined) updates.confirmation_code = confirmationCode;
      if (receiptUrl !== undefined) updates.receipt_url = receiptUrl;
      updates.user_submitted_at = new Date().toISOString();
    }
    if (paymentState === 'completed' || paymentState === 'approved') {
      updates.confirmed_at = new Date().toISOString();
      if (confirmedBy) updates.confirmed_by = confirmedBy;
    }

    const { data, error } = await supabase
      .from('payment_status')
      .upsert({ id: userId, ...updates })
      .select('*, bank_accounts(*)')
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, record: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
