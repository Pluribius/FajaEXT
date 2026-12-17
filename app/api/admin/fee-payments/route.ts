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
    const {
      userId,
      paymentState,
      allowUnverifiedPayment,
      confirmedBy,
      reference_code,
      referenceCode,
      payment_method,
      paymentMethod,
      payment_date,
      paymentDate,
    } = body;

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

    const hasRef = reference_code !== undefined || referenceCode !== undefined;
    if (hasRef) {
      const rawRef = reference_code !== undefined ? reference_code : referenceCode;
      updates.reference_code = rawRef && String(rawRef).trim() ? String(rawRef).trim() : null;
    }

    const hasMethod = payment_method !== undefined || paymentMethod !== undefined;
    if (hasMethod) {
      const rawMethod = payment_method !== undefined ? payment_method : paymentMethod;
      const cleanMethod = rawMethod && String(rawMethod).trim() ? String(rawMethod).trim() : null;
      if (cleanMethod !== null && cleanMethod !== 'pago_movil' && cleanMethod !== 'zelle') {
        return NextResponse.json(
          { success: false, error: 'Método de pago inválido. Debe ser pago_movil o zelle.' },
          { status: 400 }
        );
      }
      updates.payment_method = cleanMethod;
    }

    const hasDate = payment_date !== undefined || paymentDate !== undefined;
    if (hasDate) {
      const rawDate = payment_date !== undefined ? payment_date : paymentDate;
      updates.payment_date = rawDate && String(rawDate).trim() ? String(rawDate).trim() : null;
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
      const msgLower = (error.message || '').toLowerCase();
      if (error.code === '23505' || msgLower.includes('duplicate') || msgLower.includes('unique')) {
        return NextResponse.json(
          { success: false, error: 'Este código de referencia ya está registrado en otro usuario.' },
          { status: 409 }
        );
      }
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, record: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
