import { NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

const DAY_LABELS = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

export async function GET() {
  try {
    const supabase = getAdminClient();
    const now = new Date();
    const days: { key: string; label: string; login: number; register: number; verification: number }[] = [];
    const dayMap = new Map<string, { key: string; label: string; login: number; register: number; verification: number }>();

    for (let i = 6; i >= 0; i--) {
      const d = new Date(now);
      d.setDate(now.getDate() - i);
      const key = d.toISOString().split('T')[0];
      const entry = {
        key,
        label: DAY_LABELS[d.getDay()],
        login: 0,
        register: 0,
        verification: 0,
      };
      days.push(entry);
      dayMap.set(key, entry);
    }

    const sinceIso = `${days[0].key}T00:00:00.000Z`;

    // 1. register series: users_info.created_at
    const { data: regRows } = await supabase
      .from('users_info')
      .select('created_at')
      .gte('created_at', sinceIso);

    (regRows || []).forEach((r: any) => {
      if (!r.created_at) return;
      const key = String(r.created_at).split('T')[0];
      const target = dayMap.get(key);
      if (target) target.register += 1;
    });

    // 2. verification series: verification_status.verified_at (not null)
    const { data: verRows } = await supabase
      .from('verification_status')
      .select('verified_at')
      .not('verified_at', 'is', null)
      .gte('verified_at', sinceIso);

    (verRows || []).forEach((r: any) => {
      if (!r.verified_at) return;
      const key = String(r.verified_at).split('T')[0];
      const target = dayMap.get(key);
      if (target) target.verification += 1;
    });

    // 3. login series: query activity_logs where event_type = 'login' (safe fallback to 0)
    try {
      const { data: loginRows, error: loginErr } = await supabase
        .from('activity_logs')
        .select('created_at')
        .eq('event_type', 'login')
        .gte('created_at', sinceIso);

      if (!loginErr && Array.isArray(loginRows)) {
        loginRows.forEach((r: any) => {
          if (!r.created_at) return;
          const key = String(r.created_at).split('T')[0];
          const target = dayMap.get(key);
          if (target) target.login += 1;
        });
      }
    } catch {
      // Safe fallback to 0 login events
    }

    return NextResponse.json({ success: true, series: days });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error', series: [] },
      { status: 500 }
    );
  }
}
