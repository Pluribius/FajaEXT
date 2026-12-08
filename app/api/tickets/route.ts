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
    const { data: tickets, error } = await supabase
      .from('support_tickets')
      .select('*, support_ticket_nodes(*)')
      .order('created_at', { ascending: false });

    if (error) {
      return NextResponse.json({ success: false, error: error.message, tickets: [] }, { status: 200 });
    }

    const mapped = (tickets || []).map((t: any) => {
      const nodes = (t.support_ticket_nodes || [])
        .sort((a: any, b: any) => String(a.created_at).localeCompare(String(b.created_at)))
        .map((n: any) => ({
          node_id: n.node_id,
          parent_node_id: n.parent_node_id,
          type: n.type,
          author: n.author_name,
          date: n.created_at ? String(n.created_at).split('T')[0] : '',
          issueType: n.issue_type || t.category,
          body: n.body,
        }));

      const startNode = nodes[0];
      return {
        id: t.id,
        userId: t.user_id,
        userName: t.user_name,
        userEmail: t.user_email,
        subject: t.subject,
        category: t.category,
        priority: t.priority,
        message: startNode?.body || '',
        status: t.status,
        createdAt: t.created_at ? String(t.created_at).split('T')[0] : '',
        nodes,
        forkedFrom: t.forked_from_ticket_id
          ? { ticketId: t.forked_from_ticket_id, nodeId: t.forked_from_node_id }
          : undefined,
      };
    });

    return NextResponse.json({ success: true, tickets: mapped });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error', tickets: [] }, { status: 500 });
  }
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const {
      id,
      userId,
      userName,
      userEmail,
      subject,
      category,
      priority = 'Media',
      message,
      forkedFrom,
    } = body;

    const ticketId = id || `TKT-${Date.now()}`;
    const startNodeId = `N-${ticketId}-01`;
    const supabase = getAdminClient();

    const { error: tErr } = await supabase.from('support_tickets').insert({
      id: ticketId,
      user_id: userId || 'system',
      user_name: userName || 'Usuario',
      user_email: userEmail || '',
      subject: subject || 'Consulta de Soporte',
      category: category || 'Técnico',
      priority,
      status: 'Abierto',
      forked_from_ticket_id: forkedFrom?.ticketId || null,
      forked_from_node_id: forkedFrom?.nodeId || null,
    });

    if (tErr) {
      return NextResponse.json({ success: false, error: tErr.message }, { status: 500 });
    }

    const { error: nErr } = await supabase.from('support_ticket_nodes').insert({
      node_id: startNodeId,
      ticket_id: ticketId,
      parent_node_id: forkedFrom?.nodeId || null,
      type: 'start',
      author_id: userId || null,
      author_name: userName || 'Usuario',
      issue_type: category || 'Técnico',
      body: message || '',
    });

    if (nErr) {
      return NextResponse.json({ success: false, error: nErr.message }, { status: 500 });
    }

    return NextResponse.json({ success: true, id: ticketId, startNodeId });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}

export async function PATCH(req: NextRequest) {
  try {
    const body = await req.json();
    const { ticketId, node } = body;
    if (!ticketId || !node) {
      return NextResponse.json({ success: false, error: 'ticketId y node requeridos' }, { status: 400 });
    }

    const supabase = getAdminClient();

    const { error: nErr } = await supabase.from('support_ticket_nodes').insert({
      node_id: node.node_id,
      ticket_id: ticketId,
      parent_node_id: node.parent_node_id || null,
      type: node.type,
      author_name: node.author,
      issue_type: node.issueType || null,
      body: node.body,
    });

    if (nErr) {
      return NextResponse.json({ success: false, error: nErr.message }, { status: 500 });
    }

    const nextStatus = node.type === 'end' ? 'Resuelto' : 'En Proceso';
    const updates: Record<string, any> = {
      status: nextStatus,
      updated_at: new Date().toISOString(),
    };
    if (node.type === 'end') {
      updates.closed_at = new Date().toISOString();
    }

    await supabase.from('support_tickets').update(updates).eq('id', ticketId);

    return NextResponse.json({ success: true, status: nextStatus });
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
    const { error } = await supabase.from('support_tickets').delete().eq('id', id);

    if (error) {
      return NextResponse.json({ success: false, error: error.message }, { status: 500 });
    }

    return NextResponse.json({ success: true });
  } catch (err: any) {
    return NextResponse.json({ success: false, error: err?.message || 'Error' }, { status: 500 });
  }
}
