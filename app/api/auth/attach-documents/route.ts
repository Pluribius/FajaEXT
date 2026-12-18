import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json({ success: false, error: 'Payload inválido.' }, { status: 400 });
    }

    const { userId, email, idPhotoUrl, workProofUrl } = body as {
      userId?: string;
      email?: string;
      idPhotoUrl?: string;
      workProofUrl?: string;
    };

    if (!userId || !email) {
      return NextResponse.json(
        { success: false, error: 'userId y email son requeridos.' },
        { status: 400 }
      );
    }

    if (
      (idPhotoUrl && idPhotoUrl.startsWith('data:')) ||
      (workProofUrl && workProofUrl.startsWith('data:'))
    ) {
      return NextResponse.json(
        { success: false, error: 'Solo se permiten URLs de documentos subidos.' },
        { status: 400 }
      );
    }

    const supabase = getAdminClient();

    // Verify userId + email match an actual auth.users account before writing documents
    const { data: authUserData, error: authErr } = await supabase.auth.admin.getUserById(userId);
    if (authErr || !authUserData?.user) {
      return NextResponse.json(
        { success: false, error: 'Usuario no encontrado en auth.' },
        { status: 404 }
      );
    }

    if ((authUserData.user.email || '').toLowerCase() !== email.trim().toLowerCase()) {
      return NextResponse.json(
        { success: false, error: 'El correo no coincide con el usuario registrado.' },
        { status: 403 }
      );
    }

    const docPayload: Record<string, any> = { id: userId };
    if (idPhotoUrl) docPayload.id_document_url = idPhotoUrl;
    if (workProofUrl) docPayload.work_proof_url = workProofUrl;

    if (!idPhotoUrl && !workProofUrl) {
      return NextResponse.json({ success: true });
    }

    const { error: docErr } = await supabase.from('documents').upsert(docPayload);
    if (docErr) {
      return NextResponse.json({ success: false, error: docErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'Error interno al adjuntar documentos.' },
      { status: 500 }
    );
  }
}
