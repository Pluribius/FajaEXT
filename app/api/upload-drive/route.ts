import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { Readable } from 'stream';

function getDriveAuth() {
  if (
    process.env.GOOGLE_CLIENT_ID &&
    process.env.GOOGLE_CLIENT_SECRET &&
    process.env.GOOGLE_REFRESH_TOKEN
  ) {
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );
    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    });
    return oauth2Client;
  }

  const clientEmail =
    process.env.GOOGLE_CLIENT_EMAIL || process.env.GOOGLE_SERVICE_ACCOUNT_EMAIL;
  const rawPrivateKey = process.env.GOOGLE_PRIVATE_KEY;

  if (clientEmail && rawPrivateKey) {
    const privateKey = rawPrivateKey.replace(/\\n/g, '\n');
    return new google.auth.JWT({
      email: clientEmail,
      key: privateKey,
      scopes: ['https://www.googleapis.com/auth/drive.file'],
    });
  }

  throw new Error(
    'Faltan credenciales de Google Drive (GOOGLE_CLIENT_ID/GOOGLE_CLIENT_SECRET/GOOGLE_REFRESH_TOKEN o GOOGLE_CLIENT_EMAIL/GOOGLE_PRIVATE_KEY).'
  );
}

export async function POST(req: NextRequest) {
  try {
    const body = await req.json().catch(() => null);
    if (!body || typeof body !== 'object') {
      return NextResponse.json(
        { success: false, error: 'Payload JSON inválido.' },
        { status: 400 }
      );
    }

    const { dataUrl, docType = 'cedula', idNumber, fullName, extension: reqExt } = body;

    if (!dataUrl || typeof dataUrl !== 'string') {
      return NextResponse.json(
        { success: false, error: 'El archivo (dataUrl) es requerido.' },
        { status: 400 }
      );
    }

    const cleanId = String(idNumber || '').replace(/\D/g, '');
    const parts = String(fullName || '').trim().split(/\s+/).filter(Boolean);

    if (!cleanId && parts.length === 0) {
      return NextResponse.json(
        { success: false, error: 'Se requiere idNumber o fullName para nombrar el archivo.' },
        { status: 400 }
      );
    }

    const mimeMatch = dataUrl.match(/^data:([^;]+);base64,/);
    const detectedMime = mimeMatch?.[1]?.toLowerCase() || '';
    const isPdf =
      detectedMime === 'application/pdf' ||
      String(reqExt || '').toLowerCase() === 'pdf' ||
      dataUrl.startsWith('data:application/pdf');

    const safeExt = isPdf
      ? 'pdf'
      : detectedMime === 'image/png'
        ? 'png'
        : detectedMime === 'image/webp'
          ? 'webp'
          : 'jpg';
    const mimeType = isPdf
      ? 'application/pdf'
      : detectedMime.startsWith('image/')
        ? detectedMime
        : 'image/jpeg';

    const fileName =
      ([cleanId, parts[0], parts.slice(1).join(' ')].filter(Boolean).join(' ') || `doc_${Date.now()}`) +
      `.${safeExt}`;

    const normalizedDocType = String(docType || 'cedula').toLowerCase().trim();
    const isBanavih = normalizedDocType === 'banavih' || normalizedDocType === 'work_proof';
    const folderId = isBanavih
      ? process.env.GOOGLE_DRIVE_BANAVIH_FOLDER_ID || process.env.GOOGLE_DRIVE_WORK_PROOF_FOLDER_ID
      : process.env.GOOGLE_DRIVE_ID_FOLDER_ID;

    console.log(`[Drive Upload] Type: ${normalizedDocType}, File: ${fileName}, Folder ID used: ${folderId}`);

    if (!folderId) {
      return NextResponse.json(
        { success: false, error: `Folder ID no configurado para ${normalizedDocType}` },
        { status: 500 }
      );
    }

    const base64Data = dataUrl.replace(/^data:[^;]+;base64,/, '').trim();
    if (!base64Data) {
      return NextResponse.json(
        { success: false, error: 'Contenido Base64 vacío o inválido.' },
        { status: 400 }
      );
    }

    const fileBuffer = Buffer.from(base64Data, 'base64');
    if (fileBuffer.length === 0) {
      return NextResponse.json(
        { success: false, error: 'No se pudo decodificar el archivo Base64.' },
        { status: 400 }
      );
    }

    const auth = getDriveAuth();
    const drive = google.drive({ version: 'v3', auth });

    const driveResponse = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: [folderId],
      },
      media: {
        mimeType,
        body: Readable.from(fileBuffer),
      },
      fields: 'id, webViewLink',
      supportsAllDrives: true,
    });

    const fileId = driveResponse.data.id;
    if (!fileId) {
      throw new Error('Google Drive no devolvió un ID de archivo válido.');
    }

    try {
      await drive.permissions.create({
        fileId,
        requestBody: {
          role: 'reader',
          type: 'anyone',
        },
        supportsAllDrives: true,
      });
    } catch (permErr: any) {
      console.warn('[upload-drive permissions warning]', permErr?.message || permErr);
    }

    const isPdfStr = isPdf ? '?pdf=true' : '';

    return NextResponse.json({
      success: true,
      fileId,
      url: `https://lh3.googleusercontent.com/d/${fileId}${isPdfStr}`,
      webViewLink: driveResponse.data.webViewLink,
    });
  } catch (err: any) {
    const driveDetails = err?.response?.data || err?.errors || err?.message || err;
    console.error('[upload-drive error]', driveDetails);
    return NextResponse.json(
      {
        success: false,
        error: err?.response?.data?.error_description || err?.message || 'Error interno al subir a Google Drive.',
      },
      { status: 500 }
    );
  }
}
