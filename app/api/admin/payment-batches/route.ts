import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

function rowToBatch(row: any) {
  return {
    id: row.id,
    name: row.name,
    status: row.status === 'closed' ? 'closed' : 'open',
    maxUsers: row.max_users ?? null,
    autoCloseAt: row.close_date ? String(row.close_date).split('T')[0] : null,
    ruleCombiner: row.condition_combiner === 'AND' ? 'AND' : 'OR',
    createdAt: row.created_at ? String(row.created_at).split('T')[0] : new Date().toISOString().split('T')[0],
    closedAt: row.closed_at ? String(row.closed_at).split('T')[0] : null,
  };
}

export async function GET() {
  try {
    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from('payment_batches')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message, batches: [] }, { status: 200 });
    }

    return NextResponse.json({
      success: true,
      batches: (data || []).map(rowToBatch),
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error', batches: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { name, maxUsers, autoCloseAt, ruleCombiner } = body;
    if (!name || !String(name).trim()) {
      return NextResponse.json({ success: false, error: 'Nombre de lote requerido' }, { status: 400 });
    }

    const supabase = getAdminClient();

    // Enforce single open batch: close any currently open batch first
    await supabase
      .from('payment_batches')
      .update({ status: 'closed', closed_at: new Date().toISOString() })
      .eq('status', 'open');

    const { data, error } = await supabase
      .from('payment_batches')
      .insert({
        name: String(name).trim(),
        status: 'open',
        max_users: maxUsers ? Number(maxUsers) : null,
        close_date: autoCloseAt || null,
        condition_combiner: ruleCombiner === 'AND' ? 'AND' : 'OR',
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, batch: rowToBatch(data) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Server error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { id, name, status } = body;
    if (!id) {
      return NextResponse.json({ success: false, error: 'ID requerido' }, { status: 400 });
    }

    const supabase = getAdminClient();

    if (status === 'open') {
      await supabase
        .from('payment_batches')
        .update({ status: 'closed', closed_at: new Date().toISOString() })
        .eq('status', 'open');
    }

    const updates: Record<string, any> = {};
    if (name !== undefined) updates.name = String(name).trim();
    if (status === 'open') {
      updates.status = 'open';
      updates.closed_at = null;
    } else if (status === 'closed') {
      updates.status = 'closed';
      updates.closed_at = new Date().toISOString();
    }

    const { data, error } = await supabase
      .from('payment_batches')
      .update(updates)
      .eq('id', id)
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, batch: rowToBatch(data) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Server error' }, { status: 500 });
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
    await supabase.from('payment_status').update({ batch_id: null }).eq('batch_id', id);
    const { error } = await supabase.from('payment_batches').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Server error' }, { status: 500 });
  }
}
