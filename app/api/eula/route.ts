import { NextResponse } from 'next/server';
import { promises as fs } from 'fs';
import path from 'path';

export async function GET() {
  try {
    const filePath = path.join(process.cwd(), 'components', 'auth', 'EULA.mkd');
    const content = await fs.readFile(filePath, 'utf-8');
    return NextResponse.json({ success: true, content });
  } catch (err: any) {
    return NextResponse.json(
      { success: false, error: err?.message || 'No se pudo cargar EULA.mkd', content: '' },
      { status: 500 }
    );
  }
}
