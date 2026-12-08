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
      .from('email_server_settings')
      .select('id, host, port, secure, sender_name, sender_email, username, updated_at')
      .eq('id', 'default')
      .maybeSingle();

    if (error) {
      return NextResponse.json({ success: false, error: error.message, config: null }, { status: 200 });
    }

    return NextResponse.json({ success: true, config: data || null });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error', config: null }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { host, port = 587, secure = false, senderName = 'FAJAEXT', senderEmail, username, password } = body;

    if (!host || !senderEmail || !username) {
      return NextResponse.json(
        { success: false, error: 'Host, correo remitente y usuario son requeridos.' },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();
    const { error } = await supabase.from('email_server_settings').upsert({
      id: 'default',
      host: String(host).trim(),
      port: Number(port) || 587,
      secure: Boolean(secure),
      sender_name: String(senderName).trim(),
      sender_email: String(senderEmail).trim(),
      username: String(username).trim(),
      password: String(password || ''),
      updated_at: new Date().toISOString(),
    });

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, message: 'Configuración SMTP guardada correctamente.' });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
