import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { Readable } from 'stream';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { dataUrl, docType = 'cedula', idNumber, fullName } = body;

    const cleanId = String(idNumber || '').replace(/\D/g, '');
    const parts = String(fullName || '').trim().split(/\s+/);

    // 1. Determine file type and extension dynamically
    const isPdf = String(dataUrl).startsWith('data:application/pdf');
    const extension = isPdf ? 'pdf' : 'jpg';
    const mimeType = isPdf ? 'application/pdf' : 'image/jpeg';

    const fileName = [cleanId, parts[0], parts.slice(1).join(' ')].filter(Boolean).join(' ') + `.${extension}`;

    const isBanavih = docType === 'banavih';
    const folderId = isBanavih
      ? process.env.GOOGLE_DRIVE_BANAVIH_FOLDER_ID
      : process.env.GOOGLE_DRIVE_ID_FOLDER_ID;

    console.log(`[Drive Upload] Type: ${docType}, File: ${fileName}, Folder ID used: ${folderId}`);

    if (!folderId) {
      return NextResponse.json({ success: false, error: `Folder ID no configurado para ${docType}` }, { status: 500 });
    }

    // 2. Authenticate using OAuth2 Refresh Token
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );

    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    });

    // 3. Extract base64 data (Handles both image/png, image/jpeg, and application/pdf)
    const base64Data = String(dataUrl).replace(/^data:(image\/\w+|application\/pdf);base64,/, '');
    const fileBuffer = Buffer.from(base64Data, 'base64');

    // 4. Upload using the official Drive API
    const drive = google.drive({ version: 'v3', auth: oauth2Client });

    const driveResponse = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: [folderId],
      },
      media: {
        mimeType: mimeType,
        body: Readable.from(fileBuffer),
      },
      fields: 'id, webViewLink',
    });

    const fileId = driveResponse.data.id;

    // FIX: Ensure fileId is a string before making the file public
    if (!fileId) {
      throw new Error('Google Drive no devolvió un ID de archivo válido.');
    }

    // Make file publicly readable by anyone with the link
    await drive.permissions.create({
      fileId: fileId, // Now guaranteed to be a string
      requestBody: {
        role: 'reader',
        type: 'anyone',
      },
    });

    const isPdfStr = isPdf ? '?pdf=true' : '';

    return NextResponse.json({
      success: true,
      fileId,
      url: `https://lh3.googleusercontent.com/d/${fileId}${isPdfStr}`, // Append ?pdf=true for PDFs
      webViewLink: driveResponse.data.webViewLink,
    });

  } catch (err: any) {
    console.error('[upload-drive error]', err);
    return NextResponse.json(
      { success: false, error: err?.message || 'Error interno al subir a Google Drive.' },
      { status: 500 }
    );
  }
}