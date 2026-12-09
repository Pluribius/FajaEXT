import { NextRequest, NextResponse } from 'next/server';
import { google } from 'googleapis';
import { Readable } from 'stream';

export async function POST(req: NextRequest) {
  try {
    const body = await req.json();
    const { dataUrl, docType = 'cedula', idNumber, fullName, extension = 'jpg' } = body;

    const cleanId = String(idNumber || '').replace(/\D/g, '');
    const parts = String(fullName || '').trim().split(/\s+/);
    const fileName = [cleanId, parts[0], parts.slice(1).join(' ')].filter(Boolean).join(' ') + `.${extension}`;

    const isBanavih = docType === 'banavih';
    const folderId = isBanavih
      ? process.env.GOOGLE_DRIVE_BANAVIH_FOLDER_ID
      : process.env.GOOGLE_DRIVE_ID_FOLDER_ID;

    console.log(`[Drive Upload] Type: ${docType}, Folder ID used: ${folderId}`);
    if (!folderId) {
      return NextResponse.json({ success: false, error: `Folder ID no configurado para ${docType}` }, { status: 500 });
    }

    // 1. Authenticate using OAuth2 Refresh Token
    const oauth2Client = new google.auth.OAuth2(
      process.env.GOOGLE_CLIENT_ID,
      process.env.GOOGLE_CLIENT_SECRET
    );

    oauth2Client.setCredentials({
      refresh_token: process.env.GOOGLE_REFRESH_TOKEN,
    });

    // 2. Extract image data
    const base64Data = String(dataUrl).replace(/^data:image\/\w+;base64,/, '');
    const fileBuffer = Buffer.from(base64Data, 'base64');




    // 3. Upload using the official Drive API
    const drive = google.drive({ version: 'v3', auth: oauth2Client });

    const driveResponse = await drive.files.create({
      requestBody: {
        name: fileName,
        parents: [folderId],
      },
      media: {
        mimeType: 'image/jpeg',
        body: Readable.from(fileBuffer),
      },
      fields: 'id, webViewLink',
    });

    const fileId = driveResponse.data.id;

    return NextResponse.json({
      success: true,
      fileId,
      url: `https://drive.google.com/thumbnail?id=${fileId}&sz=w1000`,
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

