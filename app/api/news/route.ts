import { NextRequest, NextResponse } from 'next/server';
import { createClient } from '@supabase/supabase-js';

const SUPABASE_URL = process.env.NEXT_PUBLIC_SUPABASE_URL || '';
const SUPABASE_SERVICE_ROLE_KEY = process.env.SUPABASE_SERVICE_ROLE_KEY || '';

function getAdminClient() {
  return createClient(SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY, {
    auth: { persistSession: false },
  });
}

function rowToNews(row: any) {
  return {
    id: row.id,
    title: row.title,
    category: row.category,
    summary: row.summary,
    content: row.content,
    author: row.author,
    important: Boolean(row.important),
    imageUrl: row.image_url || undefined,
    status: row.status === 'inactive' ? 'inactive' : 'active',
    scopes: Array.isArray(row.scopes) ? row.scopes : ['anonymous', 'users', 'viewers', 'admins'],
    showAuthor: row.show_author !== undefined ? Boolean(row.show_author) : true,
    sendEmail: Boolean(row.send_email),
    date: row.created_at ? String(row.created_at).split('T')[0] : new Date().toISOString().split('T')[0],
  };
}

export async function GET() {
  try {
    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from('news')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message, news: [] }, { status: 200 });
    }

    return NextResponse.json({ success: true, news: (data || []).map(rowToNews) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error', news: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      title,
      category,
      summary,
      content,
      author,
      important = false,
      imageUrl,
      status = 'active',
      scopes = ['anonymous', 'users', 'viewers', 'admins'],
      showAuthor = true,
      sendEmail = false,
    } = body;

    if (!title || !content) {
      return NextResponse.json({ success: false, error: 'Título y contenido requeridos' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const { data, error } = await supabase
      .from('news')
      .insert({
        title: String(title).trim(),
        category: category || 'Operaciones',
        summary: summary || String(content).slice(0, 100),
        content: String(content).trim(),
        author: author || 'Administración',
        important: Boolean(important),
        image_url: imageUrl || null,
        status: status === 'inactive' ? 'inactive' : 'active',
        scopes,
        show_author: Boolean(showAuthor),
        send_email: Boolean(sendEmail),
      })
      .select()
      .single();

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, item: rowToNews(data) });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { ids, status } = body;
    if (!Array.isArray(ids) || ids.length === 0 || !status) {
      return NextResponse.json({ success: false, error: 'ids y status requeridos' }, { status: 400 });
    }

    const supabase = getAdminClient();
    const { error } = await supabase
      .from('news')
      .update({ status: status === 'inactive' ? 'inactive' : 'active', updated_at: new Date().toISOString() })
      .in('id', ids);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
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
    const { error } = await supabase.from('news').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
