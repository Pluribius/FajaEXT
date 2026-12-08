import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

function mapRoleToScope(role: string): 'users' | 'viewers' | 'admins' {
  const r = (role || '').toLowerCase().trim();
  if (r === 'admin' || r === 'administrador') return 'admins';
  if (r === 'viewer' || r === 'visor' || r === 'auditor') return 'viewers';
  return 'users';
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { title, summary, content, scopes = [] } = body;

    const targetScopes = (Array.isArray(scopes) ? scopes : []).filter((s) => s !== 'anonymous');
    if (targetScopes.length === 0) {
      return NextResponse.json({
        success: true,
        sentCount: 0,
        failedCount: 0,
        message: 'Sin destinatarios autenticados en el alcance seleccionado.',
      });
    }

    const supabase = getAdminClient();
    const { data: users, error } = await supabase
      .from('users_info')
      .select('role, contact_info(email)');

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    const recipients = Array.from(
      new Set(
        (users || [])
          .filter((u: any) => targetScopes.includes(mapRoleToScope(u.role)))
          .map((u: any) => u.contact_info?.email)
          .filter((e: any) => typeof e === 'string' && e.includes('@'))
      )
    );

    const { data: smtpConfig } = await supabase
      .from('email_server_settings')
      .select('*')
      .eq('id', 'default')
      .maybeSingle();

    if (!smtpConfig && !process.env.SMTP_HOST) {
      return NextResponse.json({
        success: true,
        sentCount: 0,
        failedCount: 0,
        recipientCount: recipients.length,
        message: `Destinatarios encontrados (${recipients.length}), pero el servidor SMTP no está configurado aún.`,
      });
    }

    // Attempt dynamic nodemailer dispatch if installed, otherwise report queued/ready
    let sentCount = 0;
    let failedCount = 0;
    try {
      // @ts-ignore - optional runtime dependency
      const nodemailer = await import('nodemailer');
      const transporter = nodemailer.default.createTransport({
        host: smtpConfig?.host || process.env.SMTP_HOST,
        port: Number(smtpConfig?.port || process.env.SMTP_PORT || 587),
        secure: Boolean(smtpConfig?.secure),
        auth: {
          user: smtpConfig?.username || process.env.SMTP_USER,
          pass: smtpConfig?.password || process.env.SMTP_PASS,
        },
      });

      for (const to of recipients) {
        try {
          await transporter.sendMail({
            from: `"${smtpConfig?.sender_name || 'FAJAEXT'}" <${smtpConfig?.sender_email || process.env.SMTP_FROM || 'no-reply@fajaext.online'}>`,
            to,
            subject: `[FAJAEXT] ${title}`,
            text: `${summary || ''}\n\n${content || ''}`,
          });
          sentCount += 1;
        } catch {
          failedCount += 1;
        }
      }
    } catch {
      return NextResponse.json({
        success: true,
        sentCount: 0,
        failedCount: 0,
        recipientCount: recipients.length,
        message: `Configuración lista para ${recipients.length} destinatarios (instala 'nodemailer' para envío SMTP directo).`,
      });
    }

    return NextResponse.json({
      success: true,
      sentCount,
      failedCount,
      recipientCount: recipients.length,
      message: `Enviados: ${sentCount}, Fallidos: ${failedCount}`,
    });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
