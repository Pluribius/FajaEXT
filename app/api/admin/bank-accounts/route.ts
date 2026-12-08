import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

export async function GET() {
  try {
    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from('bank_accounts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message, accounts: [] }, { status: 200 });
    }

    return NextResponse.json({ success: true, accounts: data || [] });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error', accounts: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { phone_prefix, phone_number, id_type, id_number, bank, currency = 'USD', notes } = body;

    if (!/^\d{4}$/.test(String(phone_prefix || ''))) {
      return NextResponse.json({ success: false, error: 'El prefijo telefónico debe tener 4 dígitos.' }, { status: 400 });
    }
    if (!/^\d{7}$/.test(String(phone_number || ''))) {
      return NextResponse.json({ success: false, error: 'El número telefónico debe tener 7 dígitos.' }, { status: 400 });
    }
    if (!['V', 'E', 'P', 'R', 'J', 'G'].includes(String(id_type || ''))) {
      return NextResponse.json({ success: false, error: 'Tipo de documento inválido.' }, { status: 400 });
    }
    const parsedId = Number(id_number);
    if (!Number.isInteger(parsedId) || parsedId <= 0 || parsedId >= 99999999) {
      return NextResponse.json({ success: false, error: 'La cédula/RIF debe ser un entero entre 1 y 99999998.' }, { status: 400 });
    }
    if (!/^\d{4}$/.test(String(bank || ''))) {
      return NextResponse.json({ success: false, error: 'Selecciona un banco válido de 4 dígitos.' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from('bank_accounts')
      .insert({
        phone_prefix: String(phone_prefix),
        phone_number: String(phone_number),
        id_type: String(id_type),
        id_number: parsedId,
        bank: String(bank),
        currency: currency || 'USD',
        notes: notes || null,
        is_active: true,
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, account: data });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}

export async function DELETE(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const id = searchParams.get('id');
    if (!id) {
      return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const { error } = await supabase.from('bank_accounts').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
